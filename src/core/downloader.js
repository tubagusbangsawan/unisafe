import { spawn } from 'child_process';
import { createWriteStream, existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import { dirname, join } from 'path';
import { config } from '../config.js';
import { DownloadError, toFriendlyMessage } from './errors.js';

const MEDIA_EXTS = new Set(['.mp4', '.mkv', '.webm', '.mov', '.mp3', '.m4a', '.wav', '.aac', '.opus', '.ogg', '.flac']);

/**
 * Parse baris progres streaming yt-dlp. Mengabaikan baris ringkasan akhir
 * ("100% of 3.36MiB in 00:00 at ..."). Mendukung estimasi "~10.00MiB" dan
 * kecepatan "Unknown B/s" yang umum pada YouTube/TikTok.
 * @returns {{ percent: number, speed: string|null }|null}
 */
export function parseYtDlpProgress(line) {
  const trimmed = String(line || '').trim();
  const match = trimmed.match(/^\[download\]\s+([\d.]+)%\s+of\s+/);
  if (!match || /\bin\s+\d{2}:\d{2}/.test(trimmed)) return null;
  const speedMatch = trimmed.match(/\bat\s+([\d.]+\s*\w+\/s)\b/);
  return {
    percent: parseFloat(match[1]),
    speed: speedMatch ? speedMatch[1].replace(/\s+/g, '') : null,
  };
}

export class Downloader {
  constructor(ytDlpPath = config.paths.ytDlp, ytDlpArgs = config.paths.ytDlpArgs || []) {
    this.ytDlpPath = ytDlpPath;
    this.ytDlpArgs = ytDlpArgs;
    // Python men-buffer stdout saat keluarannya berupa pipe, sehingga baris
    // progress yt-dlp baru keluar semua di akhir unduhan. Paksa unbuffered.
    this.spawnEnv = { ...process.env, PYTHONUNBUFFERED: '1' };
  }

  /**
   * Build full command args
   */
  buildFullArgs(args) {
    // python3 -u memastikan tiap baris progress langsung dikirim, bukan ditahan
    if (this.ytDlpPath === 'python3' || this.ytDlpPath.endsWith('/python3')) {
      return ['-u', ...this.ytDlpArgs, ...args];
    }
    return [...this.ytDlpArgs, ...args];
  }

  /**
   * Extract metadata from video URL
   * @param {string} url - Video URL
   * @returns {Promise<Object>} metadata
   */
  async extractMetadata(url) {
    return new Promise((resolve, reject) => {
      const args = [
        url,
        '--dump-json',
        '--no-warnings',
        '--skip-download',
      ];

      console.log(`[Downloader] Extracting metadata for: ${url}`);

      const process = spawn(this.ytDlpPath, this.buildFullArgs(args), {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: this.spawnEnv,
      });

      let stdout = '';
      let stderr = '';

      process.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      process.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      process.on('close', (code) => {
        if (code !== 0) {
          const errorMsg = stderr || stdout || 'Failed to extract metadata';
          reject(new DownloadError(`yt-dlp error: ${errorMsg}`));
        } else {
          try {
            const info = JSON.parse(stdout.trim());
            resolve({
              title: info.title || 'Unknown',
              duration: info.duration || 0,
              uploader: info.uploader || info.channel || 'Unknown',
              thumbnail: info.thumbnail || null,
              formats: info.formats || [],
              id: info.id || null,
            });
          } catch (e) {
            reject(new DownloadError(`Failed to parse metadata: ${e.message}`));
          }
        }
      });

      process.on('error', (err) => {
        reject(new DownloadError(`Failed to spawn yt-dlp: ${err.message}`));
      });
    });
  }

  /**
   * Jalankan unduhan dengan yt-dlp
   * @param {string} url - URL video
   * @param {Array<string>} args - argumen untuk yt-dlp (dari adapter)
   * @param {Object} options - { outputPath, onProgress, signal }
   * @returns {Promise<{ filename, filesize }>}
   */
  async download(url, args, options = {}) {
    const { outputPath, onProgress, signal, startedAfterMs = Date.now() } = options;

    // Pastikan folder output ada
    if (outputPath && !existsSync(outputPath)) {
      mkdirSync(outputPath, { recursive: true });
    }

    // Format bv+ba berarti ada 2 stream yang diunduh (video lalu audio)
    const formatIndex = args.indexOf('-f');
    const formatSelector = formatIndex >= 0 ? String(args[formatIndex + 1] || '') : '';
    const totalParts = formatSelector.includes('+') ? 2 : 1;

    return new Promise((resolve, reject) => {
      const ytDlpArgs = [
        ...args,
        '--progress',
        '--newline',
        '--retries', '5',
        '--extractor-retries', '5',
        '--no-warnings',
      ];

      console.log(`[Downloader] Starting download with args:`, ytDlpArgs);

      const proc = spawn(this.ytDlpPath, this.buildFullArgs(ytDlpArgs), {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: this.spawnEnv,
        signal,
      });

      let lineBuffer = '';
      let stderrLineBuffer = '';
      let stderr = '';
      let tailLog = '';
      let lastProgress = -1;
      let partsDone = 0;
      let sawCompleteForPart = false;
      let settled = false;

      const reportProgress = (progress, message) => {
        const clamped = Math.min(99, Math.max(0, progress));
        if (clamped !== lastProgress || (message && message !== lastMessage)) {
          lastProgress = clamped;
          lastMessage = message;
          if (onProgress) onProgress(clamped, message);
        }
      };
      let lastMessage = '';

      reportProgress(1, 'Menghubungkan ke platform...');

      const handleLine = (line) => {
        const trimmed = line.trim();
        if (!trimmed) return;

        tailLog = (tailLog + '\n' + trimmed).slice(-8000);

        const progress = parseYtDlpProgress(trimmed);
        if (progress) {
          const rawPct = progress.percent;
          if (rawPct < 50) sawCompleteForPart = false;
          if (rawPct >= 99.9 && !sawCompleteForPart) {
            sawCompleteForPart = true;
            if (partsDone < totalParts - 1) partsDone += 1;
          }
          const overall = Math.round(((partsDone + rawPct / 100) / totalParts) * 100);
          const message = progress.speed
            ? `Mengunduh... (${progress.speed})`
            : 'Mengunduh video...';
          reportProgress(Math.min(99, Math.max(1, overall)), message);
          return;
        }

        if (trimmed.includes('[Merger]')) {
          reportProgress(97, 'Menggabungkan video dan audio...');
          return;
        }
        if (trimmed.includes('[ExtractAudio]')) {
          reportProgress(97, 'Mengonversi audio...');
          return;
        }
        if (trimmed.includes('Extracting URL') || trimmed.includes('Downloading webpage')) {
          reportProgress(lastProgress < 1 ? 1 : lastProgress, 'Mengambil link video dari platform...');
        }
      };

      const flushLines = (flush = false) => {
        const parts = lineBuffer.split(/\r\n|\r|\n/);
        const remainder = parts.pop();
        for (const line of parts) handleLine(line);
        if (flush) {
          handleLine(remainder);
          lineBuffer = '';
        } else {
          lineBuffer = remainder;
        }
      };

      proc.stdout.on('data', (data) => {
        lineBuffer += data.toString();
        flushLines(false);
      });

      proc.stderr.on('data', (data) => {
        const text = data.toString();
        stderr += text;
        // Fallback: beberapa versi yt-dlp mengarahkan progress ke stderr
        stderrLineBuffer += text;
        const parts = stderrLineBuffer.split(/\r\n|\r|\n/);
        stderrLineBuffer = parts.pop();
        for (const line of parts) {
          if (parseYtDlpProgress(line)) handleLine(line);
        }
      });

      proc.on('error', (err) => {
        if (settled) return;
        settled = true;
        console.error('[Downloader] Process error:', err.message);
        reject(new DownloadError(toFriendlyMessage(err.name === 'AbortError' ? 'aborted' : err.message), { raw: err.message }));
      });

      proc.on('close', (code) => {
        if (settled) return;
        settled = true;
        flushLines(true);
        if (stderrLineBuffer && parseYtDlpProgress(stderrLineBuffer)) handleLine(stderrLineBuffer);
        stderrLineBuffer = '';

        if (code !== 0) {
          const rawError = stderr || tailLog || 'Unknown error';
          console.error(`[Downloader] yt-dlp exited with code ${code}:\n${rawError.slice(-2000)}`);
          reject(new DownloadError(toFriendlyMessage(rawError), { raw: rawError.slice(-2000) }));
          return;
        }

        // Ambil file hasil unduhan terbaru (abaikan file parsial, thumbnail, dan subtitle kecuali tidak ada media)
        if (outputPath && existsSync(outputPath)) {
          const candidates = readdirSync(outputPath)
            .map(name => {
              const filepath = join(outputPath, name);
              const stats = statSync(filepath);
              return { name, filepath, stats };
            })
            .filter(entry => entry.stats.isFile() && !/\.(part|ytdl|tmp|json)$/i.test(entry.name))
            // hanya file yang dibuat setelah job mulai supaya tidak salah ambil file job lain
            .filter(entry => entry.stats.mtimeMs >= startedAfterMs - 2000);

          const mediaFiles = candidates
            .filter(entry => MEDIA_EXTS.has(entry.name.slice(entry.name.lastIndexOf('.')).toLowerCase()))
            .sort((a, b) => b.stats.mtimeMs - a.stats.mtimeMs);
          const pool = mediaFiles.length > 0 ? mediaFiles : candidates.sort((a, b) => b.stats.mtimeMs - a.stats.mtimeMs);

          if (pool.length > 0) {
            const latest = pool[0];
            // Pengiriman file ke browser adalah proses internal backend, bukan status UI
            console.log(`[Downloader] File siap: ${latest.name} (${latest.stats.size} bytes)`);
            if (onProgress) onProgress(100, 'Unduhan selesai');
            resolve({
              filename: latest.name,
              filepath: latest.filepath,
              filesize: latest.stats.size,
            });
          } else {
            reject(new DownloadError('File hasil unduhan tidak ditemukan. Coba ulangi.'));
          }
        } else {
          reject(new DownloadError('Folder output tidak ditemukan.'));
        }
      });
    });
  }

  /**
   * Cek apakah yt-dlp tersedia
   * @returns {Promise<boolean>}
   */
  async checkAvailable() {
    return new Promise((resolve) => {
      const process = spawn(this.ytDlpPath, this.buildFullArgs(['--version']), { env: this.spawnEnv });
      process.on('close', (code) => {
        resolve(code === 0);
      });
      process.on('error', () => {
        resolve(false);
      });
    });
  }

  /**
   * Get yt-dlp version
   * @returns {Promise<string>}
   */
  async getVersion() {
    return new Promise((resolve, reject) => {
      const process = spawn(this.ytDlpPath, this.buildFullArgs(['--version']), { env: this.spawnEnv });
      let output = '';

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.on('close', (code) => {
        if (code === 0) {
          resolve(output.trim());
        } else {
          reject(new DownloadError('Could not get yt-dlp version'));
        }
      });

      process.on('error', (err) => {
        reject(new DownloadError(`Failed to run yt-dlp: ${err.message}`));
      });
    });
  }

  /**
   * Merge video dan audio menggunakan ffmpeg
   * @param {string} videoPath - path ke file video
   * @param {string} audioPath - path ke file audio
   * @param {string} outputPath - path untuk file output
   * @returns {Promise<string>} path file hasil merge
   */
  async mergeVideoAudio(videoPath, audioPath, outputPath) {
    return new Promise((resolve, reject) => {
      const args = [
        '-i', videoPath,
        '-i', audioPath,
        '-c:v', 'copy',
        '-c:a', 'aac',
        '-y', // overwrite output file
        outputPath,
      ];

      console.log(`[Downloader] Merging video and audio: ${videoPath} + ${audioPath}`);

      const process = spawn('ffmpeg', args, {
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let stderr = '';

      process.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      process.on('close', (code) => {
        if (code !== 0) {
          reject(new DownloadError(`ffmpeg merge failed: ${stderr}`));
        } else {
          console.log(`[Downloader] Merge complete: ${outputPath}`);
          resolve(outputPath);
        }
      });

      process.on('error', (err) => {
        reject(new DownloadError(`Failed to spawn ffmpeg: ${err.message}`));
      });
    });
  }
}

export default Downloader;
