// ==========================================================================
// NINTAVUR CHESS UNION — 3D GRASS CAMPUS HUD, LEFT WALLS & GLASS TOWER UI
// - Left Side: 20-Student Branch Walls (Name, Contact Number, Percentage %)
// - Right Side: 5-Floor Transparent NCU Glass Tower (President, CEO, Coaches)
// ==========================================================================
import { esc } from '../utils/three-helpers.js';
import { TOWER_FLOOR_DEFS, inferFloorFromPost } from '../services/campusApi.js';
import { Icon } from '../../utils/uiSystem.js';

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
.c3{position:relative;display:flex;flex-direction:column;height:calc(100vh - 104px);min-height:510px;max-height:770px;border-radius:16px;overflow:hidden;background:#040a20;border:1px solid rgba(56,189,248,.28);box-shadow:0 22px 54px -18px rgba(2,6,23,.75);font-family:'Inter',system-ui,sans-serif;color:#e2e8f0;font-variant-numeric:tabular-nums}
.c3.fullscreen{height:100vh;max-height:none;border-radius:0;border:none}
.c3-stage{position:relative;flex:1;min-height:0;width:100%;height:100%;overflow:hidden}
.c3-host{position:absolute;inset:0}
.c3-vignette{position:absolute;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at center,transparent 68%,rgba(2,6,23,0.38) 100%)}
.c3-loader{position:absolute;inset:0;z-index:25;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:linear-gradient(155deg,#03081e 0%,#0a1e4a 55%,#102c63 100%);color:#f8fafc;transition:opacity 0.25s ease}
.c3-loader.hidden{opacity:0;pointer-events:none}
.c3-loader-bar{width:200px;height:4px;background:rgba(255,255,255,0.18);border-radius:99px;overflow:hidden}
.c3-loader-fill{width:60%;height:100%;background:#38bdf8;border-radius:99px;animation:c3load 1.1s ease-in-out infinite}
@keyframes c3load{0%{transform:translateX(-100%)}100%{transform:translateX(220%)}}

.c3-hud-deck{position:absolute;top:8px;left:8px;right:8px;z-index:12;pointer-events:none;display:flex;flex-direction:column;gap:5px}
.c3-cockpit{pointer-events:auto;background:rgba(6,15,40,0.92);border:1px solid rgba(56,189,248,0.24);border-radius:11px;padding:6px 9px}
.c3-top-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.c3-bar-left{display:flex;align-items:center;gap:5px;position:relative;flex-wrap:wrap;min-width:0}
.c3-search-wrap{position:relative;display:flex;align-items:center}
.c3-search-icon{position:absolute;left:9px;color:#7dd3fc;pointer-events:none;display:flex;z-index:2}
.c3-search{width:175px;height:28px;background:rgba(255,255,255,0.08);border:1px solid rgba(125,211,252,0.22);border-radius:8px;padding:0 10px 0 30px !important;color:#f8fafc;font-size:11.5px;outline:none;box-sizing:border-box}
.c3-search:focus{border-color:#38bdf8;background:rgba(255,255,255,0.13)}
.c3-search::placeholder{color:rgba(186,230,253,0.62)}
.c3-results{position:absolute;top:100%;left:0;width:300px;margin-top:6px;background:rgba(7,16,42,0.97);border:1px solid rgba(56,189,248,0.32);border-radius:10px;max-height:240px;overflow:auto;z-index:30;box-shadow:0 14px 32px rgba(0,0,0,.6)}
.c3-res{padding:8px 10px;font-size:12px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,.06);color:#e2e8f0;display:flex;justify-content:space-between;align-items:center;gap:8px}
.c3-res:hover{background:rgba(37,99,235,.52);color:#fff}

.c3-wall-tabs{display:flex;align-items:center;gap:4px;overflow-x:auto;max-width:340px;scrollbar-width:none;padding:1px 0}
.c3-wall-tabs::-webkit-scrollbar{display:none}
.c3-seg{display:inline-flex;align-items:center;background:rgba(255,255,255,0.06);border:1px solid rgba(125,211,252,0.18);border-radius:9px;padding:2px;gap:2px}
.c3-btn{display:inline-flex;align-items:center;gap:4px;background:transparent;color:#cbd5e1;border:none;border-radius:7px;padding:5px 8px;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background 0.14s ease,color 0.14s ease}
.c3-btn:hover{background:rgba(56,189,248,0.16);color:#fff}
.c3-btn.active{background:#2563eb;color:#fff;box-shadow:0 1px 6px rgba(37,99,235,0.45)}
.c3-btn.sunset-active{background:linear-gradient(135deg,#ea580c,#db2777);color:#fff}
.c3-action-btn{display:inline-flex;align-items:center;gap:4px;border:1px solid rgba(56,189,248,0.38);background:linear-gradient(135deg,rgba(14,165,233,0.25),rgba(37,99,235,0.38));color:#f8fafc;border-radius:8px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap}
.c3-action-btn:hover{background:linear-gradient(135deg,#0284c7,#2563eb);color:#fff}
.c3-action-btn.gold{border-color:rgba(250,204,21,0.45);background:linear-gradient(135deg,rgba(234,179,8,0.24),rgba(217,119,6,0.36));color:#fef08a}
.c3-action-btn.gold:hover{background:linear-gradient(135deg,#d97706,#b45309);color:#fff}
.c3-action-btn.emerald{border-color:rgba(52,211,153,0.45);background:linear-gradient(135deg,rgba(16,185,129,0.24),rgba(5,150,105,0.36));color:#a7f3d0}
.c3-action-btn.emerald:hover{background:linear-gradient(135deg,#059669,#047857);color:#fff}

.c3-tip{position:fixed;z-index:99998;pointer-events:none;background:rgba(6,15,40,0.96);color:#e2e8f0;border:1px solid rgba(56,189,248,0.38);border-radius:10px;padding:9px 12px;font-size:12px;line-height:1.48;max-width:275px;box-shadow:0 14px 32px rgba(0,0,0,0.6)}
.c3-tip h4{margin:0 0 3px;font-size:13px;font-weight:700;color:#fff}

.c3-bottom-left{position:absolute;left:10px;right:168px;bottom:10px;z-index:10;display:flex;align-items:center;gap:6px;flex-wrap:wrap;pointer-events:none}
.c3-legend{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:10.5px;font-weight:600;background:rgba(6,15,40,0.92);border:1px solid rgba(56,189,248,0.24);padding:5px 10px;border-radius:9px;color:#cbd5e1;max-width:100%}
.c3-legend-item{display:inline-flex;align-items:center;gap:5px}
.c3-dot{width:8px;height:8px;border-radius:99px;display:inline-block}

.c3-bottom-right{position:absolute;right:12px;bottom:12px;z-index:10;display:flex;align-items:center;gap:6px}
.c3-icon-btn{width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;background:rgba(6,15,40,0.92);border:1px solid rgba(56,189,248,0.24);border-radius:8px;color:#e2e8f0;cursor:pointer;transition:background 0.14s ease}
.c3-icon-btn:hover{background:#2563eb;color:#fff}

.c3-drawer{position:absolute;top:62px;right:12px;bottom:54px;width:336px;z-index:18;background:rgba(6,15,42,0.98);border:1px solid rgba(56,189,248,0.34);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 22px 48px rgba(0,0,0,0.68);transform:translateX(365px);opacity:0;pointer-events:none;transition:transform 0.18s ease,opacity 0.18s ease}
.c3-drawer.open{transform:translateX(0);opacity:1;pointer-events:auto}
.c3-drawer-head{padding:13px 15px;border-bottom:1px solid rgba(125,211,252,0.16);display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.c3-drawer-body{flex:1;overflow:auto;padding:13px 15px;font-size:12.5px;display:flex;flex-direction:column;gap:10px}
.c3-drawer-foot{padding:11px 15px;border-top:1px solid rgba(125,211,252,0.16);display:flex;gap:8px}
.c3-field{display:flex;flex-direction:column;gap:4px}
.c3-field label{font-size:10.5px;font-weight:700;color:#93c5fd;text-transform:uppercase;letter-spacing:0.04em}
.c3-input{width:100%;height:35px;border-radius:8px;border:1px solid rgba(125,211,252,0.28);background:rgba(15,23,42,0.88);color:#fff;padding:0 10px;font-size:12.5px;box-sizing:border-box;outline:none}
.c3-input:focus{border-color:#38bdf8;box-shadow:0 0 0 2px rgba(56,189,248,0.2)}
.c3-stat-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.c3-stat-box{background:rgba(255,255,255,0.05);border:1px solid rgba(125,211,252,0.15);border-radius:8px;padding:8px 10px}
.c3-stat-box small{display:block;font-size:10.5px;color:#94a3b8}
.c3-stat-box b{font-size:14px;color:#f8fafc;font-weight:700}
.c3-stu-row{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(125,211,252,0.12);cursor:pointer}
.c3-stu-row:hover{background:rgba(37,99,235,0.32);border-color:rgba(56,189,248,0.5)}
.c3-primary-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;background:linear-gradient(135deg,#0284c7,#2563eb);color:#fff;border:none;border-radius:8px;padding:9px 12px;font-size:12px;font-weight:700;cursor:pointer}
.c3-primary-btn:hover{background:linear-gradient(135deg,#0369a1,#1d4ed8)}
.c3-sec-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;background:rgba(255,255,255,0.08);color:#e2e8f0;border:1px solid rgba(255,255,255,0.16);border-radius:8px;padding:9px 11px;font-size:12px;font-weight:600;cursor:pointer}
.c3-sec-btn:hover{background:rgba(255,255,255,0.15);color:#fff}

@media (max-width:768px){
  .c3{height:100%;min-height:240px}
  .c3-hud-deck{top:6px;left:6px;right:6px}
  .c3-cockpit{padding:5px 6px;overflow-x:auto;scrollbar-width:none}
  .c3-cockpit::-webkit-scrollbar{display:none}
  .c3-top-bar{flex-wrap:nowrap;width:max-content;gap:5px}
  .c3-bar-left{flex-wrap:nowrap;gap:4px}
  .c3-legend{display:none}
  .c3-search{width:136px;height:28px;font-size:11px;padding-left:28px !important}
  .c3-drawer{top:auto;left:10px;right:10px;bottom:10px;width:auto;max-height:70%;transform:translateY(110%)}
  .c3-drawer.open{transform:translateY(0)}
}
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
        ${Icon('chess-knight', { size: 34, color: '#38bdf8' })}
        <div style="font-size:14px;font-weight:700;">Loading Nintavur Chess Union 3D Campus...</div>
        <div class="c3-loader-bar"><div class="c3-loader-fill"></div></div>
      </div>

      <div class="c3-hud-deck">
        <div class="c3-cockpit">
          <div class="c3-top-bar">
            <div class="c3-bar-left">
              <div class="c3-search-wrap">
                <span class="c3-search-icon">${Icon('search', { size: 13 })}</span>
                <input id="c3-search" class="c3-search" placeholder="Search student, CEO, coach, wall..." autocomplete="off"/>
              </div>
              <div id="c3-results" class="c3-results" style="display:none"></div>

              <div class="c3-seg" id="c3-views" role="tablist" aria-label="Campus zones">
                <button class="c3-btn active" data-v="campus">${Icon('compass', { size: 12 })}<span>Full Campus</span></button>
                <button class="c3-btn" data-v="walls">${Icon('layers', { size: 12 })}<span>Left Walls</span></button>
                <button class="c3-btn" data-v="tower">${Icon('building', { size: 12 })}<span>NCU Glass Tower</span></button>
                <button class="c3-btn" data-v="hq">${Icon('home', { size: 12 })}<span>HQ Building</span></button>
              </div>

              <div class="c3-seg" title="Switch Left Branch Walls">
                <button class="c3-btn" id="c3-prev-wall" title="Previous Branch Wall">◀</button>
                <div class="c3-wall-tabs" id="c3-wall-tabs"></div>
                <button class="c3-btn" id="c3-next-wall" title="Next Branch Wall">▶</button>
              </div>
            </div>

            <div class="c3-bar-left">
              <button class="c3-action-btn" id="c3-add-stu-btn">${Icon('user-plus', { size: 12 })}<span>+ Student</span></button>
              <button class="c3-action-btn emerald" id="c3-add-branch-btn">${Icon('plus', { size: 12 })}<span>+ Branch Wall</span></button>
              <button class="c3-action-btn gold" id="c3-add-official-btn">${Icon('award', { size: 12 })}<span>+ Tower Post / Coach</span></button>

              <div class="c3-seg" id="c3-time" role="tablist" aria-label="Lighting">
                <button class="c3-btn ${!isDarkInit ? 'active' : ''}" data-t="day" title="Daylight">${Icon('sun', { size: 12 })}</button>
                <button class="c3-btn" data-t="sunset" title="Sunset">${Icon('sunset', { size: 12 })}</button>
                <button class="c3-btn ${isDarkInit ? 'active' : ''}" data-t="night" title="Night">${Icon('moon', { size: 12 })}</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="c3-bottom-left">
        <div class="c3-legend">
          <span class="c3-legend-item"><i class="c3-dot" style="background:#38bdf8"></i>Left: 20-Student Branch Walls</span>
          <span class="c3-legend-item"><i class="c3-dot" style="background:#f59e0b"></i>Right: 5-Floor Transparent NCU Glass Tower (President • CEO • Coaches)</span>
        </div>
      </div>

      <div class="c3-bottom-right">
        <button class="c3-icon-btn" id="c3-zoom-in" title="Zoom In">${Icon('zoom-in', { size: 15 })}</button>
        <button class="c3-icon-btn" id="c3-zoom-out" title="Zoom Out">${Icon('zoom-out', { size: 15 })}</button>
        <button class="c3-icon-btn" id="c3-reset-cam" title="Full Campus View">${Icon('refresh', { size: 15 })}</button>
        <button class="c3-icon-btn" id="c3-fullscreen" title="Fullscreen">${Icon('maximize', { size: 15 })}</button>
      </div>

      <aside class="c3-drawer" id="c3-drawer" aria-hidden="true">
        <div class="c3-drawer-head">
          <div>
            <div id="c3-dr-kicker" style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.06em;color:#38bdf8;font-weight:700;"></div>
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
      <div style="font-size:14px;font-weight:700;">3D Campus View Unavailable</div>
      <div style="font-size:12px;color:#e2e8f0;max-width:340px;text-align:center;">WebGL is disabled in this browser. Enable hardware acceleration to explore the 3D Campus.</div>
    `;
  }

  function setViewTabActive(v) {
    $('c3-views')?.querySelectorAll('.c3-btn').forEach((b) => b.classList.toggle('active', b.dataset.v === v));
  }

  function getActiveWall() {
    const walls = data?.walls || [];
    return walls.find((w) => w.wallId === activeWallId) || walls[0] || null;
  }

  function renderWallTabs() {
    if (!data) return;
    const walls = data.walls || [];
    if (!activeWallId || !walls.some((w) => w.wallId === activeWallId)) {
      activeWallId = walls[0]?.wallId || '';
    }
    const tabsEl = $('c3-wall-tabs');
    if (!tabsEl) return;

    tabsEl.innerHTML = walls.map((w) => `
      <button class="c3-btn ${w.wallId === activeWallId ? 'active' : ''}" data-wall-id="${esc(w.wallId)}" title="${esc(w.wallTitle)} (${w.filledCount}/${w.capacity})">
        <span style="width:7px;height:7px;border-radius:99px;background:${esc(w.themeColor)};display:inline-block;"></span>
        <span>${esc(w.wallTitle)}</span>
        <small style="opacity:0.82;">(${w.filledCount}/${w.capacity})</small>
      </button>
    `).join('');

    tabsEl.querySelectorAll('button[data-wall-id]').forEach((btn) => {
      btn.onclick = () => {
        activeWallId = btn.dataset.wallId;
        setViewTabActive('walls');
        renderWallTabs();
        api.onSelectWall && api.onSelectWall(activeWallId);
      };
    });
  }

  function closeDrawer() {
    drawerEl.classList.remove('open');
    drawerEl.setAttribute('aria-hidden', 'true');
  }

  // --- LEFT SIDE: 20-STUDENT WALL DRAWERS ---
  function openAddStudentDrawer(wall, slotNumber = null) {
    const targetWall = wall || getActiveWall();
    if (!targetWall) return;
    const nextSlot = slotNumber || Math.min(20, (targetWall.filledCount || 0) + 1);

    $('c3-dr-kicker').textContent = `Left Branch Wall • Slot #${String(nextSlot).padStart(2, '0')}`;
    $('c3-dr-title').textContent = `Add Student to ${targetWall.branchName}`;

    $('c3-dr-body').innerHTML = `
      ${targetWall.isVirtualStarter ? `
        <div class="c3-field">
          <label>Branch Wall Name *</label>
          <input id="c3-form-branch-name" class="c3-input" value="${esc(targetWall.branchName)}" placeholder="e.g., Nintavur Main Branch" />
        </div>
      ` : `
        <div class="c3-stat-box">
          <small>Target Branch Wall</small>
          <b>${esc(targetWall.wallTitle)} (${targetWall.filledCount} / ${targetWall.capacity})</b>
        </div>
      `}
      <div class="c3-field">
        <label>Student Name *</label>
        <input id="c3-form-stu-name" class="c3-input" placeholder="Enter student full name" autocomplete="off" />
      </div>
      <div class="c3-field">
        <label>Contact Number *</label>
        <input id="c3-form-stu-contact" class="c3-input" placeholder="e.g., 077 123 4567" autocomplete="off" />
      </div>
      <div class="c3-field">
        <label>Percentage (%) *</label>
        <input id="c3-form-stu-pct" type="number" min="0" max="100" value="100" class="c3-input" />
      </div>
      <div id="c3-form-err" style="display:none;color:#fca5a5;font-size:11.5px;font-weight:600;"></div>
    `;

    $('c3-dr-foot').innerHTML = `
      <button class="c3-sec-btn" id="c3-cancel-add">Cancel</button>
      <button class="c3-primary-btn" id="c3-confirm-add">${Icon('check', { size: 14 })}<span>Save to 3D Wall</span></button>
    `;

    $('c3-cancel-add').onclick = closeDrawer;
    $('c3-confirm-add').onclick = () => {
      const name = ($('c3-form-stu-name')?.value || '').trim();
      const contact = ($('c3-form-stu-contact')?.value || '').trim();
      const pctRaw = Number($('c3-form-stu-pct')?.value);
      const percentage = Number.isFinite(pctRaw) ? Math.max(0, Math.min(100, Math.round(pctRaw))) : 100;
      const customBranchName = ($('c3-form-branch-name')?.value || targetWall.branchName || 'Nintavur Main Branch').trim();

      if (!name) {
        const err = $('c3-form-err');
        err.textContent = 'Please enter the student name.';
        err.style.display = 'block';
        return;
      }
      api.onCreateStudentOnWall && api.onCreateStudentOnWall({
        wall: targetWall,
        branchName: customBranchName,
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

  function openStudentDrawer(student) {
    if (!student) return;
    $('c3-dr-kicker').textContent = `${student.branchName || 'Branch Wall'} • ${student.studentNo}`;
    $('c3-dr-title').textContent = student.name;

    $('c3-dr-body').innerHTML = `
      <div class="c3-stat-grid">
        <div class="c3-stat-box"><small>Contact Number</small><b>${esc(student.contact || 'Not Set')}</b></div>
        <div class="c3-stat-box"><small>Percentage</small><b style="color:#4ade80;">${student.percentage}%</b></div>
      </div>
      <div style="border-top:1px solid rgba(125,211,252,0.14);padding-top:10px;display:flex;flex-direction:column;gap:9px;">
        <div style="font-size:11px;font-weight:700;color:#7dd3fc;text-transform:uppercase;">Edit Wall Plaque Details</div>
        <div class="c3-field">
          <label>Student Name</label>
          <input id="c3-edit-stu-name" class="c3-input" value="${esc(student.name)}" />
        </div>
        <div class="c3-field">
          <label>Contact Number</label>
          <input id="c3-edit-stu-contact" class="c3-input" value="${esc(student.rawContact || '')}" placeholder="e.g., 077 123 4567" />
        </div>
        <div class="c3-field">
          <label>Percentage (%)</label>
          <input id="c3-edit-stu-pct" type="number" min="0" max="100" class="c3-input" value="${student.percentage}" />
        </div>
      </div>
    `;

    $('c3-dr-foot').innerHTML = `
      <button class="c3-sec-btn" id="c3-open-stu-page">Full Profile</button>
      <button class="c3-primary-btn" id="c3-save-stu-wall">${Icon('check', { size: 14 })}<span>Update Plaque</span></button>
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

  function openWallDrawer(wall) {
    if (!wall) return;
    activeWallId = wall.wallId;
    renderWallTabs();

    $('c3-dr-kicker').textContent = 'Left-Side 20-Student Branch Wall';
    $('c3-dr-title').textContent = wall.wallTitle;
    const students = wall.students || [];

    $('c3-dr-body').innerHTML = `
      <div class="c3-stat-grid">
        <div class="c3-stat-box"><small>Wall Slots Filled</small><b>${wall.filledCount} / ${wall.capacity}</b></div>
        <div class="c3-stat-box"><small>Avg Percentage</small><b style="color:#4ade80;">${wall.filledCount ? `${wall.avgPercentage}%` : '—'}</b></div>
      </div>
      <div style="font-size:11.5px;font-weight:700;color:#93c5fd;margin-top:2px;">Students on This Wall (${students.length})</div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${students.length ? students.map((s, idx) => `
          <div class="c3-stu-row" data-stu-id="${esc(s.id)}">
            <div>
              <div style="font-weight:700;color:#f8fafc;">#${String(idx + 1).padStart(2, '0')} ${esc(s.name)}</div>
              <div style="font-size:11px;color:#93c5fd;">${esc(s.contact)}</div>
            </div>
            <div style="font-weight:800;color:#4ade80;font-size:13px;">${s.percentage}%</div>
          </div>
        `).join('') : '<div style="color:#94a3b8;font-size:12px;">No students on this wall yet. Click any slot on the 3D wall or click "+ Add Student".</div>'}
      </div>
    `;

    $('c3-dr-foot').innerHTML = `
      <button class="c3-sec-btn" id="c3-open-branch-page">Manage</button>
      <button class="c3-primary-btn" id="c3-wall-add-stu">${Icon('user-plus', { size: 14 })}<span>+ Add Student</span></button>
    `;

    $('c3-open-branch-page').onclick = () => api.onOpenBranchPage && api.onOpenBranchPage({ id: wall.branchId, name: wall.branchName });
    $('c3-wall-add-stu').onclick = () => openAddStudentDrawer(wall);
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

  function openAddBranchDrawer() {
    $('c3-dr-kicker').textContent = 'Left-Side Branch Walls';
    $('c3-dr-title').textContent = 'New 20-Student Branch Wall';

    $('c3-dr-body').innerHTML = `
      <div class="c3-field">
        <label>Branch Name *</label>
        <input id="c3-new-br-name" class="c3-input" placeholder="e.g., Nintavur Branch 2" autocomplete="off" />
      </div>
      <div class="c3-field">
        <label>Wall Accent Color</label>
        <select id="c3-new-br-color" class="c3-input">
          <option value="#38bdf8">Electric Cyan Blue</option>
          <option value="#f59e0b">Royal Gold</option>
          <option value="#10b981">Emerald Green</option>
          <option value="#a855f7">Royal Violet</option>
          <option value="#ec4899">Neon Magenta</option>
        </select>
      </div>
    `;

    $('c3-dr-foot').innerHTML = `
      <button class="c3-sec-btn" id="c3-cancel-br">Cancel</button>
      <button class="c3-primary-btn" id="c3-save-br">${Icon('plus', { size: 14 })}<span>Create Branch Wall</span></button>
    `;

    $('c3-cancel-br').onclick = closeDrawer;
    $('c3-save-br').onclick = () => {
      const name = ($('c3-new-br-name')?.value || '').trim();
      const themeColor = $('c3-new-br-color')?.value || '#38bdf8';
      if (!name) return $('c3-new-br-name')?.focus();
      if (api.onCreateBranchWall) {
        const created = api.onCreateBranchWall({ name, themeColor });
        if (created?.id) activeWallId = created.id;
      }
      closeDrawer();
    };

    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
    setTimeout(() => $('c3-new-br-name')?.focus(), 50);
  }

  // --- RIGHT SIDE: 5-FLOOR TRANSPARENT NCU GLASS TOWER DRAWERS ---
  function openAssignTowerPostDrawer({ defaultFloor = 5, defaultPost = 'President', existingOfficial = null } = {}) {
    const isEdit = Boolean(existingOfficial);
    const curPost = existingOfficial?.post || defaultPost;
    const curFloor = existingOfficial?.towerFloor || defaultFloor;
    const realBranches = (data?.branches || []).filter((b) => !b.isVirtualStarter);

    $('c3-dr-kicker').textContent = `NCU 5-Floor Glass Tower • Floor ${curFloor}`;
    $('c3-dr-title').textContent = isEdit ? `Edit ${existingOfficial.name}` : 'Assign Tower Post / Coach';

    $('c3-dr-body').innerHTML = `
      <div class="c3-field">
        <label>Official Post / Role *</label>
        <select id="c3-off-post" class="c3-input">
          ${OFFICIAL_POSTS.map((p) => `<option value="${esc(p)}" ${curPost === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          ${!OFFICIAL_POSTS.includes(curPost) ? `<option value="${esc(curPost)}" selected>${esc(curPost)}</option>` : ''}
        </select>
      </div>
      <div class="c3-field">
        <label>Assigned Transparent Tower Floor *</label>
        <select id="c3-off-floor" class="c3-input">
          ${TOWER_FLOOR_DEFS.map((f) => `<option value="${f.floor}" ${Number(curFloor) === f.floor ? 'selected' : ''}>Floor ${f.floor} — ${esc(f.title)} (${esc(f.subtitle)})</option>`).join('')}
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
        <label>Assigned Branch (Optional)</label>
        <select id="c3-off-branch" class="c3-input">
          <option value="">Nintavur Chess Union HQ Tower</option>
          ${realBranches.map((b) => `<option value="${esc(b.id)}" ${existingOfficial?.branchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
        </select>
      </div>
      <div id="c3-off-err" style="display:none;color:#fca5a5;font-size:11.5px;font-weight:600;"></div>
    `;

    $('c3-dr-foot').innerHTML = `
      ${isEdit ? `<button class="c3-sec-btn" id="c3-off-open-profile">Profile Page</button>` : `<button class="c3-sec-btn" id="c3-off-cancel">Cancel</button>`}
      <button class="c3-primary-btn" id="c3-off-save">${Icon('check', { size: 14 })}<span>${isEdit ? 'Update Floor & Post' : 'Assign to Tower'}</span></button>
    `;

    if (!isEdit) {
      $('c3-off-post')?.addEventListener('change', (e) => {
        const flSel = $('c3-off-floor');
        if (flSel) flSel.value = String(inferFloorFromPost(e.target.value));
      });
    }

    if ($('c3-off-cancel')) $('c3-off-cancel').onclick = closeDrawer;
    if ($('c3-off-open-profile')) {
      $('c3-off-open-profile').onclick = () => api.onOpenCoachProfile && api.onOpenCoachProfile(existingOfficial);
    }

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

      api.onSaveTowerOfficial && api.onSaveTowerOfficial({
        id: existingOfficial?.id,
        name,
        post,
        towerFloor,
        phone,
        branchId
      });
      closeDrawer();
    };

    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
    if (!isEdit) setTimeout(() => $('c3-off-name')?.focus(), 50);
  }

  function openTowerDirectoryDrawer(selectedFloorNum = null) {
    const floors = data?.towerFloors || [];
    $('c3-dr-kicker').textContent = 'Nintavur Chess Union HQ';
    $('c3-dr-title').textContent = selectedFloorNum ? `Tower Floor ${selectedFloorNum} Directory` : '5-Floor Transparent Glass Tower';

    $('c3-dr-body').innerHTML = floors.map((fl) => `
      <div style="border:1px solid ${selectedFloorNum === fl.floor ? fl.accent : 'rgba(125,211,252,0.16)'};background:rgba(255,255,255,0.04);border-radius:10px;padding:9px 10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
          <div>
            <div style="font-size:12px;font-weight:800;color:#fff;">Floor ${fl.floor} • ${esc(fl.title)}</div>
            <div style="font-size:10.5px;color:#93c5fd;">${esc(fl.subtitle)}</div>
          </div>
          <button class="c3-sec-btn" data-add-fl="${fl.floor}" style="padding:4px 8px;font-size:10.5px;">+ Assign</button>
        </div>
        ${fl.occupants.length ? fl.occupants.map((o) => `
          <div class="c3-stu-row" data-off-id="${esc(o.id)}" style="margin-top:4px;">
            <div>
              <div style="font-weight:700;color:#fff;">${esc(o.name)}</div>
              <div style="font-size:10.5px;color:#facc15;font-weight:700;">${esc(o.post.toUpperCase())}</div>
            </div>
            <span style="font-size:11px;color:#7dd3fc;">Edit →</span>
          </div>
        `).join('') : `<div style="font-size:11px;color:#64748b;">No posts assigned on Floor ${fl.floor} yet.</div>`}
      </div>
    `).join('');

    $('c3-dr-foot').innerHTML = `
      <button class="c3-sec-btn" id="c3-open-all-coaches">Manage Profiles</button>
      <button class="c3-primary-btn" id="c3-tower-assign-new">${Icon('plus', { size: 14 })}<span>+ Assign Post</span></button>
    `;

    $('c3-open-all-coaches').onclick = () => api.onOpenCoachProfile && api.onOpenCoachProfile(null);
    $('c3-tower-assign-new').onclick = () => openAssignTowerPostDrawer({
      defaultFloor: selectedFloorNum || 5,
      defaultPost: selectedFloorNum === 5 ? 'President' : selectedFloorNum === 4 ? 'Vice President' : selectedFloorNum === 3 ? 'Head Coach' : 'FIDE Coach'
    });

    $('c3-dr-body').querySelectorAll('button[data-add-fl]').forEach((btn) => {
      btn.onclick = () => {
        const fl = Number(btn.dataset.addFl) || 5;
        openAssignTowerPostDrawer({
          defaultFloor: fl,
          defaultPost: fl === 5 ? 'President' : fl === 4 ? 'Vice President' : fl === 3 ? 'Head Coach' : 'FIDE Coach'
        });
      };
    });

    $('c3-dr-body').querySelectorAll('.c3-stu-row[data-off-id]').forEach((row) => {
      row.onclick = () => {
        const occ = (data?.officials || []).find((x) => x.id === row.dataset.offId);
        if (occ) {
          api.onFocusOfficial && api.onFocusOfficial(occ.id);
          openAssignTowerPostDrawer({ existingOfficial: occ });
        }
      };
    });

    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
  }

  $('c3-dr-close').onclick = closeDrawer;
  $('c3-add-stu-btn').onclick = () => openAddStudentDrawer(getActiveWall());
  $('c3-add-branch-btn').onclick = () => openAddBranchDrawer();
  $('c3-add-official-btn').onclick = () => openAssignTowerPostDrawer({ defaultFloor: 5, defaultPost: 'President' });
  $('c3-prev-wall').onclick = () => {
    setViewTabActive('walls');
    api.onStepWall && api.onStepWall(-1);
  };
  $('c3-next-wall').onclick = () => {
    setViewTabActive('walls');
    api.onStepWall && api.onStepWall(1);
  };

  function showTip(info, x, y) {
    if (!info) {
      tip.style.display = 'none';
      return;
    }
    let html = '';
    if (info.type === 'student' && info.student) {
      const s = info.student;
      html = `
        <h4>${esc(s.name)}</h4>
        <div>Contact: <b style="color:#93c5fd">${esc(s.contact)}</b></div>
        <div>Percentage: <b style="color:#4ade80">${s.percentage}%</b></div>
        <div style="color:#94a3b8;font-size:11px;">Click plaque to edit</div>
      `;
    } else if (info.type === 'empty_slot' && info.wall) {
      html = `
        <h4>Slot #${String(info.slotNumber).padStart(2, '0')} — Empty</h4>
        <div>Wall: <b>${esc(info.wall.wallTitle)}</b></div>
        <div style="color:#38bdf8;">Click to enroll student</div>
      `;
    } else if (info.type === 'wall' && info.wall) {
      html = `
        <h4>${esc(info.wall.wallTitle)}</h4>
        <div>Students: <b>${info.wall.filledCount} / ${info.wall.capacity}</b></div>
        <div style="color:#38bdf8;">Click header for wall roster</div>
      `;
    } else if (info.type === 'tower_occupant' && info.occupant) {
      const o = info.occupant;
      html = `
        <h4>${esc(o.post.toUpperCase())} — ${esc(o.name)}</h4>
        <div>Transparent Suite • <b>Tower Floor ${o.towerFloor} (Room ${esc(info.room?.roomNumber || '')})</b></div>
        ${o.phone ? `<div>Contact: <b style="color:#93c5fd">${esc(o.phone)}</b></div>` : ''}
        <div style="color:#facc15;font-size:11px;">Click glass room to change Floor or Post</div>
      `;
    } else if (info.type === 'tower_vacant_room' && info.floorData) {
      html = `
        <h4>Transparent Room ${esc(info.room?.roomNumber || '')} (Floor ${info.floorData.floor})</h4>
        <div>${esc(info.floorData.title)}</div>
        <div style="color:#facc15;">Click to assign ${esc(info.room?.suggestedPost || 'Official / Coach')} to Floor ${info.floorData.floor}</div>
      `;
    } else if (info.type === 'tower_floor' && info.floorData) {
      html = `
        <h4>Tower Floor ${info.floorData.floor} — ${esc(info.floorData.title)}</h4>
        <div>${esc(info.floorData.subtitle)}</div>
        <div style="color:#38bdf8;">Click to inspect &amp; assign posts on Floor ${info.floorData.floor}</div>
      `;
    } else if (info.type === 'tower_root') {
      html = `
        <h4>Nintavur Chess Union — 5-Floor Glass Tower</h4>
        <div>Click to manage President, CEO &amp; Coaches across Floors 1–5</div>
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

  // Search box (searches Students, Officials/Coaches/CEO/President, and Branch Walls)
  const searchInput = $('c3-search');
  const resultsEl = $('c3-results');
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q || !data) {
      resultsEl.style.display = 'none';
      return;
    }
    const offMatches = (data.officials || []).filter((o) =>
      o.name.toLowerCase().includes(q) || o.post.toLowerCase().includes(q) || o.phone.toLowerCase().includes(q)
    ).slice(0, 5);
    const stuMatches = (data.students || []).filter((s) =>
      s.name.toLowerCase().includes(q) || s.contact.toLowerCase().includes(q)
    ).slice(0, 6);
    const wallMatches = (data.walls || []).filter((w) =>
      w.wallTitle.toLowerCase().includes(q)
    ).slice(0, 4);

    if (!offMatches.length && !stuMatches.length && !wallMatches.length) {
      resultsEl.innerHTML = `<div class="c3-res" style="color:#94a3b8;">No matching students, posts, or walls</div>`;
      resultsEl.style.display = 'block';
      return;
    }

    resultsEl.innerHTML = [
      ...offMatches.map((o) => `<div class="c3-res" data-kind="official" data-id="${esc(o.id)}"><span><b>${esc(o.name)}</b> <small style="color:#facc15;">(${esc(o.post)})</small></span><small style="color:#38bdf8;">Floor ${o.towerFloor}</small></div>`),
      ...stuMatches.map((s) => `<div class="c3-res" data-kind="student" data-id="${esc(s.id)}"><span><b>${esc(s.name)}</b> <small style="color:#93c5fd;">${esc(s.contact)}</small></span><small style="color:#4ade80;font-weight:700;">${s.percentage}%</small></div>`),
      ...wallMatches.map((w) => `<div class="c3-res" data-kind="wall" data-id="${esc(w.wallId)}"><span><b>${esc(w.wallTitle)}</b></span><small style="color:#38bdf8;">${w.filledCount}/${w.capacity}</small></div>`)
    ].join('');
    resultsEl.style.display = 'block';

    resultsEl.querySelectorAll('.c3-res[data-id]').forEach((el) => {
      el.addEventListener('click', () => {
        resultsEl.style.display = 'none';
        searchInput.value = '';
        if (el.dataset.kind === 'official') {
          setViewTabActive('tower');
          api.onFocusOfficial && api.onFocusOfficial(el.dataset.id);
          const occ = (data.officials || []).find((x) => x.id === el.dataset.id);
          if (occ) openAssignTowerPostDrawer({ existingOfficial: occ });
        } else if (el.dataset.kind === 'student') {
          setViewTabActive('walls');
          api.onSearchStudent && api.onSearchStudent(el.dataset.id);
          const st = (data.students || []).find((x) => x.id === el.dataset.id);
          if (st) openStudentDrawer(st);
        } else if (el.dataset.kind === 'wall') {
          activeWallId = el.dataset.id;
          setViewTabActive('walls');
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
  $('c3-fullscreen').onclick = () => {
    if (!document.fullscreenElement) {
      wrapEl.requestFullscreen && wrapEl.requestFullscreen();
      wrapEl.classList.add('fullscreen');
    } else {
      document.exitFullscreen && document.exitFullscreen();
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
    hover: showTip,
    updateLabels() {},
    openBranchDrawer: openWallDrawer,
    openWallDrawer,
    openStudentDrawer,
    openAddStudentDrawer,
    openAssignTowerPostDrawer,
    openTowerDirectoryDrawer,
    hideLoader,
    showWebGLFallback,
    destroy() {
      if (tip.parentNode) tip.parentNode.removeChild(tip);
    }
  };
}
