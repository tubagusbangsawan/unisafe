// src/tools/registry.js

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
  id: 'tiktok-downloader',
  slug: 'tiktok-downloader',
  name: 'TikTok Downloader',
  category: 'video',
  description: 'Download TikTok videos without watermark.',
  keywords: ['tiktok', 'video', 'download', 'short-form'],
  status: 'planned',
  inputType: 'url',
  processingMode: 'server',
  route: null,
  view: null
  },
  {
  id: 'instagram-downloader',
  slug: 'instagram-downloader',
  name: 'Instagram Downloader',
  category: 'image',
  description: 'Download Instagram reels and photos.',
  keywords: ['instagram', 'reels', 'photo', 'download'],
  status: 'planned',
  inputType: 'url',
  processingMode: 'server',
  route: null,
  view: null
  },
  {
  id: 'facebook-downloader',
  slug: 'facebook-downloader',
  name: 'Facebook Downloader',
  category: 'video',
  description: 'Download Facebook videos.',
  keywords: ['facebook', 'video', 'download'],
  status: 'planned',
  inputType: 'url',
  processingMode: 'server',
  route: null,
  view: null
  },
  {
  id: 'twitter-downloader',
  slug: 'twitter-downloader',
  name: 'X (Twitter) Downloader',
  category: 'video',
  description: 'Download videos and GIFs from X/Twitter.',
  keywords: ['twitter', 'x', 'video', 'gif', 'download'],
  status: 'planned',
  inputType: 'url',
  processingMode: 'server',
  route: null,
  view: null
  },
  {
  id: 'pdf-merger',
  slug: 'pdf-merger',
  name: 'PDF Merger',
  category: 'utility',
  description: 'Merge multiple PDF files into one.',
  keywords: ['pdf', 'merge', 'utility', 'document'],
  status: 'planned',
  inputType: 'file',
  processingMode: 'server',
  route: null,
  view: null
  },
  {
  id: 'image-compressor',
  slug: 'image-compressor',
  name: 'Image Compressor',
  category: 'image',
  description: 'Compress images to reduce file size.',
  keywords: ['image', 'compress', 'optimize', 'utility'],
  status: 'planned',
  inputType: 'file',
  processingMode: 'browser',
  route: null,
  view: null
  },
  {
  id: 'text-converter',
  slug: 'text-converter',
  name: 'Text Converter',
  category: 'text',
  description: 'Convert text between formats (JSON, CSV, XML, etc.).',
  keywords: ['text', 'convert', 'json', 'csv', 'xml'],
  status: 'planned',
  inputType: 'text',
  processingMode: 'browser',
  route: null,
  view: null
  },
  {
  id: 'calculator',
  slug: 'calculator',
  name: 'Calculator',
  category: 'utility',
  description: 'Basic and scientific calculator.',
  keywords: ['calculator', 'math', 'utility'],
  status: 'planned',
  inputType: 'text',
  processingMode: 'browser',
  route: null,
  view: null
  }
];

export const CATEGORIES = [...new Set(TOOLS.map(t => t.category))];

export function getStableTools() {
  return TOOLS.filter(t => t.status === 'stable');
}

export function searchTools(query) {
  if (!query) return getStableTools();
  const q = query.toLowerCase();
  return getStableTools().filter(t =>
  t.name.toLowerCase().includes(q) ||
  t.description.toLowerCase().includes(q) ||
  t.keywords.some(k => k.toLowerCase().includes(q))
  );
}

export function filterByCategory(category) {
  if (!category) return getStableTools();
  return getStableTools().filter(t => t.category === category);
}
