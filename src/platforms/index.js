import YouTubeAdapter from './youtube.js';
import TikTokAdapter from './tiktok.js';
import InstagramAdapter from './instagram.js';
import FacebookAdapter from './facebook.js';
import XAdapter from './x.js';
import { UnsupportedPlatformError } from '../core/errors.js';

const adapters = [
  new YouTubeAdapter(),
  new TikTokAdapter(),
  new InstagramAdapter(),
  new FacebookAdapter(),
  new XAdapter(),
];

export const platformRegistry = {
  adapters,
  
  /**
   * Deteksi platform dari URL
   * @param {string} url - URL untuk dideteksi
   * @returns {Object} { platform: string, adapter: PlatformAdapter }
   */
  detectPlatform(url) {
    for (const adapter of adapters) {
      if (adapter.detect(url)) {
        return { platform: adapter.name, adapter };
      }
    }
    throw new UnsupportedPlatformError(url);
  },

  /**
   * Daftar semua platform yang didukung
   * @returns {Array<string>} nama platform
   */
  listPlatforms() {
    return adapters.map(a => a.name);
  },

  /**
   * Dapatkan adapter berdasarkan nama platform
   * @param {string} name - nama platform
   * @returns {PlatformAdapter|null}
   */
  getAdapter(name) {
    return adapters.find(a => a.name === name) || null;
  },

  /**
   * Daftarkan adapter baru (untuk TikTok, Instagram, FB, X di masa depan)
   * @param {PlatformAdapter} adapter
   */
  registerAdapter(adapter) {
    if (!adapter.name || typeof adapter.detect !== 'function') {
      throw new Error('Invalid adapter: must have name and detect() method');
    }
    // Jangan duplikat
    if (this.adapters.find(a => a.name === adapter.name)) {
      console.warn(`Adapter '${adapter.name}' already registered, skipping`);
      return;
    }
    this.adapters.push(adapter);
  },
};

export default platformRegistry;
