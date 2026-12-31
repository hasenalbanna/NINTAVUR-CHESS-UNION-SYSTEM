// ==========================================================================
// TECH TRIBE SOLUTIONS - MODERN PREMIUM ENTERPRISE SIDEBAR
// Security & IT ERP - Exact Pixel-Perfect Match with Brand Standard
// ==========================================================================
import { openRecycleBinModal } from './RecycleBinModal.js';
import { showToast, formatCurrency } from '../utils/helpers.js';
import { getCreatorsConfig, getEffectiveNavGroups, getCompanyLogoUrl } from '../utils/creatorsEngine.js';
import { getDefaultPageForUser } from '../utils/permissions.js';

// ==========================================================================
// 1. LUCIDE VECTOR ICONS (Consistent 20px, 1.75 stroke)
// ==========================================================================
export const LUCIDE_ICONS = {
  'layout-dashboard': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
  'shopping-bag': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
  'message-square': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  'activity': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
  'shopping-cart': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`,
  'file-text': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>`,
  'receipt': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/></svg>`,
  'credit-card': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>`,
  'package-plus': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 16h6"/><path d="M19 13v6"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/><path d="m7.5 4.27 9 5.15"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" x2="12" y1="22" y2="12"/></svg>`,
  'boxes': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z"/><path d="m7 16.5-4.74-2.85"/><path d="m7 16.5 5-3"/><path d="M7 16.5v5.17"/><path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z"/><path d="m17 16.5-5-3"/><path d="m17 16.5 4.74-2.85"/><path d="M17 16.5v5.17"/><path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z"/><path d="M12 8 7.26 5.15"/><path d="m12 8 4.74-2.85"/><path d="M12 13.5V8"/></svg>`,
  'users': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  'wrench': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  'trending-up': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
  'sparkles': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`,
  'settings': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  'trash-2': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>`,
  'search': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  'panel-left-close': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/></svg>`,
  'panel-left-open': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/></svg>`,
  'plus': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/></svg>`,
  'file-plus': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><line x1="12" x2="12" y1="11" y2="17"/><line x1="9" x2="15" y1="14" y2="14"/></svg>`,
  'chevron-down': `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
  'chevron-right': `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
  'user-plus': `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="16" x2="22" y1="11" y2="11"/></svg>`,
  'clock': `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  'user': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  'moon': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
  'sun': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  'log-out': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
  'more-vertical': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>`,
  'switch': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>`,
  'bar-chart-3': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`,
  'truck': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18.5" r="2.5"/><circle cx="7" cy="18.5" r="2.5"/></svg>`,
  'building': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>`,
  'trophy': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
  'chess-knight': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5v-2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2Z"/><path d="M8 17c.5-3.5 1-5.5 3-7.5l-2.5.5-2-2.5 2-4 3-1 1.5 1.5c2.5 0 5 2.5 5 6.5 0 2.5-1 4.5-2 6.5"/><circle cx="10.5" cy="6.5" r="0.5"/></svg>`,
  'award': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`,
  'bell': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
  'coach-hi': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="6.5" r="3"/><path d="M3 20v-1.5a4.8 4.8 0 0 1 9.6 0V20"/><g class="ncu-coach-hi-arm"><path d="M12.4 14.6c2.1-.6 3.7-2.4 4.7-6.1"/><path d="M15.9 7.6c.8-1.4 2.2-1.6 2.6-.4.3 1-.4 2.4-1.5 3.1"/></g><path class="ncu-coach-hi-wave" d="M20.2 5.4c.9 1.1 1.1 2.6.5 3.9"/></svg>`,
  'heart': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  'ticket': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>`
};

// ==========================================================================
// 2. CONFIG-DRIVEN NAVIGATION MODEL (Identical to Screenshot 2)
// ==========================================================================
export const NAV_GROUPS = [
  {
    id: 'main',
    label: 'ACADEMY',
    icon: 'building',
    items: [
      { id: 'dashboard', label: 'Dashboard & 3D', icon: 'layout-dashboard', tooltip: 'Academy Dashboard & 3D Arena' },
      { id: 'my_coach_view', label: 'My Coach & Mark', icon: 'user', badgeText: 'ME', badgeType: 'pos', tooltip: 'Super Admin Mobile Profile, Extra Gmail & Quick Attendance' },
      {
        id: 'branches_coaches',
        label: 'Branches & Coaches',
        tooltip: 'Branches, Coaches & Chess Tables',
        icon: 'building',
        getBadge: (store) => {
          const count = (store?.branches || []).length;
          return count > 0 ? { count, type: 'success', title: `${count} Active Branches` } : null;
        }
      },
      {
        id: 'customers',
        label: 'Students',
        tooltip: 'Students, Parents & FIDE CRM',
        icon: 'chess-knight',
        badgeType: 'neutral',
        getBadge: (store) => {
          const count = (store?.customers || []).length;
          return count > 0 ? { count, type: 'neutral', title: `${count} Registered Students` } : null;
        }
      },
      {
        id: 'coaches_hub',
        label: 'Coaches',
        tooltip: 'Coaches Directory & All Name / Profile Change Requests',
        icon: 'coach-hi',
        getBadge: (store) => {
          const pending = (store?.profileChangeRequests || []).filter(r => r && r.status === 'Pending').length;
          const count = (store?.coaches || []).filter(c => c && c.name).length;
          if (pending > 0) {
            return { count: pending, type: 'danger', title: `${pending} Pending Name / Profile Change Requests (${count} Coaches)` };
          }
          return count > 0 ? { count, type: 'neutral', title: `${count} Academy Coaches` } : null;
        }
      },
      {
        id: 'senior_players',
        label: 'Senior Players',
        tooltip: 'NCU Senior Players (Admin Only · Black & Gold Profiles)',
        icon: 'trophy',
        badgeText: 'GOLD',
        badgeType: 'warning',
        getBadge: (store) => {
          const cCnt = (store?.coaches || []).filter(c => c && c.name && c.isSeniorPlayer).length;
          const eCnt = (store?.settings?.eliteProfiles || []).filter(p => p && p.isSeniorPlayer && !p.linkedCoachId).length;
          const tot = cCnt + eCnt;
          return tot > 0 ? { count: tot, type: 'warning', title: `${tot} NCU Senior Players` } : null;
        }
      },
      {
        id: 'ncu_teachers',
        label: 'NCU Teachers',
        tooltip: 'NCU Chess Teachers (Black & Gold Profiles Connected with Coaches)',
        icon: 'award',
        badgeText: 'GOLD',
        badgeType: 'warning',
        getBadge: (store) => {
          const cCnt = (store?.coaches || []).filter(c => c && c.name && c.isNcuTeacher).length;
          const eCnt = (store?.settings?.eliteProfiles || []).filter(p => p && p.isNcuTeacher && !p.linkedCoachId).length;
          const tot = cCnt + eCnt;
          return tot > 0 ? { count: tot, type: 'warning', title: `${tot} NCU Teachers` } : null;
        }
      },
      {
        id: 'salary_calculator',
        label: 'Salary Calculator',
        icon: 'wallet',
        tooltip: 'Branch Default Coach Salaries, Position Overrides, Extra Money & Payroll'
      },
      {
        id: 'ncu_funds',
        label: 'NCU Funds',
        icon: 'heart',
        tooltip: 'NCU Donation Vault & Coach Salary Contributions',
        getBadge: (store) => {
          const cnt = (store?.ncuFundDonations || []).length;
          return cnt > 0 ? { count: cnt, type: 'success', title: `${cnt} NCU Fund Contributions` } : null;
        }
      },
      {
        id: 'feedback_chat',
        label: 'Feedback & Chat',
        tooltip: 'Student & Coach Feedback, Suggestions & Live Admin Chat',
        icon: 'message-square',
        getBadge: (store) => {
          const unread = (store?.feedbackMessages || []).filter(fb => fb && (fb.unreadByAdmin || fb.status === 'New')).length;
          return unread > 0 ? { count: unread, type: 'danger', title: `${unread} Pending Feedback / Chat Threads` } : null;
        }
      }
    ]
  },
  {
    id: 'events_media',
    label: 'EVENTS & PUBLIC',
    icon: 'trophy',
    items: [
      {
        id: 'tournaments',
        label: 'Tournaments',
        tooltip: 'Tournaments & Swiss Pairings',
        icon: 'trophy',
        getBadge: (store) => {
          const count = (store?.tournaments || []).length;
          return count > 0 ? { count, type: 'warning', title: `${count} Chess Tournaments` } : null;
        }
      },
      {
        id: 'tournament_hosting',
        label: 'NCU Tournaments',
        tooltip: 'NCU Tournaments — Live Swiss Hosting, Pairings & Player Ratings',
        icon: 'trophy',
        badgeText: 'LIVE',
        badgeType: 'pos'
      },
      {
        id: 'certificates_studio',
        label: 'Certificates Studio',
        tooltip: 'Bulk Certificate Generator & Student Achievements Awards',
        icon: 'award',
        badgeText: 'CERT',
        badgeType: 'pos'
      },
      {
        id: 'tickets_studio',
        label: 'Golden Tickets',
        tooltip: 'Golden Ticket Studio — Auto-fill Student/Coach Names, Winner Popups & Shop Offers',
        icon: 'ticket',
        badgeText: 'VIP',
        badgeType: 'warning',
        getBadge: (store) => {
          const activeCount = (store?.goldenTickets || []).filter(t => t && t.active !== false).length;
          return activeCount > 0 ? { count: activeCount, type: 'warning', title: `${activeCount} Active Golden Ticket(s)` } : null;
        }
      },
      {
        id: 'notifications',
        label: 'Set Notification',
        tooltip: 'Publish Image & Text Popups to Students & Coaches',
        icon: 'bell',
        badgeText: 'NEW',
        badgeType: 'warning',
        getBadge: (store) => {
          const count = (store?.notifications || []).filter(n => n && n.active !== false).length;
          return count > 0 ? { count, type: 'warning', title: `${count} Active Notifications` } : null;
        }
      },
      {
        id: 'ncu_history',
        label: 'NCU History',
        tooltip: 'Public NCU History Page & Canva-Style Story Builder',
        icon: 'sparkles',
        badgeText: 'PUB',
        badgeType: 'success'
      },
      {
        id: 'public_explore',
        label: 'Public Explorer',
        tooltip: 'Preview Public Global Explorer (Tournaments, Branches & Shop)',
        icon: 'sparkles',
        badgeText: 'OPEN',
        badgeType: 'neutral'
      }
    ]
  },
  {
    id: 'sales',
    label: 'BILLING & SALES',
    icon: 'wallet',
    items: [
      { id: 'shop_pos', label: 'Fee Billing & POS', icon: 'shopping-cart', badgeText: 'POS', badgeType: 'pos', tooltip: 'Fee Billing & Chess POS' },
      {
        id: 'purchase_history',
        label: 'Sales & Invoices',
        icon: 'receipt',
        badgeType: 'neutral',
        getBadge: (store) => {
          const count = (store?.orders || []).filter(o => o.paymentStatus !== 'Refunded').length;
          return count > 0 ? { count, type: 'neutral', title: `${count} Total Invoices` } : null;
        }
      },
      {
        id: 'payments',
        label: 'Payments History',
        icon: 'credit-card',
        badgeType: 'danger',
        getBadge: (store) => {
          const count = (store?.orders || []).filter(o => 
            ((Number(o.balancePayment) > 0) || ((Number(o.grandTotal) || 0) - (Number(o.paidAmount || o.advancePayment || 0)) > 1)) && 
            o.paymentStatus !== 'Refunded'
          ).length;
          return count > 0 ? { count, type: 'danger', title: `${count} Balance Due Orders` } : null;
        }
      },
      {
        id: 'expenses',
        label: 'Expenses',
        icon: 'wallet',
        tooltip: 'Super Admin Only: Manual Expenses Deducted from Earned Money',
        badgeType: 'danger',
        getBadge: (store) => {
          const count = (store?.expenses || []).length;
          return count > 0 ? { count, type: 'danger', title: `${count} Logged Expenses` } : null;
        }
      }
    ]
  },
  {
    id: 'stock',
    label: 'STOCK & GEAR',
    icon: 'boxes',
    items: [
      {
        id: 'inventory',
        label: 'Inventory',
        icon: 'boxes',
        getBadge: (store) => {
          const total = (store?.products || []).length;
          const low = (store?.products || []).filter(p => (Number(p.stock) || 0) <= (Number(p.minStock) || 5)).length;
          const badges = [];
          if (total > 0) badges.push({ count: total, type: 'success', title: `${total} Total Products in Catalog` });
          if (low > 0) badges.push({ count: low, type: 'danger', title: `${low} Low Stock Alert Items` });
          return badges.length > 0 ? badges : null;
        }
      },
      {
        id: 'add_purchase',
        label: 'Add Purchase',
        icon: 'package-plus',
        badgeType: 'danger',
        getBadge: (store) => {
          const low = (store?.products || []).filter(p => (Number(p.stock) || 0) <= (Number(p.minStock) || 5)).length;
          return low > 0 ? { count: low, type: 'danger', title: `${low} Low Stock Items to Purchase` } : null;
        }
      }
    ]
  },
  {
    id: 'insights',
    label: 'INSIGHTS & REPORTS',
    icon: 'bar-chart-3',
    items: [
      { id: 'analytics', label: 'Business Analytics', icon: 'bar-chart-3' },
      { id: 'market_planner', label: 'Print Registers', icon: 'file-text' }
    ]
  },
  {
    id: 'system',
    label: 'SYSTEM & ADMIN',
    icon: 'settings',
    items: [
      { id: 'activity_monitor', label: 'Activity & Adoption', icon: 'activity', tooltip: 'Monitor Google Sign-Ins, Joined Times, Seen Pages & Adoption' },
      { id: 'invoice_customizer_beta', label: 'Canva Studio', icon: 'sparkles', badgeText: 'Pro', badgeType: 'pos' },
      { id: 'settings', label: 'Settings', icon: 'settings' },
      {
        id: 'recycle_bin',
        label: 'Recycle Bin',
        icon: 'trash-2',
        isAction: true,
        badgeType: 'danger',
        getBadge: (store) => {
          const count = store?.recycleBin?.length || 0;
          return count > 0 ? { count, type: 'danger' } : null;
        }
      }
    ]
  }
];

// Helper for access denied
function showAccessDeniedToast(message) {
  showToast(message, 'warning');
}

// Floating Tooltip for Collapsed Sidebar
function showSidebarTooltip(btn, text, badgeText = '') {
  let tip = document.getElementById('sidebar-floating-tooltip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'sidebar-floating-tooltip';
    tip.className = 'sidebar-floating-tooltip';
    document.body.appendChild(tip);
  }
  const rect = btn.getBoundingClientRect();
  tip.innerHTML = `<span>${text}</span>${badgeText ? `<span class="tip-badge">${badgeText}</span>` : ''}`;
  tip.style.top = `${rect.top + (rect.height / 2)}px`;
  tip.style.left = `${rect.right + 12}px`;
  tip.style.display = 'flex';
  tip.style.opacity = '1';
}

function hideSidebarTooltip() {
  const tip = document.getElementById('sidebar-floating-tooltip');
  if (tip) {
    tip.style.opacity = '0';
    tip.style.display = 'none';
  }
}

// ==========================================================================
// 3. MAIN RENDER FUNCTION
// ==========================================================================
export function renderSidebar(container, activeTab, onTabChange, store, isCollapsed = false, onOpenHub = null) {
  const creatorsCfg = getCreatorsConfig(store);
  const brandTitle = creatorsCfg.brand?.companyName || store?.settings?.companyName || 'NINTAVUR CHESS UNION';
  const brandSubtitle = creatorsCfg.brand?.subtitle || store?.settings?.brandSubtitle || 'ACADEMY MANAGEMENT';
  const brandLogoUrl = getCompanyLogoUrl(store);
  const effectiveGroups = getEffectiveNavGroups(NAV_GROUPS, store);
  const permittedGroups = effectiveGroups
    .map(g => ({
      ...g,
      items: (g.items || []).filter(item => {
        if (item.id === 'recycle_bin') {
          return store?.can ? store.can('recycle.manage') : (!store?.hasPermission || store.hasPermission('settings'));
        }
        if (item.id === 'my_coach_view') {
          return Boolean(store?.isSuperAdmin?.() && !store?.isBranchAdmin?.() && !store?.viewAsPreview);
        }
        if (item.id === 'salary_calculator') {
          return Boolean((store?.isSuperAdmin?.() || store?.isAdmin?.()) && !store?.isBranchAdmin?.() && !store?.viewAsPreview);
        }
        if (item.id === 'senior_players') {
          return Boolean((store?.isSuperAdmin?.() || store?.isAdmin?.()) && !store?.isBranchAdmin?.() && !store?.viewAsPreview);
        }
        if (item.id === 'ncu_teachers') {
          return Boolean((store?.isSuperAdmin?.() || store?.isAdmin?.()) && !store?.isBranchAdmin?.() && !store?.viewAsPreview);
        }
        return !store?.hasPermission || store.hasPermission(item.id);
      })
    }))
    .filter(g => g.items.length > 0);

  const previewMode = store?.viewAsPreview?.mode || '';
  const isStu = previewMode === 'student' || (!previewMode && Boolean(store?.isStudent?.()));
  const isCoa = previewMode === 'coach' || (!previewMode && Boolean(store?.isCoach?.()));
  const isGuest = !previewMode && !isStu && !isCoa && Boolean(store?.isGuest?.() || store?.currentUser?.role === 'guest');
  const isBrAdm = !previewMode && !isStu && !isCoa && !isGuest && Boolean(store?.isBranchAdmin?.());
  const exploreNavItem = {
    id: 'public_explore',
    label: 'Tournaments & Branches',
    icon: 'trophy',
    tooltip: 'Explore Live Tournaments, Results & NCU Branches'
  };
  const palaceNavItem = {
    id: 'palace_3d',
    label: '3D Royal Palace',
    icon: 'building',
    badgeText: '3D',
    badgeType: 'pos',
    tooltip: 'Explore the 3D Versailles Royal Chess Palace & Ride the Royal Horse'
  };
  const historyNavItem = {
    id: 'ncu_history',
    label: 'NCU History',
    icon: 'sparkles',
    tooltip: 'Explore Nintavur Chess Union Public History & Photo Archive'
  };
  const coachesNavItem = {
    id: 'ncu_coaches',
    label: 'Available Coaches',
    icon: 'coach-hi',
    tooltip: 'View Available Academy Coaches & FIDE Faculty',
    getBadge: (st) => {
      const cnt = (st?.coaches || []).filter(c => c && c.name).length;
      return cnt > 0 ? { count: cnt, type: 'neutral', title: `${cnt} Available Coaches` } : null;
    }
  };
  const shopNavItem = {
    id: 'ncu_shopping',
    label: 'NCU Shopping',
    icon: 'shopping-bag',
    badgeText: 'SHOP',
    badgeType: 'pos',
    tooltip: 'Browse NCU Inventory Products & Order via WhatsApp (+94 761123832)',
    getBadge: (st) => {
      const cnt = (st?.products || []).filter(p => p && !p.deleted && !p.archived).length;
      return cnt > 0 ? { count: cnt, type: 'success', title: `${cnt} Store Products` } : null;
    }
  };
  const feedbackNavItem = {
    id: 'feedback_chat',
    label: 'Feedback & Chat',
    icon: 'message-square',
    tooltip: 'Send Feedback, Suggestions & Chat directly with Admin',
    getBadge: (st) => {
      const em = String(st?.currentUser?.email || '').toLowerCase().trim();
      const unread = (st?.feedbackMessages || []).filter(fb => fb && fb.unreadByUser && (!em || String(fb.authorEmail || '').toLowerCase().trim() === em)).length;
      return unread > 0 ? { count: unread, type: 'danger', title: `${unread} New Admin Replies` } : null;
    }
  };
  const filteredGroups = isGuest
    ? [
        {
          id: 'guest_explore',
          label: 'PUBLIC EXPLORER',
          items: [
            exploreNavItem,
            coachesNavItem,
            historyNavItem,
            shopNavItem
          ]
        }
      ]
    : isStu
    ? [
        {
          id: 'student',
          label: 'STUDENT PORTAL',
          items: [
            {
              id: 'student_portal',
              label: 'My Profile & Class Times',
              icon: 'users',
              tooltip: 'View your student profile, ratings, fee receipts & class timetable'
            },
            {
              id: 'ncu_achievements',
              label: 'NCU Achievement',
              icon: 'book-open',
              badgeText: 'CERT',
              badgeType: 'warning',
              tooltip: 'Permanent E-Certificate Diary — download all awarded certificates in high quality'
            },
            palaceNavItem,
            historyNavItem,
            coachesNavItem,
            shopNavItem,
            feedbackNavItem
          ]
        }
      ]
    : isCoa
      ? [
          {
            id: 'coach',
            label: 'COACH PORTAL',
            items: [
              {
                id: 'coach_portal',
                label: 'Coach Portal & Classes',
                icon: 'crown',
                tooltip: 'View your Coach Profile, scheduled classes & student roster'
              },
              {
                id: 'ncu_funds',
                label: 'NCU Funds',
                icon: 'heart',
                tooltip: 'NCU Donation Vault — contribute before 10th of next month'
              },
              {
                id: 'tournament_hosting',
                label: 'NCU Tournaments',
                icon: 'trophy',
                badgeText: 'MGR',
                badgeType: 'pos',
                tooltip: 'Manage tournaments assigned to you (add players, pairings, results)'
              },
              palaceNavItem,
              historyNavItem,
              coachesNavItem,
              shopNavItem,
              feedbackNavItem
            ]
          }
        ]
      : isBrAdm
        ? [
            {
              id: 'branch_admin',
              label: 'BRANCH ADMIN',
              items: [
                {
                  id: 'coach_portal',
                  label: 'My Profile',
                  icon: 'crown',
                  tooltip: 'View & edit your Coach Profile, attendance & photo'
                },
                {
                  id: 'ncu_funds',
                  label: 'NCU Funds',
                  icon: 'heart',
                  tooltip: 'NCU Donation Vault — contribute before 10th of next month'
                },
                {
                  id: 'branches_coaches',
                  label: 'My Branch & Attendance',
                  icon: 'building',
                  tooltip: 'Manage Students, Coaches & Attendance for your branch'
                },
                palaceNavItem,
                historyNavItem,
                {
                  id: 'customers',
                  label: 'Students',
                  icon: 'users',
                  tooltip: 'Add, Edit & Manage Students in your branch'
                },
                {
                  id: 'tournaments',
                  label: 'Tournaments',
                  icon: 'trophy',
                  tooltip: 'Tournaments & Swiss Pairings'
                },
                {
                  id: 'tournament_hosting',
                  label: 'NCU Tournaments',
                  icon: 'trophy',
                  badgeText: 'LIVE',
                  badgeType: 'pos',
                  tooltip: 'NCU Tournaments — Live Swiss Hosting & Results'
                },
                {
                  id: 'feedback_chat',
                  label: 'Feedback & Chat',
                  icon: 'message-square',
                  tooltip: 'Student & Coach Messages for your branch',
                  getBadge: (st) => {
                    const unread = (st?.feedbackMessages || []).filter(fb => fb && (fb.unreadByAdmin || fb.status === 'New')).length;
                    return unread > 0 ? { count: unread, type: 'danger', title: `${unread} Unread Messages` } : null;
                  }
                },
                coachesNavItem,
                shopNavItem
              ]
            }
          ]
        : permittedGroups;

  // Current user details
  const currentUser = store?.currentUser || {
    name: creatorsCfg.brand?.adminDisplayName || 'Nintavur Chess Admin',
    email: 'admin@nintavurchess.lk',
    role: 'admin'
  };
  const avatarInitials = (creatorsCfg.brand?.avatarInitials && creatorsCfg.brand.avatarInitials !== 'PK' ? creatorsCfg.brand.avatarInitials : '') || (currentUser.avatar && currentUser.avatar !== 'PK' ? currentUser.avatar : '') || 'NC';

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  container.innerHTML = `
    <aside class="erp-sidebar ${isCollapsed ? 'collapsed' : ''}" id="app-erp-sidebar" role="navigation" aria-label="Main Navigation">
      
      <!-- 1. HEADER (Logo, Brand Title, Subtitle, Collapse Button) -->
      <div class="sidebar-header-section" style="padding: 14px 14px 10px;">
        <div class="sidebar-header-row">
          <div class="sidebar-brand-wrap" id="sidebar-brand-btn" role="button" tabindex="0" title="${brandTitle} — ${brandSubtitle}">
            <div class="sidebar-brand-logo" style="width: 36px; height: 36px; border-radius: 10px; background: var(--ds-accent-soft); border: 1px solid var(--ds-accent-border); color: var(--ds-accent); display: flex; align-items: center; justify-content: center; flex-shrink: 0; overflow: hidden; position: relative;">
              <span class="NCU-logo-fallback" style="display: flex; align-items: center; justify-content: center;">${LUCIDE_ICONS['chess-knight']}</span>
              ${brandLogoUrl ? `<img src="${brandLogoUrl}" alt="" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; padding: 1px; box-sizing: border-box; display: none;" onload="this.style.display='block'; this.previousElementSibling.style.display='none';" onerror="this.style.display='none';" />` : ''}
            </div>
            <div class="sidebar-brand-info" style="min-width: 0;">
              <h1 class="sidebar-brand-title" style="font-family: var(--ds-font); font-size: 13px; font-weight: 600; line-height: 1.25; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${brandTitle}">${brandTitle}</h1>
              <p class="sidebar-brand-subtitle" style="font-family: var(--ds-font); font-size: 10.5px; font-weight: 500; line-height: 1.2; margin: 1px 0 0 0; color: var(--ds-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${brandSubtitle}">${brandSubtitle}</p>
            </div>
          </div>
          <button type="button" class="sidebar-toggle-btn" id="sidebar-collapse-toggle-btn" aria-label="${isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}" title="${isCollapsed ? 'Expand Sidebar (Ctrl+\\)' : 'Collapse Sidebar (Ctrl+\\)'}">
            ${isCollapsed ? LUCIDE_ICONS['panel-left-open'] : LUCIDE_ICONS['panel-left-close']}
          </button>
        </div>
      </div>

      <!-- 3. SCROLLABLE NAVIGATION (Full height, flex-1, thin scrollbar, zero blank gaps) -->
      <div class="sidebar-scroll-area" id="sidebar-scroll-area">
        <nav class="sidebar-nav" id="sidebar-nav-container">
          ${filteredGroups.map(group => {
            const isMultiCategory = filteredGroups.length > 1;
            const savedOpenGroup = (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('ncu_open_nav_group')) || '';
            const hasActiveChild = (group.items || []).some(it => it.id === activeTab);
            const isSectionCollapsed = isMultiCategory && !isCollapsed && savedOpenGroup !== group.id;
            const catIconHtml = LUCIDE_ICONS[group.icon] || LUCIDE_ICONS['boxes'];
            return `
              <div class="sidebar-nav-group ${isSectionCollapsed ? 'group-collapsed' : 'group-expanded'} ${hasActiveChild ? 'has-active-child' : ''}" data-group-id="${group.id}">
                <div class="sidebar-group-header ${isMultiCategory ? 'ncu-category-row' : ''}" data-toggle-group="${group.id}" role="button" tabindex="0" aria-expanded="${!isSectionCollapsed}">
                  <span style="display:flex;align-items:center;gap:9px;min-width:0;">
                    ${isMultiCategory ? `<span class="sidebar-cat-icon">${catIconHtml}</span>` : ''}
                    <span class="sidebar-group-label">${group.label}</span>
                  </span>
                  <span style="display:flex;align-items:center;gap:6px;">
                    ${isMultiCategory ? `<span class="sidebar-cat-count">${(group.items || []).length}</span>` : ''}
                    <span class="sidebar-group-chevron">${isSectionCollapsed ? LUCIDE_ICONS['chevron-right'] : LUCIDE_ICONS['chevron-down']}</span>
                  </span>
                </div>
                <div class="sidebar-group-items" style="${!isCollapsed && isSectionCollapsed ? 'display:none;' : ''}">
                  ${group.items.map(item => {
                    const isActive = activeTab === item.id;
                    const isAiItem = item.isAi || item.id === 'ai_chat';
                    let badgeHtml = '';
                    if (item.badgeText) {
                      badgeHtml = `<span class="sidebar-badge badge-${item.badgeType}">${item.badgeText}</span>`;
                    } else if (item.isAi) {
                      badgeHtml = `<span class="sidebar-badge badge-ai">AI</span>`;
                    } else if (item.getBadge) {
                      const b = item.getBadge(store);
                      if (b) {
                        if (Array.isArray(b)) {
                          badgeHtml = b.map(x => `<span class="sidebar-badge badge-${x.type}" title="${x.title || ''}">${x.count}</span>`).join('');
                        } else if (b.count > 0) {
                          badgeHtml = `<span class="sidebar-badge badge-${b.type}" title="${b.title || ''}">${b.count}</span>`;
                        }
                      }
                    }

                    return `
                      <button 
                        type="button" 
                        class="sidebar-nav-item ${isActive ? 'active' : ''} ${isAiItem ? 'sidebar-nav-item-ai' : ''}" 
                        data-tab="${item.id}"
                        ${item.isAction ? `data-action="${item.id}"` : ''}
                        data-title="${item.tooltip || item.label}"
                        title="${item.tooltip || item.label}"
                        aria-label="${item.tooltip || item.label}"
                        tabindex="0"
                      >
                        <span class="sidebar-active-indicator"></span>
                        ${isAiItem ? `
                          <span class="ai-dust-aurora" aria-hidden="true"></span>
                          <span class="ai-dust-field" aria-hidden="true">
                            <span class="ai-dust-particle pink dp-1"></span>
                            <span class="ai-dust-particle black dp-2"></span>
                            <span class="ai-dust-particle pink dp-3"></span>
                            <span class="ai-dust-particle black dp-4"></span>
                            <span class="ai-dust-particle pink dp-5"></span>
                            <span class="ai-dust-particle black dp-6"></span>
                            <span class="ai-dust-particle pink dp-7"></span>
                            <span class="ai-dust-particle black dp-8"></span>
                            <span class="ai-dust-particle pink dp-9"></span>
                            <span class="ai-dust-particle black dp-10"></span>
                            <span class="ai-dust-particle pink dp-11"></span>
                            <span class="ai-dust-particle black dp-12"></span>
                          </span>
                        ` : ''}
                        <span class="sidebar-nav-icon">${LUCIDE_ICONS[item.icon] || LUCIDE_ICONS['boxes']}</span>
                        <span class="sidebar-nav-label">${item.label}</span>
                        <span class="sidebar-badge-wrap">${badgeHtml}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </nav>
      </div>

      <!-- 4. USER PROFILE FOOTER (Fixed at Bottom with TT Avatar, ROYAL Chip, Three-dot Menu) -->
      <div class="sidebar-user-footer">
        
        <!-- Upward Profile Dropdown Menu -->
        <div class="sidebar-user-dropdown" id="sidebar-user-dropdown" style="display: none;" role="menu">
          <div class="dropdown-header">
            <div class="dropdown-avatar">${avatarInitials}</div>
            <div class="dropdown-details">
              <div class="dropdown-name">${currentUser.name || 'Nintavur Chess Admin'}</div>
              <div class="dropdown-email">${currentUser.email || 'admin@nintavurchess.lk'}</div>
            </div>
          </div>
          <div class="dropdown-divider"></div>
          <button type="button" class="dropdown-item" id="sidebar-menu-profile" role="menuitem">
            ${LUCIDE_ICONS.user}
            <span>Profile &amp; Account</span>
          </button>
          <button type="button" class="dropdown-item" id="sidebar-menu-switch" role="menuitem">
            ${LUCIDE_ICONS.switch}
            <span>Switch Account</span>
          </button>
          <button type="button" class="dropdown-item" id="sidebar-menu-theme" role="menuitem">
            ${isDark ? LUCIDE_ICONS.sun : LUCIDE_ICONS.moon}
            <span id="sidebar-theme-text">${isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
          </button>
          <div class="dropdown-divider"></div>
          <button type="button" class="dropdown-item dropdown-logout-btn" id="sidebar-menu-logout" role="menuitem">
            ${LUCIDE_ICONS['log-out']}
            <span>Log Out</span>
          </button>
        </div>

        <!-- User Row Bar -->
        <div class="sidebar-user-row" id="sidebar-user-row" role="button" tabindex="0" aria-haspopup="true" aria-expanded="false" title="Account settings">
          <div class="sidebar-user-avatar-wrap">
            <div class="sidebar-user-avatar">
              ${avatarInitials}
            </div>
            <span class="user-online-dot" title="Online"></span>
          </div>
          <div class="sidebar-user-info">
            <div class="sidebar-user-name">${currentUser.name || 'Nintavur Chess Admin'}</div>
            <div class="sidebar-user-role">${currentUser.role || 'admin'}</div>
          </div>
          <div class="sidebar-user-chip" title="Enterprise Tier">ROYAL</div>
          <button type="button" class="sidebar-user-dots" id="sidebar-user-dots-btn" aria-label="Account options">
            ${LUCIDE_ICONS['more-vertical']}
          </button>
        </div>

      </div>

    </aside>
  `;

  // ==========================================================================
  // 4. EVENT LISTENERS
  // ==========================================================================

  // Reliable single-bound delegated click handler for sidebar navigation items
  container.__sidebarCtx = { onTabChange, activeTab, store };
  if (!container.dataset.ncuSidebarClickBound) {
    container.dataset.ncuSidebarClickBound = '1';
    container.addEventListener('click', (e) => {
      const ctx = container.__sidebarCtx || {};
      const curStore = ctx.store;
      const curOnTabChange = ctx.onTabChange;
      const curActiveTab = ctx.activeTab;

      const brandWrap = e.target.closest('#sidebar-brand-btn');
      if (brandWrap) {
        e.preventDefault();
        e.stopPropagation();
        const homeTab = getDefaultPageForUser(curStore?.currentUser);
        if (typeof curOnTabChange === 'function') curOnTabChange(homeTab);
        else if (typeof window.switchTab === 'function') window.switchTab(homeTab);
        else window.location.hash = '#/' + homeTab;
        return;
      }

      const navBtn = e.target.closest('[data-tab]');
      if (!navBtn) return;
      e.preventDefault();
      e.stopPropagation();
      const tab = navBtn.getAttribute('data-tab');
      const action = navBtn.getAttribute('data-action');

      if (action === 'recycle_bin') {
        const canBin = curStore?.can ? curStore.can('recycle.manage') : (!curStore?.hasPermission || curStore.hasPermission('settings'));
        if (!canBin) {
          showAccessDeniedToast('You do not have permission to access the Recycle Bin.');
          return;
        }
        openRecycleBinModal(curStore, () => curOnTabChange?.(curActiveTab));
        return;
      }

      if (tab) {
        const previewTabs = curStore?.viewAsPreview?.mode === 'coach'
          ? ['coach_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat']
          : ['student_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'];
        const allowViaPreview = Boolean(curStore?.viewAsPreview && previewTabs.includes(tab));
        if (!allowViaPreview && curStore && curStore.hasPermission && !curStore.hasPermission(tab)) {
          showAccessDeniedToast(`Your role cannot access ${tab.toUpperCase()}.`);
          return;
        }
        if (typeof curOnTabChange === 'function') {
          curOnTabChange(tab);
        } else if (typeof window.switchTab === 'function') {
          window.switchTab(tab);
        } else {
          window.location.hash = '#/' + tab;
        }
      }
    });
  }

  // Tooltips on hover
  container.querySelectorAll('.sidebar-nav-item[data-tab]').forEach(btn => {
    btn.addEventListener('mouseenter', () => {
      const sidebar = document.getElementById('app-erp-sidebar');
      if (sidebar && sidebar.classList.contains('collapsed')) {
        const title = btn.getAttribute('data-title');
        const badge = btn.querySelector('.sidebar-badge')?.textContent || '';
        showSidebarTooltip(btn, title, badge);
      }
    });
    btn.addEventListener('mouseleave', hideSidebarTooltip);
  });

  // Quick Action Buttons
  const qaNewSale = container.querySelector('#sidebar-qa-new-sale');
  if (qaNewSale) {
    qaNewSale.onclick = () => onTabChange('shop_pos');
  }
  const qaNewSaleMini = container.querySelector('#sidebar-qa-new-sale-mini');
  if (qaNewSaleMini) {
    qaNewSaleMini.onclick = () => onTabChange('shop_pos');
    qaNewSaleMini.addEventListener('mouseenter', () => showSidebarTooltip(qaNewSaleMini, 'New Sale (POS)'));
    qaNewSaleMini.addEventListener('mouseleave', hideSidebarTooltip);
  }
  const qaAddPurchase = container.querySelector('#sidebar-qa-add-purchase');
  if (qaAddPurchase) {
    qaAddPurchase.onclick = () => onTabChange('add_purchase');
  }

  // Brand Logo Click -> Go to Dashboard
  const brandBtn = container.querySelector('#sidebar-brand-btn');
  if (brandBtn) {
    brandBtn.onclick = (e) => {
      const sidebar = document.getElementById('app-erp-sidebar');
      if (sidebar && sidebar.classList.contains('collapsed')) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        if (typeof window.ttsToggleSidebar === 'function') {
          window.ttsToggleSidebar();
        }
        return;
      }
      const homeTab = getDefaultPageForUser(store?.currentUser);
      if (typeof onTabChange === 'function') {
        onTabChange(homeTab);
      } else if (typeof window.switchTab === 'function') {
        window.switchTab(homeTab);
      } else {
        window.location.hash = '#/' + homeTab;
      }
    };
  }

  // Collapse / Expand Button
  const collapseBtn = container.querySelector('#sidebar-collapse-toggle-btn');
  if (collapseBtn) {
    collapseBtn.onclick = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      if (typeof window.ttsToggleSidebar === 'function') {
        window.ttsToggleSidebar();
      } else {
        const toggle = document.getElementById('sidebar-hamburger-btn') || document.getElementById('mobile-sidebar-toggle') || document.querySelector('.header-menu-toggle');
        if (toggle) toggle.click();
      }
    };
  }

  // Category-First Accordion (click a category to open it and close other categories)
  container.querySelectorAll('.sidebar-group-header[data-toggle-group]').forEach(hdr => {
    hdr.addEventListener('click', () => {
      const groupId = hdr.getAttribute('data-toggle-group');
      const groupEl = container.querySelector(`.sidebar-nav-group[data-group-id="${groupId}"]`);
      if (!groupEl) return;

      const isCurrentlyCollapsed = groupEl.classList.contains('group-collapsed');
      const allGroups = container.querySelectorAll('.sidebar-nav-group[data-group-id]');
      if (allGroups.length > 1) {
        allGroups.forEach(other => {
          const otherItems = other.querySelector('.sidebar-group-items');
          const otherHdr = other.querySelector('.sidebar-group-header');
          const otherChv = other.querySelector('.sidebar-group-chevron');
          other.classList.add('group-collapsed');
          other.classList.remove('group-expanded');
          if (otherItems) otherItems.style.display = 'none';
          if (otherHdr) otherHdr.setAttribute('aria-expanded', 'false');
          if (otherChv) otherChv.innerHTML = LUCIDE_ICONS['chevron-right'];
        });
      }

      const itemsContainer = groupEl.querySelector('.sidebar-group-items');
      const chevron = hdr.querySelector('.sidebar-group-chevron');

      if (isCurrentlyCollapsed) {
        groupEl.classList.remove('group-collapsed');
        groupEl.classList.add('group-expanded');
        if (itemsContainer) itemsContainer.style.display = 'flex';
        hdr.setAttribute('aria-expanded', 'true');
        if (chevron) chevron.innerHTML = LUCIDE_ICONS['chevron-down'];
        try { sessionStorage.setItem('ncu_open_nav_group', groupId); } catch (_) {}
      } else {
        groupEl.classList.add('group-collapsed');
        groupEl.classList.remove('group-expanded');
        if (itemsContainer) itemsContainer.style.display = 'none';
        hdr.setAttribute('aria-expanded', 'false');
        if (chevron) chevron.innerHTML = LUCIDE_ICONS['chevron-right'];
        try { sessionStorage.removeItem('ncu_open_nav_group'); } catch (_) {}
      }
    });
  });

  // Search Input Live Filter
  const searchInput = container.querySelector('#sidebar-global-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const term = e.target.value.toLowerCase().trim();
      container.querySelectorAll('.sidebar-nav-group').forEach(group => {
        let visibleCount = 0;
        group.querySelectorAll('.sidebar-nav-item').forEach(item => {
          const title = (item.getAttribute('data-title') || '').toLowerCase();
          if (!term || title.includes(term)) {
            item.style.display = 'flex';
            visibleCount++;
          } else {
            item.style.display = 'none';
          }
        });
        group.style.display = (!term || visibleCount > 0) ? 'flex' : 'none';
      });
    });
  }

  // User Dropdown Menu
  const userRow = container.querySelector('#sidebar-user-row');
  const userDropdown = container.querySelector('#sidebar-user-dropdown');
  const userDotsBtn = container.querySelector('#sidebar-user-dots-btn');

  const toggleDropdown = (e) => {
    e.stopPropagation();
    const isVisible = userDropdown.style.display !== 'none';
    userDropdown.style.display = isVisible ? 'none' : 'block';
    userRow.setAttribute('aria-expanded', String(!isVisible));
  };

  if (userRow && userDropdown) {
    userRow.onclick = toggleDropdown;
    if (userDotsBtn) {
      userDotsBtn.onclick = toggleDropdown;
    }

    const handleSidebarUserOutsideClick = (e) => {
      if (!container.isConnected) {
        document.removeEventListener('click', handleSidebarUserOutsideClick);
        return;
      }
      if (!userRow.contains(e.target) && !userDropdown.contains(e.target)) {
        userDropdown.style.display = 'none';
        userRow.setAttribute('aria-expanded', 'false');
      }
    };
    document.addEventListener('click', handleSidebarUserOutsideClick);

    const menuProfile = container.querySelector('#sidebar-menu-profile');
    if (menuProfile) {
      menuProfile.onclick = () => {
        userDropdown.style.display = 'none';
        if (store?.isStudent?.()) {
          onTabChange('student_portal');
        } else if (!store?.hasPermission || store.hasPermission('settings')) {
          onTabChange('settings');
        } else {
          onTabChange(getDefaultPageForUser(store?.currentUser));
        }
      };
    }

    const menuSwitch = container.querySelector('#sidebar-menu-switch');
    if (menuSwitch) {
      menuSwitch.onclick = () => {
        userDropdown.style.display = 'none';
        if (store?.logoutUser) {
          store.logoutUser('Switching account...');
          window.location.reload();
        } else {
          onTabChange(getDefaultPageForUser(store?.currentUser));
        }
      };
    }

    const menuTheme = container.querySelector('#sidebar-menu-theme');
    if (menuTheme) {
      menuTheme.onclick = () => {
        userDropdown.style.display = 'none';
        if (typeof window.__ttsToggleTheme === 'function') {
          window.__ttsToggleTheme();
        } else {
          const current = document.documentElement.getAttribute('data-theme') || 'dark';
          const next = current === 'dark' ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', next);
          document.documentElement.classList.toggle('dark-theme', next === 'dark');
          document.body?.classList.toggle('dark-theme', next === 'dark');
          try { localStorage.setItem('tts_theme_mode', next); } catch (_) {}
          renderSidebar(container, activeTab, onTabChange, store, isCollapsed, onOpenHub);
        }
      };
    }

    const menuLogout = container.querySelector('#sidebar-menu-logout');
    if (menuLogout) {
      menuLogout.onclick = () => {
        userDropdown.style.display = 'none';
        if (store && store.logout) {
          store.logout();
        } else {
          try {
            localStorage.removeItem('tech_tribe_current_user');
            sessionStorage.removeItem('tech_tribe_current_user');
          } catch (_) {}
          window.location.reload();
        }
      };
    }
  }

  // Global Ctrl+K handler
  if (!window._sidebarCtrlKBound) {
    window._sidebarCtrlKBound = true;
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const searchInp = document.getElementById('sidebar-global-search');
        if (searchInp) {
          e.preventDefault();
          searchInp.focus();
          searchInp.select();
        }
      }
    });
  }
}

// ==========================================================================
// 5. EXTERNAL API HELPERS
// ==========================================================================
export function updateSidebarActiveTab(activeTab) {
  const sidebar = document.getElementById('app-erp-sidebar');
  if (!sidebar) return;
  sidebar.querySelectorAll('.sidebar-nav-group').forEach(g => g.classList.remove('has-active-child'));
  sidebar.querySelectorAll('.sidebar-nav-item[data-tab]').forEach(btn => {
    const tab = btn.getAttribute('data-tab');
    if (tab === activeTab) {
      btn.classList.add('active');
      btn.closest('.sidebar-nav-group')?.classList.add('has-active-child');
    } else {
      btn.classList.remove('active');
    }
  });
}

export function updateSidebarBadge(store) {
  const sidebar = document.getElementById('app-erp-sidebar');
  if (!sidebar) return;

  const quoteItem = sidebar.querySelector('.sidebar-nav-item[data-tab="quotations"]');
  if (quoteItem) {
    const pendingQuotes = (store?.quotations || []).filter(q => q.status === 'Pending').length;
    const badgeEl = quoteItem.querySelector('.sidebar-badge-wrap');
    if (badgeEl) {
      badgeEl.innerHTML = pendingQuotes > 0 ? `<span class="sidebar-badge badge-warning" title="${pendingQuotes} Pending Quotations">${pendingQuotes}</span>` : '';
    }
  }

  const salesItem = sidebar.querySelector('.sidebar-nav-item[data-tab="purchase_history"]');
  if (salesItem) {
    const totalInvoices = (store?.orders || []).filter(o => o.paymentStatus !== 'Refunded').length;
    const badgeEl = salesItem.querySelector('.sidebar-badge-wrap');
    if (badgeEl) {
      badgeEl.innerHTML = totalInvoices > 0 ? `<span class="sidebar-badge badge-neutral" title="${totalInvoices} Total Invoices">${totalInvoices}</span>` : '';
    }
  }

  const paymentsItem = sidebar.querySelector('.sidebar-nav-item[data-tab="payments"]');
  if (paymentsItem) {
    const unpaidOrders = (store?.orders || []).filter(o => 
      ((Number(o.balancePayment) > 0) || ((Number(o.grandTotal) || 0) - (Number(o.paidAmount || o.advancePayment || 0)) > 1)) && 
      o.paymentStatus !== 'Refunded'
    ).length;
    const badgeEl = paymentsItem.querySelector('.sidebar-badge-wrap');
    if (badgeEl) {
      badgeEl.innerHTML = unpaidOrders > 0 ? `<span class="sidebar-badge badge-danger" title="${unpaidOrders} Balance Due Orders">${unpaidOrders}</span>` : '';
    }
  }

  const purchaseItem = sidebar.querySelector('.sidebar-nav-item[data-tab="add_purchase"]');
  if (purchaseItem) {
    const restockCount = (store?.products || []).filter(p => (Number(p.stock) || 0) <= (Number(p.minStock) || 5)).length;
    const badgeEl = purchaseItem.querySelector('.sidebar-badge-wrap');
    if (badgeEl) {
      badgeEl.innerHTML = restockCount > 0 ? `<span class="sidebar-badge badge-danger" title="${restockCount} Items to Restock">${restockCount}</span>` : '';
    }
  }

  const invItem = sidebar.querySelector('.sidebar-nav-item[data-tab="inventory"]');
  if (invItem) {
    const total = (store?.products || []).length;
    const lowStock = (store?.products || []).filter(p => (Number(p.stock) || 0) <= (Number(p.minStock) || 5)).length;
    const badgeEl = invItem.querySelector('.sidebar-badge-wrap');
    if (badgeEl) {
      let html = '';
      if (total > 0) html += `<span class="sidebar-badge badge-success" title="${total} Total Products">${total}</span>`;
      if (lowStock > 0) html += `<span class="sidebar-badge badge-danger" title="${lowStock} Low Stock Alert">${lowStock}</span>`;
      badgeEl.innerHTML = html;
    }
  }

  const custItem = sidebar.querySelector('.sidebar-nav-item[data-tab="customers"]');
  if (custItem) {
    const custCount = (store?.customers || []).length;
    const badgeEl = custItem.querySelector('.sidebar-badge-wrap');
    if (badgeEl) {
      badgeEl.innerHTML = custCount > 0 ? `<span class="sidebar-badge badge-neutral" title="${custCount} Registered Clients">${custCount}</span>` : '';
    }
  }

  const recycleItem = sidebar.querySelector('.sidebar-nav-item[data-tab="recycle_bin"]');
  if (recycleItem) {
    const binCount = (store?.recycleBin || []).length;
    const badgeEl = recycleItem.querySelector('.sidebar-badge-wrap');
    if (badgeEl) {
      badgeEl.innerHTML = binCount > 0 ? `<span class="sidebar-badge badge-danger" title="${binCount} Items in Recycle Bin">${binCount}</span>` : '';
    }
  }

  const serviceItem = sidebar.querySelector('.sidebar-nav-item[data-tab="equipment_service_report"]');
  if (serviceItem) {
    const badgeEl = serviceItem.querySelector('.sidebar-badge-wrap');
    if (badgeEl) {
      badgeEl.innerHTML = '';
    }
  }
}
