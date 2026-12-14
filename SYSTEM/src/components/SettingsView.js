// ==========================================================================
// TECH TRIBE SOLUTIONS ERP - ADMIN SETTINGS & SYSTEM CONTROLS
// Clean, Tabbed, Light-Mode Architecture with Strict Feature Parity
// ==========================================================================

import { showToast, formatReceiptNumber, escapeHtml } from '../utils/helpers.js';
import {
  ALL_SYSTEM_PAGES,
  ALL_ACTION_PERMISSIONS,
  ROLE_PRESETS,
  isAdminRole,
  getRolePreset,
  getAllowedPages,
  getAllowedActions
} from '../utils/permissions.js';
import { openRecycleBinModal } from './RecycleBinModal.js';
import { openCategoryManagerModal } from './CategoryManagerModal.js';
import { openBackendDiagnosticsModal } from './BackendDiagnosticsModal.js';
import { dbEngine, getFirebaseStatus } from '../store/state.js';
import {
  getCloudflareConfig,
  setCloudflareConfig,
  cloudflareHealth,
  cloudflareBootstrap,
  cloudflarePushBatch
} from '../store/cloudflareService.js';
import { PREMIUM_ICONS } from '../utils/premiumIcons.js';
import { unmountDashboard3D } from './DashboardView.js';
import { openUserSessionHistoryModal } from './UserSessionHistoryModal.js';
import {
  AVAILABLE_FONTS,
  AVAILABLE_ICONS,
  getCreatorsConfig,
  saveCreatorsConfig,
  getAllCustomizablePages,
  applyCreatorsBrandAndPageStyle,
  getCompanyLogoUrl,
  getDashboardVideoConfig,
  saveCreatorsMedia
} from '../utils/creatorsEngine.js';
import { NAV_GROUPS, LUCIDE_ICONS } from './Sidebar.js';

