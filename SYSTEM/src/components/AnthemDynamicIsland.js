// ==========================================================================
// NINTAVUR CHESS UNION — DYNAMIC ISLAND NCU ANTHEM AUDIO PLAYER
// Shown ONLY on Student, Coach, and Branch Admin portals.
// Persistent audio playback across tab switches with smooth pill expansion.
// ==========================================================================

const ANTHEM_AUDIO_SRC = '/assets/ncu-anthem.aac';
const DI_POS_KEY = 'ncu_di_pos_v1';

let islandExpanded = false;
let outsideClickBound = false;
let resizeBound = false;
let didJustDrag = false;

function loadSavedIslandPos() {
  try {
    const raw = localStorage.getItem(DI_POS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (typeof p?.x === 'number' && typeof p?.y === 'number') return p;
  } catch (_) {}
  return null;
}

function saveIslandPos(x, y) {
  try {
    localStorage.setItem(DI_POS_KEY, JSON.stringify({ x: Math.round(x), y: Math.round(y) }));
  } catch (_) {}
}

function clampIslandToViewport(root) {
  if (!root || typeof window === 'undefined') return;
  const saved = loadSavedIslandPos();
  if (!saved) {
    root.classList.remove('has-custom-pos');
    root.style.left = '';
    root.style.top = '';
    root.style.right = '';
    root.style.bottom = '';
    root.style.transform = '';
    return;
  }
  const rect = root.getBoundingClientRect();
  const w = rect.width || 180;
  const h = rect.height || 40;
  const maxX = Math.max(8, window.innerWidth - w - 8);
  const maxY = Math.max(8, window.innerHeight - h - 8);
  const x = Math.min(Math.max(8, saved.x), maxX);
  const y = Math.min(Math.max(8, saved.y), maxY);
  root.classList.add('has-custom-pos');
  root.style.left = `${x}px`;
  root.style.top = `${y}px`;
  root.style.right = 'auto';
  root.style.bottom = 'auto';
  root.style.transform = 'none';
}

function attachDragBehavior(root, handleEl) {
  if (!root || !handleEl) return;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;
  let moved = false;

  handleEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input, a')) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    const rect = root.getBoundingClientRect();
    origLeft = rect.left;
    origTop = rect.top;
    try { handleEl.setPointerCapture(e.pointerId); } catch (_) {}
  });

  handleEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    didJustDrag = true;
    const rect = root.getBoundingClientRect();
    const maxX = Math.max(8, window.innerWidth - rect.width - 8);
    const maxY = Math.max(8, window.innerHeight - rect.height - 8);
    const nextX = Math.min(Math.max(8, origLeft + dx), maxX);
    const nextY = Math.min(Math.max(8, origTop + dy), maxY);
    root.classList.add('has-custom-pos', 'is-dragging');
    root.style.left = `${nextX}px`;
    root.style.top = `${nextY}px`;
    root.style.right = 'auto';
    root.style.bottom = 'auto';
    root.style.transform = 'none';
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    root.classList.remove('is-dragging');
    try { handleEl.releasePointerCapture(e.pointerId); } catch (_) {}
    if (moved) {
      const rect = root.getBoundingClientRect();
      saveIslandPos(rect.left, rect.top);
      setTimeout(() => { didJustDrag = false; }, 120);
    }
  };

  handleEl.addEventListener('pointerup', endDrag);
  handleEl.addEventListener('pointercancel', endDrag);
}

