import { toFriendlyMessage } from '../core/errors.js';

export class PlatformAdapter {
  constructor(name) {
    this.name = name;
  }

  /**
   * Deteksi apakah URL cocok dengan platform ini
   * @param {string} url - URL yang akan diperiksa
   * @returns {boolean} true jika URL cocok dengan platform
   */
  detect(url) {
    throw new Error('detect() must be implemented by subclass');
  }

  /**
   * Validasi dan normalisasi URL
   * @param {string} url - URL yang akan divalidasi
   * @returns {Object} normalized URL dan metadata
   */
  validate(url) {
    throw new Error('validate() must be implemented by subclass');
  }

  /**
   * Ambil metadata dari URL
   * @param {string} url - URL yang akan diambil metadatanya
   * @returns {Promise<Object>} metadata (judul, durasi, thumbnail, daftar format)
   */
  async getMetadata(url) {
    throw new Error('getMetadata() must be implemented by subclass');
  }

  /**
   * Build arguments untuk downloader
   * @param {string} url - URL yang akan diunduh
   * @param {string} format - format yang dipilih
   * @param {Object} options - opsi tambahan
   * @returns {Array<string>} argumen untuk yt-dlp
   */
  buildDownloadArgs(url, format, options = {}) {
    throw new Error('buildDownloadArgs() must be implemented by subclass');
  }

  /**
   * Parsing error message dari downloader
   * @param {string} errorMessage - pesan error dari downloader
   * @returns {Object} error terstruktur
   */
  parseDownloadError(errorMessage) {
    return {
      code: 'DOWNLOAD_ERROR',
      message: toFriendlyMessage(errorMessage, this.name),
      platform: this.name,
    };
  }
}

export default PlatformAdapter;
