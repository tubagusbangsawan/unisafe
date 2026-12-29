// API base URL
const API_BASE = '/api';

// State
let currentJob = null;
let selectedFormat = null;
let currentUrl = null;
let detectedPlatform = null;
let selectedPlatformManually = null;
let isDownloading = false;
let downloadAbortSignal = null;

// Platform colors (monochrome variants)
const platformColors = {
  youtube: { bg: '#000000', label: 'YouTube' },
  tiktok: { bg: '#1a1a1a', label: 'TikTok' },
  instagram: { bg: '#333333', label: 'Instagram' },
  facebook: { bg: '#4d4d4d', label: 'Facebook' },
  x: { bg: '#666666', label: 'X' },
};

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

// Helpers
function showSection(section) {
  document.querySelectorAll('section[id$="Section"]').forEach(s => s.classList.add('hidden'));
  if (section) section.classList.remove('hidden');
}

function showError(message, target = urlError) {
  target.textContent = message;
  target.classList.remove('hidden');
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
    if (isDownloading) {
      cancelDownload();
    }
    
    platformBtns.forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    
    selectedPlatformManually = btn.dataset.platform;
    const platformInfo = platformColors[selectedPlatformManually];
    platformName.textContent = platformInfo.label.toUpperCase();
    platformName.style.backgroundColor = platformInfo.bg;
    
    // Show input section
    inputSection.classList.remove('hidden');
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
    showSection(platformSection);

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

    showSection(metadataSection);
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
  if (!selectedFormat) {
    showError('Pilih format terlebih dahulu', formatError);
    return;
  }

  try {
    downloadBtn.disabled = true;
    isDownloading = true;

    // Add animation ke selected format button
    const selectedBtn = document.querySelector('.format-btn.selected');
    if (selectedBtn) {
      selectedBtn.classList.add('downloading');
    }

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
    showSection(progressSection);
    progressMessage.textContent = 'Memulai unduhan...';
    progressFill.style.width = '0%';
    progressPercent.textContent = '0%';

    // Poll for progress
    await pollProgress(result.id);
  } catch (error) {
    showError(error.response?.message || error.message, formatError);
    downloadBtn.disabled = false;
    isDownloading = false;
    
    // Remove animation
    document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('downloading'));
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
async function pollProgress(jobId, maxAttempts = 600) {
  let attempts = 0;
  downloadAbortSignal = false;

  while (attempts < maxAttempts && !downloadAbortSignal) {
    try {
      const result = await apiCall('GET', `/downloads/${jobId}`);

      if (downloadAbortSignal) break;

      progressFill.style.width = `${result.progress}%`;
      progressPercent.textContent = `${result.progress}%`;
      progressMessage.textContent = result.message || 'Mengunduh...';

      if (result.status === 'completed') {
        // Success - remove animation
        document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('downloading'));
        showSection(successSection);
        successFilename.textContent = result.filename || 'Download berhasil';
        saveFileBtn.onclick = () => saveCompletedFile(jobId);
        isDownloading = false;
        saveCompletedFile(jobId);
        return;
      }

      if (result.status === 'failed') {
        // Error - remove animation
        document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('downloading'));
        errorTitle.textContent = 'Unduhan Gagal';
        errorMessage.textContent = result.error?.message || 'Unduhan gagal tanpa pesan error';
        showSection(errorSection);
        downloadBtn.disabled = false;
        isDownloading = false;
        return;
      }

      // Still downloading, wait and retry
      await new Promise(resolve => setTimeout(resolve, 500));
      attempts++;
    } catch (error) {
      if (downloadAbortSignal) break;
      console.error('Progress poll error:', error);
      await new Promise(resolve => setTimeout(resolve, 1000));
      attempts++;
    }
  }

  // Check if cancelled
  if (downloadAbortSignal) {
    document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('downloading'));
    errorTitle.textContent = 'Unduhan Dibatalkan';
    errorMessage.textContent = 'Anda telah membatalkan unduhan ini.';
    showSection(errorSection);
    downloadBtn.disabled = false;
    isDownloading = false;
    return;
  }

  // Timeout
  document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('downloading'));
  errorTitle.textContent = 'Waktu Unduhan Habis';
  errorMessage.textContent = 'Unduhan memakan waktu terlalu lama. Silakan coba lagi.';
  showSection(errorSection);
  downloadBtn.disabled = false;
  isDownloading = false;
}

// Cancel download
function cancelDownload() {
  downloadAbortSignal = true;
  if (currentJob) {
    // Try to abort on backend too
    apiCall('POST', `/downloads/${currentJob.id}/cancel`, {}).catch(() => {});
  }
}

// Cancel button
cancelBtn.addEventListener('click', () => {
  cancelDownload();
});

// Download again
downloadAgainBtn.addEventListener('click', () => {
  cancelDownload();
  urlInput.value = '';
  urlInput.focus();
  currentJob = null;
  selectedFormat = null;
  currentUrl = null;
  detectedPlatform = null;
  selectedPlatformManually = null;
  isDownloading = false;
  downloadAbortSignal = false;
  clearError();
  
  // Reset platform selection
  platformBtns.forEach(b => b.classList.remove('selected'));
  inputSection.classList.add('hidden');
  
  // Show main view
  showSection(null);
  
  urlInput.disabled = false;
  urlForm.querySelector('button').disabled = false;
  downloadBtn.disabled = false;
});

// Retry after error
retryBtn.addEventListener('click', () => {
  downloadAgainBtn.click();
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
  urlInput.focus();
});
