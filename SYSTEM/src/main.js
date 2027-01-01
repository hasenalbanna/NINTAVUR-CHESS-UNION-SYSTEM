// ==========================================================================
// CCTV STOCK SYSTEM - MAIN APPLICATION CONTROLLER (EXACT REFERENCE UI)
// ==========================================================================

import './styles/tokens.css';
import './style.css';
import './styles/design-system.css';
import './styles/shell-redesign.css';
import './styles/portal-profile.css';
import { initThemeEngine, applyTheme, getSavedThemePreference } from './utils/themeEngine.js';
import { installGlobalStorageInterceptor } from './utils/storageGuard.js';
import { openCommandPalette } from './utils/uiSystem.js';
import { syncAnthemDynamicIsland } from './components/AnthemDynamicIsland.js';
import { maybeShowLoginNotificationPopup } from './components/NotificationGlassPopup.js';
import { maybeShowLoginGoldenTicketPopup } from './utils/goldenTicketEngine.js';
import { initInstallPromptListener, maybeShowInstallPopupBanner } from './components/InstallAppPrompt.js';

// Global Avatar Fallback: prevents blank white avatar circles when a photo URL fails to load
if (typeof document !== 'undefined') {
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.dataset.ncuAvatarFallbackApplied) return;
    const alt = String(img.getAttribute('alt') || '').trim();
    const isAvatar = /avatar|photo|profile|student|coach/i.test(`${img.className} ${img.parentElement?.className || ''}`);
    if (!isAvatar || !alt) return;
    img.dataset.ncuAvatarFallbackApplied = '1';
    const parts = alt.split(/\s+/).filter(Boolean);
    const initials = ((parts[0]?.[0] || 'N') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase();
    const span = document.createElement('span');
    span.className = 'ui-avatar-fallback';
    span.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;';
    span.textContent = initials;
    img.replaceWith(span);
  }, true);
}

// Install 5MB localStorage Quota Sentinel immediately before any storage access
installGlobalStorageInterceptor();

// Ensure macOS typography parity class is active
if (typeof navigator !== 'undefined') {
  const isMac = /Mac|iPod|iPhone|iPad/.test(navigator.platform || '') || /Macintosh|Mac OS X/.test(navigator.userAgent || '');
  if (isMac && typeof document !== 'undefined') {
    document.documentElement.classList.add('is-mac-os');
  }
}

// Global Theme Mode Initialization (Light / Dark / System — preserves saved tts_theme_mode)
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  initThemeEngine();
}
import { store } from './store/state.js';
import { renderLoginView } from './components/LoginView.js';
import { renderSidebar, updateSidebarActiveTab, updateSidebarBadge } from './components/Sidebar.js';
import { renderTopHeader, updateTopHeader } from './components/TopHeader.js';
import { applyCreatorsBrandAndPageStyle, renderCustomCreatedPage } from './utils/creatorsEngine.js';
import { startIdleMonitor, stopIdleMonitor, listenCrossTabLogout } from './utils/securityGuard.js';
import { getDefaultPageForUser } from './utils/permissions.js';
import { escapeHtml } from './utils/helpers.js';

let _lastPortalLinkState = '';

function renderUnlinkedPortalLockView(container, curStore, linkState = 'unlinked') {
  if (!container) return;
  const user = curStore?.currentUser || {};
  const isCoach = Boolean(curStore?.isCoach?.());
  const roleLabel = isCoach ? 'Coach' : 'Student';
  const rawSupport = String(curStore?.settings?.whatsappNumber || curStore?.settings?.academyPhone || curStore?.settings?.phone || '').replace(/[^\d+]/g, '');
  const waNum = rawSupport.startsWith('0') ? `94${rawSupport.slice(1)}` : rawSupport.replace(/^\+/, '');
  const supportHref = waNum ? `https://wa.me/${encodeURIComponent(waNum)}?text=${encodeURIComponent(`Assalamu Alaikum NCU Admin, please link my ${roleLabel} account (${user.email || user.name || ''}) to my academy profile.`)}` : '';

  const isVerifying = linkState === 'verifying';
  container.innerHTML = `
    <div id="ncu-unlinked-gate" style="min-height:100vh;width:100%;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:radial-gradient(circle at top right, rgba(16,185,129,0.12), transparent 45%), #070b14;color:#f8fafc;font-family:Inter,system-ui,-apple-system,sans-serif;">
      <div style="max-width:460px;width:100%;background:rgba(15,23,42,0.92);border:1px solid rgba(148,163,184,0.22);border-radius:18px;padding:28px 24px;box-shadow:0 24px 60px rgba(0,0,0,0.55);text-align:center;">
        <div style="width:54px;height:54px;margin:0 auto 14px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:${isVerifying ? 'rgba(56,189,248,0.14)' : 'rgba(245,158,11,0.14)'};border:1px solid ${isVerifying ? 'rgba(56,189,248,0.35)' : 'rgba(245,158,11,0.38)'};color:${isVerifying ? '#38bdf8' : '#fbbf24'};">
          ${isVerifying
            ? '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
            : '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>'
          }
        </div>
        <div style="font-size:10px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${isVerifying ? '#38bdf8' : '#fbbf24'};margin-bottom:6px;">
          ${isVerifying ? 'Syncing Academy Records' : 'Account Pending Admin Link'}
        </div>
        <h1 style="margin:0 0 10px;font-size:21px;font-weight:800;color:#ffffff;line-height:1.25;">
          ${isVerifying ? `Checking Your ${roleLabel} Profile...` : `${roleLabel} Profile Not Linked Yet`}
        </h1>
        <p style="margin:0 0 14px;font-size:13.5px;line-height:1.55;color:#cbd5e1;">
          ${isVerifying
            ? 'Fetching your profile and class schedule securely from Nintavur Chess Union...'
            : `Signed in as <strong style="color:#ffffff;">${escapeHtml(user.email || user.name || roleLabel)}</strong>. Your email is not linked to a ${roleLabel.toLowerCase()} record yet, so portal access, NCU Shop, and Academy Chat remain locked until an Admin links your profile.`
          }
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:18px;">
          ${!isVerifying ? `
            <button type="button" id="ncu-unlinked-retry-btn" style="width:100%;padding:10px 14px;border-radius:10px;border:1px solid rgba(52,211,153,0.45);background:rgba(16,185,129,0.16);color:#6ee7b7;font-weight:700;font-size:13px;cursor:pointer;">
              Retry Profile Check
            </button>
          ` : ''}
          ${supportHref && !isVerifying ? `
            <a href="${supportHref}" target="_blank" rel="noopener noreferrer" style="display:block;width:100%;padding:10px 14px;border-radius:10px;background:#16a34a;color:#ffffff;font-weight:700;font-size:13px;text-decoration:none;box-sizing:border-box;">
              Contact Admin on WhatsApp to Link
            </a>
          ` : ''}
          <button type="button" id="ncu-unlinked-logout-btn" style="width:100%;padding:10px 14px;border-radius:10px;border:1px solid rgba(148,163,184,0.28);background:rgba(255,255,255,0.06);color:#e2e8f0;font-weight:700;font-size:13px;cursor:pointer;">
            Sign Out &amp; Use Another Account
          </button>
        </div>
        <div style="margin-top:18px;font-size:10.5px;color:#64748b;">Created by <strong style="color:#cbd5e1;">MOYLOXOR SYNDICATE</strong></div>
      </div>
    </div>
  `;

  if (isVerifying && typeof curStore?.refreshCloudBootstrap === 'function') {
    curStore.refreshCloudBootstrap().catch(() => {});
  }
  container.querySelector('#ncu-unlinked-retry-btn')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Checking...';
    try {
      await curStore.refreshCloudBootstrap?.();
    } finally {
      renderShell(true);
    }
  });
  container.querySelector('#ncu-unlinked-logout-btn')?.addEventListener('click', () => {
    curStore.logoutUser?.('Signed out from unlinked portal gate');
    renderShell(true);
  });
}

const _viewCache = new Map();
let _activeRenderSeq = 0;

const VIEW_LOADERS = {
  dashboard: () => import('./components/DashboardView.js'),
  my_coach_view: () => import('./components/AdminCoachMobileView.js'),
  palace_3d: () => import('./components/Palace3DView.js'),
  public_explore: () => import('./components/PublicExploreView.js'),
  ncu_history: () => import('./components/NcuHistoryView.js'),
  certificates_studio: () => import('./components/CertificateStudioView.js'),
  tickets_studio: () => import('./components/GoldenTicketsStudioView.js'),
  notifications: () => import('./components/NotificationsAdminView.js'),
  student_portal: () => import('./components/StudentPortalView.js'),
  ncu_achievements: () => import('./components/StudentAchievementsView.js'),
  coach_portal: () => import('./components/CoachPortalView.js'),
  ncu_coaches: () => import('./components/NcuCoachesView.js'),
  ncu_shopping: () => import('./components/NcuShoppingView.js'),
  feedback_chat: () => import('./components/FeedbackChatView.js'),
  shop_pos: () => import('./components/ShopSalesView.js'),
  branches_coaches: () => import('./components/BranchesCoachesView.js'),
  coaches_hub: () => import('./components/CoachesManagementView.js'),
  senior_players: () => import('./components/EliteProfilesView.js'),
  ncu_teachers: () => import('./components/EliteProfilesView.js'),
  salary_calculator: () => import('./components/SalaryCalculatorView.js'),
  ncu_funds: () => import('./components/NcuFundsView.js'),
  tournaments: () => import('./components/TournamentsView.js'),
  tournament_hosting: () => import('./components/tournaments/TournamentHostingView.js'),
  public_live: () => import('./components/tournaments/PublicLiveTournamentView.js'),
  my_tournaments: () => import('./components/tournaments/MyTournamentProfileView.js'),
  add_purchase: () => import('./components/AddPurchaseView.js'),
  inventory: () => import('./components/InventoryView.js'),
  customers: () => import('./components/CustomersView.js'),
  suppliers: () => import('./components/SuppliersView.js'),
  payments: () => import('./components/PaymentHistoryView.js'),
  expenses: () => import('./components/ExpensesView.js'),
  equipment_service_report: () => import('./components/EquipmentServiceReportView.js'),
  analytics: () => import('./components/AnalyticsView.js'),
  purchase_history: () => import('./components/SalesView.js'),
  reports: () => import('./components/TemplateEngineView.js'),
  market_planner: () => import('./components/TemplateEngineView.js'),
  quotations: () => import('./components/QuotationsView.js'),
  activity_monitor: () => import('./components/ActivityMonitorView.js'),
  settings: () => import('./components/SettingsView.js'),
  invoice_customizer_beta: () => import('./components/InvoiceCustomizerBetaView.js'),
  public_bill: () => import('./components/PublicBillViewer.js'),
  portal_hub: () => import('./components/PortalHubView.js'),
  invoice_modal: () => import('./components/InvoiceModal.js')
};

