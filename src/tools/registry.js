// src/tools/registry.js
// Tool registry for the UNISAFE tool catalog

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
  },
  {
  id: 'text-converter',
  slug: 'text-converter',
  name: 'Text Converter',
  category: 'text',
  description: 'Convert text between formats (JSON, CSV, XML, Markdown).',
  keywords: ['text', 'json', 'csv', 'xml', 'markdown', 'converter'],
  status: 'planned',
  inputType: 'text',
  processingMode: 'browser',
  route: '/tools/text-converter',
  view: 'text-converter'
  },
  {
  id: 'image-compressor',
  slug: 'image-compressor',
  name: 'Image Compressor',
  category: 'image',
  description: 'Compress and optimize images for web and mobile.',
  keywords: ['image', 'compress', 'optimize', 'webp', 'png', 'jpg'],
  status: 'planned',
  inputType: 'file',
  processingMode: 'browser',
  route: '/tools/image-compressor',
  view: 'image-compressor'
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
  route: '/tools/pdf-merger',
  view: 'pdf-merger'
  },
  {
  id: 'calculator',
  slug: 'calculator',
  name: 'Calculator',
  category: 'utility',
  description: 'A simple calculator for everyday math operations.',
  keywords: ['calculator', 'math', 'compute', 'arithmetic'],
  status: 'planned',
  inputType: 'text',
  processingMode: 'browser',
  route: '/tools/calculator',
  view: 'calculator'
  }
];

// Unique categories derived from TOOLS
export const CATEGORIES = [...new Set(TOOLS.map(t => t.category))].sort();

export function getStableTools() {
  return TOOLS.filter(t => t.status === 'stable');
}

export function searchTools(query) {
  if (!query || !query.trim()) return getStableTools();
  const q = query.trim().toLowerCase();
  return getStableTools().filter(t => {
  return (
  t.name.toLowerCase().includes(q) ||
  t.description.toLowerCase().includes(q) ||
  t.keywords.some(k => k.toLowerCase().includes(q))
  );
  });
}

export function filterByCategory(category) {
  if (!category || category === 'all') return getStableTools();
  return getStableTools().filter(t => t.category === category);
}
