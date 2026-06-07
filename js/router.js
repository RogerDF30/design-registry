// Hash router — makes every code deep-linkable (#ANM-001) so a teammate or AI
// agent can jump straight to a component. Drives the modal so back/forward and
// the Esc key all behave.
import { store } from './store.js';
import { showModal, hideModal } from './modal.js';
import { toast } from './toast.js';

function currentHashCode() {
  const raw = decodeURIComponent(location.hash.replace(/^#/, '')).trim().toUpperCase();
  return raw;
}

function syncFromHash() {
  const code = currentHashCode();
  if (!code) { hideModal(); return; }
  if (store.byCode.has(code)) {
    showModal(code);
    const card = document.querySelector(`.card[data-code="${code}"]`);
    if (card) card.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } else {
    hideModal();
    toast(`Unknown code: ${code}`, true);
    history.replaceState(null, '', location.pathname + location.search);
  }
}

export function initRouter() {
  window.addEventListener('hashchange', syncFromHash);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && location.hash) location.hash = '';
  });
  syncFromHash(); // honor an initial deep-link on load
}

// Programmatic open used by card clicks (keeps history clean).
export function navigateToCode(code) {
  if (location.hash.slice(1).toUpperCase() === code) syncFromHash();
  else location.hash = code;
}
