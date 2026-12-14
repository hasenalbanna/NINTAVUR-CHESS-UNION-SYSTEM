// ==========================================================================
// NINTAVUR CHESS UNION — PORTAL ANALYTICS UI & DATA VISUALIZATIONS
// Paired Comparison Bar Chart • Recent Activity Feed • 5-Tile KPI Strip •
// Interactive GitHub-Style Activity Heatmap • Detailed Attendance Table
// 100% Real System Data — Adapted cleanly for Coach & Student Portals
// ==========================================================================
import { escapeHtml } from './helpers.js';
import { Icon } from './uiSystem.js';

export const PORTAL_ANALYTICS_STYLES = `
  .ncu-3bento {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
  }
  .ncu-analytics-row {
    display: grid;
    grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
    gap: 14px;
    align-items: stretch;
  }
  .ncu-5tile-strip {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
  }
  .ncu-tile-card {
    position: relative;
    overflow: hidden;
    border-radius: 14px;
    padding: 15px 16px;
    color: #ffffff;
    box-shadow: 0 10px 24px -8px rgba(2, 6, 23, 0.35);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 102px;
    transition: transform 0.16s ease, box-shadow 0.16s ease;
  }
  .ncu-tile-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 14px 28px -8px rgba(2, 6, 23, 0.45);
  }
  .ncu-tile-obsidian { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); }
  .ncu-tile-sky { background: linear-gradient(135deg, #0284c7 0%, #2563eb 100%); }
  .ncu-tile-indigo { background: linear-gradient(135deg, #3b82f6 0%, #4f46e5 100%); }
  .ncu-tile-violet { background: linear-gradient(135deg, #7c3aed 0%, #9333ea 100%); }
  .ncu-tile-emerald { background: linear-gradient(135deg, #059669 0%, #10b981 100%); }
  .ncu-tile-wm {
    position: absolute;
    right: -8px;
    bottom: -10px;
    opacity: 0.14;
    pointer-events: none;
  }
  .ncu-hm-shell {
    border-radius: 14px;
    padding: 14px 16px;
    border: 1px solid rgba(16, 185, 129, 0.28);
    background: var(--ds-surface-2);
  }
  .ncu-hm-scroll {
    overflow-x: auto;
    padding-bottom: 4px;
  }
  .ncu-pill-tabs {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 5px;
    border-radius: 999px;
    background: var(--ds-surface);
    border: 1px solid var(--ds-border);
    margin: 0 auto;
    box-shadow: 0 4px 14px rgba(2, 6, 23, 0.06);
  }
  .ncu-pill-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 16px;
    border-radius: 999px;
    border: none;
    background: transparent;
    color: var(--ds-text-muted);
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s ease;
    white-space: nowrap;
  }
  .ncu-pill-tab:hover {
    color: var(--ds-text);
    background: var(--ds-surface-2);
  }
  .ncu-pill-tab.is-active {
    background: linear-gradient(135deg, #059669, #10b981);
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.32);
  }
  .ncu-hist-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12.5px;
  }
  .ncu-hist-table th {
    text-align: left;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--ds-text-muted);
    padding: 10px 12px;
    background: var(--ds-surface-2);
    border-bottom: 1px solid var(--ds-border);
    white-space: nowrap;
  }
  .ncu-hist-table td {
    padding: 10px 12px;
    border-bottom: 1px solid var(--ds-border);
    color: var(--ds-text);
    vertical-align: middle;
  }
  .ncu-hist-table tr:last-child td {
    border-bottom: none;
  }
  @media (max-width: 1024px) {
    .ncu-3bento { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .ncu-5tile-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .ncu-analytics-row { grid-template-columns: 1fr; }
  }
  @media (max-width: 680px) {
    .ncu-3bento { grid-template-columns: 1fr; gap: 10px; }
    .ncu-5tile-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .ncu-tile-card { min-height: 88px; padding: 12px 13px; }
    .ncu-pill-tabs { width: 100%; border-radius: 14px; justify-content: center; }
    .ncu-pill-tab { padding: 6px 11px; font-size: 11.5px; }
  }
`;