function formatTimeSec(sec) {
  const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function getAnthemAudio() {
  if (typeof window === 'undefined') return null;
  if (!window.__ncuAnthemAudio) {
    const audio = new Audio(ANTHEM_AUDIO_SRC);
    audio.preload = 'metadata';
    audio.loop = false;
    window.__ncuAnthemAudio = audio;
  }
  return window.__ncuAnthemAudio;
}

function injectDynamicIslandStyles() {
  if (document.getElementById('ncu-anthem-island-styles')) return;
  const style = document.createElement('style');
  style.id = 'ncu-anthem-island-styles';
  style.textContent = `
    #ncu-anthem-island-root {
      position: fixed;
      top: 8px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1250;
      display: flex;
      justify-content: center;
      pointer-events: none;
    }
    #ncu-anthem-island-root.has-custom-pos {
      transform: none;
    }
    #ncu-anthem-island-root.is-dragging .ncu-di-shell {
      cursor: grabbing;
      box-shadow: 0 18px 44px rgba(2, 6, 23, 0.58), 0 0 0 2px rgba(255, 255, 255, 0.28);
    }
    .ncu-di-shell {
      position: relative;
      pointer-events: auto;
      touch-action: none;
      background:
        radial-gradient(120% 80% at 8% 0%, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0) 48%),
        radial-gradient(90% 80% at 96% 100%, rgba(56, 189, 248, 0.22) 0%, rgba(244, 114, 182, 0.08) 45%, transparent 72%),
        linear-gradient(155deg, rgba(18, 22, 34, 0.86) 0%, rgba(6, 8, 14, 0.92) 100%);
      backdrop-filter: blur(26px) saturate(210%);
      -webkit-backdrop-filter: blur(26px) saturate(210%);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.24);
      box-shadow:
        0 14px 36px rgba(2, 6, 23, 0.45),
        inset 0 1px 0 rgba(255, 255, 255, 0.34),
        inset 0 -1px 0 rgba(56, 189, 248, 0.18);
      border-radius: 999px;
      transition: width 0.34s cubic-bezier(0.32, 1.18, 0.56, 1),
                  border-radius 0.34s cubic-bezier(0.32, 1.18, 0.56, 1),
                  padding 0.26s ease,
                  box-shadow 0.26s ease,
                  transform 0.2s cubic-bezier(0.32, 0.72, 0, 1);
      overflow: hidden;
      font-family: var(--font-sans, 'Inter Tight Variable', sans-serif);
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    .ncu-di-shell::before {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      padding: 1px;
      background: linear-gradient(135deg, rgba(255,255,255,0.62) 0%, rgba(125,211,252,0.34) 24%, transparent 52%, rgba(244,114,182,0.28) 84%, rgba(255,255,255,0.45) 100%);
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      pointer-events: none;
    }
    .ncu-di-grip {
      display: inline-flex;
      flex-direction: column;
      gap: 2px;
      padding: 0 2px 0 3px;
      opacity: 0.55;
      cursor: grab;
      flex-shrink: 0;
    }
    .ncu-di-grip i {
      display: block;
      width: 3px;
      height: 3px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 5px 0 0 #ffffff;
    }
    .ncu-di-shell:not(.is-expanded) {
      height: 40px;
      padding: 4px 6px 4px 7px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      max-width: calc(100vw - 120px);
      cursor: pointer;
    }
    .ncu-di-shell:not(.is-expanded):hover {
      border-color: rgba(255, 255, 255, 0.28);
      box-shadow: 0 14px 36px rgba(2, 6, 23, 0.52), 0 0 0 1px rgba(56, 189, 248, 0.22);
    }
    .ncu-di-shell.is-expanded {
      width: min(352px, calc(100vw - 20px));
      border-radius: 26px;
      padding: 13px 15px 14px;
      display: flex;
      flex-direction: column;
      gap: 11px;
      box-shadow: 0 22px 54px rgba(2, 6, 23, 0.62), 0 0 0 1px rgba(255, 255, 255, 0.14);
    }
    .ncu-di-disc {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      background: radial-gradient(circle at 30% 30%, #f59e0b, #b45309 55%, #0f172a 100%);
      border: 1.5px solid rgba(253, 224, 71, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      font-size: 13px;
      box-shadow: 0 2px 8px rgba(245, 158, 11, 0.35);
    }
    .ncu-di-shell.is-expanded .ncu-di-disc {
      width: 42px;
      height: 42px;
      font-size: 20px;
    }
    .ncu-di-shell.is-playing .ncu-di-disc {
      animation: ncuDiSpin 6s linear infinite;
    }
    @keyframes ncuDiSpin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .ncu-di-pill-title {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.01em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: #f8fafc;
    }
    .ncu-di-eq {
      display: inline-flex;
      align-items: flex-end;
      gap: 2px;
      height: 14px;
      padding: 0 2px;
      flex-shrink: 0;
    }
    .ncu-di-eq i {
      display: block;
      width: 2.5px;
      height: 4px;
      border-radius: 999px;
      background: #38bdf8;
      transition: height 0.2s ease;
    }
    .ncu-di-shell.is-playing .ncu-di-eq i:nth-child(1) { background: #34d399; animation: ncuDiBar 0.72s ease-in-out infinite alternate; }
    .ncu-di-shell.is-playing .ncu-di-eq i:nth-child(2) { background: #38bdf8; animation: ncuDiBar 0.54s ease-in-out 0.15s infinite alternate; }
    .ncu-di-shell.is-playing .ncu-di-eq i:nth-child(3) { background: #fbbf24; animation: ncuDiBar 0.66s ease-in-out 0.3s infinite alternate; }
    .ncu-di-shell.is-playing .ncu-di-eq i:nth-child(4) { background: #a78bfa; animation: ncuDiBar 0.48s ease-in-out 0.1s infinite alternate; }
    @keyframes ncuDiBar {
      0% { height: 3px; }
      100% { height: 14px; }
    }
    .ncu-di-mini-play {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      border: none;
      background: #ffffff;
      color: #090d16;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      padding: 0;
      transition: transform 0.15s ease, background 0.15s ease;
    }
    .ncu-di-mini-play:active { transform: scale(0.9); }
    .ncu-di-shell.is-playing .ncu-di-mini-play {
      background: #10b981;
      color: #ffffff;
    }
    .ncu-di-exp-head {
      display: flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
    }
    .ncu-di-exp-meta {
      flex: 1;
      min-width: 0;
    }
    .ncu-di-exp-title {
      font-size: 14px;
      font-weight: 800;
      color: #ffffff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ncu-di-exp-sub {
      font-size: 11px;
      color: #94a3b8;
      margin-top: 1px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ncu-di-collapse-btn {
      width: 30px;
      height: 30px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.08);
      color: #e2e8f0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
    }
    .ncu-di-seek-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .ncu-di-time {
      font-size: 10.5px;
      font-weight: 700;
      color: #94a3b8;
      font-variant-numeric: tabular-nums;
      min-width: 32px;
    }
    .ncu-di-range {
      flex: 1;
      height: 4px;
      accent-color: #10b981;
      cursor: pointer;
    }
    .ncu-di-ctrl-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
    }
    .ncu-di-ctrl-btn {
      width: 34px;
      height: 34px;
      border-radius: 999px;
      border: none;
      background: rgba(255, 255, 255, 0.1);
      color: #f8fafc;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 11px;
      font-weight: 800;
      transition: transform 0.15s ease, background 0.15s ease;
    }
    .ncu-di-ctrl-btn:hover { background: rgba(255, 255, 255, 0.18); }
    .ncu-di-ctrl-btn:active { transform: scale(0.92); }
    .ncu-di-play-lg {
      width: 44px;
      height: 44px;
      border-radius: 999px;
      border: none;
      background: #ffffff;
      color: #090d16;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(255, 255, 255, 0.22);
      transition: transform 0.15s ease;
    }
    .ncu-di-shell.is-playing .ncu-di-play-lg {
      background: #10b981;
      color: #ffffff;
      box-shadow: 0 6px 18px rgba(16, 185, 129, 0.42);
    }
    .ncu-di-play-lg:active { transform: scale(0.92); }
    @media (max-width: 768px) {
      /* On mobile, float cleanly above bottom nav so top header buttons are NEVER covered */
      #ncu-anthem-island-root:not(.has-custom-pos) {
        top: auto;
        left: auto;
        right: 12px;
        bottom: 84px;
        transform: none;
      }
      .ncu-di-shell:not(.is-expanded) {
        height: 38px;
        padding: 3px 5px 3px 6px;
        gap: 6px;
        max-width: calc(100vw - 24px);
      }
      .ncu-di-pill-title { font-size: 11.5px; }
    }
  `;
  document.head.appendChild(style);
}

const PLAY_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
const PAUSE_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const PLAY_LG_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
const PAUSE_LG_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const VOL_ON_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
const VOL_OFF_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
const CHEV_UP_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';

function renderIslandDom() {
  const root = document.getElementById('ncu-anthem-island-root');
  if (!root) return;
  const audio = getAnthemAudio();
  const isPlaying = Boolean(audio && !audio.paused && !audio.ended);
  const curSec = audio ? (audio.currentTime || 0) : 0;
  const durSec = audio && Number.isFinite(audio.duration) ? audio.duration : 0;
  const isMuted = Boolean(audio && audio.muted);

  if (!islandExpanded) {
    root.innerHTML = `
      <div class="ncu-di-shell ${isPlaying ? 'is-playing' : ''}" id="ncu-di-pill" role="region" aria-label="NCU Anthem Audio Player — drag to move" title="Tap to expand · Drag to move">
        <span class="ncu-di-grip" aria-hidden="true"><i></i><i></i><i></i></span>
        <div class="ncu-di-disc" aria-hidden="true">♟</div>
        <span class="ncu-di-pill-title">NCU Anthem</span>
        <span class="ncu-di-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <button type="button" class="ncu-di-mini-play" id="ncu-di-toggle-play" aria-label="${isPlaying ? 'Pause NCU Anthem' : 'Play NCU Anthem'}">
          ${isPlaying ? PAUSE_SVG : PLAY_SVG}
        </button>
      </div>
    `;
  } else {
    root.innerHTML = `
      <div class="ncu-di-shell is-expanded ${isPlaying ? 'is-playing' : ''}" id="ncu-di-pill" role="region" aria-label="NCU Anthem Expanded Audio Player">
        <div class="ncu-di-exp-head">
          <div class="ncu-di-disc" aria-hidden="true">♟</div>
          <div class="ncu-di-exp-meta">
            <div class="ncu-di-exp-title">NCU Anthem</div>
            <div class="ncu-di-exp-sub">Nintavur Chess Union · Official Audio</div>
          </div>
          <span class="ncu-di-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <button type="button" class="ncu-di-collapse-btn" id="ncu-di-collapse" aria-label="Collapse Anthem Player">
            ${CHEV_UP_SVG}
          </button>
        </div>
        <div class="ncu-di-seek-row">
          <span class="ncu-di-time" id="ncu-di-cur">${formatTimeSec(curSec)}</span>
          <input type="range" class="ncu-di-range" id="ncu-di-seek" min="0" max="${Math.max(1, Math.floor(durSec))}" value="${Math.floor(curSec)}" aria-label="Seek NCU Anthem" />
          <span class="ncu-di-time" id="ncu-di-dur" style="text-align:right;">${durSec > 0 ? formatTimeSec(durSec) : '--:--'}</span>
        </div>
        <div class="ncu-di-ctrl-row">
          <button type="button" class="ncu-di-ctrl-btn" id="ncu-di-rw" aria-label="Rewind 10 seconds">-10s</button>
          <button type="button" class="ncu-di-play-lg" id="ncu-di-toggle-play" aria-label="${isPlaying ? 'Pause NCU Anthem' : 'Play NCU Anthem'}">
            ${isPlaying ? PAUSE_LG_SVG : PLAY_LG_SVG}
          </button>
          <button type="button" class="ncu-di-ctrl-btn" id="ncu-di-fw" aria-label="Forward 10 seconds">+10s</button>
          <button type="button" class="ncu-di-ctrl-btn" id="ncu-di-mute" aria-label="${isMuted ? 'Unmute' : 'Mute'}">
            ${isMuted ? VOL_OFF_SVG : VOL_ON_SVG}
          </button>
        </div>
      </div>
    `;
  }

  const togglePlay = (e) => {
    if (e) e.stopPropagation();
    if (!audio) return;
    if (audio.paused || audio.ended) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
    renderIslandDom();
  };

  root.querySelector('#ncu-di-toggle-play')?.addEventListener('click', togglePlay);

  const pillEl = root.querySelector('#ncu-di-pill');
  attachDragBehavior(root, pillEl);
  requestAnimationFrame(() => clampIslandToViewport(root));

  if (!islandExpanded) {
    pillEl?.addEventListener('click', () => {
      if (didJustDrag) return;
      islandExpanded = true;
      renderIslandDom();
    });
  } else {
    root.querySelector('#ncu-di-collapse')?.addEventListener('click', (e) => {
      e.stopPropagation();
      islandExpanded = false;
      renderIslandDom();
    });
    root.querySelector('#ncu-di-rw')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!audio) return;
      audio.currentTime = Math.max(0, (audio.currentTime || 0) - 10);
      renderIslandDom();
    });
    root.querySelector('#ncu-di-fw')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!audio) return;
      const maxT = Number.isFinite(audio.duration) ? audio.duration : (audio.currentTime || 0) + 10;
      audio.currentTime = Math.min(maxT, (audio.currentTime || 0) + 10);
      renderIslandDom();
    });
    root.querySelector('#ncu-di-mute')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!audio) return;
      audio.muted = !audio.muted;
      renderIslandDom();
    });
    root.querySelector('#ncu-di-seek')?.addEventListener('input', (e) => {
      e.stopPropagation();
      if (!audio) return;
      audio.currentTime = Number(e.target.value) || 0;
      const curEl = root.querySelector('#ncu-di-cur');
      if (curEl) curEl.textContent = formatTimeSec(audio.currentTime);
    });
  }
}

