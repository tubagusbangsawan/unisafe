import express from 'express';
import { platformRegistry } from '../platforms/index.js';
import { errorToJSON } from '../core/errors.js';
import { config } from '../config.js';

const router = express.Router();

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    version: config.version,
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/platforms
 * List all supported platforms
 */
router.get('/platforms', (req, res) => {
  try {
    const platforms = platformRegistry.listPlatforms();
    res.json({
      platforms: platforms.map(name => ({
        name,
        adapter: platformRegistry.getAdapter(name),
      })),
    });
  } catch (error) {
    res.status(500).json(errorToJSON(error));
  }
});

/**
 * POST /api/detect
 * Detect platform from URL
 * Body: { url: string }
 */
router.post('/detect', express.json(), (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'URL is required',
      });
    }

    const { platform, adapter } = platformRegistry.detectPlatform(url);

    res.json({
      platform,
      detected: true,
      message: `Detected platform: ${platform}`,
    });
  } catch (error) {
    const errorResponse = errorToJSON(error);
    res.status(errorResponse.statusCode || 400).json(errorResponse);
  }
});

export default router;
