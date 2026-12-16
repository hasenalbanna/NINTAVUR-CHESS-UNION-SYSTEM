// ==========================================================================
// NINTAVUR CHESS UNION — THEME ENGINE (Light / Dark / System)
// - Preserves any theme a user already saved in `tts_theme_mode`
// - Defaults to `system` (prefers-color-scheme) ONLY when nothing is saved
// ==========================================================================

const STORAGE_KEY = 'tts_theme_mode';
let _mqBound = false;

export function getSavedThemePreference() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch (_) {}
  return 'system';
}

export function resolveEffectiveTheme(pref = getSavedThemePreference()) {
  if (pref === 'light' || pref === 'dark') return pref;
  try {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
  } catch (_) {}
  return 'light';
}

export function applyTheme(pref = getSavedThemePreference(), { persist = false } = {}) {
  const cleanPref = (pref === 'light' || pref === 'dark' || pref === 'system') ? pref : 'system';
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, cleanPref); } catch (_) {}
  }
  const effective = resolveEffectiveTheme(cleanPref);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-theme', effective);
    root.setAttribute('data-theme-pref', cleanPref);
    if (effective === 'dark') {
      root.classList.add('dark-theme');
      document.body?.classList.add('dark-theme');
    } else {
      root.classList.remove('dark-theme');
      document.body?.classList.remove('dark-theme');
    }
  }
  return { pref: cleanPref, effective };
}

export function initThemeEngine() {
  applyTheme(getSavedThemePreference(), { persist: false });
  if (!_mqBound && typeof window !== 'undefined' && window.matchMedia) {
    _mqBound = true;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (getSavedThemePreference() === 'system') {
        applyTheme('system', { persist: false });
      }
    };
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onChange);
    else if (typeof mq.addListener === 'function') mq.addListener(onChange);
  }
}

