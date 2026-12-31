// ==========================================================================
// TECH TRIBE SOLUTIONS - REACTIVE DATA STORE (FIREBASE-ONLY PERSISTENCE)
// ==========================================================================
// ALL local databases (IndexedDB, localStorage) have been REMOVED.
// Firebase Firestore is the SINGLE SOURCE OF TRUTH for all data.
// Real-time sync ensures all browsers/devices see the same data instantly.
// ==========================================================================
import { dbEngine } from './databaseEngine.js';
import { safeLocalStorageSet, evictQuotaBuffer } from '../utils/storageGuard.js';
import { formatReceiptNumber } from '../utils/helpers.js';
import { initFirebase, syncToFirestore, fetchFromFirestore, subscribeToFirestore, subscribeFastCollections, publishLive, subscribeLive, syncPresenceToFirestore, subscribePresence, getFirebaseStatus, logoutFirebaseAuth } from './firebaseService.js';
import { clearCloudflareToken, cloudflareChangePassword, cloudflareDeleteUser, cloudflareListUsers, cloudflareUpsertUser, cloudflareSaveOwnProfile, cloudflareSubmitNameRequest, cloudflareSubmitNcuDonation, cloudflareFetchFeedback, cloudflareSubmitFeedback, cloudflareReplyFeedback, cloudflareTrackActivity, cloudflarePushBatch, getCloudflareConfig, isCloudflareConfigured } from './cloudflareService.js';
import {
  signSessionUser,
  verifySessionUser,
  validatePasswordStrength,
  hashPasswordPbkdf2,
  verifyPasswordPbkdf2,
  checkLoginLockout,
  recordLoginFailure,
  clearLoginFailures,
  broadcastForceLogout
} from '../utils/securityGuard.js';
import { canAccessPage, canPerformAction, isAdminRole, isBranchAdminRole, isCoachRole, isStudentRole, isGuestRole, getAllowedBranchIds, getRolePreset } from '../utils/permissions.js';
import { getStudentMonthlyAttendanceData, getStudentEnrolledYM, getStudentBranchIds, getStudentBranchEnrollment, isStudentFreeForBranch } from '../utils/academyMetrics.js';
import { normalizeInternationalCountries } from '../utils/internationalFlags.js';
import { getCoachDailyRateForBranch, getPreviousMonthBranchRateConfig } from '../utils/coachPayrollEngine.js';
// Unique Tab Session ID & User Activity Tracker for Multi-Tab Presence Deduplication
const getTabSessionId = () => {
  if (typeof sessionStorage !== 'undefined') {
    try {
      let id = sessionStorage.getItem('tts_tab_session_id');
      if (!id) {
        id = 'sess_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
        sessionStorage.setItem('tts_tab_session_id', id);
      }
      return id;
    } catch (_) {}
  }
  return 'sess_' + Date.now();
};
const CURRENT_TAB_SESSION_ID = getTabSessionId();
let _lastLocalUserActivityTime = Date.now();
if (typeof window !== 'undefined') {
  const onActivity = () => { _lastLocalUserActivityTime = Date.now(); };
  ['pointerdown', 'keydown', 'mousemove', 'scroll', 'click', 'touchstart'].forEach(evt => {
    window.addEventListener(evt, onActivity, { passive: true });
  });
}

import { RESTORED_PRODUCTS, RESTORED_CUSTOMERS, RESTORED_ORDERS, RESTORED_QUOTATIONS, RESTORED_CATEGORIES, RESTORED_TEMPLATES, RESTORED_BRANCHES, RESTORED_COACHES, RESTORED_TOURNAMENTS, RESTORED_ATTENDANCE, RESTORED_CLASS_SCHEDULES } from './restoredDefaults.js';

function toArray(val, fallback = []) {
  if (val === null || val === undefined) return fallback;
  if (Array.isArray(val)) return val;
  if (typeof val === 'object') return Object.values(val);
  return fallback;
}

// ==========================================================================
// TOMBSTONES (permanent deletions across every device / tab / browser cache)
// A record is stored in settings.deletedIds as  "<prefix>:<id>" -> "D|ISO" (deleted) or "A|ISO" (alive/restored/saved).
// Records merge last-writer-wins, so a stale browser cache or another admin's old copy can never bring a deleted item back.
// ==========================================================================
const tombKey = (k) => String(k).replace(/[.#$\[\]\/]/g, '_');

function parseTomb(rec) {
  if (typeof rec !== 'string') return null;
  const i = rec.indexOf('|');
  if (i < 1) return null;
  const t = Date.parse(rec.slice(i + 1));
  return { state: rec.slice(0, i), t: isNaN(t) ? 0 : t };
}

function mergeTombstones(a, b) {
  const out = { ...(a && typeof a === 'object' ? a : {}) };
  const other = b && typeof b === 'object' ? b : {};
  Object.keys(other).forEach(k => {
    const cur = parseTomb(out[k]);
    const inc = parseTomb(other[k]);
    if (!inc) return;
    if (!cur || inc.t >= cur.t) out[k] = other[k];
  });
  // prune very old "alive" markers (deleted markers are kept for a year)
  const now = Date.now();
  Object.keys(out).forEach(k => {
    const r = parseTomb(out[k]);
    if (!r) { delete out[k]; return; }
    const age = now - r.t;
    if ((r.state === 'A' && age > 14 * 86400000) || (r.state === 'D' && age > 400 * 86400000)) delete out[k];
  });
  return out;
}

function isTombstoned(tombs, key, updatedAt) {
  const r = parseTomb((tombs || {})[tombKey(key)]);
  if (!r || r.state !== 'D') return false;
  const u = Date.parse(updatedAt) || 0;
  return u <= r.t;
}

// Union two id-keyed lists. Newest updatedAt wins; tombstoned ids are dropped; local-only (not yet synced) items are kept.
function mergeById(localArr, cloudArr, tombs, prefix, pick) {
  const local = toArray(localArr).filter(i => i && typeof i === 'object');
  const cloud = toArray(cloudArr).filter(i => i && typeof i === 'object');
  const resolve = pick || ((l, c) => {
    const lt = Date.parse(l.updatedAt) || 0;
    const ct = Date.parse(c.updatedAt) || 0;
    return lt > ct ? l : c;
  });
  const cloudById = new Map();
  cloud.forEach(c => { if (c.id !== undefined) cloudById.set(c.id, c); });
  const localById = new Map();
  local.forEach(l => { if (l.id !== undefined) localById.set(l.id, l); });
  const alive = (item) => item.id === undefined || !isTombstoned(tombs, `${prefix}:${item.id}`, item.updatedAt);

  const out = [];
  local.forEach(l => {
    if (l.id !== undefined && cloudById.has(l.id)) return;
    if (alive(l)) out.push(l);
  });
  cloud.forEach(c => {
    const l = c.id !== undefined ? localById.get(c.id) : null;
    const chosen = l ? resolve(l, c) : c;
    if (alive(chosen)) out.push(chosen);
  });
  return out;
}

const LEGACY_BLOCKED_EMAILS = new Set([
  'oshadhavl@gmail.com',
  'oshadhavl@itn.lk',
  'cashier@techtribe.lk',
  'admin@techtribe.lk',
  'staff@techtribe.lk',
  'guest@techtribe.lk',
  'techtribesolutionssrilanka@gmail.com',
  'techtribesolutions@gmail.com',
  'techtribesolutions1234@gmail.com',
  'techtribetours@gmail.com',
  'techtribeevents@gmail.com'
]);

function isLegacyBlockedEmail(email) {
  const clean = String(email || '').toLowerCase().trim();
  if (!clean) return false;
  return LEGACY_BLOCKED_EMAILS.has(clean) || clean.endsWith('@techtribe.lk');
}

export const ROOT_MASTER_ADMINS = [
  'admin@nintavurchess.lk'
];

const DEFAULT_SUPER_ADMINS = [
  'admin@nintavurchess.lk'
];

const DEFAULT_PRIMARY_ADMINS = [
  'admin@nintavurchess.lk'
];

const DEFAULT_USERS = [
  {
    id: 'user-admin',
    name: 'Nintavur Chess Admin',
    email: 'admin@nintavurchess.lk',
    passwordHash: 'pbkdf2$6ee39b6c90ff0c6fabfec7756980f530$38fe54d2c9efaa63c19da49f3e114daf5cc79b0461d105eb70bd3d0e8120e42b',
    role: 'admin',
    active: true,
    allow_google: true,
    allowedPages: ['dashboard', 'shop_pos', 'branches_coaches', 'tournaments', 'add_purchase', 'inventory', 'customers', 'payments', 'purchase_history', 'reports', 'market_planner', 'settings', 'invoice_customizer_beta'],
    avatar: 'NC',
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];


// NINTAVUR CHESS UNION Baseline Datasets
const DEFAULT_PRODUCTS = RESTORED_PRODUCTS;
const DEFAULT_CUSTOMERS = RESTORED_CUSTOMERS;
const DEFAULT_ORDERS = RESTORED_ORDERS;
const DEFAULT_CATEGORIES = RESTORED_CATEGORIES;
const DEFAULT_QUOTATIONS = RESTORED_QUOTATIONS;
const DEFAULT_PAYMENTS = [];
const DEFAULT_SUPPLIERS = [];
const DEFAULT_BRANCHES = RESTORED_BRANCHES;
const DEFAULT_COACHES = RESTORED_COACHES;
const DEFAULT_TOURNAMENTS = RESTORED_TOURNAMENTS;
const DEFAULT_ATTENDANCE = RESTORED_ATTENDANCE;

// Clean Default Configuration for NINTAVUR CHESS UNION
const DEFAULT_SETTINGS = {
  companyName: 'NINTAVUR CHESS UNION',
  regNo: '',
  tagline: '',
  address: '',
  branches: '',
  phone: '',
  email: '',
  website: '',
  currencySymbol: 'LKR',
  defaultTaxRate: 0,
  invoicePrefix: `INV-${new Date().getFullYear()}-`,
  nextInvoiceSeq: 1,
  invoiceDigits: 5,
  quotationPrefix: `QT-${new Date().getFullYear()}-`,
  nextQuotationSeq: 1,
  quotationDigits: 5,
  receiptDigits: 6,
  quotationTemplate: 'tpl-tech-tribe-official-final',
  termsList: [],
  bankAccountName: '',
  bankAccountNumber: '',
  bankName: '',
  signatoryTitle: 'Authorized Signatory',
  activeTemplateMode: 'exact_excel_design',
  invoiceCustomizer: {
    fontFamily: 'Arial, sans-serif',
    baseFontSize: '11px',
    titleFontSize: '19px',
    headerColor: '#0b1428',
    tableHeaderBg: '#0b1428',
    tableHeaderColor: '#ffffff',
    accentColor: '#1d68f0',
    logoWidth: 58,
    stampWidth: 85,
    signatureWidth: 95,
    tableDensity: 'compact', // compact | standard | relaxed
    paperPadding: 20,
    paperBorder: 'solid', // solid | double | borderless
    paperSize: 'a4_portrait', // 'a4_portrait' | 'a4_landscape' | 'a5_portrait' | 'a5_landscape' | 'letter_portrait' | 'letter_landscape' | 'pos_80mm'
    canvasElements: [], // Canva-style shapes, rectangles, lines, banners, custom images
    elementRegistry: {}, // Canva-style element default position overrides
    uploadsLibrary: [
      {
        id: 'upl-ncu-official-logo',
        name: 'Nintavur Chess Union Logo.png',
        url: '/assets/nintavur_chess_union_logo.png',
        uploadedAt: '2026-12-10T07:00:00.000Z',
        size: 97685
      }
    ],
    showLogo: true,
    showStamp: false,
    showSignature: false,
    showSerialNo: true,
    showTerms: true,
    showBankDetails: true,
    showWatermark: false,
    enableAiRobot: true,
    enable3DWarehouse: true,
    watermarkUrl: '/assets/nintavur_chess_union_logo.png',
    watermarkOpacity: 0.08,
    watermarkSize: 420,
    watermarkRotation: -20,
    logoOffsetX: 0,
    logoOffsetY: 0,
    titleOffsetX: 0,
    titleOffsetY: 0,
    companyInfoOffsetX: 0,
    companyInfoOffsetY: 0,
    customerBoxOffsetX: 0,
    customerBoxOffsetY: 0,
    tableOffsetX: 0,
    tableOffsetY: 0,
    totalsOffsetX: 0,
    totalsOffsetY: 0,
    balanceDisplayOffsetX: 0,
    balanceDisplayOffsetY: 0,
    termsOffsetX: 0,
    termsOffsetY: 0,
    termsTitleOffsetX: 0,
    termsTitleOffsetY: 0,
    termsBodyOffsetX: 0,
    termsBodyOffsetY: 0,
    bankOffsetX: 0,
    bankOffsetY: 0,
    docMetaOffsetX: 0,
    docMetaOffsetY: 0,
    regNoOffsetX: 0,
    regNoOffsetY: 0,
    signatoryTitleOffsetX: 0,
    signatoryTitleOffsetY: 0,
    issuedByOffsetX: 0,
    issuedByOffsetY: 0,
    footerMsgOffsetX: 0,
    footerMsgOffsetY: 0,
    stampOffsetX: 0,
    stampOffsetY: 0,
    signatureOffsetX: 0,
    signatureOffsetY: 0,
    footerOffsetX: 0,
    footerOffsetY: 0,
    footerImageUrl: '/assets/invoice_footer.png',
    showBrandLogos: true,
    freeDragMode: true,
    sectionsOrder: [
      'company_header',
      'customer_box',
      'items_table',
      'totals_section',
      'terms_section',
      'bank_signature_section'
    ],
    categoryTemplates: {
      'cat-cctv': {
        name: 'CCTV Security Systems',
        title: 'INVOICE',
        badgeColor: '#1d68f0',
        tableHeaderBg: '#0b1428',
        equipmentFieldLabel: 'CCTV Equipment / DVR Channels:',
        terms: [
          '2 Years Company Warranty for IP/HD Cameras and DVR/NVR units.',
          'Power adapters, physical surge damage, and cabling carry 6 months limited warranty.',
          'Warranty is void if safety stickers are peeled, burnt, or altered.',
          'Free remote mobile monitoring support configuration within first 30 days.'
        ]
      },
      'cat-laptops': {
        name: 'Laptops & Computers',
        title: 'INVOICE',
        badgeColor: '#4f46e5',
        tableHeaderBg: '#1e1b4b',
        equipmentFieldLabel: 'Laptop Specs / S/N & Charger:',
        terms: [
          '1 Year Comprehensive Hardware Motherboard and Display Warranty.',
          '06 Months warranty for Laptop Battery pack and Original Power Adapter.',
          'Software issues, virus infections, and OS corruptions are not covered under hardware warranty.',
          'Physical screen breakage, liquid spillages, or drop impact voids company warranty.'
        ]
      },
      'cat-machines': {
        name: 'Office Machines & Hardware',
        title: 'INVOICE',
        badgeColor: '#059669',
        tableHeaderBg: '#064e3b',
        equipmentFieldLabel: 'Machine Model / Meter Count & Contract:',
        terms: [
          '1 Year Comprehensive Company Warranty on Machine Mechanism and Sensors.',
          'Free 1st preventive maintenance servicing and sensor calibration within 6 months.',
          'Consumable components (toner, rollers, thermal printheads) subject to operational wear.',
          'Routine maintenance contracts available upon completion of warranty term.'
        ]
      },
      'cat-accessories': {
        name: 'Networking & Accessories',
        title: 'INVOICE',
        badgeColor: '#0284c7',
        tableHeaderBg: '#082f49',
        equipmentFieldLabel: 'Hardware / Peripheral Reference:',
        terms: [
          '6 Months to 1 Year replacement warranty against manufacturing defects.',
          'Burnt, physically broken, or moisture damaged components are strictly void.',
          'Original box and warranty receipt must be produced for warranty replacement.'
        ]
      }
    }
  },
  activeBetaTemplate: 'sample',
  betaInvoiceTemplates: {},
  customTemplates: RESTORED_TEMPLATES
};

export const SYSTEM_DEFAULTS = {
  solutions: {
    system: "NINTAVUR CHESS UNION ERP",
    name: "NINTAVUR CHESS UNION",
    badge: "ACADEMY & ENTERPRISE ERP",
    tagline: "",
    dbNamespace: "erp_data",
    themeColor: "#1d68f0",
    categories: DEFAULT_CATEGORIES,
    settings: DEFAULT_SETTINGS
  },
  tours: {
    system: "TOURS ERP",
    name: "TOURS & TRAVELS",
    badge: "TRAVEL & TOURS ERP",
    tagline: "",
    dbNamespace: "tours_erp_data",
    themeColor: "#059669",
    categories: [],
    settings: {
      ...DEFAULT_SETTINGS,
      companyName: 'NINTAVUR CHESS UNION',
      invoicePrefix: `TR-${new Date().getFullYear()}-`,
      quotationPrefix: `TR-QT-${new Date().getFullYear()}-`,
      signatoryTitle: 'Authorized Signatory'
    }
  },
  events: {
    system: "EVENTS ERP",
    name: "EVENTS & PRODUCTIONS",
    badge: "EVENTS & PRODUCTION ERP",
    tagline: "",
    dbNamespace: "events_erp_data",
    themeColor: "#7c3aed",
    categories: [],
    settings: {
      ...DEFAULT_SETTINGS,
      companyName: 'NINTAVUR CHESS UNION',
      invoicePrefix: `EV-${new Date().getFullYear()}-`,
      quotationPrefix: `EV-QT-${new Date().getFullYear()}-`,
      signatoryTitle: 'Authorized Signatory'
    }
  }
};

class Store {
  constructor() {
    this.listeners = [];
    this.recycleBin = [];
    this.undoStack = [];
    this.redoStack = [];
    this.isSaving = false;
    this.lastSavedAt = null;
    this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    this.isCloudSynced = false;
    this.profileLinked = null;
    this._stateHydrated = false;
    this._cloudBootstrapPromise = null;
    this._firebaseReady = false; // Guard: prevent Firebase writes until initial data is loaded
    this._ownSentTimestamps = new Set();
    this._lastQuoteReconcileAt = 0;
    this._lastLegacyDateRepairAt = 0;
    this.activeSystem = (typeof localStorage !== 'undefined' && localStorage.getItem('tt_active_system')) || 'solutions';
    this._unsubFirestore = null;
    this.superAdmins = DEFAULT_SUPER_ADMINS;
    this.primaryAdmins = DEFAULT_PRIMARY_ADMINS;
    this.users = DEFAULT_USERS;
    this.auditLogs = [];
    this.coachAttendanceLogs = [];
    try {
      const cachedPresences = (typeof localStorage !== 'undefined') ? (localStorage.getItem('tts_user_presences_v2') || localStorage.getItem('tts_user_presences')) : null;
      this.userPresences = cachedPresences ? JSON.parse(cachedPresences) : {};
    } catch (_) {
      this.userPresences = {};
    }
    this.posDraft = null;
    this.currentUser = this.loadCurrentUserSession();
    if (this.currentUser) {
      this.updateUserPresence(this.currentUser, 'ACTIVE');
    }

    // Periodic Heartbeat & Live Presence Tracking across all online devices
    if (typeof window !== 'undefined') {
      // Subscribe to real-time presence updates broadcast from other devices/browsers
      if (this._unsubPresence) {
        try { this._unsubPresence(); } catch (_) {}
      }
      this._unsubPresence = subscribePresence(this.getDbNamespace(), (cloudPresences) => {
        if (cloudPresences && typeof cloudPresences === 'object') {
          const merged = { ...(this.userPresences || {}) };
          Object.keys(cloudPresences).forEach(key => {
            const incoming = cloudPresences[key];
            if (!incoming || typeof incoming !== 'object') return;
            const existing = merged[key];
            if (!existing) {
              merged[key] = incoming;
            } else {
              merged[key] = {
                ...incoming,
                ...existing,
                sessions: {
                  ...(incoming.sessions || {}),
                  ...(existing.sessions || {})
                },
                lastHeartbeat: Math.max(Number(existing.lastHeartbeat || 0), Number(incoming.lastHeartbeat || 0)),
                lastActive: Math.max(Number(existing.lastActive || 0), Number(incoming.lastActive || 0))
              };
            }
          });
          this.userPresences = merged;
          this.notify();
        }
      });

      // Heartbeat every 20 seconds to keep live presence updated (suppressed when hardware offline)
      setInterval(() => {
        if (this.currentUser && this.isOnline && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          if (!document.hidden) {
            this.updateUserPresence(this.currentUser, 'ACTIVE');
            syncPresenceToFirestore(this.userPresences, this.getDbNamespace());
          }
        }
      }, 30000);

      // User activity listeners (mouse, keyboard, scroll, click, touch) to keep user accurately Online
      let lastActivityTouch = 0;
      const handleUserActivity = () => {
        const now = Date.now();
        if (now - lastActivityTouch < 15000) return; // Throttle to once every 15s
        lastActivityTouch = now;

        if (this.currentUser && this.isOnline) {
          this.updateUserPresence(this.currentUser, 'ACTIVE');
          syncPresenceToFirestore(this.userPresences, this.getDbNamespace());
        }
      };

      ['pointerdown', 'keydown', 'mousemove', 'scroll', 'click', 'touchstart'].forEach(evt => {
        window.addEventListener(evt, handleUserActivity, { passive: true });
      });

      // Window focus and tab visibility change: immediately touch and broadcast presence
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && this.currentUser && this.isOnline) {
          this.updateUserPresence(this.currentUser, 'ACTIVE');
          syncPresenceToFirestore(this.userPresences, this.getDbNamespace());
          this.notify();
        }
      });
      window.addEventListener('focus', () => {
        if (this.currentUser && this.isOnline) {
          this.updateUserPresence(this.currentUser, 'ACTIVE');
          syncPresenceToFirestore(this.userPresences, this.getDbNamespace());
          this.notify();
        }
      });
    }

    // Listen for online/offline events
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline = true;
        if (this.currentUser) this.updateUserPresence(this.currentUser, 'ACTIVE');
        this.syncCloud();
        this.notify();
      });
      window.addEventListener('offline', () => {
        this.isOnline = false;
        this.notify();
      });
    }

    if (this.currentUser) {
      this.loadState();
      this.initAsyncDatabases();
    } else {
      this._initMinimalLoggedOutState();
    }

    // Clear any legacy local storage keys on startup
    this.clearLegacyLocalStorage();
  }

  _initMinimalLoggedOutState() {
    const sysDefaults = SYSTEM_DEFAULTS[this.activeSystem] || SYSTEM_DEFAULTS.solutions;
    this.products = [];
    this.customers = [];
    this.orders = [];
    this.recycleBin = [];
    this.settings = { ...(sysDefaults.settings || DEFAULT_SETTINGS) };
    this.categories = [];
    this.quotations = [];
    this.payments = [];
    this.users = [...DEFAULT_USERS];
    this.superAdmins = [...DEFAULT_SUPER_ADMINS];
    this.primaryAdmins = [...DEFAULT_PRIMARY_ADMINS];
    this.suppliers = [];
    this.purchases = [];
    this.branches = [];
    this.coaches = [];
    this.tournaments = [];
    this.attendanceSessions = [];
    this.coachAttendanceLogs = [];
    this.coachPayments = [];
    this.ncuFundDonations = [];
    this.expenses = [];
    this.profileChangeRequests = [];
    this.feedbackMessages = [];
    this.notifications = [];
    this.goldenTickets = [];
    this.classSchedules = [];
    this._stateHydrated = false;
  }

  _getPortalFastCacheKey(user = this.currentUser) {
    if (!user?.email) return '';
    const r = String(user.role || '').toLowerCase().trim();
    if (!['student', 'coach', 'branch_admin'].includes(r) && !(r !== 'admin' && Array.isArray(user.allowedBranchIds) && user.allowedBranchIds.length > 0)) {
      return '';
    }
    return `ncu__portal_fast_v1__${String(user.email).toLowerCase().trim()}__${r}`;
  }

  _hydratePortalFastCache(user = this.currentUser) {
    const key = this._getPortalFastCacheKey(user);
    if (!key) return false;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        this.applyCloudData(parsed);
        if (parsed.profileLinked === true) this.profileLinked = true;
        return true;
      }
    } catch (_) {}
    return false;
  }

  _savePortalFastCache(cloudData, user = this.currentUser) {
    const key = this._getPortalFastCacheKey(user);
    if (!key || !cloudData || typeof cloudData !== 'object') return;
    try {
      const compactCache = {
        profileLinked: cloudData.profileLinked,
        customers: cloudData.customers,
        coaches: cloudData.coaches,
        branches: cloudData.branches,
        classSchedules: cloudData.classSchedules,
        attendanceSessions: cloudData.attendanceSessions,
        coachAttendanceLogs: cloudData.coachAttendanceLogs,
        coachPayments: cloudData.coachPayments,
        ncuFundDonations: cloudData.ncuFundDonations,
        feedbackMessages: cloudData.feedbackMessages,
        notifications: cloudData.notifications,
        goldenTickets: cloudData.goldenTickets,
        profileChangeRequests: cloudData.profileChangeRequests,
        products: cloudData.products,
        categories: cloudData.categories,
        tournaments: cloudData.tournaments,
        settings: cloudData.settings
      };
      localStorage.setItem(key, JSON.stringify(compactCache));
    } catch (_) {}
  }

  getDbNamespace() {
    return SYSTEM_DEFAULTS[this.activeSystem]?.dbNamespace || 'erp_data';
  }

  getSystemMeta() {
    return SYSTEM_DEFAULTS[this.activeSystem] || SYSTEM_DEFAULTS.solutions;
  }

  canAccessSystem(systemId) {
    if (!this.currentUser) return true; // Can view login screen for system
    if (this.currentUser.role === 'super_admin' || this.isSuperAdmin(this.currentUser.email)) return true;
    if (Array.isArray(this.currentUser.allowedSystems) && this.currentUser.allowedSystems.length > 0) {
      return this.currentUser.allowedSystems.includes(systemId);
    }
    return true; // Default to accessible if not restricted
  }

  async switchSystem(systemId) {
    if (!SYSTEM_DEFAULTS[systemId]) return false;
    if (!this.canAccessSystem(systemId)) {
      console.warn(`[Store] Access denied to system: ${systemId}`);
      return false;
    }

    console.info(`[Store]  Switching active system from ${this.activeSystem} to ${systemId}...`);
    this.activeSystem = systemId;
    try {
      localStorage.setItem('tt_active_system', systemId);
    } catch (e) {}

    // Unsubscribe from previous system's cloud listener
    if (typeof this._unsubFirestore === 'function') {
      try {
        this._unsubFirestore();
      } catch (e) {}
      this._unsubFirestore = null;
    }
    if (typeof this._unsubFastCollections === 'function') {
      try { this._unsubFastCollections(); } catch (e) {}
      this._unsubFastCollections = null;
    }
    if (typeof this._unsubFastOps === 'function') {
      try { this._unsubFastOps(); } catch (e) {}
      this._unsubFastOps = null;
    }
    if (this._fastBroadcastChannel) {
      try { this._fastBroadcastChannel.close(); } catch (e) {}
      this._fastBroadcastChannel = null;
    }

    // Reset local in-memory state with this system's defaults
    this._firebaseReady = false;
    this.loadState();
    this.notify();

    // Re-initialize async database subscriptions for new namespace
    await this.initAsyncDatabases();
    this.notify();
    return true;
  }

  clearLegacyLocalStorage() {
    const LEGACY_KEYS = [
      'cctv_stock_system_db_v1',
      'cctv_stock_system_db_v2',
      'cctv_stock_system_db_v3',
      'cctv_stock_system_db_v4',
      'tech_tribe_state_cache'
    ];
    LEGACY_KEYS.forEach(k => {
      try { localStorage.removeItem(k); } catch (e) {}
    });
  }

  loadCurrentUserSession() {
    try {
      const sources = [];
      if (typeof localStorage !== 'undefined') {
        const lsRaw = localStorage.getItem('ncu_current_user') || localStorage.getItem('tech_tribe_current_user');
        if (lsRaw) sources.push(lsRaw);
      }
      if (typeof sessionStorage !== 'undefined') {
        const ssRaw = sessionStorage.getItem('ncu_current_user') || sessionStorage.getItem('tech_tribe_current_user');
        if (ssRaw) sources.push(ssRaw);
      }
      for (const raw of sources) {
        try {
          const parsed = JSON.parse(raw);
          const verified = verifySessionUser(parsed);
          if (verified) {
            // Ensure both localStorage and sessionStorage hold the persistent 30-day session
            try {
              if (typeof localStorage !== 'undefined') localStorage.setItem('ncu_current_user', raw);
              if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('ncu_current_user', raw);
            } catch (_) {}
            return verified;
          }
        } catch (_) {}
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('ncu_current_user');
        localStorage.removeItem('tech_tribe_current_user');
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('ncu_current_user');
        sessionStorage.removeItem('tech_tribe_current_user');
      }
    } catch (e) {}
    return null;
  }

  saveCurrentUserSession(user) {
    try {
      if (user) {
        const signed = signSessionUser(user);
        const serialized = JSON.stringify(signed);
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('ncu_current_user', serialized);
          localStorage.removeItem('tech_tribe_current_user');
        }
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('ncu_current_user', serialized);
          sessionStorage.removeItem('tech_tribe_current_user');
        }
      } else {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('ncu_current_user');
          localStorage.removeItem('tech_tribe_current_user');
        }
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem('ncu_current_user');
          sessionStorage.removeItem('tech_tribe_current_user');
        }
      }
    } catch (e) {}
  }

  _markOwnTimestamp(ts) {
    if (!ts) return;
    if (!this._ownSentTimestamps) this._ownSentTimestamps = new Set();
    this._ownSentTimestamps.add(ts);
    if (this._ownSentTimestamps.size > 30) {
      const oldest = this._ownSentTimestamps.values().next().value;
      this._ownSentTimestamps.delete(oldest);
    }
  }

  _fastClone(val) {
    if (val === null || val === undefined || typeof val !== 'object') return val;
    try {
      if (typeof structuredClone === 'function') return structuredClone(val);
    } catch (_) {}
    return JSON.parse(JSON.stringify(val));
  }

  _persistTombstonesSync() {
    try {
      const tombs = this.settings?.deletedIds || {};
      localStorage.setItem(`tts_deleted_tombstones_${this.activeSystem}`, JSON.stringify(tombs));
    } catch (_) {}
  }

  _purgeOrderFromPersistentCache(orderId = null, invoiceNumber = null) {
    try {
      const tombs = this.settings?.deletedIds || {};
      const rawBackup = localStorage.getItem('tts_orders_persistent_cache');
      if (rawBackup) {
        const orderList = JSON.parse(rawBackup);
        if (Array.isArray(orderList)) {
          const cleaned = orderList.filter(po => {
            if (!po) return false;
            if (orderId && po.id === orderId) return false;
            if (invoiceNumber && po.invoiceNumber === invoiceNumber) return false;
            if (po.id && isTombstoned(tombs, `ord:${po.id}`, po.updatedAt)) return false;
            return true;
          });
          if (cleaned.length !== orderList.length) {
            safeLocalStorageSet('tts_orders_persistent_cache', cleaned);
          }
        }
      }
    } catch (_) {}
  }

  _broadcastFastOp(opPayload) {
    if (!opPayload) return;
    const ns = this.getDbNamespace();
    const packet = {
      ...opPayload,
      opId: `${CURRENT_TAB_SESSION_ID}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderSession: CURRENT_TAB_SESSION_ID,
      emittedAt: Date.now()
    };
    try {
      if (this._fastBroadcastChannel) {
        this._fastBroadcastChannel.postMessage(packet);
      }
    } catch (_) {}
    try {
      publishLive(ns, 'fast_ops', packet, { rtdbOnly: true }).catch(() => {});
    } catch (_) {}
  }

  _applyIncomingFastOp(packet) {
    if (!packet || typeof packet !== 'object') return;
    if (packet.senderSession === CURRENT_TAB_SESSION_ID) return;
    // Ignore stale replay packets older than 45 seconds on initial subscription mount
    if (packet.emittedAt && Math.abs(Date.now() - Number(packet.emittedAt)) > 45000) return;
    if (!this._seenFastOpIds) this._seenFastOpIds = new Set();
    if (packet.opId && this._seenFastOpIds.has(packet.opId)) return;
    if (packet.opId) {
      this._seenFastOpIds.add(packet.opId);
      if (this._seenFastOpIds.size > 60) {
        const first = this._seenFastOpIds.values().next().value;
        this._seenFastOpIds.delete(first);
      }
    }

    let changed = false;
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };

    if (packet.tombsPatch && typeof packet.tombsPatch === 'object') {
      this.settings.deletedIds = mergeTombstones(this.settings.deletedIds || {}, packet.tombsPatch);
      this._persistTombstonesSync();
      changed = true;
    }

    const tombs = this.settings.deletedIds || {};

    if (packet.kind === 'delete') {
      if (packet.prefix === 'ord' && packet.id) {
        const beforeLen = (this.orders || []).length;
        this.orders = (this.orders || []).filter(o => o && o.id !== packet.id);
        if (this.orders.length !== beforeLen) changed = true;
        this._purgeOrderFromPersistentCache(packet.id, packet.invoiceNumber || null);
        if (Array.isArray(this.payments) && packet.id) {
          this.payments = this.payments.filter(p => p && p.orderId !== packet.id && (!packet.invoiceNumber || p.invoiceNumber !== packet.invoiceNumber));
        }
      } else if (packet.prefix === 'quo' && packet.id) {
        const beforeLen = (this.quotations || []).length;
        this.quotations = (this.quotations || []).filter(q => q && q.id !== packet.id);
        if (this.quotations.length !== beforeLen) changed = true;
      } else if (packet.prefix === 'prod' && packet.id) {
        const beforeLen = (this.products || []).length;
        this.products = (this.products || []).filter(p => p && p.id !== packet.id);
        if (this.products.length !== beforeLen) changed = true;
      } else if (packet.prefix === 'cust' && packet.id) {
        const beforeLen = (this.customers || []).length;
        this.customers = (this.customers || []).filter(c => c && c.id !== packet.id);
        if (this.customers.length !== beforeLen) changed = true;
      } else if (packet.prefix === 'supp' && packet.id) {
        const beforeLen = (this.suppliers || []).length;
        this.suppliers = (this.suppliers || []).filter(s => s && s.id !== packet.id);
        if (this.suppliers.length !== beforeLen) changed = true;
      }
      if (packet.binEntry && packet.binEntry.id && !(this.recycleBin || []).some(b => b && b.id === packet.binEntry.id)) {
        this.recycleBin = [packet.binEntry, ...(this.recycleBin || [])];
        changed = true;
      }
    }

    if (Array.isArray(packet.stockPatches) && packet.stockPatches.length > 0) {
      packet.stockPatches.forEach(sp => {
        if (!sp || !sp.id) return;
        const prod = (this.products || []).find(p => p && p.id === sp.id);
        if (prod) {
          prod.stock = sp.stock;
          if (sp.updatedAt) prod.updatedAt = sp.updatedAt;
          changed = true;
        }
      });
    }

    if (packet.orderUpsert && packet.orderUpsert.id) {
      if (!isTombstoned(tombs, `ord:${packet.orderUpsert.id}`, packet.orderUpsert.updatedAt)) {
        const idx = (this.orders || []).findIndex(o => o && o.id === packet.orderUpsert.id);
        if (idx >= 0) {
          this.orders[idx] = { ...this.orders[idx], ...packet.orderUpsert };
        } else {
          this.orders = [packet.orderUpsert, ...(this.orders || [])];
        }
        changed = true;
      }
    }

    if (packet.quoteUpsert && packet.quoteUpsert.id) {
      if (!isTombstoned(tombs, `quo:${packet.quoteUpsert.id}`, packet.quoteUpsert.updatedAt)) {
        const idx = (this.quotations || []).findIndex(q => q && q.id === packet.quoteUpsert.id);
        if (idx >= 0) {
          this.quotations[idx] = { ...this.quotations[idx], ...packet.quoteUpsert };
        } else {
          this.quotations = [packet.quoteUpsert, ...(this.quotations || [])];
        }
        changed = true;
      }
    }

    if (packet.supplierUpsert && packet.supplierUpsert.id) {
      if (!isTombstoned(tombs, `supp:${packet.supplierUpsert.id}`, packet.supplierUpsert.updatedAt)) {
        const idx = (this.suppliers || []).findIndex(s => s && s.id === packet.supplierUpsert.id);
        if (idx >= 0) {
          this.suppliers[idx] = { ...this.suppliers[idx], ...packet.supplierUpsert };
        } else {
          this.suppliers = [packet.supplierUpsert, ...(this.suppliers || [])];
        }
        changed = true;
      }
    }

    if (packet.purchaseUpsert && packet.purchaseUpsert.id) {
      if (!isTombstoned(tombs, `pur:${packet.purchaseUpsert.id}`, packet.purchaseUpsert.updatedAt)) {
        const idx = (this.purchases || []).findIndex(p => p && p.id === packet.purchaseUpsert.id);
        if (idx >= 0) {
          this.purchases[idx] = { ...this.purchases[idx], ...packet.purchaseUpsert };
        } else {
          this.purchases = [packet.purchaseUpsert, ...(this.purchases || [])];
        }
        changed = true;
      }
    }

    if (changed) {
      this._snapshotKnownIds();
      this.notify();
    }
  }

  async initAsyncDatabases() {
    if (!this.currentUser) return;
    if (this._dbInitInFlight) return this._dbInitInFlight;
    this._dbInitInFlight = (async () => {
    try {
      await dbEngine.init();

      const currentNamespace = this.getDbNamespace();

      // Instant same-browser tab sync via BroadcastChannel (~1ms latency)
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          if (this._fastBroadcastChannel) this._fastBroadcastChannel.close();
          this._fastBroadcastChannel = new BroadcastChannel(`tts_fast_ops_${currentNamespace}`);
          this._fastBroadcastChannel.onmessage = (evt) => {
            if (evt && evt.data) this._applyIncomingFastOp(evt.data);
          };
        } catch (_) {}
      }

      // Instant cross-browser mutation stream (~40-100ms WebSocket latency)
      try {
        if (this._unsubFastOps) this._unsubFastOps();
        this._unsubFastOps = subscribeLive(currentNamespace, 'fast_ops', (packet) => {
          this._applyIncomingFastOp(packet);
        });
      } catch (_) {}

      // Fast modular RTDB listeners for deletedIds, orders, and quotations (resolves Hard Refresh in ~60-120ms without waiting for multi-MB main_store)
      try {
        if (this._unsubFastCollections) this._unsubFastCollections();
        this._unsubFastCollections = subscribeFastCollections((fastSnap) => {
          if (!fastSnap) return;
          if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };

          if (fastSnap.type === 'deletedIds' && fastSnap.deletedIds) {
            this.settings.deletedIds = mergeTombstones(this.settings.deletedIds || {}, fastSnap.deletedIds);
            this._persistTombstonesSync();
            const tombs = this.settings.deletedIds;
            this.orders = (this.orders || []).filter(o => !o?.id || !isTombstoned(tombs, `ord:${o.id}`, o.updatedAt));
            this.quotations = (this.quotations || []).filter(q => !q?.id || !isTombstoned(tombs, `quo:${q.id}`, q.updatedAt));
            this.products = (this.products || []).filter(p => !p?.id || !isTombstoned(tombs, `prod:${p.id}`, p.updatedAt));
            this.customers = (this.customers || []).filter(c => !c?.id || !isTombstoned(tombs, `cust:${c.id}`, c.updatedAt));
            this._purgeOrderFromPersistentCache();
            this._snapshotKnownIds();
            this.notify();
          } else if (fastSnap.type === 'orders' && Array.isArray(fastSnap.orders)) {
            if (fastSnap.updatedAt && this._ownSentTimestamps && this._ownSentTimestamps.has(fastSnap.updatedAt) && this._firebaseReady) {
              return;
            }
            const tombs = this.settings.deletedIds || {};
            this.orders = mergeById(this.orders, fastSnap.orders, tombs, 'ord');
            this._purgeOrderFromPersistentCache();
            this._snapshotKnownIds();
            this.notify();
          } else if (fastSnap.type === 'quotations' && Array.isArray(fastSnap.quotations)) {
            if (fastSnap.updatedAt && this._ownSentTimestamps && this._ownSentTimestamps.has(fastSnap.updatedAt) && this._firebaseReady) {
              return;
            }
            const tombs = this.settings.deletedIds || {};
            this.quotations = mergeById(this.quotations, fastSnap.quotations, tombs, 'quo', (l, c) => {
              const lt = Math.max(Date.parse(l.updatedAt) || 0, Date.parse(l.convertedAt) || 0);
              const ct = Math.max(Date.parse(c.updatedAt) || 0, Date.parse(c.convertedAt) || 0);
              if (lt !== ct) return lt > ct ? { ...c, ...l } : { ...l, ...c };
              if (l.status === 'Converted' && c.status !== 'Converted') return { ...c, ...l };
              if (c.status === 'Converted' && l.status !== 'Converted') return { ...l, ...c };
              return { ...l, ...c };
            });
            this._snapshotKnownIds();
            this.notify();
          } else if (fastSnap.type === 'suppliers' && Array.isArray(fastSnap.suppliers)) {
            if (fastSnap.updatedAt && this._ownSentTimestamps && this._ownSentTimestamps.has(fastSnap.updatedAt) && this._firebaseReady) {
              return;
            }
            const tombs = this.settings.deletedIds || {};
            const cleanCloud = fastSnap.suppliers.filter(s => s && s.id && !String(s.id).startsWith('supp-00'));
            this.suppliers = mergeById(this.suppliers || [], cleanCloud, tombs, 'supp');
            this._snapshotKnownIds();
            this.notify();
          } else if (fastSnap.type === 'purchases' && Array.isArray(fastSnap.purchases)) {
            if (fastSnap.updatedAt && this._ownSentTimestamps && this._ownSentTimestamps.has(fastSnap.updatedAt) && this._firebaseReady) {
              return;
            }
            const tombs = this.settings.deletedIds || {};
            this.purchases = mergeById(this.purchases || [], fastSnap.purchases, tombs, 'pur');
            this._snapshotKnownIds();
            this.notify();
          }
        }, currentNamespace);
      } catch (_) {}

      // Pre-hydrate from high-capacity IndexedDB for full admins/staff, or per-user scoped fast cache for Students/Coaches/Branch Admins (zero cross-user leakage, instant paint)
      const isRestrictedPortalSession = (this.isStudent() || this.isCoach() || this.isBranchAdmin() || this.isGuest()) && !this.viewAsPreview && isCloudflareConfigured();
      if (isRestrictedPortalSession) {
        if (this._hydratePortalFastCache()) {
          this.notify();
        }
      } else {
        try {
          const idbState = await dbEngine.loadLatest();
          if (idbState && (Array.isArray(idbState.orders) || Array.isArray(idbState.products) || Array.isArray(idbState.branches))) {
            this.applyCloudData(idbState);
            this.notify();
          }
        } catch (idbErr) {
          console.warn('[Store] IndexedDB pre-hydration note:', idbErr);
        }
      }

      // Single deduplicated Cloudflare D1 bootstrap fetch
      try {
        await this.refreshCloudBootstrap();
        if (!this._firebaseReady) {
          this._firebaseReady = true;
        }
        this.flushDeferredSave();
        this.notify();
      } catch (e) {
        console.warn(`[Store : ${currentNamespace}] Bootstrap subscriber notice:`, e);
        this._firebaseReady = true;
      }

    } catch (e) {
      console.warn('[Store] DB async init warning:', e);
      this._firebaseReady = true;
    } finally {
      this._dbInitInFlight = null;
    }
    })();
    return this._dbInitInFlight;
  }

  // Push any save that was postponed while the cloud copy was still loading.
  flushDeferredSave() {
    if (this._cloudSaveDeferred && this._firebaseReady) {
      this._cloudSaveDeferred = false;
      this.persist(false, '', true);
    }
  }

  // ----- Tombstone helpers -----
  markTemplateDeleted(name) {
    if (!name) return;
    const lower = String(name).toLowerCase();
    if (
      lower === 'official authentic a4 print' ||
      lower === 'official a4 print' ||
      name.includes('\u2705') ||
      name.includes('') ||
      lower.includes('no seal')
    ) {
      if (!lower.includes('copy')) return;
    }
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    const t = { ...(this.settings.deletedIds || {}) };
    const nowIso = new Date().toISOString();
    const cleanKey = tombKey(name);
    const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    t[`tpl:${cleanKey}`] = `D|${nowIso}`;
    t[`tpl:${name}`] = `D|${nowIso}`;
    t[`tpl:${slug}`] = `D|${nowIso}`;
    t[`ctpl:${cleanKey}`] = `D|${nowIso}`;
    t[`ctpl:tpl-beta-${slug}`] = `D|${nowIso}`;
    this.settings.deletedIds = t;
  }

  markTemplateSaved(name) {
    if (!name) return;
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    const t = { ...(this.settings.deletedIds || {}) };
    const nowIso = new Date().toISOString();
    const cleanKey = tombKey(name);
    const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    
    // Purge any delete tombstones across all aliases
    delete t[`tpl:${cleanKey}`];
    delete t[`tpl:${name}`];
    delete t[`tpl:${slug}`];
    delete t[`tpl:${tombKey(slug)}`];
    delete t[`ctpl:${cleanKey}`];
    delete t[`ctpl:${name}`];
    delete t[`ctpl:${slug}`];
    delete t[`ctpl:tpl-beta-${slug}`];

    // Explicitly record as active / alive
    t[`tpl:${cleanKey}`] = `A|${nowIso}`;
    t[`tpl:${name}`] = `A|${nowIso}`;
    t[`ctpl:tpl-beta-${slug}`] = `A|${nowIso}`;
    this.settings.deletedIds = t;
  }

  isTemplateDeleted(name, customTombs = null) {
    if (!name) return false;
    const lower = String(name).toLowerCase();
    // The official flagship and main templates can NEVER be marked deleted
    if (
      lower === 'official authentic a4 print' ||
      lower === 'official a4 print' ||
      lower === 'official a4 print (authentic)' ||
      name.includes('\u2705') ||
      name.includes('') ||
      lower.includes('no seal')
    ) {
      if (!lower.includes('copy')) return false;
    }
    const cleanKey = tombKey(name);
    const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const ids = customTombs || this.settings?.deletedIds || {};
    
    const candidates = [
      ids[`tpl:${cleanKey}`],
      ids[`tpl:${name}`],
      ids[`tpl:${slug}`],
      ids[`ctpl:tpl-beta-${slug}`],
      ids[`ctpl:${cleanKey}`],
      ids[`ctpl:${name}`]
    ];
    
    const recs = candidates.map(parseTomb).filter(Boolean);
    if (recs.length === 0) return false;
    // Newest tombstone operation wins
    recs.sort((a, b) => b.t - a.t);
    return recs[0].state === 'D';
  }

  markSuperAdminDeleted(email) {
    if (!email) return;
    const clean = String(email).toLowerCase().trim();
    if (ROOT_MASTER_ADMINS.includes(clean)) return;
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    const t = { ...(this.settings.deletedIds || {}) };
    const nowIso = new Date().toISOString();
    t[`sa:${clean}`] = `D|${nowIso}`;
    this.settings.deletedIds = t;
  }

  markSuperAdminSaved(email) {
    if (!email) return;
    const clean = String(email).toLowerCase().trim();
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    const t = { ...(this.settings.deletedIds || {}) };
    const nowIso = new Date().toISOString();
    delete t[`sa:${clean}`];
    t[`sa:${clean}`] = `A|${nowIso}`;
    this.settings.deletedIds = t;
  }

  isSuperAdminDeleted(email, customTombs = null) {
    if (!email) return false;
    const clean = String(email).toLowerCase().trim();
    if (ROOT_MASTER_ADMINS.includes(clean)) return false;
    const ids = customTombs || this.settings?.deletedIds || {};
    const rec = parseTomb(ids[`sa:${clean}`]);
    return rec ? rec.state === 'D' : false;
  }

  _currentIdSets() {
    const ids = (arr) => new Set(toArray(arr).filter(i => i && i.id !== undefined).map(i => tombKey(i.id)));
    return {
      prod: ids(this.products),
      cust: ids(this.customers),
      supp: ids(this.suppliers),
      pur: ids(this.purchases),
      ord: ids(this.orders),
      quo: ids(this.quotations),
      pay: ids(this.payments),
      br: ids(this.branches),
      coa: ids(this.coaches),
      cls: ids(this.classSchedules),
      trn: ids(this.tournaments),
      att: ids(this.attendanceSessions),
      catt: ids(this.coachAttendanceLogs),
      cpay: ids(this.coachPayments),
      ncuf: ids(this.ncuFundDonations),
      exp: ids(this.expenses),
      notif: ids(this.notifications),
      bin: ids(this.recycleBin),
      upl: ids(this.settings?.invoiceCustomizer?.uploadsLibrary)
    };
  }

  // Remember what exists right now so later removals can be recorded as permanent deletions.
  _snapshotKnownIds() {
    this._knownIds = this._currentIdSets();
  }

  // Called before every save: anything that vanished since the last snapshot becomes a "D" tombstone,
  // anything explicitly restored with a newer updatedAt becomes "A". Makes every delete path permanent.
  // NOTE: Custom templates are NEVER auto-tombstoned here because template definitions must only be deleted by explicit user action.
  reconcileTombstones() {
    if (!this._knownIds) { this._snapshotKnownIds(); return; }
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    const nowIso = new Date().toISOString();
    const tombs = { ...(this.settings.deletedIds || {}) };
    const current = this._currentIdSets();
    const updatedMapByPrefix = {
      prod: new Map(toArray(this.products).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      cust: new Map(toArray(this.customers).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      supp: new Map(toArray(this.suppliers).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      pur: new Map(toArray(this.purchases).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      ord: new Map(toArray(this.orders).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      quo: new Map(toArray(this.quotations).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      pay: new Map(toArray(this.payments).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      br: new Map(toArray(this.branches).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      coa: new Map(toArray(this.coaches).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      cls: new Map(toArray(this.classSchedules).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      trn: new Map(toArray(this.tournaments).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      att: new Map(toArray(this.attendanceSessions).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      catt: new Map(toArray(this.coachAttendanceLogs).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      cpay: new Map(toArray(this.coachPayments).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      ncuf: new Map(toArray(this.ncuFundDonations).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      exp: new Map(toArray(this.expenses).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      notif: new Map(toArray(this.notifications).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0])),
      upl: new Map(toArray(this.settings?.invoiceCustomizer?.uploadsLibrary).filter(i => i?.id !== undefined).map(i => [tombKey(i.id), Date.parse(i.updatedAt) || 0]))
    };
    let changed = false;
    Object.keys(current).forEach(prefix => {
      if (prefix === 'ctpl' || prefix === 'bin') return; // Do not auto-tombstone templates or bin items on array diffs
      const before = this._knownIds[prefix] || new Set();
      const after = current[prefix];
      const itemTimes = updatedMapByPrefix[prefix];
      before.forEach(id => {
        if (!after.has(id)) { tombs[`${prefix}:${id}`] = `D|${nowIso}`; changed = true; }
      });
      after.forEach(id => {
        const r = parseTomb(tombs[`${prefix}:${id}`]);
        if (r && r.state === 'D') {
          const itemTs = itemTimes ? (itemTimes.get(id) || 0) : 0;
          // Only mark alive if the item's explicit updatedAt is strictly newer than the delete tombstone
          if (itemTs > r.t) {
            tombs[`${prefix}:${id}`] = `A|${nowIso}`;
            changed = true;
          }
        }
      });
    });
    if (changed) {
      this.settings.deletedIds = tombs;
      this.settings.updatedAt = nowIso;
      this._persistTombstonesSync();
    }
    this._knownIds = current;
  }

  // Apply cloud data snapshot to in-memory state.
  // Union merge with last-writer-wins + tombstones: deleted items can never come back from a stale cache,
  // another device, or another tab; unsynced local items are never lost.
  applyCloudData(cloudData) {
    if (!cloudData || typeof cloudData !== 'object') return;
    if (typeof cloudData.profileLinked === 'boolean') {
      this.profileLinked = cloudData.profileLinked;
    }

    const isRestrictedScopedUser = (this.isStudent() || this.isCoach()) && !this.viewAsPreview && isCloudflareConfigured();
    if (isRestrictedScopedUser && cloudData.profileLinked === false) {
      this.customers = [];
      this.coaches = [];
      this.products = [];
      this.orders = [];
      this.payments = [];
      this.branches = [];
      this.classSchedules = [];
      this.attendanceSessions = [];
      this.coachAttendanceLogs = [];
      this.coachPayments = [];
      this.ncuFundDonations = [];
    this.expenses = [];
      this.tournaments = [];
      this.profileChangeRequests = [];
      this.feedbackMessages = [];
      this.notifications = [];
      this.goldenTickets = [];
      return;
    }

    const cloudSettings = (cloudData.settings && typeof cloudData.settings === 'object') ? cloudData.settings : null;
    let fastLocalTombs = {};
    try {
      const rawFastTombs = localStorage.getItem(`tts_deleted_tombstones_${this.activeSystem}`);
      if (rawFastTombs) fastLocalTombs = JSON.parse(rawFastTombs) || {};
    } catch (_) {}
    const localTombs = mergeTombstones(this.settings?.deletedIds || {}, fastLocalTombs);
    const cloudTombs = cloudSettings?.deletedIds || {};
    const tombs = mergeTombstones(localTombs, cloudTombs);
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    this.settings.deletedIds = tombs;
    this._persistTombstonesSync();
    this._purgeOrderFromPersistentCache();

    if (cloudData.products !== undefined) {
      this.products = mergeById(this.products, cloudData.products, tombs, 'prod', (l, c) => {
        const lt = Date.parse(l.updatedAt) || 0;
        const ct = Date.parse(c.updatedAt) || 0;
        const baseChosen = lt > ct ? { ...c, ...l } : { ...l, ...c };

        const isDefaultCam = (url) => !url || url === '/assets/thumb_cctv_camera.jpg';
        const localHasCustom = !isDefaultCam(l.imageUrl);
        const cloudHasCustom = !isDefaultCam(c.imageUrl);

        if (localHasCustom && !cloudHasCustom) {
          baseChosen.imageUrl = l.imageUrl;
        } else if (cloudHasCustom && !localHasCustom) {
          baseChosen.imageUrl = c.imageUrl;
        } else if (localHasCustom && cloudHasCustom) {
          baseChosen.imageUrl = lt >= ct ? l.imageUrl : c.imageUrl;
        }
        return baseChosen;
      });

      // Protect custom product images from being overwritten by stale cloud snapshot
      try {
        const rawCustomImgs = localStorage.getItem('tts_custom_product_images');
        if (rawCustomImgs) {
          const customImgs = JSON.parse(rawCustomImgs);
          if (customImgs && typeof customImgs === 'object') {
            this.products.forEach(p => {
              if (p.imageUrl && p.imageUrl.trim() && p.imageUrl !== '/assets/thumb_cctv_camera.jpg') return;
              const savedImg = customImgs[p.id] || (p.sku ? customImgs[p.sku] : null);
              if (savedImg && savedImg.trim() && savedImg !== '/assets/thumb_cctv_camera.jpg') {
                p.imageUrl = savedImg;
              }
            });
          }
        }
      } catch (_) {}
    }
    if (typeof cloudData.globalMaxStudentNum === 'number' && cloudData.globalMaxStudentNum > 0) {
      this._globalMaxStudentNum = Math.max(this._globalMaxStudentNum || 0, cloudData.globalMaxStudentNum);
    }
    if (Array.isArray(cloudData.palaceRoster)) {
      this.palaceRoster = cloudData.palaceRoster;
    }
    if (cloudData.customers !== undefined) {
      let rawCustomers;
      if ((this.isStudent() || this.isCoach()) && !this.viewAsPreview && isCloudflareConfigured()) {
        rawCustomers = toArray(cloudData.customers);
      } else if (this.isBranchAdmin() && !this.viewAsPreview && isCloudflareConfigured()) {
        const mergedBrCustomers = mergeById(this.customers, cloudData.customers, tombs, 'cust');
        const allowedIds = new Set((this.getAllowedBranchIds?.() || []).map(String).filter(Boolean));
        const allowedNames = new Set((this.branches || []).filter(b => b && allowedIds.has(String(b.id))).map(b => String(b.name || '').toLowerCase().trim()).filter(Boolean));
        rawCustomers = allowedIds.size > 0
          ? mergedBrCustomers.filter(s => s && (allowedIds.has(String(s.branchId || '')) || (s.branchName && allowedNames.has(String(s.branchName).toLowerCase().trim()))))
          : mergedBrCustomers;
      } else {
        rawCustomers = mergeById(this.customers, cloudData.customers, tombs, 'cust');
      }
      this.customers = rawCustomers.map(s => {
        if (!s || typeof s !== 'object') return s;
        const p = s.photoUrl || s.photo || '';
        return (p && (s.photoUrl !== p || s.photo !== p)) ? { ...s, photoUrl: p, photo: p } : s;
      });
      this.ensureStudentMonthlyFeeHistory();
    }
    if (cloudData.suppliers !== undefined) {
      const cleanCloud = Array.isArray(cloudData.suppliers) ? cloudData.suppliers.filter(s => s && s.id && !String(s.id).startsWith('supp-00')) : [];
      this.suppliers = mergeById(this.suppliers || [], cleanCloud, tombs, 'supp');
    }
    if (cloudData.purchases !== undefined) {
      this.purchases = mergeById(this.purchases || [], cloudData.purchases, tombs, 'pur');
    }
    if (cloudData.orders !== undefined) {
      const fixed = toArray(cloudData.orders).map(o => {
        // Automatically repair legacy 12:00 PM timestamps if ID contains creation timestamp
        if (o && o.date && (o.date.includes('T12:00:00') || o.date.includes('T00:00:00')) && o.id && String(o.id).startsWith('ord-')) {
          const rawTs = parseInt(String(o.id).replace('ord-', ''), 10);
          if (!isNaN(rawTs) && rawTs > 1700000000000) o.date = new Date(rawTs).toISOString();
        }
        return o;
      });
      this.orders = mergeById(this.orders, fixed, tombs, 'ord');
    }
    if (cloudData.quotations !== undefined) {
      this.quotations = mergeById(this.quotations, cloudData.quotations, tombs, 'quo', (l, c) => {
        const lt = Math.max(Date.parse(l.updatedAt) || 0, Date.parse(l.convertedAt) || 0);
        const ct = Math.max(Date.parse(c.updatedAt) || 0, Date.parse(c.convertedAt) || 0);
        if (lt !== ct) {
          return lt > ct ? { ...c, ...l } : { ...l, ...c };
        }
        if (l.status === 'Converted' && c.status !== 'Converted') return { ...c, ...l };
        if (c.status === 'Converted' && l.status !== 'Converted') return { ...l, ...c };
        return { ...l, ...c };
      });
    }
    // Reconcile quotations that have an active converted invoice in this.orders (heals race-condition reverts)
    if (Array.isArray(this.quotations) && Array.isArray(this.orders)) {
      let repairedAny = false;
      this.quotations = this.quotations.map(q => {
        if (!q || q.status === 'Rejected') return q;
        const linkedOrder = this.orders.find(o =>
          o && o.paymentStatus !== 'Refunded' && (
            (o.linkedQuotationId && o.linkedQuotationId === q.id) ||
            (q.quotationNumber && o.linkedQuotationNumber && o.linkedQuotationNumber === q.quotationNumber) ||
            (q.linkedInvoiceId && o.id === q.linkedInvoiceId)
          )
        );
        if (linkedOrder && (q.status !== 'Converted' || q.linkedInvoiceNumber !== linkedOrder.invoiceNumber || q.linkedInvoiceId !== linkedOrder.id)) {
          repairedAny = true;
          return {
            ...q,
            status: 'Converted',
            linkedInvoiceId: linkedOrder.id,
            linkedInvoiceNumber: linkedOrder.invoiceNumber,
            convertedAt: q.convertedAt || linkedOrder.date || new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
        }
        return q;
      });
      if (repairedAny && this._firebaseReady && Date.now() - (this._lastQuoteReconcileAt || 0) > 30000) {
        this._lastQuoteReconcileAt = Date.now();
        setTimeout(() => { try { this.persist(false, 'Reconcile converted quotation links'); } catch (_) {} }, 500);
      }
    }
    if (cloudData.payments !== undefined) {
      this.payments = mergeById(this.payments, cloudData.payments, tombs, 'pay');
      this.normalizePaymentReceiptNumbers();
    }
    if (cloudData.branches !== undefined) {
      const mergedBranches = (this.isBranchAdmin() && !this.viewAsPreview && isCloudflareConfigured())
        ? toArray(cloudData.branches)
        : mergeById(this.branches, cloudData.branches, tombs, 'br');
      if (mergedBranches.length > 0 || this.isBranchAdmin()) this.branches = mergedBranches;
    }
    if (cloudData.coaches !== undefined) {
      const mergedCoaches = ((this.isStudent() || this.isCoach()) && !this.viewAsPreview && isCloudflareConfigured())
        ? toArray(cloudData.coaches)
        : mergeById(this.coaches, cloudData.coaches, tombs, 'coa');
      const normCoaches = mergedCoaches.map(c => {
        if (!c || typeof c !== 'object') return c;
        const p = c.photoUrl || c.photo || '';
        return (p && (c.photoUrl !== p || c.photo !== p)) ? { ...c, photoUrl: p, photo: p } : c;
      });
      if (normCoaches.length > 0 || this.isBranchAdmin() || this.isStudent() || this.isCoach()) this.coaches = normCoaches;
    }
    // Keep TopHeader avatar photo in sync with the signed-in Student/Coach/Branch Admin's latest D1 profile photo
    if (this.currentUser && !this.viewAsPreview) {
      const myProfile = this.isStudent()
        ? this.getMyStudentProfile?.()
        : ((this.isCoach() || this.isBranchAdmin()) ? this.getMyCoachProfile?.() : null);
      const latestPhoto = myProfile ? String(myProfile.photoUrl || myProfile.photo || '') : '';
      if (latestPhoto && this.currentUser.photoURL !== latestPhoto) {
        this.currentUser = signSessionUser({ ...this.currentUser, photoURL: latestPhoto });
        this.saveCurrentUserSession(this.currentUser);
      }
    }
    if (cloudData.tournaments !== undefined) {
      const mergedTrn = mergeById(this.tournaments, cloudData.tournaments, tombs, 'trn');
      if (mergedTrn.length > 0) this.tournaments = mergedTrn;
    }
    if (cloudData.attendanceSessions !== undefined) {
      const mergedAtt = mergeById(this.attendanceSessions, cloudData.attendanceSessions, tombs, 'att');
      this.attendanceSessions = mergedAtt;
    }
    if (cloudData.coachAttendanceLogs !== undefined) {
      const mergedCoachAtt = mergeById(this.coachAttendanceLogs || [], cloudData.coachAttendanceLogs, tombs, 'catt');
      this.coachAttendanceLogs = mergedCoachAtt;
    } else if (Array.isArray(this.coachAttendanceLogs) && this.coachAttendanceLogs.length > 0) {
      this.coachAttendanceLogs = this.coachAttendanceLogs.filter(i => !i || i.id === undefined || !isTombstoned(tombs, `catt:${i.id}`, i.updatedAt));
    }
    if (cloudData.coachPayments !== undefined) {
      this.coachPayments = mergeById(this.coachPayments || [], cloudData.coachPayments, tombs, 'cpay');
    } else if (Array.isArray(this.coachPayments) && this.coachPayments.length > 0) {
      this.coachPayments = this.coachPayments.filter(i => !i || i.id === undefined || !isTombstoned(tombs, `cpay:${i.id}`, i.updatedAt));
    }
    if (cloudData.ncuFundDonations !== undefined) {
      this.ncuFundDonations = mergeById(this.ncuFundDonations || [], cloudData.ncuFundDonations, tombs, 'ncuf');
    } else if (Array.isArray(this.ncuFundDonations) && this.ncuFundDonations.length > 0) {
      this.ncuFundDonations = this.ncuFundDonations.filter(i => !i || i.id === undefined || !isTombstoned(tombs, `ncuf:${i.id}`, i.updatedAt));
    }
    if (cloudData.expenses !== undefined) {
      this.expenses = mergeById(this.expenses || [], cloudData.expenses, tombs, 'exp');
    } else if (Array.isArray(this.expenses) && this.expenses.length > 0) {
      this.expenses = this.expenses.filter(i => !i || i.id === undefined || !isTombstoned(tombs, `exp:${i.id}`, i.updatedAt));
    }
    if (cloudData.profileChangeRequests !== undefined) {
      this.profileChangeRequests = mergeById(this.profileChangeRequests || [], cloudData.profileChangeRequests, tombs, 'ncreq');
    }
    if (cloudData.feedbackMessages !== undefined) {
      this.feedbackMessages = mergeById(this.feedbackMessages || [], cloudData.feedbackMessages, tombs, 'fb');
    }
    if (cloudData.notifications !== undefined) {
      this.notifications = mergeById(this.notifications || [], cloudData.notifications, tombs, 'notif');
    }
    if (cloudData.goldenTickets !== undefined) {
      this.goldenTickets = mergeById(this.goldenTickets || [], cloudData.goldenTickets, tombs, 'gtkt');
    }
    if (cloudData.classSchedules !== undefined) {
      const mergedCls = mergeById(this.classSchedules, cloudData.classSchedules, tombs, 'cls');
      this.classSchedules = mergedCls;
    }
    try {
      const curRole = String(this.currentUser?.role || '').toLowerCase().trim();
      const canPurgeCloud = Boolean(
        this.currentUser &&
        !this.isViewer?.() &&
        !this.isStudent?.() &&
        !this.isCoach?.() &&
        !this.isBranchAdmin?.() &&
        (this.isSuperAdmin?.(this.currentUser.email) || ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(curRole))
      );
      this.purgeOrphanedDeletedClassRecords(canPurgeCloud);
    } catch (_) {}
    try { this.ensureStudentMonthlyFeeHistory(); } catch (_) {}
    try { this.recalculateAllStudentAttendancePercentages(); } catch (_) {}
    if (cloudData.currentUser && this.currentUser) {
      const cu = cloudData.currentUser;
      const curEmail = (this.currentUser.email || '').toLowerCase().trim();
      const cloudEmail = (cu.email || '').toLowerCase().trim();
      if (cu.id === this.currentUser.id || (curEmail && curEmail === cloudEmail)) {
        this.currentUser = signSessionUser({
          ...this.currentUser,
          name: cu.name || this.currentUser.name,
          role: cu.role || this.currentUser.role,
          allow_google: cu.allow_google,
          allowedPages: Array.isArray(cu.allowedPages) ? cu.allowedPages : this.currentUser.allowedPages,
          allowedActions: Array.isArray(cu.allowedActions) ? cu.allowedActions : this.currentUser.allowedActions,
          explicitPermissions: cu.explicitPermissions === true ? true : undefined,
          studentId: cu.studentId || undefined,
          coachId: cu.coachId || undefined,
          allowedBranchIds: Array.isArray(cu.allowedBranchIds) ? cu.allowedBranchIds : this.currentUser.allowedBranchIds
        });
        this.saveCurrentUserSession(this.currentUser);
      }
    }
    if (cloudData.recycleBin !== undefined) {
      this.recycleBin = mergeById(this.recycleBin, cloudData.recycleBin, tombs, 'bin', (l, c) => c);
    }

    const cloudTemplates = toArray(cloudData.customTemplates || cloudSettings?.customTemplates);
    const mergedTemplates = mergeById(this.settings?.customTemplates, cloudTemplates, tombs, 'ctpl', (lt, ct) => {
      const ltHasElements = Array.isArray(lt.config?.canvasElements) && lt.config.canvasElements.length > 0;
      const ctHasElements = Array.isArray(ct.config?.canvasElements) && ct.config.canvasElements.length > 0;
      if (ltHasElements && !ctHasElements) return lt;
      if (lt.updatedAt && ct.updatedAt && new Date(lt.updatedAt).getTime() > new Date(ct.updatedAt).getTime()) return lt;
      return ct;
    }).filter(t => !this.isTemplateDeleted(t.name || t.title || t.id, tombs));

    if (cloudSettings) {
      const localUploads = toArray(this.settings?.invoiceCustomizer?.uploadsLibrary);
      const cloudUploads = toArray(cloudSettings.invoiceCustomizer?.uploadsLibrary);
      const uploadKey = (u) => (u && (u.id !== undefined ? u.id : u.name));
      const withId = (arr) => arr.filter(u => u && typeof u === 'object').map(u => (u.id !== undefined ? u : { ...u, id: u.name }));
      const mergedUploads = mergeById(withId(localUploads), withId(cloudUploads), tombs, 'upl', (l, c) => c)
        .filter(u => uploadKey(u) !== undefined);

      const localElements = toArray(this.settings?.invoiceCustomizer?.canvasElements);
      const cloudElements = toArray(cloudSettings.invoiceCustomizer?.canvasElements);
      const mergedElements = localElements.length > 0 && cloudElements.length === 0 ? localElements : (cloudElements.length > 0 ? cloudElements : localElements);

      // ----- Beta invoice templates (keyed by name; names normalised so "a/b" and "a_b" are the same template) -----
      let localSavedBeta = {};
      try { localSavedBeta = JSON.parse(localStorage.getItem('inv-custom-templates') || '{}') || {}; } catch (_) {}
      const localBeta = { ...(this.settings?.betaInvoiceTemplates || {}), ...localSavedBeta };
      const cloudBeta = cloudSettings.betaInvoiceTemplates || cloudSettings.betaTemplates || {};
      const groups = new Map();
      Object.keys(cloudBeta).forEach(k => {
        groups.set(tombKey(k), { cloudName: k, cloud: cloudBeta[k] });
      });
      Object.keys(localBeta).forEach(k => {
        const n = tombKey(k);
        const g = groups.get(n) || {};
        g.localName = k; g.local = localBeta[k];
        groups.set(n, g);
      });
      const mergedBetaTemplates = {};
      groups.forEach((g, n) => {
        const templateName = g.localName || g.cloudName || n;
        if (this.isTemplateDeleted(templateName)) return; // permanently deleted
        let chosen;
        if (g.cloud !== undefined && g.local !== undefined) {
          const lr = parseTomb(localTombs[`tpl:${n}`]);
          const cr = parseTomb(cloudTombs[`tpl:${n}`]);
          const isActiveTpl = (this.settings?.activeBetaTemplate === templateName || this.settings?.activeBetaTemplate === g.localName || this.settings?.activeBetaTemplate === g.cloudName);
          const activeTime = isActiveTpl ? Number(this.settings?.activeBetaDesignUpdatedAt || 0) : 0;
          const localTime = Math.max(lr && lr.state === 'A' ? lr.t : 0, activeTime);
          const cloudTime = cr && cr.state === 'A' ? cr.t : 0;
          const localNewer = localTime > 0 && localTime >= cloudTime;
          // Prefer local if newer, or if actively being worked on, or if cloud data has fewer elements
          if (localNewer || isActiveTpl) {
            chosen = g.local;
          } else if (Array.isArray(g.local) && g.local.length > 0 && (!Array.isArray(g.cloud) || g.cloud.length === 0)) {
            chosen = g.local;
          } else {
            chosen = (cloudTime > 0 ? g.cloud : g.local);
          }
        } else {
          chosen = g.cloud !== undefined ? g.cloud : g.local;
        }
        if (chosen === null || chosen === undefined) return;
        const primaryKey = g.localName || g.cloudName || n;
        mergedBetaTemplates[primaryKey] = chosen;
        if (g.cloudName && g.cloudName !== primaryKey) {
          mergedBetaTemplates[g.cloudName] = chosen;
        }
        if (g.localName && g.localName !== primaryKey) {
          mergedBetaTemplates[g.localName] = chosen;
        }
      });

      // Guarantee any non-deleted localSavedBeta items are preserved under their original keys
      Object.keys(localSavedBeta).forEach(k => {
        if (!this.isTemplateDeleted(k) && (!mergedBetaTemplates[k] || (Array.isArray(localSavedBeta[k]) && localSavedBeta[k].length > 0 && Array.isArray(mergedBetaTemplates[k]) && mergedBetaTemplates[k].length === 0))) {
          mergedBetaTemplates[k] = localSavedBeta[k];
        }
      });

      if (this._betaTplCacheTimer) clearTimeout(this._betaTplCacheTimer);
      this._betaTplCacheTimer = setTimeout(() => {
        this._betaTplCacheTimer = null;
        try {
          localStorage.setItem('inv-custom-templates', JSON.stringify(this.settings?.betaInvoiceTemplates || mergedBetaTemplates));
        } catch (_) {}
      }, 1000);

      // Check if local has a more recent activeBetaDesign than cloud (protect against hard refresh override)
      let localActiveDesign = this.settings?.activeBetaDesign;
      let localActiveTpl = this.settings?.activeBetaTemplate;
      let localActiveTime = Number(this.settings?.activeBetaDesignUpdatedAt || 0);
      try {
        const rawLocal = localStorage.getItem('inv-design');
        const rawTpl = localStorage.getItem('inv-design-tpl');
        const rawTime = Number(localStorage.getItem('inv-design-time') || 0);
        if (rawLocal) {
          const parsedLocal = JSON.parse(rawLocal);
          if (Array.isArray(parsedLocal) && parsedLocal.length > 0) {
            if (rawTime >= localActiveTime || !localActiveDesign) {
              localActiveDesign = parsedLocal;
              if (rawTpl) localActiveTpl = rawTpl;
              localActiveTime = Math.max(localActiveTime, rawTime);
            }
          }
        }
      } catch (_) {}

      const cloudActiveTime = Number(cloudSettings.activeBetaDesignUpdatedAt || 0);
      const useLocal = Array.isArray(localActiveDesign) && localActiveDesign.length > 0 && (localActiveTime >= cloudActiveTime || !cloudSettings.activeBetaDesign);

      const resolvedActiveDesign = useLocal ? localActiveDesign : (cloudSettings.activeBetaDesign || localActiveDesign || null);
      const resolvedActiveTpl = useLocal ? (localActiveTpl || cloudSettings.activeBetaTemplate || 'sample') : (cloudSettings.activeBetaTemplate || localActiveTpl || 'sample');
      const resolvedActiveTime = Math.max(localActiveTime, cloudActiveTime);

      let localQuotationTpl = this.settings?.quotationTemplate;
      let localDefaultQuotationTpl = this.settings?.defaultQuotationTemplate;
      let localDefaultInvTpl = this.settings?.defaultInvoiceTemplate;
      let localInvoiceTpl = this.settings?.invoiceTemplate;
      try {
        const rawDefInv = localStorage.getItem('tts_default_inv_tpl');
        if (rawDefInv !== null && rawDefInv !== undefined && rawDefInv !== '') {
          localDefaultInvTpl = rawDefInv;
          localInvoiceTpl = rawDefInv;
        }
        const rawDefQuote = localStorage.getItem('tts_default_quote_tpl');
        if (rawDefQuote !== null && rawDefQuote !== undefined && rawDefQuote !== '') {
          localQuotationTpl = rawDefQuote;
          localDefaultQuotationTpl = rawDefQuote;
        }
      } catch (_) {}

      let localAllowedInv = this.settings?.allowedInvoiceTemplates;
      if (!Array.isArray(localAllowedInv)) {
        try {
          const raw = localStorage.getItem('tts_allowed_inv_tpls');
          if (raw) localAllowedInv = JSON.parse(raw);
        } catch (_) {}
      }
      let localAllowedQuote = this.settings?.allowedQuotationTemplates;
      if (!Array.isArray(localAllowedQuote)) {
        try {
          const raw = localStorage.getItem('tts_allowed_quote_tpls');
          if (raw) localAllowedQuote = JSON.parse(raw);
        } catch (_) {}
      }

      // Resolve timestamp conflict: check whether explicit local settings are strictly fresher than cloud
      const localSettingsTime = Date.parse(this.settings?.updatedAt) || 0;
      const cloudSettingsTime = Math.max(
        Date.parse(cloudSettings?.updatedAt) || 0,
        Date.parse(cloudData?.updatedAt) || 0
      );
      const localSettingsNewer = localSettingsTime > 0 && localSettingsTime > cloudSettingsTime;

      // Base settings merge: if local settings are newer, local modifications win over stale cloud snapshots.
      const baseSettings = localSettingsNewer
        ? { ...DEFAULT_SETTINGS, ...cloudSettings, ...(this.settings || {}) }
        : { ...DEFAULT_SETTINGS, ...(this.settings || {}), ...cloudSettings };

      this.settings = {
        ...baseSettings,
        invoiceCustomizer: {
          ...(DEFAULT_SETTINGS.invoiceCustomizer || {}),
          ...(this.settings?.invoiceCustomizer || {}),
          ...(cloudSettings.invoiceCustomizer || {}),
          uploadsLibrary: mergedUploads,
          canvasElements: (resolvedActiveDesign && resolvedActiveDesign.length > 0) ? resolvedActiveDesign : mergedElements
        },
        betaInvoiceTemplates: mergedBetaTemplates,
        activeBetaTemplate: resolvedActiveTpl,
        activeBetaDesign: resolvedActiveDesign,
        activeBetaDesignUpdatedAt: resolvedActiveTime,
        customTemplates: mergedTemplates,
        deletedIds: tombs
      };

      // Ensure dual alias keys remain populated on store.settings
      if (this.settings.address && !this.settings.companyAddress) this.settings.companyAddress = this.settings.address;
      if (this.settings.companyAddress && !this.settings.address) this.settings.address = this.settings.companyAddress;
      if (this.settings.phone && !this.settings.companyPhone) this.settings.companyPhone = this.settings.phone;
      if (this.settings.companyPhone && !this.settings.phone) this.settings.phone = this.settings.companyPhone;
      if (this.settings.email && !this.settings.companyEmail) this.settings.companyEmail = this.settings.email;
      if (this.settings.companyEmail && !this.settings.email) this.settings.email = this.settings.companyEmail;
      if (this.settings.branches && !this.settings.companyBranches) this.settings.companyBranches = this.settings.branches;
      if (this.settings.companyBranches && !this.settings.branches) this.settings.branches = this.settings.companyBranches;
      if (this.settings.regNo && !this.settings.companyRegNumber) this.settings.companyRegNumber = this.settings.regNo;
      if (this.settings.companyRegNumber && !this.settings.regNo) this.settings.regNo = this.settings.companyRegNumber;
      if (this.settings.companyName && !this.settings.compName) this.settings.compName = this.settings.companyName;
      if (this.settings.compName && !this.settings.companyName) this.settings.companyName = this.settings.compName;
      if (this.settings.tagline && !this.settings.companyTagline) this.settings.companyTagline = this.settings.tagline;
      if (this.settings.companyTagline && !this.settings.tagline) this.settings.tagline = this.settings.companyTagline;

      // Note: Do NOT trigger syncCloud() inside applyCloudData — doing so causes a continuous write-read echo storm.

      // Protect explicit default invoice template selection from being overridden by stale cloud defaults
      if (localDefaultInvTpl !== undefined && localDefaultInvTpl !== null && localDefaultInvTpl !== '') {
        this.settings.defaultInvoiceTemplate = localDefaultInvTpl;
      }
      if (localInvoiceTpl !== undefined && localInvoiceTpl !== null && localInvoiceTpl !== '') {
        this.settings.invoiceTemplate = localInvoiceTpl;
      }

      // Protect explicit local quotation template selection from being overridden by stale cloud defaults
      if (localQuotationTpl !== undefined && localQuotationTpl !== null && localQuotationTpl !== '') {
        this.settings.quotationTemplate = localQuotationTpl;
      }
      if (localDefaultQuotationTpl !== undefined && localDefaultQuotationTpl !== null && localDefaultQuotationTpl !== '') {
        this.settings.defaultQuotationTemplate = localDefaultQuotationTpl;
      }

      // Protect local template visibility checklist from being wiped or overridden by cloud snapshot
      if (Array.isArray(localAllowedInv)) {
        this.settings.allowedInvoiceTemplates = localAllowedInv;
      } else if (Array.isArray(cloudSettings.allowedInvoiceTemplates)) {
        this.settings.allowedInvoiceTemplates = cloudSettings.allowedInvoiceTemplates;
      }

      if (Array.isArray(localAllowedQuote)) {
        this.settings.allowedQuotationTemplates = localAllowedQuote;
      } else if (Array.isArray(cloudSettings.allowedQuotationTemplates)) {
        this.settings.allowedQuotationTemplates = cloudSettings.allowedQuotationTemplates;
      }

      this.syncBetaTemplatesToCustomTemplates(false);
    } else {
      if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
      this.settings.customTemplates = mergedTemplates;
      this.settings.deletedIds = tombs;
      this.syncBetaTemplatesToCustomTemplates(false);
    }

    if (cloudData.categories !== undefined) {
      const cats = toArray(cloudData.categories);
      if (cats.length > 0) {
        cats.forEach(cloudCat => {
          const localCat = (this.categories || []).find(c => c.id === cloudCat.id);
          if (localCat && localCat.invoiceTemplate && !cloudCat.invoiceTemplate) {
            cloudCat.invoiceTemplate = localCat.invoiceTemplate;
          }
        });
        this.categories = cats;
      }
    }
    if (cloudData.users !== undefined) {
      let deletedUsers = [];
      try { deletedUsers = JSON.parse(localStorage.getItem('tts_deleted_users') || '[]'); } catch (_) {}
      const u = toArray(cloudData.users).filter(usr => usr && !isLegacyBlockedEmail(usr.email) && !deletedUsers.includes((usr.email || '').toLowerCase().trim()));
      if (u.length > 0) this.users = u;
    }
    if (cloudData.superAdmins !== undefined) {
      let localSa = [];
      try { localSa = JSON.parse(localStorage.getItem('tts_super_admins') || '[]'); } catch (_) {}
      const mergedSa = Array.from(new Set([
        ...toArray(cloudData.superAdmins).map(e => String(e || '').toLowerCase().trim()),
        ...toArray(localSa).map(e => String(e || '').toLowerCase().trim())
      ])).filter(e => Boolean(e) && !isLegacyBlockedEmail(e) && !this.isSuperAdminDeleted(e, tombs));
      if (mergedSa.length > 0) this.superAdmins = mergedSa;
    }
    if (cloudData.primaryAdmins !== undefined) {
      const pa = toArray(cloudData.primaryAdmins).filter(e => !isLegacyBlockedEmail(e) && !this.isSuperAdminDeleted(e, tombs));
      if (pa.length > 0) this.primaryAdmins = pa;
    } else if (cloudSettings && cloudSettings.primaryAdmins !== undefined) {
      const pa = toArray(cloudSettings.primaryAdmins).filter(e => !isLegacyBlockedEmail(e) && !this.isSuperAdminDeleted(e, tombs));
      if (pa.length > 0) this.primaryAdmins = pa;
    }
    if (cloudData.auditLogs !== undefined) {
      this.auditLogs = toArray(cloudData.auditLogs).filter(l => l && !isLegacyBlockedEmail(l.userEmail));
    }
    if (cloudData.userPresences && typeof cloudData.userPresences === 'object') {
      this.userPresences = cloudData.userPresences;
    }
    this.sanitizeLegacyAccountsAndSettings();
    try { this.recalculateAllStudentAttendancePercentages(); } catch (_) {}
    this.syncAllBranchCoachesToStudents();
    this.syncAllBranchStudentsToSchedules();
    this.repairLegacyInvoiceDates();
    // Merging is not a user deletion — re-baseline so nothing gets tombstoned by accident.
    this._snapshotKnownIds();
  }

  sanitizeLegacyAccountsAndSettings() {
    // 1. Clean superAdmins & primaryAdmins
    this.superAdmins = toArray(this.superAdmins || DEFAULT_SUPER_ADMINS)
      .map(e => String(e || '').toLowerCase().trim())
      .filter(e => Boolean(e) && !isLegacyBlockedEmail(e) && !this.isSuperAdminDeleted(e));
    this.primaryAdmins = toArray(this.primaryAdmins || DEFAULT_PRIMARY_ADMINS)
      .map(e => String(e || '').toLowerCase().trim())
      .filter(e => Boolean(e) && !isLegacyBlockedEmail(e) && !this.isSuperAdminDeleted(e));
    ROOT_MASTER_ADMINS.forEach(rm => {
      if (!this.superAdmins.includes(rm)) this.superAdmins.unshift(rm);
      if (!this.primaryAdmins.includes(rm)) this.primaryAdmins.unshift(rm);
    });

    // 2. Clean users array
    this.users = toArray(this.users || DEFAULT_USERS).filter(u => u && !isLegacyBlockedEmail(u.email));
    if (this.users.length === 0) {
      this.users = JSON.parse(JSON.stringify(DEFAULT_USERS));
    }

    // 3. Clean currentUser if legacy
    if (this.currentUser && (isLegacyBlockedEmail(this.currentUser.email) || /tech\s*tribe/i.test(String(this.currentUser.name || '')))) {
      this.currentUser = signSessionUser(JSON.parse(JSON.stringify(DEFAULT_USERS[0])));
      this.saveCurrentUserSession(this.currentUser);
    }

    // 4. Clean userPresences
    if (this.userPresences && typeof this.userPresences === 'object') {
      Object.keys(this.userPresences).forEach(k => {
        const p = this.userPresences[k];
        if (isLegacyBlockedEmail(k) || (p && (isLegacyBlockedEmail(p.email) || /tech\s*tribe|oshadha/i.test(String(p.name || ''))))) {
          delete this.userPresences[k];
        }
      });
      try {
        if (typeof localStorage !== 'undefined') {
          safeLocalStorageSet('tts_user_presences_v2', this.userPresences);
        }
      } catch (_) {}
    }

    // 5. Strip legacy mockup seed records if any cached IndexedDB/localStorage snapshot still contains them
    const isMockSeedId = (id) => /^(prod-chess-|br-colombo-hq$|br-kandy-royal$|br-galle-southern$|coach-0[1-4]$|stu-00\d$|trn-2026-0[12]$|att-2026-11-(?:08|15)-(?:colombo|kandy|galle)$|cls-auto-|ord-mock-|qt-mock-)/i.test(String(id || ''));
    if (Array.isArray(this.products)) this.products = this.products.filter(x => x && !isMockSeedId(x.id));
    if (Array.isArray(this.customers)) this.customers = this.customers.filter(x => x && !isMockSeedId(x.id));
    if (Array.isArray(this.branches)) this.branches = this.branches.filter(x => x && !isMockSeedId(x.id));
    if (Array.isArray(this.coaches)) this.coaches = this.coaches.filter(x => x && !isMockSeedId(x.id));
    if (Array.isArray(this.tournaments)) this.tournaments = this.tournaments.filter(x => x && !isMockSeedId(x.id));
    if (Array.isArray(this.attendanceSessions)) this.attendanceSessions = this.attendanceSessions.filter(x => x && !isMockSeedId(x.id));
    if (Array.isArray(this.classSchedules)) this.classSchedules = this.classSchedules.filter(x => x && !isMockSeedId(x.id));
    if (Array.isArray(this.orders)) this.orders = this.orders.filter(x => x && !isMockSeedId(x.id));
    if (Array.isArray(this.quotations)) this.quotations = this.quotations.filter(x => x && !isMockSeedId(x.id));

    // 6. Clean legacy settings values if they match Tech Tribe defaults
    if (this.settings && typeof this.settings === 'object') {
      const legacyStrings = {
        regNo: ['250929044', '250929044-T', '250929044-E', 'REG NO : 250929044'],
        companyRegNumber: ['250929044', '250929044-T', '250929044-E', 'REG NO : 250929044'],
        address: ['No.79/41 C, Ariyajothi Mawatha, Hittetiya west, Matara.'],
        companyAddress: ['No.79/41 C, Ariyajothi Mawatha, Hittetiya west, Matara.'],
        branches: ['Branches: Malabe, Minuwangoda, Anuradhapura', 'Branches: Colombo, Mirissa, Kandy, Ella', 'Branches: Colombo, Matara, Galle, Negombo'],
        companyBranches: ['Branches: Malabe, Minuwangoda, Anuradhapura'],
        phone: ['0740116828 / 0711116828'],
        companyPhone: ['0740116828 / 0711116828'],
        bankAccountName: ['O V LIYANAGE'],
        bankAccountNumber: ['80154613'],
        bankName: ['BANK OF CEYLON - MATARA'],
        signatoryTitle: ['[Founder/ Solution Architect]', '[Managing Director / Travel Curator]', '[Creative Director / Production Lead]'],
        tagline: ['FOR ALL KIND OF IT & DIGITAL SOLUTIONS ENHANCED POWER WITH ARTIFICIAL INTELLIGENCE'],
        companyTagline: ['FOR ALL KIND OF IT & DIGITAL SOLUTIONS ENHANCED POWER WITH ARTIFICIAL INTELLIGENCE']
      };
      Object.keys(legacyStrings).forEach(field => {
        const val = String(this.settings[field] || '').trim();
        if (legacyStrings[field].some(leg => leg.toLowerCase() === val.toLowerCase())) {
          this.settings[field] = '';
        }
      });
      if (isLegacyBlockedEmail(this.settings.email)) this.settings.email = '';
      if (isLegacyBlockedEmail(this.settings.companyEmail)) this.settings.companyEmail = '';
      if (String(this.settings.invoicePrefix || '').startsWith('IN-TS-')) {
        this.settings.invoicePrefix = `INV-${new Date().getFullYear()}-`;
      }
      if (String(this.settings.quotationPrefix || '').startsWith('QT-TS-')) {
        this.settings.quotationPrefix = `QT-${new Date().getFullYear()}-`;
      }
      if (Array.isArray(this.settings.primaryAdmins)) {
        this.settings.primaryAdmins = this.primaryAdmins;
      }
      // Upgrade any legacy Pro Knights logo, watermark, or brand references to Nintavur Chess Union
      if (/pro[\s_-]*knight/i.test(String(this.settings.companyName || ''))) {
        this.settings.companyName = 'NINTAVUR CHESS UNION';
      }
      if (/pro[\s_-]*knight/i.test(String(this.settings.compName || ''))) {
        this.settings.compName = 'NINTAVUR CHESS UNION';
      }
      ['logoUrl', 'companyLogoLeftUrl', 'watermarkUrl'].forEach(k => {
        if (/pro_knights_logo|group_of_company_logo|watermark\.jpeg/i.test(String(this.settings[k] || ''))) {
          this.settings[k] = '/assets/nintavur_chess_union_logo.png';
        }
      });
      if (this.settings.invoiceCustomizer && typeof this.settings.invoiceCustomizer === 'object') {
        ['logoUrl', 'watermarkUrl'].forEach(k => {
          if (/pro_knights_logo|group_of_company_logo|watermark\.jpeg/i.test(String(this.settings.invoiceCustomizer[k] || ''))) {
            this.settings.invoiceCustomizer[k] = '/assets/nintavur_chess_union_logo.png';
          }
        });
      }
      if (this.currentUser && (this.currentUser.avatar === 'PK' || /pro\s*knights/i.test(String(this.currentUser.name || '')))) {
        if (this.currentUser.avatar === 'PK') this.currentUser.avatar = 'NC';
        if (/pro\s*knights/i.test(String(this.currentUser.name || ''))) this.currentUser.name = 'Nintavur Chess Admin';
      }
      // Keep only the single Official Authentic A4 Print template
      this.settings.defaultInvoiceTemplate = 'tpl-official-authentic-a4';
      this.settings.quotationTemplate = 'tpl-official-authentic-a4';
      this.settings.allowedInvoiceTemplates = ['tpl-official-authentic-a4'];
      this.settings.allowedQuotationTemplates = ['tpl-official-authentic-a4'];
      if (this.settings.betaInvoiceTemplates && typeof this.settings.betaInvoiceTemplates === 'object') {
        const officialDesign = this.settings.betaInvoiceTemplates['Official Authentic A4 Print'];
        this.settings.betaInvoiceTemplates = officialDesign ? { 'Official Authentic A4 Print': officialDesign } : {};
      }
    }

    try {
      localStorage.setItem('tts_super_admins', JSON.stringify(this.superAdmins));
      localStorage.setItem('tts_primary_admins', JSON.stringify(this.primaryAdmins));
      localStorage.removeItem('inv-custom-templates');
      localStorage.removeItem('tts_allowed_inv_tpls');
      localStorage.removeItem('tts_allowed_quote_tpls');
    } catch (_) {}
  }


  repairLegacyInvoiceDates() {
    let repaired = false;
    (this.orders || []).forEach(order => {
      if (order.date && (order.date.includes('06:30:00.000Z') || order.date.includes('T12:00:00') || order.date.includes('T00:00:00'))) {
        if (order.id && order.id.startsWith('ord-')) {
          const rawTs = parseInt(order.id.replace('ord-', ''), 10);
          if (!isNaN(rawTs) && rawTs > 1700000000000) {
            const nextDate = new Date(rawTs).toISOString();
            if (nextDate !== order.date) {
              order.date = nextDate;
              repaired = true;
            }
          }
        }
      }
    });
    (this.quotations || []).forEach(quote => {
      if (quote.date && (quote.date.includes('06:30:00.000Z') || quote.date.includes('T12:00:00') || quote.date.includes('T00:00:00'))) {
        if (quote.id && quote.id.startsWith('quot-')) {
          const rawTs = parseInt(quote.id.replace('quot-', ''), 10);
          if (!isNaN(rawTs) && rawTs > 1700000000000) {
            const nextDate = new Date(rawTs).toISOString();
            if (nextDate !== quote.date) {
              quote.date = nextDate;
              repaired = true;
            }
          }
        }
      }
    });
    if (repaired && this._firebaseReady && Date.now() - (this._lastLegacyDateRepairAt || 0) > 60000) {
      this._lastLegacyDateRepairAt = Date.now();
      this.syncCloud();
    }
  }

  ensureA4PortraitAndCustomizerFields() {
    if (!this.categories || !Array.isArray(this.categories) || this.categories.length === 0) {
      this.categories = DEFAULT_CATEGORIES;
    }
    // Upgrade legacy category invoiceTemplate IDs to modern system template IDs
    (this.categories || []).forEach(cat => {
      if (cat.invoiceTemplate === 'default_standard') cat.invoiceTemplate = 'tpl-sys-classic-navy';
      else if (cat.invoiceTemplate === 'cctv_security') cat.invoiceTemplate = 'tpl-sys-cctv-dark';
      else if (cat.invoiceTemplate === 'laptop_computer') cat.invoiceTemplate = 'tpl-sys-laptop-indigo';
      else if (cat.invoiceTemplate === 'office_machine') cat.invoiceTemplate = 'tpl-sys-emerald-corp';
    });
  }

  async syncCloud() {
    if (!this.isOnline) return;
    const currentNamespace = this.getDbNamespace();
    try {
      const now = new Date().toISOString();
      this._markOwnTimestamp(now);
      const sysMeta = this.getSystemMeta();
      const success = await syncToFirestore({
        updatedAt: now,
        system: sysMeta.system || "NINTAVUR CHESS UNION ERP",
        products: toArray(this.products),
        customers: toArray(this.customers),
        branches: toArray(this.branches),
        coaches: toArray(this.coaches),
        tournaments: toArray(this.tournaments),
        attendanceSessions: toArray(this.attendanceSessions),
        coachAttendanceLogs: toArray(this.coachAttendanceLogs),
        coachPayments: toArray(this.coachPayments),
        ncuFundDonations: toArray(this.ncuFundDonations),
        expenses: toArray(this.expenses),
        profileChangeRequests: toArray(this.profileChangeRequests),
        feedbackMessages: toArray(this.feedbackMessages),
        notifications: toArray(this.notifications),
        goldenTickets: toArray(this.goldenTickets),
        classSchedules: toArray(this.classSchedules),
        suppliers: toArray(this.suppliers),
        purchases: toArray(this.purchases),
        orders: toArray(this.orders),
        recycleBin: toArray(this.recycleBin),
        settings: this.settings,
        customTemplates: toArray(this.settings?.customTemplates),
        categories: toArray(this.categories),
        quotations: toArray(this.quotations),
        payments: toArray(this.payments),
        users: toArray(this.users),
        superAdmins: toArray(this.getSuperAdmins()),
        primaryAdmins: toArray(this.getPrimaryAdmins()),
        auditLogs: toArray(this.auditLogs),
        userPresences: this.userPresences
      }, currentNamespace);
      this.isCloudSynced = success;
      this.notify();
    } catch (e) {
      this.isCloudSynced = false;
    this.profileLinked = null;
    this._stateHydrated = false;
    this._cloudBootstrapPromise = null;
    }
  }

  loadState() {
    this._stateHydrated = true;
    const sysDefaults = SYSTEM_DEFAULTS[this.activeSystem] || SYSTEM_DEFAULTS.solutions;
    const isPortalScoped = this.currentUser && (this.isStudent() || this.isCoach() || this.isBranchAdmin() || this.isGuest()) && !this.viewAsPreview && isCloudflareConfigured();
    if (isPortalScoped) {
      this._initMinimalLoggedOutState();
      this._stateHydrated = true;
      this._hydratePortalFastCache();
      return;
    }

    this.products = this._fastClone(DEFAULT_PRODUCTS);
    // Filter out any products that were deleted and tombstoned
    try {
      const rawState = localStorage.getItem(`tt_local_state_${this.activeSystem}`);
      const rawTombs = rawState ? JSON.parse(rawState)?.settings?.deletedIds : null;
      if (rawTombs) {
        this.products = this.products.filter(p => !isTombstoned(rawTombs, `prod:${p.id}`, p.updatedAt) && (!p.sku || !isTombstoned(rawTombs, `prod:${p.sku}`, p.updatedAt)));
      }
    } catch (_) {}
    this.customers = JSON.parse(JSON.stringify(DEFAULT_CUSTOMERS));
    this.orders = JSON.parse(JSON.stringify(DEFAULT_ORDERS));
    this.recycleBin = [];
    this.settings = JSON.parse(JSON.stringify(sysDefaults.settings || DEFAULT_SETTINGS));
    this.categories = JSON.parse(JSON.stringify(sysDefaults.categories || DEFAULT_CATEGORIES));
    this.quotations = JSON.parse(JSON.stringify(DEFAULT_QUOTATIONS));
    this.payments = JSON.parse(JSON.stringify(DEFAULT_PAYMENTS));
    this.users = JSON.parse(JSON.stringify(DEFAULT_USERS));
    this.superAdmins = JSON.parse(JSON.stringify(DEFAULT_SUPER_ADMINS));
    this.primaryAdmins = JSON.parse(JSON.stringify(DEFAULT_PRIMARY_ADMINS));
    this.suppliers = JSON.parse(JSON.stringify(DEFAULT_SUPPLIERS));
    this.purchases = [];
    this.branches = JSON.parse(JSON.stringify(DEFAULT_BRANCHES));
    this.coaches = JSON.parse(JSON.stringify(DEFAULT_COACHES));
    this.tournaments = JSON.parse(JSON.stringify(DEFAULT_TOURNAMENTS));
    this.attendanceSessions = JSON.parse(JSON.stringify(DEFAULT_ATTENDANCE));
    this.coachAttendanceLogs = [];
    this.coachPayments = [];
    this.ncuFundDonations = [];
    this.expenses = [];
    this.profileChangeRequests = [];
    this.feedbackMessages = [];
    this.classSchedules = JSON.parse(JSON.stringify(RESTORED_CLASS_SCHEDULES));

    // Restore user modifications from LocalStorage immediately (prevents reset on refresh)
    try {
      const cacheKey = `tt_local_state_${this.activeSystem}`;
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.settings) {
          this.settings = { ...this.settings, ...parsed.settings };
          if (this.settings.address && !this.settings.companyAddress) this.settings.companyAddress = this.settings.address;
          if (this.settings.phone && !this.settings.companyPhone) this.settings.companyPhone = this.settings.phone;
          if (this.settings.email && !this.settings.companyEmail) this.settings.companyEmail = this.settings.email;
          if (this.settings.branches && !this.settings.companyBranches) this.settings.companyBranches = this.settings.branches;
          if (this.settings.regNo && !this.settings.companyRegNumber) this.settings.companyRegNumber = this.settings.regNo;
          if (this.settings.companyName && !this.settings.compName) this.settings.compName = this.settings.companyName;
          if (this.settings.tagline && !this.settings.companyTagline) this.settings.companyTagline = this.settings.tagline;
          if (Array.isArray(parsed.settings.customTemplates) && parsed.settings.customTemplates.length > 0) {
            this.settings.customTemplates = parsed.settings.customTemplates;
          }
        }
        if (Array.isArray(parsed.customTemplates) && parsed.customTemplates.length > 0) {
          if (!this.settings) this.settings = {};
          this.settings.customTemplates = parsed.customTemplates;
        }
        if (Array.isArray(parsed.products) && parsed.products.length > 0) {
          this.products = parsed.products;
        }
        if (Array.isArray(parsed.customers) && parsed.customers.length > 0) this.customers = parsed.customers;
        if (Array.isArray(parsed.orders) && parsed.orders.length > 0) this.orders = parsed.orders;
        if (Array.isArray(parsed.quotations) && parsed.quotations.length > 0) this.quotations = parsed.quotations;
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) this.categories = parsed.categories;
        if (Array.isArray(parsed.recycleBin)) this.recycleBin = parsed.recycleBin;
        if (Array.isArray(parsed.payments) && parsed.payments.length > 0) this.payments = parsed.payments;
        if (Array.isArray(parsed.users) && parsed.users.length > 0) {
          this.users = parsed.users;
        }
        if (Array.isArray(parsed.superAdmins) && parsed.superAdmins.length > 0) {
          this.superAdmins = parsed.superAdmins;
        }
        if (Array.isArray(parsed.primaryAdmins) && parsed.primaryAdmins.length > 0) {
          this.primaryAdmins = parsed.primaryAdmins;
        }
        if (Array.isArray(parsed.suppliers)) {
          this.suppliers = parsed.suppliers.filter(s => s && s.id && !String(s.id).startsWith('supp-00'));
        }
        if (Array.isArray(parsed.purchases)) {
          this.purchases = parsed.purchases;
        }
        if (Array.isArray(parsed.branches) && parsed.branches.length > 0) {
          this.branches = parsed.branches;
        }
        if (Array.isArray(parsed.coaches) && parsed.coaches.length > 0) {
          this.coaches = parsed.coaches;
        }
        if (Array.isArray(parsed.tournaments) && parsed.tournaments.length > 0) {
          this.tournaments = parsed.tournaments;
        }
        if (Array.isArray(parsed.attendanceSessions) && parsed.attendanceSessions.length > 0) {
          this.attendanceSessions = parsed.attendanceSessions;
        }
        if (Array.isArray(parsed.coachAttendanceLogs)) {
          this.coachAttendanceLogs = parsed.coachAttendanceLogs;
        }
        if (Array.isArray(parsed.coachPayments)) {
          this.coachPayments = parsed.coachPayments;
        }
        if (Array.isArray(parsed.ncuFundDonations)) {
          this.ncuFundDonations = parsed.ncuFundDonations;
        }
        if (Array.isArray(parsed.expenses)) {
          this.expenses = parsed.expenses;
        }
        if (Array.isArray(parsed.profileChangeRequests)) {
          this.profileChangeRequests = parsed.profileChangeRequests;
        }
        if (Array.isArray(parsed.feedbackMessages)) {
          this.feedbackMessages = parsed.feedbackMessages;
        }
        if (Array.isArray(parsed.notifications)) {
          this.notifications = parsed.notifications;
        }
        if (Array.isArray(parsed.goldenTickets)) {
          this.goldenTickets = parsed.goldenTickets;
        }
        if (Array.isArray(parsed.classSchedules) && parsed.classSchedules.length > 0) {
          this.classSchedules = parsed.classSchedules;
        }
        if (parsed.updatedAt) this.lastSavedAt = parsed.updatedAt;
        // One-time production cleanup: strip legacy mockup records while preserving real data & settings
        try {
          if (!localStorage.getItem('ncu_prod_clean_v2')) {
            const isMockId = (id) => /^(prod-chess-|br-colombo-hq$|br-kandy-royal$|br-galle-southern$|coach-0[1-4]$|stu-00\d$|trn-2026-0[12]$|att-2026-11-(?:08|15)-(?:colombo|kandy|galle)$|cls-auto-|ord-mock-|qt-mock-)/i.test(String(id || ''));
            this.products = (this.products || []).filter(x => !isMockId(x?.id));
            this.customers = (this.customers || []).filter(x => !isMockId(x?.id));
            this.branches = (this.branches || []).filter(x => !isMockId(x?.id));
            this.coaches = (this.coaches || []).filter(x => !isMockId(x?.id));
            this.tournaments = (this.tournaments || []).filter(x => !isMockId(x?.id));
            this.attendanceSessions = (this.attendanceSessions || []).filter(x => !isMockId(x?.id));
            this.classSchedules = (this.classSchedules || []).filter(x => !isMockId(x?.id));
            this.orders = (this.orders || []).filter(x => !isMockId(x?.id));
            this.quotations = (this.quotations || []).filter(x => !isMockId(x?.id));
            try {
              const rawPersistOrd = localStorage.getItem('tts_orders_persistent_cache');
              if (rawPersistOrd) {
                const parsedOrd = JSON.parse(rawPersistOrd);
                if (Array.isArray(parsedOrd)) {
                  safeLocalStorageSet('tts_orders_persistent_cache', parsedOrd.filter(x => !isMockId(x?.id)));
                }
              }
            } catch (_) {}
            safeLocalStorageSet('ncu_prod_clean_v2', '1');
            safeLocalStorageSet('ncu_mock_seeded_v1', '1');
          }
        } catch (_) {}
        console.info(`[Store : ${this.activeSystem}]  Restored user modifications from browser storage.`);
        try { this.ensureStudentMonthlyFeeHistory(); } catch (_) {}
        try { this.recalculateAllStudentAttendancePercentages(); } catch (_) {}
        // Restore from instant persistent orders cache if any non-deleted order was created offline
        try {
          let activeTombs = this.settings?.deletedIds || {};
          try {
            const rawFastTombs = localStorage.getItem(`tts_deleted_tombstones_${this.activeSystem}`);
            if (rawFastTombs) activeTombs = mergeTombstones(activeTombs, JSON.parse(rawFastTombs));
          } catch (_) {}
          if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
          this.settings.deletedIds = activeTombs;

          const rawPersistentOrders = localStorage.getItem('tts_orders_persistent_cache');
          if (rawPersistentOrders) {
            const pOrders = JSON.parse(rawPersistentOrders);
            if (Array.isArray(pOrders) && pOrders.length > 0) {
              const alivePersistentOrders = pOrders.filter(po => po && po.id && !isTombstoned(activeTombs, `ord:${po.id}`, po.updatedAt));
              if (alivePersistentOrders.length !== pOrders.length) {
                safeLocalStorageSet('tts_orders_persistent_cache', alivePersistentOrders);
              }
              alivePersistentOrders.forEach(po => {
                if (!this.orders.some(o => o.id === po.id || o.invoiceNumber === po.invoiceNumber)) {
                  this.orders.unshift(po);
                  console.info(`[Store]  Restored offline invoice #${po.invoiceNumber} from instant persistent cache.`);
                }
              });
            }
          }
        } catch (_) {}
      } else {
        const cachedSettings = localStorage.getItem(`tt_local_settings_${this.activeSystem}`);
        if (cachedSettings) {
          const parsedSettings = JSON.parse(cachedSettings);
          this.settings = { ...this.settings, ...parsedSettings };
          if (Array.isArray(parsedSettings.customTemplates) && parsedSettings.customTemplates.length > 0) {
            this.settings.customTemplates = parsedSettings.customTemplates;
          }
        }
      }

      // Check for standalone cached products fallback (in case full state was too large for single key)
      const cachedProducts = localStorage.getItem(`tt_local_products_${this.activeSystem}`);
      if (cachedProducts) {
        try {
          const parsedProds = JSON.parse(cachedProducts);
          if (Array.isArray(parsedProds) && parsedProds.length > 0) {
            this.products = parsedProds;
          }
        } catch (_) {}
      }

      // Always restore custom product images from persistent dedicated cache
      const rawCustomImgs = localStorage.getItem('tts_custom_product_images');
      if (rawCustomImgs) {
        try {
          const customImgs = JSON.parse(rawCustomImgs);
          if (customImgs && typeof customImgs === 'object') {
            this.products.forEach(p => {
              if (p.imageUrl && p.imageUrl.trim() && p.imageUrl !== '/assets/thumb_cctv_camera.jpg') return;
              const savedImg = customImgs[p.id] || (p.sku ? customImgs[p.sku] : null);
              if (savedImg && savedImg.trim() && savedImg !== '/assets/thumb_cctv_camera.jpg') {
                p.imageUrl = savedImg;
              }
            });
          }
        } catch (_) {}
      }
    } catch (err) {
      console.warn('[Store] LocalStorage load note:', err);
    }

    // Direct restoration of allowed templates visibility checklist (shields against stale snapshots)
    try {
      const rawInv = localStorage.getItem('tts_allowed_inv_tpls');
      if (rawInv) {
        const parsed = JSON.parse(rawInv);
        if (Array.isArray(parsed)) {
          if (!this.settings) this.settings = {};
          this.settings.allowedInvoiceTemplates = parsed;
        }
      }
      const rawQuote = localStorage.getItem('tts_allowed_quote_tpls');
      if (rawQuote) {
        const parsed = JSON.parse(rawQuote);
        if (Array.isArray(parsed)) {
          if (!this.settings) this.settings = {};
          this.settings.allowedQuotationTemplates = parsed;
        }
      }

      // Direct restoration of assigned default templates (shields against stale snapshots)
      const rawDefInv = localStorage.getItem('tts_default_inv_tpl');
      if (rawDefInv !== null && rawDefInv !== undefined && rawDefInv !== '') {
        if (!this.settings) this.settings = {};
        this.settings.defaultInvoiceTemplate = rawDefInv;
        this.settings.invoiceTemplate = rawDefInv;
      }
      const rawDefQuote = localStorage.getItem('tts_default_quote_tpl');
      if (rawDefQuote !== null && rawDefQuote !== undefined && rawDefQuote !== '') {
        if (!this.settings) this.settings = {};
        this.settings.quotationTemplate = rawDefQuote;
        this.settings.defaultQuotationTemplate = rawDefQuote;
      }
      const cachedUsers = localStorage.getItem('tts_users');
      if (cachedUsers) {
        const parsed = JSON.parse(cachedUsers);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.users = parsed;
        }
      }
      const cachedSuper = localStorage.getItem('tts_super_admins');
      if (cachedSuper) {
        const parsed = JSON.parse(cachedSuper);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.superAdmins = parsed;
        }
      }
      const cachedPrimary = localStorage.getItem('tts_primary_admins');
      if (cachedPrimary) {
        const parsed = JSON.parse(cachedPrimary);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.primaryAdmins = parsed;
        }
      } else if (this.settings && Array.isArray(this.settings.primaryAdmins) && this.settings.primaryAdmins.length > 0) {
        this.primaryAdmins = this.settings.primaryAdmins;
      }
    } catch (_) {}

    // Filter out any super admins marked deleted or legacy blocked and enforce ROOT_MASTER_ADMINS priority order
    this.superAdmins = (this.superAdmins || DEFAULT_SUPER_ADMINS).filter(e => !isLegacyBlockedEmail(e) && !this.isSuperAdminDeleted(e));
    this.primaryAdmins = (this.primaryAdmins || DEFAULT_PRIMARY_ADMINS).filter(e => !isLegacyBlockedEmail(e) && !this.isSuperAdminDeleted(e));
    ROOT_MASTER_ADMINS.forEach(rm => {
      if (!this.superAdmins.some(e => (e || '').toLowerCase().trim() === rm)) this.superAdmins.push(rm);
      if (!this.primaryAdmins.some(e => (e || '').toLowerCase().trim() === rm)) this.primaryAdmins.push(rm);
    });
    const sortAdminList = (arr) => {
      const copy = [...(arr || [])];
      copy.sort((a, b) => {
        const cleanA = (a || '').toLowerCase().trim();
        const cleanB = (b || '').toLowerCase().trim();
        const idxA = ROOT_MASTER_ADMINS.indexOf(cleanA);
        const idxB = ROOT_MASTER_ADMINS.indexOf(cleanB);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return 0;
      });
      return copy;
    };
    this.superAdmins = sortAdminList(this.superAdmins);
    this.primaryAdmins = sortAdminList(this.primaryAdmins);
    this.sanitizeLegacyAccountsAndSettings();

    // Enforce tombstone filtering across all locally restored collections so deleted records never flash or resurrect on refresh
    try {
      const rawFastTombs = localStorage.getItem(`tts_deleted_tombstones_${this.activeSystem}`);
      if (rawFastTombs) {
        if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
        this.settings.deletedIds = mergeTombstones(this.settings.deletedIds || {}, JSON.parse(rawFastTombs));
      }
    } catch (_) {}
    const startupTombs = this.settings?.deletedIds || {};
    this.orders = toArray(this.orders).filter(o => !o?.id || !isTombstoned(startupTombs, `ord:${o.id}`, o.updatedAt));
    this.quotations = toArray(this.quotations).filter(q => !q?.id || !isTombstoned(startupTombs, `quo:${q.id}`, q.updatedAt));
    this.products = toArray(this.products).filter(p => !p?.id || (!isTombstoned(startupTombs, `prod:${p.id}`, p.updatedAt) && (!p.sku || !isTombstoned(startupTombs, `prod:${p.sku}`, p.updatedAt))));
    this.customers = toArray(this.customers).filter(c => !c?.id || !isTombstoned(startupTombs, `cust:${c.id}`, c.updatedAt));
    this.payments = toArray(this.payments).filter(p => !p?.id || !isTombstoned(startupTombs, `pay:${p.id}`, p.updatedAt));

    this.chatThreads = [];
    this.activeThreadId = null;
    this.ensureChatThreads();
    this.ensureA4PortraitAndCustomizerFields();
    this.syncAllBranchCoachesToStudents();
    this.syncAllBranchStudentsToSchedules();
    this._snapshotKnownIds();
    console.info(`[Store : ${this.activeSystem}]  State loaded with user persistence.`);
  }

  ensureChatThreads() {
    if (!Array.isArray(this.chatThreads) || this.chatThreads.length === 0) {
      this.chatThreads = [
        {
          id: 'thread-default',
          title: 'AI ERP Assistant',
          createdAt: new Date().toISOString(),
          messages: [
            {
              id: 'msg-welcome',
              sender: 'assistant',
              text: 'Hello! I am your AI ERP Assistant. How can I help you manage your inventory, sales, quotations, or store settings today?',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ]
        }
      ];
      this.activeThreadId = 'thread-default';
    }
    if (!this.activeThreadId || !this.chatThreads.some(t => t.id === this.activeThreadId)) {
      this.activeThreadId = this.chatThreads[0].id;
    }
  }

  createChatThread(title = 'New AI Chat') {
    const newThread = {
      id: 'thread-' + Date.now(),
      title: title,
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: 'msg-' + Date.now(),
          sender: 'assistant',
          text: 'New chat session started. Ask me anything about your stock, revenue, or store features!',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]
    };
    this.chatThreads.unshift(newThread);
    this.activeThreadId = newThread.id;
    this.persist(false);
    this.notify();
    return newThread;
  }

  deleteChatThread(threadId) {
    if (this.chatThreads.length <= 1) {
      const thread = this.chatThreads.find(t => t.id === threadId);
      if (thread) {
        thread.messages = [
          {
            id: 'msg-' + Date.now(),
            sender: 'assistant',
            text: 'Chat history cleared. How can I assist you?',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ];
      }
    } else {
      this.chatThreads = this.chatThreads.filter(t => t.id !== threadId);
      if (this.activeThreadId === threadId) {
        this.activeThreadId = this.chatThreads[0].id;
      }
    }
    this.persist(false);
    this.notify();
  }

  selectChatThread(threadId) {
    if (this.chatThreads.some(t => t.id === threadId)) {
      this.activeThreadId = threadId;
      this.notify();
    }
  }

  addMessageToThread(threadId, messageObj) {
    const thread = this.chatThreads.find(t => t.id === threadId);
    if (thread) {
      thread.messages.push(messageObj);
      if (thread.title === 'New AI Chat' && messageObj.sender === 'user') {
        thread.title = messageObj.text.slice(0, 22) + (messageObj.text.length > 22 ? '...' : '');
      }
      this.persist(false);
      this.notify();
    }
  }

  ensureA4PortraitAndCustomizerFields() {
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.invoiceCustomizer) {
      this.settings.invoiceCustomizer = { ...DEFAULT_SETTINGS.invoiceCustomizer };
    }
    if (!this.categories || !Array.isArray(this.categories) || this.categories.length === 0) {
      this.categories = DEFAULT_CATEGORIES;
    }
    // Upgrade legacy category invoiceTemplate IDs to modern template IDs
    (this.categories || []).forEach(cat => {
      if (cat.invoiceTemplate === 'default_standard') cat.invoiceTemplate = 'tpl-sys-classic-navy';
      else if (cat.invoiceTemplate === 'cctv_security') cat.invoiceTemplate = 'tpl-sys-cctv-dark';
      else if (cat.invoiceTemplate === 'laptop_computer') cat.invoiceTemplate = 'tpl-sys-laptop-indigo';
      else if (cat.invoiceTemplate === 'office_machine') cat.invoiceTemplate = 'tpl-sys-emerald-corp';
      else if (cat.invoiceTemplate === 'tpl-tech-tribe-official-final') cat.invoiceTemplate = 'tpl-official-authentic-a4';
    });
    if (this.settings && this.settings.quotationTemplate === 'tpl-tech-tribe-official-final') {
      this.settings.quotationTemplate = 'tpl-official-authentic-a4';
    }
    if (this.settings && this.settings.defaultQuotationTemplate === 'tpl-tech-tribe-official-final') {
      this.settings.defaultQuotationTemplate = 'tpl-official-authentic-a4';
    }
    const ic = this.settings.invoiceCustomizer;
    // Default paper size strictly to A4 portrait
    if (!ic.paperSize || ic.paperSize === 'a4_landscape') {
      ic.paperSize = 'a4_portrait';
    }
    if (!Array.isArray(ic.canvasElements)) ic.canvasElements = [];
    if (!Array.isArray(ic.uploadsLibrary)) ic.uploadsLibrary = [];
    if (!ic.textStyles || typeof ic.textStyles !== 'object') ic.textStyles = {};
    if (ic.watermarkOpacity === undefined) ic.watermarkOpacity = 0.08;
    if (ic.watermarkSize === undefined) ic.watermarkSize = 420;
    if (ic.watermarkRotation === undefined) ic.watermarkRotation = -20;
    if (ic.watermarkOffsetX === undefined) ic.watermarkOffsetX = 0;
    if (ic.watermarkOffsetY === undefined) ic.watermarkOffsetY = 0;
    if (!ic.watermarkUrl || ic.watermarkUrl === '/assets/excel_invoice_img_1.png') {
      ic.watermarkUrl = '/assets/watermark.jpeg';
    }
    if (ic.stampRotation === undefined) ic.stampRotation = -12;
    if (ic.logoRotation === undefined) ic.logoRotation = 0;
    if (ic.signatureRotation === undefined) ic.signatureRotation = 0;
    if (!ic.footerImageUrl) ic.footerImageUrl = '/assets/invoice_footer.png';
    if (ic.showBrandLogos === undefined) ic.showBrandLogos = true;
    ic.showStamp = false;
    ic.showSignature = false;

    // Ensure termsList in invoiceCustomizer and all custom templates stays in sync with global settings
    if (Array.isArray(this.settings.termsList) && this.settings.termsList.length > 0) {
      if (ic) {
        ic.customTermsList = [...this.settings.termsList];
        ic.termsList = [...this.settings.termsList];
        delete ic.termsCustomHtml;
      }
      if (Array.isArray(this.settings.customTemplates)) {
        this.settings.customTemplates.forEach(t => {
          if (t.config) {
            t.config.termsList = [...this.settings.termsList];
            t.config.customTermsList = [...this.settings.termsList];
            delete t.config.termsCustomHtml;
          }
        });
      }
    }

    const currentYear = new Date().getFullYear();
    if (!this.settings.invoicePrefix || this.settings.invoicePrefix === '100/02/' || this.settings.invoicePrefix.startsWith(`IN-${currentYear}-`) || !this.settings.invoicePrefix.startsWith(`IN-TS-${currentYear}-`)) {
      this.settings.invoicePrefix = `IN-TS-${currentYear}-`;
    }
    if (!this.settings.quotationPrefix || this.settings.quotationPrefix === 'QT-2026/' || this.settings.quotationPrefix.startsWith(`QT-${currentYear}-`) || !this.settings.quotationPrefix.startsWith(`QT-TS-${currentYear}-`)) {
      this.settings.quotationPrefix = `QT-TS-${currentYear}-`;
    }

    const sanitizeCustomConfig = (cfg) => {
      if (!cfg) return;
      if (cfg.customTextValues && cfg.customTextValues.docNumberVal) {
        if (!String(cfg.customTextValues.docNumberVal).startsWith('IN-') && !String(cfg.customTextValues.docNumberVal).startsWith('QT-')) {
          delete cfg.customTextValues.docNumberVal;
        }
      }
    };
    sanitizeCustomConfig(this.settings.invoiceCustomizer);
    if (Array.isArray(this.settings.customTemplates)) {
      this.settings.customTemplates.forEach(t => sanitizeCustomConfig(t.config));
    }

    this.syncBetaTemplatesToCustomTemplates();
    this.sanitizeDemoRecords();
    this.normalizePaymentReceiptNumbers();
  }

  getNextReceiptNo() {
    let maxSeq = 0;
    const extractSeq = (val) => {
      if (!val) return 0;
      const m = String(val).trim().match(/^(?:REC(?:-TT)?-|RCP-)?(\d+)$/i) || String(val).trim().match(/(\d+)$/);
      return m ? (parseInt(m[1], 10) || 0) : 0;
    };
    if (Array.isArray(this.payments)) {
      this.payments.forEach(p => {
        const s = extractSeq(p?.receiptNo);
        if (s > maxSeq) maxSeq = s;
      });
    }
    if (Array.isArray(this.recycleBin)) {
      this.recycleBin.forEach(item => {
        const s = extractSeq(item?.data?.receiptNo || item?.receiptNo);
        if (s > maxSeq) maxSeq = s;
      });
    }
    const nextSeq = Math.max(maxSeq, Array.isArray(this.payments) ? this.payments.length : 0) + 1;
    const digits = Math.max(4, parseInt(this.settings?.receiptDigits || this.settings?.receiptPaddingDigits, 10) || 6);
    return formatReceiptNumber(null, nextSeq, digits);
  }

  normalizePaymentReceiptNumbers() {
    if (!Array.isArray(this.payments) || this.payments.length === 0) return;
    let maxSeq = 0;
    this.payments.forEach(p => {
      if (!p || !p.receiptNo) return;
      const m = String(p.receiptNo).trim().match(/^(?:REC(?:-TT)?-|RCP-)?(\d+)$/i) || String(p.receiptNo).trim().match(/(\d+)$/);
      if (m) {
        const s = parseInt(m[1], 10) || 0;
        if (s > maxSeq) maxSeq = s;
      }
    });
    const digits = Math.max(4, parseInt(this.settings?.receiptDigits || this.settings?.receiptPaddingDigits, 10) || 6);
    for (let i = this.payments.length - 1; i >= 0; i--) {
      const p = this.payments[i];
      if (!p) continue;
      if (p.receiptNo && String(p.receiptNo).trim()) {
        p.receiptNo = formatReceiptNumber(p.receiptNo, 0, digits);
      } else {
        maxSeq += 1;
        p.receiptNo = formatReceiptNumber(null, maxSeq, digits);
      }
    }
  }

  sanitizeDemoRecords() {
    // Automatically purge old demo records (e.g. Saman Kumara / 100/02/001 / 2026/002/004 / REC-0001) from state
    const isDemoOrder = o => (
      o.invoiceNumber === '100/02/001' || 
      o.invoiceNumber === '100/02/034' || 
      o.invoiceNumber === '2026/002/004' || 
      (o.customer && o.customer.name === 'Saman Kumara')
    );
    const isDemoPayment = p => (
      p.invoiceNumber === '100/02/001' || 
      p.invoiceNumber === '2026/002/004' || 
      p.customerName === 'Saman Kumara' || 
      p.receiptNo === 'REC-0001'
    );
    const isDemoCustomer = c => (c.name === 'Saman Kumara' || c.phone === '0778945120');

    if (Array.isArray(this.orders)) {
      this.orders = this.orders.filter(o => !isDemoOrder(o));
    }
    if (Array.isArray(this.payments)) {
      this.payments = this.payments.filter(p => !isDemoPayment(p));
    }
    if (Array.isArray(this.customers)) {
      this.customers = this.customers.filter(c => !isDemoCustomer(c));
    }
  }

  resetToDefaults() {
    this.products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
    this.customers = JSON.parse(JSON.stringify(DEFAULT_CUSTOMERS));
    this.orders = JSON.parse(JSON.stringify(DEFAULT_ORDERS));
    this.recycleBin = [];
    this.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    this.categories = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
    this.quotations = JSON.parse(JSON.stringify(DEFAULT_QUOTATIONS));
    this.payments = JSON.parse(JSON.stringify(DEFAULT_PAYMENTS));
    this.chatThreads = [];
    this.activeThreadId = null;
    this.ensureChatThreads();
    this.persist(false);
  }

  // GUARANTEED SAFE CLIENT HANDOVER PURGE:
  // Purges all transactional demo records (products, orders, customers, quotes, payments, recycle bin)
  // across all 3 IndexedDB database tiers + LocalStorage + Firebase Cloud, while PRESERVING 100% of
  // your custom Canva invoice designs, layout settings, bank details, company profile, and terms.
  clearAllDemoDataKeepSettings() {
    this.recordSnapshot('Clean Demo Data for Client Handover');
    this.products = [];
    this.customers = [];
    this.orders = [];
    this.quotations = [];
    this.payments = [];
    this.recycleBin = [];
    // Ensure current settings (customizer alignments, custom terms, bank details, template designs) remain 100% intact
    this.ensureA4PortraitAndCustomizerFields();
    this.persist(false);
    this.notify();
    return true;
  }

  recordSnapshot(actionName = 'Edit') {
    const snapshot = {
      actionName,
      timestamp: new Date().toISOString(),
      products: this._fastClone(this.products),
      customers: this._fastClone(this.customers),
      orders: this._fastClone(this.orders),
      recycleBin: this._fastClone(this.recycleBin),
      settings: this._fastClone(this.settings),
      categories: this._fastClone(this.categories),
      quotations: this._fastClone(this.quotations),
      payments: this._fastClone(this.payments)
    };
    this.undoStack.push(snapshot);
    if (this.undoStack.length > 10) this.undoStack.shift();
    this.redoStack = [];
    if (this._snapshotArchiveTimer) clearTimeout(this._snapshotArchiveTimer);
    this._snapshotArchiveTimer = setTimeout(() => {
      try {
        // Truncate heavy base64 strings & template blobs in localStorage snapshot copy so undo archive never blocks UI or blows 5MB quota
        const slimSettings = snapshot.settings ? { ...snapshot.settings } : {};
        delete slimSettings.customTemplates;
        delete slimSettings.betaInvoiceTemplates;
        delete slimSettings.activeBetaDesign;
        if (slimSettings.invoiceCustomizer) {
          slimSettings.invoiceCustomizer = { ...slimSettings.invoiceCustomizer, uploadsLibrary: [], canvasElements: [] };
        }
        const lightweightSnapshot = {
          ...snapshot,
          settings: slimSettings,
          products: (snapshot.products || []).map(p => {
            if (p.imageUrl && typeof p.imageUrl === 'string' && p.imageUrl.startsWith('data:') && p.imageUrl.length > 220000) {
              return { ...p, imageUrl: '' };
            }
            return p;
          })
        };
        safeLocalStorageSet(`tt_snapshot_archive_${this.activeSystem}`, lightweightSnapshot);
      } catch (_) {}
    }, 1500);
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    const current = {
      actionName: 'Current State',
      timestamp: new Date().toISOString(),
      products: this._fastClone(this.products),
      customers: this._fastClone(this.customers),
      orders: this._fastClone(this.orders),
      recycleBin: this._fastClone(this.recycleBin),
      settings: this._fastClone(this.settings),
      categories: this._fastClone(this.categories),
      quotations: this._fastClone(this.quotations),
      payments: this._fastClone(this.payments)
    };
    this.redoStack.push(current);

    const prev = this.undoStack.pop();
    this.products = prev.products;
    this.customers = prev.customers;
    this.orders = prev.orders;
    this.recycleBin = prev.recycleBin || [];
    this.settings = prev.settings;
    this.categories = prev.categories || DEFAULT_CATEGORIES;
    this.quotations = prev.quotations || [];
    this.payments = prev.payments || [];
    this.persist(false);
    return true;
  }

  redo() {
    if (this.redoStack.length === 0) return false;
    const current = {
      actionName: 'Current State',
      timestamp: new Date().toISOString(),
      products: this._fastClone(this.products),
      customers: this._fastClone(this.customers),
      orders: this._fastClone(this.orders),
      recycleBin: this._fastClone(this.recycleBin),
      settings: this._fastClone(this.settings),
      categories: this._fastClone(this.categories),
      quotations: this._fastClone(this.quotations),
      payments: this._fastClone(this.payments)
    };
    this.undoStack.push(current);

    const next = this.redoStack.pop();
    this.products = next.products;
    this.customers = next.customers;
    this.orders = next.orders;
    this.recycleBin = next.recycleBin || [];
    this.settings = next.settings;
    this.categories = next.categories || DEFAULT_CATEGORIES;
    this.quotations = next.quotations || [];
    this.payments = next.payments || [];
    this.persist(false);
    return true;
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  persistLocallyOnly() {
    // No-op: Firebase-Only Mode — no local persistence
    // All data is stored exclusively in Firebase Firestore
  }

  isViewer() {
    return this.currentUser?.role === 'viewer';
  }

  isGuest() {
    return isGuestRole(this.currentUser);
  }

  isStudent() {
    if (this.viewAsPreview?.mode === 'student') return true;
    return isStudentRole(this.currentUser);
  }

  isCoach() {
    if (this.viewAsPreview?.mode === 'coach') return true;
    return isCoachRole(this.currentUser);
  }

  isBranchAdmin() {
    return isBranchAdminRole(this.currentUser) || (!isAdminRole(this.currentUser) && getAllowedBranchIds(this.currentUser).length > 0);
  }

  getAllowedBranchIds() {
    return getAllowedBranchIds(this.currentUser);
  }

  setViewAsPreview(preview = null) {
    if (!preview || !preview.mode) {
      this.viewAsPreview = null;
    } else {
      if (this.isBranchAdmin?.()) return null;
      const realRole = String(this.currentUser?.role || '').toLowerCase().trim();
      const canPreview = ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root', 'manager'].includes(realRole);
      if (!canPreview) return null;
      this.viewAsPreview = {
        mode: preview.mode === 'coach' ? 'coach' : 'student',
        studentId: preview.studentId || '',
        coachId: preview.coachId || '',
        name: preview.name || ''
      };
    }
    this.notify();
    return this.viewAsPreview;
  }

  clearViewAsPreview() {
    this.viewAsPreview = null;
    this.notify();
  }

  async refreshCloudBootstrap() {
    if (this._cloudBootstrapPromise) return this._cloudBootstrapPromise;
    this._cloudBootstrapPromise = (async () => {
      try {
        const cloudData = await fetchFromFirestore();
        if (cloudData && Object.keys(cloudData).length > 0) {
          this.applyCloudData(cloudData);
          const isRestrictedPortalSession = (this.isStudent() || this.isCoach() || this.isBranchAdmin() || this.isGuest()) && !this.viewAsPreview && isCloudflareConfigured();
          if (isRestrictedPortalSession) {
            this._savePortalFastCache(cloudData);
          }
          this.ensureA4PortraitAndCustomizerFields();
          this.isCloudSynced = true;
          this._firebaseReady = true;
          this.notify();
          return true;
        }
      } catch (e) {
        console.warn('[Store] refreshCloudBootstrap error:', e);
      } finally {
        this._cloudBootstrapPromise = null;
      }
      if (!isCloudflareConfigured() || !getCloudflareConfig()?.token) {
        this.isCloudSynced = true;
      }
      return false;
    })();
    return this._cloudBootstrapPromise;
  }

  getPortalLinkState() {
    if (!this.currentUser || this.viewAsPreview) return 'none';
    const isStu = this.isStudent();
    const isCoa = this.isCoach();
    if (!isStu && !isCoa) return 'none';
    const linked = isStu ? this.getMyStudentProfile() : this.getMyCoachProfile();
    if (linked && this.profileLinked !== false) return 'linked';
    if (isCloudflareConfigured() && !this.isCloudSynced) return 'verifying';
    return 'unlinked';
  }

  getMyStudentProfiles() {
    const list = Array.isArray(this.customers) ? this.customers : [];
    if (this.viewAsPreview?.mode === 'student') {
      const pSid = String(this.viewAsPreview.studentId || '').trim();
      const target = (pSid ? list.find(c => String(c.id || '') === pSid) : null) || list[0] || null;
      if (!target) return [];
      const tEmail = String(target.email || '').toLowerCase().trim();
      if (!tEmail) return [target];
      const siblings = list.filter(c => c && String(c.email || '').toLowerCase().trim() === tEmail);
      return siblings.length > 0 ? siblings : [target];
    }
    if (!this.currentUser) return [];
    if (this.profileLinked === false) return [];
    const sid = String(this.currentUser.studentId || '').trim();
    const email = String(this.currentUser.email || '').toLowerCase().trim();
    const seen = new Set();
    const matches = [];
    for (const c of list) {
      if (!c) continue;
      const cid = String(c.id || '');
      const byId = Boolean(sid && cid === sid);
      const byEmail = Boolean(email && String(c.email || '').toLowerCase().trim() === email);
      if ((byId || byEmail) && !seen.has(cid)) {
        seen.add(cid);
        matches.push(c);
      }
    }
    return matches;
  }

  setActiveChildStudent(studentId) {
    const cleanId = String(studentId || '').trim();
    if (!cleanId) return;
    this._activeChildStudentId = cleanId;
    try { localStorage.setItem('ncu__active_child_id', cleanId); } catch (_) {}
    if (this.viewAsPreview?.mode === 'student') {
      const child = this.getMyStudentProfiles().find(c => String(c.id || '') === cleanId);
      if (child) {
        this.viewAsPreview = { ...this.viewAsPreview, studentId: child.id, name: child.name };
      }
    }
    const active = this.getMyStudentProfile();
    if (active && this.currentUser && !this.viewAsPreview) {
      const p = String(active.photoUrl || active.photo || '');
      if (p !== (this.currentUser.photoURL || '')) {
        this.currentUser = signSessionUser({ ...this.currentUser, photoURL: p });
        this.saveCurrentUserSession(this.currentUser);
      }
    }
    this.notify();
  }

  getMyStudentProfile() {
    const profiles = this.getMyStudentProfiles();
    if (profiles.length === 0) return null;
    if (profiles.length === 1) return profiles[0];
    let savedId = this._activeChildStudentId || '';
    if (!savedId) {
      try { savedId = localStorage.getItem('ncu__active_child_id') || ''; } catch (_) {}
    }
    if (savedId) {
      const picked = profiles.find(c => String(c.id || '') === String(savedId));
      if (picked) return picked;
    }
    if (this.viewAsPreview?.mode === 'student' && this.viewAsPreview.studentId) {
      const pMatch = profiles.find(c => String(c.id || '') === String(this.viewAsPreview.studentId));
      if (pMatch) return pMatch;
    }
    const sid = String(this.currentUser?.studentId || '').trim();
    return (sid ? profiles.find(c => String(c.id || '') === sid) : null) || profiles[0];
  }

  getMyCoachProfile() {
    const list = Array.isArray(this.coaches) ? this.coaches : [];
    if (this.viewAsPreview?.mode === 'coach') {
      const pCid = String(this.viewAsPreview.coachId || '').trim();
      return (pCid ? list.find(c => String(c.id || '') === pCid) : null) || list[0] || null;
    }
    if (!this.currentUser) return null;
    const isBrAdm = Boolean(this.isBranchAdmin && this.isBranchAdmin());
    if (this.profileLinked === false && !isBrAdm) return null;
    const cid = String(this.currentUser.coachId || '').trim();
    const email = String(this.currentUser.email || '').toLowerCase().trim();
    const nameLower = String(this.currentUser.name || '').toLowerCase().trim();
    const matched =
      (cid ? list.find(c => String(c.id || '') === cid) : null) ||
      (email ? list.find(c =>
        String(c.email || '').toLowerCase().trim() === email ||
        (Array.isArray(c.accessEmails) && c.accessEmails.some(e => String(e || '').toLowerCase().trim() === email))
      ) : null) ||
      (nameLower ? list.find(c => String(c.name || '').toLowerCase().trim() === nameLower) : null) ||
      (isBrAdm && nameLower
        ? list.find(c => {
            const cn = String(c.name || '').toLowerCase().trim();
            return cn && (cn.includes(nameLower) || nameLower.includes(cn));
          })
        : null) ||
      null;
    if (matched) return matched;
    if (isBrAdm) {
      const myBranch = (Array.isArray(this.branches) ? this.branches : [])[0] || null;
      return {
        id: `ba-coach-${String(this.currentUser.id || email || 'profile').replace(/[^a-z0-9_-]/gi, '')}`,
        name: this.currentUser.name || (email ? email.split('@')[0] : 'Branch Admin'),
        email: this.currentUser.email || '',
        post: 'Branch Admin & Coach',
        fideTitle: 'Coach',
        branchId: myBranch?.id || (Array.isArray(this.currentUser.allowedBranchIds) ? this.currentUser.allowedBranchIds[0] : '') || '',
        branchName: myBranch?.name || 'Assigned Branch',
        photoUrl: this.currentUser.photoURL || this.currentUser.photoUrl || '',
        specialization: 'Branch Management & Chess Coaching',
        experienceYears: 0,
        fideId: '',
        fideRating: '',
        towerFloor: 2,
        createdAt: this.currentUser.createdAt || new Date().toISOString(),
        isVirtualBranchAdminProfile: true
      };
    }
    return null;
  }

  persist(recordUndo = false, actionName = '', immediate = false) {
    if (this.isViewer() || this.isStudent() || this.isCoach() || this.isGuest()) {
      return;
    }
    if (recordUndo) {
      this.recordSnapshot(actionName);
    }

    // Record any deletions/restores as permanent tombstones BEFORE a cloud snapshot can resurrect them.
    try { this.reconcileTombstones(); } catch (e) { console.warn('[Store] tombstone reconcile:', e); }

    const now = new Date().toISOString();
    this.lastSavedAt = now;

    this.isSaving = true;
    this.notify();

    if (this._debouncePersistTimer) {
      clearTimeout(this._debouncePersistTimer);
    }

    const executeSave = () => {
      // Guard against stuck "Saving..." spinner under all conditions (2.5s max timeout)
      if (this._saveSafetyTimeout) clearTimeout(this._saveSafetyTimeout);
      this._saveSafetyTimeout = setTimeout(() => {
        if (this.isSaving) {
          this.isSaving = false;
          this.notify();
        }
      }, 2500);

      try {
        const data = {
          updatedAt: new Date().toISOString(),
          products: toArray(this.products),
          customers: toArray(this.customers),
          branches: toArray(this.branches),
          coaches: toArray(this.coaches),
          tournaments: toArray(this.tournaments),
          attendanceSessions: toArray(this.attendanceSessions),
          coachAttendanceLogs: toArray(this.coachAttendanceLogs),
          coachPayments: toArray(this.coachPayments),
          ncuFundDonations: toArray(this.ncuFundDonations),
        expenses: toArray(this.expenses),
          profileChangeRequests: toArray(this.profileChangeRequests),
          feedbackMessages: toArray(this.feedbackMessages),
          notifications: toArray(this.notifications),
          goldenTickets: toArray(this.goldenTickets),
          classSchedules: toArray(this.classSchedules),
          suppliers: toArray(this.suppliers),
          purchases: toArray(this.purchases),
          orders: toArray(this.orders),
          recycleBin: toArray(this.recycleBin),
          settings: this.settings,
          customTemplates: toArray(this.settings?.customTemplates),
          categories: toArray(this.categories),
          quotations: toArray(this.quotations),
          payments: toArray(this.payments),
          users: toArray(this.users),
          superAdmins: toArray(this.getSuperAdmins()),
          primaryAdmins: toArray(this.getPrimaryAdmins()),
          auditLogs: toArray(this.auditLogs),
          userPresences: this.userPresences
        };

        // Save critical access lists synchronously so an immediate hard refresh never loses them
        try {
          safeLocalStorageSet('tts_users', toArray(this.users));
          safeLocalStorageSet('tts_super_admins', this.getSuperAdmins());
          safeLocalStorageSet('tts_primary_admins', this.getPrimaryAdmins());
        } catch (_) {}

        const flushLocalCacheSync = () => {
          try {
            const cacheKey = `tt_local_state_${this.activeSystem}`;
            // Strip massive redundant sub-trees if orders / quotations collection is large to prevent 5MB ceiling crash
            const trimmedOrders = Array.isArray(this.orders) && this.orders.length > 80 ? this.orders.slice(0, 80) : this.orders;
            const trimmedQuotes = Array.isArray(this.quotations) && this.quotations.length > 80 ? this.quotations.slice(0, 80) : this.quotations;

            // Sanitize massive base64 image strings from the synchronous localStorage copy only
            // (Full uncompressed images are saved permanently to IndexedDB and Cloud Firestore)
            const safeLocalProducts = Array.isArray(this.products) ? this.products.map(p => {
              if (p.imageUrl && typeof p.imageUrl === 'string' && p.imageUrl.startsWith('data:') && p.imageUrl.length > 220000) {
                return { ...p, imageUrl: '' };
              }
              return p;
            }) : this.products;

            const localCachePayload = {
              updatedAt: data.updatedAt,
              settings: this.settings,
              customTemplates: toArray(this.settings?.customTemplates),
              products: safeLocalProducts,
              customers: this.customers,
              branches: this.branches,
              coaches: this.coaches,
              tournaments: this.tournaments,
              attendanceSessions: this.attendanceSessions,
              coachAttendanceLogs: toArray(this.coachAttendanceLogs),
              coachPayments: toArray(this.coachPayments),
              ncuFundDonations: toArray(this.ncuFundDonations),
              expenses: toArray(this.expenses),
              profileChangeRequests: toArray(this.profileChangeRequests),
              feedbackMessages: toArray(this.feedbackMessages),
              notifications: toArray(this.notifications),
              goldenTickets: toArray(this.goldenTickets),
              classSchedules: this.classSchedules,
              suppliers: this.suppliers,
              purchases: this.purchases,
              orders: trimmedOrders,
              quotations: trimmedQuotes,
              payments: this.payments,
              recycleBin: this.recycleBin,
              categories: this.categories,
              users: toArray(this.users),
              superAdmins: this.getSuperAdmins(),
              primaryAdmins: this.getPrimaryAdmins()
            };

            const savedMain = safeLocalStorageSet(cacheKey, localCachePayload);
            // Only save lightweight admin and critical settings separately to prevent 5MB duplication
            safeLocalStorageSet('tts_super_admins', this.getSuperAdmins());
            safeLocalStorageSet('tts_primary_admins', this.getPrimaryAdmins());
            safeLocalStorageSet(`tt_local_settings_${this.activeSystem}`, this.settings);

            // If main payload was too large for localStorage, save products array via safe setter
            if (!savedMain) {
              safeLocalStorageSet(`tt_local_products_${this.activeSystem}`, safeLocalProducts);
            }
          } catch (localErr) {
            console.warn('[Store] LocalStorage write note (handled safely):', localErr);
          }
        };

        // 1. Flush LocalStorage synchronously on immediate saves (zero loss on instant F5 refresh);
        // otherwise defer off the critical UI path.
        if (this._localStorageFlushTimer) clearTimeout(this._localStorageFlushTimer);
        if (immediate) {
          flushLocalCacheSync();
        } else {
          this._localStorageFlushTimer = setTimeout(flushLocalCacheSync, 500);
        }

        // 2. Also save to Local IndexedDB fallback cache (large storage capacity)
        dbEngine.saveAll(data).catch(err => console.warn('[DB Engine] Local cache save failed:', err));

        // 3. Firebase Cloud Sync (Firestore + Realtime Database)
        // Never push before the cloud copy has been loaded + merged: otherwise defaults/stale local data
        // could overwrite (or resurrect items in) the cloud. The save is flushed as soon as cloud data arrives.
        if (!this._firebaseReady) {
          this._cloudSaveDeferred = true;
          if (this._saveSafetyTimeout) clearTimeout(this._saveSafetyTimeout);
          this.isSaving = false;
          this.notify();
          return;
        }
        this._markOwnTimestamp(data.updatedAt);
        syncToFirestore(data, this.getDbNamespace()).then(success => {
          this.isCloudSynced = Boolean(success === true || (success && success.ok === true));
          if (this._saveSafetyTimeout) clearTimeout(this._saveSafetyTimeout);

          setTimeout(() => {
            this.isSaving = false;
            this.notify();
          }, 150);
        }).catch(err => {
          console.warn('[Store] Firebase sync notice:', err);
          this.isCloudSynced = false;
          if (this._saveSafetyTimeout) clearTimeout(this._saveSafetyTimeout);
          this.isSaving = false;
          this.notify();
        });
      } catch (e) {
        console.error('Failed to persist state:', e);
        if (this._saveSafetyTimeout) clearTimeout(this._saveSafetyTimeout);
        this.isSaving = false;
        this.notify();
      }
    };

    if (immediate) {
      executeSave();
    } else {
      this._debouncePersistTimer = setTimeout(executeSave, 300);
    }
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this);
    }
  }

  // --- RECYCLE BIN & SOFT-DELETE SYSTEM ---
  deleteProduct(id, reason = 'Deleted by User') {
    this.recordSnapshot(`Delete product`);
    const product = this.products.find(p => p.id === id);
    if (!product) return false;

    this.products = this.products.filter(p => p.id !== id);

    // Explicitly write tombstones so this product never resurrects from cache or defaults
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    const nowIso = new Date().toISOString();
    const tombsPatch = { [`prod:${tombKey(id)}`]: `D|${nowIso}` };
    this.settings.deletedIds[`prod:${tombKey(id)}`] = `D|${nowIso}`;
    if (product.sku) {
      this.settings.deletedIds[`prod:${tombKey(product.sku)}`] = `D|${nowIso}`;
      tombsPatch[`prod:${tombKey(product.sku)}`] = `D|${nowIso}`;
    }
    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();

    const binEntry = {
      id: 'bin-' + Date.now(),
      type: 'product',
      title: product.name,
      meta: `${product.sku} • Stock: ${product.stock} • Rs. ${product.sellingPrice.toLocaleString()}`,
      data: product,
      deletedAt: nowIso,
      updatedAt: nowIso,
      deletedBy: 'Admin',
      reason
    };
    this.recycleBin.unshift(binEntry);
    this._broadcastFastOp({ kind: 'delete', prefix: 'prod', id, tombsPatch, binEntry });
    this.persist(false, 'Delete Product', true);
    return true;
  }

  deleteOrder(id, reason = 'Deleted Invoice') {
    this.recordSnapshot(`Delete invoice`);
    const order = this.orders.find(o => o.id === id);
    if (!order) return false;

    const nowIso = new Date().toISOString();
    const stockPatches = [];

    // Restore stock back to inventory if not already refunded
    let restockedCount = 0;
    if (order.paymentStatus !== 'Refunded' && Array.isArray(order.items)) {
      for (const item of order.items) {
        let product = null;
        if (item.productId) {
          product = this.products.find(p => p.id === item.productId);
        }
        if (!product && item.name) {
          product = this.products.find(p => p.name && p.name.trim().toLowerCase() === item.name.trim().toLowerCase());
        }
        if (product) {
          const qty = Number(item.quantity) || 1;
          product.stock = (Number(product.stock) || 0) + qty;
          product.updatedAt = nowIso;
          stockPatches.push({ id: product.id, stock: product.stock, updatedAt: nowIso });
          restockedCount += qty;
        }
      }
    }

    // Adjust customer lifetime spent if customer exists
    if (order.customer && (order.customer.id || order.customer.name)) {
      const cust = this.customers.find(c => (order.customer.id && c.id === order.customer.id) || (c.name && c.name.toLowerCase() === order.customer.name.toLowerCase()));
      if (cust) {
        cust.totalSpent = Math.max(0, (cust.totalSpent || 0) - (order.grandTotal || 0));
        if (cust.ordersCount) cust.ordersCount = Math.max(0, cust.ordersCount - 1);
        cust.updatedAt = nowIso;
      }
    }

    // Archive related payments in the recycle bin entry
    const relatedPayments = Array.isArray(this.payments) ? this.payments.filter(p => p.orderId === id || p.invoiceNumber === order.invoiceNumber) : [];
    if (Array.isArray(this.payments) && relatedPayments.length > 0) {
      this.payments = this.payments.filter(p => p.orderId !== id && p.invoiceNumber !== order.invoiceNumber);
    }

    this.orders = this.orders.filter(o => o.id !== id);

    // Explicitly record permanent delete tombstones and purge offline order cache immediately (prevents Hard-Refresh resurrection)
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    const tombsPatch = { [`ord:${tombKey(id)}`]: `D|${nowIso}` };
    this.settings.deletedIds[`ord:${tombKey(id)}`] = `D|${nowIso}`;
    relatedPayments.forEach(p => {
      if (p && p.id) {
        this.settings.deletedIds[`pay:${tombKey(p.id)}`] = `D|${nowIso}`;
        tombsPatch[`pay:${tombKey(p.id)}`] = `D|${nowIso}`;
      }
    });
    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();
    this._purgeOrderFromPersistentCache(id, order.invoiceNumber);

    // If this invoice was converted from a quotation and no other active invoice links to it, unlock quotation back to Approved
    let quoteUpsert = null;
    if (order.linkedQuotationId || order.linkedQuotationNumber) {
      this.quotations = (this.quotations || []).map(q => {
        if (!q) return q;
        const matchesQuote = (order.linkedQuotationId && q.id === order.linkedQuotationId) ||
          (order.linkedQuotationNumber && q.quotationNumber === order.linkedQuotationNumber) ||
          (q.linkedInvoiceId === id);
        if (!matchesQuote) return q;
        const stillLinked = this.orders.find(o =>
          (o.linkedQuotationId && o.linkedQuotationId === q.id) ||
          (q.quotationNumber && o.linkedQuotationNumber === q.quotationNumber)
        );
        if (stillLinked) {
          quoteUpsert = {
            ...q,
            status: 'Converted',
            linkedInvoiceId: stillLinked.id,
            linkedInvoiceNumber: stillLinked.invoiceNumber,
            updatedAt: nowIso
          };
          return quoteUpsert;
        }
        quoteUpsert = {
          ...q,
          status: 'Approved',
          linkedInvoiceId: null,
          linkedInvoiceNumber: null,
          convertedAt: null,
          updatedAt: nowIso
        };
        return quoteUpsert;
      });
    }

    const binEntry = {
      id: 'bin-' + Date.now(),
      type: 'order',
      title: `Invoice #${order.invoiceNumber}`,
      meta: `${order.customer ? order.customer.name : 'Walk-in'} • Total: Rs. ${order.grandTotal.toLocaleString()} • Restocked: ${restockedCount} items`,
      data: order,
      relatedPayments,
      restockedCount,
      deletedAt: nowIso,
      updatedAt: nowIso,
      deletedBy: 'Admin',
      reason
    };
    this.recycleBin.unshift(binEntry);

    this.logAuditAction('DELETE_INVOICE', `Deleted Invoice #${order.invoiceNumber} and restored ${restockedCount} items to inventory.`, 'Sales & Invoices');
    this._broadcastFastOp({
      kind: 'delete',
      prefix: 'ord',
      id,
      invoiceNumber: order.invoiceNumber,
      tombsPatch,
      stockPatches,
      quoteUpsert,
      binEntry
    });
    this.persist(false, 'Delete Invoice', true);
    return { success: true, restockedCount, invoiceNumber: order.invoiceNumber };
  }

  deleteCustomer(id, reason = 'Deleted Customer') {
    if (this.isViewer() || this.isStudent() || this.isCoach() || this.isBranchAdmin?.()) return false;
    this.recordSnapshot(`Delete customer`);
    const customer = this.customers.find(c => String(c.id) === String(id));
    if (!customer) return false;

    const nowIso = new Date().toISOString();
    this.customers = this.customers.filter(c => String(c.id) !== String(id));
    this.syncAllBranchStudentsToSchedules(customer.branchId);
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    const tombsPatch = { [`cust:${tombKey(customer.id)}`]: `D|${nowIso}` };
    this.settings.deletedIds[`cust:${tombKey(customer.id)}`] = `D|${nowIso}`;
    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();

    const binEntry = {
      id: 'bin-' + Date.now(),
      type: 'customer',
      title: customer.name,
      meta: `Phone: ${customer.phone || 'N/A'} • Spent: Rs. ${(customer.totalSpent || 0).toLocaleString()}`,
      data: customer,
      deletedAt: nowIso,
      updatedAt: nowIso,
      deletedBy: this.currentUser?.name || this.currentUser?.email || 'Super Admin',
      reason
    };
    this.recycleBin.unshift(binEntry);
    this._broadcastFastOp({ kind: 'delete', prefix: 'cust', id, tombsPatch, binEntry });
    this.persist(false, 'Delete Customer', true);
    this.notify();
    return true;
  }

  // ----- Super Admin Expenses Ledger (Deducted from Earned Money) -----
  saveExpense(expData = {}) {
    const role = String(this.currentUser?.role || '').toLowerCase().trim();
    const isSuper = !this.isBranchAdmin?.() && (['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(role) || this.isSuperAdmin?.(this.currentUser?.email));
    if (!isSuper) return null;
    if (!Array.isArray(this.expenses)) this.expenses = [];
    const nowIso = new Date().toISOString();
    const cleanId = expData.id && String(expData.id).trim() ? String(expData.id).trim() : '';
    const amount = Math.max(0, Number(expData.amount) || 0);
    const title = String(expData.title || expData.item || 'Academy Expense').trim();
    const dateStr = String(expData.date || nowIso.slice(0, 10)).slice(0, 10);
    const existingIdx = cleanId ? this.expenses.findIndex(e => e && String(e.id) === cleanId) : -1;
    let saved = null;
    if (existingIdx >= 0) {
      const prev = this.expenses[existingIdx];
      saved = {
        ...prev,
        title,
        amount,
        category: String(expData.category || prev.category || 'Other').trim(),
        date: dateStr,
        month: dateStr.slice(0, 7),
        paymentMethod: String(expData.paymentMethod || prev.paymentMethod || 'Cash').trim(),
        note: String(expData.note || '').trim(),
        updatedAt: nowIso,
        updatedBy: this.currentUser?.name || this.currentUser?.email || 'Super Admin'
      };
      this.expenses[existingIdx] = saved;
    } else {
      saved = {
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        amount,
        category: String(expData.category || 'Other').trim(),
        date: dateStr,
        month: dateStr.slice(0, 7),
        paymentMethod: String(expData.paymentMethod || 'Cash').trim(),
        note: String(expData.note || '').trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
        createdBy: this.currentUser?.name || this.currentUser?.email || 'Super Admin'
      };
      this.expenses.unshift(saved);
    }
    this.logAuditAction('SAVE_EXPENSE', `${existingIdx >= 0 ? 'Updated' : 'Added'} expense '${saved.title}' (${saved.amount} LKR • ${saved.category})`, 'Expenses');
    this.persist(true, `Save Expense: ${saved.title}`, true);
    this.notify();
    return saved;
  }

  deleteExpense(id) {
    const role = String(this.currentUser?.role || '').toLowerCase().trim();
    const isSuper = !this.isBranchAdmin?.() && (['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(role) || this.isSuperAdmin?.(this.currentUser?.email));
    if (!isSuper || !Array.isArray(this.expenses)) return false;
    const target = this.expenses.find(e => e && String(e.id) === String(id));
    if (!target) return false;
    const nowIso = new Date().toISOString();
    this.expenses = this.expenses.filter(e => e && String(e.id) !== String(id));
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    this.settings.deletedIds[`exp:${tombKey(target.id)}`] = `D|${nowIso}`;
    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();
    this.logAuditAction('DELETE_EXPENSE', `Deleted expense '${target.title}' (${target.amount} LKR)`, 'Expenses');
    this.persist(true, `Delete Expense: ${target.title}`, true);
    this.notify();
    return true;
  }

  recoverItem(binId) {
    this.recordSnapshot(`Recover item from Recycle Bin`);
    const index = this.recycleBin.findIndex(b => b.id === binId);
    if (index === -1) return false;

    const binEntry = this.recycleBin[index];
    const nowIso = new Date().toISOString();
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    const tombsPatch = {};

    if (binEntry.type === 'product') {
      const prod = { ...binEntry.data, updatedAt: nowIso };
      if (prod.id) {
        this.settings.deletedIds[`prod:${tombKey(prod.id)}`] = `A|${nowIso}`;
        tombsPatch[`prod:${tombKey(prod.id)}`] = `A|${nowIso}`;
      }
      if (prod.sku) {
        this.settings.deletedIds[`prod:${tombKey(prod.sku)}`] = `A|${nowIso}`;
        tombsPatch[`prod:${tombKey(prod.sku)}`] = `A|${nowIso}`;
      }
      this.products.unshift(prod);
    } else if (binEntry.type === 'order') {
      const order = { ...binEntry.data, updatedAt: nowIso };
      if (order.id) {
        this.settings.deletedIds[`ord:${tombKey(order.id)}`] = `A|${nowIso}`;
        tombsPatch[`ord:${tombKey(order.id)}`] = `A|${nowIso}`;
      }
      // Re-deduct stock if it was restored on delete
      if (order.paymentStatus !== 'Refunded' && Array.isArray(order.items)) {
        for (const item of order.items) {
          let product = null;
          if (item.productId) {
            product = this.products.find(p => p.id === item.productId);
          }
          if (!product && item.name) {
            product = this.products.find(p => p.name && p.name.trim().toLowerCase() === item.name.trim().toLowerCase());
          }
          if (product) {
            const qty = Number(item.quantity) || 1;
            product.stock = Math.max(0, (Number(product.stock) || 0) - qty);
            product.updatedAt = nowIso;
          }
        }
      }
      // Re-add customer spent
      if (order.customer && (order.customer.id || order.customer.name)) {
        const cust = this.customers.find(c => (order.customer.id && c.id === order.customer.id) || (c.name && c.name.toLowerCase() === order.customer.name.toLowerCase()));
        if (cust) {
          cust.totalSpent = (cust.totalSpent || 0) + (order.grandTotal || 0);
          if (cust.ordersCount !== undefined) cust.ordersCount = (cust.ordersCount || 0) + 1;
          cust.updatedAt = nowIso;
        }
      }
      // Restore related payments
      if (Array.isArray(binEntry.relatedPayments) && binEntry.relatedPayments.length > 0) {
        if (!Array.isArray(this.payments)) this.payments = [];
        const restoredPayments = binEntry.relatedPayments.map(p => {
          if (p && p.id) {
            this.settings.deletedIds[`pay:${tombKey(p.id)}`] = `A|${nowIso}`;
            tombsPatch[`pay:${tombKey(p.id)}`] = `A|${nowIso}`;
          }
          return { ...p, updatedAt: nowIso };
        });
        this.payments.unshift(...restoredPayments);
      }
      this.orders.unshift(order);
      this._broadcastFastOp({ kind: 'upsert', tombsPatch, orderUpsert: order });
    } else if (binEntry.type === 'customer') {
      const cust = { ...binEntry.data, updatedAt: nowIso };
      if (cust.id) {
        this.settings.deletedIds[`cust:${tombKey(cust.id)}`] = `A|${nowIso}`;
        tombsPatch[`cust:${tombKey(cust.id)}`] = `A|${nowIso}`;
      }
      this.customers.unshift(cust);
    } else if (binEntry.type === 'quotation') {
      const quo = { ...binEntry.data, updatedAt: nowIso };
      if (quo.id) {
        this.settings.deletedIds[`quo:${tombKey(quo.id)}`] = `A|${nowIso}`;
        tombsPatch[`quo:${tombKey(quo.id)}`] = `A|${nowIso}`;
      }
      this.quotations.unshift(quo);
      this._broadcastFastOp({ kind: 'upsert', tombsPatch, quoteUpsert: quo });
    } else if (binEntry.type === 'beta_invoice_template' || binEntry.type === 'template') {
      if (!this.settings) this.settings = {};
      if (!this.settings.betaInvoiceTemplates) this.settings.betaInvoiceTemplates = {};
      const tplName = binEntry.data?.name || binEntry.title || 'Restored Template';
      const tplElements = binEntry.data?.elements || binEntry.data;
      this.settings.betaInvoiceTemplates[tplName] = tplElements;
      this.markTemplateSaved(tplName);
      try {
        const localCustom = JSON.parse(localStorage.getItem('inv-custom-templates') || '{}');
        localCustom[tplName] = tplElements;
        localStorage.setItem('inv-custom-templates', JSON.stringify(localCustom));
      } catch (_) {}
      if (typeof this.syncBetaTemplatesToCustomTemplates === 'function') this.syncBetaTemplatesToCustomTemplates(false);
    }

    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();
    this.recycleBin.splice(index, 1);
    this.persist(false, 'Recover Item', true);
    return true;
  }

  permanentlyDeleteItem(binId) {
    this.recordSnapshot(`Permanently delete bin item`);
    const item = (this.recycleBin || []).find(b => b.id === binId);
    if (item && (item.type === 'beta_invoice_template' || item.type === 'template')) {
      const tplName = item.data?.name || item.title;
      if (tplName) this.markTemplateDeleted(tplName);
    }
    const nowIso = new Date().toISOString();
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    const t = { ...(this.settings.deletedIds || {}) };
    t[`bin:${tombKey(binId)}`] = `D|${nowIso}`;
    this.settings.deletedIds = t;
    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();

    this.recycleBin = this.recycleBin.filter(b => b.id !== binId);
    this.persist(false, 'Permanently Delete Item', true);
    return true;
  }

  emptyRecycleBin() {
    this.recordSnapshot(`Empty Recycle Bin`);
    const nowIso = new Date().toISOString();
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    const t = { ...(this.settings.deletedIds || {}) };
    (this.recycleBin || []).forEach(item => {
      if (item && (item.type === 'beta_invoice_template' || item.type === 'template')) {
        const tplName = item.data?.name || item.title;
        if (tplName) this.markTemplateDeleted(tplName);
      }
      if (item && item.id) {
        t[`bin:${tombKey(item.id)}`] = `D|${nowIso}`;
      }
    });
    this.settings.deletedIds = t;
    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();
    this.recycleBin = [];
    this.persist(false, 'Empty Recycle Bin', true);
    return true;
  }

  // Helper to get product mockup/image
  getProductImage(product) {
    // 1. If a custom image was uploaded (like Firebase storage URL or custom upload), always use it
    if (product && product.imageUrl && product.imageUrl !== '/assets/thumb_cctv_camera.jpg' && product.imageUrl.trim() !== '') {
      return product.imageUrl;
    }

    const cat = (product?.category || '').toLowerCase();
    const name = (product?.name || '').toLowerCase();

    // 2. Sibling matching: check if another product variant has a real uploaded image
    if (Array.isArray(this.products) && this.products.length > 0 && name) {
      const cleanBaseName = name.replace(/\s*\([0-9]+[ymd]\)/gi, '').replace(/\s*\[.*?\]/gi, '').trim().toLowerCase();
      if (cleanBaseName.length > 5) {
        const sibling = this.products.find(p => {
          if (!p || p.id === product?.id) return false;
          if (!p.imageUrl || p.imageUrl === '/assets/thumb_cctv_camera.jpg') return false;
          const sibBase = (p.name || '').replace(/\s*\([0-9]+[ymd]\)/gi, '').replace(/\s*\[.*?\]/gi, '').trim().toLowerCase();
          return sibBase === cleanBaseName || sibBase.includes(cleanBaseName) || cleanBaseName.includes(sibBase);
        });
        if (sibling && sibling.imageUrl) {
          return sibling.imageUrl;
        }
      }
    }

    // 3. Desktop PCs, Computers & Laptops
    if (cat.includes('laptop') || cat.includes('computer') || name.includes('desktop pc') || name.includes('machine core') || name.includes('ryzon') || name.includes('ryzen') || name.includes('assemble')) {
      return '/assets/thumb_desktop_pc.svg';
    }

    // 4. Cube Cameras (EZVIZ BM1, H1C Cube, Mini Cube)
    if (name.includes('cube') || name.includes('bm1') || name.includes('h1c')) {
      return '/assets/thumb_cube_camera.svg';
    }

    // 5. Fisheye 360 Panoramic Cameras (EZVIZ E4P Fisheye)
    if (name.includes('fisheye') || name.includes('e4p') || name.includes('360')) {
      return '/assets/thumb_fisheye_camera.svg';
    }

    // 6. PTZ Domes & Dual PT Cameras (EZVIZ H8C, H9C, H7C, H80X, H90, Dome)
    if (name.includes('ptz') || name.includes('pt ') || name.includes('dual pt') || name.includes('dome') || name.includes('h8c') || name.includes('h9c') || name.includes('h7c') || name.includes('h80x') || name.includes('h90') || name.includes('hb8c')) {
      return '/assets/thumb_ptz_dome.svg';
    }

    // 7. Micro SD Cards & Flash Memory (SanDisk CLS10, HIK Semi SD, Kingston Pen Drives)
    if (name.includes('sd ') || name.includes('sd-') || name.includes('cls10') || name.includes('pen drive') || name.includes('sandisk') || (name.includes('hik') && name.includes('sd'))) {
      return '/assets/thumb_sd_card.svg';
    }

    // 8. Vehicle GPS Trackers
    if (name.includes('gps') || name.includes('vehicle gps')) {
      return '/assets/thumb_vehicle_gps.svg';
    }

    // 9. CCTV Video Balun
    if (name.includes('ballon') || name.includes('balun')) {
      return '/assets/thumb_video_balun.svg';
    }

    // 10. Wall-Mount Single Sunk Box & Face Plates
    if (name.includes('sunk box') || name.includes('face plate') || name.includes('back box') || name.includes('conduit')) {
      return '/assets/thumb_sunk_box.svg';
    }

    // 11. Hard Disks & SATA SSD Drives
    if (name.includes('hard disk') || name.includes('hdd') || name.includes('hard drive') || name.includes('storage') || name.includes('sata ssd') || name.includes('ssd')) {
      return '/assets/thumb_hdd_drive.jpg';
    }

    // 12. DVRs & NVRs
    if (cat.includes('dvr') || cat.includes('nvr') || name.includes('nvr') || name.includes('dvr') || name.includes('recorder') || name.includes('x5s')) {
      return '/assets/thumb_nvr.jpg';
    }

    // 13. Network Cables, Patch Cords & Keystones
    if (cat.includes('cable') || name.includes('cable') || name.includes('cat 6') || name.includes('cat6') || name.includes('rj 45') || name.includes('keystone')) {
      return '/assets/thumb_cat6_cable.jpg';
    }

    // 14. Power Adapters, Mini UPS & Power Supplies
    if (name.includes('adapter') || name.includes('power supply') || name.includes('power point') || name.includes('ups') || name.includes('kva') || name.includes('12v')) {
      return '/assets/thumb_power_adapter.jpg';
    }

    // 15. General CCTV Cameras
    if (cat.includes('camera') || name.includes('camera') || name.includes('ip cam') || name.includes('color viu') || name.includes('ezviz')) {
      return '/assets/thumb_cctv_camera.jpg';
    }

    if (cat.includes('access') || cat.includes('other')) {
      return '';
    }

    return (product?.imageUrl && product.imageUrl !== '/assets/thumb_cctv_camera.jpg') ? product.imageUrl : '';
  }

  setCustomProductImage(id, sku, imageUrl) {
    if (!id && !sku) return;
    try {
      const raw = localStorage.getItem('tts_custom_product_images');
      let map = raw ? JSON.parse(raw) : {};
      if (typeof map !== 'object' || Array.isArray(map)) map = {};
      // Remove any old low-res localStorage entry whenever a high-res photo (> 25KB) is persisted in D1/IndexedDB
      if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('data:') && imageUrl.length > 25000) {
        if (id) delete map[id];
        if (sku) delete map[sku];
        safeLocalStorageSet('tts_custom_product_images', map);
        return;
      }
      const key = id || sku;
      if (imageUrl && imageUrl.trim() && imageUrl !== '/assets/thumb_cctv_camera.jpg') {
        map[key] = imageUrl;
      } else {
        if (id) delete map[id];
        if (sku) delete map[sku];
      }
      // Keep map to a max of 25 recent entries so it never bloats localStorage
      const keys = Object.keys(map);
      if (keys.length > 25) {
        const trimmedMap = {};
        keys.slice(-25).forEach(k => { trimmedMap[k] = map[k]; });
        map = trimmedMap;
      }
      safeLocalStorageSet('tts_custom_product_images', map);
    } catch (_) {}
  }

  // --- PRODUCT MANAGEMENT ---
  addProduct(productData) {
    this.recordSnapshot('Add product');
    const nowIso = new Date().toISOString();
    const finalImg = productData.imageUrl || this.getProductImage(productData);
    const newProduct = {
      id: 'prod-' + Date.now(),
      name: productData.name || 'New Product',
      sku: productData.sku || 'SKU-' + Math.floor(1000 + Math.random() * 9000),
      category: productData.category || 'General',
      subcategory: productData.subcategory || '',
      brand: productData.brand || 'Tech Tribe',
      costPrice: parseFloat(productData.costPrice) || 0,
      sellingPrice: parseFloat(productData.sellingPrice) || 0,
      stock: parseInt(productData.stock, 10) || 0,
      minStockAlert: parseInt(productData.minStockAlert, 10) || 2,
      warranty: productData.warranty || 'Standard Warranty',
      description: productData.description || '',
      imageUrl: finalImg,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    if (finalImg && finalImg !== '/assets/thumb_cctv_camera.jpg') {
      this.setCustomProductImage(newProduct.id, newProduct.sku, finalImg);
    }
    this.products.unshift(newProduct);
    this.logAuditAction('ADD_PRODUCT', `Added new product '${newProduct.name}' (${newProduct.sku}) - Selling Price: Rs. ${newProduct.sellingPrice.toLocaleString()}, Stock: ${newProduct.stock}`, 'Inventory & Stock');
    this.persist(false, '', true);
    this.notify();
    return newProduct;
  }

  updateProduct(id, updates) {
    this.recordSnapshot('Update product');
    const index = this.products.findIndex(p => p.id === id);
    if (index === -1) return null;

    const finalImg = updates.imageUrl !== undefined ? updates.imageUrl : (this.products[index].imageUrl || this.getProductImage(this.products[index]));
    if (finalImg && finalImg !== '/assets/thumb_cctv_camera.jpg') {
      this.setCustomProductImage(id, updates.sku || this.products[index].sku, finalImg);
    }

    this.products[index] = {
      ...this.products[index],
      ...updates,
      costPrice: updates.costPrice !== undefined ? parseFloat(updates.costPrice) : this.products[index].costPrice,
      sellingPrice: updates.sellingPrice !== undefined ? parseFloat(updates.sellingPrice) : this.products[index].sellingPrice,
      stock: updates.stock !== undefined ? parseInt(updates.stock, 10) : this.products[index].stock,
      minStockAlert: updates.minStockAlert !== undefined ? parseInt(updates.minStockAlert, 10) : this.products[index].minStockAlert,
      imageUrl: finalImg,
      updatedAt: new Date().toISOString()
    };
    this.persist(false, '', true);
    this.notify();
    return this.products[index];
  }

  adjustStock(productId, deltaQuantity, reason = 'Adjustment') {
    this.recordSnapshot('Adjust stock');
    const product = this.products.find(p => p.id === productId);
    if (product) {
      product.stock = Math.max(0, product.stock + deltaQuantity);
      product.updatedAt = new Date().toISOString();
      this.persist(false);
      this.notify();
    }
  }

  // --- POS DRAFT & ACTIVE BILLING SESSION ---
  getPosDraft() {
    if (!this.posDraft) {
      this.resetPosDraft();
    } else if (!this.posDraft.invoiceNo || !this.posDraft.invoiceNo.startsWith('IN-TS-') || (!this.posDraft.saleItems || this.posDraft.saleItems.length === 0)) {
      this.posDraft.invoiceNo = this.getNextInvoiceNumber();
    }
    return this.posDraft;
  }

  resetPosDraft() {
    this.posDraft = {
      saleItems: [],
      selectedCategory: (this.categories && this.categories[0] && this.categories[0].id) || 'cat-cctv',
      cxName: '',
      cxPhone: '',
      cxAddress: '',
      cxItem: '',
      cxModel: '',
      cxSerialNo: '',
      activeCustomerRecord: null,
      invoiceDate: new Date().toISOString().slice(0, 10),
      invoiceNo: this.getNextInvoiceNumber(),
      serviceCharges: 0,
      advancePayment: 0,
      paymentMethod: 'Bank Transfer',
      isSidePreviewOpen: false
    };
    return this.posDraft;
  }

  getNextInvoiceNumber() {
    const currentYear = new Date().getFullYear();
    const prefix = this.settings.invoicePrefix && this.settings.invoicePrefix.startsWith(`IN-TS-${currentYear}-`)
      ? this.settings.invoicePrefix
      : `IN-TS-${currentYear}-`;
    let maxSeq = 0;
    (this.orders || []).forEach(o => {
      if (o.invoiceNumber) {
        if (o.invoiceNumber.startsWith(prefix)) {
          const numPart = parseInt(o.invoiceNumber.slice(prefix.length), 10);
          if (!isNaN(numPart) && numPart > maxSeq) {
            maxSeq = numPart;
          }
        } else if (o.invoiceNumber.startsWith(`IN-${currentYear}-`)) {
          const numPart = parseInt(o.invoiceNumber.slice(`IN-${currentYear}-`.length), 10);
          if (!isNaN(numPart) && numPart > maxSeq) {
            maxSeq = numPart;
          }
        } else if (o.invoiceNumber.startsWith(`${currentYear}/`) || o.invoiceNumber.startsWith('100/02/')) {
          const parts = o.invoiceNumber.split('/');
          const lastPart = parts[parts.length - 1];
          const numPart = parseInt(lastPart, 10);
          if (!isNaN(numPart) && numPart > maxSeq) {
            maxSeq = numPart;
          }
        }
      }
    });
    if (this.settings.lastInvoiceYear !== currentYear) {
      this.settings.lastInvoiceYear = currentYear;
      this.settings.nextInvoiceSeq = 1;
    }
    const currentSeq = this.settings.nextInvoiceSeq || 1;
    const nextSeq = Math.max(currentSeq, maxSeq + 1);
    const digits = Math.max(4, parseInt(this.settings.invoiceDigits || this.settings.invoicePaddingDigits, 10) || 5);
    return `${prefix}${String(nextSeq).padStart(digits, '0')}`;
  }

  // --- AUTOMATED BILL GENERATION ---
  updateOrder(id, updates) {
    this.recordSnapshot('Update Invoice');
    const order = this.orders.find(o => o.id === id);
    if (!order) return null;
    const oldInvoiceNo = order.invoiceNumber;
    const oldStatus = order.paymentStatus;
    const oldItems = Array.isArray(order.items) ? JSON.parse(JSON.stringify(order.items)) : [];
    const oldGrandTotal = Number(order.grandTotal) || 0;

    // 1. Reconcile inventory stock deltas if items or payment status changed
    if (updates.items !== undefined || updates.paymentStatus !== undefined) {
      const newItems = updates.items !== undefined ? updates.items : order.items;
      const newStatus = updates.paymentStatus !== undefined ? updates.paymentStatus : order.paymentStatus;

      // Restore old items to stock if old invoice was NOT refunded
      if (oldStatus !== 'Refunded' && Array.isArray(oldItems)) {
        for (const oldItem of oldItems) {
          const product = this.products.find(p => 
            (oldItem.productId && p.id === oldItem.productId) ||
            (oldItem.sku && p.sku && p.sku.trim().toLowerCase() === oldItem.sku.trim().toLowerCase()) ||
            (oldItem.name && p.name && p.name.trim().toLowerCase() === oldItem.name.trim().toLowerCase())
          );
          if (product) {
            const qty = Number(oldItem.quantity) || 1;
            product.stock = (Number(product.stock) || 0) + qty;
            product.updatedAt = new Date().toISOString();
          }
        }
      }

      // Deplete new items from stock if new invoice is NOT refunded
      if (newStatus !== 'Refunded' && Array.isArray(newItems)) {
        for (const newItem of newItems) {
          const product = this.products.find(p => 
            (newItem.productId && p.id === newItem.productId) ||
            (newItem.sku && p.sku && p.sku.trim().toLowerCase() === newItem.sku.trim().toLowerCase()) ||
            (newItem.name && p.name && p.name.trim().toLowerCase() === newItem.name.trim().toLowerCase())
          );
          if (product) {
            const qty = Number(newItem.quantity) || 1;
            product.stock = Math.max(0, (Number(product.stock) || 0) - qty);
            product.updatedAt = new Date().toISOString();
          }
        }
      }
    }

    // 2. Reconcile customer total spent delta
    if (updates.grandTotal !== undefined && updates.grandTotal !== oldGrandTotal) {
      const deltaTotal = Number(updates.grandTotal) - oldGrandTotal;
      const custObj = updates.customer || order.customer;
      if (custObj) {
        const cust = this.customers.find(c => 
          (custObj.id && c.id === custObj.id) ||
          (custObj.phone && c.phone && c.phone.trim() === custObj.phone.trim()) ||
          (custObj.name && c.name && c.name.trim().toLowerCase() === custObj.name.trim().toLowerCase())
        );
        if (cust) {
          cust.totalSpent = Math.max(0, (cust.totalSpent || 0) + deltaTotal);
          cust.updatedAt = new Date().toISOString();
        }
      }
    }

    // 3. Update customer profile attributes if provided
    if (updates.customer) {
      const custObj = updates.customer;
      const cust = this.customers.find(c => 
        (custObj.id && c.id === custObj.id) ||
        (custObj.phone && c.phone && c.phone.trim() === custObj.phone.trim()) ||
        (order.customer && order.customer.id && c.id === order.customer.id)
      );
      if (cust) {
        if (custObj.name) cust.name = custObj.name;
        if (custObj.phone !== undefined) cust.phone = custObj.phone;
        if (custObj.address !== undefined) cust.address = custObj.address;
        if (custObj.title !== undefined) cust.title = custObj.title;
        cust.updatedAt = new Date().toISOString();
      }
    }

    // 4. Update the order object
    Object.assign(order, updates);
    order.updatedAt = new Date().toISOString();

    // 5. Update invoice number cascade if changed
    const newInvNo = order.invoiceNumber ? order.invoiceNumber.trim() : oldInvoiceNo;
    if (newInvNo !== oldInvoiceNo) {
      if (Array.isArray(this.payments)) {
        this.payments.forEach(p => {
          if (p.orderId === id || p.invoiceNumber === oldInvoiceNo) {
            p.invoiceNumber = newInvNo;
            p.notes = (p.notes || '').replace(oldInvoiceNo, newInvNo);
          }
        });
      }
      if (order.linkedQuotationId || order.linkedQuotationNumber) {
        const q = (this.quotations || []).find(quote => 
          quote.id === order.linkedQuotationId || 
          quote.quotationNumber === order.linkedQuotationNumber
        );
        if (q) q.linkedInvoiceNumber = newInvNo;
      }
      const currentYear = new Date().getFullYear();
      const prefix = `IN-TS-${currentYear}-`;
      const oldPrefix = `IN-${currentYear}-`;
      if (newInvNo.startsWith(prefix)) {
        const numPart = parseInt(newInvNo.slice(prefix.length), 10);
        if (!isNaN(numPart)) {
          this.settings.nextInvoiceSeq = Math.max(this.settings.nextInvoiceSeq || 1, numPart + 1);
        }
      } else if (newInvNo.startsWith(oldPrefix)) {
        const numPart = parseInt(newInvNo.slice(oldPrefix.length), 10);
        if (!isNaN(numPart)) {
          this.settings.nextInvoiceSeq = Math.max(this.settings.nextInvoiceSeq || 1, numPart + 1);
        }
      }
    }

    // 6. Update linked payment records
    if (Array.isArray(this.payments)) {
      const relatedPayment = this.payments.find(p => p.orderId === id || p.invoiceNumber === newInvNo);
      if (relatedPayment) {
        if (updates.customer?.name) relatedPayment.customerName = updates.customer.name;
        if (updates.paymentMethod) relatedPayment.paymentMethod = updates.paymentMethod;
        if (updates.advancePayment !== undefined) {
          relatedPayment.amount = Number(updates.advancePayment) || 0;
          relatedPayment.paymentType = (order.balancePayment === 0) ? 'Full Payment' : 'Advance Payment';
        }
      }
    }

    order.updatedAt = new Date().toISOString();
    this.logAuditAction('UPDATE_INVOICE', `Completely edited Invoice #${order.invoiceNumber} (${order.customer?.name || 'Walk-in'})`, 'Sales & Invoices');
    this._broadcastFastOp({ kind: 'upsert', orderUpsert: order });
    this.persist(false, 'Update Invoice', true);
    return order;
  }

  resolveDateTime(dateInput, recordId = null) {
    const now = new Date();
    if (!dateInput) return now.toISOString();

    // If dateInput is an ISO string with time
    if (typeof dateInput === 'string' && dateInput.includes('T')) {
      // If it has hardcoded 12:00:00 or 00:00:00
      if (dateInput.includes('T12:00:00') || dateInput.includes('T00:00:00')) {
        // Recover exact creation timestamp from record ID (e.g. ord-175878...)
        if (recordId && typeof recordId === 'string' && recordId.includes('-')) {
          const rawNum = parseInt(recordId.split('-')[1], 10);
          if (!isNaN(rawNum) && rawNum > 1700000000000) {
            return new Date(rawNum).toISOString();
          }
        }
        const datePart = dateInput.split('T')[0];
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        if (datePart === todayStr) {
          return now.toISOString();
        }
      }
      return dateInput;
    }

    // dateInput is "YYYY-MM-DD"
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (dateInput === todayStr) {
      return now.toISOString();
    }

    // Backdated or future chosen date: combine chosen date with current time
    try {
      const parts = String(dateInput).split('-').map(Number);
      if (parts.length === 3) {
        const d = new Date();
        d.setFullYear(parts[0], parts[1] - 1, parts[2]);
        return d.toISOString();
      }
    } catch (e) {}

    return now.toISOString();
  }

  createOrder(orderInput, options = {}) {
    if (!options.skipSnapshot) {
      this.recordSnapshot('Create invoice');
    }
    const autoInvoiceNumber = this.getNextInvoiceNumber();

    // Respect custom invoiceNumber if provided (e.g. from converted quotation or custom admin number)
    const invoiceNumber = (orderInput.invoiceNumber && orderInput.invoiceNumber.trim()) 
      ? orderInput.invoiceNumber.trim() 
      : autoInvoiceNumber;

    const currentYear = new Date().getFullYear();
    const prefix = `IN-TS-${currentYear}-`;
    const oldPrefix = `IN-${currentYear}-`;
    if (invoiceNumber.startsWith(prefix)) {
      const numPart = parseInt(invoiceNumber.slice(prefix.length), 10);
      if (!isNaN(numPart)) {
        this.settings.nextInvoiceSeq = Math.max(this.settings.nextInvoiceSeq || 1, numPart + 1);
      }
    } else if (invoiceNumber.startsWith(oldPrefix)) {
      const numPart = parseInt(invoiceNumber.slice(oldPrefix.length), 10);
      if (!isNaN(numPart)) {
        this.settings.nextInvoiceSeq = Math.max(this.settings.nextInvoiceSeq || 1, numPart + 1);
      }
    } else if (invoiceNumber === autoInvoiceNumber) {
      const autoSeq = parseInt(autoInvoiceNumber.slice(prefix.length), 10);
      if (!isNaN(autoSeq)) {
        this.settings.nextInvoiceSeq = Math.max(this.settings.nextInvoiceSeq || 1, autoSeq + 1);
      }
    }

    // Freeze historical prices at the exact second of sale
    const frozenItems = orderInput.cartItems.map(cartItem => {
      const product = this.products.find(p => p.id === cartItem.productId);
      const unitPrice = cartItem.unitPrice !== undefined ? cartItem.unitPrice : (product ? product.sellingPrice : 0);
      const discountPrice = parseFloat(cartItem.discountPrice) || 0;
      const costPrice = product ? product.costPrice : 0;
      const quantity = cartItem.quantity || 1;

      // Deplete inventory
      if (product) {
        product.stock = Math.max(0, product.stock - quantity);
        product.updatedAt = new Date().toISOString();
      }

      const effectiveRate = Math.max(0, unitPrice - discountPrice);

      return {
        productId: cartItem.productId,
        name: cartItem.name || (product ? product.name : 'Item Description'),
        sku: cartItem.sku || cartItem.itemCode || (product ? product.sku : ''),
        itemCode: cartItem.itemCode || cartItem.sku || (product ? product.sku : ''),
        unitPrice: parseFloat(unitPrice),
        discountPrice: discountPrice,
        costPrice: parseFloat(costPrice),
        quantity: quantity,
        subtotal: parseFloat((effectiveRate * quantity).toFixed(2)),
        warranty: (cartItem.warranty !== undefined && cartItem.warranty !== null && String(cartItem.warranty).trim() !== '')
          ? String(cartItem.warranty).trim()
          : (product && product.warranty ? product.warranty : '1 Year Warranty')
      };
    });

    const subtotal = frozenItems.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    const itemDiscounts = frozenItems.reduce((sum, item) => sum + (item.discountPrice * item.quantity), 0);
    const globalDiscount = parseFloat(orderInput.discount) || 0;
    const totalDiscount = itemDiscounts + globalDiscount;

    const serviceCharges = parseFloat(orderInput.serviceCharges) || 0;
    const invoiceTotal = Math.max(0, (subtotal - totalDiscount) + serviceCharges);
    const advancePayment = parseFloat(orderInput.advancePayment) || 0;
    const balancePayment = Math.max(0, invoiceTotal - advancePayment);

    // Customer association
    let customerObj = null;
    if (orderInput.customer) {
      const existing = this.customers.find(c => 
        (c.phone && orderInput.customer.phone && c.phone.trim() === orderInput.customer.phone.trim()) ||
        (c.id && c.id === orderInput.customer.id)
      );

      const nowIso = new Date().toISOString();
      if (existing) {
        existing.totalSpent += invoiceTotal;
        existing.ordersCount += 1;
        if (orderInput.customer.name) existing.name = orderInput.customer.name;
        if (orderInput.customer.address !== undefined) existing.address = orderInput.customer.address;
        existing.item = orderInput.customer.item || '';
        existing.model = orderInput.customer.model || '';
        existing.serialNo = orderInput.customer.serialNo || '';
        existing.lastVisit = nowIso;
        existing.updatedAt = nowIso;
        customerObj = {
          ...existing,
          name: orderInput.customer.name || existing.name || 'Walk-in Customer',
          phone: orderInput.customer.phone !== undefined ? orderInput.customer.phone : (existing.phone || ''),
          address: orderInput.customer.address !== undefined ? orderInput.customer.address : (existing.address || ''),
          item: orderInput.customer.item || '',
          model: orderInput.customer.model || '',
          serialNo: orderInput.customer.serialNo || ''
        };
      } else if (orderInput.customer.name) {
        const newCust = {
          id: 'cust-' + Date.now(),
          name: orderInput.customer.name,
          phone: orderInput.customer.phone || '',
          email: orderInput.customer.email || '',
          address: orderInput.customer.address || '',
          item: orderInput.customer.item || '',
          model: orderInput.customer.model || '',
          serialNo: orderInput.customer.serialNo || '',
          totalSpent: invoiceTotal,
          ordersCount: 1,
          createdAt: nowIso,
          lastVisit: nowIso,
          updatedAt: nowIso
        };
        this.customers.push(newCust);
        customerObj = { ...newCust };
      }
    }

    const orderId = 'ord-' + Date.now();
    const resolvedOrderDate = this.resolveDateTime(orderInput.date, orderId);

    const newOrder = {
      id: orderId,
      invoiceNumber: invoiceNumber,
      date: resolvedOrderDate,
      category: orderInput.category || 'General',
      linkedQuotationId: orderInput.linkedQuotationId || null,
      linkedQuotationNumber: orderInput.linkedQuotationNumber || null,
      customer: customerObj || {
        name: 'Walk-in Customer',
        phone: 'N/A',
        email: '',
        address: '',
        item: 'Hardware',
        model: 'N/A',
        serialNo: 'N/A'
      },
      items: frozenItems,
      subtotal: parseFloat(subtotal.toFixed(2)),
      totalDiscount: parseFloat(totalDiscount.toFixed(2)),
      serviceCharges: parseFloat(serviceCharges.toFixed(2)),
      grandTotal: parseFloat(invoiceTotal.toFixed(2)),
      advancePayment: parseFloat(advancePayment.toFixed(2)),
      balancePayment: parseFloat(balancePayment.toFixed(2)),
      paymentMethod: orderInput.paymentMethod || 'Cash',
      paymentStatus: balancePayment === 0 ? 'Paid' : 'Partial / Balance Due',
      cashier: orderInput.cashier || 'Admin',
      notes: orderInput.notes || '',
      updatedAt: new Date().toISOString()
    };

    this.orders.unshift(newOrder);
    this.logAuditAction('CREATE_INVOICE', `Created Invoice #${newOrder.invoiceNumber} for '${newOrder.customer?.name || 'Walk-in Customer'}' (Grand Total: Rs. ${newOrder.grandTotal.toLocaleString()})`, 'POS & Billing');

    // Auto-record initial payment transaction in Payment History Ledger
    if (advancePayment > 0) {
      this.payments.unshift({
        id: 'pay-' + Date.now(),
        orderId: newOrder.id,
        invoiceNumber: invoiceNumber,
        date: resolvedOrderDate,
        customerId: customerObj ? customerObj.id : 'walk-in',
        customerName: customerObj ? customerObj.name : 'Walk-in Customer',
        amount: parseFloat(advancePayment.toFixed(2)),
        paymentMethod: orderInput.paymentMethod || 'Cash',
        paymentType: balancePayment === 0 ? 'Full Payment' : 'Advance Payment',
        receiptNo: this.getNextReceiptNo(),
        receivedBy: orderInput.cashier || 'Admin',
        notes: `Payment for invoice ${invoiceNumber}`
      });
    }

    // Instant Persistent Fallback: synchronously write to local storage & IndexedDB immediately
    try {
      const rawBackup = localStorage.getItem('tts_orders_persistent_cache');
      const orderList = rawBackup ? JSON.parse(rawBackup) : [];
      orderList.unshift(newOrder);
      safeLocalStorageSet('tts_orders_persistent_cache', orderList.slice(0, 50));
    } catch (_) {}

    // Immediate save (immediate=true bypasses the 300ms debounce timer) unless caller bundles atomic persist
    if (!options.deferPersist) {
      this._broadcastFastOp({ kind: 'upsert', orderUpsert: newOrder });
      this.persist(true, `Created Invoice ${newOrder.invoiceNumber}`, true);
    }
    return newOrder;
  }// --- PAYMENT HISTORY & CASH LEDGER ---
  recordPayment(paymentData) {
    this.recordSnapshot('Record Payment');
    const entry = {
      id: 'pay-' + Date.now(),
      orderId: paymentData.orderId || null,
      invoiceNumber: paymentData.invoiceNumber || 'Direct Payment',
      date: new Date().toISOString(),
      customerId: paymentData.customerId || 'walk-in',
      customerName: paymentData.customerName || 'Customer',
      amount: parseFloat(paymentData.amount) || 0,
      paymentMethod: paymentData.paymentMethod || 'Cash',
      paymentType: paymentData.paymentType || 'Full Payment',
      receiptNo: paymentData.receiptNo ? formatReceiptNumber(paymentData.receiptNo) : this.getNextReceiptNo(),
      receivedBy: paymentData.receivedBy || 'Admin',
      notes: paymentData.notes || ''
    };
    this.payments.unshift(entry);
    this.persist(false);
    return entry;
  }

  recordBalancePayment(orderId, amount, paymentMethod = 'Cash', notes = '') {
    this.recordSnapshot('Record Balance Settlement');
    const order = this.orders.find(o => o.id === orderId);
    if (!order) return null;

    const payAmount = Math.min(order.balancePayment, parseFloat(amount) || 0);
    order.balancePayment = Math.max(0, order.balancePayment - payAmount);
    order.advancePayment = (Number(order.advancePayment) || 0) + payAmount;
    if (order.balancePayment === 0) {
      order.paymentStatus = 'Paid';
    }
    order.updatedAt = new Date().toISOString();

    const payEntry = this.recordPayment({
      orderId: order.id,
      invoiceNumber: order.invoiceNumber,
      customerId: order.customer?.id,
      customerName: order.customer?.name,
      amount: payAmount,
      paymentMethod,
      paymentType: order.balancePayment === 0 ? 'Balance Clearance' : 'Partial Payment',
      notes: notes || `Settlement of Rs. ${payAmount.toLocaleString()} towards balance`
    });

    this.persist();
    return payEntry;
  }

  markOrderPaid(orderId, paymentMethod = 'Cash', notes = '') {
    this.recordSnapshot('Mark Invoice as Paid');
    const order = this.orders.find(o => o.id === orderId);
    if (!order) return null;

    const grandTotal = Number(order.grandTotal) || 0;
    const currentAdv = Number(order.advancePayment) || 0;
    const remaining = Number(order.balancePayment) || Math.max(0, grandTotal - currentAdv);

    order.advancePayment = grandTotal || (currentAdv + remaining);
    order.balancePayment = 0;
    order.paymentStatus = 'Paid';
    order.updatedAt = new Date().toISOString();

    if (remaining > 0) {
      this.recordPayment({
        orderId: order.id,
        invoiceNumber: order.invoiceNumber,
        customerId: order.customer?.id,
        customerName: order.customer?.name,
        amount: remaining,
        paymentMethod: paymentMethod || order.paymentMethod || 'Cash',
        paymentType: 'Balance Clearance',
        notes: notes || `Full balance settlement for invoice #${order.invoiceNumber}`
      });
    }

    this._broadcastFastOp({ kind: 'upsert', orderUpsert: order });
    this.persist(false, 'Mark Invoice Paid', true);
    return order;
  }

  getPaymentStats() {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayPayments = this.payments.filter(p => (p.date || '').slice(0, 10) === todayStr);
    const totalCollectedToday = todayPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalCash = this.payments.filter(p => (p.paymentMethod || '').toLowerCase() === 'cash').reduce((sum, p) => sum + p.amount, 0);
    const totalBank = this.payments.filter(p => (p.paymentMethod || '').toLowerCase().includes('bank')).reduce((sum, p) => sum + p.amount, 0);
    const totalCard = this.payments.filter(p => (p.paymentMethod || '').toLowerCase().includes('card')).reduce((sum, p) => sum + p.amount, 0);
    const totalOutstanding = this.orders.filter(o => o.paymentStatus !== 'Paid' && o.paymentStatus !== 'Refunded')
      .reduce((sum, o) => sum + (o.balancePayment || 0), 0);

    return {
      totalCollectedToday,
      totalCash,
      totalBank,
      totalCard,
      totalOutstanding,
      totalPaymentsCount: this.payments.length
    };
  }

  // --- CUSTOMER CRM & LEDGER ---
  findOrCreateCustomer(cxData) {
    if (!cxData || !cxData.name) return null;
    let cust = null;
    if (cxData.id) {
      cust = this.customers.find(c => c.id === cxData.id);
    }
    if (!cust && cxData.phone && cxData.phone.trim()) {
      cust = this.customers.find(c => c.phone && c.phone.trim() === cxData.phone.trim());
    }
    if (!cust && cxData.name) {
      cust = this.customers.find(c => (c.name || '').toLowerCase().trim() === cxData.name.toLowerCase().trim());
    }
    if (cust) {
      if (cxData.name) cust.name = cxData.name;
      if (cxData.title !== undefined && cxData.title !== null) cust.title = cxData.title;
      if (cxData.nickname !== undefined && cxData.nickname !== null && cxData.nickname.trim() !== '') cust.nickname = cxData.nickname.trim();
      if (cxData.phone !== undefined && cxData.phone !== null) cust.phone = cxData.phone;
      if (cxData.address !== undefined && cxData.address !== null) cust.address = cxData.address;
      if (cxData.email !== undefined && cxData.email !== null) cust.email = cxData.email;
      if (cxData.item !== undefined && cxData.item !== null) cust.item = cxData.item;
      if (cxData.model !== undefined && cxData.model !== null) cust.model = cxData.model;
      if (cxData.serialNo !== undefined && cxData.serialNo !== null) cust.serialNo = cxData.serialNo;
      cust.updatedAt = new Date().toISOString();
      this.persist(false);
      return cust;
    }

    const nowIso = new Date().toISOString();
    const newCust = {
      id: 'cust-' + Date.now(),
      name: cxData.name,
      title: cxData.title || '',
      nickname: cxData.nickname ? cxData.nickname.trim() : '',
      phone: cxData.phone || '',
      email: cxData.email || '',
      address: cxData.address || '',
      item: cxData.item || '',
      model: cxData.model || '',
      serialNo: cxData.serialNo || '',
      totalSpent: 0,
      ordersCount: 0,
      createdAt: nowIso,
      lastVisit: nowIso,
      updatedAt: nowIso
    };
    this.customers.push(newCust);
    this.persist(false);
    return newCust;
  }

  updateCustomer(id, updates) {
    this.recordSnapshot('Update customer');
    const idx = this.customers.findIndex(c => c.id === id);
    if (idx === -1) return null;
    this.customers[idx] = { ...this.customers[idx], ...updates, updatedAt: new Date().toISOString() };
    this.persist(false);
    return this.customers[idx];
  }

  saveSupplier(supplierData) {
    if (!Array.isArray(this.suppliers)) this.suppliers = [];
    let savedObj = null;
    const idx = this.suppliers.findIndex(s => s.id === supplierData.id);
    if (idx >= 0) {
      this.recordSnapshot('Update Supplier');
      savedObj = { ...this.suppliers[idx], ...supplierData, updatedAt: new Date().toISOString() };
      this.suppliers[idx] = savedObj;
    } else {
      this.recordSnapshot('Create Supplier');
      savedObj = {
        ...supplierData,
        id: supplierData.id || `supp-${Date.now()}`,
        createdAt: supplierData.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.suppliers.unshift(savedObj);
    }

    // Remove any tombstone if re-adding
    if (this.settings?.deletedIds && savedObj.id) {
      delete this.settings.deletedIds[`supp:${tombKey(savedObj.id)}`];
      this._persistTombstonesSync();
    }

    this._broadcastFastOp({
      kind: 'upsert',
      supplierUpsert: savedObj
    });

    this.persist(true, 'Save Supplier', true);
    this._snapshotKnownIds();
    this.notify();
    return savedObj;
  }

  deleteSupplier(id) {
    if (!Array.isArray(this.suppliers)) return false;
    this.recordSnapshot('Delete Supplier');
    const supp = this.suppliers.find(s => s.id === id);
    if (!supp) return false;
    this.suppliers = this.suppliers.filter(s => s.id !== id);
    let binEntry = null;
    if (Array.isArray(this.recycleBin)) {
      binEntry = {
        id: 'bin-' + Date.now(),
        type: 'supplier',
        title: supp.name,
        meta: `Phone: ${supp.phone || 'N/A'} • Contact: ${supp.contactPerson || 'N/A'}`,
        data: supp,
        deletedAt: new Date().toISOString(),
        deletedBy: 'Admin',
        reason: 'Deleted from Suppliers Directory'
      };
      this.recycleBin.unshift(binEntry);
    }

    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    const nowIso = new Date().toISOString();
    this.settings.deletedIds[`supp:${tombKey(id)}`] = `D|${nowIso}`;
    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();

    this._broadcastFastOp({
      kind: 'delete',
      prefix: 'supp',
      id,
      binEntry,
      tombsPatch: { [`supp:${tombKey(id)}`]: `D|${nowIso}` }
    });

    this.persist(true, 'Delete Supplier', true);
    this._snapshotKnownIds();
    this.notify();
    return true;
  }

  getSupplier(id) {
    if (!Array.isArray(this.suppliers)) return null;
    return this.suppliers.find(s => s.id === id) || null;
  }

  // --- PROCUREMENT & PURCHASE ORDERS WORKFLOW ---
  getNextPurchaseNumber() {
    const currentYear = new Date().getFullYear();
    const prefix = `PUR-${currentYear}-`;
    let maxSeq = 0;
    (this.purchases || []).forEach(p => {
      if (p && p.invoiceNumber) {
        if (p.invoiceNumber.startsWith(prefix)) {
          const numPart = parseInt(p.invoiceNumber.slice(prefix.length), 10);
          if (!isNaN(numPart) && numPart > maxSeq) maxSeq = numPart;
        } else if (p.invoiceNumber.startsWith('PUR-')) {
          const numPart = parseInt(p.invoiceNumber.replace('PUR-', ''), 10);
          if (!isNaN(numPart) && numPart > maxSeq) maxSeq = numPart;
        }
      }
    });
    const nextSeq = Math.max(maxSeq + 1, (this.purchases || []).length + 1);
    return `${prefix}${String(nextSeq).padStart(3, '0')}`;
  }

  recordPurchase(purchaseData) {
    this.recordSnapshot('Record Purchase Order');
    const nowIso = new Date().toISOString();
    if (!Array.isArray(this.purchases)) this.purchases = [];
    if (!Array.isArray(this.products)) this.products = [];

    const stockPatches = [];
    const restockedItems = [];

    (purchaseData.items || []).forEach(item => {
      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      const unitPrice = parseFloat(item.unitPrice) || 0;

      // Match product: by productId, or SKU, or exact Name
      let product = null;
      if (item.productId) {
        product = this.products.find(p => p.id === item.productId);
      }
      if (!product && item.itemCode) {
        product = this.products.find(p => p.sku && p.sku.toLowerCase() === item.itemCode.toLowerCase());
      }
      if (!product && item.sku) {
        product = this.products.find(p => p.sku && p.sku.toLowerCase() === item.sku.toLowerCase());
      }
      if (!product && item.name) {
        product = this.products.find(p => p.name && p.name.trim().toLowerCase() === item.name.trim().toLowerCase());
      }

      if (product) {
        // Increment stock
        const prevStock = parseInt(product.stock, 10) || 0;
        product.stock = prevStock + qty;
        if (unitPrice > 0) {
          product.costPrice = unitPrice;
        }
        product.updatedAt = nowIso;
        stockPatches.push({ id: product.id, stock: product.stock, updatedAt: nowIso });
        restockedItems.push({
          ...item,
          productId: product.id,
          sku: product.sku || item.itemCode || '',
          name: product.name,
          category: product.category,
          unitPrice: unitPrice,
          quantity: qty,
          total: qty * unitPrice,
          previousStock: prevStock,
          newStock: product.stock
        });
      } else {
        // Create new product in inventory
        const generatedSku = item.itemCode || item.sku || (this.generateItemCode ? this.generateItemCode('cat-cctv') : `SKU-${Math.floor(1000 + Math.random() * 9000)}`);
        const sellingPrice = parseFloat(item.sellingPrice) || Math.round(unitPrice * 1.25);
        const newProduct = {
          id: 'prod-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          name: item.name || 'Purchased Item',
          sku: generatedSku,
          category: item.category || 'General',
          subcategory: item.subcategory || '',
          brand: item.brand || (purchaseData.supplier?.name || 'Tech Tribe'),
          costPrice: unitPrice,
          sellingPrice: sellingPrice,
          stock: qty,
          minStockAlert: 2,
          warranty: item.warranty || 'Standard Warranty',
          description: `Procured via ${purchaseData.invoiceNumber || 'Inbound Bill'} from ${purchaseData.supplier?.name || 'Supplier'}`,
          createdAt: nowIso,
          updatedAt: nowIso
        };
        this.products.unshift(newProduct);
        stockPatches.push({ id: newProduct.id, stock: newProduct.stock, updatedAt: nowIso });
        restockedItems.push({
          ...item,
          productId: newProduct.id,
          sku: newProduct.sku,
          name: newProduct.name,
          category: newProduct.category,
          unitPrice: unitPrice,
          quantity: qty,
          total: qty * unitPrice,
          previousStock: 0,
          newStock: qty,
          isNewProduct: true
        });
      }
    });

    const supplierObj = purchaseData.supplier || {};
    const totalAmount = parseFloat(purchaseData.totalAmount) || restockedItems.reduce((s, it) => s + (it.total || 0), 0);
    const totalQty = restockedItems.reduce((s, it) => s + (it.quantity || 1), 0);

    const purchaseRecord = {
      id: purchaseData.id || `pur-${Date.now()}`,
      invoiceNumber: purchaseData.invoiceNumber || this.getNextPurchaseNumber(),
      date: purchaseData.date || nowIso,
      supplierId: supplierObj.id || '',
      supplierName: supplierObj.name || purchaseData.supplierName || 'Unknown Supplier',
      supplierPhone: supplierObj.phone || '',
      supplierContactPerson: supplierObj.contactPerson || '',
      supplierCategory: supplierObj.category || '',
      supplierCreditTerms: supplierObj.creditTerms || '',
      paymentMethod: purchaseData.paymentMethod || 'Bank Transfer',
      notes: purchaseData.notes || '',
      items: restockedItems,
      totalAmount,
      totalQty,
      status: purchaseData.status || 'Received',
      createdAt: nowIso,
      updatedAt: nowIso
    };

    // Remove any tombstone if re-adding
    if (this.settings?.deletedIds && purchaseRecord.id) {
      delete this.settings.deletedIds[`pur:${tombKey(purchaseRecord.id)}`];
      this._persistTombstonesSync();
    }

    this.purchases.unshift(purchaseRecord);

    this.logAuditAction(
      'RECORD_PURCHASE',
      `Inbound Purchase ${purchaseRecord.invoiceNumber} recorded from '${purchaseRecord.supplierName}' - Total: Rs. ${totalAmount.toLocaleString()} (${totalQty} units restocked into inventory)`,
      'Procurement & Inventory'
    );

    this._broadcastFastOp({
      kind: 'upsert',
      purchaseUpsert: purchaseRecord,
      stockPatches
    });

    this.persist(true, `Purchase ${purchaseRecord.invoiceNumber}`, true);
    this._snapshotKnownIds();
    this.notify();

    return purchaseRecord;
  }

  deletePurchase(id) {
    if (!Array.isArray(this.purchases)) return false;
    this.recordSnapshot('Delete Purchase Order');
    const pur = this.purchases.find(p => p.id === id);
    if (!pur) return false;
    this.purchases = this.purchases.filter(p => p.id !== id);

    let binEntry = null;
    if (Array.isArray(this.recycleBin)) {
      binEntry = {
        id: 'bin-' + Date.now(),
        type: 'purchase',
        title: `Purchase ${pur.invoiceNumber}`,
        meta: `Supplier: ${pur.supplierName} • Total: Rs. ${(pur.totalAmount || 0).toLocaleString()} • ${pur.totalQty || 0} items`,
        data: pur,
        deletedAt: new Date().toISOString(),
        deletedBy: 'Admin',
        reason: 'Deleted from Purchase History'
      };
      this.recycleBin.unshift(binEntry);
    }

    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    const nowIso = new Date().toISOString();
    this.settings.deletedIds[`pur:${tombKey(id)}`] = `D|${nowIso}`;
    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();

    this._broadcastFastOp({
      kind: 'delete',
      prefix: 'pur',
      id,
      binEntry,
      tombsPatch: { [`pur:${tombKey(id)}`]: `D|${nowIso}` }
    });

    this.persist(true, 'Delete Purchase Order', true);
    this._snapshotKnownIds();
    this.notify();
    return true;
  }

  getSupplierPurchases(supplierIdOrName) {
    if (!Array.isArray(this.purchases)) return [];
    if (!supplierIdOrName) return [];
    const query = String(supplierIdOrName).trim().toLowerCase();
    return this.purchases.filter(p => 
      (p.supplierId && p.supplierId === supplierIdOrName) ||
      (p.supplierName && p.supplierName.trim().toLowerCase() === query)
    );
  }

  getCustomerLedger(customerId) {
    const cust = this.customers.find(c => c.id === customerId);
    if (!cust) return null;

    // Find all orders associated with this customer
    const orders = this.orders.filter(o => 
      (o.customer && o.customer.id === customerId) ||
      (o.customer && o.customer.phone && cust.phone && o.customer.phone.trim() === cust.phone.trim()) ||
      (o.customer && o.customer.name && o.customer.name.trim().toLowerCase() === cust.name.trim().toLowerCase())
    );

    const totalSpent = orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
    const totalPaid = orders.reduce((sum, o) => sum + (o.advancePayment || 0), 0);
    const outstandingBalance = orders.reduce((sum, o) => sum + (o.balancePayment || 0), 0);

    return {
      customer: cust,
      totalSpent,
      totalPaid,
      outstandingBalance,
      ordersCount: orders.length,
      orders
    };
  }

  // ==========================================================================
  //  NINTAVUR CHESS UNION — BRANCHES, COACHES, STUDENTS, ATTENDANCE & TOURNAMENTS
  // ==========================================================================

  get students() {
    return this.customers || [];
  }

  set students(val) {
    this.customers = Array.isArray(val) ? val : [];
  }

  getNextStudentNumber() {
    let maxSeq = Number(this._globalMaxStudentNum) || 0;
    (this.customers || []).forEach(c => {
      const m = String(c?.studentNo || '').match(/(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10) || 0;
        if (n > maxSeq) maxSeq = n;
      }
    });
    const next = Math.max(maxSeq + 1, (this.customers || []).length + 1);
    this._globalMaxStudentNum = next;
    return `NCU-STU-${String(next).padStart(4, '0')}`;
  }

  _formatCoachTitleName(coach) {
    if (!coach || !coach.name) return '';
    return coach.fideTitle && coach.fideTitle !== 'None / Executive Official'
      ? `${coach.fideTitle.split(' ')[0]} ${coach.name}`
      : coach.name;
  }

  _getCoachesForBranch(branchId = '', branchName = '') {
    const branchObj = (this.branches || []).find(b =>
      (branchId && b.id === branchId) ||
      (branchName && b.name && b.name.trim().toLowerCase() === String(branchName).trim().toLowerCase())
    ) || null;
    const normBranchName = String(branchObj?.name || branchName || '').trim().toLowerCase();
    const matched = [];
    const seenIds = new Set();
    const addIfMatch = (c) => {
      if (!c || !c.id || seenIds.has(c.id)) return;
      seenIds.add(c.id);
      matched.push(c);
    };
    if (branchObj?.headCoachId) {
      addIfMatch((this.coaches || []).find(c => c.id === branchObj.headCoachId));
    }
    (this.coaches || []).forEach(c => {
      if (!c) return;
      const byId = (branchObj?.id && c.branchId === branchObj.id) || (branchId && c.branchId === branchId);
      const byName = normBranchName && c.branchName && c.branchName.trim().toLowerCase() === normBranchName;
      if (byId || byName) addIfMatch(c);
    });
    const coachIds = matched.map(c => c.id);
    const coachNames = matched.map(c => this._formatCoachTitleName(c)).filter(Boolean);
    return {
      branchObj,
      coaches: matched,
      coachIds,
      coachNames,
      coachName: coachNames.join(', ')
    };
  }

  syncAllBranchCoachesToStudents(targetBranchId = null) {
    if (!Array.isArray(this.customers)) return;
    const targetNorm = targetBranchId ? String(targetBranchId) : '';
    const targetBrObj = targetNorm ? (this.branches || []).find(b => b.id === targetNorm) : null;
    const targetBrName = String(targetBrObj?.name || '').trim().toLowerCase();
    this.customers.forEach(stu => {
      if (!stu) return;
      if (targetNorm) {
        const matchId = stu.branchId === targetNorm;
        const matchName = targetBrName && String(stu.branchName || '').trim().toLowerCase() === targetBrName;
        if (!matchId && !matchName) return;
      }
      const { branchObj, coachIds, coachNames, coachName } = this._getCoachesForBranch(stu.branchId, stu.branchName);
      if (branchObj) {
        stu.branchId = branchObj.id;
        stu.branchName = branchObj.name;
      }
      stu.coachIds = coachIds;
      stu.coachNames = coachNames;
      if (coachIds.length > 0) {
        stu.coachId = coachIds[0];
        stu.coachName = coachName;
      } else {
        stu.coachId = '';
        stu.coachName = '';
      }
    });
  }

  syncAllBranchStudentsToSchedules(targetBranchId = null) {
    if (!Array.isArray(this.classSchedules)) return;
    const validStudentSet = new Set((this.customers || []).filter(s => s && s.id).map(s => s.id));
    const targetNorm = targetBranchId ? String(targetBranchId) : '';
    const targetBrObj = targetNorm ? (this.branches || []).find(b => b.id === targetNorm) : null;
    const targetBrName = String(targetBrObj?.name || '').trim().toLowerCase();

    this.classSchedules.forEach(cls => {
      if (!cls) return;
      if (cls.isSpecialClass || cls.classType === 'special') return;
      if (targetNorm) {
        const matchId = cls.branchId === targetNorm;
        const matchName = targetBrName && String(cls.branchName || '').trim().toLowerCase() === targetBrName;
        if (!matchId && !matchName) return;
      }
      const brObj = (this.branches || []).find(b =>
        (cls.branchId && b.id === cls.branchId) ||
        (cls.branchName && b.name && b.name.trim().toLowerCase() === String(cls.branchName).trim().toLowerCase())
      ) || null;
      const clsBrId = brObj?.id || cls.branchId || '';
      const clsBrName = String(brObj?.name || cls.branchName || '').trim().toLowerCase();
      const branchStuIds = (this.customers || [])
        .filter(s => s && s.id && ((clsBrId && s.branchId === clsBrId) || (clsBrName && String(s.branchName || '').trim().toLowerCase() === clsBrName)))
        .map(s => s.id);
      const existingKept = (Array.isArray(cls.studentIds) ? cls.studentIds : []).filter(sid => validStudentSet.has(sid));
      cls.studentIds = Array.from(new Set([...branchStuIds, ...existingKept]));
    });
  }

  saveStudent(studentData) {
    if (this.isViewer() || this.isStudent() || this.isCoach()) return null;
    if (!Array.isArray(this.customers)) this.customers = [];
    const nowIso = new Date().toISOString();
    const branchObj = (this.branches || []).find(b => b.id === studentData.branchId || b.name === studentData.branchName);
    let finalBranchId = branchObj ? branchObj.id : (studentData.branchId || (this.branches?.[0]?.id || ''));
    let finalBranchName = branchObj ? branchObj.name : (studentData.branchName || (this.branches?.[0]?.name || ''));
    if (this.isBranchAdmin?.()) {
      const allowedIds = (this.getAllowedBranchIds?.() || []).map(String).filter(Boolean);
      if (allowedIds.length > 0 && !allowedIds.includes(String(finalBranchId || ''))) {
        const fallbackBr = (this.branches || []).find(b => b && allowedIds.includes(String(b.id))) || this.branches?.[0];
        finalBranchId = fallbackBr?.id || allowedIds[0];
        finalBranchName = fallbackBr?.name || finalBranchName;
      }
    }
    const branchCoaches = this._getCoachesForBranch(finalBranchId, finalBranchName);
    const explicitCoach = (this.coaches || []).find(c => c.id === studentData.coachId || c.name === studentData.coachName);
    const rawCoachName = studentData.coachName && studentData.coachName !== 'FM Kavindu Perera'
      ? studentData.coachName
      : '';
    const resolvedCoachIds = branchCoaches.coachIds.length > 0
      ? branchCoaches.coachIds
      : (explicitCoach ? [explicitCoach.id] : []);
    const resolvedCoachNames = branchCoaches.coachNames.length > 0
      ? branchCoaches.coachNames
      : (explicitCoach ? [this._formatCoachTitleName(explicitCoach)] : (rawCoachName ? [rawCoachName] : []));

    const normalized = {
      ...studentData,
      studentNo: (studentData.studentNo && String(studentData.studentNo).trim()) || this.getNextStudentNumber(),
      name: String(studentData.name || 'Unnamed Student').trim(),
      fideId: String(studentData.fideId || '').trim(),
      rating: Number(studentData.rating) || 1200,
      rapidRating: Number(studentData.rapidRating) > 0 ? Number(studentData.rapidRating) : null,
      blitzRating: Number(studentData.blitzRating) > 0 ? Number(studentData.blitzRating) : null,
      puzzleRating: Number(studentData.puzzleRating) > 0 ? Number(studentData.puzzleRating) : null,
      ageCategory: studentData.ageCategory || 'U12',
      age: Number(studentData.age) || 10,
      gender: studentData.gender || 'Boy',
      beltLevel: studentData.beltLevel || 'Knight Level (Intermediate)',
      branchId: finalBranchId,
      branchName: finalBranchName,
      coachId: resolvedCoachIds[0] || (studentData.coachId || ''),
      coachIds: resolvedCoachIds,
      coachNames: resolvedCoachNames,
      coachName: resolvedCoachNames.join(', '),
      batch: studentData.batch || 'Intermediate / FIDE Rated',
      phone: String(studentData.phone || studentData.parentPhone || '').trim(),
      parentName: String(studentData.parentName || '').trim(),
      parentPhone: String(studentData.parentPhone || studentData.phone || '').trim(),
      whatsappPhone: String(studentData.whatsappPhone || studentData.parentPhone || studentData.phone || '').trim(),
      email: String(studentData.email || '').toLowerCase().trim(),
      portalEnabled: studentData.portalEnabled !== undefined
        ? Boolean(studentData.portalEnabled && String(studentData.email || '').trim())
        : undefined,
      portalAllowGoogle: studentData.portalAllowGoogle !== undefined ? Boolean(studentData.portalAllowGoogle) : undefined,
      address: String(studentData.address || '').trim(),
      school: String(studentData.school || '').trim(),
      monthlyFee: studentData.feeStatus === 'Free'
        ? 0
        : (studentData.monthlyFee !== undefined && studentData.monthlyFee !== null && studentData.monthlyFee !== ''
            ? Math.max(0, Number(studentData.monthlyFee) || 0)
            : (branchObj?.defaultStudentFeeLkr !== undefined && branchObj?.defaultStudentFeeLkr !== null
                ? Math.max(0, Number(branchObj.defaultStudentFeeLkr) || 0)
                : 0)),
      hoursPerDay: (studentData.hoursPerDay !== undefined || studentData.dailyHours !== undefined)
        ? (Math.max(0.5, Number(studentData.hoursPerDay ?? studentData.dailyHours) || Number(branchObj?.defaultHoursPerDay) || 2))
        : (Number(branchObj?.defaultHoursPerDay) || undefined),
      feeStatus: studentData.feeStatus || 'Due',
      photoUrl: studentData.photoUrl !== undefined ? studentData.photoUrl : undefined,
      enrolledDate: studentData.enrolledDate ? String(studentData.enrolledDate).slice(0, 10) : undefined,
      addedFeeMonths: Array.isArray(studentData.addedFeeMonths)
        ? Array.from(new Set(studentData.addedFeeMonths.filter(m => /^\d{4}-\d{2}$/.test(String(m))))).sort()
        : undefined,
      feePayments: Array.isArray(studentData.feePayments) ? studentData.feePayments : undefined,
      attendancePct: studentData.attendancePct !== undefined ? Number(studentData.attendancePct) : 0,
      classesAttended: studentData.classesAttended !== undefined ? Number(studentData.classesAttended) : 0,
      totalClassesHeld: studentData.totalClassesHeld !== undefined ? Number(studentData.totalClassesHeld) : 0,
      tournamentPoints: studentData.tournamentPoints !== undefined ? Number(studentData.tournamentPoints) : 0,
      tournamentsPlayedCount: Array.isArray(studentData.tournamentsPlayed) ? studentData.tournamentsPlayed.length : (Number(studentData.tournamentsPlayedCount) || 0),
      tournamentsPlayed: Array.isArray(studentData.tournamentsPlayed) ? studentData.tournamentsPlayed : [],
      achievements: Array.isArray(studentData.achievements) ? studentData.achievements : [],
      status: studentData.status || 'Active',
      updatedAt: nowIso
    };

    const cleanInputId = studentData.id && String(studentData.id).trim() ? String(studentData.id).trim() : '';
    const existingIdx = this.customers.findIndex(c =>
      c && (
        (cleanInputId && String(c.id || '') === cleanInputId) ||
        (normalized.studentNo && String(c.studentNo || '') === String(normalized.studentNo))
      )
    );
    let saved = null;
    let transferredFromBranchId = '';
    if (existingIdx >= 0) {
      this.recordSnapshot('Update Student');
      const prev = this.customers[existingIdx];
      if (prev.branchId && String(prev.branchId) !== String(normalized.branchId || '')) {
        transferredFromBranchId = String(prev.branchId);
      }
      const safeId = cleanInputId || (prev.id && String(prev.id).trim()) || (`stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      saved = {
        ...prev,
        ...normalized,
        id: safeId,
        ...(transferredFromBranchId ? { previousBranchId: transferredFromBranchId, branchTransferredAt: nowIso } : {}),
        portalEnabled: normalized.portalEnabled !== undefined ? normalized.portalEnabled : (prev.portalEnabled !== false && Boolean(normalized.email || prev.email)),
        portalAllowGoogle: normalized.portalAllowGoogle !== undefined ? normalized.portalAllowGoogle : (prev.portalAllowGoogle !== false),
        hoursPerDay: normalized.hoursPerDay !== undefined ? normalized.hoursPerDay : (Number(prev.hoursPerDay ?? prev.dailyHours) > 0 ? Number(prev.hoursPerDay ?? prev.dailyHours) : 2),
        photoUrl: normalized.photoUrl !== undefined ? normalized.photoUrl : (prev.photoUrl || ''),
        feeStatus: studentData.feeStatus !== undefined ? normalized.feeStatus : (prev.feeStatus || 'Due'),
        enrolledDate: normalized.enrolledDate || prev.enrolledDate || (prev.createdAt || nowIso).slice(0, 10),
        addedFeeMonths: normalized.addedFeeMonths !== undefined
          ? Array.from(new Set([...(Array.isArray(prev.addedFeeMonths) ? prev.addedFeeMonths : []), ...normalized.addedFeeMonths])).sort()
          : (Array.isArray(prev.addedFeeMonths) ? prev.addedFeeMonths : []),
        feePayments: normalized.feePayments || prev.feePayments || [],
        tournamentsPlayed: normalized.tournamentsPlayed.length ? normalized.tournamentsPlayed : (prev.tournamentsPlayed || []),
        achievements: normalized.achievements.length ? normalized.achievements : (prev.achievements || [])
      };
      this.customers[existingIdx] = saved;
    } else {
      this.recordSnapshot('Add Student');
      const newId = cleanInputId || (`stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      saved = {
        totalSpent: 0,
        ordersCount: 0,
        createdAt: nowIso,
        ...normalized,
        id: newId,
        enrolledDate: normalized.enrolledDate || nowIso.slice(0, 10),
        addedFeeMonths: normalized.addedFeeMonths || [],
        hoursPerDay: normalized.hoursPerDay !== undefined ? normalized.hoursPerDay : 2
      };
      this.customers.unshift(saved);
    }

    // If transferred to a different branch, remove student from the OLD branch's regular class rosters
    const modifiedOldSchedules = [];
    if (transferredFromBranchId && Array.isArray(this.classSchedules)) {
      const sidStr = String(saved.id);
      this.classSchedules = this.classSchedules.map(cls => {
        if (!cls || cls.isSpecialClass || cls.classType === 'special') return cls;
        if (String(cls.branchId || '') !== transferredFromBranchId) return cls;
        if (!Array.isArray(cls.studentIds) || !cls.studentIds.some(id => String(id) === sidStr)) return cls;
        const nextCls = {
          ...cls,
          studentIds: cls.studentIds.filter(id => String(id) !== sidStr),
          updatedAt: nowIso
        };
        modifiedOldSchedules.push(nextCls);
        return nextCls;
      });
    }

    this.syncAllBranchStudentsToSchedules(saved.branchId);
    if (transferredFromBranchId || modifiedOldSchedules.length > 0) {
      this.recalculateAllStudentAttendancePercentages();
      if (modifiedOldSchedules.length > 0) {
        this._pushCriticalD1Batch?.({
          upserts: modifiedOldSchedules.map(c => ({ collection: 'classSchedules', id: String(c.id), data: c, updatedAt: nowIso }))
        });
      }
    }
    this.logAuditAction('SAVE_STUDENT', `Saved student '${saved.name}' (${saved.studentNo} • FIDE: ${saved.fideId || 'N/A'} • Branch: ${saved.branchName})`, 'Students & FIDE CRM');
    this.persist(true, `Save Student ${saved.name}`, true);
    this.notify();
    return saved;
  }

  /**
   * Add an existing student to an additional branch WITHOUT removing them from their home branch.
   * Each branch enrollment maintains its own independent fee rate, payment mode, status, and attendance.
   */
  enrollStudentInBranch(studentId, targetBranchId, opts = {}) {
    if (this.isViewer() || this.isStudent() || this.isCoach()) return null;
    const stuIdx = (this.customers || []).findIndex(c => c && String(c.id) === String(studentId));
    if (stuIdx < 0) return null;
    const targetBranch = (this.branches || []).find(b => b && String(b.id) === String(targetBranchId));
    if (!targetBranch) return null;

    const stu = this.customers[stuIdx];
    const nowIso = new Date().toISOString();
    const homeId = String(stu.branchId || '');
    const tId = String(targetBranch.id);

    const existingEnrollments = Array.isArray(stu.branchEnrollments) ? [...stu.branchEnrollments] : [];
    // Ensure home branch enrollment snapshot exists so both branches stay cleanly separated
    if (homeId && !existingEnrollments.some(e => e && String(e.branchId) === homeId)) {
      const homeBr = (this.branches || []).find(b => b && String(b.id) === homeId);
      existingEnrollments.push({
        branchId: homeId,
        branchName: stu.branchName || homeBr?.name || 'Home Branch',
        enrolledDate: stu.enrolledDate || (stu.createdAt || nowIso).slice(0, 10),
        paymentMode: homeBr?.paymentMode === 'daily' ? 'daily' : 'monthly',
        monthlyFee: stu.monthlyFee !== undefined && stu.monthlyFee !== null ? Math.max(0, Number(stu.monthlyFee) || 0) : Math.max(0, Number(homeBr?.defaultStudentFeeLkr ?? 0) || 0),
        dailyFee: stu.dailyFee !== undefined ? Number(stu.dailyFee) : (Number(homeBr?.defaultDayFeeLkr) || 0),
        feeStatus: stu.feeStatus || 'Due',
        feePayments: Array.isArray(stu.feePayments) ? stu.feePayments : [],
        status: stu.status || 'Active',
        addedAt: stu.createdAt || nowIso
      });
    }

    const alreadyInTarget = existingEnrollments.some(e => e && String(e.branchId) === tId) || homeId === tId;
    if (!alreadyInTarget) {
      existingEnrollments.push({
        branchId: tId,
        branchName: targetBranch.name,
        enrolledDate: opts.enrolledDate || nowIso.slice(0, 10),
        paymentMode: targetBranch.paymentMode === 'daily' ? 'daily' : 'monthly',
        monthlyFee: opts.monthlyFee !== undefined ? Math.max(0, Number(opts.monthlyFee) || 0) : Math.max(0, Number(targetBranch.defaultStudentFeeLkr ?? 0) || 0),
        dailyFee: opts.dailyFee !== undefined ? Math.max(0, Number(opts.dailyFee) || 0) : (Number(targetBranch.defaultDayFeeLkr) || 0),
        feeStatus: 'Due',
        feePayments: [],
        status: 'Active',
        addedAt: nowIso
      });
    }

    const nextBranchIds = Array.from(new Set([
      ...getStudentBranchIds(stu),
      ...(homeId ? [homeId] : []),
      tId
    ]));

    const updatedStu = {
      ...stu,
      branchIds: nextBranchIds,
      branchEnrollments: existingEnrollments,
      updatedAt: nowIso
    };
    this.customers[stuIdx] = updatedStu;

    // Sync student into the target branch's regular class schedules (keeping old branch schedules intact!)
    const updatedScheds = [];
    if (Array.isArray(this.classSchedules)) {
      const sidStr = String(updatedStu.id);
      this.classSchedules = this.classSchedules.map(cls => {
        if (!cls || cls.isSpecialClass || cls.classType === 'special') return cls;
        if (String(cls.branchId || '') !== tId) return cls;
        const curIds = Array.isArray(cls.studentIds) ? cls.studentIds : [];
        if (curIds.some(id => String(id) === sidStr)) return cls;
        const nextCls = { ...cls, studentIds: [...curIds, sidStr], updatedAt: nowIso };
        updatedScheds.push(nextCls);
        return nextCls;
      });
    }

    this.recalculateAllStudentAttendancePercentages();
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('ENROLL_STUDENT_BRANCH', `Added '${updatedStu.name}' to '${targetBranch.name}' (kept in '${updatedStu.branchName}')`, 'Branches & Coaches');
    this.persist(true, `Enroll ${updatedStu.name} -> ${targetBranch.name}`, true);
    this._pushCriticalD1Batch?.({
      upserts: [
        { collection: 'customers', id: String(updatedStu.id), data: updatedStu, updatedAt: nowIso },
        ...updatedScheds.map(c => ({ collection: 'classSchedules', id: String(c.id), data: c, updatedAt: nowIso }))
      ]
    });
    this.notify();
    return updatedStu;
  }

  /**
   * Remove a student from a secondary branch enrollment (without deleting the student or touching their home branch).
   */
  removeStudentFromSecondaryBranch(studentId, branchId) {
    if (this.isViewer() || this.isStudent() || this.isCoach()) return false;
    const stuIdx = (this.customers || []).findIndex(c => c && String(c.id) === String(studentId));
    if (stuIdx < 0) return false;
    const stu = this.customers[stuIdx];
    const bIdStr = String(branchId || '');
    if (!bIdStr || String(stu.branchId || '') === bIdStr) return false; // cannot remove home branch this way

    const nowIso = new Date().toISOString();
    const updatedStu = {
      ...stu,
      branchIds: getStudentBranchIds(stu).filter(id => id !== bIdStr),
      branchEnrollments: (Array.isArray(stu.branchEnrollments) ? stu.branchEnrollments : []).filter(e => e && String(e.branchId) !== bIdStr),
      updatedAt: nowIso
    };
    this.customers[stuIdx] = updatedStu;

    const updatedScheds = [];
    if (Array.isArray(this.classSchedules)) {
      const sidStr = String(updatedStu.id);
      this.classSchedules = this.classSchedules.map(cls => {
        if (!cls || cls.isSpecialClass || cls.classType === 'special') return cls;
        if (String(cls.branchId || '') !== bIdStr) return cls;
        if (!Array.isArray(cls.studentIds) || !cls.studentIds.some(id => String(id) === sidStr)) return cls;
        const nextCls = { ...cls, studentIds: cls.studentIds.filter(id => String(id) !== sidStr), updatedAt: nowIso };
        updatedScheds.push(nextCls);
        return nextCls;
      });
    }

    this.recalculateAllStudentAttendancePercentages();
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('REMOVE_STUDENT_BRANCH', `Removed '${updatedStu.name}' from secondary branch ${bIdStr}`, 'Branches & Coaches');
    this.persist(true, `Remove branch enrollment ${updatedStu.name}`, true);
    this._pushCriticalD1Batch?.({
      upserts: [
        { collection: 'customers', id: String(updatedStu.id), data: updatedStu, updatedAt: nowIso },
        ...updatedScheds.map(c => ({ collection: 'classSchedules', id: String(c.id), data: c, updatedAt: nowIso }))
      ]
    });
    this.notify();
    return true;
  }

  /**
   * Merge a duplicate student record into the real/primary student with field-by-field selection.
   * Re-links branch enrollments, attendance sessions, class schedules, fee payments, orders & achievements.
   */
  mergeDuplicateStudents(primaryId, duplicateId, fieldSelections = {}, mergeOptions = {}) {
    const curRole = String(this.currentUser?.role || '').toLowerCase().trim();
    const isAdmin = Boolean(this.currentUser && !this.isViewer?.() && !this.isStudent?.() && !this.isCoach?.() && !this.isBranchAdmin?.() && (this.isSuperAdmin?.(this.currentUser.email) || ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(curRole)));
    if (!isAdmin) return null;
    if (!primaryId || !duplicateId || String(primaryId) === String(duplicateId)) return null;

    const pIdx = (this.customers || []).findIndex(c => c && String(c.id) === String(primaryId));
    const dIdx = (this.customers || []).findIndex(c => c && String(c.id) === String(duplicateId));
    if (pIdx < 0 || dIdx < 0) return null;

    this.recordSnapshot('Merge Duplicate Students');
    const primary = this.customers[pIdx];
    const dup = this.customers[dIdx];
    const pIdStr = String(primary.id);
    const dIdStr = String(dup.id);
    const nowIso = new Date().toISOString();

    const merged = { ...primary };
    const copyableFields = [
      'name', 'phone', 'parentPhone', 'whatsappPhone', 'parentName', 'email',
      'school', 'address', 'age', 'ageCategory', 'gender', 'fideId', 'rating',
      'rapidRating', 'blitzRating', 'monthlyFee', 'hoursPerDay', 'photoUrl', 'enrolledDate', 'batch'
    ];
    copyableFields.forEach(k => {
      if (fieldSelections[k] === true && dup[k] !== undefined && dup[k] !== null && dup[k] !== '') {
        merged[k] = dup[k];
      }
    });

    // Merge branch enrollments (preserve each branch separately with its own fee & status)
    if (mergeOptions.branches !== false) {
      const enrMap = new Map();
      const addEnr = (sObj) => {
        if (sObj.branchId) {
          const br = (this.branches || []).find(b => b && String(b.id) === String(sObj.branchId));
          enrMap.set(String(sObj.branchId), {
            branchId: String(sObj.branchId),
            branchName: sObj.branchName || br?.name || 'Branch',
            enrolledDate: sObj.enrolledDate || (sObj.createdAt || nowIso).slice(0, 10),
            paymentMode: br?.paymentMode === 'daily' ? 'daily' : 'monthly',
            monthlyFee: sObj.monthlyFee !== undefined && sObj.monthlyFee !== null ? Math.max(0, Number(sObj.monthlyFee) || 0) : Math.max(0, Number(br?.defaultStudentFeeLkr ?? 0) || 0),
            dailyFee: sObj.dailyFee !== undefined ? Number(sObj.dailyFee) : (Number(br?.defaultDayFeeLkr) || 0),
            feeStatus: sObj.feeStatus || 'Due',
            feePayments: Array.isArray(sObj.feePayments) ? sObj.feePayments : [],
            status: sObj.status || 'Active',
            addedAt: sObj.createdAt || nowIso
          });
        }
        if (Array.isArray(sObj.branchEnrollments)) {
          sObj.branchEnrollments.forEach(e => {
            if (e?.branchId && !enrMap.has(String(e.branchId))) enrMap.set(String(e.branchId), e);
          });
        }
      };
      addEnr(primary);
      addEnr(dup);
      merged.branchEnrollments = Array.from(enrMap.values());
      merged.branchIds = Array.from(new Set([...getStudentBranchIds(primary), ...getStudentBranchIds(dup)]));
    }

    // Merge fee payments & orders
    const upserts = [];
    if (mergeOptions.payments !== false) {
      const fpSeen = new Set();
      const combinedFp = [];
      [...(Array.isArray(primary.feePayments) ? primary.feePayments : []), ...(Array.isArray(dup.feePayments) ? dup.feePayments : [])].forEach(fp => {
        if (!fp) return;
        const key = fp.id || `${fp.month}|${fp.amount}|${fp.date}`;
        if (fpSeen.has(key)) return;
        fpSeen.add(key);
        combinedFp.push(fp);
      });
      merged.feePayments = combinedFp;
      (this.orders || []).forEach(o => {
        if (o && String(o.customerId || o.studentId || '') === dIdStr) {
          o.customerId = pIdStr;
          o.studentId = pIdStr;
          o.customerName = merged.name;
          o.updatedAt = nowIso;
          upserts.push({ collection: 'orders', id: String(o.id), data: o, updatedAt: nowIso });
        }
      });
      (this.payments || []).forEach(p => {
        if (p && String(p.customerId || p.studentId || '') === dIdStr) {
          p.customerId = pIdStr;
          p.studentId = pIdStr;
          p.updatedAt = nowIso;
          upserts.push({ collection: 'payments', id: String(p.id), data: p, updatedAt: nowIso });
        }
      });
    }

    // Merge tournaments & achievements
    if (mergeOptions.achievements !== false) {
      const tpSeen = new Set();
      merged.tournamentsPlayed = [...(Array.isArray(primary.tournamentsPlayed) ? primary.tournamentsPlayed : []), ...(Array.isArray(dup.tournamentsPlayed) ? dup.tournamentsPlayed : [])].filter(t => {
        if (!t) return false;
        const k = t.id || `${t.name || ''}|${t.date || ''}`;
        if (tpSeen.has(k)) return false;
        tpSeen.add(k);
        return true;
      });
      merged.tournamentsPlayedCount = merged.tournamentsPlayed.length;
      const achSeen = new Set();
      merged.achievements = [...(Array.isArray(primary.achievements) ? primary.achievements : []), ...(Array.isArray(dup.achievements) ? dup.achievements : [])].filter(a => {
        const k = typeof a === 'string' ? a : (a?.id || JSON.stringify(a));
        if (achSeen.has(k)) return false;
        achSeen.add(k);
        return true;
      });
    }

    // Re-link attendance sessions & class schedules from duplicate -> primary
    if (mergeOptions.attendance !== false) {
      (this.attendanceSessions || []).forEach(sess => {
        if (!sess) return;
        let changed = false;
        if (sess.records && sess.records[dIdStr] !== undefined) {
          if (!sess.records[pIdStr]) sess.records[pIdStr] = sess.records[dIdStr];
          delete sess.records[dIdStr];
          changed = true;
        }
        if (sess.studentHours && sess.studentHours[dIdStr] !== undefined) {
          if (sess.studentHours[pIdStr] === undefined) sess.studentHours[pIdStr] = sess.studentHours[dIdStr];
          delete sess.studentHours[dIdStr];
          changed = true;
        }
        if (sess.dailyPaymentStatus && sess.dailyPaymentStatus[dIdStr] !== undefined) {
          if (!sess.dailyPaymentStatus[pIdStr]) sess.dailyPaymentStatus[pIdStr] = sess.dailyPaymentStatus[dIdStr];
          delete sess.dailyPaymentStatus[dIdStr];
          changed = true;
        }
        if (Array.isArray(sess.eligibleStudentIds) && sess.eligibleStudentIds.some(id => String(id) === dIdStr)) {
          sess.eligibleStudentIds = Array.from(new Set(sess.eligibleStudentIds.map(id => String(id) === dIdStr ? pIdStr : String(id))));
          changed = true;
        }
        if (changed) {
          sess.updatedAt = nowIso;
          upserts.push({ collection: 'attendanceSessions', id: String(sess.id), data: sess, updatedAt: nowIso });
        }
      });
      (this.classSchedules || []).forEach(cls => {
        if (cls && Array.isArray(cls.studentIds) && cls.studentIds.some(id => String(id) === dIdStr)) {
          cls.studentIds = Array.from(new Set(cls.studentIds.map(id => String(id) === dIdStr ? pIdStr : String(id))));
          cls.updatedAt = nowIso;
          upserts.push({ collection: 'classSchedules', id: String(cls.id), data: cls, updatedAt: nowIso });
        }
      });
    }

    merged.updatedAt = nowIso;
    this.customers[pIdx] = merged;
    this.customers = this.customers.filter(c => c && String(c.id) !== dIdStr);

    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    this.settings.deletedIds[`cust:${tombKey(dIdStr)}`] = `D|${nowIso}`;
    this._persistTombstonesSync();
    this._markOwnTimestamp?.(nowIso);
    this.recalculateAllStudentAttendancePercentages();

    this.logAuditAction('MERGE_STUDENTS', `Merged duplicate '${dup.name}' (${dup.studentNo || dIdStr}) into '${merged.name}' (${merged.studentNo || pIdStr})`, 'Students & FIDE CRM');
    this.persist(true, `Merge Students ${merged.name}`, true);
    this._pushCriticalD1Batch?.({
      upserts: [{ collection: 'customers', id: pIdStr, data: merged, updatedAt: nowIso }, ...upserts],
      deletes: [{ collection: 'customers', id: dIdStr }],
      settings: { settings: this.settings }
    });
    this.notify();
    return merged;
  }

  /**
   * Update a student's chess curriculum skill checklist, level, or coach note.
   * STRICT ROLE GUARD: Students, Viewers & Guests cannot modify their own skills.
   */
  updateStudentCurriculum(studentId, patch = {}) {
    if (!this.currentUser) return null;
    if (this.isViewer?.() || this.isStudent?.() || this.isGuest?.()) return null;
    const role = String(this.currentUser.role || '').toLowerCase().trim();
    const allowed = Boolean(
      this.isCoach?.() ||
      this.isBranchAdmin?.() ||
      this.isSuperAdmin?.(this.currentUser.email) ||
      ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root', 'coach', 'branch_admin', 'staff'].includes(role)
    );
    if (!allowed) return null;

    const idx = (this.customers || []).findIndex(c => c && String(c.id) === String(studentId));
    if (idx < 0) return null;
    const nowIso = new Date().toISOString();
    const actorName = this.currentUser.name || this.currentUser.email || 'NCU Coach';
    const prev = this.customers[idx];
    const updated = {
      ...prev,
      skillChecklist: patch.skillChecklist && typeof patch.skillChecklist === 'object'
        ? patch.skillChecklist
        : (prev.skillChecklist || {}),
      ...(patch.curriculumLevel !== undefined ? { curriculumLevel: String(patch.curriculumLevel || '') } : {}),
      ...(patch.curriculumNote !== undefined ? { curriculumNote: String(patch.curriculumNote || '') } : {}),
      curriculumUpdatedBy: actorName,
      curriculumUpdatedAt: nowIso,
      updatedAt: nowIso
    };
    this.customers[idx] = updated;
    this._markOwnTimestamp?.(nowIso);
    this.persist(true, `Skill Curriculum ${updated.name}`, true);
    this._pushCriticalD1Batch?.({
      upserts: [{ collection: 'customers', id: String(updated.id), data: updated, updatedAt: nowIso }]
    });
    this.notify();
    return updated;
  }

  ensureStudentMonthlyFeeHistory() {
    try {
      if (!Array.isArray(this.customers) || this.customers.length === 0) return;
      // Auto-heal & deduplicate any legacy students saved without an id (prevents broken buttons & duplicate rows)
      const seenKeys = new Set();
      const healedCustomers = [];
      let healedAny = false;
      this.customers.forEach((stu, idx) => {
        if (!stu || typeof stu !== 'object') return;
        const hasValidId = Boolean(stu.id && String(stu.id).trim());
        const dedupKey = hasValidId
          ? `id:${String(stu.id).trim()}`
          : (stu.studentNo ? `no:${String(stu.studentNo).trim().toLowerCase()}` : `nm:${String(stu.name || '').trim().toLowerCase()}|${String(stu.branchId || '')}`);
        if (seenKeys.has(dedupKey)) {
          healedAny = true;
          return;
        }
        seenKeys.add(dedupKey);
        if (!hasValidId) {
          healedAny = true;
          const slug = String(stu.studentNo || stu.name || idx).replace(/[^a-z0-9]/gi, '').toLowerCase() || String(idx);
          healedCustomers.push({ ...stu, id: `stu-fix-${slug}`, updatedAt: stu.updatedAt || new Date().toISOString() });
        } else {
          healedCustomers.push(stu);
        }
      });
      if (healedAny) this.customers = healedCustomers;
      const curYM = new Date().toISOString().slice(0, 7);
      const ordersList = Array.isArray(this.orders) ? this.orders : [];
      this.customers = this.customers.map((stu) => {
        if (!stu) return stu;
        const rawFps = Array.isArray(stu.feePayments) ? stu.feePayments : [];
        // Remove synthetic auto-seeded entries ("mfee-seed-...") so unpaid students accurately show Due
        const realFps = rawFps.filter(fp => fp && !String(fp.id || '').startsWith('mfee-seed-'));
        const curFp = realFps.find(fp => fp.month === curYM);
        const hasRealCurOrder = ordersList.some(o =>
          o &&
          String(o.customerId || '') === String(stu.id) &&
          String(o.paymentStatus || '').toLowerCase() === 'paid' &&
          Number(o.balancePayment || 0) <= 0 &&
          (String(o.date || o.createdAt || '').slice(0, 7) === curYM ||
           (Array.isArray(o.items) && o.items.some(it => String(it.productId || '').includes(curYM))))
        );
        const realPaidSum = realFps.reduce((s, f) => s + (Number(f.amount) || 0), 0);
        const latestReal = realFps[0] || null;

        let nextFeeStatus = 'Due';
        if (curFp) {
          const stLower = String(curFp.status || '').toLowerCase().trim();
          nextFeeStatus = (stLower === 'frozen' || stLower === 'freeze' || curFp.frozen) ? 'Frozen' : (stLower === 'free' ? 'Free' : 'Paid');
        } else if (hasRealCurOrder) {
          nextFeeStatus = 'Paid';
        }

        const hadSeed = realFps.length !== rawFps.length;
        if (!hadSeed && stu.feeStatus === nextFeeStatus && Number(stu.totalFeePaid || 0) === realPaidSum) {
          return stu;
        }
        return {
          ...stu,
          feeStatus: nextFeeStatus,
          feePayments: realFps,
          totalFeePaid: realPaidSum,
          lastFeePaidDate: latestReal ? (latestReal.date || '') : '',
          lastFeePaidMonth: latestReal ? (latestReal.month || '') : ''
        };
      });
    } catch (_) {}
  }

  setStudentMonthlyFeeStatus(studentId, status = 'Paid', options = {}) {
    if (this.isViewer() || this.isStudent() || this.isCoach()) return null;
    const idx = (this.customers || []).findIndex(c => c.id === studentId);
    if (idx < 0) return null;
    const stu = this.customers[idx];
    const paidIso = options.date ? new Date(options.date).toISOString() : new Date().toISOString();
    const monthKey = options.month || paidIso.slice(0, 7);
    const amount = Number(options.amount || stu.monthlyFee) || 4500;
    const method = options.method || 'Cash';
    const noteText = options.note || `${stu.branchName || 'Academy'} Monthly Fee (${monthKey})`;
    let feePayments = Array.isArray(stu.feePayments) ? [...stu.feePayments] : [];
    let createdOrder = null;

    if (status === 'Paid') {
      if (!Array.isArray(this.orders)) this.orders = [];
      const invNo = this.getNextInvoiceNumber ? this.getNextInvoiceNumber() : `NCU-FEE-${monthKey}-${String(this.orders.length + 1).padStart(3, '0')}`;
      createdOrder = {
        id: 'ord-mfee-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        invoiceNumber: invNo,
        date: paidIso,
        createdAt: paidIso,
        customerId: stu.id,
        customer: {
          name: stu.name,
          phone: stu.whatsappPhone || stu.parentPhone || stu.phone || '',
          email: stu.email || '',
          address: stu.branchName || stu.address || 'NINTAVUR CHESS UNION',
          item: `Monthly Chess Coaching Fee (${monthKey})`,
          model: stu.batch || 'Academy Squad',
          serialNo: stu.studentNo || ''
        },
        items: [{
          productId: 'fee-' + monthKey,
          itemCode: stu.studentNo || 'NCU-FEE',
          sku: stu.studentNo || 'NCU-FEE',
          name: `Monthly Chess Coaching Fee — ${monthKey} (${stu.branchName || 'Academy'})`,
          warranty: stu.coachName ? `Coach: ${stu.coachName}` : 'Nintavur Chess Union',
          unitPrice: amount,
          discountPrice: 0,
          quantity: 1,
          amount,
          subtotal: amount
        }],
        subtotal: amount,
        totalDiscount: 0,
        serviceCharges: 0,
        grandTotal: amount,
        advancePayment: amount,
        balancePayment: 0,
        paymentMethod: method,
        paymentStatus: 'Paid',
        notes: noteText,
        cashier: this.currentUser?.name || 'Nintavur Chess Admin'
      };
      this.orders.unshift(createdOrder);

      const existingMonthIdx = feePayments.findIndex(fp => fp.month === monthKey);
      const entry = {
        id: 'mfee-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        month: monthKey,
        date: paidIso,
        amount,
        method,
        note: noteText,
        orderId: createdOrder.id,
        invoiceNumber: createdOrder.invoiceNumber
      };
      if (existingMonthIdx >= 0) feePayments[existingMonthIdx] = { ...feePayments[existingMonthIdx], ...entry };
      else feePayments.unshift(entry);

      if (typeof this.recordPayment === 'function') {
        this.recordPayment({
          customerId: stu.id,
          customerName: stu.name,
          invoiceNumber: createdOrder.invoiceNumber,
          amount,
          paymentMethod: method,
          paymentType: 'Monthly Fee',
          notes: noteText,
          date: paidIso
        });
      }
    } else if (status === 'Free') {
      const existingMonthIdx = feePayments.findIndex(fp => fp.month === monthKey);
      const entry = {
        id: 'mfee-free-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        month: monthKey,
        date: paidIso,
        amount: 0,
        method: 'Fee Waiver (Free)',
        status: 'Free',
        note: noteText || `Free / Scholarship Waiver (${monthKey})`
      };
      if (existingMonthIdx >= 0) feePayments[existingMonthIdx] = { ...feePayments[existingMonthIdx], ...entry };
      else feePayments.unshift(entry);
    } else if (status === 'Frozen' || status === 'Freeze') {
      const existingMonthIdx = feePayments.findIndex(fp => fp.month === monthKey);
      const entry = {
        id: 'mfee-freeze-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        month: monthKey,
        date: paidIso,
        amount: 0,
        method: 'Month Frozen (Absent / Leave)',
        status: 'Frozen',
        frozen: true,
        note: noteText || `Month Frozen — Student did not attend (${monthKey})`
      };
      if (existingMonthIdx >= 0) feePayments[existingMonthIdx] = { ...feePayments[existingMonthIdx], ...entry };
      else feePayments.unshift(entry);
    } else {
      feePayments = feePayments.filter(fp => fp.month !== monthKey);
    }

    const normalizedStatus = (status === 'Frozen' || status === 'Freeze') ? 'Frozen' : (status === 'Unfreeze' ? 'Due' : status);
    const enrolledYM = getStudentEnrolledYM(stu);
    let addedFeeMonths = Array.isArray(stu.addedFeeMonths) ? [...stu.addedFeeMonths] : [];
    if (monthKey && monthKey < enrolledYM && !addedFeeMonths.includes(monthKey)) {
      addedFeeMonths.push(monthKey);
      addedFeeMonths.sort();
    }

    const totalFeePaid = feePayments.reduce((sum, fp) => sum + (Number(fp.amount) || 0), 0);
    const latestPaid = feePayments[0] || null;
    const currentMonthKey = new Date().toISOString().slice(0, 7);
    const curMonthEntry = feePayments.find(fp => fp && fp.month === currentMonthKey);
    const effectiveFeeStatus = curMonthEntry
      ? (curMonthEntry.status === 'Frozen' || curMonthEntry.frozen ? 'Frozen' : (curMonthEntry.status === 'Free' ? 'Free' : 'Paid'))
      : (monthKey === currentMonthKey ? normalizedStatus : (stu.feeStatus || 'Due'));

    this.customers[idx] = {
      ...stu,
      feeStatus: effectiveFeeStatus,
      feePayments,
      addedFeeMonths,
      totalFeePaid,
      lastFeePaidDate: latestPaid ? latestPaid.date : '',
      lastFeePaidMonth: latestPaid ? latestPaid.month : '',
      updatedAt: new Date().toISOString()
    };

    this.logAuditAction('STUDENT_MONTHLY_FEE', `Marked ${stu.name} monthly fee (${monthKey}) as ${normalizedStatus} (${amount})`, 'Branch Fees');
    this.persist(true, `Monthly Fee ${normalizedStatus}: ${stu.name}`, true);
    this.notify();
    return { student: this.customers[idx], order: createdOrder };
  }

  addStudentPreviousFeeMonth(studentId, monthKey, initialStatus = 'Due', options = {}) {
    if (this.isViewer() || this.isStudent() || this.isCoach()) return null;
    const idx = (this.customers || []).findIndex(c => c.id === studentId);
    if (idx < 0 || !monthKey || !/^\d{4}-\d{2}$/.test(String(monthKey))) return null;
    const stu = this.customers[idx];
    const addedFeeMonths = Array.from(new Set([...(Array.isArray(stu.addedFeeMonths) ? stu.addedFeeMonths : []), monthKey])).sort();
    this.customers[idx] = { ...stu, addedFeeMonths, updatedAt: new Date().toISOString() };
    if (initialStatus === 'Paid' || initialStatus === 'Free' || initialStatus === 'Frozen') {
      return this.setStudentMonthlyFeeStatus(studentId, initialStatus, { ...options, month: monthKey });
    }
    this.logAuditAction('STUDENT_PREV_MONTH', `Added fee month ${monthKey} (${initialStatus}) for ${stu.name}`, 'Branch Fees');
    this.persist(true, `Added Fee Month ${monthKey}: ${stu.name}`, true);
    this.notify();
    return { student: this.customers[idx], order: null };
  }

  updateStudentLifecycle(studentId, action = 'active', dateStr = '') {
    if (this.isViewer() || this.isStudent() || this.isCoach()) return null;
    const idx = (this.customers || []).findIndex(c => c.id === studentId);
    if (idx < 0) return null;
    const stu = this.customers[idx];
    const nowIso = new Date().toISOString();
    const dStr = dateStr || nowIso.slice(0, 10);
    const patch = { updatedAt: nowIso };
    if (action === 'left') {
      patch.status = 'Left';
      patch.leftDate = dStr;
    } else if (action === 'rejoin') {
      patch.status = 'Rejoined';
      patch.rejoinedDate = dStr;
      patch.rejoinedCount = (Number(stu.rejoinedCount) || 0) + 1;
    } else {
      patch.status = 'Active';
    }
    this.customers[idx] = { ...stu, ...patch };
    this.logAuditAction('STUDENT_LIFECYCLE', `Updated ${stu.name} status to ${patch.status} (${dStr})`, 'Branch Lifecycle');
    this.persist(true, `Student ${patch.status}: ${stu.name}`, true);
    this.notify();
    return this.customers[idx];
  }

  getOrCreateMonthlyFeeOrder(studentId, feeEntry = null) {
    const stu = (this.customers || []).find(c => c.id === studentId);
    if (!stu) return null;
    const entry = feeEntry || (Array.isArray(stu.feePayments) && stu.feePayments[0]) || null;
    if (entry?.orderId) {
      const existing = (this.orders || []).find(o => o.id === entry.orderId);
      if (existing) return existing;
    }
    if (entry?.invoiceNumber) {
      const existingByNo = (this.orders || []).find(o => o.invoiceNumber === entry.invoiceNumber);
      if (existingByNo) return existingByNo;
    }
    const monthKey = entry?.month || stu.lastFeePaidMonth || new Date().toISOString().slice(0, 7);
    const amount = Number(entry?.amount || stu.monthlyFee) || 4500;
    const isDue = stu.feeStatus === 'Due' && !entry;
    return {
      id: 'ord-mfee-view-' + stu.id + '-' + monthKey,
      invoiceNumber: entry?.invoiceNumber || (this.getNextInvoiceNumber ? this.getNextInvoiceNumber() : `NCU-FEE-${monthKey}`),
      date: entry?.date || stu.lastFeePaidDate || new Date().toISOString(),
      customerId: stu.id,
      customer: {
        name: stu.name,
        phone: stu.whatsappPhone || stu.parentPhone || stu.phone || '',
        email: stu.email || '',
        address: stu.branchName || stu.address || 'NINTAVUR CHESS UNION',
        item: `Monthly Chess Coaching Fee (${monthKey})`,
        model: stu.batch || 'Academy Squad',
        serialNo: stu.studentNo || ''
      },
      items: [{
        productId: 'fee-' + monthKey,
        itemCode: stu.studentNo || 'NCU-FEE',
        sku: stu.studentNo || 'NCU-FEE',
        name: `Monthly Chess Coaching Fee — ${monthKey} (${stu.branchName || 'Academy'})`,
        warranty: stu.coachName ? `Coach: ${stu.coachName}` : 'Nintavur Chess Union',
        unitPrice: amount,
        discountPrice: 0,
        quantity: 1,
        amount,
        subtotal: amount
      }],
      subtotal: amount,
      totalDiscount: 0,
      serviceCharges: 0,
      grandTotal: amount,
      advancePayment: isDue ? 0 : amount,
      balancePayment: isDue ? amount : 0,
      paymentMethod: entry?.method || 'Cash',
      paymentStatus: isDue ? 'Pending / Due' : 'Paid',
      notes: entry?.note || `${stu.branchName || 'Academy'} Monthly Fee (${monthKey})`,
      cashier: this.currentUser?.name || 'Nintavur Chess Admin'
    };
  }

  updateStudentLifecycle(studentId, action = 'active', dateStr = '') {
    if (this.isViewer() || this.isStudent() || this.isCoach()) return null;
    const idx = (this.customers || []).findIndex(c => c.id === studentId);
    if (idx < 0) return null;
    const stu = this.customers[idx];
    const dayStr = dateStr || new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    const updates = { updatedAt: nowIso };
    if (action === 'left') {
      updates.status = 'Left';
      updates.leftDate = dayStr;
    } else if (action === 'rejoin') {
      updates.status = 'Rejoined';
      updates.rejoinedDate = dayStr;
      updates.rejoinedCount = (Number(stu.rejoinedCount) || 0) + 1;
    } else {
      updates.status = 'Active';
      if (!stu.enrolledDate) updates.enrolledDate = (stu.createdAt || nowIso).slice(0, 10);
    }
    this.customers[idx] = { ...stu, ...updates };
    this.logAuditAction('STUDENT_LIFECYCLE', `Updated ${stu.name} status to ${updates.status} (${dayStr})`, 'Branch Lifecycle');
    this.persist(true, `Student ${updates.status}: ${stu.name}`, true);
    this.notify();
    return this.customers[idx];
  }

  _pushCriticalD1Batch({ upserts = [], deletes = [], settings = {} } = {}) {
    const cleanUpserts = (upserts || []).filter(Boolean);
    const cleanDeletes = (deletes || []).filter(Boolean);
    const p = (async () => {
      if (!isCloudflareConfigured()) {
        return { ok: true, localOnly: true };
      }
      const { token } = getCloudflareConfig();
      if (!token) {
        this.isCloudSynced = false;
        this.notify();
        return {
          ok: false,
          authError: true,
          error: 'Cloud D1 session expired or missing. Please sign out and sign back in with Google to sync changes.'
        };
      }
      try {
        const res = await cloudflarePushBatch({
          upserts: cleanUpserts,
          deletes: cleanDeletes,
          settings
        });
        this.isCloudSynced = true;
        this.notify();
        return { ok: true, applied: res?.applied || 0 };
      } catch (err) {
        this.isCloudSynced = false;
        this.notify();
        return {
          ok: false,
          error: err?.message || 'Unable to reach Cloudflare D1 API.'
        };
      }
    })();
    this._lastCriticalSyncPromise = p;
    return p;
  }

  recordCoachPayment(coachId, branchId, { amount = 25000, month = '', method = 'Bank Transfer', date = '', note = '', category = 'Admin Payout', department = '', proofImage = '' } = {}) {
    if (this.isBranchAdmin?.() || this.isCoach?.() || this.isStudent?.() || this.isViewer?.()) return null;
    if (!Array.isArray(this.coachPayments)) this.coachPayments = [];
    const coach = (this.coaches || []).find(c => c.id === coachId) || {};
    const branch = (this.branches || []).find(b => b.id === branchId) || {};
    const paidIso = date ? new Date(date).toISOString() : new Date().toISOString();
    const nowIso = new Date().toISOString();
    const monthKey = month || paidIso.slice(0, 7);
    const cleanDept = String(department || '').trim();
    const baseBranchName = branch.name || 'Academy Branch';
    const fullBranchLabel = cleanDept ? `${baseBranchName} · ${cleanDept}` : baseBranchName;
    const entry = {
      id: 'cpay-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      coachId,
      coachName: coach.name || 'Academy Coach',
      branchId,
      branchName: fullBranchLabel,
      department: cleanDept,
      amount: Number(amount) || 25000,
      month: monthKey,
      category: String(category || 'Admin Payout').trim(),
      method,
      date: paidIso,
      note: note || `Coach Salary — ${fullBranchLabel} (${monthKey})`,
      proofImage: String(proofImage || '').slice(0, 480000),
      status: 'Paid',
      createdAt: nowIso,
      updatedAt: nowIso
    };
    this.coachPayments.unshift(entry);
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('COACH_PAYMENT', `Paid ${entry.coachName} Rs. ${entry.amount.toLocaleString()} for ${monthKey}`, 'Coach Payroll');
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `Coach Payment: ${entry.coachName}`, true);
    entry._cloudSyncPromise = this._pushCriticalD1Batch({
      upserts: [
        { collection: 'coachPayments', id: String(entry.id), data: entry, updatedAt: nowIso },
        latestAudit ? { collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso } : null
      ]
    });
    this.notify();
    return entry;
  }

  addCoachExtraMoney({ coachId, amount = 0, reason = '', date = '', branchId = '', month = '', department = '' } = {}) {
    if (this.isBranchAdmin?.() || this.isCoach?.() || this.isStudent?.() || this.isViewer?.()) return null;
    if (!Array.isArray(this.coachPayments)) this.coachPayments = [];
    const coach = (this.coaches || []).find(c => c && String(c.id) === String(coachId)) || {};
    const branch = branchId ? ((this.branches || []).find(b => b && String(b.id) === String(branchId)) || {}) : {};
    const amt = Math.max(0, Number(amount) || 0);
    if (!coachId || amt <= 0) return null;
    const cleanDate = date ? String(date).slice(0, 10) : new Date().toISOString().slice(0, 10);
    const isoDate = `${cleanDate}T12:00:00.000Z`;
    const monthKey = month || cleanDate.slice(0, 7);
    const cleanReason = String(reason || '').trim() || 'Extra Money Allowance';
    const cleanDept = String(department || '').trim();
    const baseBranchName = branch.name || 'All Branches (Common)';
    const fullBranchLabel = cleanDept ? `${branch.name || 'NCU HEAD OFFICE'} · ${cleanDept}` : baseBranchName;
    const nowIso = new Date().toISOString();
    const entry = {
      id: 'cpay-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      coachId: coach.id || String(coachId),
      coachName: coach.name || 'Academy Coach',
      branchId: branch.id || (cleanDept ? 'br-ncu-head-office' : ''),
      branchName: fullBranchLabel,
      department: cleanDept,
      entryType: 'extra',
      category: 'Extra Money (+)',
      amount: amt,
      month: monthKey,
      reason: cleanReason,
      note: cleanReason,
      method: cleanDept ? `Extra Money · ${cleanDept}` : 'Extra Money (+)',
      date: isoDate,
      status: 'Earned',
      createdAt: nowIso,
      updatedAt: nowIso
    };
    this.coachPayments.unshift(entry);
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('COACH_EXTRA_MONEY', `Added Extra Money +Rs. ${amt.toLocaleString()} for ${entry.coachName} (${cleanReason})`, 'Salary Calculator');
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `Extra Money: ${entry.coachName} (+Rs. ${amt.toLocaleString()})`, true);
    entry._cloudSyncPromise = this._pushCriticalD1Batch({
      upserts: [
        { collection: 'coachPayments', id: String(entry.id), data: entry, updatedAt: nowIso },
        latestAudit ? { collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso } : null
      ]
    });
    this.notify();
    return entry;
  }

  deductCoachSalary({ coachId, amount = 0, reason = '', date = '', branchId = '', month = '', department = '', deductFrom = 'salary' } = {}) {
    if (this.isBranchAdmin?.() || this.isCoach?.() || this.isStudent?.() || this.isViewer?.()) return null;
    if (!Array.isArray(this.coachPayments)) this.coachPayments = [];
    const coach = (this.coaches || []).find(c => c && String(c.id) === String(coachId)) || {};
    const branch = branchId ? ((this.branches || []).find(b => b && String(b.id) === String(branchId)) || {}) : {};
    const amt = Math.max(0, Number(amount) || 0);
    if (!coachId || amt <= 0) return null;
    const cleanDate = date ? String(date).slice(0, 10) : new Date().toISOString().slice(0, 10);
    const isoDate = `${cleanDate}T12:00:00.000Z`;
    const monthKey = month || cleanDate.slice(0, 7);
    const isReversal = deductFrom === 'extra';
    const cleanReason = String(reason || '').trim() || (isReversal ? 'Take Back Extra Money' : 'Salary Deduction');
    const cleanDept = String(department || '').trim();
    const baseBranchName = branch.name || 'All Branches (Common)';
    const fullBranchLabel = cleanDept ? `${branch.name || 'NCU HEAD OFFICE'} · ${cleanDept}` : baseBranchName;
    const nowIso = new Date().toISOString();
    const entry = {
      id: 'cpay-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      coachId: coach.id || String(coachId),
      coachName: coach.name || 'Academy Coach',
      branchId: branch.id || (cleanDept ? 'br-ncu-head-office' : ''),
      branchName: fullBranchLabel,
      department: cleanDept,
      entryType: 'deduction',
      deductFrom: isReversal ? 'extra' : 'salary',
      category: isReversal ? 'Take Back Extra (-)' : 'Salary Deduction (-)',
      amount: amt,
      month: monthKey,
      reason: cleanReason,
      note: cleanReason,
      method: cleanDept ? `Deduction · ${cleanDept}` : (isReversal ? 'Take Back Extra (-)' : 'Salary Deduction (-)'),
      date: isoDate,
      status: 'Deducted',
      createdAt: nowIso,
      updatedAt: nowIso
    };
    this.coachPayments.unshift(entry);
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('COACH_SALARY_DEDUCTION', `Deducted -Rs. ${amt.toLocaleString()} from ${entry.coachName} (${cleanReason})`, 'Salary Calculator');
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `Deduction: ${entry.coachName} (-Rs. ${amt.toLocaleString()})`, true);
    entry._cloudSyncPromise = this._pushCriticalD1Batch({
      upserts: [
        { collection: 'coachPayments', id: String(entry.id), data: entry, updatedAt: nowIso },
        latestAudit ? { collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso } : null
      ]
    });
    this.notify();
    return entry;
  }

  deleteCoachPayment(paymentId) {
    if (this.isBranchAdmin?.() || this.isCoach?.() || this.isStudent?.() || this.isViewer?.()) return false;
    if (!Array.isArray(this.coachPayments)) return false;
    const target = this.coachPayments.find(p => p && String(p.id) === String(paymentId));
    if (!target) return false;
    const nowIso = new Date().toISOString();
    this.coachPayments = this.coachPayments.filter(p => p && String(p.id) !== String(paymentId));
    if (!this.settings) this.settings = {};
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    if (this.settings.deletedIds.cpay && typeof this.settings.deletedIds.cpay === 'object') {
      delete this.settings.deletedIds.cpay;
    }
    this.settings.deletedIds[`cpay:${tombKey(paymentId)}`] = `D|${nowIso}`;
    this._persistTombstonesSync();
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('DELETE_COACH_PAYMENT', `Deleted ${target.entryType === 'extra' ? 'extra money' : 'payout'} entry for ${target.coachName} (Rs. ${Number(target.amount || 0).toLocaleString()})`, 'Salary Calculator');
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `Delete Coach Entry: ${target.coachName}`, true);
    this._pushCriticalD1Batch({
      upserts: latestAudit ? [{ collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso }] : [],
      deletes: [{ collection: 'coachPayments', id: String(paymentId) }],
      settings: { settings: this.settings }
    });
    this.notify();
    return true;
  }

  setBranchCoachDailyRates(branchId, { defaultRateLkr = 0, coachRates = {}, monthKey = '', applyToExisting = true } = {}) {
    if (this.isBranchAdmin?.() || this.isCoach?.() || this.isStudent?.() || this.isViewer?.()) return null;
    if (!Array.isArray(this.branches)) return null;
    const bIdx = this.branches.findIndex(b => b && String(b.id) === String(branchId));
    if (bIdx < 0) return null;

    const cleanMonth = /^\d{4}-\d{2}$/.test(String(monthKey || '').trim()) ? String(monthKey).trim() : '';
    const currentYm = new Date().toISOString().slice(0, 7);
    const cleanDefault = Math.max(0, Number(defaultRateLkr) || 0);
    const cleanCoachRates = {};
    if (coachRates && typeof coachRates === 'object') {
      Object.entries(coachRates).forEach(([cid, val]) => {
        if (val !== '' && val !== null && val !== undefined) {
          const n = Number(val);
          if (Number.isFinite(n) && n >= 0) cleanCoachRates[String(cid)] = n;
        }
      });
    }
    const nowIso = new Date().toISOString();
    const prevBranch = this.branches[bIdx];
    const nextMonthlyRates = {
      ...(prevBranch.coachMonthlyRates && typeof prevBranch.coachMonthlyRates === 'object' ? prevBranch.coachMonthlyRates : {})
    };
    if (cleanMonth) {
      nextMonthlyRates[cleanMonth] = {
        defaultRateLkr: cleanDefault,
        coachRates: cleanCoachRates,
        updatedAt: nowIso
      };
    }

    const shouldUpdateBaseFallback = !cleanMonth || cleanMonth === currentYm || (Number(prevBranch.coachDailyRateLkr) || 0) === 0;
    const updatedBranch = {
      ...prevBranch,
      ...(shouldUpdateBaseFallback ? {
        coachDailyRateLkr: cleanDefault,
        coachBranchRates: cleanCoachRates
      } : {}),
      coachMonthlyRates: nextMonthlyRates,
      updatedAt: nowIso
    };
    this.branches[bIdx] = updatedBranch;

    const updatedLogsForPush = [];
    const targetBrNameLow = String(updatedBranch.name || '').toLowerCase().trim();
    if (applyToExisting && Array.isArray(this.coachAttendanceLogs)) {
      this.coachAttendanceLogs = this.coachAttendanceLogs.map(log => {
        if (!log) return log;
        const matchesId = String(log.branchId || '') === String(branchId);
        const matchesName = !log.branchId && targetBrNameLow && String(log.branchName || '').toLowerCase().trim() === targetBrNameLow;
        if (!matchesId && !matchesName) return log;
        if (cleanMonth && String(log.date || '').slice(0, 7) !== cleanMonth) return log;
        const cid = String(log.coachId || '');
        const resolvedRate = cleanCoachRates[cid] !== undefined ? cleanCoachRates[cid] : cleanDefault;
        const grossEarned = log.status === 'Present'
          ? resolvedRate
          : (log.status === 'Half Day' ? Math.round((resolvedRate / 2) * 100) / 100 : 0);
        const logPen = (log.status === 'Present' || log.status === 'Half Day') ? Math.max(0, Number(log.penaltyAmountLkr) || 0) : 0;
        const nextEarned = Math.max(0, Math.round((grossEarned - logPen) * 100) / 100);
        const nextLog = {
          ...log,
          branchId: log.branchId || updatedBranch.id,
          dailyRateLkr: resolvedRate,
          earnedAmountLkr: nextEarned,
          updatedAt: nowIso
        };
        updatedLogsForPush.push(nextLog);
        return nextLog;
      });
    }

    this._markOwnTimestamp?.(nowIso);
    const moLabel = cleanMonth ? ` [${cleanMonth}]` : '';
    this.logAuditAction('SET_BRANCH_COACH_RATES', `Updated per-day coach salary rates for ${updatedBranch.name}${moLabel} (Default Rs. ${cleanDefault.toLocaleString()}/day)`, 'Branch Payroll');
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `Branch Coach Rates: ${updatedBranch.name}${moLabel}`, true);
    updatedBranch._cloudSyncPromise = this._pushCriticalD1Batch({
      upserts: [
        { collection: 'branches', id: String(updatedBranch.id), data: updatedBranch, updatedAt: nowIso },
        ...updatedLogsForPush.slice(0, 200).map(l => ({
          collection: 'coachAttendanceLogs',
          id: String(l.id),
          data: l,
          updatedAt: nowIso
        })),
        latestAudit ? { collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso } : null
      ]
    });
    this.notify();
    return updatedBranch;
  }

  copyPreviousMonthBranchRates(targetMonth, branchIds = null, applyToExisting = true) {
    if (this.isBranchAdmin?.() || this.isCoach?.() || this.isStudent?.() || this.isViewer?.()) return null;
    if (!Array.isArray(this.branches)) return null;
    const cleanTarget = /^\d{4}-\d{2}$/.test(String(targetMonth || '').trim())
      ? String(targetMonth).trim()
      : new Date().toISOString().slice(0, 7);
    const targetSet = Array.isArray(branchIds) && branchIds.length > 0 ? new Set(branchIds.map(String)) : null;
    const currentYm = new Date().toISOString().slice(0, 7);
    const nowIso = new Date().toISOString();

    const updatedBranches = [];
    const updatedLogsForPush = [];

    this.branches = this.branches.map(br => {
      if (!br || (targetSet && !targetSet.has(String(br.id)))) return br;
      const prevCfg = getPreviousMonthBranchRateConfig(br, cleanTarget);
      const nextMonthlyRates = {
        ...(br.coachMonthlyRates && typeof br.coachMonthlyRates === 'object' ? br.coachMonthlyRates : {}),
        [cleanTarget]: {
          defaultRateLkr: prevCfg.defaultRateLkr,
          coachRates: prevCfg.coachRates,
          copiedFromMonth: prevCfg.sourceMonth || 'base',
          updatedAt: nowIso
        }
      };
      const shouldSyncBase = cleanTarget === currentYm || (Number(br.coachDailyRateLkr) || 0) === 0;
      const updatedBr = {
        ...br,
        ...(shouldSyncBase ? {
          coachDailyRateLkr: prevCfg.defaultRateLkr,
          coachBranchRates: prevCfg.coachRates
        } : {}),
        coachMonthlyRates: nextMonthlyRates,
        updatedAt: nowIso
      };
      updatedBranches.push(updatedBr);
      return updatedBr;
    });

    if (updatedBranches.length === 0) return null;

    if (applyToExisting && Array.isArray(this.coachAttendanceLogs)) {
      const brMap = new Map(updatedBranches.map(b => [String(b.id), b]));
      this.coachAttendanceLogs = this.coachAttendanceLogs.map(log => {
        if (!log || String(log.date || '').slice(0, 7) !== cleanTarget) return log;
        const brObj = brMap.get(String(log.branchId || '')) || updatedBranches.find(b => b.name && String(b.name).toLowerCase().trim() === String(log.branchName || '').toLowerCase().trim());
        if (!brObj) return log;
        const mCfg = brObj.coachMonthlyRates?.[cleanTarget] || {};
        const cid = String(log.coachId || '');
        const resolvedRate = mCfg.coachRates && mCfg.coachRates[cid] !== undefined
          ? Number(mCfg.coachRates[cid])
          : (Number(mCfg.defaultRateLkr) || 0);
        const grossEarned = log.status === 'Present'
          ? resolvedRate
          : (log.status === 'Half Day' ? Math.round((resolvedRate / 2) * 100) / 100 : 0);
        const logPen = (log.status === 'Present' || log.status === 'Half Day') ? Math.max(0, Number(log.penaltyAmountLkr) || 0) : 0;
        const nextEarned = Math.max(0, Math.round((grossEarned - logPen) * 100) / 100);
        const nextLog = {
          ...log,
          branchId: log.branchId || brObj.id,
          dailyRateLkr: resolvedRate,
          earnedAmountLkr: nextEarned,
          updatedAt: nowIso
        };
        updatedLogsForPush.push(nextLog);
        return nextLog;
      });
    }

    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('COPY_PREV_MONTH_RATES', `Copied previous month coach salary rates into ${cleanTarget} for ${updatedBranches.length} branch(es)`, 'Branch Payroll');
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `Copy Previous Month Salary → ${cleanTarget}`, true);
    const cloudSyncPromise = this._pushCriticalD1Batch({
      upserts: [
        ...updatedBranches.map(b => ({ collection: 'branches', id: String(b.id), data: b, updatedAt: nowIso })),
        ...updatedLogsForPush.slice(0, 200).map(l => ({
          collection: 'coachAttendanceLogs',
          id: String(l.id),
          data: l,
          updatedAt: nowIso
        })),
        latestAudit ? { collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso } : null
      ]
    });
    this.notify();
    return { updatedBranches, updatedLogsCount: updatedLogsForPush.length, cloudSyncPromise };
  }

  saveBranch(branchData) {
    if (!Array.isArray(this.branches)) this.branches = [];
    const nowIso = new Date().toISOString();
    const coachObj = (this.coaches || []).find(c => c.id === branchData.headCoachId || c.name === branchData.headCoachName);
    const idx = this.branches.findIndex(b => b.id === branchData.id);
    let saved = null;
    const palette = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4'];

    if (idx >= 0) {
      this.recordSnapshot('Update Branch');
      const cleanMonthlyTargets = {};
      const rawTargets = branchData.monthlyHoursTargets && typeof branchData.monthlyHoursTargets === 'object'
        ? branchData.monthlyHoursTargets
        : (this.branches[idx].monthlyHoursTargets || {});
      Object.entries(rawTargets).forEach(([k, v]) => {
        const hrs = Number(v);
        if (/^\d{4}-\d{2}$/.test(String(k)) && hrs > 0) cleanMonthlyTargets[k] = hrs;
      });
      saved = {
        ...this.branches[idx],
        ...branchData,
        headCoachName: coachObj ? (coachObj.fideTitle ? `${coachObj.fideTitle.split(' ')[0]} ${coachObj.name}` : coachObj.name) : (branchData.headCoachName || this.branches[idx].headCoachName || 'Head Coach'),
        capacity: Number(branchData.capacity) || 32,
        tablePairs: Number(branchData.tablePairs) || 6,
        monthlyTarget: Number(branchData.monthlyTarget) || 150000,
        defaultStudentFeeLkr: Math.max(0, Number(branchData.defaultStudentFeeLkr ?? this.branches[idx].defaultStudentFeeLkr ?? 0) || 0),
        paymentMode: (branchData.paymentMode ?? this.branches[idx].paymentMode) === 'daily' ? 'daily' : 'monthly',
        defaultDayFeeLkr: Math.max(0, Number(branchData.defaultDayFeeLkr ?? this.branches[idx].defaultDayFeeLkr ?? 0) || 0),
        defaultMonthlyTargetHours: Number(branchData.defaultMonthlyTargetHours ?? this.branches[idx].defaultMonthlyTargetHours ?? 0) || 0,
        defaultHoursPerDay: Number(branchData.defaultHoursPerDay ?? this.branches[idx].defaultHoursPerDay ?? 2) || 2,
        attendanceCalcMode: branchData.attendanceCalcMode || this.branches[idx].attendanceCalcMode || 'hours',
        monthlyHoursTargets: cleanMonthlyTargets,
        cardThemeKey: branchData.cardThemeKey !== undefined ? String(branchData.cardThemeKey || '') : (this.branches[idx].cardThemeKey || ''),
        updatedAt: nowIso
      };
      const prevBranchNameLow = String(this.branches[idx].name || '').toLowerCase().trim();
      this.branches[idx] = saved;
      // Cascade branch updates to ALL linked students (home + multi-branch enrollments), coaches, schedules & sessions
      const savedIdStr = String(saved.id);
      const updatedStus = [];
      (this.customers || []).forEach(s => {
        if (!s) return;
        const isHome = String(s.branchId || '') === savedIdStr || (!s.branchId && s.branchName && String(s.branchName).toLowerCase().trim() === prevBranchNameLow);
        const enrIdx = Array.isArray(s.branchEnrollments)
          ? s.branchEnrollments.findIndex(e => e && String(e.branchId || '') === savedIdStr)
          : -1;
        const inBranchIds = Array.isArray(s.branchIds) && s.branchIds.map(String).includes(savedIdStr);
        if (!isHome && enrIdx < 0 && !inBranchIds) return;
        let touched = false;
        if (isHome && s.branchName !== saved.name) {
          s.branchName = saved.name;
          touched = true;
        }
        if (isHome && branchData.applyFeeToStudents === true && s.feeStatus !== 'Free' && saved.defaultStudentFeeLkr >= 0) {
          s.monthlyFee = saved.defaultStudentFeeLkr;
          touched = true;
        }
        if (isHome && branchData.applyDayFeeToStudents === true && s.feeStatus !== 'Free' && saved.defaultDayFeeLkr >= 0) {
          s.dailyFee = saved.defaultDayFeeLkr;
          touched = true;
        }
        if (enrIdx >= 0) {
          const prevEnr = s.branchEnrollments[enrIdx];
          const nextEnr = { ...prevEnr, branchName: saved.name, paymentMode: saved.paymentMode };
          if (branchData.applyFeeToStudents === true && nextEnr.feeStatus !== 'Free' && saved.defaultStudentFeeLkr >= 0) {
            nextEnr.monthlyFee = saved.defaultStudentFeeLkr;
          }
          if (branchData.applyDayFeeToStudents === true && nextEnr.feeStatus !== 'Free' && saved.defaultDayFeeLkr >= 0) {
            nextEnr.dailyFee = saved.defaultDayFeeLkr;
          }
          if (JSON.stringify(prevEnr) !== JSON.stringify(nextEnr)) {
            s.branchEnrollments[enrIdx] = nextEnr;
            touched = true;
          }
        }
        if (touched) {
          s.updatedAt = nowIso;
          updatedStus.push(s);
        }
      });

      const updatedCoaches = [];
      (this.coaches || []).forEach(c => {
        if (!c) return;
        if (String(c.branchId || '') === savedIdStr && c.branchName !== saved.name) {
          c.branchName = saved.name;
          c.updatedAt = nowIso;
          updatedCoaches.push(c);
        }
      });

      const updatedScheds = [];
      (this.classSchedules || []).forEach(cs => {
        if (cs && String(cs.branchId || '') === savedIdStr && cs.branchName !== saved.name) {
          cs.branchName = saved.name;
          cs.updatedAt = nowIso;
          updatedScheds.push(cs);
        }
      });

      const updatedSessions = [];
      (this.attendanceSessions || []).forEach(sess => {
        if (sess && String(sess.branchId || '') === savedIdStr && sess.branchName !== saved.name) {
          sess.branchName = saved.name;
          sess.updatedAt = nowIso;
          updatedSessions.push(sess);
        }
      });

      const updatedCoachLogs = [];
      (this.coachAttendanceLogs || []).forEach(log => {
        if (log && String(log.branchId || '') === savedIdStr && log.branchName !== saved.name) {
          log.branchName = saved.name;
          log.updatedAt = nowIso;
          updatedCoachLogs.push(log);
        }
      });

      this._pushCriticalD1Batch?.({
        upserts: [
          { collection: 'branches', id: savedIdStr, data: saved, updatedAt: nowIso },
          ...updatedStus.map(s => ({ collection: 'customers', id: String(s.id), data: s, updatedAt: nowIso })),
          ...updatedCoaches.map(c => ({ collection: 'coaches', id: String(c.id), data: c, updatedAt: nowIso })),
          ...updatedScheds.map(cs => ({ collection: 'classSchedules', id: String(cs.id), data: cs, updatedAt: nowIso })),
          ...updatedSessions.map(sess => ({ collection: 'attendanceSessions', id: String(sess.id), data: sess, updatedAt: nowIso })),
          ...updatedCoachLogs.map(log => ({ collection: 'coachAttendanceLogs', id: String(log.id), data: log, updatedAt: nowIso }))
        ]
      });
    } else {
      this.recordSnapshot('Create Branch');
      const nextNum = this.branches.length + 1;
      saved = {
        id: branchData.id || ('br-' + Date.now()),
        code: branchData.code || `BR-${String(nextNum).padStart(2, '0')}`,
        name: String(branchData.name || 'New Chess Branch').trim(),
        city: String(branchData.city || '').trim(),
        address: String(branchData.address || '').trim(),
        phone: String(branchData.phone || '').trim(),
        whatsapp: String(branchData.whatsapp || branchData.phone || '').trim(),
        headCoachId: coachObj ? coachObj.id : (branchData.headCoachId || ''),
        headCoachName: coachObj ? (coachObj.fideTitle ? `${coachObj.fideTitle.split(' ')[0]} ${coachObj.name}` : coachObj.name) : (branchData.headCoachName || 'Assigned Coach'),
        capacity: Number(branchData.capacity) || 32,
        tablePairs: Number(branchData.tablePairs) || 6,
        schedule: branchData.schedule || 'Sat & Sun (8:30 AM – 12:30 PM)',
        monthlyTarget: Number(branchData.monthlyTarget) || 150000,
        defaultStudentFeeLkr: Math.max(0, Number(branchData.defaultStudentFeeLkr ?? 0) || 0),
        paymentMode: branchData.paymentMode === 'daily' ? 'daily' : 'monthly',
        defaultDayFeeLkr: Math.max(0, Number(branchData.defaultDayFeeLkr ?? 0) || 0),
        defaultMonthlyTargetHours: Number(branchData.defaultMonthlyTargetHours) || 0,
        defaultHoursPerDay: Number(branchData.defaultHoursPerDay) || 2,
        attendanceCalcMode: branchData.attendanceCalcMode || 'hours',
        monthlyHoursTargets: (branchData.monthlyHoursTargets && typeof branchData.monthlyHoursTargets === 'object') ? branchData.monthlyHoursTargets : {},
        cardThemeKey: String(branchData.cardThemeKey || ''),
        themeColor: branchData.themeColor || palette[this.branches.length % palette.length],
        status: branchData.status || 'Active',
        createdAt: nowIso,
        updatedAt: nowIso
      };
      this.branches.push(saved);
    }

    this.syncAllBranchCoachesToStudents(saved.id);
    this.recalculateAllStudentAttendancePercentages();
    this.logAuditAction('SAVE_BRANCH', `Saved Academy Branch '${saved.name}' (${saved.code})`, 'Branches & Coaches');
    this.persist(true, `Save Branch ${saved.name}`, true);
    this.notify();
    return saved;
  }

  reorderBranches(orderedIds = []) {
    if (!Array.isArray(this.branches) || !Array.isArray(orderedIds) || orderedIds.length === 0) return false;
    const nowIso = new Date().toISOString();
    const orderMap = new Map(orderedIds.map((id, idx) => [String(id), idx]));
    const updated = [];
    this.branches = [...this.branches]
      .sort((a, b) => {
        const ia = orderMap.has(String(a?.id)) ? orderMap.get(String(a.id)) : (Number.isFinite(Number(a?.sortOrder)) ? Number(a.sortOrder) + 1000 : 9999);
        const ib = orderMap.has(String(b?.id)) ? orderMap.get(String(b.id)) : (Number.isFinite(Number(b?.sortOrder)) ? Number(b.sortOrder) + 1000 : 9999);
        return ia - ib;
      })
      .map((b, idx) => {
        if (!b) return b;
        const next = { ...b, sortOrder: idx, updatedAt: nowIso };
        updated.push({ collection: 'branches', id: next.id, data: next, updatedAt: nowIso });
        return next;
      });
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    this.settings.branchOrder = this.branches.map(b => b?.id).filter(Boolean);
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('REORDER_BRANCHES', `Reordered ${this.branches.length} academy branches`, 'Branches & Coaches');
    this.persist(true, 'Reorder Branches', true);
    this._pushCriticalD1Batch?.({ upserts: updated, settings: { settings: this.settings } });
    this.notify();
    return true;
  }

  deleteBranch(branchId) {
    const curRole = String(this.currentUser?.role || '').toLowerCase().trim();
    const isSuper = Boolean(!this.isViewer?.() && !this.isStudent?.() && !this.isCoach?.() && !this.isBranchAdmin?.() && this.currentUser && (this.isSuperAdmin?.(this.currentUser.email) || ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(curRole)));
    if (!isSuper) return false;
    if (!Array.isArray(this.branches)) return false;
    const br = this.branches.find(b => b.id === branchId);
    if (!br) return false;
    this.recordSnapshot('Delete Branch');
    const nowIso = new Date().toISOString();
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    this.settings.deletedIds[`br:${tombKey(branchId)}`] = `D|${nowIso}`;
    this._persistTombstonesSync();
    this._markOwnTimestamp?.(nowIso);
    this.branches = this.branches.filter(b => b.id !== branchId);
    this.persist(true, `Delete Branch ${br.name}`, true);
    this._pushCriticalD1Batch?.({
      deletes: [{ collection: 'branches', id: String(branchId) }],
      settings: { settings: this.settings }
    });
    this.notify();
    return true;
  }

  saveCoach(coachData) {
    if (!Array.isArray(this.coaches)) this.coaches = [];
    const nowIso = new Date().toISOString();
    const branchObj = (this.branches || []).find(b => b.id === coachData.branchId || b.name === coachData.branchName);
    const idx = this.coaches.findIndex(c => c.id === coachData.id);
    // Branch Admins can create a NEW coach (idx < 0), but can NEVER edit an existing coach (idx >= 0)
    if (idx >= 0 && this.isBranchAdmin?.()) return null;
    let saved = null;

    const inferDefaultFloor = (postStr) => {
      const p = String(postStr || '').toLowerCase();
      if (p.includes('president') && !p.includes('vice')) return 5;
      if (p.includes('ceo') || p.includes('chief executive')) return 5;
      if (p.includes('vice') || p.includes('secretary') || p.includes('treasurer') || p.includes('director')) return 4;
      if (p.includes('head coach')) return 3;
      if (p.includes('senior') || p.includes('arbiter')) return 2;
      return 2;
    };

    const nextPost = String(coachData.post || (idx >= 0 ? this.coaches[idx].post : '') || 'FIDE Coach').trim();
    const rawFloor = Number(coachData.towerFloor !== undefined ? coachData.towerFloor : (idx >= 0 ? this.coaches[idx].towerFloor : 0));
    const nextFloor = (rawFloor >= 1 && rawFloor <= 5) ? Math.round(rawFloor) : inferDefaultFloor(nextPost);

    if (idx >= 0) {
      this.recordSnapshot('Update Coach / Official');
      const cleanAccessEmails = Array.isArray(coachData.accessEmails)
        ? Array.from(new Set(coachData.accessEmails.map(e => String(e || '').toLowerCase().trim()).filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))))
        : (Array.isArray(this.coaches[idx].accessEmails) ? this.coaches[idx].accessEmails : []);
      const nextIntlCountries = Array.isArray(coachData.internationalCountries)
        ? normalizeInternationalCountries(coachData.internationalCountries)
        : normalizeInternationalCountries(this.coaches[idx].internationalCountries);
      const hasExplicitDailyRate = coachData.dailyRateLkr !== undefined;
      const nextDailyRate = hasExplicitDailyRate
        ? (coachData.dailyRateLkr === null || coachData.dailyRateLkr === ''
            ? null
            : (Number.isFinite(Number(coachData.dailyRateLkr)) && Number(coachData.dailyRateLkr) >= 0 ? Number(coachData.dailyRateLkr) : (this.coaches[idx].dailyRateLkr ?? null)))
        : (this.coaches[idx].dailyRateLkr ?? null);
      saved = {
        ...this.coaches[idx],
        ...coachData,
        post: nextPost,
        towerFloor: nextFloor,
        accessEmails: cleanAccessEmails,
        internationalCountries: nextIntlCountries,
        isContentCreator: coachData.isContentCreator !== undefined ? Boolean(coachData.isContentCreator) : Boolean(this.coaches[idx].isContentCreator),
        contentCreatorChannel: String((coachData.contentCreatorChannel !== undefined ? coachData.contentCreatorChannel : this.coaches[idx].contentCreatorChannel) || '').trim().slice(0, 120),
        contentCreatorUrl: String((coachData.contentCreatorUrl !== undefined ? coachData.contentCreatorUrl : this.coaches[idx].contentCreatorUrl) || '').trim().slice(0, 300),
        branchId: branchObj ? branchObj.id : (coachData.branchId !== undefined ? coachData.branchId : this.coaches[idx].branchId),
        branchName: branchObj ? branchObj.name : (coachData.branchName || this.coaches[idx].branchName || 'Nintavur Chess Union HQ'),
        fideRating: coachData.fideRating !== undefined ? (Number(coachData.fideRating) > 0 ? Number(coachData.fideRating) : 0) : (Number(this.coaches[idx].fideRating) || 0),
        adminRatingStars: Math.max(0.5, Math.min(5, Math.round((Number(coachData.adminRatingStars ?? this.coaches[idx].adminRatingStars ?? 1) || 1) * 2) / 2)),
        commissionPct: 0,
        baseSalary: Number(coachData.baseSalary ?? this.coaches[idx].baseSalary ?? 1000),
        dailyRateLkr: nextDailyRate,
        updatedAt: nowIso
      };
      delete saved.applyDailyRateToLogs;
      delete saved.syncDailyRateMonth;
      this.coaches[idx] = saved;
    } else {
      this.recordSnapshot('Add Coach / Official');
      const nextNum = this.coaches.length + 1;
      saved = {
        id: coachData.id || ('coach-' + Date.now()),
        code: coachData.code || `NCU-STAFF-${String(nextNum).padStart(2, '0')}`,
        name: String(coachData.name || 'New Official').trim(),
        post: nextPost,
        towerFloor: nextFloor,
        fideTitle: coachData.fideTitle || 'FI (FIDE Instructor)',
        fideId: String(coachData.fideId || '').trim(),
        fideRating: Number(coachData.fideRating) > 0 ? Number(coachData.fideRating) : 0,
        branchId: branchObj ? branchObj.id : (coachData.branchId || (this.branches?.[0]?.id || '')),
        branchName: branchObj ? branchObj.name : (coachData.branchName || (this.branches?.[0]?.name || 'Nintavur Chess Union HQ')),
        phone: String(coachData.phone || '').trim(),
        whatsapp: String(coachData.whatsapp || coachData.phone || '').trim(),
        email: String(coachData.email || '').trim().toLowerCase(),
        accessEmails: Array.isArray(coachData.accessEmails)
          ? Array.from(new Set(coachData.accessEmails.map(e => String(e || '').toLowerCase().trim()).filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))))
          : [],
        internationalCountries: normalizeInternationalCountries(coachData.internationalCountries),
        isContentCreator: Boolean(coachData.isContentCreator),
        contentCreatorChannel: String(coachData.contentCreatorChannel || '').trim().slice(0, 120),
        contentCreatorUrl: String(coachData.contentCreatorUrl || '').trim().slice(0, 300),
        specialization: coachData.specialization || 'Chess Coaching & Union Administration',
        photoUrl: coachData.photoUrl || '',
        assignedBatches: Array.isArray(coachData.assignedBatches) ? coachData.assignedBatches : ['Beginner / Foundation', 'Intermediate / FIDE Rated'],
        commissionPct: 0,
        baseSalary: Number(coachData.baseSalary ?? 1000),
        dailyRateLkr: (coachData.dailyRateLkr !== undefined && coachData.dailyRateLkr !== null && coachData.dailyRateLkr !== '' && Number.isFinite(Number(coachData.dailyRateLkr)))
          ? Math.max(0, Number(coachData.dailyRateLkr))
          : null,
        experienceYears: Number(coachData.experienceYears) || 5,
        adminRatingStars: Math.max(0.5, Math.min(5, Math.round((Number(coachData.adminRatingStars) || 1) * 2) / 2)),
        status: coachData.status || 'Active',
        createdAt: nowIso,
        updatedAt: nowIso
      };
      this.coaches.push(saved);
      if (branchObj && Array.isArray(this.branches)) {
        const bIdx = this.branches.findIndex(b => b && b.id === branchObj.id);
        if (bIdx >= 0) {
          const curIds = Array.isArray(this.branches[bIdx].coachIds) ? this.branches[bIdx].coachIds.map(String) : [];
          if (!curIds.includes(String(saved.id))) {
            this.branches[bIdx] = {
              ...this.branches[bIdx],
              coachIds: [...curIds, String(saved.id)],
              updatedAt: nowIso
            };
          }
        }
      }
    }

    const extraBranchUpserts = [];
    const extraLogUpserts = [];
    const syncMonth = /^\d{4}-\d{2}$/.test(String(coachData.syncDailyRateMonth || ''))
      ? String(coachData.syncDailyRateMonth)
      : nowIso.slice(0, 7);
    const shouldSyncRate = coachData.dailyRateLkr !== undefined || Boolean(coachData.applyDailyRateToLogs);
    if (shouldSyncRate && Array.isArray(this.branches)) {
      const targetBranchIds = new Set([
        saved.branchId ? String(saved.branchId) : '',
        ...(Array.isArray(saved.branchIds) ? saved.branchIds.map(String) : [])
      ].filter(Boolean));
      this.branches = this.branches.map(br => {
        if (!br) return br;
        const brCoachIds = Array.isArray(br.coachIds) ? br.coachIds.map(String) : [];
        if (!targetBranchIds.has(String(br.id)) && !brCoachIds.includes(String(saved.id))) return br;
        const nextBranchRates = { ...(br.coachBranchRates || {}) };
        const nextMonthly = br.coachMonthlyRates && typeof br.coachMonthlyRates === 'object' ? { ...br.coachMonthlyRates } : {};
        if (saved.dailyRateLkr !== null && saved.dailyRateLkr !== undefined) {
          nextBranchRates[String(saved.id)] = Number(saved.dailyRateLkr);
          if (nextMonthly[syncMonth] && typeof nextMonthly[syncMonth] === 'object') {
            nextMonthly[syncMonth] = {
              ...nextMonthly[syncMonth],
              coachRates: { ...(nextMonthly[syncMonth].coachRates || {}), [String(saved.id)]: Number(saved.dailyRateLkr) },
              updatedAt: nowIso
            };
          }
        } else {
          delete nextBranchRates[String(saved.id)];
          if (nextMonthly[syncMonth]?.coachRates && String(saved.id) in nextMonthly[syncMonth].coachRates) {
            const cr = { ...nextMonthly[syncMonth].coachRates };
            delete cr[String(saved.id)];
            nextMonthly[syncMonth] = { ...nextMonthly[syncMonth], coachRates: cr, updatedAt: nowIso };
          }
        }
        const updBr = { ...br, coachBranchRates: nextBranchRates, coachMonthlyRates: nextMonthly, updatedAt: nowIso };
        extraBranchUpserts.push(updBr);
        return updBr;
      });
    }
    if ((coachData.applyDailyRateToLogs === true || (coachData.dailyRateLkr !== undefined && coachData.applyDailyRateToLogs !== false)) && Array.isArray(this.coachAttendanceLogs)) {
      const targetNameLow = String(saved.name || '').trim().toLowerCase();
      this.coachAttendanceLogs = this.coachAttendanceLogs.map(log => {
        if (!log) return log;
        const sameCoach = String(log.coachId || '') === String(saved.id) || (targetNameLow && String(log.coachName || '').trim().toLowerCase() === targetNameLow);
        if (!sameCoach) return log;
        const logYm = String(log.date || '').slice(0, 7);
        if (coachData.syncDailyRateMonth && logYm && logYm !== syncMonth) return log;
        const br = (this.branches || []).find(b => b && (String(b.id) === String(log.branchId || '') || String(b.name || '') === String(log.branchName || ''))) || branchObj || null;
        const resolvedRate = getCoachDailyRateForBranch(br, saved, logYm);
        const grossEarned = log.status === 'Present'
          ? resolvedRate
          : (log.status === 'Half Day' ? Math.round((resolvedRate / 2) * 100) / 100 : 0);
        const logPen = (log.status === 'Present' || log.status === 'Half Day') ? Math.max(0, Number(log.penaltyAmountLkr) || 0) : 0;
        const nextEarned = Math.max(0, Math.round((grossEarned - logPen) * 100) / 100);
        if (Number(log.dailyRateLkr) === resolvedRate && Number(log.earnedAmountLkr) === nextEarned) return log;
        const updLog = { ...log, dailyRateLkr: resolvedRate, earnedAmountLkr: nextEarned, updatedAt: nowIso };
        extraLogUpserts.push(updLog);
        return updLog;
      });
    }

    this.syncAllBranchCoachesToStudents();
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('SAVE_COACH', `Saved '${saved.name}' (${saved.post} • Tower Floor ${saved.towerFloor} • ${saved.branchName})`, 'Branches & Coaches');
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `Save ${saved.post} ${saved.name}`, true);
    saved._cloudSyncPromise = this._pushCriticalD1Batch({
      upserts: [
        { collection: 'coaches', id: String(saved.id), data: saved, updatedAt: nowIso },
        ...extraBranchUpserts.map(b => ({ collection: 'branches', id: String(b.id), data: b, updatedAt: nowIso })),
        ...extraLogUpserts.map(l => ({ collection: 'coachAttendanceLogs', id: String(l.id), data: l, updatedAt: nowIso })),
        latestAudit ? { collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso } : null
      ]
    });
    this.notify();
    return saved;
  }

  updateCoach(coachId, updates = {}) {
    const existing = Array.isArray(this.coaches) ? this.coaches.find(c => c && String(c.id) === String(coachId)) : null;
    return this.saveCoach({ ...(existing || {}), ...updates, id: coachId });
  }

  assignCoachToBranch(branchId, coachId) {
    if (!branchId || !coachId || !Array.isArray(this.branches)) return false;
    const bIdx = this.branches.findIndex(b => b && String(b.id) === String(branchId));
    if (bIdx < 0) return false;
    const coachObj = (this.coaches || []).find(c => c && String(c.id) === String(coachId));
    if (!coachObj) return false;
    const nowIso = new Date().toISOString();
    const curIds = Array.isArray(this.branches[bIdx].coachIds) ? this.branches[bIdx].coachIds.map(String) : [];
    if (curIds.includes(String(coachObj.id))) return true;
    this.branches[bIdx] = {
      ...this.branches[bIdx],
      coachIds: [...curIds, String(coachObj.id)],
      updatedAt: nowIso
    };
    this.syncAllBranchCoachesToStudents();
    this.logAuditAction('ASSIGN_COACH_BRANCH', `Assigned coach '${coachObj.name}' to branch '${this.branches[bIdx].name}'`, 'Branches & Coaches');
    this.persist(true, `Assign ${coachObj.name} to ${this.branches[bIdx].name}`, true);
    this.notify();
    return true;
  }

  async updateOwnPortalProfile(targetType, targetId, rawUpdates = {}) {
    const type = targetType === 'coach' ? 'coach' : 'student';
    const { name: _discardName, id: _discardId, role: _discardRole, ...safeInput } = rawUpdates || {};
    const nowIso = new Date().toISOString();

    const allowedKeys = type === 'coach'
      ? [
          'photoUrl', 'photo', 'phone', 'whatsapp', 'specialization', 'fideId', 'fideTitle', 'foaTitle',
          'fideRating', 'standardRating', 'rapidRating', 'blitzRating', 'experienceYears', 'qualifications',
          'availability', 'address', 'bio', 'heroGradient', 'fideProfileUrl', 'lichessId', 'chessComId',
          'foaUrl', 'federation', 'birthYear', 'gender',
          'tournamentsPlayed', 'tournamentsArbited', 'leadershipRoles', 'schoolsPlayed', 'awards',
          'bankName', 'bankBranch', 'accountHolderName', 'bankAccountNumber', 'bankUpdatedAt'
        ]
      : ['photoUrl', 'photo', 'phone', 'parentName', 'parentPhone', 'whatsappPhone', 'school', 'address', 'dob', 'age', 'gender', 'fideId', 'bio', 'notes', 'heroGradient'];

    const PORTFOLIO_ARR_KEYS = new Set(['tournamentsPlayed', 'tournamentsArbited', 'leadershipRoles', 'schoolsPlayed', 'awards']);
    const cleanUpdates = {};
    for (const k of allowedKeys) {
      if (safeInput[k] === undefined) continue;
      if (k === 'photoUrl' || k === 'photo') {
        cleanUpdates.photoUrl = String(safeInput[k] || '');
        cleanUpdates.photo = String(safeInput[k] || '');
      } else if (PORTFOLIO_ARR_KEYS.has(k)) {
        cleanUpdates[k] = Array.isArray(safeInput[k]) ? safeInput[k] : [];
      } else if (['fideRating', 'standardRating', 'rapidRating', 'blitzRating', 'experienceYears', 'age', 'birthYear'].includes(k)) {
        const raw = String(safeInput[k] ?? '').trim();
        if (!raw) {
          cleanUpdates[k] = k === 'experienceYears' ? 0 : '';
        } else {
          const n = Number(raw);
          if (Number.isFinite(n) && n >= 0) cleanUpdates[k] = n;
        }
      } else {
        cleanUpdates[k] = String(safeInput[k] ?? '').trim();
      }
    }

    let updated = null;
    let targetIdx = -1;
    if (type === 'coach') {
      if (!Array.isArray(this.coaches)) this.coaches = [];
      targetIdx = this.coaches.findIndex(c => c && String(c.id) === String(targetId));
      const existingCoach = targetIdx >= 0 ? this.coaches[targetIdx] : null;
      const touchesBank = ['bankName', 'bankBranch', 'accountHolderName', 'bankAccountNumber'].some(bk => cleanUpdates[bk] !== undefined);
      if (touchesBank && existingCoach && String(existingCoach.bankAccountNumber || '').trim() && (this.isCoach?.() && !this.viewAsPreview)) {
        throw new Error('Bank account is already saved. Please submit a Bank Account Change Request for Admin approval.');
      }
      if (touchesBank && !cleanUpdates.bankUpdatedAt) cleanUpdates.bankUpdatedAt = nowIso;
      if (targetIdx < 0 && this.isBranchAdmin?.()) {
        const myBranch = (Array.isArray(this.branches) ? this.branches : [])[0] || null;
        const newCoach = {
          id: String(targetId || `coach-${Date.now()}`),
          name: this.currentUser?.name || 'Branch Admin',
          email: this.currentUser?.email || '',
          post: 'Branch Admin & Coach',
          fideTitle: 'Coach',
          branchId: myBranch?.id || '',
          branchName: myBranch?.name || 'Assigned Branch',
          branchIds: myBranch?.id ? [myBranch.id] : [],
          specialization: 'Branch Management & Chess Coaching',
          salary: 1000,
          towerFloor: 2,
          createdAt: nowIso,
          ...cleanUpdates,
          updatedAt: nowIso
        };
        this.coaches.push(newCoach);
        targetIdx = this.coaches.length - 1;
        updated = newCoach;
      } else {
        if (targetIdx < 0) throw new Error('Coach profile not found.');
        updated = { ...this.coaches[targetIdx], ...cleanUpdates, updatedAt: nowIso };
        this.coaches[targetIdx] = updated;
      }
    } else {
      if (!Array.isArray(this.customers)) this.customers = [];
      targetIdx = this.customers.findIndex(s => s && String(s.id) === String(targetId));
      if (targetIdx < 0) throw new Error('Student profile not found.');
      updated = { ...this.customers[targetIdx], ...cleanUpdates, updatedAt: nowIso };
      this.customers[targetIdx] = updated;
    }

    // Update cached local snapshot + cloud (Coaches, Students & Branch Admins updating their own coach profile use /api/portal/profile)
    const ownCoach = type === 'coach' ? this.getMyCoachProfile?.() : null;
    const isPortalMember = !this.viewAsPreview && (
      this.isStudent?.() ||
      this.isCoach?.() ||
      (this.isBranchAdmin?.() && type === 'coach' && ownCoach && String(ownCoach.id) === String(updated.id))
    );
    if (this.viewAsPreview || (!isPortalMember && !this.isViewer?.())) {
      this._markOwnTimestamp?.(nowIso);
      this.persist(true, `Self-Update ${type === 'coach' ? 'Coach' : 'Student'} Profile: ${updated.name}`, true);
      const colName = type === 'coach' ? 'coaches' : 'customers';
      const adminSync = await this._pushCriticalD1Batch({
        upserts: [{ collection: colName, id: String(updated.id), data: updated, updatedAt: nowIso }]
      });
      if (adminSync && adminSync.ok === false) {
        throw new Error(adminSync.error || 'Could not sync profile update to Cloud D1.');
      }
    } else if (isCloudflareConfigured()) {
      const res = await cloudflareSaveOwnProfile({ targetType: type, targetId: updated.id, updates: cleanUpdates });
      if (res?.record) {
        updated = { ...updated, ...res.record };
        if (type === 'coach') this.coaches[targetIdx] = updated;
        else this.customers[targetIdx] = updated;
      }
      if (cleanUpdates.photoUrl !== undefined && this.currentUser) {
        this.currentUser = signSessionUser({ ...this.currentUser, photoURL: updated.photoUrl || updated.photo || '' });
        this.saveCurrentUserSession(this.currentUser);
      }
      try {
        dbEngine.saveAll({
          updatedAt: nowIso,
          customers: toArray(this.customers),
          coaches: toArray(this.coaches),
          branches: toArray(this.branches),
          products: toArray(this.products),
          profileChangeRequests: toArray(this.profileChangeRequests),
          feedbackMessages: toArray(this.feedbackMessages),
          notifications: toArray(this.notifications),
          goldenTickets: toArray(this.goldenTickets)
        }).catch(() => {});
        this._savePortalFastCache({
          profileLinked: true,
          customers: toArray(this.customers),
          coaches: toArray(this.coaches),
          branches: toArray(this.branches),
          classSchedules: toArray(this.classSchedules),
          attendanceSessions: toArray(this.attendanceSessions),
          coachAttendanceLogs: toArray(this.coachAttendanceLogs),
          coachPayments: toArray(this.coachPayments),
          ncuFundDonations: toArray(this.ncuFundDonations),
          feedbackMessages: toArray(this.feedbackMessages),
          notifications: toArray(this.notifications),
          goldenTickets: toArray(this.goldenTickets),
          profileChangeRequests: toArray(this.profileChangeRequests),
          products: toArray(this.products),
          categories: toArray(this.categories),
          tournaments: toArray(this.tournaments),
          settings: this.settings
        });
      } catch (_) {}
    }
    this.notify();
    if (!this.viewAsPreview) {
      this.trackActivity('action', {
        pageId: type === 'coach' ? 'coach_portal' : 'student_portal',
        pageLabel: cleanUpdates.photoUrl ? 'Uploaded Profile Photo' : 'Updated Profile Details',
        actionName: cleanUpdates.photoUrl ? 'PROFILE_PHOTO_UPLOAD' : 'PROFILE_SELF_UPDATE',
        detail: `${updated.name} updated their ${type} profile`
      });
    }
    return updated;
  }

  async submitNameChangeRequest({ targetType, targetId, currentName = '', requestedName = '', reason = '' }) {
    const cleanReqName = String(requestedName || '').trim();
    if (cleanReqName.length < 2) throw new Error('Please enter your requested full name.');
    const type = targetType === 'coach' ? 'coach' : 'student';
    const nowIso = new Date().toISOString();
    if (!Array.isArray(this.profileChangeRequests)) this.profileChangeRequests = [];

    const reqEntry = {
      id: `ncreq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetType: type,
      targetId: String(targetId || ''),
      currentName: String(currentName || '').trim(),
      requestedName: cleanReqName,
      reason: String(reason || '').trim(),
      requesterEmail: String(this.currentUser?.email || '').toLowerCase().trim(),
      requesterRole: String(this.currentUser?.role || type),
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso
    };

    const isPortalMember = (this.isStudent?.() || this.isCoach?.()) && !this.viewAsPreview;
    if (isPortalMember && isCloudflareConfigured()) {
      const res = await cloudflareSubmitNameRequest(reqEntry);
      this.profileChangeRequests.unshift(res?.request || reqEntry);
    } else {
      this.profileChangeRequests.unshift(reqEntry);
      if (this.viewAsPreview || (!isPortalMember && !this.isViewer())) {
        this.persist(true, `Name Change Request: ${reqEntry.currentName} -> ${reqEntry.requestedName}`, true);
      } else if (isCloudflareConfigured()) {
        await cloudflareSubmitNameRequest(reqEntry).catch(() => {});
      }
    }
    this.notify();
    if (!this.viewAsPreview) {
      this.trackActivity('action', {
        pageId: type === 'coach' ? 'coach_portal' : 'student_portal',
        pageLabel: 'Requested Name Change',
        actionName: 'NAME_CHANGE_REQUEST',
        detail: `${reqEntry.currentName} -> ${reqEntry.requestedName}`
      });
    }
    return reqEntry;
  }

  async submitBankAccountChangeRequest({ targetId, coachName = '', currentBankSummary = '', bankName = '', bankBranch = '', accountHolderName = '', bankAccountNumber = '', reason = '' }) {
    const cleanBank = String(bankName || '').trim();
    const cleanAcct = String(bankAccountNumber || '').trim();
    if (!cleanBank || cleanAcct.length < 4) throw new Error('Please enter a valid Bank Name and Account Number.');
    const nowIso = new Date().toISOString();
    if (!Array.isArray(this.profileChangeRequests)) this.profileChangeRequests = [];

    const summary = `${cleanBank}${bankBranch ? ` (${String(bankBranch).trim()})` : ''} · ${cleanAcct}`;
    const reqEntry = {
      id: `ncreq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      requestKind: 'bank_account',
      targetType: 'coach',
      targetId: String(targetId || ''),
      currentName: currentBankSummary || `${String(coachName || 'Coach').trim()} (No Bank Set)`,
      requestedName: summary,
      bankName: cleanBank,
      bankBranch: String(bankBranch || '').trim(),
      accountHolderName: String(accountHolderName || coachName || '').trim(),
      bankAccountNumber: cleanAcct,
      reason: String(reason || '').trim(),
      requesterEmail: String(this.currentUser?.email || '').toLowerCase().trim(),
      requesterRole: String(this.currentUser?.role || 'coach'),
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso
    };

    const isPortalMember = (this.isStudent?.() || this.isCoach?.()) && !this.viewAsPreview;
    if (isPortalMember && isCloudflareConfigured()) {
      const res = await cloudflareSubmitNameRequest(reqEntry);
      this.profileChangeRequests.unshift(res?.request || reqEntry);
    } else {
      this.profileChangeRequests.unshift(reqEntry);
      if (this.viewAsPreview || (!isPortalMember && !this.isViewer())) {
        this.persist(true, `Bank Account Change Request: ${coachName || summary}`, true);
      } else if (isCloudflareConfigured()) {
        await cloudflareSubmitNameRequest(reqEntry).catch(() => {});
      }
    }
    this.notify();
    if (!this.viewAsPreview) {
      this.trackActivity('action', {
        pageId: 'coach_portal',
        pageLabel: 'Requested Bank Account Change',
        actionName: 'BANK_CHANGE_REQUEST',
        detail: `${coachName || 'Coach'} -> ${summary}`
      });
    }
    return reqEntry;
  }

  reviewNameChangeRequest(requestId, decision = 'Approved', reviewNote = '') {
    if (this.isViewer() || this.isStudent() || this.isCoach()) return null;
    if (!Array.isArray(this.profileChangeRequests)) return null;
    const idx = this.profileChangeRequests.findIndex(r => r && r.id === requestId);
    if (idx < 0) return null;
    const req = this.profileChangeRequests[idx];
    const nowIso = new Date().toISOString();
    const approved = decision === 'Approved';
    const isBankReq = req.requestKind === 'bank_account';
    let modifiedCoach = null;

    if (approved && isBankReq) {
      const c = (this.coaches || []).find(x => x && String(x.id) === String(req.targetId));
      if (c) {
        c.bankName = String(req.bankName || '').trim();
        c.bankBranch = String(req.bankBranch || '').trim();
        c.accountHolderName = String(req.accountHolderName || c.name || '').trim();
        c.bankAccountNumber = String(req.bankAccountNumber || '').trim();
        c.bankUpdatedAt = nowIso;
        c.updatedAt = nowIso;
        modifiedCoach = c;
      }
    } else if (approved && req.requestedName) {
      if (req.targetType === 'coach') {
        const c = (this.coaches || []).find(x => x && String(x.id) === String(req.targetId));
        if (c) {
          c.name = req.requestedName;
          c.updatedAt = nowIso;
          modifiedCoach = c;
          try { this.syncAllBranchCoachesToStudents(); } catch (_) {}
        }
      } else {
        const s = (this.customers || []).find(x => x && String(x.id) === String(req.targetId));
        if (s) {
          s.name = req.requestedName;
          s.updatedAt = nowIso;
        }
      }
      // Keep linked portal login user name synced too
      const reqEmail = String(req.requesterEmail || '').toLowerCase().trim();
      const linkedUser = (this.users || []).find(u =>
        (req.targetType === 'coach' && u.coachId && String(u.coachId) === String(req.targetId)) ||
        (req.targetType === 'student' && u.studentId && String(u.studentId) === String(req.targetId)) ||
        (reqEmail && String(u.email || '').toLowerCase().trim() === reqEmail)
      );
      if (linkedUser) {
        linkedUser.name = req.requestedName;
        if (isCloudflareConfigured()) {
          cloudflareUpsertUser({ ...linkedUser, name: req.requestedName }).catch(() => {});
        }
      }
    }

    const updated = {
      ...req,
      status: approved ? 'Approved' : 'Rejected',
      reviewNote: String(reviewNote || '').trim(),
      reviewedBy: this.currentUser?.name || this.currentUser?.email || 'Admin',
      reviewedAt: nowIso,
      updatedAt: nowIso
    };
    this.profileChangeRequests[idx] = updated;
    this.logAuditAction(
      approved ? (isBankReq ? 'BANK_REQUEST_APPROVED' : 'NAME_REQUEST_APPROVED') : (isBankReq ? 'BANK_REQUEST_REJECTED' : 'NAME_REQUEST_REJECTED'),
      `${approved ? 'Approved' : 'Rejected'} ${req.targetType} ${isBankReq ? 'bank account change' : 'name change'}: "${req.currentName}" -> "${req.requestedName}"`,
      'Profile Requests'
    );
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `${approved ? 'Approved' : 'Rejected'} ${isBankReq ? 'Bank Account' : 'Name Change'}: ${req.requestedName}`, true);
    updated._cloudSyncPromise = this._pushCriticalD1Batch({
      upserts: [
        { collection: 'profileChangeRequests', id: String(updated.id), data: updated, updatedAt: nowIso },
        modifiedCoach ? { collection: 'coaches', id: String(modifiedCoach.id), data: modifiedCoach, updatedAt: nowIso } : null,
        latestAudit ? { collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso } : null
      ]
    });
    this.notify();
    return updated;
  }

  async resolveProfileChangeRequest(requestId, decision = 'Approved', reviewNote = '') {
    const updated = this.reviewNameChangeRequest(requestId, decision, reviewNote);
    if (updated?._cloudSyncPromise) {
      try { await updated._cloudSyncPromise; } catch (_) {}
    }
    return updated;
  }

  async donateToNcuFund({ coachId = '', amount = 0, salaryMonth = '', note = '', agreementAccepted = false } = {}) {
    if (this.isStudent?.() || this.isViewer?.() || this.isGuest?.()) {
      throw new Error('Only registered Coaches or Admin can contribute to NCU Funds.');
    }
    if (agreementAccepted !== true) {
      throw new Error('You must accept the non-refundable NCU Fund Donation Agreement.');
    }
    const amt = Math.round((Number(amount) || 0) * 100) / 100;
    if (!Number.isFinite(amt) || amt <= 0) {
      throw new Error('Please enter a valid contribution amount (> 0).');
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const cleanMonth = /^\d{4}-\d{2}$/.test(String(salaryMonth || '').trim())
      ? String(salaryMonth).trim()
      : todayIso.slice(0, 7);
    const [yrNum, moNum] = cleanMonth.split('-').map(Number);
    const nextYr = moNum === 12 ? yrNum + 1 : yrNum;
    const nextMo = moNum === 12 ? 1 : moNum + 1;
    const deadlineIso = `${nextYr}-${String(nextMo).padStart(2, '0')}-10`;
    if (todayIso >= deadlineIso) {
      throw new Error(`Contribution window for ${cleanMonth} closed on Salary Day (${deadlineIso}).`);
    }

    if (!Array.isArray(this.ncuFundDonations)) this.ncuFundDonations = [];
    const coach = (this.coaches || []).find(c => coachId && String(c.id) === String(coachId))
      || (this.coaches || []).find(c => this.currentUser?.email && String(c.email || '').toLowerCase().trim() === String(this.currentUser.email).toLowerCase().trim())
      || {};
    const nowIso = new Date().toISOString();
    const localId = `ncuf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    let savedEntry = {
      id: localId,
      coachId: String(coach.id || coachId || ''),
      coachName: coach.name || this.currentUser?.name || 'Coach',
      coachPost: coach.post || 'Coach',
      branchId: coach.branchId || '',
      branchName: coach.branchName || 'Academy',
      salaryMonth: cleanMonth,
      deadlineDate: deadlineIso,
      amount: amt,
      note: String(note || '').trim() || `NCU Fund Contribution (${cleanMonth})`,
      agreementAccepted: true,
      agreementText: 'Irrevocable non-refundable contribution to Nintavur Chess Union (NCU Funds). Deducted permanently from Coach Salary and cannot be claimed back.',
      agreementAcceptedAt: nowIso,
      nonRefundable: true,
      donatedByEmail: String(this.currentUser?.email || '').toLowerCase().trim(),
      donatedByRole: String(this.currentUser?.role || 'coach'),
      date: todayIso,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    if (!this.viewAsPreview && isCloudflareConfigured()) {
      const res = await cloudflareSubmitNcuDonation({
        id: localId,
        coachId: savedEntry.coachId,
        amount: amt,
        salaryMonth: cleanMonth,
        note: savedEntry.note,
        agreementAccepted: true
      });
      if (res?.donation) savedEntry = res.donation;
      this.ncuFundDonations.unshift(savedEntry);
      try {
        this._savePortalFastCache?.({
          profileLinked: true,
          customers: toArray(this.customers),
          coaches: toArray(this.coaches),
          branches: toArray(this.branches),
          classSchedules: toArray(this.classSchedules),
          attendanceSessions: toArray(this.attendanceSessions),
          coachAttendanceLogs: toArray(this.coachAttendanceLogs),
          coachPayments: toArray(this.coachPayments),
          ncuFundDonations: toArray(this.ncuFundDonations),
          feedbackMessages: toArray(this.feedbackMessages),
          notifications: toArray(this.notifications),
          goldenTickets: toArray(this.goldenTickets),
          profileChangeRequests: toArray(this.profileChangeRequests),
          products: toArray(this.products),
          categories: toArray(this.categories),
          tournaments: toArray(this.tournaments),
          settings: this.settings
        });
      } catch (_) {}
    } else {
      this.ncuFundDonations.unshift(savedEntry);
      if (!this.isViewer() && !this.isStudent() && !this.isCoach()) {
        this.persist(true, `NCU Fund Contribution: ${savedEntry.coachName} (Rs. ${amt.toLocaleString()})`, true);
      }
    }
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('NCU_FUND_DONATION', `${savedEntry.coachName} donated Rs. ${amt.toLocaleString()} to NCU Funds (${cleanMonth}, non-refundable)`, 'NCU Funds');
    this.notify();
    return savedEntry;
  }

  async syncFeedbackFromCloud({ force = false } = {}) {
    if (!this.currentUser || this.viewAsPreview || !isCloudflareConfigured()) return false;
    const { token } = getCloudflareConfig();
    if (!token) return false;
    if (this.getPortalLinkState() === 'unlinked') return false;
    const nowMs = Date.now();
    if (!force && this._lastFeedbackSyncAt && (nowMs - this._lastFeedbackSyncAt < 2500)) return false;
    if (this._feedbackSyncInFlight) return this._feedbackSyncInFlight;
    this._lastFeedbackSyncAt = nowMs;

    this._feedbackSyncInFlight = (async () => {
      try {
        const res = await cloudflareFetchFeedback();
        if (!res?.ok) return false;
        if (res.profileLinked === false) {
          this.profileLinked = false;
          this.notify();
          return false;
        }
        const tombs = this.settings?.deletedIds || {};
        const prevFbSig = JSON.stringify((this.feedbackMessages || []).map(f => `${f?.id}:${f?.status}:${f?.unreadByAdmin}:${f?.unreadByUser}:${(f?.replies || []).length}:${f?.updatedAt || ''}`));
        const prevReqSig = JSON.stringify((this.profileChangeRequests || []).map(r => `${r?.id}:${r?.status}:${r?.updatedAt || ''}`));

        let changed = false;
        if (Array.isArray(res.threads)) {
          this.feedbackMessages = mergeById(this.feedbackMessages || [], res.threads, tombs, 'fb');
          const nextFbSig = JSON.stringify((this.feedbackMessages || []).map(f => `${f?.id}:${f?.status}:${f?.unreadByAdmin}:${f?.unreadByUser}:${(f?.replies || []).length}:${f?.updatedAt || ''}`));
          if (nextFbSig !== prevFbSig) changed = true;
        }
        if (Array.isArray(res.profileChangeRequests)) {
          this.profileChangeRequests = mergeById(this.profileChangeRequests || [], res.profileChangeRequests, tombs, 'ncreq');
          const nextReqSig = JSON.stringify((this.profileChangeRequests || []).map(r => `${r?.id}:${r?.status}:${r?.updatedAt || ''}`));
          if (nextReqSig !== prevReqSig) changed = true;
        }
        if (changed) this.notify();
        return changed;
      } catch (_) {
        return false;
      } finally {
        this._feedbackSyncInFlight = null;
      }
    })();
    return this._feedbackSyncInFlight;
  }

  async submitFeedbackMessage({ category = 'Feedback', subject = '', message = '' } = {}) {
    if (this.isViewer?.()) throw new Error('Read-Only account cannot send messages.');
    const cleanMsg = String(message || '').trim();
    if (!cleanMsg) throw new Error('Please enter a message before sending.');
    if (!Array.isArray(this.feedbackMessages)) this.feedbackMessages = [];

    const isStu = this.isStudent?.();
    const isCoa = this.isCoach?.();
    const stu = isStu ? this.getMyStudentProfile?.() : null;
    const coa = isCoa ? this.getMyCoachProfile?.() : null;
    const authorType = isStu ? 'student' : isCoa ? 'coach' : 'staff';
    const nowIso = new Date().toISOString();

    const payload = {
      id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: category || 'Feedback',
      subject: String(subject || category || 'Feedback').trim(),
      message: cleanMsg,
      authorType,
      authorId: String(stu?.id || coa?.id || this.currentUser?.id || ''),
      authorName: String(stu?.name || coa?.name || this.currentUser?.name || this.currentUser?.email || 'Member').trim(),
      authorEmail: String(stu?.email || coa?.email || this.currentUser?.email || '').toLowerCase().trim(),
      authorCode: String(stu?.studentNo || coa?.code || '').trim(),
      branchId: String(stu?.branchId || coa?.branchId || ''),
      branchName: String(stu?.branchName || coa?.branchName || ''),
      status: 'New',
      unreadByAdmin: authorType !== 'staff',
      unreadByUser: false,
      replies: [],
      createdAt: nowIso,
      updatedAt: nowIso
    };

      if (!this.viewAsPreview && isCloudflareConfigured()) {
      try {
        const res = await cloudflareSubmitFeedback(payload);
        const saved = res?.thread || payload;
        this.feedbackMessages.unshift(saved);
        this.trackActivity('action', {
          pageId: 'feedback_chat',
          pageLabel: 'Feedback & Chat',
          actionName: 'SEND_FEEDBACK',
          detail: `[${payload.category}] ${payload.subject}`
        });
        this.notify();
        return saved;
      } catch (err) {
        if (this.isStudent?.() || this.isCoach?.()) throw err;
      }
    }

    this.feedbackMessages.unshift(payload);
    if (!this.isStudent?.() && !this.isCoach?.() && !this.isViewer?.()) {
      this.persist(true, `New ${payload.category} from ${payload.authorName}`, true);
    }
    this.notify();
    return payload;
  }

  async replyToFeedbackMessage(threadId, text, status = '') {
    if (this.isViewer?.()) throw new Error('Read-Only account cannot reply.');
    if (!Array.isArray(this.feedbackMessages)) this.feedbackMessages = [];
    const idx = this.feedbackMessages.findIndex(t => t && t.id === threadId);
    if (idx < 0) throw new Error('Conversation thread not found.');
    const cur = this.feedbackMessages[idx];
    const cleanText = String(text || '').trim();
    const isMemberSide = (this.isStudent?.() || this.isCoach?.()) && !this.viewAsPreview;

    if (!this.viewAsPreview && isCloudflareConfigured()) {
      try {
        const res = await cloudflareReplyFeedback({ threadId, text: cleanText, status });
        if (res?.thread) {
          this.feedbackMessages[idx] = res.thread;
          this.notify();
          return res.thread;
        }
      } catch (err) {
        if (this.isStudent?.() || this.isCoach?.()) throw err;
      }
    }

    const nowIso = new Date().toISOString();
    const replies = Array.isArray(cur.replies) ? [...cur.replies] : [];
    if (cleanText) {
      replies.push({
        id: `fbr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        senderRole: isMemberSide ? (this.isStudent?.() ? 'student' : 'coach') : 'admin',
        senderName: this.currentUser?.name || this.currentUser?.email || (isMemberSide ? cur.authorName : 'Admin'),
        senderEmail: String(this.currentUser?.email || '').toLowerCase().trim(),
        text: cleanText,
        createdAt: nowIso
      });
    }
    const nextStatus = (!isMemberSide && ['New', 'Replied', 'Resolved'].includes(status))
      ? status
      : (cleanText ? (isMemberSide ? 'New' : 'Replied') : (cur.status || 'New'));
    const nextThread = {
      ...cur,
      replies,
      status: nextStatus,
      unreadByAdmin: Boolean(cleanText && isMemberSide) ? true : (!isMemberSide ? false : Boolean(cur.unreadByAdmin)),
      unreadByUser: Boolean(cleanText && !isMemberSide) ? true : (isMemberSide ? false : Boolean(cur.unreadByUser)),
      updatedAt: nowIso
    };
    this.feedbackMessages[idx] = nextThread;
    if (!this.isStudent?.() && !this.isCoach?.() && !this.isViewer?.()) {
      this.persist(true, cleanText ? `Reply on ${cur.category || 'Feedback'}` : `Feedback status -> ${nextStatus}`, true);
    }
    this.notify();
    return nextThread;
  }

  deleteCoach(coachId) {
    if (this.isBranchAdmin?.()) return false;
    if (!Array.isArray(this.coaches)) return false;
    const co = this.coaches.find(c => String(c.id) === String(coachId));
    if (!co) return false;
    this.recordSnapshot('Delete Coach');
    const nowIso = new Date().toISOString();
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    this.settings.deletedIds[`coa:${tombKey(co.id)}`] = `D|${nowIso}`;
    this._persistTombstonesSync();
    this.coaches = this.coaches.filter(c => String(c.id) !== String(coachId));
    if (Array.isArray(this.branches)) {
      this.branches = this.branches.map(b => {
        if (!b) return b;
        const hasHead = String(b.headCoachId || '') === String(coachId);
        const hasInList = Array.isArray(b.coachIds) && b.coachIds.some(id => String(id) === String(coachId));
        if (!hasHead && !hasInList) return b;
        return {
          ...b,
          headCoachId: hasHead ? '' : b.headCoachId,
          headCoachName: hasHead ? '' : b.headCoachName,
          coachIds: Array.isArray(b.coachIds) ? b.coachIds.filter(id => String(id) !== String(coachId)) : b.coachIds,
          updatedAt: nowIso
        };
      });
    }
    this.syncAllBranchCoachesToStudents();
    this.persist(true, `Delete Coach ${co.name}`, true);
    this.notify();
    return true;
  }

  setCoachAdminRating(coachId, stars) {
    if (!this.isSuperAdmin?.() && this.currentUser?.role !== 'admin') return null;
    if (!Array.isArray(this.coaches)) return null;
    const idx = this.coaches.findIndex(c => c && String(c.id) === String(coachId));
    if (idx < 0) return null;
    const clamped = Math.max(0.5, Math.min(5, Math.round((Number(stars) || 1) * 2) / 2));
    const nowIso = new Date().toISOString();
    const updated = { ...this.coaches[idx], adminRatingStars: clamped, updatedAt: nowIso };
    this.coaches[idx] = updated;
    this.logAuditAction('RATE_COACH_STARS', `Rated '${updated.name}' ${clamped}/5 stars`, 'Coaches');
    this.persist(true, `Coach Star Rating: ${updated.name} (${clamped}★)`, true);
    this.notify();
    return updated;
  }

  saveNotification(notifData = {}) {
    if (!Array.isArray(this.notifications)) this.notifications = [];
    const nowIso = new Date().toISOString();
    const id = String(notifData.id || `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const idx = this.notifications.findIndex(n => n && String(n.id) === id);
    const audience = ['All', 'Students', 'Coaches'].includes(notifData.audience) ? notifData.audience : 'All';
    const next = {
      id,
      title: String(notifData.title || 'NCU Announcement').trim().slice(0, 120),
      message: String(notifData.message || '').trim().slice(0, 1500),
      imageUrl: String(notifData.imageUrl || '').trim(),
      audience,
      active: notifData.active !== false,
      createdBy: this.currentUser?.name || this.currentUser?.email || 'Super Admin',
      createdAt: idx >= 0 ? (this.notifications[idx].createdAt || nowIso) : nowIso,
      updatedAt: nowIso
    };
    if (idx >= 0) this.notifications[idx] = next;
    else this.notifications.unshift(next);
    this.logAuditAction('SAVE_NOTIFICATION', `Saved notice '${next.title}' (${next.audience})`, 'Set Notification');
    this.persist(true, `Save Notification: ${next.title}`, true);
    this.notify();
    return next;
  }

  deleteNotification(notifId) {
    if (!Array.isArray(this.notifications)) return false;
    const target = this.notifications.find(n => n && String(n.id) === String(notifId));
    if (!target) return false;
    const nowIso = new Date().toISOString();
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    this.settings.deletedIds[`notif:${tombKey(target.id)}`] = `D|${nowIso}`;
    this._persistTombstonesSync();
    this.notifications = this.notifications.filter(n => n && String(n.id) !== String(notifId));
    this.persist(true, `Delete Notification: ${target.title}`, true);
    this.notify();
    return true;
  }

  getActiveNotificationsForUser() {
    const all = Array.isArray(this.notifications) ? this.notifications : [];
    const activeOnly = all.filter(n => n && n.active !== false && (n.title || n.message || n.imageUrl));
    const isStu = this.isStudent?.() || this.viewAsPreview?.mode === 'student';
    const isCoa = this.isCoach?.() || this.isBranchAdmin?.() || this.viewAsPreview?.mode === 'coach';
    return activeOnly
      .filter(n => {
        const aud = n.audience || 'All';
        if (isStu) return aud === 'All' || aud === 'Students';
        if (isCoa) return aud === 'All' || aud === 'Coaches';
        return true;
      })
      .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
  }

  _normalizeGoldenTicket(ticketData = {}) {
    const nowIso = new Date().toISOString();
    const id = String(ticketData.id || `gtkt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const existing = (this.goldenTickets || []).find(t => t && String(t.id) === id);
    return {
      id,
      campaignId: String(ticketData.campaignId || existing?.campaignId || `camp-${Date.now()}`),
      recipientType: ['student', 'coach', 'custom', 'all'].includes(ticketData.recipientType) ? ticketData.recipientType : 'student',
      recipientId: String(ticketData.recipientId || '').trim(),
      recipientName: String(ticketData.recipientName || '').trim().slice(0, 120),
      recipientEmail: String(ticketData.recipientEmail || '').toLowerCase().trim(),
      branchId: String(ticketData.branchId || '').trim(),
      branchName: String(ticketData.branchName || '').trim(),
      ticketCode: String(ticketData.ticketCode || existing?.ticketCode || `NCU-GT-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`).trim(),
      category: String(ticketData.category || existing?.category || 'Golden Ticket').trim().slice(0, 60),
      giftTemplateId: String(ticketData.giftTemplateId || existing?.giftTemplateId || 'tpl-golden-ticket-2026').trim(),
      title: String(ticketData.title || 'NCU Golden Ticket').trim().slice(0, 140),
      offerTitle: String(ticketData.offerTitle || 'GOLDEN DISCOUNT — NCU New Edition Book').trim().slice(0, 160),
      offerDiscount: String(ticketData.offerDiscount || 'Special Golden Discount').trim().slice(0, 80),
      linkedProductId: String(ticketData.linkedProductId || '').trim(),
      linkedProductName: String(ticketData.linkedProductName || '').trim(),
      message: String(ticketData.message || '').trim().slice(0, 1200),
      validUntil: String(ticketData.validUntil || '').trim(),
      templateUrl: String(ticketData.templateUrl || '/assets/golden_ticket_2026.png').trim(),
      holders: ticketData.holders && typeof ticketData.holders === 'object' ? ticketData.holders : (existing?.holders || null),
      audience: ['All', 'Students', 'Coaches'].includes(ticketData.audience)
        ? ticketData.audience
        : (ticketData.recipientType === 'coach' ? 'Coaches' : 'Students'),
      showPopup: ticketData.showPopup !== false,
      showInShop: ticketData.showInShop !== false,
      active: ticketData.active !== false,
      issuedBy: ticketData.issuedBy || existing?.issuedBy || this.currentUser?.name || this.currentUser?.email || 'Super Admin',
      createdAt: existing?.createdAt || ticketData.createdAt || nowIso,
      updatedAt: nowIso
    };
  }

  saveGoldenTicket(ticketData = {}) {
    if (!Array.isArray(this.goldenTickets)) this.goldenTickets = [];
    const next = this._normalizeGoldenTicket(ticketData);
    const idx = this.goldenTickets.findIndex(t => t && String(t.id) === next.id);
    if (idx >= 0) this.goldenTickets[idx] = next;
    else this.goldenTickets.unshift(next);
    this.logAuditAction('SAVE_GOLDEN_TICKET', `Saved Golden Ticket '${next.ticketCode}' for ${next.recipientName || next.audience}`, 'Golden Tickets Studio');
    this.persist(true, `Save Golden Ticket: ${next.ticketCode}`, true);
    this.notify();
    return next;
  }

  saveGoldenTicketsBatch(list = []) {
    if (!Array.isArray(this.goldenTickets)) this.goldenTickets = [];
    const created = [];
    for (const item of (Array.isArray(list) ? list : [])) {
      if (!item) continue;
      const next = this._normalizeGoldenTicket(item);
      const idx = this.goldenTickets.findIndex(t => t && String(t.id) === next.id);
      if (idx >= 0) this.goldenTickets[idx] = next;
      else this.goldenTickets.unshift(next);
      created.push(next);
    }
    if (created.length > 0) {
      this.logAuditAction('SEND_GOLDEN_TICKETS', `Sent ${created.length} Golden Ticket(s) (${created[0]?.title || 'Offer'})`, 'Golden Tickets Studio');
      this.persist(true, `Send ${created.length} Golden Ticket(s)`, true);
      this.notify();
    }
    return created;
  }

  toggleGoldenTicketActive(ticketId, activeVal) {
    if (!Array.isArray(this.goldenTickets)) return null;
    const idx = this.goldenTickets.findIndex(t => t && String(t.id) === String(ticketId));
    if (idx < 0) return null;
    const nextActive = typeof activeVal === 'boolean' ? activeVal : this.goldenTickets[idx].active === false;
    this.goldenTickets[idx] = {
      ...this.goldenTickets[idx],
      active: nextActive,
      updatedAt: new Date().toISOString()
    };
    this.persist(true, `Toggle Golden Ticket: ${this.goldenTickets[idx].ticketCode}`, true);
    this.notify();
    return this.goldenTickets[idx];
  }

  deleteGoldenTicket(ticketId) {
    if (!Array.isArray(this.goldenTickets)) return false;
    const target = this.goldenTickets.find(t => t && String(t.id) === String(ticketId));
    if (!target) return false;
    const nowIso = new Date().toISOString();
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    this.settings.deletedIds[`gtkt:${tombKey(target.id)}`] = `D|${nowIso}`;
    this._persistTombstonesSync();
    this.goldenTickets = this.goldenTickets.filter(t => t && String(t.id) !== String(ticketId));
    this.persist(true, `Delete Golden Ticket: ${target.ticketCode || target.recipientName}`, true);
    this.notify();
    return true;
  }

  saveGiftTemplate(tplData = {}) {
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!Array.isArray(this.settings.giftTemplates)) this.settings.giftTemplates = [];
    const nowIso = new Date().toISOString();
    const id = String(tplData.id || `gtpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const existingIdx = this.settings.giftTemplates.findIndex(t => t && String(t.id) === id);
    const next = {
      id,
      name: String(tplData.name || 'New NCU Gift').trim().slice(0, 120),
      category: String(tplData.category || 'Gift Voucher').trim().slice(0, 60),
      offerTitle: String(tplData.offerTitle || tplData.name || 'Special NCU Gift').trim().slice(0, 160),
      offerDiscount: String(tplData.offerDiscount || 'Special Gift / Offer').trim().slice(0, 80),
      validUntil: String(tplData.validUntil || '').trim(),
      linkedProductId: String(tplData.linkedProductId || '').trim(),
      message: String(tplData.message || '').trim().slice(0, 1200),
      templateUrl: String(tplData.templateUrl || '/assets/golden_ticket_2026.png').trim(),
      holders: tplData.holders && typeof tplData.holders === 'object' ? tplData.holders : null,
      showPopup: tplData.showPopup !== false,
      showInShop: tplData.showInShop !== false,
      createdAt: existingIdx >= 0 ? (this.settings.giftTemplates[existingIdx].createdAt || nowIso) : nowIso,
      updatedAt: nowIso
    };
    if (existingIdx >= 0) this.settings.giftTemplates[existingIdx] = next;
    else this.settings.giftTemplates.unshift(next);
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('SAVE_GIFT_TEMPLATE', `Saved gift template '${next.name}' (${next.category})`, 'Gifts & Tickets Studio');
    this.persist(true, `Save Gift Template: ${next.name}`, true);
    this._pushCriticalD1Batch?.({ settings: { settings: this.settings } });
    this.notify();
    return next;
  }

  deleteGiftTemplate(tplId) {
    if (!this.settings || !Array.isArray(this.settings.giftTemplates)) return false;
    const prev = this.settings.giftTemplates.length;
    this.settings.giftTemplates = this.settings.giftTemplates.filter(t => t && String(t.id) !== String(tplId));
    if (this.settings.giftTemplates.length === prev) return false;
    const nowIso = new Date().toISOString();
    this._markOwnTimestamp?.(nowIso);
    this.persist(true, `Delete Gift Template`, true);
    this._pushCriticalD1Batch?.({ settings: { settings: this.settings } });
    this.notify();
    return true;
  }

  saveCertificateTemplate(tplData = {}) {
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!Array.isArray(this.settings.certificateTemplates)) this.settings.certificateTemplates = [];
    const nowIso = new Date().toISOString();
    const id = String(tplData.id || `ctpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const existingIdx = this.settings.certificateTemplates.findIndex(t => t && String(t.id) === id);
    const next = {
      id,
      name: String(tplData.name || 'New Tournament Certificate').trim().slice(0, 120),
      category: String(tplData.category || 'Tournament').trim().slice(0, 60),
      tournamentId: String(tplData.tournamentId || '').trim(),
      tournamentName: String(tplData.tournamentName || '').trim().slice(0, 160),
      achievementTitle: String(tplData.achievementTitle || '').trim().slice(0, 160),
      achievementDate: String(tplData.achievementDate || '').trim().slice(0, 32),
      defaultVillage: String(tplData.defaultVillage || '').trim().slice(0, 80),
      templateUrl: String(tplData.templateUrl || '').trim(),
      holders: tplData.holders && typeof tplData.holders === 'object' ? tplData.holders : {},
      imageOverlays: Array.isArray(tplData.imageOverlays) ? tplData.imageOverlays.slice(0, 8) : [],
      createdAt: existingIdx >= 0 ? (this.settings.certificateTemplates[existingIdx].createdAt || nowIso) : nowIso,
      updatedAt: nowIso
    };
    if (existingIdx >= 0) this.settings.certificateTemplates[existingIdx] = next;
    else this.settings.certificateTemplates.unshift(next);
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('SAVE_CERTIFICATE_TEMPLATE', `Saved certificate template '${next.name}' (${next.category})`, 'Certificate Studio');
    this.persist(true, `Save Certificate Template: ${next.name}`, true);
    this._pushCriticalD1Batch?.({ settings: { settings: this.settings } });
    this.notify();
    return next;
  }

  deleteCertificateTemplate(tplId) {
    if (!this.settings || !Array.isArray(this.settings.certificateTemplates)) return false;
    const prev = this.settings.certificateTemplates.length;
    this.settings.certificateTemplates = this.settings.certificateTemplates.filter(t => t && String(t.id) !== String(tplId));
    if (this.settings.certificateTemplates.length === prev) return false;
    const nowIso = new Date().toISOString();
    this._markOwnTimestamp?.(nowIso);
    this.persist(true, `Delete Certificate Template`, true);
    this._pushCriticalD1Batch?.({ settings: { settings: this.settings } });
    this.notify();
    return true;
  }

  // --- NCU SENIOR PLAYERS & NCU TEACHERS (3-Way Connected with Coaches) ---
  saveEliteProfile(profileData = {}) {
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!Array.isArray(this.settings.eliteProfiles)) this.settings.eliteProfiles = [];
    const nowIso = new Date().toISOString();
    const id = String(profileData.id || `elite-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const idx = this.settings.eliteProfiles.findIndex(p => p && String(p.id) === id);
    const prev = idx >= 0 ? this.settings.eliteProfiles[idx] : {};
    const next = {
      ...prev,
      ...profileData,
      id,
      name: String(profileData.name ?? prev.name ?? 'NCU Member').trim().slice(0, 120),
      title: String(profileData.title ?? prev.title ?? '').trim().slice(0, 120),
      fideId: String(profileData.fideId ?? prev.fideId ?? '').trim().slice(0, 40),
      rating: Number(profileData.rating ?? prev.rating) > 0 ? Number(profileData.rating ?? prev.rating) : 0,
      email: String(profileData.email ?? prev.email ?? '').toLowerCase().trim(),
      phone: String(profileData.phone ?? prev.phone ?? '').trim(),
      school: String(profileData.school ?? prev.school ?? '').trim().slice(0, 120),
      subject: String(profileData.subject ?? prev.subject ?? '').trim().slice(0, 120),
      branchName: String(profileData.branchName ?? prev.branchName ?? 'Nintavur Chess Union').trim(),
      bio: String(profileData.bio ?? prev.bio ?? '').trim().slice(0, 1200),
      photoUrl: profileData.photoUrl !== undefined ? String(profileData.photoUrl || '') : (prev.photoUrl || ''),
      isSeniorPlayer: profileData.isSeniorPlayer !== undefined ? Boolean(profileData.isSeniorPlayer) : Boolean(prev.isSeniorPlayer),
      isNcuTeacher: profileData.isNcuTeacher !== undefined ? Boolean(profileData.isNcuTeacher) : Boolean(prev.isNcuTeacher),
      isCoach: profileData.isCoach !== undefined ? Boolean(profileData.isCoach) : Boolean(prev.isCoach),
      linkedCoachId: String(profileData.linkedCoachId ?? prev.linkedCoachId ?? '').trim(),
      chessExperience: Array.isArray(profileData.chessExperience) ? profileData.chessExperience : (Array.isArray(prev.chessExperience) ? prev.chessExperience : []),
      qualifications: Array.isArray(profileData.qualifications) ? profileData.qualifications : (Array.isArray(prev.qualifications) ? prev.qualifications : []),
      achievements: Array.isArray(profileData.achievements) ? profileData.achievements : (Array.isArray(prev.achievements) ? prev.achievements : []),
      createdAt: prev.createdAt || nowIso,
      updatedAt: nowIso
    };
    if (idx >= 0) this.settings.eliteProfiles[idx] = next;
    else this.settings.eliteProfiles.unshift(next);
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('SAVE_ELITE_PROFILE', `Saved profile '${next.name}' (${[next.isSeniorPlayer && 'Senior Player', next.isNcuTeacher && 'Teacher', next.isCoach && 'Coach'].filter(Boolean).join(', ')})`, 'Elite Profiles');
    this.persist(true, `Save Profile: ${next.name}`, true);
    this._pushCriticalD1Batch?.({ settings: { settings: this.settings } });
    this.notify();
    return next;
  }

  deleteEliteProfile(profileId) {
    if (!this.settings || !Array.isArray(this.settings.eliteProfiles)) return false;
    const prev = this.settings.eliteProfiles.length;
    this.settings.eliteProfiles = this.settings.eliteProfiles.filter(p => p && String(p.id) !== String(profileId));
    if (this.settings.eliteProfiles.length === prev) return false;
    const nowIso = new Date().toISOString();
    this._markOwnTimestamp?.(nowIso);
    this.persist(true, 'Delete Elite Profile', true);
    this._pushCriticalD1Batch?.({ settings: { settings: this.settings } });
    this.notify();
    return true;
  }

  toggleCoachEliteRole(coachId, roleKey, val) {
    if (!Array.isArray(this.coaches)) return null;
    const coach = this.coaches.find(c => c && String(c.id) === String(coachId));
    if (!coach) return null;
    const validKey = roleKey === 'isSeniorPlayer' || roleKey === 'isNcuTeacher' ? roleKey : '';
    if (!validKey) return null;
    const nextVal = typeof val === 'boolean' ? val : !Boolean(coach[validKey]);
    return this.saveCoach({ ...coach, id: coach.id, [validKey]: nextVal });
  }

  promoteStudentToCoach(studentId, opts = {}) {
    if (this.isViewer?.() || this.isStudent?.() || this.isCoach?.()) return null;
    const stuIdx = (this.customers || []).findIndex(s => s && String(s.id) === String(studentId));
    if (stuIdx < 0) return null;
    const stu = this.customers[stuIdx];
    const nowIso = new Date().toISOString();
    const post = String(opts.post || 'Junior Coach').trim() || 'Junior Coach';
    const targetBranchId = String(opts.branchId || stu.branchId || this.branches?.[0]?.id || '').trim();
    const brObj = (this.branches || []).find(b => b && String(b.id) === targetBranchId) || null;
    const existingCoachId = String(stu.promotedToCoachId || '').trim();
    const existingCoach = existingCoachId ? (this.coaches || []).find(c => c && String(c.id) === existingCoachId) : null;
    const hasExplicitRate = opts.dailyRateLkr !== undefined && opts.dailyRateLkr !== null && opts.dailyRateLkr !== '';
    const rateNum = hasExplicitRate ? Math.max(0, Number(opts.dailyRateLkr) || 0) : null;

    const savedCoach = this.saveCoach({
      ...(existingCoach || {}),
      id: existingCoach?.id || undefined,
      name: stu.name,
      photoUrl: stu.photoUrl || existingCoach?.photoUrl || '',
      email: stu.email || existingCoach?.email || '',
      phone: stu.phone || stu.parentPhone || existingCoach?.phone || '',
      whatsapp: stu.whatsappPhone || stu.phone || existingCoach?.whatsapp || '',
      fideId: stu.fideId || existingCoach?.fideId || '',
      rating: Number(stu.rating) || 1200,
      fideTitle: existingCoach?.fideTitle || 'None / Executive Official',
      post,
      branchId: brObj?.id || targetBranchId,
      branchName: brObj?.name || stu.branchName || '',
      baseSalary: rateNum !== null ? rateNum : (Number(existingCoach?.baseSalary) || 0),
      promotedFromStudentId: stu.id,
      isSeniorPlayer: opts.isSeniorPlayer !== undefined ? Boolean(opts.isSeniorPlayer) : Boolean(existingCoach?.isSeniorPlayer),
      isNcuTeacher: opts.isNcuTeacher !== undefined ? Boolean(opts.isNcuTeacher) : Boolean(existingCoach?.isNcuTeacher)
    });
    if (!savedCoach) return null;

    // Assign coach & individual daily rate onto the target branch
    if (brObj) {
      const nextCoachIds = Array.from(new Set([...(Array.isArray(brObj.coachIds) ? brObj.coachIds.map(String) : []), String(savedCoach.id)]));
      const nextRates = { ...(brObj.coachBranchRates && typeof brObj.coachBranchRates === 'object' ? brObj.coachBranchRates : {}) };
      if (rateNum !== null) {
        nextRates[String(savedCoach.id)] = rateNum;
      }
      this.saveBranch({
        ...brObj,
        coachIds: nextCoachIds,
        coachBranchRates: nextRates
      });
    }

    // Tag original student profile without touching their student history/payments
    const nextStu = {
      ...stu,
      promotedToCoachId: savedCoach.id,
      promotedCoachPost: post,
      promotedAt: stu.promotedAt || nowIso,
      updatedAt: nowIso
    };
    this.customers[stuIdx] = nextStu;
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('PROMOTE_STUDENT', `Promoted student '${stu.name}' to ${post}${rateNum !== null ? ` (Rs. ${rateNum}/day)` : ''}`, 'Students & Coaches');
    this.persist(true, `Promote Student: ${stu.name} -> ${post}`, true);
    this._pushCriticalD1Batch?.({ upserts: [{ collection: 'customers', id: nextStu.id, data: nextStu, updatedAt: nowIso }] });
    this.notify();
    return { student: nextStu, coach: savedCoach };
  }

  getActiveGoldenTicketsForUser() {
    const all = Array.isArray(this.goldenTickets) ? this.goldenTickets : [];
    const activeOnly = all.filter(t => t && t.active !== false);
    const sortNewest = (list) => [...list].sort((a, b) =>
      String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''))
    );

    // Determine effective viewer identity strictly (preview mode overrides real role)
    const previewMode = String(this.viewAsPreview?.mode || '').toLowerCase();
    const isStu = previewMode === 'student'
      ? true
      : (previewMode ? false : Boolean(this.isStudent?.()));
    const isCoa = previewMode === 'coach'
      ? true
      : (previewMode ? false : (!isStu && Boolean(this.isCoach?.() || this.isBranchAdmin?.())));
    const isSuperAdmin = !previewMode && !isStu && !isCoa && Boolean(this.isAdmin?.());

    // Only Super Admin (not previewing as a member) sees all active tickets for oversight
    if (isSuperAdmin) {
      return sortNewest(activeOnly);
    }

    // Unauthenticated guests / non-members ONLY see explicit public 'All' broadcasts — NEVER private tickets
    if (!isStu && !isCoa) {
      return sortNewest(activeOnly.filter(t =>
        t.recipientType === 'all' && (!t.audience || t.audience === 'All')
      ));
    }

    const actor = isStu ? this.getMyStudentProfile?.() : this.getMyCoachProfile?.();
    const actorId = String(actor?.id || '').trim();
    const actorEmail = String(actor?.email || this.currentUser?.email || '').toLowerCase().trim();
    const actorName = String(actor?.name || '').toLowerCase().trim();

    return sortNewest(activeOnly.filter(t => {
      if (t.recipientType === 'all') {
        const aud = t.audience || 'All';
        if (isStu && (aud === 'All' || aud === 'Students')) return true;
        if (isCoa && (aud === 'All' || aud === 'Coaches')) return true;
        return false;
      }
      const targetType = isStu ? 'student' : 'coach';
      if (t.recipientType !== targetType) return false;

      const tRecId = String(t.recipientId || '').trim();
      const tRecEmail = String(t.recipientEmail || '').toLowerCase().trim();
      const tRecName = String(t.recipientName || '').toLowerCase().trim();

      // Strict ID matching: when recipientId is recorded, ONLY that exact person can receive it
      if (tRecId) {
        return Boolean(actorId && tRecId === actorId);
      }
      // Legacy fallback only when no recipientId was stored
      if (tRecEmail) {
        return Boolean(actorEmail && tRecEmail === actorEmail);
      }
      if (tRecName) {
        return Boolean(actorName && tRecName === actorName);
      }
      return false;
    }));
  }

  // --- ATTENDANCE ENGINE (Branch Table & Date-Wise Participation + Student Attendance %) ---
  saveAttendanceSession(sessionInput) {
    if (!Array.isArray(this.attendanceSessions)) this.attendanceSessions = [];
    const nowIso = new Date().toISOString();
    const dateStr = sessionInput.date || nowIso.slice(0, 10);
    const branchId = sessionInput.branchId || (this.branches?.[0]?.id || '');
    const branchObj = (this.branches || []).find(b => b.id === branchId);
    const branchName = branchObj ? branchObj.name : (sessionInput.branchName || 'Main Branch');

    const scheduleId = sessionInput.scheduleId || '';
    const isSpecialClass = Boolean(sessionInput.isSpecialClass || sessionInput.classType === 'special');
    const existingIdx = this.attendanceSessions.findIndex(s => {
      if (scheduleId) return s.scheduleId === scheduleId;
      return s.date === dateStr && s.branchId === branchId && !s.isSpecialClass && !s.scheduleId;
    });
    const prevSession = existingIdx >= 0 ? this.attendanceSessions[existingIdx] : null;
    const records = isSpecialClass
      ? {}
      : { ...(prevSession?.records || {}) };
    if (isSpecialClass && prevSession?.records) {
      const eligSet = new Set((sessionInput.eligibleStudentIds || Object.keys(sessionInput.records || {})).map(String));
      Object.entries(prevSession.records).forEach(([k, v]) => {
        if (eligSet.has(String(k))) records[k] = v;
      });
    }
    Object.entries(sessionInput.records || {}).forEach(([sid, val]) => {
      if (val === 'Present' || val === 'Absent' || val === 'Late' || val === 'Excused') {
        records[sid] = val;
      }
    });
    const studentHours = {
      ...(prevSession?.studentHours || {}),
      ...(sessionInput.studentHours || {})
    };
    const isDailyBranch = branchObj?.paymentMode === 'daily';
    const resolvedDayFeeRate = sessionInput.dayFeeRate !== undefined
      ? Math.max(0, Number(sessionInput.dayFeeRate) || 0)
      : (prevSession?.dayFeeRate !== undefined
          ? Math.max(0, Number(prevSession.dayFeeRate) || 0)
          : Math.max(0, Number(branchObj?.defaultDayFeeLkr) || 0));
    const dailyPaymentStatus = {
      ...(prevSession?.dailyPaymentStatus && typeof prevSession.dailyPaymentStatus === 'object' ? prevSession.dailyPaymentStatus : {})
    };
    if (sessionInput.dailyPaymentStatus && typeof sessionInput.dailyPaymentStatus === 'object') {
      Object.entries(sessionInput.dailyPaymentStatus).forEach(([sid, entry]) => {
        if (entry && typeof entry === 'object') {
          dailyPaymentStatus[sid] = {
            ...(dailyPaymentStatus[sid] || {}),
            ...entry,
            amount: Math.max(0, Number(entry.amount ?? dailyPaymentStatus[sid]?.amount ?? resolvedDayFeeRate) || 0)
          };
        }
      });
    }
    if (isDailyBranch) {
      Object.entries(records).forEach(([sid, status]) => {
        if (status === 'Present' || status === 'Late') {
          const stuObj = (this.customers || []).find(c => c.id === sid);
          const isFree = isStudentFreeForBranch(stuObj, branchObj);
          const enrObj = stuObj && branchObj ? getStudentBranchEnrollment(stuObj, branchObj) : null;
          const stuRate = isFree
            ? 0
            : (sessionInput.forceDayFeeRate
                ? resolvedDayFeeRate
                : (enrObj && Number(enrObj.dailyFee) > 0
                    ? Math.max(0, Number(enrObj.dailyFee) || 0)
                    : (stuObj && (!branchObj || !stuObj.branchId || String(stuObj.branchId) === String(branchObj.id)) && Number(stuObj.dailyFee) > 0
                        ? Math.max(0, Number(stuObj.dailyFee) || 0)
                        : resolvedDayFeeRate)));
          if (!dailyPaymentStatus[sid]) {
            dailyPaymentStatus[sid] = {
              status: isFree ? 'Free' : 'Due',
              amount: stuRate
            };
          } else if (isFree) {
            dailyPaymentStatus[sid] = { ...dailyPaymentStatus[sid], status: 'Free', amount: 0 };
          } else if (sessionInput.forceDayFeeRate && (sessionInput.forceDayFeeIncludePaid || dailyPaymentStatus[sid].status !== 'Paid')) {
            dailyPaymentStatus[sid] = { ...dailyPaymentStatus[sid], amount: stuRate };
          }
        }
      });
    }
    const eligibleStudentIds = isSpecialClass
      ? Array.from(new Set([...(Array.isArray(sessionInput.eligibleStudentIds) ? sessionInput.eligibleStudentIds : []), ...Object.keys(records)]))
      : undefined;

    let presentCount = 0, absentCount = 0, lateCount = 0;
    Object.values(records).forEach(status => {
      if (status === 'Present') presentCount++;
      else if (status === 'Late') { presentCount++; lateCount++; }
      else if (status === 'Absent') absentCount++;
    });

    const sessionObj = {
      id: prevSession ? prevSession.id : (scheduleId ? `att-${scheduleId}` : `att-${dateStr}-${branchId}`),
      date: dateStr,
      branchId,
      branchName,
      scheduleId: scheduleId || undefined,
      isSpecialClass,
      classType: isSpecialClass ? 'special' : 'regular',
      ...(eligibleStudentIds ? { eligibleStudentIds } : {}),
      coachName: sessionInput.coachName || (branchObj?.headCoachName || 'Academy Coach'),
      topic: sessionInput.topic || prevSession?.topic || 'Classical Chess Strategy & Tactical Combinations',
      records,
      studentHours,
      ...(isDailyBranch || prevSession?.dayFeeRate !== undefined ? { dayFeeRate: resolvedDayFeeRate } : {}),
      ...(Object.keys(dailyPaymentStatus).length > 0 ? { dailyPaymentStatus } : {}),
      presentCount,
      absentCount,
      lateCount,
      totalStudents: Object.keys(records).length,
      updatedAt: nowIso
    };

    if (existingIdx >= 0) {
      this.attendanceSessions[existingIdx] = sessionObj;
    } else {
      this.attendanceSessions.unshift(sessionObj);
    }

    this.recalculateAllStudentAttendancePercentages();
    this.logAuditAction('MARK_ATTENDANCE', `Marked attendance for ${branchName} on ${dateStr} (${presentCount}/${sessionObj.totalStudents} Present)`, 'Attendance');
    this.persist(true, `Attendance ${branchName} ${dateStr}`, true);
    this.notify();
    return sessionObj;
  }

  setStudentBranchFeeStatus(studentId, branchId, nextFeeStatus = 'Due', opts = {}) {
    if (!studentId || !branchId) return null;
    if (this.isViewer?.() || this.isStudent?.() || this.isCoach?.()) return null;
    const stuIdx = (this.customers || []).findIndex(s => s && String(s.id) === String(studentId));
    if (stuIdx < 0) return null;
    const stu = this.customers[stuIdx];
    const brObj = (this.branches || []).find(b => b && String(b.id) === String(branchId));
    if (!brObj) return null;
    const nowIso = new Date().toISOString();
    const targetIdStr = String(branchId);
    const isHome = String(stu.branchId || '') === targetIdStr;
    const targetStatus = nextFeeStatus === 'Free' ? 'Free' : 'Due';

    const existingEnrolls = Array.isArray(stu.branchEnrollments)
      ? stu.branchEnrollments.map(e => (e ? { ...e } : e)).filter(Boolean)
      : [];
    let enrIdx = existingEnrolls.findIndex(e => String(e.branchId || '') === targetIdStr);
    if (enrIdx < 0) {
      existingEnrolls.push({
        branchId: targetIdStr,
        branchName: brObj.name,
        enrolledDate: stu.enrolledDate || nowIso.slice(0, 10),
        paymentMode: brObj.paymentMode === 'daily' ? 'daily' : 'monthly',
        monthlyFee: isHome ? Math.max(0, Number(stu.monthlyFee) || 0) : Math.max(0, Number(brObj.defaultStudentFeeLkr) || 0),
        dailyFee: isHome && Number(stu.dailyFee) > 0 ? Math.round(Number(stu.dailyFee)) : Math.max(0, Number(brObj.defaultDayFeeLkr) || 0),
        feeStatus: targetStatus,
        feePayments: isHome && Array.isArray(stu.feePayments) ? stu.feePayments : [],
        status: stu.status || 'Active',
        addedAt: nowIso
      });
    } else {
      existingEnrolls[enrIdx] = {
        ...existingEnrolls[enrIdx],
        feeStatus: targetStatus,
        ...(opts.dailyFee !== undefined ? { dailyFee: Math.max(0, Number(opts.dailyFee) || 0) } : {})
      };
    }

    const updatedStu = {
      ...stu,
      ...(isHome ? { feeStatus: targetStatus } : {}),
      branchEnrollments: existingEnrolls,
      updatedAt: nowIso
    };
    this.customers[stuIdx] = updatedStu;

    // Update this branch's attendanceSessions dailyPaymentStatus entries between Free <-> Due
    const updatedSessions = [];
    if (brObj.paymentMode === 'daily' && Array.isArray(this.attendanceSessions)) {
      const enrNow = existingEnrolls.find(e => String(e.branchId || '') === targetIdStr);
      const fallbackRate = Math.max(0, Number(opts.fallbackRate ?? enrNow?.dailyFee ?? brObj.defaultDayFeeLkr) || 0);
      this.attendanceSessions = this.attendanceSessions.map(ss => {
        if (!ss || String(ss.branchId || '') !== targetIdStr) return ss;
        const rec = ss.records?.[stu.id];
        if (rec !== 'Present' && rec !== 'Late') return ss;
        const prevMap = ss.dailyPaymentStatus && typeof ss.dailyPaymentStatus === 'object' ? ss.dailyPaymentStatus : {};
        const prevEntry = prevMap[stu.id];
        if (targetStatus === 'Free') {
          if (prevEntry?.status === 'Paid') return ss;
          if (prevEntry?.status === 'Free' && Number(prevEntry.amount) === 0) return ss;
          const updSs = { ...ss, dailyPaymentStatus: { ...prevMap, [stu.id]: { status: 'Free', amount: 0, method: '', paidAt: '' } }, updatedAt: nowIso };
          updatedSessions.push(updSs);
          return updSs;
        }
        // Switching Free -> Due: convert any Free/missing entries to Due using session rate or enrollment rate
        if (!prevEntry || prevEntry.status === 'Free') {
          const rate = Number(ss.dayFeeRate) > 0 ? Math.round(Number(ss.dayFeeRate)) : fallbackRate;
          const updSs = { ...ss, dailyPaymentStatus: { ...prevMap, [stu.id]: { status: 'Due', amount: rate, method: '', paidAt: '' } }, updatedAt: nowIso };
          updatedSessions.push(updSs);
          return updSs;
        }
        return ss;
      });
    }

    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('SET_BRANCH_FEE_STATUS', `Set ${stu.name} as ${targetStatus === 'Free' ? 'NCU CHILDS (Free)' : 'Paying (Due)'} in ${brObj.name} only`, 'Branches & Coaches');
    this.persist(true, `Branch Fee Status: ${stu.name} -> ${targetStatus} (${brObj.name})`, false);
    const cloudSyncPromise = this._pushCriticalD1Batch?.({
      upserts: [
        { collection: 'customers', id: String(updatedStu.id), data: updatedStu, updatedAt: nowIso },
        ...updatedSessions.map(ss => ({ collection: 'attendanceSessions', id: String(ss.id), data: ss, updatedAt: nowIso }))
      ]
    });
    this.notify();
    return { student: updatedStu, updatedSessions: updatedSessions.length, _cloudSyncPromise: cloudSyncPromise };
  }

  toggleStudentDailyPayment(sessionIdOrKey, studentId, nextStatus, amount, method = 'Cash') {
    if (!Array.isArray(this.attendanceSessions)) return null;
    const nowIso = new Date().toISOString();
    const idx = this.attendanceSessions.findIndex(s => s && s.id === sessionIdOrKey);
    if (idx < 0) return null;
    const sess = this.attendanceSessions[idx];
    const stuObj = (this.customers || []).find(c => c.id === studentId);
    const branchObj = (this.branches || []).find(b => b.id === sess.branchId);
    const isFree = isStudentFreeForBranch(stuObj, branchObj);
    const enrObj = stuObj && branchObj ? getStudentBranchEnrollment(stuObj, branchObj) : null;
    const baseRate = isFree
      ? 0
      : (amount !== undefined && amount !== null
          ? Math.max(0, Number(amount) || 0)
          : (sess.dailyPaymentStatus?.[studentId]?.amount !== undefined
              ? Math.max(0, Number(sess.dailyPaymentStatus[studentId].amount) || 0)
              : (enrObj && Number(enrObj.dailyFee) > 0
                  ? Math.max(0, Number(enrObj.dailyFee) || 0)
                  : (stuObj && (!branchObj || !stuObj.branchId || String(stuObj.branchId) === String(branchObj.id)) && Number(stuObj.dailyFee) > 0
                      ? Math.max(0, Number(stuObj.dailyFee) || 0)
                      : Math.max(0, Number(sess.dayFeeRate ?? branchObj?.defaultDayFeeLkr) || 0)))));
    const finalStatus = isFree ? 'Free' : (nextStatus === 'Paid' ? 'Paid' : 'Due');
    const updatedMap = {
      ...(sess.dailyPaymentStatus && typeof sess.dailyPaymentStatus === 'object' ? sess.dailyPaymentStatus : {}),
      [studentId]: {
        status: finalStatus,
        amount: baseRate,
        method: finalStatus === 'Paid' ? (method || 'Cash') : '',
        paidAt: finalStatus === 'Paid' ? nowIso : ''
      }
    };
    const updated = { ...sess, dailyPaymentStatus: updatedMap, updatedAt: nowIso };
    this.attendanceSessions[idx] = updated;
    this.logAuditAction(
      'DAY_PAYMENT_UPDATE',
      `${stuObj?.name || studentId} day payment marked ${finalStatus} (Rs. ${baseRate}) for ${sess.branchName} on ${sess.date}`,
      'Attendance'
    );
    this.persist(true, `Day Payment ${sess.branchName} ${sess.date}`, true);
    this.notify();
    return updated;
  }

  _isTargetCoachABranchAdmin(coachId, coachObj = null) {
    const cid = String(coachId || coachObj?.id || '').trim();
    const myOwnCoach = this.getMyCoachProfile?.();
    if (cid && myOwnCoach?.id && String(myOwnCoach.id) === cid) return true;
    if (cid && this.currentUser?.coachId && String(this.currentUser.coachId) === cid) return true;
    const cEmail = String(coachObj?.email || '').toLowerCase().trim();
    const myEmail = String(this.currentUser?.email || '').toLowerCase().trim();
    if (cEmail && myEmail && cEmail === myEmail) return true;
    const users = Array.isArray(this.users) ? this.users : [];
    return users.some(u => {
      if (!u) return false;
      const r = String(u.role || '').toLowerCase().trim();
      const isBrAdm = r === 'branch_admin' || (r !== 'admin' && Array.isArray(u.allowedBranchIds) && u.allowedBranchIds.length > 0);
      if (!isBrAdm) return false;
      if (cid && u.coachId && String(u.coachId) === cid) return true;
      if (cEmail && u.email && String(u.email).toLowerCase().trim() === cEmail) return true;
      return false;
    });
  }

  canMarkCoachAttendance() {
    if (this.isViewer?.() || this.isStudent?.() || this.isCoach?.() || this.isBranchAdmin?.()) return false;
    const email = String(this.currentUser?.email || '').toLowerCase().trim();
    const role = String(this.currentUser?.role || '').toLowerCase().trim();
    return role === 'admin' && email === 'hasenalbanna123@gmail.com';
  }

  saveCoachAttendance(entry = {}) {
    if (!this.canMarkCoachAttendance()) return null;
    if (!Array.isArray(this.coachAttendanceLogs)) this.coachAttendanceLogs = [];
    const nowIso = new Date().toISOString();
    const coachObj = (this.coaches || []).find(c => c.id === entry.coachId) || {};
    if (this.isBranchAdmin?.() && this._isTargetCoachABranchAdmin(entry.coachId, coachObj)) {
      return null;
    }
    const branchObj = (this.branches || []).find(b => b.id === (entry.branchId || coachObj.branchId)) || {};
    const id = entry.id || `catt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const dateStr = String(entry.date || nowIso.slice(0, 10)).slice(0, 10);
    const timeFrom = String(entry.timeFrom || '16:00').trim();
    const timeTo = String(entry.timeTo || '18:00').trim();
    const parseMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? (Number(m[1]) * 60 + Number(m[2])) : NaN; };
    const mA = parseMin(timeFrom), mB = parseMin(timeTo);
    const computedHours = (Number.isFinite(mA) && Number.isFinite(mB) && mB > mA) ? Math.round(((mB - mA) / 60) * 10) / 10 : 2;
    const teaches = String(entry.teaches || coachObj.specialization || 'Chess Coaching').trim();
    const status = String(entry.status || 'Present');
    const scheduleId = String(entry.scheduleId || '').trim();
    const coachId = entry.coachId || coachObj.id || '';
    const branchId = branchObj.id || entry.branchId || '';
    let existingIdx = entry.id ? this.coachAttendanceLogs.findIndex(x => x && x.id === id && (!dateStr || !x.date || String(x.date).slice(0, 10) === dateStr)) : -1;
    if (existingIdx < 0 && coachId) {
      existingIdx = this.coachAttendanceLogs.findIndex(x =>
        x && String(x.coachId) === String(coachId) &&
        String(x.date || '').slice(0, 10) === dateStr && (
          (scheduleId && String(x.scheduleId || '') === scheduleId) ||
          (!scheduleId && !x.scheduleId && (!branchId || !x.branchId || String(x.branchId) === String(branchId)))
        )
      );
    }
    const idConflict = this.coachAttendanceLogs.some(x => x && x.id === id);
    const finalId = existingIdx >= 0
      ? this.coachAttendanceLogs[existingIdx].id
      : (idConflict ? ('catt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)) : id);
    const resolvedDailyRate = getCoachDailyRateForBranch(branchObj, coachObj, dateStr.slice(0, 7));
    const finalDailyRate = (!this.isBranchAdmin?.() && Number(entry.dailyRateLkr) >= 0 && entry.dailyRateLkr !== undefined)
      ? Number(entry.dailyRateLkr)
      : resolvedDailyRate;
    const isPresent = status === 'Present';
    const isUnpaidPresent = status === 'Present (Unpaid)';
    const isHalfDay = status === 'Half Day';
    const halfHours = Math.round((computedHours / 2) * 10) / 10;
    const prevLog = existingIdx >= 0 ? this.coachAttendanceLogs[existingIdx] : null;
    const hasExplicitPenalty = entry.penaltyAmountLkr !== undefined && entry.penaltyAmountLkr !== null;
    const rawPenaltyAmt = hasExplicitPenalty
      ? Math.max(0, Number(entry.penaltyAmountLkr) || 0)
      : Math.max(0, Number(prevLog?.penaltyAmountLkr) || 0);
    const penaltyAmountLkr = (isPresent || isHalfDay) ? rawPenaltyAmt : 0;
    const penaltyReason = penaltyAmountLkr > 0
      ? String(entry.penaltyReason !== undefined ? entry.penaltyReason : (prevLog?.penaltyReason || '')).trim().slice(0, 300)
      : '';
    const grossEarnedLkr = isPresent ? finalDailyRate : (isHalfDay ? Math.round((finalDailyRate / 2) * 100) / 100 : 0);
    const earnedLkr = Math.max(0, Math.round((grossEarnedLkr - penaltyAmountLkr) * 100) / 100);
    const record = {
      id: finalId,
      scheduleId,
      coachId,
      coachName: entry.coachName || coachObj.name || 'Coach',
      post: entry.post || coachObj.post || 'FIDE Coach',
      branchId,
      branchName: branchObj.name || entry.branchName || coachObj.branchName || 'Nintavur Chess Union HQ',
      date: dateStr,
      timeFrom,
      timeTo,
      hours: (isPresent || isUnpaidPresent) ? (Number(entry.hours) > 0 ? Number(entry.hours) : computedHours) : (isHalfDay ? (Number(entry.hours) > 0 ? Number(entry.hours) : halfHours) : 0),
      teaches,
      status,
      dailyRateLkr: isUnpaidPresent ? 0 : finalDailyRate,
      earnedAmountLkr: earnedLkr,
      penaltyAmountLkr,
      penaltyReason,
      unpaidAttendance: isUnpaidPresent,
      notes: String(entry.notes || '').trim(),
      createdAt: prevLog ? (prevLog.createdAt || nowIso) : nowIso,
      updatedAt: nowIso
    };
    if (existingIdx >= 0) {
      this.coachAttendanceLogs[existingIdx] = record;
    } else {
      this.coachAttendanceLogs.unshift(record);
    }
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction('MARK_COACH_ATTENDANCE', `${record.coachName}: ${status} on ${dateStr} (${timeFrom}–${timeTo}) — ${teaches}`, 'Branches & Coaches');
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `Coach Attendance ${record.coachName} ${dateStr}`, false);
    record._cloudSyncPromise = this._pushCriticalD1Batch({
      upserts: [
        { collection: 'coachAttendanceLogs', id: String(record.id), data: record, updatedAt: nowIso },
        latestAudit ? { collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso } : null
      ]
    });
    this.notify();
    return record;
  }

  setCoachAttendancePenalty(logId, { penaltyAmountLkr = 0, penaltyReason = '' } = {}) {
    if (!Array.isArray(this.coachAttendanceLogs) || !logId) return null;
    if (!this.canMarkCoachAttendance()) return null;
    const idx = this.coachAttendanceLogs.findIndex(x => x && String(x.id) === String(logId));
    if (idx < 0) return null;
    const log = this.coachAttendanceLogs[idx];
    const coachObj = (this.coaches || []).find(c => c && String(c.id) === String(log.coachId || '')) || {};
    if (this.isBranchAdmin?.() && this._isTargetCoachABranchAdmin(log.coachId, coachObj)) {
      return null;
    }
    const brObj = (this.branches || []).find(b => b && String(b.id) === String(log.branchId || '')) || {};
    const ym = String(log.date || '').slice(0, 7);
    const hasRate = log.dailyRateLkr !== undefined && log.dailyRateLkr !== null && log.dailyRateLkr !== '' && Number.isFinite(Number(log.dailyRateLkr));
    const baseRate = hasRate ? Math.max(0, Number(log.dailyRateLkr)) : getCoachDailyRateForBranch(brObj, coachObj, ym);
    const isPresent = log.status === 'Present';
    const isHalfDay = log.status === 'Half Day';
    const grossEarned = isPresent ? baseRate : (isHalfDay ? Math.round((baseRate / 2) * 100) / 100 : 0);
    const cleanPenalty = (isPresent || isHalfDay) ? Math.max(0, Math.round((Number(penaltyAmountLkr) || 0) * 100) / 100) : 0;
    const cleanReason = cleanPenalty > 0 ? String(penaltyReason || '').trim().slice(0, 300) : '';
    const netEarned = Math.max(0, Math.round((grossEarned - cleanPenalty) * 100) / 100);
    const nowIso = new Date().toISOString();
    const updated = {
      ...log,
      dailyRateLkr: (isPresent || isHalfDay) ? baseRate : 0,
      penaltyAmountLkr: cleanPenalty,
      penaltyReason: cleanReason,
      earnedAmountLkr: netEarned,
      updatedAt: nowIso
    };
    this.coachAttendanceLogs[idx] = updated;
    this._markOwnTimestamp?.(nowIso);
    this.logAuditAction(
      'SET_COACH_PENALTY',
      cleanPenalty > 0
        ? `${updated.coachName}: Penalty −Rs. ${cleanPenalty.toLocaleString()} on ${updated.date} (${updated.branchName})${cleanReason ? ` — ${cleanReason}` : ''}`
        : `${updated.coachName}: Removed penalty on ${updated.date} (${updated.branchName})`,
      'Branches & Coaches'
    );
    const latestAudit = Array.isArray(this.auditLogs) && this.auditLogs[0]?.id ? this.auditLogs[0] : null;
    this.persist(true, `Coach Penalty ${updated.coachName} ${updated.date}`, false);
    updated._cloudSyncPromise = this._pushCriticalD1Batch({
      upserts: [
        { collection: 'coachAttendanceLogs', id: String(updated.id), data: updated, updatedAt: nowIso },
        latestAudit ? { collection: 'auditLogs', id: String(latestAudit.id), data: latestAudit, updatedAt: nowIso } : null
      ]
    });
    this.notify();
    return updated;
  }

  deleteCoachAttendance(logId) {
    if (!Array.isArray(this.coachAttendanceLogs)) return false;
    if (!this.canMarkCoachAttendance()) return false;
    const prev = this.coachAttendanceLogs.length;
    this.coachAttendanceLogs = this.coachAttendanceLogs.filter(x => x && x.id !== logId);
    if (this.coachAttendanceLogs.length === prev) return false;
    const nowIso = new Date().toISOString();
    if (!this.settings) this.settings = {};
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    this.settings.deletedIds[`catt:${tombKey(logId)}`] = `D|${nowIso}`;
    this._persistTombstonesSync();
    this._markOwnTimestamp?.(nowIso);
    this.persist(true, 'Delete Coach Attendance Log', true);
    this._pushCriticalD1Batch({
      deletes: [{ collection: 'coachAttendanceLogs', id: String(logId) }],
      settings: { settings: this.settings }
    });
    this.notify();
    return true;
  }

  saveClassSchedule(scheduleData) {
    if (!Array.isArray(this.classSchedules)) this.classSchedules = [];
    const nowIso = new Date().toISOString();
    const branch = (this.branches || []).find(b => b.id === scheduleData.branchId) || {};
    const coach = (this.coaches || []).find(c => c.id === scheduleData.coachId) || {};
    const id = scheduleData.id || `cls-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const clsBrName = String(branch.name || scheduleData.branchName || '').trim().toLowerCase();
    const clsBrId = branch.id || scheduleData.branchId || '';
    const isSpecialClass = Boolean(scheduleData.isSpecialClass || scheduleData.classType === 'special');
    const selectedIds = Array.isArray(scheduleData.studentIds) ? scheduleData.studentIds : [];
    const branchStuIds = isSpecialClass
      ? []
      : (this.customers || [])
          .filter(s => s && s.id && ((clsBrId && s.branchId === clsBrId) || (clsBrName && String(s.branchName || '').trim().toLowerCase() === clsBrName)))
          .map(s => s.id);
    const mergedStuIds = isSpecialClass
      ? Array.from(new Set(selectedIds))
      : Array.from(new Set([...branchStuIds, ...selectedIds]));
    const obj = {
      id,
      date: scheduleData.date || nowIso.slice(0, 10),
      startTime: scheduleData.startTime || '16:00',
      endTime: scheduleData.endTime || '17:30',
      branchId: clsBrId,
      branchName: branch.name || scheduleData.branchName || 'Academy Branch',
      groupName: scheduleData.groupName || 'Class Group',
      classType: isSpecialClass ? 'special' : 'regular',
      isSpecialClass,
      coachId: coach.id || scheduleData.coachId || '',
      coachName: coach.name || scheduleData.coachName || 'Assigned Coach',
      studentIds: mergedStuIds,
      notes: scheduleData.notes || '',
      updatedAt: nowIso
    };
    const idx = this.classSchedules.findIndex(c => c.id === id);
    if (idx >= 0) this.classSchedules[idx] = obj;
    else this.classSchedules.unshift(obj);
    if (this.settings?.deletedIds?.[`cls:${tombKey(id)}`]) {
      delete this.settings.deletedIds[`cls:${tombKey(id)}`];
      this._persistTombstonesSync();
    }
    this._markOwnTimestamp?.(nowIso);
    this.persist(true, `Class Schedule ${obj.groupName}`, true);
    this._pushCriticalD1Batch?.({
      upserts: [{ collection: 'classSchedules', id: String(obj.id), data: obj, updatedAt: nowIso }]
    });
    this.notify();
    return obj;
  }

  purgeOrphanedDeletedClassRecords(pushToCloud = true) {
    const tombs = this.settings?.deletedIds && typeof this.settings.deletedIds === 'object' ? this.settings.deletedIds : {};
    const deletedClsKeys = new Set();
    const deletedCattKeys = new Set();
    Object.entries(tombs).forEach(([k, v]) => {
      const parsed = parseTomb(v);
      if (!parsed || parsed.state !== 'D') return;
      if (k.startsWith('cls:')) deletedClsKeys.add(k.slice(4));
      else if (k.startsWith('catt:')) deletedCattKeys.add(k.slice(5));
    });
    if (deletedClsKeys.size === 0 && deletedCattKeys.size === 0) return { removedSessions: 0, removedCoachLogs: 0 };

    const nowIso = new Date().toISOString();
    const removedAttIds = [];
    if (Array.isArray(this.attendanceSessions)) {
      this.attendanceSessions = this.attendanceSessions.filter(s => {
        if (!s) return false;
        const schedMatch = s.scheduleId && deletedClsKeys.has(tombKey(s.scheduleId));
        const idMatch = s.id && String(s.id).startsWith('att-') && deletedClsKeys.has(tombKey(String(s.id).slice(4)));
        if (schedMatch || idMatch) {
          removedAttIds.push(String(s.id));
          return false;
        }
        return true;
      });
    }

    const removedCoachLogIds = [];
    if (Array.isArray(this.coachAttendanceLogs)) {
      this.coachAttendanceLogs = this.coachAttendanceLogs.filter(l => {
        if (!l) return false;
        const logDeleted = l.id && deletedCattKeys.has(tombKey(l.id));
        const schedDeleted = l.scheduleId && deletedClsKeys.has(tombKey(l.scheduleId));
        if (logDeleted || schedDeleted) {
          removedCoachLogIds.push(String(l.id));
          return false;
        }
        return true;
      });
    }

    if (removedAttIds.length === 0 && removedCoachLogIds.length === 0) {
      return { removedSessions: 0, removedCoachLogs: 0 };
    }

    removedAttIds.forEach(aid => { tombs[`att:${tombKey(aid)}`] = `D|${nowIso}`; });
    removedCoachLogIds.forEach(cid => { tombs[`catt:${tombKey(cid)}`] = `D|${nowIso}`; });
    this._persistTombstonesSync();
    this._markOwnTimestamp?.(nowIso);
    this.recalculateAllStudentAttendancePercentages();

    if (pushToCloud && !this.isViewer?.() && !this.isStudent?.() && !this.isCoach?.()) {
      const deletes = [
        ...removedAttIds.map(aid => ({ collection: 'attendanceSessions', id: aid })),
        ...removedCoachLogIds.map(cid => ({ collection: 'coachAttendanceLogs', id: cid }))
      ];
      this.persist(true, `Clean orphaned records from deleted classes`, true);
      this._pushCriticalD1Batch?.({ deletes, settings: { settings: this.settings } });
    }
    return { removedSessions: removedAttIds.length, removedCoachLogs: removedCoachLogIds.length };
  }

  deleteClassSchedule(id) {
    const curRole = String(this.currentUser?.role || '').toLowerCase().trim();
    const isSuper = Boolean(!this.isViewer?.() && !this.isStudent?.() && !this.isCoach?.() && !this.isBranchAdmin?.() && this.currentUser && (this.isSuperAdmin?.(this.currentUser.email) || ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(curRole)));
    if (!isSuper) return false;
    if (!Array.isArray(this.classSchedules)) return false;
    const targetCls = this.classSchedules.find(c => String(c.id) === String(id));
    if (!targetCls) return false;

    const targetIdStr = String(id);
    this.classSchedules = this.classSchedules.filter(c => String(c.id) !== targetIdStr);

    const nowIso = new Date().toISOString();
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    this.settings.deletedIds[`cls:${tombKey(targetIdStr)}`] = `D|${nowIso}`;

    // Cascade-delete linked student attendance sessions (including Day Payments)
    const removedAttIds = [];
    if (Array.isArray(this.attendanceSessions)) {
      this.attendanceSessions = this.attendanceSessions.filter(s => {
        if (!s) return false;
        const linked = String(s.scheduleId || '') === targetIdStr || String(s.id || '') === `att-${targetIdStr}`;
        if (linked) {
          if (s.id) {
            removedAttIds.push(String(s.id));
            this.settings.deletedIds[`att:${tombKey(s.id)}`] = `D|${nowIso}`;
          }
          return false;
        }
        return true;
      });
    }

    // Cascade-delete linked coach attendance logs (so coach attendance % & payroll salary drop immediately)
    const removedCoachLogIds = [];
    if (Array.isArray(this.coachAttendanceLogs)) {
      this.coachAttendanceLogs = this.coachAttendanceLogs.filter(l => {
        if (!l) return false;
        const linked = String(l.scheduleId || '') === targetIdStr;
        if (linked) {
          if (l.id) {
            removedCoachLogIds.push(String(l.id));
            this.settings.deletedIds[`catt:${tombKey(l.id)}`] = `D|${nowIso}`;
          }
          return false;
        }
        return true;
      });
    }

    this._persistTombstonesSync();
    this._markOwnTimestamp?.(nowIso);
    this.recalculateAllStudentAttendancePercentages();
    this.logAuditAction(
      'DELETE_CLASS_SCHEDULE',
      `Deleted class "${targetCls.groupName || targetIdStr}" (${targetCls.date || ''}) + ${removedAttIds.length} student session(s) + ${removedCoachLogIds.length} coach log(s)`,
      'Branches & Coaches'
    );
    this.persist(true, `Delete Class Schedule ${targetIdStr}`, true);
    const deletes = [
      { collection: 'classSchedules', id: targetIdStr },
      ...removedAttIds.map(aid => ({ collection: 'attendanceSessions', id: aid })),
      ...removedCoachLogIds.map(cid => ({ collection: 'coachAttendanceLogs', id: cid }))
    ];
    this._pushCriticalD1Batch?.({
      deletes,
      settings: { settings: this.settings }
    });
    this.notify();
    return {
      ok: true,
      removedSessions: removedAttIds.length,
      removedCoachLogs: removedCoachLogIds.length
    };
  }

  recalculateAllStudentAttendancePercentages() {
    const sessions = Array.isArray(this.attendanceSessions) ? this.attendanceSessions : [];
    const schedules = Array.isArray(this.classSchedules) ? this.classSchedules : [];
    const branches = Array.isArray(this.branches) ? this.branches : [];
    (this.customers || []).forEach(stu => {
      if (!stu || !stu.id) return;
      const metrics = getStudentMonthlyAttendanceData(stu, sessions, schedules, new Date(), branches);
      stu.classesAttended = metrics.present;
      stu.totalClassesHeld = metrics.total;
      stu.attendancePct = metrics.pct;
      stu.attendanceHistory = metrics.events.map(ev => ({
        date: ev.date,
        status: ev.status,
        topic: ev.topic || '',
        branchName: ev.branchName || '',
        isSpecialClass: ev.isSpecialClass
      }));
    });
  }

  // --- TOURNAMENT & ACHIEVEMENTS ENGINE (2-Way Sync to Student Profiles) ---
  saveTournament(trnInput) {
    if (!Array.isArray(this.tournaments)) this.tournaments = [];
    const nowIso = new Date().toISOString();
    const branchObj = (this.branches || []).find(b => b.id === trnInput.branchId || b.name === trnInput.branchName);
    const idx = this.tournaments.findIndex(t => t.id === trnInput.id);
    let saved = null;

    if (idx >= 0) {
      this.recordSnapshot('Update Tournament');
      saved = {
        ...this.tournaments[idx],
        ...trnInput,
        branchId: branchObj ? branchObj.id : (trnInput.branchId || this.tournaments[idx].branchId),
        branchName: branchObj ? branchObj.name : (trnInput.branchName || this.tournaments[idx].branchName),
        entryFee: Number(trnInput.entryFee) || 2000,
        totalRounds: Number(trnInput.totalRounds) || 7,
        updatedAt: nowIso
      };
      this.tournaments[idx] = saved;
    } else {
      this.recordSnapshot('Create Tournament');
      const nextNum = this.tournaments.length + 1;
      saved = {
        id: trnInput.id || ('trn-' + Date.now()),
        code: trnInput.code || `NCU-TRN-${new Date().getFullYear()}-${String(nextNum).padStart(2, '0')}`,
        name: String(trnInput.name || 'Nintavur Chess Union Championship').trim(),
        branchId: branchObj ? branchObj.id : (trnInput.branchId || (this.branches?.[0]?.id || '')),
        branchName: branchObj ? branchObj.name : (trnInput.branchName || 'All Academy Branches'),
        date: trnInput.date || nowIso.slice(0, 10),
        format: trnInput.format || 'Swiss System (7 Rounds)',
        timeControl: trnInput.timeControl || '15 mins + 10 sec increment (Rapid)',
        category: trnInput.category || 'All Categories (U8 / U10 / U12 / U15 / Open)',
        entryFee: Number(trnInput.entryFee) || 2000,
        totalRounds: Number(trnInput.totalRounds) || 7,
        currentRound: Number(trnInput.currentRound) || 1,
        chiefArbiter: trnInput.chiefArbiter || this.coaches?.[0]?.name || '',
        prizeFund: trnInput.prizeFund || 'Trophies, FIDE Medals & Official Certificates',
        status: trnInput.status || 'Active / Ongoing',
        participants: Array.isArray(trnInput.participants) ? trnInput.participants : [],
        pairings: Array.isArray(trnInput.pairings) ? trnInput.pairings : [],
        createdAt: nowIso,
        updatedAt: nowIso
      };
      this.tournaments.unshift(saved);
    }

    this.syncTournamentToStudents(saved.id);
    this.logAuditAction('SAVE_TOURNAMENT', `Saved Tournament '${saved.name}' (${saved.participants?.length || 0} players)`, 'Tournaments');
    this.persist(true, `Save Tournament ${saved.name}`, true);
    this.notify();
    return saved;
  }

  deleteTournament(tournamentId) {
    if (!Array.isArray(this.tournaments)) return false;
    const t = this.tournaments.find(x => x.id === tournamentId);
    if (!t) return false;
    this.recordSnapshot('Delete Tournament');
    this.tournaments = this.tournaments.filter(x => x.id !== tournamentId);
    this.syncAllTournamentsToStudents();
    this.persist(true, `Delete Tournament ${t.name}`, true);
    this.notify();
    return true;
  }

  enrollStudentInTournament(tournamentId, studentId, initialData = {}) {
    const trn = (this.tournaments || []).find(t => t.id === tournamentId);
    const stu = (this.customers || []).find(c => c.id === studentId);
    if (!trn || !stu) return false;
    if (!Array.isArray(trn.participants)) trn.participants = [];
    if (trn.participants.some(p => p.studentId === stu.id)) return true;

    trn.participants.push({
      studentId: stu.id,
      studentNo: stu.studentNo || 'NCU-STU',
      name: stu.name,
      fideId: stu.fideId || '',
      rating: Number(stu.rating) || 1200,
      branchName: stu.branchName || '',
      category: initialData.category || stu.ageCategory || 'Open',
      points: Number(initialData.points) || 0,
      wins: Number(initialData.wins) || 0,
      draws: Number(initialData.draws) || 0,
      losses: Number(initialData.losses) || 0,
      buchholz: Number(initialData.buchholz) || 0,
      rank: trn.participants.length + 1,
      achievement: initialData.achievement || '',
      ratingChange: initialData.ratingChange || '+0'
    });

    this.recalculateTournamentStandings(trn);
    this.syncTournamentToStudents(trn.id);
    this.persist(true, `Enroll ${stu.name} in ${trn.name}`, true);
    this.notify();
    return true;
  }

  updateTournamentParticipant(tournamentId, studentId, updates = {}) {
    const trn = (this.tournaments || []).find(t => t.id === tournamentId);
    if (!trn || !Array.isArray(trn.participants)) return false;
    const p = trn.participants.find(x => x.studentId === studentId);
    if (!p) return false;

    if (updates.points !== undefined) p.points = Number(updates.points);
    if (updates.wins !== undefined) p.wins = Number(updates.wins);
    if (updates.draws !== undefined) p.draws = Number(updates.draws);
    if (updates.losses !== undefined) p.losses = Number(updates.losses);
    if (updates.buchholz !== undefined) p.buchholz = Number(updates.buchholz);
    if (updates.achievement !== undefined) p.achievement = String(updates.achievement).trim();
    if (updates.ratingChange !== undefined) p.ratingChange = String(updates.ratingChange).trim();
    if (updates.category !== undefined) p.category = updates.category;

    this.recalculateTournamentStandings(trn);
    this.syncTournamentToStudents(trn.id);
    this.persist(true, `Update Tournament Score for ${p.name}`, true);
    this.notify();
    return true;
  }

  recalculateTournamentStandings(trn) {
    if (!trn || !Array.isArray(trn.participants)) return;
    trn.participants.sort((a, b) => {
      if ((b.points || 0) !== (a.points || 0)) return (b.points || 0) - (a.points || 0);
      if ((b.buchholz || 0) !== (a.buchholz || 0)) return (b.buchholz || 0) - (a.buchholz || 0);
      return (b.rating || 1200) - (a.rating || 1200);
    });
    trn.participants.forEach((p, idx) => {
      p.rank = idx + 1;
    });
    trn.updatedAt = new Date().toISOString();
  }

  syncTournamentToStudents(tournamentId = null) {
    this.syncAllTournamentsToStudents();
  }

  syncAllTournamentsToStudents() {
    const allTrns = Array.isArray(this.tournaments) ? this.tournaments : [];
    (this.customers || []).forEach(stu => {
      if (!stu || !stu.id) return;
      const played = [];
      let totalPts = 0;
      const achSet = new Set(Array.isArray(stu.achievements) ? stu.achievements : []);

      allTrns.forEach(trn => {
        const p = (trn.participants || []).find(x => x.studentId === stu.id || (stu.studentNo && x.studentNo === stu.studentNo));
        if (p) {
          const pts = Number(p.points) || 0;
          totalPts += pts;
          played.push({
            tournamentId: trn.id,
            tournamentName: trn.name,
            date: trn.date,
            category: p.category || trn.category || 'Open',
            points: pts,
            maxPoints: Number(trn.totalRounds) || 7,
            rank: p.rank || 1,
            achievement: p.achievement || 'Tournament Participant',
            ratingChange: p.ratingChange || '+0'
          });
          if (p.achievement && p.achievement.trim()) {
            achSet.add(`${p.achievement.trim()} — ${trn.name}`);
          }
        }
      });

      if (played.length > 0) {
        stu.tournamentsPlayed = played;
        stu.tournamentsPlayedCount = played.length;
        stu.tournamentPoints = totalPts;
        stu.achievements = Array.from(achSet);
      }
    });
  }

  // --- QUOTATIONS (ESTIMATES) WORKFLOW ---
  getNextQuotationNumber() {
    const currentYear = new Date().getFullYear();
    const prefix = this.settings.quotationPrefix && this.settings.quotationPrefix.startsWith(`QT-TS-${currentYear}-`)
      ? this.settings.quotationPrefix
      : `QT-TS-${currentYear}-`;
    let maxSeq = 0;
    (this.quotations || []).forEach(q => {
      if (q.quotationNumber) {
        if (q.quotationNumber.startsWith(prefix)) {
          const numPart = parseInt(q.quotationNumber.slice(prefix.length), 10);
          if (!isNaN(numPart) && numPart > maxSeq) {
            maxSeq = numPart;
          }
        } else if (q.quotationNumber.startsWith(`QT-${currentYear}-`)) {
          const numPart = parseInt(q.quotationNumber.slice(`QT-${currentYear}-`.length), 10);
          if (!isNaN(numPart) && numPart > maxSeq) {
            maxSeq = numPart;
          }
        } else if (q.quotationNumber.startsWith(`QT-${currentYear}/`)) {
          const numPart = parseInt(q.quotationNumber.slice(`QT-${currentYear}/`.length), 10);
          if (!isNaN(numPart) && numPart > maxSeq) {
            maxSeq = numPart;
          }
        }
      }
    });
    if (this.settings.lastQuotationYear !== currentYear) {
      this.settings.lastQuotationYear = currentYear;
      this.settings.nextQuotationSeq = 1;
    }
    const currentSeq = this.settings.nextQuotationSeq || 1;
    const nextSeq = Math.max(currentSeq, maxSeq + 1);
    const digits = Math.max(4, parseInt(this.settings.quotationDigits || this.settings.quotationPaddingDigits, 10) || 5);
    return `${prefix}${String(nextSeq).padStart(digits, '0')}`;
  }

  createQuotation(quoteInput) {
    this.recordSnapshot('Create Quotation');
    const autoNumber = this.getNextQuotationNumber();
    const quoteNumber = (quoteInput.quotationNumber && quoteInput.quotationNumber.trim()) 
      ? quoteInput.quotationNumber.trim() 
      : autoNumber;

    // Advance nextQuotationSeq based on the number used
    const currentYear = new Date().getFullYear();
    const prefix = `QT-TS-${currentYear}-`;
    const oldPrefix = `QT-${currentYear}-`;
    if (quoteNumber.startsWith(prefix)) {
      const numPart = parseInt(quoteNumber.slice(prefix.length), 10);
      if (!isNaN(numPart)) {
        this.settings.nextQuotationSeq = Math.max(this.settings.nextQuotationSeq || 1, numPart + 1);
      }
    } else if (quoteNumber.startsWith(oldPrefix)) {
      const numPart = parseInt(quoteNumber.slice(oldPrefix.length), 10);
      if (!isNaN(numPart)) {
        this.settings.nextQuotationSeq = Math.max(this.settings.nextQuotationSeq || 1, numPart + 1);
      }
    } else if (quoteNumber === autoNumber) {
      const autoSeq = parseInt(autoNumber.slice(prefix.length), 10);
      if (!isNaN(autoSeq)) {
        this.settings.nextQuotationSeq = Math.max(this.settings.nextQuotationSeq || 1, autoSeq + 1);
      }
    }

    // Format items without depleting stock
    const items = (quoteInput.items || []).map(it => {
      const uPrice = parseFloat(it.unitPrice) || 0;
      const dPrice = parseFloat(it.discountPrice !== undefined ? it.discountPrice : (it.discount || 0)) || 0;
      const qty = parseInt(it.quantity, 10) || 1;
      return {
        productId: it.productId || null,
        itemCode: it.itemCode || it.sku || '',
        name: it.name || 'Quoted Item',
        category: it.category || quoteInput.category || 'General',
        unitPrice: uPrice,
        discountPrice: dPrice,
        quantity: qty,
        subtotal: parseFloat((Math.max(0, uPrice - dPrice) * qty).toFixed(2)),
        warranty: it.warranty || 'Standard Warranty'
      };
    });

    const subtotal = items.reduce((sum, it) => sum + (it.unitPrice * it.quantity), 0);
    const lineDiscountTotal = items.reduce((sum, it) => sum + ((it.discountPrice || 0) * it.quantity), 0);
    const specialDiscount = parseFloat(quoteInput.discount || quoteInput.specialDiscount) || 0;
    const totalDiscount = lineDiscountTotal + specialDiscount;
    const serviceCharges = parseFloat(quoteInput.serviceCharges) || 0;
    const grandTotal = Math.max(0, subtotal - totalDiscount + serviceCharges);

    // Save customer if new
    let customerObj = {
      name: quoteInput.customer?.name || 'Prospective Client',
      phone: quoteInput.customer?.phone || '',
      address: quoteInput.customer?.address || '',
      ...(quoteInput.customer || {})
    };
    if (quoteInput.customer && quoteInput.customer.name) {
      const crmCust = this.findOrCreateCustomer(quoteInput.customer);
      if (crmCust) {
        customerObj = { ...crmCust, ...quoteInput.customer };
      }
    }

    const quoteId = 'quot-' + Date.now();
    const quoteDate = this.resolveDateTime(quoteInput.date, quoteId);
    const expiryDate = quoteInput.expiryDate || new Date(new Date(quoteDate).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const newQuotation = {
      id: quoteId,
      quotationNumber: quoteNumber,
      date: quoteDate,
      expiryDate: expiryDate,
      category: quoteInput.category || 'General',
      status: quoteInput.status || 'Pending', // Pending | Approved | Converted | Rejected
      customer: customerObj,
      items,
      subtotal: parseFloat(subtotal.toFixed(2)),
      discount: parseFloat(specialDiscount.toFixed(2)),
      totalDiscount: parseFloat(totalDiscount.toFixed(2)),
      serviceCharges: parseFloat(serviceCharges.toFixed(2)),
      grandTotal: parseFloat(grandTotal.toFixed(2)),
      notes: quoteInput.notes || '',
      terms: (quoteInput.terms !== undefined && quoteInput.terms !== null && String(quoteInput.terms).trim() !== '')
        ? String(quoteInput.terms).trim()
        : 'Price valid for 30 days. 50% advance on confirmation.',
      linkedInvoiceId: null,
      linkedInvoiceNumber: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.quotations.unshift(newQuotation);
    this.persist();
    return newQuotation;
  }

  updateQuotation(id, updates) {
    this.recordSnapshot('Update Quotation');
    const idx = this.quotations.findIndex(q => q.id === id);
    if (idx === -1) return null;
    const oldQuote = this.quotations[idx];

    let items = (updates.items || oldQuote.items || []).map(it => {
      const uPrice = parseFloat(it.unitPrice) || 0;
      const dPrice = parseFloat(it.discountPrice !== undefined ? it.discountPrice : (it.discount || 0)) || 0;
      const qty = parseInt(it.quantity, 10) || 1;
      return {
        productId: it.productId || null,
        itemCode: it.itemCode || it.sku || '',
        name: it.name || 'Quoted Item',
        category: it.category || updates.category || oldQuote.category || 'General',
        unitPrice: uPrice,
        discountPrice: dPrice,
        quantity: qty,
        subtotal: parseFloat((Math.max(0, uPrice - dPrice) * qty).toFixed(2)),
        warranty: it.warranty || 'Standard Warranty'
      };
    });

    const subtotal = items.reduce((sum, it) => sum + (it.unitPrice * it.quantity), 0);
    const lineDiscountTotal = items.reduce((sum, it) => sum + ((it.discountPrice || 0) * it.quantity), 0);
    const specialDiscount = parseFloat(updates.discount !== undefined ? updates.discount : (oldQuote.discount || 0)) || 0;
    const totalDiscount = lineDiscountTotal + specialDiscount;
    const serviceCharges = parseFloat(updates.serviceCharges !== undefined ? updates.serviceCharges : (oldQuote.serviceCharges || 0)) || 0;
    const grandTotal = Math.max(0, subtotal - totalDiscount + serviceCharges);

    // Save customer if updated
    let customerObj = {
      ...(oldQuote.customer || {}),
      ...(updates.customer || {})
    };
    if (updates.customer && updates.customer.name) {
      const crmCust = this.findOrCreateCustomer(updates.customer);
      if (crmCust) {
        customerObj = { ...crmCust, ...updates.customer };
      }
    }

    this.quotations[idx] = {
      ...oldQuote,
      ...updates,
      items,
      customer: customerObj,
      subtotal: parseFloat(Number(subtotal).toFixed(2)),
      discount: parseFloat(Number(specialDiscount).toFixed(2)),
      totalDiscount: parseFloat(Number(totalDiscount).toFixed(2)),
      serviceCharges: parseFloat(Number(serviceCharges).toFixed(2)),
      grandTotal: parseFloat(Number(grandTotal).toFixed(2)),
      updatedAt: new Date().toISOString()
    };

    // If quotation number was updated and there's a linked invoice, update it as well
    if (updates.quotationNumber && oldQuote.linkedInvoiceId) {
      const ord = (this.orders || []).find(o => o.id === oldQuote.linkedInvoiceId);
      if (ord) {
        ord.linkedQuotationNumber = updates.quotationNumber;
        if (ord.notes && ord.notes.includes(oldQuote.quotationNumber)) {
          ord.notes = ord.notes.replace(oldQuote.quotationNumber, updates.quotationNumber);
        }
      }
    }

    this.persist();
    return this.quotations[idx];
  }

  approveQuotation(id) {
    return this.updateQuotation(id, { status: 'Approved' });
  }

  convertQuotationToInvoice(quotationId, cashier = 'Admin', customInvoiceNumber = null, overrides = {}) {
    this.recordSnapshot('Convert Quotation to Invoice');
    const quote = this.quotations.find(q => q.id === quotationId);
    if (!quote) return null;

    // Use custom invoice number if provided (must never be a QT- quotation prefix), otherwise generate next official IN-TS-... invoice number
    const rawCandidate = (customInvoiceNumber && customInvoiceNumber.trim())
      ? customInvoiceNumber.trim()
      : ((overrides.invoiceNumber && String(overrides.invoiceNumber).trim()) || '');
    const targetInvoiceNumber = (!rawCandidate || /^QT-/i.test(rawCandidate) || rawCandidate === quote.quotationNumber)
      ? this.getNextInvoiceNumber()
      : rawCandidate;

    const itemsToConvert = (Array.isArray(overrides.items) && overrides.items.length > 0)
      ? overrides.items
      : quote.items;

    // Determine advance / paid amount
    let initialAdvancePayment = 0;
    if (overrides.advancePayment !== undefined) {
      initialAdvancePayment = parseFloat(overrides.advancePayment) || 0;
    } else if (overrides.paymentStatus === 'Paid') {
      initialAdvancePayment = overrides.grandTotal || quote.grandTotal || 0;
    }

    // Create official order (deferPersist: true so order + quotation status save in a single atomic write)
    const newOrder = this.createOrder({
      invoiceNumber: targetInvoiceNumber,
      date: overrides.date || quote.date || new Date().toISOString(),
      customer: overrides.customer || quote.customer,
      cartItems: itemsToConvert.map(it => ({
        productId: it.productId,
        name: it.name,
        sku: it.itemCode || it.sku,
        itemCode: it.itemCode || it.sku,
        unitPrice: Number(it.unitPrice) || 0,
        discountPrice: Number(it.discountPrice) || 0,
        quantity: Number(it.quantity) || 1,
        warranty: it.warranty || '1 Year Warranty',
        category: it.category
      })),
      discount: overrides.discount !== undefined ? Number(overrides.discount) : (quote.discount || 0),
      serviceCharges: overrides.serviceCharges !== undefined ? Number(overrides.serviceCharges) : 0,
      advancePayment: initialAdvancePayment,
      paymentMethod: overrides.paymentMethod || 'Bank Transfer',
      cashier: overrides.cashier || cashier,
      category: overrides.category || quote.category,
      linkedQuotationId: quote.id,
      linkedQuotationNumber: quote.quotationNumber,
      notes: overrides.notes !== undefined ? overrides.notes : `Converted from Quotation ${quote.quotationNumber}. ${quote.notes || ''}`
    }, { deferPersist: true, skipSnapshot: true });

    const nowIso = new Date().toISOString();
    if (overrides.paymentStatus === 'Paid' && newOrder) {
      newOrder.paymentStatus = 'Paid';
      newOrder.advancePayment = newOrder.grandTotal;
      newOrder.balancePayment = 0;
      newOrder.paidAmount = newOrder.grandTotal;
      newOrder.updatedAt = nowIso;
    }

    // Mark quotation as Converted with updatedAt timestamp so cloud merge always preserves it
    const qIdx = this.quotations.findIndex(q => q.id === quotationId);
    if (qIdx !== -1) {
      this.quotations[qIdx] = {
        ...this.quotations[qIdx],
        status: 'Converted',
        linkedInvoiceId: newOrder.id,
        linkedInvoiceNumber: newOrder.invoiceNumber,
        convertedAt: nowIso,
        updatedAt: nowIso
      };
    } else {
      quote.status = 'Converted';
      quote.linkedInvoiceId = newOrder.id;
      quote.linkedInvoiceNumber = newOrder.invoiceNumber;
      quote.convertedAt = nowIso;
      quote.updatedAt = nowIso;
    }

    const updatedQuote = qIdx !== -1 ? this.quotations[qIdx] : quote;
    this._broadcastFastOp({ kind: 'upsert', orderUpsert: newOrder, quoteUpsert: updatedQuote });
    this.persist(true, `Converted Quotation ${quote.quotationNumber} to Invoice ${newOrder.invoiceNumber}`, true);
    return newOrder;
  }

  deleteQuotation(id, reason = 'Deleted Quotation') {
    this.recordSnapshot('Delete Quotation');
    const quote = this.quotations.find(q => q.id === id);
    if (!quote) return false;

    const nowIso = new Date().toISOString();
    this.quotations = this.quotations.filter(q => q.id !== id);
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    if (!this.settings.deletedIds) this.settings.deletedIds = {};
    const tombsPatch = { [`quo:${tombKey(id)}`]: `D|${nowIso}` };
    this.settings.deletedIds[`quo:${tombKey(id)}`] = `D|${nowIso}`;
    this.settings.updatedAt = nowIso;
    this._persistTombstonesSync();

    const binEntry = {
      id: 'bin-' + Date.now(),
      type: 'quotation',
      title: `Quotation #${quote.quotationNumber || 'N/A'}`,
      meta: `${quote.customer ? quote.customer.name : 'Customer'} • Total: Rs. ${(quote.grandTotal || 0).toLocaleString()} • ${quote.items ? quote.items.length : 0} items`,
      data: quote,
      deletedAt: nowIso,
      updatedAt: nowIso,
      deletedBy: 'Admin',
      reason
    };
    this.recycleBin.unshift(binEntry);
    this.logAuditAction('DELETE_QUOTATION', `Deleted Quotation #${quote.quotationNumber || 'N/A'}`, 'Quotations');
    this._broadcastFastOp({ kind: 'delete', prefix: 'quo', id, tombsPatch, binEntry });
    this.persist(false, 'Delete Quotation', true);
    return true;
  }

  // --- CATEGORIES & SUBCATEGORIES MANAGEMENT ---
  addCategory(categoryData) {
    this.recordSnapshot('Add Category');
    const newCat = {
      id: 'cat-' + Date.now(),
      name: categoryData.name,
      codePrefix: (categoryData.codePrefix || categoryData.name.slice(0, 3)).toUpperCase(),
      description: categoryData.description || '',
      subcategories: categoryData.subcategories || [],
      invoiceTemplate: categoryData.invoiceTemplate || 'default_standard',
      warrantyTerms: categoryData.warrantyTerms || 'Standard Company Warranty.'
    };
    this.categories.push(newCat);
    this.persist(false);
    return newCat;
  }

  updateCategory(id, updates) {
    this.recordSnapshot('Update Category');
    const idx = this.categories.findIndex(c => c.id === id);
    if (idx === -1) return null;
    this.categories[idx] = { ...this.categories[idx], ...updates };
    this.persist(false, 'Update Category', true);
    return this.categories[idx];
  }

  deleteCategory(id) {
    this.recordSnapshot('Delete Category');
    this.categories = this.categories.filter(c => c.id !== id);
    this.persist(false);
    return true;
  }

  addSubcategory(categoryId, subcategoryName) {
    const cat = this.categories.find(c => c.id === categoryId);
    if (cat && subcategoryName) {
      if (!cat.subcategories) cat.subcategories = [];
      if (!cat.subcategories.includes(subcategoryName)) {
        cat.subcategories.push(subcategoryName);
        this.persist(false);
      }
    }
  }

  setSubcategoryTemplate(categoryId, subcategoryName, templateId) {
    const cat = this.categories.find(c => c.id === categoryId);
    if (cat && subcategoryName) {
      if (!cat.subcategoryTemplates) cat.subcategoryTemplates = {};
      if (templateId) {
        cat.subcategoryTemplates[subcategoryName] = templateId;
      } else {
        delete cat.subcategoryTemplates[subcategoryName];
      }
      this.persist(false, 'Update Subcategory Template', true);
      if (this.syncCloud) this.syncCloud().catch(() => {});
      return true;
    }
    return false;
  }

  // --- UNIQUE ITEM CODE (SKU/BARCODE) ENGINE ---
  generateItemCode(categoryName = '') {
    let prefix = 'IT';
    if (categoryName) {
      const match = this.categories.find(c => 
        c.name.toLowerCase().includes(categoryName.toLowerCase()) ||
        categoryName.toLowerCase().includes(c.name.toLowerCase())
      );
      if (match && match.codePrefix) {
        prefix = match.codePrefix;
      } else {
        prefix = categoryName.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, '');
      }
    }

    // Count existing products with this prefix to get sequential number
    const existing = this.products.filter(p => p.sku && p.sku.toUpperCase().includes(prefix));
    const nextSeq = String(existing.length + 1).padStart(4, '0');
    return `TTS-${prefix}-${nextSeq}`;
  }

  isItemCodeUnique(code, excludeProductId = null) {
    if (!code) return false;
    const clean = code.trim().toLowerCase();
    return !this.products.some(p => p.sku && p.sku.trim().toLowerCase() === clean && p.id !== excludeProductId);
  }

  refundOrder(orderId) {
    const order = this.orders.find(o => o.id === orderId);
    if (!order || order.paymentStatus === 'Refunded') return false;

    const nowIso = new Date().toISOString();
    const stockPatches = [];
    for (const item of order.items) {
      const product = this.products.find(p => p.id === item.productId);
      if (product) {
        product.stock += item.quantity;
        product.updatedAt = nowIso;
        stockPatches.push({ id: product.id, stock: product.stock, updatedAt: nowIso });
      }
    }

    order.paymentStatus = 'Refunded';
    order.updatedAt = nowIso;
    this._broadcastFastOp({ kind: 'upsert', orderUpsert: order, stockPatches });
    this.persist(false, 'Refund Order', true);
    return true;
  }

  updateSettings(newSettings) {
    const nowIso = new Date().toISOString();
    const cleanSettings = { ...newSettings };
    if (!cleanSettings.updatedAt) cleanSettings.updatedAt = nowIso;

    // Dual-write standard and alias keys so every subsystem receives updates
    if (cleanSettings.address !== undefined) cleanSettings.companyAddress = cleanSettings.address;
    if (cleanSettings.companyAddress !== undefined && cleanSettings.address === undefined) cleanSettings.address = cleanSettings.companyAddress;
    if (cleanSettings.phone !== undefined) cleanSettings.companyPhone = cleanSettings.phone;
    if (cleanSettings.companyPhone !== undefined && cleanSettings.phone === undefined) cleanSettings.phone = cleanSettings.companyPhone;
    if (cleanSettings.email !== undefined) cleanSettings.companyEmail = cleanSettings.email;
    if (cleanSettings.companyEmail !== undefined && cleanSettings.email === undefined) cleanSettings.email = cleanSettings.companyEmail;
    if (cleanSettings.branches !== undefined) cleanSettings.companyBranches = cleanSettings.branches;
    if (cleanSettings.companyBranches !== undefined && cleanSettings.branches === undefined) cleanSettings.branches = cleanSettings.companyBranches;
    if (cleanSettings.regNo !== undefined) cleanSettings.companyRegNumber = cleanSettings.regNo;
    if (cleanSettings.companyRegNumber !== undefined && cleanSettings.regNo === undefined) cleanSettings.regNo = cleanSettings.companyRegNumber;
    if (cleanSettings.companyName !== undefined) cleanSettings.compName = cleanSettings.companyName;
    if (cleanSettings.compName !== undefined && cleanSettings.companyName === undefined) cleanSettings.companyName = cleanSettings.compName;
    if (cleanSettings.tagline !== undefined) cleanSettings.companyTagline = cleanSettings.tagline;
    if (cleanSettings.companyTagline !== undefined && cleanSettings.tagline === undefined) cleanSettings.tagline = cleanSettings.companyTagline;

    this.settings = { ...this.settings, ...cleanSettings };

    if (Array.isArray(newSettings.termsList)) {
      if (this.settings.invoiceCustomizer) {
        this.settings.invoiceCustomizer.termsList = [...newSettings.termsList];
        this.settings.invoiceCustomizer.customTermsList = [...newSettings.termsList];
        delete this.settings.invoiceCustomizer.termsCustomHtml;
        if (this.settings.invoiceCustomizer.categoryTemplates) {
          Object.keys(this.settings.invoiceCustomizer.categoryTemplates).forEach(catKey => {
            if (this.settings.invoiceCustomizer.categoryTemplates[catKey]) {
              this.settings.invoiceCustomizer.categoryTemplates[catKey].terms = [...newSettings.termsList];
            }
          });
        }
      }
      if (Array.isArray(this.settings.customTemplates)) {
        this.settings.customTemplates.forEach(t => {
          if (t.config) {
            t.config.termsList = [...newSettings.termsList];
            t.config.customTermsList = [...newSettings.termsList];
            delete t.config.termsCustomHtml;
          }
        });
      }
    }

    this.persist(false, 'Update Settings', true);
  }

  updateInvoiceCustomizer(customizerConfig) {
    this.settings.invoiceCustomizer = {
      ...(this.settings.invoiceCustomizer || {}),
      ...customizerConfig
    };
    if (Array.isArray(this.settings.termsList) && this.settings.termsList.length > 0 && !customizerConfig.customTermsList) {
      this.settings.invoiceCustomizer.termsList = [...this.settings.termsList];
      this.settings.invoiceCustomizer.customTermsList = [...this.settings.termsList];
    }
    // Strip transient UI-only / non-serializable fields that should never be persisted
    const transientKeys = ['selectedIds', 'selectedTextKey', 'selectedElementId', 'selectedAssetKey'];
    transientKeys.forEach(k => delete this.settings.invoiceCustomizer[k]);
    this.persist(false, 'Update Invoice Customizer', true);
  }

  updateCategoryTemplate(catId, templateData) {
    if (!this.settings.invoiceCustomizer) this.settings.invoiceCustomizer = {};
    if (!this.settings.invoiceCustomizer.categoryTemplates) this.settings.invoiceCustomizer.categoryTemplates = {};
    this.settings.invoiceCustomizer.categoryTemplates[catId] = {
      ...(this.settings.invoiceCustomizer.categoryTemplates[catId] || {}),
      ...templateData
    };
    this.persist();
    return this.settings.invoiceCustomizer.categoryTemplates[catId];
  }

  syncBetaTemplatesToCustomTemplates(shouldPersist = false) {
    if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
    const officialTemplate = {
      id: 'tpl-official-authentic-a4',
      name: 'Official Authentic A4 Print',
      category: 'Official Print',
      badgeColor: '#c8161d',
      tableHeaderBg: '#000000',
      description: 'Official A4 print-ready document layout with live company, bank, and billing data',
      isSystem: false,
      isBeta: true,
      isOfficial: true,
      config: {
        paperSize: 'a4_portrait',
        fontFamily: 'Cambria, Georgia, serif',
        baseFontSize: '11px',
        titleFontSize: '36px',
        tableHeaderBg: '#000000',
        headerColor: '#1d2fb5',
        accentColor: '#c8161d',
        badgeColor: '#c8161d'
      }
    };
    this.settings.customTemplates = [officialTemplate];
    if (shouldPersist) {
      this.persist(true, 'Sync Official Invoice Template', true);
    }
  }

  // --- INVOICE TEMPLATE MANAGEMENT (SINGLE OFFICIAL TEMPLATE) ---
  getAllInvoiceTemplates() {
    this.syncBetaTemplatesToCustomTemplates();
    return [...(this.settings.customTemplates || [])];
  }

  getAllowedInvoiceTemplates() {
    return this.getAllInvoiceTemplates();
  }

  getAllowedQuotationTemplates() {
    return this.getAllInvoiceTemplates();
  }

  saveCustomTemplate(name, config, description = '') {
    this.recordSnapshot('Save custom invoice template');
    if (!this.settings.customTemplates) this.settings.customTemplates = [];

    const newTemplate = {
      id: `custom_tpl_${Date.now()}`,
      name: name.trim() || `Custom Template ${new Date().toLocaleDateString()}`,
      description: description || 'Custom Canva Invoice Design template',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      badgeColor: config.badgeColor || '#2563eb',
      tableHeaderBg: config.tableHeaderBg || '#1e293b',
      config: JSON.parse(JSON.stringify(config))
    };

    this.settings.customTemplates.unshift(newTemplate);
    this.persist(false, 'Save custom template', true);
    return newTemplate;
  }

  updateCustomTemplate(id, updates) {
    this.recordSnapshot('Update invoice template');
    if (!this.settings.customTemplates) this.settings.customTemplates = [];

    const idx = this.settings.customTemplates.findIndex(t => t.id === id);
    if (idx === -1) return null;

    this.settings.customTemplates[idx] = {
      ...this.settings.customTemplates[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    if (updates.config) {
      if (updates.config.badgeColor) this.settings.customTemplates[idx].badgeColor = updates.config.badgeColor;
      if (updates.config.tableHeaderBg) this.settings.customTemplates[idx].tableHeaderBg = updates.config.tableHeaderBg;
    }
    this.persist(false, 'Update invoice template', true);
    return this.settings.customTemplates[idx];
  }

  duplicateCustomTemplate(id, newName = null) {
    this.recordSnapshot('Duplicate invoice template');
    const all = this.getAllInvoiceTemplates();
    const source = all.find(t => t.id === id);
    if (!source) return null;

    if (!this.settings.customTemplates) this.settings.customTemplates = [];

    const clonedConfig = JSON.parse(JSON.stringify(source.config || this.settings.invoiceCustomizer || {}));
    const cloneName = (newName || `${source.name} (Copy)`).trim();

    const newTemplate = {
      id: `custom_tpl_${Date.now()}`,
      name: cloneName,
      description: `Cloned from ${source.name}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      badgeColor: source.badgeColor || '#2563eb',
      tableHeaderBg: source.tableHeaderBg || '#1e293b',
      config: clonedConfig
    };

    this.settings.customTemplates.unshift(newTemplate);
    this.persist(false);
    return newTemplate;
  }

  deleteCustomTemplate(id) {
    this.recordSnapshot('Delete invoice template');
    const all = this.getAllInvoiceTemplates ? this.getAllInvoiceTemplates() : [];
    const item = all.find(t => t && (t.id === id || t.name === id || t.betaTemplateName === id)) ||
                 (this.settings.customTemplates || []).find(t => t && (t.id === id || t.name === id));
    
    const tplName = item?.name || item?.betaTemplateName || id;
    
    // Protect base official template
    const lower = String(tplName).toLowerCase();
    if (lower === 'official authentic a4 print' || lower === 'official a4 print' || lower === 'official a4 print (authentic)') {
      return false;
    }

    // Clean from betaInvoiceTemplates
    if (this.settings?.betaInvoiceTemplates) {
      delete this.settings.betaInvoiceTemplates[tplName];
      delete this.settings.betaInvoiceTemplates[tplName.replace(/[.#$\[\]\/]/g, '_')];
    }
    try {
      const localCustom = JSON.parse(localStorage.getItem('inv-custom-templates') || '{}');
      delete localCustom[tplName];
      delete localCustom[tplName.replace(/[.#$\[\]\/]/g, '_')];
      localStorage.setItem('inv-custom-templates', JSON.stringify(localCustom));
    } catch (_) {}

    // Tombstone so it won't resurrect
    this.markTemplateDeleted(tplName);
    this.markTemplateDeleted(`sys:${tplName}`);

    // Push to recycleBin
    if (!Array.isArray(this.recycleBin)) this.recycleBin = [];
    const elements = item?.elements || item?.config?.canvasElements || [];
    this.recycleBin.unshift({
      id: 'bin-tpl-' + Date.now(),
      type: 'beta_invoice_template',
      title: tplName,
      meta: `Beta Invoice Template • ${Array.isArray(elements) ? elements.length : 0} elements`,
      data: { name: tplName, elements: elements },
      deletedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deletedBy: 'Admin',
      reason: 'Deleted from Template Manager'
    });

    if (Array.isArray(this.settings.customTemplates)) {
      this.settings.customTemplates = this.settings.customTemplates.filter(t => {
        if (!t) return false;
        return t.id !== id && t.name !== tplName && t.name !== id;
      });
    }

    this.persist(false, 'Delete custom template', true);
    return true;
  }

  getTemplateConfig(templateId) {
    const all = this.getAllInvoiceTemplates();
    const found = all.find(t => t.id === templateId) || all[0];
    return found ? (found.config || {}) : {};
  }

  resolveOrderTemplate(order) {
    const allTemplates = this.getAllInvoiceTemplates ? this.getAllInvoiceTemplates() : [];

    const normalizeTplId = (id) => {
      if (!id) return null;
      if (id === 'default_standard') return 'tpl-sys-classic-navy';
      if (id === 'cctv_security') return 'tpl-sys-cctv-dark';
      if (id === 'laptop_computer') return 'tpl-sys-laptop-indigo';
      if (id === 'office_machine') return 'tpl-sys-emerald-corp';
      if (id === 'tpl-tech-tribe-official-final') return 'tpl-official-authentic-a4';
      return id;
    };

    const isMatch = (targetId, t) => {
      if (!targetId || !t) return false;
      const norm = normalizeTplId(targetId);
      if (t.id === norm || t.id === targetId || t.name === targetId) return true;
      if ((norm === 'tpl-official-authentic-a4' || targetId === 'Official Authentic A4 Print' || targetId === 'tpl-tech-tribe-official-final') && 
          (t.id === 'tpl-official-authentic-a4' || t.id === 'tpl-tech-tribe-official-final' || t.name === 'Official Authentic A4 Print' || t.name === 'TECH TRIBE OFFICIAL (Final)')) {
        return true;
      }
      const stripPrefix = (str) => String(str || '').toLowerCase()
        .replace(/^tpl-beta-/, '')
        .replace(/^tpl-sys-/, '')
        .replace(/^tpl-/, '')
        .replace(/^beta_/, '')
        .replace(/[^a-z0-9]/g, '');
      const cleanSel = stripPrefix(targetId);
      const cleanId = stripPrefix(t.id);
      const cleanName = stripPrefix(t.name);
      if (cleanSel && (cleanSel === cleanId || cleanSel === cleanName)) {
        return true;
      }
      return false;
    };

    // Find default template (prioritizing configured defaultInvoiceTemplate or invoiceTemplate from Settings)
    const configuredDefaultTplId = (this.settings?.defaultInvoiceTemplate !== undefined && this.settings?.defaultInvoiceTemplate !== null)
      ? this.settings.defaultInvoiceTemplate
      : this.settings?.invoiceTemplate;
    let defaultTemplate = null;
    if (configuredDefaultTplId) {
      defaultTemplate = allTemplates.find(t => isMatch(configuredDefaultTplId, t));
    }
    if (!defaultTemplate) {
      const allowed = this.getAllowedInvoiceTemplates ? this.getAllowedInvoiceTemplates() : [];
      if (allowed && allowed.length > 0) {
        defaultTemplate = allowed[0];
      }
    }
    if (!defaultTemplate) {
      defaultTemplate = allTemplates.find(t => 
        t && (
          t.name === 'TECH TRIBE OFFICIAL (Final)' ||
          t.id === 'tpl-tech-tribe-official-final' ||
          t.id === 'tpl-official-authentic-a4' ||
          t.name === 'Official Authentic A4 Print' ||
          t.isOfficial
        )
      ) || allTemplates[0] || null;
    }

    if (!order) return defaultTemplate;

    // 1. Direct template match on order (if order has an explicit template setting and it's not default/inherit)
    if (order.invoiceTemplate && order.invoiceTemplate !== 'default' && order.invoiceTemplate !== 'inherit') {
      const match = allTemplates.find(t => isMatch(order.invoiceTemplate, t));
      if (match) return match;
    }

    // 2. Resolve via subcategory / category preference from Settings (Live Subcategory & Category Assignment)
    let catIdentifier = order.category || '';
    let subIdentifier = order.subcategory || '';
    if (order.items && order.items.length > 0) {
      const p = (this.products || []).find(prod => prod.id === order.items[0].productId || prod.name === order.items[0].name);
      if (p) {
        if (!catIdentifier && p.category) catIdentifier = p.category;
        if (!subIdentifier && p.subcategory) subIdentifier = p.subcategory;
      }
    }
    if (!catIdentifier && order.customer && order.customer.item) {
      catIdentifier = order.customer.item;
    }

    if (catIdentifier) {
      const lower = String(catIdentifier).toLowerCase().trim();
      const matchedCat = (this.categories || []).find(c => 
        (c.id && c.id.toLowerCase() === lower) ||
        (c.name && c.name.toLowerCase() === lower) ||
        (c.codePrefix && c.codePrefix.toLowerCase() === lower) ||
        (lower.includes('cctv') && c.id === 'cat-cctv') ||
        ((lower.includes('laptop') || lower.includes('computer')) && c.id === 'cat-laptops') ||
        ((lower.includes('machine') || lower.includes('office') || lower.includes('pos')) && c.id === 'cat-machines') ||
        ((lower.includes('access') || lower.includes('network') || lower.includes('cable')) && c.id === 'cat-accessories') ||
        (c.subcategories && c.subcategories.some(sub => sub.toLowerCase() === lower || lower.includes(sub.toLowerCase())))
      );

      if (matchedCat) {
        // 2a. Check subcategory override first
        if (subIdentifier && matchedCat.subcategoryTemplates && matchedCat.subcategoryTemplates[subIdentifier]) {
          const subTplId = matchedCat.subcategoryTemplates[subIdentifier];
          const subFound = allTemplates.find(t => isMatch(subTplId, t));
          if (subFound) return subFound;
        }

        // 2b. Check category override
        if (matchedCat.invoiceTemplate && matchedCat.invoiceTemplate !== 'default' && matchedCat.invoiceTemplate !== 'inherit') {
          const targetId = normalizeTplId(matchedCat.invoiceTemplate);
          const found = allTemplates.find(t => isMatch(targetId, t));
          if (found) return found;
        }
      }
    }

    return defaultTemplate;
  }

  resolveQuotationTemplate(quote) {
    const allTemplates = this.getAllInvoiceTemplates ? this.getAllInvoiceTemplates() : [];
    const configuredTplId = (this.settings?.quotationTemplate !== undefined && this.settings?.quotationTemplate !== null)
      ? this.settings.quotationTemplate
      : this.settings?.defaultQuotationTemplate;
    if (configuredTplId) {
      const match = allTemplates.find(t => 
        t.id === configuredTplId || 
        t.name === configuredTplId ||
        ((configuredTplId === 'tpl-tech-tribe-official-final' || configuredTplId === 'tpl-official-authentic-a4' || configuredTplId === 'Official Authentic A4 Print') && (t.id === 'tpl-official-authentic-a4' || t.id === 'tpl-tech-tribe-official-final' || t.name === 'Official Authentic A4 Print' || t.isOfficial))
      );
      if (match) return match;
    }

    const allowed = this.getAllowedQuotationTemplates ? this.getAllowedQuotationTemplates() : [];
    let defaultTemplate = (allowed && allowed.length > 0) ? allowed[0] : null;

    if (!defaultTemplate) {
      defaultTemplate = allTemplates.find(t => 
        t && (
          t.name === 'TECH TRIBE OFFICIAL (Final)' ||
          t.id === 'tpl-tech-tribe-official-final' ||
          t.id === 'tpl-official-authentic-a4' ||
          t.name === 'Official Authentic A4 Print' ||
          t.isOfficial
        )
      ) || allTemplates.find(t => t && t.name && t.name.toLowerCase().includes('official')) || allTemplates[0] || null;
    }

    if (!quote && !configuredTplId) {
      return defaultTemplate;
    }

    if (quote && quote.quotationTemplate) {
      const match = allTemplates.find(t => t.id === quote.quotationTemplate || t.name === quote.quotationTemplate);
      if (match) return match;
    }

    if (quote && quote.invoiceTemplate) {
      const match = allTemplates.find(t => t.id === quote.invoiceTemplate || t.name === quote.invoiceTemplate);
      if (match) return match;
    }

    // Resolve via category preference if available
    let catIdentifier = (quote && quote.category) ? quote.category : '';
    if (!catIdentifier && quote && quote.items && quote.items.length > 0) {
      const p = (this.products || []).find(prod => prod.id === quote.items[0].productId || prod.name === quote.items[0].name);
      if (p && p.category) catIdentifier = p.category;
    }
    if (catIdentifier) {
      const lower = String(catIdentifier).toLowerCase().trim();
      const matchedCat = (this.categories || []).find(c => 
        (c.id && c.id.toLowerCase() === lower) ||
        (c.name && c.name.toLowerCase() === lower) ||
        (c.codePrefix && c.codePrefix.toLowerCase() === lower) ||
        (lower.includes('cctv') && c.id === 'cat-cctv') ||
        ((lower.includes('laptop') || lower.includes('computer')) && c.id === 'cat-laptops') ||
        ((lower.includes('machine') || lower.includes('office') || lower.includes('pos')) && c.id === 'cat-machines') ||
        ((lower.includes('access') || lower.includes('network') || lower.includes('cable')) && c.id === 'cat-accessories')
      );
      if (matchedCat && matchedCat.invoiceTemplate) {
        const found = allTemplates.find(t => t.id === matchedCat.invoiceTemplate || t.name === matchedCat.invoiceTemplate);
        if (found) return found;
      }
    }

    return defaultTemplate;
  }

  exportBackup() {
    return dbEngine.generateBackupJson({
      products: this.products,
      customers: this.customers,
      suppliers: this.suppliers,
      purchases: this.purchases,
      orders: this.orders,
      quotations: this.quotations,
      categories: this.categories,
      payments: this.payments,
      users: this.users,
      superAdmins: this.superAdmins,
      auditLogs: this.auditLogs,
      recycleBin: this.recycleBin,
      settings: this.settings,
      customTemplates: this.settings?.customTemplates || []
    });
  }

  downloadBackup() {
    dbEngine.downloadBackupFile({
      products: this.products,
      customers: this.customers,
      suppliers: this.suppliers,
      purchases: this.purchases,
      orders: this.orders,
      quotations: this.quotations,
      categories: this.categories,
      payments: this.payments,
      users: this.users,
      superAdmins: this.superAdmins,
      auditLogs: this.auditLogs,
      recycleBin: this.recycleBin,
      settings: this.settings,
      customTemplates: this.settings?.customTemplates || []
    });
  }

  async importBackup(jsonString) {
    try {
      this.recordSnapshot('Import database backup');
      const data = await dbEngine.importBackupJson(jsonString);
      if (Array.isArray(data.products)) this.products = data.products;
      if (Array.isArray(data.customers)) this.customers = data.customers;
      if (Array.isArray(data.suppliers)) this.suppliers = data.suppliers;
      if (Array.isArray(data.purchases)) this.purchases = data.purchases;
      if (Array.isArray(data.orders)) this.orders = data.orders;
      if (Array.isArray(data.quotations)) this.quotations = data.quotations;
      if (Array.isArray(data.categories)) this.categories = data.categories;
      if (Array.isArray(data.payments)) this.payments = data.payments;
      if (Array.isArray(data.users)) this.users = data.users;
      if (Array.isArray(data.superAdmins)) this.superAdmins = data.superAdmins;
      if (Array.isArray(data.auditLogs)) this.auditLogs = data.auditLogs;
      if (Array.isArray(data.recycleBin)) this.recycleBin = data.recycleBin;

      const existingUploads = this.settings?.invoiceCustomizer?.uploadsLibrary || [];
      const existingBetaTemplates = this.settings?.betaInvoiceTemplates || {};
      const existingCustomTemplates = toArray(this.settings?.customTemplates);

      if (data.settings) {
        this.settings = { 
          ...DEFAULT_SETTINGS, 
          ...data.settings,
          ...(this.settings || {}),
          betaInvoiceTemplates: {
            ...(data.settings?.betaInvoiceTemplates || {}),
            ...existingBetaTemplates
          }
        };
      }
      if (existingUploads.length > 0) {
        if (!this.settings.invoiceCustomizer) this.settings.invoiceCustomizer = {};
        const backupUploads = this.settings.invoiceCustomizer.uploadsLibrary || [];
        const combinedUploads = [...backupUploads];
        existingUploads.forEach(u => {
          if (!combinedUploads.some(b => b.id === u.id || b.name === u.name)) {
            combinedUploads.push(u);
          }
        });
        this.settings.invoiceCustomizer.uploadsLibrary = combinedUploads;
      }

      const importedTemplates = toArray(data.customTemplates || data.settings?.customTemplates);
      const mergedCustomTemplates = [...existingCustomTemplates];
      importedTemplates.forEach(it => {
        if (!mergedCustomTemplates.some(ct => ct.id === it.id || ct.name === it.name)) {
          mergedCustomTemplates.push(it);
        }
      });
      if (mergedCustomTemplates.length > 0) {
        if (!this.settings) this.settings = { ...DEFAULT_SETTINGS };
        this.settings.customTemplates = mergedCustomTemplates;
      }

      this.persist(false, 'Import database backup', true);
      this.notify();
      return true;
    } catch (e) {
      console.error('[Store] Import backup error:', e);
      return false;
    }
  }

  async restoreFromReplica() {
    try {
      this.recordSnapshot('Pre-restore replica snapshot');
      let data = null;
      try {
        data = await dbEngine.loadLatest();
      } catch (err) {
        console.warn('[Store] IndexedDB load notice:', err);
      }
      if (!data) {
        try {
          const raw = localStorage.getItem(`tt_local_state_${this.activeSystem}`);
          if (raw) data = JSON.parse(raw);
        } catch (e) {}
      }

      if (!data || (!Array.isArray(data.products) && !Array.isArray(data.orders))) {
        console.warn('[Store] No valid local continuous replica found.');
        return false;
      }

      if (Array.isArray(data.products)) this.products = data.products;
      if (Array.isArray(data.customers)) this.customers = data.customers;
      if (Array.isArray(data.suppliers)) this.suppliers = data.suppliers;
      if (Array.isArray(data.purchases)) this.purchases = data.purchases;
      if (Array.isArray(data.orders)) this.orders = data.orders;
      if (Array.isArray(data.quotations)) this.quotations = data.quotations;
      if (Array.isArray(data.categories)) this.categories = data.categories;
      if (Array.isArray(data.payments)) this.payments = data.payments;
      if (Array.isArray(data.users)) this.users = data.users;
      if (Array.isArray(data.superAdmins)) this.superAdmins = data.superAdmins;
      if (Array.isArray(data.auditLogs)) this.auditLogs = data.auditLogs;
      if (Array.isArray(data.recycleBin)) this.recycleBin = data.recycleBin;
      if (data.settings && typeof data.settings === 'object') {
        this.settings = { ...(this.settings || {}), ...data.settings };
      }

      this.persist(false, 'Restored from local replica', true);
      this.notify();
      return true;
    } catch (e) {
      console.error('[Store] restoreFromReplica failed:', e);
      return false;
    }
  }

  async restoreFromSnapshot() {
    try {
      // 1. Try reverting to the latest point-in-time state from in-memory undoStack
      if (this.undoStack && this.undoStack.length > 0) {
        const ok = this.undo();
        if (ok) {
          this.notify();
          return true;
        }
      }

      // 2. Fallback to point-in-time snapshot archive in localStorage
      let snap = null;
      try {
        const raw = localStorage.getItem(`tt_snapshot_archive_${this.activeSystem}`);
        if (raw) snap = JSON.parse(raw);
      } catch (e) {}

      if (snap && (Array.isArray(snap.products) || Array.isArray(snap.orders))) {
        this.recordSnapshot('Pre-restore snapshot');
        if (Array.isArray(snap.products)) this.products = snap.products;
        if (Array.isArray(snap.customers)) this.customers = snap.customers;
        if (Array.isArray(snap.orders)) this.orders = snap.orders;
        if (Array.isArray(snap.quotations)) this.quotations = snap.quotations;
        if (Array.isArray(snap.categories)) this.categories = snap.categories;
        if (Array.isArray(snap.payments)) this.payments = snap.payments;
        if (snap.settings && typeof snap.settings === 'object') {
          this.settings = { ...(this.settings || {}), ...snap.settings };
        }

        this.persist(false, 'Restored from snapshot archive', true);
        this.notify();
        return true;
      }

      console.warn('[Store] No snapshot points found in archive.');
      return false;
    } catch (e) {
      console.error('[Store] restoreFromSnapshot failed:', e);
      return false;
    }
  }

  // --- USER AUTHENTICATION & ROLE-BASED ACCESS CONTROL (RBAC) ---
  loginGoogleUser(googleUser) {
    const email = (googleUser.email || '').toLowerCase().trim();
    const isCfVerified = googleUser.authProvider === 'cloudflare' || googleUser.authProvider === 'google_d1';
    const isMaster = this.isMasterAdmin(email);
    const isDeleted = this.isSuperAdminDeleted(email);

    if (isDeleted && !isMaster) {
      throw new Error(`Access Denied: ${email} has been revoked from Super Admin privileges.`);
    }

    const superList = this.getSuperAdmins();
    const isSuperAdmin = isMaster || superList.includes(email);

    if (!isCfVerified && !isSuperAdmin) {
      throw new Error(`Access Denied: ${email} is not an authorized account. Contact Academy Admin.`);
    }

    const isPrimary = this.isPrimaryAdmin(email);
    const user = signSessionUser({
      id: googleUser.id || `guser-${googleUser.uid || Date.now()}`,
      name: googleUser.name || googleUser.displayName || email.split('@')[0],
      email,
      photoURL: googleUser.photoURL || null,
      role: googleUser.role || (isMaster || isSuperAdmin || isPrimary ? 'admin' : 'viewer'),
      allowedPages: Array.isArray(googleUser.allowedPages) ? googleUser.allowedPages : undefined,
      allowedActions: Array.isArray(googleUser.allowedActions) ? googleUser.allowedActions : undefined,
      explicitPermissions: googleUser.explicitPermissions === true ? true : undefined,
      studentId: googleUser.studentId || undefined,
      coachId: googleUser.coachId || undefined,
      allowedBranchIds: Array.isArray(googleUser.allowedBranchIds) ? googleUser.allowedBranchIds : undefined,
      authProvider: googleUser.authProvider || 'google',
      avatar: googleUser.avatar || (googleUser.name || googleUser.displayName || email).substring(0, 2).toUpperCase()
    });

    clearLoginFailures(email);
    this.isCloudSynced = false;
    this.profileLinked = null;
    this._stateHydrated = false;
    this.customers = [];
    this.coaches = [];
    this.viewAsPreview = null;
    this.currentUser = user;
    this.saveCurrentUserSession(user);
    this.updateUserPresence(user, 'LOGIN');
    if (!this._stateHydrated) {
      this.loadState();
    } else {
      this._hydratePortalFastCache(user);
    }
    if (!(this.isStudent() || this.isCoach() || this.isBranchAdmin() || this.isGuest())) {
      this.initAsyncDatabases().catch(() => {});
    } else {
      this.refreshCloudBootstrap().catch(() => {});
    }
    this.logAuditAction('USER_LOGIN', `User '${user.name}' logged in (${user.authProvider})`, 'Security & Auth');
    this.notify();
    return user;
  }

  async loginCompanyEmail(emailInput, passwordInput) {
    const email = (emailInput || '').toLowerCase().trim();
    const password = String(passwordInput || '').trim();

    const lock = checkLoginLockout(email);
    if (lock.locked) {
      throw new Error(lock.message);
    }

    if (!this._stateHydrated) {
      try {
        const savedUsers = localStorage.getItem('tts_users');
        if (savedUsers) {
          const parsedU = JSON.parse(savedUsers);
          if (Array.isArray(parsedU) && parsedU.length > 0) this.users = parsedU;
        }
      } catch (_) {}
    }

    const userList = this.users && this.users.length > 0 ? this.users : DEFAULT_USERS;
    const foundUser = userList.find(u => (u.email || '').toLowerCase().trim() === email);

    let matched = false;
    if (foundUser && foundUser.active !== false) {
      if (foundUser.passwordHash) {
        matched = await verifyPasswordPbkdf2(password, foundUser.passwordHash);
      } else if (foundUser.password) {
        matched = foundUser.password === password;
        if (matched) {
          // Transparently upgrade legacy plaintext password to PBKDF2-SHA256
          const upgradedHash = await hashPasswordPbkdf2(password);
          this.users = (this.users || []).map(u => {
            if (u.id !== foundUser.id) return u;
            const copy = { ...u, passwordHash: upgradedHash };
            delete copy.password;
            return copy;
          });
        }
      }
    }

    if (!matched) {
      const res = recordLoginFailure(email);
      if (res.locked) {
        throw new Error('Too many failed login attempts. Account locked for 5 minutes.');
      }
      throw new Error(`Invalid Email or Password. (${res.attemptsLeft} attempt${res.attemptsLeft === 1 ? '' : 's'} remaining before 5m lockout)`);
    }

    clearLoginFailures(email);
    const user = signSessionUser({
      ...foundUser,
      authProvider: 'company'
    });

    this.currentUser = user;
    this.saveCurrentUserSession(user);
    if (!this._stateHydrated) this.loadState();
    this.initAsyncDatabases().catch(() => {});
    this.updateUserPresence(user, 'LOGIN');
    this.logAuditAction('USER_LOGIN', `Staff member '${user.name}' logged in via Company Email`, 'Security & Auth');
    this.notify();
    return user;
  }

  logoutUser(reason = '') {
    this.currentUser = null;
    clearCloudflareToken();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('tech_tribe_current_user');
        localStorage.removeItem('ncu_current_user');
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('tech_tribe_current_user');
        sessionStorage.removeItem('ncu_current_user');
        sessionStorage.removeItem('ncu_sec_nonce');
      }
    } catch (_) {}
    // Wipe sensitive in-memory collections on logout so fail-closed state holds
    this.orders = [];
    this.products = [];
    this.customers = [];
    this.coaches = [];
    this.branches = [];
    this.classSchedules = [];
    this.attendanceSessions = [];
    this.coachAttendanceLogs = [];
    this.coachPayments = [];
    this.ncuFundDonations = [];
    this.expenses = [];
    this.feedbackMessages = [];
    this.notifications = [];
    this.goldenTickets = [];
    this.profileChangeRequests = [];
    this.tournaments = [];
    this.quotations = [];
    this.purchases = [];
    this.suppliers = [];
    this.payments = [];
    this.auditLogs = [];
    this.recycleBin = [];
    this.viewAsPreview = null;
    this.isCloudSynced = false;
    this.profileLinked = null;
    this._stateHydrated = false;
    broadcastForceLogout();
    if (reason) console.info('[SecurityGuard] Logout:', reason);
    this.notify();
  }

  async changePassword(currentPassword, newPassword) {
    const user = this.currentUser;
    if (!user) throw new Error('No user is logged in.');
    if (user.authProvider !== 'company' && user.authProvider !== 'cloudflare') {
      throw new Error('Password can only be changed for company/D1 accounts.');
    }

    const trimmedCur = String(currentPassword || '').trim();
    const trimmedNew = String(newPassword || '').trim();
    const policy = validatePasswordStrength(trimmedNew);
    if (!policy.ok) throw new Error(policy.error);
    if (trimmedNew === trimmedCur) throw new Error('New password must be different from the current password.');

    if (isCloudflareConfigured() && user.authProvider === 'cloudflare') {
      await cloudflareChangePassword(trimmedCur, trimmedNew);
    }

    const userRecord = (this.users || []).find(u => u.id === user.id || (u.email || '').toLowerCase() === (user.email || '').toLowerCase());
    if (userRecord) {
      let curOk = false;
      if (userRecord.passwordHash) {
        curOk = await verifyPasswordPbkdf2(trimmedCur, userRecord.passwordHash);
      } else if (userRecord.password) {
        curOk = userRecord.password.trim() === trimmedCur;
      }
      if (!curOk && user.authProvider !== 'cloudflare') {
        throw new Error('Current password is incorrect.');
      }
      const newHash = await hashPasswordPbkdf2(trimmedNew);
      this.users = (this.users || []).map(u => {
        if (u.id !== userRecord.id) return u;
        const copy = { ...u, passwordHash: newHash, updatedAt: new Date().toISOString() };
        delete copy.password;
        return copy;
      });
    }

    this.logAuditAction('CHANGE_PASSWORD', `User '${user.name}' changed their account password`, 'Security & Auth');
    this.persist(true, 'Change Password');
    return true;
  }

  hasPermission(tabName) {
    if (!this.currentUser) return false; // Fail-closed when unauthenticated
    return canAccessPage(this.currentUser, tabName);
  }

  can(actionId) {
    if (!this.currentUser) return false; // Fail-closed when unauthenticated
    return canPerformAction(this.currentUser, actionId);
  }

  canEditDate() {
    const isAllowed = Boolean(this.settings && this.settings.allowDateEdit);
    if (!isAllowed) return false;
    if (!this.currentUser) return false;
    return isAdminRole(this.currentUser) || String(this.currentUser.role || '').toLowerCase() === 'manager';
  }

  async addCompanyUser(userData) {
    let pw = String(userData.password || '').trim();
    const allowGoogle = userData.allow_google !== false;
    if (!pw && allowGoogle) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
      const bytes = new Uint8Array(20);
      crypto.getRandomValues(bytes);
      pw = Array.from(bytes, b => chars[b % chars.length]).join('');
    }
    const policy = validatePasswordStrength(pw);
    if (!policy.ok) throw new Error(policy.error);

    const role = userData.role || 'cashier';
    const preset = getRolePreset(role);
    const pwHash = await hashPasswordPbkdf2(pw);

    const newUser = {
      id: userData.id || `user-${Date.now()}`,
      name: userData.name || 'Staff Member',
      email: (userData.email || '').toLowerCase().trim(),
      passwordHash: pwHash,
      role,
      active: userData.active !== false,
      allow_google: allowGoogle,
      explicitPermissions: Boolean(userData.explicitPermissions),
      studentId: userData.studentId || undefined,
      coachId: userData.coachId || undefined,
      allowedBranchIds: Array.isArray(userData.allowedBranchIds) ? userData.allowedBranchIds.map(String).filter(Boolean) : undefined,
      allowedPages: Array.isArray(userData.allowedPages)
        ? ((userData.allowedPages.length > 0 || userData.explicitPermissions || role === 'custom') ? userData.allowedPages : preset.pages)
        : preset.pages,
      allowedActions: Array.isArray(userData.allowedActions) ? userData.allowedActions : preset.actions,
      avatar: (userData.name || 'Staff').substring(0, 2).toUpperCase(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const { workerUrl, token } = getCloudflareConfig();
    if (workerUrl) {
      if (!token) {
        throw new Error('Cloudflare session token missing. Please Sign Out and Sign In again to add staff to Cloudflare D1.');
      }
      await cloudflareUpsertUser({
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
        password: pw,
        allow_google: newUser.allow_google,
        active: newUser.active,
        allowedPages: newUser.allowedPages,
        allowedActions: newUser.allowedActions,
        explicitPermissions: newUser.explicitPermissions,
        studentId: newUser.studentId,
        coachId: newUser.coachId,
        allowedBranchIds: newUser.allowedBranchIds,
        avatar: newUser.avatar
      });
    }

    this.users = [...(this.users || []), newUser];
    this.logAuditAction('ADD_STAFF_USER', `Created new staff account '${newUser.name}' (${newUser.email}) with role '${newUser.role}'`, 'User Security & Access');
    this.persist(true, 'Add Company User');
    return newUser;
  }

  async updateCompanyUser(id, updatedData) {
    const target = (this.users || []).find(u => u.id === id);
    if (!target) throw new Error('Staff account not found.');

    const cleanPatch = { ...updatedData, updatedAt: new Date().toISOString() };
    let plainPassword;
    if (cleanPatch.password !== undefined) {
      const pw = String(cleanPatch.password || '').trim();
      const policy = validatePasswordStrength(pw);
      if (!policy.ok) throw new Error(policy.error);
      plainPassword = pw;
      cleanPatch.passwordHash = await hashPasswordPbkdf2(pw);
      delete cleanPatch.password;
    }

    // Anti-lockout safeguards
    const selfId = this.currentUser?.id;
    const nextRole = cleanPatch.role !== undefined ? cleanPatch.role : target.role;
    const nextActive = cleanPatch.active !== undefined ? cleanPatch.active : (target.active !== false);
    const wasAdmin = isAdminRole(target);
    const willBeAdmin = isAdminRole({ role: nextRole }) && nextActive;

    if (id === selfId && !willBeAdmin) {
      throw new Error('Anti-Lockout Protection: You cannot demote or deactivate your own active Admin account.');
    }
    if (id === selfId && willBeAdmin && cleanPatch.explicitPermissions === true) {
      if (Array.isArray(cleanPatch.allowedPages) && !cleanPatch.allowedPages.includes('settings')) {
        throw new Error('Anti-Lockout Protection: Keep "Settings & Creators Creation" checked on your own active Admin account.');
      }
      if (Array.isArray(cleanPatch.allowedActions) && !cleanPatch.allowedActions.includes('users.manage')) {
        throw new Error('Anti-Lockout Protection: Keep "Manage Staff Accounts & Roles (Admin)" checked on your own active Admin account.');
      }
    }
    if (wasAdmin && !willBeAdmin) {
      const otherAdmins = (this.users || []).filter(u => u.id !== id && u.active !== false && isAdminRole(u));
      if (otherAdmins.length === 0) {
        throw new Error('Anti-Lockout Protection: Cannot demote or deactivate the last remaining active Administrator.');
      }
    }

    const merged = { ...target, ...cleanPatch };
    const { workerUrl, token } = getCloudflareConfig();
    if (workerUrl) {
      if (!token) {
        throw new Error('Cloudflare session token missing. Please Sign Out and Sign In again to update staff in Cloudflare D1.');
      }
      await cloudflareUpsertUser({
        id: merged.id,
        email: merged.email,
        name: merged.name,
        role: merged.role,
        ...(plainPassword ? { password: plainPassword } : {}),
        allow_google: merged.allow_google !== false,
        active: merged.active !== false,
        allowedPages: merged.allowedPages,
        allowedActions: merged.allowedActions,
        explicitPermissions: merged.explicitPermissions === true ? true : undefined,
        studentId: merged.studentId || undefined,
        coachId: merged.coachId || undefined,
        allowedBranchIds: Array.isArray(merged.allowedBranchIds) ? merged.allowedBranchIds.map(String).filter(Boolean) : undefined,
        avatar: merged.avatar
      });
    }

    this.users = (this.users || []).map(u => u.id === id ? merged : u);
    if (this.currentUser && (this.currentUser.id === merged.id || (this.currentUser.email || '').toLowerCase().trim() === (merged.email || '').toLowerCase().trim())) {
      this.currentUser = signSessionUser({
        ...this.currentUser,
        name: merged.name,
        role: merged.role,
        active: merged.active,
        allow_google: merged.allow_google,
        allowedPages: merged.allowedPages,
        allowedActions: merged.allowedActions,
        explicitPermissions: merged.explicitPermissions,
        studentId: merged.studentId,
        coachId: merged.coachId
      });
      this.saveCurrentUserSession(this.currentUser);
    }
    this.logAuditAction('UPDATE_STAFF_USER', `Updated permissions/details for user '${target.email}'`, 'User Security & Access');
    this.persist(true, 'Update Company User');
  }

  async syncStudentPortalAccount(student, options = {}) {
    if (!student) return { status: 'none' };
    const cleanEmail = String(student.email || '').toLowerCase().trim();
    const prevEmail = String(options.previousEmail || '').toLowerCase().trim();
    const portalEnabled = options.portalEnabled !== undefined
      ? Boolean(options.portalEnabled)
      : (student.portalEnabled !== false);
    const allowGoogle = options.allowGoogle !== undefined
      ? Boolean(options.allowGoogle)
      : (student.portalAllowGoogle !== false);
    const password = String(options.password || '').trim();

    const usersList = Array.isArray(this.users) ? this.users : [];
    const existingNonStudent = cleanEmail
      ? usersList.find(u => (u.email || '').toLowerCase().trim() === cleanEmail && String(u.role || '').toLowerCase().trim() !== 'student')
      : null;
    if (existingNonStudent) {
      throw new Error(`Email "${cleanEmail}" is already assigned to staff/admin "${existingNonStudent.name}". Use a separate email for student login.`);
    }

    const existingLinked = usersList.find(u => {
      if (String(u.role || '').toLowerCase().trim() !== 'student') return false;
      const uEmail = (u.email || '').toLowerCase().trim();
      return (
        (student.id && u.studentId === student.id) ||
        (cleanEmail && uEmail === cleanEmail) ||
        (prevEmail && uEmail === prevEmail)
      );
    });

    if (!cleanEmail || !portalEnabled) {
      if (existingLinked) {
        await this.updateCompanyUser(existingLinked.id, {
          name: student.name || existingLinked.name,
          role: 'student',
          studentId: student.id,
          active: false,
          allowedPages: ['student_portal'],
          allowedActions: [],
          explicitPermissions: true
        });
        return { status: 'disabled', userId: existingLinked.id };
      }
      return { status: 'none' };
    }

    if (existingLinked) {
      const preservedPages = Array.from(new Set([
        'student_portal',
        ...(Array.isArray(existingLinked.allowedPages) ? existingLinked.allowedPages : [])
      ]));
      await this.updateCompanyUser(existingLinked.id, {
        email: cleanEmail,
        name: student.name || existingLinked.name,
        role: 'student',
        studentId: student.id,
        active: true,
        allow_google: allowGoogle,
        allowedPages: preservedPages,
        allowedActions: [],
        explicitPermissions: true,
        ...(password ? { password } : {})
      });
      return { status: 'updated', email: cleanEmail, userId: existingLinked.id };
    }

    if (!password && !allowGoogle) {
      throw new Error('Enable Google Sign-In or set an initial portal password (min 8 chars, mixed case + digit) for this student.');
    }

    const created = await this.addCompanyUser({
      id: `stu-user-${student.id || Date.now()}`,
      name: student.name || 'Student',
      email: cleanEmail,
      password,
      role: 'student',
      active: true,
      allow_google: allowGoogle,
      studentId: student.id,
      allowedPages: ['student_portal'],
      allowedActions: [],
      explicitPermissions: true
    });
    return { status: 'created', email: cleanEmail, userId: created.id };
  }

  async syncCoachPortalAccount(coach, options = {}) {
    if (!coach) return { status: 'none' };
    const cleanEmail = String(coach.email || '').toLowerCase().trim();
    const prevEmail = String(options.previousEmail || '').toLowerCase().trim();
    const portalEnabled = options.portalEnabled !== undefined
      ? Boolean(options.portalEnabled)
      : (coach.portalEnabled !== false);
    const allowGoogle = options.allowGoogle !== undefined
      ? Boolean(options.allowGoogle)
      : (coach.portalAllowGoogle !== false);
    const password = String(options.password || '').trim();

    const usersList = Array.isArray(this.users) ? this.users : [];
    const existingOtherRole = cleanEmail
      ? usersList.find(u => (u.email || '').toLowerCase().trim() === cleanEmail && String(u.role || '').toLowerCase().trim() !== 'coach' && !isAdminRole(u))
      : null;
    if (existingOtherRole) {
      throw new Error(`Email "${cleanEmail}" is already used by "${existingOtherRole.name}" (${existingOtherRole.role}). Use a separate email for coach login.`);
    }

    const existingLinked = usersList.find(u => {
      if (String(u.role || '').toLowerCase().trim() !== 'coach') return false;
      const uEmail = (u.email || '').toLowerCase().trim();
      return (
        (coach.id && u.coachId === coach.id) ||
        (cleanEmail && uEmail === cleanEmail) ||
        (prevEmail && uEmail === prevEmail)
      );
    });

    if (!cleanEmail || !portalEnabled) {
      if (existingLinked) {
        await this.updateCompanyUser(existingLinked.id, {
          name: coach.name || existingLinked.name,
          role: 'coach',
          coachId: coach.id,
          active: false,
          allowedPages: ['coach_portal'],
          allowedActions: [],
          explicitPermissions: true
        });
        return { status: 'disabled', userId: existingLinked.id };
      }
      return { status: 'none' };
    }

    const coachPreset = getRolePreset('coach');
    if (existingLinked) {
      const strictCoachPages = ['coach_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'];
      await this.updateCompanyUser(existingLinked.id, {
        email: cleanEmail,
        name: coach.name || existingLinked.name,
        role: 'coach',
        coachId: coach.id,
        active: true,
        allow_google: allowGoogle,
        allowedPages: strictCoachPages,
        allowedActions: [],
        explicitPermissions: true,
        ...(password ? { password } : {})
      });
      return { status: 'updated', email: cleanEmail, userId: existingLinked.id };
    }

    if (!password && !allowGoogle) {
      throw new Error('Enable Google Sign-In or set a portal password (min 8 chars, mixed case + digit) for this coach.');
    }

    const created = await this.addCompanyUser({
      id: `coa-user-${coach.id || Date.now()}`,
      name: coach.name || 'Coach',
      email: cleanEmail,
      password,
      role: 'coach',
      active: true,
      allow_google: allowGoogle,
      coachId: coach.id,
      allowedPages: coachPreset.pages,
      allowedActions: coachPreset.actions,
      explicitPermissions: true
    });
    return { status: 'created', email: cleanEmail, userId: created.id };
  }

  async deleteCompanyUser(id) {
    const found = (this.users || []).find(u => u.id === id);
    if (!found) return;
    if (this.currentUser && (this.currentUser.id === id || (this.currentUser.email || '').toLowerCase() === (found.email || '').toLowerCase())) {
      throw new Error('Anti-Lockout Protection: You cannot delete your own currently signed-in account.');
    }
    if (isAdminRole(found) && found.active !== false) {
      const otherAdmins = (this.users || []).filter(u => u.id !== id && u.active !== false && isAdminRole(u));
      if (otherAdmins.length === 0) {
        throw new Error('Anti-Lockout Protection: Cannot delete the last remaining active Administrator.');
      }
    }
    const { workerUrl, token } = getCloudflareConfig();
    if (workerUrl) {
      if (!token) {
        throw new Error('Cloudflare session token missing. Please Sign Out and Sign In again to delete staff from Cloudflare D1.');
      }
      try {
        await cloudflareDeleteUser(found.id || found.email);
      } catch (err) {
        if (!String(err.message || '').toLowerCase().includes('not found')) throw err;
      }
    }
    this.users = (this.users || []).filter(u => u.id !== id);
    try {
      const delEmail = (found.email || '').toLowerCase().trim();
      const prevDel = JSON.parse(localStorage.getItem('tts_deleted_users') || '[]');
      if (delEmail && !prevDel.includes(delEmail)) {
        localStorage.setItem('tts_deleted_users', JSON.stringify([...prevDel, delEmail]));
      }
    } catch (_) {}
    this.logAuditAction('DELETE_STAFF_USER', `Deleted staff account '${found.name}'`, 'User Security & Access');
    this.persist(true, 'Delete Company User');
  }

  async syncUsersFromCloudflare() {
    const { workerUrl, token } = getCloudflareConfig();
    if (!workerUrl || !token) return null;
    try {
      const res = await cloudflareListUsers();
      if (!Array.isArray(res?.users)) return null;
      const mapped = res.users.map(u => {
        let perms = {};
        try { perms = typeof u.permissions_json === 'string' ? JSON.parse(u.permissions_json) : (u.permissions || {}); } catch (_) {}
        const role = u.role || 'viewer';
        const preset = getRolePreset(role);
        const rawPages = Array.isArray(u.allowedPages) ? u.allowedPages : perms.allowedPages;
        const rawActions = Array.isArray(u.allowedActions) ? u.allowedActions : perms.allowedActions;
        const explicitPermissions = u.explicitPermissions === true || perms.explicitPermissions === true;
        return {
          id: u.id,
          name: u.name || 'Staff',
          email: (u.email || '').toLowerCase().trim(),
          role,
          active: Number(u.active) !== 0 && u.active !== false,
          allow_google: Number(u.allow_google) !== 0 && u.allow_google !== false,
          explicitPermissions: explicitPermissions || undefined,
          studentId: u.studentId || perms.studentId || undefined,
          coachId: u.coachId || perms.coachId || undefined,
          allowedPages: Array.isArray(rawPages) && (rawPages.length > 0 || explicitPermissions || role === 'custom') ? rawPages : preset.pages,
          allowedActions: Array.isArray(rawActions) ? rawActions : preset.actions,
          avatar: (u.avatar && u.avatar !== 'PK') ? u.avatar : (u.name || 'NC').substring(0, 2).toUpperCase(),
          createdAt: u.created_at || new Date().toISOString(),
          updatedAt: u.updated_at || new Date().toISOString()
        };
      });
      if (mapped.length > 0) {
        this.users = mapped;
        if (this.currentUser) {
          const curEmail = (this.currentUser.email || '').toLowerCase().trim();
          const matchedCur = mapped.find(u => u.id === this.currentUser.id || u.email === curEmail);
          if (matchedCur) {
            this.currentUser = signSessionUser({
              ...this.currentUser,
              name: matchedCur.name,
              role: matchedCur.role,
              allow_google: matchedCur.allow_google,
              allowedPages: matchedCur.allowedPages,
              allowedActions: matchedCur.allowedActions,
              explicitPermissions: matchedCur.explicitPermissions,
              studentId: matchedCur.studentId,
              coachId: matchedCur.coachId
            });
            this.saveCurrentUserSession(this.currentUser);
          }
        }
        // Also merge any Google-enabled D1 admins into superAdmins
        const d1AdminEmails = mapped.filter(u => u.role === 'admin' && u.active && u.allow_google).map(u => u.email);
        const nextSa = Array.from(new Set([...(this.getSuperAdmins() || []), ...d1AdminEmails]))
          .filter(e => !this.isSuperAdminDeleted(e));
        this.superAdmins = nextSa;
        try {
          localStorage.setItem('tts_users', JSON.stringify(this.users));
          localStorage.setItem('tts_super_admins', JSON.stringify(this.getSuperAdmins()));
        } catch (_) {}
        this.notify();
      }
      return mapped;
    } catch (_) {
      return null;
    }
  }

  isMasterAdmin(email = null) {
    const currentEmail = (email || this.currentUser?.email || '').toLowerCase().trim();
    return ROOT_MASTER_ADMINS.includes(currentEmail);
  }

  isSuperAdmin(email = null) {
    const currentEmail = (email || this.currentUser?.email || '').toLowerCase().trim();
    if (!currentEmail) return false;
    return ROOT_MASTER_ADMINS.includes(currentEmail) || this.getSuperAdmins().includes(currentEmail);
  }

  isRootMasterAdmin(email) {
    const clean = (email || '').toLowerCase().trim();
    return ROOT_MASTER_ADMINS.includes(clean);
  }

  getSuperAdmins() {
    let list = Array.isArray(this.superAdmins) && this.superAdmins.length > 0
      ? this.superAdmins
      : DEFAULT_SUPER_ADMINS;
    const cleanList = list
      .map(e => (e || '').toLowerCase().trim())
      .filter(e => Boolean(e) && !isLegacyBlockedEmail(e) && !this.isSuperAdminDeleted(e));
    ROOT_MASTER_ADMINS.forEach(rm => {
      if (!cleanList.includes(rm)) cleanList.push(rm);
    });
    cleanList.sort((a, b) => {
      const idxA = ROOT_MASTER_ADMINS.indexOf(a);
      const idxB = ROOT_MASTER_ADMINS.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
    return cleanList;
  }

  getPrimaryAdmins() {
    let list = Array.isArray(this.primaryAdmins) && this.primaryAdmins.length > 0
      ? this.primaryAdmins
      : (Array.isArray(this.settings?.primaryAdmins) && this.settings.primaryAdmins.length > 0 ? this.settings.primaryAdmins : DEFAULT_PRIMARY_ADMINS);
    const cleanList = list
      .map(e => (e || '').toLowerCase().trim())
      .filter(e => Boolean(e) && !isLegacyBlockedEmail(e) && !this.isSuperAdminDeleted(e));
    ROOT_MASTER_ADMINS.forEach(rm => {
      if (!cleanList.includes(rm)) cleanList.push(rm);
    });
    cleanList.sort((a, b) => {
      const idxA = ROOT_MASTER_ADMINS.indexOf(a);
      const idxB = ROOT_MASTER_ADMINS.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
    return cleanList;
  }

  isPrimaryAdmin(email) {
    const clean = (email || '').toLowerCase().trim();
    if (!clean) return false;
    if (ROOT_MASTER_ADMINS.includes(clean)) return true;
    return this.getPrimaryAdmins().includes(clean);
  }

  setPrimaryAdmin(email, isPrimary) {
    const cleanEmail = (email || '').toLowerCase().trim();
    if (!cleanEmail) return;

    if (!this.isMasterAdmin()) {
      throw new Error('Permission Denied: Only Master Owner can change Primary Admin roles.');
    }

    if (!isPrimary && ROOT_MASTER_ADMINS.includes(cleanEmail)) {
      throw new Error(`Master Root Owner '${cleanEmail}' cannot be demoted.`);
    }

    let list = this.getPrimaryAdmins();
    if (isPrimary) {
      if (!list.includes(cleanEmail)) {
        list.push(cleanEmail);
      }
      this.markSuperAdminSaved(cleanEmail);
      if (!(this.superAdmins || []).some(e => e.toLowerCase().trim() === cleanEmail)) {
        this.superAdmins = [...(this.superAdmins || []), cleanEmail];
      }
      this.logAuditAction('PROMOTE_PRIMARY_ADMIN', `Promoted '${cleanEmail}' to Primary Owner`, 'User Security & Access');
    } else {
      list = list.filter(e => e.toLowerCase().trim() !== cleanEmail);
      this.logAuditAction('DEMOTE_PRIMARY_ADMIN', `Demoted '${cleanEmail}' to Normal Super Admin`, 'User Security & Access');
    }

    this.primaryAdmins = list;
    if (!this.settings) this.settings = {};
    this.settings.primaryAdmins = list;
    try {
      localStorage.setItem('tts_super_admins', JSON.stringify(this.getSuperAdmins()));
      localStorage.setItem('tts_primary_admins', JSON.stringify(list));
    } catch (_) {}
    this.persist(true, 'Change Admin Role', true);
    this.notify();
  }

  async addSuperAdminEmail(email) {
    const cleanEmail = (email || '').toLowerCase().trim();
    if (!cleanEmail) return;
    this.markSuperAdminSaved(cleanEmail);
    if (!(this.superAdmins || []).some(e => e.toLowerCase().trim() === cleanEmail)) {
      this.superAdmins = [...(this.superAdmins || []), cleanEmail];
    }
    try {
      localStorage.setItem('tts_super_admins', JSON.stringify(this.getSuperAdmins()));
      const prevDel = JSON.parse(localStorage.getItem('tts_deleted_users') || '[]');
      if (prevDel.includes(cleanEmail)) {
        localStorage.setItem('tts_deleted_users', JSON.stringify(prevDel.filter(e => e !== cleanEmail)));
      }
    } catch (_) {}

    // Ensure this Gmail is also registered in users + Cloudflare D1 with allow_google=1 & role=admin
    const existing = (this.users || []).find(u => (u.email || '').toLowerCase().trim() === cleanEmail);
    if (!existing) {
      await this.addCompanyUser({
        name: cleanEmail.split('@')[0],
        email: cleanEmail,
        role: 'admin',
        allow_google: true,
        allowedPages: getRolePreset('admin').pages,
        allowedActions: getRolePreset('admin').actions
      });
    } else if (existing.role !== 'admin' || existing.allow_google === false) {
      await this.updateCompanyUser(existing.id, {
        role: 'admin',
        allow_google: true,
        active: true,
        allowedPages: getRolePreset('admin').pages,
        allowedActions: getRolePreset('admin').actions
      });
    } else if (isCloudflareConfigured()) {
      await cloudflareUpsertUser({
        id: existing.id,
        email: cleanEmail,
        name: existing.name || cleanEmail.split('@')[0],
        role: 'admin',
        allow_google: true,
        active: true,
        allowedPages: existing.allowedPages || getRolePreset('admin').pages,
        allowedActions: existing.allowedActions || getRolePreset('admin').actions,
        explicitPermissions: existing.explicitPermissions === true ? true : undefined,
        avatar: (existing.avatar && existing.avatar !== 'PK') ? existing.avatar : 'NC'
      });
    }

    this.logAuditAction('ADD_SUPER_ADMIN', `Granted Super Admin privileges to '${cleanEmail}'`, 'User Security & Access');
    this.persist(true, 'Add Super Admin Email', true);
    this.notify();
  }

  removeSuperAdminEmail(email) {
    const cleanEmail = (email || '').toLowerCase().trim();
    if (!cleanEmail) return;

    // 1. Root Master can NEVER be deleted by anyone!
    if (ROOT_MASTER_ADMINS.includes(cleanEmail)) {
      throw new Error('Permission Denied: Master Root Owner cannot be removed.');
    }

    // 2. Primary Admins can ONLY be deleted by Master Owner
    const isTargetPrimary = this.isPrimaryAdmin(cleanEmail);
    if (isTargetPrimary && !this.isMasterAdmin()) {
      throw new Error('Permission Denied: Only Master Owners can remove Primary Admins.');
    }

    // 3. Mark permanent tombstone so cloud snapshots will never resurrect this email
    this.markSuperAdminDeleted(cleanEmail);

    // 4. Remove from superAdmins
    this.superAdmins = (this.superAdmins || []).filter(e => e.toLowerCase().trim() !== cleanEmail);

    // 5. Remove from primaryAdmins if present
    if (Array.isArray(this.primaryAdmins)) {
      this.primaryAdmins = this.primaryAdmins.filter(e => e.toLowerCase().trim() !== cleanEmail);
    }
    if (this.settings && Array.isArray(this.settings.primaryAdmins)) {
      this.settings.primaryAdmins = this.settings.primaryAdmins.filter(e => e.toLowerCase().trim() !== cleanEmail);
    }
    try {
      localStorage.setItem('tts_super_admins', JSON.stringify(this.getSuperAdmins()));
      localStorage.setItem('tts_primary_admins', JSON.stringify(this.getPrimaryAdmins()));
    } catch (_) {}

    this.logAuditAction('REMOVE_SUPER_ADMIN', `Revoked Super Admin privileges from '${cleanEmail}'`, 'User Security & Access');
    this.persist(true, 'Remove Super Admin Email', true);
    this.notify();
  }

  // --- LIVE AUDIT LOGGING & ONLINE PRESENCE MONITORING ---
  logAuditAction(actionType, details, category = 'General') {
    const u = this.currentUser || { name: 'System / Guest User', email: 'guest@nintavurchess.lk', role: 'guest' };
    const now = new Date();
    const formattedTime = now.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' }) + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const entry = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      timestamp: now.toISOString(),
      formattedTime: formattedTime,
      userName: u.name || u.email || 'User',
      userEmail: u.email || 'N/A',
      userRole: u.role || 'user',
      actionType: actionType || 'USER_ACTION',
      details: details || '',
      category: category || 'General'
    };

    if (!Array.isArray(this.auditLogs)) this.auditLogs = [];
    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > 500) this.auditLogs = this.auditLogs.slice(0, 500);

    this.updateUserPresence(u, 'ACTIVE');
    if (actionType && actionType !== 'USER_LOGIN' && !this.viewAsPreview) {
      this.trackActivity('action', {
        pageId: category || 'system',
        pageLabel: category || 'Academy Action',
        actionName: actionType,
        detail: details
      });
    }
  }

  trackActivity(eventType = 'page_view', { pageId = '', pageLabel = '', actionName = '', detail = '' } = {}) {
    if (!this.currentUser) return;
    if (eventType === 'page_view') {
      const nowMs = Date.now();
      const key = `${pageId}|${detail}`;
      if (this._lastTrackKey === key && (nowMs - (this._lastTrackAt || 0)) < 4000) return;
      this._lastTrackKey = key;
      this._lastTrackAt = nowMs;
    }
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const isMob = /Android|iPhone|iPad|Mobile/i.test(ua);
    const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : 'Web';
    cloudflareTrackActivity({
      eventType,
      userName: this.currentUser.name || this.currentUser.email || 'User',
      authProvider: this.currentUser.authProvider || 'session',
      pageId,
      pageLabel: pageLabel || pageId,
      actionName,
      detail,
      device: `${isMob ? 'Mobile' : 'Desktop'} (${os})`,
      sessionId: getTabSessionId()
    });
  }

  updateUserPresence(user = null, status = 'ACTIVE') {
    const u = user || this.currentUser;
    if (!u || !u.email) return;

    if (!this.userPresences || typeof this.userPresences !== 'object') {
      try {
        const cached = (typeof localStorage !== 'undefined') ? (localStorage.getItem('tts_user_presences_v2') || localStorage.getItem('tts_user_presences')) : null;
        this.userPresences = cached ? JSON.parse(cached) : {};
      } catch (_) {
        this.userPresences = {};
      }
    }

    const emailKey = u.email.toLowerCase().trim();
    const existing = this.userPresences[emailKey] || {};
    const now = Date.now();
    const window24h = 24 * 60 * 60 * 1000;
    const threshold24h = now - window24h;

    // Per-tab session tracking inside user presence record
    const sessions = existing.sessions && typeof existing.sessions === 'object' ? { ...existing.sessions } : {};
    
    // Purge dead sessions older than 24h
    Object.keys(sessions).forEach(sid => {
      const s = sessions[sid];
      if (!s || (s.lastHeartbeat && (now - Number(s.lastHeartbeat) > window24h))) {
        delete sessions[sid];
      }
    });

    const currentTabSession = sessions[CURRENT_TAB_SESSION_ID] || {
      sessionStart: now,
      device: typeof navigator !== 'undefined' ? (navigator.userAgent.includes('Windows') ? 'Windows PC' : (navigator.userAgent.includes('Mac') ? 'Macintosh' : (navigator.userAgent.includes('Android') ? 'Android' : (navigator.userAgent.includes('iPhone') ? 'iPhone' : 'Web Device')))) : 'Web Browser'
    };

    currentTabSession.lastHeartbeat = now;
    currentTabSession.lastActivity = Math.max(Number(currentTabSession.lastActivity || 0), Number(_lastLocalUserActivityTime || now));
    sessions[CURRENT_TAB_SESSION_ID] = currentTabSession;

    // Aggregate sessions for this unique user
    const activeSessions = Object.values(sessions).filter(s => s && s.lastHeartbeat && (now - Number(s.lastHeartbeat) <= 90000));
    const latestHeartbeat = Math.max(now, ...Object.values(sessions).map(s => Number(s.lastHeartbeat || 0)));
    const latestActivity = Math.max(Number(_lastLocalUserActivityTime || 0), ...Object.values(sessions).map(s => Number(s.lastActivity || 0)));
    const earliestActiveSessionStart = activeSessions.length > 0
      ? Math.min(...activeSessions.map(s => Number(s.sessionStart || now)))
      : Number(existing.sessionStartTime || now);

    // Session history for 24-hour total duration
    let history = Array.isArray(existing.history24h)
      ? existing.history24h.filter(h => (h.end || h.start || 0) >= threshold24h)
      : [];

    let sessionLogs = Array.isArray(existing.sessionLogs) ? [...existing.sessionLogs] : [];

    // Session gap: if inactive for more than 5 minutes, consider it a new session
    const isNewSession = !existing.sessionStartTime || (now - latestHeartbeat > 5 * 60 * 1000);
    const todayStr = new Date(now).toISOString().split('T')[0];

    if (isNewSession) {
      const newSess = {
        id: 'sess_' + now,
        date: todayStr,
        start: now,
        end: now,
        durationMs: 60 * 1000,
        device: currentTabSession.device || 'Web Browser',
        status: 'active',
        source: 'auto'
      };
      history.push({ id: newSess.id, start: now, end: now, durationMs: 60 * 1000 });
      sessionLogs.unshift(newSess);
    } else if (history.length > 0) {
      const cur = history[history.length - 1];
      cur.end = now;
      cur.durationMs = Math.max(60 * 1000, now - cur.start);
      if (sessionLogs.length > 0) {
        sessionLogs[0].end = now;
        sessionLogs[0].durationMs = Math.max(60 * 1000, now - Number(sessionLogs[0].start || now));
        sessionLogs[0].status = 'active';
      }
    } else {
      const newSess = {
        id: 'sess_' + now,
        date: todayStr,
        start: earliestActiveSessionStart,
        end: now,
        durationMs: Math.max(60 * 1000, now - earliestActiveSessionStart),
        device: currentTabSession.device || 'Web Browser',
        status: 'active',
        source: 'auto'
      };
      history.push({ id: newSess.id, start: earliestActiveSessionStart, end: now, durationMs: Math.max(60 * 1000, now - earliestActiveSessionStart) });
      sessionLogs.unshift(newSess);
    }

    if (history.length > 150) history = history.slice(-150);
    if (sessionLogs.length > 300) sessionLogs = sessionLogs.slice(0, 300);

    const totalActiveMs24h = history.reduce((acc, h) => {
      const s = Math.max(h.start || threshold24h, threshold24h);
      const e = Math.min(h.end || now, now);
      return acc + Math.max(0, e - s);
    }, 0);

    const updated = {
      id: u.id || emailKey,
      email: u.email,
      name: u.name || u.email,
      role: u.role || 'user',
      avatar: u.avatar || (u.name ? u.name.slice(0, 2).toUpperCase() : 'US'),
      lastSeen: new Date(latestHeartbeat).toISOString(),
      lastActive: latestActivity,
      lastHeartbeat: latestHeartbeat,
      sessionStartTime: earliestActiveSessionStart,
      sessions: sessions,
      activeSessionsCount: activeSessions.length,
      todayDate: todayStr,
      history24h: history,
      sessionLogs: sessionLogs,
      activeMs24h: Math.max(60 * 1000, totalActiveMs24h),
      todayActiveMs: Math.max(60 * 1000, totalActiveMs24h),
      status: status,
      device: currentTabSession.device || 'Web Browser',
      ip: existing.ip || 'Local / Network'
    };

    this.userPresences[emailKey] = updated;

    try {
      if (typeof localStorage !== 'undefined') {
        safeLocalStorageSet('tts_user_presences_v2', this.userPresences);
      }
    } catch (_) {}

    return updated;
  }

  getOnlineUsers() {
    if (!this.userPresences || Object.keys(this.userPresences).length === 0) {
      try {
        const cached = (typeof localStorage !== 'undefined') ? (localStorage.getItem('tts_user_presences_v2') || localStorage.getItem('tts_user_presences')) : null;
        if (cached) this.userPresences = JSON.parse(cached);
      } catch (_) {}
    }
    if (!this.userPresences) return [];

    const now = Date.now();
    const result = [];
    const window24h = 24 * 60 * 60 * 1000;
    const threshold24h = now - window24h;

    const formatOnlineDuration = (ms) => {
      if (!ms || ms < 60000) return 'Just now';
      const totalMins = Math.floor(ms / 60000);
      const hours = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      if (hours > 0) {
        return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
      }
      return `${mins}m`;
    };

    const formatTimeAgo = (ms) => {
      if (!ms || ms < 60000) return 'just now';
      const mins = Math.floor(ms / 60000);
      if (mins < 60) return `${mins} min ago`;
      const hrs = Math.floor(mins / 60);
      if (hrs === 1) return '1 hr ago';
      if (hrs < 24) return `${hrs} hrs ago`;
      const days = Math.floor(hrs / 24);
      return days === 1 ? '1 day ago' : `${days} days ago`;
    };

    // Deduplicate strictly by unique User ID / email
    const userMap = new Map();

    Object.values(this.userPresences).forEach(p => {
      if (!p || !p.email) return;
      const emailKey = p.email.toLowerCase().trim();
      if (isLegacyBlockedEmail(emailKey) || /tech\s*tribe|oshadha/i.test(String(p.name || ''))) return;
      if (userMap.has(emailKey)) return;
      userMap.set(emailKey, p);

      const sessions = p.sessions && typeof p.sessions === 'object' ? Object.values(p.sessions) : [];

      // A user is online if ANY of their sessions sent a heartbeat in the last 90 seconds
      const activeSessions = sessions.filter(s => s && s.lastHeartbeat && (now - Number(s.lastHeartbeat) <= 90000));
      const hasActiveHeartbeat = activeSessions.length > 0 || (p.lastHeartbeat && (now - Number(p.lastHeartbeat) <= 90000));

      const latestHeartbeatTime = activeSessions.length > 0
        ? Math.max(...activeSessions.map(s => Number(s.lastHeartbeat || 0)))
        : Number(p.lastHeartbeat || p.lastActive || 0);

      const latestActivityTime = activeSessions.length > 0
        ? Math.max(...activeSessions.map(s => Number(s.lastActivity || s.lastHeartbeat || 0)))
        : Number(p.lastActive || p.lastHeartbeat || 0);

      const timeSinceActivity = now - latestActivityTime;

      let status = 'offline';
      let statusLabel = 'Offline';
      let timeLine = '';

      if (hasActiveHeartbeat) {
        if (timeSinceActivity <= 2 * 60 * 1000) {
          // Online: activity in the last 2 min
          status = 'online';
          statusLabel = 'Online';
          const sessionStart = Number(p.sessionStartTime || latestActivityTime || now);
          const durMs = Math.max(0, now - sessionStart);
          const durText = formatOnlineDuration(durMs);
          timeLine = durText === 'Just now' ? 'Online just now' : `Online for ${durText}`;
        } else {
          // Idle: no activity for 5+ min (or > 2 min)
          status = 'idle';
          statusLabel = 'Idle';
          const idleMs = Math.max(0, timeSinceActivity);
          const idleText = formatOnlineDuration(idleMs);
          timeLine = idleText === 'Just now' ? 'Idle just now' : `Idle for ${idleText}`;
        }
      } else {
        // Offline: no heartbeat in last 90s
        status = 'offline';
        statusLabel = 'Offline';
        const offlineMs = Math.max(0, now - (latestHeartbeatTime || latestActivityTime || now));
        timeLine = `Last seen ${formatTimeAgo(offlineMs)}`;
      }

      // Total active time today for hover tooltip ('Active today: 3h 20m')
      const totalTodayMs = Number(p.todayActiveMs || p.activeMs24h || 60000);
      const activeTodayText = formatOnlineDuration(totalTodayMs);
      const activeTodayTooltip = activeTodayText === 'Just now' ? 'Active today: Just now' : `Active today: ${activeTodayText}`;

      const activeSessionsCount = activeSessions.length;
      const devicesNote = activeSessionsCount > 1 ? `${activeSessionsCount} devices` : null;

      result.push({
        ...p,
        onlineStatus: status,
        statusLabel: statusLabel,
        timeLine: timeLine,
        activeTodayTooltip: activeTodayTooltip,
        devicesNote: devicesNote,
        activeSessionsCount: activeSessionsCount,
        lastActive: latestActivityTime,
        lastHeartbeat: latestHeartbeatTime,
        // Backward-compatible fields
        todayDurationLabel: activeTodayText,
        sessionDurationLabel: timeLine
      });
    });

    // Sort cards: online first, then idle, then offline
    const statusOrder = { online: 1, idle: 2, away: 2, offline: 3 };
    result.sort((a, b) => {
      const diff = (statusOrder[a.onlineStatus] || 99) - (statusOrder[b.onlineStatus] || 99);
      if (diff !== 0) return diff;
      return (b.lastActive || 0) - (a.lastActive || 0);
    });

    return result;
  }

  getUserSessionHistory(email) {
    if (!email) return { user: null, days: [], totalDurationMs: 0, totalSessions: 0 };
    const emailKey = String(email).toLowerCase().trim();

    if (!this.userPresences || Object.keys(this.userPresences).length === 0) {
      try {
        const cached = (typeof localStorage !== 'undefined') ? (localStorage.getItem('tts_user_presences_v2') || localStorage.getItem('tts_user_presences')) : null;
        if (cached) this.userPresences = JSON.parse(cached);
      } catch (_) {}
    }

    const p = (this.userPresences && this.userPresences[emailKey]) || {};
    const u = (this.users || []).find(usr => (usr.email || '').toLowerCase().trim() === emailKey) ||
      (this.currentUser && (this.currentUser.email || '').toLowerCase().trim() === emailKey ? this.currentUser : { email: emailKey, name: p.name || emailKey, role: p.role || 'user' });

    const now = Date.now();
    const todayDate = new Date();
    const todayStr = todayDate.toISOString().split('T')[0];

    // Read real session logs and purge legacy mock/fake sessions
    let rawLogs = Array.isArray(p.sessionLogs) ? [...p.sessionLogs] : [];

    // Real Data Only:
    // 1. Keep manual logs (source === 'manual')
    // 2. Keep real logs recorded today (date === todayStr)
    // 3. Drop legacy auto mock sessions (fixed 08:30 or 14:00 or past dates)
    let logs = rawLogs.filter(s => {
      if (s.source === 'manual') return true;
      if (s.date === todayStr) {
        // Exclude legacy hardcoded mock morning session (08:30 to 12:45)
        const sDate = new Date(Number(s.start || 0));
        const eDate = new Date(Number(s.end || 0));
        if (sDate.getHours() === 8 && sDate.getMinutes() === 30 && eDate.getHours() === 12 && eDate.getMinutes() === 45) {
          return false;
        }
        return true;
      }
      return false; // Direct user directive: previous things don't calculate, calculate from today
    });

    const isOnline = p.lastHeartbeat && (now - Number(p.lastHeartbeat) <= 90000);

    // If currently online, track real live active session starting from actual sessionStartTime or heartbeat
    if (isOnline) {
      const activeStart = Number(p.sessionStartTime || p.lastHeartbeat || now);
      const activeIdx = logs.findIndex(s => s.status === 'active' || s.isCurrent);
      if (activeIdx !== -1) {
        logs[activeIdx] = {
          ...logs[activeIdx],
          end: now,
          durationMs: Math.max(60000, now - Number(logs[activeIdx].start || activeStart)),
          status: 'active'
        };
      } else {
        logs.unshift({
          id: 'sess_active_' + activeStart,
          date: todayStr,
          start: activeStart,
          end: now,
          durationMs: Math.max(60000, now - activeStart),
          device: p.device || 'Windows PC (Chrome)',
          ip: p.ip || 'Local / Network',
          status: 'active',
          isCurrent: true,
          source: 'auto'
        });
      }
    }

    // Save cleaned real logs back to store
    if (this.userPresences && this.userPresences[emailKey]) {
      this.userPresences[emailKey].sessionLogs = logs;
      try {
        if (typeof localStorage !== 'undefined') {
          safeLocalStorageSet('tts_user_presences_v2', this.userPresences);
        }
      } catch (_) {}
    }

    logs.sort((a, b) => Number(b.start || 0) - Number(a.start || 0));

    // Group logs by Date
    const daysMap = new Map();
    let totalAllTimeMs = 0;

    logs.forEach(session => {
      const dur = Number(session.durationMs || (session.end && session.start ? session.end - session.start : 0));
      totalAllTimeMs += dur;
      const d = session.date || (session.start ? new Date(session.start).toISOString().split('T')[0] : todayStr);
      if (!daysMap.has(d)) {
        daysMap.set(d, {
          date: d,
          sessions: [],
          totalDayMs: 0
        });
      }
      const dayObj = daysMap.get(d);
      dayObj.sessions.push(session);
      dayObj.totalDayMs += dur;
    });

    const days = Array.from(daysMap.values());

    return {
      user: {
        id: u.id || emailKey,
        name: u.name || p.name || emailKey,
        email: emailKey,
        role: u.role || p.role || 'user',
        avatar: u.avatar || p.avatar || (u.name ? u.name.slice(0, 2).toUpperCase() : 'US'),
        onlineStatus: isOnline ? 'online' : (p.onlineStatus || 'offline'),
        lastSeen: p.lastSeen,
        device: p.device || 'Windows PC'
      },
      days: days,
      totalDurationMs: totalAllTimeMs,
      totalSessions: logs.length
    };
  }

    saveUserSession(email, sessionData) {
    if (!email || !sessionData) return false;
    const emailKey = String(email).toLowerCase().trim();
    if (!this.userPresences) this.userPresences = {};
    if (!this.userPresences[emailKey]) {
      this.userPresences[emailKey] = { email: emailKey, name: emailKey, sessionLogs: [] };
    }
    const p = this.userPresences[emailKey];
    if (!Array.isArray(p.sessionLogs)) p.sessionLogs = [];

    const startMs = Number(sessionData.start);
    const endMs = Number(sessionData.end);
    const durationMs = Math.max(60000, endMs - startMs);
    const dateStr = sessionData.date || new Date(startMs).toISOString().split('T')[0];

    const sessionEntry = {
      id: sessionData.id || ('sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6)),
      date: dateStr,
      start: startMs,
      end: endMs,
      durationMs: durationMs,
      device: sessionData.device || p.device || 'Windows PC',
      notes: sessionData.notes || '',
      status: sessionData.status || 'completed',
      source: sessionData.source || 'manual'
    };

    const existingIdx = p.sessionLogs.findIndex(s => s.id === sessionEntry.id);
    if (existingIdx !== -1) {
      p.sessionLogs[existingIdx] = { ...p.sessionLogs[existingIdx], ...sessionEntry };
    } else {
      p.sessionLogs.unshift(sessionEntry);
    }

    // Recalculate today's active ms
    const todayStr = new Date().toISOString().split('T')[0];
    const todaySessions = p.sessionLogs.filter(s => s.date === todayStr);
    const todayTotal = todaySessions.reduce((acc, s) => acc + (Number(s.durationMs) || 0), 0);
    p.todayActiveMs = todayTotal;
    p.activeMs24h = todayTotal;

    try {
      if (typeof localStorage !== 'undefined') {
        safeLocalStorageSet('tts_user_presences_v2', this.userPresences);
      }
    } catch (_) {}

    this.notify();
    return sessionEntry;
  }

  deleteUserSession(email, sessionId) {
    if (!email || !sessionId) return false;
    const emailKey = String(email).toLowerCase().trim();
    if (!this.userPresences || !this.userPresences[emailKey]) return false;
    const p = this.userPresences[emailKey];
    if (!Array.isArray(p.sessionLogs)) return false;

    p.sessionLogs = p.sessionLogs.filter(s => s.id !== sessionId);

    const todayStr = new Date().toISOString().split('T')[0];
    const todaySessions = p.sessionLogs.filter(s => s.date === todayStr);
    const todayTotal = todaySessions.reduce((acc, s) => acc + (Number(s.durationMs) || 0), 0);
    p.todayActiveMs = todayTotal;
    p.activeMs24h = todayTotal;

    try {
      if (typeof localStorage !== 'undefined') {
        safeLocalStorageSet('tts_user_presences_v2', this.userPresences);
      }
    } catch (_) {}

    this.notify();
    return true;
  }

  clearAuditLogs() {
    this.auditLogs = [];
    this.logAuditAction('CLEAR_LOGS', 'Super Admin cleared system audit log history', 'Security & Access');
  }
}

export const store = new Store();
export { dbEngine, getFirebaseStatus };


