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
/* Student Profile Design Tokens — Flat Scandinavian Minimalist (tokens.css)  */
/* -------------------------------------------------------------------------- */
.sp-root {
  --sp-font: var(--font-sans);
  --sp-space-1: var(--space-2);
  --sp-space-2: var(--space-4);
  --sp-space-3: var(--space-6);
  --sp-space-4: var(--space-8);
  --sp-radius: var(--radius-card);
  --sp-radius-md: var(--radius-row);
  --sp-radius-sm: var(--radius-input);

  /* Surfaces & Zero Card Borders */
  --sp-surface: var(--surface);
  --sp-surface-muted: var(--surface-raised);
  --sp-surface-elevated: var(--surface);
  --sp-border: transparent;
  --sp-border-strong: var(--border);
  --sp-shadow: none;
  --sp-shadow-lg: var(--shadow-float);

  /* Text */
  --sp-text: var(--text-primary);
  --sp-text-muted: var(--text-secondary);
  --sp-text-subtle: var(--text-secondary);

  /* Primary Action = Action Bg / Action Text (Black pill Light, White pill Dark) */
  --sp-primary: var(--action-bg);
  --sp-primary-hover: var(--action-bg);
  --sp-primary-soft: var(--surface-raised);
  --sp-primary-border: transparent;
  --sp-primary-contrast: var(--action-text);

  /* Semantic Status Tokens */
  --sp-paid: var(--success);
  --sp-paid-bg: var(--success-soft);
  --sp-paid-border: transparent;

  --sp-free: var(--info);
  --sp-free-bg: var(--info-soft);
  --sp-free-border: transparent;

  --sp-due: var(--danger);
  --sp-due-bg: var(--danger-soft);
  --sp-due-border: transparent;

  --sp-frozen: var(--info);
  --sp-frozen-bg: var(--info-soft);
  --sp-frozen-border: transparent;
  --sp-frozen-grad: var(--surface-raised);

  --sp-neutral: var(--text-secondary);
  --sp-neutral-bg: var(--surface-raised);
  --sp-neutral-border: transparent;

  --sp-focus: var(--action-bg);
  --sp-chart-grid: var(--border);
  --sp-chart-target: var(--text-secondary);

  font-family: var(--sp-font);
  color: var(--sp-text);
  display: flex;
  flex-direction: column;
  gap: var(--sp-space-2);
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

.sp-root *, .sp-root *::before, .sp-root *::after {
  box-sizing: border-box;
  font-family: inherit;
}

.sp-root h1, .sp-root h2, .sp-root h3, .sp-root h4 {
  font-family: var(--font-sans) !important;
  text-transform: none;
  margin: 0;
}

.sp-root :focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

@media (prefers-reduced-motion: reduce) {
  .sp-root *, .sp-popover-backdrop, .sp-popover-card {
    transition: none !important;
    animation: none !important;
  }
}

/* -------------------------------------------------------------------------- */
/* Single Profile Header Card + Actions + Coach Avatar Chips                  */
/* -------------------------------------------------------------------------- */
.sp-back-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}

.sp-back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 14px;
  border-radius: var(--radius-pill);
  border: none;
  background: var(--surface);
  color: var(--text-primary);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 160ms ease, transform 160ms ease;
}

.sp-back-link:hover {
  background: var(--surface-raised);
}

.sp-breadcrumb-sep {
  opacity: 0.45;
  font-size: 13px;
}

.sp-header-card {
  border-radius: var(--radius-card);
  background: var(--surface);
  border: none;
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.sp-header-top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.sp-hero-identity {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
  flex: 1 1 360px;
}

.sp-avatar-circle {
  width: 72px;
  height: 72px;
  flex-shrink: 0;
  border-radius: var(--radius-pill);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--action-bg);
  color: var(--action-text);
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.sp-avatar-circle img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.sp-hero-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.sp-page-title {
  font-size: clamp(28px, 3.6vw, 44px) !important;
  font-weight: 500 !important;
  line-height: 1.08 !important;
  letter-spacing: -0.035em !important;
  color: var(--text-primary);
  word-break: break-word;
}

.sp-meta-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  color: var(--text-secondary);
}

.sp-status-dot-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: var(--radius-pill);
  background: var(--surface-raised);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
}

.sp-coaches-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}

