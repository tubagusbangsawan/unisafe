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
