import { test } from 'node:test';
import assert from 'node:assert';
import { platformRegistry } from '../src/platforms/index.js';

test('Platform Detection', async (t) => {
  await t.test('should detect YouTube long URL', () => {
    const result = platformRegistry.detectPlatform('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    assert.strictEqual(result.platform, 'youtube');
  });

  await t.test('should detect YouTube short URL', () => {
    const result = platformRegistry.detectPlatform('https://youtu.be/dQw4w9WgXcQ');
    assert.strictEqual(result.platform, 'youtube');
  });

  await t.test('should detect YouTube without protocol', () => {
    const result = platformRegistry.detectPlatform('youtube.com/watch?v=abc123');
    assert.strictEqual(result.platform, 'youtube');
  });

  await t.test('should throw on unsupported URL', () => {
    assert.throws(() => platformRegistry.detectPlatform('https://example.com/video'));
  });

  await t.test('should list platforms', () => {
    const platforms = platformRegistry.listPlatforms();
    assert.ok(Array.isArray(platforms));
    assert.ok(platforms.includes('youtube'));
  });

  await t.test('should get adapter by name', () => {
    const adapter = platformRegistry.getAdapter('youtube');
    assert.ok(adapter);
    assert.strictEqual(adapter.name, 'youtube');
  });
});