.sp-coach-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 3px 10px 3px 4px;
  border-radius: var(--radius-pill);
  background: var(--surface-raised);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
}

.sp-coach-chip-ava {
  width: 22px;
  height: 22px;
  border-radius: var(--radius-pill);
  background: var(--action-bg);
  color: var(--action-text);
  font-size: 10px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.sp-coach-chip-ava img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sp-coaches-more-btn {
  min-height: 30px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  border: none;
  background: var(--surface-raised);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease;
}

.sp-coaches-more-btn:hover {
  background: var(--input);
  color: var(--text-primary);
}

.sp-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.sp-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 16px;
  border-radius: var(--radius-pill);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  background: var(--surface-raised);
  color: var(--text-primary);
  transition: transform 150ms ease, background-color 160ms ease, color 160ms ease;
  white-space: nowrap;
}

.sp-btn:hover {
  background: var(--input);
}

.sp-btn:active {
  transform: scale(0.98);
}

.sp-btn-sm {
  min-height: 40px;
  padding: 0 14px;
  font-size: 13.5px;
}

.sp-btn-primary {
  background: var(--action-bg) !important;
  color: var(--action-text) !important;
}

.sp-btn-primary *,
.sp-btn-primary svg {
  color: var(--action-text) !important;
}

.sp-btn-primary:hover {
  opacity: 0.9;
}

.sp-btn-danger-text {
  background: transparent;
  color: var(--danger);
  border: none;
  min-height: 40px;
  padding: 8px 12px;
  border-radius: var(--radius-row);
  width: 100%;
  justify-content: flex-start;
}

.sp-btn-danger-text:hover {
  background: var(--danger-soft);
}

.sp-more-wrap {
  position: relative;
  display: inline-flex;
}

.sp-more-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  min-width: 196px;
  padding: 6px;
  border-radius: var(--radius-row);
  background: var(--surface);
  box-shadow: var(--shadow-float);
  border: 1px solid var(--border);
  z-index: 40;
  display: none;
  flex-direction: column;
  gap: 4px;
}

.sp-more-menu.is-open {
  display: flex;
}

.sp-more-item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 12px;
  border-radius: 12px;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  width: 100%;
}

.sp-more-item:hover {
  background: var(--surface-raised);
}

.sp-more-item.is-danger {
  color: var(--danger);
}

.sp-more-item.is-danger:hover {
  background: var(--danger-soft);
}

/* -------------------------------------------------------------------------- */
/* Segmented Tabs Row                                                         */
/* -------------------------------------------------------------------------- */
.sp-tabs-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.sp-tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  font-size: 13px;
  font-weight: 600;
  background: var(--surface-raised);
  color: var(--text-secondary);
}

.ui-seg-btn.is-active .sp-tab-count {
  background: rgba(128, 128, 128, 0.25);
  color: var(--action-text);
}

/* -------------------------------------------------------------------------- */
/* Overview Hero Row: Warm Attendance Card + Green Fee Card + ELO Vertical Bars */
/* -------------------------------------------------------------------------- */
.sp-grid-12 {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--space-4);
}

.sp-col-4 { grid-column: span 4; }
.sp-col-6 { grid-column: span 6; }
.sp-col-12 { grid-column: span 12; }

.sp-overview-hero-grid {
  grid-column: span 12;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(240px, 0.95fr);
  gap: var(--space-4);
}

.sp-overview-hero-grid.is-coach-two-col {
  grid-template-columns: minmax(0, 1fr) minmax(260px, 1fr);
}

.sp-card {
  background: var(--surface);
  border: none;
  border-radius: var(--radius-card);
  box-shadow: none;
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.sp-card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.sp-card-title-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.sp-section-title {
  font-size: 18px !important;
  font-weight: 600 !important;
  line-height: 1.25 !important;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.sp-caption {
  font-size: 13px;
  line-height: 1.45;
  color: var(--text-secondary);
}

.sp-body {
  font-size: 15px;
  line-height: 1.5;
  color: var(--text-primary);
}

.sp-hours-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  background: var(--surface-raised);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
}

/* StatusChip (with dot/icon + label) */
.sp-status-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: var(--radius-pill);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  border: none;
  white-space: nowrap;
}

.sp-status-chip.is-paid {
  color: var(--success);
  background: var(--success-soft);
}

