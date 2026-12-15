// ==========================================================================
// NINTAVUR CHESS UNION — REUSABLE STUDENT PROFILE UI COMPONENTS
// Design Tokens • StatCard • StatusChip • FeeTracker • Charts • EmptyState
// Zero Emojis • WCAG AA • Light & Dark Tokens • 8px Spacing Grid
// ==========================================================================
import { escapeHtml } from '../../utils/helpers.js';
import { Icon } from '../../utils/uiSystem.js';

export const STUDENT_PROFILE_STYLE_ID = 'ncu-student-profile-styles';

export const STUDENT_PROFILE_STYLES = `
/* -------------------------------------------------------------------------- */
/* Student Profile Design Tokens (Light & Dark Mode)                          */
/* -------------------------------------------------------------------------- */
.sp-root {
  --sp-font: 'Inter', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --sp-space-1: 8px;
  --sp-space-2: 16px;
  --sp-space-3: 24px;
  --sp-space-4: 32px;
  --sp-radius: 16px;
  --sp-radius-md: 12px;
  --sp-radius-sm: 8px;

  /* Surfaces & Borders */
  --sp-surface: #ffffff;
  --sp-surface-muted: #f8fafc;
  --sp-surface-elevated: #ffffff;
  --sp-border: rgba(15, 23, 42, 0.10);
  --sp-border-strong: rgba(15, 23, 42, 0.18);
  --sp-shadow: 0 1px 3px rgba(15, 23, 42, 0.06), 0 8px 24px -10px rgba(15, 23, 42, 0.08);
  --sp-shadow-lg: 0 20px 45px -12px rgba(15, 23, 42, 0.22);

  /* Text */
  --sp-text: #0f172a;
  --sp-text-muted: #475569;
  --sp-text-subtle: #64748b;

  /* Primary Accent (Restrained Emerald) */
  --sp-primary: #059669;
  --sp-primary-hover: #047857;
  --sp-primary-soft: rgba(16, 185, 129, 0.12);
  --sp-primary-border: rgba(16, 185, 129, 0.32);
  --sp-primary-contrast: #ffffff;

  /* Semantic Status Tokens */
  --sp-paid: #047857;
  --sp-paid-bg: #ecfdf5;
  --sp-paid-border: #a7f3d0;

  --sp-free: #6d28d9;
  --sp-free-bg: #f5f3ff;
  --sp-free-border: #ddd6fe;

  --sp-due: #b91c1c;
  --sp-due-bg: #fef2f2;
  --sp-due-border: #fecaca;

  --sp-frozen: #0369a1;
  --sp-frozen-bg: #e0f2fe;
  --sp-frozen-border: #7dd3fc;
  --sp-frozen-grad: linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 52%, #cffafe 100%);

  --sp-neutral: #475569;
  --sp-neutral-bg: #f1f5f9;
  --sp-neutral-border: #e2e8f0;

  --sp-focus: #10b981;
  --sp-chart-grid: rgba(15, 23, 42, 0.08);
  --sp-chart-target: #059669;

  font-family: var(--sp-font);
  color: var(--sp-text);
  display: flex;
  flex-direction: column;
  gap: var(--sp-space-3);
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

:root[data-theme="dark"] .sp-root,
body.dark-mode .sp-root {
  --sp-surface: rgba(13, 19, 33, 0.90);
  --sp-surface-muted: rgba(20, 29, 48, 0.78);
  --sp-surface-elevated: #111827;
  --sp-border: rgba(255, 255, 255, 0.11);
  --sp-border-strong: rgba(255, 255, 255, 0.22);
  --sp-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
  --sp-shadow-lg: 0 24px 50px rgba(0, 0, 0, 0.55);

  --sp-text: #f8fafc;
  --sp-text-muted: #cbd5e1;
  --sp-text-subtle: #94a3b8;

  --sp-primary: #10b981;
  --sp-primary-hover: #34d399;
  --sp-primary-soft: rgba(16, 185, 129, 0.16);
  --sp-primary-border: rgba(16, 185, 129, 0.40);
  --sp-primary-contrast: #022c22;

  --sp-paid: #34d399;
  --sp-paid-bg: rgba(16, 185, 129, 0.16);
  --sp-paid-border: rgba(52, 211, 153, 0.36);

  --sp-free: #c4b5fd;
  --sp-free-bg: rgba(139, 92, 246, 0.18);
  --sp-free-border: rgba(167, 139, 250, 0.38);

  --sp-due: #fca5a5;
  --sp-due-bg: rgba(239, 68, 68, 0.16);
  --sp-due-border: rgba(248, 113, 113, 0.38);

  --sp-frozen: #7dd3fc;
  --sp-frozen-bg: rgba(14, 116, 144, 0.28);
  --sp-frozen-border: rgba(125, 211, 252, 0.45);
  --sp-frozen-grad: linear-gradient(135deg, rgba(14, 116, 144, 0.42) 0%, rgba(56, 189, 248, 0.20) 55%, rgba(186, 230, 253, 0.14) 100%);

  --sp-neutral: #94a3b8;
  --sp-neutral-bg: rgba(148, 163, 184, 0.12);
  --sp-neutral-border: rgba(148, 163, 184, 0.24);

  --sp-chart-grid: rgba(255, 255, 255, 0.10);
  --sp-chart-target: #34d399;
}

.sp-root *, .sp-root *::before, .sp-root *::after {
  box-sizing: border-box;
  font-family: inherit;
}

/* Override any global Cinzel heading rule inside Student Profile for clean single-font SaaS hierarchy */
.sp-root h1, .sp-root h2, .sp-root h3, .sp-root h4 {
  font-family: var(--sp-font) !important;
  letter-spacing: -0.015em;
  text-transform: none;
  margin: 0;
}

.sp-root :focus-visible {
  outline: 2px solid var(--sp-focus);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .sp-root *, .sp-popover-backdrop, .sp-popover-card {
    transition: none !important;
    animation: none !important;
  }
}

/* -------------------------------------------------------------------------- */
/* Header & Actions                                                           */
/* -------------------------------------------------------------------------- */
.sp-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--sp-space-2);
}

.sp-header-left {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.sp-back-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-space-1);
  font-size: 13px;
  color: var(--sp-text-subtle);
}

.sp-back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  margin-left: -10px;
  border-radius: var(--sp-radius-sm);
  border: 1px solid transparent;
  background: transparent;
  color: var(--sp-text);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease;
}

.sp-back-link:hover {
  background: var(--sp-surface-muted);
  border-color: var(--sp-border);
}

.sp-breadcrumb-sep {
  opacity: 0.45;
  font-size: 12px;
}

.sp-page-title {
  font-size: 28px !important;
  font-weight: 700 !important;
  line-height: 1.2 !important;
  color: var(--sp-text);
  word-break: break-word;
}

.sp-subtitle {
  font-size: 14px;
  color: var(--sp-text-muted);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.sp-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-space-1);
}

.sp-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 16px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid var(--sp-border);
  background: var(--sp-surface);
  color: var(--sp-text);
  transition: transform 150ms ease, background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
  white-space: nowrap;
}

.sp-btn:hover {
  background: var(--sp-surface-muted);
  border-color: var(--sp-border-strong);
}

.sp-btn:active {
  transform: translateY(1px);
}

.sp-btn-sm {
  min-height: 34px;
  padding: 0 12px;
  font-size: 13px;
  border-radius: 8px;
}

.sp-btn-primary {
  background: var(--sp-primary);
  border-color: var(--sp-primary);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(5, 150, 105, 0.28);
}

.sp-btn-primary:hover {
  background: var(--sp-primary-hover);
  border-color: var(--sp-primary-hover);
  color: #ffffff;
}

/* -------------------------------------------------------------------------- */
/* Profile Hero Card (Obsidian Card + Vibrant Coach-Style Avatar)             */
/* -------------------------------------------------------------------------- */
.sp-hero-card {
  position: relative;
  overflow: hidden;
  border-radius: var(--sp-radius);
  background: linear-gradient(135deg, #070a12 0%, #0f1624 58%, #131c2e 100%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 14px 36px -12px rgba(2, 6, 23, 0.55);
  color: #ffffff;
  padding: var(--sp-space-3);
  display: flex;
  flex-direction: column;
  gap: var(--sp-space-3);
}

.sp-hero-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 92% 14%, rgba(16, 185, 129, 0.20), transparent 36%),
    radial-gradient(circle at 12% 85%, rgba(59, 130, 246, 0.22), transparent 40%);
  pointer-events: none;
}

.sp-hero-main {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: var(--sp-space-3);
}

.sp-hero-identity {
  display: flex;
  align-items: center;
  gap: var(--sp-space-2);
  min-width: 0;
  flex: 1 1 320px;
}

.sp-avatar-frame {
  position: relative;
  width: 124px;
  height: 124px;
  flex-shrink: 0;
  border-radius: 22px;
  padding: 3px;
  background: linear-gradient(135deg, #38bdf8 0%, #6366f1 45%, #10b981 100%);
  box-shadow: 0 12px 28px rgba(37, 99, 235, 0.38);
}

.sp-avatar-inner {
  width: 100%;
  height: 100%;
  border-radius: 15px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    linear-gradient(135deg, #1d4ed8 0%, #4338ca 52%, #059669 100%);
  color: #ffffff;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: 0.03em;
  position: relative;
}

.sp-avatar-inner::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(45deg, rgba(255, 255, 255, 0.08) 25%, transparent 25%),
    linear-gradient(-45deg, rgba(255, 255, 255, 0.08) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, rgba(255, 255, 255, 0.08) 75%),
    linear-gradient(-45deg, transparent 75%, rgba(255, 255, 255, 0.08) 75%);
  background-size: 20px 20px;
  background-position: 0 0, 0 10px, 10px -10px, -10px 0;
  pointer-events: none;
}

.sp-avatar-inner img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  position: relative;
  z-index: 1;
}

.sp-avatar-initials {
  position: relative;
  z-index: 1;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
}

.sp-avatar-knight {
  position: absolute;
  right: -6px;
  bottom: -6px;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: #0f172a;
  border: 2px solid #34d399;
  color: #34d399;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45);
  z-index: 2;
}

.sp-hero-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.sp-hero-name {
  font-size: 20px !important;
  font-weight: 700 !important;
  color: #ffffff;
  line-height: 1.25;
}

.sp-badge-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.sp-hero-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.10);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #f8fafc;
}

.sp-hero-pill.is-emerald {
  background: rgba(16, 185, 129, 0.20);
  border-color: rgba(52, 211, 153, 0.45);
  color: #6ee7b7;
}

.sp-hero-pill.is-danger {
  background: rgba(239, 68, 68, 0.22);
  border-color: rgba(248, 113, 113, 0.45);
  color: #fca5a5;
}

.sp-hero-pill.is-blue {
  background: rgba(59, 130, 246, 0.22);
  border-color: rgba(96, 165, 250, 0.45);
  color: #bfdbfe;
}

.sp-hero-subline {
  font-size: 13px;
  color: #cbd5e1;
  line-height: 1.45;
}

/* Right KPI StatCards inside Hero */
.sp-hero-kpis {
  display: grid;
  grid-template-columns: repeat(3, minmax(136px, 1fr));
  gap: 12px;
  flex: 0 1 auto;
}

.sp-stat-card {
  border-radius: var(--sp-radius-md);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 132px;
  transition: border-color 160ms ease, background-color 160ms ease;
}

.sp-stat-card:hover {
  background: rgba(255, 255, 255, 0.10);
  border-color: rgba(52, 211, 153, 0.42);
}

.sp-stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #cbd5e1;
}

.sp-stat-value {
  font-size: 20px;
  font-weight: 700;
  color: #ffffff;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.sp-stat-trend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 500;
  color: #94a3b8;
}

.sp-stat-trend.is-up {
  color: #6ee7b7;
}

.sp-stat-trend.is-warn {
  color: #fca5a5;
}

/* -------------------------------------------------------------------------- */
/* Sticky Tab Navigation                                                      */
/* -------------------------------------------------------------------------- */
.sp-tabs-bar {
  position: sticky;
  top: 66px;
  z-index: 18;
  background: var(--sp-surface);
  border: 1px solid var(--sp-border);
  border-radius: var(--sp-radius);
  box-shadow: var(--sp-shadow);
  padding: 8px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sp-tabs-scroll {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  flex: 1 1 auto;
  min-width: 0;
}

.sp-tabs-scroll::-webkit-scrollbar {
  display: none;
}

.sp-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 36px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--sp-text-muted);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease;
}

.sp-tab-btn:hover {
  color: var(--sp-text);
  background: var(--sp-surface-muted);
}

.sp-tab-btn.is-active {
  background: #0f172a;
  color: #ffffff;
  border-color: #0f172a;
}

:root[data-theme="dark"] .sp-tab-btn.is-active,
body.dark-mode .sp-tab-btn.is-active {
  background: var(--sp-primary);
  border-color: var(--sp-primary);
  color: #022c22;
}

.sp-tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  background: var(--sp-primary-soft);
  color: var(--sp-primary);
}

.sp-tab-btn.is-active .sp-tab-count {
  background: rgba(255, 255, 255, 0.22);
  color: currentColor;
}

/* -------------------------------------------------------------------------- */
/* 12-Column Responsive Overview Grid & Cards                                 */
/* -------------------------------------------------------------------------- */
.sp-grid-12 {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--sp-space-2);
}

.sp-col-4 { grid-column: span 4; }
.sp-col-6 { grid-column: span 6; }
.sp-col-12 { grid-column: span 12; }

/* Progress Circles Row: Strictly 3 in one horizontal row */
.sp-progress-row {
  grid-column: span 12;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--sp-space-2);
}

.sp-progress-row .sp-card {
  padding: 18px;
}

.sp-hours-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--sp-primary-soft);
  border: 1px solid var(--sp-primary-border);
  color: var(--sp-primary);
  font-size: 12px;
  font-weight: 700;
}

.sp-card {
  background: var(--sp-surface);
  border: 1px solid var(--sp-border);
  border-radius: var(--sp-radius);
  box-shadow: var(--sp-shadow);
  padding: var(--sp-space-3);
  display: flex;
  flex-direction: column;
  gap: var(--sp-space-2);
  min-width: 0;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.sp-card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--sp-space-1);
}

.sp-card-title-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.sp-section-title {
  font-size: 18px !important;
  font-weight: 600 !important;
  line-height: 1.3 !important;
  color: var(--sp-text);
  display: flex;
  align-items: center;
  gap: 8px;
}

.sp-caption {
  font-size: 12px;
  line-height: 1.45;
  color: var(--sp-text-subtle);
}

.sp-body {
  font-size: 14px;
  line-height: 1.5;
  color: var(--sp-text);
}

/* StatusChip */
.sp-status-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  border: 1px solid transparent;
  white-space: nowrap;
}

.sp-status-chip.is-paid {
  color: var(--sp-paid);
  background: var(--sp-paid-bg);
  border-color: var(--sp-paid-border);
}

.sp-status-chip.is-free {
  color: var(--sp-free);
  background: var(--sp-free-bg);
  border-color: var(--sp-free-border);
}

.sp-status-chip.is-due {
  color: var(--sp-due);
  background: var(--sp-due-bg);
  border-color: var(--sp-due-border);
}

.sp-status-chip.is-frozen {
  color: var(--sp-frozen);
  background: var(--sp-frozen-bg);
  border-color: var(--sp-frozen-border);
}

.sp-status-chip.is-neutral {
  color: var(--sp-neutral);
  background: var(--sp-neutral-bg);
  border-color: var(--sp-neutral-border);
}

/* Row 1: Attendance Donut, Segmented Bar, ELO Horizontal Bars */
.sp-donut-row {
  display: flex;
  align-items: center;
  gap: var(--sp-space-2);
}

.sp-metric-list {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sp-metric-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  gap: 8px;
}

.sp-metric-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--sp-text-muted);
}

.sp-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}

.sp-seg-bar-track {
  width: 100%;
  height: 12px;
  border-radius: 999px;
  background: var(--sp-neutral-bg);
  overflow: hidden;
  display: flex;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--sp-border);
}

.sp-seg-slice {
  height: 100%;
  border-radius: 999px;
  transition: width 200ms ease;
}

.sp-elo-bars {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sp-elo-row {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr) 48px;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.sp-elo-track {
  height: 8px;
  border-radius: 999px;
  background: var(--sp-neutral-bg);
  overflow: hidden;
}

.sp-elo-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 200ms ease;
}

.sp-tooltip-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  border: 1px solid var(--sp-border);
  background: var(--sp-surface-muted);
  color: var(--sp-text-subtle);
  cursor: help;
}

.sp-tooltip-trigger:hover .sp-tooltip-bubble,
.sp-tooltip-trigger:focus-visible .sp-tooltip-bubble {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.sp-tooltip-bubble {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  width: 220px;
  padding: 8px 10px;
  border-radius: 10px;
  background: #0f172a;
  color: #f8fafc;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.45;
  box-shadow: var(--sp-shadow-lg);
  opacity: 0;
  visibility: hidden;
  transform: translateY(4px);
  transition: opacity 160ms ease, transform 160ms ease;
  z-index: 30;
  pointer-events: none;
  text-align: left;
}

/* -------------------------------------------------------------------------- */
/* Row 2: Monthly Fee Tracker (Clean Single-Chip Cells)                       */
/* -------------------------------------------------------------------------- */
.sp-fee-summary {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--sp-surface-muted);
  border: 1px solid var(--sp-border);
  font-size: 13px;
  font-weight: 600;
  color: var(--sp-text);
}

.sp-fee-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
}

.sp-fee-cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 12px;
  min-height: 98px;
  border-radius: 12px;
  border: 1px solid var(--sp-border);
  background: var(--sp-surface-muted);
  cursor: pointer;
  text-align: left;
  transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
}

.sp-fee-cell:hover {
  transform: translateY(-1px);
  border-color: var(--sp-primary-border);
  box-shadow: 0 6px 16px -6px rgba(15, 23, 42, 0.14);
}

.sp-fee-cell.is-paid {
  background: var(--sp-paid-bg);
  border-color: var(--sp-paid-border);
}

.sp-fee-cell.is-free {
  background: var(--sp-free-bg);
  border-color: var(--sp-free-border);
}

.sp-fee-cell.is-due {
  background: var(--sp-due-bg);
  border-color: var(--sp-due-border);
}

.sp-fee-cell.is-frozen {
  background: var(--sp-frozen-grad);
  border-color: var(--sp-frozen-border);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 4px 14px -4px rgba(14, 165, 233, 0.28);
  overflow: hidden;
}

.sp-fee-cell.is-frozen::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(125deg, rgba(255, 255, 255, 0.38) 0%, transparent 45%, rgba(186, 230, 253, 0.25) 100%);
  pointer-events: none;
}

.sp-fee-ice-icon {
  color: var(--sp-frozen);
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 10px;
  font-weight: 800;
}

.sp-fee-prev-tag {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--sp-neutral-bg);
  border: 1px solid var(--sp-border-strong);
  color: var(--sp-text-muted);
}

.sp-fee-cell.is-preenroll {
  opacity: 0.68;
}

.sp-fee-cell.is-preenroll:hover {
  opacity: 1;
}

.sp-fee-cell-month {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 700;
  color: var(--sp-text);
}

.sp-fee-cell-amount {
  font-size: 13px;
  font-weight: 600;
  color: var(--sp-text-muted);
  font-variant-numeric: tabular-nums;
}

/* -------------------------------------------------------------------------- */
/* Row 3: Charts (RatingChart & AttendanceChart with Tooltips)                */
/* -------------------------------------------------------------------------- */
.sp-chart-wrap {
  position: relative;
  width: 100%;
  min-height: 196px;
}

.sp-chart-svg {
  width: 100%;
  height: 196px;
  display: block;
  overflow: visible;
}

.sp-chart-hover-dot,
.sp-chart-hover-bar {
  cursor: pointer;
  transition: opacity 160ms ease, transform 160ms ease;
}

.sp-chart-hover-bar:hover {
  opacity: 0.85;
}

.sp-chart-tooltip {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #0f172a;
  color: #f8fafc;
  font-size: 12px;
  font-weight: 600;
  pointer-events: none;
  opacity: 0;
  transform: translateY(-2px);
  transition: opacity 150ms ease, transform 150ms ease;
  box-shadow: var(--sp-shadow);
  z-index: 10;
}

.sp-chart-tooltip.is-visible {
  opacity: 1;
  transform: translateY(0);
}

/* -------------------------------------------------------------------------- */
/* EmptyState & Popover / PIN Modal                                           */
/* -------------------------------------------------------------------------- */
.sp-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 10px;
  padding: 28px 18px;
  border-radius: var(--sp-radius-md);
  border: 1px dashed var(--sp-border-strong);
  background: var(--sp-surface-muted);
}

.sp-empty-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--sp-primary-soft);
  color: var(--sp-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.sp-popover-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(2, 6, 23, 0.56);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.sp-popover-card {
  width: 100%;
  max-width: 420px;
  border-radius: var(--sp-radius);
  background: var(--sp-surface-elevated);
  border: 1px solid var(--sp-border-strong);
  box-shadow: var(--sp-shadow-lg);
  color: var(--sp-text);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sp-status-choice-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.sp-choice-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 10px 6px;
  border-radius: 10px;
  border: 1.5px solid var(--sp-border);
  background: var(--sp-surface-muted);
  color: var(--sp-text);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 150ms ease;
}

.sp-choice-pill.is-selected[data-status="Paid"] {
  border-color: var(--sp-paid);
  background: var(--sp-paid-bg);
  color: var(--sp-paid);
}

.sp-choice-pill.is-selected[data-status="Free"] {
  border-color: var(--sp-free);
  background: var(--sp-free-bg);
  color: var(--sp-free);
}

.sp-choice-pill.is-selected[data-status="Frozen"] {
  border-color: var(--sp-frozen);
  background: var(--sp-frozen-grad);
  color: var(--sp-frozen);
  box-shadow: 0 2px 10px -2px rgba(14, 165, 233, 0.35);
}

.sp-choice-pill.is-selected[data-status="Due"] {
  border-color: var(--sp-due);
  background: var(--sp-due-bg);
  color: var(--sp-due);
}

.sp-ice-banner {
  padding: 12px;
  border-radius: 10px;
  background: var(--sp-frozen-grad);
  border: 1px solid var(--sp-frozen-border);
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--sp-frozen);
}

.sp-pin-box {
  padding: 12px;
  border-radius: 10px;
  background: var(--sp-due-bg);
  border: 1px solid var(--sp-due-border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sp-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sp-field label {
  font-size: 12px;
  font-weight: 600;
  color: var(--sp-text-muted);
}

.sp-input {
  width: 100%;
  min-height: 40px;
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid var(--sp-border-strong);
  background: var(--sp-surface);
  color: var(--sp-text);
  font-size: 14px;
}

/* Skeleton Loader */
.sp-skeleton-block {
  border-radius: 10px;
  background: linear-gradient(90deg, var(--sp-neutral-bg) 25%, rgba(148, 163, 184, 0.20) 50%, var(--sp-neutral-bg) 75%);
  background-size: 200% 100%;
  animation: spShimmer 1.4s infinite;
}

@keyframes spShimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* -------------------------------------------------------------------------- */
/* Responsive Breakpoints: Tablet (2-col) & Mobile (1-col, 3-col Fee Grid)    */
/* -------------------------------------------------------------------------- */
@media (max-width: 1024px) {
  .sp-progress-row { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .sp-col-4 { grid-column: span 4; }
  .sp-col-6 { grid-column: span 6; }
  .sp-fee-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .sp-hero-kpis { width: 100%; grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

@media (max-width: 640px) {
  .sp-root { gap: var(--sp-space-2); }
  .sp-page-title { font-size: 24px !important; }
  .sp-hero-card { padding: 16px; }
  .sp-avatar-frame { width: 104px; height: 104px; border-radius: 18px; }
  .sp-avatar-inner { font-size: 30px; }
  .sp-hero-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .sp-stat-card { min-width: 0; padding: 10px; }
  .sp-stat-value { font-size: 16px; }
  .sp-progress-row { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .sp-progress-row .sp-card { padding: 10px 8px !important; gap: 6px; }
  .sp-progress-row .sp-section-title { font-size: 12px !important; gap: 4px; }
  .sp-progress-row .sp-caption { font-size: 10.5px; }
  .sp-progress-row .sp-status-chip { padding: 2px 6px; font-size: 10px; }
  .sp-progress-row .sp-donut-row { flex-direction: column; align-items: center; text-align: center; gap: 6px; }
  .sp-progress-row .sp-donut-row svg { width: 58px !important; height: 58px !important; }
  .sp-progress-row .sp-metric-item { font-size: 11px; gap: 4px; }
  .sp-progress-row .sp-elo-row { grid-template-columns: 44px minmax(0, 1fr) 30px; gap: 4px; font-size: 10.5px; }
  .sp-col-4, .sp-col-6, .sp-col-12 { grid-column: span 12; }
  .sp-card { padding: 14px; }
  .sp-tabs-bar { top: 58px; padding: 6px 8px; }
  .sp-fee-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .sp-status-choice-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sp-fee-cell { padding: 10px; min-height: 92px; }
  .sp-actions { width: 100%; }
  .sp-actions .sp-btn { flex: 1 1 auto; }
}
`;

