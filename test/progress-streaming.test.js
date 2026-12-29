import { test } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Downloader } from '../src/core/downloader.js';
import { config } from '../src/config.js';

test('progres yt-dlp mengalir bertahap dan tidak menampilkan pesan internal backend', async () => {
  const payload = Buffer.alloc(1024 * 1024, 7);
  const server = http.createServer((req, res) => {
    const range = req.headers.range;
    const start = range ? Number(range.match(/bytes=(\d+)-/)?.[1] || 0) : 0;
    const chunk = payload.subarray(start);
    const status = range ? 206 : 200;
    res.writeHead(status, {
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${payload.length - 1}/${payload.length}`,
      'Content-Length': chunk.length,
    });

    let offset = 0;
    const timer = setInterval(() => {
      const end = Math.min(chunk.length, offset + 64 * 1024);
      res.write(chunk.subarray(offset, end));
      offset = end;
      if (offset >= chunk.length) {
        clearInterval(timer);
        res.end();
      }
    }, 20);
    res.on('close', () => clearInterval(timer));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/sample.mp4`;
  const outDir = mkdtempSync(join(tmpdir(), 'unisafe-progress-'));
  const updates = [];

  try {
    const downloader = new Downloader();
    const result = await downloader.download(url, [url, '-o', join(outDir, 'sample.%(ext)s')], {
      outputPath: outDir,
      onProgress: (progress, message) => updates.push({ progress, message }),
    });

    assert.equal(result.filesize, payload.length);
    const percentages = updates.map(u => u.progress);
    const distinct = [...new Set(percentages)];
    assert.ok(distinct.length >= 5, `progres harus naik bertahap, dapat: ${distinct.join(',')}`);
    assert.deepEqual(percentages, [...percentages].sort((a, b) => a - b));
    assert.equal(percentages.at(-1), 100);
    assert.ok(
      updates.every(u => !/mengirim file|ke browser|backend|\[download\]|yt-dlp/i.test(u.message)),
      'tidak ada pesan internal backend yang dikirim ke UI',
    );
  } finally {
    server.close();
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('versi aplikasi v3.0.0 konsisten', () => {
  assert.equal(config.version, '3.0.0');
});
