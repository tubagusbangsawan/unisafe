/**
 * Tool Registry — Phase 2
 *
 * A simple JSON-based registry of tools available in UNISAFE.
 * Stable tools appear in the catalog; planned/beta tools are hidden.
 */

const TOOLS = [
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
  },
];

// Derive unique categories from tools
const CATEGORIES = [...new Set(TOOLS.map((t) => t.category))].sort();

/**
 * Return only stable tools (visible in the catalog).
 */
function getStableTools() {
  return TOOLS.filter((t) => t.status === 'stable');
}

/**
 * Search tools by query string (case-insensitive).
 * Searches across name, description, and keywords.
 */
function searchTools(query) {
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
 * Returns stable tools matching the given category.
 */
function filterByCategory(category) {
  if (!category || category === '') return getStableTools();
  return getStableTools().filter((t) => t.category === category);
}

/**
 * Search and filter combined: apply category filter first, then search.
 */
function searchAndFilter(query, category) {
  let tools = filterByCategory(category);
  if (query && query.trim()) {
  tools = searchTools(query);
  // Re-apply category after search since searchTools already filters stable
  if (category && category !== '') {
  tools = tools.filter((t) => t.category === category);
  }
  }
  return tools;
}

export { TOOLS, CATEGORIES, getStableTools, searchTools, filterByCategory, searchAndFilter };

// Also export a JSON-serializable version for embedding in HTML
export const TOOLS_JSON = JSON.stringify(TOOLS);
export const CATEGORIES_JSON = JSON.stringify(CATEGORIES);