function bindAudioEventsOnce() {
  const audio = getAnthemAudio();
  if (!audio || audio.__ncuIslandBound) return;
  audio.__ncuIslandBound = true;

  const syncLive = () => {
    const root = document.getElementById('ncu-anthem-island-root');
    if (!root) return;
    if (islandExpanded) {
      const seek = root.querySelector('#ncu-di-seek');
      const curEl = root.querySelector('#ncu-di-cur');
      const durEl = root.querySelector('#ncu-di-dur');
      if (seek && document.activeElement !== seek) {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          seek.max = String(Math.floor(audio.duration));
        }
        seek.value = String(Math.floor(audio.currentTime || 0));
      }
      if (curEl) curEl.textContent = formatTimeSec(audio.currentTime || 0);
      if (durEl && Number.isFinite(audio.duration) && audio.duration > 0) {
        durEl.textContent = formatTimeSec(audio.duration);
      }
    }
  };

  audio.addEventListener('play', renderIslandDom);
  audio.addEventListener('pause', renderIslandDom);
  audio.addEventListener('ended', renderIslandDom);
  audio.addEventListener('loadedmetadata', syncLive);
  audio.addEventListener('timeupdate', syncLive);
}

/**
 * Mounts or removes the NCU Anthem Dynamic Island based on whether the current user
 * is on a Student, Coach, or Branch Admin portal (never shown on Admin ERP pages).
 */
