/* Shared appearance store, loaded before React and before the first paint. */
(function () {
  'use strict';
  const key = 'skillswap:appearance:v1';
  const root = document.documentElement;
  const valid = value => ['light', 'dark', 'system'].includes(value) ? value : 'system';
  let media = null;
  try { media = window.matchMedia('(prefers-color-scheme: dark)'); } catch { /* old browsers */ }
  let preference = 'system';
  try { preference = valid(window.localStorage.getItem(key)); } catch { /* private browsing */ }
  let snapshot;
  const listeners = new Set();
  function update() {
    const resolved = preference === 'system' ? (media?.matches ? 'dark' : 'light') : preference;
    root.dataset.theme = resolved;
    root.dataset.themePreference = preference;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#111318' : '#f6f7f9');
    if (snapshot?.preference === preference && snapshot?.resolved === resolved) return;
    snapshot = Object.freeze({ preference, resolved });
    listeners.forEach(listener => listener());
  }
  function setPreference(value) {
    preference = valid(value);
    try { window.localStorage.setItem(key, preference); } catch { /* still apply for this tab */ }
    update();
  }
  if (media?.addEventListener) media.addEventListener('change', update);
  else media?.addListener?.(update);
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    // Ignore sessionStorage events, including when storage is blocked.
    if (event.storageArea) {
      try { if (event.storageArea !== window.localStorage) return; } catch { return; }
    }
    preference = valid(event.newValue);
    update();
  });
  update();
  window.SkillSwapTheme = Object.freeze({
    getSnapshot: () => snapshot,
    subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener); },
    setPreference
  });
})();
