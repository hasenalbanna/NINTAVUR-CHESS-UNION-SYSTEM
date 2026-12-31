// ==========================================================================
// NINTAVUR CHESS UNION — COACH LUXURY CARDS, 360° PROFILE & GLOWING ATTENDANCE
// ==========================================================================
import { escapeHtml } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';
import { computeCoachStats, coachMatchesRecord, renderStarRatingHtml } from '../utils/coachAnalyzer.js';
import { getCoachDailyRateForBranch } from '../utils/coachPayrollEngine.js';
import { renderInternationalFlagsBadgeHtml, renderChessCreatorBadgeHtml } from '../utils/internationalFlags.js';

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
    color: var(--text-primary, #0e0e10);
  }
  .ncu-coa-lux-chip small {
    display: block;
    font-size: 11px;
    color: var(--text-secondary, #4f515a);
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
    border: 1px solid var(--border, #d0d2d7);
    background: var(--surface-raised, #f2f3f5);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: var(--text-secondary, #4f515a);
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
  /* Calm, Premium Coach Attendance Controls (Flat Design Tokens, Zero Glow) */
  .ncu-glow-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }
  .ncu-glow-box {
    border-radius: 16px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    background: var(--surface-raised, #f2f3f5);
    border: 1px solid var(--border, #d0d2d7);
    box-shadow: none;
    transition: border-color 150ms ease, background 150ms ease;
  }
  .ncu-glow-lbl {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary, #4f515a);
  }
  .ncu-glow-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 9999px;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    background: var(--surface-raised, #f2f3f5);
    color: var(--text-primary, #0e0e10);
    border: 1px solid var(--border, #d0d2d7);
    box-shadow: none;
  }
  .ncu-pill-teaches {
    max-width: 240px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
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
              const col = pct >= 80 ? 'var(--action-bg,#111113)' : pct >= 50 ? 'var(--warning,#8a5a00)' : 'var(--danger,#c02b22)';
              const txtCol = pct >= 80 ? 'var(--text-primary,#0e0e10)' : pct >= 50 ? 'var(--warning,#8a5a00)' : 'var(--danger,#c02b22)';
              return `
                <div style="flex:1 1 0;min-width:44px;max-width:96px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;" title="${escapeHtml(it.label)}: ${pct}% (${escapeHtml(it.sub || '')})">
                  <span class="ds-num" style="font-size:11px;font-weight:700;color:${txtCol};margin-bottom:4px;line-height:1;">${pct}%</span>
                  <div style="width:24px;height:${barH}px;border-radius:8px 8px 3px 3px;background:${col};transition:height 0.2s ease;"></div>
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
    const schedDateIso = String(sched.date || '').slice(0, 10);
    const matchedLog = coach
      ? myMatchedLogs.find(l => {
          const logDateIso = String(l.date || '').slice(0, 10);
          if (schedDateIso && logDateIso && logDateIso !== schedDateIso) return false;
          return (l.scheduleId && String(l.scheduleId) === String(sched.id)) ||
            (logDateIso === schedDateIso && (!sched.branchId || !l.branchId || String(l.branchId) === String(sched.branchId)));
        })
      : null;
    const isMarked = Boolean(matchedLog);
    const timeFrom = matchedLog?.timeFrom || sched.startTime || '16:00';
    const timeTo = matchedLog?.timeTo || sched.endTime || '18:00';
    const teaches = matchedLog?.teaches || sched.groupName || coach?.specialization || 'Chess Coaching';
    const status = matchedLog?.status || 'Present';
    const markTag = isMarked ? `● MARKED (${status === 'Present (Unpaid)' ? 'Present · Unpaid' : status})` : '● NOT MARKED';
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
          <div style="margin-top:6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;" onclick="event.stopPropagation()">
            ${renderStarRatingHtml(stats.adminRatingStars, { interactive: canRateCoaches, coachId: c.id, size: 13 })}
            ${renderChessCreatorBadgeHtml(c, { compact: true })}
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
                 <div style="width:48px;height:48px;border-radius:9999px;background:var(--action-bg,#111113);color:var(--action-text,#ffffff);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;">${escapeHtml(getCoachInitials(c.name))}</div>
                 <span style="font-size:10px;font-weight:600;color:var(--text-secondary,#4f515a);letter-spacing:0.04em;">ADD PHOTO</span>
               </div>`
          }
        </div>
      </div>
    </div>
  `;
}

export const COACH_ATTENDANCE_SUPER_ADMIN_EMAIL = 'hasenalbanna123@gmail.com';
export const COACH_ATTENDANCE_REQUEST_WA_DISPLAY = '0761123832';
export const COACH_ATTENDANCE_REQUEST_WA_INTL = '94761123832';
export const NCU_SYSTEM_PRODUCTION_URL = 'https://nintavur-chess-union.nintavurchessunion.workers.dev';

export function getNcuSystemLink() {
  try {
    if (typeof window !== 'undefined' && window.location?.origin && /^https?:\/\//i.test(window.location.origin) && !/localhost|127\.0\.0\.1/i.test(window.location.origin)) {
      return `${window.location.origin}/`;
    }
  } catch (_) {}
  return `${NCU_SYSTEM_PRODUCTION_URL}/`;
}

export function buildCoachAttendanceRequestWhatsAppMessage(coach, options = {}) {
  const c = coach || {};
  const branchName = String(options.branchName || options.activeBranch?.name || c.branchName || 'Nintavur Chess Union HQ').trim();
  const dateStr = String(options.date || options.activeDate || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const timeFrom = String(options.timeFrom || '').trim();
  const timeTo = String(options.timeTo || '').trim();
  const teaches = String(options.teaches || '').trim();
  const requestedBy = String(options.requestedBy || '').trim();
  const statusHint = String(options.statusHint || '').trim();
  const systemLink = String(options.systemLink || getNcuSystemLink()).trim();
  const lines = [
    `*NINTAVUR CHESS UNION*`,
    `_Coach Attendance Marking Request_`,
    ``,
    `Assalamu Alaikum Super Admin,`,
    `Please mark coach attendance for:`,
    ``,
    `• Coach: *${c.name || 'Coach'}*${c.post ? ` (${c.post})` : ''}`,
    `• Branch: *${branchName}*`,
    `• Date: *${dateStr}*`
  ];
  if (timeFrom || timeTo) lines.push(`• Time: *${timeFrom || '—'}${timeTo ? ` – ${timeTo}` : ''}*`);
  if (teaches) lines.push(`• Topic / Class: ${teaches}`);
  if (statusHint && statusHint !== 'Not Marked') lines.push(`• Current Status: ${statusHint}`);
  if (requestedBy) lines.push(`• Requested By: ${requestedBy}`);
  lines.push(``);
  lines.push(`*Open NCU System to Mark Attendance:*`);
  lines.push(systemLink);
  return lines.join('\n');
}

export function openCoachAttendanceRequestWhatsApp(coach, options = {}) {
  const msg = buildCoachAttendanceRequestWhatsAppMessage(coach, options);
  const url = `https://api.whatsapp.com/send?phone=${COACH_ATTENDANCE_REQUEST_WA_INTL}&text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  return url;
}

export function buildCoachAttendanceWhatsAppMessage(coach, coachLogs = [], classSchedules = [], branches = [], options = {}) {
  const c = coach || {};
  const activeDate = options.activeDate ? String(options.activeDate).slice(0, 10) : '';
  const activeStatus = options.activeStatus || '';
  const activeBranchName = options.activeBranch?.name || c.branchName || 'Nintavur Chess Union';

  const myLogs = (Array.isArray(coachLogs) ? coachLogs : [])
    .filter(l => l && coachMatchesRecord(l, c))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const presentLogs = myLogs.filter(l => l.status === 'Present');
  const halfLogs = myLogs.filter(l => l.status === 'Half Day');
  const unpaidLogs = myLogs.filter(l => l.status === 'Present (Unpaid)');
  const absentLogs = myLogs.filter(l => l.status === 'Absent');

  const totalMarked = myLogs.length;
  const attendedUnits = presentLogs.length + unpaidLogs.length + (halfLogs.length * 0.5);
  const attPct = totalMarked > 0 ? Math.round((attendedUnits / totalMarked) * 100) : 0;
  const totalHours = Math.round(
    myLogs.reduce((sum, l) => {
      if (l.status === 'Absent') return sum;
      if (Number(l.hours) > 0) return sum + Number(l.hours);
      return sum + (l.status === 'Half Day' ? 1 : 2);
    }, 0) * 10
  ) / 10;

  const isLowAtt = totalMarked > 0 && attPct < 75;
  const isTodayAbs = activeStatus === 'Absent';
  const isTodayHalf = activeStatus === 'Half Day';

  const formatLogItem = (l) => {
    const br = l.branchName || activeBranchName;
    const topic = l.teaches || l.topic || 'Chess Class';
    const timeTxt = (l.timeFrom && l.timeTo) ? ` (${l.timeFrom}–${l.timeTo})` : '';
    return `• ${String(l.date || '').slice(0, 10)} — *${br}* · ${topic}${timeTxt}`;
  };

  const lines = [`*NINTAVUR CHESS UNION*`];

  if (isTodayAbs || isLowAtt) {
    lines.push(`_Important Attendance Notice_`);
    lines.push(``);
    lines.push(`Assalamu Alaikum / Dear Coach *${c.name || 'Coach'}*,`);
    lines.push(``);
    if (isTodayAbs && activeDate) {
      lines.push(`We noticed you were marked *ABSENT* for the class on *${activeDate}* at *${activeBranchName}*.`);
    }
    if (isLowAtt) {
      lines.push(`Your current coaching attendance rate is *${attPct}%*, which is below our academy standard (75%).`);
    }
    lines.push(``);
    lines.push(`*Your Real Attendance Statistics:*`);
    lines.push(`• Present Days: *${presentLogs.length}*`);
    if (unpaidLogs.length > 0) lines.push(`• Present (Unpaid): *${unpaidLogs.length}*`);
    if (halfLogs.length > 0) lines.push(`• Half Days (÷2): *${halfLogs.length}*`);
    lines.push(`• Absent / Missed: *${absentLogs.length}*`);
    lines.push(`• Total Hours Taught: *${totalHours}h*`);
    lines.push(`• Attendance Rate: *${attPct}%*`);
    if (absentLogs.length > 0) {
      lines.push(``);
      lines.push(`*Recent Missed Classes:*`);
      absentLogs.slice(0, 5).forEach(l => lines.push(formatLogItem(l)));
      if (absentLogs.length > 5) lines.push(`• ...and ${absentLogs.length - 5} more`);
    }
    lines.push(``);
    lines.push(`We kindly request you to attend your upcoming scheduled classes regularly so our students receive consistent training.`);
    lines.push(``);
    lines.push(`— *Nintavur Chess Union*`);
    return lines.join('\n');
  }

  if (isTodayHalf) {
    lines.push(`_Half-Day Attendance Update_`);
    lines.push(``);
    lines.push(`Assalamu Alaikum / Dear Coach *${c.name || 'Coach'}*,`);
    lines.push(``);
    lines.push(`Thank you for attending today's session${activeDate ? ` (*${activeDate}*)` : ''} at *${activeBranchName}*. Your attendance has been recorded as *HALF DAY (÷2 Salary)*.`);
    lines.push(``);
    lines.push(`*Your Real Attendance Statistics:*`);
    lines.push(`• Full Present Days: *${presentLogs.length}*`);
    if (unpaidLogs.length > 0) lines.push(`• Present (Unpaid): *${unpaidLogs.length}*`);
    lines.push(`• Half Days (÷2): *${halfLogs.length}*`);
    if (absentLogs.length > 0) lines.push(`• Missed Classes: *${absentLogs.length}*`);
    lines.push(`• Total Hours Taught: *${totalHours}h*`);
    lines.push(`• Attendance Rate: *${attPct}%*`);
    if (halfLogs.length > 1) {
      lines.push(``);
      lines.push(`*Recent Half-Day Sessions:*`);
      halfLogs.slice(0, 4).forEach(l => lines.push(formatLogItem(l)));
    }
    if (absentLogs.length > 0) {
      lines.push(``);
      lines.push(`*Missed Classes to Note:*`);
      absentLogs.slice(0, 3).forEach(l => lines.push(formatLogItem(l)));
    }
    lines.push(``);
    lines.push(`Thank you for your dedication to NCU students!`);
    lines.push(``);
    lines.push(`— *Nintavur Chess Union*`);
    return lines.join('\n');
  }

  lines.push(`_Coach Attendance Report & Appreciation_`);
  lines.push(``);
  lines.push(`Assalamu Alaikum / Dear Coach *${c.name || 'Coach'}*,`);
  lines.push(``);
  lines.push(`Here is your latest live coaching attendance summary from *Nintavur Chess Union*:`);
  lines.push(``);
  lines.push(`• Present Days: *${presentLogs.length}*`);
  if (unpaidLogs.length > 0) lines.push(`• Present (Unpaid): *${unpaidLogs.length}*`);
  if (halfLogs.length > 0) lines.push(`• Half Days (÷2): *${halfLogs.length}*`);
  if (absentLogs.length > 0) lines.push(`• Missed Classes: *${absentLogs.length}*`);
  lines.push(`• Total Hours Taught: *${totalHours}h*`);
  lines.push(`• Attendance Rate: *${attPct}%*`);
  if (activeDate && activeStatus && activeStatus !== 'Not Marked') {
    lines.push(``);
    lines.push(`Today (${activeDate} · ${activeBranchName}): *${activeStatus}*`);
  }
  if (absentLogs.length > 0) {
    lines.push(``);
    lines.push(`*Missed Classes:*`);
    absentLogs.slice(0, 3).forEach(l => lines.push(formatLogItem(l)));
  }
  lines.push(``);
  lines.push(`Thank you for guiding our students with dedication!`);
  lines.push(``);
  lines.push(`— *Nintavur Chess Union*`);
  return lines.join('\n');
}

export function renderCoachProfileViewHtml(coach, branches, students, coachLogs = [], selectedDate = '', classSchedules = [], selectedScheduleId = '', options = {}) {
  const canEditCoaches = options.canEditCoaches !== false;
  const canViewAs = options.canViewAs !== false;
  const canMarkCoachAttendance = options.canMarkCoachAttendance === true;
  const assignedBranch = branches.find(b => b.id === coach.branchId);
  const branchLabel = assignedBranch?.name || coach.branchName || 'Nintavur Chess Union HQ';
  const floorNum = Number(coach.towerFloor) >= 1 && Number(coach.towerFloor) <= 5 ? Number(coach.towerFloor) : 2;
  const postLabel = coach.post || 'FIDE Coach';
  const cStudents = students.filter(s => s.coachId === coach.id);
  const estPay = Number(coach.baseSalary ?? 1000);
  const curMonthYm = new Date().toISOString().slice(0, 7);
  const effDailyRate = getCoachDailyRateForBranch(assignedBranch || null, coach, curMonthYm);
  const yearVal = String(coach.createdAt || new Date().toISOString()).slice(0, 4) || String(new Date().getFullYear());

  const schedOptions = getCoachScheduledOptions(coach, assignedBranch || null, classSchedules, coachLogs, branches);
  const activeOpt = (selectedScheduleId && schedOptions.find(o => o.sched.id === selectedScheduleId))
    || schedOptions.find(o => o.sched.date === selectedDate)
    || schedOptions[0]
    || null;
  const defaultStatus = activeOpt?.matchedLog?.status === 'Absent'
    ? 'Absent'
    : (activeOpt?.matchedLog?.status === 'Half Day'
        ? 'Half Day'
        : (activeOpt?.matchedLog?.status === 'Present (Unpaid)' ? 'Present (Unpaid)' : 'Present'));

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
            <button type="button" id="coa-prof-wa" class="ds-btn ds-btn-sm" style="background:#25D366;border:1px solid #1ebe5d;color:#ffffff;font-weight:800;border-radius:999px;padding:0 12px;height:32px;display:inline-flex;align-items:center;gap:6px;box-shadow:0 3px 10px rgba(37,211,102,0.28);" title="Send Real Attendance Stats on WhatsApp">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true" style="flex-shrink:0;"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .11 5.36.11 11.95c0 2.1.55 4.16 1.6 5.97L0 24l6.25-1.64a11.9 11.9 0 0 0 5.81 1.48h.01c6.58 0 11.94-5.36 11.94-11.95 0-3.19-1.24-6.19-3.49-8.41ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.71.97.99-3.61-.24-.37a9.86 9.86 0 0 1-1.52-5.25c0-5.45 4.43-9.88 9.88-9.88 2.64 0 5.12 1.03 6.98 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.43 9.84-9.87 9.84Zm5.42-7.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51-.17-.01-.37-.01-.57-.01s-.52.07-.8.37c-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></svg>
              <span>WhatsApp Stats</span>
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
            <button type="button" id="coa-prof-export-pdf-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Export Coach Performance, Attendance, Classes & Tournaments as PDF">
              ${Icon('file-text', { size: 14 })}<span>Export Full PDF</span>
            </button>
            <button type="button" id="coa-prof-edit" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:700;">
              ${Icon('edit', { size: 14 })}<span>Edit Profile &amp; Photo</span>
            </button>
          ` : `
            <button type="button" id="coa-prof-export-pdf-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Export Coach Performance, Attendance, Classes & Tournaments as PDF">
              ${Icon('file-text', { size: 14 })}<span>Export Full PDF</span>
            </button>
          `}
        </div>
      </div>

      <!-- Executive Coach Profile Hero (Clean Surface Tokens for Light & Dark Mode) -->
      <div class="ncu-coa-prof-hero">
        <div style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;min-width:0;">
          <div>
            <div class="ncu-coa-lux-brand" style="font-size:13px;font-weight:500;">Nintavur Chess Union · Official Leadership &amp; Coaching Profile</div>
            <h2 style="margin:6px 0 0;font-size:30px;font-weight:600;letter-spacing:-0.025em;color:var(--text-primary,#0e0e10);line-height:1.1;">${escapeHtml(coach.name)}</h2>
            <div class="ncu-coa-lux-meta" style="font-size:13px;margin-top:8px;gap:10px;">
              <span style="font-weight:600;color:var(--text-primary,#0e0e10);">${escapeHtml(postLabel)}</span>
              <span class="ds-num">${escapeHtml(yearVal)}</span>
              ${Number(coach.fideRating) > 0 ? `<span class="ncu-coa-lux-star">&#9733; FIDE ${Number(coach.fideRating)}</span>` : ''}
              <span style="padding:3px 10px;border-radius:9999px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border,#d0d2d7);color:var(--text-secondary,#4f515a);font-size:12px;font-weight:600;">Tower Floor ${floorNum}</span>
            </div>
            ${(() => {
              const donList = Array.isArray(options.ncuFundDonations) ? options.ncuFundDonations : [];
              const donatedTotal = donList
                .filter(d => d && coachMatchesRecord(d, coach))
                .reduce((s, d) => s + (Math.max(0, Number(d.amount) || 0)), 0);
              return (coach.isContentCreator || (Array.isArray(coach.internationalCountries) && coach.internationalCountries.length > 0) || donatedTotal > 0) ? `
              <div style="margin-top:10px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
                ${renderChessCreatorBadgeHtml(coach, { compact: false })}
                ${renderInternationalFlagsBadgeHtml(coach.internationalCountries, { compact: false })}
                ${donatedTotal > 0 ? `<span class="ds-badge success" style="font-size:11.5px;">♥ Donated to NCU Funds: Rs. ${donatedTotal.toLocaleString()}</span>` : ''}
              </div>
              ` : '';
            })()}
          </div>

          <div class="ncu-coa-prof-hero-fields" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:12px;padding-top:12px;border-top:1px solid var(--border,#d0d2d7);font-size:13px;">
            <div style="min-width:0;word-break:break-word;"><div style="color:var(--text-secondary,#4f515a);font-size:11.5px;font-weight:600;">Branch Assignment</div><div style="font-weight:600;color:var(--text-primary,#0e0e10);margin-top:2px;">${escapeHtml(branchLabel)}</div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:var(--text-secondary,#4f515a);font-size:11.5px;font-weight:600;">Teaches / Specialization</div><div style="font-weight:600;color:var(--text-primary,#0e0e10);margin-top:2px;">${escapeHtml(coach.specialization || 'Chess Coaching')}</div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:var(--text-secondary,#4f515a);font-size:11.5px;font-weight:600;">FIDE Title &amp; ID</div><div style="font-weight:600;color:var(--text-primary,#0e0e10);margin-top:2px;">${escapeHtml(coach.fideTitle || 'FI')}${coach.fideId ? ` · #${escapeHtml(coach.fideId)}` : ''}</div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:var(--text-secondary,#4f515a);font-size:11.5px;font-weight:600;">Contact &amp; Email</div><div style="font-weight:600;color:var(--text-primary,#0e0e10);margin-top:2px;">${escapeHtml(coach.phone || '—')}${coach.email ? `<div style="font-size:12px;color:var(--info,#2456c9);">${escapeHtml(coach.email)}</div>` : ''}</div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:var(--text-secondary,#4f515a);font-size:11.5px;font-weight:600;">Daily Rate &amp; Base Salary</div><div class="ds-num" style="font-weight:700;color:var(--success,#137a48);margin-top:2px;">Rs. ${effDailyRate.toLocaleString()}/day <span style="font-weight:500;color:var(--text-secondary,#4f515a);">· Base Rs. ${estPay.toLocaleString()}</span></div></div>
            <div style="min-width:0;word-break:break-word;"><div style="color:var(--text-secondary,#4f515a);font-size:11.5px;font-weight:600;">Sessions Attended</div><div class="ds-num" style="font-weight:600;color:var(--info,#2456c9);margin-top:2px;">${profCoachStats.presentDays} Present · ${profCoachStats.attendanceRatePct}% · ${profCoachStats.presentHours}h (${myLogs.length} Logs)</div></div>
          </div>
        </div>

        <div class="ncu-coa-lux-photo ncu-coa-prof-hero-photo" style="height:245px;">
          ${coach.photoUrl
            ? `<img src="${escapeHtml(coach.photoUrl)}" alt="${escapeHtml(coach.name)}" />`
            : `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;">
                 <div style="width:72px;height:72px;border-radius:9999px;background:var(--action-bg,#111113);color:var(--action-text,#ffffff);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;">${escapeHtml(getCoachInitials(coach.name))}</div>
                 <span style="font-size:12px;font-weight:600;color:var(--text-secondary,#4f515a);">Click Edit to Upload Photo</span>
               </div>`
          }
        </div>
      </div>

      <!-- Coach Attendance Marking Card (Clean Flat Surface Design) -->
      <div class="ds-card" style="padding:18px 20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <div>
            <h3 style="margin:0;font-size:17px;font-weight:600;color:var(--text-primary);">Mark Coach Attendance &amp; Teaching Session</h3>
            <div class="ds-caption">Select a scheduled class day, confirm Time From–To and lesson topic, then mark Present, Half Day, or Absent.</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="ncu-glow-pill">1. Scheduled Class</span>
            <span class="ncu-glow-pill">2. Time From – To</span>
            <span class="ncu-glow-pill">3. What He Teaches</span>
          </div>
        </div>

        ${schedOptions.length === 0 ? `
          <div style="padding:18px;border-radius:14px;border:1px dashed var(--border);background:var(--surface-raised);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div>
              <div style="font-size:14px;font-weight:600;color:var(--danger,#c02b22);">No Scheduled Class Days Found</div>
              <div class="ds-caption" style="margin-top:2px;">Coach attendance can only be marked on scheduled class days. Create a class schedule first in Branches → Table &amp; Attendance.</div>
            </div>
            <button type="button" id="coa-prof-go-sched" class="ds-btn ds-btn-primary ds-btn-sm">
              ${Icon('calendar', { size: 13 })}<span>Schedule a Class →</span>
            </button>
          </div>
        ` : `
        <div class="ncu-glow-grid">
          <!-- Field 1: Scheduled Class Day Dropdown -->
          <div class="ncu-glow-box" id="coa-att-sched-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <label class="ncu-glow-lbl" for="coa-att-schedule">${Icon('calendar', { size: 13 })}<span>Scheduled Class Day *</span></label>
              <span id="coa-att-sched-badge" class="ds-badge ${activeOpt.isMarked ? (activeOpt.status === 'Present (Unpaid)' ? 'neutral' : 'success') : 'danger'}" style="font-size:11px;${activeOpt.status === 'Present (Unpaid)' ? 'background:rgba(124,58,237,0.16);color:#8b5cf6;border:1px solid rgba(124,58,237,0.38);' : ''}">
                ${activeOpt.isMarked ? `✓ Marked (${escapeHtml(activeOpt.status === 'Present (Unpaid)' ? 'Present · Unpaid · Rs. 0' : activeOpt.status)})` : '● Not Marked'}
              </span>
            </div>
            <select id="coa-att-schedule" class="ds-select ds-num" style="font-weight:600;">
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
                  ${activeOpt && activeOpt.sched.id === opt.sched.id ? 'selected' : ''}>
                  ${escapeHtml(opt.text)}
                </option>
              `).join('')}
            </select>
            <input type="hidden" id="coa-att-date" value="${escapeHtml(activeOpt.sched.date)}" />
            <input type="hidden" id="coa-att-log-id" value="${escapeHtml(activeOpt.matchedLog?.id || '')}" />
          </div>

          <!-- Field 2: Time From - To -->
          <div class="ncu-glow-box">
            <label class="ncu-glow-lbl">${Icon('clock', { size: 13 })}<span>Time From – To *</span></label>
            <div style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:6px;">
              <input id="coa-att-from" type="time" class="ds-input ds-num" value="${escapeHtml(activeOpt.timeFrom)}" style="font-weight:600;min-width:0;width:100%;" />
              <span style="font-size:12px;font-weight:600;color:var(--text-secondary);">–</span>
              <input id="coa-att-to" type="time" class="ds-input ds-num" value="${escapeHtml(activeOpt.timeTo)}" style="font-weight:600;min-width:0;width:100%;" />
            </div>
          </div>

          <!-- Field 3: What He Teaches -->
          <div class="ncu-glow-box">
            <label class="ncu-glow-lbl" for="coa-att-teaches">${Icon('award', { size: 13 })}<span>What He Teaches *</span></label>
            <input id="coa-att-teaches" type="text" class="ds-input" value="${escapeHtml(activeOpt.teaches)}" placeholder="e.g. Sicilian Defense, Endgame Mastery..." style="font-weight:600;" />
          </div>
        </div>

        <div style="display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-top:14px;padding-top:14px;border-top:1px solid var(--border,#d0d2d7);">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;flex:1 1 260px;min-width:0;width:100%;">
            <div style="min-width:0;">
              <label class="ds-caption" style="display:block;font-weight:600;margin-bottom:5px;">Status (Present / Half Day ÷2 / Unpaid Rs. 0 / Absent) *</label>
              <input type="hidden" id="coa-att-status" value="${defaultStatus}" />
              <div class="ui-seg" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%;padding:3px;">
                <button type="button" class="ui-seg-btn coa-status-choice-btn ${defaultStatus === 'Present' ? 'is-active' : ''}" data-status="Present" style="min-height:34px;font-size:11.5px;border-radius:9999px;">✓ Present</button>
                <button type="button" class="ui-seg-btn coa-status-choice-btn ${defaultStatus === 'Half Day' ? 'is-active' : ''}" data-status="Half Day" title="Half Day (50% of daily rate)" style="min-height:34px;font-size:11.5px;border-radius:9999px;">◐ Half Day</button>
                <button type="button" class="ui-seg-btn coa-status-choice-btn ${defaultStatus === 'Present (Unpaid)' ? 'is-active' : ''}" data-status="Present (Unpaid)" title="Present but Unpaid (Attended, Rs. 0 Salary)" style="min-height:34px;font-size:11.5px;border-radius:9999px;">○ Unpaid</button>
                <button type="button" class="ui-seg-btn coa-status-choice-btn ${defaultStatus === 'Absent' ? 'is-active' : ''}" data-status="Absent" style="min-height:34px;font-size:11.5px;border-radius:9999px;">✕ Absent</button>
              </div>
            </div>
            <div style="min-width:0;">
              <label class="ds-caption" style="display:block;font-weight:600;margin-bottom:5px;">Branch Location</label>
              <select id="coa-att-branch" class="ds-select" style="width:100%;">
                ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${(activeOpt.sched.branchId || coach.branchId) === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                <option value="">Nintavur Chess Union HQ</option>
              </select>
            </div>
          </div>
          ${canMarkCoachAttendance ? `
            <button type="button" id="coa-att-save-btn" class="ds-btn ds-btn-primary" style="font-weight:600;padding:0 20px;height:40px;">
              ${Icon('check', { size: 15 })}<span>${activeOpt.isMarked ? 'Update Coach Attendance' : 'Save Coach Attendance'}</span>
            </button>
          ` : `
            <button type="button" id="coa-prof-req-wa-btn" class="ds-btn ds-btn-primary" style="font-weight:700;padding:0 18px;height:40px;background:#25D366;border-color:#1ebe5d;color:#ffffff;">
              ${Icon('message-circle', { size: 15 })}<span>Request Attendance (${COACH_ATTENDANCE_REQUEST_WA_DISPLAY})</span>
            </button>
          `}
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
                  const stBg = log.status === 'Absent' ? 'rgba(239,68,68,0.14)' : log.status === 'Half Day' ? 'rgba(245,158,11,0.18)' : log.status === 'Present (Unpaid)' ? 'rgba(109,40,217,0.14)' : log.status === 'Late' ? 'rgba(245,158,11,0.16)' : 'rgba(16,185,129,0.16)';
                  const stFg = log.status === 'Absent' ? '#dc2626' : log.status === 'Half Day' ? '#d97706' : log.status === 'Present (Unpaid)' ? '#6d28d9' : log.status === 'Late' ? '#d97706' : '#059669';
                  return `
                    <tr>
                      <td><span class="ncu-glow-pill ds-num">${escapeHtml(log.date || '—')}</span></td>
                      <td><span class="ncu-glow-pill ds-num">${escapeHtml(log.timeFrom || '16:00')} – ${escapeHtml(log.timeTo || '18:00')}${dur ? ` (${dur})` : ''}</span></td>
                      <td><span class="ncu-glow-pill ncu-pill-teaches" title="${escapeHtml(log.teaches || '')}">${escapeHtml(log.teaches || 'Chess Coaching')}</span></td>
                      <td>${escapeHtml(log.branchName || 'HQ')}</td>
                      <td><span class="ds-badge ${log.status === 'Absent' ? 'danger' : (log.status === 'Half Day' || log.status === 'Late') ? 'warning' : log.status === 'Present (Unpaid)' ? 'neutral' : 'success'}" ${log.status === 'Present (Unpaid)' ? `style="background:rgba(109,40,217,0.14);color:#6d28d9;border:1px solid rgba(109,40,217,0.35);"` : ''}>${escapeHtml(log.status === 'Present (Unpaid)' ? 'Present · Unpaid' : (log.status || 'Present'))}</span></td>
                      <td style="text-align:right;">
                        ${canMarkCoachAttendance ? `
                          <button type="button" class="ds-btn ds-btn-ghost ds-btn-sm coa-att-del-btn" data-log-id="${escapeHtml(log.id)}" style="color:var(--ds-danger);padding:4px 8px;" title="Delete log">${Icon('trash', { size: 13 })}</button>
                        ` : `<span class="ds-caption" style="font-size:10.5px;">Locked</span>`}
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
  const canMarkCoachAttendance = options.canMarkCoachAttendance === true;
  const exportMonthYm = /^\d{4}-\d{2}$/.test(String(options.exportMonthYm || '')) ? options.exportMonthYm : new Date().toISOString().slice(0, 7);
  const lockedCoachIds = new Set((Array.isArray(options.lockedCoachIds) ? options.lockedCoachIds : []).map(String).filter(Boolean));
  const lockedCoachEmails = new Set((Array.isArray(options.lockedCoachEmails) ? options.lockedCoachEmails : []).map(e => String(e || '').toLowerCase().trim()).filter(Boolean));
  const dateStr = selectedDate || new Date().toISOString().slice(0, 10);
  const branchIdStr = String(activeBranch?.id || '');
  const branchNameLow = String(activeBranch?.name || '').toLowerCase().trim();
  const branchScheds = (Array.isArray(classSchedules) ? classSchedules : [])
    .filter(cs => cs && (!activeBranch || String(cs.branchId || '') === branchIdStr || (branchNameLow && String(cs.branchName || '').toLowerCase().trim() === branchNameLow)))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const globalSchedId = String(selectedScheduleByCoach?.__global || '');
  const activeSched = globalSchedId === '__custom_date__'
    ? null
    : ((globalSchedId && branchScheds.find(s => String(s.id) === globalSchedId))
      || branchScheds.find(s => s.date === dateStr)
      || branchScheds[0]
      || null);
  const activeDate = String(activeSched?.date || dateStr).slice(0, 10);
  const defaultFrom = activeSched?.startTime || '16:00';
  const defaultTo = activeSched?.endTime || '18:00';
  const defaultTeach = activeSched?.groupName || activeSched?.topic || 'Chess Coaching & Strategy';

  const branchLogs = coachLogs
    .filter(x => x && String(x.date || '').slice(0, 10) === activeDate && (!activeBranch || !x.branchId || String(x.branchId) === branchIdStr))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  const coachRows = coaches.map(c => {
    const exactSchedLog = activeSched
      ? coachLogs.find(x =>
          x && String(x.coachId) === String(c.id) &&
          String(x.date || '').slice(0, 10) === activeDate &&
          String(x.scheduleId || '') === String(activeSched.id)
        )
      : null;
    const matchedLog = exactSchedLog || coachLogs.find(x =>
      x && String(x.coachId) === String(c.id) &&
      String(x.date || '').slice(0, 10) === activeDate &&
      (!x.scheduleId || !activeSched) &&
      (!activeBranch || !x.branchId || String(x.branchId) === branchIdStr)
    ) || null;
    const isMarked = Boolean(matchedLog);
    const status = matchedLog?.status || 'Not Marked';
    return { coach: c, matchedLog, isMarked, status };
  });

  const presentCoaCount = coachRows.filter(r => r.isMarked && r.status === 'Present').length;
  const halfCoaCount = coachRows.filter(r => r.isMarked && r.status === 'Half Day').length;
  const unpaidCoaCount = coachRows.filter(r => r.isMarked && r.status === 'Present (Unpaid)').length;
  const absentCoaCount = coachRows.filter(r => r.isMarked && r.status === 'Absent').length;
  const unmarkedCoaCount = Math.max(0, coachRows.length - presentCoaCount - halfCoaCount - unpaidCoaCount - absentCoaCount);

  return `
    <div class="ds-card" style="padding:14px 16px;margin:0;width:100%;max-width:100%;min-width:0;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;overflow:hidden;">
      <!-- Clean Header + Summary Pills -->
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div style="min-width:0;">
          <h3 class="ds-section-title" style="margin:0;font-size:15px;">Coach Attendance — ${escapeHtml(activeBranch?.name || 'Academy')}</h3>
          <div class="ds-caption" style="margin-top:2px;">
            ${canMarkCoachAttendance
              ? 'Tap <b>P</b> (Present), <b>H</b> (Half Day · 50% Salary), <b>U</b> (Present · Unpaid Rs. 0), or <b>A</b> (Absent) for each coach.'
              : `Read-only for Branch Admin. Only Super Admin (<b>${COACH_ATTENDANCE_SUPER_ADMIN_EMAIL}</b>) can mark coach attendance — request on WhatsApp (<b>${COACH_ATTENDANCE_REQUEST_WA_DISPLAY}</b>).`
            }
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span class="ds-badge success" style="font-size:10.5px;">${presentCoaCount} Present</span>
          ${halfCoaCount > 0 ? `<span class="ds-badge warning" style="font-size:10.5px;">${halfCoaCount} Half Day</span>` : ''}
          ${unpaidCoaCount > 0 ? `<span class="ds-badge neutral" style="font-size:10.5px;background:rgba(109,40,217,0.14);color:#6d28d9;border:1px solid rgba(109,40,217,0.35);">${unpaidCoaCount} Unpaid</span>` : ''}
          <span class="ds-badge danger" style="font-size:10.5px;">${absentCoaCount} Absent</span>
          ${unmarkedCoaCount > 0 ? `<span class="ds-badge neutral" style="font-size:10.5px;">${unmarkedCoaCount} Pending</span>` : ''}
          ${canMarkCoachAttendance ? `
            <button type="button" id="br-add-assign-coach-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="height:28px;font-size:11.5px;font-weight:700;padding:0 10px;">
              ${Icon('user-plus', { size: 13 })}<span>Add / Assign Coach</span>
            </button>
          ` : `
            <span style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:8px;font-size:10.5px;font-weight:700;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.38);color:#d97706;">
              ${Icon('lock', { size: 11 })}<span>Super Admin Only</span>
            </span>
          `}
        </div>
      </div>
      ${!canMarkCoachAttendance ? `
        <div style="padding:10px 12px;border-radius:10px;background:rgba(37,211,102,0.08);border:1px solid rgba(37,211,102,0.32);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--ds-text);">
          <span><strong>Branch Admin Access:</strong> You can mark <b>Student Attendance</b> in the Students tab. Coach attendance is marked exclusively by Super Admin (<b>${COACH_ATTENDANCE_SUPER_ADMIN_EMAIL}</b>). Tap <b>Request Attendance</b> on a coach card to send a WhatsApp request to <b>${COACH_ATTENDANCE_REQUEST_WA_DISPLAY}</b> with the system link.</span>
        </div>
      ` : ''}

      <!-- Branch Monthly Coaches Attendance Export Bar -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
        <div style="font-size:12px;font-weight:700;color:var(--ds-text);">Monthly Coaches Attendance Export (${escapeHtml(activeBranch?.name || 'Branch')})</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <input type="month" id="br-coa-export-month" class="ds-input ds-num" value="${escapeHtml(exportMonthYm)}" style="height:32px;width:142px;font-size:12px;" aria-label="Select month for coach attendance export" />
          <button type="button" id="br-export-coa-pdf-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:32px;font-size:11.5px;font-weight:700;">
            ${Icon('file-text', { size: 13 })}<span>Export PDF</span>
          </button>
          <button type="button" id="br-export-coa-xls-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:32px;font-size:11.5px;font-weight:700;border-color:rgba(16,185,129,0.45);color:#059669;">
            ${Icon('download', { size: 13 })}<span>Export Excel</span>
          </button>
        </div>
      </div>

      <!-- Single Shared Session Bar (Class Day + Date + Time + Topic) -->
      <div id="br-coa-shared-bar" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);width:100%;box-sizing:border-box;">
        <div style="min-width:0;">
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Class Session / Date</label>
          ${branchScheds.length > 0 ? `
            <select id="br-coa-global-sched-sel" class="ds-select ds-num" style="height:32px;font-size:11.5px;font-weight:700;width:100%;">
              ${branchScheds.map(sc => {
                const anyMarked = coachLogs.some(l => l && String(l.date || '').slice(0, 10) === String(sc.date || '').slice(0, 10) && (String(l.scheduleId || '') === String(sc.id) || String(l.branchId || '') === branchIdStr));
                return `<option value="${escapeHtml(sc.id)}" data-date="${escapeHtml(sc.date)}" data-from="${escapeHtml(sc.startTime || '16:00')}" data-to="${escapeHtml(sc.endTime || '18:00')}" data-teaches="${escapeHtml(sc.groupName || sc.topic || '')}" ${activeSched && String(activeSched.id) === String(sc.id) ? 'selected' : ''}>${anyMarked ? '✓ ' : '● '}${escapeHtml(formatSchedDayLabel(sc.date))} · ${escapeHtml(sc.groupName || 'Class')}</option>`;
              }).join('')}
              <option value="__custom_date__" ${!activeSched ? 'selected' : ''}>Selected Date Only (${escapeHtml(formatSchedDayLabel(activeDate))})</option>
            </select>
          ` : `
            <input type="date" id="br-coa-global-date-inp" class="ds-input ds-num" value="${escapeHtml(activeDate)}" style="height:32px;font-size:11.5px;font-weight:700;width:100%;" />
          `}
        </div>
        ${branchScheds.length > 0 ? `
        <div style="min-width:0;">
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Attendance Date</label>
          <input type="date" id="br-coa-global-date-inp" class="ds-input ds-num" value="${escapeHtml(activeDate)}" style="height:32px;font-size:11.5px;font-weight:700;width:100%;" />
        </div>
        ` : ''}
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
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:10px;width:100%;">
          ${coachRows.map(({ coach: c, matchedLog, isMarked, status }) => {
            const isPres = isMarked && status === 'Present';
            const isHalf = isMarked && status === 'Half Day';
            const isUnpaid = isMarked && status === 'Present (Unpaid)';
            const isAbs = isMarked && status === 'Absent';
            const isLockedBranchAdmin = lockedCoachIds.has(String(c.id || '')) || (c.email && lockedCoachEmails.has(String(c.email).toLowerCase().trim()));
            return `
              <div class="br-coa-att-row" data-coach-id="${escapeHtml(c.id)}" style="padding:11px 13px;border-radius:14px;border:1px solid ${isPres ? 'rgba(16,185,129,0.45)' : isHalf ? 'rgba(245,158,11,0.48)' : isUnpaid ? 'rgba(109,40,217,0.44)' : isAbs ? 'rgba(239,68,68,0.42)' : 'var(--ds-border)'};background:${isPres ? 'rgba(16,185,129,0.06)' : isHalf ? 'rgba(245,158,11,0.07)' : isUnpaid ? 'rgba(109,40,217,0.06)' : isAbs ? 'rgba(239,68,68,0.05)' : 'var(--ds-surface-2)'};display:flex;flex-direction:column;gap:9px;min-width:0;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:9px;min-width:0;">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                    <div style="width:40px;height:40px;border-radius:11px;overflow:hidden;border:1.5px solid rgba(181,148,91,0.6);background:#111722;display:flex;align-items:center;justify-content:center;color:#e2c179;font-weight:900;font-size:13px;flex-shrink:0;">
                      ${c.photoUrl ? `<img src="${escapeHtml(c.photoUrl)}" alt="${escapeHtml(c.name)}" style="width:100%;height:100%;object-fit:cover;" />` : escapeHtml(getCoachInitials(c.name))}
                    </div>
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);line-height:1.25;word-break:break-word;" title="${escapeHtml(c.name)}">${escapeHtml(c.name)}</div>
                      <div class="ds-caption" style="font-size:11px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.post || 'Coach')}</div>
                    </div>
                  </div>
                  <div style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
                    <button type="button" class="br-coa-wa-btn" data-coach-id="${escapeHtml(c.id)}" data-status="${escapeHtml(status)}" data-date="${escapeHtml(activeDate)}" title="Send real attendance stats & missed classes on WhatsApp to ${escapeHtml(c.name)}" aria-label="WhatsApp ${escapeHtml(c.name)}" style="width:32px;height:32px;border-radius:9999px;border:1px solid #1ebe5d;background:#25D366;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 3px 8px rgba(37,211,102,0.28);">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .11 5.36.11 11.95c0 2.1.55 4.16 1.6 5.97L0 24l6.25-1.64a11.9 11.9 0 0 0 5.81 1.48h.01c6.58 0 11.94-5.36 11.94-11.95 0-3.19-1.24-6.19-3.49-8.41ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.71.97.99-3.61-.24-.37a9.86 9.86 0 0 1-1.52-5.25c0-5.45 4.43-9.88 9.88-9.88 2.64 0 5.12 1.03 6.98 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.43 9.84-9.87 9.84Zm5.42-7.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51-.17-.01-.37-.01-.57-.01s-.52.07-.8.37c-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></svg>
                    </button>
                    ${canOpenProfile ? `
                      <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm br-coa-open-profile-btn" data-coach-id="${escapeHtml(c.id)}" title="Open Coach Profile" aria-label="Open ${escapeHtml(c.name)} Profile" style="width:32px;height:32px;padding:0;justify-content:center;flex-shrink:0;">
                        ${Icon('user', { size: 14 })}
                      </button>
                    ` : ''}
                  </div>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:1px solid var(--ds-border);flex-wrap:wrap;">
                  <span style="font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;white-space:nowrap;background:${isPres ? 'rgba(16,185,129,0.16)' : isHalf ? 'rgba(245,158,11,0.18)' : isUnpaid ? 'rgba(109,40,217,0.15)' : isAbs ? 'rgba(239,68,68,0.16)' : 'var(--ds-surface)'};color:${isPres ? '#059669' : isHalf ? '#d97706' : isUnpaid ? '#6d28d9' : isAbs ? '#dc2626' : 'var(--ds-text-muted)'};border:1px solid ${isPres ? 'rgba(16,185,129,0.4)' : isHalf ? 'rgba(245,158,11,0.45)' : isUnpaid ? 'rgba(109,40,217,0.42)' : isAbs ? 'rgba(239,68,68,0.4)' : 'var(--ds-border)'};">
                    ${isPres ? 'Present' : isHalf ? 'Half Day (÷2)' : isUnpaid ? 'Unpaid · Rs. 0' : isAbs ? 'Absent' : 'Not Marked'}
                  </span>
                  <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                    ${!canMarkCoachAttendance ? `
                      <button type="button" class="br-coa-req-wa-btn" data-coach-id="${escapeHtml(c.id)}" data-status="${escapeHtml(status)}" data-date="${escapeHtml(activeDate)}" title="Request attendance on WhatsApp (${COACH_ATTENDANCE_REQUEST_WA_DISPLAY}) with system link" style="display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 11px;border-radius:9999px;font-size:11px;font-weight:800;cursor:pointer;border:1px solid #1ebe5d;background:#25D366;color:#ffffff;white-space:nowrap;box-shadow:0 3px 8px rgba(37,211,102,0.28);">
                        ${Icon('message-circle', { size: 13 })}<span>Request Attendance</span>
                      </button>
                    ` : isLockedBranchAdmin ? `
                      <span title="Only a Super Admin can mark a Branch Admin's attendance" style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:8px;font-size:10.5px;font-weight:700;background:rgba(100,116,139,0.12);border:1px solid var(--ds-border);color:var(--ds-text-muted);white-space:nowrap;">
                        ${Icon('lock', { size: 11 })}<span>Super Admin Only</span>
                      </span>
                    ` : `
                      <button type="button" class="br-coa-act-btn" data-coach-id="${escapeHtml(c.id)}" data-status="Present" data-log-id="${escapeHtml(matchedLog?.id || '')}" title="Mark Present (Full Day Salary)" aria-label="Mark ${escapeHtml(c.name)} Present" style="width:32px;height:32px;border-radius:9999px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${isPres ? 'var(--success,#137a48)' : 'var(--border,#d0d2d7)'};background:${isPres ? 'var(--success,#137a48)' : 'var(--surface-raised,#f2f3f5)'};color:${isPres ? '#ffffff' : 'var(--text-primary,#0e0e10)'};transition:all 0.14s ease;">
                        P
                      </button>
                      <button type="button" class="br-coa-act-btn" data-coach-id="${escapeHtml(c.id)}" data-status="Half Day" data-log-id="${escapeHtml(matchedLog?.id || '')}" title="Mark Half Day (50% Daily Salary ÷ 2)" aria-label="Mark ${escapeHtml(c.name)} Half Day" style="width:32px;height:32px;border-radius:9999px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${isHalf ? 'var(--warning,#8a5a00)' : 'var(--border,#d0d2d7)'};background:${isHalf ? 'var(--warning,#8a5a00)' : 'var(--surface-raised,#f2f3f5)'};color:${isHalf ? '#ffffff' : 'var(--text-primary,#0e0e10)'};transition:all 0.14s ease;">
                        H
                      </button>
                      <button type="button" class="br-coa-act-btn" data-coach-id="${escapeHtml(c.id)}" data-status="Present (Unpaid)" data-log-id="${escapeHtml(matchedLog?.id || '')}" title="Mark Present (Unpaid — Attended class, Rs. 0 Salary)" aria-label="Mark ${escapeHtml(c.name)} Present (Unpaid)" style="width:32px;height:32px;border-radius:9999px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${isUnpaid ? '#6d28d9' : 'var(--border,#d0d2d7)'};background:${isUnpaid ? '#6d28d9' : 'var(--surface-raised,#f2f3f5)'};color:${isUnpaid ? '#ffffff' : 'var(--text-primary,#0e0e10)'};transition:all 0.14s ease;">
                        U
                      </button>
                      <button type="button" class="br-coa-act-btn" data-coach-id="${escapeHtml(c.id)}" data-status="Absent" data-log-id="${escapeHtml(matchedLog?.id || '')}" title="Mark Absent" aria-label="Mark ${escapeHtml(c.name)} Absent" style="width:32px;height:32px;border-radius:9999px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${isAbs ? 'var(--danger,#c02b22)' : 'var(--border,#d0d2d7)'};background:${isAbs ? 'var(--danger,#c02b22)' : 'var(--surface-raised,#f2f3f5)'};color:${isAbs ? '#ffffff' : 'var(--text-primary,#0e0e10)'};transition:all 0.14s ease;">
                        A
                      </button>
                      ${(() => {
                        const penAmt = Math.max(0, Number(matchedLog?.penaltyAmountLkr) || 0);
                        return `
                          <button type="button" class="br-coa-penalty-btn" data-coach-id="${escapeHtml(c.id)}" data-log-id="${escapeHtml(matchedLog?.id || '')}" data-date="${escapeHtml(activeDate)}" title="${penAmt > 0 ? `Edit penalty (−Rs. ${penAmt.toLocaleString()})` : 'Apply penalty deduction for this day with reason'}" style="height:32px;padding:0 9px;border-radius:9999px;font-size:10.5px;font-weight:800;cursor:pointer;white-space:nowrap;border:1px solid ${penAmt > 0 ? '#ef4444' : 'rgba(239,68,68,0.4)'};background:${penAmt > 0 ? 'rgba(239,68,68,0.18)' : 'var(--surface-raised,#f2f3f5)'};color:${penAmt > 0 ? '#ef4444' : 'var(--text-primary,#0e0e10)'};transition:all 0.14s ease;">
                            ${penAmt > 0 ? `−Rs. ${penAmt.toLocaleString()}` : 'Penalty'}
                          </button>
                        `;
                      })()}
                    `}
                  </div>
                </div>
                ${Number(matchedLog?.penaltyAmountLkr) > 0 ? `
                  <div style="padding:6px 10px;border-radius:9px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:#ef4444;">
                    <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;"><strong>Penalty: −Rs. ${Number(matchedLog.penaltyAmountLkr).toLocaleString()}</strong>${matchedLog.penaltyReason ? ` · ${escapeHtml(matchedLog.penaltyReason)}` : ''}</span>
                  </div>
                ` : ''}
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
                <span class="ds-badge ${log.status === 'Absent' ? 'danger' : log.status === 'Half Day' ? 'warning' : log.status === 'Present (Unpaid)' ? 'neutral' : 'success'}" style="font-size:10px;flex-shrink:0;${log.status === 'Present (Unpaid)' ? 'background:rgba(109,40,217,0.14);color:#6d28d9;border:1px solid rgba(109,40,217,0.35);' : ''}">${escapeHtml(log.status === 'Present (Unpaid)' ? 'Unpaid · Rs. 0' : (log.status || 'Present'))}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}
