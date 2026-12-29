export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message, details = {}) {
    super(message, 400, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found', details = {}) {
    super(message, 404, 'NOT_FOUND', details);
    this.name = 'NotFoundError';
  }
}

export class PlatformError extends AppError {
  constructor(message, details = {}) {
    super(message, 400, 'PLATFORM_ERROR', details);
    this.name = 'PlatformError';
  }
}

export class DownloadError extends AppError {
  constructor(message, details = {}) {
    super(message, 400, 'DOWNLOAD_ERROR', details);
    this.name = 'DownloadError';
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Rate limit exceeded', retryAfter = 60) {
    super(message, 429, 'RATE_LIMIT_EXCEEDED');
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

export class UnsupportedPlatformError extends AppError {
  constructor(url) {
    super('Platform not supported or URL invalid', 400, 'UNSUPPORTED_PLATFORM', { url });
    this.name = 'UnsupportedPlatformError';
  }
}

/**
 * Ubah error teknis mentah (stderr yt-dlp, kode shell, usage text) menjadi pesan singkat yang enak dibaca user.
 * Detail mentah tetap ada di log server, tidak dikirim ke UI.
 */
export function toFriendlyMessage(raw = '', platform = '') {
  const msg = String(raw || '').toLowerCase();

  if (!raw) return 'Unduhan gagal. Coba ulangi beberapa saat lagi.';
  if (msg.includes('no such option') || msg.includes('usage:') || msg.includes('syntax error')) {
    return 'Pengaturan format tidak sesuai. Silakan pilih format lain.';
  }
  if (msg.includes('unable to extract') || msg.includes('extraction failed') || msg.includes('unable to download webpage')) {
    return 'Gagal mengambil data video dari platform. Biasanya sementara, coba ulangi sekali lagi.';
  }
  if (msg.includes('private') || msg.includes('login_required') || msg.includes('account suspended')) {
    return 'Konten ini privat atau akunnya dibatasi, jadi tidak bisa diunduh.';
  }
  if (msg.includes('suspended')) {
    return 'Akun pemilik video sedang ditangguhkan.';
  }
  if (msg.includes('removed') || msg.includes('not available') || msg.includes('video unavailable') ||
      msg.includes('does not exist') || msg.includes('deleted') || msg.includes('404')) {
    return 'Video tidak ditemukan atau sudah dihapus oleh pengunggah.';
  }
  if (msg.includes('sign in to confirm') || msg.includes('confirm your age') || msg.includes('login required') ||
      msg.includes('log in to') || msg.includes('cookies-from-browser') || msg.includes('use cookies')) {
    return 'Platform sedang meminta verifikasi keamanan. Coba lagi nanti atau pilih video lain.';
  }
  if (msg.includes('timed out') || msg.includes('timeout') || msg.includes('connection') ||
      msg.includes('network') || msg.includes('temporarily unavailable') || msg.includes('503') || msg.includes('502')) {
    return 'Koneksi ke server platform terputus. Coba lagi beberapa saat lagi.';
  }
  if (msg.includes('403') || msg.includes('429') || msg.includes('rate') || msg.includes('forbidden')) {
    return 'Akses ke platform sedang dibatasi sementara. Coba lagi dalam beberapa menit.';
  }
  if (msg.includes('unsupported url')) {
    return 'Link ini tidak didukung. Pastikan link video-nya benar dan lengkap.';
  }
  if (msg.includes('abort')) {
    return 'Unduhan dibatalkan.';
  }

  if (platform) return `Gagal mengunduh dari ${platform}. Coba format lain atau ulangi lagi.`;
  return 'Gagal mengunduh video. Coba format lain atau ulangi beberapa saat lagi.';
}

export function errorToJSON(error) {
  if (error instanceof AppError) {
    return {
      error: error.code,
      message: error.message,
      statusCode: error.statusCode,
      details: error.details,
    };
  }
  return {
    error: 'INTERNAL_ERROR',
    message: error.message || 'An unexpected error occurred',
    statusCode: 500,
  };
}
