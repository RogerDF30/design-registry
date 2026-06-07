// Loads the canonical registry.json and builds lookup indexes.
export const store = {
  meta: null,
  themes: [],
  themeByName: new Map(),
  codes: [],
  byCode: new Map(),
};

export async function loadRegistry() {
  const res = await fetch('registry.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Failed to load registry.json (${res.status})`);
  const data = await res.json();
  store.meta = data.meta;
  store.themes = data.themes;
  store.codes = data.codes;
  store.themeByName = new Map(data.themes.map((t) => [t.name, t]));
  store.byCode = new Map(data.codes.map((c) => [c.code, c]));
  return store;
}

// Accent swatch color for a theme name (used for the card theme dots).
export function themeSwatch(name) {
  const t = store.themeByName.get(name);
  if (!t) return '#ccc';
  // representative fill: dark themes show bg, light show accent
  if (t.mode === 'dark') return t.bg;
  return t.accent || t.accent_right || '#E01E23';
}
