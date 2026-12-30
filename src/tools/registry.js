// src/tools/registry.js
// Tool registry for UNISAFE Phase 2 — ESM

export const TOOLS = [
  {
  id: 'youtube-downloader',
  slug: 'youtube-downloader',
  name: 'YouTube Downloader',
  category: 'video',
  description: 'Download YouTube videos in various formats and qualities.',
  keywords: ['youtube', 'video', 'download', 'mp4', 'mp3'],
  status: 'stable',
  inputType: 'url',
  processingMode: 'server',
  route: '#download-tools',
  view: null
  }
];

// Derive unique categories from tools
export const CATEGORIES = [...new Set(TOOLS.map(t => t.category))];

/**
 * Return only stable tools (visible in the catalog).
 */
export function getStableTools() {
  return TOOLS.filter(t => t.status === 'stable');
}

/**
 * Search tools by query string (case-insensitive).
 * Searches across name, description, and keywords.
 */
export function searchTools(query) {
  if (!query) return TOOLS;
  const q = query.toLowerCase();
  return TOOLS.filter(t =>
  t.name.toLowerCase().includes(q) ||
  t.description.toLowerCase().includes(q) ||
  t.keywords.some(k => k.toLowerCase().includes(q))
  );
}

/**
 * Filter tools by category.
 */
export function filterByCategory(category) {
  if (!category || category === 'all') return TOOLS;
  return TOOLS.filter(t => t.category === category);
}
