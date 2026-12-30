// API base URL
const API_BASE = '/api';

// Tools registry - embedded for static deployment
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

const CATEGORIES = [...new Set(TOOLS.map(t => t.category))];

function getStableTools() {
  return TOOLS.filter(t => t.status === 'stable');
}

function searchTools(query) {
  if (!query) return getStableTools();
  const q = query.toLowerCase();
  return getStableTools().filter(t =>
  t.name.toLowerCase().includes(q) ||
  t.description.toLowerCase().includes(q) ||
  t.keywords.some(k => k.toLowerCase().includes(q))
  );
}

function filterByCategory(category) {
  if (!category) return getStableTools();
  return getStableTools().filter(t => t.category === category);
}

const categoryIcons = {
  video: '🎬',
  audio: '🎵',
  image: '🖼️',
  text: '📝',
  utility: '🔧'
};

// State
let currentJob = null;
let selectedFormat = null;
let currentUrl = null;
let detectedPlatform = null;
let selectedPlatformManually = null;
let isDownloading = false;
let activePollId = 0;
let displayedProgress = 0;
let targetProgress = 0;
let progressFrame = null;

// Platform colors (monochrome variants)
const platformColors = {
  youtube: { bg: '#000000', label: 'YouTube' },
  tiktok: { bg: '#1a1a1a', label: 'TikTok' },
  instagram: { bg: '#333333', label: 'Instagram' },
  facebook: { bg: '#4d4d4d', label: 'Facebook' },
  x: { bg: '#666666', label: 'X' },
};

// DOM elements - Page routing
const navLinks = document.querySelectorAll('.nav-link');
const pageSections = document.querySelectorAll('.page-section');

// DOM elements - Platform selector
const platformBtns = document.querySelectorAll('.platform-btn');
const inputSection = document.getElementById('inputSection');

// DOM elements - Input section
const urlForm = document.getElementById('urlForm');
const urlInput = document.getElementById('urlInput');
const urlError = document.getElementById('urlError');

const platformSection = document.getElementById('platformSection');
const platformName = document.getElementById('platformName');

const metadataSection = document.getElementById('metadataSection');
const videoTitle = document.getElementById('videoTitle');
const videoDuration = document.getElementById('videoDuration');
const videoUploader = document.getElementById('videoUploader');
const thumbnail = document.getElementById('thumbnail');
const formatsList = document.getElementById('formatsList');
const formatError = document.getElementById('formatError');
const downloadBtn = document.getElementById('downloadBtn');

const progressSection = document.getElementById('progressSection');
const progressMessage = document.getElementById('progressMessage');
const progressFill = document.getElementById('progressFill');
const progressPercent = document.getElementById('progressPercent');
const cancelBtn = document.getElementById('cancelBtn');

const successSection = document.getElementById('successSection');
const successFilename = document.getElementById('successFilename');
const saveFileBtn = document.getElementById('saveFileBtn');
const downloadAgainBtn = document.getElementById('downloadAgainBtn');

const errorSection = document.getElementById('errorSection');
const errorTitle = document.getElementById('errorTitle');
const errorMessage = document.getElementById('errorMessage');
const retryBtn = document.getElementById('retryBtn');
const changeUrlBtn = document.getElementById('changeUrlBtn');

// Catalog DOM elements
const catalogSearch = document.getElementById('catalogSearch');
const catalogCategory = document.getElementById('catalogCategory');
const catalogGrid = document.getElementById('catalogGrid');
const catalogNoResults = document.getElementById('catalogNoResults');

// Helpers
function showDownloaderSection(section) {
  const downloadTools = document.getElementById('page-download-tools');
  downloadTools.querySelectorAll('section').forEach(s => s.classList.add('hidden'));
  if (section) section.classList.remove('hidden');
}

