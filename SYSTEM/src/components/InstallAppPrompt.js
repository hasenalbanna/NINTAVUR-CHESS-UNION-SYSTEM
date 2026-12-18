// ==========================================================================
// NINTAVUR CHESS UNION — PWA INSTALL APP PROMPT (MOBILE & DESKTOP)
// Captures beforeinstallprompt + shows native install / iOS Home Screen popup
// ==========================================================================
import { Icon } from '../utils/uiSystem.js';
import { showToast } from '../utils/helpers.js';

let _deferredPrompt = null;
let _initialized = false;

export function isAppInstalled() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator?.standalone === true
  );
}

function isIosSafari() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) && !window.MSStream;
}

export function initInstallPromptListener(onAvailable = null) {
  if (_initialized || typeof window === 'undefined') return;
  _initialized = true;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredPrompt = e;
    if (typeof onAvailable === 'function') onAvailable();
    setTimeout(() => maybeShowInstallPopupBanner(), 1600);
  });

  window.addEventListener('appinstalled', () => {
    _deferredPrompt = null;
    document.getElementById('ncu-install-popup')?.remove();
    showToast('Nintavur Chess Union app installed!', 'success');
  });
}

function openInstallGuideModal() {
  if (typeof document === 'undefined') return;
  document.getElementById('ncu-install-guide-modal')?.remove();
  const ios = isIosSafari();
  const el = document.createElement('div');
  el.id = 'ncu-install-guide-modal';
  el.style.cssText = 'position:fixed;inset:0;z-index:10260;background:rgba(10,12,18,0.45);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;';
  el.innerHTML = `
    <div style="width:100%;max-width:390px;border-radius:26px;padding:22px;background:var(--surface,#e6e7ea);color:var(--text-primary,#0e0e10);border:1px solid var(--border,#d0d2d7);box-shadow:0 24px 60px rgba(0,0,0,0.35);display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;align-items:center;gap:12px;">
        <img src="/favicon.png" alt="NCU" style="width:48px;height:48px;border-radius:14px;object-fit:cover;border:1px solid var(--border);" />
        <div>
          <h3 style="margin:0;font-size:18px;font-weight:700;">Install NCU Chess App</h3>
          <div style="font-size:13px;color:var(--text-secondary);">Quick shortcut on your Home Screen or Desktop</div>
        </div>
      </div>
      <div style="padding:14px;border-radius:16px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);font-size:13.5px;line-height:1.55;">
        ${ios
          ? '1. Tap the <strong>Share</strong> icon in Safari.<br/>2. Scroll down and tap <strong>Add to Home Screen</strong>.<br/>3. Tap <strong>Add</strong> to install Nintavur Chess Union.'
          : 'Open your browser menu (<strong>⋮</strong> or address bar install icon) and select <strong>Install Nintavur Chess Union</strong> or <strong>Add to Home Screen</strong>.'}
      </div>
      <button type="button" id="ncu-ig-close" class="ds-btn ds-btn-primary" style="width:100%;">Got it</button>
    </div>
  `;
  el.querySelector('#ncu-ig-close')?.addEventListener('click', () => el.remove());
  el.addEventListener('click', (e) => { if (e.target === el) el.remove(); });
  document.body.appendChild(el);
}

export async function triggerAppInstall() {
  if (isAppInstalled()) {
    showToast('App is already installed on this device.', 'info');
    return true;
  }
  if (_deferredPrompt) {
    try {
      _deferredPrompt.prompt();
      const res = await _deferredPrompt.userChoice;
      if (res?.outcome === 'accepted') {
        _deferredPrompt = null;
        document.getElementById('ncu-install-popup')?.remove();
        return true;
      }
      return false;
    } catch (_) {
      openInstallGuideModal();
      return false;
    }
  }
  openInstallGuideModal();
  return false;
}

export function maybeShowInstallPopupBanner() {
  if (typeof document === 'undefined' || typeof localStorage === 'undefined') return;
  if (isAppInstalled()) return;
  if (!_deferredPrompt && !isIosSafari()) return;
  if (document.getElementById('ncu-install-popup')) return;

  try {
    const dismissedAt = Number(localStorage.getItem('ncu_install_dismissed_at') || 0);
    if (dismissedAt && Date.now() - dismissedAt < 3 * 24 * 60 * 60 * 1000) return;
  } catch (_) {}

  const banner = document.createElement('div');
  banner.id = 'ncu-install-popup';
  banner.style.cssText = 'position:fixed;bottom:18px;right:18px;left:18px;max-width:410px;margin:0 auto;z-index:9940;border-radius:22px;padding:12px 14px;display:flex;align-items:center;gap:12px;background:rgba(255,255,255,0.82);backdrop-filter:blur(22px) saturate(180%);-webkit-backdrop-filter:blur(22px) saturate(180%);border:1px solid rgba(255,255,255,0.7);box-shadow:0 18px 42px rgba(0,0,0,0.22);color:#0e0e10;';
  if (document.documentElement.getAttribute('data-theme') === 'dark') {
    banner.style.background = 'rgba(24,24,29,0.86)';
    banner.style.borderColor = 'rgba(255,255,255,0.16)';
    banner.style.color = '#f4f4f6';
  }
  banner.innerHTML = `
    <img src="/favicon.png" alt="NCU" style="width:42px;height:42px;border-radius:12px;object-fit:cover;flex-shrink:0;" />
    <div style="flex:1;min-width:0;">
      <div style="font-size:14px;font-weight:700;line-height:1.2;">Install NCU Chess App</div>
      <div style="font-size:12px;opacity:0.75;">Add shortcut to your home screen</div>
    </div>
    <button type="button" id="ncu-install-now-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="white-space:nowrap;">Install</button>
    <button type="button" id="ncu-install-dismiss-btn" style="background:none;border:none;color:inherit;opacity:0.65;cursor:pointer;padding:4px;display:inline-flex;" aria-label="Dismiss install prompt">${Icon('x', { size: 16 })}</button>
  `;

  banner.querySelector('#ncu-install-now-btn')?.addEventListener('click', () => triggerAppInstall());
  banner.querySelector('#ncu-install-dismiss-btn')?.addEventListener('click', () => {
    try { localStorage.setItem('ncu_install_dismissed_at', String(Date.now())); } catch (_) {}
    banner.remove();
  });

  document.body.appendChild(banner);
}