export function formatPureDate(dateStr) {
  if (!dateStr) return '—';
  const clean = String(dateStr).slice(0, 10);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(clean) ? new Date(`${clean}T00:00:00`) : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return clean;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatShortMonthDay(dateStr) {
  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  if (!dateStr) return { mon: 'LOG', day: '--' };
  const clean = String(dateStr).slice(0, 10);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(clean) ? new Date(`${clean}T00:00:00`) : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return { mon: 'LOG', day: '--' };
  return { mon: MONTHS[d.getMonth()], day: String(d.getDate()).padStart(2, '0') };
}

/**
 * 5 Vibrant Gradient KPI Tiles
 */
export function renderFiveMetricTilesHtml(tiles = []) {
  return `
    <section class="ncu-5tile-strip" aria-label="Key portal metrics">
      ${tiles.map(t => `
        <div class="ncu-tile-card ${escapeHtml(t.themeClass || 'ncu-tile-obsidian')}">
          <div class="ncu-tile-wm">${Icon(t.icon || 'calendar-check', { size: 54, color: '#ffffff' })}</div>
          <div style="display:flex;align-items:center;gap:6px;font-size:10.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:rgba(255,255,255,0.92);">
            ${Icon(t.icon || 'activity', { size: 13, color: '#ffffff' })}
            <span>${escapeHtml(t.label)}</span>
          </div>
          <div class="ds-num" style="font-size:24px;font-weight:900;line-height:1.1;margin:8px 0 4px;color:#ffffff;position:relative;z-index:1;">
            ${escapeHtml(String(t.value))}
          </div>
          <div style="font-size:11px;font-weight:600;color:rgba(255,255,255,0.82);position:relative;z-index:1;">
            ${escapeHtml(t.sub || '')}
          </div>
        </div>
      `).join('')}
    </section>
  `;
}

/**
 * Paired Rounded Bar Chart: Branch Avg vs You
 */
export function renderComparisonChartCardHtml({
  title = 'Attendance & Performance',
  baselineName = 'Branch Avg',
  youName = 'You',
  metrics = [],
  baselineNote = ''
}) {
  const getBarPalette = (pct) => {
    const p = Number(pct) || 0;
    if (p >= 80) return { fill: 'linear-gradient(180deg, #3b82f6 0%, #2563eb 100%)', text: '#2563eb' };
    if (p >= 60) return { fill: 'linear-gradient(180deg, #fbbf24 0%, #f59e0b 100%)', text: '#d97706' };
    return { fill: 'linear-gradient(180deg, #f87171 0%, #ef4444 100%)', text: '#dc2626' };
  };

  return `
    <section class="ds-card" style="padding:18px 20px;display:flex;flex-direction:column;justify-content:space-between;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="ds-icon-chip primary" style="width:32px;height:32px;border-radius:9px;">
            ${Icon('bar-chart', { size: 16 })}
          </div>
          <h3 style="margin:0;font-size:15.5px;font-weight:800;color:var(--ds-text);">${escapeHtml(title)}</h3>
        </div>
        <div style="display:flex;align-items:center;gap:12px;font-size:11px;font-weight:700;color:var(--ds-text-muted);">
          <span style="display:inline-flex;align-items:center;gap:5px;">
            <span style="width:9px;height:9px;border-radius:3px;border:1.5px solid #10b981;background:rgba(16,185,129,0.16);display:inline-block;"></span>
            <span>${escapeHtml(baselineName)}</span>
          </span>
          <span style="display:inline-flex;align-items:center;gap:5px;">
            <span style="width:9px;height:9px;border-radius:3px;background:#3b82f6;display:inline-block;"></span>
            <span>${escapeHtml(youName)}</span>
          </span>
        </div>
      </div>

      <div style="position:relative;padding-left:30px;padding-top:18px;padding-bottom:8px;">
        <!-- Y-axis gridlines -->
        ${[100, 75, 50, 25, 0].map(tick => `
          <div style="position:relative;height:36px;border-top:1px dashed ${tick === 0 ? 'var(--ds-border-strong,var(--ds-border))' : 'var(--ds-border)'};${tick === 0 ? 'height:0;' : ''}">
            <span class="ds-num" style="position:absolute;left:-30px;top:-7px;font-size:10px;color:var(--ds-text-muted);width:24px;text-align:right;">${tick}</span>
          </div>
        `).join('')}

        <!-- Paired vertical bars overlay -->
        <div style="position:absolute;left:36px;right:8px;top:18px;height:144px;display:grid;grid-template-columns:repeat(${Math.max(1, metrics.length)},minmax(0,1fr));gap:16px;align-items:end;">
          ${metrics.map(m => {
            const avg = Math.max(0, Math.min(100, Math.round(Number(m.avg) || 0)));
            const you = Math.max(0, Math.min(100, Math.round(Number(m.you) || 0)));
            const pal = getBarPalette(you);
            const avgH = Math.max(4, Math.round((avg / 100) * 144));
            const youH = Math.max(4, Math.round((you / 100) * 144));
            return `
              <div style="display:flex;align-items:flex-end;justify-content:center;gap:6px;height:144px;">
                <div style="display:flex;flex-direction:column;align-items:center;gap:3px;">
                  <span class="ds-num" style="font-size:10.5px;font-weight:700;color:#10b981;">${avg}%</span>
                  <div title="${escapeHtml(baselineName)}: ${avg}%" style="width:26px;max-width:100%;height:${avgH}px;border-radius:7px 7px 3px 3px;background:rgba(16,185,129,0.16);border:1.5px solid #10b981;transition:height 0.25s ease;"></div>
                </div>
                <div style="display:flex;flex-direction:column;align-items:center;gap:3px;">
                  <span class="ds-num" style="font-size:11px;font-weight:800;color:${pal.text};">${you}%</span>
                  <div title="${escapeHtml(youName)}: ${you}%" style="width:26px;max-width:100%;height:${youH}px;border-radius:7px 7px 3px 3px;background:${pal.fill};box-shadow:0 4px 10px rgba(37,99,235,0.22);transition:height 0.25s ease;"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Category labels under baseline -->
        <div style="display:grid;grid-template-columns:repeat(${Math.max(1, metrics.length)},minmax(0,1fr));gap:16px;margin-top:8px;padding-left:6px;text-align:center;">
          ${metrics.map(m => `
            <div>
              <div style="font-size:12px;font-weight:700;color:var(--ds-text);">${escapeHtml(m.label)}</div>
              ${m.hint ? `<div class="ds-caption ds-num" style="font-size:10px;">${escapeHtml(m.hint)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>

      <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--ds-border);display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;">
        ${baselineNote ? `<div class="ds-caption" style="font-size:11px;">${escapeHtml(baselineNote)}</div>` : ''}
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center;font-size:10.5px;color:var(--ds-text-muted);font-weight:600;">
          <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:7px;height:7px;border-radius:999px;background:#2563eb;"></span>&ge;80% Good</span>
          <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:7px;height:7px;border-radius:999px;background:#f59e0b;"></span>60–79% Moderate</span>
          <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:7px;height:7px;border-radius:999px;background:#ef4444;"></span>&lt;60% Low</span>
        </div>
      </div>
    </section>
  `;
}

/**
 * Recent Activity Card (Compact timeline matching reference)
 */
export function renderRecentActivityCardHtml({ title = 'Recent Activity', items = [] }) {
  return `
    <section class="ds-card" style="padding:18px 20px;display:flex;flex-direction:column;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="ds-icon-chip" style="width:32px;height:32px;border-radius:9px;background:rgba(139,92,246,0.14);color:#7c3aed;">
            ${Icon('activity', { size: 16 })}
          </div>
          <h3 style="margin:0;font-size:15.5px;font-weight:800;color:var(--ds-text);">${escapeHtml(title)}</h3>
        </div>
        <span class="ds-caption ds-num">${items.length} recent</span>
      </div>

      ${items.length === 0 ? `
        <div style="padding:28px 14px;border-radius:10px;background:var(--ds-surface-2);text-align:center;color:var(--ds-text-muted);font-size:12.5px;">
          No activity logged yet. Attendance sessions and schedules appear here live.
        </div>
      ` : `
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${items.slice(0, 6).map(item => {
            const md = formatShortMonthDay(item.date);
            const st = String(item.status || 'Logged');
            const stLower = st.toLowerCase();
            const pillStyle = stLower === 'present' || stLower === 'paid' || stLower === 'approved'
              ? 'background:rgba(16,185,129,0.14);color:#059669;border:1px solid rgba(16,185,129,0.3);'
              : stLower === 'absent' || stLower === 'due' || stLower === 'rejected'
                ? 'background:rgba(239,68,68,0.14);color:#dc2626;border:1px solid rgba(239,68,68,0.3);'
                : 'background:rgba(245,158,11,0.14);color:#d97706;border:1px solid rgba(245,158,11,0.3);';
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:11px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                  <div style="width:36px;height:36px;border-radius:9px;background:rgba(37,99,235,0.1);border:1px solid rgba(37,99,235,0.22);display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;line-height:1.05;">
                    <span style="font-size:8.5px;font-weight:800;color:#2563eb;">${escapeHtml(md.mon)}</span>
                    <span class="ds-num" style="font-size:12px;font-weight:900;color:var(--ds-text);">${escapeHtml(md.day)}</span>
                  </div>
                  <div style="min-width:0;">
                    <div style="font-size:12.5px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.title)}</div>
                    <div class="ds-caption ds-num" style="font-size:11px;">${escapeHtml(item.sub || '')}</div>
                  </div>
                </div>
                <span style="padding:3px 9px;border-radius:999px;font-size:10.5px;font-weight:800;flex-shrink:0;${pillStyle}">${escapeHtml(st)}</span>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </section>
  `;
}

/**
 * GitHub-Style Activity Heatmap built 100% from real daily class & attendance dates
 */
export function renderAttendanceHeatmapCardHtml({
  title = 'Class & Attendance Activity Heatmap',
  subtitle = 'Visualize daily class sessions and attendance from your start date',
  summaryPill = '0 attended',
  dayMap = new Map(),
  startDate = '',
  maxWeeks = 26
}) {
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayIso = toIso(today);

  // Determine earliest real start date from explicit startDate prop & logged dayMap entries
  const candidateDates = [];
  if (startDate && /^\d{4}-\d{2}-\d{2}/.test(String(startDate))) {
    candidateDates.push(String(startDate).slice(0, 10));
  }
  if (dayMap instanceof Map) {
    dayMap.forEach((_, k) => {
      if (k && /^\d{4}-\d{2}-\d{2}/.test(k) && k <= todayIso) candidateDates.push(k.slice(0, 10));
    });
  }
  candidateDates.sort();
  const effectiveStartIso = candidateDates[0] || `${todayIso.slice(0, 7)}-01`;
  const effectiveStart = new Date(`${effectiveStartIso}T00:00:00`);
  if (Number.isNaN(effectiveStart.getTime())) effectiveStart.setTime(today.getTime());
  effectiveStart.setHours(0, 0, 0, 0);

  // Clamp if older than maxWeeks ago
  const currentWeekMon = new Date(today);
  currentWeekMon.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const earliestAllowedMon = new Date(currentWeekMon);
  earliestAllowedMon.setDate(currentWeekMon.getDate() - ((maxWeeks - 1) * 7));

  const startWeekMon = new Date(effectiveStart);
  startWeekMon.setDate(effectiveStart.getDate() - ((effectiveStart.getDay() + 6) % 7));
  const gridStart = startWeekMon < earliestAllowedMon ? earliestAllowedMon : startWeekMon;

  const totalDaysSpan = Math.round((currentWeekMon - gridStart) / 86400000);
  const weeksCount = Math.max(1, Math.floor(totalDaysSpan / 7) + 1);
  const cellPx = weeksCount <= 8 ? 20 : weeksCount <= 14 ? 17 : 15;

  const weeks = [];
  const cursor = new Date(gridStart);
  for (let w = 0; w < weeksCount; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const iso = toIso(cursor);
      const isFuture = cursor > today;
      const isBeforeStart = cursor < effectiveStart;
      const entry = (!isFuture && !isBeforeStart && dayMap instanceof Map) ? dayMap.get(iso) : null;
      col.push({
        iso,
        monthIdx: cursor.getMonth(),
        dayNum: cursor.getDate(),
        isFuture,
        isBeforeStart,
        entry
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(col);
  }

  const getCellStyle = (cell) => {
    if (cell.isFuture || cell.isBeforeStart) return 'background:transparent;border:1px solid transparent;';
    if (!cell.entry) return 'background:var(--ds-surface);border:1px solid var(--ds-border);';
    const st = String(cell.entry.status || '').toLowerCase();
    if (st === 'present') return 'background:#16a34a;border:1px solid #15803d;';
    if (st === 'special') return 'background:#7c3aed;border:1px solid #6d28d9;';
    if (st === 'partial' || st === 'late') return 'background:#f59e0b;border:1px solid #d97706;';
    if (st === 'absent' || st === 'unmarked') return 'background:#ef4444;border:1px solid #dc2626;';
    return 'background:#3b82f6;border:1px solid #2563eb;';
  };

  let lastMonthSeen = -1;

  return `
    <section class="ds-card" style="padding:18px 20px;">
      <div style="margin-bottom:12px;">
        <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">${escapeHtml(title)}</h3>
        <p class="ds-caption" style="margin:2px 0 0;">${escapeHtml(subtitle)}</p>
      </div>

      <div class="ncu-hm-shell">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:32px;height:32px;border-radius:9px;background:#16a34a;color:#ffffff;display:flex;align-items:center;justify-content:center;">
              ${Icon('calendar-check', { size: 16, color: '#ffffff' })}
            </div>
            <div>
              <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">Daily Class Activity</div>
              <div class="ds-caption ds-num">From ${escapeHtml(formatPureDate(effectiveStartIso))} &ndash; ${escapeHtml(formatPureDate(todayIso))}</div>
            </div>
          </div>
          <span style="padding:4px 10px;border-radius:999px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.35);color:#059669;font-size:11.5px;font-weight:800;" class="ds-num">${escapeHtml(summaryPill)}</span>
        </div>

        <div class="ncu-hm-scroll">
          <div style="display:inline-flex;flex-direction:column;gap:4px;min-width:max-content;">
            <!-- Month header row -->
            <div style="display:grid;grid-template-columns:28px repeat(${weeks.length},${cellPx}px);gap:4px;align-items:end;margin-bottom:2px;">
              <span></span>
              ${weeks.map(col => {
                const mo = col[0].monthIdx;
                const showMo = mo !== lastMonthSeen;
                lastMonthSeen = mo;
                return `<span style="font-size:9.5px;font-weight:700;color:var(--ds-text-muted);white-space:nowrap;">${showMo ? MONTHS[mo] : ''}</span>`;
              }).join('')}
            </div>

            <!-- 7 Weekday Rows -->
            ${[0, 1, 2, 3, 4, 5, 6].map(rowIdx => {
              const rowLabel = rowIdx === 0 ? 'Mon' : rowIdx === 2 ? 'Wed' : rowIdx === 4 ? 'Fri' : '';
              return `
                <div style="display:grid;grid-template-columns:28px repeat(${weeks.length},${cellPx}px);gap:4px;align-items:center;">
                  <span style="font-size:9.5px;font-weight:600;color:var(--ds-text-muted);">${rowLabel}</span>
                  ${weeks.map(col => {
                    const cell = col[rowIdx];
                    const tip = cell.entry
                      ? `${formatPureDate(cell.iso)} • ${cell.entry.tooltip}`
                      : (cell.isFuture || cell.isBeforeStart ? '' : `${formatPureDate(cell.iso)} • No class`);
                    return `<div class="ncu-hm-cell" data-hm-tip="${escapeHtml(tip)}" title="${escapeHtml(tip)}" style="width:${cellPx}px;height:${cellPx}px;border-radius:4px;cursor:${cell.entry ? 'pointer' : 'default'};transition:transform 0.1s ease;${getCellStyle(cell)}"></div>`;
                  }).join('')}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding-top:8px;border-top:1px solid var(--ds-border);flex-wrap:wrap;font-size:11px;color:var(--ds-text-muted);">
          <span class="ncu-hm-readout">Hover or tap any square to inspect that day's session</span>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:2px;background:var(--ds-surface);border:1px solid var(--ds-border);"></span>None</span>
            <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:2px;background:#16a34a;"></span>Present</span>
            <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:2px;background:#7c3aed;"></span>Special</span>
            <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:2px;background:#ef4444;"></span>Absent</span>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function bindHeatmapReadout(container) {
  if (!container) return;
  const readout = container.querySelector('.ncu-hm-readout');
  if (!readout) return;
  container.querySelectorAll('.ncu-hm-cell').forEach(cell => {
    const show = () => {
      const tip = cell.dataset.hmTip;
      if (tip) readout.textContent = tip;
    };
    cell.addEventListener('mouseenter', show);
    cell.addEventListener('click', show);
  });
}
