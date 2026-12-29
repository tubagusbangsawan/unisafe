import PlatformAdapter from './base.js';
import { validateUrlForPlatform } from '../core/url-validator.js';
import { DownloadError } from '../core/errors.js';

export class YouTubeAdapter extends PlatformAdapter {
  constructor() {
    super('youtube');
    this.youtubeRegex = /^(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be)\/.+/i;
    this.videoIdRegex = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/;
  }

  detect(url) {
    return this.youtubeRegex.test(url);
  }

  validate(url) {
    const parsed = validateUrlForPlatform(url, 'youtube');
    const videoIdMatch = url.match(this.videoIdRegex);
    
    if (!videoIdMatch || !videoIdMatch[1]) {
      throw new DownloadError('Could not extract video ID from YouTube URL', { url });
    }

    return {
      ...parsed,
      videoId: videoIdMatch[1],
      cleanUrl: `https://www.youtube.com/watch?v=${videoIdMatch[1]}`,
    };
  }

  async getMetadata(url) {
    const validated = this.validate(url);
    
    return {
      platform: 'youtube',
      url: validated.cleanUrl,
      videoId: validated.videoId,
      formats: [
        // Video + Audio - MP4
        { id: 'best_4k_mp4', label: '4K MP4', description: '4K + audio terbaik, MP4', category: 'video', resolution: '4K', container: 'mp4' },
        { id: 'best_2k_mp4', label: '2K MP4', description: '2K + audio terbaik, MP4', category: 'video', resolution: '2K', container: 'mp4' },
        { id: 'best_1080_mp4', label: '1080p MP4', description: '1080p + audio terbaik, MP4', category: 'video', resolution: '1080p', container: 'mp4' },
        { id: 'hd_720_mp4', label: '720p MP4', description: '720p + audio, MP4', category: 'video', resolution: '720p', container: 'mp4' },
        { id: 'hd_480_mp4', label: '480p MP4', description: '480p + audio, MP4', category: 'video', resolution: '480p', container: 'mp4' },
        { id: 'hd_360_mp4', label: '360p MP4', description: '360p + audio, MP4', category: 'video', resolution: '360p', container: 'mp4' },
        
        // Video + Audio - MKV
        { id: 'best_4k_mkv', label: '4K MKV', description: '4K + audio terbaik, MKV', category: 'video', resolution: '4K', container: 'mkv' },
        { id: 'best_1080_mkv', label: '1080p MKV', description: '1080p + audio terbaik, MKV', category: 'video', resolution: '1080p', container: 'mkv' },
        { id: 'hd_720_mkv', label: '720p MKV', description: '720p + audio, MKV', category: 'video', resolution: '720p', container: 'mkv' },
        
        // Video + Audio - WebM
        { id: 'best_1080_webm', label: '1080p WebM', description: '1080p + audio, WebM', category: 'video', resolution: '1080p', container: 'webm' },
        { id: 'hd_720_webm', label: '720p WebM', description: '720p + audio, WebM', category: 'video', resolution: '720p', container: 'webm' },
        
        // Video + Audio - MOV
        { id: 'best_1080_mov', label: '1080p MOV', description: '1080p + audio, MOV', category: 'video', resolution: '1080p', container: 'mov' },
        
        // Audio formats
        { id: 'audio_mp3', label: 'MP3 Audio', description: 'Audio 192 kbps, MP3', category: 'audio', format: 'mp3' },
        { id: 'audio_m4a', label: 'M4A Audio', description: 'Audio AAC, M4A', category: 'audio', format: 'm4a' },
        { id: 'audio_wav', label: 'WAV Audio', description: 'Audio lossless, WAV', category: 'audio', format: 'wav' },
        { id: 'audio_aac', label: 'AAC Audio', description: 'Audio AAC 128 kbps', category: 'audio', format: 'aac' },
        
        // Legacy
        { id: 'best', label: 'Best (Auto)', description: 'Kualitas terbaik, format otomatis', category: 'other' },
      ],
    };
  }

