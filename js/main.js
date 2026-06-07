// Entry point — loads the registry, builds chrome, wires interactions.
import { loadRegistry, store } from './store.js';
import { renderGrid } from './cards.js';
import { filterState, applyFilters } from './filters.js';
import { buildPayload, copyToClipboard } from './clipboard.js';
import { initModal } from './modal.js';
import { initRouter, navigateToCode } from './router.js';
import { toast } from './toast.js';

const $ = (sel, root = document) => root.querySelector(sel);
let cardEls = [];

async function main() {
  try {
    await loadRegistry();
  } catch (err) {
    $('#grid').innerHTML = `<p style="padding:40px;color:#b3171b;font-weight:700">
      Could not load registry.json — serve over http (cd dist && python3 -m http.server) rather than opening the file directly.</p>`;
    return;
  }
  buildHero();
  buildChips();
  const grid = $('#grid');
  renderGrid(grid, store.codes);
  cardEls = [...grid.children];
  initModal();
  wireFilters();
  wireGrid(grid);
  initRouter();
  refresh();
}

function buildHero() {
  $('#statCodes').textContent = store.meta.total_codes;
  $('#statThemes').textContent = store.themes.length;
  $('#statCats').textContent = store.meta.categories.length;
  // statLibs is a static "100% Brand-native" badge set in the HTML
}

function buildChips() {
  const counts = {};
  for (const c of store.codes) counts[c.category] = (counts[c.category] || 0) + 1;

  const catRow = $('#catRow');
  catRow.insertAdjacentHTML(
    'beforeend',
    `<button class="chip active" data-cat="ALL">All (${store.codes.length})</button>` +
      store.meta.categories
        .map((c) => `<button class="chip" data-cat="${c.code}">${c.label} (${counts[c.code] || 0})</button>`)
        .join('')
  );

  const themeRow = $('#themeRow');
  themeRow.insertAdjacentHTML(
    'beforeend',
    `<button class="chip theme-chip active" data-theme="ALL">All themes</button>` +
      store.themes
        .map((t) => `<button class="chip theme-chip" data-theme="${t.name}">${t.name}</button>`)
        .join('')
  );
}

function wireFilters() {
  $('#catRow').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-cat]');
    if (!chip) return;
    setActive('#catRow', chip);
    filterState.cat = chip.dataset.cat;
    refresh();
  });
  $('#themeRow').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-theme]');
    if (!chip) return;
    setActive('#themeRow', chip);
    filterState.theme = chip.dataset.theme;
    refresh();
  });
  let t;
  $('#searchBox').addEventListener('input', (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      filterState.term = e.target.value.toLowerCase().trim();
      refresh();
    }, 110);
  });
}

function setActive(rowSel, chip) {
  $(rowSel).querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
  chip.classList.add('active');
}

function wireGrid(grid) {
  grid.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-copy]');
    const card = e.target.closest('.card');
    if (!card) return;
    if (copyBtn) {
      e.stopPropagation();
      const kind = copyBtn.dataset.copy; // 'id' | 'ai'
      const ok = await copyToClipboard(await buildPayload(card.dataset.code, kind));
      toast(ok ? (kind === 'id' ? 'Reference id copied' : 'AI context copied') : 'Copy failed', !ok);
      return;
    }
    navigateToCode(card.dataset.code);
  });
}

function refresh() {
  const visible = applyFilters(cardEls);
  const info = $('#resultsInfo');
  const total = store.codes.length;
  info.textContent =
    visible === total ? `Showing all ${total} codes — click any card to preview` : `Showing ${visible} of ${total} codes`;
  $('#noResults').classList.toggle('show', visible === 0);
}

main();