function getViewMod(key) {
  if (_viewCache.has(key)) return Promise.resolve(_viewCache.get(key));
  const loader = VIEW_LOADERS[key];
  if (!loader) return Promise.resolve(null);
  return loader().then((m) => {
    _viewCache.set(key, m);
    return m;
  });
}

function unmountDashboard3D() {
  if (typeof window !== 'undefined' && typeof window.__unmountDashboard3D === 'function') {
    try { window.__unmountDashboard3D(); } catch (_) {}
  }
}

let _liveTournamentTeardown = null;
function unmountPublicLiveTournament() {
  if (typeof _liveTournamentTeardown === 'function') {
    try { _liveTournamentTeardown(); } catch (_) {}
    _liveTournamentTeardown = null;
  }
}

function getLiveTournamentParamFromHash() {
  if (typeof window === 'undefined') return null;
  const h = String(window.location.hash || '');
  const m = h.match(/^#\/?live(?:\?(.*))?$/i);
  if (!m) return null;
  const params = new URLSearchParams(m[1] || '');
  return {
    isLive: true,
    tournamentId: params.get('t') || '',
    tab: params.get('tab') || '',
    view: params.get('view') || '',
    round: Number(params.get('rd') || 0) || 0,
    playerId: params.get('player') || '',
    catFilter: params.get('cat') || '',
    genderFilter: params.get('gender') || '',
    prizeTab: params.get('prize') || ''
  };
}

function isMyTournamentsHash() {
  if (typeof window === 'undefined') return false;
  return /^#\/?my-tournaments(?:\?.*)?$/i.test(String(window.location.hash || ''));
}

let _preloadStarted = false;
function scheduleBackgroundPreload(curStore) {
  if (_preloadStarted || !curStore?.currentUser) return;
  _preloadStarted = true;
  const run = () => {
    const isStu = curStore?.isStudent?.();
    const isCoa = curStore?.isCoach?.();
    const isGuest = curStore?.isGuest?.();
    // Prefetch ONLY the 2 lightweight immediate portal tabs after main UI settles (never download Three.js or MapLibre in background)
    const queue = isGuest
      ? ['ncu_shopping']
      : (isStu || isCoa)
        ? ['ncu_coaches', 'ncu_shopping']
        : ['customers'];
    let i = 0;
    const step = () => {
      if (i >= queue.length) return;
      const key = queue[i++];
      getViewMod(key)
        .catch(() => {})
        .finally(() => setTimeout(step, 350));
    };
    step();
  };
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(run, { timeout: 2200 });
  } else {
    setTimeout(run, 1200);
  }
}

// Valid application view tabs
const VALID_TABS = [
  'dashboard',
  'my_coach_view',
  'palace_3d',
  'public_explore',
  'ncu_history',
  'certificates_studio',
  'tickets_studio',
  'notifications',
  'student_portal',
  'ncu_achievements',
  'coach_portal',
  'ncu_coaches',
  'ncu_shopping',
  'feedback_chat',
  'shop_pos',
  'branches_coaches',
  'coaches_hub',
  'salary_calculator',
  'ncu_funds',
  'tournaments',
  'tournament_hosting',
  'add_purchase',
  'inventory',
  'customers',
  'suppliers',
  'payments',
  'expenses',
  'equipment_service_report',
  'analytics',
  'purchase_history',
  'quotations',
  'reports',
  'market_planner',
  'activity_monitor',
  'settings',
  'invoice_customizer_beta'
];

const PAGE_LABELS = {
  dashboard: 'Academy Dashboard & 3D',
  my_coach_view: 'My Profile & Quick Attendance',
  palace_3d: '3D Royal Chess Palace',
  public_explore: 'Explore NCU (Public)',
  ncu_history: 'NCU History (Public)',
  certificates_studio: 'Certificates & Awards Studio',
  tickets_studio: 'Golden Tickets & Shop Offers Studio',
  notifications: 'Set Notification',
  student_portal: 'Student Portal & Profile',
  ncu_achievements: 'NCU Achievement',
  coach_portal: 'Coach Portal & Classes',
  ncu_coaches: 'Available Coaches',
  ncu_shopping: 'NCU Shopping Store',
  feedback_chat: 'Feedback & Admin Chat',
  branches_coaches: 'Branches & Coaches',
  coaches_hub: 'Coaches & Profile Requests',
  senior_players: 'NCU Senior Players',
  ncu_teachers: 'NCU Teachers',
  salary_calculator: 'Salary Calculator',
  ncu_funds: 'NCU Funds',
  tournaments: 'Tournaments & Pairings',
  tournament_hosting: 'NCU Tournaments',
  customers: 'Students Directory',
  shop_pos: 'Fee Billing & POS',
  purchase_history: 'Sales & Invoices',
  payments: 'Payments History',
  expenses: 'Expenses (Super Admin)',
  inventory: 'Inventory Catalog',
  add_purchase: 'Add Purchase',
  suppliers: 'Suppliers',
  analytics: 'Business Analytics',
  reports: 'Reports & Statements',
  market_planner: 'Print Registers',
  quotations: 'Quotations',
  activity_monitor: 'Activity & Adoption Monitor',
  settings: 'Academy Settings'
};

const TAB_ALIASES = {
  'sales': 'purchase_history',
  'invoices': 'purchase_history',
  'quote': 'quotations',
  'quotes': 'quotations',
  'pos': 'shop_pos',
  'home': 'dashboard',
  'palace': 'palace_3d',
  '3d': 'palace_3d',
  '3d_palace': 'palace_3d',
  'explore': 'public_explore',
  'public': 'public_explore',
  'public_explore': 'public_explore',
  'history': 'ncu_history',
  'certificates': 'certificates_studio',
  'certs': 'certificates_studio',
  'tickets': 'tickets_studio',
  'golden_tickets': 'tickets_studio',
  'ticket_studio': 'tickets_studio',
  'notif': 'notifications',
  'set_notification': 'notifications',
  'announcements': 'notifications',
  'student': 'student_portal',
  'my_profile': 'student_portal',
  'coach': 'coach_portal',
  'coach_profile': 'coach_portal',
  'my_profile_admin': 'my_coach_view',
  'quick_mark': 'my_coach_view',
  'salary': 'salary_calculator',
  'payroll': 'salary_calculator',
  'coach_salary': 'salary_calculator',
  'funds': 'ncu_funds',
  'ncu_fund': 'ncu_funds',
  'donations': 'ncu_funds',
  'ncu_tournaments': 'tournament_hosting',
  'ncu-tournaments': 'tournament_hosting',
  'coaches': 'ncu_coaches',
  'faculty': 'ncu_coaches',
  'shopping': 'ncu_shopping',
  'shop': 'ncu_shopping',
  'store': 'ncu_shopping',
  'feedback': 'feedback_chat',
  'chat': 'feedback_chat',
  'suggestions': 'feedback_chat',
  'monitor': 'activity_monitor',
  'activity': 'activity_monitor',
  'adoption': 'activity_monitor',
  'audit': 'activity_monitor',
  'stock': 'inventory',
  'supplier': 'suppliers',
  'suppliers_directory': 'suppliers',
  'market': 'market_planner',
  'market-planner': 'market_planner',
  'market_analyzer': 'market_planner',
  'marketplanner': 'market_planner',
  'cctv_market': 'market_planner',
  'colombo': 'market_planner',
  'business-analytics': 'analytics',
  'business_analytics': 'analytics',
  'intelligence': 'analytics',
  'bi': 'analytics',
  'canva': 'invoice_customizer_beta',
  'canva_studio': 'invoice_customizer_beta',
  'canva-studio': 'invoice_customizer_beta',
  'customizer': 'invoice_customizer_beta',
  'templates': 'invoice_customizer_beta',
  'template_customizer': 'invoice_customizer_beta'
};

function normalizeTab(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const clean = raw.toLowerCase().trim();
  if (clean.startsWith('custom_page_')) return clean;
  if (VALID_TABS.includes(clean)) return clean;
  if (TAB_ALIASES[clean] && VALID_TABS.includes(TAB_ALIASES[clean])) {
    return TAB_ALIASES[clean];
  }
  const root = clean.split('/')[0];
  if (root.startsWith('custom_page_')) return root;
  if (VALID_TABS.includes(root)) return root;
  if (TAB_ALIASES[root] && VALID_TABS.includes(TAB_ALIASES[root])) {
    return TAB_ALIASES[root];
  }
  return null;
}

