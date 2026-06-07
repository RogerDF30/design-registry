// Builds the three copy payloads (id / snippet / AI context). Snippet + AI
// context fetch the code's standalone native preview file (the real, paste-ready,
// offline-safe component markup) so what an agent receives is on-brand code.
import { store } from './store.js';

const CAT_NOUN = {
  TYP: 'Typography', SPC: 'Spacing', LAY: 'Layout', HRO: 'Hero', NAV: 'Navigation',
  CRD: 'Card', BTN: 'Button', FRM: 'Form', DAT: 'Data Display', MOD: 'Modal/Overlay',
  ANM: 'Animation', MET: 'Widget', ICN: 'Icon', FTR: 'Footer', SCT: 'Section',
};
const BRAND_TOKENS =
  'red #E01E23 · black #121212 · grey #AFAFAF · offwhite #FAFAFA · faded-red #FDF2F2 · Font: Manrope';

const cache = new Map();
async function previewMarkup(c) {
  const file = c.preview.files[0];
  if (cache.has(file)) return cache.get(file);
  let txt = '';
  try {
    txt = await (await fetch(file, { cache: 'force-cache' })).text();
  } catch (_) { /* leave empty */ }
  cache.set(file, txt);
  return txt;
}

export async function buildPayload(code, kind) {
  const c = store.byCode.get(code);
  if (!c) return '';
  if (kind === 'id') return c.code;
  const markup = (await previewMarkup(c)).trim();
  if (kind === 'snippet') {
    return markup || `<!-- ${c.code} ${c.name} -->`;
  }
  // AI context
  const catNoun = CAT_NOUN[c.category] || c.category;
  return [
    `# Design Registry component: ${c.code} — ${c.name}`,
    `Category: ${c.category} (${catNoun}) · Applies to themes: ${c.themesLabel}`,
    `Reference: open #${c.code} in the CompanyStore.IO Design Registry`,
    ``,
    `## Brand tokens`,
    BRAND_TOKENS,
    ``,
    `## Description`,
    c.desc,
    ``,
    `## Markup (brand-native, self-contained, offline-safe)`,
    '```html',
    markup,
    '```',
    ``,
    `## Notes`,
    `First-party CompanyStore.IO component — uses only brand tokens + Manrope. Drop-in; no third-party CSS/JS required.`,
  ].join('\n');
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (_) {
    return false;
  }
}