export function ensureStudentProfileStyles() {
  if (typeof document === 'undefined') return;
  let styleEl = document.getElementById(STUDENT_PROFILE_STYLE_ID);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STUDENT_PROFILE_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  if (styleEl.textContent !== STUDENT_PROFILE_STYLES) {
    styleEl.textContent = STUDENT_PROFILE_STYLES;
  }
}

export function formatCompactRs(amount) {
  const num = Number(amount) || 0;
  const hasCents = Math.round(num * 100) % 100 !== 0;
  return `Rs. ${num.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0
  })}`;
}

export function formatConsistentDate(val) {
  if (!val) return 'Not set';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function StatusChip({ status = 'Neutral', label = '', iconOnly = false }) {
  const norm = String(status || '').toLowerCase();
  let cls = 'is-neutral';
  let iconSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>';
  let defaultLabel = 'Not enrolled';

  if (norm === 'paid') {
    cls = 'is-paid';
    iconSvg = Icon('check', { size: 12 });
    defaultLabel = 'Paid';
  } else if (norm === 'free' || norm === 'waiver') {
    cls = 'is-free';
    iconSvg = Icon('sparkles', { size: 12 });
    defaultLabel = 'Free';
  } else if (norm === 'frozen' || norm === 'freeze' || norm === 'ice') {
    cls = 'is-frozen';
    iconSvg = Icon('snowflake', { size: 12 });
    defaultLabel = 'Frozen';
  } else if (norm === 'due' || norm === 'unpaid') {
    cls = 'is-due';
    iconSvg = Icon('alert-circle', { size: 12 });
    defaultLabel = 'Due';
  }

  const text = label || defaultLabel;
  return `<span class="sp-status-chip ${cls}" aria-label="${escapeHtml(text)}">${iconSvg}${iconOnly ? '' : `<span>${escapeHtml(text)}</span>`}</span>`;
}

export function StatCard({ label, value, trend = '', trendType = 'neutral', icon = 'activity' }) {
  const trendCls = trendType === 'up' ? 'is-up' : (trendType === 'warn' ? 'is-warn' : '');
  return `
    <div class="sp-stat-card">
      <div class="sp-stat-top">
        <span>${escapeHtml(label)}</span>
        ${Icon(icon, { size: 14 })}
      </div>
      <div class="sp-stat-value">${escapeHtml(String(value))}</div>
      ${trend ? `<div class="sp-stat-trend ${trendCls}">${escapeHtml(trend)}</div>` : ''}
    </div>
  `;
}

export function FeeMonthCell({ monthCell, curYr, monthlyFee = 4500 }) {
  const { idx, ym, monthLabel, monthShort, fp, status, isBeforeEnroll, isFuture } = monthCell;
  const labelText = monthLabel || `${monthShort} ${curYr}`;
  const isPaid = status === 'Paid';
  const isFree = status === 'Free';
  const isFrozen = status === 'Frozen';
  const isDue = status === 'Due';
  const isMuted = !isPaid && !isFree && !isFrozen && !isDue;
  const cellStateCls = isPaid
    ? 'is-paid'
    : isFree
      ? 'is-free'
      : isFrozen
        ? 'is-frozen'
        : isDue
          ? 'is-due'
          : 'is-preenroll';

  const chipStatus = isPaid ? 'Paid' : isFree ? 'Free' : isFrozen ? 'Frozen' : isDue ? 'Due' : 'Neutral';
  const chipLabel = isPaid ? 'Paid' : isFree ? 'Free' : isFrozen ? 'Frozen' : isDue ? 'Due' : (isFuture ? 'Upcoming' : 'Not enrolled');
  const amountText = isPaid
    ? formatCompactRs(fp?.amount || monthlyFee)
    : isFree
      ? 'Waived (Rs. 0)'
      : isFrozen
        ? 'Ice · Frozen (Rs. 0)'
        : isDue
          ? formatCompactRs(monthlyFee)
          : '—';

  return `
    <button
      type="button"
      class="sp-fee-cell ${cellStateCls} sp-month-cell-trigger ${isMuted ? 'is-muted-cell' : ''}"
      data-month-idx="${idx ?? monthCell.monthIdx}"
      data-ym="${escapeHtml(ym || '')}"
      aria-label="${escapeHtml(`${labelText}: ${chipLabel}, ${amountText}. Click to update fee status or freeze/unfreeze.`)}"
    >
      <div class="sp-fee-cell-month">
        <span>${escapeHtml(labelText)}</span>
        <span style="display:inline-flex;align-items:center;gap:4px;">
          ${isBeforeEnroll ? `<span class="sp-fee-prev-tag" title="Added Previous Month">Prev</span>` : ''}
          ${isFrozen ? `<span class="sp-fee-ice-icon" title="Month Frozen (Ice)">${Icon('snowflake', { size: 13 })}</span>` : ''}
          ${isPaid ? `<span title="PIN protected">${Icon('lock', { size: 12 })}</span>` : ''}
        </span>
      </div>
      ${StatusChip({ status: chipStatus, label: chipLabel })}
      <div class="sp-fee-cell-amount">${escapeHtml(amountText)}</div>
    </button>
  `;
}

export function FeeTracker({ monthCells, enrolledLabel = '', curYr, monthlyFee = 4500, paidCount, freeCount, frozenCount = 0, dueCount, totalPaidAmount }) {
  const parts = [`${paidCount} paid`, `${freeCount} free`];
  if (frozenCount > 0) parts.push(`${frozenCount} frozen`);
  parts.push(`${dueCount} due`, formatCompactRs(totalPaidAmount));
  const summaryText = parts.join(' · ');
  return `
    <div class="sp-card sp-col-12" role="region" aria-label="Monthly Fee Payment Tracker">
      <div class="sp-card-header">
        <div class="sp-card-title-group">
          <h3 class="sp-section-title">${Icon('calendar', { size: 18 })}<span>Monthly Fee Tracker${enrolledLabel ? ` (Joined ${escapeHtml(enrolledLabel)})` : ` (${curYr})`}</span></h3>
          <p class="sp-caption">Showing joined month onward (${monthCells.length} ${monthCells.length === 1 ? 'month' : 'months'}). Click any month to mark Paid, Free, Due, or Freeze (Ice) / Unfreeze.</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" id="sp-add-prev-month-btn" class="sp-btn sp-btn-sm">
            ${Icon('plus', { size: 14 })}<span>Add Previous Month</span>
          </button>
          <div class="sp-fee-summary" aria-label="Fee summary">
            <span>${escapeHtml(summaryText)}</span>
          </div>
        </div>
      </div>
      <div class="sp-fee-grid">
        ${monthCells.map(cell => FeeMonthCell({ monthCell: cell, curYr, monthlyFee })).join('')}
      </div>
    </div>
  `;
}

export function renderFeeMonthPopoverHtml({ monthLabel, monthShort, curYr, currentStatus, currentAmount, currentDateVal, isProtectedPaid, studentName }) {
  const titleLabel = monthLabel || `${monthShort} ${curYr}`;
  const isCurrentlyFrozen = currentStatus === 'Frozen';
  const active = (currentStatus === 'Paid' || currentStatus === 'Free' || currentStatus === 'Frozen' || currentStatus === 'Due') ? currentStatus : 'Paid';
  const dateInputVal = currentDateVal || new Date().toISOString().slice(0, 10);
  return `
    <div class="sp-popover-backdrop" id="sp-fee-popover-backdrop" role="dialog" aria-modal="true" aria-labelledby="sp-fee-popover-title">
      <div class="sp-popover-card" id="sp-fee-popover-card" style="max-width:460px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div>
            <h3 id="sp-fee-popover-title" class="sp-section-title">${escapeHtml(titleLabel)} Fee Status</h3>
            <p class="sp-caption">${escapeHtml(studentName)}</p>
          </div>
          <button type="button" class="sp-btn sp-btn-sm" id="sp-fee-popover-close" aria-label="Close fee dialog">${Icon('x', { size: 16 })}</button>
        </div>

        ${isCurrentlyFrozen ? `
          <div class="sp-ice-banner" role="status">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;">
                ${Icon('snowflake', { size: 15 })}<span>Month Frozen (Ice)</span>
              </span>
              <button type="button" id="sp-fee-unfreeze-btn" class="sp-btn sp-btn-sm" style="border-color:var(--sp-frozen-border);color:var(--sp-frozen);">
                ${Icon('sun', { size: 13 })}<span>Unfreeze Now</span>
              </button>
            </div>
            <p class="sp-caption" style="color:inherit;opacity:0.9;">This month is frozen (student was absent, excluded from dues). Click Unfreeze or select Paid / Free below.</p>
          </div>
        ` : ''}

        ${isProtectedPaid ? `
          <div class="sp-pin-box" role="alert">
            <div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:var(--sp-due);">
              ${Icon('lock', { size: 14 })}<span>Protected Paid Payment</span>
            </div>
            <p class="sp-caption" style="color:var(--sp-due);">This month is already marked Paid. Enter admin PIN to change or freeze it.</p>
            <input
              type="password"
              inputmode="numeric"
              maxlength="12"
              id="sp-fee-pin-input"
              class="sp-input"
              placeholder="Enter PIN (1234)"
              aria-label="Admin PIN required to modify paid month"
            />
            <div id="sp-fee-pin-err" class="sp-caption" style="color:var(--sp-due);display:none;"></div>
          </div>
        ` : ''}

        <div class="sp-field">
          <label>Select Status</label>
          <div class="sp-status-choice-grid" role="radiogroup" aria-label="Monthly fee status">
            ${[
              { val: 'Paid', label: 'Paid', icon: 'check-circle' },
              { val: 'Free', label: 'Free', icon: 'sparkles' },
              { val: 'Frozen', label: 'Freeze (Ice)', icon: 'snowflake' },
              { val: 'Due', label: isCurrentlyFrozen ? 'Unfreeze (Due)' : 'Due', icon: 'alert-circle' }
            ].map(opt => `
              <button
                type="button"
                class="sp-choice-pill ${active === opt.val ? 'is-selected' : ''}"
                data-status="${opt.val}"
                aria-pressed="${active === opt.val ? 'true' : 'false'}"
              >
                ${Icon(opt.icon, { size: 16 })}
                <span>${opt.label}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="sp-field">
            <label for="sp-fee-amount-input">Amount (Rs.)</label>
            <input type="number" min="0" step="100" id="sp-fee-amount-input" class="sp-input" value="${Number(currentAmount) || 4500}" />
          </div>
          <div class="sp-field">
            <label for="sp-fee-date-input">Date</label>
            <input type="date" id="sp-fee-date-input" class="sp-input" value="${escapeHtml(dateInputVal)}" />
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
          <button type="button" class="sp-btn" id="sp-fee-popover-cancel">Cancel</button>
          <button type="button" class="sp-btn sp-btn-primary" id="sp-fee-popover-save">${Icon('check', { size: 15 })}<span>Save Status</span></button>
        </div>
      </div>
    </div>
  `;
}

export function renderAddPreviousMonthModalHtml({ studentName, defaultMonthVal, monthlyFee = 4500 }) {
  return `
    <div class="sp-popover-backdrop" id="sp-prev-month-backdrop" role="dialog" aria-modal="true" aria-labelledby="sp-prev-month-title">
      <div class="sp-popover-card" id="sp-prev-month-card" style="max-width:420px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div>
            <h3 id="sp-prev-month-title" class="sp-section-title">Add Previous Fee Month</h3>
            <p class="sp-caption">${escapeHtml(studentName)} · Track earlier months before enrollment</p>
          </div>
          <button type="button" class="sp-btn sp-btn-sm" id="sp-prev-month-close" aria-label="Close dialog">${Icon('x', { size: 16 })}</button>
        </div>
        <div class="sp-field">
          <label for="sp-prev-month-input">Select Previous Month *</label>
          <input type="month" id="sp-prev-month-input" class="sp-input" value="${escapeHtml(defaultMonthVal)}" />
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="sp-field">
            <label for="sp-prev-month-status">Initial Status</label>
            <select id="sp-prev-month-status" class="sp-input">
              <option value="Due" selected>Due (Unpaid)</option>
              <option value="Paid">Paid (Generate Invoice)</option>
              <option value="Free">Free / Waiver</option>
              <option value="Frozen">Frozen (Ice — Absent Month)</option>
            </select>
          </div>
          <div class="sp-field">
            <label for="sp-prev-month-amount">Fee Amount (Rs.)</label>
            <input type="number" min="0" step="100" id="sp-prev-month-amount" class="sp-input" value="${Number(monthlyFee) || 4500}" />
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
          <button type="button" class="sp-btn" id="sp-prev-month-cancel">Cancel</button>
          <button type="button" class="sp-btn sp-btn-primary" id="sp-prev-month-save">${Icon('plus', { size: 15 })}<span>Add Month</span></button>
        </div>
      </div>
    </div>
  `;
}

export function renderPinVerifyModalHtml({ title, subtitle, confirmLabel = 'Unlock & Continue' }) {
  return `
    <div class="sp-popover-backdrop" id="sp-pin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sp-pin-modal-title">
      <div class="sp-popover-card" id="sp-pin-modal-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="sp-empty-icon" style="width:38px;height:38px;background:var(--sp-due-bg);color:var(--sp-due);">${Icon('lock', { size: 18 })}</span>
            <div>
              <h3 id="sp-pin-modal-title" class="sp-section-title">${escapeHtml(title)}</h3>
              <p class="sp-caption">${escapeHtml(subtitle)}</p>
            </div>
          </div>
          <button type="button" class="sp-btn sp-btn-sm" id="sp-pin-modal-close" aria-label="Close PIN prompt">${Icon('x', { size: 16 })}</button>
        </div>

        <div class="sp-field">
          <label for="sp-pin-verify-input">Admin Security PIN</label>
          <input
            type="password"
            inputmode="numeric"
            maxlength="12"
            id="sp-pin-verify-input"
            class="sp-input"
            placeholder="Enter PIN (1234)"
            autocomplete="off"
          />
          <div id="sp-pin-verify-err" class="sp-caption" style="color:var(--sp-due);display:none;"></div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="sp-btn" id="sp-pin-modal-cancel">Cancel</button>
          <button type="button" class="sp-btn sp-btn-primary" id="sp-pin-modal-confirm">${Icon('shield', { size: 15 })}<span>${escapeHtml(confirmLabel)}</span></button>
        </div>
      </div>
    </div>
  `;
}

export function EmptyState({ icon = 'info', title, description, ctaId = '', ctaLabel = '' }) {
  return `
    <div class="sp-empty">
      <div class="sp-empty-icon">${Icon(icon, { size: 20 })}</div>
      <div style="font-size:15px;font-weight:600;color:var(--sp-text);">${escapeHtml(title)}</div>
      <p class="sp-caption" style="max-width:340px;">${escapeHtml(description)}</p>
      ${ctaId && ctaLabel ? `
        <button type="button" id="${escapeHtml(ctaId)}" class="sp-btn sp-btn-sm sp-btn-primary">${Icon('plus', { size: 14 })}<span>${escapeHtml(ctaLabel)}</span></button>
      ` : ''}
    </div>
  `;
}

export function RatingChart({ student, tournamentsPlayed = [] }) {
  const realElo = Number(student.rating ?? student.eloRating) || 1200;
  const rawHistory = Array.isArray(student.ratingHistory)
    ? student.ratingHistory
    : (Array.isArray(student.fideHistory) ? student.fideHistory : []);

  const validPoints = rawHistory
    .map(p => ({
      label: String(p?.label || p?.month || p?.period || p?.date || '').slice(0, 8),
      rating: Number(p?.rating ?? p?.elo ?? p?.value ?? 0)
    }))
    .filter(p => Number.isFinite(p.rating) && p.rating > 0);

  if (validPoints.length === 0) {
    tournamentsPlayed.forEach((tp, idx) => {
      const r = Number(tp?.ratingAfter || tp?.newRating || tp?.elo || 0);
      if (r > 0) validPoints.push({ label: String(tp?.name || `E${idx + 1}`).slice(0, 8), rating: r });
    });
  }

  if (validPoints.length < 2) {
    return EmptyState({
      icon: 'trending-up',
      title: `Current Baseline Rating: ${realElo}`,
      description: 'Multi-period ELO history populates automatically once FIDE syncs or rated tournament events are recorded.',
      ctaId: 'stu-chart-sync-fide',
      ctaLabel: student.fideId ? 'Sync FIDE History' : ''
    });
  }

  const pts = validPoints.slice(-8);
  const delta = pts[pts.length - 1].rating - pts[pts.length - 2].rating;
  const deltaText = delta >= 0 ? `+${delta} vs prev` : `${delta} vs prev`;
  const minR = Math.floor((Math.min(...pts.map(p => p.rating)) - 40) / 25) * 25;
  const maxR = Math.ceil((Math.max(...pts.map(p => p.rating)) + 40) / 25) * 25;
  const range = Math.max(50, maxR - minR);

  const W = 440;
  const H = 176;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const coords = pts.map((p, i) => ({
    ...p,
    x: padL + (i * plotW) / Math.max(1, pts.length - 1),
    y: padT + plotH - ((p.rating - minR) / range) * plotH
  }));

  const polyline = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const area = `${padL},${padT + plotH} ${polyline} ${coords[coords.length - 1].x.toFixed(1)},${padT + plotH}`;
  const ticks = [0, 0.5, 1].map(t => ({
    val: Math.round(minR + t * range),
    y: (padT + plotH - t * plotH).toFixed(1)
  }));

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span class="sp-caption">Last ${pts.length} recorded periods</span>
      <span class="sp-status-chip ${delta >= 0 ? 'is-paid' : 'is-due'}">${escapeHtml(deltaText)}</span>
    </div>
    <div class="sp-chart-wrap" role="img" aria-label="FIDE rating progression from ${pts[0].rating} to ${pts[pts.length - 1].rating}">
      <div class="sp-chart-tooltip" id="sp-rating-tooltip"></div>
      <svg viewBox="0 0 ${W} ${H}" class="sp-chart-svg">
        <defs>
          <linearGradient id="spEloGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stop-color="#10b981" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#10b981" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        ${ticks.map(tk => `
          <line x1="${padL}" y1="${tk.y}" x2="${W - padR}" y2="${tk.y}" stroke="var(--sp-chart-grid)" stroke-dasharray="3,3" />
          <text x="${padL - 8}" y="${Number(tk.y) + 4}" text-anchor="end" font-size="11" fill="var(--sp-text-subtle)">${tk.val}</text>
        `).join('')}
        <polygon points="${area}" fill="url(#spEloGrad)" />
        <polyline points="${polyline}" fill="none" stroke="var(--sp-primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        ${coords.map((c, idx) => `
          <g class="sp-chart-hover-dot" tabindex="0" data-tip="${escapeHtml(`${c.label || `P${idx + 1}`}: ${c.rating} ELO`)}" data-target="sp-rating-tooltip" aria-label="${escapeHtml(`${c.label}: ${c.rating} ELO`)}">
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="8" fill="transparent" />
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="var(--sp-primary)" stroke="var(--sp-surface)" stroke-width="2" />
            <text x="${c.x.toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--sp-text-subtle)">${escapeHtml(c.label || `P${idx + 1}`)}</text>
          </g>
        `).join('')}
      </svg>
    </div>
  `;
}

export function AttendanceChart({ stuSessions = [], monthlyBreakdown = null, dailyHours = 2 }) {
  const hasBreakdown = Array.isArray(monthlyBreakdown) && monthlyBreakdown.length > 0;
  if (!hasBreakdown && (!Array.isArray(stuSessions) || stuSessions.length === 0)) {
    return EmptyState({
      icon: 'calendar-check',
      title: 'No attendance sessions recorded yet',
      description: 'Mark attendance in Branches & Table Attendance to plot real monthly classes held vs attended.'
    });
  }

  const hrsRate = Number(dailyHours) > 0 ? Number(dailyHours) : 2;
  let bars = [];
  if (hasBreakdown) {
    bars = monthlyBreakdown.slice(-6).map(m => ({
      label: m.label,
      present: m.attendedCount,
      total: m.totalClassesInMonth,
      hours: m.hours,
      targetHours: m.targetHours || 0,
      calcByHours: Boolean(m.calcByHours),
      pct: m.pct
    }));
  } else {
    const byMonth = new Map();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    stuSessions.forEach(s => {
      const d = new Date(s.date);
      const key = Number.isNaN(d.getTime()) ? String(s.date || '').slice(0, 7) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = Number.isNaN(d.getTime()) ? key : monthNames[d.getMonth()];
      const cur = byMonth.get(key) || { label, present: 0, total: 0, hours: 0 };
      cur.total += 1;
      if (s.present) {
        cur.present += 1;
        cur.hours += Number(s.hours) > 0 ? Number(s.hours) : hrsRate;
      }
      byMonth.set(key, cur);
    });
    bars = Array.from(byMonth.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([, v]) => ({
        ...v,
        hours: Math.round(v.hours * 10) / 10,
        pct: Math.round((v.present / Math.max(1, v.total)) * 100)
      }));
  }

  const totalHoursAll = Math.round(bars.reduce((acc, b) => acc + b.hours, 0) * 10) / 10;
  const W = 440;
  const H = 184;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const targetY = (padT + plotH - (90 / 100) * plotH).toFixed(1);
  const slotW = plotW / Math.max(1, bars.length);
  const barW = Math.min(34, slotW * 0.56);

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
      <span class="sp-caption">Target threshold: 90% · Rate: ${hrsRate}h/day</span>
      <span class="sp-status-chip is-paid">${totalHoursAll}h logged · ${bars.length} ${bars.length === 1 ? 'mo' : 'mos'}</span>
    </div>
    <div class="sp-chart-wrap" role="img" aria-label="Monthly attendance percentage and class hours bar chart with 90 percent target line">
      <div class="sp-chart-tooltip" id="sp-att-tooltip"></div>
      <svg viewBox="0 0 ${W} ${H}" class="sp-chart-svg">
        ${[0, 50, 100].map(pct => {
          const y = (padT + plotH - (pct / 100) * plotH).toFixed(1);
          return `
            <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--sp-chart-grid)" />
            <text x="${padL - 6}" y="${Number(y) + 4}" text-anchor="end" font-size="11" fill="var(--sp-text-subtle)">${pct}%</text>
          `;
        }).join('')}
        <line x1="${padL}" y1="${targetY}" x2="${W - padR}" y2="${targetY}" stroke="var(--sp-chart-target)" stroke-width="1.5" stroke-dasharray="4,4" />
        <text x="${W - padR}" y="${Number(targetY) - 5}" text-anchor="end" font-size="11" font-weight="600" fill="var(--sp-chart-target)">90% Target</text>
        ${bars.map((b, i) => {
          const x = padL + i * slotW + (slotW - barW) / 2;
          const bh = Math.max(6, (b.pct / 100) * plotH);
          const y = padT + plotH - bh;
          const fill = b.pct >= 90 ? 'var(--sp-primary)' : '#f59e0b';
          return `
            <g class="sp-chart-hover-bar" tabindex="0" data-tip="${escapeHtml(b.targetHours > 0 ? `${b.label}: ${b.pct}% (${b.hours}h / ${b.targetHours}h target · ${b.present}/${b.total} classes)` : `${b.label}: ${b.pct}% (${b.present}/${b.total} classes · ${b.hours}h)`)}" data-target="sp-att-tooltip" aria-label="${escapeHtml(`${b.label}: ${b.pct}% attendance, ${b.hours} hours`)}">
              <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="6" fill="${fill}" />
              <text x="${(x + barW / 2).toFixed(1)}" y="${H - 14}" text-anchor="middle" font-size="11" fill="var(--sp-text-subtle)">${escapeHtml(b.label)}</text>
              <text x="${(x + barW / 2).toFixed(1)}" y="${H - 2}" text-anchor="middle" font-size="10" font-weight="600" fill="var(--sp-primary)">${b.hours}h</text>
            </g>
          `;
        }).join('')}
      </svg>
    </div>
  `;
}

export function renderDeleteStudentModalHtml({ studentName, studentNo }) {
  return `
    <div class="sp-popover-backdrop" id="sp-delete-stu-backdrop" role="dialog" aria-modal="true" aria-labelledby="sp-delete-stu-title" style="position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.68);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;">
      <div class="sp-popover-card" id="sp-delete-stu-card" style="width:100%;max-width:440px;background:var(--ds-surface,#ffffff);color:var(--ds-text,#0f172a);border:1px solid var(--ds-border,#e2e8f0);border-radius:18px;padding:20px;box-shadow:0 24px 64px rgba(0,0,0,0.42);display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="sp-empty-icon" style="width:40px;height:40px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:rgba(239,68,68,0.12);color:#dc2626;flex-shrink:0;">${Icon('trash', { size: 18 })}</span>
            <div>
              <h3 id="sp-delete-stu-title" class="sp-section-title" style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text,#0f172a);">Delete Student?</h3>
              <p class="sp-caption" style="margin:2px 0 0;font-size:12px;color:var(--ds-text-muted,#64748b);">${escapeHtml(studentName)} (${escapeHtml(studentNo || 'NCU-STU')})</p>
            </div>
          </div>
          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="sp-delete-stu-close" aria-label="Close delete confirmation" style="padding:4px 8px;">${Icon('x', { size: 16 })}</button>
        </div>
        <p class="sp-body" style="margin:0;font-size:13px;line-height:1.5;color:var(--ds-text-muted,#64748b);">This will remove <strong style="color:var(--ds-text,#0f172a);">${escapeHtml(studentName)}</strong> from active academy rosters and move their record to the Super Admin Recycle Bin.</p>
        <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;border-top:1px solid var(--ds-border,#e2e8f0);">
          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="sp-delete-stu-cancel" style="font-weight:700;">Cancel</button>
          <button type="button" class="ds-btn ds-btn-sm" id="sp-delete-stu-confirm" style="background:#dc2626;border:1px solid #dc2626;color:#ffffff;font-weight:800;">${Icon('trash', { size: 15 })}<span>Delete Student</span></button>
        </div>
      </div>
    </div>
  `;
}

export function renderStudentProfileSkeleton() {
  return `
    <div class="sp-root" aria-busy="true" aria-label="Loading student profile">
      <div class="sp-skeleton-block" style="height:48px;width:55%;"></div>
      <div class="sp-skeleton-block" style="height:148px;width:100%;border-radius:16px;"></div>
      <div class="sp-grid-12">
        <div class="sp-col-4 sp-skeleton-block" style="height:170px;border-radius:16px;"></div>
        <div class="sp-col-4 sp-skeleton-block" style="height:170px;border-radius:16px;"></div>
        <div class="sp-col-4 sp-skeleton-block" style="height:170px;border-radius:16px;"></div>
      </div>
    </div>
  `;
}
