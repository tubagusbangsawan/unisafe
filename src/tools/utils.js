// src/tools/utils.js

export function validateFileName(name) {
  if (!name || typeof name !== 'string') return 'file-unnamed';
  // Remove path traversal characters
  let sanitized = name.replace(/[\\/]/g, '_');
  // Remove null bytes and control characters
  sanitized = sanitized.replace(/[\x00-\x1f\x7f]/g, '');
  // Limit length
  if (sanitized.length > 200) sanitized = sanitized.substring(0, 200);
  return sanitized || 'file-unnamed';
}

export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i > 0 ? 1 : 0)} ${units[i]}`;
}

export function debounce(fn, ms) {
  let timer;
  return function(...args) {
  clearTimeout(timer);
  timer = setTimeout(() => fn.apply(this, args), ms);
  };
}