  buildDownloadArgs(url, format, options = {}) {
    const validated = this.validate(url);
    const args = [validated.cleanUrl];

    // Output template
    if (options.outputPath) {
      args.push('-o', `${options.outputPath}/%(title)s.%(ext)s`);
    } else {
      args.push('-o', './tmp/downloads/%(title)s.%(ext)s');
    }
    
    // Format selection with resolution and container
    switch (format) {
      // 4K MP4
      case 'best_4k_mp4':
        args.push('-f', 'bv[height<=2160]+ba/b[height<=2160]');
        args.push('--merge-output-format', 'mp4');
        break;
      // 2K MP4
      case 'best_2k_mp4':
        args.push('-f', 'bv[height<=1440]+ba/b[height<=1440]');
        args.push('--merge-output-format', 'mp4');
        break;
      // 1080p MP4
      case 'best_1080_mp4':
        args.push('-f', 'bv[height<=1080]+ba/b[height<=1080]');
        args.push('--merge-output-format', 'mp4');
        break;
      // 720p MP4
      case 'hd_720_mp4':
        args.push('-f', 'bv[height<=720]+ba/b[height<=720]');
        args.push('--merge-output-format', 'mp4');
        break;
      // 480p MP4
      case 'hd_480_mp4':
        args.push('-f', 'bv[height<=480]+ba/b[height<=480]');
        args.push('--merge-output-format', 'mp4');
        break;
      // 360p MP4
      case 'hd_360_mp4':
        args.push('-f', 'bv[height<=360]+ba/b[height<=360]');
        args.push('--merge-output-format', 'mp4');
        break;
      
      // 4K MKV
      case 'best_4k_mkv':
        args.push('-f', 'bv[height<=2160]+ba/b[height<=2160]');
        args.push('--merge-output-format', 'mkv');
        break;
      // 1080p MKV
      case 'best_1080_mkv':
        args.push('-f', 'bv[height<=1080]+ba/b[height<=1080]');
        args.push('--merge-output-format', 'mkv');
        break;
      // 720p MKV
      case 'hd_720_mkv':
        args.push('-f', 'bv[height<=720]+ba/b[height<=720]');
        args.push('--merge-output-format', 'mkv');
        break;
      
      // 1080p WebM
      case 'best_1080_webm':
        args.push('-f', 'bv[height<=1080]+ba/b[height<=1080]');
        args.push('--merge-output-format', 'webm');
        break;
      // 720p WebM
      case 'hd_720_webm':
        args.push('-f', 'bv[height<=720]+ba/b[height<=720]');
        args.push('--merge-output-format', 'webm');
        break;
      
      // 1080p MOV
      case 'best_1080_mov':
        args.push('-f', 'bv[height<=1080]+ba/b[height<=1080]');
        args.push('--merge-output-format', 'mov');
        break;
      
      // Audio formats
      case 'audio_mp3':
        args.push('-f', 'ba[acodec!=none]/ba');
        args.push('-x');
        args.push('--audio-format', 'mp3');
        args.push('--audio-quality', '192');
        break;
      case 'audio_m4a':
        args.push('-f', 'ba[acodec!=none]/ba');
        args.push('-x');
        args.push('--audio-format', 'm4a');
        args.push('--audio-quality', '192');
        break;
      case 'audio_wav':
        args.push('-f', 'ba[acodec!=none]/ba');
        args.push('-x');
        args.push('--audio-format', 'wav');
        break;
      case 'audio_aac':
        args.push('-f', 'ba[acodec!=none]/ba');
        args.push('-x');
        args.push('--audio-format', 'aac');
        args.push('--audio-quality', '128');
        break;
      
      // Legacy
      case 'best':
        args.push('-f', 'bv+ba/b');
        break;
      default:
        args.push('-f', 'bv+ba/b');
    }

    // Download subtitle jika diminta
    if (options.downloadSubtitle) {
      args.push('--write-subs');
      args.push('--sub-langs', options.subtitleLang || 'en');
    }

    // Download thumbnail jika diminta
    if (options.downloadThumbnail) {
      args.push('--write-thumbnail');
    }

    return args;
  }

  parseDownloadError(errorMessage) {
    const base = super.parseDownloadError(errorMessage);
    
    // Parsing error khusus YouTube
    if (errorMessage.includes('private')) {
      return { ...base, code: 'VIDEO_PRIVATE', message: 'Video YouTube ini privat dan tidak bisa diunduh.' };
    }
    if (errorMessage.includes('age-restricted')) {
      return { ...base, code: 'AGE_RESTRICTED', message: 'Video ini dibatasi usia sehingga tidak bisa diunduh tanpa verifikasi.' };
    }
    if (errorMessage.includes('Video unavailable')) {
      return { ...base, code: 'VIDEO_UNAVAILABLE', message: 'Video YouTube tidak tersedia atau sudah dihapus.' };
    }
    if (errorMessage.includes('Sign in to confirm')) {
      return { ...base, code: 'LOGIN_REQUIRED', message: 'YouTube sedang meminta verifikasi keamanan. Coba lagi nanti.' };
    }
    
    return base;
  }
}

export default YouTubeAdapter;
