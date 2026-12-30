// src/tools/registry.js
// Tool registry for UNISAFE Phase 2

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

export const CATEGORIES = [...new Set(TOOLS.map(t => t.category))];

export function getStableTools() {
  return TOOLS.filter(t => t.status === 'stable');
}

/**
 * Search tools by query string across name, description, and keywords.
 * Case-insensitive partial match.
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