export function syncAnthemDynamicIsland(store) {
  if (typeof document === 'undefined') return;
  const user = store?.currentUser || null;
  const pMode = store?.viewAsPreview?.mode || '';
  const isPortalUser = Boolean(
    user && (
      pMode === 'student' ||
      pMode === 'coach' ||
      (!pMode && (store?.isStudent?.() || store?.isCoach?.() || store?.isBranchAdmin?.()))
    )
  );

  let root = document.getElementById('ncu-anthem-island-root');
  if (!isPortalUser) {
    if (root) root.remove();
    const audio = window.__ncuAnthemAudio;
    if (audio && !audio.paused) {
      try { audio.pause(); } catch (_) {}
    }
    return;
  }

  injectDynamicIslandStyles();
  bindAudioEventsOnce();

  if (!root) {
    root = document.createElement('div');
    root.id = 'ncu-anthem-island-root';
    document.body.appendChild(root);
  }

  if (!outsideClickBound) {
    outsideClickBound = true;
    document.addEventListener('click', (e) => {
      if (!islandExpanded) return;
      const r = document.getElementById('ncu-anthem-island-root');
      if (r && !r.contains(e.target)) {
        islandExpanded = false;
        renderIslandDom();
      }
    });
  }

  if (!resizeBound) {
    resizeBound = true;
    window.addEventListener('resize', () => {
      const r = document.getElementById('ncu-anthem-island-root');
      if (r) clampIslandToViewport(r);
    });
  }

  renderIslandDom();
}
