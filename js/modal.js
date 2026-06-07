// Preview modal: header + copy actions + meta + sandboxed preview iframe.
// Opening/closing is driven by the router so deep-links and back/forward work.
import { store } from './store.js';
import { buildPayload, copyToClipboard } from './clipboard.js';
import { toast } from './toast.js';

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let overlay, root, currentCode = null, curFrame = null;
let viewMode = 'desktop'; // 'desktop' | 'mobile' — persists across opens
const MOBILE_W = 390;

export function isOpen() { return overlay?.classList.contains('open'); }
export function openCode() { return currentCode; }

// Size the preview iframe (and modal width) to the component's natural content,
// clamped to the viewport — so short previews don't float in dead space and wide
// ones aren't clipped. In mobile mode the frame is pinned to a phone width so the
// component's responsive layout can be inspected.
function fitFrame() {
  const f = curFrame;
  if (!f) return;
  let doc;
  try { doc = f.contentDocument; } catch (_) { return; }
  if (!doc || !doc.body) return;
  const modal = root.querySelector('.modal');
  const stage = root.querySelector('.preview-stage');

  if (viewMode === 'mobile') {
    stage.classList.add('is-mobile');
    f.style.width = MOBILE_W + 'px';
    if (modal) modal.style.maxWidth = Math.min(window.innerWidth - 32, 480) + 'px';
  } else {
    stage.classList.remove('is-mobile');
    f.style.width = '100%';
    const widthCap = Math.min(window.innerWidth - 32, 1180);
    // Give the frame generous room first so responsive content expands to its
    // own max-width before we measure (otherwise it would lock to a stale width).
    if (modal) modal.style.maxWidth = widthCap + 'px';
    void doc.body.offsetWidth; // force reflow
    // Measure the component's natural width = horizontal extent of the body's
    // children (so a centered 760px block reports ~760, not the frame width),
    // and also honor any genuine overflow. This lets responsive multi-column
    // components claim their full desktop layout instead of shrinking.
    let min = Infinity, max = -Infinity;
    for (const ch of doc.body.children) {
      const r = ch.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      min = Math.min(min, r.left);
      max = Math.max(max, r.right);
    }
    const bodyPad = parseFloat(getComputedStyle(doc.body).paddingLeft) || 24;
    const extent = isFinite(max) ? Math.ceil(max - min + bodyPad * 2) : 0;
    const overflow = Math.max(doc.body.scrollWidth, doc.documentElement.scrollWidth);
    const cw = Math.max(extent, overflow > f.clientWidth + 1 ? overflow : 0);
    if (modal) modal.style.maxWidth = Math.min(Math.max(cw, 360), widthCap) + 'px';
  }

  // measure height after the width change has reflowed the content
  requestAnimationFrame(() => {
    const ch = Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight);
    const heightCap = Math.max(Math.round(window.innerHeight * 0.85) - 150, 220);
    f.style.height = Math.max(160, Math.min(ch, heightCap)) + 'px';
  });
}

export function initModal() {
  overlay = document.getElementById('modalOverlay');
  root = document.getElementById('modalRoot');

  window.addEventListener('resize', () => { if (isOpen()) fitFrame(); });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) location.hash = '';
  });
  // delegated clicks inside the modal
  root.addEventListener('click', async (e) => {
    const close = e.target.closest('[data-close]');
    if (close) { location.hash = ''; return; }
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn && currentCode) {
      const kind = copyBtn.dataset.copy;
      const ok = await copyToClipboard(await buildPayload(currentCode, kind));
      const label = kind === 'id' ? 'Reference id' : kind === 'snippet' ? 'Snippet' : 'AI context';
      toast(ok ? `${label} copied` : 'Copy failed', !ok);
      return;
    }
    const vt = e.target.closest('.vt-btn');
    if (vt) {
      viewMode = vt.dataset.view;
      root.querySelectorAll('.vt-btn').forEach((b) => b.classList.toggle('active', b === vt));
      fitFrame();
      return;
    }
    const perma = e.target.closest('[data-permalink]');
    if (perma && currentCode) {
      const url = location.origin + location.pathname + '#' + currentCode;
      const ok = await copyToClipboard(url);
      toast(ok ? 'Permalink copied' : 'Copy failed', !ok);
    }
  });
}

export function showModal(code) {
  const c = store.byCode.get(code);
  if (!c) return false;
  currentCode = code;
  const catLabel = store.meta.categories.find((x) => x.code === c.category)?.label || c.category;
  const srcLabel = 'CompanyStore.IO · Native';
  root.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(c.code)} ${esc(c.name)}">
      <div class="modal-header">
        <span class="modal-code">${esc(c.code)}</span>
        <span class="modal-name">${esc(c.name)}</span>
        <div class="modal-actions">
          <button class="m-copy" data-copy="snippet">Copy snippet</button>
          <button class="m-copy" data-copy="ai">Copy AI context</button>
          <button class="m-copy" data-copy="id">Copy id</button>
          <button class="modal-close" data-close aria-label="Close">&times;</button>
        </div>
      </div>
      <div class="modal-meta">
        <span class="meta-pill">Category <b>${esc(catLabel)}</b></span>
        <span class="meta-pill">Themes <b>${esc(c.themesLabel)}</b></span>
        <span class="meta-pill">Source <b>Brand-native</b></span>
        <div class="view-toggle" role="group" aria-label="Viewport">
          <button class="vt-btn ${viewMode === 'desktop' ? 'active' : ''}" data-view="desktop">Desktop</button>
          <button class="vt-btn ${viewMode === 'mobile' ? 'active' : ''}" data-view="mobile">Mobile</button>
        </div>
      </div>
      <div class="modal-body">
        <div class="preview-stage${viewMode === 'mobile' ? ' is-mobile' : ''}">
          <iframe class="preview-frame" title="${esc(c.code)} preview"
            sandbox="allow-scripts allow-same-origin allow-popups"
            src="${esc(c.preview.files[0])}"></iframe>
        </div>
      </div>
      <div class="modal-footer">
        <span class="src">${esc(srcLabel)}</span>
        <span>${esc(c.desc)}</span>
        <button class="permalink" data-permalink>#${esc(c.code)}</button>
      </div>
    </div>`;
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  curFrame = root.querySelector('.preview-frame');
  curFrame.addEventListener('load', () => {
    fitFrame();
    // re-fit once fonts/animations have settled layout
    setTimeout(fitFrame, 260);
  });
  return true;
}

export function hideModal() {
  if (!overlay) return;
  overlay.classList.remove('open');
  root.innerHTML = '';
  document.body.style.overflow = '';
  currentCode = null;
  curFrame = null;
}
