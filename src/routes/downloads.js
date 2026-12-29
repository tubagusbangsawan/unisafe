import express from 'express';
import { createReadStream, existsSync } from 'fs';
import { basename, extname, resolve, sep } from 'path';
import { platformRegistry } from '../platforms/index.js';
import { Downloader } from '../core/downloader.js';
import { errorToJSON, toFriendlyMessage } from '../core/errors.js';

const DOWNLOAD_DIR = resolve('./tmp/downloads');

const router = express.Router();
const downloader = new Downloader();

/**
 * POST /api/metadata
 * Get video metadata and available formats
 * Body: { url: string, platform?: string }
 */
router.post('/metadata', express.json(), async (req, res) => {
  try {
    const { url, platform } = req.body;

    if (!url) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'URL is required',
      });
    }

    // Detect platform if not specified
    let adapter;
    if (platform) {
      adapter = platformRegistry.getAdapter(platform);
      if (!adapter) {
        return res.status(400).json({
          error: 'UNSUPPORTED_PLATFORM',
          message: `Platform '${platform}' not supported`,
        });
      }
    } else {
      const detection = platformRegistry.detectPlatform(url);
      adapter = detection.adapter;
    }

    // Extract metadata using yt-dlp
    const metadata = await downloader.extractMetadata(url);
    
    // Get adapter-specific formats
    const adapterMetadata = await adapter.getMetadata(url);

    res.json({
      platform: adapter.name,
      url: url,
      title: metadata.title,
      duration: metadata.duration,
      uploader: metadata.uploader,
      thumbnail: metadata.thumbnail,
      formats: adapterMetadata.formats || [],
    });
  } catch (error) {
    console.error('[Metadata] Failed:', error.message);
    const errorResponse = errorToJSON(error);
    errorResponse.message = toFriendlyMessage(error.message, platform || '');
    res.status(errorResponse.statusCode || 400).json(errorResponse);
  }
});

/**
 * POST /api/downloads
 * Start a download job
 * Body: { url: string, format: string, platform?: string, downloadSubtitle?: boolean, downloadThumbnail?: boolean }
 */
router.post('/downloads', express.json(), async (req, res) => {
  try {
    const { url, format, platform, downloadSubtitle, downloadThumbnail } = req.body;
    const jobManager = req.app.get('jobManager');

    if (!url || !format) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'URL and format are required',
      });
    }

    // Detect platform
    let adapter;
    if (platform) {
      adapter = platformRegistry.getAdapter(platform);
      if (!adapter) {
        return res.status(400).json({
          error: 'UNSUPPORTED_PLATFORM',
          message: `Platform '${platform}' not supported`,
        });
      }
    } else {
      const detection = platformRegistry.detectPlatform(url);
      adapter = detection.adapter;
    }

    // Create job
    const job = jobManager.createJob(url, adapter.name, format);

    // Start download asynchronously
    setImmediate(async () => {
      const controller = new AbortController();
      jobManager.setDownloadController(job.id, controller);
      const startedAfterMs = Date.now();
      const maxAttempts = 3;

      try {
        // Build download args
        const args = adapter.buildDownloadArgs(url, format, {
          outputPath: './tmp/downloads',
          downloadSubtitle: downloadSubtitle || false,
          downloadThumbnail: downloadThumbnail || false,
        });

        let result = null;
        let lastError = null;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          if (controller.signal.aborted || job.status === 'cancelled') return;

          try {
            job.markDownloading();
            job.updateProgress(1, attempt > 1 ? `Mencoba ulang... (percobaan ${attempt}/${maxAttempts})` : 'Memulai unduhan...');

            result = await downloader.download(url, args, {
              outputPath: './tmp/downloads',
              signal: controller.signal,
              startedAfterMs,
              onProgress: (progress, message) => {
                if (job.status !== 'cancelled') job.updateProgress(progress, message);
              },
            });
            break;
          } catch (error) {
            lastError = error;
            console.error(`[Download] Job ${job.id} attempt ${attempt}/${maxAttempts} failed:`, (error.details?.raw || error.message || '').slice(-600));
            const msg = String(error.message || '').toLowerCase();
            const transient = msg.includes('gagal mengambil data') || msg.includes('koneksi') ||
              msg.includes('batasi') || msg.includes('membatasi') || msg.includes('dibatasi');
            if (!transient || attempt === maxAttempts) break;
            job.updateProgress(0, `Koneksi platform terganggu, mencoba lagi (${attempt}/${maxAttempts - 1})...`);
            await new Promise(r => setTimeout(r, 2000));
          }
        }

        if (!result) {
          throw lastError || new Error('Download failed');
        }
        if (job.status !== 'cancelled') {
          job.markCompleted(result.filename, result.filesize, result.filepath);
        }
      } catch (error) {
        if (job.status === 'cancelled' || controller.signal.aborted) return;
        console.error(`[Download] Job ${job.id} failed permanently:`, error.message);
        const parsedError = adapter.parseDownloadError(error.message || error.toString());
        job.markFailed(parsedError);
      } finally {
        jobManager.activeDownloads.delete(job.id);
      }
    });

    res.status(201).json(job.toJSON());
  } catch (error) {
    const errorResponse = errorToJSON(error);
    res.status(errorResponse.statusCode || 400).json(errorResponse);
  }
});