function getTabFromHash() {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash || '';
  const clean = hash.replace(/^#\/?/, '').split('?')[0].trim();
  return normalizeTab(clean);
}

function getInitialTab() {
  const hashTab = getTabFromHash();
  if (hashTab) return hashTab;

  try {
    const saved = sessionStorage.getItem('tts_active_tab') || localStorage.getItem('ncu_last_active_tab');
    const norm = normalizeTab(saved);
    if (norm) return norm;
  } catch (e) {}

  return 'dashboard';
}

function syncHashAndStorage(tab, push = false) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem('tts_active_tab', tab);
    localStorage.setItem('ncu_last_active_tab', tab);
    if (tab === 'settings' && window.location.hash.startsWith('#/settings/')) {
      return;
    }
    const targetHash = '#/' + tab;
    if (window.location.hash !== targetHash) {
      if (push) {
        window.history.pushState(null, '', targetHash);
      } else {
        window.history.replaceState(null, '', targetHash);
      }
    }
  } catch (e) {}
}

// Active view state (matches reference UI tabs)
let activeTab = getInitialTab();
let tabOptions = {};
let isSidebarCollapsed = typeof localStorage !== 'undefined' && localStorage.getItem('tts_sidebar_collapsed') === 'true';
let isViewingHub = false;
let _lastDashboardDataSig = "";
let _lastViewDataSig = "";
let _lastUserPermSig = "";

if (typeof window !== 'undefined') {
  window.__store = store;
  window.openInvoiceModal = async (...args) => {
    const m = await getViewMod('invoice_modal');
    return m?.openInvoiceModal?.(...args);
  };
  window.openQuotationModal = async (...args) => {
    const m = await getViewMod('invoice_modal');
    return m?.openQuotationModal?.(...args);
  };
  let lastThemeToggleTime = 0;
  window.__ttsSetTheme = (pref) => {
    const res = applyTheme(pref, { persist: true });
    window.dispatchEvent(new CustomEvent('tts-theme-changed', { detail: { theme: res.effective, pref: res.pref } }));
    const headerContainer = document.getElementById('top-header-container');
    if (headerContainer) {
      renderTopHeader(headerContainer, toggleSidebar, (q) => {}, store, () => renderShell(true));
    }
    renderActiveView();
  };
  window.__ttsToggleTheme = (e) => {
    if (e) {
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      if (typeof e.preventDefault === 'function') e.preventDefault();
    }
    const now = Date.now();
    if (now - lastThemeToggleTime < 200) return;
    lastThemeToggleTime = now;
    const curPref = getSavedThemePreference();
    const nextPref = curPref === 'system' ? 'light' : (curPref === 'light' ? 'dark' : 'system');
    window.__ttsSetTheme(nextPref);
  };

  // Global capture listener to ensure header theme button always responds
  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest('#header-theme-toggle-btn')) {
      window.__ttsToggleTheme(e);
    }
  }, true);
  window.__restoreOct18Backup = async () => {
    return { success: false, reason: 'disabled-for-nintavur-chess-union' };
  };
}

const appRoot = document.getElementById('app');

async function initApp() {
  // 0. Public Digital Bill & PDF Viewer Router (for customers clicking WhatsApp link)
  if (typeof window !== 'undefined' && /bill=|publicBill=/i.test(window.location.search || '')) {
    const pubMod = await getViewMod('public_bill');
    if (pubMod?.isPublicBillViewRequested?.()) {
      pubMod.renderPublicBillViewer(appRoot, store);
      return;
    }
  }

  // Handle browser back/forward buttons or hash navigation
  const canNavigateHash = (targetTab) => {
    if (!store.currentUser) return false;
    const linkState = store.getPortalLinkState?.() || 'none';
    if (linkState === 'verifying' || linkState === 'unlinked') return false;
    if (store.viewAsPreview?.mode === 'student') {
      return ['student_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'].includes(targetTab);
    }
    if (store.viewAsPreview?.mode === 'coach') {
      return ['coach_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'].includes(targetTab);
    }
    return !store.hasPermission || store.hasPermission(targetTab);
  };
  window.addEventListener('hashchange', () => {
    const liveReq = getLiveTournamentParamFromHash();
    if (liveReq?.isLive || isMyTournamentsHash()) {
      renderShell(true);
      return;
    }
    const wasStandalone = Boolean(appRoot.querySelector('#ncu-live-host, #ncu-my-trn-host'));
    unmountPublicLiveTournament();
    const targetTab = getTabFromHash();
    if (!store.currentUser || wasStandalone) {
      if (targetTab && canNavigateHash(targetTab)) activeTab = targetTab;
      renderShell(true);
      return;
    }
    if (targetTab && targetTab !== activeTab && canNavigateHash(targetTab)) {
      switchTab(targetTab, {}, false);
    }
  });

  window.addEventListener('popstate', () => {
    const liveReq = getLiveTournamentParamFromHash();
    if (liveReq?.isLive || isMyTournamentsHash()) {
      renderShell(true);
      return;
    }
    const wasStandalone = Boolean(appRoot.querySelector('#ncu-live-host, #ncu-my-trn-host'));
    unmountPublicLiveTournament();
    const targetTab = getTabFromHash();
    if (!store.currentUser || wasStandalone) {
      if (targetTab && canNavigateHash(targetTab)) activeTab = targetTab;
      renderShell(true);
      return;
    }
    if (targetTab && targetTab !== activeTab && canNavigateHash(targetTab)) {
      switchTab(targetTab, {}, false);
    }
  });

  renderShell(true);
  scheduleBackgroundPreload(store);

  const syncSecurityMonitors = () => {
    if (store.currentUser) {
      startIdleMonitor({
        getCurrentUser: () => store.currentUser,
        onTimeout: (msg) => {
          store.logoutUser(msg);
          renderShell(true);
        }
      });
    } else {
      stopIdleMonitor();
    }
  };
  syncSecurityMonitors();

  if (typeof window !== 'undefined' && !window.__ncuCrossTabBound) {
    window.__ncuCrossTabBound = true;
    listenCrossTabLogout(() => {
      if (store.currentUser) {
        store.logoutUser('Signed out from another tab.');
        stopIdleMonitor();
        renderShell(true);
      }
    });
  }

  _lastDashboardDataSig = "";
  let _debouncedRenderTimer = null;
  function scheduleActiveViewRender() {
    if (_debouncedRenderTimer) clearTimeout(_debouncedRenderTimer);
    _debouncedRenderTimer = setTimeout(() => {
      _debouncedRenderTimer = null;
      renderActiveView();
    }, 40);
  }

  store.subscribe(() => {
    syncSecurityMonitors();
    if (!store.currentUser) {
      _lastUserPermSig = "";
      _lastPortalLinkState = "";
      return;
    }

    const nextLinkState = store.getPortalLinkState?.() || 'none';
    if (_lastPortalLinkState && nextLinkState !== _lastPortalLinkState) {
      _lastPortalLinkState = nextLinkState;
      renderShell(true);
      return;
    }
    _lastPortalLinkState = nextLinkState;

    const nextPermSig = JSON.stringify({
      id: store.currentUser?.id || '',
      role: store.currentUser?.role || '',
      exp: store.currentUser?.explicitPermissions === true,
      pages: Array.isArray(store.currentUser?.allowedPages) ? store.currentUser.allowedPages : null,
      actions: Array.isArray(store.currentUser?.allowedActions) ? store.currentUser.allowedActions : null
    });
    if (nextPermSig !== _lastUserPermSig) {
      const hadPrev = _lastUserPermSig !== "";
      _lastUserPermSig = nextPermSig;
      if (hadPrev && typeof window.__refreshSidebarAndCreators === 'function') {
        window.__refreshSidebarAndCreators();
      }
    }

    // 1. If any modal dialog or form drawer is currently open anywhere in the app, NEVER re-render viewport
    const isAnyModalOpen = Boolean(
      document.querySelector(
        '.modal-backdrop, .NCU-modal-backdrop, #stu-drawer-backdrop, #br-form-modal, #coa-form-modal, #br-add-student-modal, #NCU-branch-cal-modal, #NCU-create-class-modal, #trn-create-modal, #modal-edit-user-access, .c3-drawer.open, #invoice-modal-wrapper, #quotation-modal-wrapper, #quotation-modal-box > *, #edit-inv-number-modal, #product-modal-container > *, #customer-modal-container > *, [id$="-modal-container"] > *, [id*="modal-overlay"], .erp-modal-overlay, [role="dialog"]'
      )
    );
    // 2. If the user is actively typing in an input, textarea or select, NEVER wipe the DOM
    const activeElTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
    const isUserTyping = activeElTag === 'input' || activeElTag === 'textarea' || activeElTag === 'select';

    // Update top header badges and sidebar recycle badge in-place (Zero DOM tearing, Zero avatar blinking)
    const headerContainer = document.getElementById('top-header-container');
    if (headerContainer) {
      updateTopHeader(headerContainer, store);
    }
    updateSidebarBadge(store);

    // Guard against background presence / network reconnects wiping active form/canvas workflow views
    if (
      activeTab === 'settings' ||
      activeTab === 'shop_pos' ||
      activeTab === 'equipment_service_report' ||
      activeTab === 'invoice_customizer_beta' ||
      isAnyModalOpen ||
      isUserTyping
    ) {
      return;
    }

    // Guard Dashboard against presence / heartbeat rebuilds while keeping KPIs in sync with D1 updates
    if (activeTab === 'dashboard') {
      const newSig = `${store.customers?.length || 0}_${store.branches?.length || 0}_${store.coaches?.length || 0}_${store.tournaments?.length || 0}_${store.orders?.length || 0}_${store.products?.length || 0}_${store.quotations?.length || 0}_${store.payments?.length || 0}_${store.recycleBin?.length || 0}`;
      if (newSig === _lastDashboardDataSig) {
        return; // Business metrics have not changed -> keep dashboard mounted smoothly
      }
      _lastDashboardDataSig = newSig;
    }

    // Universal Business Metric Guard: Re-render immediately when actual records, statuses, or deletions change across browsers,
    // while ignoring background presence heartbeats and mouse activity.
    const currentDataSig = computeViewDataSig();
    if (currentDataSig === _lastViewDataSig) {
      return; // Data has not changed -> prevent page blinking and keep active table DOM intact
    }
    _lastViewDataSig = currentDataSig;

    scheduleActiveViewRender();
  });

  // Live 2-way Chat & Request Sync Poller (every 8s while tab is visible + on window focus)
  if (typeof window !== 'undefined' && !window.__ncuFeedbackPollerBound) {
    window.__ncuFeedbackPollerBound = true;
    const pollFeedback = () => {
      if (!store.currentUser || store.viewAsPreview) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const ls = store.getPortalLinkState?.() || 'none';
      if (ls === 'verifying' || ls === 'unlinked') return;
      store.syncFeedbackFromCloud?.().catch(() => {});
    };
    setInterval(() => {
      if (activeTab === 'feedback_chat') pollFeedback();
    }, 8000);
    setInterval(() => {
      if (activeTab !== 'feedback_chat') pollFeedback();
    }, 22000);
    window.addEventListener('focus', pollFeedback);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) pollFeedback();
      });
    }
  }
}

