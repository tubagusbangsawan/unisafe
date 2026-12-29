import { ValidationError, UnsupportedPlatformError } from './errors.js';
import { config } from '../config.js';

export function validateUrl(url) {
  if (!url || typeof url !== 'string') {
    throw new ValidationError('URL must be a non-empty string');
  }

  if (url.length > config.limits.maxUrlLength) {
    throw new ValidationError(`URL exceeds maximum length of ${config.limits.maxUrlLength}`);
  }

  let parsed;
  try {
    // Tambah protocol jika belum ada
    const urlWithProtocol = url.startsWith('http') ? url : `https://${url}`;
    parsed = new URL(urlWithProtocol);
  } catch (err) {
    throw new ValidationError('Invalid URL format', { url, error: err.message });
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new ValidationError('Only HTTP and HTTPS URLs are allowed', { protocol: parsed.protocol });
  }

  return {
    original: url,
    normalized: parsed.href,
    hostname: parsed.hostname,
    protocol: parsed.protocol,
  };
}

export function isAllowedDomain(hostname) {
  for (const [platform, domains] of Object.entries(config.allowedDomains)) {
    for (const domain of domains) {
      if (hostname === domain || hostname.endsWith('.' + domain)) {
        return { allowed: true, platform };
      }
    }
  }
  return { allowed: false, platform: null };
}

export function sanitizeUrl(url) {
  const parsed = new URL(url);
  // Hapus parameter tracking
  parsed.search = '';
  return parsed.href;
}

export function validateUrlForPlatform(url, platformName) {
  const parsed = validateUrl(url);
  const domainCheck = isAllowedDomain(parsed.hostname);

  if (!domainCheck.allowed) {
    throw new UnsupportedPlatformError(url);
  }

  if (domainCheck.platform !== platformName) {
    throw new ValidationError('URL does not match the specified platform', {
      url,
      platformName,
      detectedPlatform: domainCheck.platform,
    });
  }

  return parsed;
}