/**
 * GET /api/downloads/:id
 * Get download job status and progress
 */
router.get('/downloads/:id', (req, res) => {
  try {
    const jobManager = req.app.get('jobManager');
    const { id } = req.params;

    const job = jobManager.getJob(id);
    if (!job) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Job not found',
      });
    }

    res.json(job.toJSON());
  } catch (error) {
    const errorResponse = errorToJSON(error);
    res.status(errorResponse.statusCode || 400).json(errorResponse);
  }
});

/**
 * GET /api/downloads/:id/file
 * Send the completed file to the browser as an attachment
 */
router.get('/downloads/:id/file', (req, res) => {
  const jobManager = req.app.get('jobManager');
  const job = jobManager.getJob(req.params.id);

  if (!job) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Job not found' });
  }
  if (job.status !== 'completed') {
    return res.status(400).json({ error: 'INVALID_STATE', message: 'Download is not complete' });
  }

  const filename = basename(job.filepath || job.filename || '');
  if (!filename || filename === '.' || filename === '..') {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'File not found' });
  }

  const filepath = resolve(DOWNLOAD_DIR, filename);
  if (!filepath.startsWith(DOWNLOAD_DIR + sep) || !existsSync(filepath)) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'File not found' });
  }

  const asciiName = filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  const encodedName = encodeURIComponent(filename);
  const ext = extname(filename).toLowerCase();
  const contentType = {
    '.mp4': 'video/mp4',
    '.mkv': 'video/x-matroska',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.wav': 'audio/wav',
    '.aac': 'audio/aac',
    '.vtt': 'text/vtt',
    '.srt': 'application/x-subrip',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
  }[ext] || 'application/octet-stream';

  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`);
  res.setHeader('Cache-Control', 'private, no-store');

  const stream = createReadStream(filepath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ error: 'FILE_ERROR', message: 'Failed to read file' });
    } else {
      res.destroy();
    }
  });
  stream.pipe(res);
});

/**
 * POST /api/downloads/:id/cancel
 * Cancel a download job
 */
router.post('/downloads/:id/cancel', express.json(), (req, res) => {
  try {
    const jobManager = req.app.get('jobManager');
    const { id } = req.params;

    const job = jobManager.getJob(id);
    if (!job) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Job not found',
      });
    }

    if (job.status !== 'downloading' && job.status !== 'pending') {
      return res.status(400).json({
        error: 'INVALID_STATE',
        message: `Cannot cancel job in ${job.status} state`,
      });
    }

    // Cancel the download
    jobManager.cancelDownload(id);
    job.markCancelled();

    res.json(job.toJSON());
  } catch (error) {
    const errorResponse = errorToJSON(error);
    res.status(errorResponse.statusCode || 400).json(errorResponse);
  }
});

export default router;
