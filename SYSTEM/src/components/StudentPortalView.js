// ==========================================================================
// NINTAVUR CHESS UNION — DEDICATED STUDENT PORTAL (READ-ONLY)
// Shows ONLY the signed-in student's profile, class times, monthly held-class
// attendance & joined-onward monthly fees (including Frozen Ice months)
// ==========================================================================
import { escapeHtml, formatCurrency, formatDate, showToast } from '../utils/helpers.js';
import { getBeltBadgeFromRating } from '../utils/chessAcademyEngine.js';
import { Icon, renderBadge, renderEmptyState, renderStatCard } from '../utils/uiSystem.js';
import {
  getStudentFeeMonthEntries,
  getStudentMonthlyAttendanceData,
  formatYmLabel
} from '../utils/academyMetrics.js';
import { openPortalEditProfileModal, openNameChangeRequestModal } from '../utils/profileSelfService.js';

function getStudentInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function renderStudentPortalView(container, store) {
  const user = store.currentUser || {};
  const preview = store.viewAsPreview?.mode === 'student' ? store.viewAsPreview : null;
  const student = store.getMyStudentProfile ? store.getMyStudentProfile() : null;
  const currency = store.settings?.currency || 'LKR';

  const todayIso = new Date().toISOString().split('T')[0];
  const allSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
  const allAttSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const coaches = Array.isArray(store.coaches) ? store.coaches : [];
  const studentBranch = student
    ? branches.find(b => b.id === student.branchId || b.name === student.branchName)
    : null;
  const branchCoachList = student
    ? coaches.filter(c =>
        (studentBranch?.headCoachId && c.id === studentBranch.headCoachId) ||
        (studentBranch?.id && c.branchId === studentBranch.id) ||
        (student.branchId && c.branchId === student.branchId) ||
        (student.branchName && c.branchName && c.branchName.trim().toLowerCase() === String(student.branchName).trim().toLowerCase())
      )
    : [];
  const resolvedCoachesText = branchCoachList.length > 0
    ? branchCoachList.map(c => (c.fideTitle && c.fideTitle !== 'None / Executive Official' ? `${c.fideTitle.split(' ')[0]} ${c.name}` : c.name)).join(', ')
    : (student?.coachName && student.coachName !== 'FM Kavindu Perera' ? student.coachName : '');

  const mySchedules = student
    ? allSchedules
        .filter(cs => {
          const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
          if (isSpec) {
            return Array.isArray(cs.studentIds) && cs.studentIds.some(id => String(id) === String(student.id));
          }
          if (Array.isArray(cs.studentIds) && cs.studentIds.length > 0) {
            return cs.studentIds.some(id => String(id) === String(student.id));
          }
          return (
            (student.branchId && String(cs.branchId || '') === String(student.branchId)) ||
            (student.branchName && String(cs.branchName || '').toLowerCase().trim() === String(student.branchName).toLowerCase().trim())
          );
        })
        .sort((a, b) => `${a.date || ''} ${a.startTime || ''}`.localeCompare(`${b.date || ''} ${b.startTime || ''}`))
    : [];

  const upcomingSchedules = mySchedules.filter(cs => !cs.date || cs.date >= todayIso);
  const pastSchedules = mySchedules.filter(cs => cs.date && cs.date < todayIso).reverse().slice(0, 6);

  const myOrders = student
    ? (store.orders || []).filter(o =>
        String(o.customerId || '') === String(student.id) ||
        String(o.studentId || '') === String(student.id) ||
        (student.email && String(o.customerEmail || '').toLowerCase().trim() === String(student.email).toLowerCase().trim())
      )
    : [];

  const attMetrics = getStudentMonthlyAttendanceData(student, allAttSessions, allSchedules, new Date(), branches);
  const attendanceEvents = attMetrics.events.slice(0, 14);
  const monthlyBreakdown = [...(attMetrics.monthlyBreakdown || [])].reverse();
  const realTotalAtt = attMetrics.total;
  const realPresentAtt = attMetrics.present;
  const realAttPct = attMetrics.pct;

  const feeSummary = student ? getStudentFeeMonthEntries(student) : { entries: [], paidCount: 0, freeCount: 0, frozenCount: 0, dueCount: 0, enrolledYM: '' };
  const belt = getBeltBadgeFromRating(student?.rating || 1200);
  const curFeeStatus = String(student?.feeStatus || 'Paid');
  const isPaid = curFeeStatus.toLowerCase() === 'paid' || curFeeStatus.toLowerCase() === 'free';
  const isFrozenStatus = curFeeStatus.toLowerCase() === 'frozen';
  const myNameRequests = student
    ? (Array.isArray(store.profileChangeRequests) ? store.profileChangeRequests : [])
        .filter(r => r && r.targetType === 'student' && String(r.targetId) === String(student.id))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    : [];
  const latestPendingReq = myNameRequests.find(r => r.status === 'Pending') || null;

  container.innerHTML = `
    <style>
      .ncu-sp-root { padding: 18px 22px 48px; max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
      .ncu-sp-hero {
        position: relative; overflow: hidden; border-radius: 18px; padding: 22px 24px;
        background: linear-gradient(135deg, #07131f 0%, #0b2434 55%, #071722 100%);
        border: 1.5px solid rgba(52, 211, 153, 0.35); color: #f8fafc;
        box-shadow: 0 22px 48px -14px rgba(2, 6, 23, 0.55);
        display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap;
      }
      .ncu-sp-ice-chip {
        background: linear-gradient(135deg, rgba(14,116,144,0.28), rgba(56,189,248,0.16));
        border: 1px solid rgba(125,211,252,0.55); color: #0284c7;
      }
      [data-theme="dark"] .ncu-sp-ice-chip { color: #7dd3fc; }
      @media (max-width: 768px) {
        .ncu-sp-root { padding: 10px 8px 72px !important; width: 100% !important; box-sizing: border-box !important; gap: 12px !important; }
        .ncu-sp-hero { padding: 16px; }
        .sp-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 8px !important; }
        .sp-main-grid { grid-template-columns: 1fr !important; gap: 12px !important; }
      }
    </style>

    <div class="ncu-sp-root">
      ${preview ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:12px;background:linear-gradient(90deg,rgba(16,185,129,0.16),rgba(14,165,233,0.14));border:1px solid rgba(16,185,129,0.45);color:var(--ds-text);">
          <div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;">
            ${Icon('eye', { size: 16, color: '#10b981' })}
            <span>Admin Preview Mode — Viewing Student Portal as <strong>${escapeHtml(student?.name || preview.name || 'Student')}</strong></span>
          </div>
          <button type="button" id="sp-exit-preview-btn" class="ds-btn ds-btn-primary ds-btn-sm">
            ${Icon('x', { size: 14 })}<span>Exit to Admin View</span>
          </button>
        </div>
      ` : ''}

      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <h1 style="margin:0;font-size:24px;font-weight:800;color:var(--ds-text);">${student ? `Welcome, ${escapeHtml(student.name)}` : 'Student Portal'}</h1>
          <p class="ds-caption" style="margin:3px 0 0;">
            ${student
              ? `${escapeHtml(student.studentNo || 'NCU Student')} • ${escapeHtml(student.branchName || 'Nintavur Chess Union')} • Joined ${escapeHtml(formatYmLabel(feeSummary.enrolledYM))} • ${escapeHtml(user.email || student.email || '')}`
              : `Signed in as ${escapeHtml(user.email || 'Student')} • Personal Profile & Class Timetable`}
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${renderBadge({ text: 'Student Portal (Profile & Class Times)', variant: 'primary' })}
          ${student ? `
            <button type="button" id="sp-edit-profile-btn" class="ds-btn ds-btn-primary ds-btn-sm">
              ${Icon('edit', { size: 14 })}<span>Edit Profile &amp; Photo</span>
            </button>
            <button type="button" id="sp-req-name-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('send', { size: 14 })}<span>Request Name Change</span>
            </button>
          ` : ''}
          ${!preview && user.authProvider === 'company' ? `
            <button id="sp-change-pwd-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('lock', { size: 14 })}<span>Change Password</span>
            </button>
          ` : ''}
        </div>
      </div>

      ${latestPendingReq ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.45);font-size:13px;color:var(--ds-text);flex-wrap:wrap;">
          <div>
            <strong>Name Change Pending Admin Review:</strong> Requested change from <em>${escapeHtml(latestPendingReq.currentName)}</em> to <strong>"${escapeHtml(latestPendingReq.requestedName)}"</strong>.
          </div>
          <span class="ds-badge warning">Pending Admin Approval</span>
        </div>
      ` : ''}

      ${!student ? `
        <div class="ds-card" style="padding:36px;text-align:center;">
          ${renderEmptyState({
            icon: 'user',
            title: 'Student Profile Not Linked Yet',
            description: `Your email (${escapeHtml(user.email || 'N/A')}) is active for Student Portal access, but no matching student profile has been synced yet. Please contact Nintavur Chess Union administration to link your profile.`
          })}
        </div>
      ` : `
        <!-- Beautiful Student Hero Banner -->
        <section class="ncu-sp-hero" aria-label="Student summary banner">
          <div style="display:flex;align-items:center;gap:16px;min-width:0;">
            <button type="button" id="sp-hero-photo-btn" title="Upload or change profile photo" style="position:relative;width:82px;height:82px;border-radius:18px;overflow:hidden;border:2px solid rgba(52,211,153,0.6);background:linear-gradient(135deg,#059669,#0284c7);display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:0;cursor:pointer;">
              ${student.photoUrl
                ? `<img src="${escapeHtml(student.photoUrl)}" alt="${escapeHtml(student.name)}" style="width:100%;height:100%;object-fit:cover;" />`
                : `<span style="font-size:24px;font-weight:900;color:#fff;">${escapeHtml(getStudentInitials(student.name))}</span>`
              }
              <span style="position:absolute;inset:auto 0 0 0;background:rgba(2,6,23,0.72);color:#a7f3d0;font-size:9.5px;font-weight:800;padding:2px 0;text-align:center;">Photo</span>
            </button>
            <div style="min-width:0;">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#6ee7b7;">Nintavur Chess Union · Academy Player</div>
              <h2 style="margin:4px 0 0;font-size:24px;font-weight:900;color:#fff;">${escapeHtml(student.name)}</h2>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;font-size:12px;color:#cbd5e1;">
                <span style="padding:2px 9px;border-radius:999px;background:rgba(255,255,255,0.1);font-weight:700;">${escapeHtml(student.studentNo || 'NCU-STU')}</span>
                <span style="padding:2px 9px;border-radius:999px;background:rgba(16,185,129,0.18);color:#6ee7b7;font-weight:700;">ELO ${Number(student.rating) || 1200}</span>
                <span style="padding:2px 9px;border-radius:999px;background:rgba(56,189,248,0.16);color:#7dd3fc;font-weight:700;">${attMetrics.dailyHours}h/day · ${attMetrics.monthHours}h this mo</span>
              </div>
              <div style="font-size:12px;color:#94a3b8;margin-top:6px;">
                ${escapeHtml(student.branchName || 'Main Branch')}${resolvedCoachesText ? ` • Coach: <strong style="color:#fff;">${escapeHtml(resolvedCoachesText)}</strong>` : ''} • Joined: <strong style="color:#fff;">${escapeHtml(formatYmLabel(feeSummary.enrolledYM))}</strong>
              </div>
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <div style="padding:10px 14px;border-radius:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);min-width:110px;">
              <div style="font-size:11px;color:#94a3b8;">Classes Held</div>
              <div class="ds-num" style="font-size:18px;font-weight:800;color:#fff;">${realPresentAtt} / ${realTotalAtt}</div>
            </div>
            <div style="padding:10px 14px;border-radius:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);min-width:110px;">
              <div style="font-size:11px;color:#94a3b8;">Attendance</div>
              <div class="ds-num" style="font-size:18px;font-weight:800;color:#6ee7b7;">${realAttPct}%</div>
            </div>
          </div>
        </section>

        <div class="ds-kpi-grid sp-stats-grid" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;">
          ${renderStatCard({
            label: 'Classical / Rapid Rating',
            value: `${Number(student.rating) || 1200} ELO`,
            delta: belt?.title || student.beltLevel || 'Academy Player',
            deltaType: 'neutral',
            icon: 'chess-knight',
            accent: 'primary'
          })}
          ${renderStatCard({
            label: 'Upcoming Classes',
            value: `${upcomingSchedules.length}`,
            delta: student.batch || 'Regular Batch',
            deltaType: 'neutral',
            icon: 'calendar-check',
            accent: 'primary'
          })}
          ${renderStatCard({
            label: 'Attendance Rate',
            value: `${realAttPct}%`,
            delta: `${realPresentAtt}/${realTotalAtt} classes · ${attMetrics.monthHours}h mo`,
            deltaType: 'up',
            icon: 'check-circle',
            accent: 'success'
          })}
          ${renderStatCard({
            label: 'Monthly Fee Status',
            value: isFrozenStatus ? 'Frozen (Ice)' : escapeHtml(curFeeStatus),
            delta: `${feeSummary.paidCount} paid · ${feeSummary.frozenCount > 0 ? `${feeSummary.frozenCount} frozen · ` : ''}${feeSummary.dueCount} due`,
            deltaType: isPaid || isFrozenStatus ? 'up' : 'down',
            icon: isFrozenStatus ? 'snowflake' : 'credit-card',
            accent: isPaid || isFrozenStatus ? 'success' : 'warning'
          })}
        </div>

        <div class="sp-main-grid" style="display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:18px;align-items:start;">
          <div style="display:flex;flex-direction:column;gap:18px;">
            <section class="ds-card" style="padding:20px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div class="ds-icon-chip primary" style="width:36px;height:36px;border-radius:10px;">
                    ${Icon('calendar-check', { size: 18 })}
                  </div>
                  <div>
                    <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">My Class Times &amp; Schedule</h3>
                    <p style="margin:2px 0 0;font-size:12px;color:var(--ds-text-muted);">Assigned branch &amp; special training sessions for ${escapeHtml(student.name)}</p>
                  </div>
                </div>
                ${renderBadge({ text: escapeHtml(student.branchName || 'Assigned Branch'), variant: 'primary' })}
              </div>

              ${studentBranch && (studentBranch.schedule || studentBranch.timings || studentBranch.classDays || studentBranch.address) ? `
                <div style="padding:12px 14px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);margin-bottom:14px;">
                  <div style="font-size:12px;font-weight:700;color:var(--ds-text);margin-bottom:4px;">Branch Training Center Information</div>
                  <div style="font-size:13px;color:var(--ds-text-muted);line-height:1.5;">
                    <div><strong>Branch:</strong> ${escapeHtml(studentBranch.name || student.branchName || '')}</div>
                    ${studentBranch.schedule || studentBranch.timings || studentBranch.classDays ? `<div><strong>Class Timings:</strong> ${escapeHtml(studentBranch.schedule || studentBranch.timings || studentBranch.classDays)}</div>` : ''}
                    ${studentBranch.address ? `<div><strong>Location:</strong> ${escapeHtml(studentBranch.address)}</div>` : ''}
                    ${resolvedCoachesText ? `<div><strong>${resolvedCoachesText.includes(',') ? 'Assigned Coaches' : 'Assigned Coach'}:</strong> ${escapeHtml(resolvedCoachesText)}</div>` : ''}
                  </div>
                </div>
              ` : ''}

              ${upcomingSchedules.length > 0 ? `
                <div style="display:flex;flex-direction:column;gap:10px;">
                  ${upcomingSchedules.map(cs => {
                    const isToday = cs.date === todayIso;
                    const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 14px;border-radius:10px;border:1px solid ${isSpec ? 'rgba(139,92,246,0.45)' : isToday ? 'var(--ds-accent)' : 'var(--ds-border)'};background:${isSpec ? 'rgba(139,92,246,0.06)' : isToday ? 'rgba(37,99,235,0.06)' : 'var(--ds-surface)'};flex-wrap:wrap;">
                        <div>
                          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                            <span style="font-weight:700;font-size:14px;color:var(--ds-text);">${escapeHtml(cs.groupName || student.batch || 'Chess Training Class')}</span>
                            ${isSpec ? `<span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(139,92,246,0.14);color:#7c3aed;">Special Class</span>` : ''}
                            ${isToday ? renderBadge({ text: 'Today', variant: 'success' }) : ''}
                          </div>
                          <div style="font-size:12px;color:var(--ds-text-muted);margin-top:4px;">
                            ${escapeHtml(cs.branchName || student.branchName || '')} ${cs.coachName ? `• Coach: ${escapeHtml(cs.coachName)}` : ''}
                          </div>
                        </div>
                        <div style="text-align:right;">
                          <div style="font-weight:700;font-size:13px;color:var(--ds-text);">${cs.date ? formatDate(cs.date) : 'Recurring'}</div>
                          <div style="font-size:12px;font-weight:600;color:var(--ds-accent);">${escapeHtml(cs.startTime || 'TBA')}${cs.endTime ? ` – ${escapeHtml(cs.endTime)}` : ''}</div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : `
                <div style="padding:18px;border-radius:10px;background:var(--ds-surface-2);text-align:center;color:var(--ds-text-muted);font-size:13px;">
                  No upcoming dated sessions posted on the calendar yet. Your enrolled batch is <strong>${escapeHtml(student.batch || 'Regular')}</strong> at <strong>${escapeHtml(student.branchName || 'Main Branch')}</strong>${resolvedCoachesText ? ` with ${resolvedCoachesText.includes(',') ? 'Coaches' : 'Coach'} <strong>${escapeHtml(resolvedCoachesText)}</strong>` : ''}.
                </div>
              `}

              ${pastSchedules.length > 0 ? `
                <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--ds-border);">
                  <div style="font-size:12px;font-weight:700;color:var(--ds-text-muted);margin-bottom:8px;">Recent Past Sessions</div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;">
                    ${pastSchedules.map(cs => `
                      <div style="padding:8px 10px;border-radius:8px;background:var(--ds-surface-2);font-size:12px;color:var(--ds-text-muted);">
                        <strong style="color:var(--ds-text);">${escapeHtml(cs.groupName || 'Session')}</strong><br/>
                        ${cs.date ? formatDate(cs.date) : ''} • ${escapeHtml(cs.startTime || '')}${cs.endTime ? `–${escapeHtml(cs.endTime)}` : ''}
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            </section>

            <section class="ds-card" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">Monthly Class Attendance</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">All classes happened in each month vs attended (${realPresentAtt}/${realTotalAtt})</p>
                </div>
                ${renderBadge({ text: `${realAttPct}% Overall`, variant: realAttPct >= 90 ? 'success' : 'primary' })}
              </div>
              ${monthlyBreakdown.length > 0 ? `
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;margin-bottom:12px;">
                  ${monthlyBreakdown.map(mb => `
                    <div style="padding:9px 11px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                      <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;">
                        <span>${escapeHtml(mb.monthLabel)}</span>
                        <span style="color:${mb.pct >= 90 ? 'var(--ds-success)' : 'var(--ds-accent)'};">${mb.pct}%</span>
                      </div>
                      <div class="ds-caption" style="margin-top:2px;">${mb.attendedCount}/${mb.totalClassesInMonth} classes · ${mb.hours}h${mb.targetHours > 0 ? ` / ${mb.targetHours}h` : ''}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
              ${attendanceEvents.length > 0 ? `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${attendanceEvents.map(att => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:8px;background:var(--ds-surface-2);border:1px solid ${att.isSpecialClass ? 'rgba(139,92,246,0.35)' : 'transparent'};font-size:13px;">
                      <div>
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                          <span style="font-weight:600;color:var(--ds-text);">${escapeHtml(att.topic)}</span>
                          ${att.isSpecialClass ? `<span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px;background:rgba(139,92,246,0.14);color:#7c3aed;">Special</span>` : ''}
                        </div>
                        <div style="font-size:11px;color:var(--ds-text-muted);">${att.date ? formatDate(att.date) : ''} • ${escapeHtml(att.branchName)}${att.present ? ` · ${att.hours}h` : ''}</div>
                      </div>
                      ${renderBadge({ text: att.status || (att.present ? 'Present' : 'Absent'), variant: att.present ? 'success' : 'danger' })}
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div style="font-size:13px;color:var(--ds-text-muted);">No attendance sessions recorded yet (${realPresentAtt} of ${realTotalAtt} sessions).</div>
              `}
            </section>
          </div>

          <div style="display:flex;flex-direction:column;gap:18px;">
            <section class="ds-card" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">My Monthly Fees (Joined ${escapeHtml(formatYmLabel(feeSummary.enrolledYM))})</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Showing active months since enrollment &amp; frozen months</p>
                </div>
                <span class="ds-caption ds-num" style="font-weight:700;">${feeSummary.paidCount} paid${feeSummary.frozenCount > 0 ? ` · ${feeSummary.frozenCount} frozen` : ''}</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(125px,1fr));gap:8px;margin-bottom:14px;">
                ${feeSummary.entries.map(cell => `
                  <div class="${cell.isFrozen ? 'ncu-sp-ice-chip' : ''}" style="padding:9px 10px;border-radius:10px;border:1px solid ${cell.isFrozen ? 'rgba(125,211,252,0.6)' : cell.isPaid ? 'var(--ds-success-border)' : cell.isFree ? 'rgba(139,92,246,0.4)' : 'var(--ds-danger-border)'};background:${cell.isFrozen ? '' : cell.isPaid ? 'var(--ds-success-bg)' : cell.isFree ? 'rgba(139,92,246,0.12)' : 'var(--ds-danger-bg)'};">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;color:var(--ds-text);">
                      <span>${escapeHtml(cell.monthLabel)}</span>
                      ${cell.isFrozen ? Icon('snowflake', { size: 12 }) : ''}
                    </div>
                    <div style="font-size:11.5px;font-weight:800;margin-top:3px;color:${cell.isFrozen ? '#0284c7' : cell.isPaid ? '#059669' : cell.isFree ? '#7c3aed' : '#dc2626'};">
                      ${cell.isFrozen ? 'Frozen (Ice)' : escapeHtml(cell.status)}
                    </div>
                    <div class="ds-caption ds-num" style="margin-top:2px;">
                      ${cell.isPaid ? formatCurrency(cell.amount, currency) : cell.isFrozen ? 'Rs. 0 (Ice)' : cell.isFree ? 'Waived (Rs. 0)' : formatCurrency(student.monthlyFee || 4500, currency)}
                    </div>
                  </div>
                `).join('')}
              </div>

              ${myOrders.length > 0 ? `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${myOrders.slice(0, 6).map(ord => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border-radius:8px;background:var(--ds-surface-2);font-size:12.5px;">
                      <div>
                        <div style="font-weight:700;color:var(--ds-text);">${escapeHtml(ord.invoiceNumber || ord.invoiceNo || ord.id || 'Receipt')}</div>
                        <div style="font-size:11px;color:var(--ds-text-muted);">${ord.date ? formatDate(ord.date) : ''} • ${escapeHtml(ord.paymentMethod || 'Paid')}</div>
                      </div>
                      <div style="font-weight:800;color:var(--ds-text);">${formatCurrency(ord.grandTotal || ord.total || ord.amount || 0, currency)}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </section>

            <section class="ds-card" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">My Student Profile</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Personal bio, contacts, ELO ratings &amp; guardian info</p>
                </div>
                <button type="button" id="sp-card-edit-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
                  ${Icon('edit', { size: 13 })}<span>Edit Details</span>
                </button>
              </div>
              <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;font-size:13px;">
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);grid-column:span 2;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div>
                    <div class="ds-caption">Registered Name (Admin Managed)</div>
                    <div style="font-weight:800;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.name)}</div>
                  </div>
                  <button type="button" id="sp-card-namereq-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="font-size:11px;">Request Name Change</button>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Student ID &amp; Joined</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.studentNo || 'N/A')} · ${escapeHtml(formatYmLabel(feeSummary.enrolledYM))}</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Age / Gender / Category</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${Number(student.age) || '-'} yrs · ${escapeHtml(student.gender || 'Player')} (${escapeHtml(student.ageCategory || 'N/A')})</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Batch / Chess Level</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.batch || 'N/A')} · ${escapeHtml((belt?.title || student.beltLevel || 'Foundation').trim())}</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Assigned Coach(es)</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(resolvedCoachesText || 'Unassigned')}</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">FIDE ID &amp; ELO Ratings</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">
                    ${escapeHtml(student.fideId || 'Pending')} · Std ${Number(student.rating) || 1200}${student.rapidRating ? ` / Rpd ${Number(student.rapidRating)}` : ''}${student.blitzRating ? ` / Blz ${Number(student.blitzRating)}` : ''}
                  </div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Class Hours &amp; School</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${attMetrics.dailyHours}h/day · ${attMetrics.totalHours}h total</div>
                  ${student.school ? `<div class="ds-caption" style="margin-top:2px;">${escapeHtml(student.school)}</div>` : ''}
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);grid-column:span 2;">
                  <div class="ds-caption">Contact, WhatsApp &amp; Guardian</div>
                  <div style="font-weight:600;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.email || user.email || 'N/A')}</div>
                  <div style="font-size:12px;color:var(--ds-text-muted);margin-top:3px;">
                    Phone: ${escapeHtml(student.phone || 'Not set')}${student.whatsappPhone ? ` · WA: ${escapeHtml(student.whatsappPhone)}` : ''}
                  </div>
                  <div style="font-size:12px;color:var(--ds-text-muted);margin-top:2px;">
                    ${student.parentName ? `Guardian: ${escapeHtml(student.parentName)} · ` : ''}${escapeHtml(student.parentPhone || student.phone || 'No guardian contact')}
                  </div>
                  ${student.dob ? `<div style="font-size:12px;color:var(--ds-text-muted);margin-top:2px;">DOB: ${escapeHtml(student.dob)}</div>` : ''}
                  ${student.address ? `<div style="font-size:12px;color:var(--ds-text-muted);margin-top:2px;">Address: ${escapeHtml(student.address)}</div>` : ''}
                </div>
                ${student.bio ? `
                  <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">Player Bio &amp; Chess Goals</div>
                    <div style="font-size:12.5px;color:var(--ds-text-muted);margin-top:3px;line-height:1.45;">${escapeHtml(student.bio)}</div>
                  </div>
                ` : ''}
              </div>
              ${myNameRequests.length > 0 ? `
                <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--ds-border);display:flex;flex-direction:column;gap:5px;">
                  <div class="ds-caption" style="font-weight:700;">Name Change Request History</div>
                  ${myNameRequests.slice(0, 3).map(r => `
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:6px 9px;border-radius:8px;background:var(--ds-surface-2);">
                      <span>${escapeHtml(r.currentName)} &rarr; <strong>${escapeHtml(r.requestedName)}</strong></span>
                      <span class="ds-badge ${r.status === 'Approved' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warning'}" style="font-size:10px;">${escapeHtml(r.status)}</span>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </section>
          </div>
        </div>
      `}
    </div>

    <div id="sp-pwd-modal" class="hidden" style="position:fixed;inset:0;z-index:2000;background:rgba(15,23,42,0.65);display:none;align-items:center;justify-content:center;padding:16px;">
      <div class="ds-card" style="width:100%;max-width:420px;padding:24px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-size:16px;font-weight:800;">Change Student Password</h3>
          <button type="button" id="sp-pwd-close" class="ds-btn ds-btn-secondary ds-btn-sm">Close</button>
        </div>
        <form id="sp-pwd-form" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label class="ds-caption" style="display:block;margin-bottom:4px;">Current Password</label>
            <input type="password" id="sp-cur-pwd" class="ds-input" required />
          </div>
          <div>
            <label class="ds-caption" style="display:block;margin-bottom:4px;">New Password (min 8 chars, mixed case + number)</label>
            <input type="password" id="sp-new-pwd" class="ds-input" required minlength="8" />
          </div>
          <div id="sp-pwd-err" style="font-size:12px;color:var(--ds-danger);display:none;"></div>
          <button type="submit" class="ds-btn ds-btn-primary">Update Password</button>
        </form>
      </div>
    </div>
  `;

  container.querySelector('#sp-exit-preview-btn')?.addEventListener('click', () => {
    store.clearViewAsPreview?.();
    if (typeof window.__exitViewAsPreview === 'function') window.__exitViewAsPreview();
  });

  const openStuEdit = () => {
    if (!student) return;
    openPortalEditProfileModal({
      type: 'student',
      record: student,
      store,
      onSaved: () => renderStudentPortalView(container, store)
    });
  };
  const openStuNameReq = () => {
    if (!student) return;
    openNameChangeRequestModal({
      type: 'student',
      record: student,
      store,
      onSubmitted: () => renderStudentPortalView(container, store)
    });
  };

  container.querySelector('#sp-edit-profile-btn')?.addEventListener('click', openStuEdit);
  container.querySelector('#sp-hero-photo-btn')?.addEventListener('click', openStuEdit);
  container.querySelector('#sp-card-edit-btn')?.addEventListener('click', openStuEdit);
  container.querySelector('#sp-req-name-btn')?.addEventListener('click', openStuNameReq);
  container.querySelector('#sp-card-namereq-btn')?.addEventListener('click', openStuNameReq);

  const pwdModal = container.querySelector('#sp-pwd-modal');
  container.querySelector('#sp-change-pwd-btn')?.addEventListener('click', () => {
    if (pwdModal) {
      pwdModal.classList.remove('hidden');
      pwdModal.style.display = 'flex';
    }
  });
  container.querySelector('#sp-pwd-close')?.addEventListener('click', () => {
    if (pwdModal) {
      pwdModal.classList.add('hidden');
      pwdModal.style.display = 'none';
    }
  });
  container.querySelector('#sp-pwd-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cur = container.querySelector('#sp-cur-pwd')?.value || '';
    const nxt = container.querySelector('#sp-new-pwd')?.value || '';
    const errEl = container.querySelector('#sp-pwd-err');
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
    try {
      await store.changeOwnPassword(cur, nxt);
      showToast('Password updated successfully!', 'success');
      if (pwdModal) {
        pwdModal.classList.add('hidden');
        pwdModal.style.display = 'none';
      }
      e.target.reset();
    } catch (err) {
      if (errEl) {
        errEl.textContent = err.message || 'Failed to update password.';
        errEl.style.display = 'block';
      }
    }
  });
}
