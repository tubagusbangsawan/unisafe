import { test } from 'node:test';
import assert from 'node:assert';
import { JobManager } from '../src/core/jobs.js';

test('Job Manager', async (t) => {
  const jobManager = new JobManager();

  await t.test('should create a job', () => {
    const job = jobManager.createJob('https://youtube.com/watch?v=abc', 'youtube', 'best');
    assert.ok(job.id);
    assert.strictEqual(job.status, 'pending');
    assert.strictEqual(job.progress, 0);
  });

  await t.test('should retrieve job by ID', () => {
    const job = jobManager.createJob('https://youtube.com/watch?v=xyz', 'youtube', 'best');
    const retrieved = jobManager.getJob(job.id);
    assert.deepStrictEqual(retrieved, job);
  });

  await t.test('should update job', () => {
    const job = jobManager.createJob('https://youtube.com/watch?v=def', 'youtube', 'best');
    job.updateProgress(50, 'Half done');
    assert.strictEqual(job.progress, 50);
    assert.strictEqual(job.message, 'Half done');
  });

  await t.test('should mark job as downloading', () => {
    const job = jobManager.createJob('https://youtube.com/watch?v=ghi', 'youtube', 'best');
    job.markDownloading();
    assert.strictEqual(job.status, 'downloading');
  });

  await t.test('should mark job as completed', () => {
    const job = jobManager.createJob('https://youtube.com/watch?v=jkl', 'youtube', 'best');
    job.markCompleted('video.webm', 123456);
    assert.strictEqual(job.status, 'completed');
    assert.strictEqual(job.progress, 100);
    assert.strictEqual(job.filename, 'video.webm');
  });

  await t.test('should list non-expired jobs', () => {
    jobManager.createJob('https://youtube.com/watch?v=mno', 'youtube', 'best');
    const jobs = jobManager.listJobs();
    assert.ok(Array.isArray(jobs));
    assert.ok(jobs.length > 0);
  });

  await t.test('should delete job', () => {
    const job = jobManager.createJob('https://youtube.com/watch?v=pqr', 'youtube', 'best');
    jobManager.deleteJob(job.id);
    const retrieved = jobManager.getJob(job.id);
    assert.strictEqual(retrieved, undefined);
  });

  jobManager.stopCleanupInterval();
});
