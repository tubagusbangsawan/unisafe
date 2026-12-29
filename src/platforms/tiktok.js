import PlatformAdapter from './base.js';
import { validateUrlForPlatform } from '../core/url-validator.js';
import { DownloadError } from '../core/errors.js';

export class TikTokAdapter extends PlatformAdapter {
  constructor() {
    super('tiktok');
    this.tiktokRegex = /^(?:https?:\/\/)?(?:www\.)?(?:vm\.|vt\.)?tiktok\.com\/.+/i;
    this.videoIdRegex = /(?:video\/|vm\.tiktok\.com\/|vt\.tiktok\.com\/)([a-zA-Z0-9]+)/;
  }

  detect(url) {
    return this.tiktokRegex.test(url);
  }

  validate(url) {
    const parsed = validateUrlForPlatform(url, 'tiktok');
    
    // Extract video ID dari berbagai format URL TikTok
    const videoIdMatch = url.match(this.videoIdRegex);
    
    if (!videoIdMatch || !videoIdMatch[1]) {
      throw new DownloadError('Could not extract video ID from TikTok URL', { url });
    }

    return {
      ...parsed,
      videoId: videoIdMatch[1],
    };
  }

  async getMetadata(url) {
    const validated = this.validate(url);
    
    return {
      platform: 'tiktok',
      url: validated.normalized,
      videoId: validated.videoId,
      formats: [
        { id: 'best', label: 'Best Quality', description: 'Video dengan watermark (kualitas terbaik)' },
        { id: 'best_nowm', label: 'Best (No Watermark)', description: 'Video tanpa watermark (best effort)' },
        { id: 'audio', label: 'Audio Only', description: 'Hanya audio (MP3)' },
      ],
    };
  }

  buildDownloadArgs(url, format, options = {}) {
    const validated = this.validate(url);
    const args = [validated.normalized];

    // Output template
    if (options.outputPath) {
      args.push('-o', `${options.outputPath}/%(title)s.%(ext)s`);
    } else {
      args.push('-o', './tmp/downloads/%(title)s.%(ext)s');
    }
    
    // Format selection
    switch (format) {
      case 'best':
        args.push('-f', 'best');
        break;
      case 'best_nowm':
        args.push('-f', 'best');
        args.push('--no-watermark');
        break;
      case 'audio':
        args.push('-f', 'ba[acodec!=none]/ba');
        args.push('-x');
        args.push('--audio-format', 'mp3');
        args.push('--audio-quality', '192');
        break;
      default:
        args.push('-f', 'best');
    }

    // Download subtitle jika diminta
    if (options.downloadSubtitle) {
      args.push('--write-subs');
    }

    // Download thumbnail jika diminta
    if (options.downloadThumbnail) {
      args.push('--write-thumbnail');
    }

    return args;
  }

  parseDownloadError(errorMessage) {
    const base = super.parseDownloadError(errorMessage);
    
    if (errorMessage.includes('private') || errorMessage.includes('Private')) {
      return { ...base, code: 'VIDEO_PRIVATE', message: 'Video is private' };
    }
    if (errorMessage.includes('removed') || errorMessage.includes('Removed')) {
      return { ...base, code: 'VIDEO_REMOVED', message: 'Video has been removed' };
    }
    if (errorMessage.includes('suspended') || errorMessage.includes('Suspended')) {
      return { ...base, code: 'ACCOUNT_SUSPENDED', message: 'Account suspended' };
    }
    
    return base;
  }
}

export default TikTokAdapter;
