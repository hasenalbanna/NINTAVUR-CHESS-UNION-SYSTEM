// ==========================================================================
// NINTAVUR CHESS UNION — NCU FUNDS & COACH DONATION VAULT
// Coaches can contribute part of their earned salary to NCU Funds before the
// 10th of next month (Salary Day). Contributions are irrevocable, permanently
// deducted from payable salary, recorded on Coach Profiles, and surfaced in
// both the NCU Funds tab and the Coach Portal NCU Donation Footer Vault.
// ==========================================================================
import { escapeHtml, formatCurrency, formatSimpleDate, showToast } from '../utils/helpers.js';
import { Icon, renderEmptyState, renderPageHeader, bindSafeBackdropClose } from '../utils/uiSystem.js';
import { formatYmLabel } from '../utils/academyMetrics.js';
import { coachMatchesRecord } from '../utils/coachAnalyzer.js';
import { computeCoachWalletLedger, getNcuFundSalaryDeadlineInfo } from '../utils/coachPayrollEngine.js';

export function getNcuFundSummary(store, activeCoach = null) {
  const donations = (Array.isArray(store?.ncuFundDonations) ? store.ncuFundDonations : [])
    .filter(d => d && Number(d.amount) > 0)
    .sort((a, b) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')));
  const coaches = Array.isArray(store?.coaches) ? store.coaches.filter(c => c && c.name) : [];
  const branches = Array.isArray(store?.branches) ? store.branches : [];
  const logs = Array.isArray(store?.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const pays = Array.isArray(store?.coachPayments) ? store.coachPayments : [];

  const totalFundPool = donations.reduce((s, d) => s + (Math.max(0, Number(d.amount) || 0)), 0);
  const curYm = new Date().toISOString().slice(0, 7);
  const thisMonthTotal = donations
    .filter(d => String(d.salaryMonth || d.date || '').slice(0, 7) === curYm)
    .reduce((s, d) => s + (Math.max(0, Number(d.amount) || 0)), 0);

  const byCoachMap = new Map();
  coaches.forEach(c => {
    const cid = String(c.id);
    const mine = donations.filter(d => coachMatchesRecord(d, c));
    const donatedSum = mine.reduce((s, d) => s + (Math.max(0, Number(d.amount) || 0)), 0);
    byCoachMap.set(cid, {
      coach: c,
      donatedTotal: donatedSum,
      donationsCount: mine.length,
      latestDate: mine[0]?.date || mine[0]?.createdAt || '',
      donations: mine
    });
  });

  // Catch any donation whose coach record isn't in active coaches list
  donations.forEach(d => {
    const matched = coaches.find(c => coachMatchesRecord(d, c));
    if (matched) return;
    const key = String(d.coachId || d.coachName || 'other');
    if (!byCoachMap.has(key)) {
      byCoachMap.set(key, {
        coach: { id: key, name: d.coachName || 'Coach', post: d.coachPost || 'Coach', branchName: d.branchName || 'Academy' },
        donatedTotal: 0,
        donationsCount: 0,
        latestDate: d.date || d.createdAt || '',
        donations: []
      });
    }
    const row = byCoachMap.get(key);
    row.donatedTotal += Math.max(0, Number(d.amount) || 0);
    row.donationsCount += 1;
    row.donations.push(d);
  });

  let coachTotalDonated = 0;
  let coachAvailableBalance = 0;
  let coachDonations = [];
  if (activeCoach) {
    coachDonations = donations.filter(d => coachMatchesRecord(d, activeCoach));
    coachTotalDonated = coachDonations.reduce((s, d) => s + (Math.max(0, Number(d.amount) || 0)), 0);
    const wallet = computeCoachWalletLedger(activeCoach, branches, logs, pays, {}, donations, { deletedIds: store.settings?.deletedIds || null, classSchedules: Array.isArray(store.classSchedules) ? store.classSchedules : null });
    coachAvailableBalance = Number(wallet.balanceAllTimeLkr) || 0;
  }

  return {
    donations,
    totalFundPool,
    thisMonthTotal,
    contributorCount: Array.from(byCoachMap.values()).filter(x => x.donatedTotal > 0).length,
    byCoachMap,
    coachTotalDonated,
    coachAvailableBalance,
    coachDonations
  };
}

export function openNcuDonationModal({ store, coach, salaryMonth = '', onDonated } = {}) {
  if (!store || !coach) {
    showToast('Select a coach profile first to contribute to NCU Funds.', 'warning');
    return;
  }
  document.getElementById('ncu-fund-donate-modal')?.remove();

  const currency = store.settings?.currency || 'LKR';
  const curYm = new Date().toISOString().slice(0, 7);
  const prevDt = new Date();
  prevDt.setMonth(prevDt.getMonth() - 1);
  const prevYm = `${prevDt.getFullYear()}-${String(prevDt.getMonth() + 1).padStart(2, '0')}`;

  const candidateMonths = Array.from(new Set([curYm, prevYm, salaryMonth].filter(m => /^\d{4}-\d{2}$/.test(String(m || ''))))).sort((a, b) => b.localeCompare(a));
  const initialMonth = (salaryMonth && getNcuFundSalaryDeadlineInfo(salaryMonth).isOpen)
    ? salaryMonth
    : (candidateMonths.find(m => getNcuFundSalaryDeadlineInfo(m).isOpen) || curYm);

  const summary = getNcuFundSummary(store, coach);
  const deadlineInfo = getNcuFundSalaryDeadlineInfo(initialMonth);

  const backdrop = document.createElement('div');
  backdrop.id = 'ncu-fund-donate-modal';
  backdrop.className = 'NCU-modal-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:2650;background:rgba(15,23,42,0.75);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:16px;';

  backdrop.innerHTML = `
    <div class="ds-card" role="dialog" aria-modal="true" aria-label="NCU Funds Contribution" style="width:100%;max-width:520px;padding:22px;max-height:92vh;overflow-y:auto;display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
        <div>
          <h3 style="margin:0;font-size:18px;font-weight:800;color:var(--text-primary);">Contribute to NCU Funds</h3>
          <p class="ds-caption" style="margin:3px 0 0;">${escapeHtml(coach.name)} · Voluntary Coach Contribution</p>
        </div>
        <button type="button" id="ncuf-close-btn" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
      </div>

      <!-- Vault Snapshot -->
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;">
        <div style="padding:10px 12px;border-radius:12px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);">
          <div class="ds-caption" style="font-size:11px;">Total NCU Fund</div>
          <div class="ds-num" style="font-size:14.5px;font-weight:800;color:var(--info,#2456c9);margin-top:2px;">${escapeHtml(formatCurrency(summary.totalFundPool, currency))}</div>
        </div>
        <div style="padding:10px 12px;border-radius:12px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);">
          <div class="ds-caption" style="font-size:11px;">Your Donated</div>
          <div class="ds-num" style="font-size:14.5px;font-weight:800;color:var(--success,#137a48);margin-top:2px;">${escapeHtml(formatCurrency(summary.coachTotalDonated, currency))}</div>
        </div>
        <div style="padding:10px 12px;border-radius:12px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);">
          <div class="ds-caption" style="font-size:11px;">Available Salary</div>
          <div class="ds-num" style="font-size:14.5px;font-weight:800;color:var(--text-primary);margin-top:2px;">${escapeHtml(formatCurrency(summary.coachAvailableBalance, currency))}</div>
        </div>
      </div>

      <!-- Salary Day Deadline Notice -->
      <div id="ncuf-deadline-banner" style="padding:10px 12px;border-radius:12px;background:${deadlineInfo.isOpen ? 'rgba(19,122,72,0.1)' : 'rgba(192,43,34,0.1)'};border:1px solid ${deadlineInfo.isOpen ? 'rgba(19,122,72,0.3)' : 'rgba(192,43,34,0.35)'};font-size:12.5px;color:var(--text-primary);">
        <strong>Salary Day Cutoff:</strong> Contributions for <b>${escapeHtml(formatYmLabel(initialMonth))}</b> must be submitted before <b>${escapeHtml(deadlineInfo.deadlineLabel)}</b> (10th of next month).
        <span class="ds-num" style="font-weight:700;color:${deadlineInfo.isOpen ? 'var(--success,#137a48)' : 'var(--danger,#c02b22)'};">
          ${deadlineInfo.isOpen ? `· ${deadlineInfo.daysLeft} day(s) remaining` : '· Window Closed'}
        </span>
      </div>

      <form id="ncuf-form" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Salary Month *</label>
            <select id="ncuf-month" class="ds-select">
              ${candidateMonths.map(ym => {
                const inf = getNcuFundSalaryDeadlineInfo(ym);
                return `<option value="${escapeHtml(ym)}" ${ym === initialMonth ? 'selected' : ''}>${escapeHtml(formatYmLabel(ym))} ${inf.isOpen ? `(Before ${inf.deadlineLabel})` : '(Closed)'}</option>`;
              }).join('')}
            </select>
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Donation Amount (LKR) *</label>
            <input id="ncuf-amount" type="number" min="1" step="50" max="${Math.max(1, Math.floor(summary.coachAvailableBalance))}" class="ds-input ds-num" placeholder="e.g. 500" required />
          </div>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span class="ds-caption" style="font-weight:700;">Quick Amounts:</span>
          ${[250, 500, 1000, 2000].map(v => `
            <button type="button" class="ds-btn ds-btn-secondary ncuf-quick-btn" data-amt="${v}" style="min-height:28px;height:28px;padding:0 10px;font-size:12px;">Rs. ${v.toLocaleString()}</button>
          `).join('')}
        </div>

        <div>
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Contribution Purpose / Note</label>
          <input id="ncuf-note" type="text" class="ds-input" placeholder="e.g., Union Development Fund, Student Tournament Support..." />
        </div>

        <!-- Mandatory Non-Refundable Agreement -->
        <div style="padding:12px 14px;border-radius:12px;background:rgba(192,43,34,0.08);border:1.5px solid rgba(192,43,34,0.35);display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:12.5px;font-weight:800;color:var(--danger,#c02b22);display:flex;align-items:center;gap:6px;">
            ${Icon('alert-triangle', { size: 15 })}<span>Important Non-Refundable Fund Agreement</span>
          </div>
          <div style="font-size:12px;line-height:1.45;color:var(--text-primary);">
            Money donated to <strong>NCU Funds</strong> is permanently contributed to Nintavur Chess Union and deducted from your salary balance immediately. <strong>This fund cannot be refunded, returned, or claimed back later.</strong>
          </div>
          <label style="display:flex;align-items:flex-start;gap:8px;font-size:12.5px;font-weight:700;color:var(--text-primary);cursor:pointer;">
            <input id="ncuf-agree-cb" type="checkbox" style="margin-top:2px;width:16px;height:16px;" required />
            <span>I understand &amp; agree that this NCU Fund donation is final and cannot be given back.</span>
          </label>
        </div>

        <div id="ncuf-err" style="display:none;font-size:12px;color:var(--danger,#c02b22);font-weight:700;"></div>

        <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:4px;">
          <button type="button" id="ncuf-cancel-btn" class="ds-btn ds-btn-secondary">Cancel</button>
          <button type="submit" id="ncuf-submit-btn" class="ds-btn ds-btn-primary" ${summary.coachAvailableBalance <= 0 ? 'disabled title="No unpaid salary balance available to donate"' : ''}>
            ${Icon('heart', { size: 14 })}<span>Confirm Irrevocable Donation</span>
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(backdrop);

  const closeModal = () => {
    document.removeEventListener('keydown', onEsc);
    backdrop.remove();
  };
  const onEsc = (e) => { if (e.key === 'Escape') closeModal(); };
  document.addEventListener('keydown', onEsc);
  bindSafeBackdropClose(backdrop, closeModal);
  backdrop.querySelector('#ncuf-close-btn')?.addEventListener('click', closeModal);
  backdrop.querySelector('#ncuf-cancel-btn')?.addEventListener('click', closeModal);

  backdrop.querySelectorAll('.ncuf-quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = backdrop.querySelector('#ncuf-amount');
      if (inp) inp.value = btn.dataset.amt || '500';
    });
  });

  backdrop.querySelector('#ncuf-month')?.addEventListener('change', (e) => {
    const inf = getNcuFundSalaryDeadlineInfo(e.target.value);
    const ban = backdrop.querySelector('#ncuf-deadline-banner');
    if (ban) {
      ban.style.background = inf.isOpen ? 'rgba(19,122,72,0.1)' : 'rgba(192,43,34,0.1)';
      ban.style.borderColor = inf.isOpen ? 'rgba(19,122,72,0.3)' : 'rgba(192,43,34,0.35)';
      ban.innerHTML = `<strong>Salary Day Cutoff:</strong> Contributions for <b>${escapeHtml(formatYmLabel(inf.salaryMonth))}</b> must be submitted before <b>${escapeHtml(inf.deadlineLabel)}</b> (10th of next month). <span class="ds-num" style="font-weight:700;color:${inf.isOpen ? 'var(--success,#137a48)' : 'var(--danger,#c02b22)'};">${inf.isOpen ? `· ${inf.daysLeft} day(s) remaining` : '· Window Closed'}</span>`;
    }
  });

  backdrop.querySelector('#ncuf-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = backdrop.querySelector('#ncuf-err');
    const submitBtn = backdrop.querySelector('#ncuf-submit-btn');
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }

    const chosenMonth = backdrop.querySelector('#ncuf-month')?.value || initialMonth;
    const amt = Number(backdrop.querySelector('#ncuf-amount')?.value) || 0;
    const note = backdrop.querySelector('#ncuf-note')?.value?.trim() || '';
    const agreed = Boolean(backdrop.querySelector('#ncuf-agree-cb')?.checked);
    const inf = getNcuFundSalaryDeadlineInfo(chosenMonth);

    const fail = (msg) => {
      if (errEl) { errEl.textContent = msg; errEl.style.display = 'block'; }
    };

    if (!agreed) return fail('Please check the Non-Refundable Agreement checkbox before continuing.');
    if (!inf.isOpen) return fail(`Contribution window for ${formatYmLabel(chosenMonth)} closed on ${inf.deadlineLabel}.`);
    if (amt <= 0) return fail('Enter a valid amount greater than 0.');
    if (amt > summary.coachAvailableBalance + 0.01) {
      return fail(`Amount (Rs. ${amt.toLocaleString()}) exceeds your available salary balance (Rs. ${summary.coachAvailableBalance.toLocaleString()}).`);
    }

    try {
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Submitting...'; }
      await store.donateToNcuFund({
        coachId: coach.id,
        amount: amt,
        salaryMonth: chosenMonth,
        note,
        agreementAccepted: true
      });
      closeModal();
      showToast(`Thank you! Contributed Rs. ${amt.toLocaleString()} to NCU Funds (recorded permanently).`, 'success');
      if (typeof onDonated === 'function') onDonated();
    } catch (err) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `${Icon('heart', { size: 14 })}<span>Confirm Irrevocable Donation</span>`;
      }
      fail(err?.message || 'Could not record NCU Fund contribution.');
    }
  });
}

export function renderNcuDonationFooterVaultHtml({ store, coach } = {}) {
  if (!store || !coach) return '';
  const currency = store.settings?.currency || 'LKR';
  const summary = getNcuFundSummary(store, coach);
  const curYm = new Date().toISOString().slice(0, 7);
  const deadline = getNcuFundSalaryDeadlineInfo(curYm);

  return `
    <section id="ncu-donation-footer-vault" class="ds-card" style="margin-top:8px;padding:18px 20px;border:1.5px solid var(--border);background:var(--surface-raised,#f2f3f5);display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
        <div style="min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="ds-icon-chip primary" style="width:32px;height:32px;border-radius:10px;">${Icon('heart', { size: 16 })}</span>
            <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--text-primary);">NCU Donation Vault</h3>
            <span class="ds-badge ${deadline.isOpen ? 'success' : 'danger'}" style="font-size:11px;">
              Salary Day: 10th (${escapeHtml(deadline.deadlineLabel)} · ${deadline.isOpen ? `${deadline.daysLeft}d left` : 'Closed'})
            </span>
          </div>
          <p class="ds-caption" style="margin:4px 0 0;">Check the live NCU Fund Vault, track your personal contribution, or donate from your salary before the 10th of next month.</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <button type="button" id="ncu-vault-open-tab-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
            ${Icon('wallet', { size: 14 })}<span>Open NCU Funds</span>
          </button>
          <button type="button" id="ncu-vault-donate-btn" class="ds-btn ds-btn-primary ds-btn-sm">
            ${Icon('heart', { size: 14 })}<span>Donate to NCU Funds</span>
          </button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;">
        <div style="padding:12px 14px;border-radius:14px;background:var(--surface,#ffffff);border:1px solid var(--border);">
          <div class="ds-caption">Total Money at NCU Fund Vault</div>
          <div class="ds-num" style="font-size:20px;font-weight:800;color:var(--info,#2456c9);margin-top:3px;">${escapeHtml(formatCurrency(summary.totalFundPool, currency))}</div>
          <div class="ds-caption">${summary.contributorCount} contributing coach(es)</div>
        </div>
        <div style="padding:12px 14px;border-radius:14px;background:var(--surface,#ffffff);border:1px solid var(--border);">
          <div class="ds-caption">Your Contributed Money</div>
          <div class="ds-num" style="font-size:20px;font-weight:800;color:var(--success,#137a48);margin-top:3px;">${escapeHtml(formatCurrency(summary.coachTotalDonated, currency))}</div>
          <div class="ds-caption">${summary.coachDonations.length} recorded contribution(s)</div>
        </div>
        <div style="padding:12px 14px;border-radius:14px;background:var(--surface,#ffffff);border:1px solid var(--border);">
          <div class="ds-caption">Your Available Salary Balance</div>
          <div class="ds-num" style="font-size:20px;font-weight:800;color:var(--text-primary);margin-top:3px;">${escapeHtml(formatCurrency(summary.coachAvailableBalance, currency))}</div>
          <div class="ds-caption">Eligible to donate before ${escapeHtml(deadline.deadlineLabel)}</div>
        </div>
      </div>

      <div style="padding:10px 12px;border-radius:10px;background:rgba(192,43,34,0.07);border:1px solid rgba(192,43,34,0.28);font-size:12px;color:var(--text-primary);display:flex;align-items:center;gap:8px;">
        <span style="color:var(--danger,#c02b22);display:flex;flex-shrink:0;">${Icon('lock', { size: 14 })}</span>
        <span><strong>Non-Refundable Agreement:</strong> Funds donated to the NCU Donation Vault cannot be given back or claimed again from salary. All donations require your agreement confirmation.</span>
      </div>
    </section>
  `;
}

export function bindNcuDonationFooterVault(rootEl, { store, coach, switchTab, onDonated } = {}) {
  if (!rootEl || !store) return;
  rootEl.querySelector('#ncu-vault-donate-btn')?.addEventListener('click', () => {
    openNcuDonationModal({ store, coach, onDonated });
  });
  rootEl.querySelector('#ncu-vault-open-tab-btn')?.addEventListener('click', () => {
    if (typeof switchTab === 'function') switchTab('ncu_funds');
  });
}

export function renderNcuFundsView(container, store, switchTab) {
  if (!container || !store) return;
  const currency = store.settings?.currency || 'LKR';
  const coaches = (Array.isArray(store.coaches) ? store.coaches : []).filter(c => c && c.name);
  const userEmail = String(store.currentUser?.email || '').toLowerCase().trim();
  const isCoachSelf = Boolean(store.isCoach?.() || store.isBranchAdmin?.() || store.viewAsPreview?.mode === 'coach');
  const myCoach = coaches.find(c =>
    (store.viewAsPreview?.targetId && String(c.id) === String(store.viewAsPreview.targetId)) ||
    (store.currentUser?.coachId && String(c.id) === String(store.currentUser.coachId)) ||
    (userEmail && (String(c.email || '').toLowerCase().trim() === userEmail || (Array.isArray(c.accessEmails) && c.accessEmails.some(e => String(e || '').toLowerCase().trim() === userEmail))))
  ) || null;
  const isAdmin = Boolean(store.isSuperAdmin?.() || (!store.isBranchAdmin?.() && store.isAdmin?.()));

  const summary = getNcuFundSummary(store, myCoach);
  const curYm = new Date().toISOString().slice(0, 7);
  const deadline = getNcuFundSalaryDeadlineInfo(curYm);
  const contributorRows = Array.from(summary.byCoachMap.values())
    .sort((a, b) => b.donatedTotal - a.donatedTotal || String(a.coach.name || '').localeCompare(String(b.coach.name || '')));

  container.innerHTML = `
    <div class="ds-page" style="max-width:1280px;margin:0 auto;display:flex;flex-direction:column;gap:16px;padding-bottom:92px;">
      ${renderPageHeader({
        title: 'NCU Funds',
        description: 'Official Nintavur Chess Union coach fund vault. Coaches can contribute from earned salary before the 10th of next month (Salary Day). Contributions are final and non-refundable.',
        breadcrumbs: ['Finance & Payroll', 'NCU Funds'],
        actionsHtml: `
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${myCoach ? `
              <button type="button" id="ncuf-page-donate-btn" class="ds-btn ds-btn-primary ds-btn-sm">
                ${Icon('heart', { size: 15 })}<span>Donate to NCU Funds</span>
              </button>
            ` : (isAdmin && coaches.length > 0 ? `
              <button type="button" id="ncuf-admin-donate-btn" class="ds-btn ds-btn-primary ds-btn-sm">
                ${Icon('heart', { size: 15 })}<span>Record Coach Donation</span>
              </button>
            ` : '')}
          </div>
        `
      })}

      <!-- KPI Strip -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;">
        <div class="ds-card" style="padding:16px;">
          <div class="ds-caption">Total Money in NCU Funds Vault</div>
          <div class="ds-num" style="font-size:24px;font-weight:800;color:var(--info,#2456c9);margin-top:4px;">${escapeHtml(formatCurrency(summary.totalFundPool, currency))}</div>
          <div class="ds-caption" style="margin-top:2px;">Irrevocable Union Pool</div>
        </div>
        <div class="ds-card" style="padding:16px;">
          <div class="ds-caption">This Month (${escapeHtml(formatYmLabel(curYm))})</div>
          <div class="ds-num" style="font-size:24px;font-weight:800;color:var(--success,#137a48);margin-top:4px;">${escapeHtml(formatCurrency(summary.thisMonthTotal, currency))}</div>
          <div class="ds-caption" style="margin-top:2px;">Salary Day Cutoff: ${escapeHtml(deadline.deadlineLabel)}</div>
        </div>
        <div class="ds-card" style="padding:16px;">
          <div class="ds-caption">Contributing Coaches</div>
          <div class="ds-num" style="font-size:24px;font-weight:800;color:var(--text-primary);margin-top:4px;">${summary.contributorCount} / ${coaches.length}</div>
          <div class="ds-caption" style="margin-top:2px;">Recognized on Coach Profiles</div>
        </div>
        ${myCoach ? `
          <div class="ds-card" style="padding:16px;">
            <div class="ds-caption">Your Contribution / Available Salary</div>
            <div class="ds-num" style="font-size:20px;font-weight:800;color:var(--success,#137a48);margin-top:4px;">${escapeHtml(formatCurrency(summary.coachTotalDonated, currency))}</div>
            <div class="ds-caption ds-num" style="margin-top:2px;">Available Balance: <b>${escapeHtml(formatCurrency(summary.coachAvailableBalance, currency))}</b></div>
          </div>
        ` : ''}
      </div>

      <!-- Policy & Non-Refundable Agreement Banner -->
      <section class="ds-card" style="padding:14px 18px;border:1.5px solid rgba(192,43,34,0.32);background:rgba(192,43,34,0.05);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div style="display:flex;align-items:flex-start;gap:10px;flex:1;min-width:240px;">
          <span style="color:var(--danger,#c02b22);margin-top:2px;">${Icon('lock', { size: 17 })}</span>
          <div style="font-size:13px;line-height:1.45;color:var(--text-primary);">
            <strong>Salary Day Cutoff &amp; Non-Refundable Agreement:</strong> Salary Day is the <strong>10th of next month</strong> (${escapeHtml(deadline.deadlineLabel)} for ${escapeHtml(formatYmLabel(curYm))}). Coaches can donate before that date. Once contributed, the amount is permanently deducted from your salary and <strong>cannot be refunded or claimed back</strong>.
          </div>
        </div>
        ${isAdmin && !myCoach && coaches.length > 0 ? `
          <div style="display:flex;align-items:center;gap:8px;">
            <select id="ncuf-admin-coach-sel" class="ds-select" style="height:36px;font-size:12.5px;min-width:190px;">
              ${coaches.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
        ` : ''}
      </section>

      <!-- Coach Contributors Directory -->
      <section class="ds-card" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
        <div>
          <h2 style="margin:0;font-size:17px;font-weight:700;color:var(--text-primary);">Coach Contributions &amp; Recognition</h2>
          <p class="ds-caption" style="margin:2px 0 0;">Every coach who donates is credited here and on their Coach Profile badge.</p>
        </div>
        ${contributorRows.length === 0 ? `
          <div class="ds-caption" style="padding:18px;text-align:center;">No coaches registered yet.</div>
        ` : `
          <div class="ds-table-wrap" style="overflow-x:auto;">
            <table class="ds-table" style="width:100%;font-size:13px;">
              <thead>
                <tr>
                  <th>Coach</th>
                  <th>Branch</th>
                  <th>Contributions</th>
                  <th>Latest Date</th>
                  <th style="text-align:right;">Total Donated</th>
                </tr>
              </thead>
              <tbody>
                ${contributorRows.map(r => {
                  const c = r.coach;
                  const photo = c.photoUrl || c.photo || '';
                  const initials = String(c.name || 'C').trim().split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();
                  return `
                    <tr>
                      <td>
                        <div style="display:flex;align-items:center;gap:10px;">
                          ${photo
                            ? `<img src="${escapeHtml(photo)}" alt="${escapeHtml(c.name)}" style="width:36px;height:36px;border-radius:9999px;object-fit:cover;border:1px solid var(--border);" />`
                            : `<div style="width:36px;height:36px;border-radius:9999px;background:var(--action-bg);color:var(--action-text);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;">${escapeHtml(initials)}</div>`
                          }
                          <div>
                            <div style="font-weight:700;color:var(--text-primary);">${escapeHtml(c.name)}</div>
                            <div class="ds-caption">${escapeHtml(c.post || 'Coach')}</div>
                          </div>
                        </div>
                      </td>
                      <td>${escapeHtml(c.branchName || 'Academy')}</td>
                      <td class="ds-num">${r.donationsCount > 0 ? `<span class="ds-badge success">${r.donationsCount} Donation(s)</span>` : '<span class="ds-caption">—</span>'}</td>
                      <td class="ds-num">${r.latestDate ? escapeHtml(formatSimpleDate(String(r.latestDate).slice(0, 10))) : '—'}</td>
                      <td class="ds-num" style="text-align:right;font-weight:800;color:${r.donatedTotal > 0 ? 'var(--success,#137a48)' : 'var(--text-secondary)'};">
                        ${escapeHtml(formatCurrency(r.donatedTotal, currency))}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </section>

      <!-- Full NCU Funds Ledger -->
      <section class="ds-card" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
        <div>
          <h2 style="margin:0;font-size:17px;font-weight:700;color:var(--text-primary);">NCU Fund Donation History (${summary.donations.length})</h2>
          <p class="ds-caption" style="margin:2px 0 0;">Permanent, non-refundable audit log of all coach fund contributions.</p>
        </div>
        ${summary.donations.length === 0 ? renderEmptyState({
          icon: 'heart',
          title: 'No Donations Recorded Yet',
          description: 'Coaches can contribute part of their salary before the 10th of next month.'
        }) : `
          <div class="ds-table-wrap" style="overflow-x:auto;">
            <table class="ds-table" style="width:100%;font-size:13px;">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Coach</th>
                  <th>Salary Month</th>
                  <th>Purpose / Note</th>
                  <th>Agreement</th>
                  <th style="text-align:right;">Donated</th>
                </tr>
              </thead>
              <tbody>
                ${summary.donations.map(d => `
                  <tr>
                    <td class="ds-num">${escapeHtml(formatSimpleDate(String(d.date || d.createdAt || '').slice(0, 10)))}</td>
                    <td style="font-weight:700;">${escapeHtml(d.coachName || 'Coach')}</td>
                    <td class="ds-num">${escapeHtml(formatYmLabel(String(d.salaryMonth || '').slice(0, 7)))}</td>
                    <td>${escapeHtml(d.note || 'NCU Fund Contribution')}</td>
                    <td><span class="ds-badge success" style="font-size:10.5px;">✓ Accepted · Final</span></td>
                    <td class="ds-num" style="text-align:right;font-weight:800;color:var(--success,#137a48);">${escapeHtml(formatCurrency(d.amount, currency))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </section>
    </div>
  `;

  container.querySelector('#ncuf-page-donate-btn')?.addEventListener('click', () => {
    openNcuDonationModal({
      store,
      coach: myCoach,
      onDonated: () => renderNcuFundsView(container, store, switchTab)
    });
  });

  container.querySelector('#ncuf-admin-donate-btn')?.addEventListener('click', () => {
    const selId = container.querySelector('#ncuf-admin-coach-sel')?.value || coaches[0]?.id;
    const chosen = coaches.find(c => String(c.id) === String(selId)) || coaches[0];
    if (!chosen) return;
    openNcuDonationModal({
      store,
      coach: chosen,
      onDonated: () => renderNcuFundsView(container, store, switchTab)
    });
  });
}
