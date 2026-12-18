// ==========================================================================
// NINTAVUR CHESS UNION — COACH LUXURY CARDS, 360° PROFILE & GLOWING ATTENDANCE
// ==========================================================================
import { escapeHtml } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';
import { computeCoachStats, coachMatchesRecord, renderStarRatingHtml } from '../utils/coachAnalyzer.js';
import { renderInternationalFlagsBadgeHtml } from '../utils/internationalFlags.js';

export const COACH_SECTION_STYLES = `
  .ncu-coa-lux-card {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(150px, 1.05fr);
    gap: 12px;
    padding: 18px;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    box-sizing: border-box;
    border-radius: var(--radius-card, 24px);
    background: var(--surface, #e6e7ea);
    border: 1px solid var(--border, #d0d2d7);
    color: var(--text-primary, #0e0e10);
    cursor: pointer;
    overflow: hidden;
    transition: border-color 160ms ease, background 160ms ease;
  }
  .ncu-coa-lux-card::before {
    display: none;
  }
  .ncu-coa-lux-card:hover {
    border-color: var(--text-secondary, #4f515a);
    background: var(--surface-raised, #f2f3f5);
  }
  .ncu-coa-lux-left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
  }
  .ncu-coa-lux-brand {
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary, #4f515a);
  }
  .ncu-coa-lux-name {
    margin: 2px 0 0;
    font-size: 20px;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.02em;
    color: var(--text-primary, #0e0e10);
    word-break: break-word;
  }
  .ncu-coa-lux-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary, #4f515a);
    margin-top: 4px;
  }
  .ncu-coa-lux-star {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--warning, #8a5a00);
    font-weight: 600;
  }
  .ncu-coa-lux-details-lbl {
    display: inline-block;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary, #0e0e10);
    border-bottom: 1px solid var(--border, #d0d2d7);
    padding-bottom: 1px;
    margin-top: 2px;
  }
  .ncu-coa-lux-lines {
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 13px;
    color: var(--text-secondary, #4f515a);
    margin-top: 6px;
  }
  .ncu-coa-lux-line {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .ncu-coa-lux-line span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ncu-coa-lux-chips {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    margin-top: 6px;
  }
  .ncu-coa-lux-chip {
    background: var(--surface-raised, rgba(255, 255, 255, 0.08));
    border: none;
    border-radius: 12px;
    padding: 6px 6px;
    text-align: center;
  }
  .ncu-coa-lux-chip b {
    display: block;
    font-size: 13.5px;
    font-weight: 700;
    color: var(--text-primary, #ffffff);
  }
  .ncu-coa-lux-chip small {
    display: block;
    font-size: 11px;
    color: var(--text-secondary, #a6b0c0);
    text-transform: uppercase;
  }
  .ncu-coa-lux-right {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: stretch;
  }
  .ncu-coa-lux-actions {
    display: flex;
    justify-content: flex-end;
    gap: 5px;
  }
  .ncu-coa-lux-photo {
    flex: 1;
    min-height: 220px;
    border-radius: 16px;
    border: none;
    background: var(--surface-raised, #151922);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: var(--text-secondary, #94a3b8);
  }
  .ncu-coa-lux-photo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .ncu-coa-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
    gap: 14px;
  }
  /* 3 Glowing Highlighted Coach Attendance Controls */
  .ncu-glow-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }
  .ncu-glow-box {
    border-radius: 12px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    transition: box-shadow 0.2s ease, transform 0.15s ease;
  }
  .ncu-glow-date {
    background: rgba(56, 189, 248, 0.10);
    border: 1.5px solid #38bdf8;
    box-shadow: 0 0 18px rgba(56, 189, 248, 0.28), inset 0 0 10px rgba(56, 189, 248, 0.08);
  }
  .ncu-glow-date .ncu-glow-lbl { color: #0284c7; }
  html[data-theme="dark"] .ncu-glow-date .ncu-glow-lbl { color: #7dd3fc; }
  .ncu-glow-time {
    background: rgba(16, 185, 129, 0.10);
    border: 1.5px solid #10b981;
    box-shadow: 0 0 18px rgba(16, 185, 129, 0.28), inset 0 0 10px rgba(16, 185, 129, 0.08);
  }
  .ncu-glow-time .ncu-glow-lbl { color: #059669; }
  html[data-theme="dark"] .ncu-glow-time .ncu-glow-lbl { color: #6ee7b7; }
  .ncu-glow-teaches {
    background: rgba(245, 158, 11, 0.11);
    border: 1.5px solid #f59e0b;
    box-shadow: 0 0 18px rgba(245, 158, 11, 0.28), inset 0 0 10px rgba(245, 158, 11, 0.08);
  }
  .ncu-glow-teaches .ncu-glow-lbl { color: #b45309; }
  html[data-theme="dark"] .ncu-glow-teaches .ncu-glow-lbl { color: #fcd34d; }
  .ncu-glow-lbl {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .ncu-glow-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 9px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 800;
    white-space: nowrap;
  }
  .ncu-pill-date {
    background: rgba(56, 189, 248, 0.16);
    color: #0284c7;
    border: 1px solid rgba(56, 189, 248, 0.55);
    box-shadow: 0 0 10px rgba(56, 189, 248, 0.28);
  }
  html[data-theme="dark"] .ncu-pill-date { color: #7dd3fc; }
  .ncu-pill-time {
    background: rgba(16, 185, 129, 0.16);
    color: #059669;
    border: 1px solid rgba(16, 185, 129, 0.55);
    box-shadow: 0 0 10px rgba(16, 185, 129, 0.28);
  }
  html[data-theme="dark"] .ncu-pill-time { color: #6ee7b7; }
  .ncu-pill-teaches {
    background: rgba(245, 158, 11, 0.18);
    color: #b45309;
    border: 1px solid rgba(245, 158, 11, 0.55);
    box-shadow: 0 0 10px rgba(245, 158, 11, 0.28);
    max-width: 240px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  html[data-theme="dark"] .ncu-pill-teaches { color: #fcd34d; }
  .ncu-coa-prof-hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) 210px;
    gap: 20px;
    padding: 22px 24px 22px 28px;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    box-sizing: border-box;
    border-radius: var(--radius-card, 24px);
    background: var(--surface, #e6e7ea);
    border: 1px solid var(--border, #d0d2d7);
    color: var(--text-primary, #0e0e10);
    overflow: hidden;
  }
  .ncu-coa-prof-hero::before {
    display: none;
  }
  @media (max-width: 768px) {
    .ncu-coa-grid { grid-template-columns: 1fr !important; }
    .ncu-coa-lux-card {
      grid-template-columns: minmax(0, 1.35fr) 100px !important;
      padding: 12px 12px 12px 16px !important;
      gap: 10px !important;
    }
    .ncu-coa-lux-name { font-size: 16px !important; }
    .ncu-coa-lux-photo { min-height: 126px !important; }
    .ncu-glow-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      gap: 8px !important;
    }
    .ncu-glow-grid .ncu-glow-teaches {
      grid-column: 1 / -1 !important;
    }
    .ncu-glow-box {
      padding: 8px 9px !important;
      min-width: 0 !important;
    }
    .ncu-glow-box input {
      min-width: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
      font-size: 11px !important;
      padding: 4px 6px !important;
    }
    .ncu-coa-prof-hero {
      grid-template-columns: minmax(0, 1.45fr) 104px !important;
      gap: 10px !important;
      padding: 12px 12px 12px 16px !important;
      align-items: start !important;
    }
    .ncu-coa-prof-hero h2 {
      font-size: 18px !important;
      margin-top: 3px !important;
    }
    .ncu-coa-prof-hero .ncu-coa-lux-brand {
      font-size: 9px !important;
      letter-spacing: 0.08em !important;
      line-height: 1.25 !important;
    }
    .ncu-coa-prof-hero .ncu-coa-lux-meta {
      font-size: 10.5px !important;
      gap: 6px !important;
      margin-top: 5px !important;
    }
    .ncu-coa-prof-hero-fields {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      gap: 7px 8px !important;
      padding-top: 8px !important;
      font-size: 10.5px !important;
    }
    .ncu-coa-prof-hero-photo {
      height: 150px !important;
      min-height: 150px !important;
      width: 104px !important;
      max-width: 104px !important;
    }
  }
`;

function getCoachInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || 'C') + (parts[1]?.[0] || '')).toUpperCase();
}

function calcDurationLabel(fromStr = '', toStr = '') {
  const m1 = /^(\d{1,2}):(\d{2})$/.exec(String(fromStr || '').trim());
  const m2 = /^(\d{1,2}):(\d{2})$/.exec(String(toStr || '').trim());
  if (!m1 || !m2) return '';
  const mins = (Number(m2[1]) * 60 + Number(m2[2])) - (Number(m1[1]) * 60 + Number(m1[2]));
  if (mins <= 0) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

function formatSchedDayLabel(dateStr = '') {
  const d = new Date(`${String(dateStr).slice(0, 10)}T12:00:00`);
  if (isNaN(d.getTime())) return String(dateStr || '');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' });
}

function renderCoachAttendanceBarChartHtml({ title = 'Coach Attendance Chart', subtitle = '', items = [], summaryPill = '' }) {
  if (!Array.isArray(items) || items.length === 0) {
    return `
      <div class="ds-card" style="padding:14px 16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <div>
            <h4 style="margin:0;font-size:14px;font-weight:800;color:var(--ds-text);">${escapeHtml(title)}</h4>
            ${subtitle ? `<div class="ds-caption">${escapeHtml(subtitle)}</div>` : ''}
          </div>
          ${summaryPill ? `<span class="ds-badge neutral ds-num">${escapeHtml(summaryPill)}</span>` : ''}
        </div>
        <div style="padding:14px;border-radius:10px;background:var(--ds-surface-2);border:1px dashed var(--ds-border);font-size:12px;color:var(--ds-text-muted);text-align:center;">
          No scheduled or logged coach sessions available to chart yet.
        </div>
      </div>
    `;
  }

  return `
    <div class="ds-card" style="padding:15px 17px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="ds-icon-chip primary" style="width:28px;height:28px;border-radius:8px;">${Icon('bar-chart', { size: 14 })}</span>
          <div>
            <h4 style="margin:0;font-size:14.5px;font-weight:800;color:var(--ds-text);">${escapeHtml(title)}</h4>
            ${subtitle ? `<div class="ds-caption" style="font-size:11px;">${escapeHtml(subtitle)}</div>` : ''}
          </div>
        </div>
        ${summaryPill ? `<span class="ds-badge primary ds-num" style="font-size:11px;">${escapeHtml(summaryPill)}</span>` : ''}
      </div>

      <div style="position:relative;padding:12px 6px 4px 32px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
        <div style="position:relative;height:132px;border-bottom:1px solid var(--ds-border);">
          ${[100, 75, 50, 25].map(tick => `
            <div style="position:absolute;left:0;right:0;bottom:${tick}%;border-top:1px dashed var(--ds-border);pointer-events:none;">
              <span class="ds-num" style="position:absolute;left:-30px;top:-7px;font-size:9.5px;color:var(--ds-text-muted);width:26px;text-align:right;">${tick}%</span>
            </div>
          `).join('')}
          <div style="position:relative;z-index:1;height:100%;display:flex;align-items:flex-end;justify-content:space-around;gap:8px;padding:0 6px;overflow-x:auto;">
            ${items.map(it => {
              const pct = Math.max(0, Math.min(100, Math.round(Number(it.pct) || 0)));
              const barH = Math.max(4, Math.round((pct / 100) * 108));
              const col = pct >= 80 ? 'linear-gradient(180deg,#10b981 0%,#059669 100%)' : pct >= 50 ? 'linear-gradient(180deg,#f59e0b 0%,#d97706 100%)' : 'linear-gradient(180deg,#f87171 0%,#ef4444 100%)';
              const txtCol = pct >= 80 ? '#059669' : pct >= 50 ? '#d97706' : '#dc2626';
              return `
                <div style="flex:1 1 0;min-width:44px;max-width:96px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;" title="${escapeHtml(it.label)}: ${pct}% (${escapeHtml(it.sub || '')})">
                  <span class="ds-num" style="font-size:10px;font-weight:800;color:${txtCol};margin-bottom:3px;line-height:1;">${pct}%</span>
                  <div style="width:24px;height:${barH}px;border-radius:6px 6px 2px 2px;background:${col};box-shadow:0 3px 8px rgba(2,6,23,0.16);transition:height 0.2s ease;"></div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
        <div style="display:flex;justify-content:space-around;gap:8px;padding:6px 6px 2px;overflow-x:auto;">
          ${items.map(it => `
            <div style="flex:1 1 0;min-width:44px;max-width:96px;text-align:center;">
              <div style="font-size:10.5px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(it.label)}">${escapeHtml(it.label)}</div>
              ${it.sub ? `<div class="ds-caption ds-num" style="font-size:9.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(it.sub)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

function getCoachScheduledOptions(coach, branch, classSchedules = [], coachLogs = [], branches = []) {
  const all = (Array.isArray(classSchedules) ? classSchedules : []).filter(s => s && s.date);
  const cid = String(coach?.id || '');
  const branchIdSet = new Set();
  if (branch?.id) branchIdSet.add(String(branch.id));
  if (coach?.branchId) branchIdSet.add(String(coach.branchId));
  if (Array.isArray(coach?.branchIds)) coach.branchIds.forEach(id => { if (id) branchIdSet.add(String(id)); });
  (Array.isArray(branches) ? branches : []).forEach(b => {
    if (!b) return;
    if (String(b.headCoachId || '') === cid || (Array.isArray(b.coachIds) && b.coachIds.map(String).includes(cid))) {
      branchIdSet.add(String(b.id));
    }
  });
  const myLogSchedIds = new Set();
  const myMatchedLogs = (Array.isArray(coachLogs) ? coachLogs : []).filter(l => coachMatchesRecord(l, coach));
  myMatchedLogs.forEach(l => {
    if (l.branchId) branchIdSet.add(String(l.branchId));
    if (l.scheduleId) myLogSchedIds.add(String(l.scheduleId));
  });

  let filtered = all;
  if (coach) {
    const matched = all.filter(s =>
      (s.coachId && String(s.coachId) === cid) ||
      (s.id && myLogSchedIds.has(String(s.id))) ||
      (s.branchId && branchIdSet.has(String(s.branchId)))
    );
    if (matched.length > 0) filtered = matched;
  } else if (branch?.id) {
    const branchMatched = all.filter(s => s.branchId === branch.id);
    if (branchMatched.length > 0) filtered = branchMatched;
  }
  const sorted = [...filtered].sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || '')) ||
    String(b.startTime || '').localeCompare(String(a.startTime || ''))
  );
  return sorted.map(sched => {
    const matchedLog = coach
      ? myMatchedLogs.find(l =>
          (l.scheduleId && String(l.scheduleId) === String(sched.id)) ||
          (String(l.date || '').slice(0, 10) === String(sched.date || '').slice(0, 10) && (!sched.branchId || !l.branchId || String(l.branchId) === String(sched.branchId)))
        )
      : null;
    const isMarked = Boolean(matchedLog);
    const timeFrom = matchedLog?.timeFrom || sched.startTime || '16:00';
    const timeTo = matchedLog?.timeTo || sched.endTime || '18:00';
    const teaches = matchedLog?.teaches || sched.groupName || coach?.specialization || 'Chess Coaching';
    const status = matchedLog?.status || 'Present';
    const markTag = isMarked ? `● MARKED (${status})` : '● NOT MARKED';
    const dayLbl = formatSchedDayLabel(sched.date);
    const text = `${markTag} · ${dayLbl} · ${sched.groupName || 'Class'} (${sched.startTime || '16:00'}–${sched.endTime || '18:00'})`;
    return {
      sched,
      matchedLog,
      isMarked,
      timeFrom,
      timeTo,
      teaches,
      status,
      text
    };
  });
}

export function renderCoachLuxuryCardHtml(c, branches, students, coachLogs = [], options = {}) {
  const canEditCoaches = options.canEditCoaches !== false;
  const canRateCoaches = Boolean(options.canRateCoaches);
  const rankNum = options.rank || null;
  const stats = computeCoachStats(c, coachLogs, options.attendanceSessions || []);
  const cStudents = students.filter(s => s.coachId === c.id);
  const estPay = Number(c.baseSalary ?? 1000);
  const payLabel = estPay >= 1000 ? `${Math.round((estPay / 1000) * 10) / 10}k` : `${estPay}`;
  const assignedBranch = branches.find(b => b.id === c.branchId);
  const branchLabel = assignedBranch?.name || c.branchName || 'Nintavur Chess Union HQ';
  const postLabel = c.post || 'FIDE Coach';
  const floorNum = Number(c.towerFloor) >= 1 && Number(c.towerFloor) <= 5 ? Number(c.towerFloor) : 2;
  const ratingVal = Number(c.fideRating) > 0 ? Number(c.fideRating) : 0;
  const yearVal = String(c.createdAt || new Date().toISOString()).slice(0, 4) || String(new Date().getFullYear());
  const presentDays = stats.presentDays;

  return `
    <div class="ncu-coa-lux-card coa-card-clickable" data-id="${escapeHtml(c.id)}" data-branch-id="${escapeHtml(c.branchId || '')}" title="Click to open ${escapeHtml(c.name)}'s Profile & Coach Attendance">
      <div class="ncu-coa-lux-left">
        <div>
          <div class="ncu-coa-lux-brand" style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
            <span>Nintavur Chess Union · Floor ${floorNum}</span>
            ${rankNum ? `<span style="padding:2px 8px;border-radius:9999px;background:var(--action-bg);color:var(--action-text);font-size:11px;font-weight:700;">#${rankNum}</span>` : ''}
          </div>
          <h4 class="ncu-coa-lux-name">${escapeHtml(c.name)}</h4>
          <div class="ncu-coa-lux-meta">
            <span>${escapeHtml(postLabel.toUpperCase())}</span>
            <span>${escapeHtml(yearVal)}</span>
            ${ratingVal > 0 ? `<span class="ncu-coa-lux-star">FIDE ${ratingVal}</span>` : ''}
          </div>
          <div style="margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;" onclick="event.stopPropagation()">
            ${renderStarRatingHtml(stats.adminRatingStars, { interactive: canRateCoaches, coachId: c.id, size: 13 })}
            ${renderInternationalFlagsBadgeHtml(c.internationalCountries, { compact: true, maxVisible: 5 })}
          </div>
          <div class="ncu-coa-lux-details-lbl">Details</div>
          <div class="ncu-coa-lux-lines">
            <div class="ncu-coa-lux-line">${Icon('building', { size: 11 })}<span>${escapeHtml(branchLabel)}</span></div>
            <div class="ncu-coa-lux-line">${Icon('award', { size: 11 })}<span>${escapeHtml(c.specialization || 'Chess Coaching & Strategy')}</span></div>
            ${c.phone ? `<div class="ncu-coa-lux-line">${Icon('phone', { size: 11 })}<span>${escapeHtml(c.phone)}</span></div>` : ''}
            ${c.fideTitle && c.fideTitle !== 'None / Executive Official' ? `<div class="ncu-coa-lux-line">${Icon('trophy', { size: 11 })}<span>${escapeHtml(c.fideTitle)}${c.fideId ? ' · #' + escapeHtml(c.fideId) : ''}</span></div>` : ''}
          </div>
        </div>

        <div class="ncu-coa-lux-chips ds-num">
          <div class="ncu-coa-lux-chip"><b>${cStudents.length}</b><small>Students</small></div>
          <div class="ncu-coa-lux-chip"><b>${presentDays}d</b><small>Classes</small></div>
          <div class="ncu-coa-lux-chip"><b>${stats.totalScore}</b><small>${payLabel} · Pts</small></div>
        </div>
      </div>

      <div class="ncu-coa-lux-right">
        <div class="ncu-coa-lux-actions" onclick="event.stopPropagation()">
          <button type="button" class="NCU-br-icon-btn coa-wa-btn" data-phone="${escapeHtml(c.whatsapp || c.phone || '')}" data-name="${escapeHtml(c.name)}" title="WhatsApp" aria-label="WhatsApp">${Icon('message-circle', { size: 12 })}</button>
          ${canEditCoaches ? `
            <button type="button" class="NCU-br-icon-btn coa-edit-btn" data-id="${escapeHtml(c.id)}" title="Edit profile &amp; photo" aria-label="Edit">${Icon('edit', { size: 12 })}</button>
            <button type="button" class="NCU-br-icon-btn NCU-br-icon-del coa-del-btn" data-id="${escapeHtml(c.id)}" title="Delete" aria-label="Delete">${Icon('trash', { size: 12 })}</button>
          ` : ''}
        </div>
        <div class="ncu-coa-lux-photo">
          ${c.photoUrl
            ? `<img src="${escapeHtml(c.photoUrl)}" alt="${escapeHtml(c.name)}" />`
            : `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px;text-align:center;">
                 <div style="width:48px;height:48px;border-radius:999px;background:rgba(212,175,99,0.18);border:1px solid rgba(212,175,99,0.5);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:900;color:#e2c179;">${escapeHtml(getCoachInitials(c.name))}</div>
                 <span style="font-size:9.5px;font-weight:700;color:#94a3b8;letter-spacing:0.04em;">ADD PHOTO</span>
               </div>`
          }
        </div>
      </div>
    </div>
  `;
}

export function renderCoachProfileViewHtml(coach, branches, students, coachLogs = [], selectedDate = '', classSchedules = [], selectedScheduleId = '', options = {}) {
  const canEditCoaches = options.canEditCoaches !== false;
  const canViewAs = options.canViewAs !== false;
  const assignedBranch = branches.find(b => b.id === coach.branchId);
  const branchLabel = assignedBranch?.name || coach.branchName || 'Nintavur Chess Union HQ';
  const floorNum = Number(coach.towerFloor) >= 1 && Number(coach.towerFloor) <= 5 ? Number(coach.towerFloor) : 2;
  const postLabel = coach.post || 'FIDE Coach';
  const cStudents = students.filter(s => s.coachId === coach.id);
  const estPay = Number(coach.baseSalary ?? 1000);
  const yearVal = String(coach.createdAt || new Date().toISOString()).slice(0, 4) || String(new Date().getFullYear());

  const schedOptions = getCoachScheduledOptions(coach, assignedBranch || null, classSchedules, coachLogs, branches);
  const activeOpt = (selectedScheduleId && schedOptions.find(o => o.sched.id === selectedScheduleId))
    || schedOptions.find(o => o.sched.date === selectedDate)
    || schedOptions[0]
    || null;
  const defaultStatus = activeOpt?.matchedLog?.status === 'Absent'
    ? 'Absent'
    : (activeOpt?.matchedLog?.status === 'Half Day' ? 'Half Day' : 'Present');

  const myLogs = coachLogs
    .filter(x => coachMatchesRecord(x, coach))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  const presentLogs = myLogs.filter(x => x.status !== 'Absent');
  const profCoachStats = computeCoachStats(coach, coachLogs, options.attendanceSessions || []);

  return `
    <div style="display:flex;flex-direction:column;gap:14px;width:100%;max-width:100%;min-width:0;box-sizing:border-box;">
      <!-- Top Back & Actions Bar -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" id="coa-prof-back" class="ds-btn ds-btn-secondary ds-btn-sm" style="font-weight:700;">
            ${Icon('chevron-left', { size: 14 })}<span>All Coaches &amp; Leadership</span>
          </button>
          <span class="ds-caption">Coach Profile · ${escapeHtml(coach.code || 'NCU-STAFF')}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${canViewAs ? `
            <button type="button" id="coa-prof-view-as-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Preview Coach Portal as this coach sees it">
              ${Icon('eye', { size: 14 })}<span>View as Coach</span>
            </button>
          ` : ''}
          ${coach.phone || coach.whatsapp ? `
            <button type="button" id="coa-prof-wa" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:#059669;border-color:rgba(16,185,129,0.4);">
              ${Icon('message-circle', { size: 14 })}<span>WhatsApp</span>
            </button>
          ` : ''}
          ${assignedBranch ? `
            <button type="button" id="coa-prof-branch-att" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('calendar-check', { size: 14 })}<span>Branch Attendance</span>
            </button>
          ` : ''}
          ${canEditCoaches ? `
            <button type="button" id="coa-prof-salary-calc" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('wallet', { size: 14 })}<span>Salary Calculator</span>
            </button>
            <button type="button" id="coa-prof-fide-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('award', { size: 14 })}<span>FIDE Portfolio</span>
            </button>
            <button type="button" id="coa-prof-edit" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:700;">
              ${Icon('edit', { size: 14 })}<span>Edit Profile &amp; Photo</span>
            </button>
          ` : ''}
        </div>
      </div>

      <!-- Luxury Signature Hero Banner (Matches User Reference) -->
      <div class="ncu-coa-prof-hero">
        <div style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;min-width:0;">
          <div>
            <div class="ncu-coa-lux-brand" style="font-size:11px;">Nintavur Chess Union · Official Leadership &amp; Coaching Profile</div>
            <h2 style="margin:6px 0 0;font-size:28px;font-weight:900;letter-spacing:-0.01em;color:#ffffff;text-transform:uppercase;line-height:1.05;">${escapeHtml(coach.name)}</h2>
            <div class="ncu-coa-lux-meta" style="font-size:13px;margin-top:8px;gap:12px;">
              <span>${escapeHtml(postLabel.toUpperCase())}</span>
              <span>${escapeHtml(yearVal)}</span>
              ${Number(coach.fideRating) > 0 ? `<span class="ncu-coa-lux-star">&#9733; ${Number(coach.fideRating)}</span>` : ''}
              <span style="padding:2px 8px;border-radius:999px;background:rgba(212,175,99,0.18);border:1px solid rgba(212,175,99,0.45);color:#f5d58b;font-size:11px;">Tower Floor ${floorNum}</span>
            </div>
            ${Array.isArray(coach.internationalCountries) && coach.internationalCountries.length > 0 ? `
              <div style="margin-top:8px;">${renderInternationalFlagsBadgeHtml(coach.internationalCountries, { compact: false })}</div>
            ` : ''}
          </div>

          <div class="ncu-coa-prof-hero-fields" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;padding-top:10px;border-top:1px solid rgba(212,175,99,0.22);font-size:12px;">
            <div style="min-width:0;word-break:break-word;"><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Branch Assignment</div><div style="font-weight:700;color:#ffffff;margin-top:2px;">${escapeHtml(branchLabel)}</div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Teaches / Specialization</div><div style="font-weight:700;color:#fcd34d;margin-top:2px;">${escapeHtml(coach.specialization || 'Chess Coaching')}</div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">FIDE Title &amp; ID</div><div style="font-weight:700;color:#ffffff;margin-top:2px;">${escapeHtml(coach.fideTitle || 'FI')}${coach.fideId ? ` · #${escapeHtml(coach.fideId)}` : ''}</div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Contact &amp; Email</div><div style="font-weight:700;color:#ffffff;margin-top:2px;">${escapeHtml(coach.phone || '—')}${coach.email ? `<div style="font-size:11px;color:#93c5fd;">${escapeHtml(coach.email)}</div>` : ''}</div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Base Salary</div><div style="font-weight:700;color:#6ee7b7;margin-top:2px;">Rs. ${estPay.toLocaleString()}</div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Sessions Attended</div><div style="font-weight:700;color:#7dd3fc;margin-top:2px;">${profCoachStats.presentDays} Present · ${profCoachStats.attendanceRatePct}% · ${profCoachStats.presentHours}h (${myLogs.length} Logs)</div></div>
          </div>
        </div>

        <div class="ncu-coa-lux-photo ncu-coa-prof-hero-photo" style="height:245px;">
          ${coach.photoUrl
            ? `<img src="${escapeHtml(coach.photoUrl)}" alt="${escapeHtml(coach.name)}" />`
            : `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;">
                 <div style="width:72px;height:72px;border-radius:999px;background:rgba(212,175,99,0.2);border:1.5px solid rgba(212,175,99,0.55);display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;color:#e2c179;">${escapeHtml(getCoachInitials(coach.name))}</div>
                 <span style="font-size:11px;font-weight:700;color:#cbd5e1;">Click Edit to Upload Photo</span>
               </div>`
          }
        </div>
      </div>

      <!-- Coach Attendance Marking Card (Scheduled Class Days Only + Green/Red Status + Present/Absent + Time) -->
      <div class="ds-card" style="padding:16px 18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <div>
            <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Mark Coach Attendance &amp; Teaching Session</h3>
            <div class="ds-caption">Select a scheduled class day (Green = Already Marked, Red = Not Marked), set Time From–To, and mark Present or Absent.</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="ncu-glow-pill ncu-pill-date">1. Scheduled Class</span>
            <span class="ncu-glow-pill ncu-pill-time">2. Time From – To</span>
            <span class="ncu-glow-pill ncu-pill-teaches">3. What He Teaches</span>
          </div>
        </div>

        ${schedOptions.length === 0 ? `
          <div style="padding:18px;border-radius:12px;border:1px dashed rgba(239,68,68,0.45);background:rgba(239,68,68,0.06);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div>
              <div style="font-size:13.5px;font-weight:800;color:#ef4444;">No Scheduled Class Days Found</div>
              <div class="ds-caption" style="margin-top:2px;">Coach attendance can only be marked on scheduled class days. Create a class schedule first in Branches → Table &amp; Attendance.</div>
            </div>
            <button type="button" id="coa-prof-go-sched" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:800;">
              ${Icon('calendar', { size: 13 })}<span>Schedule a Class →</span>
            </button>
          </div>
        ` : `
        <div class="ncu-glow-grid">
          <!-- Field 1: Scheduled Class Day Dropdown (Green = Marked, Red = Not Marked) -->
          <div class="ncu-glow-box ncu-glow-date" style="border-color:${activeOpt.isMarked ? '#10b981' : '#ef4444'};box-shadow:0 0 18px ${activeOpt.isMarked ? 'rgba(16,185,129,0.28)' : 'rgba(239,68,68,0.28)'};background:${activeOpt.isMarked ? 'rgba(16,185,129,0.09)' : 'rgba(239,68,68,0.08)'};" id="coa-att-sched-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <label class="ncu-glow-lbl" for="coa-att-schedule" style="color:${activeOpt.isMarked ? '#10b981' : '#ef4444'};">${Icon('calendar', { size: 13 })}<span>Scheduled Class Day *</span></label>
              <span id="coa-att-sched-badge" style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:${activeOpt.isMarked ? 'rgba(16,185,129,0.20)' : 'rgba(239,68,68,0.18)'};color:${activeOpt.isMarked ? '#10b981' : '#ef4444'};border:1px solid ${activeOpt.isMarked ? '#10b981' : '#ef4444'};">
                ${activeOpt.isMarked ? `✓ Marked (${escapeHtml(activeOpt.status)})` : '● Not Marked'}
              </span>
            </div>
            <select id="coa-att-schedule" class="ds-select ds-num" style="border-color:${activeOpt.isMarked ? '#10b981' : '#ef4444'};font-weight:700;color:${activeOpt.isMarked ? '#10b981' : '#ef4444'};">
              ${schedOptions.map(opt => `
                <option value="${escapeHtml(opt.sched.id)}"
                  data-date="${escapeHtml(opt.sched.date)}"
                  data-from="${escapeHtml(opt.timeFrom)}"
                  data-to="${escapeHtml(opt.timeTo)}"
                  data-teaches="${escapeHtml(opt.teaches)}"
                  data-branch-id="${escapeHtml(opt.sched.branchId || coach.branchId || '')}"
                  data-status="${escapeHtml(opt.status)}"
                  data-log-id="${escapeHtml(opt.matchedLog?.id || '')}"
                  data-marked="${opt.isMarked ? '1' : '0'}"
                  ${activeOpt && activeOpt.sched.id === opt.sched.id ? 'selected' : ''}
                  style="color:${opt.isMarked ? '#15803d' : '#dc2626'};background:${opt.isMarked ? '#ecfdf5' : '#fef2f2'};font-weight:700;">
                  ${escapeHtml(opt.text)}
                </option>
              `).join('')}
            </select>
            <input type="hidden" id="coa-att-date" value="${escapeHtml(activeOpt.sched.date)}" />
            <input type="hidden" id="coa-att-log-id" value="${escapeHtml(activeOpt.matchedLog?.id || '')}" />
          </div>

          <!-- Field 2: Time From - To (Emerald Glow) -->
          <div class="ncu-glow-box ncu-glow-time">
            <label class="ncu-glow-lbl">${Icon('clock', { size: 13 })}<span>Time From – To *</span></label>
            <div style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:4px;">
              <input id="coa-att-from" type="time" class="ds-input ds-num" value="${escapeHtml(activeOpt.timeFrom)}" style="border-color:rgba(16,185,129,0.55);font-weight:700;min-width:0;width:100%;" />
              <span style="font-size:12px;font-weight:800;color:#10b981;">→</span>
              <input id="coa-att-to" type="time" class="ds-input ds-num" value="${escapeHtml(activeOpt.timeTo)}" style="border-color:rgba(16,185,129,0.55);font-weight:700;min-width:0;width:100%;" />
            </div>
          </div>

          <!-- Field 3: What He Teaches (Amber Gold Glow) -->
          <div class="ncu-glow-box ncu-glow-teaches">
            <label class="ncu-glow-lbl" for="coa-att-teaches">${Icon('award', { size: 13 })}<span>What He Teaches *</span></label>
            <input id="coa-att-teaches" type="text" class="ds-input" value="${escapeHtml(activeOpt.teaches)}" placeholder="e.g. Sicilian Defense, Endgame Mastery..." style="border-color:rgba(245,158,11,0.55);font-weight:700;" />
          </div>
        </div>

        <div style="display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--ds-border);">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;flex:1 1 220px;min-width:0;width:100%;">
            <div style="min-width:0;">
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Action (Present / Half Day ÷2 / Absent) *</label>
              <input type="hidden" id="coa-att-status" value="${defaultStatus}" />
              <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;">
                <button type="button" class="coa-status-choice-btn" data-status="Present" style="height:36px;border-radius:9px;font-size:12px;font-weight:800;cursor:pointer;border:1.5px solid #10b981;background:${defaultStatus === 'Present' ? '#10b981' : 'rgba(16,185,129,0.10)'};color:${defaultStatus === 'Present' ? '#ffffff' : '#10b981'};">✓ Present</button>
                <button type="button" class="coa-status-choice-btn" data-status="Half Day" title="Half Day (50% of daily rate)" style="height:36px;border-radius:9px;font-size:12px;font-weight:800;cursor:pointer;border:1.5px solid #f59e0b;background:${defaultStatus === 'Half Day' ? '#f59e0b' : 'rgba(245,158,11,0.12)'};color:${defaultStatus === 'Half Day' ? '#ffffff' : '#d97706'};">◐ Half Day</button>
                <button type="button" class="coa-status-choice-btn" data-status="Absent" style="height:36px;border-radius:9px;font-size:12px;font-weight:800;cursor:pointer;border:1.5px solid #ef4444;background:${defaultStatus === 'Absent' ? '#ef4444' : 'rgba(239,68,68,0.10)'};color:${defaultStatus === 'Absent' ? '#ffffff' : '#ef4444'};">✕ Absent</button>
              </div>
            </div>
            <div style="min-width:0;">
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Branch Location</label>
              <select id="coa-att-branch" class="ds-select" style="width:100%;">
                ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${(activeOpt.sched.branchId || coach.branchId) === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                <option value="">Nintavur Chess Union HQ</option>
              </select>
            </div>
          </div>
          <button type="button" id="coa-att-save-btn" class="ds-btn ds-btn-primary" style="font-weight:800;padding:0 18px;height:38px;">
            ${Icon('check', { size: 15 })}<span>${activeOpt.isMarked ? 'Update Coach Attendance' : 'Save Coach Attendance'}</span>
          </button>
        </div>
        `}
      </div>

      <!-- Coach Attendance Analytics Chart (Monthly Attendance Rate) -->
      ${(() => {
        const byMonth = new Map();
        const countedSchedIds = new Set();
        const countedDateBranchKeys = new Set();
        schedOptions.forEach(opt => {
          const ym = String(opt.sched?.date || '').slice(0, 7);
          if (!ym) return;
          if (!byMonth.has(ym)) byMonth.set(ym, { total: 0, present: 0 });
          const entry = byMonth.get(ym);
          entry.total += 1;
          if (opt.isMarked && opt.status !== 'Absent') entry.present += 1;
          if (opt.sched?.id) countedSchedIds.add(String(opt.sched.id));
          countedDateBranchKeys.add(`${String(opt.sched.date).slice(0, 10)}__${String(opt.sched.branchId || '')}`);
        });
        myLogs.forEach(l => {
          const dClean = String(l.date || '').slice(0, 10);
          const ym = dClean.slice(0, 7);
          if (!ym) return;
          const alreadyFromSched = (l.scheduleId && countedSchedIds.has(String(l.scheduleId)))
            || countedDateBranchKeys.has(`${dClean}__${String(l.branchId || '')}`);
          if (alreadyFromSched) return;
          if (!byMonth.has(ym)) byMonth.set(ym, { total: 0, present: 0 });
          const entry = byMonth.get(ym);
          entry.total += 1;
          if (l.status !== 'Absent') entry.present += 1;
        });
        const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const chartItems = Array.from(byMonth.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(-6)
          .map(([ym, stats]) => {
            const mIdx = Number(ym.slice(5, 7)) - 1;
            const lbl = mNames[mIdx] ? `${mNames[mIdx]} '${ym.slice(2, 4)}` : ym;
            return {
              label: lbl,
              pct: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
              sub: `${stats.present}/${stats.total} cls`
            };
          });
        const overallPct = schedOptions.length > 0
          ? Math.round((schedOptions.filter(o => o.isMarked && o.status !== 'Absent').length / schedOptions.length) * 100)
          : (myLogs.length > 0 ? Math.round((presentLogs.length / myLogs.length) * 100) : 0);
        return renderCoachAttendanceBarChartHtml({
          title: 'Coach Monthly Attendance Chart',
          subtitle: 'Present vs scheduled branch class days by month',
          items: chartItems,
          summaryPill: `${overallPct}% Overall`
        });
      })()}

      <!-- Coach Teaching & Attendance Log History -->
      <div class="ds-card" style="padding:16px 18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <div>
            <h3 style="margin:0;font-size:15px;font-weight:800;">Coach Attendance &amp; Teaching Log (${myLogs.length})</h3>
            <div class="ds-caption">Every recorded session highlights Scheduled Date, From–To Time, and Subject Taught.</div>
          </div>
        </div>
        ${myLogs.length === 0 ? `
          <div style="padding:20px;text-align:center;color:var(--ds-text-muted);border:1px dashed var(--ds-border);border-radius:10px;">
            No coach attendance sessions recorded yet for ${escapeHtml(coach.name)}. Use the glowing form above to log their first session.
          </div>
        ` : `
          <div class="ds-table-wrap" style="overflow-x:auto;">
            <table class="ds-table" style="font-size:12.5px;">
              <thead>
                <tr>
                  <th>Scheduled Date</th>
                  <th>Time From – To</th>
                  <th>What He Teaches</th>
                  <th>Branch</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${myLogs.map(log => {
                  const dur = calcDurationLabel(log.timeFrom, log.timeTo);
                  const stBg = log.status === 'Absent' ? 'rgba(239,68,68,0.14)' : log.status === 'Half Day' ? 'rgba(245,158,11,0.18)' : log.status === 'Late' ? 'rgba(245,158,11,0.16)' : 'rgba(16,185,129,0.16)';
                  const stFg = log.status === 'Absent' ? '#dc2626' : log.status === 'Half Day' ? '#d97706' : log.status === 'Late' ? '#d97706' : '#059669';
                  return `
                    <tr>
                      <td><span class="ncu-glow-pill ncu-pill-date ds-num">${escapeHtml(log.date || '—')}</span></td>
                      <td><span class="ncu-glow-pill ncu-pill-time ds-num">${escapeHtml(log.timeFrom || '16:00')} – ${escapeHtml(log.timeTo || '18:00')}${dur ? ` (${dur})` : ''}</span></td>
                      <td><span class="ncu-glow-pill ncu-pill-teaches" title="${escapeHtml(log.teaches || '')}">${escapeHtml(log.teaches || 'Chess Coaching')}</span></td>
                      <td>${escapeHtml(log.branchName || 'HQ')}</td>
                      <td><span style="padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800;background:${stBg};color:${stFg};">${escapeHtml(log.status || 'Present')}</span></td>
                      <td style="text-align:right;">
                        <button type="button" class="ds-btn ds-btn-ghost ds-btn-sm coa-att-del-btn" data-log-id="${escapeHtml(log.id)}" style="color:var(--ds-danger);padding:4px 8px;" title="Delete log">${Icon('trash', { size: 13 })}</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    </div>
  `;
}

export function renderBranchCoachesAttendanceTabHtml(coaches, activeBranch, selectedDate, coachLogs = [], classSchedules = [], selectedScheduleByCoach = {}, options = {}) {
  const canOpenProfile = options.canOpenProfile !== false;
  const lockedCoachIds = new Set((Array.isArray(options.lockedCoachIds) ? options.lockedCoachIds : []).map(String).filter(Boolean));
  const lockedCoachEmails = new Set((Array.isArray(options.lockedCoachEmails) ? options.lockedCoachEmails : []).map(e => String(e || '').toLowerCase().trim()).filter(Boolean));
  const dateStr = selectedDate || new Date().toISOString().slice(0, 10);
  const branchIdStr = String(activeBranch?.id || '');
  const branchNameLow = String(activeBranch?.name || '').toLowerCase().trim();
  const branchScheds = (Array.isArray(classSchedules) ? classSchedules : [])
    .filter(cs => cs && (!activeBranch || String(cs.branchId || '') === branchIdStr || (branchNameLow && String(cs.branchName || '').toLowerCase().trim() === branchNameLow)))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const globalSchedId = String(selectedScheduleByCoach?.__global || '');
  const activeSched = (globalSchedId && branchScheds.find(s => String(s.id) === globalSchedId))
    || branchScheds.find(s => s.date === dateStr)
    || branchScheds[0]
    || null;
  const activeDate = activeSched?.date || dateStr;
  const defaultFrom = activeSched?.startTime || '16:00';
  const defaultTo = activeSched?.endTime || '18:00';
  const defaultTeach = activeSched?.groupName || activeSched?.topic || 'Chess Coaching & Strategy';

  const branchLogs = coachLogs
    .filter(x => x && x.date === activeDate && (!activeBranch || !x.branchId || String(x.branchId) === branchIdStr))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  const coachRows = coaches.map(c => {
    const matchedLog = coachLogs.find(x =>
      x && String(x.coachId) === String(c.id) &&
      ((activeSched && String(x.scheduleId || '') === String(activeSched.id)) ||
       (x.date === activeDate && (!activeBranch || !x.branchId || String(x.branchId) === branchIdStr)))
    ) || null;
    const isMarked = Boolean(matchedLog);
    const status = matchedLog?.status || 'Not Marked';
    return { coach: c, matchedLog, isMarked, status };
  });

  const presentCoaCount = coachRows.filter(r => r.isMarked && r.status === 'Present').length;
  const halfCoaCount = coachRows.filter(r => r.isMarked && r.status === 'Half Day').length;
  const absentCoaCount = coachRows.filter(r => r.isMarked && r.status === 'Absent').length;
  const unmarkedCoaCount = Math.max(0, coachRows.length - presentCoaCount - halfCoaCount - absentCoaCount);

  return `
    <div class="ds-card" style="padding:14px 16px;margin:0;width:100%;max-width:100%;min-width:0;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;overflow:hidden;">
      <!-- Clean Header + Summary Pills -->
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div style="min-width:0;">
          <h3 class="ds-section-title" style="margin:0;font-size:15px;">Coach Attendance — ${escapeHtml(activeBranch?.name || 'Academy')}</h3>
          <div class="ds-caption" style="margin-top:2px;">Tap <b>P</b> (Present), <b>H</b> (Half Day · 50% Salary), or <b>A</b> (Absent) for each coach.</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span class="ds-badge success" style="font-size:10.5px;">${presentCoaCount} Present</span>
          ${halfCoaCount > 0 ? `<span class="ds-badge warning" style="font-size:10.5px;">${halfCoaCount} Half Day</span>` : ''}
          <span class="ds-badge danger" style="font-size:10.5px;">${absentCoaCount} Absent</span>
          ${unmarkedCoaCount > 0 ? `<span class="ds-badge neutral" style="font-size:10.5px;">${unmarkedCoaCount} Pending</span>` : ''}
          <button type="button" id="br-add-assign-coach-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="height:28px;font-size:11.5px;font-weight:700;padding:0 10px;">
            ${Icon('user-plus', { size: 13 })}<span>Add / Assign Coach</span>
          </button>
        </div>
      </div>

      <!-- Single Shared Session Bar (Class Day + Time + Topic) -->
      <div id="br-coa-shared-bar" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);width:100%;box-sizing:border-box;">
        <div style="min-width:0;">
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Class Session / Date</label>
          ${branchScheds.length > 0 ? `
            <select id="br-coa-global-sched-sel" class="ds-select ds-num" style="height:32px;font-size:11.5px;font-weight:700;width:100%;">
              ${branchScheds.map(sc => {
                const anyMarked = coachLogs.some(l => l && (String(l.scheduleId || '') === String(sc.id) || (l.date === sc.date && String(l.branchId || '') === branchIdStr)));
                return `<option value="${escapeHtml(sc.id)}" data-date="${escapeHtml(sc.date)}" data-from="${escapeHtml(sc.startTime || '16:00')}" data-to="${escapeHtml(sc.endTime || '18:00')}" data-teaches="${escapeHtml(sc.groupName || sc.topic || '')}" ${activeSched && String(activeSched.id) === String(sc.id) ? 'selected' : ''}>${anyMarked ? '✓ ' : '● '}${escapeHtml(formatSchedDayLabel(sc.date))} · ${escapeHtml(sc.groupName || 'Class')}</option>`;
              }).join('')}
            </select>
          ` : `
            <input type="date" id="br-coa-global-date-inp" class="ds-input ds-num" value="${escapeHtml(activeDate)}" style="height:32px;font-size:11.5px;font-weight:700;width:100%;" />
          `}
        </div>
        <div style="min-width:0;">
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Time From – To</label>
          <div style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:4px;">
            <input type="time" id="br-coa-global-from" class="ds-input ds-num" value="${escapeHtml(defaultFrom)}" style="height:32px;font-size:11.5px;font-weight:700;min-width:0;width:100%;padding:0 6px;" />
            <span style="font-size:11px;font-weight:800;color:var(--ds-text-muted);">–</span>
            <input type="time" id="br-coa-global-to" class="ds-input ds-num" value="${escapeHtml(defaultTo)}" style="height:32px;font-size:11.5px;font-weight:700;min-width:0;width:100%;padding:0 6px;" />
          </div>
        </div>
        <div style="min-width:0;">
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Topic / Lesson</label>
          <input type="text" id="br-coa-global-teach" class="ds-input" value="${escapeHtml(defaultTeach)}" placeholder="Lesson taught..." style="height:32px;font-size:11.5px;font-weight:600;width:100%;" />
        </div>
      </div>

      <!-- Simple One-View Coach P/A List (No Horizontal Scroll) -->
      ${coaches.length === 0 ? `
        <div style="padding:20px;text-align:center;color:var(--ds-text-muted);border:1px dashed var(--ds-border);border-radius:10px;font-size:12.5px;">
          No coaches assigned to this branch yet. Edit this branch to assign coaches.
        </div>
      ` : `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;width:100%;">
          ${coachRows.map(({ coach: c, matchedLog, isMarked, status }) => {
            const isPres = isMarked && status === 'Present';
            const isHalf = isMarked && status === 'Half Day';
            const isAbs = isMarked && status === 'Absent';
            const isLockedBranchAdmin = lockedCoachIds.has(String(c.id || '')) || (c.email && lockedCoachEmails.has(String(c.email).toLowerCase().trim()));
            return `
              <div class="br-coa-att-row" data-coach-id="${escapeHtml(c.id)}" style="padding:10px 12px;border-radius:12px;border:1px solid ${isPres ? 'rgba(16,185,129,0.45)' : isHalf ? 'rgba(245,158,11,0.48)' : isAbs ? 'rgba(239,68,68,0.42)' : 'var(--ds-border)'};background:${isPres ? 'rgba(16,185,129,0.06)' : isHalf ? 'rgba(245,158,11,0.07)' : isAbs ? 'rgba(239,68,68,0.05)' : 'var(--ds-surface-2)'};display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;">
                <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1;">
                  <div style="width:36px;height:36px;border-radius:10px;overflow:hidden;border:1.5px solid rgba(181,148,91,0.6);background:#111722;display:flex;align-items:center;justify-content:center;color:#e2c179;font-weight:900;font-size:12px;flex-shrink:0;">
                    ${c.photoUrl ? `<img src="${escapeHtml(c.photoUrl)}" alt="${escapeHtml(c.name)}" style="width:100%;height:100%;object-fit:cover;" />` : escapeHtml(getCoachInitials(c.name))}
                  </div>
                  <div style="min-width:0;flex:1;">
                    <div style="font-size:13px;font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.name)}</div>
                    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px;">
                      <span style="font-size:10px;font-weight:800;padding:1px 7px;border-radius:999px;background:${isPres ? 'rgba(16,185,129,0.16)' : isHalf ? 'rgba(245,158,11,0.18)' : isAbs ? 'rgba(239,68,68,0.16)' : 'var(--ds-surface)'};color:${isPres ? '#059669' : isHalf ? '#d97706' : isAbs ? '#dc2626' : 'var(--ds-text-muted)'};border:1px solid ${isPres ? 'rgba(16,185,129,0.4)' : isHalf ? 'rgba(245,158,11,0.45)' : isAbs ? 'rgba(239,68,68,0.4)' : 'var(--ds-border)'};">
                        ${isPres ? 'Present' : isHalf ? 'Half Day (÷2)' : isAbs ? 'Absent' : 'Not Marked'}
                      </span>
                      <span class="ds-caption" style="font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.post || 'Coach')}</span>
                    </div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                  ${isLockedBranchAdmin ? `
                    <span title="Only a Super Admin can mark a Branch Admin's attendance" style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:8px;font-size:10.5px;font-weight:700;background:rgba(100,116,139,0.12);border:1px solid var(--ds-border);color:var(--ds-text-muted);white-space:nowrap;">
                      ${Icon('lock', { size: 11 })}<span>Super Admin Only</span>
                    </span>
                  ` : `
                    <button type="button" class="br-coa-act-btn" data-coach-id="${escapeHtml(c.id)}" data-status="Present" data-log-id="${escapeHtml(matchedLog?.id || '')}" title="Mark Present (Full Day Salary)" aria-label="Mark ${escapeHtml(c.name)} Present" style="width:30px;height:30px;border-radius:8px;font-size:12px;font-weight:900;cursor:pointer;border:1.5px solid #10b981;background:${isPres ? '#10b981' : 'rgba(16,185,129,0.1)'};color:${isPres ? '#ffffff' : '#10b981'};transition:all 0.14s ease;">
                      P
                    </button>
                    <button type="button" class="br-coa-act-btn" data-coach-id="${escapeHtml(c.id)}" data-status="Half Day" data-log-id="${escapeHtml(matchedLog?.id || '')}" title="Mark Half Day (50% Daily Salary ÷ 2)" aria-label="Mark ${escapeHtml(c.name)} Half Day" style="width:30px;height:30px;border-radius:8px;font-size:12px;font-weight:900;cursor:pointer;border:1.5px solid #f59e0b;background:${isHalf ? '#f59e0b' : 'rgba(245,158,11,0.12)'};color:${isHalf ? '#ffffff' : '#d97706'};transition:all 0.14s ease;">
                      H
                    </button>
                    <button type="button" class="br-coa-act-btn" data-coach-id="${escapeHtml(c.id)}" data-status="Absent" data-log-id="${escapeHtml(matchedLog?.id || '')}" title="Mark Absent" aria-label="Mark ${escapeHtml(c.name)} Absent" style="width:30px;height:30px;border-radius:8px;font-size:12px;font-weight:900;cursor:pointer;border:1.5px solid #ef4444;background:${isAbs ? '#ef4444' : 'rgba(239,68,68,0.1)'};color:${isAbs ? '#ffffff' : '#ef4444'};transition:all 0.14s ease;">
                      A
                    </button>
                  `}
                  ${canOpenProfile ? `
                    <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm br-coa-open-profile-btn" data-coach-id="${escapeHtml(c.id)}" title="Open Coach Profile" aria-label="Open ${escapeHtml(c.name)} Profile" style="width:32px;height:32px;padding:0;justify-content:center;">
                      ${Icon('user', { size: 13 })}
                    </button>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}

      <!-- Compact Coach Attendance Chart -->
      ${(() => {
        const coachChartItems = coaches.map(c => {
          const opts = getCoachScheduledOptions(c, activeBranch || null, classSchedules, coachLogs);
          const total = opts.length;
          const present = opts.filter(o => o.isMarked && o.status !== 'Absent').length;
          return {
            label: c.name,
            pct: total > 0 ? Math.round((present / total) * 100) : 0,
            sub: `${present}/${total} cls`
          };
        });
        const totalMarkedAll = coachChartItems.reduce((s, x) => s + Number((x.sub || '0/0').split('/')[0] || 0), 0);
        return renderCoachAttendanceBarChartHtml({
          title: `Coach Attendance Summary — ${activeBranch?.name || 'Academy'}`,
          subtitle: 'Live scheduled class attendance rate per coach',
          items: coachChartItems,
          summaryPill: `${totalMarkedAll} sessions marked`
        });
      })()}

      ${branchLogs.length > 0 ? `
        <div style="padding-top:8px;border-top:1px solid var(--ds-border);display:flex;flex-direction:column;gap:6px;">
          <div style="font-size:11.5px;font-weight:800;color:var(--ds-text-muted);text-transform:uppercase;letter-spacing:0.05em;">Marked for ${escapeHtml(activeDate)} (${branchLogs.length})</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px;">
            ${branchLogs.map(log => `
              <div style="padding:7px 10px;border-radius:9px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;">
                <div style="min-width:0;">
                  <div style="font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(log.coachName)}</div>
                  <div class="ds-caption ds-num" style="font-size:10.5px;">${escapeHtml(log.timeFrom || '')}${log.timeTo ? `–${escapeHtml(log.timeTo)}` : ''}${log.teaches ? ` · ${escapeHtml(log.teaches)}` : ''}</div>
                </div>
                <span class="ds-badge ${log.status === 'Absent' ? 'danger' : log.status === 'Half Day' ? 'warning' : 'success'}" style="font-size:10px;flex-shrink:0;">${escapeHtml(log.status || 'Present')}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}
