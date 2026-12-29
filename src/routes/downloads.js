import express from 'express';
import { platformRegistry } from '../platforms/index.js';
import { Downloader } from '../core/downloader.js';
import { errorToJSON } from '../core/errors.js';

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
    const errorResponse = errorToJSON(error);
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
      try {
        job.markDownloading();

        // Build download args
        const args = adapter.buildDownloadArgs(url, format, {
          outputPath: './tmp/downloads',
          downloadSubtitle: downloadSubtitle || false,
          downloadThumbnail: downloadThumbnail || false,
        });

        // Run download
        const result = await downloader.download(url, args, {
          outputPath: './tmp/downloads',
          onProgress: (progress, message) => {
            job.updateProgress(progress, message);
          },
        });

        job.markCompleted(result.filename, result.filesize);
      } catch (error) {
        const parsedError = adapter.parseDownloadError(error.message || error.toString());
        job.markFailed(parsedError);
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

    if (job.status !== 'downloading') {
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
