import { spawn } from 'child_process';
import { createWriteStream, existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import { dirname, join } from 'path';
import { config } from '../config.js';
import { DownloadError } from './errors.js';

export class Downloader {
  constructor(ytDlpPath = config.paths.ytDlp, ytDlpArgs = config.paths.ytDlpArgs || []) {
    this.ytDlpPath = ytDlpPath;
    this.ytDlpArgs = ytDlpArgs;
  }

  /**
   * Build full command args
   */
  buildFullArgs(args) {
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
    const { outputPath, onProgress, signal } = options;

    // Pastikan folder output ada
    if (outputPath && !existsSync(outputPath)) {
      mkdirSync(outputPath, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      const ytDlpArgs = [...args];

      // Progress dan output
      ytDlpArgs.push('--progress');
      ytDlpArgs.push('--progress-template');
      ytDlpArgs.push('[download] %(progress)s');
      
      // No warnings
      ytDlpArgs.push('--no-warnings');

      console.log(`[Downloader] Starting download with args:`, ytDlpArgs);

      const process = spawn(this.ytDlpPath, this.buildFullArgs(ytDlpArgs), {
        stdio: ['ignore', 'pipe', 'pipe'],
        signal,
      });

      let stdout = '';
      let stderr = '';
      let lastProgress = 0;

      process.stdout.on('data', (data) => {
        const text = data.toString();
        stdout += text;
        
        // Parse progress: [download] 45.3%
        const progressMatch = text.match(/\[download\]\s+([\d.]+)%/);
        if (progressMatch) {
          const progress = Math.min(99, Math.round(parseFloat(progressMatch[1])));
          if (progress !== lastProgress) {
            lastProgress = progress;
            if (onProgress) {
              onProgress(progress, `Downloading... ${progress}%`);
            }
          }
        }
      });

      process.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      process.on('error', (err) => {
        reject(new DownloadError(`Failed to spawn yt-dlp: ${err.message}`));
      });

      process.on('close', (code) => {
        if (code !== 0) {
          const errorMsg = stderr || stdout || 'Unknown error';
          reject(new DownloadError(`yt-dlp exited with code ${code}: ${errorMsg}`));
        } else {
          // Find most recently written downloaded file
          if (outputPath && existsSync(outputPath)) {
            const files = readdirSync(outputPath)
              .map(name => {
                const filepath = join(outputPath, name);
                const stats = statSync(filepath);
                return { name, filepath, stats };
              })
              .filter(entry => entry.stats.isFile() && !entry.name.endsWith('.part') && !entry.name.endsWith('.ytdl'))
              .sort((a, b) => b.stats.mtimeMs - a.stats.mtimeMs);

            if (files.length > 0) {
              const latest = files[0];

              if (onProgress) {
                onProgress(100, 'Download complete');
              }

              resolve({
                filename: latest.name,
                filepath: latest.filepath,
                filesize: latest.stats.size,
              });
            } else {
              reject(new DownloadError('No file found after download'));
            }
          } else {
            reject(new DownloadError('Output path does not exist'));
          }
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
      const process = spawn(this.ytDlpPath, this.buildFullArgs(['--version']));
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
      const process = spawn(this.ytDlpPath, this.buildFullArgs(['--version']));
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
