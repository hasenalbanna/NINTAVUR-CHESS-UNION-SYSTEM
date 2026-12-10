// ==========================================================================
// TECH TRIBE SOLUTIONS - AI ERP ASSISTANT ENGINE (EXECUTIVE BRIEFING & VOICE)
// ==========================================================================
import { formatCurrency } from './helpers.js';

/**
 * Extracts and humanizes the active Admin's display name
 */
export function getAdminDisplayName(store) {
  if (!store) return 'Admin';

  const user = store.currentUser;
  if (user && user.name && typeof user.name === 'string' && user.name.trim()) {
    const raw = user.name.trim();
    if (/tech tribe admin/i.test(raw)) {
      if (user.email && !user.email.startsWith('admin@')) {
        const emailPrefix = user.email.split('@')[0];
        return emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
      }
      return 'Admin';
    }
    return raw;
  }

  if (store.settings?.adminName && store.settings.adminName.trim()) {
    return store.settings.adminName.trim();
  }

  if (store.settings?.bankAccountName && store.settings.bankAccountName.trim()) {
    const parts = store.settings.bankAccountName.trim().split(/\s+/);
    return parts[parts.length - 1]; // e.g. "LIYANAGE"
  }

  return 'Admin';
}

/**
 * Generates an end-to-end Executive Health Briefing with:
 * - Direct personalized greeting to the Admin
 * - Real-time Business Health Status diagnosis
 * - Low stock inventory alerts & reorders
 * - Outstanding customer receivables / pending payments
 * - High-impact actionable business improvement strategies
 * - A clean, natural speech script for voice narration
 */