// Page-level routing
function showPage(pageId) {
  pageSections.forEach(s => s.classList.add('hidden'));
  navLinks.forEach(link => link.classList.remove('active'));

  const target = document.getElementById('page-' + pageId);
  if (target) {
  target.classList.remove('hidden');
  }

  const activeLink = document.querySelector(`.nav-link[data-section="${pageId}"]`);
  if (activeLink) activeLink.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Navigate to a page (called from tool-card onclick handlers)
function navigateTo(pageId) {
  showPage(pageId);
}

function isBackendOnlyMessage(message) {
  // Pesan internal server (pengiriman file, path, log yt-dlp) tidak untuk user
  return /mengirim file|ke browser|backend|\[download\]|usage:|no such option|yt-dlp exited|yt-dlp|python3|\.py\b|error:/i.test(String(message || ''));
}

function cleanDisplayMessage(message) {
  const text = String(message || '');
  // Jangan pernah tampilkan dump command / usage yt-dlp ke user
  if (isBackendOnlyMessage(text)) {
  return 'Gagal mengunduh video. Coba format lain atau ulangi beberapa saat lagi.';
  }
  return text || 'Terjadi kesalahan. Coba lagi.';
}

function cleanProgressMessage(message) {
  const text = String(message || '');
  if (isBackendOnlyMessage(text)) {
  return 'Mengunduh video...';
  }
  return text || 'Mengunduh video...';
}

// Gerakkan bar menuju persen asli dari server secara halus, tanpa mengarang angka
function renderProgress(pct, allowComplete = false) {
  const value = Math.min(allowComplete ? 100 : 99, Math.max(0, pct));
  progressFill.style.width = `${value}%`;
  progressPercent.textContent = `${Math.round(value)}%`;
}

function animateProgress() {
  if (displayedProgress < targetProgress) {
  const gap = targetProgress - displayedProgress;
  displayedProgress = Math.min(targetProgress, displayedProgress + Math.max(0.6, gap * 0.14));
  renderProgress(displayedProgress);
  progressFrame = requestAnimationFrame(animateProgress);
  } else {
  renderProgress(targetProgress);
  progressFrame = null;
  }
}

function setProgressTarget(pct, message) {
  targetProgress = Math.min(99, Math.max(0, Number(pct) || 0));
  if (message) progressMessage.textContent = cleanProgressMessage(message);
  if (progressFrame === null) progressFrame = requestAnimationFrame(animateProgress);
}

function resetProgress() {
  if (progressFrame !== null) cancelAnimationFrame(progressFrame);
  progressFrame = null;
  displayedProgress = 0;
  targetProgress = 0;
  progressFill.style.width = '0%';
  progressPercent.textContent = '0%';
}

function showError(message, target = urlError) {
  target.textContent = cleanDisplayMessage(message);
  target.classList.remove('hidden');
}

// Pastikan semua tombol kembali normal (hitam, bisa diklik) dan animasi berhenti
function resetDownloadUI() {
  isDownloading = false;
  downloadBtn.disabled = false;
  downloadBtn.textContent = 'Unduh';
  document.querySelectorAll('.format-btn').forEach(b => {
  b.classList.remove('downloading');
  b.disabled = false;
  if (selectedFormat && b.dataset.formatId === selectedFormat) {
  b.classList.add('selected');
  }
  });
}

function clearError(target = urlError) {
  target.textContent = '';
  target.classList.add('hidden');
}

async function apiCall(method, path, body = null) {
  const options = {
  method,
  headers: {
  'Content-Type': 'application/json',
  },
  };

  if (body) {
  options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, options);
  const data = await response.json();

  if (!response.ok) {
  const error = new Error(data.message || 'API error');
  error.response = data;
  throw error;
  }

  return data;
}

// Step 1: Platform selection
platformBtns.forEach(btn => {
  btn.addEventListener('click', () => {
  // Cancel any ongoing download
  activePollId++;
  if (isDownloading && currentJob) {
  apiCall('POST', `/downloads/${currentJob.id}/cancel`, {}).catch(() => {});
  }
  resetDownloadUI();
  isDownloading = false;

  platformBtns.forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');

  selectedPlatformManually = btn.dataset.platform;
  const platformInfo = platformColors[selectedPlatformManually];
  platformName.textContent = platformInfo.label.toUpperCase();
  platformName.style.backgroundColor = platformInfo.bg;

  // Show input section only
  showDownloaderSection(inputSection);
  urlInput.focus();
  });
});

// Step 2: Detect & get metadata
urlForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearError();

  const url = urlInput.value.trim();
  if (!url) {
  showError('Masukkan URL terlebih dahulu');
  return;
  }

  currentUrl = url;

  try {
  urlForm.querySelector('button').disabled = true;

  // Validate URL matches selected platform
  const result = await apiCall('POST', '/detect', { url });
  
  if (result.platform !== selectedPlatformManually) {
  showError(`URL tidak sesuai dengan platform ${selectedPlatformManually}. Terdeteksi: ${result.platform}`);
  urlForm.querySelector('button').disabled = false;
  return;
  }

  detectedPlatform = result.platform;
  showDownloaderSection(platformSection);

  // Get metadata
  await getMetadata(result.platform);
  } catch (error) {
  showError(error.response?.message || error.message);
  urlForm.querySelector('button').disabled = false;
  }
});

