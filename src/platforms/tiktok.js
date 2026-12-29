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
        { id: 'best_nowm', label: 'Best (No Watermark)', description: 'Video tanpa watermark, MP4', category: 'video' },
        { id: 'best', label: 'Best Quality (Watermark)', description: 'Versi original dengan watermark', category: 'video' },
        { id: 'audio', label: 'Audio Only', description: 'Hanya audio (MP3)', category: 'audio' },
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
        // yt-dlp tidak punya flag --no-watermark. Format 'download' di TikTok adalah versi watermark,
        // sedangkan stream h264/bytevc1 (format_note bukan 'watermarked') adalah versi tanpa watermark.
        // Utamakan h264 (avc) agar bisa diputar di HP maupun browser mana pun.
        args.push('-f', 'b[format_note!=watermarked][vcodec^=avc]/b[format_note!=watermarked]/b');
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
      return { ...base, code: 'VIDEO_PRIVATE', message: 'Video TikTok ini privat dan tidak bisa diunduh.' };
    }
    if (errorMessage.includes('removed') || errorMessage.includes('Removed')) {
      return { ...base, code: 'VIDEO_REMOVED', message: 'Video TikTok sudah dihapus oleh pengunggah.' };
    }
    if (errorMessage.includes('suspended') || errorMessage.includes('Suspended')) {
      return { ...base, code: 'ACCOUNT_SUSPENDED', message: 'Akun TikTok pemilik video sedang ditangguhkan.' };
    }
    
    return base;
  }
}

export default TikTokAdapter;
