import { test } from 'node:test';
import assert from 'node:assert';
import { TikTokAdapter } from '../src/platforms/tiktok.js';
import { toFriendlyMessage } from '../src/core/errors.js';

test('TikTok adapter dan pesan error', async (t) => {
  const adapter = new TikTokAdapter();
  const url = 'https://vt.tiktok.com/ZS123456/';

  await t.test('best_nowm tidak memakai flag --no-watermark yang tidak ada di yt-dlp', () => {
    const args = adapter.buildDownloadArgs(url, 'best_nowm', { outputPath: './tmp/downloads' });
    assert.ok(!args.includes('--no-watermark'));
    const fIdx = args.indexOf('-f');
    assert.ok(fIdx > -1);
    assert.match(args[fIdx + 1], /format_note!=watermarked/);
  });

  await t.test('error mentah yt-dlp tidak diteruskan ke pesan user', () => {
    const raw = 'yt-dlp exited with code 2: Usage: yt-dlp [OPTIONS] URL\n\nyt-dlp: error: no such option: --no-watermark';
    const parsed = adapter.parseDownloadError(raw);
    assert.doesNotMatch(parsed.message, /usage|no such option|yt-dlp/i);

    const generic = toFriendlyMessage('ERROR: [TikTok] Unable to extract webpage video data');
    assert.doesNotMatch(generic, /yt-dlp|ERROR:/i);
  });
});
