// ==========================================================================
// NINTAVUR CHESS UNION — DEDICATED COACH PORTAL UI
// Executive Luxury View for Coaches (Gmail / Password Login & Admin Preview)
// ==========================================================================
import { escapeHtml, formatCurrency, formatDate, showToast } from '../utils/helpers.js';
import { Icon, renderBadge, renderEmptyState, renderStatCard } from '../utils/uiSystem.js';
import { getStudentMonthlyAttendanceData } from '../utils/academyMetrics.js';

function getCoachInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function renderCoachPortalView(container, store, switchTab = null) {
  const user = store.currentUser || {};
  const preview = store.viewAsPreview?.mode === 'coach' ? store.viewAsPreview : null;
  const coach = store.getMyCoachProfile ? store.getMyCoachProfile() : null;
  const currency = store.settings?.currency || 'LKR';
  const todayIso = new Date().toISOString().split('T')[0];

  const branches = Array.isArray(store.branches) ? store.branches : [];
  const allStudents = Array.isArray(store.customers) ? store.customers : [];
  const allSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
  const allCoachLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const allAttSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];

  const assignedBranch = coach
    ? branches.find(b => b.id === coach.branchId || (coach.branchName && b.name && b.name.toLowerCase().trim() === coach.branchName.toLowerCase().trim()))
    : null;

  const myBranchStudents = coach
    ? allStudents.filter(s =>
        (assignedBranch && (s.branchId === assignedBranch.id || s.branchName === assignedBranch.name)) ||
        (coach.branchId && s.branchId === coach.branchId) ||
        s.coachId === coach.id
      )
    : [];

  const mySchedules = coach
    ? allSchedules
        .filter(cs =>
          cs.coachId === coach.id ||
          (assignedBranch && (cs.branchId === assignedBranch.id || cs.branchName === assignedBranch.name)) ||
          (coach.branchId && cs.branchId === coach.branchId)
        )
        .sort((a, b) => `${a.date || ''} ${a.startTime || ''}`.localeCompare(`${b.date || ''} ${b.startTime || ''}`))
    : [];

  const upcomingSchedules = mySchedules.filter(cs => !cs.date || cs.date >= todayIso);
  const mySpecialSchedules = mySchedules.filter(cs => cs.isSpecialClass || cs.classType === 'special');

  // Include any students manually assigned to this coach's Special Classes
  const myStudentMap = new Map(myBranchStudents.map(s => [String(s.id), s]));
  mySpecialSchedules.forEach(sc => {
    (Array.isArray(sc.studentIds) ? sc.studentIds : []).forEach(sid => {
      if (!myStudentMap.has(String(sid))) {
        const stObj = allStudents.find(x => String(x.id) === String(sid));
        if (stObj) myStudentMap.set(String(stObj.id), stObj);
      }
    });
  });
  const myStudents = Array.from(myStudentMap.values());

  const myLogs = coach
    ? allCoachLogs
        .filter(l => l && l.coachId === coach.id)
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    : [];
  const presentLogs = myLogs.filter(l => l.status !== 'Absent');

  const feeSum = myStudents.reduce((a, s) => a + (s.feeStatus === 'Free' || s.feeStatus === 'Frozen' ? 0 : (Number(s.monthlyFee) || 0)), 0);
  const estPay = coach ? ((Number(coach.baseSalary) || 0) + Math.round(feeSum * ((Number(coach.commissionPct) || 0) / 100))) : 0;
  const floorNum = coach ? (Number(coach.towerFloor) >= 1 && Number(coach.towerFloor) <= 5 ? Number(coach.towerFloor) : 2) : 2;
  const yearVal = coach?.createdAt ? String(coach.createdAt).slice(0, 4) : String(new Date().getFullYear());
  const canTakeAttendance = !preview && (!store.hasPermission || store.hasPermission('branches_coaches'));

  container.innerHTML = `
    <style>
      .ncu-cp-root { padding: 18px 22px 48px; max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
      .ncu-cp-hero {
        position: relative; overflow: hidden; border-radius: 18px; padding: 24px;
        background: linear-gradient(135deg, #090e1a 0%, #111b33 55%, #0b1324 100%);
        border: 1.5px solid rgba(212, 175, 99, 0.45); color: #f8fafc;
        box-shadow: 0 22px 48px -14px rgba(2, 6, 23, 0.55);
        display: grid; grid-template-columns: minmax(0, 1fr) 190px; gap: 22px; align-items: center;
      }
      .ncu-cp-photo {
        width: 190px; height: 225px; border-radius: 14px; overflow: hidden;
        border: 1.5px solid rgba(212, 175, 99, 0.55); background: #0f172a;
        display: flex; align-items: center; justify-content: center;
      }
      .ncu-cp-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .ncu-cp-grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 18px; align-items: start; }
      @media (max-width: 820px) {
        .ncu-cp-root { padding: 10px 8px 72px; gap: 12px; }
        .ncu-cp-hero { grid-template-columns: 1fr; padding: 16px; }
        .ncu-cp-photo { width: 130px; height: 155px; margin: 0 auto; }
        .ncu-cp-grid { grid-template-columns: 1fr; }
      }
    </style>

    <div class="ncu-cp-root">
      ${preview ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:12px;background:linear-gradient(90deg,rgba(217,119,6,0.18),rgba(245,158,11,0.12));border:1px solid rgba(245,158,11,0.45);color:var(--ds-text);">
          <div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;">
            ${Icon('eye', { size: 16, color: '#f59e0b' })}
            <span>Admin Preview Mode — Viewing Coach Portal as <strong>${escapeHtml(coach?.name || preview.name || 'Coach')}</strong></span>
          </div>
          <button type="button" id="cp-exit-preview-btn" class="ds-btn ds-btn-primary ds-btn-sm">
            ${Icon('x', { size: 14 })}<span>Exit to Admin View</span>
          </button>
        </div>
      ` : ''}

      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <h1 style="margin:0;font-size:24px;font-weight:800;color:var(--ds-text);">${coach ? `Welcome, ${escapeHtml(coach.name)}` : 'Coach Portal'}</h1>
          <p class="ds-caption" style="margin:3px 0 0;">
            ${coach
              ? `${escapeHtml(coach.post || 'FIDE Coach')} • ${escapeHtml(assignedBranch?.name || coach.branchName || 'Nintavur Chess Union HQ')} • ${escapeHtml(coach.email || user.email || '')}`
              : `Signed in as ${escapeHtml(user.email || 'Coach')}`}
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${renderBadge({ text: `Coach Portal · Floor ${floorNum}`, variant: 'primary' })}
          ${!preview && user.authProvider === 'company' ? `
            <button type="button" id="cp-change-pwd-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('lock', { size: 14 })}<span>Change Password</span>
            </button>
          ` : ''}
        </div>
      </div>

      ${!coach ? `
        <div class="ds-card" style="padding:36px;text-align:center;">
          ${renderEmptyState({
            icon: 'chess-king',
            title: 'Coach Profile Not Linked Yet',
            description: `No coach record matches "${escapeHtml(user.email || 'this account')}". Ask an Admin to add this email to your Coach profile in Branches & Coaches.`
          })}
        </div>
      ` : `
        <!-- Signature Luxury Coach Hero Banner -->
        <section class="ncu-cp-hero" aria-label="Coach Profile Overview">
          <div style="display:flex;flex-direction:column;gap:14px;min-width:0;">
            <div>
              <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#e2c179;">Nintavur Chess Union · Coach &amp; Leadership Portal</div>
              <h2 style="margin:6px 0 0;font-size:28px;font-weight:900;color:#ffffff;text-transform:uppercase;line-height:1.1;">${escapeHtml(coach.name)}</h2>
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-top:8px;font-size:12.5px;font-weight:700;color:#cbd5e1;">
                <span>${escapeHtml((coach.post || 'FIDE Coach').toUpperCase())}</span>
                <span>• ${escapeHtml(yearVal)}</span>
                <span style="color:#fbbf24;">&#9733; ${Number(coach.fideRating) || 2000} ELO</span>
                <span style="padding:2px 9px;border-radius:999px;background:rgba(212,175,99,0.18);border:1px solid rgba(212,175,99,0.45);color:#f5d58b;">Tower Floor ${floorNum}</span>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;padding-top:12px;border-top:1px solid rgba(212,175,99,0.22);font-size:12px;">
              <div><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Branch Assignment</div><div style="font-weight:700;color:#fff;margin-top:2px;">${escapeHtml(assignedBranch?.name || coach.branchName || 'NCU HQ')}</div></div>
              <div><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Teaches / Curriculum</div><div style="font-weight:700;color:#fcd34d;margin-top:2px;">${escapeHtml(coach.specialization || 'Chess Coaching')}</div></div>
              <div><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">FIDE Title &amp; ID</div><div style="font-weight:700;color:#fff;margin-top:2px;">${escapeHtml(coach.fideTitle || 'FI')}${coach.fideId ? ` · #${escapeHtml(coach.fideId)}` : ''}</div></div>
              <div><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Sessions Taught</div><div style="font-weight:700;color:#7dd3fc;margin-top:2px;">${presentLogs.length} Present / ${myLogs.length} Logged</div></div>
            </div>
          </div>

          <div class="ncu-cp-photo">
            ${coach.photoUrl
              ? `<img src="${escapeHtml(coach.photoUrl)}" alt="${escapeHtml(coach.name)}" />`
              : `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:12px;">
                   <div style="width:68px;height:68px;border-radius:999px;background:rgba(212,175,99,0.2);border:1.5px solid rgba(212,175,99,0.55);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;color:#e2c179;">${escapeHtml(getCoachInitials(coach.name))}</div>
                   <span style="font-size:11px;color:#94a3b8;">FIDE Official</span>
                 </div>`
            }
          </div>
        </section>

        <!-- Coach Portal KPI Cards -->
        <div class="ds-kpi-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;">
          ${renderStatCard({
            label: 'Upcoming Classes',
            value: String(upcomingSchedules.length),
            delta: `${mySpecialSchedules.length} Special ${mySpecialSchedules.length === 1 ? 'Class' : 'Classes'}`,
            icon: 'calendar',
            accent: 'primary'
          })}
          ${renderStatCard({
            label: 'My Students',
            value: String(myStudents.length),
            delta: assignedBranch?.name || 'Academy Roster',
            icon: 'users',
            accent: 'success'
          })}
          ${renderStatCard({
            label: 'Sessions Taught',
            value: String(presentLogs.length),
            delta: `${myLogs.length} total attendance logs`,
            icon: 'calendar-check',
            accent: 'primary'
          })}
          ${renderStatCard({
            label: 'Estimated Compensation',
            value: formatCurrency(estPay, currency),
            delta: `${Number(coach.commissionPct) || 0}% commission included`,
            icon: 'wallet',
            accent: 'warning'
          })}
        </div>

        <div class="ncu-cp-grid">
          <div style="display:flex;flex-direction:column;gap:18px;">
            <!-- Scheduled & Special Classes -->
            <section class="ds-card" style="padding:18px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Scheduled &amp; Special Classes</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Your upcoming and assigned teaching timetable</p>
                </div>
                ${canTakeAttendance ? `
                  <button type="button" id="cp-open-att-btn" class="ds-btn ds-btn-primary ds-btn-sm">
                    ${Icon('calendar-check', { size: 14 })}<span>Take Attendance</span>
                  </button>
                ` : ''}
              </div>
              ${upcomingSchedules.length === 0 ? `
                <div style="padding:20px;border-radius:10px;background:var(--ds-surface-2);text-align:center;color:var(--ds-text-muted);font-size:13px;">
                  No upcoming dated classes scheduled yet.
                </div>
              ` : `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${upcomingSchedules.slice(0, 10).map(cs => {
                    const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
                    const stuCount = Array.isArray(cs.studentIds) ? cs.studentIds.length : myBranchStudents.length;
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 13px;border-radius:10px;background:var(--ds-surface-2);border:1px solid ${isSpec ? 'rgba(139,92,246,0.4)' : 'var(--ds-border)'};flex-wrap:wrap;">
                        <div>
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <strong style="font-size:13.5px;color:var(--ds-text);">${escapeHtml(cs.groupName || 'Chess Class')}</strong>
                            ${isSpec ? `<span style="font-size:10px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(139,92,246,0.14);color:#7c3aed;">Special Class</span>` : ''}
                            ${cs.date === todayIso ? renderBadge({ text: 'Today', variant: 'success' }) : ''}
                          </div>
                          <div class="ds-caption" style="margin-top:2px;">${escapeHtml(cs.branchName || assignedBranch?.name || '')} · ${stuCount} students</div>
                        </div>
                        <div style="display:flex;align-items:center;gap:10px;">
                          <div style="text-align:right;">
                            <div class="ds-num" style="font-weight:700;font-size:12.5px;">${cs.date ? formatDate(cs.date) : 'Recurring'}</div>
                            <div class="ds-num" style="font-size:11.5px;color:var(--ds-accent);font-weight:600;">${escapeHtml(cs.startTime || '')}${cs.endTime ? ` – ${escapeHtml(cs.endTime)}` : ''}</div>
                          </div>
                          ${canTakeAttendance ? `
                            <button type="button" class="cp-class-att-btn ds-btn ds-btn-secondary ds-btn-sm" data-branch-id="${escapeHtml(cs.branchId || assignedBranch?.id || '')}" data-date="${escapeHtml(cs.date || todayIso)}" data-class-id="${escapeHtml(cs.id)}">Open →</button>
                          ` : ''}
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </section>

            <!-- Teaching Log History -->
            <section class="ds-card" style="padding:18px;">
              <h3 style="margin:0 0 12px;font-size:16px;font-weight:800;color:var(--ds-text);">My Teaching Attendance &amp; Session Log</h3>
              ${myLogs.length === 0 ? `
                <div style="padding:18px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;">
                  No coach session logs recorded yet.
                </div>
              ` : `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${myLogs.slice(0, 12).map(log => `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);flex-wrap:wrap;">
                      <div>
                        <strong style="font-size:13px;color:var(--ds-text);">${escapeHtml(log.topic || log.curriculum || coach.specialization || 'Coaching Session')}</strong>
                        <div class="ds-caption">${log.date ? formatDate(log.date) : ''} · ${escapeHtml(log.timeFrom || '')}${log.timeTo ? ` – ${escapeHtml(log.timeTo)}` : ''} · ${escapeHtml(log.branchName || '')}</div>
                      </div>
                      ${renderBadge({ text: log.status || 'Present', variant: log.status === 'Absent' ? 'danger' : 'success' })}
                    </div>
                  `).join('')}
                </div>
              `}
            </section>
          </div>

          <!-- My Students Roster -->
          <section class="ds-card" style="padding:18px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
              <div>
                <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Students Under Coaching (${myStudents.length})</h3>
                <p class="ds-caption" style="margin:2px 0 0;">Live branch roster, ELO &amp; monthly attendance</p>
              </div>
              <input type="text" id="cp-stu-search" class="ds-input" placeholder="Search student..." style="height:32px;width:180px;font-size:12px;" />
            </div>
            ${myStudents.length === 0 ? `
              <div style="padding:20px;border-radius:10px;background:var(--ds-surface-2);text-align:center;color:var(--ds-text-muted);font-size:13px;">
                No students assigned yet.
              </div>
            ` : `
              <div id="cp-stu-list" style="display:flex;flex-direction:column;gap:8px;max-height:540px;overflow-y:auto;">
                ${myStudents.map(st => {
                  const att = getStudentMonthlyAttendanceData(st, allAttSessions, allSchedules, new Date(), branches);
                  const initials = getCoachInitials(st.name);
                  return `
                    <div class="cp-stu-row" data-search="${escapeHtml(String(st.name || '').toLowerCase())} ${escapeHtml(String(st.studentNo || '').toLowerCase())}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                        ${st.photoUrl
                          ? `<img src="${escapeHtml(st.photoUrl)}" alt="${escapeHtml(st.name)}" style="width:34px;height:34px;border-radius:9px;object-fit:cover;" />`
                          : `<div style="width:34px;height:34px;border-radius:9px;background:var(--ds-accent-soft);color:var(--ds-accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">${escapeHtml(initials)}</div>`
                        }
                        <div style="min-width:0;">
                          <div style="font-weight:700;font-size:13px;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(st.name)}</div>
                          <div class="ds-caption ds-num">${escapeHtml(st.studentNo || '')} · ELO ${Number(st.rating) || 1200} · ${att.pct}% att</div>
                        </div>
                      </div>
                      <span class="ds-badge ${st.feeStatus === 'Frozen' ? 'info' : st.feeStatus === 'Due' ? 'danger' : 'success'}" style="font-size:11px;">${escapeHtml(st.feeStatus || 'Paid')}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </section>
        </div>
      `}
    </div>
  `;

  container.querySelector('#cp-exit-preview-btn')?.addEventListener('click', () => {
    store.clearViewAsPreview?.();
    if (typeof window.__exitViewAsPreview === 'function') window.__exitViewAsPreview();
  });

  container.querySelector('#cp-open-att-btn')?.addEventListener('click', () => {
    const nav = switchTab || window.__navigateToTab;
    if (typeof nav === 'function') {
      nav('branches_coaches', { subTab: 'attendance', branchId: assignedBranch?.id || coach?.branchId || '' });
    }
  });

  container.querySelectorAll('.cp-class-att-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const nav = switchTab || window.__navigateToTab;
      if (typeof nav === 'function') {
        nav('branches_coaches', {
          subTab: 'attendance',
          branchId: btn.dataset.branchId || assignedBranch?.id || '',
          date: btn.dataset.date || todayIso,
          classId: btn.dataset.classId || 'ALL'
        });
      }
    });
  });

  container.querySelector('#cp-stu-search')?.addEventListener('input', (e) => {
    const q = String(e.target.value || '').trim().toLowerCase();
    container.querySelectorAll('.cp-stu-row').forEach(row => {
      row.style.display = (!q || (row.dataset.search || '').includes(q)) ? 'flex' : 'none';
    });
  });
}