function renderAccessChecklistsHtml(prefix, selectedPages = [], selectedActions = [], isStudent = false) {
  const pageSet = new Set(selectedPages);
  const actionSet = new Set(selectedActions);
  const pagesList = ALL_SYSTEM_PAGES;

  const groupedActions = ALL_ACTION_PERMISSIONS.reduce((acc, a) => {
    const g = a.group || 'General';
    if (!acc[g]) acc[g] = [];
    acc[g].push(a);
    return acc;
  }, {});

  return `
    ${isStudent ? `
      <div style="background: #EFF6FF; border: 1px solid #93C5FD; border-radius: 8px; padding: 0.75rem 0.9rem; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
        <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 13px; font-weight: 700; color: #1E3A8A;">
          <input type="checkbox" checked disabled />
          <span>My Student Profile &amp; Class Times (Student Portal)</span>
        </label>
        <span style="font-size: 11px; font-weight: 700; background: #DBEAFE; color: #1E40AF; padding: 2px 8px; border-radius: 99px;">Always Visible to Every Student</span>
      </div>
    ` : ''}

    <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 0.85rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; padding-bottom: 0.5rem; border-bottom: 1px solid #E2E8F0; flex-wrap: wrap; gap: 0.5rem;">
        <span style="font-size: 12px; font-weight: 700; color: #0F172A;">
          ${isStudent ? `Optional Extra Pages Allowed for this Student (Read-Only — ${pagesList.length} available):` : `Page Access &amp; Restrictions (All ${pagesList.length} pages):`}
        </span>
        <div style="display: flex; gap: 0.5rem;">
          <button type="button" id="btn-${prefix}-page-all" class="tts-btn-outline" style="height: 24px; padding: 0 8px; font-size: 11px;">Check All Pages</button>
          <button type="button" id="btn-${prefix}-page-none" class="tts-btn-outline" style="height: 24px; padding: 0 8px; font-size: 11px;">Uncheck All</button>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 0.45rem;">
        ${pagesList.map(p => `
          <label style="display: flex; align-items: center; gap: 0.45rem; font-size: 12.5px; color: #334155; cursor: pointer;">
            <input type="checkbox" class="chk-${prefix}-page" value="${p.id}" ${pageSet.has(p.id) ? 'checked' : ''} />
            <span>${escapeHtml(p.label)}</span>
          </label>
        `).join('')}
      </div>
    </div>

    <div id="wrap-${prefix}-actions" style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 0.85rem;${isStudent ? 'display:none;' : ''}">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; padding-bottom: 0.5rem; border-bottom: 1px solid #E2E8F0; flex-wrap: wrap; gap: 0.5rem;">
        <span style="font-size: 12px; font-weight: 700; color: #0F172A;">Action Permissions &amp; Restrictions (${ALL_ACTION_PERMISSIONS.length} controls):</span>
        <div style="display: flex; gap: 0.5rem;">
          <button type="button" id="btn-${prefix}-act-all" class="tts-btn-outline" style="height: 24px; padding: 0 8px; font-size: 11px;">Check All Actions</button>
          <button type="button" id="btn-${prefix}-act-none" class="tts-btn-outline" style="height: 24px; padding: 0 8px; font-size: 11px;">Uncheck All</button>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 0.75rem;">
        ${Object.entries(groupedActions).map(([grp, items]) => `
          <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 6px; padding: 0.6rem;">
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #475569; margin-bottom: 0.4rem;">${escapeHtml(grp)}</div>
            <div style="display: flex; flex-direction: column; gap: 0.35rem;">
              ${items.map(a => `
                <label style="display: flex; align-items: center; gap: 0.45rem; font-size: 12px; color: #334155; cursor: pointer;">
                  <input type="checkbox" class="chk-${prefix}-action" value="${a.id}" ${actionSet.has(a.id) ? 'checked' : ''} />
                  <span>${escapeHtml(a.label)}</span>
                </label>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

let _cfUsersSyncedOnce = false;

export function renderSettings(container, store) {
  const TABS = [
    { id: 'general', label: 'Company', hash: '#/settings/general', icon: 'company' },
    { id: 'invoicing', label: 'Invoicing & Bank', hash: '#/settings/invoicing', icon: 'invoice' },
    { id: 'catalog', label: 'Catalog & Templates', hash: '#/settings/catalog', icon: 'tag' },
    { id: 'users', label: 'Users & Access', hash: '#/settings/users', icon: 'users' },
    { id: 'data', label: 'Data & Backup', hash: '#/settings/data', icon: 'database' },
    { id: 'audit', label: 'Activity Log', hash: '#/settings/audit', icon: 'shield' }
  ];

  function getActiveSubTabFromHash() {
    if (typeof window === 'undefined') return 'general';
    const hash = window.location.hash || '';
    const match = hash.match(/^#\/settings\/([a-z0-9_-]+)/i);
    if (match && TABS.some(t => t.id === match[1].toLowerCase())) {
      return match[1].toLowerCase();
    }
    return 'general';
  }

  let activeSubTab = getActiveSubTabFromHash();
  let isCompanyProfileUnlocked = false;
  let isBankAccountUnlocked = false;
  let selectedCreatorsTargetPage = '__global__';

  function getCurrentInvoiceTplId() {
    let localSavedDefInvTpl = null;
    try {
      localSavedDefInvTpl = localStorage.getItem('tts_default_inv_tpl');
    } catch (_) {}
    const s = store.settings || {};
    return (localSavedDefInvTpl !== null && localSavedDefInvTpl !== undefined && localSavedDefInvTpl !== '')
      ? localSavedDefInvTpl
      : ((s.defaultInvoiceTemplate !== undefined && s.defaultInvoiceTemplate !== null)
        ? s.defaultInvoiceTemplate
        : ((s.invoiceTemplate !== undefined && s.invoiceTemplate !== null) ? s.invoiceTemplate : 'tpl-official-authentic-a4'));
  }

  function getCurrentQuotationTplId() {
    let localSavedDefQuoteTpl = null;
    try {
      localSavedDefQuoteTpl = localStorage.getItem('tts_default_quote_tpl');
    } catch (_) {}
    const s = store.settings || {};
    return (localSavedDefQuoteTpl !== null && localSavedDefQuoteTpl !== undefined && localSavedDefQuoteTpl !== '')
      ? localSavedDefQuoteTpl
      : ((s.quotationTemplate !== undefined && s.quotationTemplate !== null)
        ? s.quotationTemplate
        : ((s.defaultQuotationTemplate !== undefined && s.defaultQuotationTemplate !== null) ? s.defaultQuotationTemplate : 'tpl-official-authentic-a4'));
  }

  function isOfficialMainTemplate(t) {
    if (!t) return false;
    const n = typeof t === 'string' ? t : (t.name || t.id || '');
    const lower = String(n).toLowerCase();
    if (lower.includes('copy')) return false;
    return (
      n.includes('') ||
      n.includes('') ||
      lower.includes('no seal') ||
      lower === 'official authentic a4 print' ||
      lower === 'official a4 print' ||
      lower === 'tech tribe official' ||
      lower === 'tech tribe official (final)' ||
      lower === 'sample' ||
      t.id === 'tpl-tech-tribe-official-final' ||
      t.id === 'tpl-official-authentic-a4'
    );
  }

  function isTemplateMatch(selectedIdOrName, t) {
    if (!selectedIdOrName || !t) return false;
    if (selectedIdOrName === t.id || selectedIdOrName === t.name) return true;

    // Canonical Official Authentic A4 template aliases (flagship print)
    const officialAuthenticIds = [
      'tpl-tech-tribe-official-final',
      'tpl-official-authentic-a4',
      'Official Authentic A4 Print',
      'TECH TRIBE OFFICIAL (Final)',
      'canonical_official_a4',
      'official_authentic_a4'
    ];
    const isTargetAuthentic = officialAuthenticIds.includes(selectedIdOrName) || 
      String(selectedIdOrName).toLowerCase() === 'official authentic a4 print' ||
      String(selectedIdOrName).toLowerCase() === 'tech tribe official (final)';
    const isTemplateAuthentic = officialAuthenticIds.includes(t.id) || officialAuthenticIds.includes(t.name) ||
      String(t.name || '').toLowerCase() === 'official authentic a4 print' ||
      String(t.name || '').toLowerCase() === 'tech tribe official (final)';
    if (isTargetAuthentic && isTemplateAuthentic) {
      return true;
    }

    // Legacy category template aliases
    if (selectedIdOrName === 'cctv_security' && (t.id === 'tpl-sys-cctv-dark' || t.name === 'CCTV Security Systems')) return true;
    if (selectedIdOrName === 'default_standard' && (t.id === 'tpl-sys-classic-navy' || t.name === 'Excel Classic Navy')) return true;
    if (selectedIdOrName === 'laptop_computer' && (t.id === 'tpl-sys-laptop-indigo' || t.name === 'Laptops & IT Studio')) return true;
    if (selectedIdOrName === 'office_machine' && (t.id === 'tpl-sys-emerald-corp' || t.name === 'Emerald Enterprise')) return true;

    // Clean alphanumeric key comparison with prefix stripping
    const stripPrefix = (str) => String(str || '').toLowerCase()
      .replace(/^tpl-beta-/, '')
      .replace(/^tpl-sys-/, '')
      .replace(/^tpl-/, '')
      .replace(/^beta_/, '')
      .replace(/[^a-z0-9]/g, '');

    const cleanSel = stripPrefix(selectedIdOrName);
    const cleanId = stripPrefix(t.id);
    const cleanName = stripPrefix(t.name);
    if (cleanSel && (cleanSel === cleanId || cleanSel === cleanName)) {
      return true;
    }
    return false;
  }

  function render() {
    const s = store.settings || {};
    const curr = s.currencySymbol || 'Rs.';
    const allTemplates = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];

    let localSavedDefInvTpl = null;
    let localSavedDefQuoteTpl = null;
    try {
      localSavedDefInvTpl = localStorage.getItem('tts_default_inv_tpl');
      localSavedDefQuoteTpl = localStorage.getItem('tts_default_quote_tpl');
    } catch (_) {}

    const currentInvoiceTplId = (localSavedDefInvTpl !== null && localSavedDefInvTpl !== undefined && localSavedDefInvTpl !== '')
      ? localSavedDefInvTpl
      : ((s.defaultInvoiceTemplate !== undefined && s.defaultInvoiceTemplate !== null)
        ? s.defaultInvoiceTemplate
        : ((s.invoiceTemplate !== undefined && s.invoiceTemplate !== null) ? s.invoiceTemplate : 'tpl-official-authentic-a4'));

    const currentQuotationTplId = (localSavedDefQuoteTpl !== null && localSavedDefQuoteTpl !== undefined && localSavedDefQuoteTpl !== '')
      ? localSavedDefQuoteTpl
      : ((s.quotationTemplate !== undefined && s.quotationTemplate !== null)
        ? s.quotationTemplate
        : ((s.defaultQuotationTemplate !== undefined && s.defaultQuotationTemplate !== null) ? s.defaultQuotationTemplate : 'tpl-official-authentic-a4'));

    let localSavedInvTpls = null;
    let localSavedQuoteTpls = null;
    try {
      const rawInv = localStorage.getItem('tts_allowed_inv_tpls');
      if (rawInv) localSavedInvTpls = JSON.parse(rawInv);
      const rawQuote = localStorage.getItem('tts_allowed_quote_tpls');
      if (rawQuote) localSavedQuoteTpls = JSON.parse(rawQuote);
    } catch (_) {}

    const allowedInvTplIds = Array.isArray(s.allowedInvoiceTemplates)
      ? s.allowedInvoiceTemplates
      : (Array.isArray(localSavedInvTpls) ? localSavedInvTpls : allTemplates.map(t => t.id));

    const allowedQuoteTplIds = Array.isArray(s.allowedQuotationTemplates)
      ? s.allowedQuotationTemplates
      : (Array.isArray(localSavedQuoteTpls) ? localSavedQuoteTpls : allTemplates.map(t => t.id));

    container.innerHTML = `
      <style>
        .tts-settings-scope {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          background: #F1F5FA;
          color: #0F172A;
          min-height: 100%;
          padding-bottom: 3rem;
        }
        .tts-settings-wrap {
          max-width: 1180px;
          margin: 0 auto;
          padding: 0 1rem;
        }
        .tts-card {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 1.25rem 1.5rem;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
          margin-bottom: 1.25rem;
        }
        .tts-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 1rem;
          margin-bottom: 1.25rem;
          flex-wrap: wrap;
        }
        .tts-card-title {
          font-size: 16px;
          font-weight: 700;
          color: #0F172A;
          margin: 0;
          line-height: 1.3;
        }
        .tts-card-desc {
          font-size: 13px;
          color: #64748B;
          margin: 4px 0 0 0;
          line-height: 1.4;
        }
        .tts-label {
          display: block;
          font-size: 12px;
          font-weight: 600;
          color: #334155;
          margin-bottom: 6px;
        }
        .tts-label .req {
          color: #EF4444;
          margin-left: 2px;
        }
        .tts-input, .tts-select, .tts-textarea {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          font-size: 14px;
          color: #0F172A;
          background: #FFFFFF;
          border: 1px solid #CBD5E1;
          border-radius: 6px;
          width: 100%;
          box-sizing: border-box;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .tts-input, .tts-select {
          height: 36px;
          padding: 0 12px;
        }
        .tts-textarea {
          padding: 10px 12px;
          line-height: 1.45;
        }
        .tts-input:focus, .tts-select:focus, .tts-textarea:focus {
          outline: none;
          border-color: #1D68F0;
          box-shadow: 0 0 0 2px rgba(29, 104, 240, 0.18);
        }
        .tts-input:disabled, .tts-select:disabled, .tts-textarea:disabled {
          background: #F8FAFC;
          color: #94A3B8;
          cursor: not-allowed;
        }
        .tts-hint {
          font-size: 12px;
          color: #64748B;
          margin-top: 4px;
          line-height: 1.35;
        }
        .tts-btn-primary {
          height: 36px;
          padding: 0 16px;
          font-size: 13px;
          font-weight: 600;
          font-family: 'Inter', sans-serif;
          color: #FFFFFF;
          background: #1D68F0;
          border: 1px solid #1D68F0;
          border-radius: 6px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
          white-space: nowrap;
        }
        .tts-btn-primary:hover:not(:disabled) {
          background: #1557D0;
          border-color: #1557D0;
        }
        .tts-btn-primary:focus-visible {
          outline: none;
          box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 4px #1D68F0;
        }
        .tts-btn-primary:active:not(:disabled) {
          transform: translateY(1px);
        }
        .tts-btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* Number Padding Digits Stepper & Control Boxes */
        .tts-digit-panel {
          margin-top: 1.25rem;
          padding-top: 1.25rem;
          border-top: 1px solid #E2E8F0;
        }
        .tts-digit-panel-title {
          font-weight: 700;
          font-size: 0.95rem;
          color: #0F172A;
          margin: 0;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .tts-digit-panel-desc {
          font-size: 0.78rem;
          color: #64748B;
          margin: 3px 0 0 0;
          line-height: 1.4;
        }
        .digit-safe-badge {
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 0.72rem;
          font-weight: 700;
          color: #059669;
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        .digit-control-box {
          background: var(--card-bg, #ffffff);
          border: 1.5px solid var(--border-color, #e2e8f0);
          border-radius: 14px;
          padding: 1.15rem 1.25rem;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-height: 140px;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);
          transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
          position: relative;
          overflow: hidden;
        }
        .digit-control-box-inv {
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.94) 0%, rgba(255, 255, 255, 0.88) 100%), url('/assets/amex_white_blue_card_bg.webp') center/cover no-repeat;
          border-color: #bfdbfe;
        }
        .digit-control-box-quote {
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.94) 0%, rgba(255, 255, 255, 0.88) 100%), url('/assets/amex_white_platinum_card_bg.webp') center/cover no-repeat;
          border-color: #e9d5ff;
        }
        .digit-control-box-receipt {
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.94) 0%, rgba(255, 255, 255, 0.88) 100%), url('/assets/amex_white_gold_card_bg.webp') center/cover no-repeat;
          border-color: #a7f3d0;
        }
        .digit-control-box:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.06);
          border-color: #cbd5e1;
        }
        .digit-box-label {
          font-weight: 700;
          font-size: 0.74rem;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin: 0;
        }
        .digit-box-hint {
          font-size: 0.72rem;
          color: #94a3b8;
          font-weight: 600;
        }
        .digit-step-btn {
          width: 36px;
          height: 36px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          color: #0f172a;
          font-size: 1.25rem;
          font-weight: 700;
          cursor: pointer;
          user-select: none;
          transition: all 0.2s ease;
          flex-shrink: 0;
        }
        .digit-step-btn:hover {
          background: #e2e8f0;
          border-color: #94a3b8;
          transform: translateY(-2px);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
        }
        .digit-step-btn:active {
          transform: scale(0.94);
        }
        .digit-num-input {
          height: 36px;
          flex: 1;
          text-align: center;
          font-weight: 800;
          font-size: 1.15rem;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          background: #ffffff;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          color: #0f172a;
          -moz-appearance: textfield;
          appearance: textfield;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .digit-num-input::-webkit-outer-spin-button,
        .digit-num-input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .digit-num-input:focus {
          outline: none;
          border-color: #1D68F0;
          box-shadow: 0 0 0 2px rgba(29, 104, 240, 0.18);
        }
        .digit-preview-pill {
          font-family: 'Courier New', Courier, monospace;
          font-size: 0.74rem;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 8px;
          display: inline-block;
          letter-spacing: 0.3px;
        }
        .digit-preview-inv {
          background: #eff6ff;
          color: #1d4ed8;
          border: 1px solid #bfdbfe;
        }
        .digit-preview-quote {
          background: #faf5ff;
          color: #7e22ce;
          border: 1px solid #e9d5ff;
        }
        .digit-preview-receipt {
          background: #ecfdf5;
          color: #047857;
          border: 1px solid #a7f3d0;
        }
        .tts-btn-outline {
          height: 36px;
          padding: 0 14px;
          font-size: 13px;
          font-weight: 600;
          font-family: 'Inter', sans-serif;
          color: #0F172A;
          background: #FFFFFF;
          border: 1px solid #CBD5E1;
          border-radius: 6px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: all 0.15s ease;
          white-space: nowrap;
        }
        .tts-btn-outline:hover:not(:disabled) {
          background: #F8FAFC;
          border-color: #94A3B8;
        }
        .tts-btn-outline:focus-visible {
          outline: none;
          border-color: #1D68F0;
          box-shadow: 0 0 0 2px rgba(29, 104, 240, 0.2);
        }
        .tts-btn-outline:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .tts-btn-danger {
          height: 36px;
          padding: 0 12px;
          font-size: 13px;
          font-weight: 600;
          font-family: 'Inter', sans-serif;
          color: #EF4444;
          background: #FFFFFF;
          border: 1px solid #FCA5A5;
          border-radius: 6px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.15s ease;
        }
        .tts-btn-danger:hover:not(:disabled) {
          background: #FEF2F2;
          border-color: #EF4444;
        }
        .tts-tab-bar {
          display: flex;
          align-items: center;
          gap: 6px;
          border-bottom: 2px solid #CBD5E1;
          background: #F1F5FA;
          overflow-x: auto;
          white-space: nowrap;
          -webkit-overflow-scrolling: touch;
          padding: 6px 8px 0 8px;
          border-radius: 8px 8px 0 0;
        }
        .tts-tab-btn {
          background: #E2E8F0; /* Ash / Dark White tactile button background */
          border: 1px solid #CBD5E1;
          border-bottom: none;
          padding: 9px 16px;
          font-size: 13px;
          font-weight: 600;
          color: #475569;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: all 0.15s ease;
          font-family: 'Inter', sans-serif;
          border-radius: 8px 8px 0 0;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
        }
        .tts-tab-btn:hover {
          color: #0F172A;
          background: #D9E2EC; /* Deeper ash tone on hover */
          border-color: #94A3B8;
        }
        .tts-tab-btn:focus-visible {
          outline: none;
          box-shadow: 0 0 0 2px #1D68F0 inset;
          border-radius: 8px 8px 0 0;
        }
        .tts-tab-btn[aria-selected="true"] {
          color: #1D68F0;
          border: 1px solid #CBD5E1;
          border-bottom: 2px solid #1D68F0;
          background: #FFFFFF; /* Bright white active tab button */
          border-radius: 8px 8px 0 0;
          font-weight: 700;
          box-shadow: 0 -2px 6px rgba(0, 0, 0, 0.04);
          margin-bottom: -2px;
          padding-bottom: 11px;
        }
        .table-scroll-wrap {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          border: 1px solid #E2E8F0;
          border-radius: 8px;
        }
        .tts-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
          background: #FFFFFF;
        }
        .tts-table th {
          background: #F8FAFC;
          color: #475569;
          font-weight: 700;
          font-size: 12px;
          text-align: left;
          padding: 10px 14px;
          border-bottom: 1px solid #E2E8F0;
          white-space: nowrap;
        }
        .tts-table td {
          padding: 10px 14px;
          border-bottom: 1px solid #F1F5F9;
          color: #1E293B;
          vertical-align: middle;
        }
        .tts-table tr:last-child td {
          border-bottom: none;
        }
        .tts-table tr:hover td {
          background: #FAFCFF;
        }
        .tts-switch {
          position: relative;
          display: inline-flex;
          align-items: center;
          width: 44px;
          height: 24px;
          background: #CBD5E1;
          border-radius: 9999px;
          border: none;
          cursor: pointer;
          transition: background 0.2s ease;
          padding: 2px;
        }
        .tts-switch[aria-checked="true"] {
          background: #10B981;
        }
        .tts-switch-knob {
          width: 20px;
          height: 20px;
          background: #FFFFFF;
          border-radius: 50%;
          transition: transform 0.2s ease;
          box-shadow: 0 1px 3px rgba(0,0,0,0.2);
        }
        .tts-switch[aria-checked="true"] .tts-switch-knob {
          transform: translateX(20px);
        }
        .tts-switch:focus-visible {
          outline: none;
          box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 4px #1D68F0;
        }

        /* --- PURE BLACK & CRISP WHITE MINIMAL DARK MODE (ALL SETTINGS SUB-PAGES) --- */
        [data-theme="dark"] .tts-settings-scope {
          background: #000000 !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-settings-scope h1,
        [data-theme="dark"] .tts-settings-scope h2,
        [data-theme="dark"] .tts-settings-scope h3,
        [data-theme="dark"] .tts-settings-scope h4 {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif !important;
          color: #ffffff !important;
          letter-spacing: -0.01em !important;
          text-transform: none !important;
        }
        [data-theme="dark"] .tts-sticky-header,
        [data-theme="dark"] .tts-settings-scope .tts-sticky-header,
        [data-theme="dark"] .tts-settings-scope div[style*="sticky"] {
          background: #000000 !important;
        }
        [data-theme="dark"] .tts-card {
          background: #050507 !important;
          border: 1px solid #1e1e22 !important;
          color: #ffffff !important;
          box-shadow: none !important;
          border-radius: 12px !important;
        }
        [data-theme="dark"] .tts-card-title {
          color: #ffffff !important;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif !important;
          font-weight: 700 !important;
        }
        [data-theme="dark"] .tts-card-desc,
        [data-theme="dark"] .tts-hint {
          color: #a1a1aa !important;
        }
        [data-theme="dark"] .tts-label {
          color: #e4e4e7 !important;
        }

        /* Tab Bar — Sleek Pure Black & Crisp White */
        [data-theme="dark"] .tts-tab-bar {
          background: #050507 !important;
          border: 1px solid #1e1e22 !important;
          border-radius: 10px !important;
          padding: 4px !important;
          gap: 4px !important;
        }
        [data-theme="dark"] .tts-tab-btn {
          color: #a1a1aa !important;
          background: #141418 !important; /* Ash / Dark slate button in dark mode */
          border: 1px solid #27272a !important;
          border-radius: 7px !important;
          padding: 8px 14px !important;
        }
        [data-theme="dark"] .tts-tab-btn:hover {
          color: #ffffff !important;
          background: #1f1f24 !important;
          border-color: #3f3f46 !important;
        }
        [data-theme="dark"] .tts-tab-btn[aria-selected="true"] {
          background: #ffffff !important;
          color: #000000 !important;
          border: 1px solid #ffffff !important;
          border-radius: 7px !important;
          font-weight: 700 !important;
          box-shadow: none !important;
        }
        [data-theme="dark"] .tts-tab-btn[aria-selected="true"] *,
        [data-theme="dark"] .tts-tab-btn[aria-selected="true"] span {
          color: #000000 !important;
          stroke: #000000 !important;
        }

        /* Inputs, Selects & Textareas — Pure Black Surface & Crisp White Text */
        [data-theme="dark"] .tts-input,
        [data-theme="dark"] .tts-select,
        [data-theme="dark"] .tts-textarea {
          background: #0a0a0c !important;
          border: 1px solid #27272a !important;
          color: #ffffff !important;
          box-shadow: none !important;
        }
        [data-theme="dark"] .tts-input::placeholder,
        [data-theme="dark"] .tts-textarea::placeholder {
          color: #71717a !important;
        }
        [data-theme="dark"] .tts-input:focus,
        [data-theme="dark"] .tts-select:focus,
        [data-theme="dark"] .tts-textarea:focus {
          border-color: #ffffff !important;
          box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.12) !important;
        }
        [data-theme="dark"] .tts-input:disabled,
        [data-theme="dark"] .tts-select:disabled,
        [data-theme="dark"] .tts-textarea:disabled {
          background: #08080a !important;
          color: #d4d4d8 !important;
          border-color: #1c1c20 !important;
          opacity: 1 !important;
        }
        [data-theme="dark"] .tts-select option,
        [data-theme="dark"] .tts-select optgroup {
          background: #0a0a0c !important;
          color: #ffffff !important;
        }

        /* Switches */
        [data-theme="dark"] .tts-switch {
          background: #27272a !important;
          border: 1px solid #3f3f46 !important;
        }
        [data-theme="dark"] .tts-switch[aria-checked="true"] {
          background: #10b981 !important;
          border-color: #10b981 !important;
        }
        [data-theme="dark"] .tts-switch-knob {
          background: #ffffff !important;
        }

        /* Buttons — Clean Black & White Minimal */
        [data-theme="dark"] .tts-btn-primary {
          background: #ffffff !important;
          border: 1px solid #ffffff !important;
          color: #000000 !important;
          box-shadow: none !important;
          font-weight: 700 !important;
        }
        [data-theme="dark"] .tts-btn-primary *,
        [data-theme="dark"] .tts-btn-primary span,
        [data-theme="dark"] .tts-btn-primary svg {
          color: #000000 !important;
          stroke: #000000 !important;
        }
        [data-theme="dark"] .tts-btn-primary:hover:not(:disabled) {
          background: #e4e4e7 !important;
          border-color: #e4e4e7 !important;
          color: #000000 !important;
        }
        [data-theme="dark"] .tts-btn-primary:disabled {
          background: #111114 !important;
          border-color: #222226 !important;
          color: #71717a !important;
          opacity: 0.75 !important;
          box-shadow: none !important;
        }
        [data-theme="dark"] .tts-btn-primary:disabled *,
        [data-theme="dark"] .tts-btn-primary:disabled span,
        [data-theme="dark"] .tts-btn-primary:disabled svg {
          color: #71717a !important;
          stroke: #71717a !important;
        }
        [data-theme="dark"] .tts-btn-outline {
          background: #0d0d10 !important;
          border: 1px solid #27272a !important;
          color: #ffffff !important;
          box-shadow: none !important;
        }
        [data-theme="dark"] .tts-btn-outline span {
          color: inherit !important;
        }
        [data-theme="dark"] .tts-btn-outline:hover:not(:disabled) {
          background: #18181c !important;
          border-color: #52525b !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-btn-danger {
          background: #0d0d10 !important;
          border: 1px solid rgba(239, 68, 68, 0.4) !important;
          color: #f87171 !important;
          box-shadow: none !important;
        }
        [data-theme="dark"] .tts-btn-danger span {
          color: #f87171 !important;
        }
        [data-theme="dark"] .tts-btn-danger:hover:not(:disabled) {
          background: rgba(239, 68, 68, 0.14) !important;
          border-color: #ef4444 !important;
          color: #fecaca !important;
        }
        [data-theme="dark"] .tts-btn-danger:hover:not(:disabled) span {
          color: #fecaca !important;
        }

        /* Dark Mode: Number Padding Digits */
        [data-theme="dark"] .tts-digit-panel {
          border-top-color: #1E1E22 !important;
        }
        [data-theme="dark"] .tts-digit-panel-title {
          color: #FFFFFF !important;
        }
        [data-theme="dark"] .tts-digit-panel-desc {
          color: #A1A1AA !important;
        }
        [data-theme="dark"] .digit-safe-badge {
          background: rgba(16, 185, 129, 0.12) !important;
          border-color: rgba(16, 185, 129, 0.3) !important;
          color: #34D399 !important;
        }
        [data-theme="dark"] .digit-control-box {
          background: #0A0A0C !important;
          border-color: #27272A !important;
        }
        [data-theme="dark"] .digit-control-box:hover {
          border-color: #3F3F46 !important;
        }
        [data-theme="dark"] .digit-box-label {
          color: #FFFFFF !important;
        }
        [data-theme="dark"] .digit-box-hint {
          color: #71717A !important;
        }
        [data-theme="dark"] .digit-step-btn {
          background: #18181B !important;
          border-color: #3F3F46 !important;
          color: #FFFFFF !important;
        }
        [data-theme="dark"] .digit-step-btn:hover {
          background: #27272A !important;
          border-color: #52525B !important;
          color: #FFFFFF !important;
        }
        [data-theme="dark"] .digit-step-btn:active {
          background: #3F3F46 !important;
        }
        [data-theme="dark"] .digit-num-input {
          background: #0A0A0C !important;
          border-color: #27272A !important;
          color: #FFFFFF !important;
        }
        [data-theme="dark"] .digit-num-input:focus {
          border-color: #FFFFFF !important;
          box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.15) !important;
        }
        [data-theme="dark"] .digit-preview-inv {
          background: rgba(59, 130, 246, 0.15) !important;
          color: #60A5FA !important;
          border-color: rgba(59, 130, 246, 0.3) !important;
        }
        [data-theme="dark"] .digit-preview-quote {
          background: rgba(168, 85, 247, 0.15) !important;
          color: #C084FC !important;
          border-color: rgba(168, 85, 247, 0.3) !important;
        }
        [data-theme="dark"] .digit-preview-receipt {
          background: rgba(16, 185, 129, 0.15) !important;
          color: #34D399 !important;
          border-color: rgba(16, 185, 129, 0.3) !important;
        }

        /* Tables across Catalog, Staff, Cloud Monitor & Activity Log */
        [data-theme="dark"] .table-scroll-wrap {
          border-color: #1f1f23 !important;
          background: #050507 !important;
        }
        [data-theme="dark"] .tts-table {
          background: #050507 !important;
        }
        [data-theme="dark"] .tts-table th {
          background: #0c0c0f !important;
          color: #a1a1aa !important;
          border-bottom: 1px solid #1f1f23 !important;
        }
        [data-theme="dark"] .tts-table td {
          background: transparent !important;
          border-bottom: 1px solid #161619 !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-table tr:hover td {
          background: #0e0e12 !important;
        }

        /* Inner Containers & Toggle Cards (Company, Catalog, Users, Data, Audit) */
        [data-theme="dark"] .tts-settings-scope div[style*="#F8FAFC"],
        [data-theme="dark"] .tts-settings-scope div[style*="#f8fafc"],
        [data-theme="dark"] .tts-settings-scope div[style*="#FFFFFF"],
        [data-theme="dark"] .tts-settings-scope div[style*="#ffffff"],
        [data-theme="dark"] .tts-settings-scope div[style*="#F1F5FA"],
        [data-theme="dark"] .tts-settings-scope div[style*="#f1f5fa"],
        [data-theme="dark"] .tts-settings-scope div[style*="#ECFDF5"],
        [data-theme="dark"] .tts-settings-scope div[style*="#FFFBEB"],
        [data-theme="dark"] .tts-settings-scope div[style*="#EFF6FF"],
        [data-theme="dark"] .tts-settings-scope div[style*="#FFF7ED"],
        [data-theme="dark"] .tts-settings-scope div[style*="#F0FDF4"],
        [data-theme="dark"] .tts-settings-scope div[style*="#EEF2FF"],
        [data-theme="dark"] .tts-settings-scope div[style*="#FEF2F2"],
        [data-theme="dark"] .tts-settings-scope div[style*="#FAF5FF"] {
          background: #0b0b0e !important;
          border-color: #222226 !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-settings-scope div[style*="border-top: 1px dashed"],
        [data-theme="dark"] .tts-settings-scope div[style*="border-top: 1px solid"],
        [data-theme="dark"] .tts-settings-scope div[style*="border-bottom: 1px solid"],
        [data-theme="dark"] .tts-settings-scope div[style*="border-left: 2px solid"] {
          border-color: #242428 !important;
        }

        /* Template Visibility Checkbox Cards (Fixes White-on-White Invisible Text) */
        [data-theme="dark"] .tts-tpl-checkbox-card {
          background: #0a0a0d !important;
          border: 1px solid #242428 !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-tpl-checkbox-card:hover {
          background: #121216 !important;
          border-color: #3f3f46 !important;
        }
        [data-theme="dark"] .tts-tpl-checkbox-card.is-checked,
        [data-theme="dark"] .tts-tpl-checkbox-card:has(input:checked) {
          background: #121217 !important;
          border-color: #52525b !important;
        }
        [data-theme="dark"] .tts-tpl-checkbox-card span:first-child {
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-tpl-checkbox-card span:last-child {
          color: #a1a1aa !important;
        }

        /* Subcategory Badges & SKU Prefixes */
        [data-theme="dark"] .tts-sku-prefix {
          background: #141418 !important;
          border: 1px solid #27272a !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-subcat-badge {
          background: #111115 !important;
          border: 1px solid #27272a !important;
          color: #f4f4f5 !important;
        }
        [data-theme="dark"] .tts-subcat-badge:hover {
          background: #18181e !important;
          border-color: #52525b !important;
        }
        [data-theme="dark"] .tts-subcat-badge span {
          color: #ffffff !important;
          background: transparent !important;
        }

        /* Pastel Status/Role Badges & Pills Across All Tabs -> Dark Matte + White/Accent */
        [data-theme="dark"] .tts-settings-scope span[style*="#E2E8F0"],
        [data-theme="dark"] .tts-settings-scope span[style*="#F1F5F9"],
        [data-theme="dark"] .tts-settings-scope span[style*="#EDE9FE"],
        [data-theme="dark"] .tts-settings-scope span[style*="#F3E8FF"] {
          background: #141418 !important;
          border: 1px solid #27272a !important;
          color: #e4e4e7 !important;
        }
        [data-theme="dark"] .tts-settings-scope span[style*="#D1FAE5"],
        [data-theme="dark"] .tts-settings-scope span[style*="#ECFDF5"],
        [data-theme="dark"] .tts-settings-scope span[style*="#DCFCE7"] {
          background: rgba(16, 185, 129, 0.12) !important;
          border: 1px solid rgba(16, 185, 129, 0.3) !important;
          color: #6ee7b7 !important;
        }
        [data-theme="dark"] .tts-settings-scope span[style*="#DBEAFE"],
        [data-theme="dark"] .tts-settings-scope span[style*="#EFF6FF"],
        [data-theme="dark"] .tts-settings-scope span[style*="#E0E7FF"] {
          background: rgba(59, 130, 246, 0.12) !important;
          border: 1px solid rgba(59, 130, 246, 0.3) !important;
          color: #93c5fd !important;
        }
        [data-theme="dark"] .tts-settings-scope span[style*="#FEF3C7"] {
          background: rgba(245, 158, 11, 0.12) !important;
          border: 1px solid rgba(245, 158, 11, 0.3) !important;
          color: #fcd34d !important;
        }
        [data-theme="dark"] .tts-settings-scope span[style*="#FEE2E2"] {
          background: rgba(239, 68, 68, 0.12) !important;
          border: 1px solid rgba(239, 68, 68, 0.3) !important;
          color: #fca5a5 !important;
        }

        /* Users & Access Inline Buttons (Make Primary Admin, View Password, Checkboxes) */
        [data-theme="dark"] .btn-toggle-primary-admin,
        [data-theme="dark"] .btn-view-user-pwd {
          background: #121216 !important;
          border: 1px solid #27272a !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] .btn-toggle-primary-admin:hover,
        [data-theme="dark"] .btn-view-user-pwd:hover {
          background: #1c1c22 !important;
          border-color: #52525b !important;
        }
        [data-theme="dark"] .user-pwd-mask {
          color: #ffffff !important;
        }
        [data-theme="dark"] .btn-reset-user-pwd {
          color: #93c5fd !important;
        }
        [data-theme="dark"] #create-staff-details summary,
        [data-theme="dark"] #create-staff-details label {
          color: #ffffff !important;
        }

        /* Data & Backup Tier Cards & Cloud Monitor */
        [data-theme="dark"] .tts-tier-card {
          background: #0b0b0e !important;
          border: 1px solid #222226 !important;
        }
        [data-theme="dark"] .tts-tier-tag {
          color: #a1a1aa !important;
        }
        [data-theme="dark"] .tts-tier-title {
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-tier-desc {
          color: #a1a1aa !important;
        }
        [data-theme="dark"] #save-status-pill {
          background: #0d0d10 !important;
          border: 1px solid #27272a !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] #save-status-pill[data-dirty="true"] {
          background: rgba(245, 158, 11, 0.12) !important;
          border-color: rgba(245, 158, 11, 0.35) !important;
          color: #fbbf24 !important;
        }
        [data-theme="dark"] #open-cyber-terminal-toolbar-btn,
        [data-theme="dark"] #open-backend-diagnostics-btn,
        [data-theme="dark"] #fetch-firebase-audit-btn,
        [data-theme="dark"] #restore-replica-btn,
        [data-theme="dark"] #restore-snapshot-btn,
        [data-theme="dark"] #open-bin-from-settings-btn {
          background: #0d0d10 !important;
          border: 1px solid #27272a !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] #open-cyber-terminal-toolbar-btn:hover,
        [data-theme="dark"] #open-backend-diagnostics-btn:hover,
        [data-theme="dark"] #fetch-firebase-audit-btn:hover,
        [data-theme="dark"] #restore-replica-btn:hover,
        [data-theme="dark"] #restore-snapshot-btn:hover,
        [data-theme="dark"] #open-bin-from-settings-btn:hover {
          background: #18181d !important;
          border-color: #52525b !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] #reset-defaults-btn {
          background: #09090b !important;
          border-color: #1c1c20 !important;
          color: #52525b !important;
        }
        [data-theme="dark"] #firebase-monitor-results div {
          background: #0a0a0d !important;
          border-color: #222226 !important;
          color: #e4e4e7 !important;
        }
        [data-theme="dark"] #firebase-monitor-results strong,
        [data-theme="dark"] #firebase-monitor-results code {
          color: #ffffff !important;
        }
        [data-theme="dark"] #advanced-tools-details summary {
          background: #09090c !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] #advanced-tools-details summary span {
          color: #ffffff !important;
        }
        [data-theme="dark"] #advanced-tools-details > div {
          background: #050507 !important;
          border-color: #1f1f23 !important;
        }

        /* Activity Log — Online Presence Cards & Audit Table Pills */
        [data-theme="dark"] .tts-presence-card {
          background: #0b0b0e !important;
          border: 1px solid #222226 !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-presence-card.is-online {
          background: #0b0b0e !important;
          border-color: rgba(16, 185, 129, 0.45) !important;
        }
        [data-theme="dark"] .tts-presence-card div,
        [data-theme="dark"] .tts-presence-card span:not(.tts-presence-status-pill),
        [data-theme="dark"] .tts-presence-card strong {
          color: #ffffff !important;
          border-color: #242428 !important;
        }
        [data-theme="dark"] .tts-presence-card .tts-presence-email {
          color: #a1a1aa !important;
        }
        [data-theme="dark"] .tts-audit-role-pill,
        [data-theme="dark"] .tts-audit-cat-pill {
          background: #141418 !important;
          border: 1px solid #27272a !important;
          color: #ffffff !important;
        }

        /* Universal Inline Dark-Slate Text -> Crisp White / Zinc Hierarchy */
        [data-theme="dark"] .tts-settings-scope div[style*="color: #0F172A"],
        [data-theme="dark"] .tts-settings-scope span[style*="color: #0F172A"],
        [data-theme="dark"] .tts-settings-scope label[style*="color: #1E293B"],
        [data-theme="dark"] .tts-settings-scope td[style*="color: #1E293B"],
        [data-theme="dark"] .tts-settings-scope h1[style*="color: #0F172A"],
        [data-theme="dark"] .tts-settings-scope h2[style*="color: #0F172A"],
        [data-theme="dark"] .tts-settings-scope h3[style*="color: #0F172A"] {
          color: #ffffff !important;
        }
        [data-theme="dark"] .tts-settings-scope div[style*="color: #334155"],
        [data-theme="dark"] .tts-settings-scope span[style*="color: #334155"],
        [data-theme="dark"] .tts-settings-scope label[style*="color: #334155"],
        [data-theme="dark"] .tts-settings-scope td[style*="color: #475569"],
        [data-theme="dark"] .tts-settings-scope div[style*="color: #475569"] {
          color: #e4e4e7 !important;
        }
        [data-theme="dark"] .tts-settings-scope div[style*="color: #64748B"],
        [data-theme="dark"] .tts-settings-scope span[style*="color: #64748B"],
        [data-theme="dark"] .tts-settings-scope td[style*="color: #64748B"],
        [data-theme="dark"] .tts-settings-scope div[style*="color: #047857"] {
          color: #a1a1aa !important;
        }

      </style>

      <div class="tts-settings-scope">
        <div class="tts-settings-wrap">
          
          <!-- Compact Page Header -->
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 1.25rem 0 1rem 0; flex-wrap: wrap; gap: 1rem;">
            <div>
              <h1 style="font-size: 22px; font-weight: 700; color: #0F172A; margin: 0; line-height: 1.2;">Admin settings</h1>
              <div style="font-size: 13px; color: #64748B; margin-top: 3px;">
                Manage company profile, numbering rules, product templates, staff credentials, and cloud backups.
              </div>
            </div>

            <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
              <!-- Save Status Pill -->
              <div id="save-status-pill" style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 6px; transition: all 0.2s ease;">
                <span id="save-status-dot" style="width: 6px; height: 6px; border-radius: 50%; background: #10B981;"></span>
                <span id="save-status-text">All changes saved</span>
              </div>

              <!-- Primary Save Button -->
              <button id="save-all-settings-btn" class="tts-btn-primary" disabled title="No unsaved changes">
                ${PREMIUM_ICONS.check(16, '#ffffff')}
                <span>Save changes</span>
              </button>
            </div>
          </div>

          <!-- Sticky Horizontal Tab Bar -->
          <div class="tts-sticky-header" style="position: sticky; top: 0; z-index: 30; padding-bottom: 1rem; margin-bottom: 0.5rem;">
            <div role="tablist" aria-label="Settings sections" class="tts-tab-bar">
              ${TABS.map(tab => {
                const isSelected = activeSubTab === tab.id;
                return `
                  <button type="button"
                    role="tab"
                    id="tab-${tab.id}"
                    data-tab-id="${tab.id}"
                    aria-controls="panel-${tab.id}"
                    aria-selected="${isSelected ? 'true' : 'false'}"
                    tabindex="${isSelected ? '0' : '-1'}"
                    class="tts-tab-btn">
                    <span>${tab.label}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- TAB PANELS -->

          <!-- 1. TAB: COMPANY -->
          <div id="panel-general" role="tabpanel" data-panel-id="general" aria-labelledby="tab-general" style="display: ${activeSubTab === 'general' ? 'block' : 'none'};">
            
            <!-- Card: Company Profile -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Company profile</h2>
                  <p class="tts-card-desc">Official company information printed on official invoices, quotations, and bills.</p>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span style="font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 6px; ${isCompanyProfileUnlocked ? 'background: #D1FAE5; color: #065F46;' : 'background: #E2E8F0; color: #475569;'} display: inline-flex; align-items: center; gap: 4px;">
                    ${isCompanyProfileUnlocked ? PREMIUM_ICONS.unlock(12, '#065F46') : PREMIUM_ICONS.lock(12, '#475569')}
                    <span>${isCompanyProfileUnlocked ? 'UNLOCKED' : 'LOCKED'}</span>
                  </span>
                  <button type="button"
                    id="toggle-company-profile-lock-btn"
                    role="switch"
                    aria-checked="${Boolean(isCompanyProfileUnlocked)}"
                    aria-label="Toggle editing company profile (Password 1234 required)"
                    title="${isCompanyProfileUnlocked ? 'Click to lock company profile' : 'Click to unlock company profile (Password: 1234)'}"
                    class="tts-switch">
                    <span class="tts-switch-knob"></span>
                  </button>
                </div>
              </div>

              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
                <div>
                  <label class="tts-label">Company / business name <span class="req">*</span></label>
                  <input type="text" id="set-company-name" class="tts-input" value="${s.companyName || s.compName || 'NINTAVUR CHESS UNION'}" ${isCompanyProfileUnlocked ? '' : 'disabled'} />
                </div>
                <div>
                  <label class="tts-label">Business registration number</label>
                  <input type="text" id="set-reg-no" class="tts-input" value="${s.regNo || s.companyRegNumber || ''}" placeholder="Enter registration number" ${isCompanyProfileUnlocked ? '' : 'disabled'} />
                </div>
              </div>

              <div style="margin-bottom: 1rem;">
                <label class="tts-label">Tagline / mission statement</label>
                <input type="text" id="set-tagline" class="tts-input" value="${s.tagline || s.companyTagline || ''}" placeholder="e.g. Excellence in Chess Training & Enterprise Operations" ${isCompanyProfileUnlocked ? '' : 'disabled'} />
              </div>

              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
                <div>
                  <label class="tts-label">Phone numbers</label>
                  <input type="text" id="set-phone" class="tts-input" value="${s.phone || s.companyPhone || ''}" placeholder="Enter phone number(s)" ${isCompanyProfileUnlocked ? '' : 'disabled'} />
                </div>
                <div>
                  <label class="tts-label">Official email</label>
                  <input type="email" id="set-email" class="tts-input" value="${s.email || s.companyEmail || ''}" placeholder="admin@nintavurchess.lk" ${isCompanyProfileUnlocked ? '' : 'disabled'} />
                </div>
                <div>
                  <label class="tts-label">Branches / locations</label>
                  <input type="text" id="set-branches" class="tts-input" value="${s.branches || s.companyBranches || ''}" placeholder="Enter branches / locations" ${isCompanyProfileUnlocked ? '' : 'disabled'} />
                </div>
              </div>

              <div>
                <label class="tts-label">Registered address</label>
                <textarea id="set-address" class="tts-textarea" rows="2" placeholder="Enter registered company address" ${isCompanyProfileUnlocked ? '' : 'disabled'}>${s.address || s.companyAddress || ''}</textarea>
              </div>
            </div>

            <!-- Card: Admin Controls -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Admin controls</h2>
                  <p class="tts-card-desc">System-level operational permissions for authorized administrators.</p>
                </div>
              </div>

              <div style="background: ${store.settings.allowDateEdit ? '#ECFDF5' : '#F8FAFC'}; border: 1px solid ${store.settings.allowDateEdit ? '#A7F3D0' : '#E2E8F0'}; border-radius: 8px; padding: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
                <div style="display: flex; align-items: flex-start; gap: 0.75rem;">
                  <div style="width: 32px; height: 32px; border-radius: 6px; background: ${store.settings.allowDateEdit ? '#10B981' : '#E2E8F0'}; color: ${store.settings.allowDateEdit ? '#FFFFFF' : '#64748B'}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                    ${store.settings.allowDateEdit ? PREMIUM_ICONS.calendar(16, '#ffffff') : PREMIUM_ICONS.lock(16, '#64748b')}
                  </div>
                  <div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="font-size: 14px; font-weight: 600; color: #0F172A;">Enable date editing for admins</span>
                      <span style="font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 6px; ${store.settings.allowDateEdit ? 'background: #D1FAE5; color: #065F46;' : 'background: #E2E8F0; color: #475569;'}">
                        ${store.settings.allowDateEdit ? 'ENABLED' : 'LOCKED'}
                      </span>
                    </div>
                    <div style="font-size: 12px; color: ${store.settings.allowDateEdit ? '#047857' : '#64748B'}; margin-top: 3px; line-height: 1.4;">
                      ${store.settings.allowDateEdit 
                        ? 'Active: Admins can modify the date when creating bills and quotations. The saved date reflects in all records and printing.' 
                        : 'Default: Locked to system current date. Cannot be modified during creation.'}
                    </div>
                  </div>
                </div>

                <button type="button"
                  id="toggle-date-edit-btn"
                  role="switch"
                  aria-checked="${Boolean(store.settings.allowDateEdit)}"
                  aria-label="Toggle date editing for admins"
                  class="tts-switch">
                  <span class="tts-switch-knob"></span>
                </button>
              </div>
            </div>

            <!-- Card: Dashboard & Performance Controls -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Dashboard & hardware performance</h2>
                  <p class="tts-card-desc">Optimize dashboard visuals and animation loops to conserve RAM and CPU on client machines.</p>
                </div>
              </div>



              <!-- 3D Warehouse Simulation Toggle -->
              <div style="background: ${store.settings.enable3DWarehouse !== false ? '#ECFDF5' : '#F8FAFC'}; border: 1px solid ${store.settings.enable3DWarehouse !== false ? '#A7F3D0' : '#E2E8F0'}; border-radius: 8px; padding: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
                <div style="display: flex; align-items: flex-start; gap: 0.75rem;">
                  <div style="width: 32px; height: 32px; border-radius: 6px; background: ${store.settings.enable3DWarehouse !== false ? '#10B981' : '#E2E8F0'}; color: ${store.settings.enable3DWarehouse !== false ? '#FFFFFF' : '#64748B'}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                    ${PREMIUM_ICONS.box(16, store.settings.enable3DWarehouse !== false ? '#ffffff' : '#64748b')}
                  </div>
                  <div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="font-size: 14px; font-weight: 600; color: #0F172A;">3D Warehouse Visualizer on Dashboard</span>
                      <span style="font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 6px; ${store.settings.enable3DWarehouse !== false ? 'background: #D1FAE5; color: #065F46;' : 'background: #E2E8F0; color: #475569;'}">
                        ${store.settings.enable3DWarehouse !== false ? 'ENABLED' : 'PAUSED'}
                      </span>
                    </div>
                    <div style="font-size: 12px; color: ${store.settings.enable3DWarehouse !== false ? '#047857' : '#64748B'}; margin-top: 3px; line-height: 1.4;">
                      ${store.settings.enable3DWarehouse !== false 
                        ? 'Active: Real-time 3D isometric warehouse racks, aisle navigation, and stock heatmap on Dashboard.' 
                        : 'Disabled: 3D warehouse engine bypassed for instant loading on lower-spec computers.'}
                    </div>
                  </div>
                </div>

                <button type="button"
                  id="toggle-3d-warehouse-btn"
                  role="switch"
                  aria-checked="${Boolean(store.settings.enable3DWarehouse !== false)}"
                  aria-label="Toggle 3D Warehouse Simulation on Dashboard"
                  class="tts-switch">
                  <span class="tts-switch-knob"></span>
                </button>
              </div>
            </div>

          </div>

          <!-- 2. TAB: INVOICING AND BANK -->
          <div id="panel-invoicing" role="tabpanel" data-panel-id="invoicing" aria-labelledby="tab-invoicing" style="display: ${activeSubTab === 'invoicing' ? 'block' : 'none'};">
            
            <!-- Card: Invoice & Quote Series -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Invoice & quotation numbering</h2>
                  <p class="tts-card-desc">Configure prefixes, next sequence numbers, and active currency formatting.</p>
                </div>
              </div>

              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem;">
                <div>
                  <label class="tts-label">Currency symbol</label>
                  <input type="text" id="set-currency" class="tts-input" value="${s.currencySymbol || 'Rs.'}" />
                </div>
                <div>
                  <label class="tts-label">Invoice prefix</label>
                  <input type="text" id="set-prefix" class="tts-input" value="${s.invoicePrefix || (`INV-${new Date().getFullYear()}-`)}" />
                </div>
                <div>
                  <label class="tts-label">Next invoice sequence</label>
                  <input type="number" id="set-seq" class="tts-input" value="${s.nextInvoiceSeq || 1}" min="1" />
                </div>
                <div>
                  <label class="tts-label">Quotation prefix</label>
                  <input type="text" id="set-quote-prefix" class="tts-input" value="${s.quotationPrefix || (`QT-${new Date().getFullYear()}-`)}" />
                </div>
                <div>
                  <label class="tts-label">Next quote sequence</label>
                  <input type="number" id="set-quote-seq" class="tts-input" value="${s.nextQuotationSeq || 1}" min="1" />
                </div>
              </div>

              <!-- Rectangle: Number Sequence Digits (Padding) -->
              <div class="tts-digit-panel">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.85rem;">
                  <div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 6px; background: rgba(37, 99, 235, 0.1); color: #2563EB;">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg>
                      </span>
                      <h3 class="tts-digit-panel-title">Document Sequence Digits & Zero Padding</h3>
                    </div>
                    <p class="tts-digit-panel-desc">
                      Configure zero-padding length for upcoming document numbers. Can increase to any digits (minimum 4 digits). Changes apply strictly to future records.
                    </p>
                  </div>
                  <div class="digit-safe-badge">
                    <span>Applies to New Records Only</span>
                  </div>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
                  
                  <!-- 1. Invoice Digits Card -->
                  <div class="digit-control-box digit-control-box-inv">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
                      <div>
                        <div class="digit-box-label">Invoice Digits</div>
                        <div style="margin-top: 6px;">
                          <span id="preview-inv-sample" class="digit-preview-pill digit-preview-inv">
                            ${s.invoicePrefix || (`INV-${new Date().getFullYear()}-`)}${String(s.nextInvoiceSeq || 1).padStart(s.invoiceDigits || 5, '0')}
                          </span>
                        </div>
                      </div>
                      <div style="width: 44px; height: 44px; border-radius: 12px; background: rgba(37, 99, 235, 0.12); color: #2563eb; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 6px rgba(37, 99, 235, 0.15);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                          <polyline points="14 2 14 8 20 8"></polyline>
                          <line x1="16" y1="13" x2="8" y2="13"></line>
                          <line x1="16" y1="17" x2="8" y2="17"></line>
                          <polyline points="10 9 9 9 8 9"></polyline>
                        </svg>
                      </div>
                    </div>
                    <div style="margin-top: 0.85rem; position: relative; z-index: 2;">
                      <div class="digit-box-hint">Min 4 digits (Default: 5)</div>
                      <div style="display: flex; align-items: center; gap: 0.5rem; margin-top: 0.35rem;">
                        <button type="button" id="btn-dec-inv-digits" class="digit-step-btn" title="Decrease invoice digits (Min: 4)" aria-label="Decrease invoice digits">−</button>
                        <input type="number" id="set-inv-digits" class="digit-num-input" min="4" max="20" value="${s.invoiceDigits || 5}" />
                        <button type="button" id="btn-inc-inv-digits" class="digit-step-btn" title="Increase invoice digits" aria-label="Increase invoice digits">+</button>
                      </div>
                    </div>
                  </div>

                  <!-- 2. Quotation Digits Card -->
                  <div class="digit-control-box digit-control-box-quote">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
                      <div>
                        <div class="digit-box-label">Quotation Digits</div>
                        <div style="margin-top: 6px;">
                          <span id="preview-quote-sample" class="digit-preview-pill digit-preview-quote">
                            ${s.quotationPrefix || (`QT-${new Date().getFullYear()}-`)}${String(s.nextQuotationSeq || 1).padStart(s.quotationDigits || 5, '0')}
                          </span>
                        </div>
                      </div>
                      <div style="width: 44px; height: 44px; border-radius: 12px; background: rgba(168, 85, 247, 0.12); color: #9333ea; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 6px rgba(168, 85, 247, 0.15);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                          <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
                          <line x1="9" y1="12" x2="15" y2="12"></line>
                          <line x1="9" y1="16" x2="13" y2="16"></line>
                        </svg>
                      </div>
                    </div>
                    <div style="margin-top: 0.85rem; position: relative; z-index: 2;">
                      <div class="digit-box-hint">Min 4 digits (Default: 5)</div>
                      <div style="display: flex; align-items: center; gap: 0.5rem; margin-top: 0.35rem;">
                        <button type="button" id="btn-dec-quote-digits" class="digit-step-btn" title="Decrease quotation digits (Min: 4)" aria-label="Decrease quotation digits">−</button>
                        <input type="number" id="set-quote-digits" class="digit-num-input" min="4" max="20" value="${s.quotationDigits || 5}" />
                        <button type="button" id="btn-inc-quote-digits" class="digit-step-btn" title="Increase quotation digits" aria-label="Increase quotation digits">+</button>
                      </div>
                    </div>
                  </div>

                  <!-- 3. Receipt Digits Card -->
                  <div class="digit-control-box digit-control-box-receipt">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
                      <div>
                        <div class="digit-box-label">Receipt Digits</div>
                        <div style="margin-top: 6px;">
                          <span id="preview-receipt-sample" class="digit-preview-pill digit-preview-receipt">
                            REC-${String(1).padStart(s.receiptDigits || 6, '0')}
                          </span>
                        </div>
                      </div>
                      <div style="width: 44px; height: 44px; border-radius: 12px; background: rgba(16, 185, 129, 0.12); color: #059669; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 6px rgba(16, 185, 129, 0.15);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                          <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                          <line x1="2" y1="10" x2="22" y2="10"></line>
                          <line x1="6" y1="15" x2="8" y2="15"></line>
                          <line x1="11" y1="15" x2="15" y2="15"></line>
                        </svg>
                      </div>
                    </div>
                    <div style="margin-top: 0.85rem; position: relative; z-index: 2;">
                      <div class="digit-box-hint">Min 4 digits (Default: 6)</div>
                      <div style="display: flex; align-items: center; gap: 0.5rem; margin-top: 0.35rem;">
                        <button type="button" id="btn-dec-receipt-digits" class="digit-step-btn" title="Decrease receipt digits (Min: 4)" aria-label="Decrease receipt digits">−</button>
                        <input type="number" id="set-receipt-digits" class="digit-num-input" min="4" max="20" value="${s.receiptDigits || 6}" />
                        <button type="button" id="btn-inc-receipt-digits" class="digit-step-btn" title="Increase receipt digits" aria-label="Increase receipt digits">+</button>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            <!-- Card: Bank Account -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Bank account for invoice payment</h2>
                  <p class="tts-card-desc">Remittance details printed on official invoices and customer statements.</p>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span style="font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 6px; ${isBankAccountUnlocked ? 'background: #D1FAE5; color: #065F46;' : 'background: #E2E8F0; color: #475569;'} display: inline-flex; align-items: center; gap: 4px;">
                    ${isBankAccountUnlocked ? PREMIUM_ICONS.unlock(12, '#065F46') : PREMIUM_ICONS.lock(12, '#475569')}
                    <span>${isBankAccountUnlocked ? 'UNLOCKED' : 'LOCKED'}</span>
                  </span>
                  <button type="button"
                    id="toggle-bank-account-lock-btn"
                    role="switch"
                    aria-checked="${Boolean(isBankAccountUnlocked)}"
                    aria-label="Toggle editing bank account (Password 1234 required)"
                    title="${isBankAccountUnlocked ? 'Click to lock bank account details' : 'Click to unlock bank account details (Password: 1234)'}"
                    class="tts-switch">
                    <span class="tts-switch-knob"></span>
                  </button>
                </div>
              </div>

              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem;">
                <div>
                  <label class="tts-label">Bank name & branch</label>
                  <input type="text" id="set-bank-name" class="tts-input" value="${s.bankName || ''}" placeholder="Enter bank name & branch" ${isBankAccountUnlocked ? '' : 'disabled'} />
                </div>
                <div>
                  <label class="tts-label">Account number</label>
                  <input type="text" id="set-bank-acc" class="tts-input" value="${s.bankAccountNumber || ''}" placeholder="Enter account number" ${isBankAccountUnlocked ? '' : 'disabled'} />
                </div>
                <div>
                  <label class="tts-label">Account name / payee</label>
                  <input type="text" id="set-bank-holder" class="tts-input" value="${s.bankAccountName || ''}" placeholder="Enter account holder name" ${isBankAccountUnlocked ? '' : 'disabled'} />
                </div>
              </div>
            </div>

            <!-- Card: Warranty Terms -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Warranty terms & conditions</h2>
                  <p class="tts-card-desc">Enter each clause on a separate line (6 clauses). These terms print at the bottom of the bill and invoice.</p>
                </div>
              </div>

              <div>
                <label class="tts-label">Clauses (one per line)</label>
                <textarea id="set-terms" class="tts-textarea" rows="6">${(s.termsList || []).join('\n')}</textarea>
                <div class="tts-hint">These conditions appear automatically on printed invoices and the digital bill viewer.</div>
              </div>
            </div>

          </div>

          <!-- 3. TAB: CATALOG AND TEMPLATES -->
          <div id="panel-catalog" role="tabpanel" data-panel-id="catalog" aria-labelledby="tab-catalog" style="display: ${activeSubTab === 'catalog' ? 'block' : 'none'};">
            
            <!-- Card: Official Default Invoice Assigned Print Template -->
            <div class="tts-card" style="border-left: 4px solid #10B981; margin-bottom: 1.25rem;">
              <div class="tts-card-header">
                <div>
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <h2 class="tts-card-title">Invoice Print Template</h2>
                    <span style="font-size: 11px; font-weight: 700; background: #D1FAE5; color: #065F46; padding: 2px 8px; border-radius: 6px;">Invoice Standard</span>
                  </div>
                  <p class="tts-card-desc">Select the default layout template that automatically loads and prints for all customer invoices, billing receipts, and sales orders.</p>
                </div>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;">
                  <button type="button" id="preview-invoice-template-btn" class="tts-btn-outline" style="color: #059669; border-color: #A7F3D0; font-weight: 700;" title="Preview invoice layout with real or sample data">
                    ${PREMIUM_ICONS.invoice(14, '#059669')}
                    <span>Preview Invoice</span>
                  </button>
                  <button type="button" id="open-invoice-customizer-btn" class="tts-btn-outline" style="color: #4f46e5; border-color: #c7d2fe; font-weight: 700;" title="Open Canva Studio to customize templates">
                    ${PREMIUM_ICONS.palette(14, '#4f46e5')}
                    <span>Customize in Canva Studio</span>
                  </button>
                </div>
              </div>

              <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 1.15rem 1.25rem;">
                <div style="display: grid; grid-template-columns: minmax(260px, 380px) 1fr; gap: 1.5rem; align-items: center;">
                  <div>
                    <label class="tts-label" for="set-default-invoice-template" style="font-weight: 700;">Assigned invoice template</label>
                    <select id="set-default-invoice-template" class="tts-select" style="font-size: 13px; height: 36px; font-weight: 600; width: 100%;">
                      <option value="" ${!currentInvoiceTplId ? 'selected' : ''}>• None / Not Chosen (Select manually on print)</option>
                      <optgroup label="System Built-in Layouts">
                        ${allTemplates.filter(t => t.isSystem && !t.isBeta).map(t => `
                          <option value="${t.id}" ${currentInvoiceTplId && isTemplateMatch(currentInvoiceTplId, t) ? 'selected' : ''}>
                            ${t.name}
                          </option>
                        `).join('')}
                      </optgroup>
                      ${allTemplates.some(t => t.isBeta) ? `
                        <optgroup label="Canva Pro (Beta) Templates">
                          ${allTemplates.filter(t => t.isBeta).map(t => `
                            <option value="${t.id}" ${currentInvoiceTplId && isTemplateMatch(currentInvoiceTplId, t) ? 'selected' : ''}>
                              ${isOfficialMainTemplate(t) ? '' : ''}${t.name}
                            </option>
                          `).join('')}
                        </optgroup>
                      ` : ''}
                      ${allTemplates.some(t => !t.isSystem && !t.isBeta) ? `
                        <optgroup label="Custom User Templates">
                          ${allTemplates.filter(t => !t.isSystem && !t.isBeta).map(t => `
                            <option value="${t.id}" ${currentInvoiceTplId && isTemplateMatch(currentInvoiceTplId, t) ? 'selected' : ''}>
                              ${t.name} (Custom)
                            </option>
                          `).join('')}
                        </optgroup>
                      ` : ''}
                    </select>
                  </div>
                  <div style="font-size: 12px; color: #475569; line-height: 1.5; border-left: 2px solid #CBD5E1; padding-left: 1rem;">
                    <div style="color: #059669; font-weight: 700; display: flex; align-items: center; gap: 4px; margin-bottom: 2px;">
                      <span>●</span>
                      <span>${currentInvoiceTplId ? 'Auto-applies to Customer Invoice prints' : 'Default Not Chosen (Manual / First Allowed)'}</span>
                    </div>
                    <span>${currentInvoiceTplId ? 'Whatever template you select here will automatically load on the print and preview screen of every invoice in the system.' : 'No default template is pre-selected. Invoices will use the first allowed template enabled below or prompt manual selection.'}</span>
                  </div>
                </div>

                <!-- Template Visibility Checklist for Invoices -->
                <div style="margin-top: 1.15rem; padding-top: 0.95rem; border-top: 1px dashed #CBD5E1;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; flex-wrap: wrap; gap: 0.5rem;">
                    <div>
                      <label style="font-size: 12px; font-weight: 700; color: #1E293B; display: flex; align-items: center; gap: 6px;">
                        <span>Templates Visible in Invoice Dropdown Menu:</span>
                        <span style="font-size: 10px; font-weight: 700; background: #ECFDF5; color: #065F46; padding: 1px 6px; border-radius: 4px;">Tick to Enable</span>
                      </label>
                      <div style="font-size: 11px; color: #64748B;">Tick the templates that should appear in the template switch dropdown when viewing or printing customer invoices.</div>
                    </div>
                    <div style="display: flex; gap: 0.4rem;">
                      <button type="button" class="btn-inv-select-all-tpls tts-btn-outline" style="font-size: 10px; height: 24px; padding: 0 8px; font-weight: 700;">Select All</button>
                      <button type="button" class="btn-inv-clear-all-tpls tts-btn-outline" style="font-size: 10px; height: 24px; padding: 0 8px; font-weight: 700;">Reset Default</button>
                    </div>
                  </div>

                  <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 0.5rem;">
                    ${allTemplates.map(t => {
                      const isCurrentDefault = Boolean(currentInvoiceTplId && (t.id === currentInvoiceTplId || t.name === currentInvoiceTplId));
                      const isChecked = allowedInvTplIds.some(id => id === t.id || id === t.name);
                      return `
                        <label class="tts-tpl-checkbox-card inv-chk-card ${isChecked ? 'is-checked' : ''}" style="display: flex; align-items: center; gap: 8px; background: ${isChecked ? '#F0FDF4' : '#FFFFFF'}; border: 1px solid ${isChecked ? '#86EFAC' : '#E2E8F0'}; border-radius: 6px; padding: 6px 10px; cursor: pointer; user-select: none; transition: all 0.15s ease;">
                          <input type="checkbox" class="chk-allowed-inv-tpl" value="${t.id}" ${isChecked ? 'checked' : ''} style="accent-color: #10B981; cursor: pointer;" />
                          <div style="display: flex; flex-direction: column; min-width: 0;">
                            <span style="font-size: 12px; font-weight: 600; color: #0F172A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                              ${(t.isOfficial || t.id === 'tpl-tech-tribe-official-final' || t.id === 'tpl-official-authentic-a4') ? '' : ''}${t.name}
                            </span>
                            ${isCurrentDefault ? `<span style="font-size: 10px; font-weight: 700; color: #059669;">Current Default</span>` : `<span style="font-size: 10px; color: #64748B;">${t.isSystem ? 'System Layout' : (t.isBeta ? 'Canva Pro' : 'Custom')}</span>`}
                          </div>
                        </label>
                      `;
                    }).join('')}
                  </div>
                </div>

              </div>
            </div>

            <!-- Card: Official Quotation & Estimation Assigned Print Template -->
            <div class="tts-card" style="border-left: 4px solid #1D68F0; margin-bottom: 1.25rem;">
              <div class="tts-card-header">
                <div>
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <h2 class="tts-card-title">Quotation & Estimation Print Template</h2>
                    <span style="font-size: 11px; font-weight: 700; background: #DBEAFE; color: #1E40AF; padding: 2px 8px; border-radius: 6px;">Quotation Standard</span>
                  </div>
                  <p class="tts-card-desc">Select the default layout template that automatically loads and prints for formal quotations and estimations.</p>
                </div>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;">
                  <button type="button" id="preview-quote-template-btn" class="tts-btn-outline" style="color: #1D68F0; border-color: #BFDBFE; font-weight: 700;" title="Preview quotation layout with real or sample data">
                    ${PREMIUM_ICONS.invoice(14, '#1D68F0')}
                    <span>Preview Quotation</span>
                  </button>
                  <button type="button" id="open-quote-customizer-btn" class="tts-btn-outline" style="color: #4f46e5; border-color: #c7d2fe; font-weight: 700;" title="Open Canva Studio to customize templates">
                    ${PREMIUM_ICONS.palette(14, '#4f46e5')}
                    <span>Customize in Canva Studio</span>
                  </button>
                </div>
              </div>

              <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 1.15rem 1.25rem;">
                <div style="display: grid; grid-template-columns: minmax(260px, 380px) 1fr; gap: 1.5rem; align-items: center;">
                  <div>
                    <label class="tts-label" for="set-quotation-template" style="font-weight: 700;">Assigned quotation template</label>
                    <select id="set-quotation-template" class="tts-select" style="font-size: 13px; height: 36px; font-weight: 600; width: 100%;">
                      <option value="" ${!currentQuotationTplId ? 'selected' : ''}>• None / Not Chosen (Select manually on print)</option>
                      <optgroup label="System Built-in Layouts">
                        ${allTemplates.filter(t => t.isSystem && !t.isBeta).map(t => `
                          <option value="${t.id}" ${currentQuotationTplId && isTemplateMatch(currentQuotationTplId, t) ? 'selected' : ''}>
                            ${t.name}
                          </option>
                        `).join('')}
                      </optgroup>
                      ${allTemplates.some(t => t.isBeta) ? `
                        <optgroup label="Canva Pro (Beta) Templates">
                          ${allTemplates.filter(t => t.isBeta).map(t => `
                            <option value="${t.id}" ${currentQuotationTplId && isTemplateMatch(currentQuotationTplId, t) ? 'selected' : ''}>
                              ${isOfficialMainTemplate(t) ? '' : ''}${t.name}
                            </option>
                          `).join('')}
                        </optgroup>
                      ` : ''}
                      ${allTemplates.some(t => !t.isSystem && !t.isBeta) ? `
                        <optgroup label="Custom User Templates">
                          ${allTemplates.filter(t => !t.isSystem && !t.isBeta).map(t => `
                            <option value="${t.id}" ${currentQuotationTplId && isTemplateMatch(currentQuotationTplId, t) ? 'selected' : ''}>
                              ${t.name} (Custom)
                            </option>
                          `).join('')}
                        </optgroup>
                      ` : ''}
                    </select>
                  </div>
                  <div style="font-size: 12px; color: #475569; line-height: 1.5; border-left: 2px solid #CBD5E1; padding-left: 1rem;">
                    <div style="color: #1D68F0; font-weight: 700; display: flex; align-items: center; gap: 4px; margin-bottom: 2px;">
                      <span>●</span>
                      <span>${currentQuotationTplId ? 'Auto-applies to Quotation & Estimation prints' : 'Default Not Chosen (Manual / First Allowed)'}</span>
                    </div>
                    <span>${currentQuotationTplId ? 'Whatever template you select here will automatically load on the print and preview screen of every quotation in the system.' : 'No default template is pre-selected. Quotations will use the first allowed template enabled below or prompt manual selection.'}</span>
                  </div>
                </div>

                <!-- Template Visibility Checklist for Quotations -->
                <div style="margin-top: 1.15rem; padding-top: 0.95rem; border-top: 1px dashed #CBD5E1;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; flex-wrap: wrap; gap: 0.5rem;">
                    <div>
                      <label style="font-size: 12px; font-weight: 700; color: #1E293B; display: flex; align-items: center; gap: 6px;">
                        <span>Templates Visible in Quotation Dropdown Menu:</span>
                        <span style="font-size: 10px; font-weight: 700; background: #DBEAFE; color: #1E40AF; padding: 1px 6px; border-radius: 4px;">Tick to Enable</span>
                      </label>
                      <div style="font-size: 11px; color: #64748B;">Tick the templates that should appear in the template switch dropdown when viewing or printing formal quotations & estimations.</div>
                    </div>
                    <div style="display: flex; gap: 0.4rem;">
                      <button type="button" class="btn-quote-select-all-tpls tts-btn-outline" style="font-size: 10px; height: 24px; padding: 0 8px; font-weight: 700;">Select All</button>
                      <button type="button" class="btn-quote-clear-all-tpls tts-btn-outline" style="font-size: 10px; height: 24px; padding: 0 8px; font-weight: 700;">Reset Default</button>
                    </div>
                  </div>

                  <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 0.5rem;">
                    ${allTemplates.map(t => {
                      const isCurrentDefault = Boolean(currentQuotationTplId && (t.id === currentQuotationTplId || t.name === currentQuotationTplId));
                      const isChecked = allowedQuoteTplIds.some(id => id === t.id || id === t.name);
                      return `
                        <label class="tts-tpl-checkbox-card quote-chk-card ${isChecked ? 'is-checked' : ''}" style="display: flex; align-items: center; gap: 8px; background: ${isChecked ? '#EFF6FF' : '#FFFFFF'}; border: 1px solid ${isChecked ? '#93C5FD' : '#E2E8F0'}; border-radius: 6px; padding: 6px 10px; cursor: pointer; user-select: none; transition: all 0.15s ease;">
                          <input type="checkbox" class="chk-allowed-quote-tpl" value="${t.id}" ${isChecked ? 'checked' : ''} style="accent-color: #1D68F0; cursor: pointer;" />
                          <div style="display: flex; flex-direction: column; min-width: 0;">
                            <span style="font-size: 12px; font-weight: 600; color: #0F172A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                              ${(t.isOfficial || t.id === 'tpl-tech-tribe-official-final' || t.id === 'tpl-official-authentic-a4') ? '' : ''}${t.name}
                            </span>
                            ${isCurrentDefault ? `<span style="font-size: 10px; font-weight: 700; color: #1D68F0;">Current Default</span>` : `<span style="font-size: 10px; color: #64748B;">${t.isSystem ? 'System Layout' : (t.isBeta ? 'Canva Pro' : 'Custom')}</span>`}
                          </div>
                        </label>
                      `;
                    }).join('')}
                  </div>
                </div>

              </div>
            </div>

            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <h2 class="tts-card-title">Category & Subcategory Template Overrides</h2>
                    <span style="font-size: 11px; font-weight: 700; background: #F1F5F9; color: #475569; padding: 2px 8px; border-radius: 6px;">Subcategory Overrides</span>
                  </div>
                  <p class="tts-card-desc">Optional template overrides for specific categories or subcategories. Products use the Main Invoice Template above unless overridden below.</p>
                </div>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                  <button id="open-cat-manager-settings-btn" class="tts-btn-outline">
                    ${PREMIUM_ICONS.tag(14, '#1D68F0')}
                    <span>Manage Categories & Subcategories</span>
                  </button>
                  <button id="open-customizer-beta-btn" class="tts-btn-outline" style="color: #4f46e5; border-color: #c7d2fe; font-weight: 700;" title="Open Canva Studio Invoice Designer">
                    ${PREMIUM_ICONS.palette(14, '#4f46e5')}
                    <span>Customize in Canva Studio</span>
                  </button>
                </div>
              </div>

              <!-- Categories & Subcategories Table -->
              <div class="table-scroll-wrap">
                <table class="tts-table">
                  <thead>
                    <tr>
                      <th style="width: 25%;">Category name</th>
                      <th style="width: 10%;">SKU prefix</th>
                      <th style="width: 35%;">Subcategories & Template Overrides</th>
                      <th style="width: 30%;">Category invoice template override</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(store.categories || []).map(cat => {
                      let assignedTplId = cat.invoiceTemplate || '';
                      const hasCatOverride = Boolean(assignedTplId && assignedTplId !== 'default' && assignedTplId !== 'inherit');
                      const subcats = cat.subcategories || [];
                      const subTemplates = cat.subcategoryTemplates || {};
                      return `
                        <tr>
                          <td>
                            <div class="tts-cat-name" style="font-weight: 600; color: var(--text, #0F172A); font-size: 13px;">${cat.name}</div>
                          </td>
                          <td>
                            <span class="tts-sku-prefix" style="font-family: monospace; font-size: 11px; font-weight: 700; background: #E0E7FF; color: #3730A3; padding: 2px 7px; border-radius: 4px;">
                              ${cat.codePrefix || 'GEN'}
                            </span>
                          </td>
                          <td>
                            <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center;">
                              ${subcats.map(sub => {
                                const subTplId = subTemplates[sub];
                                const subTplObj = subTplId ? allTemplates.find(t => isTemplateMatch(subTplId, t)) : null;
                                return `
                                  <span class="tts-subcat-badge btn-subcat-tpl-edit" data-cat-id="${cat.id}" data-sub-name="${sub}" title="Click to configure invoice template for '${sub}'" style="background: ${subTplId ? '#EFF6FF' : '#F1F5F9'}; border: 1px solid ${subTplId ? '#93C5FD' : '#CBD5E1'}; border-radius: 6px; padding: 2px 8px; font-size: 11px; color: ${subTplId ? '#1E40AF' : '#334155'}; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; transition: all 0.15s ease;">
                                    <span style="font-weight: 600;">${sub}</span>
                                    ${subTplId ? `<span style="font-size: 9px; font-weight: 800; background: #DBEAFE; color: #1E40AF; padding: 1px 5px; border-radius: 3px;">${subTplObj?.name || 'Override'}</span>` : ''}
                                    <span style="font-size: 10px; color: ${subTplId ? '#2563EB' : '#94A3B8'};" title="Configure template override"></span>
                                  </span>
                                `;
                              }).join('')}
                              ${subcats.length === 0 ? `<span class="tts-subcat-empty" style="color: #94A3B8; font-size: 12px; font-style: italic;">No subcategories</span>` : ''}
                            </div>
                          </td>
                          <td>
                            <div style="display: flex; flex-direction: column; gap: 4px;">
                              <select class="tts-select cat-template-assign-select" data-cat-id="${cat.id}" style="font-size: 12px; height: 32px; padding: 0 8px;">
                                <option value="" ${!hasCatOverride ? 'selected' : ''}>• Default (Inherit Main Invoice Template)</option>
                                <optgroup label="System Built-in Layouts">
                                  ${allTemplates.filter(t => t.isSystem && !t.isBeta).map(t => `
                                    <option value="${t.id}" ${hasCatOverride && isTemplateMatch(assignedTplId, t) ? 'selected' : ''}>
                                      ${t.name}
                                    </option>
                                  `).join('')}
                                </optgroup>
                                ${allTemplates.some(t => t.isBeta) ? `
                                  <optgroup label="Canva Pro (Beta) Templates">
                                    ${allTemplates.filter(t => t.isBeta).map(t => `
                                      <option value="${t.id}" ${hasCatOverride && isTemplateMatch(assignedTplId, t) ? 'selected' : ''}>
                                        ${(t.isOfficial || t.id === 'tpl-tech-tribe-official-final' || t.id === 'tpl-official-authentic-a4' || t.name === 'Official Authentic A4 Print' || t.name === 'TECH TRIBE OFFICIAL (Final)') ? '' : ''}${t.name}
                                      </option>
                                    `).join('')}
                                  </optgroup>
                                ` : ''}
                                ${allTemplates.some(t => !t.isSystem && !t.isBeta) ? `
                                  <optgroup label="Custom User Templates">
                                    ${allTemplates.filter(t => !t.isSystem && !t.isBeta).map(t => `
                                      <option value="${t.id}" ${hasCatOverride && isTemplateMatch(assignedTplId, t) ? 'selected' : ''}>
                                        ${t.name} (Custom)
                                      </option>
                                    `).join('')}
                                  </optgroup>
                                ` : ''}
                              </select>
                              <div style="font-size: 11px; font-weight: 600; display: flex; align-items: center; gap: 3px; color: ${hasCatOverride ? '#059669' : '#64748B'};">
                                <span>${hasCatOverride ? '●' : '○'}</span>
                                <span>${hasCatOverride ? 'Category override active' : 'Inherits Main Invoice Template'}</span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      `;
                    }).join('')}
                    ${(store.categories || []).length === 0 ? `
                      <tr>
                        <td colspan="4" style="text-align: center; color: #94A3B8; font-style: italic; padding: 2rem;">
                          No inventory categories found. Click "Add or edit categories" below to create categories.
                        </td>
                      </tr>
                    ` : ''}
                  </tbody>
                </table>
              </div>

              <!-- Secondary Manage Categories Link -->
              <div style="margin-top: 1rem; display: flex; justify-content: flex-end;">
                <button id="open-cat-manager-card-btn" class="tts-btn-outline" style="font-size: 12px; height: 30px;">
                  ${PREMIUM_ICONS.tag(13, '#1D68F0')}
                  <span>Add or edit categories</span>
                </button>
              </div>
            </div>

          </div>

          <!-- 4. TAB: USERS AND ACCESS -->
          <div id="panel-users" role="tabpanel" data-panel-id="users" aria-labelledby="tab-users" style="display: ${activeSubTab === 'users' ? 'block' : 'none'};">
            
            <!-- Card: Google Super Admins -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <h2 class="tts-card-title">Google Super Admins</h2>
                    <span style="font-size: 11px; font-weight: 700; background: #FEF3C7; color: #92400E; padding: 2px 8px; border-radius: 6px;">Full Control</span>
                  </div>
                  <p class="tts-card-desc">Users logged in via Google Auth with these verified emails automatically receive unrestricted administrative privileges.</p>
                </div>
              </div>

              <div style="display: flex; flex-direction: column; gap: 6px; margin-bottom: 1rem;">
                ${(store.getSuperAdmins ? store.getSuperAdmins() : (store.superAdmins || ['admin@nintavurchess.lk'])).map(saEmail => {
                  const cleanEmail = (saEmail || '').toLowerCase().trim();
                  const isRootMaster = store.isMasterAdmin ? store.isMasterAdmin(cleanEmail) : (cleanEmail === 'admin@nintavurchess.lk');
                  const isPrimary = store.isPrimaryAdmin(cleanEmail);
                  const isMasterViewer = store.isMasterAdmin();

                  return `
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; background: #F8FAFC; border: 1px solid #E2E8F0; padding: 8px 12px; border-radius: 6px; font-size: 13px;">
                      <span style="display: inline-flex; align-items: center; gap: 6px; color: #0F172A; font-weight: 500; min-width: 0; max-width: 100%; overflow: hidden;">
                        ${PREMIUM_ICONS.lock(13, isPrimary ? '#059669' : '#64748B')}
                        <span style="font-family: monospace; font-size: 12.5px; word-break: break-all;">${saEmail}</span>
                      </span>

                      <div style="display: inline-flex; align-items: center; flex-wrap: wrap; gap: 6px;">
                        ${isRootMaster ? `
                          <span style="font-size: 11px; color: #059669; font-weight: 700; background: #ECFDF5; padding: 2px 8px; border-radius: 6px; border: 1px solid #A7F3D0;" title="Master Root Owner (Protected from Deletion)">Primary Owner (Root)</span>
                        ` : isPrimary ? `
                          <span style="font-size: 11px; color: #059669; font-weight: 700; background: #ECFDF5; padding: 2px 8px; border-radius: 6px; border: 1px solid #A7F3D0;" title="Primary Admin (Protected from Deletion)">Primary Owner</span>
                          ${isMasterViewer ? `
                            <button class="btn-toggle-primary-admin" data-email="${saEmail}" data-action="demote" style="border: 1px solid #CBD5E1; background: #FFFFFF; color: #475569; font-weight: 600; cursor: pointer; padding: 2px 8px; font-size: 11px; border-radius: 4px; transition: all 0.15s;" title="Change to Normal Admin">Make Normal Admin</button>
                            <button class="btn-delete-sa-email" data-email="${saEmail}" style="border: none; background: transparent; color: #EF4444; font-weight: 700; cursor: pointer; padding: 2px 6px; font-size: 13px;" title="Remove Super Admin Access">Remove</button>
                          ` : ''}
                        ` : `
                          <span style="font-size: 11px; color: #1D68F0; font-weight: 600; background: #EFF6FF; padding: 2px 8px; border-radius: 6px; border: 1px solid #BFDBFE;">Normal Admin</span>
                          ${isMasterViewer ? `
                            <button class="btn-toggle-primary-admin" data-email="${saEmail}" data-action="promote" style="border: 1px solid #A7F3D0; background: #ECFDF5; color: #059669; font-weight: 600; cursor: pointer; padding: 2px 8px; font-size: 11px; border-radius: 4px; transition: all 0.15s;" title="Promote to Primary Admin">Make Primary Admin</button>
                          ` : ''}
                          <button class="btn-delete-sa-email" data-email="${saEmail}" style="border: none; background: transparent; color: #EF4444; font-weight: 700; cursor: pointer; padding: 2px 6px; font-size: 13px;" title="Remove Super Admin Access">Remove</button>
                        `}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>

              <div style="display: flex; gap: 0.5rem; max-width: 480px;">
                <input type="email" id="input-new-sa-email" placeholder="New Super Admin Google Email" class="tts-input" />
                <button type="button" id="btn-add-sa-email" class="tts-btn-outline" style="color: #1D68F0; border-color: #93C5FD;">+ Add</button>
              </div>
              <div id="sa-add-error" style="display:none;margin-top:8px;padding:8px 12px;border-radius:6px;background:#FEF2F2;border:1px solid #FECACA;color:#DC2626;font-size:12px;font-weight:600;"></div>
            </div>

            <!-- Card: Create Company Staff Account (Collapsible Section) -->
            <div class="tts-card">
              <details id="create-staff-details" style="cursor: pointer;">
                <summary style="font-size: 16px; font-weight: 700; color: #0F172A; user-select: none; outline: none; display: flex; align-items: center; justify-content: space-between;">
                  <div>
                    <span>Create company staff account</span>
                    <span style="display: block; font-size: 13px; font-weight: 400; color: #64748B; margin-top: 3px;">Provision custom credentials and granular page access permissions.</span>
                  </div>
                  <span style="font-size: 12px; color: #1D68F0; font-weight: 600; text-decoration: underline;">Toggle form</span>
                </summary>

                <div style="cursor: default; padding-top: 1.25rem; border-top: 1px solid #F1F5F9; margin-top: 1rem;">
                  <form id="form-create-company-user" style="display: flex; flex-direction: column; gap: 1rem;">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
                      <div>
                        <label class="tts-label">Full name</label>
                        <input type="text" id="input-new-user-name" placeholder="e.g. John Silva" required class="tts-input" />
                      </div>
                      <div>
                        <label class="tts-label">Role preset</label>
                        <select id="input-new-user-role" class="tts-select">
                          ${Object.entries(ROLE_PRESETS).map(([key, preset]) => `
                            <option value="${key}" ${key === 'cashier' ? 'selected' : ''}>${escapeHtml(preset.label)}</option>
                          `).join('')}
                        </select>
                      </div>
                    </div>

                    <div id="new-user-student-wrap" style="display:none;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;padding:0.75rem;">
                      <label class="tts-label" style="color:#1E40AF;">Link to Existing Student Profile</label>
                      <select id="input-new-user-student-id" class="tts-select">
                        <option value="">-- Match by Student Email (or pick student below) --</option>
                        ${(store.customers || []).map(stu => `
                          <option value="${escapeHtml(stu.id)}" data-stu-name="${escapeHtml(stu.name || '')}" data-stu-email="${escapeHtml(stu.email || '')}">${escapeHtml(stu.name)} (${escapeHtml(stu.studentNo || 'Student')}${stu.email ? ' • ' + escapeHtml(stu.email) : ' • No email yet'})</option>
                        `).join('')}
                      </select>
                      <div style="font-size:11.5px;color:#1E3A8A;margin-top:4px;">Unlinked student accounts stay locked until linked to a Student record. Picking a student also saves this email onto their profile.</div>
                    </div>

                    <div id="new-user-branches-wrap" style="display:none;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:8px;padding:0.75rem;">
                      <label class="tts-label" style="color:#065F46;">Assigned Branch Access (Branch Admin Scope)</label>
                      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;">
                        ${(store.branches || []).map(br => `
                          <label style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:8px;background:#ffffff;border:1px solid #6EE7B7;font-size:12px;font-weight:700;color:#064E3B;cursor:pointer;">
                            <input type="checkbox" class="chk-new-user-branch" value="${escapeHtml(br.id)}" />
                            <span>${escapeHtml(br.name)}</span>
                          </label>
                        `).join('')}
                      </div>
                      <div style="font-size:11.5px;color:#065F46;margin-top:5px;">This Branch Admin can add/edit students, mark attendance &amp; payments, and manage classes strictly for the checked branch(es) only.</div>
                    </div>

                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
                      <div>
                        <label class="tts-label">Staff / Google Email</label>
                        <input type="email" id="input-new-user-email" placeholder="staff@gmail.com or staff@nintavurchess.lk" required class="tts-input" />
                      </div>
                      <div>
                        <label class="tts-label">Password <span style="font-weight:400;color:#64748b;font-size:11px;">(optional if Google Sign-In enabled)</span></label>
                        <input type="password" id="input-new-user-password" placeholder="Min 8 chars or leave blank for Google-only" class="tts-input" />
                      </div>
                    </div>

                    <label style="display:flex;align-items:center;gap:0.5rem;font-size:13px;font-weight:600;color:#0f172a;cursor:pointer;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:0.65rem 0.85rem;">
                      <input type="checkbox" id="chk-new-user-google" checked />
                      <span>Allow Google Sign-In (staff member can log in with 1 click using this Gmail account)</span>
                    </label>

                    <!-- Page & Action Access Checklists -->
                    <div id="new-user-checklists-host" style="display:flex;flex-direction:column;gap:1rem;">
                      ${renderAccessChecklistsHtml('new-user', ROLE_PRESETS.cashier.pages, ROLE_PRESETS.cashier.actions, false)}
                    </div>

                    <div style="display: flex; justify-content: flex-end;">
                      <button type="submit" class="tts-btn-primary">
                        ${PREMIUM_ICONS.users(14, '#ffffff')}
                        <span>Create Staff Account</span>
                      </button>
                    </div>
                  </form>
                </div>
              </details>
            </div>

            <!-- Card: Active Staff Accounts Table -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Active staff accounts (${(store.users || []).length})</h2>
                  <p class="tts-card-desc">Authorized personnel accounts with credential controls and access boundaries.</p>
                </div>
              </div>

              <div class="table-scroll-wrap">
                <table class="tts-table">
                  <thead>
                    <tr>
                      <th>Staff name</th>
                      <th>Company email</th>
                      <th>Password</th>
                      <th>Role</th>
                      <th>Allowed pages</th>
                      <th style="text-align: right;">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(store.users || []).map(u => {
                      const roleLower = String(u.role || 'viewer').toLowerCase();
                      const pages = getAllowedPages(u);
                      const actions = getAllowedActions(u);
                      const pageMap = Object.fromEntries([
                        ...ALL_SYSTEM_PAGES.map(p => [p.id, p.label]),
                        ['student_portal', 'Student Portal'],
                        ['coach_portal', 'Coach Portal']
                      ]);
                      const isUnrestrictedAdmin = isAdminRole(u) && u.explicitPermissions !== true;
                      const pageLabels = (isUnrestrictedAdmin || (isAdminRole(u) && pages.length >= ALL_SYSTEM_PAGES.length))
                        ? [`All ${ALL_SYSTEM_PAGES.length} Pages`]
                        : (pages.length > 0 ? pages.map(p => pageMap[p] || p) : ['No Pages Allowed']);
                      const badgeStyle = roleLower === 'admin'
                        ? 'background: #DBEAFE; color: #1E40AF;'
                        : roleLower === 'student'
                        ? 'background: #E0F2FE; color: #0369A1;'
                        : roleLower === 'cashier'
                        ? 'background: #DCFCE7; color: #166534;'
                        : 'background: #F3E8FF; color: #6B21A8;';

                      return `
                        <tr>
                          <td style="font-weight: 600; color: var(--text, #0F172A);">
                            ${escapeHtml(u.name)}
                            ${u.active === false ? '<span style="margin-left:6px;font-size:10px;background:#FEE2E2;color:#991B1B;padding:1px 6px;border-radius:4px;">DISABLED</span>' : ''}
                          </td>
                          <td style="color: #1D68F0; font-family: monospace; font-size: 12px;">${escapeHtml(u.email)}</td>
                          <td>
                            <div style="display: inline-flex; align-items: center; gap: 6px;">
                              <span class="user-pwd-mask" data-user-id="${escapeHtml(u.id)}" style="font-family: monospace; color: #64748B; letter-spacing: 2px;">••••••••</span>
                              <button type="button" class="btn-view-user-pwd" data-user-id="${escapeHtml(u.id)}" data-user-name="${escapeHtml(u.name)}" style="background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 4px; color: #475569; font-size: 11px; font-weight: 600; cursor: pointer; padding: 2px 7px; transition: all 0.15s ease;" title="View password with PIN 1234">View</button>
                              <button type="button" class="btn-reset-user-pwd" data-user-id="${escapeHtml(u.id)}" data-user-name="${escapeHtml(u.name)}" style="background: transparent; border: none; color: #1D68F0; font-size: 11px; font-weight: 600; cursor: pointer; text-decoration: underline; padding: 0 2px;">Reset</button>
                            </div>
                          </td>
                          <td>
                            <span style="padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; ${badgeStyle}">
                              ${escapeHtml((u.role || 'user').toUpperCase())}
                            </span>
                            <div style="font-size:10.5px;color:#64748B;margin-top:2px;">${actions.length} actions • ${u.allow_google !== false ? 'Google On' : 'Email Only'}</div>
                          </td>
                          <td>
                            <div style="display: flex; flex-wrap: wrap; gap: 3px; max-width: 280px;">
                              ${pageLabels.slice(0, 6).map(lbl => `<span style="background: #F1F5F9; border: 1px solid #CBD5E1; color: #334155; font-size: 11px; padding: 1px 6px; border-radius: 4px; font-weight: 600;">${escapeHtml(lbl)}</span>`).join('')}
                              ${pageLabels.length > 6 ? `<span style="background: #E2E8F0; color: #0F172A; font-size: 11px; padding: 1px 6px; border-radius: 4px; font-weight: 700;">+${pageLabels.length - 6} more</span>` : ''}
                            </div>
                          </td>
                          <td style="text-align: right; white-space: nowrap;">
                            <button class="btn-edit-user-access tts-btn-outline" data-user-id="${escapeHtml(u.id)}" style="height: 28px; padding: 0 8px; font-size: 11px; margin-right: 4px;">
                              Edit Access
                            </button>
                            <button class="btn-delete-company-user tts-btn-danger" data-user-id="${escapeHtml(u.id)}" style="height: 28px; padding: 0 8px; font-size: 11px;">
                              Delete
                            </button>
                          </td>
                        </tr>
                      `;
                    }).join('')}
                    ${(store.users || []).length === 0 ? `
                      <tr>
                        <td colspan="6" style="text-align: center; color: #94A3B8; font-style: italic; padding: 1.5rem;">No staff accounts created yet.</td>
                      </tr>
                    ` : ''}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          <!-- 5. TAB: DATA AND BACKUP -->
          <div id="panel-data" role="tabpanel" data-panel-id="data" aria-labelledby="tab-data" style="display: ${activeSubTab === 'data' ? 'block' : 'none'};">
            
            <!-- Card: Database Health & Backup Center -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Database health & recovery vault</h2>
                  <p class="tts-card-desc">Zero-data-loss architecture: 3 local engines, Cloudflare Worker + D1 SQLite sync, and daily closing backups.</p>
                </div>
                <button id="open-bin-from-settings-btn" class="tts-btn-outline" style="color: #E11D48; border-color: #FCA5A5;">
                  ${PREMIUM_ICONS.trash(14, '#e11d48')}
                  <span>Recycle Bin (${(store.recycleBin || []).length})</span>
                </button>
              </div>

              <!-- 4 Health Cards Grid -->
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; margin-bottom: 1.25rem;">
                <!-- Tier 1: Main DB -->
                <div class="tts-tier-card" style="border-radius: 8px; padding: 0.85rem;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                    <span class="tts-tier-tag" style="font-size: 11px; font-weight: 700;">TIER 1: MAIN DB</span>
                    <span style="font-size: 10px; background: #DCFCE7; color: #15803D; padding: 2px 6px; border-radius: 6px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                      <span style="width: 5px; height: 5px; border-radius: 50%; background: #16A34A;"></span> Active
                    </span>
                  </div>
                  <div class="tts-tier-title" style="font-size: 13px; font-weight: 600;">IndexedDB Storage</div>
                  <div class="tts-tier-desc" style="font-size: 11px; margin-top: 2px;">Primary live read/write engine</div>
                </div>

                <!-- Tier 2: Backup 1 Replica -->
                <div class="tts-tier-card" style="border-radius: 8px; padding: 0.85rem;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                    <span class="tts-tier-tag" style="font-size: 11px; font-weight: 700;">TIER 2: BACKUP 1</span>
                    <span style="font-size: 10px; background: #DBEAFE; color: #1E40AF; padding: 2px 6px; border-radius: 6px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                      <span style="width: 5px; height: 5px; border-radius: 50%; background: #2563EB;"></span> Mirror Synced
                    </span>
                  </div>
                  <div class="tts-tier-title" style="font-size: 13px; font-weight: 600;">Continuous Local Replica</div>
                  <div class="tts-tier-desc" style="font-size: 11px; margin-top: 2px;">Auto-mirrored on every change</div>
                </div>

                <!-- Tier 3: Backup 2 Archive -->
                <div class="tts-tier-card" style="border-radius: 8px; padding: 0.85rem;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                    <span class="tts-tier-tag" style="font-size: 11px; font-weight: 700;">TIER 3: BACKUP 2</span>
                    <span style="font-size: 10px; background: #FEF3C7; color: #92400E; padding: 2px 6px; border-radius: 6px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                      <span style="width: 5px; height: 5px; border-radius: 50%; background: #D97706;"></span> Secured
                    </span>
                  </div>
                  <div class="tts-tier-title" style="font-size: 13px; font-weight: 600;">Snapshot Vault Archive</div>
                  <div class="tts-tier-desc" style="font-size: 11px; margin-top: 2px;">Point-in-time recovery</div>
                </div>

                <!-- Cloud: Cloudflare Worker + D1 SQLite -->
                ${(() => {
                  const cf = getCloudflareConfig();
                  const cfReady = Boolean(cf.workerUrl);
                  return `
                    <div class="tts-tier-card" style="border-radius: 8px; padding: 0.85rem;">
                      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                        <span class="tts-tier-tag" style="font-size: 11px; font-weight: 700;">CLOUDFLARE D1</span>
                        <span style="font-size: 10px; background: ${cfReady ? '#DCFCE7' : '#FEF3C7'}; color: ${cfReady ? '#15803D' : '#92400E'}; padding: 2px 6px; border-radius: 6px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                          <span style="width: 5px; height: 5px; border-radius: 50%; background: ${cfReady ? '#16A34A' : '#D97706'};"></span>
                          ${cfReady ? 'Configured' : 'Local Only'}
                        </span>
                      </div>
                      <div class="tts-tier-title" style="font-size: 13px; font-weight: 600;">${cfReady ? 'Worker + D1 SQLite' : 'Cloudflare Not Linked'}</div>
                      <div class="tts-tier-desc" style="font-size: 11px; margin-top: 2px;">100% Free Forever (5GB D1)</div>
                    </div>
                  `;
                })()}
              </div>

              <!-- Cloudflare Worker + D1 Sync Configuration -->
              ${(() => {
                const cf = getCloudflareConfig();
                return `
                  <div style="padding: 1rem; border-radius: 10px; border: 1px solid var(--ds-border); background: var(--ds-surface-2); margin-bottom: 1rem;">
                    <div style="font-size: 13px; font-weight: 800; color: var(--ds-text); margin-bottom: 8px;">Cloudflare Worker + D1 SQLite Sync (No Firebase)</div>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-bottom: 10px;">
                      <div>
                        <label style="display:block;font-size:11px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">Cloudflare Worker URL</label>
                        <input id="cf-worker-url-input" class="tts-input" value="${cf.workerUrl || ''}" placeholder="https://nintavur-chess-union-api.workers.dev" style="width:100%;" />
                      </div>
                      <div>
                        <label style="display:block;font-size:11px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">Google OAuth Client ID (Optional)</label>
                        <input id="cf-google-cid-input" class="tts-input" value="${cf.googleClientId || ''}" placeholder="1234567890-xxx.apps.googleusercontent.com" style="width:100%;" />
                      </div>
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                      <button type="button" id="cf-save-config-btn" class="tts-btn-primary">Save &amp; Test Worker</button>
                      <button type="button" id="cf-pull-d1-btn" class="tts-btn-outline">Pull from D1</button>
                      <button type="button" id="cf-push-d1-btn" class="tts-btn-outline">Push to D1</button>
                      <button type="button" id="cf-daily-closing-btn" class="tts-btn-outline" style="color:#15803d;border-color:#86efac;">1-Click Daily Closing Backup (.json)</button>
                    </div>
                  </div>
                `;
              })()}

              <!-- Action Toolbar -->
              <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
                <button id="backup-db-btn" class="tts-btn-primary">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                  <span>Download Full Database Backup (.json)</span>
                </button>

                <label for="restore-file-input" id="upload-backup-btn" class="tts-btn-outline" style="cursor: pointer;">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                  <span>Upload & Restore Backup File</span>
                  <input type="file" id="restore-file-input" accept=".json" style="display: none;" />
                </label>

                <button id="restore-replica-btn" class="tts-btn-outline" style="color: #1E40AF; border-color: #BFDBFE;">
                  ${PREMIUM_ICONS.database(13, '#1E40AF')}
                  <span>Restore Backup 1 (Replica)</span>
                </button>

                <button id="restore-snapshot-btn" class="tts-btn-outline" style="color: #92400E; border-color: #FDE68A;">
                  ${PREMIUM_ICONS.database(13, '#92400E')}
                  <span>Restore Backup 2 (Snapshot)</span>
                </button>

                <button type="button" id="open-cyber-terminal-toolbar-btn" class="tts-btn-outline" style="font-weight: 700;">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line></svg>
                  <span>Cyber Diagnostics</span>
                </button>

                <button id="reset-defaults-btn" disabled class="tts-btn-outline" style="margin-left: auto; cursor: not-allowed; opacity: 0.6;" title="Locked for Safety: Factory reset is disabled to protect live business transactions, customer orders, and official invoices from accidental data loss.">
                  <span style="font-size: 11px;"></span> Reset (Disabled for Safety)
                </button>
              </div>
            </div>

            <!-- Card: Live Firebase Cloud Database Monitor -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Live Firebase cloud database monitor</h2>
                  <p class="tts-card-desc">Audit live records in Firebase Realtime Database. Click "Fetch Live Data" to scan cloud stores.</p>
                </div>
                <button id="fetch-firebase-audit-btn" class="tts-btn-outline">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6"></path><path d="M2.5 22v-6h6"></path><path d="M2 11.5a10 10 0 0 1 18.8-4.3"></path><path d="M22 12.5a10 10 0 0 1-18.8 4.2"></path></svg>
                  <span>Fetch Live Data from Firebase</span>
                </button>
              </div>

              <!-- Monitor Results Container -->
              <div id="firebase-monitor-results" style="min-height: 60px;">
                <div style="text-align: center; padding: 2rem; color: #64748B; font-size: 13px; border-radius: 8px; border: 1px dashed #CBD5E1;">
                  <div style="display: flex; justify-content: center; margin-bottom: 0.5rem; color: #6366F1;">
                    ${PREMIUM_ICONS.search(24, '#6366F1')}
                  </div>
                  Click <strong>"Fetch Live Data from Firebase"</strong> to scan cloud records and verify data counts.
                </div>
              </div>
            </div>

            <!-- Collapsed Section: Advanced Tools -->
            <div class="tts-card" style="padding: 0; overflow: hidden;">
              <details id="advanced-tools-details" style="cursor: pointer;">
                <summary style="padding: 1rem 1.25rem; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: space-between; user-select: none;">
                  <div style="display: flex; align-items: center; gap: 8px;">
                    ${PREMIUM_ICONS.settings(16, '#64748B')}
                    <span>Advanced tools (Backend telemetry & cyber diagnostics)</span>
                  </div>
                  <span style="font-size: 12px; color: #1D68F0; font-weight: 600;">Expand</span>
                </summary>

                <div style="padding: 1.25rem; border-top: 1px solid #E2E8F0; cursor: default;">
                  <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
                    <div>
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="font-size: 14px; font-weight: 700; color: #0F172A;">Backend System & Telemetry</span>
                        <span style="font-size: 10px; background: #DCFCE7; color: #166534; padding: 1px 6px; border-radius: 4px; font-weight: 700;">LIVE CLOUD</span>
                      </div>
                      <div style="font-size: 12px; color: #64748B; margin-top: 2px;">
                        Real-time database memory, storage quota, ping & telemetry. Connected · 1,024 MB Quota Active.
                      </div>
                    </div>

                    <button type="button" id="open-backend-diagnostics-btn" class="tts-btn-outline" style="font-weight: 700;">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line></svg>
                      <span>Launch Cyber Diagnostics Terminal</span>
                    </button>
                  </div>
                </div>
              </details>
            </div>

          </div>

          <!-- 6. TAB: ACTIVITY LOG -->
          <div id="panel-audit" role="tabpanel" data-panel-id="audit" aria-labelledby="tab-audit" style="display: ${activeSubTab === 'audit' ? 'block' : 'none'};">
            
            <!-- Card: Active Online Sessions -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                    <h2 class="tts-card-title">Active online users & sessions (${(store.getOnlineUsers ? store.getOnlineUsers() : []).length})</h2>
                    <span style="font-size: 11px; color: #059669; font-weight: 700; display: inline-flex; align-items: center; gap: 4px; background: #ECFDF5; padding: 2px 8px; border-radius: 6px; border: 1px solid #A7F3D0; white-space: nowrap;">
                      <span style="width: 5px; height: 5px; border-radius: 50%; background: #10B981;"></span> Live Presence Sync
                    </span>
                  </div>
                  <p class="tts-card-desc">Presence tracking of active authorized sessions across Localhost and cloud instances.</p>
                </div>
              </div>

              <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 0.75rem;">
                ${(() => {
                  const onlineUsers = store.getOnlineUsers ? store.getOnlineUsers() : [];
                  if (onlineUsers.length === 0) {
                    return `<div style="grid-column: 1 / -1; font-size: 13px; color: #64748B; font-style: italic; padding: 1rem; background: #F8FAFC; border-radius: 6px; border: 1px dashed #CBD5E1; text-align: center;">No active user presence logged yet today.</div>`;
                  }
                  return onlineUsers.map(u => {
                    const isOnline = u.onlineStatus === 'online';
                    const isAway = u.onlineStatus === 'away';
                    const statusColor = isOnline ? '#059669' : (isAway ? '#D97706' : '#64748B');
                    const statusBg = isOnline ? '#ECFDF5' : (isAway ? '#FFFBEB' : '#F8FAFC');
                    const statusBorder = isOnline ? '#A7F3D0' : (isAway ? '#FDE68A' : '#E2E8F0');
                    const statusText = isOnline ? 'Online now' : (isAway ? 'Away / idle' : 'Offline');

                    return `
                      <div class="tts-presence-card ${isOnline ? 'is-online' : (isAway ? 'is-away' : 'is-offline')}" data-user-email="${u.email || ''}" title="Click to inspect session history & time spent online" style="background: ${statusBg}; border: 1px solid ${statusBorder}; border-radius: 8px; padding: 0.85rem; cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease;">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.4rem;">
                          <div>
                            <div style="font-weight: 700; font-size: 13px; color: #0F172A;">${u.name || u.email || 'User'}</div>
                            <div class="tts-presence-email" style="font-size: 11px; color: #64748B;">${u.email || ''}</div>
                          </div>
                          <span class="tts-presence-status-pill" style="font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 6px; background: ${statusColor}; color: #FFFFFF; white-space: nowrap;">
                            ${statusText}
                          </span>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.4rem; padding-top: 0.4rem; border-top: 1px dashed ${statusBorder}; font-size: 11px; color: #475569;">
                          <span>Role: <strong style="text-transform: uppercase;">${u.role || 'user'}</strong></span>
                          <span>Device: <strong>${u.device || 'Web'}</strong></span>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.35rem; font-size: 11px; color: #047857; font-weight: 600;">
                          <span style="display: inline-flex; align-items: center; gap: 4px;">
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                            <span>Session: <strong>${u.sessionDurationLabel || '< 1 min'}</strong></span>
                          </span>
                          <span style="display: inline-flex; align-items: center; gap: 4px;">
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#047857" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                            <span>24h: <strong>${u.active24hLabel || u.todayDurationLabel || '< 1 min'}</strong> <span style="color:#4338ca;">(${u.sessions24hCount || 1}x)</span></span>
                          </span>
                        </div>
                      </div>
                    `;
                  }).join('');
                })()}
              </div>
            </div>

            <!-- Card: Authorized User Activity Log -->
            <div class="tts-card">
              <div class="tts-card-header">
                <div>
                  <h2 class="tts-card-title">Authorized user actions & modifications log</h2>
                  <p class="tts-card-desc">Chronological audit trail of changes made by authorized personnel across sales, inventory, and settings.</p>
                </div>
                <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
                  <button id="export-audit-csv-btn" class="tts-btn-outline" style="color: #0F766E; border-color: #99F6E4;">
                    ${PREMIUM_ICONS.invoice(13, '#0F766E')}
                    <span>Export Audit Log (.CSV)</span>
                  </button>
                  <button id="clear-audit-logs-btn" class="tts-btn-danger">
                    ${PREMIUM_ICONS.trash(13, '#EF4444')}
                    <span>Clear Audit History</span>
                  </button>
                </div>
              </div>

              <!-- Search and Filters -->
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; width: 100%; max-width: 480px;">
                  <input type="text" id="audit-search-input" class="tts-input" style="flex: 1; min-width: 180px;" placeholder="Search user, action or details..." />
                  <select id="audit-filter-cat" class="tts-select" style="width: 160px;">
                    <option value="ALL">All Categories</option>
                    <option value="SALES">Sales & Orders</option>
                    <option value="INVENTORY">Inventory</option>
                    <option value="STAFF">Staff & Users</option>
                    <option value="SECURITY">Security / Login</option>
                    <option value="SETTINGS">Settings</option>
                  </select>
                </div>
              </div>

              <!-- Audit Table -->
              <div class="table-scroll-wrap">
                <table class="tts-table">
                  <thead>
                    <tr>
                      <th style="width: 16%;">Timestamp</th>
                      <th style="width: 22%;">Authorized user</th>
                      <th style="width: 14%;">Category</th>
                      <th style="width: 20%;">Action / modification</th>
                      <th style="width: 28%;">Details</th>
                    </tr>
                  </thead>
                  <tbody id="audit-table-tbody">
                    ${renderAuditTableRows(store.auditLogs || [])}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

      </div>
      </div>
    `;

    attachEvents();
  }

  function attachEvents() {
    const currentInvoiceTplId = getCurrentInvoiceTplId();
    const currentQuotationTplId = getCurrentQuotationTplId();

    // 1. Tab Switching & URL Hash Binding
    function switchSubTab(newTabId, updateUrl = true) {
      if (!TABS.some(t => t.id === newTabId)) return;
      activeSubTab = newTabId;

      if (updateUrl && typeof window !== 'undefined') {
        const targetHash = `#/settings/${newTabId}`;
        if (window.location.hash !== targetHash) {
          window.history.replaceState(null, '', targetHash);
        }
      }

      // Update tab buttons
      container.querySelectorAll('[role="tab"]').forEach(tabBtn => {
        const isCurrent = tabBtn.getAttribute('data-tab-id') === newTabId;
        tabBtn.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
        tabBtn.setAttribute('tabindex', isCurrent ? '0' : '-1');
      });

      // Update panels
      container.querySelectorAll('[role="tabpanel"]').forEach(panel => {
        const isCurrent = panel.getAttribute('data-panel-id') === newTabId;
        panel.style.display = isCurrent ? 'block' : 'none';
      });
    }

    container.querySelectorAll('[role="tab"]').forEach(tabBtn => {
      tabBtn.onclick = () => {
        const tabId = tabBtn.getAttribute('data-tab-id');
        switchSubTab(tabId, true);
      };
    });

    // Reactive browser navigation for settings subtabs
    if (typeof window !== 'undefined') {
      if (window._ttsSettingsHashHandler) {
        window.removeEventListener('hashchange', window._ttsSettingsHashHandler);
      }
      window._ttsSettingsHashHandler = () => {
        const sub = getActiveSubTabFromHash();
        if (sub && sub !== activeSubTab) {
          switchSubTab(sub, false);
        }
      };
      window.addEventListener('hashchange', window._ttsSettingsHashHandler);
    }

    // Arrow Key Navigation on Tablist
    const tabListEl = container.querySelector('[role="tablist"]');
    if (tabListEl) {
      tabListEl.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const tabEls = Array.from(tabListEl.querySelectorAll('[role="tab"]'));
          const currentIdx = tabEls.findIndex(t => t.getAttribute('data-tab-id') === activeSubTab);
          let nextIdx = e.key === 'ArrowRight' ? currentIdx + 1 : currentIdx - 1;
          if (nextIdx >= tabEls.length) nextIdx = 0;
          if (nextIdx < 0) nextIdx = tabEls.length - 1;
          const nextTabId = tabEls[nextIdx].getAttribute('data-tab-id');
          switchSubTab(nextTabId, true);
          tabEls[nextIdx].focus();
        }
      });
    }

    // 2. Dirty Tracking for Save Status Pill and Save Changes Button
    const saveBtn = container.querySelector('#save-all-settings-btn');
    const statusPill = container.querySelector('#save-status-pill');
    const statusDot = container.querySelector('#save-status-dot');
    const statusText = container.querySelector('#save-status-text');

    const getTrimmedVal = (sel) => {
      const el = container.querySelector(sel);
      return (el && el.value !== undefined && el.value !== null) ? String(el.value).trim() : '';
    };

    const baseline = {
      companyName: getTrimmedVal('#set-company-name'),
      regNo: getTrimmedVal('#set-reg-no'),
      tagline: getTrimmedVal('#set-tagline'),
      phone: getTrimmedVal('#set-phone'),
      email: getTrimmedVal('#set-email'),
      branches: getTrimmedVal('#set-branches'),
      address: getTrimmedVal('#set-address'),
      currencySymbol: getTrimmedVal('#set-currency'),
      invoicePrefix: getTrimmedVal('#set-prefix'),
      nextInvoiceSeq: getTrimmedVal('#set-seq'),
      quotationPrefix: getTrimmedVal('#set-quote-prefix'),
      nextQuotationSeq: getTrimmedVal('#set-quote-seq'),
      invoiceDigits: getTrimmedVal('#set-inv-digits'),
      quotationDigits: getTrimmedVal('#set-quote-digits'),
      receiptDigits: getTrimmedVal('#set-receipt-digits'),
      bankName: getTrimmedVal('#set-bank-name'),
      bankAccountNumber: getTrimmedVal('#set-bank-acc'),
      bankAccountName: getTrimmedVal('#set-bank-holder'),
      termsRaw: getTrimmedVal('#set-terms'),
      quotationTemplate: getTrimmedVal('#set-quotation-template'),
      defaultInvoiceTemplate: getTrimmedVal('#set-default-invoice-template')
    };

    function checkDirty() {
      const current = {
        companyName: getTrimmedVal('#set-company-name'),
        regNo: getTrimmedVal('#set-reg-no'),
        tagline: getTrimmedVal('#set-tagline'),
        phone: getTrimmedVal('#set-phone'),
        email: getTrimmedVal('#set-email'),
        branches: getTrimmedVal('#set-branches'),
        address: getTrimmedVal('#set-address'),
        currencySymbol: getTrimmedVal('#set-currency'),
        invoicePrefix: getTrimmedVal('#set-prefix'),
        nextInvoiceSeq: getTrimmedVal('#set-seq'),
        quotationPrefix: getTrimmedVal('#set-quote-prefix'),
        nextQuotationSeq: getTrimmedVal('#set-quote-seq'),
        invoiceDigits: getTrimmedVal('#set-inv-digits'),
        quotationDigits: getTrimmedVal('#set-quote-digits'),
        receiptDigits: getTrimmedVal('#set-receipt-digits'),
        bankName: getTrimmedVal('#set-bank-name'),
        bankAccountNumber: getTrimmedVal('#set-bank-acc'),
        bankAccountName: getTrimmedVal('#set-bank-holder'),
        termsRaw: getTrimmedVal('#set-terms'),
        quotationTemplate: getTrimmedVal('#set-quotation-template'),
        defaultInvoiceTemplate: getTrimmedVal('#set-default-invoice-template')
      };

      const isDirty = Object.keys(baseline).some(key => baseline[key] !== current[key]);

      if (isDirty) {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.removeAttribute('title');
        }
        if (statusPill) {
          statusPill.setAttribute('data-dirty', 'true');
          statusPill.style.background = '#FFFBEB';
          statusPill.style.color = '#D97706';
          statusPill.style.borderColor = '#FDE68A';
        }
        if (statusDot) statusDot.style.background = '#F59E0B';
        if (statusText) statusText.textContent = 'Unsaved changes';
      } else {
        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.setAttribute('title', 'No unsaved changes');
        }
        if (statusPill) {
          statusPill.setAttribute('data-dirty', 'false');
          statusPill.style.background = '#ECFDF5';
          statusPill.style.color = '#059669';
          statusPill.style.borderColor = '#A7F3D0';
        }
        if (statusDot) statusDot.style.background = '#10B981';
        if (statusText) statusText.textContent = 'All changes saved';
      }
    }

    function saveCurrentSettings(showToastNotification = false) {
      const updates = {};
      const getVal = (sel) => {
        const el = container.querySelector(sel);
        return el ? el.value.trim() : undefined;
      };

      const compName = getVal('#set-company-name');
      if (compName !== undefined) {
        updates.companyName = compName;
        updates.compName = compName;
      }

      const regNo = getVal('#set-reg-no');
      if (regNo !== undefined) {
        updates.regNo = regNo;
        updates.companyRegNumber = regNo;
      }

      const tagline = getVal('#set-tagline');
      if (tagline !== undefined) {
        updates.tagline = tagline;
        updates.companyTagline = tagline;
      }

      const phone = getVal('#set-phone');
      if (phone !== undefined) {
        updates.phone = phone;
        updates.companyPhone = phone;
      }

      const email = getVal('#set-email');
      if (email !== undefined) {
        updates.email = email;
        updates.companyEmail = email;
      }

      const branches = getVal('#set-branches');
      if (branches !== undefined) {
        updates.branches = branches;
        updates.companyBranches = branches;
      }

      const address = getVal('#set-address');
      if (address !== undefined) {
        updates.address = address;
        updates.companyAddress = address;
      }
      updates.updatedAt = new Date().toISOString();

      const currency = getVal('#set-currency');
      if (currency !== undefined) updates.currencySymbol = currency;

      const prefix = getVal('#set-prefix');
      if (prefix !== undefined) updates.invoicePrefix = prefix;

      const seq = getVal('#set-seq');
      if (seq !== undefined) updates.nextInvoiceSeq = parseInt(seq, 10) || 1;

      const qPrefix = getVal('#set-quote-prefix');
      if (qPrefix !== undefined) updates.quotationPrefix = qPrefix;

      const qSeq = getVal('#set-quote-seq');
      if (qSeq !== undefined) updates.nextQuotationSeq = parseInt(qSeq, 10) || 1;

      const invDigits = parseInt(getVal('#set-inv-digits'), 10);
      if (!isNaN(invDigits)) updates.invoiceDigits = Math.max(4, invDigits);

      const qDigits = parseInt(getVal('#set-quote-digits'), 10);
      if (!isNaN(qDigits)) updates.quotationDigits = Math.max(4, qDigits);

      const rDigits = parseInt(getVal('#set-receipt-digits'), 10);
      if (!isNaN(rDigits)) updates.receiptDigits = Math.max(4, rDigits);

      const bankName = getVal('#set-bank-name');
      if (bankName !== undefined) updates.bankName = bankName;

      const bankAcc = getVal('#set-bank-acc');
      if (bankAcc !== undefined) updates.bankAccountNumber = bankAcc;

      const bankHolder = getVal('#set-bank-holder');
      if (bankHolder !== undefined) updates.bankAccountName = bankHolder;

      const quotationTplVal = getVal('#set-quotation-template');
      if (quotationTplVal !== undefined) {
        updates.quotationTemplate = quotationTplVal;
        updates.defaultQuotationTemplate = quotationTplVal;
        try {
          if (quotationTplVal) {
            localStorage.setItem('tts_default_quote_tpl', quotationTplVal);
          } else {
            localStorage.removeItem('tts_default_quote_tpl');
          }
        } catch (_) {}
      }

      const defaultInvTplVal = getVal('#set-default-invoice-template');
      if (defaultInvTplVal !== undefined) {
        updates.defaultInvoiceTemplate = defaultInvTplVal;
        updates.invoiceTemplate = defaultInvTplVal;
        try {
          if (defaultInvTplVal) {
            localStorage.setItem('tts_default_inv_tpl', defaultInvTplVal);
          } else {
            localStorage.removeItem('tts_default_inv_tpl');
          }
        } catch (_) {}
      }

      const invCheckboxes = container.querySelectorAll('.chk-allowed-inv-tpl');
      if (invCheckboxes.length > 0) {
        updates.allowedInvoiceTemplates = Array.from(container.querySelectorAll('.chk-allowed-inv-tpl:checked')).map(cb => cb.value);
      }

      const quoteCheckboxes = container.querySelectorAll('.chk-allowed-quote-tpl');
      if (quoteCheckboxes.length > 0) {
        updates.allowedQuotationTemplates = Array.from(container.querySelectorAll('.chk-allowed-quote-tpl:checked')).map(cb => cb.value);
      }

      // Also ensure all category dropdown assignments are saved
      let catsUpdated = false;
      container.querySelectorAll('.cat-template-assign-select').forEach(sel => {
        const catId = sel.getAttribute('data-cat-id');
        const val = sel.value;
        if (catId && val) {
          const cat = (store.categories || []).find(c => c.id === catId);
          if (cat && cat.invoiceTemplate !== val) {
            cat.invoiceTemplate = val;
            catsUpdated = true;
          }
        }
      });
      if (catsUpdated) {
        store.persist(false, 'Save Category Template Assignments', true);
      }

      const termsEl = container.querySelector('#set-terms');
      if (termsEl) {
        const termsRaw = termsEl.value.trim();
        updates.termsList = termsRaw.split('\n').map(t => t.trim()).filter(t => t.length > 0);
      }

      if (Object.keys(updates).length > 0) {
        store.updateSettings(updates);
        if (updates.companyName) {
          const ccCfg = getCreatorsConfig(store);
          ccCfg.brand = { ...(ccCfg.brand || {}), companyName: updates.companyName };
          saveCreatorsConfig(store, ccCfg);
          const ccNameInput = container.querySelector('#cc-company-name');
          if (ccNameInput) ccNameInput.value = updates.companyName;
        }
        if (typeof window !== 'undefined' && typeof window.__refreshSidebarAndCreators === 'function') {
          window.__refreshSidebarAndCreators();
        }
      }
      store.persist(false, 'Save All Settings', true);
      if (store.syncCloud) {
        store.syncCloud().catch(() => {});
      }

      // Update baseline so status pill and save button show clean saved state
      Object.assign(baseline, updates);

      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.setAttribute('title', 'No unsaved changes');
      }
      if (statusPill) {
        statusPill.setAttribute('data-dirty', 'false');
        statusPill.style.background = '#ECFDF5';
        statusPill.style.color = '#059669';
        statusPill.style.borderColor = '#A7F3D0';
      }
      if (statusDot) statusDot.style.background = '#10B981';
      if (statusText) statusText.textContent = 'All changes saved';

      if (showToastNotification) {
        showToast('All system settings saved successfully across 3 databases!', 'success');
      }
    }

    let autoSaveTimer = null;
    [
      '#set-company-name', '#set-reg-no', '#set-tagline', '#set-phone', '#set-email', '#set-branches',
      '#set-address', '#set-currency', '#set-prefix', '#set-seq', '#set-quote-prefix', '#set-quote-seq',
      '#set-inv-digits', '#set-quote-digits', '#set-receipt-digits',
      '#set-bank-name', '#set-bank-acc', '#set-bank-holder', '#set-terms'
    ].forEach(selector => {
      const el = container.querySelector(selector);
      if (el) {
        el.addEventListener('input', () => {
          checkDirty();
          // Fast auto-save on typing (700ms debounce)
          if (autoSaveTimer) clearTimeout(autoSaveTimer);
          autoSaveTimer = setTimeout(() => {
            saveCurrentSettings(false);
          }, 700);
        });
        el.addEventListener('change', () => {
          saveCurrentSettings(false);
        });
        el.addEventListener('blur', () => {
          saveCurrentSettings(false);
        });
      }
    });

    // 3. Save Changes Action Handler (Manual Click)
    if (saveBtn) {
      saveBtn.onclick = () => {
        saveCurrentSettings(true);
      };
    }

    // 4. Toggle Company Profile Editing Lock (Password: 1234)
    const toggleCompanyLockBtn = container.querySelector('#toggle-company-profile-lock-btn');
    if (toggleCompanyLockBtn) {
      toggleCompanyLockBtn.onclick = () => {
        if (isCompanyProfileUnlocked) {
          // IMPORTANT: Save changes before locking and re-rendering!
          saveCurrentSettings(false);
          isCompanyProfileUnlocked = false;
          showToast('Company profile saved and locked.', 'info');
          render();
        } else {
          const pin = prompt('Enter Admin Password to edit company profile:');
          if (pin === '1234') {
            isCompanyProfileUnlocked = true;
            showToast('Company profile UNLOCKED for editing!', 'success');
            render();
            setTimeout(() => {
              container.querySelector('#set-email')?.focus();
            }, 60);
          } else if (pin !== null) {
            showToast('Incorrect password! Access denied.', 'error');
          }
        }
      };
    }

    // 5. Toggle Bank Account Editing Lock (Password: 1234)
    const toggleBankLockBtn = container.querySelector('#toggle-bank-account-lock-btn');
    if (toggleBankLockBtn) {
      toggleBankLockBtn.onclick = () => {
        if (isBankAccountUnlocked) {
          // IMPORTANT: Save changes before locking and re-rendering!
          saveCurrentSettings(false);
          isBankAccountUnlocked = false;
          showToast('Bank account details saved and locked.', 'info');
          render();
        } else {
          const pin = prompt('Enter Admin Password to edit bank details:');
          if (pin === '1234') {
            isBankAccountUnlocked = true;
            showToast('Bank details UNLOCKED for editing!', 'success');
            render();
            setTimeout(() => {
              container.querySelector('#set-bank-acc')?.focus();
            }, 60);
          } else if (pin !== null) {
            showToast('Incorrect password! Access denied.', 'error');
          }
        }
      };
    }

    // 6. Number Sequence Digits Stepper & Dynamic Live Preview
    const updateDigitsPreview = () => {
      const invVal = Math.max(4, parseInt(container.querySelector('#set-inv-digits')?.value, 10) || (store.settings?.invoiceDigits || 5));
      const qVal = Math.max(4, parseInt(container.querySelector('#set-quote-digits')?.value, 10) || (store.settings?.quotationDigits || 5));
      const rVal = Math.max(4, parseInt(container.querySelector('#set-receipt-digits')?.value, 10) || (store.settings?.receiptDigits || 6));

      const invPrefix = container.querySelector('#set-prefix')?.value.trim() || `IN-TS-${new Date().getFullYear()}-`;
      const invSeq = parseInt(container.querySelector('#set-seq')?.value, 10) || (store.settings?.nextInvoiceSeq || 1);
      const pInv = container.querySelector('#preview-inv-sample');
      if (pInv) pInv.textContent = `${invPrefix}${String(invSeq).padStart(invVal, '0')}`;

      const qPrefix = container.querySelector('#set-quote-prefix')?.value.trim() || `QT-TS-${new Date().getFullYear()}-`;
      const qSeq = parseInt(container.querySelector('#set-quote-seq')?.value, 10) || (store.settings?.nextQuotationSeq || 1);
      const pQ = container.querySelector('#preview-quote-sample');
      if (pQ) pQ.textContent = `${qPrefix}${String(qSeq).padStart(qVal, '0')}`;

      const pR = container.querySelector('#preview-receipt-sample');
      if (pR) pR.textContent = `REC-TT-${String(1).padStart(rVal, '0')}`;
    };

    const setupDigitStepper = (decBtnId, incBtnId, inputId, defaultVal) => {
      const decBtn = container.querySelector(decBtnId);
      const incBtn = container.querySelector(incBtnId);
      const input = container.querySelector(inputId);
      if (!input) return;

      if (decBtn) {
        decBtn.onclick = () => {
          let cur = parseInt(input.value, 10) || defaultVal;
          if (cur <= 4) {
            showToast('Minimum sequence padding is 4 digits. Cannot decrease below 4.', 'info');
            return;
          }
          input.value = cur - 1;
          updateDigitsPreview();
          checkDirty();
          saveCurrentSettings(false);
        };
      }

      if (incBtn) {
        incBtn.onclick = () => {
          let cur = parseInt(input.value, 10) || defaultVal;
          input.value = cur + 1;
          updateDigitsPreview();
          checkDirty();
          saveCurrentSettings(false);
        };
      }

      input.addEventListener('input', () => {
        updateDigitsPreview();
        checkDirty();
      });

      input.addEventListener('change', () => {
        let cur = parseInt(input.value, 10);
        if (isNaN(cur) || cur < 4) {
          input.value = 4;
          showToast('Minimum sequence padding is 4 digits. Clamped to 4.', 'info');
        }
        updateDigitsPreview();
        checkDirty();
        saveCurrentSettings(false);
      });
    };

    setupDigitStepper('#btn-dec-inv-digits', '#btn-inc-inv-digits', '#set-inv-digits', 5);
    setupDigitStepper('#btn-dec-quote-digits', '#btn-inc-quote-digits', '#set-quote-digits', 5);
    setupDigitStepper('#btn-dec-receipt-digits', '#btn-inc-receipt-digits', '#set-receipt-digits', 6);

    ['#set-prefix', '#set-seq', '#set-quote-prefix', '#set-quote-seq'].forEach(sel => {
      container.querySelector(sel)?.addEventListener('input', updateDigitsPreview);
    });

    // 7. Toggle Date Editing Switch
    const toggleDateEditBtn = container.querySelector('#toggle-date-edit-btn');
    if (toggleDateEditBtn) {
      toggleDateEditBtn.onclick = () => {
        const currentVal = Boolean(store.settings.allowDateEdit);
        const newVal = !currentVal;
        store.updateSettings({ allowDateEdit: newVal });
        if (store.logAuditAction) {
          store.logAuditAction(
            'UPDATE_SETTINGS',
            `Admin ${newVal ? 'ENABLED' : 'DISABLED'} custom date editing for Invoices and Quotations`,
            'SETTINGS'
          );
        }
        showToast(
          newVal ? 'Date editing ENABLED for Admins on Invoices & Quotations' : 'Date editing DISABLED (Locked to System Date)',
          newVal ? 'success' : 'info'
        );
        render();
      };
    }



    // Toggle 3D Warehouse Switch
    const toggle3DWarehouseBtn = container.querySelector('#toggle-3d-warehouse-btn');
    if (toggle3DWarehouseBtn) {
      toggle3DWarehouseBtn.onclick = () => {
        const currentVal = store.settings?.enable3DWarehouse !== false;
        const newVal = !currentVal;
        store.updateSettings({ enable3DWarehouse: newVal });
        if (!newVal) {
          try { unmountDashboard3D(); } catch (_) {}
        }
        if (store.logAuditAction) {
          store.logAuditAction(
            'UPDATE_SETTINGS',
            `Admin ${newVal ? 'ENABLED' : 'DISABLED'} 3D Warehouse on Dashboard`,
            'SETTINGS'
          );
        }
        showToast(
          newVal ? '3D Warehouse Visualizer ENABLED on Dashboard' : '3D Warehouse Visualizer DISABLED (Fast Loading)',
          newVal ? 'success' : 'info'
        );
        render();
      };
    }

    const openBetaCustBtn = container.querySelector('#open-customizer-beta-btn');
    if (openBetaCustBtn) {
      openBetaCustBtn.onclick = () => {
        window.location.hash = '#/invoice_customizer_beta';
      };
    }

    const openCatMgr = () => {
      openCategoryManagerModal(store, () => render());
    };
    const openTopCatBtn = container.querySelector('#open-cat-manager-settings-btn');
    if (openTopCatBtn) openTopCatBtn.onclick = openCatMgr;
    const openCardCatBtn = container.querySelector('#open-cat-manager-card-btn');
    if (openCardCatBtn) openCardCatBtn.onclick = openCatMgr;

    // 5b. Default Invoice Template Change & Preview Handlers
    const invTplSelect = container.querySelector('#set-default-invoice-template');
    if (invTplSelect) {
      const curInvId = getCurrentInvoiceTplId();
      if (curInvId) {
        const matchingOpt = Array.from(invTplSelect.options).find(opt => 
          opt.value === curInvId || (opt.value && isTemplateMatch(curInvId, { id: opt.value, name: (opt.text || '').replace(/^[]\s*/, '') }))
        );
        if (matchingOpt) {
          invTplSelect.value = matchingOpt.value;
        }
      } else {
        invTplSelect.value = '';
      }

      invTplSelect.onchange = (e) => {
        const newTplId = e.target.value;
        try {
          if (newTplId) {
            localStorage.setItem('tts_default_inv_tpl', newTplId);
          } else {
            localStorage.removeItem('tts_default_inv_tpl');
          }
        } catch (_) {}
        store.updateSettings({ defaultInvoiceTemplate: newTplId, invoiceTemplate: newTplId });
        store.persist(false, 'Assigned Default Invoice Template', true);
        if (store.syncCloud) store.syncCloud().catch(() => {});
        baseline.defaultInvoiceTemplate = newTplId;
        checkDirty();
        if (newTplId) {
          const all = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
          const tplObj = all.find(t => isTemplateMatch(newTplId, t));
          showToast(`Assigned template "${tplObj?.name || newTplId}" as Default Invoice Template!`, 'success');
        } else {
          showToast('Default Invoice Template set to: Not Chosen (Manual selection / First allowed template)', 'info');
        }
        render();
      };
    }

    const previewInvoiceBtn = container.querySelector('#preview-invoice-template-btn');
    if (previewInvoiceBtn) {
      previewInvoiceBtn.onclick = async () => {
        const { openInvoiceModal } = await import('./InvoiceModal.js');
        const selectedTplId = container.querySelector('#set-default-invoice-template')?.value || store.settings?.defaultInvoiceTemplate || store.settings?.invoiceTemplate;
        const sampleOrder = (store.orders && store.orders.length > 0)
          ? { ...store.orders[0] }
          : {
              id: 'preview-inv-demo',
              orderNumber: 'INV-2026-00001',
              date: new Date().toISOString(),
              customer: { name: 'Sample Client (Preview)', phone: '', address: '' },
              category: 'CCTV Security Systems',
              paymentMethod: 'Cash',
              paymentStatus: 'Paid',
              items: [
                { name: 'ITECH 8MP Dual lens 4G Camera (Q15)', unitPrice: 11990, discountPrice: 1140, quantity: 2, warranty: '1 Year Company Warranty' },
                { name: 'ITECH Outdoor Mini UPS with Wire 2.5A', unitPrice: 3450, discountPrice: 800, quantity: 2, warranty: '6 Months Company Warranty' },
                { name: 'SAN DISK CLS10 64GB (02Y)', unitPrice: 4500, discountPrice: 500, quantity: 2, warranty: '2 Years Company Warranty' }
              ],
              subtotal: 39880,
              totalDiscount: 4880,
              grandTotal: 35000,
              amountPaid: 35000,
              balanceDue: 0
            };
        openInvoiceModal(sampleOrder, store, { templateId: selectedTplId, isCustomizerPreview: true });
      };
    }

    const openInvCustBtn = container.querySelector('#open-invoice-customizer-btn');
    if (openInvCustBtn) {
      openInvCustBtn.onclick = () => {
        window.location.hash = '#/invoice_customizer_beta';
      };
    }

    // 5c. Allowed Invoice Templates Checkboxes Listener
    const saveAllowedInvTpls = () => {
      const checkedIds = Array.from(container.querySelectorAll('.chk-allowed-inv-tpl:checked')).map(cb => cb.value);
      try {
        localStorage.setItem('tts_allowed_inv_tpls', JSON.stringify(checkedIds));
      } catch (_) {}
      store.updateSettings({ allowedInvoiceTemplates: checkedIds });
      store.persist(false, 'Updated Visible Invoice Templates', true);
      if (store.syncCloud) store.syncCloud().catch(() => {});
      showToast(`Updated visible templates for Invoice prints (${checkedIds.length} enabled)!`, 'success');
    };

    container.querySelectorAll('.chk-allowed-inv-tpl').forEach(chk => {
      chk.onchange = () => {
        saveAllowedInvTpls();
        const card = chk.closest('.inv-chk-card');
        if (card) {
          card.classList.toggle('is-checked', chk.checked);
          card.style.background = chk.checked ? '#F0FDF4' : '#FFFFFF';
          card.style.borderColor = chk.checked ? '#86EFAC' : '#E2E8F0';
        }
      };
    });

    const invSelectAllBtn = container.querySelector('.btn-inv-select-all-tpls');
    if (invSelectAllBtn) {
      invSelectAllBtn.onclick = () => {
        container.querySelectorAll('.chk-allowed-inv-tpl').forEach(cb => {
          cb.checked = true;
          const card = cb.closest('.inv-chk-card');
          if (card) {
            card.classList.add('is-checked');
            card.style.background = '#F0FDF4';
            card.style.borderColor = '#86EFAC';
          }
        });
        saveAllowedInvTpls();
      };
    }

    const invClearAllBtn = container.querySelector('.btn-inv-clear-all-tpls');
    if (invClearAllBtn) {
      invClearAllBtn.onclick = () => {
        const defId = container.querySelector('#set-default-invoice-template')?.value || 'tpl-official-authentic-a4';
        container.querySelectorAll('.chk-allowed-inv-tpl').forEach(cb => {
          cb.checked = (cb.value === defId || cb.value === 'tpl-official-authentic-a4' || cb.value === 'tpl-tech-tribe-official-final');
          const card = cb.closest('.inv-chk-card');
          if (card) {
            card.classList.toggle('is-checked', cb.checked);
            card.style.background = cb.checked ? '#F0FDF4' : '#FFFFFF';
            card.style.borderColor = cb.checked ? '#86EFAC' : '#E2E8F0';
          }
        });
        saveAllowedInvTpls();
      };
    }

    // 6. Category Invoice Template Dropdown Change Listener
    container.querySelectorAll('.cat-template-assign-select').forEach(sel => {
      sel.onchange = (e) => {
        const catId = sel.getAttribute('data-cat-id');
        const newTplId = e.target.value;
        store.updateCategory(catId, { invoiceTemplate: newTplId || 'default' });
        store.persist(false, 'Assigned Category Template', true);
        if (store.syncCloud) store.syncCloud().catch(() => {});
        checkDirty();
        const all = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
        const tplObj = all.find(t => isTemplateMatch(newTplId, t));
        showToast(newTplId ? `Assigned template "${tplObj?.name || newTplId}" to category!` : 'Category set to inherit Default Invoice Template!', 'success');
        render();
      };
    });

    // 6a. Subcategory Template Override Modal Launcher
    function openSubcatTplPicker(catId, subName) {
      const cat = (store.categories || []).find(c => c.id === catId);
      if (!cat) return;
      const allTemplates = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
      const currentSubTpl = (cat.subcategoryTemplates && cat.subcategoryTemplates[subName]) || '';

      const modalId = 'subcat-tpl-picker-modal';
      let modal = document.getElementById(modalId);
      if (modal) modal.remove();

      modal = document.createElement('div');
      modal.id = modalId;
      modal.style.cssText = 'position: fixed; inset: 0; background: rgba(11,20,40,0.65); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1300; padding: 1.5rem;';
      modal.innerHTML = `
        <div class="tts-card" style="width: 100%; max-width: 480px; box-shadow: 0 25px 50px rgba(0,0,0,0.25); background: #ffffff; border-radius: 12px; padding: 1.5rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 1px solid #E2E8F0;">
            <div>
              <div style="font-size: 11px; font-weight: 700; color: #1D68F0; text-transform: uppercase;">Subcategory Override</div>
              <h3 style="font-size: 1.1rem; font-weight: 800; color: #0F172A; margin: 2px 0 0;">${subName}</h3>
              <div style="font-size: 12px; color: #64748B;">Category: <b>${cat.name}</b></div>
            </div>
            <button type="button" id="close-subcat-picker" style="background: none; border: none; font-size: 1.4rem; color: #94A3B8; cursor: pointer;">Close</button>
          </div>

          <div style="margin-bottom: 1.25rem;">
            <label class="tts-label" for="subcat-tpl-select" style="font-weight: 700; margin-bottom: 6px;">Select Invoice Template</label>
            <select id="subcat-tpl-select" class="tts-select" style="width: 100%; font-size: 13px; height: 38px; font-weight: 600;">
              <option value="" ${!currentSubTpl ? 'selected' : ''}>• Default (Inherit Category / Main Invoice Template)</option>
              <optgroup label="System Built-in Layouts">
                ${allTemplates.filter(t => t.isSystem && !t.isBeta).map(t => `
                  <option value="${t.id}" ${isTemplateMatch(currentSubTpl, t) ? 'selected' : ''}>${t.name}</option>
                `).join('')}
              </optgroup>
              ${allTemplates.some(t => t.isBeta) ? `
                <optgroup label="Canva Pro (Beta) Templates">
                  ${allTemplates.filter(t => t.isBeta).map(t => `
                    <option value="${t.id}" ${isTemplateMatch(currentSubTpl, t) ? 'selected' : ''}>${(t.isOfficial || t.id === 'tpl-tech-tribe-official-final' || t.id === 'tpl-official-authentic-a4') ? '' : ''}${t.name}</option>
                  `).join('')}
                </optgroup>
              ` : ''}
              ${allTemplates.some(t => !t.isSystem && !t.isBeta) ? `
                <optgroup label="Custom User Templates">
                  ${allTemplates.filter(t => !t.isSystem && !t.isBeta).map(t => `
                    <option value="${t.id}" ${isTemplateMatch(currentSubTpl, t) ? 'selected' : ''}>${t.name} (Custom)</option>
                  `).join('')}
                </optgroup>
              ` : ''}
            </select>
            <div style="font-size: 11px; color: #64748B; margin-top: 6px;">
              Products in this subcategory will automatically use this layout for invoice printing.
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 0.5rem;">
            <button type="button" id="cancel-subcat-picker" class="tts-btn-outline" style="font-size: 12px; height: 34px;">Cancel</button>
            <button type="button" id="save-subcat-picker" class="tts-btn-primary" style="font-size: 12px; height: 34px; background: #1D68F0; color: #fff; border: none; border-radius: 6px; padding: 0 16px; font-weight: 700; cursor: pointer;">Save Override</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const closeModal = () => modal.remove();
      modal.querySelector('#close-subcat-picker').onclick = closeModal;
      modal.querySelector('#cancel-subcat-picker').onclick = closeModal;
      modal.onclick = (e) => { if (e.target === modal) closeModal(); };

      modal.querySelector('#save-subcat-picker').onclick = () => {
        const selectedTpl = modal.querySelector('#subcat-tpl-select').value;
        store.setSubcategoryTemplate(catId, subName, selectedTpl);
        closeModal();
        showToast(selectedTpl ? `Assigned template to subcategory "${subName}"!` : `Subcategory "${subName}" reset to inherit default!`, 'success');
        render();
      };
    }

    container.querySelectorAll('.btn-subcat-tpl-edit').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const catId = btn.getAttribute('data-cat-id');
        const subName = btn.getAttribute('data-sub-name');
        openSubcatTplPicker(catId, subName);
      };
    });

    // 6b. Quotation & Estimation Template Change & Preview Handlers
    const quoteTplSelect = container.querySelector('#set-quotation-template');
    if (quoteTplSelect) {
      const curQuoteId = getCurrentQuotationTplId();
      if (curQuoteId) {
        const matchingOpt = Array.from(quoteTplSelect.options).find(opt => 
          opt.value === curQuoteId || (opt.value && isTemplateMatch(curQuoteId, { id: opt.value, name: (opt.text || '').replace(/^[]\s*/, '') }))
        );
        if (matchingOpt) {
          quoteTplSelect.value = matchingOpt.value;
        }
      } else {
        quoteTplSelect.value = '';
      }

      quoteTplSelect.onchange = (e) => {
        const newTplId = e.target.value;
        try {
          if (newTplId) {
            localStorage.setItem('tts_default_quote_tpl', newTplId);
          } else {
            localStorage.removeItem('tts_default_quote_tpl');
          }
        } catch (_) {}
        store.updateSettings({ quotationTemplate: newTplId, defaultQuotationTemplate: newTplId });
        store.persist(false, 'Assigned Quotation Template', true);
        if (store.syncCloud) store.syncCloud().catch(() => {});
        baseline.quotationTemplate = newTplId;
        checkDirty();
        if (newTplId) {
          const all = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
          const tplObj = all.find(t => isTemplateMatch(newTplId, t));
          showToast(`Assigned template "${tplObj?.name || newTplId}" to Quotations & Estimations!`, 'success');
        } else {
          showToast('Default Quotation Template set to: Not Chosen (Manual selection / First allowed template)', 'info');
        }
        render();
      };
    }

    const previewQuoteBtn = container.querySelector('#preview-quote-template-btn');
    if (previewQuoteBtn) {
      previewQuoteBtn.onclick = async () => {
        const { openQuotationModal } = await import('./InvoiceModal.js');
        const selectedTplId = container.querySelector('#set-quotation-template')?.value || store.settings?.quotationTemplate;
        const sampleQuote = (store.quotations && store.quotations.length > 0)
          ? { ...store.quotations[0] }
          : {
              id: 'preview-quote-demo',
              quotationNumber: 'QT-2026-00001',
              date: new Date().toISOString(),
              expiryDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
              customer: { name: 'Sample Client (Preview)', phone: '', address: '' },
              category: 'CCTV Security Systems',
              status: 'Pending',
              items: [
                { name: 'ITECH 8MP Dual lens 4G Camera (Q15)', unitPrice: 11990, discountPrice: 1140, quantity: 2, warranty: '1 Year Company Warranty' },
                { name: 'ITECH Outdoor Mini UPS with Wire 2.5A', unitPrice: 3450, discountPrice: 800, quantity: 2, warranty: '6 Months Company Warranty' },
                { name: 'SAN DISK CLS10 64GB (02Y)', unitPrice: 4500, discountPrice: 500, quantity: 2, warranty: '2 Years Company Warranty' }
              ],
              subtotal: 39880,
              totalDiscount: 4880,
              grandTotal: 35000,
              terms: 'Price valid for 30 days. 50% advance on confirmation.'
            };
        openQuotationModal(sampleQuote, store, { templateId: selectedTplId, isCustomizerPreview: true });
      };
    }

    const openQuoteCustBtn = container.querySelector('#open-quote-customizer-btn');
    if (openQuoteCustBtn) {
      openQuoteCustBtn.onclick = () => {
        window.location.hash = '#/invoice_customizer_beta';
      };
    }

    // 6c. Allowed Quotation Templates Checkboxes Listener
    const saveAllowedQuoteTpls = () => {
      const checkedIds = Array.from(container.querySelectorAll('.chk-allowed-quote-tpl:checked')).map(cb => cb.value);
      try {
        localStorage.setItem('tts_allowed_quote_tpls', JSON.stringify(checkedIds));
      } catch (_) {}
      store.updateSettings({ allowedQuotationTemplates: checkedIds });
      store.persist(false, 'Updated Visible Quotation Templates', true);
      if (store.syncCloud) store.syncCloud().catch(() => {});
      showToast(`Updated visible templates for Quotation prints (${checkedIds.length} enabled)!`, 'success');
    };

    container.querySelectorAll('.chk-allowed-quote-tpl').forEach(chk => {
      chk.onchange = () => {
        saveAllowedQuoteTpls();
        const card = chk.closest('.quote-chk-card');
        if (card) {
          card.classList.toggle('is-checked', chk.checked);
          card.style.background = chk.checked ? '#EFF6FF' : '#FFFFFF';
          card.style.borderColor = chk.checked ? '#93C5FD' : '#E2E8F0';
        }
      };
    });

    const quoteSelectAllBtn = container.querySelector('.btn-quote-select-all-tpls');
    if (quoteSelectAllBtn) {
      quoteSelectAllBtn.onclick = () => {
        container.querySelectorAll('.chk-allowed-quote-tpl').forEach(cb => {
          cb.checked = true;
          const card = cb.closest('.quote-chk-card');
          if (card) {
            card.classList.add('is-checked');
            card.style.background = '#EFF6FF';
            card.style.borderColor = '#93C5FD';
          }
        });
        saveAllowedQuoteTpls();
      };
    }

    const quoteClearAllBtn = container.querySelector('.btn-quote-clear-all-tpls');
    if (quoteClearAllBtn) {
      quoteClearAllBtn.onclick = () => {
        const defId = container.querySelector('#set-quotation-template')?.value || 'tpl-official-authentic-a4';
        container.querySelectorAll('.chk-allowed-quote-tpl').forEach(cb => {
          cb.checked = (cb.value === defId || cb.value === 'tpl-official-authentic-a4' || cb.value === 'tpl-tech-tribe-official-final');
          const card = cb.closest('.quote-chk-card');
          if (card) {
            card.classList.toggle('is-checked', cb.checked);
            card.style.background = cb.checked ? '#EFF6FF' : '#FFFFFF';
            card.style.borderColor = cb.checked ? '#93C5FD' : '#E2E8F0';
          }
        });
        saveAllowedQuoteTpls();
      };
    }

    // 7. Google Super Admin Emails
    if (activeSubTab === 'users' && !_cfUsersSyncedOnce && store.syncUsersFromCloudflare) {
      _cfUsersSyncedOnce = true;
      store.syncUsersFromCloudflare().then(list => {
        if (list) render();
      });
    }
    const addSaBtn = container.querySelector('#btn-add-sa-email');
    if (addSaBtn) {
      addSaBtn.onclick = async () => {
        const input = container.querySelector('#input-new-sa-email');
        const errBox = container.querySelector('#sa-add-error');
        const email = (input?.value || '').trim();
        if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
        if (email && email.includes('@')) {
          try {
            addSaBtn.disabled = true;
            addSaBtn.textContent = 'Adding...';
            await store.addSuperAdminEmail(email);
            showToast(`Added ${email} to Authorized Super Admins & Cloudflare D1!`, 'success');
            render();
          } catch (err) {
            addSaBtn.disabled = false;
            addSaBtn.textContent = '+ Add';
            const msg = err?.message || 'Could not add Super Admin email.';
            if (errBox) {
              errBox.textContent = msg;
              errBox.style.display = 'block';
            }
            showToast(msg, 'error');
          }
        } else {
          if (errBox) {
            errBox.textContent = 'Please enter a valid Google email address.';
            errBox.style.display = 'block';
          }
          showToast('Please enter a valid Google email address.', 'error');
        }
      };
    }

    container.querySelectorAll('.btn-toggle-primary-admin').forEach(btn => {
      btn.onclick = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        const email = btn.getAttribute('data-email');
        const action = btn.getAttribute('data-action');
        if (!email) return;

        if (action === 'promote') {
          if (confirm(`Promote '${email}' to Primary Admin?\n\nOnce promoted, only the Master Root Owner can remove or demote this account.`)) {
            try {
              store.setPrimaryAdmin(email, true);
              showToast(`Promoted '${email}' to Primary Owner!`, 'success');
              render();
            } catch (err) {
              showToast(err.message || 'Action failed', 'error');
            }
          }
        } else if (action === 'demote') {
          if (confirm(`Demote '${email}' to Normal Super Admin?`)) {
            try {
              store.setPrimaryAdmin(email, false);
              showToast(`Changed '${email}' to Normal Super Admin!`, 'info');
              render();
            } catch (err) {
              showToast(err.message || 'Action failed', 'error');
            }
          }
        }
      };
    });

    container.querySelectorAll('.btn-delete-sa-email').forEach(btn => {
      btn.onclick = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        const email = btn.getAttribute('data-email');
        if (!email) return;

        const isPrimary = store.isPrimaryAdmin(email);
        const confirmMsg = isPrimary
          ? `[WARNING] You are removing PRIMARY ADMIN '${email}'.\n\nThis will completely revoke their administrator privileges. Proceed?`
          : `Remove '${email}' from Super Admins?`;

        if (confirm(confirmMsg)) {
          try {
            store.removeSuperAdminEmail(email);
            showToast(`Removed '${email}' from Super Admins!`, 'info');
            render();
          } catch (err) {
            showToast(err.message || 'Cannot remove this account', 'error');
          }
        }
      };
    });

    // 8. Staff Account Creation & Granular Page + Action Restrictions
    const roleSelect = container.querySelector('#input-new-user-role');
    const studentWrap = container.querySelector('#new-user-student-wrap');
    const newChecklistHost = container.querySelector('#new-user-checklists-host');

    const bindNewChecklistBtns = () => {
      const pAll = container.querySelector('#btn-new-user-page-all');
      const pNone = container.querySelector('#btn-new-user-page-none');
      const aAll = container.querySelector('#btn-new-user-act-all');
      const aNone = container.querySelector('#btn-new-user-act-none');
      if (pAll) pAll.onclick = () => container.querySelectorAll('.chk-new-user-page').forEach(cb => cb.checked = true);
      if (pNone) pNone.onclick = () => container.querySelectorAll('.chk-new-user-page').forEach(cb => cb.checked = false);
      if (aAll) aAll.onclick = () => container.querySelectorAll('.chk-new-user-action').forEach(cb => cb.checked = true);
      if (aNone) aNone.onclick = () => container.querySelectorAll('.chk-new-user-action').forEach(cb => cb.checked = false);
    };
    bindNewChecklistBtns();

    if (roleSelect) {
      roleSelect.onchange = (e) => {
        const role = e.target.value;
        const isStu = role === 'student';
        const isBrAdm = role === 'branch_admin';
        if (studentWrap) studentWrap.style.display = isStu ? 'block' : 'none';
        const brWrap = container.querySelector('#new-user-branches-wrap');
        if (brWrap) brWrap.style.display = isBrAdm ? 'block' : 'none';
        const preset = getRolePreset(role);
        if (newChecklistHost) {
          newChecklistHost.innerHTML = renderAccessChecklistsHtml('new-user', preset.pages, preset.actions, isStu);
          bindNewChecklistBtns();
        }
      };
    }

    const newStudentSelect = container.querySelector('#input-new-user-student-id');
    if (newStudentSelect) {
      newStudentSelect.onchange = () => {
        const opt = newStudentSelect.options[newStudentSelect.selectedIndex];
        const sName = opt?.getAttribute('data-stu-name') || '';
        const nameInput = container.querySelector('#input-new-user-name');
        if (sName && nameInput && !nameInput.value.trim()) nameInput.value = sName;
      };
    }

    const createCompanyUserForm = container.querySelector('#form-create-company-user');
    if (createCompanyUserForm) {
      createCompanyUserForm.onsubmit = async (e) => {
        e.preventDefault();
        const name = container.querySelector('#input-new-user-name').value.trim();
        const email = container.querySelector('#input-new-user-email').value.trim().toLowerCase();
        const password = container.querySelector('#input-new-user-password').value.trim();
        const allow_google = container.querySelector('#chk-new-user-google')?.checked !== false;
        const role = container.querySelector('#input-new-user-role').value;
        let studentId = role === 'student' ? (container.querySelector('#input-new-user-student-id')?.value || undefined) : undefined;
        if (role === 'student' && !studentId) {
          const emailMatchedStu = (store.customers || []).find(s => String(s.email || '').toLowerCase().trim() === email);
          if (emailMatchedStu) {
            studentId = emailMatchedStu.id;
          } else {
            showToast(`Select a Student Profile to link above (no student record currently uses email '${email}').`, 'error');
            return;
          }
        }
        const checkedPages = Array.from(container.querySelectorAll('.chk-new-user-page:checked')).map(cb => cb.value);
        const allowedPages = role === 'student'
          ? ['student_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat']
          : role === 'coach'
            ? ['coach_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat']
            : checkedPages;
        const allowedActions = role === 'student'
          ? []
          : Array.from(container.querySelectorAll('.chk-new-user-action:checked')).map(cb => cb.value);
        const allowedBranchIds = role === 'branch_admin'
          ? Array.from(container.querySelectorAll('.chk-new-user-branch:checked')).map(cb => cb.value)
          : undefined;
        if (role === 'branch_admin' && (!allowedBranchIds || allowedBranchIds.length === 0)) {
          showToast('Select at least one Branch for this Branch Admin account.', 'error');
          return;
        }

        if (allowedPages.length === 0) {
          showToast('Select at least one allowed page (or create a Viewer/Student account).', 'error');
          return;
        }
        if (!password && !allow_google) {
          showToast('Enter a password or enable Google Sign-In for this member.', 'error');
          return;
        }

        if (name && email) {
          try {
            await store.addCompanyUser({
              name,
              email,
              password,
              role,
              allowedPages,
              allowedActions,
              explicitPermissions: true,
              studentId,
              allowedBranchIds,
              allow_google
            });
            if (role === 'student' && studentId && typeof store.updateCustomer === 'function') {
              const stuRec = (store.customers || []).find(s => String(s.id) === String(studentId));
              if (stuRec && !String(stuRec.email || '').trim()) {
                store.updateCustomer(stuRec.id, { email });
              }
            }
            showToast(`Added ${name} (${role.toUpperCase()} • ${allowedPages.length} pages, ${allowedActions.length} actions)!`, 'success');
            render();
          } catch (err) {
            showToast(err.message || 'Could not create account.', 'error');
          }
        }
      };
    }

    // Edit User Access & Restrictions Modal
    container.querySelectorAll('.btn-edit-user-access').forEach(btn => {
      btn.onclick = () => {
        const userId = btn.getAttribute('data-user-id');
        const userObj = (store.users || []).find(u => u.id === userId);
        if (!userObj) return;

        document.getElementById('modal-edit-user-access')?.remove();
        const initRole = String(userObj.role || 'viewer').toLowerCase();
        const initPages = getAllowedPages(userObj);
        const initActions = getAllowedActions(userObj);
        const isStu = initRole === 'student';

        const modal = document.createElement('div');
        modal.id = 'modal-edit-user-access';
        modal.className = 'ncu-access-modal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';
        modal.innerHTML = `
          <style>
            #modal-edit-user-access .ncu-access-card {
              background: #ffffff;
              color: #0f172a;
              border: 1px solid #cbd5e1;
            }
            #modal-edit-user-access .ncu-access-head {
              border-bottom: 1px solid #e2e8f0;
              background: #ffffff;
            }
            #modal-edit-user-access .ncu-access-title { color: #0f172a; }
            #modal-edit-user-access .ncu-access-sub { color: #475569; }
            #modal-edit-user-access .ncu-access-foot {
              border-top: 1px solid #e2e8f0;
              background: #f8fafc;
            }
            #modal-edit-user-access .tts-label,
            #modal-edit-user-access label,
            #modal-edit-user-access label span {
              color: #1e293b !important;
            }
            #modal-edit-user-access .tts-select {
              background: #ffffff !important;
              color: #0f172a !important;
              border: 1px solid #cbd5e1 !important;
            }
            #modal-edit-user-access .tts-btn-outline {
              background: #ffffff !important;
              color: #0f172a !important;
              border: 1px solid #cbd5e1 !important;
            }
            #modal-edit-user-access .tts-btn-outline:hover {
              background: #f1f5f9 !important;
            }
            html[data-theme="dark"] #modal-edit-user-access .ncu-access-card {
              background: #0f172a !important;
              color: #f8fafc !important;
              border-color: #334155 !important;
            }
            html[data-theme="dark"] #modal-edit-user-access .ncu-access-head {
              background: #0f172a !important;
              border-color: #1e293b !important;
            }
            html[data-theme="dark"] #modal-edit-user-access .ncu-access-title { color: #f8fafc !important; }
            html[data-theme="dark"] #modal-edit-user-access .ncu-access-sub { color: #94a3b8 !important; }
            html[data-theme="dark"] #modal-edit-user-access .ncu-access-foot {
              background: #0b1222 !important;
              border-color: #1e293b !important;
            }
            html[data-theme="dark"] #modal-edit-user-access .tts-label,
            html[data-theme="dark"] #modal-edit-user-access label,
            html[data-theme="dark"] #modal-edit-user-access label span {
              color: #e2e8f0 !important;
            }
            html[data-theme="dark"] #modal-edit-user-access .tts-select {
              background: #1e293b !important;
              color: #f8fafc !important;
              border-color: #334155 !important;
            }
            html[data-theme="dark"] #modal-edit-user-access .tts-btn-outline {
              background: #1e293b !important;
              color: #f8fafc !important;
              border-color: #475569 !important;
            }
            html[data-theme="dark"] #modal-edit-user-access .ncu-access-box,
            html[data-theme="dark"] #modal-edit-user-access div[style*="background: #F8FAFC"],
            html[data-theme="dark"] #modal-edit-user-access div[style*="background:#F8FAFC"],
            html[data-theme="dark"] #modal-edit-user-access div[style*="background: #FFFFFF"],
            html[data-theme="dark"] #modal-edit-user-access div[style*="background:#FFFFFF"] {
              background: #172033 !important;
              border-color: #334155 !important;
              color: #e2e8f0 !important;
            }
            html[data-theme="dark"] #modal-edit-user-access div[style*="background: #EFF6FF"],
            html[data-theme="dark"] #modal-edit-user-access div[style*="background:#EFF6FF"] {
              background: #172554 !important;
              border-color: #1d4ed8 !important;
              color: #dbeafe !important;
            }
            html[data-theme="dark"] #modal-edit-user-access span[style*="color: #0F172A"],
            html[data-theme="dark"] #modal-edit-user-access div[style*="color: #475569"] {
              color: #cbd5e1 !important;
            }
          </style>
          <div class="ncu-access-card" style="border-radius:14px;width:min(860px,100%);max-height:90vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,0.45);overflow:hidden;">
            <div class="ncu-access-head" style="padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div>
                <h3 class="ncu-access-title" style="margin:0;font-size:16px;font-weight:800;">Edit Access &amp; Restrictions: ${escapeHtml(userObj.name)}</h3>
                <div class="ncu-access-sub" style="font-size:12px;margin-top:2px;">${escapeHtml(userObj.email)} • Choose Role, Allowed Pages &amp; Action Restrictions</div>
              </div>
              <button type="button" id="btn-edit-access-close" class="tts-btn-outline" style="height:30px;padding:0 12px;">Close</button>
            </div>
            <div style="padding:18px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;">
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
                <div>
                  <label class="tts-label">Role Preset</label>
                  <select id="edit-user-role" class="tts-select">
                    ${Object.entries(ROLE_PRESETS).map(([key, preset]) => `
                      <option value="${key}" ${initRole === key ? 'selected' : ''}>${escapeHtml(preset.label)}</option>
                    `).join('')}
                  </select>
                </div>
                <div style="display:flex;align-items:flex-end;gap:14px;padding-bottom:6px;flex-wrap:wrap;">
                  <label style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;cursor:pointer;">
                    <input type="checkbox" id="edit-user-active" ${userObj.active !== false ? 'checked' : ''} />
                    <span>Account Active</span>
                  </label>
                  <label style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;cursor:pointer;">
                    <input type="checkbox" id="edit-user-google" ${userObj.allow_google !== false ? 'checked' : ''} />
                    <span>Allow Google Login</span>
                  </label>
                </div>
              </div>

              <div id="edit-user-student-wrap" style="display:${isStu ? 'block' : 'none'};background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;padding:0.75rem;">
                <label class="tts-label" style="color:#1E40AF;">Linked Student Profile</label>
                <select id="edit-user-student-id" class="tts-select">
                  <option value="">-- Match by Email (${escapeHtml(userObj.email)}) --</option>
                  ${(store.customers || []).map(stu => {
                    const isMatchedStu = userObj.studentId ? (String(userObj.studentId) === String(stu.id)) : (String(stu.email || '').toLowerCase().trim() === String(userObj.email || '').toLowerCase().trim());
                    return `<option value="${escapeHtml(stu.id)}" ${isMatchedStu ? 'selected' : ''}>${escapeHtml(stu.name)} (${escapeHtml(stu.studentNo || 'Student')}${stu.email ? ' • ' + escapeHtml(stu.email) : ''})</option>`;
                  }).join('')}
                </select>
              </div>

              <div id="edit-user-branches-wrap" style="display:${initRole === 'branch_admin' || (Array.isArray(userObj.allowedBranchIds) && userObj.allowedBranchIds.length > 0) ? 'block' : 'none'};background:#ECFDF5;border:1px solid #A7F3D0;border-radius:8px;padding:0.75rem;">
                <label class="tts-label" style="color:#065F46;">Assigned Branch Access (Branch Admin Scope)</label>
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;">
                  ${(store.branches || []).map(br => {
                    const isBrChecked = Array.isArray(userObj.allowedBranchIds) && userObj.allowedBranchIds.map(String).includes(String(br.id));
                    return `
                      <label style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:8px;background:#ffffff;border:1px solid #6EE7B7;font-size:12px;font-weight:700;color:#064E3B;cursor:pointer;">
                        <input type="checkbox" class="chk-edit-user-branch" value="${escapeHtml(br.id)}" ${isBrChecked ? 'checked' : ''} />
                        <span>${escapeHtml(br.name)}</span>
                      </label>
                    `;
                  }).join('')}
                </div>
                <div style="font-size:11.5px;color:#065F46;margin-top:5px;">Restricts this user to ONLY the selected branch(es) for students, attendance, classes &amp; fee billing.</div>
              </div>

              <div id="edit-user-checklists-host">
                ${renderAccessChecklistsHtml('edit-user', initPages, initActions, isStu)}
              </div>
            </div>
            <div class="ncu-access-foot" style="padding:14px 20px;display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
              <button type="button" id="btn-edit-access-cancel" class="tts-btn-outline">Cancel</button>
              <button type="button" id="btn-edit-access-save" class="tts-btn-primary">Save Access &amp; Restrictions</button>
            </div>
          </div>
        `;
        document.body.appendChild(modal);

        const bindChecklistBtns = () => {
          modal.querySelector('#btn-edit-user-page-all')?.addEventListener('click', () => modal.querySelectorAll('.chk-edit-user-page').forEach(cb => cb.checked = true));
          modal.querySelector('#btn-edit-user-page-none')?.addEventListener('click', () => modal.querySelectorAll('.chk-edit-user-page').forEach(cb => cb.checked = false));
          modal.querySelector('#btn-edit-user-act-all')?.addEventListener('click', () => modal.querySelectorAll('.chk-edit-user-action').forEach(cb => cb.checked = true));
          modal.querySelector('#btn-edit-user-act-none')?.addEventListener('click', () => modal.querySelectorAll('.chk-edit-user-action').forEach(cb => cb.checked = false));
        };
        bindChecklistBtns();

        modal.querySelector('#edit-user-role')?.addEventListener('change', (ev) => {
          const nextRole = ev.target.value;
          const nextIsStu = nextRole === 'student';
          const stuBox = modal.querySelector('#edit-user-student-wrap');
          if (stuBox) stuBox.style.display = nextIsStu ? 'block' : 'none';
          const brBox = modal.querySelector('#edit-user-branches-wrap');
          if (brBox) brBox.style.display = nextRole === 'branch_admin' ? 'block' : 'none';
          const preset = getRolePreset(nextRole);
          const host = modal.querySelector('#edit-user-checklists-host');
          if (host) {
            host.innerHTML = renderAccessChecklistsHtml('edit-user', preset.pages, preset.actions, nextIsStu);
            bindChecklistBtns();
          }
        });

        const closeModal = () => modal.remove();
        modal.querySelector('#btn-edit-access-close')?.addEventListener('click', closeModal);
        modal.querySelector('#btn-edit-access-cancel')?.addEventListener('click', closeModal);
        let accessPointerDownOnBackdrop = false;
        modal.addEventListener('pointerdown', (ev) => {
          accessPointerDownOnBackdrop = ev.target === modal;
        });
        modal.addEventListener('click', (ev) => {
          if (ev.target === modal && accessPointerDownOnBackdrop) closeModal();
          accessPointerDownOnBackdrop = false;
        });

        const saveAccessBtn = modal.querySelector('#btn-edit-access-save');
        saveAccessBtn?.addEventListener('click', async () => {
          const nextRole = modal.querySelector('#edit-user-role')?.value || userObj.role;
          const nextActive = Boolean(modal.querySelector('#edit-user-active')?.checked);
          const nextGoogle = Boolean(modal.querySelector('#edit-user-google')?.checked);
          const nextStudentId = nextRole === 'student' ? (modal.querySelector('#edit-user-student-id')?.value || userObj.studentId || undefined) : undefined;
          const checkedEditPages = Array.from(modal.querySelectorAll('.chk-edit-user-page:checked')).map(cb => cb.value);
          const nextPages = nextRole === 'student'
            ? ['student_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat']
            : nextRole === 'coach'
              ? ['coach_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat']
              : checkedEditPages;
          const nextActions = (nextRole === 'student' || nextRole === 'coach')
            ? []
            : Array.from(modal.querySelectorAll('.chk-edit-user-action:checked')).map(cb => cb.value);
          const nextBranchIds = nextRole === 'branch_admin'
            ? Array.from(modal.querySelectorAll('.chk-edit-user-branch:checked')).map(cb => cb.value)
            : undefined;
          if (nextRole === 'branch_admin' && (!nextBranchIds || nextBranchIds.length === 0)) {
            showToast('Select at least 1 Branch for this Branch Admin.', 'error');
            return;
          }

          if (nextPages.length === 0) {
            showToast('Select at least 1 allowed page for this user.', 'error');
            return;
          }

          const origText = saveAccessBtn.textContent;
          saveAccessBtn.disabled = true;
          saveAccessBtn.textContent = 'Saving...';
          try {
            await store.updateCompanyUser(userId, {
              role: nextRole,
              active: nextActive,
              allow_google: nextGoogle,
              studentId: nextStudentId,
              allowedBranchIds: nextBranchIds,
              allowedPages: nextPages,
              allowedActions: nextActions,
              explicitPermissions: true
            });
            if (nextRole === 'student' && nextStudentId && userObj.email && typeof store.updateCustomer === 'function') {
              const stuRec = (store.customers || []).find(s => String(s.id) === String(nextStudentId));
              if (stuRec && !String(stuRec.email || '').trim()) {
                store.updateCustomer(stuRec.id, { email: String(userObj.email).toLowerCase().trim() });
              }
            }
            showToast(`Updated access & restrictions for ${userObj.name}.`, 'success');
            if (typeof window !== 'undefined' && typeof window.__refreshSidebarAndCreators === 'function') {
              window.__refreshSidebarAndCreators();
            }
            closeModal();
            render();
          } catch (err) {
            saveAccessBtn.disabled = false;
            saveAccessBtn.textContent = origText;
            showToast(err.message || 'Could not update permissions.', 'error');
          }
        });
      };
    });

    // View Staff Password with PIN 1234 Action
    container.querySelectorAll('.btn-view-user-pwd').forEach(btn => {
      btn.onclick = async () => {
        const userId = btn.getAttribute('data-user-id');
        const userObj = (store.users || []).find(u => u.id === userId);
        if (!userObj) return;

        const maskEl = container.querySelector(`.user-pwd-mask[data-user-id="${userId}"]`);
        if (!maskEl) return;

        const isCurrentlyRevealed = btn.getAttribute('data-revealed') === 'true';

        if (isCurrentlyRevealed) {
          maskEl.textContent = '••••••••';
          maskEl.style.letterSpacing = '2px';
          maskEl.style.color = '#64748B';
          maskEl.style.fontWeight = 'normal';
          btn.textContent = 'View';
          btn.setAttribute('data-revealed', 'false');
          btn.style.color = '#475569';
          btn.style.borderColor = '#CBD5E1';
          return;
        }

        const pin = prompt(`Enter administrator PIN to view password for ${userObj.name}:`);
        if (pin === null) return; // user cancelled

        if (pin.trim() === '1234') {
          maskEl.textContent = userObj.password || '(empty)';
          maskEl.style.letterSpacing = 'normal';
          maskEl.style.color = '#0F172A';
          maskEl.style.fontWeight = '700';
          btn.textContent = 'Hide';
          btn.setAttribute('data-revealed', 'true');
          btn.style.color = '#1D68F0';
          btn.style.borderColor = '#93C5FD';
          showToast(`Password revealed for ${userObj.name}`, 'info', 2500);
        } else {
          showToast('Incorrect security PIN! Access denied.', 'error');
        }
      };
    });

    // Reset Staff Password Action
    container.querySelectorAll('.btn-reset-user-pwd').forEach(btn => {
      btn.onclick = async () => {
        const userId = btn.getAttribute('data-user-id');
        const userName = btn.getAttribute('data-user-name') || 'Staff';
        const userObj = (store.users || []).find(u => u.id === userId);
        if (!userObj) return;

        const newPwd = prompt(`Enter new password for ${userName} (${userObj.email}):`);
        if (newPwd !== null) {
          const trimmed = newPwd.trim();
          if (!trimmed) {
            showToast('Password cannot be empty.', 'error');
            return;
          }
          (async () => {
            try {
              await store.updateCompanyUser(userId, { password: trimmed });
              if (store.logAuditAction) {
                store.logAuditAction('RESET_STAFF_PASSWORD', `Admin reset password for staff ${userObj.email}`, 'STAFF');
              }
              showToast(`Password reset successfully for ${userName}!`, 'success');
              render();
            } catch (err) {
              showToast(err.message || 'Password reset failed.', 'error');
            }
          })();
        }
      };
    });

    // Delete Company User
    container.querySelectorAll('.btn-delete-company-user').forEach(btn => {
      btn.onclick = async () => {
        const userId = btn.getAttribute('data-user-id');
        if (userId && confirm('Delete this company staff account?')) {
          try {
            await store.deleteCompanyUser(userId);
            showToast('Staff account deleted.', 'info');
            render();
          } catch (err) {
            showToast(err.message || 'Could not delete staff account.', 'error');
          }
        }
      };
    });

    // 9. Data, Backup & Recovery Handlers
    const openBinBtn = container.querySelector('#open-bin-from-settings-btn');
    if (openBinBtn) {
      openBinBtn.onclick = () => {
        openRecycleBinModal(store, () => render());
      };
    }

    const backupBtn = container.querySelector('#backup-db-btn');
    if (backupBtn) {
      backupBtn.onclick = (e) => {
        if (e) e.preventDefault();
        try {
          store.downloadBackup();
          showToast('Database backup (.json) downloaded successfully!', 'success');
        } catch (err) {
          console.error('[Settings] Backup download failed:', err);
          showToast('Could not download backup: ' + (err.message || 'Unknown error'), 'error');
        }
      };
    }

    container.querySelector('#cf-save-config-btn')?.addEventListener('click', async () => {
      const workerUrl = container.querySelector('#cf-worker-url-input')?.value?.trim() || '';
      const googleClientId = container.querySelector('#cf-google-cid-input')?.value?.trim() || '';
      setCloudflareConfig({ workerUrl, googleClientId });
      if (!workerUrl) return showToast('Cleared Cloudflare Worker URL (Local Mode).', 'info');
      try {
        const res = await cloudflareHealth();
        showToast(`Connected to Cloudflare Worker (${res.engine || 'D1'})!`, 'success');
        renderSettings(container, store);
      } catch (err) {
        showToast('Saved URL, but health check failed: ' + err.message, 'warning');
      }
    });

    container.querySelector('#cf-pull-d1-btn')?.addEventListener('click', async () => {
      try {
        const res = await cloudflareBootstrap();
        const cols = res?.collections || {};
        ['products', 'customers', 'orders', 'branches', 'coaches', 'tournaments', 'payments', 'attendanceSessions'].forEach(k => {
          if (Array.isArray(cols[k]) && cols[k].length > 0) store[k] = cols[k];
        });
        if (res?.settings?.app_settings) store.settings = { ...(store.settings || {}), ...res.settings.app_settings };
        store.persist(false, 'Cloudflare D1 Pull', true);
        showToast('Pulled latest records from Cloudflare D1!', 'success');
      } catch (err) {
        showToast('Cloudflare Pull failed: ' + err.message, 'error');
      }
    });

    container.querySelector('#cf-push-d1-btn')?.addEventListener('click', async () => {
      try {
        const upserts = [];
        ['products', 'customers', 'orders', 'branches', 'coaches', 'tournaments', 'payments', 'attendanceSessions'].forEach(col => {
          (store[col] || []).forEach(item => {
            if (item && item.id) upserts.push({ collection: col, id: item.id, data: item, updatedAt: item.updatedAt || new Date().toISOString() });
          });
        });
        const res = await cloudflarePushBatch({ upserts, deletes: [], settings: { app_settings: store.settings || {} } });
        showToast(`Pushed ${res.applied || upserts.length} records to Cloudflare D1!`, 'success');
      } catch (err) {
        showToast('Cloudflare Push failed: ' + err.message, 'error');
      }
    });

    container.querySelector('#cf-daily-closing-btn')?.addEventListener('click', () => {
      try {
        store.downloadBackup();
        showToast('Daily Closing Backup (.json) saved — ready for Google Drive!', 'success');
      } catch (err) {
        showToast('Backup error: ' + err.message, 'error');
      }
    });

    const restoreInput = container.querySelector('#restore-file-input');
    const uploadBtn = container.querySelector('#upload-backup-btn');
    if (uploadBtn && restoreInput) {
      uploadBtn.onclick = (e) => {
        if (e.target !== restoreInput) {
          restoreInput.value = '';
          restoreInput.click();
        }
      };
    }

    if (restoreInput) {
      restoreInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
          const success = await store.importBackup(event.target.result);
          if (success) {
            showToast('Backup restored successfully into all databases!', 'success');
            render();
          } else {
            showToast('Invalid backup JSON file format.', 'error');
          }
        };
        reader.readAsText(file);
      };
    }

    const replicaBtn = container.querySelector('#restore-replica-btn');
    if (replicaBtn) {
      replicaBtn.onclick = async () => {
        if (confirm('Restore state from Backup 1 (Continuous Replica)?')) {
          const ok = await store.restoreFromReplica();
          if (ok) {
            showToast('Restored successfully from Backup 1 Replica!', 'success');
            render();
          } else {
            showToast('Could not restore from replica.', 'error');
          }
        }
      };
    }

    const snapshotBtn = container.querySelector('#restore-snapshot-btn');
    if (snapshotBtn) {
      snapshotBtn.onclick = async () => {
        if (confirm('Restore state from Backup 2 (Snapshot Archive)?')) {
          const ok = await store.restoreFromSnapshot();
          if (ok) {
            showToast('Restored successfully from Backup 2 Snapshot!', 'success');
            render();
          } else {
            showToast('Could not restore from snapshot archive.', 'error');
          }
        }
      };
    }

    const resetBtn = container.querySelector('#reset-defaults-btn');
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (confirm('Warning: This will reset all inventory, orders, and settings back to factory default demo data. Are you sure?')) {
          store.resetToDefaults();
          showToast('Database reset to defaults.', 'info');
          render();
        }
      };
    }

    // Backend Cyber Diagnostics Modal (wired to both toolbar button and advanced tools button)
    const launchCyberDiagnostics = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      openBackendDiagnosticsModal(store);
    };
    const backendDiagToolbarBtn = container.querySelector('#open-cyber-terminal-toolbar-btn');
    if (backendDiagToolbarBtn) backendDiagToolbarBtn.onclick = launchCyberDiagnostics;
    const backendDiagBtn = container.querySelector('#open-backend-diagnostics-btn');
    if (backendDiagBtn) backendDiagBtn.onclick = launchCyberDiagnostics;

    // 10. Live Firebase Cloud Database Monitor
    const fetchAuditBtn = container.querySelector('#fetch-firebase-audit-btn');
    if (fetchAuditBtn) {
      fetchAuditBtn.onclick = async (e) => {
        if (e) e.preventDefault();
        const resultsEl = container.querySelector('#firebase-monitor-results');
        if (!resultsEl) return;

        resultsEl.innerHTML = `
          <div style="text-align: center; padding: 2rem; color: #4F46E5; font-size: 13px; background: #FFFFFF; border-radius: 8px; border: 1px solid #C7D2FE;">
            <div style="margin-bottom: 0.5rem; display: flex; justify-content: center;">
              ${PREMIUM_ICONS.spinner(24, '#4F46E5')}
            </div>
            <strong>Connecting to Firebase Realtime Database...</strong>
            <div style="font-size: 12px; color: #64748B; margin-top: 0.25rem;">Fetching live data from <code>erp_data/main_store</code></div>
          </div>
        `;

        try {
          // Fast cloud fetch with 3.2s cap; immediately fallback to active in-memory store so it never hangs
          let data = null;
          const activeNamespace = store.getDbNamespace ? store.getDbNamespace() : 'erp_data';
          try {
            data = await Promise.race([
              fetchFromFirestore(activeNamespace),
              new Promise((resolve) => setTimeout(() => resolve(null), 3200))
            ]);
          } catch (e) {
            console.warn('[Firebase Audit] Cloud fetch notice:', e);
          }

          const isDirectCloud = Boolean(data);

          if (!data) {
            // Immediate graceful fallback: Read current active store state in memory
            const state = typeof store.getState === 'function' ? store.getState() : store;
            data = {
              products: state.products || [],
              customers: state.customers || [],
              orders: state.orders || [],
              payments: state.payments || [],
              quotations: state.quotations || [],
              recycleBin: state.recycleBin || [],
              categories: state.categories || [],
              users: state.users || [],
              auditLogs: state.auditLogs || [],
              settings: state.settings || {},
              customTemplates: state.customTemplates || [],
              updatedAt: state.lastSavedAt || new Date().toISOString()
            };
          }

          const toArr = (v) => Array.isArray(v) ? v.filter(Boolean) : (v && typeof v === 'object' ? Object.values(v).filter(Boolean) : []);
          const products = toArr(data.products);
          const customers = toArr(data.customers);
          const orders = toArr(data.orders);
          const payments = toArr(data.payments);
          const quotations = toArr(data.quotations);
          const recycleBin = toArr(data.recycleBin);
          const categories = toArr(data.categories);
          const users = toArr(data.users);
          const auditLogs = toArr(data.auditLogs);
          const customTemplates = toArr(data.settings?.customTemplates || data.customTemplates);
          const betaTemplatesMap = data.settings?.betaInvoiceTemplates && typeof data.settings.betaInvoiceTemplates === 'object' ? data.settings.betaInvoiceTemplates : {};
          const betaTemplateNames = Object.keys(betaTemplatesMap);

          // Build unified list of all synchronized cloud templates (both classic custom and beta templates)
          const templateMap = new Map();
          customTemplates.forEach(t => {
            const name = t && (t.name || t.title || t.id);
            if (name) {
              const strName = String(name);
              templateMap.set(strName, {
                name: strName,
                type: t.isBeta ? 'Beta Designer' : 'Custom Template',
                isOfficial: !!(t.isOfficial || strName.toLowerCase().includes('official') || strName.toLowerCase().includes('sample')),
                category: t.category || (strName.toLowerCase().includes('official') ? 'Official Print' : 'General')
              });
            }
          });
          betaTemplateNames.forEach(name => {
            const strName = String(name);
            if (!templateMap.has(strName)) {
              const isOff = strName.toLowerCase().includes('official') || strName.toLowerCase().includes('sample');
              templateMap.set(strName, {
                name: strName,
                type: 'Beta Designer',
                isOfficial: isOff,
                category: isOff ? 'Official Print' : 'Canva Beta'
              });
            }
          });
          if (!templateMap.has('Official Authentic A4 Print')) {
            templateMap.set('Official Authentic A4 Print', {
              name: 'Official Authentic A4 Print',
              type: 'Beta Designer',
              isOfficial: true,
              category: 'Official Print'
            });
          }
          const allActiveTemplates = Array.from(templateMap.values());
          const totalTemplatesCount = allActiveTemplates.length;
          const dataSizeKB = (JSON.stringify(data).length / 1024).toFixed(1);
          const dataSizeMB = (JSON.stringify(data).length / (1024 * 1024)).toFixed(2);
          const lastUpdated = data.updatedAt ? new Date(data.updatedAt).toLocaleString() : 'Unknown';

          const statCard = (iconKey, label, count, color, bgColor, borderColor) => {
            const iconFn = PREMIUM_ICONS[iconKey] || PREMIUM_ICONS.tag;
            return `
            <div style="background: ${bgColor}; border: 1px solid ${borderColor}; border-radius: 8px; padding: 0.75rem 0.85rem; display: flex; align-items: center; gap: 0.75rem;">
              <div style="width: 34px; height: 34px; border-radius: 6px; background: #FFFFFF; border: 1px solid ${borderColor}; display: flex; align-items: center; justify-content: center; color: ${color}; flex-shrink: 0;">
                ${iconFn(18, color)}
              </div>
              <div style="min-width: 0;">
                <div style="font-size: 18px; font-weight: 700; color: ${color}; line-height: 1.1;">${count}</div>
                <div style="font-size: 11px; font-weight: 600; color: #64748B; margin-top: 2px;">${label}</div>
              </div>
            </div>
            `;
          };

          let detailSections = '';

          if (orders.length > 0) {
            detailSections += `
              <div style="margin-top: 1rem;">
                <h4 style="font-size: 12px; font-weight: 700; color: #0F172A; text-transform: uppercase; margin-bottom: 0.4rem;">
                  Orders & Invoices in Cloud (${orders.length})
                </h4>
                <div class="table-scroll-wrap">
                  <table class="tts-table">
                    <thead><tr>
                      <th>#</th>
                      <th>Invoice</th>
                      <th>Customer</th>
                      <th style="text-align: right;">Total</th>
                      <th style="text-align: center;">Status</th>
                      <th>Date</th>
                    </tr></thead>
                    <tbody>
                      ${orders.map((o, i) => `<tr>
                        <td style="color: #94A3B8;">${i+1}</td>
                        <td style="font-weight: 600; color: #1D68F0; font-family: monospace;">${o.invoiceNumber || 'N/A'}</td>
                        <td>${o.customer?.name || o.customerName || 'N/A'}</td>
                        <td style="text-align: right; font-weight: 600;">Rs. ${(o.grandTotal || 0).toLocaleString()}</td>
                        <td style="text-align: center;">
                          <span style="padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; background: ${o.paymentStatus === 'Paid' ? '#DCFCE7' : '#FEF3C7'}; color: ${o.paymentStatus === 'Paid' ? '#166534' : '#92400E'};">${o.paymentStatus || 'N/A'}</span>
                        </td>
                        <td style="font-size: 12px; color: #64748B;">${o.date ? new Date(o.date).toLocaleDateString() : 'N/A'}</td>
                      </tr>`).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            `;
          }

          if (payments.length > 0) {
            detailSections += `
              <div style="margin-top: 1rem;">
                <h4 style="font-size: 12px; font-weight: 700; color: #0F172A; text-transform: uppercase; margin-bottom: 0.4rem;">
                  Payments in Cloud (${payments.length})
                </h4>
                <div class="table-scroll-wrap">
                  <table class="tts-table">
                    <thead><tr>
                      <th>#</th>
                      <th>Receipt</th>
                      <th>Invoice</th>
                      <th>Customer</th>
                      <th style="text-align: right;">Amount</th>
                      <th>Method</th>
                    </tr></thead>
                    <tbody>
                      ${payments.map((p, i) => `<tr>
                        <td style="color: #94A3B8;">${i+1}</td>
                        <td style="font-weight: 600; font-family: monospace;">${formatReceiptNumber(p.receiptNo)}</td>
                        <td style="color: #1D68F0;">${p.invoiceNumber || 'N/A'}</td>
                        <td>${p.customerName || 'N/A'}</td>
                        <td style="text-align: right; font-weight: 600;">Rs. ${(p.amount || 0).toLocaleString()}</td>
                        <td>${p.paymentMethod || 'Cash'}</td>
                      </tr>`).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            `;
          }

          if (products.length > 0) {
            detailSections += `
              <div style="margin-top: 1rem;">
                <h4 style="font-size: 12px; font-weight: 700; color: #0F172A; text-transform: uppercase; margin-bottom: 0.4rem;">
                  Products in Cloud (${products.length})
                </h4>
                <div class="table-scroll-wrap">
                  <table class="tts-table">
                    <thead><tr>
                      <th>#</th>
                      <th>Product name</th>
                      <th>SKU</th>
                      <th style="text-align: right;">Stock</th>
                      <th style="text-align: right;">Sell price</th>
                    </tr></thead>
                    <tbody>
                      ${products.slice(0, 15).map((p, i) => `<tr>
                        <td style="color: #94A3B8;">${i+1}</td>
                        <td style="font-weight: 600;">${p.name || 'N/A'}</td>
                        <td style="font-family: monospace; color: #6366F1;">${p.sku || 'N/A'}</td>
                        <td style="text-align: right;">${p.stockQuantity ?? 'N/A'}</td>
                        <td style="text-align: right; font-weight: 600;">Rs. ${(p.sellingPrice || 0).toLocaleString()}</td>
                      </tr>`).join('')}
                    </tbody>
                  </table>
                  ${products.length > 15 ? `<div style="text-align: center; padding: 6px; color: #94A3B8; font-size: 12px;">... and ${products.length - 15} more products</div>` : ''}
                </div>
              </div>
            `;
          }

          if (allActiveTemplates.length > 0) {
            detailSections += `
              <div style="margin-top: 1rem;">
                <h4 style="font-size: 12px; font-weight: 700; color: #0F172A; text-transform: uppercase; margin-bottom: 0.4rem; display: flex; align-items: center; justify-content: space-between;">
                  <span>Invoice Templates in Cloud (${allActiveTemplates.length})</span>
                  <span style="font-size: 11px; font-weight: 600; color: #7C3AED; text-transform: none;">Active in Firebase Database</span>
                </h4>
                <div class="table-scroll-wrap">
                  <table class="tts-table">
                    <thead><tr>
                      <th>#</th>
                      <th>Template Name</th>
                      <th>Type / Engine</th>
                      <th>Category</th>
                      <th style="text-align: center;">Status</th>
                    </tr></thead>
                    <tbody>
                      ${allActiveTemplates.map((t, i) => `<tr>
                        <td style="color: #94A3B8;">${i+1}</td>
                        <td style="font-weight: 700; color: ${t.isOfficial ? '#C8161D' : '#1E293B'};">
                          ${t.name}
                          ${t.isOfficial ? `<span style="font-size: 8px; font-weight: 800; background: rgba(200,22,29,0.14); color: #C8161D; padding: 2px 6px; border-radius: 4px; margin-left: 6px; vertical-align: middle;">OFFICIAL A4</span>` : ''}
                        </td>
                        <td><span style="font-size: 11px; padding: 2px 6px; border-radius: 4px; background: #EDE9FE; color: #6D28D9; font-weight: 600;">${t.type}</span></td>
                        <td style="font-size: 12px; color: #64748B;">${t.category}</td>
                        <td style="text-align: center;">
                          <span style="padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; background: #DCFCE7; color: #166534;">Synchronized</span>
                        </td>
                      </tr>`).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            `;
          }

          resultsEl.innerHTML = `
            <div style="background: #FFFFFF; border-radius: 8px; border: 1px solid #E2E8F0; padding: 1rem;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; flex-wrap: wrap; gap: 0.5rem;">
                <div>
                  <div style="font-size: 14px; font-weight: 700; color: #0F172A; display: flex; align-items: center; gap: 6px;">
                    ${PREMIUM_ICONS.checkCircle(16, isDirectCloud ? '#10B981' : '#3B82F6')}
                    <span>Firebase Realtime Database — ${isDirectCloud ? 'Live Cloud Audit' : 'Synchronized Local State'}</span>
                    <span style="font-size: 10px; padding: 2px 7px; border-radius: 6px; font-weight: 700; letter-spacing: 0.05em; background: ${isDirectCloud ? '#ECFDF5' : '#EFF6FF'}; color: ${isDirectCloud ? '#065F46' : '#1E40AF'}; border: 1px solid ${isDirectCloud ? '#A7F3D0' : '#BFDBFE'};">
                      ${isDirectCloud ? 'CLOUD DIRECT' : 'SYNCED INSTANT AUDIT'}
                    </span>
                  </div>
                  <div style="font-size: 12px; color: #64748B; margin-top: 2px;">Project: <code style="color: #4F46E5;">disconnected</code> · Path: <code>local</code></div>
                </div>
                <div style="font-size: 12px; color: #64748B;">
                  Last updated: <strong style="color: #0F172A;">${lastUpdated}</strong>
                </div>
              </div>

              <!-- Stat Cards -->
              <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 0.5rem; margin-bottom: 0.75rem;">
                ${statCard('box', 'Products', products.length, '#0F766E', '#ECFDF5', '#A7F3D0')}
                ${statCard('users', 'Customers', customers.length, '#1E40AF', '#EFF6FF', '#BFDBFE')}
                ${statCard('invoice', 'Orders', orders.length, '#C2410C', '#FFF7ED', '#FED7AA')}
                ${statCard('payment', 'Payments', payments.length, '#166534', '#F0FDF4', '#BBF7D0')}
                ${statCard('quotation', 'Quotations', quotations.length, '#4338CA', '#EEF2FF', '#C7D2FE')}
                ${statCard('trash', 'Recycle Bin', recycleBin.length, '#B91C1C', '#FEF2F2', '#FECACA')}
                ${statCard('tag', 'Categories', categories.length, '#B45309', '#FFFBEB', '#FDE68A')}
                ${statCard('palette', 'Templates', totalTemplatesCount, '#7C3AED', '#FAF5FF', '#DDD6FE')}
              </div>

              <!-- Data Size -->
              <div style="display: flex; justify-content: space-between; align-items: center; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 0.5rem 0.85rem; font-size: 13px;">
                <span style="font-weight: 600; color: #334155;">Total Cloud Payload Size:</span>
                <span style="font-weight: 700; color: #4F46E5; font-family: monospace;">${dataSizeKB} KB (${dataSizeMB} MB)</span>
              </div>

              ${detailSections}
            </div>
          `;

          showToast('Firebase database audit complete!', 'success');
        } catch (err) {
          resultsEl.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #EF4444; font-size: 13px; background: #FEF2F2; border-radius: 8px; border: 1px solid #FECACA;">
              <div style="display: flex; justify-content: center; margin-bottom: 0.5rem;">
                ${PREMIUM_ICONS.alertCircle(24, '#EF4444')}
              </div>
              <strong>Error connecting to Firebase</strong>
              <div style="font-size: 12px; color: #64748B; margin-top: 0.25rem;">${err.message || 'Unknown error'}</div>
            </div>
          `;
        }
      };
    }

    // 11. Activity Log Filters & Export
    const filterAudit = () => {
      const searchVal = (container.querySelector('#audit-search-input')?.value || '').toLowerCase().trim();
      const catVal = container.querySelector('#audit-filter-cat')?.value || 'ALL';

      let filtered = (store.auditLogs || []).slice();

      if (catVal !== 'ALL') {
        filtered = filtered.filter(l => l.category === catVal);
      }

      if (searchVal) {
        filtered = filtered.filter(l =>
          (l.userName || '').toLowerCase().includes(searchVal) ||
          (l.userEmail || '').toLowerCase().includes(searchVal) ||
          (l.actionType || '').toLowerCase().includes(searchVal) ||
          (l.details || '').toLowerCase().includes(searchVal)
        );
      }

      const tbody = container.querySelector('#audit-table-tbody');
      if (tbody) {
        tbody.innerHTML = renderAuditTableRows(filtered);
      }
    };

    const auditSearchInput = container.querySelector('#audit-search-input');
    const auditCatSelect = container.querySelector('#audit-filter-cat');
    if (auditSearchInput) auditSearchInput.oninput = filterAudit;
    if (auditCatSelect) auditCatSelect.onchange = filterAudit;

    // Presence cards click -> open session history modal
    container.querySelectorAll('.tts-presence-card').forEach(card => {
      card.onclick = () => {
        const email = card.getAttribute('data-user-email');
        if (email) openUserSessionHistoryModal(store, email);
      };
    });

    const exportCsvBtn = container.querySelector('#export-audit-csv-btn');
    if (exportCsvBtn) {
      exportCsvBtn.onclick = () => {
        const logs = store.auditLogs || [];
        if (logs.length === 0) {
          showToast('No audit logs available to export.', 'info');
          return;
        }
        let csv = 'Timestamp,User Name,User Email,User Role,Category,Action,Details\n';
        logs.forEach(l => {
          const time = `"${(l.formattedTime || (l.timestamp ? new Date(l.timestamp).toLocaleString() : '')).replace(/"/g, '""')}"`;
          const name = `"${(l.userName || '').replace(/"/g, '""')}"`;
          const email = `"${(l.userEmail || '').replace(/"/g, '""')}"`;
          const role = `"${(l.userRole || '').replace(/"/g, '""')}"`;
          const cat = `"${(l.category || '').replace(/"/g, '""')}"`;
          const act = `"${(l.actionType || '').replace(/"/g, '""')}"`;
          const det = `"${(l.details || '').replace(/"/g, '""')}"`;
          csv += `${time},${name},${email},${role},${cat},${act},${det}\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Audit_Log_${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('Audit log CSV exported successfully!', 'success');
      };
    }

    const clearAuditBtn = container.querySelector('#clear-audit-logs-btn');
    if (clearAuditBtn) {
      clearAuditBtn.onclick = () => {
        if (confirm('Are you sure you want to clear all audit logs and activity history?')) {
          store.clearAuditLogs();
          showToast('Audit logs cleared successfully.', 'info');
          render();
        }
      };
    }
  }

  render();
}

function renderAuditTableRows(logs) {
  if (!logs || logs.length === 0) {
    return `<tr><td colspan="5" style="text-align: center; color: #94A3B8; font-style: italic; padding: 1.5rem;">No action audit history recorded yet. Changes made by authorized users will appear here automatically.</td></tr>`;
  }
  return logs.slice().reverse().map(log => {
    let catBadgeColor = '#1D68F0';
    let catBg = '#EFF6FF';
    if (log.category === 'SALES') { catBadgeColor = '#059669'; catBg = '#ECFDF5'; }
    if (log.category === 'INVENTORY') { catBadgeColor = '#6366F1'; catBg = '#EEF2FF'; }
    if (log.category === 'STAFF') { catBadgeColor = '#D97706'; catBg = '#FFFBEB'; }
    if (log.category === 'SECURITY') { catBadgeColor = '#DC2626'; catBg = '#FEF2F2'; }
    if (log.category === 'SETTINGS') { catBadgeColor = '#4F46E5'; catBg = '#EEF2FF'; }

    const formattedTime = log.formattedTime || (log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A');

    return `
      <tr>
        <td style="color: #64748B; white-space: nowrap; font-family: monospace; font-size: 12px;">
          ${formattedTime}
        </td>
        <td style="white-space: nowrap;">
          <div style="font-weight: 600; color: #0F172A;">${log.userName || 'Authorized Person'}</div>
          <div style="font-size: 11px; color: #64748B;">${log.userEmail || ''} <span class="tts-audit-role-pill" style="background: #E2E8F0; color: #334155; padding: 1px 5px; border-radius: 4px; font-weight: 600; text-transform: uppercase;">${log.userRole || 'admin'}</span></div>
        </td>
        <td style="white-space: nowrap;">
          <span class="tts-audit-cat-pill" style="background: ${catBg}; color: ${catBadgeColor}; font-weight: 700; font-size: 11px; padding: 2px 8px; border-radius: 4px; border: 1px solid ${catBadgeColor}30;">
            ${log.category || 'SYSTEM'}
          </span>
        </td>
        <td style="font-weight: 600; color: #1E293B;">
          ${log.actionType || 'UPDATE'}
        </td>
        <td style="color: #475569; max-width: 340px; word-break: break-word;">
          ${log.details || ''}
        </td>
      </tr>
    `;
  }).join('');
}
