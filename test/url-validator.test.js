import { test } from 'node:test';
import assert from 'node:assert';
import { validateUrl, isAllowedDomain } from '../src/core/url-validator.js';

test('URL Validator - Basic validation', async (t) => {
  await t.test('should validate correct URL', () => {
    const result = validateUrl('https://www.youtube.com/watch?v=abc123');
    assert.ok(result.normalized);
    assert.strictEqual(result.hostname, 'www.youtube.com');
  });

  await t.test('should add protocol if missing', () => {
    const result = validateUrl('youtube.com/watch?v=abc123');
    assert.ok(result.normalized.startsWith('https://'));
  });

  await t.test('should throw on empty URL', () => {
    assert.throws(() => validateUrl(''));
  });

  await t.test('should throw on invalid URL', () => {
    assert.throws(() => validateUrl('not a valid url'));
  });
});

test('URL Validator - Domain allowlist', async (t) => {
  await t.test('should recognize YouTube domains', () => {
    const result = isAllowedDomain('www.youtube.com');
    assert.strictEqual(result.allowed, true);
    assert.strictEqual(result.platform, 'youtube');
  });

  await t.test('should recognize youtu.be shortlink', () => {
    const result = isAllowedDomain('youtu.be');
    assert.strictEqual(result.allowed, true);
    assert.strictEqual(result.platform, 'youtube');
  });

  await t.test('should reject unknown domains', () => {
    const result = isAllowedDomain('example.com');
    assert.strictEqual(result.allowed, false);
  });
});
