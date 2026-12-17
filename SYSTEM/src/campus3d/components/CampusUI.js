// ==========================================================================
// NINTAVUR CHESS UNION — 3D VERSAILLES ROYAL CHESS PALACE HUD & UI
// - Royal Palace Overview, Central Council Table, Branch Classrooms
// - Interactive Horse Ride Controls (Auto-Tour + Manual WASD/Touch Steer)
// - Strict Privacy Mode for Students & Coaches: ZERO student personal data
// ==========================================================================
import { esc } from '../utils/three-helpers.js';
import { TOWER_FLOOR_DEFS, inferFloorFromPost } from '../services/campusApi.js';
import { Icon } from '../../utils/uiSystem.js';
import { openCoachPublicProfileModal } from '../../components/CoachPublicProfileModal.js';

const OFFICIAL_POSTS = [
  'President',
  'CEO',
  'Vice President',
  'General Secretary',
  'Treasurer',
  'Board Director',
  'Head Coach',
  'Senior Coach',
  'FIDE Coach',
  'Assistant Coach',
  'Chief Arbiter'
];

const CSS = `
.c3{position:relative;display:flex;flex-direction:column;height:calc(100vh - 104px);min-height:460px;max-height:760px;border-radius:var(--radius-card,24px);overflow:hidden;background:#0c0c0e;border:1px solid var(--border,#303036);font-family:var(--font-sans,'Inter Tight Variable',sans-serif);color:var(--sidebar-text,#f4f4f6);font-variant-numeric:tabular-nums}
.c3.fullscreen{height:100vh;max-height:none;border-radius:0;border:none}
.c3-stage{position:relative;flex:1;min-height:0;width:100%;height:100%;overflow:hidden}
.c3-host{position:absolute;inset:0}
.c3-vignette{position:absolute;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at center,transparent 72%,rgba(12,12,14,0.32) 100%)}
.c3-loader{position:absolute;inset:0;z-index:25;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-3,12px);background:var(--sidebar,#121214);color:var(--sidebar-text,#f4f4f6);transition:opacity var(--transition,180ms ease)}
.c3-loader.hidden{opacity:0;pointer-events:none}
.c3-loader-bar{width:200px;height:4px;background:rgba(244,244,246,0.16);border-radius:var(--radius-pill,9999px);overflow:hidden}
.c3-loader-fill{width:60%;height:100%;background:var(--sidebar-text,#f4f4f6);border-radius:var(--radius-pill,9999px);animation:c3load 1.1s ease-in-out infinite}
@keyframes c3load{0%{transform:translateX(-100%)}100%{transform:translateX(220%)}}

.c3-hud-deck{position:absolute;top:var(--space-3,12px);left:var(--space-3,12px);right:var(--space-3,12px);z-index:12;pointer-events:none;display:flex;flex-direction:column;gap:6px}
.c3-cockpit{pointer-events:auto;background:rgba(28,28,31,0.88);backdrop-filter:blur(12px);border:1px solid rgba(244,244,246,0.12);border-radius:var(--radius-row,18px);padding:6px 10px}
.c3-top-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.c3-bar-left{display:flex;align-items:center;gap:6px;position:relative;flex-wrap:wrap;min-width:0}
.c3-search-wrap{position:relative;display:flex;align-items:center}
.c3-search-icon{position:absolute;left:10px;color:var(--sidebar-muted,#a9abb4);pointer-events:none;display:flex;z-index:2}
.c3-search{width:170px;height:30px;background:rgba(244,244,246,0.08);border:1px solid rgba(244,244,246,0.14);border-radius:var(--radius-pill,9999px);padding:0 12px 0 30px;color:var(--sidebar-text,#f4f4f6);font-size:12px;font-family:var(--font-sans);outline:none;box-sizing:border-box}
.c3-search:focus{border-color:rgba(244,244,246,0.45);background:rgba(244,244,246,0.14)}
.c3-search::placeholder{color:var(--sidebar-muted,#a9abb4)}
.c3-results{position:absolute;top:100%;left:0;width:295px;margin-top:6px;background:var(--sidebar,#1c1c1f);border:1px solid rgba(244,244,246,0.14);border-radius:var(--radius-row,18px);max-height:240px;overflow:auto;z-index:30;box-shadow:var(--shadow-float)}
.c3-res{padding:8px 12px;font-size:12.5px;cursor:pointer;border-bottom:1px solid rgba(244,244,246,0.06);color:var(--sidebar-text,#f4f4f6);display:flex;justify-content:space-between;align-items:center;gap:8px}
.c3-res:hover{background:var(--sidebar-hover,rgba(244,244,246,0.1));color:#ffffff}

.c3-wall-tabs{display:flex;align-items:center;gap:4px;overflow-x:auto;max-width:290px;scrollbar-width:none;padding:1px 0}
.c3-wall-tabs::-webkit-scrollbar{display:none}
.c3-seg{display:inline-flex;align-items:center;background:rgba(244,244,246,0.08);border:1px solid rgba(244,244,246,0.1);border-radius:var(--radius-pill,9999px);padding:2px;gap:2px}
.c3-btn{display:inline-flex;align-items:center;gap:4px;background:transparent;color:var(--sidebar-muted,#a9abb4);border:none;border-radius:var(--radius-pill,9999px);padding:5px 10px;font-size:11.5px;font-weight:600;font-family:var(--font-sans);cursor:pointer;white-space:nowrap;transition:background var(--transition,180ms ease),color var(--transition,180ms ease)}
.c3-btn:hover{background:rgba(244,244,246,0.12);color:#ffffff}
.c3-btn.active{background:var(--sidebar-text,#f4f4f6);color:var(--sidebar,#121214)}
.c3-btn.sunset-active{background:var(--sidebar-text,#f4f4f6);color:var(--sidebar,#121214)}
.c3-action-btn{display:inline-flex;align-items:center;gap:5px;border:1px solid rgba(244,244,246,0.18);background:rgba(244,244,246,0.1);color:var(--sidebar-text,#f4f4f6);border-radius:var(--radius-pill,9999px);padding:5px 11px;font-size:11.5px;font-weight:600;font-family:var(--font-sans);cursor:pointer;white-space:nowrap;transition:background var(--transition,180ms ease),color var(--transition,180ms ease)}
.c3-action-btn:hover{background:var(--sidebar-text,#f4f4f6);color:var(--sidebar,#121214)}
.c3-action-btn.gold{border-color:rgba(244,244,246,0.3);background:var(--sidebar-text,#f4f4f6);color:var(--sidebar,#121214)}
.c3-action-btn.gold:hover{opacity:0.9}
.c3-action-btn.gold.riding{border-color:var(--danger,#c02b22);background:var(--danger,#c02b22);color:#ffffff}
.c3-action-btn.emerald{border-color:rgba(74,222,148,0.35);background:rgba(19,122,72,0.28);color:#f4f4f6}

.c3-tip{position:fixed;z-index:99998;pointer-events:none;background:var(--sidebar,#1c1c1f);color:var(--sidebar-text,#f4f4f6);border:1px solid rgba(244,244,246,0.16);border-radius:var(--radius-input,14px);padding:9px 12px;font-size:12px;line-height:1.48;max-width:275px;box-shadow:var(--shadow-float)}
.c3-tip h4{margin:0 0 3px;font-size:13px;font-weight:600;color:#ffffff}

.c3-bottom-left{position:absolute;left:var(--space-3,12px);right:168px;bottom:var(--space-3,12px);z-index:10;display:flex;align-items:center;gap:6px;flex-wrap:wrap;pointer-events:none}
.c3-legend{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;font-weight:500;background:rgba(28,28,31,0.88);backdrop-filter:blur(10px);border:1px solid rgba(244,244,246,0.12);padding:6px 12px;border-radius:var(--radius-pill,9999px);color:var(--sidebar-text,#f4f4f6);max-width:100%}
.c3-legend-item{display:inline-flex;align-items:center;gap:5px}
.c3-dot{width:7px;height:7px;border-radius:var(--radius-pill,9999px);display:inline-block}

.c3-bottom-right{position:absolute;right:var(--space-3,12px);bottom:var(--space-3,12px);z-index:10;display:flex;align-items:center;gap:6px}
.c3-icon-btn{width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;background:rgba(28,28,31,0.88);backdrop-filter:blur(10px);border:1px solid rgba(244,244,246,0.14);border-radius:var(--radius-pill,9999px);color:var(--sidebar-text,#f4f4f6);cursor:pointer;transition:background var(--transition,180ms ease),color var(--transition,180ms ease)}
.c3-icon-btn:hover{background:var(--sidebar-text,#f4f4f6);color:var(--sidebar,#121214)}

/* Floating Horse Ride Controls & 360 Circle Joystick */
.c3-horse-bar{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);z-index:20;display:none;align-items:center;gap:8px;background:rgba(18,20,28,0.88);border:1px solid rgba(255,255,255,0.2);border-radius:var(--radius-pill,9999px);padding:6px 12px;box-shadow:var(--shadow-float);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);max-width:calc(100% - 260px);white-space:nowrap}
.c3-horse-bar.active{display:flex}

.c3-joystick{position:absolute;left:18px;bottom:18px;z-index:24;width:112px;height:112px;border-radius:9999px;display:none;align-items:center;justify-content:center;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,0.22),rgba(16,18,26,0.68));border:1.5px solid rgba(255,255,255,0.34);box-shadow:0 16px 36px rgba(0,0,0,0.48),inset 0 1px 0 rgba(255,255,255,0.4);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);touch-action:none;user-select:none}
.c3-joystick.active{display:flex}
.c3-joystick-ring{position:absolute;inset:12px;border-radius:9999px;border:1px dashed rgba(255,255,255,0.24);pointer-events:none}
.c3-joystick-dot{width:44px;height:44px;border-radius:9999px;background:radial-gradient(circle at 35% 30%,#ffffff 0%,#e2e8f0 55%,#94a3b8 100%);border:2px solid rgba(255,255,255,0.92);box-shadow:0 8px 20px rgba(0,0,0,0.45),0 0 16px rgba(56,189,248,0.45);pointer-events:none;transform:translate3d(0,0,0);transition:transform 110ms ease-out}
.c3-joystick.is-dragging .c3-joystick-dot{transition:none;background:radial-gradient(circle at 35% 30%,#ffffff 0%,#bae6fd 60%,#38bdf8 100%)}
.c3-joystick-lbl{position:absolute;top:-20px;left:0;font-size:10.5px;font-weight:700;color:rgba(255,255,255,0.9);white-space:nowrap;text-shadow:0 1px 4px rgba(0,0,0,0.85);pointer-events:none}

.c3-portrait-banner{display:none;position:absolute;top:64px;left:50%;transform:translateX(-50%);z-index:25;align-items:center;gap:8px;padding:7px 13px;border-radius:9999px;background:rgba(15,23,42,0.88);border:1px solid rgba(125,211,252,0.48);color:#f8fafc;font-size:12px;font-weight:700;box-shadow:0 10px 28px rgba(0,0,0,0.45);backdrop-filter:blur(12px);cursor:pointer;white-space:nowrap}
@media (max-width:900px) and (orientation:portrait){
  .c3:not(.is-css-landscape) .c3-portrait-banner{display:inline-flex}
}

.c3.is-css-landscape{
  position:fixed !important;
  top:50% !important;
  left:50% !important;
  width:100dvh !important;
  height:100dvw !important;
  transform:translate(-50%,-50%) rotate(90deg) !important;
  z-index:99998 !important;
  border-radius:0 !important;
}
.c3.is-css-landscape .c3-stage{border-radius:0 !important}

.c3-fly-fab{position:absolute;right:14px;bottom:64px;z-index:22;display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:var(--radius-pill,9999px);border:1px solid rgba(244,244,246,0.25);background:var(--sidebar,#1c1c1f);color:var(--sidebar-text,#f4f4f6);font-size:13px;font-weight:700;cursor:pointer;box-shadow:var(--shadow-float);transition:transform var(--transition,180ms ease),background var(--transition,180ms ease);touch-action:manipulation}
.c3-fly-fab:hover,.c3-fly-fab:active{transform:scale(1.04)}
.c3-fly-fab.flying{background:var(--sidebar-text,#f4f4f6);color:var(--sidebar,#121214)}

.c3-drawer{position:absolute;top:62px;right:12px;bottom:54px;width:336px;z-index:18;background:var(--sidebar,#1c1c1f);border:1px solid rgba(244,244,246,0.14);border-radius:var(--radius-card,24px);display:flex;flex-direction:column;overflow:hidden;box-shadow:var(--shadow-float);transform:translateX(365px);opacity:0;pointer-events:none;transition:transform var(--transition,180ms ease),opacity var(--transition,180ms ease)}
.c3-drawer.open{transform:translateX(0);opacity:1;pointer-events:auto}
.c3-drawer-head{padding:14px 16px;border-bottom:1px solid rgba(244,244,246,0.1);display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.c3-drawer-body{flex:1;overflow:auto;padding:14px 16px;font-size:13px;display:flex;flex-direction:column;gap:10px}
.c3-drawer-foot{padding:12px 16px;border-top:1px solid rgba(244,244,246,0.1);display:flex;gap:8px}
.c3-field{display:flex;flex-direction:column;gap:4px}
.c3-field label{font-size:11px;font-weight:600;color:var(--sidebar-muted,#a9abb4)}
.c3-input{width:100%;height:36px;border-radius:var(--radius-input,14px);border:1px solid rgba(244,244,246,0.16);background:rgba(244,244,246,0.06);color:var(--sidebar-text,#f4f4f6);padding:0 12px;font-size:13px;box-sizing:border-box;outline:none}
.c3-input:focus{border-color:var(--sidebar-text,#f4f4f6)}
.c3-stat-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.c3-stat-box{background:rgba(244,244,246,0.06);border:1px solid rgba(244,244,246,0.1);border-radius:var(--radius-input,14px);padding:8px 10px}
.c3-stat-box small{display:block;font-size:11px;color:var(--sidebar-muted,#a9abb4)}
.c3-stat-box b{font-size:14px;color:var(--sidebar-text,#f4f4f6);font-weight:600}
.c3-stu-row{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-radius:var(--radius-input,14px);background:rgba(244,244,246,0.05);border:1px solid rgba(244,244,246,0.08);cursor:pointer}
.c3-stu-row:hover{background:rgba(244,244,246,0.12)}
.c3-primary-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;background:var(--sidebar-text,#f4f4f6);color:var(--sidebar,#121214);border:none;border-radius:var(--radius-pill,9999px);padding:9px 14px;font-size:12.5px;font-weight:600;cursor:pointer}
.c3-primary-btn:hover{opacity:0.9}
.c3-sec-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;background:rgba(244,244,246,0.08);color:var(--sidebar-text,#f4f4f6);border:1px solid rgba(244,244,246,0.16);border-radius:var(--radius-pill,9999px);padding:9px 12px;font-size:12.5px;font-weight:600;cursor:pointer}
.c3-sec-btn:hover{background:rgba(244,244,246,0.16);color:#ffffff}

@media (max-width:900px),(max-height:540px){
  .c3{height:100%;min-height:240px}
  .c3-hud-deck{top:8px;left:8px;right:8px}
  .c3-cockpit{padding:5px 6px;overflow-x:auto;scrollbar-width:none}
  .c3-cockpit::-webkit-scrollbar{display:none}
  .c3-top-bar{flex-wrap:nowrap;width:max-content;gap:5px}
  .c3-bar-left{flex-wrap:nowrap;gap:4px}
  .c3-legend{display:none}
  .c3-search{width:130px;height:28px;font-size:11px;padding-left:28px}
  .c3-drawer{top:auto;left:10px;right:10px;bottom:10px;width:auto;max-height:70%;transform:translateY(110%)}
  .c3-drawer.open{transform:translateY(0)}
  .c3-horse-bar{top:52px;bottom:auto;padding:5px 10px;gap:5px;max-width:calc(100% - 20px)}
  .c3-joystick{width:98px;height:98px;left:14px;bottom:14px}
  .c3-joystick-dot{width:38px;height:38px}
  .c3-horse-hint{display:none}
  .c3-fly-fab{right:12px;bottom:54px;padding:8px 12px;font-size:12px}
}
.c3.is-riding-horse .c3-fly-fab{display:none}
`;