// Listen for URL change to clear metadata
urlInput.addEventListener('input', () => {
  // Clear metadata ketika user ubah URL
  if (currentUrl !== urlInput.value.trim()) {
  metadataSection.classList.add('hidden');
  formatsList.innerHTML = '';
  selectedFormat = null;
  downloadBtn.style.display = 'none';
  downloadBtn.disabled = false;
  clearError(formatError);
  }
});

// Step 2: Get metadata and show formats
async function getMetadata(platform) {
  try {
  clearError(formatError);

  const result = await apiCall('POST', '/metadata', {
  url: currentUrl,
  platform,
  });

  // Update metadata display
  videoTitle.textContent = result.title || 'Judul tidak tersedia';
  videoDuration.textContent = result.duration ? `Durasi: ${formatDuration(result.duration)}` : 'Durasi: —';
  videoUploader.textContent = result.uploader ? `Channel/Akun: ${result.uploader}` : 'Channel/Akun: —';

  if (result.thumbnail) {
  thumbnail.innerHTML = `<img src="${result.thumbnail}" alt="thumbnail" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 120 68%22%3E%3Crect fill=%22%23e0e0e0%22 width=%22120%22 height=%2268%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 font-size=%2212%22 fill=%22%23999%22 text-anchor=%22middle%22 dy=%22.3em%22%3ENo Image%3C/text%3E%3C/svg%3E'">`;
  }

  // Render format buttons grouped by category
  formatsList.innerHTML = '';
  selectedFormat = null;

  if (result.formats && result.formats.length > 0) {
  // Group formats by category
  const grouped = {
  video: [],
  audio: [],
  other: []
  };
  
  result.formats.forEach(format => {
  const category = format.category || 'other';
  if (grouped[category]) {
  grouped[category].push(format);
  }
  });

  // Render each category
  const categoryLabels = {
  video: 'Video Options',
  audio: 'Audio Only',
  other: 'Other'
  };

  Object.entries(grouped).forEach(([category, formats]) => {
  if (formats.length === 0) return;

  // Category container
  const categoryDiv = document.createElement('div');
  categoryDiv.className = 'format-category';

  // Category title
  const categoryTitle = document.createElement('div');
  categoryTitle.className = 'format-category-title';
  categoryTitle.textContent = categoryLabels[category];
  categoryDiv.appendChild(categoryTitle);

  // Category items container
  const itemsDiv = document.createElement('div');
  itemsDiv.className = 'format-category-items';

  // Format buttons
  formats.forEach(format => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'format-btn';
  btn.dataset.formatId = format.id;
  btn.innerHTML = `
  <span class="format-label">${format.label}</span>
  <span class="format-desc">${format.description}</span>
  `;

  btn.addEventListener('click', () => {
  document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  selectedFormat = format.id;
  downloadBtn.style.display = 'block';
  });

  itemsDiv.appendChild(btn);
  });

  categoryDiv.appendChild(itemsDiv);
  formatsList.appendChild(categoryDiv);
  });
  }

  showDownloaderSection(metadataSection);
  downloadBtn.style.display = 'none';
  // Re-enable detect button untuk bisa ubah URL
  urlForm.querySelector('button').disabled = false;
  } catch (error) {
  showError(error.response?.message || error.message, formatError);
  urlForm.querySelector('button').disabled = false;
  }
}

