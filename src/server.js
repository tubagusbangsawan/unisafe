import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import apiRoutes from './routes/api.js';
import downloadsRoutes from './routes/downloads.js';
import { errorToJSON } from './core/errors.js';
import { JobManager } from './core/jobs.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const jobManager = new JobManager();

// Middleware
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  etag: true,
  maxAge: 0,
  setHeaders: (res) => {
    // Pastikan HP/desktop tidak memakai JS atau CSS versi lama setelah update
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  },
}));

// Store jobManager di app untuk diakses routes
app.set('jobManager', jobManager);

// Routes
app.use('/api', apiRoutes);
app.use('/api', downloadsRoutes);

// Serve index.html untuk root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve tools catalog page
app.get('/tools', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'tools.html'));
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: 'Endpoint not found',
    path: req.path,
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('[Error]', err);
  
  const errorResponse = errorToJSON(err);
  const statusCode = errorResponse.statusCode || 500;
  
  res.status(statusCode).json(errorResponse);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received, shutting down gracefully...');
  jobManager.stopCleanupInterval();
  server.close(() => {
    console.log('[Server] Server closed');
    process.exit(0);
  });
});

const server = app.listen(config.server.port, config.server.host, () => {
  console.log(`[Server] Started on http://${config.server.host}:${config.server.port}`);
  console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
export { jobManager };
