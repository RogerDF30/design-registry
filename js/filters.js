// Pure filtering state + matching. UI wiring lives in main.js.
export const filterState = { cat: 'ALL', theme: 'ALL', term: '' };

export function matches(cardEl) {
  const { cat, theme, term } = filterState;
  if (cat !== 'ALL' && cardEl.dataset.cat !== cat) return false;
  if (theme !== 'ALL' && !cardEl.dataset.themes.split('|').includes(theme)) return false;
  if (term && !cardEl.dataset.search.includes(term)) return false;
  return true;
}

// Apply current filters to all cards; returns the visible count.
export function applyFilters(cards) {
  let visible = 0;
  for (const el of cards) {
    const ok = matches(el);
    el.classList.toggle('hidden', !ok);
    if (ok) visible++;
  }
  return visible;
}
