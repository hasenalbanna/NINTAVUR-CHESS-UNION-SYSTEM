// ==========================================================================
// NINTAVUR CHESS UNION — LIQUID IPHONE GLASSMORPHISM NOTIFICATION POPUP
// Centered floating card (never fullscreen), optional image + message text,
// smooth Close button, & per-user seen tracking for Student/Coach logins.
// ==========================================================================
import { escapeHtml } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';
import { openPortalEditProfileModal } from '../utils/profileSelfService.js';

const NOTIF_GLASS_CSS = `
  .ncu-notif-backdrop {
    position: fixed;
    inset: 0;
    z-index: 10250;
    background: rgba(10, 12, 18, 0.34);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 18px;
    box-sizing: border-box;
    animation: ncuNotifFade 0.2s ease-out;
  }
  .ncu-notif-glass-card {
    width: 100%;
    max-width: 410px;
    max-height: 84vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 28px;
    position: relative;
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.84) 0%, rgba(242, 244, 248, 0.72) 100%);
    backdrop-filter: blur(28px) saturate(190%);
    -webkit-backdrop-filter: blur(28px) saturate(190%);
    border: 1px solid rgba(255, 255, 255, 0.75);
    box-shadow: 0 28px 64px rgba(8, 12, 24, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.85);
    color: #0e0e10;
    font-family: var(--font-sans, 'Inter Tight Variable', system-ui, sans-serif);
    animation: ncuNotifPop 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  html[data-theme="dark"] .ncu-notif-glass-card,
  body.dark-theme .ncu-notif-glass-card {
    background: linear-gradient(155deg, rgba(32, 34, 42, 0.82) 0%, rgba(16, 17, 22, 0.78) 100%);
    border: 1px solid rgba(255, 255, 255, 0.16);
    box-shadow: 0 28px 64px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.14);
    color: #f4f4f6;
  }
  .ncu-notif-pill-top {
    width: 38px;
    height: 4px;
    border-radius: 9999px;
    background: rgba(120, 126, 140, 0.38);
    margin: 10px auto 4px;
    flex-shrink: 0;
  }
  .ncu-notif-media {
    width: 100%;
    max-height: 220px;
    object-fit: cover;
    display: block;
    border-radius: 18px;
    border: 1px solid rgba(148, 163, 184, 0.22);
  }
  .ncu-notif-body {
    padding: 12px 18px 18px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ncu-notif-close-btn {
    width: 100%;
    min-height: 44px;
    border-radius: 9999px;
    border: none;
    background: #111113;
    color: #ffffff;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: transform 0.14s ease, opacity 0.14s ease;
  }
  html[data-theme="dark"] .ncu-notif-close-btn,
  body.dark-theme .ncu-notif-close-btn {
    background: #f4f4f6;
    color: #111113;
  }
  .ncu-notif-close-btn:active {
    transform: scale(0.98);
  }
  @keyframes ncuNotifFade {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes ncuNotifPop {
    from { opacity: 0; transform: translateY(14px) scale(0.95); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
`;

function ensureNotifStyles() {
  if (typeof document === 'undefined') return;
  let el = document.getElementById('ncu-notif-glass-style');
  if (!el) {
    el = document.createElement('style');
    el.id = 'ncu-notif-glass-style';
    document.head.appendChild(el);
  }
  el.textContent = NOTIF_GLASS_CSS;
}

function getSeenKey(userEmail, notifId) {
  const em = String(userEmail || 'member').toLowerCase().trim().replace(/[^a-z0-9@._-]/g, '');
  return `ncu_seen_notif_${em}_${String(notifId || '')}`;
}

export function markNotificationSeen(userEmail, notif) {
  if (!notif?.id || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(getSeenKey(userEmail, notif.id), String(notif.updatedAt || notif.createdAt || 'seen'));
  } catch (_) {}
}

export function isNotificationUnseen(userEmail, notif) {
  if (!notif?.id || typeof localStorage === 'undefined') return false;
  try {
    const val = localStorage.getItem(getSeenKey(userEmail, notif.id));
    const stamp = String(notif.updatedAt || notif.createdAt || 'seen');
    return val !== stamp;
  } catch (_) {
    return false;
  }
}

