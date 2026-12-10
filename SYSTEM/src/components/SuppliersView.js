// ==========================================================================
// TECH TRIBE SOLUTIONS - SUPPLIERS & PROCUREMENT DIRECTORY VIEW
// Full View Layout • Executive Creative Centurion Metallic Cards • Category Linked
// ==========================================================================
import { showToast } from '../utils/helpers.js';
import { openCategoryManagerModal } from './CategoryManagerModal.js';

export function renderSuppliersView(container, store, switchTab = null) {
  let searchQuery = '';
  let selectedFilter = 'all'; // all | active | credit
  let selectedCategoryFilter = 'all';

  // Ensure store.suppliers array exists and filter out any initial mock suppliers (supp-001 .. supp-005)
  if (!Array.isArray(store.suppliers)) {
    store.suppliers = [];
  } else {
    const hasMock = store.suppliers.some(s => s && s.id && String(s.id).startsWith('supp-00'));
    if (hasMock) {
      store.suppliers = store.suppliers.filter(s => s && s.id && !String(s.id).startsWith('supp-00'));
      try {
        store.persist && store.persist(false, 'Clear Mock Suppliers', true);
      } catch (_) {}
    }
  }

  function formatDate(isoStr) {
    if (!isoStr) return 'Recent';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return isoStr;
    }
  }

  function getSystemCategories() {
    return Array.isArray(store.categories) ? store.categories : [];
  }

  function getFilteredSuppliers() {
    const list = (store.suppliers || []).filter(s => s && s.id && !String(s.id).startsWith('supp-00'));
    return list.filter(s => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q ||
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
        (s.phone && s.phone.toLowerCase().includes(q)) ||
        (s.secondaryPhone && s.secondaryPhone.toLowerCase().includes(q)) ||
        (s.phone2 && s.phone2.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.address && s.address.toLowerCase().includes(q)) ||
        (s.city && s.city.toLowerCase().includes(q)) ||
        (s.category && s.category.toLowerCase().includes(q));

      const matchFilter = 
        selectedFilter === 'all' ? true :
        selectedFilter === 'active' ? (s.status !== 'Inactive') :
        selectedFilter === 'credit' ? (s.creditTerms && s.creditTerms.toLowerCase().includes('credit')) : true;

      const matchCategory =
        selectedCategoryFilter === 'all' ||
        (s.category && s.category.toLowerCase() === selectedCategoryFilter.toLowerCase());

      return matchSearch && matchFilter && matchCategory;
    });
  }

  function renderSupplierRowsHtml(suppliers) {
    if (suppliers.length === 0) {
      return `
        <tr>
          <td colspan="7" style="text-align: center; padding: 3.5rem 1.5rem; color: #94a3b8;">
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.75rem;">
              <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(37, 99, 235, 0.1); color: #2563eb; display: flex; align-items: center; justify-content: center;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18.5" r="2.5"/><circle cx="7" cy="18.5" r="2.5"/></svg>
              </div>
              <div style="font-weight: 700; font-size: 1rem; color: var(--text-main, #0f172a);">No Suppliers Registered Yet</div>
              <p style="margin: 0; font-size: 0.82rem; color: #64748b; max-width: 420px; line-height: 1.4;">
                ${searchQuery ? `No suppliers match your search query "${searchQuery}".` : 'Your supplier directory is clean and ready. Click "+ Add Supplier" below to register your first hardware distributor.'}
              </p>
              ${!searchQuery ? `
                <button type="button" class="erp-btn erp-btn-primary btn-open-add-supplier" style="margin-top: 0.5rem; gap: 6px; font-weight: 700; padding: 0.55rem 1.25rem;">
                  <span>+</span> Add First Supplier
                </button>
              ` : ''}
            </div>
          </td>
        </tr>
      `;
    }

    return suppliers.map((s, idx) => {
      const initials = (s.name || 'S')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map(w => w[0].toUpperCase())
        .join('') || 'SP';

      const isActive = s.status !== 'Inactive';

      return `
        <tr data-supplier-id="${s.id}">
          <td style="font-weight: 700; color: #64748b; text-align: center; font-size: 0.8rem;">
            ${idx + 1}
          </td>
          <td>
            <div style="display: flex; align-items: center; gap: 0.65rem; min-width: 0;">
              <div style="width: 34px; height: 34px; border-radius: 8px; background: linear-gradient(135deg, #1d68f0 0%, #0b3cb8 100%); color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.82rem; flex-shrink: 0; box-shadow: 0 2px 6px rgba(29, 104, 240, 0.25);">
                ${initials}
              </div>
              <div style="min-width: 0; flex: 1;">
                <div style="font-weight: 800; color: var(--text-main, #0f172a); font-size: 0.88rem; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${s.name || ''}">
                  ${s.name}
                </div>
                ${s.contactPerson ? `
                  <div style="font-size: 0.74rem; color: #64748b; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 4px;" title="Contact: ${s.contactPerson}">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    <span>Contact:</span> <strong style="color: var(--text-main, #334155);">${s.contactPerson}</strong>
                  </div>
                ` : ''}
                <div style="font-size: 0.69rem; color: #94a3b8; margin-top: 2px;">
                  Added: ${formatDate(s.createdAt)}
                </div>
              </div>
            </div>
          </td>
          <td>
            <div style="min-width: 0;">
              <div style="font-weight: 700; color: var(--text-main, #1e293b); font-size: 0.80rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 4px;" title="${s.phone || ''}${(s.secondaryPhone || s.phone2) ? ' / ' + (s.secondaryPhone || s.phone2) : ''}">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                <span>${s.phone || 'No phone'}${(s.secondaryPhone || s.phone2) ? ` <span style="color:#64748b; font-weight:600;">/</span> ${(s.secondaryPhone || s.phone2)}` : ''}</span>
              </div>
              <div style="font-size: 0.73rem; color: #64748b; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 4px;" title="${s.address || s.city || 'Address not specified'}">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                <span>${s.address || s.city || 'Address not specified'}</span>
              </div>
              ${s.email ? `
                <div style="font-size: 0.72rem; color: #2563eb; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 4px;" title="${s.email}">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                  <span>${s.email}</span>
                </div>
              ` : ''}
            </div>
          </td>
          <td>
            <span style="font-size: 0.72rem; font-weight: 700; padding: 3px 8px; border-radius: 6px; background: rgba(59, 130, 246, 0.1); color: #2563eb; border: 1px solid rgba(59, 130, 246, 0.25); display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${s.category || 'General Supplies'}">
              ${s.category || 'General Supplies'}
            </span>
          </td>
          <td>
            <span style="font-size: 0.72rem; font-weight: 700; padding: 3px 8px; border-radius: 6px; background: ${s.creditTerms && s.creditTerms.toLowerCase().includes('credit') ? 'rgba(168, 85, 247, 0.1)' : 'rgba(16, 185, 129, 0.1)'}; color: ${s.creditTerms && s.creditTerms.toLowerCase().includes('credit') ? '#9333ea' : '#059669'}; border: 1px solid ${s.creditTerms && s.creditTerms.toLowerCase().includes('credit') ? 'rgba(168, 85, 247, 0.25)' : 'rgba(16, 185, 129, 0.25)'}; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${s.creditTerms || 'Cash on Delivery'}">
              ${s.creditTerms || 'Cash on Delivery'}
            </span>
          </td>
          <td style="text-align: center;">
            <span class="erp-pill-badge ${isActive ? 'badge-completed' : 'badge-pending'}" style="font-size: 0.72rem; font-weight: 800; padding: 3px 9px; display: inline-block; white-space: nowrap;">
              ${isActive ? 'Active' : 'Inactive'}
            </span>
          </td>
          <td style="text-align: center;">
            <div style="display: flex; gap: 6px; align-items: center; justify-content: center;">
              <button type="button" class="btn-supplier-action btn-supplier-purchase" data-id="${s.id}" title="Record Inbound Purchase from ${s.name}" aria-label="Record Purchase">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none; display: block;">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                  <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
              </button>
              <button type="button" class="btn-supplier-action btn-supplier-edit btn-edit-supplier" data-id="${s.id}" title="Edit supplier" aria-label="Edit supplier">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none; display: block;">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button type="button" class="btn-supplier-action btn-supplier-delete btn-delete-supplier" data-id="${s.id}" title="Delete supplier" aria-label="Delete supplier">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none; display: block;">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderView() {
    const suppliers = getFilteredSuppliers();
    const allSuppliers = (store.suppliers || []).filter(s => s && s.id && !String(s.id).startsWith('supp-00'));
    const totalCount = allSuppliers.length;
    const activeCount = allSuppliers.filter(s => s.status !== 'Inactive').length;
    const creditCount = allSuppliers.filter(s => s.creditTerms && s.creditTerms.toLowerCase().includes('credit')).length;
    const categories = getSystemCategories();

    container.innerHTML = `
      <div class="suppliers-view-wrap" style="width: 100%; padding-bottom: 2rem;">
        <style>
          .suppliers-view-wrap {
            width: 100%;
            box-sizing: border-box;
          }
          .suppliers-view-wrap .suppliers-kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 1rem;
            margin-bottom: 1.5rem;
          }
          @media (max-width: 1100px) {
            .suppliers-view-wrap .suppliers-kpi-grid {
              grid-template-columns: repeat(2, 1fr);
            }
          }
          @media (min-width: 769px) {
            .suppliers-view-wrap .table-scroll-wrap {
              overflow-x: hidden !important;
              background: transparent !important;
              width: 100% !important;
            }
            .suppliers-view-wrap .erp-table {
              min-width: 0 !important;
              width: 100% !important;
              table-layout: fixed !important;
            }
          }
          @media (max-width: 768px) {
            .suppliers-view-wrap .erp-table {
              min-width: 860px !important;
            }
            .suppliers-view-wrap .table-scroll-wrap {
              overflow-x: auto !important;
            }
          }
          .suppliers-view-wrap .erp-table th,
          .suppliers-view-wrap .erp-table td {
            padding: 0.65rem 0.65rem !important;
            vertical-align: middle;
          }
          .suppliers-view-wrap .filter-pill {
            display: inline-flex;
            align-items: center;
            padding: 0.38rem 0.8rem;
            font-size: 0.8rem;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.15s ease;
            user-select: none;
            font-weight: 600;
            border: 1px solid var(--border-color, #cbd5e1);
            background: var(--card-bg, #ffffff);
            color: var(--text-color, #334155);
          }
          .suppliers-view-wrap .filter-pill:hover {
            background: var(--bg-hover, #f8fafc);
            border-color: #94a3b8;
          }
          .suppliers-view-wrap .filter-pill.is-active {
            background: #1d68f0 !important;
            color: #ffffff !important;
            border-color: #1d68f0 !important;
            box-shadow: 0 2px 6px rgba(29, 104, 240, 0.25);
          }
          .suppliers-view-wrap .filter-pill .pill-count {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 1px 6px;
            margin-left: 6px;
            border-radius: 4px;
            font-size: 0.72rem;
            font-weight: 700;
            background: rgba(0, 0, 0, 0.08);
          }
          .suppliers-view-wrap .filter-pill.is-active .pill-count {
            background: rgba(255, 255, 255, 0.25) !important;
            color: #ffffff !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .filter-pill {
            background: #1e293b;
            border-color: #334155;
            color: #cbd5e1;
          }
          [data-theme="dark"] .suppliers-view-wrap .filter-pill:hover {
            background: #334155;
          }
          [data-theme="dark"] .suppliers-view-wrap .filter-pill.is-active {
            background: #1d68f0 !important;
            color: #ffffff !important;
          }
          .suppliers-view-wrap .kpi-card-creative {
            transition: transform 0.2s ease, box-shadow 0.2s ease;
          }
          .suppliers-view-wrap .kpi-card-creative:hover {
            transform: translateY(-2px);
          }

          /* Minimal & Clean Executive Action Buttons */
          .suppliers-view-wrap .btn-supplier-action {
            width: 30px;
            height: 30px;
            border-radius: 8px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.18s ease;
            user-select: none;
            box-sizing: border-box;
            border: 1px solid transparent;
            padding: 0;
            line-height: 1;
            flex-shrink: 0;
          }
          .suppliers-view-wrap .btn-supplier-action svg {
            width: 14px;
            height: 14px;
            pointer-events: none;
          }
          .suppliers-view-wrap .btn-supplier-action:focus-visible {
            outline: 2px solid #2563eb;
            outline-offset: 1px;
          }

          /* Record Inbound Purchase Button */
          .suppliers-view-wrap .btn-supplier-purchase {
            background: rgba(37, 99, 235, 0.06);
            border-color: rgba(37, 99, 235, 0.15);
            color: #2563eb;
          }
          .suppliers-view-wrap .btn-supplier-purchase:hover {
            background: #2563eb;
            border-color: #2563eb;
            color: #ffffff;
            transform: translateY(-1px);
            box-shadow: 0 3px 8px rgba(37, 99, 235, 0.28);
          }

          /* Edit Supplier Button */
          .suppliers-view-wrap .btn-supplier-edit {
            background: rgba(99, 102, 241, 0.06);
            border-color: rgba(99, 102, 241, 0.15);
            color: #4f46e5;
          }
          .suppliers-view-wrap .btn-supplier-edit:hover {
            background: #4f46e5;
            border-color: #4f46e5;
            color: #ffffff;
            transform: translateY(-1px);
            box-shadow: 0 3px 8px rgba(99, 102, 241, 0.28);
          }

          /* Delete Supplier Button */
          .suppliers-view-wrap .btn-supplier-delete {
            background: rgba(239, 68, 68, 0.06);
            border-color: rgba(239, 68, 68, 0.15);
            color: #e11d48;
          }
          .suppliers-view-wrap .btn-supplier-delete:hover {
            background: #e11d48;
            border-color: #e11d48;
            color: #ffffff;
            transform: translateY(-1px);
            box-shadow: 0 3px 8px rgba(225, 29, 72, 0.28);
          }

          /* Dark Mode Minimal Support */
          [data-theme="dark"] .suppliers-view-wrap .btn-supplier-purchase {
            background: rgba(37, 99, 235, 0.12);
            border-color: rgba(37, 99, 235, 0.25);
            color: #60a5fa;
          }
          [data-theme="dark"] .suppliers-view-wrap .btn-supplier-purchase:hover {
            background: #2563eb;
            border-color: #2563eb;
            color: #ffffff;
            box-shadow: 0 3px 8px rgba(37, 99, 235, 0.35);
          }
          [data-theme="dark"] .suppliers-view-wrap .btn-supplier-edit {
            background: rgba(99, 102, 241, 0.12);
            border-color: rgba(99, 102, 241, 0.25);
            color: #a5b4fc;
          }
          [data-theme="dark"] .suppliers-view-wrap .btn-supplier-edit:hover {
            background: #4f46e5;
            border-color: #4f46e5;
            color: #ffffff;
            box-shadow: 0 3px 8px rgba(99, 102, 241, 0.35);
          }
          [data-theme="dark"] .suppliers-view-wrap .btn-supplier-delete {
            background: rgba(239, 68, 68, 0.12);
            border-color: rgba(239, 68, 68, 0.25);
            color: #f87171;
          }
          [data-theme="dark"] .suppliers-view-wrap .btn-supplier-delete:hover {
            background: #e11d48;
            border-color: #e11d48;
            color: #ffffff;
            box-shadow: 0 3px 8px rgba(225, 29, 72, 0.35);
          }
          /* =========================================================================
             SUPPLIERS KPI CARDS - EXECUTIVE LUXURY AMEX PATTERNS (LIGHT & DARK MODE)
             ========================================================================= */
          .suppliers-view-wrap .kpi-card-creative {
            padding: 1.15rem 1.25rem;
            border-radius: 14px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            min-height: 124px;
            position: relative;
            overflow: hidden;
            user-select: none;
            transition: transform 0.22s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.22s cubic-bezier(0.4, 0, 0.2, 1) !important;
          }
          .suppliers-view-wrap .kpi-card-creative:hover {
            transform: translateY(-3px) !important;
          }

          /* Light Mode Card Patterns */
          :root:not([data-theme="dark"]) .suppliers-view-wrap .kpi-card-total-supp {
            background: url('/assets/amex_white_platinum_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid #bfdbfe !important;
            box-shadow: 0 4px 14px rgba(29, 104, 240, 0.08) !important;
          }
          :root:not([data-theme="dark"]) .suppliers-view-wrap .kpi-card-active-supp {
            background: url('/assets/amex_white_radar_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid #a7f3d0 !important;
            box-shadow: 0 4px 14px rgba(16, 185, 129, 0.08) !important;
          }
          :root:not([data-theme="dark"]) .suppliers-view-wrap .kpi-card-terms-supp {
            background: url('/assets/amex_white_gold_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid #fde68a !important;
            box-shadow: 0 4px 14px rgba(245, 158, 11, 0.08) !important;
          }
          :root:not([data-theme="dark"]) .suppliers-view-wrap .kpi-card-action-supp {
            background: url('/assets/amex_white_blue_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid #bfdbfe !important;
            box-shadow: 0 4px 14px rgba(37, 99, 235, 0.1) !important;
          }

          /* Dark Mode Card Patterns (Centurion Dark Glass) */
          [data-theme="dark"] .suppliers-view-wrap .kpi-card-total-supp {
            background: url('/assets/amex_dark_platinum_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid rgba(226, 232, 240, 0.55) !important;
            box-shadow: 0 10px 28px -4px rgba(0, 0, 0, 0.8), 0 0 18px rgba(226, 232, 240, 0.20), inset 0 1px 1px rgba(255, 255, 255, 0.45) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .kpi-card-active-supp {
            background: url('/assets/amex_dark_radar_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid rgba(16, 185, 129, 0.75) !important;
            box-shadow: 0 10px 28px -4px rgba(0, 0, 0, 0.8), 0 0 18px rgba(16, 185, 129, 0.35), inset 0 1px 1px rgba(167, 243, 208, 0.35) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .kpi-card-terms-supp {
            background: url('/assets/amex_dark_gold_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid rgba(168, 85, 247, 0.75) !important;
            box-shadow: 0 10px 28px -4px rgba(0, 0, 0, 0.8), 0 0 18px rgba(168, 85, 247, 0.35), inset 0 1px 1px rgba(233, 213, 255, 0.35) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .kpi-card-action-supp {
            background: url('/assets/amex_dark_blue_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid rgba(56, 189, 248, 0.75) !important;
            box-shadow: 0 12px 32px -4px rgba(0, 0, 0, 0.85), 0 0 22px rgba(56, 189, 248, 0.35), inset 0 1px 2px rgba(186, 230, 253, 0.50) !important;
          }

          /* Dark Mode Typography in KPI Cards */
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-subhead {
            color: #cbd5e1 !important;
            text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-val {
            color: #ffffff !important;
            text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9), 0 0 14px rgba(255, 255, 255, 0.35) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-val-supp {
            color: #ffffff !important;
            text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9), 0 0 14px rgba(255, 255, 255, 0.45) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-val-active {
            color: #6ee7b7 !important;
            text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9), 0 0 14px rgba(52, 211, 153, 0.45) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-val-terms {
            color: #e9d5ff !important;
            text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9), 0 0 14px rgba(192, 132, 252, 0.45) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-action-link {
            color: #38bdf8 !important;
            text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9), 0 0 12px rgba(56, 189, 248, 0.45) !important;
          }

          [data-theme="dark"] .suppliers-view-wrap .card-kpi-pill-total {
            color: #93c5fd !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-pill-total .card-kpi-dot {
            background: #60a5fa !important;
            box-shadow: 0 0 8px #60a5fa !important;
          }

          [data-theme="dark"] .suppliers-view-wrap .card-kpi-pill-active {
            color: #6ee7b7 !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-pill-active .card-kpi-dot {
            background: #34d399 !important;
            box-shadow: 0 0 8px #34d399 !important;
          }

          [data-theme="dark"] .suppliers-view-wrap .card-kpi-pill-terms {
            color: #d8b4fe !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-pill-terms .card-kpi-dot {
            background: #c084fc !important;
            box-shadow: 0 0 8px #c084fc !important;
          }

          [data-theme="dark"] .suppliers-view-wrap .card-kpi-pill-action {
            color: #7dd3fc !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-pill-action .card-kpi-dot {
            background: #38bdf8 !important;
            box-shadow: 0 0 8px #38bdf8 !important;
          }

          /* Dark Mode KPI Icon Boxes */
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-icon-total {
            background: rgba(37, 99, 235, 0.28) !important;
            color: #93c5fd !important;
            border: 1px solid rgba(96, 165, 250, 0.45) !important;
            box-shadow: 0 0 12px rgba(37, 99, 235, 0.35) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-icon-active {
            background: rgba(16, 185, 129, 0.28) !important;
            color: #6ee7b7 !important;
            border: 1px solid rgba(52, 211, 153, 0.45) !important;
            box-shadow: 0 0 12px rgba(16, 185, 129, 0.35) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-icon-terms {
            background: rgba(168, 85, 247, 0.28) !important;
            color: #d8b4fe !important;
            border: 1px solid rgba(192, 132, 252, 0.45) !important;
            box-shadow: 0 0 12px rgba(168, 85, 247, 0.35) !important;
          }
          [data-theme="dark"] .suppliers-view-wrap .card-kpi-icon-action {
            background: rgba(56, 189, 248, 0.28) !important;
            color: #7dd3fc !important;
            border: 1px solid rgba(56, 189, 248, 0.45) !important;
            box-shadow: 0 0 12px rgba(56, 189, 248, 0.35) !important;
          }
        </style>
        
        <!-- Top Header & Actions -->
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.85rem;">
            <div style="width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(135deg, #1d68f0 0%, #0b3cb8 100%); color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(29, 104, 240, 0.25); flex-shrink: 0;">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18.5" r="2.5"/><circle cx="7" cy="18.5" r="2.5"/></svg>
            </div>
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <h2 style="font-size: 1.45rem; font-weight: 800; margin: 0; color: var(--text-main, #0f172a); letter-spacing: -0.02em;">
                  Suppliers & Vendors
                </h2>
                <span style="font-size: 0.70rem; font-weight: 800; background: rgba(37, 99, 235, 0.1); color: #2563eb; border: 1px solid rgba(37, 99, 235, 0.25); padding: 2px 8px; border-radius: 6px;">
                  Procurement
                </span>
              </div>
              <p style="font-size: 0.82rem; color: #64748b; margin: 2px 0 0 0;">
                Manage hardware distributors, wholesale suppliers, credit terms & linked inventory categories.
              </p>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap;">
            <button type="button" id="btn-manage-categories-modal" class="erp-btn erp-btn-outline" style="gap: 6px; font-weight: 700; font-size: 0.85rem; padding: 0.55rem 0.95rem; color: #1d68f0; border-color: #bfdbfe; background: #eff6ff; display: inline-flex; align-items: center;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
              <span>Manage Categories</span>
            </button>
            <button type="button" id="btn-export-suppliers" class="erp-btn erp-btn-outline" style="gap: 6px; font-weight: 700; font-size: 0.85rem; padding: 0.55rem 1rem; display: inline-flex; align-items: center;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              <span>Export CSV</span>
            </button>
            <button type="button" class="erp-btn erp-btn-primary btn-open-add-supplier" style="gap: 6px; font-weight: 700; font-size: 0.85rem; padding: 0.55rem 1.25rem; box-shadow: 0 4px 12px rgba(29, 104, 240, 0.25); display: inline-flex; align-items: center;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              <span>Add Supplier</span>
            </button>
          </div>
        </div>

        <!-- Metric KPI Cards (Light-Mode Luxury Amex Background Textures with Premium Vector Icons) -->
        <div class="suppliers-kpi-grid">
          
          <!-- Card 1: Total Suppliers -->
          <div class="erp-card kpi-card-creative kpi-card-total-supp" style="padding: 1.15rem 1.25rem; border-radius: 14px; display: flex; flex-direction: column; justify-content: space-between; min-height: 124px; position: relative; overflow: hidden;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
              <div>
                <div class="card-kpi-subhead" style="font-size: 0.74rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Total Suppliers</div>
                <div class="card-kpi-val card-kpi-val-supp" style="font-size: 1.95rem; font-weight: 900; color: #1e3a8a; margin-top: 4px; line-height: 1.1;">${totalCount}</div>
              </div>
              <div class="card-kpi-icon-box card-kpi-icon-total" style="width: 44px; height: 44px; border-radius: 12px; background: rgba(37, 99, 235, 0.12); color: #1d68f0; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 6px rgba(29, 104, 240, 0.15);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"></path>
                  <path d="M15 18H9"></path>
                  <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"></path>
                  <circle cx="17" cy="18.5" r="2.5"></circle>
                  <circle cx="7" cy="18.5" r="2.5"></circle>
                </svg>
              </div>
            </div>
            <div class="card-kpi-pill card-kpi-pill-total" style="font-size: 0.72rem; color: #2563eb; font-weight: 700; display: flex; align-items: center; gap: 5px; position: relative; z-index: 2;">
              <span class="card-kpi-dot" style="width: 6px; height: 6px; border-radius: 50%; background: #2563eb; display: inline-block;"></span>
              <span>Procurement Network</span>
            </div>
          </div>

          <!-- Card 2: Active Accounts -->
          <div class="erp-card kpi-card-creative kpi-card-active-supp" style="padding: 1.15rem 1.25rem; border-radius: 14px; display: flex; flex-direction: column; justify-content: space-between; min-height: 124px; position: relative; overflow: hidden;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
              <div>
                <div class="card-kpi-subhead" style="font-size: 0.74rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Active Accounts</div>
                <div class="card-kpi-val card-kpi-val-active" style="font-size: 1.95rem; font-weight: 900; color: #065f46; margin-top: 4px; line-height: 1.1;">${activeCount}</div>
              </div>
              <div class="card-kpi-icon-box card-kpi-icon-active" style="width: 44px; height: 44px; border-radius: 12px; background: rgba(16, 185, 129, 0.12); color: #059669; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 6px rgba(16, 185, 129, 0.15);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  <polyline points="9 12 11 14 15 10"></polyline>
                </svg>
              </div>
            </div>
            <div class="card-kpi-pill card-kpi-pill-active" style="font-size: 0.72rem; color: #059669; font-weight: 700; display: flex; align-items: center; gap: 5px; position: relative; z-index: 2;">
              <span class="card-kpi-dot" style="width: 6px; height: 6px; border-radius: 50%; background: #059669; display: inline-block;"></span>
              <span>Authorized Vendors</span>
            </div>
          </div>

          <!-- Card 3: Credit Terms -->
          <div class="erp-card kpi-card-creative kpi-card-terms-supp" style="padding: 1.15rem 1.25rem; border-radius: 14px; display: flex; flex-direction: column; justify-content: space-between; min-height: 124px; position: relative; overflow: hidden;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
              <div>
                <div class="card-kpi-subhead" style="font-size: 0.74rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Credit Terms</div>
                <div class="card-kpi-val card-kpi-val-terms" style="font-size: 1.95rem; font-weight: 900; color: #6b21a8; margin-top: 4px; line-height: 1.1;">${creditCount}</div>
              </div>
              <div class="card-kpi-icon-box card-kpi-icon-terms" style="width: 44px; height: 44px; border-radius: 12px; background: rgba(168, 85, 247, 0.12); color: #9333ea; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 6px rgba(168, 85, 247, 0.15);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                  <line x1="2" y1="10" x2="22" y2="10"></line>
                  <line x1="6" y1="15" x2="8" y2="15"></line>
                  <line x1="11" y1="15" x2="15" y2="15"></line>
                </svg>
              </div>
            </div>
            <div class="card-kpi-pill card-kpi-pill-terms" style="font-size: 0.72rem; color: #9333ea; font-weight: 700; display: flex; align-items: center; gap: 5px; position: relative; z-index: 2;">
              <span class="card-kpi-dot" style="width: 6px; height: 6px; border-radius: 50%; background: #9333ea; display: inline-block;"></span>
              <span>Credit Facility Accounts</span>
            </div>
          </div>

          <!-- Card 4: Quick Action -->
          <div class="erp-card kpi-card-creative kpi-card-action-supp" style="padding: 1.15rem 1.25rem; border-radius: 14px; display: flex; flex-direction: column; justify-content: space-between; min-height: 124px; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; position: relative; overflow: hidden;" onclick="window.switchTab && window.switchTab('add_purchase')">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
              <div>
                <div class="card-kpi-subhead" style="font-size: 0.74rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Quick Action</div>
                <div class="card-kpi-action-link" style="font-size: 1.05rem; font-weight: 800; color: #1d4ed8; margin-top: 8px; display: flex; align-items: center; gap: 4px; line-height: 1.2;">
                  <span>+ New Purchase Bill</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
                </div>
              </div>
              <div class="card-kpi-icon-box card-kpi-icon-action" style="width: 44px; height: 44px; border-radius: 12px; background: rgba(37, 99, 235, 0.12); color: #2563eb; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 6px rgba(37, 99, 235, 0.15);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                  <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
              </div>
            </div>
            <div class="card-kpi-pill card-kpi-pill-action" style="font-size: 0.72rem; color: #1d4ed8; font-weight: 700; display: flex; align-items: center; gap: 5px; position: relative; z-index: 2;">
              <span class="card-kpi-dot" style="width: 6px; height: 6px; border-radius: 50%; background: #1d4ed8; display: inline-block;"></span>
              <span>1-Click Inbound Entry</span>
            </div>
          </div>

        </div>

        <!-- Filter & Search Strip -->
        <div class="erp-card" style="padding: 0.85rem 1.15rem; margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          
          <!-- Filter Badges & Category Selector -->
          <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
            <button type="button" class="filter-pill ${selectedFilter === 'all' ? 'is-active' : ''}" data-filter="all">
              <span>All Suppliers</span>
              <span class="pill-count">${totalCount}</span>
            </button>
            <button type="button" class="filter-pill ${selectedFilter === 'active' ? 'is-active' : ''}" data-filter="active">
              <span>Active Accounts</span>
              <span class="pill-count">${activeCount}</span>
            </button>
            <button type="button" class="filter-pill ${selectedFilter === 'credit' ? 'is-active' : ''}" data-filter="credit">
              <span>Credit Terms Only</span>
              <span class="pill-count">${creditCount}</span>
            </button>

            <!-- Linked Inventory Category Filter Dropdown -->
            <div style="display: inline-flex; align-items: center; gap: 6px; margin-left: 0.5rem; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #cbd5e1); border-radius: 6px; padding: 3px 8px;">
              <span style="font-size: 0.73rem; font-weight: 700; color: #64748b;">Category:</span>
              <select id="supplier-category-filter" style="border: none; background: transparent; font-size: 0.78rem; font-weight: 700; color: var(--text-color, #0f172a); outline: none; cursor: pointer;">
                <option value="all" ${selectedCategoryFilter === 'all' ? 'selected' : ''}>All Categories (${categories.length})</option>
                ${categories.map(c => `
                  <option value="${c.name}" ${selectedCategoryFilter === c.name ? 'selected' : ''}>${c.name}</option>
                `).join('')}
              </select>
            </div>
          </div>

          <!-- Search Box -->
          <div style="position: relative; width: 340px; max-width: 100%;">
            <input type="text" id="supplier-search-input" class="erp-input" placeholder="Search supplier, contact, phone..." value="${searchQuery}" style="padding-left: 2.1rem; padding-right: 2.2rem; border-radius: 8px; width: 100%; box-sizing: border-box;" />
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" style="position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); pointer-events: none;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            ${searchQuery ? `<button id="clear-supplier-search" style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; cursor: pointer; font-size: 12px;">Close</button>` : ''}
          </div>
        </div>

        <!-- Suppliers Table Card (Full View, Fixed Layout) -->
        <div class="erp-card" style="padding: 0; overflow: hidden; border: 1px solid var(--border-color, #e2e8f0); border-radius: 8px;">
          <div class="table-scroll-wrap" style="border: none; border-radius: 0; width: 100%;">
            <table class="erp-table" style="table-layout: fixed; width: 100%; border-collapse: collapse;">
              <thead>
                <tr style="border-bottom: 1px solid var(--border-color, #e2e8f0);">
                  <th style="width: 3.5%; text-align: center; min-width: 35px;">#</th>
                  <th style="width: 25%; min-width: 170px;">Supplier & Contact Person</th>
                  <th style="width: 22%; min-width: 160px;">Contact Details</th>
                  <th style="width: 18.5%; min-width: 140px;">Supply Category</th>
                  <th style="width: 13%; min-width: 110px;">Credit Terms</th>
                  <th style="width: 8%; text-align: center; min-width: 85px;">Status</th>
                  <th style="width: 10%; text-align: center; min-width: 110px;">Action</th>
                </tr>
              </thead>
              <tbody id="suppliers-tbody">
                ${renderSupplierRowsHtml(suppliers)}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    `;

    attachEvents();
  }

  function attachEvents() {
    // Search input
    const searchInput = container.querySelector('#supplier-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        const tbody = container.querySelector('#suppliers-tbody');
        if (tbody) {
          tbody.innerHTML = renderSupplierRowsHtml(getFilteredSuppliers());
          attachRowEvents();
        }
        const clearBtn = container.querySelector('#clear-supplier-search');
        if (clearBtn) clearBtn.style.display = searchQuery ? 'block' : 'none';
      });
    }

    // Clear search
    const clearBtn = container.querySelector('#clear-supplier-search');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        searchQuery = '';
        renderView();
      });
    }

    // Filter pills
    container.querySelectorAll('.filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedFilter = btn.getAttribute('data-filter') || 'all';
        renderView();
      });
    });

    // Category filter dropdown
    const catFilterSelect = container.querySelector('#supplier-category-filter');
    if (catFilterSelect) {
      catFilterSelect.addEventListener('change', (e) => {
        selectedCategoryFilter = e.target.value;
        renderView();
      });
    }

    // Manage Categories button in header
    const catMgrBtn = container.querySelector('#btn-manage-categories-modal');
    if (catMgrBtn) {
      catMgrBtn.addEventListener('click', () => {
        openCategoryManagerModal(store, () => {
          renderView();
        });
      });
    }

    // Add supplier buttons
    container.querySelectorAll('.btn-open-add-supplier').forEach(btn => {
      btn.addEventListener('click', () => {
        openSupplierModal(null);
      });
    });

    // Export CSV
    const exportBtn = container.querySelector('#btn-export-suppliers');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        exportSuppliersCsv();
      });
    }

    attachRowEvents();
  }

  function attachRowEvents() {
    // Quick Add Purchase Bill for specific supplier
    container.querySelectorAll('.btn-supplier-purchase').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        window.selectedPurchaseSupplierId = id;
        if (window.switchTab) {
          window.switchTab('add_purchase');
        }
      });
    });

    // Edit buttons
    container.querySelectorAll('.btn-edit-supplier').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const supplier = (store.suppliers || []).find(s => s.id === id);
        if (supplier) {
          openSupplierModal(supplier);
        }
      });
    });

    // Delete buttons
    container.querySelectorAll('.btn-delete-supplier').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const supplier = (store.suppliers || []).find(s => s.id === id);
        if (supplier && confirm(`Are you sure you want to remove supplier "${supplier.name}"?`)) {
          if (store.deleteSupplier) {
            store.deleteSupplier(id);
          } else {
            store.suppliers = (store.suppliers || []).filter(s => s.id !== id);
            store.persist && store.persist(false, 'Delete Supplier', true);
          }
          showToast(`Supplier "${supplier.name}" removed successfully.`, 'success');
          renderView();
        }
      });
    });
  }

  function exportSuppliersCsv() {
    const list = (store.suppliers || []).filter(s => s && s.id && !String(s.id).startsWith('supp-00'));
    if (list.length === 0) {
      showToast('No suppliers registered yet to export.', 'info');
      return;
    }
    const headers = ['ID', 'Supplier Name', 'Contact Person', 'Primary Phone', 'Secondary Phone', 'Email', 'Address', 'City', 'Category', 'Credit Terms', 'Status', 'Registered Date'];
    const rows = list.map(s => [
      `"${s.id || ''}"`,
      `"${(s.name || '').replace(/"/g, '""')}"`,
      `"${(s.contactPerson || '').replace(/"/g, '""')}"`,
      `"${(s.phone || '').replace(/"/g, '""')}"`,
      `"${(s.secondaryPhone || s.phone2 || '').replace(/"/g, '""')}"`,
      `"${(s.email || '').replace(/"/g, '""')}"`,
      `"${(s.address || '').replace(/"/g, '""')}"`,
      `"${(s.city || '').replace(/"/g, '""')}"`,
      `"${(s.category || '').replace(/"/g, '""')}"`,
      `"${(s.creditTerms || '').replace(/"/g, '""')}"`,
      `"${(s.status || 'Active')}"`,
      `"${s.createdAt ? s.createdAt.slice(0, 10) : ''}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TechTribe_Suppliers_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Suppliers exported to CSV successfully.', 'success');
  }

  function openSupplierModal(existingSupplier = null) {
    const isEdit = Boolean(existingSupplier);
    const modalId = 'modal-supplier-form';
    document.getElementById(modalId)?.remove();

    const categories = getSystemCategories();
    const defaultCatName = categories[0]?.name || 'CCTV Cameras';

    const s = existingSupplier || {
      name: '',
      contactPerson: '',
      phone: '',
      secondaryPhone: '',
      email: '',
      address: '',
      city: '',
      category: defaultCatName,
      creditTerms: 'Cash on Delivery',
      bankDetails: '',
      status: 'Active',
      notes: ''
    };

    // If s.category is not in existing categories, keep it in the list
    const hasCategoryInList = categories.some(c => c.name.toLowerCase() === (s.category || '').toLowerCase());

    const modalHtml = `
      <div id="${modalId}" class="modal-backdrop" style="position: fixed; inset: 0; background: rgba(0, 0, 0, 0.75); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 1rem;">
        <div class="erp-card" style="width: 100%; max-width: 600px; max-height: 92vh; overflow-y: auto; padding: 1.5rem; border-radius: 12px; box-shadow: 0 20px 40px rgba(0,0,0,0.4);">
          
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; border-bottom: 1px solid var(--border-color, #e2e8f0); padding-bottom: 0.75rem;">
            <div>
              <h3 style="margin: 0; font-size: 1.15rem; font-weight: 800; color: var(--text-main, #0f172a);">
                ${isEdit ? 'Edit Supplier' : 'Register New Supplier'}
              </h3>
              <p style="margin: 2px 0 0 0; font-size: 0.76rem; color: #64748b;">
                ${isEdit ? 'Update vendor details and payment terms' : 'Add hardware distributor or wholesaler to procurement directory'}
              </p>
            </div>
            <button type="button" id="close-supplier-modal-btn" style="background: none; border: none; font-size: 1.25rem; color: #94a3b8; cursor: pointer; padding: 4px;">Close</button>
          </div>

          <form id="supplier-form">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
              
              <div style="grid-column: span 2;">
                <label class="erp-label">Company / Supplier Name <span style="color:#ef4444;">*</span></label>
                <input type="text" id="supp-name" class="erp-input" required placeholder="e.g. Hikvision Importers (Pvt) Ltd" value="${s.name || ''}" style="width: 100%;" />
              </div>

              <div>
                <label class="erp-label">Contact Person</label>
                <input type="text" id="supp-contact" class="erp-input" placeholder="e.g. Mr. Nimal Perera" value="${s.contactPerson || ''}" style="width: 100%;" />
              </div>

              <div>
                <label class="erp-label">Primary Phone Number <span style="color:#ef4444;">*</span></label>
                <input type="tel" id="supp-phone" class="erp-input" required placeholder="e.g. 0112345678" value="${s.phone || ''}" style="width: 100%;" />
              </div>

              <div>
                <label class="erp-label">Secondary Phone (Optional)</label>
                <input type="tel" id="supp-secondary-phone" class="erp-input" placeholder="e.g. 0771234567 / 0714567890" value="${s.secondaryPhone || s.phone2 || ''}" style="width: 100%;" />
              </div>

              <div>
                <label class="erp-label">Email Address</label>
                <input type="email" id="supp-email" class="erp-input" placeholder="e.g. sales@vendor.lk" value="${s.email || ''}" style="width: 100%;" />
              </div>

              <div>
                <label class="erp-label">City / Region</label>
                <input type="text" id="supp-city" class="erp-input" placeholder="e.g. Colombo, Matara" value="${s.city || ''}" style="width: 100%;" />
              </div>

              <div style="grid-column: span 2;">
                <label class="erp-label">Physical Address</label>
                <input type="text" id="supp-address" class="erp-input" placeholder="e.g. No. 124, Galle Road, Colombo 03" value="${s.address || ''}" style="width: 100%;" />
              </div>

              <!-- Supply Category (Linked to Inventory Categories) -->
              <div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                  <label class="erp-label" style="margin: 0;">Supply Category <span style="color:#ef4444;">*</span></label>
                  <button type="button" id="btn-toggle-quick-cat" style="background: none; border: none; color: #1d68f0; font-weight: 700; font-size: 0.72rem; cursor: pointer; padding: 0; display: inline-flex; align-items: center; gap: 3px;">
                    <span>+</span> Add Category
                  </button>
                </div>
                <select id="supp-category" class="erp-select" style="width: 100%;">
                  ${categories.map(c => `
                    <option value="${c.name}" ${s.category === c.name ? 'selected' : ''}>
                      ${c.name}${c.codePrefix ? ' (' + c.codePrefix + ')' : ''}
                    </option>
                  `).join('')}
                  ${!hasCategoryInList && s.category ? `
                    <option value="${s.category}" selected>${s.category}</option>
                  ` : ''}
                </select>

                <!-- Quick Category Creation Card (Linked to Inventory Categories) -->
                <div id="quick-cat-box" style="display: none; margin-top: 0.5rem; padding: 0.65rem; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px;">
                  <div style="font-size: 0.73rem; font-weight: 700; color: #1e40af; margin-bottom: 0.35rem; display: flex; align-items: center; gap: 4px;">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    <span>Create & Link New Category</span>
                  </div>
                  <div style="display: flex; gap: 0.35rem; align-items: center;">
                    <input type="text" id="new-cat-name-input" class="erp-input" placeholder="Category Name" style="font-size: 0.75rem; padding: 4px 8px; flex: 1; height: 30px;" />
                    <input type="text" id="new-cat-prefix-input" class="erp-input" placeholder="Prefix (e.g. NET)" maxlength="4" style="font-size: 0.75rem; padding: 4px 8px; width: 65px; height: 30px; text-transform: uppercase;" />
                    <button type="button" id="btn-submit-quick-cat" class="erp-btn erp-btn-primary erp-btn-xs" style="padding: 0 10px; font-weight: 700; font-size: 0.72rem; height: 30px;">
                      Save
                    </button>
                    <button type="button" id="btn-cancel-quick-cat" class="erp-btn erp-btn-outline erp-btn-xs" style="padding: 0 8px; font-size: 0.72rem; height: 30px;">
                      
                    </button>
                  </div>
                  <div style="font-size: 0.68rem; color: #64748b; margin-top: 0.3rem; display: flex; align-items: center; gap: 4px;">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>
                    <span>Automatically appears in <strong>Inventory Management</strong>, POS & Invoices.</span>
                  </div>
                </div>
              </div>

              <div>
                <label class="erp-label">Payment & Credit Terms</label>
                <select id="supp-terms" class="erp-select" style="width: 100%;">
                  <option value="Cash on Delivery" ${s.creditTerms === 'Cash on Delivery' ? 'selected' : ''}>Cash on Delivery</option>
                  <option value="7 Days Credit" ${s.creditTerms === '7 Days Credit' ? 'selected' : ''}>7 Days Credit</option>
                  <option value="14 Days Credit" ${s.creditTerms === '14 Days Credit' ? 'selected' : ''}>14 Days Credit</option>
                  <option value="30 Days Credit" ${s.creditTerms === '30 Days Credit' ? 'selected' : ''}>30 Days Credit</option>
                  <option value="60 Days Credit" ${s.creditTerms === '60 Days Credit' ? 'selected' : ''}>60 Days Credit</option>
                  <option value="Advance Payment" ${s.creditTerms === 'Advance Payment' ? 'selected' : ''}>Advance Payment</option>
                </select>
              </div>

              <div style="grid-column: span 2;">
                <label class="erp-label">Bank Remittance Details</label>
                <input type="text" id="supp-bank" class="erp-input" placeholder="Bank Name, Branch & Account Number for payments" value="${s.bankDetails || ''}" style="width: 100%;" />
              </div>

              <div style="grid-column: span 2;">
                <label class="erp-label">Notes & Remarks</label>
                <textarea id="supp-notes" class="erp-textarea" rows="2" placeholder="Authorized product lines, warranty policies, contact notes...">${s.notes || ''}</textarea>
              </div>

              <div>
                <label class="erp-label">Status</label>
                <select id="supp-status" class="erp-select" style="width: 100%;">
                  <option value="Active" ${s.status !== 'Inactive' ? 'selected' : ''}>Active</option>
                  <option value="Inactive" ${s.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
                </select>
              </div>

            </div>

            <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.5rem; border-top: 1px solid var(--border-color, #e2e8f0); padding-top: 1rem;">
              <button type="button" id="btn-cancel-supplier" class="erp-btn erp-btn-outline" style="padding: 0.5rem 1rem;">Cancel</button>
              <button type="submit" class="erp-btn erp-btn-primary" style="padding: 0.5rem 1.5rem; font-weight: 700;">
                ${isEdit ? 'Save Changes' : 'Register Supplier'}
              </button>
            </div>
          </form>

        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    const modalEl = document.getElementById(modalId);

    const closeModal = () => modalEl?.remove();
    modalEl.querySelector('#close-supplier-modal-btn')?.addEventListener('click', closeModal);
    modalEl.querySelector('#btn-cancel-supplier')?.addEventListener('click', closeModal);

    // Quick Category Toggle
    const quickBox = modalEl.querySelector('#quick-cat-box');
    const toggleBtn = modalEl.querySelector('#btn-toggle-quick-cat');
    const cancelCatBtn = modalEl.querySelector('#btn-cancel-quick-cat');
    const submitCatBtn = modalEl.querySelector('#btn-submit-quick-cat');
    const catSelect = modalEl.querySelector('#supp-category');
    const newNameInput = modalEl.querySelector('#new-cat-name-input');
    const newPrefixInput = modalEl.querySelector('#new-cat-prefix-input');

    if (toggleBtn && quickBox) {
      toggleBtn.addEventListener('click', () => {
        const isHidden = quickBox.style.display === 'none';
        quickBox.style.display = isHidden ? 'block' : 'none';
        if (isHidden && newNameInput) newNameInput.focus();
      });
    }

    if (cancelCatBtn && quickBox) {
      cancelCatBtn.addEventListener('click', () => {
        quickBox.style.display = 'none';
        if (newNameInput) newNameInput.value = '';
        if (newPrefixInput) newPrefixInput.value = '';
      });
    }

    // Save New Category directly to store (links with Inventory)
    if (submitCatBtn) {
      submitCatBtn.addEventListener('click', () => {
        const catName = (newNameInput?.value || '').trim();
        if (!catName) {
          showToast('Please enter category name.', 'error');
          return;
        }

        const catPrefix = ((newPrefixInput?.value || '').trim() || catName.slice(0, 3)).toUpperCase();

        // Check if category already exists in store.categories
        const currentCats = getSystemCategories();
        const existingCat = currentCats.find(c => c.name.toLowerCase() === catName.toLowerCase());

        if (existingCat) {
          if (catSelect) catSelect.value = existingCat.name;
          if (quickBox) quickBox.style.display = 'none';
          showToast(`Selected existing category "${existingCat.name}".`, 'info');
          return;
        }

        // Add to master store via store.addCategory (propagates to Inventory & Invoices)
        if (store.addCategory) {
          store.addCategory({
            name: catName,
            codePrefix: catPrefix,
            description: `Supplied under procurement directory`,
            subcategories: ['General']
          });
        } else {
          if (!Array.isArray(store.categories)) store.categories = [];
          store.categories.push({
            id: 'cat-' + Date.now(),
            name: catName,
            codePrefix: catPrefix,
            subcategories: ['General']
          });
          store.persist && store.persist(false, 'Add Category', true);
        }

        // Add new option to dropdown and select it
        if (catSelect) {
          const opt = document.createElement('option');
          opt.value = catName;
          opt.textContent = `${catName} (${catPrefix})`;
          opt.selected = true;
          catSelect.appendChild(opt);
          catSelect.value = catName;
        }

        if (quickBox) quickBox.style.display = 'none';
        if (newNameInput) newNameInput.value = '';
        if (newPrefixInput) newPrefixInput.value = '';

        showToast(`Category "${catName}" created and linked to Inventory!`, 'success');
      });
    }

    modalEl.querySelector('#supplier-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = modalEl.querySelector('#supp-name')?.value.trim();
      const phone = modalEl.querySelector('#supp-phone')?.value.trim();
      const secondaryPhone = modalEl.querySelector('#supp-secondary-phone')?.value.trim() || '';

      if (!name) {
        showToast('Please enter a supplier name.', 'error');
        return;
      }
      if (!phone) {
        showToast('Please enter a primary phone number.', 'error');
        return;
      }

      const supplierData = {
        id: isEdit ? s.id : `supp-${Date.now()}`,
        name,
        contactPerson: modalEl.querySelector('#supp-contact')?.value.trim() || '',
        phone,
        secondaryPhone,
        email: modalEl.querySelector('#supp-email')?.value.trim() || '',
        city: modalEl.querySelector('#supp-city')?.value.trim() || '',
        address: modalEl.querySelector('#supp-address')?.value.trim() || '',
        category: modalEl.querySelector('#supp-category')?.value || 'CCTV Cameras',
        creditTerms: modalEl.querySelector('#supp-terms')?.value || 'Cash on Delivery',
        bankDetails: modalEl.querySelector('#supp-bank')?.value.trim() || '',
        notes: modalEl.querySelector('#supp-notes')?.value.trim() || '',
        status: modalEl.querySelector('#supp-status')?.value || 'Active',
        createdAt: s.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (store.saveSupplier) {
        store.saveSupplier(supplierData);
      } else {
        if (!Array.isArray(store.suppliers)) store.suppliers = [];
        const idx = store.suppliers.findIndex(item => item.id === supplierData.id);
        if (idx >= 0) {
          store.suppliers[idx] = supplierData;
        } else {
          store.suppliers.unshift(supplierData);
        }
        store.persist && store.persist(false, isEdit ? 'Update Supplier' : 'Create Supplier', true);
      }

      closeModal();
      showToast(isEdit ? `Supplier "${name}" updated successfully.` : `Supplier "${name}" registered successfully.`, 'success');
      renderView();
    });
  }

  // Initial render
  renderView();
}
