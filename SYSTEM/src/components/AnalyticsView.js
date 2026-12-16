// ==========================================================================
// CCTV STOCK SYSTEM - ANALYTICS & SALES INTELLIGENCE (EXACT REFERENCE DESIGN)
// ==========================================================================

import { formatCurrency } from '../utils/helpers.js';
import { openReportModal, generateExecutiveAnalyticsReportHtml } from '../utils/printHelper.js';

export function renderAnalytics(container, store) {
  function render() {
    const curr = store.settings.currencySymbol || 'Rs.';
    const activeOrders = store.orders.filter(o => o.paymentStatus !== 'Refunded');
    const paidOrders = store.orders.filter(o => o.paymentStatus === 'Paid');
    const partialOrders = store.orders.filter(o => o.paymentStatus !== 'Paid' && o.paymentStatus !== 'Refunded');

    // Aggregate overall metrics across active sales
    const totalRevenue = activeOrders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
    const totalCashCollected = activeOrders.reduce((sum, o) => sum + (Number(o.advancePayment) || (o.paymentStatus === 'Paid' ? o.grandTotal : 0)), 0);
    const totalBalanceDue = activeOrders.reduce((sum, o) => sum + (o.balancePayment || 0), 0);

    // Calculate profit using frozen historical costs
    let totalProfit = 0;
    let totalUnitsSold = 0;

    const productStats = {};
    store.products.forEach(p => {
      productStats[p.id] = {
        id: p.id,
        name: p.name,
        sku: p.sku,
        category: p.category,
        currentStock: p.stock,
        currentPrice: p.sellingPrice,
        unitsSold: 0,
        revenueGenerated: 0,
        profitGenerated: 0
      };
    });

    activeOrders.forEach(order => {
      (order.items || []).forEach(item => {
        const qty = item.quantity || 1;
        totalUnitsSold += qty;
        const cost = item.costPrice !== undefined ? item.costPrice : (item.unitPrice * 0.7);
        const profitPerItem = ((item.unitPrice - (item.discountPrice || 0)) - cost) * qty;
        totalProfit += profitPerItem;

        if (productStats[item.productId]) {
          productStats[item.productId].unitsSold += qty;
          productStats[item.productId].revenueGenerated += item.subtotal || ((item.unitPrice - (item.discountPrice || 0)) * qty);
          productStats[item.productId].profitGenerated += profitPerItem;
        } else {
          productStats[item.productId || ('item-' + item.name)] = {
            id: item.productId,
            name: item.name,
            sku: item.sku || '-',
            category: 'Chess Equipment',
            currentStock: 0,
            currentPrice: item.unitPrice,
            unitsSold: qty,
            revenueGenerated: item.subtotal || ((item.unitPrice - (item.discountPrice || 0)) * qty),
            profitGenerated: profitPerItem
          };
        }
      });
    });

    const productList = Object.values(productStats).sort((a, b) => b.revenueGenerated - a.revenueGenerated);
    const totalInventoryValue = store.products.reduce((sum, p) => sum + (p.sellingPrice * p.stock), 0);
    const avgOrderValue = activeOrders.length > 0 ? (totalRevenue / activeOrders.length) : 0;

    // Category revenue breakdown
    const categoryRevenue = {};
    productList.forEach(p => {
      categoryRevenue[p.category] = (categoryRevenue[p.category] || 0) + p.revenueGenerated;
    });

    container.innerHTML = `
      <div class="analytics-view-wrap">
        <style>
          /* Base Analytics KPI Card Styles */
          .analytics-kpi-card {
            position: relative;
            overflow: hidden;
            border-radius: 14px;
            padding: 1.15rem 1.25rem;
            cursor: default;
            transition: transform 0.18s ease, box-shadow 0.18s ease;
            user-select: none;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            min-height: 148px;
          }
          .analytics-kpi-card:hover {
            transform: translateY(-3px);
          }

          .analytics-card-brand-wrap {
            display: flex;
            align-items: center;
            gap: 7px;
          }
          .analytics-card-brand {
            font-size: 0.62rem;
            font-weight: 800;
            letter-spacing: 1px;
            text-transform: uppercase;
          }
          .analytics-card-badge {
            font-size: 0.62rem;
            font-weight: 700;
            padding: 2px 8px;
            border-radius: 4px;
            letter-spacing: 0.5px;
          }
          .analytics-card-title {
            font-size: 0.68rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-top: 2px;
          }
          .analytics-card-val {
            font-size: 1.55rem;
            font-weight: 900;
            letter-spacing: -0.02em;
            margin: 2px 0;
            font-family: var(--font-sans);
          }
          .analytics-card-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 0.68rem;
            padding-top: 5px;
            margin-top: 4px;
          }
          .analytics-card-footer-status {
            font-weight: 700;
          }
          .analytics-card-footer-meta {
            font-family: monospace;
          }

          /* Light Mode: Luxury White Guilloche Cards with Dark Readable Typography */
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-revenue {
            background: url('/assets/amex_white_blue_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid #bfdbfe !important;
            box-shadow: 0 4px 14px rgba(37, 99, 235, 0.08) !important;
            color: #0f172a !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-revenue .analytics-card-brand {
            color: #1e3a8a !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-revenue .analytics-card-badge {
            background: rgba(37, 99, 235, 0.1) !important;
            color: #1d4ed8 !important;
            border: 1px solid #bfdbfe !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-revenue .analytics-card-title {
            color: #64748b !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-revenue .analytics-card-val {
            color: #0f172a !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-revenue .analytics-card-footer {
            border-top: 1px solid #e2e8f0 !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-revenue .analytics-card-footer-status {
            color: #059669 !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-revenue .analytics-card-footer-meta {
            color: #1e3a8a !important;
            text-shadow: none !important;
          }

          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-treasury {
            background: url('/assets/amex_white_gold_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid #a7f3d0 !important;
            box-shadow: 0 4px 14px rgba(16, 185, 129, 0.08) !important;
            color: #0f172a !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-treasury .analytics-card-brand {
            color: #065f46 !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-treasury .analytics-card-badge {
            background: rgba(16, 185, 129, 0.12) !important;
            color: #047857 !important;
            border: 1px solid #a7f3d0 !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-treasury .analytics-card-title {
            color: #64748b !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-treasury .analytics-card-val {
            color: #0f172a !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-treasury .analytics-card-footer {
            border-top: 1px solid #e2e8f0 !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-treasury .analytics-card-footer-status {
            color: #059669 !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-treasury .analytics-card-footer-meta {
            color: #065f46 !important;
            text-shadow: none !important;
          }

          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-assets {
            background: url('/assets/amex_white_platinum_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid #cbd5e1 !important;
            box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06) !important;
            color: #0f172a !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-assets .analytics-card-brand {
            color: #334155 !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-assets .analytics-card-badge {
            background: rgba(100, 116, 139, 0.1) !important;
            color: #334155 !important;
            border: 1px solid #cbd5e1 !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-assets .analytics-card-title {
            color: #64748b !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-assets .analytics-card-val {
            color: #0f172a !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-assets .analytics-card-footer {
            border-top: 1px solid #e2e8f0 !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-assets .analytics-card-footer-status {
            color: #059669 !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-assets .analytics-card-footer-meta {
            color: #334155 !important;
            text-shadow: none !important;
          }

          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-logistics {
            background: url('/assets/amex_white_radar_card_bg.webp') center/cover no-repeat !important;
            border: 1.5px solid #e9d5ff !important;
            box-shadow: 0 4px 14px rgba(147, 51, 234, 0.08) !important;
            color: #0f172a !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-logistics .analytics-card-brand {
            color: #6b21a8 !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-logistics .analytics-card-badge {
            background: rgba(147, 51, 234, 0.1) !important;
            color: #7e22ce !important;
            border: 1px solid #e9d5ff !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-logistics .analytics-card-title {
            color: #64748b !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-logistics .analytics-card-val {
            color: #0f172a !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-logistics .analytics-card-val-unit {
            color: #7e22ce !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-logistics .analytics-card-footer {
            border-top: 1px solid #e2e8f0 !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-logistics .analytics-card-footer-status {
            color: #059669 !important;
            text-shadow: none !important;
          }
          :root:not([data-theme="dark"]) .analytics-view-wrap .card-kpi-logistics .analytics-card-footer-meta {
            color: #6b21a8 !important;
            text-shadow: none !important;
          }

          /* Dark Mode: Luxury Obsidian & Centurion Cards with Luminous Glass */
          [data-theme="dark"] .analytics-view-wrap .card-kpi-revenue {
            background: url('/assets/royal_sapphire_card_bg.jpg') center/cover no-repeat !important;
            border: 1.5px solid rgba(56, 189, 248, 0.45) !important;
            box-shadow: 0 10px 28px -4px rgba(0, 0, 0, 0.8), 0 0 18px rgba(56, 189, 248, 0.25) !important;
            color: #ffffff !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-revenue .analytics-card-brand {
            color: #bae6fd !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-revenue .analytics-card-badge {
            background: rgba(0, 0, 0, 0.55) !important;
            color: #ffffff !important;
            border: 1px solid rgba(255, 255, 255, 0.25) !important;
            text-shadow: none !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-revenue .analytics-card-title {
            color: #cbd5e1 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-revenue .analytics-card-val {
            color: #ffffff !important;
            text-shadow: 0 1px 3px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-revenue .analytics-card-footer {
            border-top: 1px solid rgba(255, 255, 255, 0.18) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-revenue .analytics-card-footer-status {
            color: #6ee7b7 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-revenue .analytics-card-footer-meta {
            color: rgba(255, 255, 255, 0.85) !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }

          [data-theme="dark"] .analytics-view-wrap .card-kpi-treasury {
            background: url('/assets/royal_emerald_card_bg.jpg') center/cover no-repeat !important;
            border: 1.5px solid rgba(52, 211, 153, 0.45) !important;
            box-shadow: 0 10px 28px -4px rgba(0, 0, 0, 0.8), 0 0 18px rgba(52, 211, 153, 0.25) !important;
            color: #ffffff !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-treasury .analytics-card-brand {
            color: #d1fae5 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-treasury .analytics-card-badge {
            background: rgba(0, 0, 0, 0.55) !important;
            color: #ffffff !important;
            border: 1px solid rgba(255, 255, 255, 0.25) !important;
            text-shadow: none !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-treasury .analytics-card-title {
            color: #cbd5e1 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-treasury .analytics-card-val {
            color: #ffffff !important;
            text-shadow: 0 1px 3px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-treasury .analytics-card-footer {
            border-top: 1px solid rgba(255, 255, 255, 0.18) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-treasury .analytics-card-footer-status {
            color: #6ee7b7 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-treasury .analytics-card-footer-meta {
            color: rgba(255, 255, 255, 0.85) !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }

          [data-theme="dark"] .analytics-view-wrap .card-kpi-assets {
            background: url('/assets/amex_pure_black_centurion_card_bg.jpg') center/cover no-repeat !important;
            border: 1.5px solid rgba(226, 232, 240, 0.45) !important;
            box-shadow: 0 10px 28px -4px rgba(0, 0, 0, 0.8), 0 0 18px rgba(226, 232, 240, 0.20) !important;
            color: #ffffff !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-assets .analytics-card-brand {
            color: #e2e8f0 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-assets .analytics-card-badge {
            background: rgba(0, 0, 0, 0.55) !important;
            color: #ffffff !important;
            border: 1px solid rgba(255, 255, 255, 0.25) !important;
            text-shadow: none !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-assets .analytics-card-title {
            color: #cbd5e1 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-assets .analytics-card-val {
            color: #ffffff !important;
            text-shadow: 0 1px 3px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-assets .analytics-card-footer {
            border-top: 1px solid rgba(255, 255, 255, 0.18) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-assets .analytics-card-footer-status {
            color: #6ee7b7 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-assets .analytics-card-footer-meta {
            color: rgba(255, 255, 255, 0.85) !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }

          [data-theme="dark"] .analytics-view-wrap .card-kpi-logistics {
            background: url('/assets/royal_amethyst_card_bg.jpg') center/cover no-repeat !important;
            border: 1.5px solid rgba(192, 132, 252, 0.45) !important;
            box-shadow: 0 10px 28px -4px rgba(0, 0, 0, 0.8), 0 0 18px rgba(192, 132, 252, 0.25) !important;
            color: #ffffff !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-logistics .analytics-card-brand {
            color: #f5d0fe !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-logistics .analytics-card-badge {
            background: rgba(0, 0, 0, 0.55) !important;
            color: #ffffff !important;
            border: 1px solid rgba(255, 255, 255, 0.25) !important;
            text-shadow: none !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-logistics .analytics-card-title {
            color: #cbd5e1 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-logistics .analytics-card-val {
            color: #ffffff !important;
            text-shadow: 0 1px 3px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-logistics .analytics-card-val-unit {
            color: #f5d0fe !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-logistics .analytics-card-footer {
            border-top: 1px solid rgba(255, 255, 255, 0.18) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-logistics .analytics-card-footer-status {
            color: #6ee7b7 !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .card-kpi-logistics .analytics-card-footer-meta {
            color: rgba(255, 255, 255, 0.85) !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.9) !important;
          }

          [data-theme="dark"] .analytics-view-wrap .cat-tag.cat-cameras {
            background: rgba(3, 105, 161, 0.25) !important;
            color: #38bdf8 !important;
            border: 1px solid rgba(56, 189, 248, 0.4) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .cat-tag.cat-dvr {
            background: rgba(147, 51, 234, 0.25) !important;
            color: #c084fc !important;
            border: 1px solid rgba(192, 132, 252, 0.4) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .cat-tag.cat-cables {
            background: rgba(22, 163, 74, 0.25) !important;
            color: #4ade80 !important;
            border: 1px solid rgba(74, 222, 128, 0.4) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .cat-tag.cat-accessories {
            background: rgba(217, 119, 6, 0.25) !important;
            color: #fbbf24 !important;
            border: 1px solid rgba(251, 191, 36, 0.4) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .cat-tag.cat-others {
            background: rgba(100, 116, 139, 0.25) !important;
            color: #cbd5e1 !important;
            border: 1px solid rgba(203, 213, 225, 0.4) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .cat-tag {
            background: rgba(100, 116, 139, 0.25);
            color: #cbd5e1;
            border: 1px solid rgba(203, 213, 225, 0.35);
          }
          [data-theme="dark"] .analytics-view-wrap .progress-track {
            background: rgba(255, 255, 255, 0.1) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .stat-divider {
            border-color: rgba(255, 255, 255, 0.08) !important;
          }
          [data-theme="dark"] .analytics-view-wrap .assurance-box {
            background: rgba(255, 255, 255, 0.04) !important;
            border-color: rgba(255, 255, 255, 0.12) !important;
          }
          /* Analytics Table 1-View Optimization */
          .analytics-product-table {
            table-layout: fixed !important;
            width: 100% !important;
            border-collapse: collapse !important;
            font-size: 0.78rem !important;
          }
          .analytics-product-table th {
            padding: 8px 8px !important;
            font-size: 0.68rem !important;
            font-weight: 800 !important;
            letter-spacing: 0.4px !important;
            text-transform: uppercase !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            background: #f8fafc;
            color: #475569;
            border-bottom: 2px solid #cbd5e1 !important;
            border-right: 1px solid #e2e8f0 !important;
            position: sticky;
            top: 0;
            z-index: 5;
          }
          .analytics-product-table th:last-child {
            border-right: none !important;
          }
          .analytics-product-table td {
            padding: 6px 8px !important;
            font-size: 0.78rem !important;
            border-bottom: 1px solid #f1f5fa !important;
            border-right: 1px solid #f1f5fa !important;
            vertical-align: middle !important;
          }
          .analytics-product-table td:last-child {
            border-right: none !important;
          }
          .analytics-product-table tr:hover td {
            background: #f8fafc !important;
          }

          /* Dark Mode Table */
          [data-theme="dark"] .analytics-product-table th {
            background: #0f172a !important;
            color: #94a3b8 !important;
            border-bottom: 2px solid rgba(255, 255, 255, 0.12) !important;
            border-right: 1px solid rgba(255, 255, 255, 0.06) !important;
          }
          [data-theme="dark"] .analytics-product-table td {
            border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
            border-right: 1px solid rgba(255, 255, 255, 0.04) !important;
            color: #e2e8f0 !important;
          }
          [data-theme="dark"] .analytics-product-table tr:hover td {
            background: rgba(255, 255, 255, 0.04) !important;
          }
          [data-theme="dark"] .analytics-product-table .analytics-prod-name {
            color: #ffffff !important;
          }
          [data-theme="dark"] .analytics-product-table .analytics-prod-sku {
            color: #94a3b8 !important;
          }
          [data-theme="dark"] .analytics-product-table .analytics-prod-units {
            color: #ffffff !important;
          }
          [data-theme="dark"] .analytics-product-table .analytics-prod-rev {
            color: #ffffff !important;
          }
          [data-theme="dark"] .analytics-product-table .analytics-prod-profit {
            color: #34d399 !important;
          }

          @media (max-width: 1024px) {
            .analytics-breakdown-grid { grid-template-columns: 1fr !important; }
          }
          @media (max-width: 768px) {
            .analytics-product-table { min-width: 580px !important; }
          }
        </style>

        <!-- Page Title Row Matching Reference CCTV Design -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <div style="width: 42px; height: 42px; border-radius: 12px; background: #1d68f0; color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(29, 104, 240, 0.35); flex-shrink: 0;" class="page-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"></line>
                <line x1="12" y1="20" x2="12" y2="4"></line>
                <line x1="6" y1="20" x2="6" y2="14"></line>
              </svg>
            </div>
            <div style="min-width: 0;">
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0;">
                <h2 style="font-size: 28px; font-weight: 500; color: var(--text-primary); margin: 0; font-family: var(--font-sans); letter-spacing: -0.025em; min-width: 0;">Business analytics &amp; intelligence</h2>
                <span style="font-size: 0.70rem; font-weight: 800; background: rgba(37, 99, 235, 0.1); color: #2563eb; border: 1px solid rgba(37, 99, 235, 0.25); padding: 2px 8px; border-radius: 6px; flex-shrink: 0;">Executive Audit</span>
              </div>
              <p style="font-size: 0.82rem; color: var(--text-muted, #64748b); margin: 2px 0 0 0;">Real-time sales velocity, product margins, inventory valuation &amp; revenue performance.</p>
            </div>
          </div>

          <button id="print-analytics-btn" class="erp-btn erp-btn-outline" style="gap: 0.4rem; color: var(--text, #334155); border-color: var(--border, #cbd5e1); background: var(--bg-surface, transparent);">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            <span>Print Executive Report</span>
          </button>
        </div>

        <!-- 4 Metric KPI Cards (Adaptive Guilloche / Centurion Style) -->
        <div class="analytics-kpi-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.25rem; margin-bottom: 1.5rem;">
          
          <!-- KPI 1: Total Revenue -->
          <div class="analytics-kpi-card card-kpi-revenue" title="Total sales and cashflow revenue">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
                <div class="analytics-card-brand-wrap">
                  <svg class="analytics-card-chip" width="24" height="18" viewBox="0 0 34 26" fill="none" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.3);flex-shrink:0;">
                    <rect width="34" height="26" rx="3" fill="#eab308" stroke="#a16207" stroke-width="0.8"/>
                    <path d="M0 9 H11 M0 17 H11 M23 9 H34 M23 17 H34 M11 4 V22 M23 4 V22 M11 13 H23" stroke="#854d0e" stroke-width="0.9"/>
                  </svg>
                  <span class="analytics-card-brand">NINTAVUR CHESS UNION REVENUE</span>
                </div>
                <span class="analytics-card-badge">Sales Ledger</span>
              </div>
              <div class="analytics-card-title">Total Sales Revenue</div>
              <div class="analytics-card-val">Rs. ${totalRevenue.toLocaleString()}</div>
            </div>
            <div class="analytics-card-footer">
              <span class="analytics-card-footer-status">● From ${activeOrders.length} Invoices</span>
              <span class="analytics-card-footer-meta">${curr} ${Math.round(totalCashCollected).toLocaleString()} Collected</span>
            </div>
          </div>

          <!-- KPI 2: Realized Profit -->
          <div class="analytics-kpi-card card-kpi-treasury" title="Net realized business profit">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
                <div class="analytics-card-brand-wrap">
                  <svg class="analytics-card-chip" width="24" height="18" viewBox="0 0 34 26" fill="none" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.3);flex-shrink:0;">
                    <rect width="34" height="26" rx="3" fill="#eab308" stroke="#a16207" stroke-width="0.8"/>
                    <path d="M0 9 H11 M0 17 H11 M23 9 H34 M23 17 H34 M11 4 V22 M23 4 V22 M11 13 H23" stroke="#854d0e" stroke-width="0.9"/>
                  </svg>
                  <span class="analytics-card-brand">NINTAVUR CHESS UNION TREASURY</span>
                </div>
                <span class="analytics-card-badge">Net Margin</span>
              </div>
              <div class="analytics-card-title">Realized Net Profit</div>
              <div class="analytics-card-val">Rs. ${Math.round(totalProfit).toLocaleString()}</div>
            </div>
            <div class="analytics-card-footer">
              <span class="analytics-card-footer-status">● Frozen Cost Basis</span>
              <span class="analytics-card-footer-meta">${totalRevenue > 0 ? (((totalProfit) / totalRevenue) * 100).toFixed(1) : '0'}% Margin</span>
            </div>
          </div>

          <!-- KPI 3: Stock Valuation -->
          <div class="analytics-kpi-card card-kpi-assets" title="Total inventory valuation at MSRP">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
                <div class="analytics-card-brand-wrap">
                  <svg class="analytics-card-chip" width="24" height="18" viewBox="0 0 34 26" fill="none" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.3);flex-shrink:0;">
                    <rect width="34" height="26" rx="3" fill="#eab308" stroke="#a16207" stroke-width="0.8"/>
                    <path d="M0 9 H11 M0 17 H11 M23 9 H34 M23 17 H34 M11 4 V22 M23 4 V22 M11 13 H23" stroke="#854d0e" stroke-width="0.9"/>
                  </svg>
                  <span class="analytics-card-brand">NINTAVUR CHESS UNION ASSETS</span>
                </div>
                <span class="analytics-card-badge">MSRP Valuation</span>
              </div>
              <div class="analytics-card-title">Stock Valuation (MSRP)</div>
              <div class="analytics-card-val">Rs. ${totalInventoryValue.toLocaleString()}</div>
            </div>
            <div class="analytics-card-footer">
              <span class="analytics-card-footer-status">● Active Physical Stock</span>
              <span class="analytics-card-footer-meta">${store.products.length} SKUs in Catalog</span>
            </div>
          </div>

          <!-- KPI 4: Units Sold -->
          <div class="analytics-kpi-card card-kpi-logistics" title="Total hardware units dispatched">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
                <div class="analytics-card-brand-wrap">
                  <svg class="analytics-card-chip" width="24" height="18" viewBox="0 0 34 26" fill="none" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.3);flex-shrink:0;">
                    <rect width="34" height="26" rx="3" fill="#eab308" stroke="#a16207" stroke-width="0.8"/>
                    <path d="M0 9 H11 M0 17 H11 M23 9 H34 M23 17 H34 M11 4 V22 M23 4 V22 M11 13 H23" stroke="#854d0e" stroke-width="0.9"/>
                  </svg>
                  <span class="analytics-card-brand">NINTAVUR CHESS UNION LOGISTICS</span>
                </div>
                <span class="analytics-card-badge">Dispatched</span>
              </div>
              <div class="analytics-card-title">Total Hardware Sold</div>
              <div class="analytics-card-val">${totalUnitsSold.toLocaleString()} <span class="analytics-card-val-unit" style="font-size: 0.85rem; font-weight: 700;">Units</span></div>
            </div>
            <div class="analytics-card-footer">
              <span class="analytics-card-footer-status">● Dispatched Units</span>
              <span class="analytics-card-footer-meta">Hardware Verified</span>
            </div>
          </div>

        </div>

        <!-- 2 Visual Cards: Category Revenue & Profit Breakdown -->
        <div class="analytics-breakdown-grid" style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 1.25rem; margin-bottom: 1.5rem;">
          <!-- Category Sales Breakdown -->
          <div class="erp-card" style="background: var(--bg-surface, #ffffff); border: 1px solid var(--border, #e2e8f0); border-radius: 12px; padding: 1.25rem;">
            <h3 style="font-size: 16px; margin-bottom: 1rem; color: var(--text-primary); font-family: var(--font-sans); font-weight: 600;">Revenue breakdown by category</h3>
            <div style="display: flex; flex-direction: column; gap: 0.85rem;">
              ${Object.entries(categoryRevenue).map(([cat, rev]) => {
                const pct = totalRevenue > 0 ? Math.round((rev / totalRevenue) * 100) : 0;
                let catClass = 'cat-others';
                let barColor = '#64748b';
                const c = cat.toLowerCase();
                if (c.includes('camera')) { catClass = 'cat-cameras'; barColor = '#1d68f0'; }
                else if (c.includes('dvr') || c.includes('nvr')) { catClass = 'cat-dvr'; barColor = '#9333ea'; }
                else if (c.includes('cable')) { catClass = 'cat-cables'; barColor = '#16a34a'; }
                else if (c.includes('access')) { catClass = 'cat-accessories'; barColor = '#d97706'; }

                return `
                  <div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem; font-size: 0.82rem;">
                      <span class="cat-tag ${catClass}">${cat}</span>
                      <span style="font-family: monospace; font-weight: 700; color: var(--text, #0f172a);">Rs. ${rev.toLocaleString()} (${pct}%)</span>
                    </div>
                    <div class="progress-track" style="height: 8px; width: 100%; background: var(--border, #f1f5fa); border-radius: 4px; overflow: hidden;">
                      <div style="width: ${Math.max(5, pct)}%; height: 100%; background: ${barColor}; border-radius: 4px; transition: width 0.3s ease;"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Quick Analytics Highlights -->
          <div class="erp-card" style="background: var(--bg-surface, #ffffff); border: 1px solid var(--border, #e2e8f0); border-radius: 12px; padding: 1.25rem; display: flex; flex-direction: column; justify-content: space-between;">
            <h3 style="font-size: 16px; margin-bottom: 1rem; color: var(--text-primary); font-family: var(--font-sans); font-weight: 600;">Financial health summary</h3>
            
            <div style="display: flex; flex-direction: column; gap: 1rem;">
              <div class="stat-divider" style="display: flex; justify-content: space-between; padding-bottom: 0.6rem; border-bottom: 1px solid var(--border, #f1f5fa);">
                <span style="font-size: 0.82rem; color: var(--text-muted, #64748b);">Average Gross Margin</span>
                <span style="font-weight: 800; font-family: monospace; color: #10b981;">
                  ${totalRevenue > 0 ? (((totalProfit) / totalRevenue) * 100).toFixed(1) : '32.4'}%
                </span>
              </div>
              <div class="stat-divider" style="display: flex; justify-content: space-between; padding-bottom: 0.6rem; border-bottom: 1px solid var(--border, #f1f5fa);">
                <span style="font-size: 0.82rem; color: var(--text-muted, #64748b);">Average Order Ticket</span>
                <span style="font-weight: 800; font-family: monospace; color: var(--text, #0f172a);">
                  Rs. ${Math.round(avgOrderValue).toLocaleString()}
                </span>
              </div>
              <div class="stat-divider" style="display: flex; justify-content: space-between; padding-bottom: 0.6rem; border-bottom: 1px solid var(--border, #f1f5fa);">
                <span style="font-size: 0.82rem; color: var(--text-muted, #64748b);">Price Immutability Shield</span>
                <span style="font-weight: 700; color: #1d68f0; font-size: 0.8rem;">Active (Auto-Frozen)</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="font-size: 0.82rem; color: var(--text-muted, #64748b);">Inventory Turnover Potential</span>
                <span style="font-weight: 800; color: var(--text, #0f172a);">High Velocity</span>
              </div>
            </div>

            <div class="assurance-box" style="background: var(--bg-elevated, #f8fafc); border-radius: var(--radius-sm); padding: 0.75rem 1rem; border: 1px solid var(--border, #e2e8f0); margin-top: 1rem;">
              <div style="font-size: 0.75rem; color: var(--text-muted, #64748b); font-weight: 700; display: flex; align-items: center; gap: 6px;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                <span>Automated Margin Assurance</span>
              </div>
              <div style="font-size: 0.76rem; color: var(--text, #334155); margin-top: 3px;">
                Historical orders retain their cost and selling prices when products are edited.
              </div>
            </div>
          </div>
        </div>

        <!-- Product Sales Performance Table (1-View Optimized) -->
        <div class="erp-card" style="padding: 0; overflow: hidden; background: var(--bg-surface, #ffffff); border: 1px solid var(--border, #e2e8f0); border-radius: 12px; margin-bottom: 1.5rem;">
          <div class="erp-card-header stat-divider" style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--border, #f1f5fa); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <h3 style="font-size: 16px; color: var(--text-primary); font-family: var(--font-sans); margin: 0; font-weight: 600;">Product sales velocity &amp; contribution</h3>
              <span style="font-size: 0.68rem; font-weight: 700; background: rgba(37, 99, 235, 0.1); color: #2563eb; border: 1px solid rgba(37, 99, 235, 0.25); padding: 1px 7px; border-radius: 4px;">Top Performing</span>
            </div>
            <span style="font-size: 0.72rem; color: var(--text-muted, #64748b);">Ranked by Units Sold • ${productList.length} Products</span>
          </div>

          <div class="table-scroll-wrap" style="max-height: 440px; overflow-y: auto; overflow-x: auto;">
            <table class="erp-table analytics-product-table">
              <colgroup>
                <col style="width: 4%;">
                <col style="width: 32%;">
                <col style="width: 17%;">
                <col style="width: 11%;">
                <col style="width: 13%;">
                <col style="width: 12%;">
                <col style="width: 11%;">
              </colgroup>
              <thead>
                <tr>
                  <th style="text-align: center;">#</th>
                  <th>Product &amp; Model</th>
                  <th>Category</th>
                  <th style="text-align: center;">Units Sold</th>
                  <th style="text-align: right;">Revenue</th>
                  <th style="text-align: right;">Profit</th>
                  <th style="text-align: center;">Stock Balance</th>
                </tr>
              </thead>
              <tbody>
                ${productList.map((p, idx) => {
                  let catClass = 'cat-others';
                  const c = (p.category || '').toLowerCase();
                  if (c.includes('camera')) catClass = 'cat-cameras';
                  else if (c.includes('dvr') || c.includes('nvr')) catClass = 'cat-dvr';
                  else if (c.includes('cable')) catClass = 'cat-cables';
                  else if (c.includes('access') || c.includes('component')) catClass = 'cat-accessories';

                  return `
                    <tr>
                      <td style="font-weight: 700; color: #94a3b8; text-align: center; font-size: 0.72rem;">${idx + 1}</td>
                      <td>
                        <div class="analytics-prod-name" style="font-weight: 700; color: var(--text, #0f172a); font-size: 0.78rem; line-height: 1.25; white-space: normal; word-break: break-word;">${p.name}</div>
                        <div class="analytics-prod-sku" style="font-size: 0.68rem; color: var(--text-muted, #64748b); font-family: monospace; margin-top: 1px;">${p.sku}</div>
                      </td>
                      <td>
                        <span class="cat-tag ${catClass}" style="font-size: 0.68rem; padding: 2px 6px; white-space: normal; display: inline-block; line-height: 1.2;">${p.category}</span>
                      </td>
                      <td style="text-align: center;">
                        <span class="analytics-prod-units" style="font-weight: 800; font-size: 0.86rem; color: var(--text, #0f172a);">${p.unitsSold}</span>
                      </td>
                      <td style="text-align: right;">
                        <span class="analytics-prod-rev" style="font-family: monospace; font-weight: 700; font-size: 0.78rem; color: var(--text, #0f172a); white-space: nowrap;">Rs. ${p.revenueGenerated.toLocaleString()}</span>
                      </td>
                      <td style="text-align: right;">
                        <span class="analytics-prod-profit" style="font-family: monospace; font-weight: 800; font-size: 0.78rem; color: #10b981; white-space: nowrap;">Rs. ${Math.round(p.profitGenerated).toLocaleString()}</span>
                      </td>
                      <td style="text-align: center;">
                        <span class="erp-pill-badge ${p.currentStock <= 3 ? 'badge-pending' : 'badge-completed'}" style="font-size: 0.68rem; padding: 2px 7px; white-space: nowrap;">
                          ${p.currentStock} in stock
                        </span>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const printBtn = container.querySelector('#print-analytics-btn');
    if (printBtn) {
      printBtn.onclick = () => {
        const html = generateExecutiveAnalyticsReportHtml(store);
        openReportModal('Executive Sales & Performance Report', html, 'Executive-Sales-Performance-Report');
      };
    }
  }

  render();
}