.sp-status-chip.is-free {
  color: var(--info);
  background: var(--info-soft);
}

.sp-status-chip.is-due {
  color: var(--danger);
  background: var(--danger-soft);
}

.sp-status-chip.is-frozen {
  color: var(--info);
  background: var(--info-soft);
}

.sp-status-chip.is-neutral {
  color: var(--text-secondary);
  background: var(--surface-raised);
}

/* Raised row helper inside cards */
.sp-raised-row {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-row);
  background: var(--surface-raised);
  border: none;
}

.sp-tooltip-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-pill);
  border: none;
  background: var(--surface-raised);
  color: var(--text-secondary);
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
  width: 230px;
  padding: 10px 12px;
  border-radius: var(--radius-row);
  background: var(--sidebar);
  color: var(--sidebar-text);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.45;
  box-shadow: var(--shadow-float);
  opacity: 0;
  visibility: hidden;
  transform: translateY(4px);
  transition: opacity 160ms ease, transform 160ms ease;
  z-index: 30;
  pointer-events: none;
  text-align: left;
}

/* -------------------------------------------------------------------------- */
/* Row 2: Monthly Fee Tracker (Flat Surface-Raised Cells)                     */
/* -------------------------------------------------------------------------- */
.sp-fee-summary {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 6px 14px;
  border-radius: var(--radius-pill);
  background: var(--surface-raised);
  border: none;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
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
  border-radius: var(--radius-row);
  border: none;
  background: var(--surface-raised);
  cursor: pointer;
  text-align: left;
  transition: transform 160ms ease, background-color 160ms ease;
}

.sp-fee-cell:hover {
  transform: translateY(-1px);
  background: var(--input);
}

.sp-fee-cell.is-paid {
  background: var(--success-soft);
}

.sp-fee-cell.is-free {
  background: var(--info-soft);
}

.sp-fee-cell.is-due {
  background: var(--danger-soft);
}

.sp-fee-cell.is-frozen {
  background: var(--info-soft);
  overflow: hidden;
}

.sp-fee-ice-icon {
  color: var(--info);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 700;
}

.sp-fee-prev-tag {
  font-size: 13px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--text-secondary);
}

.sp-fee-cell.is-preenroll {
  opacity: 0.72;
}

.sp-fee-cell.is-preenroll:hover {
  opacity: 1;
}

.sp-fee-cell-month {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.sp-fee-cell-amount {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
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
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  background: var(--sidebar);
  color: var(--sidebar-text);
  font-size: 13px;
  font-weight: 600;
  pointer-events: none;
  opacity: 0;
  transform: translateY(-2px);
  transition: opacity 150ms ease, transform 150ms ease;
  box-shadow: var(--shadow-float);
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
  border-radius: var(--radius-row);
  border: none;
  background: var(--surface-raised);
}

.sp-empty-icon {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--text-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.sp-popover-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(12, 12, 14, 0.56);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.sp-popover-card {
  width: 100%;
  max-width: 420px;
  border-radius: var(--radius-card);
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-float);
  color: var(--text-primary);
  padding: 22px;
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
  min-height: 44px;
  padding: 10px 6px;
  border-radius: var(--radius-input);
  border: none;
  background: var(--surface-raised);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease;
}

.sp-choice-pill.is-selected[data-status="Paid"] {
  background: var(--success-soft);
  color: var(--success);
}

.sp-choice-pill.is-selected[data-status="Free"],
.sp-choice-pill.is-selected[data-status="Frozen"] {
  background: var(--info-soft);
  color: var(--info);
}

.sp-choice-pill.is-selected[data-status="Due"] {
  background: var(--danger-soft);
  color: var(--danger);
}

.sp-ice-banner {
  padding: 12px;
  border-radius: var(--radius-input);
  background: var(--info-soft);
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--info);
}

.sp-pin-box {
  padding: 12px;
  border-radius: var(--radius-input);
  background: var(--danger-soft);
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
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.sp-input {
  width: 100%;
  min-height: 44px;
  padding: 8px 14px;
  border-radius: var(--radius-input);
  border: 1px solid var(--border);
  background: var(--input);
  color: var(--text-primary);
  font-size: 14px;
}

.sp-skeleton-block {
  border-radius: var(--radius-row);
  background: var(--surface-raised);
  animation: spShimmer 1.4s infinite;
}

@keyframes spShimmer {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 0.95; }
}

