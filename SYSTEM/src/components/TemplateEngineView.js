// ==========================================================================
// NINTAVUR CHESS UNION — OFFICIAL ACADEMY REGISTERS & PRINT SHEETS
// Student Roster, Monthly Fee Due Sheet, Branch Attendance & A4 Receipt
// ==========================================================================

import { formatCurrency } from '../utils/helpers.js';
import { openInvoiceModal } from './InvoiceModal.js';
import { openReportModal } from '../utils/printHelper.js';

export function renderTemplateEngine(container, store) {
  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function render() {
    const brandName = (store.settings?.companyName || 'NINTAVUR CHESS UNION').toUpperCase();
    const students = store.customers || [];
    const branches = store.branches || [];
    const coaches = store.coaches || [];
    const dueStudents = students.filter(s => s.feeStatus === 'Due');
    const paidStudents = students.filter(s => s.feeStatus !== 'Due');
    const monthlyFeeTotal = students.reduce((sum, s) => sum + (Number(s.monthlyFee) || 4500), 0);
    const avgAttendance = students.length
      ? Math.round(students.reduce((sum, s) => sum + (Number(s.attendancePct) ?? 100), 0) / students.length)
      : 100;

    container.innerHTML = `
      <div class="market-analysis-view-wrapper" style="display:flex;flex-direction:column;gap:18px;">
        <!-- Academy Registers Header -->
        <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px;padding-bottom:12px;border-bottom:1px solid var(--ds-border);">
          <div>
            <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--ds-text-muted);margin-bottom:4px;">
              ${esc(brandName)} · OFFICIAL ACADEMY REGISTERS
            </div>
            <h2 style="font-size:1.35rem;font-weight:800;color:var(--ds-text);margin:0;letter-spacing:-0.02em;">Printable Academy Sheets &amp; Student Registers</h2>
            <p style="font-size:0.82rem;color:var(--ds-text-muted);margin:3px 0 0 0;">Student FIDE rosters, monthly fee &amp; due collection sheets, branch coaching attendance, and official A4 receipts.</p>
          </div>
          <div style="font-size:0.75rem;color:var(--ds-text-muted);font-weight:600;">
            Click any card to launch print spooler
          </div>
        </div>

        <!-- 4 Minimal Line-Bordered Action Cards -->
        <style>
          .pk-minimal-sheet-card {
            background: var(--ds-surface);
            border: 1px solid var(--ds-border);
            border-radius: 12px;
            padding: 18px 20px;
            cursor: pointer;
            transition: border-color 0.16s ease, transform 0.16s ease;
            user-select: none;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            min-height: 152px;
          }
          .pk-minimal-sheet-card:hover {
            border-color: var(--ds-accent);
            transform: translateY(-2px);
          }
          .pk-minimal-sheet-card:hover .pk-card-arrow {
            transform: translateX(3px);
            color: var(--ds-accent);
          }
          .pk-card-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
            margin-bottom: 12px;
          }
          .pk-card-brand {
            font-size: 10.5px;
            font-weight: 700;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: var(--ds-text-muted);
          }
          .pk-card-pill {
            font-size: 10.5px;
            font-weight: 700;
            padding: 2px 8px;
            border-radius: 99px;
            border: 1px solid var(--ds-border);
            background: var(--ds-surface-2);
            color: var(--ds-text);
            white-space: nowrap;
          }
          .pk-card-sub {
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--ds-text-muted);
          }
          .pk-card-val {
            font-size: 1.4rem;
            font-weight: 800;
            color: var(--ds-text);
            margin: 4px 0;
            font-variant-numeric: tabular-nums;
          }
          .pk-card-note {
            font-size: 12px;
            color: var(--ds-text-muted);
          }
          .pk-card-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 14px;
            padding-top: 10px;
            border-top: 1px solid var(--ds-border);
            font-size: 12.5px;
            font-weight: 700;
            color: var(--ds-text);
          }
          .pk-card-arrow {
            transition: transform 0.16s ease, color 0.16s ease;
            color: var(--ds-text-muted);
          }
          @media (max-width: 768px) {
            .pk-sheets-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
              gap: 8px !important;
            }
            .pk-minimal-sheet-card {
              padding: 11px 12px !important;
              min-height: 0 !important;
              min-width: 0 !important;
            }
            .pk-card-val { font-size: 1.05rem !important; }
            .pk-card-top { margin-bottom: 6px !important; flex-wrap: wrap; gap: 4px !important; }
            .pk-card-footer { margin-top: 8px !important; padding-top: 7px !important; font-size: 11px !important; }
            .pk-dir-table { min-width: 500px; }
          }
        </style>

        <div class="pk-sheets-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;">
          <!-- Card 1: Student Roster & FIDE Rating Register -->
          <div id="print-student-roster-btn" class="pk-minimal-sheet-card" title="Print official Academy Student Roster & FIDE Rating register">
            <div>
              <div class="pk-card-top">
                <span class="pk-card-brand">${esc(brandName)} · ROSTER</span>
                <span class="pk-card-pill">FIDE Directory</span>
              </div>
              <div class="pk-card-sub">Enrolled Students</div>
              <div class="pk-card-val">${students.length} Students</div>
              <div class="pk-card-note">Student IDs, FIDE Ratings &amp; Branches</div>
            </div>
            <div class="pk-card-footer">
              <span>Print Student Roster</span>
              <span class="pk-card-arrow">→</span>
            </div>
          </div>

          <!-- Card 2: Monthly Fee & Due Collection Register -->
          <div id="print-fee-register-btn" class="pk-minimal-sheet-card" title="Print Monthly Fee & Due Collection Register">
            <div>
              <div class="pk-card-top">
                <span class="pk-card-brand">${esc(brandName)} · FEES</span>
                <span class="pk-card-pill">${dueStudents.length} Due</span>
              </div>
              <div class="pk-card-sub">Monthly Fee Roll</div>
              <div class="pk-card-val">${formatCurrency(monthlyFeeTotal)}</div>
              <div class="pk-card-note">${paidStudents.length} Paid · ${dueStudents.length} Pending Dues</div>
            </div>
            <div class="pk-card-footer">
              <span>Print Fee Due Register</span>
              <span class="pk-card-arrow">→</span>
            </div>
          </div>

          <!-- Card 3: Branch & Coaching Attendance Summary -->
          <div id="print-branch-attendance-btn" class="pk-minimal-sheet-card" title="Print Branch Attendance & Coaching Summary">
            <div>
              <div class="pk-card-top">
                <span class="pk-card-brand">${esc(brandName)} · BRANCHES</span>
                <span class="pk-card-pill">${avgAttendance}% Avg Att</span>
              </div>
              <div class="pk-card-sub">Branches &amp; Coaches</div>
              <div class="pk-card-val">${branches.length} Branches</div>
              <div class="pk-card-note">${coaches.length} Active FIDE Coaches</div>
            </div>
            <div class="pk-card-footer">
              <span>Print Branch Register</span>
              <span class="pk-card-arrow">→</span>
            </div>
          </div>

          <!-- Card 4: Official Authentic A4 Fee Receipt -->
          <div id="test-print-invoice-btn" class="pk-minimal-sheet-card" title="Preview official Nintavur Chess Union authentic A4 fee receipt">
            <div>
              <div class="pk-card-top">
                <span class="pk-card-brand">${esc(brandName)} · RECEIPT</span>
                <span class="pk-card-pill">A4 Standard</span>
              </div>
              <div class="pk-card-sub">Official Fee Receipt</div>
              <div class="pk-card-val">Nintavur Chess Union A4</div>
              <div class="pk-card-note">Standard Flow · Bank &amp; Stamp</div>
            </div>
            <div class="pk-card-footer">
              <span>Preview Authentic Receipt</span>
              <span class="pk-card-arrow">→</span>
            </div>
          </div>
        </div>

        <!-- Academy Print Registers Directory Table -->
        <div class="card" style="padding:18px 20px;border-radius:12px;border:1px solid var(--ds-border);min-width:0;max-width:100%;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
            <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">Official Academy Print Registers Directory</h3>
            <span style="font-size:12px;color:var(--ds-text-muted);">${esc(brandName)}</span>
          </div>
          <div class="ds-table-wrap" style="overflow-x:auto;width:100%;max-width:100%;">
            <table class="ds-table pk-dir-table" style="font-size:13px;">
              <thead>
                <tr>
                  <th>Register Sheet</th>
                  <th>Category</th>
                  <th>Live Summary</th>
                  <th style="width:160px;">Action</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="font-weight:700;">Student Roster &amp; FIDE Rating Register</td>
                  <td>Students</td>
                  <td class="ds-num">${students.length} Enrolled Students</td>
                  <td><button type="button" class="ds-btn ds-btn-secondary ds-btn-sm pk-dir-print" data-target="print-student-roster-btn">Open Print</button></td>
                </tr>
                <tr>
                  <td style="font-weight:700;">Monthly Fee &amp; Due Collection Sheet</td>
                  <td>Monthly Fees</td>
                  <td class="ds-num">${paidStudents.length} Paid · ${dueStudents.length} Due (${formatCurrency(monthlyFeeTotal)})</td>
                  <td><button type="button" class="ds-btn ds-btn-secondary ds-btn-sm pk-dir-print" data-target="print-fee-register-btn">Open Print</button></td>
                </tr>
                <tr>
                  <td style="font-weight:700;">Branch &amp; Coaching Attendance Summary</td>
                  <td>Branches &amp; Coaches</td>
                  <td class="ds-num">${branches.length} Branches · ${coaches.length} Coaches · ${avgAttendance}% Att</td>
                  <td><button type="button" class="ds-btn ds-btn-secondary ds-btn-sm pk-dir-print" data-target="print-branch-attendance-btn">Open Print</button></td>
                </tr>
                <tr>
                  <td style="font-weight:700;">Official Authentic A4 Fee Receipt</td>
                  <td>Billing Standard</td>
                  <td>Standard A4 Flow · Bank &amp; Stamp</td>
                  <td><button type="button" class="ds-btn ds-btn-secondary ds-btn-sm pk-dir-print" data-target="test-print-invoice-btn">Preview A4</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Attach button listeners
    container.querySelectorAll('.pk-dir-print').forEach(btn => {
      btn.onclick = () => {
        const targetId = btn.getAttribute('data-target');
        if (targetId) container.querySelector(`#${targetId}`)?.click();
      };
    });

    const printRosterBtn = container.querySelector('#print-student-roster-btn');
    if (printRosterBtn) {
      printRosterBtn.onclick = () => {
        const rows = students.map((st, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td>${esc(st.studentNo || 'PKCA')}</td>
            <td><b>${esc(st.name)}</b></td>
            <td>${esc(st.fideId || 'Pending')}</td>
            <td>${Number(st.rating) || 1200}</td>
            <td>${esc(st.branchName || '-')}</td>
            <td>${esc(st.coachName || '-')}</td>
            <td>${st.attendancePct ?? 100}%</td>
          </tr>
        `).join('');
        const html = `
          <div style="font-family:Inter,Arial,sans-serif;padding:16px;">
            <h2 style="margin:0 0 4px;">${esc(brandName)} — STUDENT ROSTER &amp; FIDE REGISTER</h2>
            <p style="margin:0 0 14px;color:#475569;font-size:12px;">Generated: ${new Date().toLocaleString()} · Total Enrolled: ${students.length}</p>
            <table style="width:100%;border-collapse:collapse;font-size:12px;" border="1" cellpadding="6">
              <thead><tr style="background:#f1f5f9;"><th>#</th><th>Student No</th><th>Name</th><th>FIDE ID</th><th>ELO</th><th>Branch</th><th>Coach</th><th>Att %</th></tr></thead>
              <tbody>${rows || '<tr><td colspan="8" style="text-align:center;">No students enrolled.</td></tr>'}</tbody>
            </table>
          </div>
        `;
        openReportModal('Student Roster & FIDE Rating Register', html, 'Student-Roster-Register');
      };
    }

    const printFeeBtn = container.querySelector('#print-fee-register-btn');
    if (printFeeBtn) {
      printFeeBtn.onclick = () => {
        const rows = students.map((st, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td>${esc(st.studentNo || 'PKCA')}</td>
            <td><b>${esc(st.name)}</b></td>
            <td>${esc(st.branchName || '-')}</td>
            <td>${formatCurrency(Number(st.monthlyFee) || 4500)}</td>
            <td style="font-weight:700;color:${st.feeStatus === 'Due' ? '#dc2626' : '#059669'};">${esc(st.feeStatus === 'Free' ? 'NCU CHILDS' : (st.feeStatus || 'Paid'))}</td>
            <td>${st.lastFeePaidDate ? esc(String(st.lastFeePaidDate).slice(0, 10)) : '-'}</td>
            <td>${formatCurrency((st.totalFeePaid || 0) + (st.totalSpent || 0))}</td>
          </tr>
        `).join('');
        const html = `
          <div style="font-family:Inter,Arial,sans-serif;padding:16px;">
            <h2 style="margin:0 0 4px;">${esc(brandName)} — MONTHLY FEE &amp; DUE COLLECTION REGISTER</h2>
            <p style="margin:0 0 14px;color:#475569;font-size:12px;">Generated: ${new Date().toLocaleString()} · Paid: ${paidStudents.length} · Due: ${dueStudents.length}</p>
            <table style="width:100%;border-collapse:collapse;font-size:12px;" border="1" cellpadding="6">
              <thead><tr style="background:#f1f5f9;"><th>#</th><th>Student No</th><th>Student Name</th><th>Branch</th><th>Monthly Fee</th><th>Status</th><th>Last Paid</th><th>Total Paid</th></tr></thead>
              <tbody>${rows || '<tr><td colspan="8" style="text-align:center;">No students enrolled.</td></tr>'}</tbody>
            </table>
          </div>
        `;
        openReportModal('Monthly Fee & Due Collection Sheet', html, 'Monthly-Fee-Due-Register');
      };
    }

    const printBranchBtn = container.querySelector('#print-branch-attendance-btn');
    if (printBranchBtn) {
      printBranchBtn.onclick = () => {
        const rows = branches.map((b, idx) => {
          const bStus = students.filter(s => s.branchId === b.id || s.branchName === b.name);
          const avg = bStus.length ? Math.round(bStus.reduce((a, s) => a + (Number(s.attendancePct) || 0), 0) / bStus.length) : 100;
          return `
            <tr>
              <td>${idx + 1}</td>
              <td><b>${esc(b.name)}</b></td>
              <td>${esc(b.headCoachName || '-')}</td>
              <td>${esc(b.schedule || '-')}</td>
              <td>${bStus.length} / ${b.capacity || 32}</td>
              <td>${avg}%</td>
            </tr>
          `;
        }).join('');
        const html = `
          <div style="font-family:Inter,Arial,sans-serif;padding:16px;">
            <h2 style="margin:0 0 4px;">${esc(brandName)} — BRANCH &amp; COACHING ATTENDANCE SUMMARY</h2>
            <p style="margin:0 0 14px;color:#475569;font-size:12px;">Generated: ${new Date().toLocaleString()} · ${branches.length} Branches · ${coaches.length} Coaches</p>
            <table style="width:100%;border-collapse:collapse;font-size:12px;" border="1" cellpadding="6">
              <thead><tr style="background:#f1f5f9;"><th>#</th><th>Branch Name</th><th>Head Coach</th><th>Schedule</th><th>Students</th><th>Avg Attendance</th></tr></thead>
              <tbody>${rows || '<tr><td colspan="6" style="text-align:center;">No branches configured.</td></tr>'}</tbody>
            </table>
          </div>
        `;
        openReportModal('Branch & Coaching Attendance Summary', html, 'Branch-Attendance-Summary');
      };
    }

    const testPrintBtn = container.querySelector('#test-print-invoice-btn');
    if (testPrintBtn) {
      testPrintBtn.onclick = () => {
        const sampleOrder = store.orders[0] || {
          id: 'test-1',
          invoiceNumber: store.getNextInvoiceNumber ? store.getNextInvoiceNumber() : `NCU-INV-${new Date().getFullYear()}-00001`,
          date: new Date().toISOString(),
          customer: {
            name: 'Aarav Wijesinghe (Parent: Mr. Wijesinghe)',
            phone: '0771234567',
            email: 'student@nintavurchess.lk',
            address: '42 Reid Avenue, Colombo 07',
            item: 'Monthly Chess Coaching & Equipment',
            model: 'Nintavur Chess Union',
            serialNo: 'NCU-STU-0001'
          },
          items: [
            { productId: 'p1', name: 'Monthly Grandmaster Squad Coaching Fee', sku: 'NCU-FEE-01', unitPrice: 8500, discountPrice: 0, quantity: 1, subtotal: 8500 },
            { productId: 'p2', name: 'Staunton Weighted Tournament Chess Set & Board', sku: 'NCU-SET-02', unitPrice: 6500, discountPrice: 500, quantity: 1, subtotal: 6000 },
            { productId: 'p3', name: 'DGT Digital Chess Clock (FIDE Approved)', sku: 'NCU-CLK-03', unitPrice: 14500, discountPrice: 0, quantity: 1, subtotal: 14500 }
          ],
          subtotal: 29500,
          totalDiscount: 500,
          serviceCharges: 0,
          grandTotal: 29000,
          advancePayment: 15000,
          balancePayment: 14000,
          paymentMethod: 'Bank Transfer',
          paymentStatus: 'Partial / Balance Due',
          cashier: 'Nintavur Chess Admin'
        };

        openInvoiceModal(sampleOrder, store);
      };
    }
  }

  render();
}