export function createCampusUI(root, api) {
  let styleEl = document.getElementById('c3-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'c3-style';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = CSS;

  const isDarkInit = typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark';

  root.innerHTML = `
  <div class="c3" id="c3-wrap">
    <div class="c3-stage">
      <div class="c3-host" id="c3-host"></div>
      <div class="c3-vignette"></div>

      <div class="c3-loader" id="c3-loader">
        ${Icon('chess-knight', { size: 34, color: '#fbbf24' })}
        <div style="font-size:14px;font-weight:700;">Entering Nintavur Chess Union Royal Palace...</div>
        <div class="c3-loader-bar"><div class="c3-loader-fill"></div></div>
      </div>

      <div class="c3-hud-deck">
        <div class="c3-cockpit">
          <div class="c3-top-bar">
            <div class="c3-bar-left">
              <div class="c3-search-wrap">
                <span class="c3-search-icon">${Icon('search', { size: 13 })}</span>
                <input id="c3-search" class="c3-search" placeholder="Search coach, student, room..." autocomplete="off"/>
              </div>
              <div id="c3-results" class="c3-results" style="display:none"></div>

              <div class="c3-seg" id="c3-views" role="tablist" aria-label="Palace zones">
                <button class="c3-btn active" data-v="campus">${Icon('home', { size: 12 })}<span>Head Office</span></button>
                <button class="c3-btn" data-v="safa">${Icon('building', { size: 12 })}<span>Safa Hall (100)</span></button>
                <button class="c3-btn" data-v="council">${Icon('award', { size: 12 })}<span>Council Table</span></button>
                <button class="c3-btn" data-v="rooms">${Icon('layers', { size: 12 })}<span>Branch Rooms</span></button>
              </div>

              <div class="c3-seg" title="Jump to Branch Classroom">
                <button class="c3-btn" id="c3-prev-wall" title="Previous Branch Room">◀</button>
                <div class="c3-wall-tabs" id="c3-wall-tabs"></div>
                <button class="c3-btn" id="c3-next-wall" title="Next Branch Room">▶</button>
              </div>
            </div>

            <div class="c3-bar-left">
              <button class="c3-action-btn gold" id="c3-ride-horse-btn" title="Ride the Royal Horse inside the Palace">
                <span>🐎</span><span id="c3-ride-horse-lbl">Ride Horse</span>
              </button>
              <button class="c3-action-btn" id="c3-add-stu-btn">${Icon('user-plus', { size: 12 })}<span>+ Student</span></button>
              <button class="c3-action-btn emerald" id="c3-add-official-btn">${Icon('award', { size: 12 })}<span>+ Official</span></button>

              <div class="c3-seg" id="c3-time" role="tablist" aria-label="Frozen Weather & Lighting">
                <button class="c3-btn ${!isDarkInit ? 'active' : ''}" data-t="day" title="Morning Sunrise over Frozen Mountains">${Icon('sunrise', { size: 12 })}<span>Sunrise</span></button>
                <button class="c3-btn" data-t="sunset" title="Frozen Alpine Frost Day">${Icon('sun', { size: 12 })}<span>Frost</span></button>
                <button class="c3-btn ${isDarkInit ? 'active' : ''}" data-t="night" title="Evening Yellow-Lights Chess Party">${Icon('moon', { size: 12 })}<span>Party</span></button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Mobile Portrait Landscape Prompt -->
      <button type="button" class="c3-portrait-banner" id="c3-portrait-banner" title="Enter Fullscreen Landscape 3D">
        <span>📱</span><span>Tap for Landscape 3D</span>
      </button>

      <!-- Special Mobile-Friendly Floating Wing Fly Button -->
      <button type="button" class="c3-fly-fab" id="c3-mobile-fly-fab" title="Launch Pegasus Flight Tour over All Schools & Branches">
        <span style="font-size:16px;">🪽</span><span id="c3-mobile-fly-lbl">Fly Horse</span>
      </button>

      <!-- 360° Free-Drag Circle Joystick for Horse Riding -->
      <div class="c3-joystick" id="c3-joystick" role="slider" aria-label="360 degree horse joystick">
        <div class="c3-joystick-ring"></div>
        <div class="c3-joystick-dot" id="c3-joystick-dot"></div>
        <span class="c3-joystick-lbl">Drag to ride • Swipe to look</span>
      </div>

      <!-- Floating Horse Riding Controls -->
      <div class="c3-horse-bar" id="c3-horse-bar">
        <span id="c3-horse-stop" style="font-size:12px;font-weight:800;color:#fcd34d;white-space:nowrap;">🐎 Royal Campus Tour</span>
        <button class="c3-btn active" id="c3-horse-auto" style="border-radius:999px;padding:4px 9px;">Auto-Tour</button>
        <button class="c3-action-btn" id="c3-horse-fly-btn" style="border-radius:999px;padding:4px 10px;">🪽 <span id="c3-horse-fly-lbl">Fly</span></button>
        <button class="c3-action-btn gold riding" id="c3-horse-exit" style="border-radius:999px;padding:4px 10px;">Dismount</button>
      </div>

      <div class="c3-bottom-left">
        <div class="c3-legend">
          <span class="c3-legend-item"><i class="c3-dot" style="background:#fbbf24"></i>Center Round Table: CEO, Officials &amp; Coaches</span>
          <span class="c3-legend-item"><i class="c3-dot" style="background:#38bdf8"></i>Side Rooms: Branch Classrooms</span>
          <span class="c3-legend-item"><i class="c3-dot" style="background:#ef4444"></i>Click the White Horse to Ride!</span>
        </div>
      </div>

      <div class="c3-bottom-right">
        <button class="c3-icon-btn" id="c3-zoom-in" title="Zoom In">${Icon('zoom-in', { size: 15 })}</button>
        <button class="c3-icon-btn" id="c3-zoom-out" title="Zoom Out">${Icon('zoom-out', { size: 15 })}</button>
        <button class="c3-icon-btn" id="c3-reset-cam" title="Royal Palace Overview">${Icon('refresh', { size: 15 })}</button>
        <button class="c3-action-btn" id="c3-landscape-btn" title="Toggle Landscape 3D Mode" style="height:32px;padding:0 10px;border-radius:999px;">${Icon('smartphone', { size: 13 })}<span id="c3-landscape-lbl">Landscape</span></button>
        <button class="c3-icon-btn" id="c3-fullscreen" title="Fullscreen">${Icon('maximize', { size: 15 })}</button>
      </div>

      <aside class="c3-drawer" id="c3-drawer" aria-hidden="true">
        <div class="c3-drawer-head">
          <div>
            <div id="c3-dr-kicker" style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.06em;color:#fbbf24;font-weight:700;"></div>
            <h3 id="c3-dr-title" style="margin:2px 0 0;font-size:15px;font-weight:700;color:#fff;"></h3>
          </div>
          <button class="c3-icon-btn" id="c3-dr-close" title="Close panel" style="width:28px;height:28px;">${Icon('x', { size: 14 })}</button>
        </div>
        <div class="c3-drawer-body" id="c3-dr-body"></div>
        <div class="c3-drawer-foot" id="c3-dr-foot"></div>
      </aside>
    </div>
  </div>`;

  const $ = (id) => root.querySelector('#' + id);
  const tip = document.createElement('div');
  tip.className = 'c3-tip';
  tip.style.display = 'none';
  document.body.appendChild(tip);

  let data = null;
  let activeWallId = '';
  const wrapEl = $('c3-wrap');
  const drawerEl = $('c3-drawer');

  const isPrivacy = () => Boolean(data?.privacyMode);

  function hideLoader() {
    const l = $('c3-loader');
    if (l) l.classList.add('hidden');
  }

  function showWebGLFallback() {
    const l = $('c3-loader');
    if (!l) return;
    l.classList.remove('hidden');
    l.innerHTML = `
      ${Icon('alert-triangle', { size: 32, color: '#fbbf24' })}
      <div style="font-size:14px;font-weight:700;">3D Royal Palace Unavailable</div>
      <div style="font-size:12px;color:#e2e8f0;max-width:340px;text-align:center;">WebGL is disabled in this browser. Enable hardware acceleration to explore the 3D Royal Chess Palace.</div>
    `;
  }

  function setViewTabActive(v) {
    $('c3-views')?.querySelectorAll('.c3-btn').forEach((b) => b.classList.toggle('active', b.dataset.v === v));
  }

  function setHorseRideState(riding, autoTour = true, flying = false) {
    const btn = $('c3-ride-horse-btn');
    const lbl = $('c3-ride-horse-lbl');
    const bar = $('c3-horse-bar');
    const joy = $('c3-joystick');
    const autoBtn = $('c3-horse-auto');
    const flyBtn = $('c3-horse-fly-btn');
    const flyLbl = $('c3-horse-fly-lbl');
    const fab = $('c3-mobile-fly-fab');
    const fabLbl = $('c3-mobile-fly-lbl');
    if (wrapEl) wrapEl.classList.toggle('is-riding-horse', Boolean(riding));
    if (btn) btn.classList.toggle('riding', Boolean(riding));
    if (lbl) lbl.textContent = riding ? 'Dismount' : 'Ride Horse';
    if (bar) bar.classList.toggle('active', Boolean(riding));
    if (joy) joy.classList.toggle('active', Boolean(riding));
    if (autoBtn) autoBtn.classList.toggle('active', Boolean(autoTour));
    if (flyBtn) flyBtn.classList.toggle('gold', Boolean(flying));
    if (flyLbl) flyLbl.textContent = flying ? 'Land' : 'Fly';
    if (fab) fab.classList.toggle('flying', Boolean(flying));
    if (fabLbl) fabLbl.textContent = flying ? 'Land Horse' : 'Fly Horse';
    if (riding) closeDrawer();
  }

  function getActiveWall() {
    const walls = data?.walls || [];
    return walls.find((w) => w.wallId === activeWallId) || walls[0] || null;
  }

  function applyRoleControls() {
    const priv = isPrivacy();
    const addStu = $('c3-add-stu-btn');
    const addOff = $('c3-add-official-btn');
    if (addStu) addStu.style.display = priv ? 'none' : '';
    if (addOff) addOff.style.display = priv ? 'none' : '';
  }

  function renderWallTabs() {
    if (!data) return;
    applyRoleControls();
    const walls = data.walls || [];
    if (!activeWallId || !walls.some((w) => w.wallId === activeWallId)) {
      activeWallId = walls[0]?.wallId || '';
    }
    const tabsEl = $('c3-wall-tabs');
    if (!tabsEl) return;

    tabsEl.innerHTML = walls.map((w) => `
      <button class="c3-btn ${w.wallId === activeWallId ? 'active' : ''}" data-wall-id="${esc(w.wallId)}" title="${esc(w.wallTitle)} (${w.filledCount} seated)">
        <span style="width:7px;height:7px;border-radius:99px;background:${esc(w.themeColor)};display:inline-block;"></span>
        <span>${esc(w.wallTitle)}</span>
        <small style="opacity:0.82;">(${w.filledCount})</small>
      </button>
    `).join('');

    tabsEl.querySelectorAll('button[data-wall-id]').forEach((btn) => {
      btn.onclick = () => {
        activeWallId = btn.dataset.wallId;
        setViewTabActive('rooms');
        renderWallTabs();
        api.onSelectWall && api.onSelectWall(activeWallId);
      };
    });
  }

  function closeDrawer() {
    drawerEl.classList.remove('open');
    drawerEl.setAttribute('aria-hidden', 'true');
  }

  // --- STUDENT DRAWER (PRIVACY-FIRST FOR STUDENTS & COACHES) ---
  function openStudentDrawer(student, opts = {}) {
    if (!student) return;
    if (isPrivacy()) {
      const isSelf = Boolean(opts.isSelf || (data?.highlightStudentId && String(student.id) === String(data.highlightStudentId)));
      $('c3-dr-kicker').textContent = isSelf ? '★ Your Seat in the Royal Palace' : 'Palace Classroom Seat';
      $('c3-dr-title').textContent = student.name || 'Student';
      $('c3-dr-body').innerHTML = `
        ${isSelf ? `<div style="padding:10px 12px;border-radius:10px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.45);color:#a7f3d0;font-weight:700;font-size:12.5px;">★ You are seated here!</div>` : ''}
        <div class="c3-stat-box">
          <small>Branch Classroom</small>
          <b>${esc(student.branchName || 'Nintavur Chess Union')}</b>
        </div>
        <div style="font-size:11.5px;color:#94a3b8;line-height:1.5;">
          Student personal details are kept strictly private in the 3D Royal Palace.
        </div>
      `;
      $('c3-dr-foot').innerHTML = `<button class="c3-primary-btn" id="c3-priv-close">Close</button>`;
      $('c3-priv-close').onclick = closeDrawer;
      drawerEl.classList.add('open');
      drawerEl.setAttribute('aria-hidden', 'false');
      return;
    }

    // Admin view
    $('c3-dr-kicker').textContent = `${student.branchName || 'Branch Classroom'} • ${student.studentNo || ''}`;
    $('c3-dr-title').textContent = student.name;
    $('c3-dr-body').innerHTML = `
      <div class="c3-stat-grid">
        <div class="c3-stat-box"><small>Contact Number</small><b>${esc(student.contact || 'Not Set')}</b></div>
        <div class="c3-stat-box"><small>Attendance</small><b style="color:#4ade80;">${student.percentage ?? 100}%</b></div>
      </div>
      <div style="border-top:1px solid rgba(251,191,36,0.14);padding-top:10px;display:flex;flex-direction:column;gap:9px;">
        <div style="font-size:11px;font-weight:700;color:#fcd34d;text-transform:uppercase;">Quick Edit Student</div>
        <div class="c3-field">
          <label>Student Name</label>
          <input id="c3-edit-stu-name" class="c3-input" value="${esc(student.name)}" />
        </div>
        <div class="c3-field">
          <label>Contact Number</label>
          <input id="c3-edit-stu-contact" class="c3-input" value="${esc(student.rawContact || '')}" placeholder="e.g., 077 123 4567" />
        </div>
        <div class="c3-field">
          <label>Attendance (%)</label>
          <input id="c3-edit-stu-pct" type="number" min="0" max="100" class="c3-input" value="${student.percentage ?? 100}" />
        </div>
      </div>
    `;
    $('c3-dr-foot').innerHTML = `
      <button class="c3-sec-btn" id="c3-open-stu-page">Full Profile</button>
      <button class="c3-primary-btn" id="c3-save-stu-wall">${Icon('check', { size: 14 })}<span>Save Changes</span></button>
    `;
    $('c3-open-stu-page').onclick = () => api.onOpenStudentPage && api.onOpenStudentPage(student);
    $('c3-save-stu-wall').onclick = () => {
      const name = ($('c3-edit-stu-name')?.value || student.name).trim();
      const contact = ($('c3-edit-stu-contact')?.value || '').trim();
      const pctRaw = Number($('c3-edit-stu-pct')?.value);
      const percentage = Number.isFinite(pctRaw) ? Math.max(0, Math.min(100, Math.round(pctRaw))) : student.percentage;
      api.onUpdateStudentOnWall && api.onUpdateStudentOnWall(student.id, { name, contact, percentage });
      closeDrawer();
    };
    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
  }

  // --- BRANCH CLASSROOM DRAWER ---
  function openWallDrawer(wall) {
    if (!wall) return;
    activeWallId = wall.wallId || wall.id;
    renderWallTabs();
    const priv = isPrivacy();
    const students = wall.students || [];

    $('c3-dr-kicker').textContent = 'Royal Palace Branch Classroom';
    $('c3-dr-title').textContent = wall.wallTitle || wall.name || 'Branch Classroom';

    $('c3-dr-body').innerHTML = `
      <div class="c3-stat-box">
        <small>Students Seated in Room</small>
        <b>${students.length} ${students.length === 1 ? 'Student' : 'Students'}</b>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${students.length ? students.map((s, idx) => {
          const isSelf = Boolean(data?.highlightStudentId && String(s.id) === String(data.highlightStudentId));
          return `
            <div class="c3-stu-row" data-stu-id="${esc(s.id)}" style="${isSelf ? 'border-color:#10b981;background:rgba(16,185,129,0.16);' : ''}">
              <div>
                <div style="font-weight:700;color:#f8fafc;">#${String(idx + 1).padStart(2, '0')} ${esc(s.name)} ${isSelf ? '<span style="color:#4ade80;font-size:10.5px;">★ YOU</span>' : ''}</div>
                ${!priv && s.contact ? `<div style="font-size:11px;color:#93c5fd;">${esc(s.contact)}</div>` : ''}
              </div>
              ${!priv && s.percentage !== undefined ? `<div style="font-weight:800;color:#4ade80;font-size:13px;">${s.percentage}%</div>` : '<span style="font-size:11px;color:#fcd34d;">Locate →</span>'}
            </div>
          `;
        }).join('') : '<div style="color:#94a3b8;font-size:12px;">No students seated in this classroom yet.</div>'}
      </div>
    `;

    $('c3-dr-foot').innerHTML = priv
      ? `<button class="c3-primary-btn" id="c3-room-close">Close</button>`
      : `
        <button class="c3-sec-btn" id="c3-open-branch-page">Manage Branch</button>
        <button class="c3-primary-btn" id="c3-wall-add-stu">${Icon('user-plus', { size: 14 })}<span>+ Add Student</span></button>
      `;

    if (priv) {
      $('c3-room-close').onclick = closeDrawer;
    } else {
      $('c3-open-branch-page').onclick = () => api.onOpenBranchPage && api.onOpenBranchPage({ id: wall.branchId || wall.id, name: wall.branchName || wall.name });
      $('c3-wall-add-stu').onclick = () => openAddStudentDrawer(wall);
    }

    $('c3-dr-body').querySelectorAll('.c3-stu-row[data-stu-id]').forEach((row) => {
      row.onclick = () => {
        const st = (data?.students || []).find((x) => x.id === row.dataset.stuId);
        if (st) {
          api.onSearchStudent && api.onSearchStudent(st.id);
          openStudentDrawer(st);
        }
      };
    });

    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
  }

  // --- COACH / OFFICIAL PUBLIC CARD (READ-ONLY IN PRIVACY MODE) ---
  function openOfficialPublicDrawer(official) {
    if (!official) return;
    const initials = String(official.name || 'NC').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
    $('c3-dr-kicker').textContent = 'Central Round Council Table';
    $('c3-dr-title').textContent = official.name;

    $('c3-dr-body').innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;padding:10px;border-radius:12px;background:rgba(251,191,36,0.08);border:1px solid rgba(251,191,36,0.28);">
        ${official.avatarDataUrl
          ? `<img src="${esc(official.avatarDataUrl)}" alt="${esc(official.name)}" style="width:54px;height:54px;border-radius:12px;object-fit:cover;border:2px solid #fbbf24;flex-shrink:0;" />`
          : `<div style="width:54px;height:54px;border-radius:12px;background:linear-gradient(135deg,#b45309,#d97706);color:#fff;font-weight:800;font-size:18px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${esc(initials)}</div>`
        }
        <div>
          <div style="font-weight:800;font-size:14px;color:#fff;">${esc(official.name)}</div>
          <div style="font-size:11.5px;color:#fcd34d;font-weight:700;margin-top:2px;">${esc((official.post || 'FIDE Coach').toUpperCase())}</div>
          ${official.fideTitle ? `<span style="display:inline-block;margin-top:4px;padding:2px 7px;border-radius:999px;background:rgba(56,189,248,0.2);color:#7dd3fc;font-size:10.5px;font-weight:700;">${esc(official.fideTitle)}</span>` : ''}
        </div>
      </div>
      <div class="c3-stat-grid">
        <div class="c3-stat-box"><small>Assigned Branch</small><b>${esc(official.branchName || 'NCU HQ')}</b></div>
        <div class="c3-stat-box"><small>Experience</small><b>${official.experienceYears ? `${official.experienceYears} yrs` : 'Senior'}</b></div>
      </div>
      ${official.specialization ? `<div class="c3-stat-box"><small>Specialization</small><b>${esc(official.specialization)}</b></div>` : ''}
      ${official.fideId ? `<div class="c3-stat-box"><small>FIDE ID</small><b>${esc(official.fideId)}</b></div>` : ''}
    `;

    $('c3-dr-foot').innerHTML = `
      <button class="c3-sec-btn" id="c3-off-pub-close">Close</button>
      <button class="c3-primary-btn" id="c3-off-pub-fide">Full FIDE Profile →</button>
    `;
    $('c3-off-pub-close').onclick = closeDrawer;
    $('c3-off-pub-fide').onclick = () => {
      const st = typeof window !== 'undefined' ? (window.__store || window.__ttsStore) : null;
      if (st) openCoachPublicProfileModal(official.id, st);
    };
    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
  }

  // --- ADMIN ADD STUDENT DRAWER ---
  function openAddStudentDrawer(wall) {
    if (isPrivacy()) return;
    const targetWall = wall || getActiveWall();
    if (!targetWall) return;
    $('c3-dr-kicker').textContent = `Royal Palace Classroom • ${targetWall.branchName}`;
    $('c3-dr-title').textContent = `Add Student to ${targetWall.branchName}`;

    $('c3-dr-body').innerHTML = `
      <div class="c3-field">
        <label>Student Name *</label>
        <input id="c3-form-stu-name" class="c3-input" placeholder="Enter student full name" autocomplete="off" />
      </div>
      <div class="c3-field">
        <label>Contact Number *</label>
        <input id="c3-form-stu-contact" class="c3-input" placeholder="e.g., 077 123 4567" autocomplete="off" />
      </div>
      <div class="c3-field">
        <label>Attendance (%)</label>
        <input id="c3-form-stu-pct" type="number" min="0" max="100" value="100" class="c3-input" />
      </div>
      <div id="c3-form-err" style="display:none;color:#fca5a5;font-size:11.5px;font-weight:600;"></div>
    `;
    $('c3-dr-foot').innerHTML = `
      <button class="c3-sec-btn" id="c3-cancel-add">Cancel</button>
      <button class="c3-primary-btn" id="c3-confirm-add">${Icon('check', { size: 14 })}<span>Seat in Classroom</span></button>
    `;
    $('c3-cancel-add').onclick = closeDrawer;
    $('c3-confirm-add').onclick = () => {
      const name = ($('c3-form-stu-name')?.value || '').trim();
      const contact = ($('c3-form-stu-contact')?.value || '').trim();
      const pctRaw = Number($('c3-form-stu-pct')?.value);
      const percentage = Number.isFinite(pctRaw) ? Math.max(0, Math.min(100, Math.round(pctRaw))) : 100;
      if (!name) {
        const err = $('c3-form-err');
        err.textContent = 'Please enter the student name.';
        err.style.display = 'block';
        return;
      }
      api.onCreateStudentOnWall && api.onCreateStudentOnWall({
        wall: targetWall,
        branchName: targetWall.branchName,
        name,
        contact,
        percentage
      });
      closeDrawer();
    };
    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
    setTimeout(() => $('c3-form-stu-name')?.focus(), 50);
  }

  // --- OFFICIAL / COACH DRAWER (PUBLIC CARD IN PRIVACY MODE, EDITABLE FOR ADMIN) ---
  function openAssignTowerPostDrawer({ defaultFloor = 5, defaultPost = 'President', existingOfficial = null } = {}) {
    if (isPrivacy()) {
      if (existingOfficial) openOfficialPublicDrawer(existingOfficial);
      else openTowerDirectoryDrawer();
      return;
    }

    const isEdit = Boolean(existingOfficial);
    const curPost = existingOfficial?.post || defaultPost;
    const curFloor = existingOfficial?.towerFloor || defaultFloor;
    const realBranches = (data?.branches || []).filter((b) => !b.isVirtualStarter);

    $('c3-dr-kicker').textContent = 'Central Round Council Table';
    $('c3-dr-title').textContent = isEdit ? `Edit ${existingOfficial.name}` : 'Seat Official / Coach at Council Table';

    $('c3-dr-body').innerHTML = `
      <div class="c3-field">
        <label>Official Post / Role *</label>
        <select id="c3-off-post" class="c3-input">
          ${OFFICIAL_POSTS.map((p) => `<option value="${esc(p)}" ${curPost === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          ${!OFFICIAL_POSTS.includes(curPost) ? `<option value="${esc(curPost)}" selected>${esc(curPost)}</option>` : ''}
        </select>
      </div>
      <div class="c3-field">
        <label>Council Tier</label>
        <select id="c3-off-floor" class="c3-input">
          ${TOWER_FLOOR_DEFS.map((f) => `<option value="${f.floor}" ${Number(curFloor) === f.floor ? 'selected' : ''}>${esc(f.title)} (${esc(f.subtitle)})</option>`).join('')}
        </select>
      </div>
      <div class="c3-field">
        <label>Full Name *</label>
        <input id="c3-off-name" class="c3-input" value="${esc(existingOfficial?.name || '')}" placeholder="Enter official or coach name" autocomplete="off" />
      </div>
      <div class="c3-field">
        <label>Contact Number</label>
        <input id="c3-off-phone" class="c3-input" value="${esc(existingOfficial?.phone || '')}" placeholder="e.g., 077 234 5678" autocomplete="off" />
      </div>
      <div class="c3-field">
        <label>Assigned Branch</label>
        <select id="c3-off-branch" class="c3-input">
          <option value="">Nintavur Chess Union HQ</option>
          ${realBranches.map((b) => `<option value="${esc(b.id)}" ${existingOfficial?.branchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
        </select>
      </div>
      <div id="c3-off-err" style="display:none;color:#fca5a5;font-size:11.5px;font-weight:600;"></div>
    `;

    $('c3-dr-foot').innerHTML = `
      ${isEdit ? `<button class="c3-sec-btn" id="c3-off-open-profile">Profile Page</button>` : `<button class="c3-sec-btn" id="c3-off-cancel">Cancel</button>`}
      <button class="c3-primary-btn" id="c3-off-save">${Icon('check', { size: 14 })}<span>${isEdit ? 'Update Official' : 'Seat at Council'}</span></button>
    `;

    if (!isEdit) {
      $('c3-off-post')?.addEventListener('change', (e) => {
        const flSel = $('c3-off-floor');
        if (flSel) flSel.value = String(inferFloorFromPost(e.target.value));
      });
    }
    if ($('c3-off-cancel')) $('c3-off-cancel').onclick = closeDrawer;
    if ($('c3-off-open-profile')) $('c3-off-open-profile').onclick = () => api.onOpenCoachProfile && api.onOpenCoachProfile(existingOfficial);

    $('c3-off-save').onclick = () => {
      const name = ($('c3-off-name')?.value || '').trim();
      const post = $('c3-off-post')?.value || 'FIDE Coach';
      const towerFloor = Number($('c3-off-floor')?.value) || 2;
      const phone = ($('c3-off-phone')?.value || '').trim();
      const branchId = $('c3-off-branch')?.value || '';
      if (!name) {
        const err = $('c3-off-err');
        err.textContent = 'Please enter Full Name.';
        err.style.display = 'block';
        return;
      }
      api.onSaveTowerOfficial && api.onSaveTowerOfficial({ id: existingOfficial?.id, name, post, towerFloor, phone, branchId });
      closeDrawer();
    };

    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
    if (!isEdit) setTimeout(() => $('c3-off-name')?.focus(), 50);
  }

  function openTowerDirectoryDrawer() {
    const officials = data?.officials || [];
    const priv = isPrivacy();
    $('c3-dr-kicker').textContent = 'Royal Palace Round Table';
    $('c3-dr-title').textContent = `Council & Coaches (${officials.length})`;

    $('c3-dr-body').innerHTML = officials.length ? officials.map((o) => `
      <div class="c3-stu-row" data-off-id="${esc(o.id)}">
        <div>
          <div style="font-weight:700;color:#fff;">${esc(o.name)}</div>
          <div style="font-size:10.5px;color:#fcd34d;font-weight:700;">${esc(o.post.toUpperCase())}${o.fideTitle ? ` • ${esc(o.fideTitle)}` : ''}</div>
          <div style="font-size:10.5px;color:#94a3b8;">${esc(o.branchName || 'NCU HQ')}</div>
        </div>
        <span style="font-size:11px;color:#7dd3fc;">${priv ? 'View →' : 'Edit →'}</span>
      </div>
    `).join('') : '<div style="color:#94a3b8;font-size:12px;">No officials seated at the Council Table yet.</div>';

    $('c3-dr-foot').innerHTML = priv
      ? `<button class="c3-primary-btn" id="c3-dir-close">Close</button>`
      : `
        <button class="c3-sec-btn" id="c3-open-all-coaches">Manage Coaches</button>
        <button class="c3-primary-btn" id="c3-tower-assign-new">${Icon('plus', { size: 14 })}<span>+ Add Official</span></button>
      `;

    if (priv) {
      $('c3-dir-close').onclick = closeDrawer;
    } else {
      $('c3-open-all-coaches').onclick = () => api.onOpenCoachProfile && api.onOpenCoachProfile(null);
      $('c3-tower-assign-new').onclick = () => openAssignTowerPostDrawer({ defaultFloor: 5, defaultPost: 'President' });
    }

    $('c3-dr-body').querySelectorAll('.c3-stu-row[data-off-id]').forEach((row) => {
      row.onclick = () => {
        const occ = (data?.officials || []).find((x) => x.id === row.dataset.offId);
        if (occ) {
          api.onFocusOfficial && api.onFocusOfficial(occ.id);
          if (priv) openOfficialPublicDrawer(occ);
          else openAssignTowerPostDrawer({ existingOfficial: occ });
        }
      };
    });

    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
  }

  $('c3-dr-close').onclick = closeDrawer;
  $('c3-add-stu-btn').onclick = () => openAddStudentDrawer(getActiveWall());
  $('c3-add-official-btn').onclick = () => openAssignTowerPostDrawer({ defaultFloor: 5, defaultPost: 'President' });
  $('c3-ride-horse-btn').onclick = () => api.onToggleHorseRide && api.onToggleHorseRide();
  $('c3-horse-fly-btn').onclick = () => api.onToggleHorseFly && api.onToggleHorseFly();
  $('c3-mobile-fly-fab').onclick = () => api.onToggleHorseFly && api.onToggleHorseFly();
  $('c3-horse-exit').onclick = () => api.onStopHorseRide && api.onStopHorseRide();
  $('c3-horse-auto').onclick = () => api.onHorseSteer && api.onHorseSteer('auto', true);

  // 360-Degree Free-Drag Analog Circle Joystick Binding
  const joyEl = $('c3-joystick');
  const joyDot = $('c3-joystick-dot');
  if (joyEl && joyDot) {
    let joyPointerId = null;
    const updateJoyFromEvent = (e) => {
      const rect = joyEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dxScreen = e.clientX - cx;
      const dyScreen = e.clientY - cy;
      const isRotated = wrapEl.classList.contains('is-css-landscape');
      const dxLocal = isRotated ? dyScreen : dxScreen;
      const dyLocal = isRotated ? -dxScreen : dyScreen;
      const maxR = Math.max(26, (Math.min(rect.width, rect.height) / 2) - 20);
      const dist = Math.hypot(dxLocal, dyLocal);
      const clampedDist = Math.min(maxR, dist);
      const angle = Math.atan2(dyLocal, dxLocal);
      const px = Math.cos(angle) * clampedDist;
      const py = Math.sin(angle) * clampedDist;
      joyDot.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      api.onHorseJoystick && api.onHorseJoystick(px / maxR, py / maxR);
    };
    const resetJoy = (e) => {
      if (joyPointerId === null || (e && e.pointerId !== joyPointerId)) return;
      joyPointerId = null;
      joyEl.classList.remove('is-dragging');
      joyDot.style.transform = 'translate3d(0, 0, 0)';
      api.onHorseJoystick && api.onHorseJoystick(0, 0);
    };
    joyEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      joyPointerId = e.pointerId;
      joyEl.classList.add('is-dragging');
      try { joyEl.setPointerCapture(e.pointerId); } catch (_) {}
      updateJoyFromEvent(e);
    });
    joyEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyPointerId) return;
      e.preventDefault();
      updateJoyFromEvent(e);
    });
    joyEl.addEventListener('pointerup', resetJoy);
    joyEl.addEventListener('pointercancel', resetJoy);
  }

  $('c3-prev-wall').onclick = () => {
    setViewTabActive('rooms');
    api.onStepWall && api.onStepWall(-1);
  };
  $('c3-next-wall').onclick = () => {
    setViewTabActive('rooms');
    api.onStepWall && api.onStepWall(1);
  };

  function showTip(info, x, y) {
    if (!info) {
      tip.style.display = 'none';
      return;
    }
    const priv = isPrivacy();
    let html = '';
    if (info.type === 'palace_horse') {
      html = `
        <h4>🐎 Royal Palace Horse</h4>
        <div style="color:#fcd34d;">Click to mount and ride inside the Versailles Palace!</div>
      `;
    } else if (info.type === 'student' && info.student) {
      const s = info.student;
      if (priv) {
        html = `
          <h4>${esc(s.name)} ${info.isSelf ? '<span style="color:#4ade80;">★ YOU</span>' : ''}</h4>
          <div>Room: <b style="color:#fcd34d">${esc(s.branchName || info.branch?.name || 'Classroom')}</b></div>
        `;
      } else {
        html = `
          <h4>${esc(s.name)}</h4>
          <div>Room: <b style="color:#fcd34d">${esc(s.branchName || info.branch?.name || 'Classroom')}</b></div>
          ${s.contact ? `<div>Contact: <b style="color:#93c5fd">${esc(s.contact)}</b></div>` : ''}
          ${s.percentage !== undefined ? `<div>Attendance: <b style="color:#4ade80">${s.percentage}%</b></div>` : ''}
        `;
      }
    } else if (info.type === 'branch_room' && info.branch) {
      html = `
        <h4>${esc(info.branch.name)}</h4>
        <div>Seated Students: <b>${info.studentCount ?? 0}</b></div>
        <div style="color:#fcd34d;font-size:11px;">Click to view classroom</div>
      `;
    } else if (info.type === 'tower_occupant' && info.occupant) {
      const o = info.occupant;
      html = `
        <h4>${esc(o.name)}</h4>
        <div style="color:#fcd34d;font-weight:700;">${esc((o.post || 'Coach').toUpperCase())}${o.fideTitle ? ` • ${esc(o.fideTitle)}` : ''}</div>
        <div>Branch: <b>${esc(o.branchName || 'NCU HQ')}</b></div>
        <div style="color:#94a3b8;font-size:11px;">Click to view coach details</div>
      `;
    } else if (info.type === 'tower_root') {
      html = `
        <h4>Central Royal Council Table</h4>
        <div>Click to inspect Officials, CEO &amp; Coaches</div>
      `;
    }
    if (!html) {
      tip.style.display = 'none';
      return;
    }
    tip.innerHTML = html;
    tip.style.display = 'block';
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    tip.style.left = Math.min(window.innerWidth - w - 10, x + 14) + 'px';
    tip.style.top = Math.min(window.innerHeight - h - 10, y + 14) + 'px';
  }

  // Search box (privacy-safe: in privacyMode only searches name/branch, never phone!)
  const searchInput = $('c3-search');
  const resultsEl = $('c3-results');
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q || !data) {
      resultsEl.style.display = 'none';
      return;
    }
    const priv = isPrivacy();
    const offMatches = (data.officials || []).filter((o) =>
      o.name.toLowerCase().includes(q) || o.post.toLowerCase().includes(q) || (o.fideTitle || '').toLowerCase().includes(q)
    ).slice(0, 5);
    const stuMatches = (data.students || []).filter((s) =>
      s.name.toLowerCase().includes(q) || (!priv && (s.contact || '').toLowerCase().includes(q))
    ).slice(0, 6);
    const wallMatches = (data.walls || []).filter((w) =>
      w.wallTitle.toLowerCase().includes(q)
    ).slice(0, 4);

    if (!offMatches.length && !stuMatches.length && !wallMatches.length) {
      resultsEl.innerHTML = `<div class="c3-res" style="color:#94a3b8;">No matching people or branch rooms</div>`;
      resultsEl.style.display = 'block';
      return;
    }

    resultsEl.innerHTML = [
      ...offMatches.map((o) => `<div class="c3-res" data-kind="official" data-id="${esc(o.id)}"><span><b>${esc(o.name)}</b> <small style="color:#fcd34d;">(${esc(o.post)})</small></span><small style="color:#7dd3fc;">Council</small></div>`),
      ...stuMatches.map((s) => `<div class="c3-res" data-kind="student" data-id="${esc(s.id)}"><span><b>${esc(s.name)}</b></span><small style="color:#cbd5e1;">${esc(s.branchName || 'Room')}</small></div>`),
      ...wallMatches.map((w) => `<div class="c3-res" data-kind="wall" data-id="${esc(w.wallId)}"><span><b>${esc(w.wallTitle)}</b></span><small style="color:#fcd34d;">${w.filledCount} seated</small></div>`)
    ].join('');
    resultsEl.style.display = 'block';

    resultsEl.querySelectorAll('.c3-res[data-id]').forEach((el) => {
      el.addEventListener('click', () => {
        resultsEl.style.display = 'none';
        searchInput.value = '';
        if (el.dataset.kind === 'official') {
          setViewTabActive('council');
          api.onFocusOfficial && api.onFocusOfficial(el.dataset.id);
          const occ = (data.officials || []).find((x) => x.id === el.dataset.id);
          if (occ) openAssignTowerPostDrawer({ existingOfficial: occ });
        } else if (el.dataset.kind === 'student') {
          setViewTabActive('rooms');
          api.onSearchStudent && api.onSearchStudent(el.dataset.id);
          const st = (data.students || []).find((x) => x.id === el.dataset.id);
          if (st) openStudentDrawer(st);
        } else if (el.dataset.kind === 'wall') {
          activeWallId = el.dataset.id;
          setViewTabActive('rooms');
          renderWallTabs();
          api.onSelectWall && api.onSelectWall(activeWallId);
          const w = (data.walls || []).find((x) => x.wallId === activeWallId);
          if (w) openWallDrawer(w);
        }
      });
    });
  });

  $('c3-views').querySelectorAll('.c3-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setViewTabActive(btn.dataset.v);
      api.onView && api.onView(btn.dataset.v);
    });
  });

  $('c3-time').querySelectorAll('.c3-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('c3-time').querySelectorAll('.c3-btn').forEach((b) => b.classList.remove('active', 'sunset-active'));
      btn.classList.add(btn.dataset.t === 'sunset' ? 'sunset-active' : 'active');
      api.onTimeOfDay && api.onTimeOfDay(btn.dataset.t);
    });
  });

  $('c3-zoom-in').onclick = () => api.onZoom && api.onZoom(0.8);
  $('c3-zoom-out').onclick = () => api.onZoom && api.onZoom(1.25);
  $('c3-reset-cam').onclick = () => {
    setViewTabActive('campus');
    api.onView && api.onView('campus');
  };
  const syncLandscapeLabel = (isCss) => {
    const lbl = $('c3-landscape-lbl');
    if (lbl) lbl.textContent = isCss ? 'Exit 3D' : 'Landscape';
  };

  const toggleLandscape3D = async () => {
    const isCurrentlyCss = wrapEl.classList.contains('is-css-landscape');
    if (isCurrentlyCss) {
      wrapEl.classList.remove('is-css-landscape');
      syncLandscapeLabel(false);
      api.onCssLandscape && api.onCssLandscape(false);
      if (document.fullscreenElement) {
        try { await document.exitFullscreen(); } catch (_) {}
      }
      try { window.screen?.orientation?.unlock?.(); } catch (_) {}
      return;
    }
    let lockedNative = false;
    try {
      if (!document.fullscreenElement && wrapEl.requestFullscreen) {
        await wrapEl.requestFullscreen();
      }
      if (window.screen?.orientation?.lock) {
        await window.screen.orientation.lock('landscape');
        lockedNative = true;
      }
    } catch (_) {}
    if (!lockedNative && window.innerHeight > window.innerWidth) {
      if (document.fullscreenElement) {
        try { await document.exitFullscreen(); } catch (_) {}
      }
      wrapEl.classList.add('is-css-landscape');
      syncLandscapeLabel(true);
      api.onCssLandscape && api.onCssLandscape(true);
    } else {
      wrapEl.classList.toggle('fullscreen', Boolean(document.fullscreenElement));
      syncLandscapeLabel(false);
      api.onCssLandscape && api.onCssLandscape(false);
    }
  };

  if ($('c3-landscape-btn')) $('c3-landscape-btn').onclick = toggleLandscape3D;
  if ($('c3-portrait-banner')) $('c3-portrait-banner').onclick = toggleLandscape3D;

  // Automatically present mobile 3D Palace in Landscape on touch/portrait phones
  if (api.autoMobileLandscape && typeof window !== 'undefined' && window.innerWidth <= 900 && window.innerHeight > window.innerWidth) {
    wrapEl.classList.add('is-css-landscape');
    syncLandscapeLabel(true);
    setTimeout(() => api.onCssLandscape && api.onCssLandscape(true), 40);
  }

  $('c3-fullscreen').onclick = async () => {
    if (window.innerWidth <= 900 && window.innerHeight > window.innerWidth) {
      await toggleLandscape3D();
      return;
    }
    if (!document.fullscreenElement) {
      try { await wrapEl.requestFullscreen?.(); } catch (_) {}
      wrapEl.classList.add('fullscreen');
    } else {
      try { await document.exitFullscreen?.(); } catch (_) {}
      wrapEl.classList.remove('fullscreen');
    }
  };

  return {
    update(newData) {
      data = newData;
      renderWallTabs();
    },
    setActiveWall(wallId) {
      activeWallId = wallId;
      renderWallTabs();
    },
    setViewTabActive,
    setHorseRideState,
    setHorseTourStop(stopName) {
      const el = $('c3-horse-stop');
      if (el && stopName) el.textContent = `🐎 ${stopName}`;
    },
    hover: showTip,
    openStudentDrawer,
    openAddStudentDrawer,
    openWallDrawer,
    openAssignTowerPostDrawer,
    openTowerDirectoryDrawer,
    closeDrawer,
    hideLoader,
    showWebGLFallback,
    destroy() {
      tip.remove();
      root.innerHTML = '';
    }
  };
}
