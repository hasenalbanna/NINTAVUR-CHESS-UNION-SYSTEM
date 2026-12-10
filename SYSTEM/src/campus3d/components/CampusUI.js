// ==========================================================================
// NINTAVUR CHESS UNION — 3D CAMPUS HUD, SCREEN-SPACE LABELS & DRAWERS
// - Zero emojis: 100% Lucide SVG icons via Icon()
// - Frosted glass cockpit HUD, Time-of-Day switcher (Sunset/Day/Night)
// - Projected HTML billboard labels, Corner Mini-map, Zoom & Fullscreen
// - Branch Detail Side Panel & Student Profile Drawer (responsive bottom-sheet)
// ==========================================================================
import { esc } from '../utils/three-helpers.js';
import { Icon } from '../../utils/uiSystem.js';

const CSS = `
.c3{position:relative;display:flex;flex-direction:column;height:calc(100vh - 104px);min-height:460px;max-height:740px;border-radius:16px;overflow:hidden;background:#0b1022;border:1px solid rgba(148,163,184,.22);box-shadow:0 20px 50px -20px rgba(2,6,23,.6);font-family:'Inter',system-ui,sans-serif;color:#e2e8f0;font-variant-numeric:tabular-nums}
.c3.fullscreen{height:100vh;border-radius:0;border:none}
.c3-stage{position:relative;flex:1;min-height:0;width:100%;height:100%;overflow:hidden}
.c3-host{position:absolute;inset:0}
.c3-vignette{position:absolute;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at center,transparent 58%,rgba(10,8,20,0.42) 100%)}
.c3-loader{position:absolute;inset:0;z-index:25;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:linear-gradient(160deg,#161b4f 0%,#5b2c5e 52%,#d97736 100%);color:#f8fafc;transition:opacity 0.35s ease}
.c3-loader.hidden{opacity:0;pointer-events:none}
.c3-loader-bar{width:200px;height:4px;background:rgba(255,255,255,0.2);border-radius:99px;overflow:hidden}
.c3-loader-fill{width:60%;height:100%;background:#fbbf24;border-radius:99px;animation:c3load 1.2s ease-in-out infinite}
@keyframes c3load{0%{transform:translateX(-100%)}100%{transform:translateX(220%)}}

.c3-hud-deck{position:absolute;top:12px;left:12px;right:12px;z-index:12;pointer-events:none;display:flex;flex-direction:column;gap:8px}
.c3-cockpit{pointer-events:auto;background:rgba(15,23,42,0.68);backdrop-filter:blur(18px) saturate(160%);-webkit-backdrop-filter:blur(18px) saturate(160%);border:1px solid rgba(255,255,255,0.14);border-radius:12px;padding:8px 12px}
.c3-top-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.c3-bar-left{display:flex;align-items:center;gap:8px;position:relative}
.c3-search-wrap{position:relative;display:flex;align-items:center}
.c3-search-icon{position:absolute;left:9px;color:#94a3b8;pointer-events:none;display:flex}
.c3-search{width:210px;height:32px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);border-radius:8px;padding:0 10px 0 30px;color:#f8fafc;font-size:12px;outline:none;transition:border-color 0.15s ease}
.c3-search:focus{border-color:#60a5fa;background:rgba(255,255,255,0.12)}
.c3-search::placeholder{color:rgba(203,213,225,0.65)}
.c3-results{position:absolute;top:100%;left:0;width:290px;margin-top:6px;background:rgba(15,23,42,0.96);border:1px solid rgba(148,163,184,0.25);border-radius:10px;max-height:240px;overflow:auto;z-index:30;box-shadow:0 14px 32px rgba(0,0,0,.55)}
.c3-res{padding:8px 10px;font-size:12px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,.06);color:#e2e8f0;display:flex;justify-content:space-between;align-items:center;gap:8px}
.c3-res:hover{background:rgba(37,99,235,.48);color:#fff}

.c3-kpis-inline{display:flex;align-items:center;gap:6px;flex:1 1 auto;justify-content:center;flex-wrap:wrap}
.c3-kpi-chip{display:inline-flex;align-items:center;gap:6px;font-size:11px;color:#cbd5e1;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);padding:4px 9px;border-radius:8px}
.c3-kpi-chip span{font-size:11px;font-weight:500;color:#94a3b8}
.c3-kpi-chip b{font-weight:600;color:#f8fafc;font-size:12px}

.c3-seg{display:inline-flex;align-items:center;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:9px;padding:2px;gap:2px}
.c3-btn{display:inline-flex;align-items:center;gap:5px;background:transparent;color:#cbd5e1;border:none;border-radius:7px;padding:5px 9px;font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background 0.15s ease,color 0.15s ease}
.c3-btn:hover{background:rgba(255,255,255,0.12);color:#fff}
.c3-btn.active{background:#2563eb;color:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.3)}
.c3-btn.sunset-active{background:linear-gradient(135deg,#ea580c,#db2777);color:#fff}

.c3-labels{position:absolute;inset:0;pointer-events:none;z-index:6;overflow:hidden}
.c3-billboard{position:absolute;transform:translate(-50%,-100%);pointer-events:auto;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:rgba(15,23,42,0.82);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.16);color:#f8fafc;font-size:11.5px;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,0.38);transition:transform 0.15s ease,border-color 0.15s ease}
.c3-billboard:hover{transform:translate(-50%,-104%) scale(1.04);border-color:rgba(96,165,250,0.8)}
.c3-billboard .c3-bb-sub{font-size:10.5px;color:#94a3b8;font-weight:500}
.c3-billboard.student{padding:3px 8px;font-size:10.5px;background:rgba(15,23,42,0.74)}

.c3-tip{position:fixed;z-index:99998;pointer-events:none;background:rgba(15,23,42,0.94);color:#e2e8f0;border:1px solid rgba(148,163,184,0.28);border-radius:10px;padding:10px 12px;font-size:12px;line-height:1.5;max-width:270px;backdrop-filter:blur(14px);box-shadow:0 14px 32px rgba(0,0,0,0.5)}
.c3-tip h4{margin:0 0 4px;font-size:13px;font-weight:600;color:#fff}

.c3-bottom-left{position:absolute;left:12px;bottom:12px;z-index:10;display:flex;align-items:flex-end;gap:10px}
.c3-minimap{width:136px;height:106px;background:rgba(15,23,42,0.78);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.14);border-radius:10px;padding:6px;position:relative}
.c3-minimap-title{font-size:9.5px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:3px;display:flex;align-items:center;gap:4px}
.c3-legend{display:flex;align-items:center;gap:10px;font-size:11px;font-weight:500;background:rgba(15,23,42,0.75);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.14);padding:6px 11px;border-radius:9px;color:#cbd5e1}
.c3-legend-item{display:inline-flex;align-items:center;gap:5px}
.c3-dot{width:8px;height:8px;border-radius:99px;display:inline-block}

.c3-bottom-right{position:absolute;right:12px;bottom:12px;z-index:10;display:flex;align-items:center;gap:6px}
.c3-icon-btn{width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.78);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.14);border-radius:8px;color:#e2e8f0;cursor:pointer;transition:background 0.15s ease}
.c3-icon-btn:hover{background:rgba(37,99,235,0.75);color:#fff}

.c3-drawer{position:absolute;top:64px;right:12px;bottom:56px;width:320px;z-index:18;background:rgba(15,23,42,0.92);backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.16);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 44px rgba(0,0,0,0.55);transform:translateX(350px);opacity:0;pointer-events:none;transition:transform 0.2s ease,opacity 0.2s ease}
.c3-drawer.open{transform:translateX(0);opacity:1;pointer-events:auto}
.c3-drawer-head{padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.1);display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.c3-drawer-body{flex:1;overflow:auto;padding:14px 16px;font-size:12.5px;display:flex;flex-direction:column;gap:12px}
.c3-drawer-foot{padding:12px 16px;border-top:1px solid rgba(255,255,255,0.1);display:flex;gap:8px}
.c3-stat-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.c3-stat-box{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.09);border-radius:8px;padding:8px 10px}
.c3-stat-box small{display:block;font-size:10.5px;color:#94a3b8}
.c3-stat-box b{font-size:14px;color:#f8fafc;font-weight:600}
.c3-stu-row{display:flex;align-items:center;justify-content:space-between;padding:7px 9px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);cursor:pointer}
.c3-stu-row:hover{background:rgba(37,99,235,0.28);border-color:rgba(96,165,250,0.4)}
.c3-primary-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#2563eb;color:#fff;border:none;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:600;cursor:pointer}
.c3-primary-btn:hover{background:#1d4ed8}

@media (max-width:768px){
  .c3{height:100%;min-height:250px}
  .c3-hud-deck{top:5px;left:5px;right:5px;gap:3px}
  .c3-cockpit{padding:4px 6px;border-radius:8px;overflow-x:auto;scrollbar-width:none}
  .c3-cockpit::-webkit-scrollbar{display:none}
  .c3-top-bar{flex-wrap:nowrap !important;gap:4px !important;width:max-content;min-width:100%}
  .c3-bar-left{flex-shrink:0}
  .c3-seg{flex-shrink:0;padding:1px;gap:1px}
  .c3-btn{padding:3px 5px;font-size:9.5px;gap:3px}
  .c3-btn svg{width:11px;height:11px}
  .c3-kpis-inline,.c3-legend,.c3-minimap{display:none}
  .c3-search{width:95px;height:22px;font-size:9.5px;padding:0 6px 0 22px}
  .c3-search-icon{left:6px}
  .c3-search-icon svg{width:11px;height:11px}
  .c3-drawer{top:auto;left:10px;right:10px;bottom:10px;width:auto;max-height:62%;transform:translateY(110%)}
  .c3-drawer.open{transform:translateY(0)}
}
`;