export function generateExecutiveBriefing(store) {
  const adminName = getAdminDisplayName(store);
  const curr = store.settings?.currencySymbol || 'LKR';

  const products = Array.isArray(store.products) ? store.products : [];
  const orders = Array.isArray(store.orders) ? store.orders : [];
  const customers = Array.isArray(store.customers) ? store.customers : [];
  const quotations = Array.isArray(store.quotations) ? store.quotations : [];

  // 1. Inventory & Stock Valuation Metrics
  const lowStockThreshold = 5;
  const lowStockItems = products.filter(p => (p.stock || 0) <= (p.minStockAlert || lowStockThreshold));
  const outOfStockItems = products.filter(p => (p.stock || 0) <= 0);
  const totalStockUnits = products.reduce((acc, p) => acc + (p.stock || 0), 0);
  const totalValuation = products.reduce((acc, p) => acc + ((p.sellingPrice || 0) * (p.stock || 0)), 0);

  // 2. Sales, Revenue & Receivables (Pending Payments)
  const totalOrdersCount = orders.length;
  const grossRevenue = orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
  const collectedPayments = orders.reduce((sum, o) => sum + (o.paidAmount || 0), 0);
  const pendingCustomerDues = Math.max(0, grossRevenue - collectedPayments);

  // Customers with outstanding dues
  const owingCustomers = customers
    .filter(c => (c.dueBalance || 0) > 0)
    .sort((a, b) => (b.dueBalance || 0) - (a.dueBalance || 0));

  // 3. Quotation Pipeline
  const pendingQuotes = quotations.filter(q => q.status === 'Issued' || q.status === 'Draft' || !q.status);
  const pendingQuotesValue = pendingQuotes.reduce((sum, q) => sum + (q.grandTotal || 0), 0);

  // 4. Business Health Status Determination
  let healthScore = 94;
  let healthBadge = 'Excellent Health';
  let healthBadgeText = 'Excellent Health';
  let healthColor = '#10b981';
  let healthSummary = 'Cash liquidity is strong, inventory is active, and sales margins remain steady.';
  let healthSpoken = 'excellent';

  if (lowStockItems.length >= 8 || (pendingCustomerDues > 150000 && pendingCustomerDues > grossRevenue * 0.4)) {
    healthScore = 68;
    healthBadge = 'Attention Needed';
    healthBadgeText = 'Attention Needed';
    healthColor = '#f59e0b';
    healthSummary = 'Elevated customer dues and critical inventory shortages require swift managerial intervention.';
    healthSpoken = 'requiring immediate attention on customer dues and stock replenishment';
  } else if (lowStockItems.length > 2 || pendingCustomerDues > 25000) {
    healthScore = 82;
    healthBadge = 'Stable with Growth Opportunities';
    healthBadgeText = 'Stable Operations';
    healthColor = '#3b82f6';
    healthSummary = 'Solid order volume with prime opportunities in receivables collection and proactive restocking.';
    healthSpoken = 'stable with great opportunities to boost liquidity and restock key items';
  }

  // 5. Strategic Recommendations Builder
  const strategies = [];

  // Strategy A: Receivables / Cash Flow Strategy
  if (pendingCustomerDues > 0) {
    const topDebtor = owingCustomers[0];
    const debtorNote = topDebtor 
      ? ` Highest pending account: <strong>${topDebtor.name}</strong> (${curr} ${formatCurrency(topDebtor.dueBalance)}).`
      : '';
    strategies.push({
      icon: '',
      accentColor: '#3b82f6',
      badge: 'CASH FLOW ACCELERATION',
      title: 'Accelerate Cash Flow & Overdue Recovery',
      desc: `You have <strong>${curr} ${formatCurrency(pendingCustomerDues)}</strong> in uncollected customer receivables across ${owingCustomers.length || 'multiple'} client accounts.${debtorNote} Dispatch automated WhatsApp ledger statements directly from the Customers tab with Bank of Ceylon details. Offering a prompt 2% settlement allowance on immediate transfers can rapidly unlock over 60% of tied-up liquidity.`,
      actionLabel: 'Open Customers CRM →',
      actionTab: 'customers'
    });
  } else {
    strategies.push({
      icon: '',
      accentColor: '#10b981',
      badge: 'LIQUIDITY EXCELLENCE',
      title: 'Maintain Zero-Credit Working Capital',
      desc: `Outstanding customer receivables are currently at <strong>${curr} 0.00</strong>. Continue enforcing counter-payment and advance deposit policies for CCTV and IT projects to keep operational liquidity friction-free.`,
      actionLabel: 'View POS Counter →',
      actionTab: 'shop_sales'
    });
  }

  // Strategy B: Inventory Protection & Anti-Stockout Strategy
  if (lowStockItems.length > 0) {
    const sampleItems = lowStockItems.slice(0, 3).map(p => `<code>${p.name}</code> (${p.stock} left)`).join(', ');
    strategies.push({
      icon: '',
      accentColor: '#f59e0b',
      badge: 'SUPPLY CHAIN REORDER',
      title: 'Restock Critical CCTV & IT Fast-Movers',
      desc: `<strong>${lowStockItems.length} products</strong> are at or below reorder threshold (including ${sampleItems}). Utilize the "Add Purchase" view to record inward supplier consignments before stockouts occur. In the CCTV sector, shelf availability directly drives walk-in counter sales.`,
      actionLabel: 'Add Inward Purchase →',
      actionTab: 'add_purchase'
    });
  } else {
    strategies.push({
      icon: '',
      accentColor: '#10b981',
      badge: 'INVENTORY EFFICIENCY',
      title: 'Inventory Availability & Turnover Optimization',
      desc: `All <strong>${products.length} catalog items</strong> are above reorder thresholds. Total stock valuation stands at <strong>${curr} ${formatCurrency(totalValuation)}</strong>. Conduct quarterly inventory turnover audits to identify slow-moving components and reallocate working capital into high-margin 4G/WiFi security cameras.`,
      actionLabel: 'View Inventory Table →',
      actionTab: 'products'
    });
  }

  // Strategy C: Quotation Pipeline Conversion Strategy
  if (pendingQuotes.length > 0) {
    strategies.push({
      icon: '',
      accentColor: '#8b5cf6',
      badge: 'PIPELINE CONVERSION',
      title: 'Close Pending Proposal Pipeline',
      desc: `You have <strong>${pendingQuotes.length} active quotation(s)</strong> awaiting customer confirmation, valued at <strong>${curr} ${formatCurrency(pendingQuotesValue)}</strong>. Follow up via WhatsApp with a 1-click invoice conversion offer, bundling free installation testing or a 1-year extended service warranty to convert proposals into guaranteed sales.`,
      actionLabel: 'Review Quotations →',
      actionTab: 'quotations'
    });
  } else {
    strategies.push({
      icon: '',
      accentColor: '#8b5cf6',
      badge: 'COMMERCIAL BIDDING',
      title: 'Scale High-Margin Commercial CCTV Bidding',
      desc: `Use the "Quotations & Estimates" module to generate professional proposals for commercial premises, educational centers, and residential developments in Matara, Malabe, and Minuwangoda.`,
      actionLabel: 'Create Quotation →',
      actionTab: 'quotations'
    });
  }

  // Strategy D: Value-Add Margin Expansion
  strategies.push({
    icon: '',
    accentColor: '#06b6d4',
    badge: 'MARGIN EXPANSION',
    title: 'High-Margin Annual Maintenance Contracts (AMC)',
    desc: `In addition to hardware sales, offer 1-year Annual Maintenance Contracts (AMC) and premium lightning/surge protection packages. Service contracts deliver <strong>65%+ pure profit margins</strong> with zero warehouse inventory liability.`,
    actionLabel: 'Configure Policies →',
    actionTab: 'settings'
  });

  // 6. Build Spoken Audio Script (Natural voice without formatting)
  const lowStockSpoken = lowStockItems.length > 0
    ? `You have ${lowStockItems.length} items at low stock levels that need restocking.`
    : `All items are currently at healthy stock levels.`;

  const pendingDuesSpoken = pendingCustomerDues > 0
    ? `Outstanding customer receivables stand at ${curr} ${formatCurrency(pendingCustomerDues)} across ${owingCustomers.length} accounts.`
    : `You have zero pending customer receivables, maintaining excellent cash flow.`;

  const speechText = `Hello ${adminName}! I am Tech Tribe AI, your executive business assistant. Welcome to your command center. Overall, your business health status is ${healthSpoken}, with a health score of ${healthScore} out of 100. Total inventory valuation is ${curr} ${formatCurrency(totalValuation)} across ${products.length} products. ${lowStockSpoken} ${pendingDuesSpoken} To improve business performance today, I recommend following up on overdue customer receivables, replenishing critical CCTV inventory, and closing your open quotations. Let me know what you would like to work on!`;

  return {
    adminName,
    healthScore,
    healthBadge,
    healthBadgeText,
    healthColor,
    healthSummary,
    metrics: {
      totalProducts: products.length,
      totalStockUnits,
      totalValuation,
      lowStockCount: lowStockItems.length,
      outOfStockCount: outOfStockItems.length,
      grossRevenue,
      collectedPayments,
      pendingCustomerDues,
      owingCustomersCount: owingCustomers.length,
      pendingQuotesCount: pendingQuotes.length,
      pendingQuotesValue
    },
    strategies,
    speechText
  };
}