/* -------------------------------------------------------------------------- */
/* Responsive Breakpoints & Mobile Stacked-Card Tables                        */
/* -------------------------------------------------------------------------- */
@media (max-width: 1080px) {
  .sp-overview-hero-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .sp-overview-hero-grid .sp-elo-card {
    grid-column: 1 / -1;
  }
  .sp-fee-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .sp-root {
    gap: var(--space-3);
    padding-bottom: 140px;
  }
  .sp-header-card {
    padding: 18px;
  }
  .sp-header-top {
    flex-direction: column;
    align-items: stretch;
  }
  .sp-actions {
    display: none;
  }
  .sp-avatar-circle {
    width: 60px;
    height: 60px;
    font-size: 18px;
  }
  .sp-page-title {
    font-size: 30px !important;
  }
  .sp-overview-hero-grid,
  .sp-overview-hero-grid.is-coach-two-col {
    grid-template-columns: 1fr;
  }
  .sp-col-4, .sp-col-6, .sp-col-12 {
    grid-column: span 12;
  }
  .sp-card {
    padding: 18px;
  }
  .sp-fee-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .sp-status-choice-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .sp-fee-cell {
    padding: 12px;
    min-height: 92px;
  }

  /* Tables become stacked raised cards on mobile */
  .sp-root .ds-table-wrap {
    overflow: visible;
    border: none;
    background: transparent;
  }
  .sp-root .ds-table thead {
    display: none;
  }
  .sp-root .ds-table,
  .sp-root .ds-table tbody {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
  }
  .sp-root .ds-table tr {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 14px;
    border-radius: var(--radius-row);
    background: var(--surface-raised);
    border: none;
  }
  .sp-root .ds-table td {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 0 !important;
    border: none !important;
    text-align: right;
    font-size: 13.5px;
  }
  .sp-root .ds-table td::before {
    content: attr(data-label);
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary);
    text-align: left;
  }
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
    defaultLabel = 'NCU CHILDS';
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
  const chipLabel = isPaid ? 'Paid' : isFree ? 'NCU CHILDS' : isFrozen ? 'Frozen' : isDue ? 'Due' : (isFuture ? 'Upcoming' : 'Not enrolled');
  const amountText = isPaid
    ? formatCompactRs(fp?.amount || monthlyFee)
    : isFree
      ? 'NCU CHILDS (Rs. 0)'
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
  const parts = [`${paidCount} paid`, `${freeCount} NCU CHILDS`];
  if (frozenCount > 0) parts.push(`${frozenCount} frozen`);
  parts.push(`${dueCount} due`, formatCompactRs(totalPaidAmount));
  const summaryText = parts.join(' · ');
  return `
    <div class="sp-card sp-col-12" role="region" aria-label="Monthly Fee Payment Tracker">
      <div class="sp-card-header">
        <div class="sp-card-title-group">
          <h3 class="sp-section-title">${Icon('calendar', { size: 18 })}<span>Monthly Fee Tracker${enrolledLabel ? ` (Joined ${escapeHtml(enrolledLabel)})` : ` (${curYr})`}</span></h3>
          <p class="sp-caption">Showing joined month onward (${monthCells.length} ${monthCells.length === 1 ? 'month' : 'months'}). Click any month to mark Paid, NCU CHILDS, Due, or Freeze (Ice) / Unfreeze.</p>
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
            <p class="sp-caption" style="color:inherit;opacity:0.9;">This month is frozen (student was absent, excluded from dues). Click Unfreeze or select Paid / NCU CHILDS below.</p>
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
              { val: 'Free', label: 'NCU CHILDS', icon: 'sparkles' },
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
              <option value="Free">NCU CHILDS</option>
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
            <stop offset="0%" stop-color="var(--action-bg)" stop-opacity="0.18"/>
            <stop offset="100%" stop-color="var(--action-bg)" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        ${ticks.map(tk => `
          <line x1="${padL}" y1="${tk.y}" x2="${W - padR}" y2="${tk.y}" stroke="var(--sp-chart-grid)" stroke-dasharray="3,3" />
          <text x="${padL - 8}" y="${Number(tk.y) + 4}" text-anchor="end" font-size="13" fill="var(--text-secondary)">${tk.val}</text>
        `).join('')}
        <polygon points="${area}" fill="url(#spEloGrad)" />
        <polyline points="${polyline}" fill="none" stroke="var(--action-bg)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        ${coords.map((c, idx) => `
          <g class="sp-chart-hover-dot" tabindex="0" data-tip="${escapeHtml(`${c.label || `P${idx + 1}`}: ${c.rating} ELO`)}" data-target="sp-rating-tooltip" aria-label="${escapeHtml(`${c.label}: ${c.rating} ELO`)}">
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="8" fill="transparent" />
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="var(--action-bg)" stroke="var(--surface)" stroke-width="2" />
            <text x="${c.x.toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="13" fill="var(--text-secondary)">${escapeHtml(c.label || `P${idx + 1}`)}</text>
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
            <text x="${padL - 6}" y="${Number(y) + 4}" text-anchor="end" font-size="13" fill="var(--text-secondary)">${pct}%</text>
          `;
        }).join('')}
        <line x1="${padL}" y1="${targetY}" x2="${W - padR}" y2="${targetY}" stroke="var(--text-secondary)" stroke-width="1.5" stroke-dasharray="4,4" />
        <text x="${W - padR}" y="${Number(targetY) - 6}" text-anchor="end" font-size="13" font-weight="600" fill="var(--text-secondary)">90% Target</text>
        ${bars.map((b, i) => {
          const x = padL + i * slotW + (slotW - barW) / 2;
          const bh = Math.max(6, (b.pct / 100) * plotH);
          const y = padT + plotH - bh;
          const fill = b.pct >= 90 ? 'var(--action-bg)' : 'var(--warning)';
          return `
            <g class="sp-chart-hover-bar" tabindex="0" data-tip="${escapeHtml(b.targetHours > 0 ? `${b.label}: ${b.pct}% (${b.hours}h / ${b.targetHours}h target · ${b.present}/${b.total} classes)` : `${b.label}: ${b.pct}% (${b.present}/${b.total} classes · ${b.hours}h)`)}" data-target="sp-att-tooltip" aria-label="${escapeHtml(`${b.label}: ${b.pct}% attendance, ${b.hours} hours`)}">
              <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="999" fill="${fill}" />
              <text x="${(x + barW / 2).toFixed(1)}" y="${H - 14}" text-anchor="middle" font-size="13" fill="var(--text-secondary)">${escapeHtml(b.label)}</text>
              <text x="${(x + barW / 2).toFixed(1)}" y="${H}" text-anchor="middle" font-size="13" font-weight="600" fill="var(--text-primary)">${b.hours}h</text>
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
      <div class="sp-popover-card" id="sp-delete-stu-card" style="width:100%;max-width:440px;background:var(--surface);color:var(--text-primary);border:1px solid var(--border);border-radius:var(--radius-card);padding:22px;box-shadow:var(--shadow-float);display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="sp-empty-icon" style="width:40px;height:40px;border-radius:9999px;display:inline-flex;align-items:center;justify-content:center;background:var(--danger-soft);color:var(--danger);flex-shrink:0;">${Icon('trash', { size: 18 })}</span>
            <div>
              <h3 id="sp-delete-stu-title" class="sp-section-title" style="margin:0;font-size:18px;font-weight:600;color:var(--text-primary);">Delete Student?</h3>
              <p class="sp-caption" style="margin:2px 0 0;font-size:13px;color:var(--text-secondary);">${escapeHtml(studentName)} (${escapeHtml(studentNo || 'NCU-STU')})</p>
            </div>
          </div>
          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="sp-delete-stu-close" aria-label="Close delete confirmation" style="padding:4px 8px;">${Icon('x', { size: 16 })}</button>
        </div>
        <p class="sp-body" style="margin:0;font-size:14px;line-height:1.5;color:var(--text-secondary);">This will remove <strong style="color:var(--text-primary);">${escapeHtml(studentName)}</strong> from active academy rosters and move their record to the Super Admin Recycle Bin.</p>
        <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;">
          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="sp-delete-stu-cancel" style="font-weight:600;">Cancel</button>
          <button type="button" class="ds-btn ds-btn-sm" id="sp-delete-stu-confirm" style="background:var(--danger);border:none;color:#ffffff;font-weight:600;">${Icon('trash', { size: 15 })}<span>Delete Student</span></button>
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
