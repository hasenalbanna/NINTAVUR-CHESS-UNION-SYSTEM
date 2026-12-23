// ==========================================================================
// NINTAVUR CHESS UNION — PORTAL ANALYTICS UI & DATA VISUALIZATIONS
// Paired Comparison Bar Chart • Recent Activity Feed • 5-Tile KPI Strip •
// Interactive GitHub-Style Activity Heatmap • Detailed Attendance Table
// 100% Real System Data — Adapted cleanly for Coach & Student Portals
// ==========================================================================
import { escapeHtml } from './helpers.js';
import { Icon } from './uiSystem.js';

export const PORTAL_ANALYTICS_STYLES = `
  @keyframes ncuStreamIn {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .ncu-stream-in {
    animation: ncuStreamIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  @keyframes ncuShimmerPulse {
    0%, 100% { opacity: 0.45; }
    50% { opacity: 0.85; }
  }
  .ncu-skel-box {
    border-radius: 14px;
    background: var(--ds-surface-2, #e2e8f0);
    border: 1px solid var(--ds-border, rgba(148,163,184,0.25));
    animation: ncuShimmerPulse 1.15s ease-in-out infinite;
  }
  @keyframes ncuCardShineSweep {
    0% { transform: translateX(-140%) skewX(-22deg); }
    42%, 100% { transform: translateX(240%) skewX(-22deg); }
  }
  @keyframes ncuCardBorderGlow {
    0%, 100% {
      box-shadow:
        0 22px 48px -14px rgba(2, 6, 23, 0.58),
        0 0 0 1px rgba(255, 255, 255, 0.22),
        0 0 26px -4px rgba(251, 191, 36, 0.22),
        inset 0 1px 0 rgba(255, 255, 255, 0.36);
    }
    50% {
      box-shadow:
        0 24px 52px -12px rgba(2, 6, 23, 0.64),
        0 0 0 1px rgba(255, 255, 255, 0.36),
        0 0 36px -2px rgba(56, 189, 248, 0.32),
        inset 0 1px 0 rgba(255, 255, 255, 0.5);
    }
  }
  .ncu-portal-hero {
    position: relative;
    overflow: hidden;
    border-radius: 18px;
    padding: 22px 24px;
    color: #f8fafc;
    box-shadow:
      0 22px 48px -14px rgba(2, 6, 23, 0.58),
      0 0 0 1px rgba(255, 255, 255, 0.22),
      0 0 26px -4px rgba(251, 191, 36, 0.22),
      inset 0 1px 0 rgba(255, 255, 255, 0.36);
    animation: ncuCardBorderGlow 5.5s ease-in-out infinite;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    flex-wrap: wrap;
    box-sizing: border-box;
    isolation: isolate;
  }
  .ncu-portal-hero::before {
    content: '';
    position: absolute;
    top: -20%;
    left: 0;
    width: 48%;
    height: 140%;
    background: linear-gradient(
      110deg,
      rgba(255, 255, 255, 0) 0%,
      rgba(255, 255, 255, 0.06) 32%,
      rgba(255, 255, 255, 0.3) 50%,
      rgba(255, 255, 255, 0.06) 68%,
      rgba(255, 255, 255, 0) 100%
    );
    transform: translateX(-140%) skewX(-22deg);
    animation: ncuCardShineSweep 4.6s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    pointer-events: none;
    z-index: 3;
  }
  .ncu-portal-hero::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: radial-gradient(120% 70% at 15% 0%, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0) 58%);
    pointer-events: none;
    z-index: 1;
  }
  .ncu-portal-hero > * {
    position: relative;
    z-index: 2;
  }
  .ncu-hero-left {
    display: flex;
    align-items: center;
    gap: 16px;
    flex: 1 1 380px;
    min-width: 0;
  }
  .ncu-hero-avatar {
    position: relative;
    width: 136px;
    height: 148px;
    border-radius: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    padding: 0;
    cursor: pointer;
    box-shadow:
      0 12px 28px rgba(0, 0, 0, 0.38),
      0 0 0 2px rgba(255, 255, 255, 0.26),
      0 0 18px rgba(251, 191, 36, 0.24);
  }
  .ncu-hero-meta {
    flex: 1;
    min-width: 0;
  }
  .ncu-hero-name {
    margin: 4px 0 0;
    font-size: 24px;
    font-weight: 900;
    color: #ffffff;
    text-transform: uppercase;
    line-height: 1.15;
    word-break: break-word;
  }
  .ncu-hero-right {
    flex: 0 1 330px;
    min-width: 240px;
    max-width: 100%;
    padding: 13px 15px;
    border-radius: 14px;
    box-sizing: border-box;
  }
  .ncu-3bento {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
  }
  .ncu-bento-card {
    padding: 15px 17px;
  }
  .ncu-bento-2col {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
  }
  .ncu-bento-2col > * {
    flex: 1 1 calc(50% - 4px);
    min-width: 120px;
    box-sizing: border-box;
  }
  .ncu-mini-4strip {
    display: flex;
    flex-wrap: nowrap;
    gap: 6px;
    margin-top: 10px;
    padding: 8px 9px;
    border-radius: 10px;
    background: rgba(16, 185, 129, 0.08);
    border: 1px solid rgba(16, 185, 129, 0.28);
    text-align: center;
  }
  .ncu-mini-4strip > div {
    flex: 1 1 0;
    min-width: 0;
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
    border-radius: 22px;
    padding: 16px 17px;
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.28);
    box-shadow:
      0 14px 30px -10px rgba(2, 6, 23, 0.36),
      inset 0 1px 0 rgba(255, 255, 255, 0.44);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 102px;
    transition: transform 0.2s cubic-bezier(0.32, 0.72, 0, 1), box-shadow 0.2s ease;
  }
  .ncu-tile-card:hover {
    transform: translateY(-2px);
    box-shadow:
      0 18px 36px -10px rgba(2, 6, 23, 0.44),
      inset 0 1px 0 rgba(255, 255, 255, 0.56);
  }
  .ncu-tile-obsidian { background: linear-gradient(135deg, rgba(15, 23, 42, 0.88) 0%, rgba(30, 41, 59, 0.84) 100%); backdrop-filter: blur(18px); }
  .ncu-tile-sky { background: linear-gradient(135deg, rgba(2, 132, 199, 0.86) 0%, rgba(37, 99, 235, 0.84) 100%); backdrop-filter: blur(18px); }
  .ncu-tile-indigo { background: linear-gradient(135deg, rgba(59, 130, 246, 0.86) 0%, rgba(79, 70, 229, 0.84) 100%); backdrop-filter: blur(18px); }
  .ncu-tile-violet { background: linear-gradient(135deg, rgba(124, 58, 237, 0.86) 0%, rgba(147, 51, 234, 0.84) 100%); backdrop-filter: blur(18px); }
  .ncu-tile-emerald { background: linear-gradient(135deg, rgba(5, 150, 105, 0.86) 0%, rgba(16, 185, 129, 0.84) 100%); backdrop-filter: blur(18px); }
  .ncu-tile-wm {
    position: absolute;
    right: -8px;
    bottom: -10px;
    opacity: 0.16;
    pointer-events: none;
  }
  .ncu-hm-shell {
    border-radius: 22px;
    padding: 16px;
    border: 1px solid var(--lg-glass-border, rgba(255, 255, 255, 0.35));
    background: var(--lg-glass-bg, var(--ds-surface-2));
    backdrop-filter: blur(22px) saturate(190%);
    -webkit-backdrop-filter: blur(22px) saturate(190%);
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
    background: var(--lg-glass-raised, var(--ds-surface));
    backdrop-filter: blur(22px) saturate(190%);
    -webkit-backdrop-filter: blur(22px) saturate(190%);
    border: 1px solid var(--lg-glass-border, var(--ds-border));
    margin: 0 auto;
    box-shadow: var(--lg-glass-shadow, 0 8px 24px rgba(2, 6, 23, 0.08));
  }
  .ncu-pill-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 7px 16px;
    border-radius: 999px;
    border: none;
    background: transparent;
    color: var(--text-secondary, var(--ds-text-muted));
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.18s cubic-bezier(0.32, 0.72, 0, 1);
    white-space: nowrap;
  }
  .ncu-pill-tab:hover {
    color: var(--text-primary, var(--ds-text));
    background: rgba(255, 255, 255, 0.25);
  }
  .ncu-pill-tab.is-active {
    background: var(--action-bg, #111113);
    color: var(--action-text, #ffffff);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
  }
  .ncu-analytics-row > *, .ncu-3bento > * {
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
  }
  .ncu-sp-root > section, .ncu-cp-root > section {
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
  }
  .ncu-cmp-plot {
    position: relative;
    padding-left: 28px;
    padding-top: 10px;
  }
  .ncu-cmp-gridlines {
    position: relative;
    height: 150px;
  }
  .ncu-cmp-cols {
    position: absolute;
    left: 32px;
    right: 4px;
    top: 10px;
    height: 150px;
    display: flex;
    flex-wrap: nowrap;
    gap: 10px;
    align-items: flex-end;
  }
  .ncu-cmp-pair {
    flex: 1 1 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 6px;
    height: 150px;
    min-width: 0;
  }
  .ncu-cmp-bar-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    min-width: 0;
  }
  .ncu-cmp-bar {
    width: 24px;
    border-radius: 7px 7px 3px 3px;
    transition: height 0.25s ease;
  }
  .ncu-cmp-labels {
    display: flex;
    flex-wrap: nowrap;
    gap: 10px;
    margin-top: 8px;
    text-align: center;
  }
  .ncu-cmp-label-col {
    flex: 1 1 0;
    min-width: 0;
  }
  .ncu-hm-row {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 4px;
  }
  .ncu-hm-wday {
    width: 28px;
    flex-shrink: 0;
    font-size: 9.5px;
    font-weight: 600;
    color: var(--ds-text-muted);
  }
  @keyframes ncuUpcomingPulseGlow {
    0%, 100% {
      box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.7), 0 0 12px rgba(56, 189, 248, 0.65), 0 0 20px rgba(37, 99, 235, 0.35);
      transform: scale(1);
    }
    50% {
      box-shadow: 0 0 0 2px rgba(125, 211, 252, 0.95), 0 0 18px rgba(56, 189, 248, 0.95), 0 0 28px rgba(37, 99, 235, 0.6);
      transform: scale(1.04);
    }
  }
  .ncu-cal-upcoming-cell {
    background: linear-gradient(135deg, #0284c7, #2563eb) !important;
    border: 1.5px solid #7dd3fc !important;
    color: #ffffff !important;
    animation: ncuUpcomingPulseGlow 2.1s ease-in-out infinite !important;
  }
  .ncu-cal-weekdays,
  .ncu-cal-grid {
    display: grid !important;
    grid-template-columns: repeat(7, minmax(0, 1fr)) !important;
    gap: 6px !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }
  .ncu-cal-weekdays {
    margin-bottom: 6px;
    text-align: center;
  }
  @media (max-width: 680px) {
    .ncu-cal-card {
      padding: 13px 12px !important;
    }
    .ncu-cal-weekdays,
    .ncu-cal-grid {
      grid-template-columns: repeat(7, minmax(0, 1fr)) !important;
      gap: 4px !important;
    }
    .ncu-cal-weekdays > div {
      font-size: 9.5px !important;
      letter-spacing: 0 !important;
    }
    .ncu-cal-grid .ncu-hm-cell {
      min-height: 34px !important;
      font-size: 11px !important;
      border-radius: 8px !important;
    }
  }
  .ncu-table-wrap {
    width: 100%;
    max-width: 100%;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    border: 1px solid var(--ds-border);
    border-radius: 12px;
    box-sizing: border-box;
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
  @media (max-width: 768px) {
    .ncu-portal-hero {
      flex-direction: column !important;
      align-items: stretch !important;
      padding: 13px 12px !important;
      gap: 11px !important;
    }
    .ncu-hero-left {
      flex: none !important;
      width: 100% !important;
      gap: 10px !important;
      align-items: flex-start !important;
    }
    .ncu-hero-avatar {
      width: 108px !important;
      height: 118px !important;
      border-radius: 18px !important;
    }
    .ncu-hero-name {
      font-size: 16px !important;
      line-height: 1.12 !important;
    }
    .ncu-hero-badge-row {
      display: flex !important;
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      gap: 4px !important;
      padding-bottom: 2px;
      scrollbar-width: none;
    }
    .ncu-hero-badge-row::-webkit-scrollbar { display: none; }
    .ncu-hero-badge-row > span {
      font-size: 9.5px !important;
      padding: 2px 6px !important;
      white-space: nowrap !important;
      flex-shrink: 0 !important;
    }
    .ncu-hero-right {
      flex: none !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      padding: 10px 12px !important;
    }
    .ncu-hist-table { min-width: 0 !important; width: 100% !important; }
    .ncu-bento-card { padding: 12px 13px !important; }
    .ncu-bento-2col { gap: 6px !important; }
    .ncu-bento-2col > * { flex: 1 1 calc(50% - 4px) !important; min-width: 0 !important; }
    .ncu-mini-4strip { padding: 7px 6px !important; gap: 4px !important; }
  }
  @media (max-width: 680px) {
    .ncu-3bento { grid-template-columns: 1fr; gap: 10px; }
    .ncu-5tile-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .ncu-tile-card { min-height: 82px; padding: 10px 11px; }
    .ncu-tile-card .ds-num { font-size: 19px !important; margin: 5px 0 2px !important; }
    .ncu-pill-tabs {
      width: 100%;
      border-radius: 14px;
      justify-content: flex-start;
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      scrollbar-width: none;
      gap: 4px;
      padding: 4px;
    }
    .ncu-pill-tabs::-webkit-scrollbar { display: none; }
    .ncu-pill-tab { padding: 5px 9px; font-size: 10.5px; gap: 4px; flex-shrink: 0; }
    .ncu-cmp-cols { gap: 4px; left: 26px; right: 0; }
    .ncu-cmp-labels { gap: 4px; }
    .ncu-cmp-pair { gap: 3px; }
    .ncu-cmp-bar { width: 16px; border-radius: 5px 5px 2px 2px; }
    .ncu-cmp-plot { padding-left: 24px; }
    .ncu-hist-table th, .ncu-hist-table td { padding: 7px 6px; font-size: 10.5px; }
    .ncu-hide-sm { display: none !important; }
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

      <div class="ncu-cmp-plot">
        <!-- Y-axis gridlines -->
        <div class="ncu-cmp-gridlines">
          ${[100, 75, 50, 25, 0].map((tick, idx) => `
            <div style="position:relative;height:${idx === 4 ? '0px' : '37.5px'};border-top:1px dashed ${tick === 0 ? 'var(--ds-border-strong,var(--ds-border))' : 'var(--ds-border)'};">
              <span class="ds-num" style="position:absolute;left:-26px;top:-7px;font-size:10px;color:var(--ds-text-muted);width:22px;text-align:right;">${tick}</span>
            </div>
          `).join('')}
        </div>

        <!-- Paired vertical bars overlay (Flex layout, immune to mobile grid overrides) -->
        <div class="ncu-cmp-cols">
          ${metrics.map(m => {
            const avg = Math.max(0, Math.min(100, Math.round(Number(m.avg) || 0)));
            const you = Math.max(0, Math.min(100, Math.round(Number(m.you) || 0)));
            const pal = getBarPalette(you);
            const avgH = Math.max(4, Math.round((avg / 100) * 126));
            const youH = Math.max(4, Math.round((you / 100) * 126));
            return `
              <div class="ncu-cmp-pair">
                <div class="ncu-cmp-bar-wrap">
                  <span class="ds-num" style="font-size:10px;font-weight:700;color:#10b981;line-height:1;">${avg}%</span>
                  <div class="ncu-cmp-bar" title="${escapeHtml(baselineName)}: ${avg}%" style="height:${avgH}px;background:rgba(16,185,129,0.16);border:1.5px solid #10b981;"></div>
                </div>
                <div class="ncu-cmp-bar-wrap">
                  <span class="ds-num" style="font-size:10.5px;font-weight:800;color:${pal.text};line-height:1;">${you}%</span>
                  <div class="ncu-cmp-bar" title="${escapeHtml(youName)}: ${you}%" style="height:${youH}px;background:${pal.fill};box-shadow:0 4px 10px rgba(37,99,235,0.22);"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Category labels under baseline -->
        <div class="ncu-cmp-labels">
          ${metrics.map(m => `
            <div class="ncu-cmp-label-col">
              <div style="font-size:11.5px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(m.label)}</div>
              ${m.hint ? `<div class="ds-caption ds-num" style="font-size:9.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(m.hint)}</div>` : ''}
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
  startLabel = 'Joined',
  maxWeeks = 52
}) {
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayIso = toIso(today);
  const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Collect all valid dates to determine min/max navigable months
  const candidateDates = [];
  if (startDate && /^\d{4}-\d{2}-\d{2}/.test(String(startDate))) {
    candidateDates.push(String(startDate).slice(0, 10));
  }
  const serializedDayMap = {};
  if (dayMap instanceof Map) {
    dayMap.forEach((val, k) => {
      if (k && /^\d{4}-\d{2}-\d{2}/.test(k)) {
        const cleanK = k.slice(0, 10);
        if (cleanK <= todayIso) candidateDates.push(cleanK);
        serializedDayMap[cleanK] = {
          status: val?.status || '',
          tooltip: val?.tooltip || '',
          sessions: Array.isArray(val?.sessions) ? val.sessions : []
        };
      }
    });
  }
  candidateDates.sort();
  const effectiveStartIso = candidateDates[0] || `${todayIso.slice(0, 7)}-01`;
  const minYm = effectiveStartIso.slice(0, 7);
  let maxYm = todayIso.slice(0, 7);
  Object.keys(serializedDayMap).forEach(k => {
    const ym = k.slice(0, 7);
    if (ym > maxYm) maxYm = ym;
  });

  // Default to the month of the latest active class day (or current month)
  let latestActiveIso = '';
  Object.keys(serializedDayMap).sort().forEach(k => {
    if (k <= todayIso) latestActiveIso = k;
  });
  const initialYm = (latestActiveIso ? latestActiveIso.slice(0, 7) : maxYm);

  // Build deterministic non-red color map per branch (RED #ef4444 strictly reserved for Absent!)
  const NCU_CAL_BRANCH_PALETTE = [
    '#10b981', // Emerald
    '#0284c7', // Sky Blue
    '#8b5cf6', // Violet
    '#f59e0b', // Amber
    '#06b6d4', // Cyan
    '#84cc16', // Lime
    '#6366f1', // Indigo
    '#14b8a6', // Teal
    '#eab308', // Gold
    '#3b82f6'  // Royal Blue
  ];
  const branchColorMap = {};
  const uniqueBranchNames = [];
  Object.values(serializedDayMap).forEach(val => {
    (val?.sessions || []).forEach(s => {
      const bName = String(s?.branchName || '').trim();
      if (bName && !branchColorMap[bName]) {
        branchColorMap[bName] = NCU_CAL_BRANCH_PALETTE[uniqueBranchNames.length % NCU_CAL_BRANCH_PALETTE.length];
        uniqueBranchNames.push(bName);
      }
    });
  });

  const buildMultiColorBg = (colors) => {
    if (!colors.length) return '#10b981';
    if (colors.length === 1) return colors[0];
    const step = 100 / colors.length;
    const stops = colors.map((col, idx) => {
      const a = (idx * step).toFixed(1);
      const b = ((idx + 1) * step).toFixed(1);
      return `${col} ${a}%, ${col} ${b}%`;
    });
    return `linear-gradient(135deg, ${stops.join(', ')})`;
  };

  const getCellStyleForEntry = (entry, isUpcomingEntry, isFuture, isToday) => {
    let bgStyle = 'background:var(--ds-surface);border:1px solid var(--ds-border);color:var(--ds-text);';
    let extraClass = '';
    if (isUpcomingEntry) {
      bgStyle = 'background:linear-gradient(135deg,#0284c7,#2563eb);border:1.5px solid #7dd3fc;color:#ffffff;text-shadow:0 1px 2px rgba(0,0,0,0.45);';
      extraClass = 'ncu-cal-upcoming-cell';
    } else if (isFuture) {
      bgStyle = 'background:var(--ds-surface);border:1px dashed var(--ds-border);color:var(--ds-text-muted);opacity:0.45;';
    } else if (entry) {
      const sessList = Array.isArray(entry.sessions) ? entry.sessions : [];
      if (sessList.length > 0) {
        const segColors = sessList.map(s => {
          const stLow = String(s?.status || '').toLowerCase();
          const isAbs = stLow === 'absent' || (!s?.isPresent && !s?.isHalf && !stLow.includes('half') && !stLow.includes('unpaid') && !stLow.includes('present') && !s?.isUpcoming);
          if (isAbs) return '#ef4444'; // RED strictly reserved for Absent
          return branchColorMap[String(s?.branchName || '').trim()] || '#10b981';
        });
        const allAbs = segColors.every(c => c === '#ef4444');
        const bgVal = buildMultiColorBg(segColors);
        const borderCol = allAbs ? '#dc2626' : (segColors.includes('#ef4444') ? '#f87171' : 'rgba(255,255,255,0.28)');
        bgStyle = `background:${bgVal};border:1.5px solid ${borderCol};color:#ffffff;text-shadow:0 1px 3px rgba(0,0,0,0.65);`;
      } else {
        const st = String(entry?.status || '').toLowerCase();
        if (st === 'absent' || st === 'unmarked') bgStyle = 'background:#ef4444;border:1.5px solid #dc2626;color:#ffffff;';
        else if (st === 'half' || st === 'partial' || st === 'late') bgStyle = 'background:#f59e0b;border:1.5px solid #d97706;color:#ffffff;';
        else if (st === 'special') bgStyle = 'background:#7c3aed;border:1.5px solid #6d28d9;color:#ffffff;';
        else bgStyle = 'background:#10b981;border:1.5px solid #059669;color:#ffffff;';
      }
    }
    if (isToday && !isUpcomingEntry) {
      bgStyle += 'box-shadow:0 0 0 2px var(--ds-accent,#2563eb);';
    }
    return { bgStyle, extraClass };
  };

  const buildMonthGridHtml = (ym) => {
    const [yrStr, moStr] = ym.split('-');
    const yr = parseInt(yrStr, 10) || today.getFullYear();
    const moIdx = (parseInt(moStr, 10) || (today.getMonth() + 1)) - 1;
    const firstDay = new Date(yr, moIdx, 1);
    const daysInMonth = new Date(yr, moIdx + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6

    const cells = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push('<div style="min-height:38px;"></div>');
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${yr}-${String(moIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isFuture = iso > todayIso;
      const isToday = iso === todayIso;
      const rawEntry = serializedDayMap[iso] || null;
      const isUpcomingEntry = Boolean(rawEntry && String(rawEntry.status || '').toLowerCase() === 'upcoming');
      const entry = (!isFuture || isUpcomingEntry) ? rawEntry : null;
      const sessList = entry?.sessions || [];
      const { bgStyle, extraClass } = getCellStyleForEntry(entry, isUpcomingEntry, isFuture, isToday);

      const tip = entry
        ? `${formatPureDate(iso)} • ${entry.tooltip}`
        : (isFuture ? '' : `${formatPureDate(iso)} • No class`);
      const sessionsJson = sessList.length > 0 ? encodeURIComponent(JSON.stringify(sessList)) : '';
      const isLatest = latestActiveIso && iso === latestActiveIso;
      const multiBadge = sessList.length > 1
        ? `<span style="position:absolute;top:2px;right:3px;font-size:8.5px;font-weight:900;line-height:1;padding:1px 3px;border-radius:99px;background:rgba(15,23,42,0.55);color:#ffffff;">${sessList.length}</span>`
        : '';

      cells.push(`
        <button type="button" class="ncu-hm-cell ${extraClass} ${isLatest ? 'is-latest-hm' : ''}" data-hm-iso="${iso}" data-hm-date="${escapeHtml(formatPureDate(iso))}" data-hm-tip="${escapeHtml(tip)}" data-hm-sessions="${sessionsJson}" title="${escapeHtml(tip)}" style="position:relative;width:100%;min-height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:800;cursor:${entry ? 'pointer' : 'default'};transition:transform 0.12s ease,box-shadow 0.12s ease;padding:0;${bgStyle}">
          <span>${day}</span>${multiBadge}
        </button>
      `);
    }
    return {
      label: `${FULL_MONTHS[moIdx]} ${yr}`,
      gridHtml: cells.join('')
    };
  };

  const initMonth = buildMonthGridHtml(initialYm);
  const mapPayload = encodeURIComponent(JSON.stringify(serializedDayMap));
  const brColorsPayload = encodeURIComponent(JSON.stringify(branchColorMap));

  return `
    <section class="ds-card ncu-cal-card" data-cal-ym="${initialYm}" data-cal-min="${minYm}" data-cal-max="${maxYm}" data-cal-today="${todayIso}" data-cal-map="${mapPayload}" data-cal-brcolors="${brColorsPayload}" style="padding:18px 20px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
        <div>
          <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">${escapeHtml(title)}</h3>
          <p class="ds-caption" style="margin:2px 0 0;">${escapeHtml(subtitle)}</p>
        </div>
        <span style="padding:4px 10px;border-radius:999px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.35);color:#059669;font-size:11.5px;font-weight:800;white-space:nowrap;" class="ds-num">${escapeHtml(summaryPill)}</span>
      </div>

      <div class="ncu-hm-shell">
        <!-- Month Switcher Header -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:34px;height:34px;border-radius:10px;background:#16a34a;color:#ffffff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              ${Icon('calendar-check', { size: 17, color: '#ffffff' })}
            </div>
            <div>
              <div class="ncu-cal-month-lbl" style="font-size:15px;font-weight:800;color:var(--ds-text);">${escapeHtml(initMonth.label)}</div>
              <div class="ds-caption ds-num">${escapeHtml(startLabel)} ${escapeHtml(formatPureDate(effectiveStartIso))}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm ncu-cal-prev" aria-label="Previous month" style="min-width:32px;height:32px;padding:0 8px;font-weight:800;">&lsaquo;</button>
            <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm ncu-cal-today-btn" style="height:32px;padding:0 10px;font-size:11.5px;font-weight:700;">Today</button>
            <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm ncu-cal-next" aria-label="Next month" style="min-width:32px;height:32px;padding:0 8px;font-weight:800;">&rsaquo;</button>
          </div>
        </div>

        <!-- 7-Column Weekday Header -->
        <div class="ncu-cal-weekdays">
          ${WDAYS.map(wd => `<div style="font-size:11px;font-weight:800;color:var(--ds-text-muted);text-transform:uppercase;letter-spacing:0.04em;padding:2px 0;">${wd}</div>`).join('')}
        </div>

        <!-- 7-Column Calendar Days Grid -->
        <div class="ncu-cal-grid">
          ${initMonth.gridHtml}
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid var(--ds-border);font-size:11px;color:var(--ds-text-muted);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <span style="font-weight:700;color:var(--ds-text-muted);">Tap or click any date to inspect branch classes</span>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:3px;background:var(--ds-surface);border:1px solid var(--ds-border);"></span>No Class</span>
              <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:3px;background:#ef4444;"></span><strong>Absent (Red)</strong></span>
              <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:3px;background:linear-gradient(135deg,#0284c7,#2563eb);"></span>Upcoming</span>
              ${uniqueBranchNames.map(bn => `
                <span style="display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;background:var(--ds-surface);border:1px solid var(--ds-border);color:var(--ds-text);font-weight:700;">
                  <span style="width:9px;height:9px;border-radius:3px;background:${branchColorMap[bn]};flex-shrink:0;"></span>
                  <span>${escapeHtml(bn)}</span>
                </span>
              `).join('')}
            </div>
          </div>
          <div class="ncu-hm-readout" style="padding:10px 12px;border-radius:10px;background:var(--ds-surface);border:1px solid var(--ds-border);min-height:42px;display:flex;flex-direction:column;gap:6px;">
            <span style="font-size:11.5px;color:var(--ds-text-muted);">Tap any calendar date to inspect that day's classes across branches</span>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function bindHeatmapReadout(container) {
  if (!container) return;
  const card = container.querySelector('.ncu-cal-card');
  const readout = container.querySelector('.ncu-hm-readout');
  if (!readout) return;

  const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const renderDayBreakdown = (cell) => {
    container.querySelectorAll('.ncu-hm-cell').forEach(c => { c.style.outline = 'none'; });
    if (cell) cell.style.outline = '2.5px solid #0f172a';
    const dateLbl = cell.dataset.hmDate || '';
    const rawSessions = cell.dataset.hmSessions || '';
    let sessions = [];
    if (rawSessions) {
      try { sessions = JSON.parse(decodeURIComponent(rawSessions)); } catch (_) {}
    }
    if (Array.isArray(sessions) && sessions.length > 0) {
      const presCnt = sessions.filter(s => s.isPresent).length;
      const halfCnt = sessions.filter(s => !s.isPresent && (s.isHalf || String(s.status || '').toLowerCase() === 'half day')).length;
      const upCnt = sessions.filter(s => s.isUpcoming).length;
      const absCnt = Math.max(0, sessions.length - presCnt - halfCnt - upCnt);
      readout.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span style="font-size:12.5px;font-weight:800;color:var(--ds-text);">${escapeHtml(dateLbl)} · ${sessions.length} ${sessions.length === 1 ? 'Class' : 'Classes'}</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${presCnt > 0 ? `<span style="padding:2px 8px;border-radius:999px;background:rgba(22,163,74,0.14);color:#15803d;font-size:10.5px;font-weight:800;">${presCnt} Present</span>` : ''}
            ${halfCnt > 0 ? `<span style="padding:2px 8px;border-radius:999px;background:rgba(245,158,11,0.16);color:#b45309;font-size:10.5px;font-weight:800;">${halfCnt} Half Day</span>` : ''}
            ${upCnt > 0 ? `<span style="padding:2px 8px;border-radius:999px;background:rgba(2,132,199,0.16);color:#0284c7;font-size:10.5px;font-weight:800;box-shadow:0 0 8px rgba(56,189,248,0.35);">${upCnt} Upcoming</span>` : ''}
            ${absCnt > 0 ? `<span style="padding:2px 8px;border-radius:999px;background:rgba(239,68,68,0.14);color:#dc2626;font-size:10.5px;font-weight:800;">${absCnt} Absent</span>` : ''}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          ${sessions.map(s => {
            const isUp = Boolean(s.isUpcoming);
            const isPres = Boolean(s.isPresent);
            const isHalf = !isPres && Boolean(s.isHalf || String(s.status || '').toLowerCase() === 'half day');
            const isSpec = Boolean(s.isSpecial && isPres);
            const isUnpaid = String(s.status || '').toLowerCase().includes('unpaid');
            const badgeBg = isUp ? 'rgba(2,132,199,0.16)' : (isSpec ? 'rgba(124,58,237,0.14)' : (isUnpaid ? 'rgba(124,58,237,0.16)' : (isPres ? 'rgba(22,163,74,0.14)' : (isHalf ? 'rgba(245,158,11,0.16)' : 'rgba(239,68,68,0.14)'))));
            const badgeFg = isUp ? '#0284c7' : (isSpec ? '#7c3aed' : (isUnpaid ? '#8b5cf6' : (isPres ? '#15803d' : (isHalf ? '#b45309' : '#dc2626'))));
            const badgeTxt = isUp ? 'Upcoming' : (isSpec ? 'Special · Present' : (isUnpaid ? 'Present · Unpaid (Rs. 0)' : (isPres ? 'Present' : (isHalf ? 'Half Day (÷2)' : (s.status === 'Not Marked' ? 'Absent / Unmarked' : 'Absent')))));
            const borderCol = isUp ? 'rgba(56,189,248,0.6)' : (isSpec ? 'rgba(124,58,237,0.35)' : (isUnpaid ? 'rgba(124,58,237,0.42)' : (isPres ? 'rgba(22,163,74,0.35)' : (isHalf ? 'rgba(245,158,11,0.45)' : 'rgba(239,68,68,0.38)'))));
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px;border-radius:8px;background:var(--ds-surface-2);border:1px solid ${borderCol};">
                <div style="display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span style="font-size:10px;font-weight:800;padding:1px 6px;border-radius:5px;background:rgba(15,23,42,0.08);color:var(--ds-text);">${escapeHtml(s.branchName || 'Branch')}</span>
                    <span style="font-size:11.5px;font-weight:700;color:var(--ds-text);">${escapeHtml(s.title || 'Chess Class')}</span>
                  </div>
                  ${s.timeTxt ? `<span style="font-size:10.5px;color:var(--ds-text-muted);">${escapeHtml(s.timeTxt)}</span>` : ''}
                </div>
                <span style="padding:2px 9px;border-radius:999px;background:${badgeBg};color:${badgeFg};font-size:10.5px;font-weight:800;white-space:nowrap;">${escapeHtml(badgeTxt)}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else {
      const tip = cell.dataset.hmTip;
      if (tip) {
        readout.innerHTML = `<span style="font-size:11.5px;font-weight:600;color:var(--ds-text);">${escapeHtml(tip)}</span>`;
      }
    }
  };

  const bindCells = () => {
    container.querySelectorAll('.ncu-hm-cell').forEach(cell => {
      cell.addEventListener('click', () => renderDayBreakdown(cell));
    });
  };
  bindCells();

  const latestCell = container.querySelector('.ncu-hm-cell.is-latest-hm');
  if (latestCell) renderDayBreakdown(latestCell);

  if (card) {
    let dayMapObj = {};
    try { dayMapObj = JSON.parse(decodeURIComponent(card.dataset.calMap || '%7B%7D')); } catch (_) {}
    const todayIso = card.dataset.calToday || new Date().toISOString().slice(0, 10);
    const minYm = card.dataset.calMin || '2024-01';
    const maxYm = card.dataset.calMax || todayIso.slice(0, 7);

    const renderMonth = (targetYm) => {
      const clamped = targetYm < minYm ? minYm : (targetYm > maxYm ? maxYm : targetYm);
      card.dataset.calYm = clamped;
      const [yrStr, moStr] = clamped.split('-');
      const yr = parseInt(yrStr, 10);
      const moIdx = parseInt(moStr, 10) - 1;
      const firstDay = new Date(yr, moIdx, 1);
      const daysInMonth = new Date(yr, moIdx + 1, 0).getDate();
      const startOffset = (firstDay.getDay() + 6) % 7;

      const brColorMapObj = (() => {
        try { return JSON.parse(decodeURIComponent(card.getAttribute('data-cal-brcolors') || '%7B%7D')); }
        catch (_) { return {}; }
      })();
      const cells = [];
      for (let i = 0; i < startOffset; i++) {
        cells.push('<div style="min-height:38px;"></div>');
      }
      let lastInMo = '';
      for (let day = 1; day <= daysInMonth; day++) {
        const iso = `${yr}-${String(moIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isFuture = iso > todayIso;
        const isToday = iso === todayIso;
        const rawEntry = dayMapObj[iso] || null;
        const isUpcomingEntry = Boolean(rawEntry && String(rawEntry.status || '').toLowerCase() === 'upcoming');
        const entry = (!isFuture || isUpcomingEntry) ? rawEntry : null;
        if (entry) lastInMo = iso;
        const sessList = entry?.sessions || [];
        const st = String(entry?.status || '').toLowerCase();

        let bgStyle = 'background:var(--ds-surface);border:1px solid var(--ds-border);color:var(--ds-text);';
        let extraClass = '';
        if (isUpcomingEntry) {
          bgStyle = 'background:linear-gradient(135deg,#0284c7,#2563eb);border:1.5px solid #7dd3fc;color:#ffffff;text-shadow:0 1px 2px rgba(0,0,0,0.45);';
          extraClass = 'ncu-cal-upcoming-cell';
        } else if (isFuture) {
          bgStyle = 'background:var(--ds-surface);border:1px dashed var(--ds-border);color:var(--ds-text-muted);opacity:0.45;';
        } else if (entry) {
          if (sessList.length > 0) {
            const segColors = sessList.map(s => {
              const sl = String(s?.status || '').toLowerCase();
              const isAbs = sl === 'absent' || (!s?.isPresent && !s?.isHalf && !sl.includes('half') && !sl.includes('unpaid') && !sl.includes('present') && !s?.isUpcoming);
              return isAbs ? '#ef4444' : (brColorMapObj[String(s?.branchName || '').trim()] || '#10b981');
            });
            const step = 100 / segColors.length;
            const bgVal = segColors.length === 1
              ? segColors[0]
              : `linear-gradient(135deg, ${segColors.map((c, idx) => `${c} ${(idx * step).toFixed(1)}%, ${c} ${((idx + 1) * step).toFixed(1)}%`).join(', ')})`;
            const allAbs = segColors.every(c => c === '#ef4444');
            const borderCol = allAbs ? '#dc2626' : (segColors.includes('#ef4444') ? '#f87171' : 'rgba(255,255,255,0.28)');
            bgStyle = `background:${bgVal};border:1.5px solid ${borderCol};color:#ffffff;text-shadow:0 1px 3px rgba(0,0,0,0.65);`;
          } else {
            if (st === 'absent' || st === 'unmarked') bgStyle = 'background:#ef4444;border:1.5px solid #dc2626;color:#ffffff;';
            else if (st === 'partial' || st === 'late') bgStyle = 'background:#f59e0b;border:1.5px solid #d97706;color:#ffffff;';
            else if (st === 'special') bgStyle = 'background:#7c3aed;border:1.5px solid #6d28d9;color:#ffffff;';
            else bgStyle = 'background:#10b981;border:1.5px solid #059669;color:#ffffff;';
          }
        }
        if (isToday && !isUpcomingEntry) bgStyle += 'box-shadow:0 0 0 2px var(--ds-accent,#2563eb);';

        const tip = entry ? `${formatPureDate(iso)} • ${entry.tooltip}` : (isFuture ? '' : `${formatPureDate(iso)} • No class`);
        const sessionsJson = sessList.length > 0 ? encodeURIComponent(JSON.stringify(sessList)) : '';
        const multiBadge = sessList.length > 1
          ? `<span style="position:absolute;top:2px;right:3px;font-size:8.5px;font-weight:900;line-height:1;padding:1px 3px;border-radius:99px;background:rgba(15,23,42,0.55);color:#ffffff;">${sessList.length}</span>`
          : '';
        cells.push(`
          <button type="button" class="ncu-hm-cell ${extraClass}" data-hm-iso="${iso}" data-hm-date="${escapeHtml(formatPureDate(iso))}" data-hm-tip="${escapeHtml(tip)}" data-hm-sessions="${sessionsJson}" title="${escapeHtml(tip)}" style="position:relative;width:100%;min-height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:800;cursor:${entry ? 'pointer' : 'default'};transition:transform 0.12s ease,box-shadow 0.12s ease;padding:0;${bgStyle}">
            <span>${day}</span>${multiBadge}
          </button>
        `);
      }

      const lblEl = card.querySelector('.ncu-cal-month-lbl');
      const gridEl = card.querySelector('.ncu-cal-grid');
      if (lblEl) lblEl.textContent = `${FULL_MONTHS[moIdx]} ${yr}`;
      if (gridEl) gridEl.innerHTML = cells.join('');
      bindCells();

      if (lastInMo) {
        const targetBtn = card.querySelector(`.ncu-hm-cell[data-hm-iso="${lastInMo}"]`);
        if (targetBtn) renderDayBreakdown(targetBtn);
      } else {
        readout.innerHTML = `<span style="font-size:11.5px;color:var(--ds-text-muted);">No classes logged in ${escapeHtml(FULL_MONTHS[moIdx])} ${yr}</span>`;
      }
    };

    const stepMonth = (delta) => {
      const cur = card.dataset.calYm || maxYm;
      const [y, m] = cur.split('-').map(Number);
      const d = new Date(y, (m - 1) + delta, 1);
      renderMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    };

    card.querySelector('.ncu-cal-prev')?.addEventListener('click', () => stepMonth(-1));
    card.querySelector('.ncu-cal-next')?.addEventListener('click', () => stepMonth(1));
    card.querySelector('.ncu-cal-today-btn')?.addEventListener('click', () => renderMonth(maxYm));
  }
}

export function renderProgressiveSkeletonSlot(kind = 'bento') {
  if (kind === 'bento') {
    return `
      <div class="ncu-3bento">
        <div class="ncu-skel-box" style="height:215px;"></div>
        <div class="ncu-skel-box" style="height:215px;"></div>
        <div class="ncu-skel-box" style="height:215px;"></div>
      </div>
    `;
  }
  if (kind === 'tiles') {
    return `
      <div class="ncu-5tile-strip">
        ${Array.from({ length: 5 }).map(() => '<div class="ncu-skel-box" style="height:100px;"></div>').join('')}
      </div>
    `;
  }
  if (kind === 'analytics') {
    return `
      <div class="ncu-analytics-row">
        <div class="ncu-skel-box" style="height:260px;"></div>
        <div class="ncu-skel-box" style="height:260px;"></div>
      </div>
    `;
  }
  if (kind === 'heatmap') {
    return `<div class="ncu-skel-box" style="height:205px;width:100%;"></div>`;
  }
  return `<div class="ncu-skel-box" style="height:220px;width:100%;"></div>`;
}

/**
 * Hydrates progressive skeleton slots within ~0.35s–0.6s after instant frame paint,
 * running heaviest computation & charts last while keeping instant UI updates synchronous.
 */
export function runProgressiveStages(container, stages = [], immediate = false) {
  if (!container) return;
  const seq = (container.__ncuPortalSeq = (container.__ncuPortalSeq || 0) + 1);
  if (immediate) {
    stages.forEach(s => {
      try { s.run?.(); } catch (err) { console.warn('[PortalStream] stage err:', err); }
    });
    return;
  }
  // Hydrate all stages on the very next paint frame with zero artificial timeout lag
  requestAnimationFrame(() => {
    if (!container.isConnected || container.__ncuPortalSeq !== seq) return;
    stages.forEach(s => {
      try { s.run?.(); } catch (err) { console.warn('[PortalStream] stage err:', err); }
    });
  });
}
