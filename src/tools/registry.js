// src/tools/registry.js — ESM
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
  route: 'download-tools',
  view: null,
  icon: '▶️',
  },
  {
  id: 'text-converter',
  slug: 'text-converter',
  name: 'Text Converter',
  category: 'text',
  description: 'Convert text between formats (JSON, CSV, XML, Markdown).',
  keywords: ['text', 'converter', 'json', 'csv', 'xml', 'markdown'],
  status: 'planned',
  inputType: 'text',
  processingMode: 'browser',
  route: null,
  view: null,
  icon: '📝',
  },
  {
  id: 'image-compressor',
  slug: 'image-compressor',
  name: 'Image Compressor',
  category: 'image',
  description: 'Compress and optimize images for web use.',
  keywords: ['image', 'compress', 'optimize', 'webp', 'png', 'jpg'],
  status: 'planned',
  inputType: 'file',
  processingMode: 'browser',
  route: null,
  view: null,
  icon: '🖼️',
  },
  {
  id: 'pdf-merger',
  slug: 'pdf-merger',
  name: 'PDF Merger',
  category: 'utility',
  description: 'Merge multiple PDF files into a single document.',
  keywords: ['pdf', 'merge', 'combine', 'document'],
  status: 'planned',
  inputType: 'file',
  processingMode: 'server',
  route: null,
  view: null,
  icon: '📄',
  },
  {
  id: 'calculator',
  slug: 'calculator',
  name: 'Calculator',
  category: 'utility',
  description: 'Basic and scientific calculator for everyday math.',
  keywords: ['calculator', 'math', 'calculate', 'science'],
  status: 'planned',
  inputType: 'text',
  processingMode: 'browser',
  route: null,
  view: null,
  icon: '🔢',
  }
];

// Derive unique categories from tools
export const CATEGORIES = [...new Set(TOOLS.map((t) => t.category))].sort();

/**
 * Return only stable tools (visible in the catalog).
 */
export function getStableTools() {
  return TOOLS.filter((t) => t.status === 'stable');
}

/**
 * Search tools by query string (case-insensitive).
 * Searches across name, description, and keywords.
 * Only returns stable tools.
 */
export function searchTools(query) {
  if (!query || !query.trim()) return getStableTools();
  const q = query.toLowerCase().trim();
  return getStableTools().filter(
  (t) =>
  t.name.toLowerCase().includes(q) ||
  t.description.toLowerCase().includes(q) ||
  t.keywords.some((kw) => kw.toLowerCase().includes(q))
  );
}

/**
 * Filter tools by category.
 * Only returns stable tools.
 */
export function filterByCategory(category) {
  if (!category || category === '') return getStableTools();
  return getStableTools().filter((t) => t.category === category);
}

/**
 * Search and filter combined: apply category filter first, then search.
 */
export function searchAndFilter(query, category) {
  let tools = filterByCategory(category);
  if (query && query.trim()) {
  const q = query.toLowerCase().trim();
  tools = tools.filter(
  (t) =>
  t.name.toLowerCase().includes(q) ||
  t.description.toLowerCase().includes(q) ||
  t.keywords.some((kw) => kw.toLowerCase().includes(q))
  );
  }
  return tools;
}
