// src/tools/utils.js - Shared utilities

export function validateFileName(name) {
  if (!name || typeof name !== 'string') return 'download';
  // Remove path traversal characters
  let sanitized = name.replace(/[\\/\\:*?"<>|]/g, '_');
  // Remove leading/trailing dots and spaces
  sanitized = sanitized.replace(/^\.+|\.+$/g, '');
  // Limit length
  if (sanitized.length > 200) sanitized = sanitized.substring(0, 200);
  return sanitized || 'download';
}

export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + units[i];
}

export function debounce(fn, ms) {
  let timer;
  return (...args) => {
  clearTimeout(timer);
  timer = setTimeout(() => fn(...args), ms);
  };
}
