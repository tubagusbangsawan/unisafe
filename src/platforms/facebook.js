import PlatformAdapter from './base.js';
import { validateUrlForPlatform } from '../core/url-validator.js';
import { DownloadError } from '../core/errors.js';

export class FacebookAdapter extends PlatformAdapter {
  constructor() {
    super('facebook');
    this.facebookRegex = /^(?:https?:\/\/)?(?:www\.)?(?:facebook\.com|fb\.watch)\/.+/i;
    this.videoIdRegex = /(?:video\.php\?v=|\/videos\/)([0-9]+)|(?:fb\.watch\/|facebook\.com\/watch)(?:\?|(?:v=))([a-zA-Z0-9]+)/;
  }

  detect(url) {
    return this.facebookRegex.test(url);
  }

  validate(url) {
    const parsed = validateUrlForPlatform(url, 'facebook');
    
    // Extract video ID dari Facebook URL
    const videoIdMatch = url.match(this.videoIdRegex);
    
    if (!videoIdMatch) {
      throw new DownloadError('Could not extract video ID from Facebook URL', { url });
    }

    return {
      ...parsed,
      videoId: videoIdMatch[1] || videoIdMatch[2],
    };
  }

  async getMetadata(url) {
    const validated = this.validate(url);
    
    return {
      platform: 'facebook',
      url: validated.normalized,
      videoId: validated.videoId,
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
    
    if (errorMessage.includes('private') || errorMessage.includes('Private')) {
      return { ...base, code: 'VIDEO_PRIVATE', message: 'Video is private' };
    }
    if (errorMessage.includes('removed') || errorMessage.includes('Removed')) {
      return { ...base, code: 'VIDEO_REMOVED', message: 'Video has been removed' };
    }
    if (errorMessage.includes('unavailable') || errorMessage.includes('Unavailable')) {
      return { ...base, code: 'VIDEO_UNAVAILABLE', message: 'Video is unavailable' };
    }
    
    return base;
  }
}

export default FacebookAdapter;