export function createCampusUI(root, api) {
  if (!document.getElementById('c3-style')) {
    const s = document.createElement('style');
    s.id = 'c3-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  root.innerHTML = `
  <div class="c3" id="c3-wrap">
    <div class="c3-stage">
      <div class="c3-host" id="c3-host"></div>
      <div class="c3-vignette"></div>
      <div class="c3-labels" id="c3-labels"></div>

      <div class="c3-loader" id="c3-loader">
        ${Icon('chess-king', { size: 34, color: '#fbbf24' })}
        <div style="font-size:14px;font-weight:600;">Building the campus...</div>
        <div class="c3-loader-bar"><div class="c3-loader-fill"></div></div>
      </div>

      <div class="c3-hud-deck">
        <div class="c3-cockpit">
          <div class="c3-top-bar">
            <div class="c3-bar-left">
              <div class="c3-search-wrap">
                <span class="c3-search-icon">${Icon('search', { size: 14 })}</span>
                <input id="c3-search" class="c3-search" placeholder="Search student, FIDE ID, branch..." autocomplete="off"/>
              </div>
              <div id="c3-results" class="c3-results" style="display:none"></div>
            </div>

            <div class="c3-kpis-inline" id="c3-kpis-inline"></div>

            <div class="c3-bar-left" style="flex-wrap:wrap;">
              <div class="c3-seg" id="c3-views" role="tablist" aria-label="Camera views">
                <button class="c3-btn active" data-v="campus">${Icon('compass', { size: 13 })}<span>Campus</span></button>
                <button class="c3-btn" data-v="students">${Icon('users', { size: 13 })}<span>Student Rows</span></button>
                <button class="c3-btn" data-v="branches">${Icon('building', { size: 13 })}<span>Branch Interiors</span></button>
                <button class="c3-btn" data-v="top">${Icon('map', { size: 13 })}<span>Top View</span></button>
              </div>

              <div class="c3-seg" id="c3-time" role="tablist" aria-label="Time of day">
                <button class="c3-btn" data-t="sunset">${Icon('sunset', { size: 13 })}<span>Sunset</span></button>
                <button class="c3-btn active" data-t="day">${Icon('sun', { size: 13 })}<span>Day</span></button>
                <button class="c3-btn" data-t="night">${Icon('moon', { size: 13 })}<span>Night</span></button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="c3-bottom-left">
        <div class="c3-minimap" id="c3-minimap">
          <div class="c3-minimap-title">${Icon('map', { size: 11 })}<span>Campus Map</span></div>
          <svg id="c3-minimap-svg" viewBox="-100 -85 200 170" width="100%" height="80">
            <rect x="-100" y="-85" width="200" height="170" rx="8" fill="rgba(255,255,255,0.03)"/>
            <rect x="-18" y="-18" width="36" height="36" rx="4" fill="rgba(203,213,225,0.18)" stroke="rgba(255,255,255,0.2)"/>
            <rect x="-18" y="-68" width="36" height="20" rx="3" fill="rgba(245,158,11,0.35)" stroke="#f59e0b"/>
            <rect x="-71" y="-8" width="34" height="36" rx="3" fill="rgba(56,189,248,0.28)" stroke="#38bdf8"/>
            <g id="c3-mm-branches"></g>
            <circle id="c3-mm-cam" cx="0" cy="40" r="4.5" fill="#fbbf24" stroke="#0f172a" stroke-width="1.5"/>
          </svg>
        </div>
        <div class="c3-legend">
          <span class="c3-legend-item"><i class="c3-dot" style="background:#f59e0b"></i>HQ</span>
          <span class="c3-legend-item"><i class="c3-dot" style="background:#38bdf8"></i>Training Hall</span>
          <span class="c3-legend-item"><i class="c3-dot" style="background:#10b981"></i>Branches</span>
          <span class="c3-legend-item" style="color:#94a3b8;">Click building or student to inspect</span>
        </div>
      </div>

      <div class="c3-bottom-right">
        <button class="c3-icon-btn" id="c3-zoom-in" title="Zoom In">${Icon('zoom-in', { size: 15 })}</button>
        <button class="c3-icon-btn" id="c3-zoom-out" title="Zoom Out">${Icon('zoom-out', { size: 15 })}</button>
        <button class="c3-icon-btn" id="c3-reset-cam" title="Reset Camera">${Icon('refresh', { size: 15 })}</button>
        <button class="c3-icon-btn" id="c3-quality-btn" title="Toggle Graphics Quality">${Icon('layers', { size: 15 })}</button>
        <button class="c3-icon-btn" id="c3-fullscreen" title="Fullscreen">${Icon('maximize', { size: 15 })}</button>
      </div>

      <aside class="c3-drawer" id="c3-drawer" aria-hidden="true">
        <div class="c3-drawer-head">
          <div>
            <div id="c3-dr-kicker" style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.06em;color:#60a5fa;font-weight:600;"></div>
            <h3 id="c3-dr-title" style="margin:2px 0 0;font-size:15px;font-weight:600;color:#fff;"></h3>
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
  let lastLabelsKey = '';
  const wrapEl = $('c3-wrap');
  const labelsEl = $('c3-labels');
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
      <div style="font-size:14px;font-weight:600;">3D Campus View Unavailable</div>
      <div style="font-size:12px;color:#e2e8f0;max-width:340px;text-align:center;">WebGL is disabled or unsupported in this browser. Enable hardware acceleration to explore the 3D Academy Campus.</div>
    `;
  }

  function renderTop() {
    if (!data) return;
    const k = data.kpis || {};
    const chips = [
      { icon: 'users', label: 'Students', val: k.totalStudents || 0, color: '#38bdf8' },
      { icon: 'building', label: 'Branches', val: k.totalBranches || 0, color: '#34d399' },
      { icon: 'award', label: 'Coaches', val: k.totalCoaches || 0, color: '#c084fc' },
      { icon: 'trophy', label: 'Tournaments', val: k.totalTournaments || 0, color: '#fbbf24' },
      { icon: 'calendar-check', label: 'Avg Att', val: `${k.avgAttendance ?? 100}%`, color: '#4ade80' }
    ];
    $('c3-kpis-inline').innerHTML = chips.map((c) => `
      <div class="c3-kpi-chip">
        ${Icon(c.icon, { size: 13, color: c.color })}
        <span>${c.label}</span>
        <b>${c.val}</b>
      </div>
    `).join('');

    // Update mini-map branches
    const mmBranches = $('c3-mm-branches');
    if (mmBranches) {
      const slots = [
        { x: 52, z: -22 },
        { x: 54, z: 18 },
        { x: 0, z: 58 },
        { x: 52, z: 56 },
        { x: -52, z: -38 }
      ];
      mmBranches.innerHTML = (data.branches || []).map((br, i) => {
        const s = slots[i] || { x: 54, z: 56 };
        return `<rect x="${s.x - 14}" y="${s.z - 9}" width="28" height="18" rx="3" fill="rgba(16,185,129,0.32)" stroke="${esc(br.themeColor || '#10b981')}"/>`;
      }).join('');
    }
  }

  function openBranchDrawer(br) {
    if (!br) return;
    $('c3-dr-kicker').textContent = 'Academy Branch';
    $('c3-dr-title').textContent = br.name;
    const students = br.students || [];
    $('c3-dr-body').innerHTML = `
      <div class="c3-stat-grid">
        <div class="c3-stat-box"><small>Head Coach</small><b>${esc(br.headCoachName)}</b></div>
        <div class="c3-stat-box"><small>Avg Attendance</small><b>${br.avgAttendancePct}%</b></div>
        <div class="c3-stat-box"><small>Students</small><b>${students.length} / ${br.capacity}</b></div>
        <div class="c3-stat-box"><small>Chess Tables</small><b>${br.tablePairs || 4} Boards</b></div>
      </div>
      <div style="font-size:11.5px;font-weight:600;color:#94a3b8;margin-top:4px;">Enrolled Students (${students.length})</div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${students.length ? students.map((s) => `
          <div class="c3-stu-row" data-stu-id="${esc(s.id)}">
            <div>
              <div style="font-weight:600;color:#f8fafc;">${esc(s.name)}</div>
              <div style="font-size:11px;color:#94a3b8;">${esc(s.studentNo)} • FIDE ${esc(s.fideId)}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-weight:600;color:#38bdf8;">${s.rating} ELO</div>
              <div style="font-size:11px;color:#4ade80;">${s.attendancePct}% Att</div>
            </div>
          </div>
        `).join('') : '<div style="color:#94a3b8;font-size:12px;">No students assigned yet.</div>'}
      </div>
    `;
    $('c3-dr-foot').innerHTML = `
      <div style="display:flex;gap:8px;width:100%;">
        <button class="c3-primary-btn" id="c3-enter-portal-btn" style="flex:1;background:linear-gradient(135deg,#0ea5e9,#2563eb);">${Icon('log-in', { size: 14 })}<span>Enter Portal</span></button>
        <button class="c3-primary-btn" id="c3-open-branch-page" style="flex:1;">${Icon('arrow-up-right', { size: 14 })}<span>Attendance</span></button>
      </div>
    `;
    $('c3-enter-portal-btn').onclick = () => api.onEnterBranchPortal && api.onEnterBranchPortal(br);
    $('c3-open-branch-page').onclick = () => api.onOpenBranchPage && api.onOpenBranchPage(br);
    $('c3-dr-body').querySelectorAll('.c3-stu-row[data-stu-id]').forEach((row) => {
      row.onclick = () => {
        const st = (data?.students || []).find((x) => x.id === row.dataset.stuId);
        if (st) openStudentDrawer(st);
      };
    });
    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
  }

  function openStudentDrawer(s) {
    if (!s) return;
    $('c3-dr-kicker').textContent = `Student • ${esc(s.studentNo)}`;
    $('c3-dr-title').textContent = s.name;
    $('c3-dr-body').innerHTML = `
      <div class="c3-stat-grid">
        <div class="c3-stat-box"><small>FIDE Rating</small><b style="color:#38bdf8">${s.rating} ELO</b></div>
        <div class="c3-stat-box"><small>Attendance</small><b style="color:#4ade80">${s.attendancePct}%</b></div>
        <div class="c3-stat-box"><small>FIDE ID</small><b>${esc(s.fideId || 'Pending')}</b></div>
        <div class="c3-stat-box"><small>Tournaments</small><b>${s.tournamentsPlayedCount} (${s.tournamentPoints} pts)</b></div>
      </div>
      <div class="c3-stat-box"><small>Branch &amp; Coach</small><b>${esc(s.branchName)}</b><div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">Coach: ${esc(s.coachName)} • ${esc(s.batch)}</div></div>
      <div class="c3-stat-box"><small>Parent &amp; Fee Status</small><b>${esc(s.feeStatus)}</b><div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">WhatsApp: ${esc(s.whatsappPhone || 'Not set')}</div></div>
    `;
    $('c3-dr-foot').innerHTML = `
      <button class="c3-primary-btn" id="c3-open-stu-page">${Icon('user', { size: 14 })}<span>Open Student Profile</span></button>
    `;
    $('c3-open-stu-page').onclick = () => api.onOpenStudentPage && api.onOpenStudentPage(s);
    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
  }

  $('c3-dr-close').onclick = () => {
    drawerEl.classList.remove('open');
    drawerEl.setAttribute('aria-hidden', 'true');
  };

  function showTip(info, x, y) {
    if (!info) { tip.style.display = 'none'; return; }
    let html = '';
    if (info.type === 'student' && info.student) {
      const s = info.student;
      html = `
        <h4>${esc(s.name)}</h4>
        <div>${esc(s.studentNo)} • FIDE ${esc(s.fideId)}</div>
        <div>Rating: <b style="color:#38bdf8">${s.rating} ELO</b> • Att: <b style="color:#4ade80">${s.attendancePct}%</b></div>
        <div style="color:#94a3b8;">Click to inspect Student Profile</div>
      `;
    } else if (info.type === 'portal' && info.branch) {
      const b = info.branch;
      html = `
        <h4>Enter ${esc(b.name)}</h4>
        <div>Entrance Portal • Coach: <b>${esc(b.headCoachName)}</b></div>
        <div>Students: <b>${b.students?.length || 0}</b> • Avg Att: <b>${b.avgAttendancePct}%</b></div>
        <div style="color:#38bdf8;">Click portal to enter branch</div>
      `;
    } else if (info.type === 'branch' && info.branch) {
      const b = info.branch;
      html = `
        <h4>${esc(b.name)}</h4>
        <div>Coach: <b>${esc(b.headCoachName)}</b></div>
        <div>Students: <b>${b.students?.length || 0}</b> • Avg Att: <b>${b.avgAttendancePct}%</b></div>
        <div style="color:#60a5fa;">Click building to view details</div>
      `;
    }
    if (!html) { tip.style.display = 'none'; return; }
    tip.innerHTML = html;
    tip.style.display = 'block';
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    tip.style.left = Math.min(window.innerWidth - w - 10, x + 14) + 'px';
    tip.style.top = Math.min(window.innerHeight - h - 10, y + 14) + 'px';
  }

  function updateLabels(anchors, camPos) {
    // Update mini-map camera indicator
    const mmCam = $('c3-mm-cam');
    if (mmCam && camPos) {
      mmCam.setAttribute('cx', Math.max(-92, Math.min(92, camPos.x)));
      mmCam.setAttribute('cy', Math.max(-78, Math.min(78, camPos.z)));
    }

    const key = anchors.map((a) => `${a.id}:${Math.round(a.x)}:${Math.round(a.y)}`).join('|');
    if (key === lastLabelsKey) return;
    lastLabelsKey = key;

    labelsEl.innerHTML = anchors.map((a) => {
      const scale = Math.max(0.76, Math.min(1.05, 55 / Math.max(25, a.dist)));
      const opacity = a.kind === 'student'
        ? Math.max(0.25, Math.min(1, (44 - a.dist) / 18))
        : Math.max(0.45, Math.min(1, (195 - a.dist) / 60));
      const iconName = a.kind === 'hq' ? 'chess-king' : a.kind === 'branch' ? 'building' : a.kind === 'zone' ? 'users' : 'user';
      return `
        <div class="c3-billboard ${a.kind}" data-anchor-id="${esc(a.id)}"
          style="left:${a.x.toFixed(1)}px;top:${a.y.toFixed(1)}px;opacity:${opacity.toFixed(2)};transform:translate(-50%,-100%) scale(${scale.toFixed(2)});${a.accent ? `border-left:3px solid ${esc(a.accent)};` : ''}">
          ${Icon(iconName, { size: 12, color: a.accent || '#60a5fa' })}
          <span style="font-weight:600;">${esc(a.title)}</span>
          ${a.kind !== 'student' ? `<span class="c3-bb-sub">${esc(a.sub)}</span>` : `<span class="c3-bb-sub">${esc(a.sub)}</span>`}
        </div>
      `;
    }).join('');

    labelsEl.querySelectorAll('.c3-billboard').forEach((el) => {
      el.onclick = () => {
        const anchor = anchors.find((x) => x.id === el.dataset.anchorId);
        if (!anchor) return;
        if (anchor.kind === 'branch' && anchor.branch) {
          api.onSearchBranch && api.onSearchBranch(anchor.branch.id);
          openBranchDrawer(anchor.branch);
        } else if (anchor.kind === 'student' && anchor.student) {
          api.onSearchStudent && api.onSearchStudent(anchor.student.id);
          openStudentDrawer(anchor.student);
        } else if (anchor.kind === 'zone') {
          api.onView && api.onView('students');
        } else if (anchor.kind === 'hq') {
          api.onView && api.onView('campus');
        }
      };
    });
  }

  // Search box
  const searchInput = $('c3-search');
  const resultsEl = $('c3-results');
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q || !data) { resultsEl.style.display = 'none'; return; }
    const stuMatches = (data.students || []).filter((s) =>
      s.name.toLowerCase().includes(q) || s.studentNo.toLowerCase().includes(q) || s.fideId.toLowerCase().includes(q)
    ).slice(0, 6);
    const brMatches = (data.branches || []).filter((b) => b.name.toLowerCase().includes(q)).slice(0, 4);

    if (!stuMatches.length && !brMatches.length) {
      resultsEl.innerHTML = `<div class="c3-res" style="color:#94a3b8;">No matching students or branches</div>`;
      resultsEl.style.display = 'block';
      return;
    }

    resultsEl.innerHTML = [
      ...stuMatches.map((s) => `<div class="c3-res" data-kind="student" data-id="${esc(s.id)}"><span><b>${esc(s.name)}</b> <small style="color:#94a3b8;">(${esc(s.studentNo)})</small></span><small style="color:#38bdf8;">${s.rating} ELO</small></div>`),
      ...brMatches.map((b) => `<div class="c3-res" data-kind="branch" data-id="${esc(b.id)}"><span><b>${esc(b.name)}</b></span><small style="color:#4ade80;">${b.students?.length || 0} students</small></div>`)
    ].join('');
    resultsEl.style.display = 'block';

    resultsEl.querySelectorAll('.c3-res[data-id]').forEach((el) => {
      el.addEventListener('click', () => {
        resultsEl.style.display = 'none';
        searchInput.value = '';
        if (el.dataset.kind === 'student') {
          api.onSearchStudent && api.onSearchStudent(el.dataset.id);
          const st = (data.students || []).find((x) => x.id === el.dataset.id);
          if (st) openStudentDrawer(st);
        } else if (el.dataset.kind === 'branch') {
          api.onSearchBranch && api.onSearchBranch(el.dataset.id);
          const br = (data.branches || []).find((x) => x.id === el.dataset.id);
          if (br) openBranchDrawer(br);
        }
      });
    });
  });

  // View Switcher
  $('c3-views').querySelectorAll('.c3-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('c3-views').querySelectorAll('.c3-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      api.onView && api.onView(btn.dataset.v);
    });
  });

  // Time of Day Switcher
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
    $('c3-views').querySelectorAll('.c3-btn').forEach((b) => b.classList.toggle('active', b.dataset.v === 'campus'));
    api.onView && api.onView('campus');
  };
  $('c3-quality-btn').onclick = () => api.onToggleQuality && api.onToggleQuality();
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
      renderTop();
    },
    hover: showTip,
    updateLabels,
    openBranchDrawer,
    openStudentDrawer,
    hideLoader,
    showWebGLFallback,
    destroy() {
      if (tip.parentNode) tip.parentNode.removeChild(tip);
    }
  };
}