function computeViewDataSig() {
  const ordersSig = (store.orders || []).slice(0, 60).map(o => `${o?.id}:${o?.paymentStatus}:${o?.grandTotal}:${o?.updatedAt || ''}`).join('|');
  const quotesSig = (store.quotations || []).slice(0, 60).map(q => `${q?.id}:${q?.status}:${q?.linkedInvoiceNumber || ''}:${q?.updatedAt || ''}`).join('|');
  const stockSum = (store.products || []).reduce((acc, p) => acc + (Number(p?.stock) || 0), 0);
  const fbSig = (store.feedbackMessages || []).slice(0, 30).map(f => `${f?.id}:${f?.status}:${(f?.replies || []).length}:${f?.updatedAt || ''}`).join('|');
  return `${activeTab}_${store.products?.length || 0}_${stockSum}_${store.orders?.length || 0}_${store.quotations?.length || 0}_${store.customers?.length || 0}_${store.payments?.length || 0}_${store.recycleBin?.length || 0}_${fbSig}_${ordersSig}_${quotesSig}`;
}

function syncPortalLiquidClass(activeTabName = activeTab) {
  if (typeof document === 'undefined') return;
  const role = String(store?.currentUser?.role || '').toLowerCase().trim();
  const previewMode = String(store?.viewAsPreview?.mode || '').toLowerCase().trim();
  const isPortalLiquid =
    role === 'student' ||
    role === 'coach' ||
    previewMode === 'student' ||
    previewMode === 'coach' ||
    activeTabName === 'student_portal' ||
    activeTabName === 'coach_portal';
  document.documentElement.classList.toggle('ncu-ios-liquid', isPortalLiquid);
  document.body.classList.toggle('ncu-ios-liquid', isPortalLiquid);
}

