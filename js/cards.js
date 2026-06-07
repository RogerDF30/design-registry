// Renders the card grid from registry data. No inline handlers — all behavior
// is wired through event delegation in main.js (data-* attributes only).
import { store, themeSwatch } from './store.js';

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function themeDots(code) {
  return code.themes
    .slice(0, 5)
    .map((name) => `<span class="theme-dot" title="${esc(name)}" style="background:${themeSwatch(name)}"></span>`)
    .join('');
}

function cardHtml(code) {
  const catLabel = store.meta.categories.find((c) => c.code === code.category)?.label || code.category;
  return `<article class="card" data-code="${code.code}"
      data-cat="${code.category}"
      data-themes="${esc(code.themes.join('|'))}"
      data-search="${esc((code.code + ' ' + code.name + ' ' + code.desc + ' ' + catLabel).toLowerCase())}">
    <div class="card-copy">
      <button class="copy-btn" data-copy="id" title="Copy reference id">id</button>
      <button class="copy-btn" data-copy="ai" title="Copy AI context">AI</button>
    </div>
    <div class="card-top">
      <span class="card-code">${esc(code.code)}</span>
      <span class="card-lib is-native">Native</span>
    </div>
    <div class="card-name">${esc(code.name)}</div>
    <div class="card-desc">${esc(code.desc)}</div>
    <div class="card-foot">
      <span class="cat-tag">${esc(catLabel)}</span>
      <span class="theme-dots">${themeDots(code)}</span>
    </div>
  </article>`;
}

export function renderGrid(container, codes) {
  container.innerHTML = codes.map(cardHtml).join('');
}
