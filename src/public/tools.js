/**
 * Tool Catalog — Phase 2
 * Renders the tool catalog with search and category filtering.
 */

import { TOOLS, CATEGORIES, getStableTools, searchAndFilter } from '../tools/registry.js';
import { debounce } from '../tools/utils.js';

// DOM elements
const catalogSearch = document.getElementById('catalogSearch');
const catalogCategory = document.getElementById('catalogCategory');
const catalogGrid = document.getElementById('catalogGrid');
const catalogNoResults = document.getElementById('catalogNoResults');

// Populate category dropdown
CATEGORIES.forEach((cat) => {
  const option = document.createElement('option');
  option.value = cat;
  option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
  catalogCategory.appendChild(option);
});

// Render a single tool card
function renderToolCard(tool) {
  const card = document.createElement('article');
  card.className = 'tool-card';

  const icon = document.createElement('span');
  icon.className = 'tool-card-icon';
  icon.textContent = tool.icon || '🔧';

  const title = document.createElement('h3');
  title.className = 'tool-card-title';
  title.textContent = tool.name;

  const badge = document.createElement('span');
  badge.className = 'tool-card-badge';
  badge.textContent = tool.category;

  const desc = document.createElement('p');
  desc.className = 'tool-card-desc';
  desc.textContent = tool.description;

  const btn = document.createElement('button');
  btn.className = 'btn btn-primary btn-small tool-card-btn';
  btn.textContent = tool.route ? 'Open' : 'Coming Soon';
  btn.disabled = !tool.route;
  if (tool.route) {
  btn.addEventListener('click', () => {
  // Navigate to the tool's route
  if (window.showPage) {
  window.showPage(tool.route);
  } else {
  // Fallback: hash navigation
  window.location.hash = tool.route;
  }
  });
  }

  card.appendChild(icon);
  card.appendChild(title);
  card.appendChild(badge);
  card.appendChild(desc);
  card.appendChild(btn);

  return card;
}

// Render all tools into the grid
function renderTools(tools) {
  catalogGrid.innerHTML = '';

  if (tools.length === 0) {
  catalogNoResults.classList.remove('hidden');
  return;
  }

  catalogNoResults.classList.add('hidden');

  tools.forEach((tool) => {
  const card = renderToolCard(tool);
  catalogGrid.appendChild(card);
  });
}

// Search and filter handler
function handleSearchAndFilter() {
  const query = catalogSearch.value;
  const category = catalogCategory.value;
  const tools = searchAndFilter(query, category === 'all' ? '' : category);
  renderTools(tools);
}

// Debounced search input
const debouncedSearch = debounce(handleSearchAndFilter, 200);
catalogSearch.addEventListener('input', debouncedSearch);

// Category filter change
catalogCategory.addEventListener('change', handleSearchAndFilter);

// Initial render — show all stable tools
renderTools(getStableTools());