function switchTab(newTab, options = {}, updateUrl = true) {
  const linkState = store.getPortalLinkState?.() || 'none';
  if (linkState === 'verifying' || linkState === 'unlinked') {
    renderShell(true);
    return;
  }
  const normTab = normalizeTab(newTab) || newTab;
  unmountPublicLiveTournament();
  if (activeTab === 'dashboard' && normTab !== 'dashboard') {
    unmountDashboard3D();
  }
  if (activeTab === 'palace_3d' && normTab !== 'palace_3d') {
    getViewMod('palace_3d').then(m => m?.unmountPalace3D?.()).catch(() => {});
  }
  if (normTab === 'dashboard') {
    _lastDashboardDataSig = ""; // Always reset signature on navigation so dashboard renders completely fresh
  }
  _lastViewDataSig = ""; // Reset view signature so new tab renders fresh
  const isPortalSpecialTab = normTab === 'student_portal' || normTab === 'coach_portal' || normTab === 'palace_3d' || normTab === 'ncu_history' || normTab === 'ncu_coaches' || normTab === 'ncu_shopping' || normTab === 'feedback_chat';
  if (store.hasPermission && !store.hasPermission(normTab) && !isPortalSpecialTab) {
    const fallback = getDefaultPageForUser(store.currentUser);
    if (fallback && fallback !== normTab && store.hasPermission(fallback)) {
      return switchTab(fallback, {}, updateUrl);
    }
    return;
  }
  if (isPortalSpecialTab && store.hasPermission && !store.hasPermission(normTab) && !store.viewAsPreview) {
    const fallback = getDefaultPageForUser(store.currentUser);
    if (fallback && fallback !== normTab && store.hasPermission(fallback)) {
      return switchTab(fallback, {}, updateUrl);
    }
    return;
  }
  // Close mobile sidebar on tab switch
  closeMobileSidebar();
  activeTab = normTab;
  if (typeof window !== 'undefined') window.__ncuActiveTab = activeTab;
  syncPortalLiquidClass(activeTab);
  tabOptions = options;
  if (updateUrl) {
    syncHashAndStorage(activeTab, true);
  } else {
    syncHashAndStorage(activeTab, false);
  }
  if (store.viewAsPreview) {
    const sidebarContainer = document.getElementById('sidebar-container');
    if (sidebarContainer) {
      renderSidebar(sidebarContainer, activeTab, switchTab, store, isSidebarCollapsed, () => {
        isViewingHub = true;
        renderShell(true);
      });
    }
  } else {
    updateSidebarActiveTab(activeTab);
  }
  const hdrEl = document.getElementById('top-header-container');
  if (hdrEl) renderTopHeader(hdrEl, toggleSidebar, () => {}, store, () => renderActiveView());
  renderMobileBottomNav();
  renderActiveView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

if (typeof window !== 'undefined') {
  window.switchTab = switchTab;
  window._switchTab = switchTab;
  window.__exitViewAsPreview = () => {
    store.clearViewAsPreview?.();
    const backTab = getDefaultPageForUser(store.currentUser) || 'dashboard';
    switchTab(backTab, {}, true);
    const sidebarContainer = document.getElementById('sidebar-container');
    if (sidebarContainer) {
      renderSidebar(sidebarContainer, backTab, switchTab, store, isSidebarCollapsed, () => {
        isViewingHub = true;
        renderShell(true);
      });
    }
  };
}

function renderMobileBottomNav() {
  const nav = document.getElementById('mobile-bottom-nav');
  if (!nav || !store.currentUser) return;
  const pMode = store.viewAsPreview?.mode || '';
  const isStu = pMode === 'student' || (!pMode && Boolean(store.isStudent && store.isStudent()));
  const isCoa = pMode === 'coach' || (!pMode && Boolean(store.isCoach && store.isCoach()));
  const isGuest = !pMode && !isStu && !isCoa && Boolean(store.isGuest && store.isGuest());
  const isBrAdm = !pMode && !isStu && !isCoa && !isGuest && Boolean(store.isBranchAdmin && store.isBranchAdmin());
  nav.classList.toggle('is-instagram-portal', Boolean(isStu || isCoa || isBrAdm));
  document.body.classList.toggle('ncu-portal-ice-mode', Boolean(isStu || isCoa || isBrAdm));

  const cleanMyEmail = String(store.currentUser?.email || '').toLowerCase().trim();
  const unreadReplies = (store.feedbackMessages || []).filter(fb => fb && (
    (isStu || isCoa)
      ? (fb.unreadByUser && (!cleanMyEmail || String(fb.authorEmail || '').toLowerCase().trim() === cleanMyEmail))
      : (fb.unreadByAdmin || fb.status === 'New')
  )).length;

  const palaceTab = { id: 'palace_3d', label: '3D Palace', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/></svg>' };
  const coachesTab = { id: 'ncu_coaches', label: 'Coaches', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="6.5" r="3"/><path d="M3 20v-1.5a4.8 4.8 0 0 1 9.6 0V20"/><g class="ncu-coach-hi-arm"><path d="M12.4 14.6c2.1-.6 3.7-2.4 4.7-6.1"/><path d="M15.9 7.6c.8-1.4 2.2-1.6 2.6-.4.3 1-.4 2.4-1.5 3.1"/></g><path class="ncu-coach-hi-wave" d="M20.2 5.4c.9 1.1 1.1 2.6.5 3.9"/></svg>' };
  const shopTab = { id: 'ncu_shopping', label: 'Shop', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' };
  const chatTab = { id: 'feedback_chat', label: 'Chat', badge: unreadReplies, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' };
  const tournamentsTab = { id: 'tournaments', label: 'Events', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>' };

  const tabs = isGuest
    ? [
        { id: 'public_explore', label: 'Explore', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>' },
        { id: 'ncu_history', label: 'History', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="9"/></svg>' },
        shopTab
      ]
    : isStu
    ? [
        { id: 'student_portal', label: 'Profile', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' },
        { id: 'ncu_achievements', label: 'Achievement', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7"/><path d="M9 11h5"/></svg>' },
        palaceTab,
        coachesTab,
        shopTab
      ]
    : isCoa
      ? [
          { id: 'coach_portal', label: 'Profile', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' },
          palaceTab,
          coachesTab,
          shopTab,
          chatTab
        ]
      : isBrAdm
        ? [
            { id: 'coach_portal',     label: 'Profile',  svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' },
            { id: 'branches_coaches', label: 'Branch',   svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>' },
            palaceTab,
            coachesTab,
            chatTab
          ]
        : [
            { id: 'dashboard',        label: 'Home',     svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>' },
            ...(store?.isSuperAdmin?.() && !store?.isBranchAdmin?.() ? [{ id: 'my_coach_view', label: 'My Profile', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' }] : []),
            { id: 'customers',        label: 'Students', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' },
            chatTab,
            { id: '__menu',           label: 'Menu',     svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>' }
          ];
  const visibleTabs = tabs.filter(t => t.id.startsWith('__') || store.viewAsPreview || !store.hasPermission || store.hasPermission(t.id));
  nav.innerHTML = visibleTabs.map(t => `
    <button class="mobile-nav-item${activeTab === t.id ? ' active' : ''}" data-tab="${t.id}" aria-label="${t.label}" style="position:relative;">
      ${t.svg}
      ${t.badge > 0 ? `<span class="mobile-nav-badge">${t.badge}</span>` : ''}
      <span>${t.label}</span>
    </button>
  `).join('');
  nav.querySelectorAll('.mobile-nav-item').forEach(btn => {
    btn.onclick = () => {
      const target = btn.dataset.tab;
      if (target === '__alerts') {
        const bell = document.getElementById('header-alerts-btn');
        if (bell) bell.click();
        return;
      }
      if (target === '__menu') {
        toggleSidebar();
        return;
      }
      switchTab(target);
    };
  });
}

function toggleSidebar() {
  const isMobile = window.innerWidth <= 768;
  const sidebar = document.getElementById('app-erp-sidebar');
  const overlay = document.getElementById('mobile-sidebar-overlay');

  if (isMobile) {
    // Mobile: toggle slide-over drawer
    const isOpen = sidebar && sidebar.classList.contains('mobile-open');
    if (sidebar) {
      sidebar.classList.remove('collapsed');
      sidebar.classList.toggle('mobile-open', !isOpen);
    }
    if (overlay) {
      overlay.classList.toggle('visible', !isOpen);
      overlay.style.pointerEvents = isOpen ? 'none' : 'auto';
    }
  } else {
    // Desktop: collapse/expand
    isSidebarCollapsed = !isSidebarCollapsed;
    try {
      localStorage.setItem('tts_sidebar_collapsed', String(isSidebarCollapsed));
    } catch (_) {}
    
    const sidebarContainer = document.getElementById('sidebar-container');
    if (sidebarContainer) {
      renderSidebar(
        sidebarContainer,
        activeTab,
        switchTab,
        store,
        isSidebarCollapsed,
        () => {
          isViewingHub = true;
          renderShell(true);
        }
      );
    }
    // Update main-wrapper width
    const mainWrapper = document.querySelector('.erp-main-wrapper');
    if (mainWrapper) {
      mainWrapper.style.maxWidth = isSidebarCollapsed
        ? `calc(100% - var(--sidebar-collapsed-width))`
        : `calc(100% - var(--sidebar-width))`;
    }
  }
}

if (typeof window !== 'undefined') {
  window.ttsToggleSidebar = toggleSidebar;
}

function closeMobileSidebar() {
  const sidebar = document.getElementById('app-erp-sidebar');
  const overlay = document.getElementById('mobile-sidebar-overlay');
  if (sidebar) sidebar.classList.remove('mobile-open');
  if (overlay) { overlay.classList.remove('visible'); overlay.style.pointerEvents = 'none'; }
}

function renderActiveView() {
  if (typeof window !== 'undefined') {
    window.__navigateToTab = switchTab;
    window.__ncuActiveTab = activeTab;
  }
  const viewportContainer = document.getElementById('viewport-container');
  if (!viewportContainer) return;

  _lastViewDataSig = computeViewDataSig();
  const renderSeq = ++_activeRenderSeq;

  if (activeTab !== 'dashboard') {
    unmountDashboard3D();
  }

  if (store.currentUser && store.hasPermission && !store.hasPermission(activeTab) && !store.viewAsPreview) {
    activeTab = getDefaultPageForUser(store.currentUser);
    syncHashAndStorage(activeTab, false);
  }

  // Track every page seen in real-time telemetry (Students, Coaches & Staff)
  if (store.currentUser && typeof store.trackActivity === 'function') {
    const label = PAGE_LABELS[activeTab] || activeTab;
    store.trackActivity('page_view', {
      pageId: activeTab,
      pageLabel: label,
      detail: store.viewAsPreview ? `Admin preview (${store.viewAsPreview.name || store.viewAsPreview.mode})` : `Opened ${label}`
    });
  }

  const runViewMod = (key, fn) => {
    const showViewErrorCard = (err) => {
      const msg = String(err?.message || err || '');
      const isChunkErr = /dynamically imported module|Failed to fetch|Loading chunk|Importing a module script failed/i.test(msg);
      if (isChunkErr && typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
        const reloadKey = `ncu_chunk_reload_${key}`;
        if (!sessionStorage.getItem(reloadKey)) {
          sessionStorage.setItem(reloadKey, '1');
          window.location.reload();
          return;
        }
      }
      viewportContainer.innerHTML = `
        <div style="padding:2rem;font-family:Inter,sans-serif;">
          <div style="background:var(--ds-surface,#fff);border:1px solid var(--ds-border,#cbd5e1);border-radius:14px;padding:1.5rem;max-width:520px;margin:2rem auto;text-align:center;">
            <h3 style="margin:0 0 6px;color:var(--ds-text,#0f172a);">New App Version Available</h3>
            <p style="font-size:13px;color:var(--ds-text-muted,#475569);margin:0 0 14px;">${isChunkErr ? 'A newer deployment was pushed while this tab was open. Reload to load the latest module.' : (msg || 'Unable to load this view.')}</p>
            <button type="button" onclick="window.location.reload()" style="padding:8px 18px;background:#2563eb;color:#ffffff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">Reload Page</button>
          </div>
        </div>
      `;
    };

    if (_viewCache.has(key)) {
      viewportContainer.innerHTML = '';
      try {
        fn(_viewCache.get(key));
        finalizeView();
      } catch (err) {
        console.error(`[Router] Render failure (${key}):`, err);
        showViewErrorCard(err);
      }
      return;
    }
    viewportContainer.innerHTML = `
      <div style="max-width:1360px;margin:0 auto;padding:16px;display:flex;flex-direction:column;gap:16px;" aria-busy="true" aria-label="Loading view">
        <div class="ui-skeleton" style="height:44px;width:260px;border-radius:14px;"></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;">
          <div class="ui-skeleton" style="height:180px;border-radius:24px;"></div>
          <div class="ui-skeleton" style="height:180px;border-radius:24px;"></div>
        </div>
        <div class="ui-skeleton" style="height:240px;border-radius:24px;"></div>
      </div>
    `;
    getViewMod(key).then((mod) => {
      if (renderSeq !== _activeRenderSeq || !viewportContainer.isConnected || !mod) return;
      try {
        fn(mod);
        finalizeView();
      } catch (err) {
        console.error(`[Router] Render failure (${key}):`, err);
        showViewErrorCard(err);
      }
    }).catch((err) => {
      console.error(`[Router] Load failure (${key}):`, err);
      showViewErrorCard(err);
    });
  };

  const finalizeView = () => {
    try {
      applyCreatorsBrandAndPageStyle(store, activeTab);
    } catch (e) {
      console.warn('[CreatorsEngine] Apply style notice:', e);
    }

    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      try {
        const actionBar = viewportContainer.querySelector('.ds-page-actions, .erp-viewport > div:not(.tts-dash-scope):not(.tts-settings-scope) > div:first-child > div:last-child');
        if (actionBar && !actionBar.querySelector('.pk-mobile-more-wrap')) {
          const btns = Array.from(actionBar.querySelectorAll(':scope > button, :scope > a'));
          if (btns.length >= 3) {
            const primaryBtn = btns.find(b => /primary|complete/i.test(b.className || b.id || '')) || btns[btns.length - 1];
            const extraBtns = btns.filter(b => b !== primaryBtn);
            const wrap = document.createElement('div');
            wrap.className = 'pk-mobile-more-wrap';
            wrap.style.cssText = 'position:relative;display:inline-flex;align-items:center;';
            const toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.className = 'ds-btn ds-btn-secondary ds-btn-sm';
            toggle.textContent = 'Actions ▾';
            const menu = document.createElement('div');
            menu.className = 'pk-mobile-more-menu';
            menu.style.cssText = 'display:none;position:fixed;top:96px;right:10px;z-index:1100;background:var(--ds-surface,#fff);border:1px solid var(--ds-border,#cbd5e1);border-radius:10px;box-shadow:0 12px 28px rgba(0,0,0,0.22);padding:6px;min-width:170px;flex-direction:column;gap:4px;';
            extraBtns.forEach(b => {
              b.style.width = '100%';
              b.style.justifyContent = 'flex-start';
              menu.appendChild(b);
            });
            toggle.onclick = (ev) => {
              ev.stopPropagation();
              menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
            };
            document.addEventListener('click', () => { menu.style.display = 'none'; }, { once: false });
            wrap.appendChild(toggle);
            wrap.appendChild(menu);
            actionBar.appendChild(wrap);
          }
        }
      } catch (_) {}
    }
  };

  switch (activeTab) {
    case 'palace_3d':
      runViewMod('palace_3d', m => m.renderPalace3DView(viewportContainer, store, switchTab));
      break;

    case 'public_explore':
      runViewMod('public_explore', m => m.renderPublicExploreView(viewportContainer, store, { isPublicStandalone: false }));
      break;

    case 'ncu_history':
      runViewMod('ncu_history', m => m.renderNcuHistoryView(viewportContainer, store));
      break;

    case 'certificates_studio':
      runViewMod('certificates_studio', m => m.renderCertificateStudioView(viewportContainer, store));
      break;

    case 'tickets_studio':
      runViewMod('tickets_studio', m => m.renderGoldenTicketsStudioView(viewportContainer, store, switchTab));
      break;

    case 'notifications':
      runViewMod('notifications', m => m.renderNotificationsAdminView(viewportContainer, store));
      break;

    case 'student_portal':
      runViewMod('student_portal', m => m.renderStudentPortalView(viewportContainer, store));
      break;

    case 'ncu_achievements':
      runViewMod('ncu_achievements', m => m.renderStudentAchievementsView(viewportContainer, store));
      break;

    case 'coach_portal':
      runViewMod('coach_portal', m => m.renderCoachPortalView(viewportContainer, store, switchTab));
      break;

    case 'ncu_coaches':
      runViewMod('ncu_coaches', m => m.renderNcuCoachesView(viewportContainer, store));
      break;

    case 'ncu_shopping':
      runViewMod('ncu_shopping', m => m.renderNcuShoppingView(viewportContainer, store));
      break;

    case 'feedback_chat':
      runViewMod('feedback_chat', m => m.renderFeedbackChatView(viewportContainer, store));
      break;

    case 'dashboard':
      runViewMod('dashboard', m => {
        try {
          m.renderDashboard(viewportContainer, store, switchTab);
        } catch (err) {
          console.error('[Dashboard] Render failure:', err);
          viewportContainer.innerHTML = `
            <div style="padding: 2rem; color: #0f172a; font-family: Inter, sans-serif;">
              <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 1.5rem; max-width: 600px; margin: 2rem auto;">
                <h3 style="color: #991b1b; margin-top: 0;">Dashboard Loading Notice</h3>
                <p style="color: #7f1d1d; font-size: 13px;">${err.message || 'An error occurred while loading dashboard modules.'}</p>
                <button onclick="window.switchTab('dashboard')" style="padding: 8px 16px; background: #2563eb; color: #ffffff; border: none; border-radius: 8px; font-weight: 700; cursor: pointer;">
                  Reload Dashboard
                </button>
              </div>
            </div>
          `;
        }
      });
      break;

    case 'shop_pos':
      runViewMod('shop_pos', m => m.renderShopSales(viewportContainer, store));
      break;

    case 'branches_coaches':
      runViewMod('branches_coaches', m => m.renderBranchesCoachesView(viewportContainer, tabOptions || {}));
      break;

    case 'coaches_hub':
      runViewMod('coaches_hub', m => m.renderCoachesManagementView(viewportContainer, store, switchTab));
      break;

    case 'senior_players':
      runViewMod('senior_players', m => m.renderEliteProfilesView(viewportContainer, store, { category: 'senior', switchTab }));
      break;

    case 'ncu_teachers':
      runViewMod('ncu_teachers', m => m.renderEliteProfilesView(viewportContainer, store, { category: 'teacher', switchTab }));
      break;

    case 'salary_calculator':
      runViewMod('salary_calculator', m => m.renderSalaryCalculatorView(viewportContainer, store));
      break;

    case 'ncu_funds':
      runViewMod('ncu_funds', m => m.renderNcuFundsView(viewportContainer, store, switchTab));
      break;

    case 'my_coach_view':
      runViewMod('my_coach_view', m => m.renderAdminCoachMobileView(viewportContainer, store));
      break;

    case 'tournaments':
      runViewMod('tournaments', m => m.renderTournamentsView(viewportContainer, tabOptions || {}));
      break;

    case 'tournament_hosting': {
      const realRole = String(store.currentUser?.role || '').toLowerCase().trim();
      const realEmail = String(store.currentUser?.email || '').toLowerCase().trim();
      const isTourSuperAdmin = Boolean(realRole === 'admin' && realEmail === 'hasenalbanna123@gmail.com');
      const canCreateTour = Boolean(['admin', 'manager', 'branch_admin'].includes(realRole) && !store.isViewer?.());
      runViewMod('tournament_hosting', m => m.renderTournamentHostingView(viewportContainer, {
        isAdmin: Boolean(store.isAdmin?.() && !store.isBranchAdmin?.()),
        isSuperAdmin: isTourSuperAdmin,
        canCreate: canCreateTour,
        currentUser: store.currentUser || null,
        getStudents: () => {
          const brMap = new Map((store.branches || []).map(b => [String(b?.id || ''), String(b?.name || '')]));
          const byId = new Map();
          const seenEmails = new Set();
          (store.customers || []).filter(s => s && !s.deleted).forEach(s => {
            const id = String(s.id || '');
            if (!id) return;
            const em = String(s.email || '').toLowerCase().trim();
            if (em) seenEmails.add(em);
            const isSenior = Boolean(s.isSeniorPlayer || /senior/i.test(String(s.roleTitle || s.tier || '')));
            const isTeacher = Boolean(s.isTeacher || /teacher/i.test(String(s.roleTitle || '')));
            const roles = ['student'];
            if (isSenior) roles.push('senior_player');
            if (isTeacher) roles.push('teacher');
            byId.set(id, {
              id,
              name: String(s.name || ''),
              memberType: isSenior ? 'Senior Player' : (isTeacher ? 'Teacher' : 'Student'),
              roles,
              email: em,
              phone: String(s.phone || s.whatsapp || ''),
              photoUrl: String(s.photoUrl || s.avatar || ''),
              studentNo: String(s.studentNo || ''),
              branchName: String(s.branchName || brMap.get(String(s.branchId || '')) || 'NCU'),
              gender: String(s.gender || ''),
              dob: String(s.dob || ''),
              fideId: String(s.fideId || ''),
              rating: Number(s.rating) || 1200,
              fideRating: Number(s.fideRating) || 0,
              classicalRating: Number(s.classicalRating) || 0
            });
          });
          (store.coaches || []).filter(c => c && !c.deleted).forEach(c => {
            const id = String(c.id || '');
            if (!id) return;
            const em = String(c.email || (Array.isArray(c.accessEmails) ? c.accessEmails[0] : '') || '').toLowerCase().trim();
            if (em) seenEmails.add(em);
            if (Array.isArray(c.accessEmails)) c.accessEmails.forEach(ae => { const s = String(ae || '').toLowerCase().trim(); if (s) seenEmails.add(s); });
            const postStr = String(c.post || c.roleTitle || '');
            const isTeacher = Boolean(c.isTeacher || /teacher/i.test(postStr));
            const isSenior = Boolean(c.isSeniorPlayer || /senior/i.test(postStr));
            const roles = ['coach'];
            if (isTeacher) roles.push('teacher');
            if (isSenior) roles.push('senior_player');
            const roleLabel = /ceo/i.test(postStr) ? 'CEO / Coach' : (isTeacher ? 'Teacher / Coach' : (isSenior ? 'Senior Coach' : 'Coach'));
            byId.set(id, {
              id,
              name: String(c.name || ''),
              memberType: roleLabel,
              roles,
              email: em,
              phone: String(c.phone || c.whatsapp || ''),
              photoUrl: String(c.photoUrl || c.avatar || ''),
              studentNo: String(c.post || c.fideTitle || 'Coach'),
              branchName: String(c.branchName || brMap.get(String(c.branchId || '')) || 'Nintavur Chess Union'),
              gender: String(c.gender || ''),
              dob: c.birthYear ? `${c.birthYear}-01-01` : '',
              fideId: String(c.fideId || ''),
              rating: Number(c.ncuRating ?? c.rating) || 1200,
              fideRating: Number(c.standardRating || c.fideRating) || 0,
              classicalRating: Number(c.standardRating || c.fideRating) || 0
            });
          });
          (store.users || []).filter(u => u && u.active !== false).forEach(u => {
            const id = String(u.id || '');
            const em = String(u.email || '').toLowerCase().trim();
            const r = String(u.role || '').toLowerCase().trim();
            if (!id || r === 'guest' || r === 'viewer' || byId.has(id) || (em && seenEmails.has(em))) return;
            if (em) seenEmails.add(em);
            const roleLabel = r === 'admin' ? 'CEO / Admin' : (r === 'coach' ? 'Coach' : r === 'student' ? 'Student' : r.toUpperCase());
            byId.set(id, {
              id,
              name: String(u.name || u.email || 'Member'),
              memberType: roleLabel,
              roles: [r === 'admin' ? 'staff' : (r || 'staff')],
              email: em,
              phone: '',
              photoUrl: '',
              studentNo: roleLabel,
              branchName: 'Nintavur Chess Union HQ',
              gender: '',
              dob: '',
              fideId: '',
              rating: 1200,
              fideRating: 0,
              classicalRating: 0
            });
          });
          return [...byId.values()];
        },
        onRatingUpdated: (res) => {
          if (res?.studentId && Number.isFinite(Number(res.rating))) {
            let changed = false;
            if (Array.isArray(store.customers)) {
              const stu = store.customers.find(x => x && String(x.id) === String(res.studentId));
              if (stu) {
                stu.rating = Number(res.rating);
                stu.updatedAt = res.updatedAt || new Date().toISOString();
                changed = true;
              }
            }
            if (Array.isArray(store.coaches)) {
              const coa = store.coaches.find(x => x && String(x.id) === String(res.studentId));
              if (coa) {
                coa.ncuRating = Number(res.rating);
                coa.updatedAt = res.updatedAt || new Date().toISOString();
                changed = true;
              }
            }
            if (changed) {
              store.persist?.(true, 'Tournament NCU Rating Update', false);
              store.notify?.();
            }
          }
        }
      }));
      break;
    }

    case 'add_purchase':
      runViewMod('add_purchase', m => m.renderAddPurchase(viewportContainer, store, () => switchTab('purchase_history')));
      break;

    case 'inventory':
      runViewMod('inventory', m => m.renderInventory(viewportContainer, store, tabOptions));
      break;

    case 'customers':
      window.__navigateToTab = switchTab;
      runViewMod('customers', m => m.renderCustomersView(viewportContainer, store, switchTab, tabOptions || {}));
      break;

    case 'quotations':
      runViewMod('quotations', m => m.renderQuotationsView(viewportContainer, store, switchTab));
      break;

    case 'suppliers':
      runViewMod('suppliers', m => m.renderSuppliersView(viewportContainer, store, switchTab));
      break;

    case 'payments':
      runViewMod('payments', m => m.renderPaymentHistoryView(viewportContainer, store, switchTab));
      break;

    case 'expenses':
      runViewMod('expenses', m => m.renderExpensesView(viewportContainer, store));
      break;

    case 'equipment_service_report':
      runViewMod('equipment_service_report', m => m.renderEquipmentServiceReportView(viewportContainer, store, switchTab));
      break;

    case 'analytics':
      runViewMod('analytics', m => m.renderAnalytics(viewportContainer, store));
      break;

    case 'purchase_history':
      runViewMod('purchase_history', m => m.renderSales(viewportContainer, store, switchTab));
      break;

    case 'reports':
    case 'market_planner':
      runViewMod('reports', m => m.renderTemplateEngine(viewportContainer, store));
      break;

    case 'settings':
      runViewMod('settings', m => m.renderSettings(viewportContainer, store));
      break;

    case 'activity_monitor':
      runViewMod('activity_monitor', m => m.renderActivityMonitorView(viewportContainer, store));
      break;

    case 'invoice_customizer_beta':
      runViewMod('invoice_customizer_beta', m => m.renderInvoiceCustomizerBeta(viewportContainer, store, switchTab));
      break;

    default:
      if (store.isStudent && store.isStudent()) {
        runViewMod('student_portal', m => m.renderStudentPortalView(viewportContainer, store));
      } else if (activeTab && typeof activeTab === 'string' && activeTab.startsWith('custom_page_')) {
        viewportContainer.innerHTML = '';
        renderCustomCreatedPage(viewportContainer, store, activeTab, switchTab);
        finalizeView();
      } else {
        runViewMod('dashboard', m => m.renderDashboard(viewportContainer, store, switchTab));
      }
  }
}

if (typeof window !== 'undefined') {
  window.__refreshSidebarAndCreators = () => {
    if (store.currentUser && store.hasPermission && !store.hasPermission(activeTab)) {
      const fallback = getDefaultPageForUser(store.currentUser);
      if (fallback && fallback !== activeTab) {
        activeTab = fallback;
        syncHashAndStorage(activeTab, false);
        renderActiveView();
      }
    }
    const sidebarContainer = document.getElementById('sidebar-container');
    if (sidebarContainer) {
      renderSidebar(
        sidebarContainer,
        activeTab,
        switchTab,
        store,
        isSidebarCollapsed,
        () => {
          isViewingHub = true;
          renderShell(true);
        }
      );
    }
    const headerContainer = document.getElementById('top-header-container');
    if (headerContainer) {
      updateTopHeader(headerContainer, store);
    }
    renderMobileBottomNav();
    try {
      applyCreatorsBrandAndPageStyle(store, activeTab);
    } catch (e) {}
  };
}

function renderShell(forceFullRebuild = false) {
  document.documentElement.setAttribute('data-system', store.activeSystem || 'solutions');
  applyTheme(getSavedThemePreference(), { persist: false });

  // If user requested the multi-system hub portal
  if (isViewingHub) {
    appRoot.innerHTML = '';
    getViewMod('portal_hub').then((hubMod) => {
      hubMod?.renderPortalHubView?.(appRoot, store, async (systemId) => {
        await store.switchSystem(systemId);
        isViewingHub = false;
        renderShell(true);
      });
    });
    return;
  }

  const liveParam = getLiveTournamentParamFromHash();
  if (liveParam?.isLive) {
    unmountDashboard3D();
    unmountPublicLiveTournament();
    _lastPortalLinkState = '';
    const isAdminUser = ['admin', 'manager', 'branch_admin'].includes(String(store.currentUser?.role || '').toLowerCase());
    const iconExplore = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
    const iconBackApp = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>';
    const iconSignIn = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>';
    const knightToggleHtml = (id, isDark) => `
      <button type="button" id="${id}" class="tn-knight-switch${isDark ? ' is-dark' : ''}" role="switch" aria-checked="${isDark}" title="${isDark ? 'Switch to Light Mode (White Knight)' : 'Switch to Dark Mode (Black Knight)'}" aria-label="Toggle Light / Dark Theme">
        <span class="tn-ks-piece is-w" aria-hidden="true">♘</span>
        <span class="tn-ks-piece is-b" aria-hidden="true">♞</span>
        <span class="tn-ks-thumb" aria-hidden="true">${isDark ? '♞' : '♘'}</span>
      </button>`;
    const renderLiveStandalone = () => {
      const effectiveTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      appRoot.innerHTML = `
        <div class="tn-live-shell" style="position:relative;z-index:1;min-height:100vh;color:var(--text-primary);font-family:var(--font-sans);">
          <div style="width:100%;margin:0 auto;padding:10px 14px 0;display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;align-items:center;gap:6px;">
              <a href="#/public_explore" id="live-explore-btn" class="tn-icon-btn" title="NCU Explorer" aria-label="NCU Explorer">${iconExplore}</a>
              ${isAdminUser ? `<a href="#/${getDefaultPageForUser(store.currentUser)}" id="live-back-app" class="tn-icon-btn" title="Back to Admin App" aria-label="Back to Admin App">${iconBackApp}</a>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              ${knightToggleHtml('live-theme-btn', effectiveTheme === 'dark')}
              ${!store.currentUser ? `<a href="#/dashboard" id="live-signin-btn" class="tn-icon-btn is-primary" title="Member Sign-In" aria-label="Member Sign-In">${iconSignIn}</a>` : ''}
            </div>
          </div>
          <div id="ncu-live-host"></div>
        </div>
      `;
      const themeBtn = appRoot.querySelector('#live-theme-btn');
      themeBtn?.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(cur, { persist: true });
        const dark = cur === 'dark';
        themeBtn.classList.toggle('is-dark', dark);
        themeBtn.setAttribute('aria-checked', String(dark));
        themeBtn.title = dark ? 'Switch to Light Mode (White Knight)' : 'Switch to Dark Mode (Black Knight)';
        const th = themeBtn.querySelector('.tn-ks-thumb');
        if (th) th.textContent = dark ? '♞' : '♘';
      });
      appRoot.querySelector('#live-signin-btn')?.addEventListener('click', (e) => {
        e.preventDefault();
        unmountPublicLiveTournament();
        window.location.hash = '#/dashboard';
        renderShell(true);
      });
      appRoot.querySelector('#live-back-app')?.addEventListener('click', () => {
        unmountPublicLiveTournament();
      });
      const host = appRoot.querySelector('#ncu-live-host');
      if (host) {
        getViewMod('public_live').then((m) => {
          if (!host.isConnected) return;
          _liveTournamentTeardown = m?.renderPublicLiveTournamentView?.(host, {
            tournamentId: liveParam.tournamentId,
            tab: liveParam.tab,
            view: liveParam.view,
            round: liveParam.round,
            playerId: liveParam.playerId,
            catFilter: liveParam.catFilter,
            genderFilter: liveParam.genderFilter,
            prizeTab: liveParam.prizeTab,
            hasSession: Boolean(store.currentUser),
            isStudent: Boolean(store.isStudent?.())
          }) || null;
        });
      }
    };
    renderLiveStandalone();
    return;
  }

  // Standalone Classic Tournament Player Passport (#/my-tournaments)
  // Accessible to external non-branch email users AND branch students/coaches/admins.
  if (isMyTournamentsHash() && store.currentUser) {
    unmountDashboard3D();
    unmountPublicLiveTournament();
    _lastPortalLinkState = '';
    const isAdminUser = ['admin', 'manager', 'branch_admin'].includes(String(store.currentUser?.role || '').toLowerCase());
    const effectiveTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const isDk = effectiveTheme === 'dark';
    appRoot.innerHTML = `
      <div style="position:relative;z-index:1;min-height:100vh;background:var(--canvas);color:var(--text-primary);font-family:var(--font-sans);">
        <div style="max-width:1180px;margin:0 auto;padding:10px 14px 0;display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:6px;">
            <a href="#/live" class="tn-icon-btn" title="Live Tournaments" aria-label="Live Tournaments"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg></a>
            <a href="#/public_explore" class="tn-icon-btn" title="NCU Explorer" aria-label="NCU Explorer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg></a>
            ${isAdminUser ? `<a href="#/${getDefaultPageForUser(store.currentUser)}" id="my-trn-back-app" class="tn-icon-btn" title="Back to Admin App" aria-label="Back to Admin App"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg></a>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" id="my-trn-theme-btn" class="tn-knight-switch${isDk ? ' is-dark' : ''}" role="switch" aria-checked="${isDk}" title="${isDk ? 'Switch to Light Mode (White Knight)' : 'Switch to Dark Mode (Black Knight)'}" aria-label="Toggle Light / Dark Theme">
              <span class="tn-ks-piece is-w" aria-hidden="true">♘</span>
              <span class="tn-ks-piece is-b" aria-hidden="true">♞</span>
              <span class="tn-ks-thumb" aria-hidden="true">${isDk ? '♞' : '♘'}</span>
            </button>
            <button type="button" id="my-trn-logout-btn" class="tn-icon-btn" title="Sign Out" aria-label="Sign Out"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></button>
          </div>
        </div>
        <div id="ncu-my-trn-host"></div>
      </div>
    `;
    const tBtn = appRoot.querySelector('#my-trn-theme-btn');
    tBtn?.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(cur, { persist: true });
      const dark = cur === 'dark';
      tBtn.classList.toggle('is-dark', dark);
      tBtn.setAttribute('aria-checked', String(dark));
      tBtn.title = dark ? 'Switch to Light Mode (White Knight)' : 'Switch to Dark Mode (Black Knight)';
      const th = tBtn.querySelector('.tn-ks-thumb');
      if (th) th.textContent = dark ? '♞' : '♘';
    });
    appRoot.querySelector('#my-trn-logout-btn')?.addEventListener('click', () => {
      unmountPublicLiveTournament();
      store.logoutUser?.('Signed out from player passport');
    });
    const host = appRoot.querySelector('#ncu-my-trn-host');
    if (host) {
      getViewMod('my_tournaments').then((m) => {
        if (!host.isConnected) return;
        _liveTournamentTeardown = m?.renderMyTournamentProfileView?.(host, {}) || null;
      });
    }
    return;
  }

  // Public Standalone Pages (accessible to EVERYONE worldwide without logging in at #/explore or #/ncu_history)
  if (!store.currentUser) {
    const reqHashTab = getTabFromHash();
    if (reqHashTab === 'public_explore') {
      _lastPortalLinkState = '';
      appRoot.innerHTML = '';
      getViewMod('public_explore').then((m) => {
        m?.renderPublicExploreView?.(appRoot, store, {
          isPublicStandalone: true,
          onBackToLogin: () => {
            window.location.hash = '#/dashboard';
            renderShell(true);
          }
        });
      });
      return;
    }
    if (reqHashTab === 'ncu_history') {
      _lastPortalLinkState = '';
      appRoot.innerHTML = '';
      getViewMod('ncu_history').then((m) => {
        m?.renderNcuHistoryView?.(appRoot, store, {
          isPublicStandalone: true,
          onBackToLogin: () => {
            window.location.hash = '#/dashboard';
            renderShell(true);
          }
        });
      });
      return;
    }
    _lastPortalLinkState = '';
    appRoot.innerHTML = '';
    renderLoginView(appRoot, store, () => {
      _preloadStarted = false;
      renderShell(true);
      scheduleBackgroundPreload(store);
    });
    return;
  }

  // Strict Profile-Link Gate: unlinked Student / Coach accounts cannot enter workspace, Shop, or Chat
  const portalLinkState = store.getPortalLinkState?.() || 'none';
  _lastPortalLinkState = portalLinkState;
  if (portalLinkState === 'verifying' || portalLinkState === 'unlinked') {
    unmountDashboard3D();
    renderUnlinkedPortalLockView(appRoot, store, portalLinkState);
    return;
  }

  // Install Capture-Phase Read-Only Viewer Guard once
  if (typeof window !== 'undefined' && !window.__pkcaViewerGuardInstalled) {
    window.__pkcaViewerGuardInstalled = true;
    const blockIfReadOnly = (e) => {
      const isPortalSelfUser = (store.isStudent && store.isStudent()) || (store.isCoach && store.isCoach());
      const isGuestUser = Boolean(store.isGuest && store.isGuest());
      const isReadOnlyRole = (store.isViewer && store.isViewer()) || isPortalSelfUser || isGuestUser;
      if (!isReadOnlyRole) return;
      const t = e.target;
      if (!t || !t.closest) return;
      if (e.type === 'submit') {
        if (t.closest('.erp-login-overlay') || t.closest('#sp-pwd-form') || t.closest('#ncu-pe-form') || t.closest('#ncreq-form') || t.closest('#fb-compose-form') || t.closest('#fb-reply-form') || (isPortalSelfUser && (t.closest('#bk-form') || t.closest('#ncuf-form')))) return;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      // Always allow student & coach self-service profile editing, photo upload & crop modal, name requests, bank setup, NCU Fund donations, proof viewer, FIDE Coach Profile modal, notifications/install popups, NCU Shopping, Feedback & Chat, and 3D Royal Palace navigation
      if (isPortalSelfUser && (t.closest('#ncu-self-edit-modal') || t.closest('#ncu-photo-crop-modal') || t.closest('#ncu-name-req-modal') || t.closest('#ncu-bank-acct-modal') || t.closest('#ncu-fund-donate-modal') || t.closest('#ncu-proof-lightbox') || t.closest('#ncu-golden-ticket-popup') || t.closest('#ncu-coach-public-modal') || t.closest('#ncu-coach-portfolio-modal') || t.closest('#ncu-rating-info-modal') || t.closest('#ncu-notif-glass-popup') || t.closest('#ncu-install-popup') || t.closest('#ncu-install-guide-modal') || t.closest('#header-alerts-dropdown') || t.closest('#header-user-dropdown') || t.closest('#ncu-shop-detail-modal') || t.closest('.ncu-shop-root') || t.closest('.ncu-fb-root') || t.closest('.c3'))) {
        return;
      }
      const btn = t.closest('button, label');
      if (!btn) return;
      const id = btn.id || '';
      const cls = btn.className || '';
      const txt = (btn.textContent || '').trim().toLowerCase();
      const isSelfServiceBtn = ['sp-edit-profile-btn', 'sp-ncu-rating-btn', 'sp-open-rating-guide-btn', 'sp-hero-photo-btn', 'sp-direct-photo-btn', 'sp-direct-photo-input', 'sp-card-edit-btn', 'sp-tab-edit-btn', 'sp-req-name-btn', 'sp-card-namereq-btn', 'sp-change-pwd-btn', 'sp-export-pdf-btn', 'cp-add-exp-btn', 'cp-fide-portfolio-btn', 'cp-edit-profile-btn', 'cp-hero-photo-btn', 'cp-jump-students-btn', 'cp-card-edit-btn', 'cp-req-name-btn', 'cp-card-namereq-btn', 'cp-change-pwd-btn', 'cp-bank-setup-btn', 'cp-export-pdf-btn', 'ncu-fp-export-pdf-btn', 'ncu-vault-donate-btn', 'ncu-vault-open-tab-btn', 'ncuf-page-donate-btn', 'ncu-gt-download-btn', 'ncu-gt-shop-btn', 'ncu-gt-close-btn', 'ncu-gt-next-btn', 'user-menu-install-btn', 'ncu-install-now-btn'].includes(id);
      if (isSelfServiceBtn && isPortalSelfUser) return;
      const isWriteAction =
        /save|delete|remove|pay|mark|create|add|edit|reset|restore|clear|sync|push|import/i.test(id) ||
        /del-btn|fee-toggle|lifecycle-btn|pay-coach|save-btn|submit/i.test(cls) ||
        (/^(save|delete|pay|mark|create|add|clear|restore)/.test(txt) && !txt.includes('search') && !txt.includes('view'));
      if (isWriteAction && !btn.closest('.erp-login-overlay') && !btn.closest('#header-user-dropdown') && !btn.closest('#sp-pwd-modal') && id !== 'sp-change-pwd-btn') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener('submit', blockIfReadOnly, true);
    document.addEventListener('click', blockIfReadOnly, true);
  }

  // Ensure user has permission for active tab
  const isPreviewPortalTab = Boolean(
    (store.viewAsPreview?.mode === 'student' && ['student_portal', 'palace_3d', 'ncu_history', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'].includes(activeTab)) ||
    (store.viewAsPreview?.mode === 'coach' && ['coach_portal', 'ncu_funds', 'palace_3d', 'ncu_history', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'].includes(activeTab))
  );
  if (!isPreviewPortalTab && store.hasPermission && !store.hasPermission(activeTab)) {
    activeTab = getDefaultPageForUser(store.currentUser);
    syncHashAndStorage(activeTab, false);
  } else {
    syncHashAndStorage(activeTab, false);
  }
  syncPortalLiquidClass(activeTab);

  const existingShell = appRoot.querySelector('.erp-shell');
  if (existingShell && !forceFullRebuild) {
    updateSidebarActiveTab(activeTab);
    updateSidebarBadge(store);
    const headerContainer = document.getElementById('top-header-container');
    if (headerContainer) {
      renderTopHeader(headerContainer, toggleSidebar, (q) => {}, store, () => renderShell(true));
    }
    syncAnthemDynamicIsland(store);
    renderActiveView();
    return;
  }

  appRoot.innerHTML = `
    <div class="erp-shell">
      <div id="mobile-sidebar-overlay" class="sidebar-mobile-overlay" style="pointer-events:none;"></div>
      <div id="sidebar-container"></div>
      <div class="erp-main-wrapper">
        <div id="top-header-container"></div>
        <main id="viewport-container" class="erp-viewport"></main>
      </div>
      <nav id="mobile-bottom-nav" class="mobile-bottom-nav"></nav>
      <div id="print-container"></div>
    </div>
  `;

  // Wire overlay click to close sidebar
  const overlay = document.getElementById('mobile-sidebar-overlay');
  if (overlay) overlay.onclick = closeMobileSidebar;

  const sidebarContainer = document.getElementById('sidebar-container');
  const headerContainer = document.getElementById('top-header-container');

  // Render Sidebar with Hub trigger
  renderSidebar(
    sidebarContainer,
    activeTab,
    switchTab,
    store,
    isSidebarCollapsed,
    () => {
      isViewingHub = true;
      renderShell(true);
    }
  );

  // Render Top Header
  renderTopHeader(
    headerContainer,
    toggleSidebar,
    (searchQuery) => {},
    store,
    () => renderShell(true)
  );
  syncAnthemDynamicIsland(store);

  // Render Active Viewport View
  renderActiveView();

  // Populate mobile bottom nav
  renderMobileBottomNav();

  // Centered glassmorphism login notice popup + Golden Ticket popup (Students & Coaches) + PWA Install Banner
  maybeShowLoginNotificationPopup(store);
  maybeShowLoginGoldenTicketPopup(store, switchTab);
  initInstallPromptListener();
  setTimeout(() => maybeShowInstallPopupBanner(), 2500);
}

// Boot application
initInstallPromptListener();
initApp();
