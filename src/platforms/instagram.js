import PlatformAdapter from './base.js';
import { validateUrlForPlatform } from '../core/url-validator.js';
import { DownloadError } from '../core/errors.js';

export class InstagramAdapter extends PlatformAdapter {
  constructor() {
    super('instagram');
    this.instagramRegex = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/.+/i;
    this.postIdRegex = /(?:instagram\.com\/(?:p|reel|tv)\/|instagram\.com\/\w+\/)([a-zA-Z0-9_-]+)/;
  }

  detect(url) {
    return this.instagramRegex.test(url);
  }

  validate(url) {
    const parsed = validateUrlForPlatform(url, 'instagram');
    
    // Extract post ID dari Instagram URL
    const postIdMatch = url.match(this.postIdRegex);
    
    if (!postIdMatch || !postIdMatch[1]) {
      throw new DownloadError('Could not extract post ID from Instagram URL', { url });
    }

    return {
      ...parsed,
      postId: postIdMatch[1],
    };
  }

  async getMetadata(url) {
    const validated = this.validate(url);
    
    return {
      platform: 'instagram',
      url: validated.normalized,
      postId: validated.postId,
      formats: [
        { id: 'best', label: 'Best Quality', description: 'Video/Foto dengan kualitas terbaik' },
        { id: 'best_video', label: 'Video Only', description: 'Hanya video (untuk carousel/reels)' },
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
      return { ...base, code: 'VIDEO_PRIVATE', message: 'Video/Post is private' };
    }
    if (errorMessage.includes('removed') || errorMessage.includes('Removed')) {
      return { ...base, code: 'VIDEO_REMOVED', message: 'Post has been removed' };
    }
    if (errorMessage.includes('Login required') || errorMessage.includes('login')) {
      return { ...base, code: 'LOGIN_REQUIRED', message: 'Login required to access this post' };
    }
    
    return base;
  }
}

export default InstagramAdapter;