// Step 3: Start download
downloadBtn.addEventListener('click', async () => {
  if (!selectedFormat || isDownloading) {
  if (!selectedFormat) showError('Pilih format terlebih dahulu', formatError);
  return;
  }

  try {
  downloadBtn.disabled = true;
  downloadBtn.textContent = 'Memproses...';
  isDownloading = true;
  clearError(formatError);

  const downloadSubtitle = document.getElementById('downloadSubtitle').checked;
  const downloadThumbnail = document.getElementById('downloadThumbnail').checked;

  const result = await apiCall('POST', '/downloads', {
  url: currentUrl,
  format: selectedFormat,
  platform: detectedPlatform,
  downloadSubtitle,
  downloadThumbnail,
  });

  currentJob = result;

  // Show progress
  showDownloaderSection(progressSection);
  resetProgress();
  setProgressTarget(1, 'Menghubungkan ke platform...');
  progressFill.classList.add('active');

  // Poll for progress
  await pollProgress(result.id);
  } catch (error) {
  resetDownloadUI();
  showDownloaderSection(metadataSection);
  downloadBtn.style.display = 'block';
  showError(error.response?.message || error.message, formatError);
  }
});

// Trigger browser download of the finished file
function saveCompletedFile(jobId) {
  const link = document.createElement('a');
  link.href = `${API_BASE}/downloads/${encodeURIComponent(jobId)}/file`;
  link.download = '';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// Poll progress
async function pollProgress(jobId, maxAttempts = 4800) {
  const pollId = ++activePollId;
  let attempts = 0;
  let lastShown = 0;

  while (attempts < maxAttempts && pollId === activePollId) {
  try {
  const result = await apiCall('GET', `/downloads/${jobId}`);

  if (pollId !== activePollId) return;

  const pct = Math.max(lastShown, Math.round(result.progress || 0));
  lastShown = pct;
  setProgressTarget(pct, result.message);

  if (result.status === 'completed') {
  if (progressFrame !== null) cancelAnimationFrame(progressFrame);
  progressFrame = null;
  displayedProgress = 100;
  targetProgress = 100;
  renderProgress(100, true);
  progressFill.classList.remove('active');
  resetDownloadUI();
  showDownloaderSection(successSection);
  successFilename.textContent = result.filename || 'Download berhasil';
  saveFileBtn.onclick = () => saveCompletedFile(jobId);
  saveCompletedFile(jobId);
  return;
  }

  if (result.status === 'failed') {
  resetProgress();
  progressFill.classList.remove('active');
  resetDownloadUI();
  errorTitle.textContent = 'Unduhan Gagal';
  errorMessage.textContent = cleanDisplayMessage(result.error?.message);
  showDownloaderSection(errorSection);
  return;
  }

  if (result.status === 'cancelled') {
  resetProgress();
  progressFill.classList.remove('active');
  resetDownloadUI();
  errorTitle.textContent = 'Unduhan Dibatalkan';
  errorMessage.textContent = 'Kamu membatalkan unduhan ini.';
  showDownloaderSection(errorSection);
  return;
  }

  // Still downloading, wait and retry (cepat agar tiap kenaikan persen terlihat)
  await new Promise(resolve => setTimeout(resolve, 250));
  attempts++;
  } catch (error) {
  if (pollId !== activePollId) return;
  console.error('Progress poll error:', error);
  await new Promise(resolve => setTimeout(resolve, 1000));
  attempts++;
  }
  }

  if (pollId !== activePollId) return;

  // Timeout
  resetProgress();
  progressFill.classList.remove('active');
  resetDownloadUI();
  errorTitle.textContent = 'Waktu Unduhan Habis';
  errorMessage.textContent = 'Unduhan memakan waktu terlalu lama. Silakan coba lagi.';
  showDownloaderSection(errorSection);
}

// Cancel download
function cancelDownload() {
  activePollId++;
  if (currentJob) {
  // Try to abort on backend too
  apiCall('POST', `/downloads/${currentJob.id}/cancel`, {}).catch(() => {});
  }
}

// Cancel button
cancelBtn.addEventListener('click', () => {
  cancelDownload();
  resetProgress();
  progressFill.classList.remove('active');
  resetDownloadUI();
  showDownloaderSection(metadataSection);
  downloadBtn.style.display = selectedFormat ? 'block' : 'none';
});

// Download again (reset total)
downloadAgainBtn.addEventListener('click', () => {
  cancelDownload();
  resetDownloadUI();
  urlInput.value = '';
  currentJob = null;
  selectedFormat = null;
  currentUrl = null;
  detectedPlatform = null;
  selectedPlatformManually = null;
  formatsList.innerHTML = '';
  downloadBtn.style.display = 'none';
  clearError();
  clearError(formatError);

  // Reset platform selection
  platformBtns.forEach(b => b.classList.remove('selected'));
  showDownloaderSection(document.querySelector('#page-download-tools .platform-selector-section'));
  urlForm.querySelector('button').disabled = false;
});

if (changeUrlBtn) {
  changeUrlBtn.addEventListener('click', () => downloadAgainBtn.click());
}

// Retry / Coba Lagi: kembali ke pilihan format dengan tombol normal
retryBtn.addEventListener('click', () => {
  cancelDownload();
  resetDownloadUI();
  currentJob = null;
  clearError(formatError);
  if (currentUrl && formatsList.children.length > 0) {
  showDownloaderSection(metadataSection);
  downloadBtn.style.display = selectedFormat ? 'block' : 'none';
  } else {
  downloadAgainBtn.click();
  }
});

// Catalog: render tool cards
function renderCatalog(tools) {
  catalogGrid.innerHTML = '';
  
  if (tools.length === 0) {
  catalogNoResults.classList.remove('hidden');
  return;
  }
  
  catalogNoResults.classList.add('hidden');
  
  tools.forEach(tool => {
  const card = document.createElement('article');
  card.className = 'catalog-card';
  
  const icon = categoryIcons[tool.category] || '🔧';
  const isPlanned = tool.status === 'planned';
  const badgeClass = isPlanned ? 'catalog-badge planned' : 'catalog-badge';
  const badgeText = isPlanned ? 'Planned' : 'Stable';
  const canOpen = tool.route !== null && !isPlanned;
  
  card.innerHTML = `
  <div class="catalog-card-header">
  <div class="catalog-card-icon">${icon}</div>
  <h3 class="catalog-card-title">${tool.name}</h3>
  </div>
  <p class="catalog-card-desc">${tool.description}</p>
  <div class="catalog-card-footer">
  <span class="${badgeClass}">${badgeText}</span>
  ${canOpen ? `<button class="catalog-open-btn" data-route="${tool.route}">Open</button>` : '<span style="color: var(--secondary-text); font-size: 0.75rem;">Coming soon</span>'}
  </div>
  `;
  
  // Add click handler for Open button
  const openBtn = card.querySelector('.catalog-open-btn');
  if (openBtn) {
  openBtn.addEventListener('click', (e) => {
  e.preventDefault();
  const route = e.target.dataset.route;
  // Extract page id from route (e.g., '#download-tools' -> 'download-tools')
  const pageId = route.replace('#', '');
  showPage(pageId);
  });
  }
  
  catalogGrid.appendChild(card);
  });
}

// Catalog: search and filter
function updateCatalog() {
  const query = catalogSearch ? catalogSearch.value.trim() : '';
  const category = catalogCategory ? catalogCategory.value : '';
  
  let tools = getStableTools();
  
  // Filter by category
  if (category) {
  tools = filterByCategory(category);
  }
  
  // Filter by search query
  if (query) {
  tools = searchTools(query);
  }
  
  renderCatalog(tools);
}

// Catalog: populate category dropdown
function populateCategories() {
  if (!catalogCategory) return;
  
  CATEGORIES.forEach(cat => {
  const option = document.createElement('option');
  option.value = cat;
  option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
  catalogCategory.appendChild(option);
  });
}

// Catalog: event listeners
catalogSearch?.addEventListener('input', debounce(updateCatalog, 200));
catalogCategory?.addEventListener('change', updateCatalog);

// Debounce helper
function debounce(fn, ms) {
  let timer;
  return function(...args) {
  clearTimeout(timer);
  timer = setTimeout(() => fn.apply(this, args), ms);
  };
}

// Page navigation
navLinks.forEach(link => {
  link.addEventListener('click', (e) => {
  e.preventDefault();
  const pageId = link.dataset.section;
  if (pageId) {
  showPage(pageId);
  }
  });
});

// Hero / tool card CTAs that navigate to Download Tools
document.querySelectorAll('[data-section="download-tools"]').forEach(el => {
  el.addEventListener('click', (e) => {
  e.preventDefault();
  showPage('download-tools');
  });
});

// Format duration helper
function formatDuration(seconds) {
  if (!seconds) return '—';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  showPage('home');
  urlInput.focus();

  // Tool card buttons navigate to Download Tools
  document.querySelectorAll('.tool-card-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
  e.preventDefault();
  showPage('download-tools');
  });
  });

  // Initialize catalog
  populateCategories();
  updateCatalog();
});
