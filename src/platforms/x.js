import PlatformAdapter from './base.js';
import { validateUrlForPlatform } from '../core/url-validator.js';
import { DownloadError } from '../core/errors.js';

export class XAdapter extends PlatformAdapter {
  constructor() {
    super('x');
    this.xRegex = /^(?:https?:\/\/)?(?:www\.)?(?:x\.com|twitter\.com)\/.+/i;
    this.tweetIdRegex = /(?:x\.com|twitter\.com)\/\w+\/status\/([0-9]+)|(?:x\.com|twitter\.com)\/.*\/(?:video|photo)\/([0-9]+)/;
  }

  detect(url) {
    return this.xRegex.test(url);
  }

  validate(url) {
    const parsed = validateUrlForPlatform(url, 'x');
    
    // Extract tweet ID dari X/Twitter URL
    const tweetIdMatch = url.match(this.tweetIdRegex);
    
    if (!tweetIdMatch) {
      throw new DownloadError('Could not extract tweet ID from X/Twitter URL', { url });
    }

    return {
      ...parsed,
      tweetId: tweetIdMatch[1] || tweetIdMatch[2],
    };
  }

  async getMetadata(url) {
    const validated = this.validate(url);
    
    return {
      platform: 'x',
      url: validated.normalized,
      tweetId: validated.tweetId,
      formats: [
        { id: 'best', label: 'Best Quality', description: 'Video dengan kualitas terbaik' },
        { id: 'best_video', label: 'Video Only', description: 'Hanya video tanpa audio' },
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
      case 'best_video':
        args.push('-f', 'bv[vcodec!=none]/bv');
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
    
    if (errorMessage.includes('protected') || errorMessage.includes('Protected')) {
      return { ...base, code: 'ACCOUNT_PROTECTED', message: 'Account is protected' };
    }
    if (errorMessage.includes('private') || errorMessage.includes('Private')) {
      return { ...base, code: 'TWEET_PRIVATE', message: 'Tweet is private' };
    }
    if (errorMessage.includes('removed') || errorMessage.includes('Removed')) {
      return { ...base, code: 'TWEET_REMOVED', message: 'Tweet has been removed' };
    }
    if (errorMessage.includes('unavailable') || errorMessage.includes('Unavailable')) {
      return { ...base, code: 'TWEET_UNAVAILABLE', message: 'Tweet is unavailable' };
    }
    
    return base;
  }
}

export default XAdapter;