/**
 * Renders the Executive Briefing as an interactive, highly visual executive dashboard card
 */
export function renderExecutiveBriefingHtml(briefing, curr = 'LKR') {
  const { adminName, healthScore, healthBadgeText, healthColor, healthSummary, metrics, strategies } = briefing;

  return `
    <div class="ai-executive-briefing-wrap" style="display: flex; flex-direction: column; gap: 1rem; width: 100%; box-sizing: border-box; overflow-x: hidden;">
      
      <!-- 1. HERO EXECUTIVE GREETING CARD -->
      <div class="ai-hero-card" style="background: linear-gradient(135deg, #090e1a 0%, #172033 55%, #1d4ed8 100%); border-radius: 16px; padding: 1.4rem 1.6rem; color: #ffffff; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.2); position: relative; overflow: hidden; box-sizing: border-box;">
        <div style="position: absolute; right: -20px; top: -20px; width: 160px; height: 160px; border-radius: 50%; background: radial-gradient(circle, rgba(59,130,246,0.2) 0%, transparent 70%); pointer-events: none;"></div>
        
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; position: relative; z-index: 1;">
          <div style="flex: 1; min-width: 240px;">
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; flex-wrap: wrap;">
              <span style="background: rgba(255,255,255,0.14); backdrop-filter: blur(8px); border: 1px solid rgba(255,255,255,0.2); padding: 3px 10px; border-radius: 20px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase;">
                EXECUTIVE INTELLIGENCE
              </span>
              <span style="display: inline-flex; align-items: center; gap: 5px; font-size: 0.74rem; color: rgba(255,255,255,0.8);">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #22c55e; display: inline-block; box-shadow: 0 0 8px #22c55e;"></span>
                Live ERP Feed Active
              </span>
            </div>
            
            <h2 style="font-size: 1.4rem; font-weight: 800; margin: 0 0 0.35rem 0; color: #ffffff; letter-spacing: -0.01em;">
              Hello ${adminName}, Welcome to Command Center
            </h2>
            <p style="margin: 0; font-size: 0.88rem; color: rgba(255,255,255,0.85); line-height: 1.5; max-width: 600px;">
              ${healthSummary}
            </p>
          </div>

          <!-- Circular Health Diagnosis Badge -->
          <div style="background: rgba(255,255,255,0.08); backdrop-filter: blur(14px); border: 1px solid rgba(255,255,255,0.18); border-radius: 14px; padding: 0.85rem 1.25rem; text-align: center; min-width: 140px; box-sizing: border-box;">
            <div style="font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(255,255,255,0.7); font-weight: 800;">
              Operational Health
            </div>
            <div style="font-size: 1.75rem; font-weight: 900; margin: 2px 0; color: ${healthColor}; display: flex; align-items: baseline; justify-content: center; gap: 2px;">
              ${healthScore}<span style="font-size: 0.95rem; font-weight: 600; opacity: 0.75;">/100</span>
            </div>
            <div style="font-size: 0.74rem; font-weight: 700; color: #ffffff;">
              ${healthBadgeText}
            </div>
          </div>
        </div>
      </div>

      <!-- 2. FOUR INTERACTIVE KPI METRIC CARDS -->
      <div class="ai-kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.85rem; width: 100%; box-sizing: border-box;">
        
        <!-- Stock Valuation -->
        <div class="ai-stat-card" style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem 1.15rem; box-shadow: 0 2px 6px rgba(0,0,0,0.02); border-left: 4px solid #3b82f6; box-sizing: border-box;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.03em;">Stock Valuation</span>
            <span style="font-size: 1.1rem;"></span>
          </div>
          <div style="font-size: 1.28rem; font-weight: 800; color: #0f172a;">
            ${curr} ${formatCurrency(metrics.totalValuation)}
          </div>
          <div style="font-size: 0.75rem; color: #64748b; margin-top: 3px;">
            ${metrics.totalStockUnits} units in stock • ${metrics.totalProducts} catalog items
          </div>
        </div>

        <!-- Low Stock Alert -->
        <div class="ai-stat-card" style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem 1.15rem; box-shadow: 0 2px 6px rgba(0,0,0,0.02); border-left: 4px solid ${metrics.lowStockCount > 0 ? '#ef4444' : '#10b981'}; box-sizing: border-box;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.03em;">Low Stock Alert</span>
            <span style="font-size: 1.1rem;"></span>
          </div>
          <div style="font-size: 1.28rem; font-weight: 800; color: ${metrics.lowStockCount > 0 ? '#dc2626' : '#16a34a'};">
            ${metrics.lowStockCount > 0 ? `${metrics.lowStockCount} Products Low` : 'All Stocks Healthy'}
          </div>
          <div style="font-size: 0.75rem; color: #64748b; margin-top: 3px;">
            ${metrics.outOfStockCount} items completely out of stock
          </div>
        </div>

        <!-- Gross Revenue -->
        <div class="ai-stat-card" style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem 1.15rem; box-shadow: 0 2px 6px rgba(0,0,0,0.02); border-left: 4px solid #10b981; box-sizing: border-box;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.03em;">Invoiced Revenue</span>
            <span style="font-size: 1.1rem;"></span>
          </div>
          <div style="font-size: 1.28rem; font-weight: 800; color: #0f172a;">
            ${curr} ${formatCurrency(metrics.grossRevenue)}
          </div>
          <div style="font-size: 0.75rem; color: #64748b; margin-top: 3px;">
            ${metrics.grossRevenue > 0 ? `${formatCurrency(metrics.collectedPayments)} collected` : 'Ready for POS sales'}
          </div>
        </div>

        <!-- Pending Receivables (Customer Dues) -->
        <div class="ai-stat-card" style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem 1.15rem; box-shadow: 0 2px 6px rgba(0,0,0,0.02); border-left: 4px solid #f59e0b; box-sizing: border-box;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.03em;">Pending Receivables</span>
            <span style="font-size: 1.1rem;"></span>
          </div>
          <div style="font-size: 1.28rem; font-weight: 800; color: ${metrics.pendingCustomerDues > 0 ? '#d97706' : '#0f172a'};">
            ${curr} ${formatCurrency(metrics.pendingCustomerDues)}
          </div>
          <div style="font-size: 0.75rem; color: #64748b; margin-top: 3px;">
            Across ${metrics.owingCustomersCount} customer accounts
          </div>
        </div>

      </div>

      <!-- 3. STRATEGIC IMPROVEMENT ROADMAP -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem 1.4rem; box-shadow: 0 2px 8px rgba(0,0,0,0.03); box-sizing: border-box;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.65rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="font-size: 1.2rem;"></span>
            <h3 style="font-size: 1.05rem; font-weight: 800; color: #0f172a; margin: 0;">
              High-Impact Business Improvement Strategies
            </h3>
          </div>
          <span style="font-size: 0.74rem; font-weight: 700; color: #2563eb; background: #eff6ff; padding: 3px 10px; border-radius: 12px; border: 1px solid #dbeafe;">
            Action Roadmap
          </span>
        </div>

        <div class="ai-strategy-list" style="display: flex; flex-direction: column; gap: 0.85rem;">
          ${strategies.map((st, i) => `
            <div class="ai-strategy-card" style="border: 1px solid #e2e8f0; border-radius: 10px; padding: 1rem 1.15rem; background: #fbfcfe; transition: all 0.2s ease; box-sizing: border-box;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 0.4rem;">
                <div style="display: flex; align-items: center; gap: 0.65rem;">
                  <div style="width: 32px; height: 32px; border-radius: 8px; background: ${st.accentColor}18; color: ${st.accentColor}; display: flex; align-items: center; justify-content: center; font-size: 1.05rem; font-weight: 700;">
                    ${st.icon}
                  </div>
                  <div>
                    <span style="font-size: 0.68rem; font-weight: 800; color: ${st.accentColor}; letter-spacing: 0.06em; text-transform: uppercase;">
                      ${st.badge}
                    </span>
                    <h4 style="font-size: 0.95rem; font-weight: 800; color: #0f172a; margin: 1px 0 0 0;">
                      ${i + 1}. ${st.title}
                    </h4>
                  </div>
                </div>

                ${st.actionTab ? `
                  <button class="ai-action-jump-btn" data-tab="${st.actionTab}" style="background: #ffffff; border: 1px solid #cbd5e1; color: #1e293b; padding: 5px 12px; border-radius: 6px; font-size: 0.76rem; font-weight: 700; cursor: pointer; transition: all 0.15s ease; box-shadow: 0 1px 2px rgba(0,0,0,0.05); display: inline-flex; align-items: center; gap: 4px;">
                    <span>${st.actionLabel}</span>
                  </button>
                ` : ''}
              </div>

              <div style="font-size: 0.86rem; color: #334155; line-height: 1.55; margin-left: 40px;">
                ${st.desc}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 4. INTERACTIVE ASSISTANT PROMPT FOOTER -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 0.85rem 1.15rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.65rem; box-sizing: border-box;">
        <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.84rem; color: #475569;">
          <span></span>
          <span>I am ready to help you analyze records, track stocks, or follow up with customers.</span>
        </div>
        <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
          <button class="ai-chip-btn" data-query="Which items are low in stock and need restocking?" style="font-size: 0.74rem; padding: 4px 10px;">View Low Stock</button>
          <button class="ai-chip-btn" data-query="Which customers have pending payments and overdue dues?" style="font-size: 0.74rem; padding: 4px 10px;">View Customer Dues</button>
        </div>
      </div>

    </div>
  `;
}

/**
 * Main query processor handling conversational, analytical, and strategic ERP queries
 */
export function processAiQuery(userQuery, store) {
  const query = userQuery.toLowerCase().trim();
  const curr = store.settings?.currencySymbol || 'LKR';
  const adminName = getAdminDisplayName(store);

  // 0. Greeting / Who Are You / Hello
  if (query === 'hi' || query === 'hello' || query === 'hey' || query.includes('who are you') || query.includes('introduce')) {
    const briefing = generateExecutiveBriefing(store);
    return renderExecutiveBriefingHtml(briefing, curr);
  }

  // 1. Business Health & Strategy Queries
  if (query.includes('health') || query.includes('strategy') || query.includes('improve') || query.includes('growth') || query.includes('recommend') || query.includes('advice')) {
    const briefing = generateExecutiveBriefing(store);
    return renderExecutiveBriefingHtml(briefing, curr);
  }

  // 2. Low Stock & Inventory Health Queries
  if (query.includes('stock') || query.includes('inventory') || query.includes('item') || query.includes('reorder')) {
    const lowStockItems = store.products.filter(p => (p.stock || 0) <= (p.minStockAlert || 5));
    const totalItems = store.products.reduce((acc, p) => acc + (p.stock || 0), 0);
    const totalValuation = store.products.reduce((acc, p) => acc + ((p.sellingPrice || 0) * (p.stock || 0)), 0);

    if (query.includes('low') || query.includes('alert') || query.includes('empty') || query.includes('out') || query.includes('shortage')) {
      if (lowStockItems.length === 0) {
        return `**Inventory Health Excellent!**\n\nAll items currently have healthy stock levels. There are no items at or below reorder threshold. Total inventory count is **${totalItems} units** across **${store.products.length} distinct products**.`;
      }
      let report = `**Low Stock Alert (${lowStockItems.length} Products Need Restocking)**:\n\n`;
      lowStockItems.forEach((p, idx) => {
        report += `${idx + 1}. **${p.name}** (${p.code || 'SKU-N/A'})\n   - Current Stock: **${p.stock} units** (Min Alert: ${p.minStockAlert || 5})\n   - Supplier: ${p.supplier || 'N/A'}\n   - Price: ${curr} ${formatCurrency(p.sellingPrice)}\n\n`;
      });
      report += `*Strategy: Open "Add Purchase" view to record inward stock shipments and maintain continuous counter availability.*`;
      return report;
    }

    if (query.includes('value') || query.includes('worth') || query.includes('total') || query.includes('valuation')) {
      return `**Inventory Stock Valuation Summary**:\n\n` +
        `- **Total Registered Products**: ${store.products.length} catalog items\n` +
        `- **Total Physical Units in Stock**: ${totalItems} units\n` +
        `- **Estimated Stock Valuation**: **${curr} ${formatCurrency(totalValuation)}**\n\n` +
        `You can generate and print the official Stock Valuation PDF report from the **Dashboard** or **Reports** view.`;
    }

    // Default stock summary
    let summary = `**Inventory Overview**:\n\n` +
      `- Total Product Titles: **${store.products.length}**\n` +
      `- Total Stock Quantity: **${totalItems} units**\n` +
      `- Total Inventory Selling Value: **${curr} ${formatCurrency(totalValuation)}**\n` +
      `- Low Stock Items: **${lowStockItems.length}**\n\n`;
    if (store.products.length > 0) {
      summary += `**Recent Catalog Products**:\n`;
      store.products.slice(0, 4).forEach(p => {
        summary += `- **${p.name}** | Stock: ${p.stock} pcs | Price: ${curr} ${formatCurrency(p.sellingPrice)}\n`;
      });
    } else {
      summary += `*No products added yet. Click on "Add Purchase" or "Inventory" to add catalog items.*`;
    }
    return summary;
  }

  // 3. Sales, Invoices & Revenue Queries
  if (query.includes('sale') || query.includes('revenue') || query.includes('invoice') || query.includes('earning') || query.includes('pos') || query.includes('income')) {
    const totalOrders = store.orders.length;
    const totalRevenue = store.orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
    const totalPaid = store.orders.reduce((sum, o) => sum + (o.paidAmount || 0), 0);
    const totalDue = Math.max(0, totalRevenue - totalPaid);

    let report = `**Sales & Revenue Overview**:\n\n` +
      `- **Total Invoices / POS Sales**: ${totalOrders}\n` +
      `- **Gross Sales Revenue**: **${curr} ${formatCurrency(totalRevenue)}**\n` +
      `- **Collected Payments**: ${curr} ${formatCurrency(totalPaid)}\n` +
      `- **Outstanding Customer Dues**: **${curr} ${formatCurrency(totalDue)}**\n\n`;

    if (totalOrders > 0) {
      report += `**Latest Invoices**:\n`;
      store.orders.slice(0, 3).forEach(o => {
        report += `- **${o.invoiceNo || o.id}** (${o.customerName || 'Walk-in Customer'}) - Total: ${curr} ${formatCurrency(o.grandTotal)} [${o.status || 'Paid'}]\n`;
      });
    } else {
      report += `*No invoices issued yet. Use "Shop POS & Billing" or "Quotations" to create sales.*`;
    }
    return report;
  }

  // 4. Customer, Credit & Pending Payments Queries
  if (query.includes('customer') || query.includes('client') || query.includes('crm') || query.includes('due') || query.includes('credit') || query.includes('pending') || query.includes('debt') || query.includes('owe')) {
    const totalCustomers = store.customers.length;
    const owingCustomers = store.customers
      .filter(c => (c.dueBalance || 0) > 0)
      .sort((a, b) => (b.dueBalance || 0) - (a.dueBalance || 0));

    const totalDue = owingCustomers.reduce((sum, c) => sum + (c.dueBalance || 0), 0);

    let report = `**Customer Receivables & Outstanding Dues**:\n\n` +
      `- **Total Registered Customers**: ${totalCustomers} profiles\n` +
      `- **Customers with Pending Dues**: **${owingCustomers.length} accounts**\n` +
      `- **Total Outstanding Receivables**: **${curr} ${formatCurrency(totalDue)}**\n\n`;

    if (owingCustomers.length > 0) {
      report += `**Top Pending Accounts (Priority for Follow-up)**:\n`;
      owingCustomers.slice(0, 5).forEach((c, i) => {
        report += `${i + 1}. **${c.name}**\n   - Outstanding Balance: **${curr} ${formatCurrency(c.dueBalance)}**\n   - Phone: ${c.phone || 'N/A'}\n   - Total Lifetime Purchases: ${curr} ${formatCurrency(c.totalSpent || 0)}\n\n`;
      });
      report += `*Strategy: Open the "Customers" tab and use the 1-click WhatsApp button to send an instant invoice breakdown with bank details.*`;
    } else {
      report += `*All customer accounts are fully settled. No overdue balances recorded.*`;
    }
    return report;
  }

  // 5. Quotations & Proposals
  if (query.includes('quotation') || query.includes('estimate') || query.includes('proposal')) {
    const totalQuotes = store.quotations.length;
    const accepted = store.quotations.filter(q => q.status === 'Accepted' || q.status === 'Converted').length;
    const pending = store.quotations.filter(q => q.status === 'Issued' || q.status === 'Draft').length;
    const pendingValue = store.quotations
      .filter(q => q.status === 'Issued' || q.status === 'Draft')
      .reduce((sum, q) => sum + (q.grandTotal || 0), 0);

    return `**Quotations & Estimates Status**:\n\n` +
      `- **Total Estimates Created**: ${totalQuotes}\n` +
      `- **Accepted / Converted Quotes**: ${accepted}\n` +
      `- **Pending / Active Proposals**: **${pending}** (Valued at **${curr} ${formatCurrency(pendingValue)}**)\n\n` +
      `*Tip: Approved estimates can be converted into active sales invoices with a single click in the "Quotations & Estimates" tab!*`;
  }

  // 6. Category & Warranty Terms Queries
  if (query.includes('category') || query.includes('warranty') || query.includes('template') || query.includes('cctv') || query.includes('laptop')) {
    let report = `**Product Categories & Standard Warranty Policies**:\n\n`;
    store.categories.forEach(cat => {
      report += `**${cat.name}** (Code Prefix: \`${cat.codePrefix}\`)\n` +
        `   - Default Warranty: ${cat.warrantyTerms || 'Standard Company Warranty'}\n` +
        `   - Subcategories: ${cat.subcategories ? cat.subcategories.join(', ') : 'General'}\n\n`;
    });
    report += `You can manage categories or adjust invoice design templates under **Settings -> Category Manager**.`;
    return report;
  }

  // 7. Help / Navigation Guide
  if (query.includes('help') || query.includes('how') || query.includes('guide') || query.includes('what') || query.includes('feature')) {
    return `**Tech Tribe Solutions AI Assistant Navigation Guide**:\n\n` +
      `Hello ${adminName}, here are the core operations I can assist you with:\n` +
      `1. **Executive Health Briefing**: Real-time business diagnosis, low-stock warnings, and revenue health score.\n` +
      `2. **Business Improvement Strategies**: Tailored strategies to accelerate cash collection, restock items, and grow margins.\n` +
      `3. **Shop POS & Billing**: Quick counter cashier sales, barcode search, multi-payment options, instant receipt print.\n` +
      `4. **Quotations & Estimates**: CCTV project estimation, proposal generation, and 1-click invoice conversion.\n` +
      `5. **Add Purchase**: Inward inventory arrivals, unit cost averaging, and supplier accounts.\n` +
      `6. **Customers CRM**: Contact ledgers, pending payments, and WhatsApp balance notices.\n\n` +
      `What would you like me to analyze for you right now?`;
  }

  // Default Smart Conversational Response
  const briefing = generateExecutiveBriefing(store);
  return `**Tech Tribe ERP Assistant**: I analyzed your query "${userQuery}".\n\n` +
    `Here is a quick snapshot for **${adminName}**:\n` +
    `- **Business Health**: ${briefing.healthBadge} (${briefing.healthScore}/100)\n` +
    `- **Active Products**: ${store.products.length} catalog items (${briefing.metrics.lowStockCount} low stock)\n` +
    `- **Gross Sales Revenue**: ${curr} ${formatCurrency(briefing.metrics.grossRevenue)}\n` +
    `- **Pending Receivables**: ${curr} ${formatCurrency(briefing.metrics.pendingCustomerDues)}\n` +
    `- **Active Quotations**: ${briefing.metrics.pendingQuotesCount} open proposals\n\n` +
    `Try asking me:\n` +
    `• *"What are the business strategies needed to improve?"*\n` +
    `• *"Show me all low stock items that need reordering"*\n` +
    `• *"Who owes pending payments?"*\n` +
    `• *"Give me an updated executive health briefing"*`;
}
