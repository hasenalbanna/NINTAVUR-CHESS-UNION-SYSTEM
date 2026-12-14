// ==========================================================================
// CCTV STOCK SYSTEM - INVENTORY & STOCK MASTER (EXACT REFERENCE DESIGN)
// ==========================================================================

import { formatCurrency, showToast } from '../utils/helpers.js';
import { openCategoryManagerModal } from './CategoryManagerModal.js';
import { PREMIUM_ICONS } from '../utils/premiumIcons.js';

// Persistent module-level state for Inventory filters across re-renders & refreshes
let persistentCategory = 'all';
let persistentLowStockOnly = false;
let persistentSearchQuery = '';
let persistentSortField = 'name';
let persistentSortDirection = 'asc';

// Restore saved category and low-stock filter from sessionStorage
try {
  const savedCat = sessionStorage.getItem('tts_inv_selected_category');
  if (savedCat) persistentCategory = savedCat;
  const savedLow = sessionStorage.getItem('tts_inv_low_stock');
  if (savedLow) persistentLowStockOnly = savedLow === 'true';
} catch (e) {}

export function renderInventory(container, store, options = {}) {
  // If options explicitly passed a category, adopt it; otherwise retain persistentCategory
  if (options && options.category) {
    persistentCategory = options.category;
    try { sessionStorage.setItem('tts_inv_selected_category', persistentCategory); } catch (e) {}
  }
  if (options && options.filterLowStockOnly !== undefined) {
    persistentLowStockOnly = Boolean(options.filterLowStockOnly);
    try { sessionStorage.setItem('tts_inv_low_stock', persistentLowStockOnly ? 'true' : 'false'); } catch (e) {}
  }
  if (options && options.searchQuery !== undefined) {
    persistentSearchQuery = options.searchQuery;
  }

  let selectedCategory = persistentCategory || 'all';
  let filterLowStockOnly = Boolean(persistentLowStockOnly);
  let searchQuery = persistentSearchQuery || '';
  let sortField = persistentSortField || 'name'; // 'sku' | 'name' | 'category' | 'costPrice' | 'sellingPrice' | 'margin' | 'stock'
  let sortDirection = persistentSortDirection || 'asc'; // 'asc' | 'desc'

  function getSortedAndFilteredProducts() {
    const categoryList = store.categories || [];
    const filtered = store.products.filter(p => {
      const matchCat = selectedCategory === 'all' || 
        p.category.toLowerCase() === selectedCategory.toLowerCase() ||
        categoryList.some(c => c.id === selectedCategory && c.name.toLowerCase() === p.category.toLowerCase());
      const matchLowStock = !filterLowStockOnly || ((Number(p.stock) || 0) <= (Number(p.minStock) || 5));
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || 
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q));
      return matchCat && matchLowStock && matchSearch;
    });

    return filtered.sort((a, b) => {
      let res = 0;
      if (sortField === 'sku') {
        res = (a.sku || '').localeCompare(b.sku || '', undefined, { numeric: true, sensitivity: 'base' });
      } else if (sortField === 'name') {
        res = (a.name || '').localeCompare(b.name || '');
      } else if (sortField === 'category') {
        res = (a.category || '').localeCompare(b.category || '');
      } else if (sortField === 'costPrice') {
        res = (Number(a.costPrice) || 0) - (Number(b.costPrice) || 0);
      } else if (sortField === 'sellingPrice') {
        res = (Number(a.sellingPrice) || 0) - (Number(b.sellingPrice) || 0);
      } else if (sortField === 'margin') {
        const marginA = a.sellingPrice > 0 ? ((a.sellingPrice - a.costPrice) / a.sellingPrice) * 100 : 0;
        const marginB = b.sellingPrice > 0 ? ((b.sellingPrice - b.costPrice) / b.sellingPrice) * 100 : 0;
        res = marginA - marginB;
      } else if (sortField === 'stock') {
        res = (Number(a.stock) || 0) - (Number(b.stock) || 0);
      }
      return sortDirection === 'asc' ? res : -res;
    });
  }

  function renderSortHeader(label, field, extraStyle = '') {
    const isActive = sortField === field;
    const arrowIcon = isActive
      ? (sortDirection === 'asc' 
          ? `<span style="display:inline-flex; align-items:center; justify-content:center; width:13px; height:13px; background:#eff6ff; color:#1d68f0; border-radius:3px; font-size:9px; font-weight:800; border:1px solid #bfdbfe;">▲</span>` 
          : `<span style="display:inline-flex; align-items:center; justify-content:center; width:13px; height:13px; background:#eff6ff; color:#1d68f0; border-radius:3px; font-size:9px; font-weight:800; border:1px solid #bfdbfe;">▼</span>`)
      : `<span style="display:inline-flex; align-items:center; justify-content:center; width:11px; height:11px; background:transparent; color:#94a3b8; border-radius:2px; font-size:8px; font-weight:700; opacity:0.6;">▲▼</span>`;

    const isRight = extraStyle.includes('text-align: right') || extraStyle.includes('text-align:right');
    const isCenter = extraStyle.includes('text-align: center') || extraStyle.includes('text-align:center');
    const justify = isRight ? 'flex-end' : (isCenter ? 'center' : 'flex-start');

    return `
      <th class="sortable-inv-th" data-sort="${field}" style="cursor: pointer; user-select: none; transition: background 0.15s ease; ${extraStyle}" title="Sort by ${label} (${isActive ? (sortDirection === 'asc' ? 'Ascending (A-Z / Low-High)' : 'Descending (Z-A / High-Low)') : 'Click to Sort'})">
        <div style="display: inline-flex; align-items: center; gap: 4px; width: 100%; justify-content: ${justify};">
          <span style="${isActive ? 'color: #1d68f0; font-weight: 800;' : ''}">${label}</span>
          ${arrowIcon}
        </div>
      </th>
    `;
  }

  function render() {
    const curr = store.settings.currencySymbol || 'Rs.';
    const categoryList = store.categories || [];
    const categories = ['all', ...categoryList.map(c => c.name)];
    const filtered = getSortedAndFilteredProducts();

    const totalSkus = store.products.length;
    const totalInventoryValue = store.products.reduce((sum, p) => sum + ((Number(p.sellingPrice) || 0) * (Number(p.stock) || 0)), 0);
    const lowStockCount = store.products.filter(p => (Number(p.stock) || 0) <= (Number(p.minStock) || 5)).length;
    const totalUnits = store.products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);

    container.innerHTML = `
      <div class="inventory-view-wrap">
        <!-- Page Title Row Matching Reference CCTV Design -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <div style="width: 42px; height: 42px; border-radius: 50%; background: #1d68f0; color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(29, 104, 240, 0.35);" class="page-icon">
              ${PREMIUM_ICONS.box(22, '#ffffff')}
            </div>
            <div>
              <h2 style="font-size: 1.45rem; font-weight: 800; color: #0f172a; margin-bottom: 0.15rem;">Inventory Management</h2>
              <p style="font-size: 0.82rem; color: #64748b;">Real-time stock tracking, pricing control, category management & item codes.</p>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
            <button id="open-cat-manager-btn" class="erp-btn erp-btn-outline" style="gap: 0.4rem; color: #1d68f0; border-color: #93c5fd; background: #eff6ff; font-weight: 700; display: flex; align-items: center;">
              ${PREMIUM_ICONS.tag(15, '#1d68f0')}
              <span>Manage Categories</span>
            </button>
            <button id="export-csv-btn" class="erp-btn erp-btn-outline" style="gap: 0.4rem; color: #334155; border-color: #cbd5e1;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Export CSV
            </button>
            <button id="open-add-product-modal-btn" class="erp-btn erp-btn-primary" style="gap: 0.4rem;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
              <span>Add New Product</span>
            </button>
          </div>
        </div>

        <!-- 4 Creative Metric KPI Cards with Background Graphics & Executive Credit Card Style -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.25rem; margin-bottom: 1.5rem;">
          
          <!-- KPI 1: Total SKUs (SILVER PLATINUM CENTURION THEME) -->
          <div class="erp-card kpi-card-creative kpi-card-silver" style="position: relative; overflow: hidden; padding: 1.25rem; border-radius: 14px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Icon + Badge -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="width: 44px; height: 44px; border-radius: 12px; background: #2563eb; color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
              </div>
              <span style="font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; padding: 3px 8px; border-radius: 20px; background: #f1f5f9; color: #2563eb; border: 1px solid #e2e8f0;">
                Catalog Master
              </span>
            </div>

            <!-- Content Info -->
            <div style="margin-top: 0.6rem; position: relative; z-index: 2;">
              <div style="font-size: 0.76rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Total Active SKUs</div>
              <div style="font-size: 2rem; font-weight: 900; color: #0f172a; line-height: 1.15; margin: 0.2rem 0; font-family: 'Inter', system-ui, sans-serif;">${totalSkus}</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.75rem; color: #059669; font-weight: 700;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
                <span>Full Catalog Active &amp; Synced</span>
              </div>
            </div>
          </div>

          <!-- KPI 2: Stock Valuation (NINTAVUR CHESS UNION) -->
          <div class="erp-card kpi-card-creative" style="position: relative; overflow: hidden; padding: 1.25rem; border-radius: 14px; background: var(--ds-surface, #ffffff); border: 1px solid var(--ds-border, #e2e8f0); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px;">
              <div style="width: 44px; height: 44px; border-radius: 12px; background: #0f172a; color: #ffffff; display: flex; align-items: center; justify-content: center;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
              </div>
              <span style="font-size: 0.65rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; padding: 3px 8px; border-radius: 20px; background: var(--ds-surface-2, #f1f5f9); color: var(--ds-text, #0f172a); border: 1px solid var(--ds-border, #e2e8f0);">
                Nintavur Chess Union
              </span>
            </div>
            <div style="margin-top: 0.6rem;">
              <div style="font-size: 0.76rem; color: var(--ds-text-muted, #64748b); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Total Stock Valuation</div>
              <div class="card-kpi-amount" style="font-size: 1.85rem; font-weight: 900; color: var(--ds-text, #0f172a); line-height: 1.15; margin: 0.2rem 0;">Rs. ${totalInventoryValue.toLocaleString()}</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.75rem; color: #10b981; font-weight: 700;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
                <span>Asset Value in LKR</span>
              </div>
            </div>
          </div>

          <!-- KPI 3: Units in Stock (DEEP BURGUNDY RED & GOLD CENTURION THEME) -->
          <div class="erp-card kpi-card-creative kpi-card-red" style="position: relative; overflow: hidden; padding: 1.25rem; border-radius: 14px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Icon + Badge -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="width: 44px; height: 44px; border-radius: 12px; background: #7c3aed; color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>
              </div>
              <span style="font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; padding: 3px 8px; border-radius: 20px; background: #f5f3ff; color: #7c3aed; border: 1px solid #ede9fe;">
                Physical Vault
              </span>
            </div>

            <!-- Content Info -->
            <div style="margin-top: 0.6rem; position: relative; z-index: 2;">
              <div style="font-size: 0.76rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Total Units in Stock</div>
              <div style="font-size: 2rem; font-weight: 900; color: #0f172a; line-height: 1.15; margin: 0.2rem 0; font-family: 'Inter', system-ui, sans-serif;">${totalUnits.toLocaleString()}</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.75rem; color: #7c3aed; font-weight: 700;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #7c3aed; display: inline-block;"></span>
                <span>Active Physical Inventory</span>
              </div>
            </div>
          </div>

          <!-- KPI 4: Low Stock Alert (DEEP EMERALD GREEN & GOLD CENTURION THEME) -->
          <div class="erp-card kpi-card-creative kpi-card-green" style="position: relative; overflow: hidden; padding: 1.25rem; border-radius: 14px; background: #ffffff; border: 1px solid ${lowStockCount > 0 ? '#fca5a5' : '#e2e8f0'}; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Icon + Badge -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="width: 44px; height: 44px; border-radius: 12px; background: ${lowStockCount > 0 ? '#ef4444' : '#10b981'}; color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);">
                ${lowStockCount > 0 ? `
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                ` : `
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><polyline points="9 12 11 14 15 10"></polyline></svg>
                `}
              </div>
              <span style="font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; padding: 3px 8px; border-radius: 20px; background: ${lowStockCount > 0 ? '#fef2f2' : '#f0fdf4'}; color: ${lowStockCount > 0 ? '#ef4444' : '#10b981'}; border: 1px solid ${lowStockCount > 0 ? '#fecaca' : '#bbf7d0'};">
                ${lowStockCount > 0 ? 'Alert Triggered' : 'Health: Optimal'}
              </span>
            </div>

            <!-- Content Info -->
            <div style="margin-top: 0.6rem; position: relative; z-index: 2;">
              <div style="font-size: 0.76rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Low Stock Warnings</div>
              <div style="font-size: 2rem; font-weight: 900; color: ${lowStockCount > 0 ? '#dc2626' : '#0f172a'}; line-height: 1.15; margin: 0.2rem 0; font-family: 'Inter', system-ui, sans-serif;">${lowStockCount}</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.75rem; color: ${lowStockCount > 0 ? '#dc2626' : '#059669'}; font-weight: 700;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: ${lowStockCount > 0 ? '#ef4444' : '#10b981'}; display: inline-block;"></span>
                <span>${lowStockCount > 0 ? 'Requires Immediate Reordering' : 'All Stock Healthy &amp; Ready'}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Filter & Search Card -->
        <div class="erp-card" style="padding: 1rem 1.25rem; margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <!-- Category Filter Pills -->
          <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
            ${categories.map(cat => {
              const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
              return `
                <button class="erp-btn erp-btn-sm cat-filter-btn ${isActive ? 'erp-btn-primary' : 'erp-btn-outline'}" data-cat="${cat}" style="${!isActive ? 'color: #475569; border-color: #cbd5e1;' : ''}">
                  ${cat === 'all' ? 'All Categories' : cat}
                </button>
              `;
            }).join('')}

            <button id="toggle-low-stock-btn" class="erp-btn erp-btn-sm ${filterLowStockOnly ? 'erp-btn-primary' : 'erp-btn-outline'}" style="margin-left: 0.5rem; ${filterLowStockOnly ? 'background: #ef4444; border-color: #ef4444;' : 'color: #ef4444; border-color: #fca5a5;'}">
              Low Stock Only (${lowStockCount})
            </button>
          </div>

          <!-- Search Bar -->
          <div style="position: relative; width: 100%; max-width: 300px;">
            <input type="text" id="inventory-search-input" class="erp-input" placeholder="Search by SKU, item name..." value="${searchQuery}" style="padding-left: 2rem; border-radius: 8px;" />
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" style="position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%);"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            ${searchQuery ? `<button id="clear-inv-search" style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; cursor: pointer;">Close</button>` : ''}
          </div>
        </div>

        <!-- Inventory Table Card -->
        <div class="erp-card" style="padding: 0; overflow: hidden;">
          <div class="mobile-table-scroll-hint" style="display: none; padding: 7px 12px; background: #eff6ff; border-bottom: 1px solid #bfdbfe; color: #1e40af; font-size: 0.73rem; font-weight: 700; align-items: center; justify-content: space-between;">
            <span>Swipe left/right (⟷) to view stock levels, price & +/- fast adjust</span>
            <span style="font-size: 0.9rem;">⟷</span>
          </div>
          <div class="table-scroll-wrap" style="overflow-x: auto;">
            <table class="erp-table erp-inventory-table">
              <thead>
                <tr>
                  ${renderSortHeader('SKU', 'sku', 'width: 10%; min-width: 80px;')}
                  ${renderSortHeader('Product & Warranty', 'name', 'width: 29%; min-width: 170px;')}
                  ${renderSortHeader('Category', 'category', 'width: 16%; min-width: 110px; text-align: center;')}
                  ${renderSortHeader('Cost (Rs.)', 'costPrice', 'width: 11%; min-width: 80px; text-align: right;')}
                  ${renderSortHeader('Sell (Rs.)', 'sellingPrice', 'width: 11%; min-width: 85px; text-align: right;')}
                  ${renderSortHeader('Margin', 'margin', 'width: 7%; min-width: 55px; text-align: center;')}
                  ${renderSortHeader('Stock', 'stock', 'width: 9%; min-width: 85px; text-align: center;')}
                  <th style="width: 7%; min-width: 65px; text-align: center; font-size: 11px; font-weight: 700; color: #475569;">Action</th>
                </tr>
              </thead>
              <tbody id="inventory-table-body">
                ${renderProductRowsHtml(filtered)}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Add / Edit Modal Container -->
        <div id="product-modal-container"></div>
      </div>
    `;

    attachEvents();
  }

  function getFilteredProducts() {
    return store.products.filter(p => {
      const matchCat = selectedCategory === 'all' || p.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchLowStock = !filterLowStockOnly || ((Number(p.stock) || 0) <= (Number(p.minStock) || 5));
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || 
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q));
      return matchCat && matchLowStock && matchSearch;
    });
  }

  function renderProductRowsHtml(items) {
    if (items.length === 0) {
      return `
        <tr>
          <td colspan="8" style="text-align: center; padding: 3rem; color: #94a3b8;">
            No products found matching your filter criteria.
          </td>
        </tr>
      `;
    }

    return items.map(p => {
      const sp = Number(p.sellingPrice) || 0;
      const cp = Number(p.costPrice) || 0;
      const margin = sp > 0 ? (((sp - cp) / sp) * 100).toFixed(1) : 0;
      const isLow = (Number(p.stock) || 0) <= (Number(p.minStock) || 5);
      let catClass = 'cat-others';
      const c = (p.category || '').toLowerCase();
      if (c.includes('camera')) catClass = 'cat-cameras';
      else if (c.includes('dvr') || c.includes('nvr')) catClass = 'cat-dvr';
      else if (c.includes('cable')) catClass = 'cat-cables';
      else if (c.includes('access')) catClass = 'cat-accessories';

              const displayImg = (p.imageUrl && p.imageUrl.trim() && p.imageUrl !== '/assets/thumb_cctv_camera.jpg')
                ? p.imageUrl
                : (store.getProductImage ? store.getProductImage(p) : (p.imageUrl || '/assets/thumb_cctv_camera.jpg'));
              return `
                <tr>
                  <td>
                    <span style="font-family: monospace; font-weight: 700; color: #1d68f0; font-size: 11px;">
                      ${p.sku}
                    </span>
                  </td>
                  <td class="col-prod-info">
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <img 
                        src="${displayImg}" 
                        alt="${p.name}" 
                        data-id="${p.id}"
                        class="prod-thumb-click"
                        width="32"
                        height="32"
                        loading="lazy"
                        decoding="async"
                        style="width: 32px; height: 32px; border-radius: 6px; object-fit: cover; border: 1px solid #e2e8f0; background: #f8fafc; flex-shrink: 0; cursor: pointer;"
                        title="Click photo to edit product & image"
                        onerror="this.onerror=null;this.style.display='none';"
                      />
              <div style="min-width: 0; flex: 1;">
                <div class="prod-name-wrap prod-name-click" data-id="${p.id}" style="cursor: pointer;" title="Click to edit: ${p.name}">${p.name}</div>
                <div class="prod-warranty-wrap" title="${p.warranty || 'Standard Warranty'} • ${p.brand || 'Brand'}">
                  ${p.warranty || 'Standard Warranty'} • <span style="color: #94a3b8;">${p.brand || 'Brand'}</span>
                </div>
              </div>
            </div>
          </td>
          <td class="col-cat" style="text-align: center;">
            <span class="cat-tag ${catClass}" title="${p.category}">${p.category}</span>
          </td>
          <td style="font-family: monospace; font-size: 11.5px; color: #475569; text-align: right;">
            ${(Number(p.costPrice) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </td>
          <td style="font-family: monospace; font-weight: 800; font-size: 12px; color: #0f172a; text-align: right;">
            ${(Number(p.sellingPrice) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </td>
          <td style="text-align: center;">
            <span class="erp-pill-badge ${margin >= 20 ? 'badge-completed' : 'badge-pending'}" style="font-size: 10px; padding: 2px 5px;">
              ${margin}%
            </span>
          </td>
          <td style="text-align: center;">
            <div style="display: inline-flex; align-items: center; justify-content: center; gap: 3px;">
              <button class="quick-stock-dec quick-stock-btn" data-id="${p.id}" style="color: #ef4444; background: #fef2f2; border: 1px solid #fecaca;" title="Reduce Stock -1">-</button>
              <span style="font-weight: 800; font-family: monospace; min-width: 20px; font-size: 11.5px; text-align: center; color: ${isLow ? '#ef4444' : '#0f172a'};">
                ${p.stock}
              </span>
              <button class="quick-stock-inc quick-stock-btn" data-id="${p.id}" style="color: #10b981; background: #f0fdf4; border: 1px solid #bbf7d0;" title="Add Stock +1">+</button>
              ${isLow ? '<span title="Low Stock Warning" style="font-size: 11px; margin-left: 1px;"></span>' : ''}
            </div>
          </td>
          <td style="text-align: center;">
            <div style="display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
              <button class="edit-prod-btn inv-act-btn" data-id="${p.id}" style="color: #1d68f0; background: #eff6ff; border: 1px solid #bfdbfe;" title="Edit Product">
                Edit
              </button>
              <button class="delete-prod-btn inv-act-btn" data-id="${p.id}" style="color: #ef4444; background: #fef2f2; border: 1px solid #fecaca; display: inline-flex; align-items: center; justify-content: center; padding: 3px 7px;" title="Delete Product" aria-label="Delete Product">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function attachRowActions() {
    container.querySelectorAll('.quick-stock-inc').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        store.adjustStock(id, 1, 'Quick +1');
        refreshInventoryTable();
      };
    });

    container.querySelectorAll('.quick-stock-dec').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        store.adjustStock(id, -1, 'Quick -1');
        refreshInventoryTable();
      };
    });

    const handleOpenEdit = (id) => {
      const prod = store.products.find(p => p.id === id || String(p.id) === String(id) || p.sku === id);
      if (prod) openProductModal('edit', prod);
    };

    container.querySelectorAll('.prod-thumb-click, .prod-name-click').forEach(el => {
      el.onclick = () => {
        const id = el.getAttribute('data-id');
        handleOpenEdit(id);
      };
    });

    container.querySelectorAll('.edit-prod-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        handleOpenEdit(id);
      };
    });

    if (typeof window !== 'undefined') {
      window.ttsOpenProductModal = (idOrSku) => {
        const target = idOrSku 
          ? store.products.find(p => p.id === idOrSku || String(p.id) === String(idOrSku) || p.sku === idOrSku) 
          : store.products[0];
        if (target) openProductModal('edit', target);
      };
    }

    container.querySelectorAll('.delete-prod-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const prod = store.products.find(p => p.id === id);
        if (prod && confirm(`Delete "${prod.name}" from inventory?`)) {
          store.deleteProduct(id);
          showToast(`Deleted ${prod.name}`, 'info');
          render();
        }
      };
    });
  }

  function refreshInventoryTable() {
    const tbody = container.querySelector('#inventory-table-body');
    if (tbody) {
      const items = getSortedAndFilteredProducts();
      tbody.innerHTML = renderProductRowsHtml(items);
      attachRowActions();
    }
  }

  function attachEvents() {
    // Manage Categories button
    const catMgrBtn = container.querySelector('#open-cat-manager-btn');
    if (catMgrBtn) {
      catMgrBtn.onclick = () => {
        openCategoryManagerModal(store, () => {
          render();
        });
      };
    }

    // Add Product button
    const addBtn = container.querySelector('#open-add-product-modal-btn');
    if (addBtn) addBtn.onclick = () => openProductModal('add');

    // Export CSV button
    const exportBtn = container.querySelector('#export-csv-btn');
    if (exportBtn) {
      exportBtn.onclick = () => {
        const rows = [
          ['SKU', 'Product Name', 'Category', 'Subcategory', 'Brand', 'Cost Price', 'Selling Price', 'Stock Level', 'Min Alert', 'Warranty'],
          ...store.products.map(p => [
            p.sku,
            `"${p.name.replace(/"/g, '""')}"`,
            p.category,
            p.subcategory || '',
            p.brand,
            p.costPrice,
            p.sellingPrice,
            p.stock,
            p.minStockAlert,
            `"${(p.warranty || '').replace(/"/g, '""')}"`
          ])
        ];
        const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `CCTV_Stock_Report_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Stock report CSV exported successfully!', 'success');
      };
    }

    // Search Input - Smooth typing without page re-render, scroll jump, or focus loss
    const searchInput = container.querySelector('#inventory-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        persistentSearchQuery = searchQuery;
        const clearBtn = container.querySelector('#clear-inv-search');
        if (clearBtn) clearBtn.style.display = searchQuery ? 'block' : 'none';
        refreshInventoryTable();
      };
    }

    const clearSearch = container.querySelector('#clear-inv-search');
    if (clearSearch) {
      clearSearch.onclick = () => {
        searchQuery = '';
        persistentSearchQuery = '';
        const inp = container.querySelector('#inventory-search-input');
        if (inp) inp.value = '';
        clearSearch.style.display = 'none';
        refreshInventoryTable();
      };
    }

    // Category Filter Pills
    container.querySelectorAll('.cat-filter-btn').forEach(btn => {
      btn.onclick = () => {
        selectedCategory = btn.getAttribute('data-cat') || 'all';
        persistentCategory = selectedCategory;
        try {
          sessionStorage.setItem('tts_inv_selected_category', persistentCategory);
        } catch (e) {}
        render();
      };
    });

    // Toggle Low Stock
    const lowStockBtn = container.querySelector('#toggle-low-stock-btn');
    if (lowStockBtn) {
      lowStockBtn.onclick = () => {
        filterLowStockOnly = !filterLowStockOnly;
        persistentLowStockOnly = filterLowStockOnly;
        try {
          sessionStorage.setItem('tts_inv_low_stock', filterLowStockOnly ? 'true' : 'false');
        } catch (e) {}
        render();
      };
    }

    // Column sorting headers
    container.querySelectorAll('.sortable-inv-th').forEach(th => {
      th.onclick = () => {
        const field = th.getAttribute('data-sort');
        if (sortField === field) {
          sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
          sortField = field;
          sortDirection = (field === 'costPrice' || field === 'sellingPrice' || field === 'margin' || field === 'stock') ? 'desc' : 'asc';
        }
        persistentSortField = sortField;
        persistentSortDirection = sortDirection;
        render();
      };
    });

    attachRowActions();
  }

  // --- ADD / EDIT PRODUCT MODAL ---
  function openProductModal(mode, product = null) {
    // Always use the active container's scoped modal mount to avoid ghost/detached DOM duplication
    let modalContainer = container.querySelector('#product-modal-container') || document.getElementById('product-modal-container');
    if (!modalContainer) {
      modalContainer = document.createElement('div');
      modalContainer.id = 'product-modal-container';
      container.appendChild(modalContainer);
    }
    // Clean up any stale orphaned product-modal-container left in body from previous builds
    document.querySelectorAll('body > #product-modal-container').forEach(el => el.remove());
    const isEdit = mode === 'edit';
    const categoriesList = store.categories || [];
    const defaultCat = categoriesList[0] || { id: 'cat-cctv', name: 'Cameras', subcategories: [] };
    const initialCatName = product ? product.category : defaultCat.name;
    const initialCatObj = categoriesList.find(c => c.name === initialCatName) || defaultCat;
    const initialSku = product ? product.sku : store.generateItemCode(initialCatObj.id);
    let currentImageUrl = (product && product.imageUrl && product.imageUrl.trim() && product.imageUrl !== '/assets/thumb_cctv_camera.jpg') 
      ? product.imageUrl 
      : (store.getProductImage ? store.getProductImage(product || initialCatObj) : '/assets/thumb_cctv_camera.jpg');
    let hasCustomUploadedImage = Boolean(product && product.imageUrl && product.imageUrl.trim() && product.imageUrl !== '/assets/thumb_cctv_camera.jpg');

    modalContainer.innerHTML = `
      <div class="modal-backdrop erp-modal-overlay" id="product-edit-modal-overlay" style="position: fixed; inset: 0; background: rgba(11,20,40,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1300; padding: 1.5rem;">
        <div class="erp-card" style="width: 100%; max-width: 640px; box-shadow: 0 25px 50px rgba(0,0,0,0.35); max-height: 92vh; overflow-y: auto;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; padding-bottom: 0.75rem; border-bottom: 1px solid #f1f5fa;">
            <div>
              <h3 style="font-size: 1.2rem; font-weight: 800; color: #0f172a; margin-bottom: 2px;">
                ${isEdit ? 'Edit Product Details & Price' : 'Add New Inventory Product'}
              </h3>
              <p style="font-size: 0.74rem; color: #64748b;">Unique item codes and category mapping are synced with invoices.</p>
            </div>
            <button id="close-modal-x" style="background: none; border: none; font-size: 1.2rem; color: #94a3b8; cursor: pointer;">Close</button>
          </div>

          <form id="product-form" novalidate style="display: flex; flex-direction: column; gap: 1rem;">
            <div class="erp-form-group">
              <label class="erp-label">Product Full Name <span class="required-star">*</span></label>
              <input type="text" id="m-name" class="erp-input" required value="${product ? product.name : ''}" placeholder="e.g. Hikvision DS-2CD2043G2-I 4MP IP Camera" />
            </div>

            <!-- Product Visual Identification & Mockup Upload Section -->
            <div class="erp-form-group" style="background: var(--bg-secondary, #f8fafc); border: 1.5px dashed var(--border-color, #cbd5e1); border-radius: 10px; padding: 0.85rem;">
              <label class="erp-label" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <span style="font-weight: 700; color: var(--text, #0f172a); display: flex; align-items: center; gap: 6px;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                  Product Photo & Identification Mockup
                </span>
                <span style="font-size: 0.7rem; color: var(--text-muted, #64748b);">Shown in table & catalog for fast identification</span>
              </label>

              <div style="display: flex; gap: 1rem; align-items: center;">
                <!-- Thumbnail Preview -->
                <div style="position: relative; width: 68px; height: 68px; border-radius: 10px; border: 2px solid var(--border-color, #e2e8f0); background: #ffffff; overflow: hidden; flex-shrink: 0; box-shadow: 0 2px 6px rgba(0,0,0,0.06); display: flex; align-items: center; justify-content: center;">
                  <img id="m-image-preview" src="${currentImageUrl}" alt="Product Preview" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='/assets/thumb_cctv_camera.jpg'" />
                  <button type="button" id="m-clear-image-btn" style="position: absolute; top: 2px; right: 2px; width: 18px; height: 18px; border-radius: 50%; background: rgba(15,23,42,0.7); color: #ffffff; border: none; font-size: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; line-height: 1;" title="Reset to category mockup">Close</button>
                </div>

                <div style="flex: 1; display: flex; flex-direction: column; gap: 0.45rem;">
                  <!-- Upload Custom File -->
                  <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
                    <input type="file" id="m-file-upload" accept="image/*" style="display: none;" />
                    <button type="button" id="m-trigger-upload-btn" class="erp-btn erp-btn-outline erp-btn-sm" style="color: #1d68f0; border-color: #93c5fd; background: rgba(37, 99, 235, 0.08); font-weight: 700; gap: 4px; padding: 3px 10px; display: flex; align-items: center;">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                      Upload Photo
                    </button>
                    <span id="m-image-status" style="font-size: 0.72rem; color: var(--text-muted, #64748b);">Cloud Storage or optimized thumbnail</span>
                  </div>

                  <!-- Direct Web Image URL Input -->
                  <div style="display: flex; gap: 0.35rem; align-items: center;">
                    <input type="text" id="m-image-url-input" class="erp-input" placeholder="Or paste direct image URL (https://...)" value="${(product && product.imageUrl && product.imageUrl !== '/assets/thumb_cctv_camera.jpg' && !product.imageUrl.startsWith('data:')) ? product.imageUrl : ''}" style="font-size: 0.73rem; padding: 4px 8px; flex: 1; height: 28px;" />
                    <button type="button" id="m-apply-url-btn" class="erp-btn erp-btn-outline erp-btn-sm" style="padding: 2px 8px; font-size: 0.7rem; height: 28px; white-space: nowrap; font-weight: 700;">Link URL</button>
                  </div>

                  <!-- Preset Mockup Badges -->
                  <div>
                    <div style="font-size: 0.68rem; color: var(--text-muted, #475569); font-weight: 700; margin-bottom: 3px; text-transform: uppercase;">Or Choose Quick Mockup:</div>
                    <div style="display: flex; gap: 0.35rem; flex-wrap: wrap;">
                      <button type="button" class="mockup-preset-btn erp-btn erp-btn-outline erp-btn-sm" data-src="/assets/thumb_cctv_camera.jpg" style="padding: 2px 7px; font-size: 0.7rem; border-radius: 6px; display: flex; align-items: center; gap: 4px;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 7l-7 5 7 5V7z"></path><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
                        Camera
                      </button>
                      <button type="button" class="mockup-preset-btn erp-btn erp-btn-outline erp-btn-sm" data-src="/assets/thumb_nvr.jpg" style="padding: 2px 7px; font-size: 0.7rem; border-radius: 6px; display: flex; align-items: center; gap: 4px;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>
                        NVR/DVR
                      </button>
                      <button type="button" class="mockup-preset-btn erp-btn erp-btn-outline erp-btn-sm" data-src="/assets/thumb_cat6_cable.jpg" style="padding: 2px 7px; font-size: 0.7rem; border-radius: 6px; display: flex; align-items: center; gap: 4px;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line><line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line></svg>
                        Cable
                      </button>
                      <button type="button" class="mockup-preset-btn erp-btn erp-btn-outline erp-btn-sm" data-src="/assets/thumb_power_adapter.jpg" style="padding: 2px 7px; font-size: 0.7rem; border-radius: 6px; display: flex; align-items: center; gap: 4px;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                        Adapter
                      </button>
                      <button type="button" class="mockup-preset-btn erp-btn erp-btn-outline erp-btn-sm" data-src="/assets/thumb_hdd_drive.jpg" style="padding: 2px 7px; font-size: 0.7rem; border-radius: 6px; display: flex; align-items: center; gap: 4px;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="7" y1="8" x2="7.01" y2="8"></line><line x1="11" y1="8" x2="11.01" y2="8"></line></svg>
                        HDD Drive
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Item Code (SKU) & Category -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
              <div class="erp-form-group">
                <label class="erp-label" style="display: flex; justify-content: space-between; align-items: center;">
                  <span>Unique Item Code (SKU) <span class="required-star">*</span></span>
                  <button type="button" id="m-auto-sku-btn" style="background: none; border: none; color: #1d68f0; font-weight: 700; font-size: 0.72rem; cursor: pointer; padding: 0; display: flex; align-items: center; gap: 3px;">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                    Auto-Gen
                  </button>
                </label>
                <input type="text" id="m-sku" class="erp-input" required value="${initialSku}" style="font-family: monospace; font-weight: 700; color: #1d68f0;" />
                <div id="m-sku-feedback" style="font-size: 0.68rem; margin-top: 3px; font-weight: 600;"></div>
              </div>

              <div class="erp-form-group">
                <label class="erp-label">Category <span class="required-star">*</span></label>
                <select id="m-category" class="erp-select">
                  ${categoriesList.map(cat => `
                    <option value="${cat.name}" data-id="${cat.id}" ${initialCatName === cat.name ? 'selected' : ''}>
                      ${cat.name}${cat.codePrefix ? ' (' + cat.codePrefix + ')' : ''}
                    </option>
                  `).join('')}
                </select>
              </div>
            </div>

            <!-- Subcategory & Brand -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
              <div class="erp-form-group">
                <label class="erp-label">Subcategory</label>
                <select id="m-subcategory" class="erp-select">
                  <!-- Dynamically populated -->
                </select>
              </div>

              <div class="erp-form-group">
                <label class="erp-label">Brand / Manufacturer</label>
                <input type="text" id="m-brand" class="erp-input" value="${product ? product.brand : 'Hikvision'}" placeholder="e.g. Hikvision, Dahua, Dell" />
              </div>
            </div>

            <!-- Cost & Selling Price -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
              <div class="erp-form-group">
                <label class="erp-label">Cost / Purchase Price (Rs.) <span class="required-star">*</span></label>
                <input type="number" step="0.01" id="m-cost" class="erp-input" required value="${product ? product.costPrice : ''}" placeholder="12000" style="font-family: monospace;" />
              </div>

              <div class="erp-form-group">
                <label class="erp-label">Selling Price (Rs.) <span class="required-star">*</span></label>
                <input type="number" step="0.01" id="m-selling" class="erp-input" required value="${product ? product.sellingPrice : ''}" placeholder="18000" style="font-family: monospace; font-weight: 700; color: #10b981;" />
              </div>
            </div>

            <!-- Stock & Alert -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
              <div class="erp-form-group">
                <label class="erp-label">Stock Quantity <span class="required-star">*</span></label>
                <input type="number" id="m-stock" class="erp-input" required value="${product ? product.stock : '10'}" />
              </div>

              <div class="erp-form-group">
                <label class="erp-label">Min Alert Level</label>
                <input type="number" id="m-min-alert" class="erp-input" value="${product ? product.minStockAlert : '3'}" />
              </div>
            </div>

            <div class="erp-form-group">
              <label class="erp-label">Warranty Statement (Printed on Invoices)</label>
              <input type="text" id="m-warranty" class="erp-input" value="${product ? product.warranty : '2 Years Company Warranty'}" />
            </div>

            <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem; padding-top: 1rem; border-top: 1px solid #f1f5fa;">
              <button type="button" id="close-modal-btn" class="erp-btn erp-btn-outline" style="color: #64748b;">Cancel</button>
              <button type="submit" id="m-save-btn" class="erp-btn erp-btn-primary" style="padding: 0.5rem 1.5rem; min-width: 148px;">
                ${isEdit ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    const closeBtn = modalContainer.querySelector('#close-modal-btn');
    const closeX = modalContainer.querySelector('#close-modal-x');
    const form = modalContainer.querySelector('#product-form');
    const catSelect = modalContainer.querySelector('#m-category');
    const subcatSelect = modalContainer.querySelector('#m-subcategory');
    const skuInp = modalContainer.querySelector('#m-sku');
    const autoSkuBtn = modalContainer.querySelector('#m-auto-sku-btn');
    const skuFb = modalContainer.querySelector('#m-sku-feedback');

    const updateSubcategories = (catName) => {
      const foundCat = categoriesList.find(c => c.name === catName);
      const subs = foundCat?.subcategories || ['General'];
      subcatSelect.innerHTML = subs.map(s => `
        <option value="${s}" ${product?.subcategory === s ? 'selected' : ''}>${s}</option>
      `).join('');
    };

    const checkSkuUniqueness = () => {
      const val = (skuInp.value || '').trim();
      if (!val) {
        skuFb.textContent = 'Item code is required';
        skuFb.style.color = '#ef4444';
        return false;
      }
      const isUnique = store.isItemCodeUnique(val, product ? product.id : null);
      if (isUnique) {
        skuFb.textContent = 'Done Unique item code verified';
        skuFb.style.color = '#10b981';
        return true;
      } else {
        skuFb.textContent = 'ï¸ Duplicate item code! Another product uses this code.';
        skuFb.style.color = '#ef4444';
        return false;
      }
    };

    const fileInp = modalContainer.querySelector('#m-file-upload');
    const triggerUploadBtn = modalContainer.querySelector('#m-trigger-upload-btn');
    const previewImg = modalContainer.querySelector('#m-image-preview');
    const statusTxt = modalContainer.querySelector('#m-image-status');
    const clearImgBtn = modalContainer.querySelector('#m-clear-image-btn');
    const urlInp = modalContainer.querySelector('#m-image-url-input');
    const applyUrlBtn = modalContainer.querySelector('#m-apply-url-btn');

    const applyImageUrl = (url) => {
      const clean = (url || '').trim();
      if (!clean) return;
      currentImageUrl = clean;
      hasCustomUploadedImage = true;
      if (previewImg) previewImg.src = currentImageUrl;
      if (urlInp && urlInp.value !== clean) urlInp.value = clean;
      statusTxt.textContent = 'Done Image URL linked';
      statusTxt.style.color = '#10b981';
    };

    if (applyUrlBtn && urlInp) {
      applyUrlBtn.onclick = () => applyImageUrl(urlInp.value);
      urlInp.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          applyImageUrl(urlInp.value);
        }
      };
      urlInp.oninput = () => applyImageUrl(urlInp.value);
      urlInp.onchange = () => applyImageUrl(urlInp.value);
    }

    // Track pending upload so save can await it
    let pendingUploadPromise = null;   // resolves to final safe URL or null
    let base64FallbackUrl = null;      // always set from canvas thumbnail — safe to store in DB

    if (triggerUploadBtn && fileInp) {
      triggerUploadBtn.onclick = () => fileInp.click();
      fileInp.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        base64FallbackUrl = null;
        hasCustomUploadedImage = true;

        // 1. Instant visual preview using object URL (fine for preview only, NOT for saving)
        try {
          const blobUrl = URL.createObjectURL(file);
          if (previewImg) {
            previewImg.src = blobUrl;
            previewImg.style.display = 'block';
          }
        } catch (err) {}

        statusTxt.textContent = `Optimizing & Uploading ${file.name}...`;
        statusTxt.style.color = '#f59e0b';

        // 2. Build high-quality, lightweight base64 thumbnail safely without memory spikes
        const thumbnailPromise = (async () => {
          try {
            // Path A: Modern native hardware-accelerated decode (Chrome, Safari, Edge, Firefox)
            if (typeof createImageBitmap === 'function') {
              try {
                const bmp = await createImageBitmap(file);
                const maxDim = 1080; // Full-HD 1080px for crisp Retina Shopping cards & modals
                let w = bmp.width, h = bmp.height;
                if (w > maxDim || h > maxDim) {
                  if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
                  else { w = Math.round(w * maxDim / h); h = maxDim; }
                }
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(bmp, 0, 0, w, h);
                bmp.close(); // Immediate memory free of hardware bitmap!

                let q = 0.90;
                let dataUrl = canvas.toDataURL('image/webp', q);
                if (!dataUrl.startsWith('data:image/webp')) {
                  dataUrl = canvas.toDataURL('image/jpeg', q);
                }
                while (dataUrl.length > 350000 && q > 0.6) {
                  q -= 0.08;
                  dataUrl = canvas.toDataURL('image/jpeg', q);
                }
                base64FallbackUrl = dataUrl;
                currentImageUrl = dataUrl;
                if (previewImg) { previewImg.src = dataUrl; previewImg.style.display = 'block'; }
                if (urlInp) { urlInp.placeholder = `Done Uploaded: ${file.name}`; }
                return dataUrl;
              } catch (bmpErr) {
                // Fallback to URL.createObjectURL path below
              }
            }

            // Path B: Blob URL decoding (zero 15MB base64 string in RAM)
            return await new Promise((resolve) => {
              const blobUrl = URL.createObjectURL(file);
              const img = new Image();
              img.onerror = () => {
                try { URL.revokeObjectURL(blobUrl); } catch (_) {}
                resolve(null);
              };
              img.onload = () => {
                const maxDim = 1080;
                let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
                if (w > maxDim || h > maxDim) {
                  if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
                  else { w = Math.round(w * maxDim / h); h = maxDim; }
                }
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                try { URL.revokeObjectURL(blobUrl); } catch (_) {} // Immediate cleanup of blob reference

                let q = 0.90;
                let dataUrl = canvas.toDataURL('image/webp', q);
                if (!dataUrl.startsWith('data:image/webp')) {
                  dataUrl = canvas.toDataURL('image/jpeg', q);
                }
                while (dataUrl.length > 350000 && q > 0.6) {
                  q -= 0.08;
                  dataUrl = canvas.toDataURL('image/jpeg', q);
                }
                base64FallbackUrl = dataUrl;
                currentImageUrl = dataUrl;
                if (previewImg) { previewImg.src = dataUrl; previewImg.style.display = 'block'; }
                if (urlInp) { urlInp.placeholder = `Done Uploaded: ${file.name}`; }
                resolve(dataUrl);
              };
              img.src = blobUrl;
            });
          } catch (e) {
            return null;
          }
        })();

        // 3. Instant processing: set optimized, memory-safe thumbnail immediately (0ms delay)
        pendingUploadPromise = (async () => {
          const thumb = await thumbnailPromise;
          if (thumb || base64FallbackUrl) {
            currentImageUrl = thumb || base64FallbackUrl;
            statusTxt.textContent = `Done Photo ready (${file.name})`;
            statusTxt.style.color = '#10b981';
            return currentImageUrl;
          }
          return null;
        })();
      };
    }

    modalContainer.querySelectorAll('.mockup-preset-btn').forEach(btn => {
      btn.onclick = () => {
        const src = btn.getAttribute('data-src');
        currentImageUrl = src;
        hasCustomUploadedImage = true;
        if (previewImg) previewImg.src = currentImageUrl;
        if (urlInp) urlInp.value = src;
        statusTxt.textContent = 'Done Selected mockup';
        statusTxt.style.color = '#1d68f0';
      };
    });

    if (clearImgBtn) {
      clearImgBtn.onclick = () => {
        hasCustomUploadedImage = false;
        currentImageUrl = store.getProductImage({ category: catSelect.value, name: modalContainer.querySelector('#m-name').value });
        if (previewImg) previewImg.src = currentImageUrl;
        if (urlInp) urlInp.value = '';
        statusTxt.textContent = 'Reset to default category mockup';
        statusTxt.style.color = '#64748b';
        if (fileInp) fileInp.value = '';
      };
    }

    updateSubcategories(initialCatName);
    checkSkuUniqueness();

    catSelect.onchange = () => {
      updateSubcategories(catSelect.value);
      const opt = catSelect.options[catSelect.selectedIndex];
      const catId = opt.getAttribute('data-id');
      if (!isEdit && (!skuInp.value || skuInp.value.startsWith('TTS-'))) {
        skuInp.value = store.generateItemCode(catId);
        checkSkuUniqueness();
      }
      if (!hasCustomUploadedImage) {
        currentImageUrl = store.getProductImage({ category: catSelect.value, name: modalContainer.querySelector('#m-name').value });
        if (previewImg) previewImg.src = currentImageUrl;
      }
    };

    autoSkuBtn.onclick = () => {
      const opt = catSelect.options[catSelect.selectedIndex];
      const catId = opt?.getAttribute('data-id') || 'cat-cctv';
      skuInp.value = store.generateItemCode(catId);
      checkSkuUniqueness();
    };

    skuInp.oninput = checkSkuUniqueness;

    const closeModal = () => {
      modalContainer.innerHTML = '';
      document.querySelectorAll('#product-modal-container').forEach(el => {
        if (el !== modalContainer) el.remove();
        else el.innerHTML = '';
      });
    };
    closeBtn.onclick = closeModal;
    closeX.onclick = closeModal;

    form.onsubmit = async (e) => {
      e.preventDefault();
      const skuVal = skuInp.value.trim();
      if (!checkSkuUniqueness()) {
        if (!confirm('Warning: This item code is not unique. Do you still wish to proceed?')) {
          return;
        }
      }

      // Check if user manually typed or pasted a URL into urlInp
      const typedUrl = (urlInp?.value || '').trim();
      if (typedUrl && (typedUrl.startsWith('http://') || typedUrl.startsWith('https://') || typedUrl.startsWith('/assets/') || typedUrl.startsWith('data:image'))) {
        currentImageUrl = typedUrl;
      }

      // If upload is in progress, wait for it so the image is never lost
      const saveBtn = modalContainer.querySelector('#m-save-btn');
      if (pendingUploadPromise) {
        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.innerHTML = `<span style="display:flex;align-items:center;gap:8px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="animation:spin 1s linear infinite"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0"/></svg>Saving Photo...</span>`;
        }
        try {
          const timeoutWait = new Promise((resolve) => setTimeout(() => resolve(null), 2500));
          const resolvedUrl = await Promise.race([pendingUploadPromise, timeoutWait]);
          if (resolvedUrl) currentImageUrl = resolvedUrl;
        } catch (_) {
          if (base64FallbackUrl) currentImageUrl = base64FallbackUrl;
        }
        if (!currentImageUrl && base64FallbackUrl) currentImageUrl = base64FallbackUrl;
        pendingUploadPromise = null;
      }

      // Safety: never save a blob: URL — they are ephemeral and die on refresh
      if (currentImageUrl && currentImageUrl.startsWith('blob:')) {
        currentImageUrl = base64FallbackUrl ||
          store.getProductImage({ category: modalContainer.querySelector('#m-category').value, name: modalContainer.querySelector('#m-name').value });
      }

      const finalImageUrl = currentImageUrl || typedUrl || store.getProductImage({ category: modalContainer.querySelector('#m-category').value, name: modalContainer.querySelector('#m-name').value });

      const payload = {
        name: modalContainer.querySelector('#m-name').value.trim(),
        sku: skuVal,
        category: modalContainer.querySelector('#m-category').value,
        subcategory: modalContainer.querySelector('#m-subcategory').value,
        brand: modalContainer.querySelector('#m-brand').value.trim(),
        costPrice: parseFloat(modalContainer.querySelector('#m-cost').value) || 0,
        sellingPrice: parseFloat(modalContainer.querySelector('#m-selling').value) || 0,
        stock: parseInt(modalContainer.querySelector('#m-stock').value, 10) || 0,
        minStockAlert: parseInt(modalContainer.querySelector('#m-min-alert').value, 10) || 2,
        warranty: modalContainer.querySelector('#m-warranty').value.trim(),
        imageUrl: finalImageUrl
      };

      if (isEdit) {
        store.updateProduct(product.id, payload);
        showToast(`Updated "${payload.name}" with item code ${payload.sku}.`, 'success');
      } else {
        store.addProduct(payload);
        showToast(`Added "${payload.name}" (${payload.sku}) to inventory.`, 'success');
      }

      closeModal();
      render();
    };
  }

  render();
}


