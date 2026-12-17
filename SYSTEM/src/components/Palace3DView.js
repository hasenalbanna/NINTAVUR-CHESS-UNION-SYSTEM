// ==========================================================================
// NINTAVUR CHESS UNION — 3D ROYAL CHESS PALACE PORTAL VIEW
// Accessible to Students, Coaches, Branch Admins & Admins
// Automatically enforces strict student privacy in Student & Coach portals
// ==========================================================================
import { mountCampus3D } from '../campus3d/index.js';

let _unmountPalace = null;

export function unmountPalace3D() {
  if (typeof _unmountPalace === 'function') {
    try { _unmountPalace(); } catch (_) {}
    _unmountPalace = null;
  }
}

export function renderPalace3DView(container, store, switchTab) {
  unmountPalace3D();

  const isStudent = typeof store.isStudent === 'function' && store.isStudent();
  const isCoach = typeof store.isCoach === 'function' && store.isCoach();
  const viewMode = store.viewAsPreview?.mode || '';
  const isPortal = isStudent || isCoach || viewMode === 'student' || viewMode === 'coach';

  container.innerHTML = `
    <style>
      .ncu-palace-wrap { display:flex; flex-direction:column; gap:10px; width:100%; height:100%; }
      .ncu-palace-banner { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; padding:10px 14px; border-radius:14px; background:linear-gradient(135deg,rgba(15,23,42,0.92),rgba(45,32,12,0.92)); border:1px solid rgba(251,191,36,0.34); color:#fef3c7; }
      #ncu-palace-3d-host { width:100%; flex:1; min-height:540px; }
      @media (max-width: 920px) {
        .ncu-palace-banner { padding:7px 10px; }
        .ncu-palace-banner-sub { display:none; }
        #ncu-palace-3d-host { min-height:calc(100dvh - 180px); }
      }
      @media (max-height: 540px) {
        .ncu-palace-banner { display:none; }
        #ncu-palace-3d-host { min-height:calc(100dvh - 76px); }
      }
    </style>
    <div class="ncu-palace-wrap">
      <div class="ncu-palace-banner">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:20px;">🏰</span>
          <div>
            <div style="font-size:14px;font-weight:800;letter-spacing:0.02em;color:#fff;">Nintavur Chess Union — 3D Royal Palace</div>
            <div class="ncu-palace-banner-sub" style="font-size:11.5px;color:#fde68a;">
              ${isPortal
                ? 'Explore your branch classroom, click Coaches at the Round Table, or click the White Horse to ride inside the Palace!'
                : 'Interactive Versailles Royal Chess Palace • Council Table, Branch Classrooms & Rideable Royal Horse'}
            </div>
          </div>
        </div>
        ${isPortal ? `<span style="font-size:10.5px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.45);color:#a7f3d0;">🔒 Privacy Protected</span>` : ''}
      </div>
      <div id="ncu-palace-3d-host"></div>
    </div>
  `;

  const host = container.querySelector('#ncu-palace-3d-host');
  if (host) {
    _unmountPalace = mountCampus3D(host, store, (tab, opts) => {
      if (typeof switchTab === 'function') switchTab(tab, opts);
    }, { autoMobileLandscape: true });
  }
}
