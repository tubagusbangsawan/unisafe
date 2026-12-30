/**
 * UNISAFE — Tool Catalog Page Script
 *
 * Renders stable tools as cards, supports search and category filter.
 * Only tools with status 'stable' are shown in the catalog.
 */

// ---------------------------------------------------------------------------
// Embedded tool registry (mirrors src/tools/registry.js)
// ---------------------------------------------------------------------------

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
  icon: '🔢',
  },
];

// Derive unique categories from tools
const CATEGORIES = [...new Set(TOOLS.map((t) => t.category))].sort();

// ---------------------------------------------------------------------------
// Registry helpers
// ---------------------------------------------------------------------------

function getStableTools() {
  return TOOLS.filter((t) => t.status === 'stable');
}

function searchTools(query) {
  if (!query || typeof query !== 'string') return getStableTools();
  const q = query.toLowerCase().trim();
  return getStableTools().filter((tool) => {
  const nameMatch = tool.name.toLowerCase().includes(q);
  const descMatch = tool.description.toLowerCase().includes(q);
  const keywordMatch = tool.keywords.some((kw) => kw.toLowerCase().includes(q));
  return nameMatch || descMatch || keywordMatch;
  });
}

function filterByCategory(category) {
  if (!category || category === 'all') return getStableTools();
  return getStableTools().filter((t) => t.category === category);
}

function searchInCategory(category, query) {
  const filtered = filterByCategory(category);
  if (!query || typeof query !== 'string') return filtered;
  const q = query.toLowerCase().trim();
  return filtered.filter((tool) => {
  const nameMatch = tool.name.toLowerCase().includes(q);
  const descMatch = tool.description.toLowerCase().includes(q);
  const keywordMatch = tool.keywords.some((kw) => kw.toLowerCase().includes(q));
  return nameMatch || descMatch || keywordMatch;
  });
}

// ---------------------------------------------------------------------------
// DOM references
// ---------------------------------------------------------------------------

const catalogSearch = document.getElementById('catalogSearch');
const catalogCategory = document.getElementById('catalogCategory');
const catalogGrid = document.getElementById('catalogGrid');
const catalogNoResults = document.getElementById('catalogNoResults');

// ---------------------------------------------------------------------------
// Render functions
// ---------------------------------------------------------------------------

/**
 * Render a single tool card.
 */
function createToolCard(tool) {
  const card = document.createElement('article');
  card.className = 'tool-card';

  // Icon + name row
  const titleRow = document.createElement('div');
  titleRow.className = 'tool-card-title-row';

  const iconSpan = document.createElement('span');
  iconSpan.className = 'tool-card-icon';
  iconSpan.textContent = tool.icon || '🔧';

  const title = document.createElement('h3');
  title.className = 'tool-card-title';
  title.textContent = tool.name;

  titleRow.appendChild(iconSpan);
  titleRow.appendChild(title);

  // Category badge
  const badge = document.createElement('span');
  badge.className = 'tool-card-badge';
  badge.textContent = tool.category;

  // Description
  const desc = document.createElement('p');
  desc.className = 'tool-card-desc';
  desc.textContent = tool.description;

  // Open button
  const btn = document.createElement('button');
  btn.className = 'btn btn-primary btn-small tool-card-btn';
  btn.textContent = 'Open';
  btn.addEventListener('click', () => {
  if (tool.route) {
  // Navigate to the tool's page
  const pageId = tool.route.startsWith('#') ? tool.route.slice(1) : tool.route;
  showPage(pageId);
  }
  });

  card.appendChild(titleRow);
  card.appendChild(badge);
  card.appendChild(desc);
  card.appendChild(btn);

  return card;
}

/**
 * Render the tool cards into the grid.
 */
function renderTools(tools) {
  catalogGrid.innerHTML = '';

  if (tools.length === 0) {
  catalogNoResults.classList.remove('hidden');
  return;
  }

  catalogNoResults.classList.add('hidden');

  tools.forEach((tool) => {
  const card = createToolCard(tool);
  catalogGrid.appendChild(card);
  });
}

// ---------------------------------------------------------------------------
// Filter logic
// ---------------------------------------------------------------------------

function applyFilters() {
  const query = catalogSearch.value;
  const category = catalogCategory.value;
  const results = searchInCategory(category, query);
  renderTools(results);
}

// ---------------------------------------------------------------------------
// Populate category dropdown
// ---------------------------------------------------------------------------

function populateCategories() {
  CATEGORIES.forEach((cat) => {
  const option = document.createElement('option');
  option.value = cat;
  option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
  catalogCategory.appendChild(option);
  });
}

// ---------------------------------------------------------------------------
// Event listeners
// ---------------------------------------------------------------------------

catalogSearch.addEventListener('input', applyFilters);
catalogCategory.addEventListener('change', applyFilters);

// ---------------------------------------------------------------------------
// Page routing helper (same as app.js)
// ---------------------------------------------------------------------------

function showPage(pageId) {
  const pageSections = document.querySelectorAll('.page-section');
  const navLinks = document.querySelectorAll('.nav-link');

  pageSections.forEach((s) => s.classList.add('hidden'));
  navLinks.forEach((link) => link.classList.remove('active'));

  const target = document.getElementById('page-' + pageId);
  if (target) {
  target.classList.remove('hidden');
  }

  const activeLink = document.querySelector(`.nav-link[data-section="${pageId}"]`);
  if (activeLink) activeLink.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------------------------------------------------------------------------
// Initialize
// ---------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  populateCategories();
  applyFilters();
});

