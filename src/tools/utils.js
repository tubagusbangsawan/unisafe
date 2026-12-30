export function validateFileName(name) {
  return name.replace(/[<>:"/\\|?*]/g, '_').slice(0, 200);
}

export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function debounce(fn, ms) {
  let t;
  return (...args) => {
  clearTimeout(t);
  t = setTimeout(() => fn(...args), ms);
  };
}
