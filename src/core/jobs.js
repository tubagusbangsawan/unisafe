import { randomUUID } from 'crypto';
import { config } from '../config.js';

export class Job {
  constructor(url, platform, format) {
    this.id = randomUUID();
    this.url = url;
    this.platform = platform;
    this.format = format;
    this.status = 'pending'; // pending, downloading, completed, failed, cancelled
    this.progress = 0; // 0-100
    this.message = '';
    this.filename = null;
    this.filepath = null;
    this.filesize = null;
    this.error = null;
    this.startedAt = Date.now();
    this.completedAt = null;
    this.expiresAt = Date.now() + config.limits.maxJobRetention * 1000;
  }

  updateProgress(progress, message = '') {
    this.progress = Math.min(100, Math.max(0, progress));
    if (message) this.message = message;
  }

  markDownloading() {
    this.status = 'downloading';
  }

  markCompleted(filename, filesize, filepath = null) {
    this.status = 'completed';
    this.progress = 100;
    this.filename = filename;
    this.filepath = filepath;
    this.filesize = filesize;
    this.completedAt = Date.now();
  }

  markFailed(error) {
    this.status = 'failed';
    this.error = typeof error === 'string' ? { message: error } : error;
    this.completedAt = Date.now();
  }

  markCancelled() {
    this.status = 'cancelled';
    this.completedAt = Date.now();
  }

  isExpired() {
    return Date.now() > this.expiresAt;
  }

  toJSON() {
    return {
      id: this.id,
      url: this.url,
      platform: this.platform,
      format: this.format,
      status: this.status,
      progress: this.progress,
      message: this.message,
      filename: this.filename,
      filesize: this.filesize,
      error: this.error,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      expiresAt: this.expiresAt,
    };
  }
}

export class JobManager {
  constructor() {
    this.jobs = new Map();
    this.activeDownloads = new Map(); // id -> AbortController
    this.startCleanupInterval();
  }

  createJob(url, platform, format) {
    const job = new Job(url, platform, format);
    this.jobs.set(job.id, job);
    return job;
  }

  getJob(id) {
    return this.jobs.get(id);
  }

  listJobs() {
    return Array.from(this.jobs.values())
      .filter(j => !j.isExpired())
      .map(j => j.toJSON());
  }

  updateJob(id, updates) {
    const job = this.jobs.get(id);
    if (!job) return null;
    Object.assign(job, updates);
    return job;
  }

  deleteJob(id) {
    this.jobs.delete(id);
    this.activeDownloads.delete(id);
  }

  setDownloadController(jobId, controller) {
    this.activeDownloads.set(jobId, controller);
  }

  getDownloadController(jobId) {
    return this.activeDownloads.get(jobId);
  }

  cancelDownload(jobId) {
    const controller = this.activeDownloads.get(jobId);
    if (controller) {
      controller.abort();
      this.activeDownloads.delete(jobId);
    }
  }

  /**
   * Jalankan pembersihan job yang kedaluwarsa
   */
  startCleanupInterval() {
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      const expired = [];

      for (const [id, job] of this.jobs.entries()) {
        if (job.isExpired()) {
          expired.push(id);
        }
      }

      expired.forEach(id => {
        this.deleteJob(id);
        console.log(`[Cleanup] Job ${id} expired and deleted`);
      });
    }, 60000); // cleanup setiap 1 menit
  }

  stopCleanupInterval() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }
}

export default JobManager;