export function openNotificationGlassCard(notifListOrOne, { userEmail = '', markSeen = false, onClose = null, store = null } = {}) {
  if (typeof document === 'undefined') return;
  const items = (Array.isArray(notifListOrOne) ? notifListOrOne : [notifListOrOne]).filter(Boolean);
  if (items.length === 0) return;

  ensureNotifStyles();
  document.getElementById('ncu-notif-glass-popup')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'ncu-notif-glass-popup';
  overlay.className = 'ncu-notif-backdrop';

  let idx = 0;

  const closePopup = () => {
    items.forEach(n => { if (markSeen) markNotificationSeen(userEmail, n); });
    document.removeEventListener('keydown', onEsc);
    overlay.remove();
    if (typeof onClose === 'function') onClose();
  };
  const onEsc = (e) => { if (e.key === 'Escape') closePopup(); };
  document.addEventListener('keydown', onEsc);

  const renderCard = () => {
    const cur = items[idx] || items[0];
    if (markSeen && !cur.isPhotoReminder) markNotificationSeen(userEmail, cur);
    const dtLabel = cur.updatedAt || cur.createdAt
      ? new Date(cur.updatedAt || cur.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      : 'Today';
    const audienceLabel = cur.isPhotoReminder
      ? 'Profile Photo Required'
      : (cur.audience === 'Students' ? 'Students Notice' : (cur.audience === 'Coaches' ? 'Coaches Notice' : 'Academy Announcement'));

    overlay.innerHTML = `
      <div class="ncu-notif-glass-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(cur.title || 'Announcement')}">
        <div class="ncu-notif-pill-top"></div>
        <div class="ncu-notif-body">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:inline-flex;align-items:center;gap:7px;">
              <span style="width:28px;height:28px;border-radius:9999px;background:rgba(17,17,19,0.1);display:inline-flex;align-items:center;justify-content:center;">
                ${Icon(cur.isPhotoReminder ? 'camera' : 'bell', { size: 14 })}
              </span>
              <div style="font-size:12px;font-weight:700;opacity:0.78;">${escapeHtml(audienceLabel)} · ${escapeHtml(dtLabel)}</div>
            </div>
            ${items.length > 1 ? `<span style="font-size:11.5px;font-weight:700;opacity:0.72;">${idx + 1} / ${items.length}</span>` : ''}
          </div>

          ${cur.imageUrl ? `<img src="${escapeHtml(cur.imageUrl)}" alt="${escapeHtml(cur.title || 'Notification image')}" class="ncu-notif-media" />` : ''}

          <div>
            <h3 style="margin:0;font-size:20px;font-weight:700;letter-spacing:-0.02em;line-height:1.25;">${escapeHtml(cur.title || 'Nintavur Chess Union')}</h3>
            ${cur.message ? `<p style="margin:8px 0 0;font-size:14.5px;line-height:1.55;opacity:0.86;white-space:pre-line;">${escapeHtml(cur.message)}</p>` : ''}
          </div>

          <div style="display:flex;align-items:center;gap:8px;margin-top:4px;flex-wrap:wrap;">
            ${cur.isPhotoReminder ? `
              <button type="button" id="ncu-notif-upload-photo-btn" class="ncu-notif-close-btn" style="flex:1;">
                ${Icon('camera', { size: 15 })}<span>Upload Photo Now</span>
              </button>
              <button type="button" id="ncu-notif-close-btn" class="ncu-notif-close-btn" style="width:auto;padding:0 18px;background:rgba(128,128,140,0.22);color:inherit;">
                <span>Later</span>
              </button>
            ` : items.length > 1 && idx < items.length - 1 ? `
              <button type="button" id="ncu-notif-next-btn" class="ncu-notif-close-btn" style="flex:1;">
                <span>Next (${idx + 2}/${items.length})</span>
              </button>
              <button type="button" id="ncu-notif-close-btn" class="ncu-notif-close-btn" style="width:auto;padding:0 18px;background:rgba(128,128,140,0.22);color:inherit;">
                <span>Close</span>
              </button>
            ` : `
              <button type="button" id="ncu-notif-close-btn" class="ncu-notif-close-btn">
                <span>Close</span>
              </button>
            `}
          </div>
        </div>
      </div>
    `;

    overlay.querySelector('#ncu-notif-upload-photo-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopup();
      if (store) {
        const isStu = Boolean(store.isStudent?.() || store.viewAsPreview?.mode === 'student');
        const actor = isStu ? store.getMyStudentProfile?.() : store.getMyCoachProfile?.();
        if (actor) {
          openPortalEditProfileModal({
            type: isStu ? 'student' : 'coach',
            record: actor,
            store,
            onSaved: () => window.__refreshSidebarAndCreators?.()
          });
        }
      }
    });
    overlay.querySelector('#ncu-notif-close-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopup();
    });
    overlay.querySelector('#ncu-notif-next-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (idx < items.length - 1) {
        idx += 1;
        renderCard();
      } else {
        closePopup();
      }
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closePopup();
  });

  document.body.appendChild(overlay);
  renderCard();
}

export function getMissingPhotoReminder(store) {
  if (!store || store.viewAsPreview) return null;
  const isStu = Boolean(store.isStudent?.() || store.currentUser?.role === 'student');
  const isCoa = Boolean(store.isCoach?.() || store.isBranchAdmin?.() || store.currentUser?.role === 'coach');
  if (!isStu && !isCoa) return null;
  const actor = isStu ? store.getMyStudentProfile?.() : store.getMyCoachProfile?.();
  if (!actor) return null;
  const hasPhoto = Boolean(String(actor.photoUrl || actor.photo || '').trim());
  if (hasPhoto) return null;
  return {
    id: '__ncu_photo_reminder__',
    title: 'Upload Your Profile Photo',
    message: 'Your profile photo is missing. Please upload your photo so your NCU ID Card, Coaches/Students Directory & Profile are updated. This reminder stays until you upload your photo.',
    audience: isStu ? 'Students' : 'Coaches',
    isPhotoReminder: true,
    active: true
  };
}

let _loginPopupShownForSession = '';

export function maybeShowLoginNotificationPopup(store) {
  if (!store || typeof store.getActiveNotificationsForUser !== 'function') return;
  const isStu = Boolean(store.isStudent?.() || store.viewAsPreview?.mode === 'student');
  const isCoa = Boolean(store.isCoach?.() || store.isBranchAdmin?.() || store.viewAsPreview?.mode === 'coach');
  if (!isStu && !isCoa) return;

  const userEmail = String(store.currentUser?.email || store.currentUser?.id || 'member').toLowerCase().trim();
  const active = store.getActiveNotificationsForUser();
  const unseen = active.filter(n => isNotificationUnseen(userEmail, n));
  const photoReminder = getMissingPhotoReminder(store);
  const queue = photoReminder ? [photoReminder, ...unseen] : unseen;
  if (!queue.length) return;

  const sig = `${userEmail}:${queue.map(n => `${n.id}_${n.updatedAt || ''}`).join(',')}`;
  if (_loginPopupShownForSession === sig) return;
  _loginPopupShownForSession = sig;

  setTimeout(() => {
    if (document.getElementById('ncu-notif-glass-popup')) return;
    openNotificationGlassCard(queue, { userEmail, markSeen: true, store });
  }, 450);
}
