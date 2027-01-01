// ==========================================================================
// NINTAVUR CHESS UNION — DEDICATED STUDENT PORTAL & ANALYTICS
// 3-Column Bento Info • Paired Analytics vs Branch Avg • 5-Tile KPI Strip •
// Interactive GitHub Heatmap • Pill Tabs • Edit Profile, Photo & Name Request
// ==========================================================================
import { escapeHtml, formatCurrency, showToast } from '../utils/helpers.js';
import { getBeltBadgeFromRating } from '../utils/chessAcademyEngine.js';
import { Icon, renderBadge, renderEmptyState } from '../utils/uiSystem.js';
import {
  getStudentFeeMonthEntries,
  getStudentMonthlyAttendanceData,
  formatYmLabel
} from '../utils/academyMetrics.js';
import { openPortalEditProfileModal, openNameChangeRequestModal, getPortalHeroGradient } from '../utils/profileSelfService.js';
import { computeStudentNcuRating, openNcuRatingModal } from '../utils/ncuRatingEngine.js';
import { mountStudentSkillAnalytics, renderStudentSkillFooterBarHtml } from './StudentSkillAnalytics.js';
import {
  PORTAL_ANALYTICS_STYLES,
  formatPureDate,
  renderFiveMetricTilesHtml,
  renderComparisonChartCardHtml,
  renderRecentActivityCardHtml,
  renderAttendanceHeatmapCardHtml,
  bindHeatmapReadout,
  renderProgressiveSkeletonSlot,
  runProgressiveStages
} from '../utils/portalAnalytics.js';

let activeStudentPortalTab = 'attendance'; // 'attendance' | 'fees' | 'schedule'
let showAllStudentHistory = false;
let selectedStudentMonthFilter = 'ALL';

function getStudentInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function renderStudentPortalView(container, store, opts = {}) {
  const immediate = Boolean(opts?.immediate);
  const user = store.currentUser || {};
  const preview = store.viewAsPreview?.mode === 'student' ? store.viewAsPreview : null;
  const student = store.getMyStudentProfile ? store.getMyStudentProfile() : null;
  const currency = store.settings?.currency || 'LKR';

  const todayIso = new Date().toISOString().split('T')[0];
  const allStudents = Array.isArray(store.customers) ? store.customers : [];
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
  const primaryCoach = branchCoachList[0] || coaches.find(c => c.id === student?.coachId) || null;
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
  const attendanceEvents = attMetrics.events || [];
  const monthlyBreakdown = [...(attMetrics.monthlyBreakdown || [])].reverse();
  const realTotalAtt = attMetrics.total;
  const realPresentAtt = attMetrics.present;
  const realAbsentAtt = attMetrics.absent;
  const realAttPct = attMetrics.pct;

  const feeSummary = student ? getStudentFeeMonthEntries(student) : { entries: [], paidCount: 0, freeCount: 0, frozenCount: 0, dueCount: 0, coveragePct: 100, enrolledYM: '' };
  const ncuRatingData = computeStudentNcuRating(student, store.tournaments || []);
  const liveNcuRating = ncuRatingData.currentRating;
  const belt = getBeltBadgeFromRating(liveNcuRating);
  const curFeeStatus = String(student?.feeStatus || 'Paid');
  const isPaid = curFeeStatus.toLowerCase() === 'paid' || curFeeStatus.toLowerCase() === 'free';
  const isFrozenStatus = curFeeStatus.toLowerCase() === 'frozen';

  // Recent Activity Feed
  const recentActivityItems = [
    ...attendanceEvents.slice(0, 5).map(ev => ({
      date: ev.date,
      title: `${ev.topic || 'Chess Training'}${ev.isSpecialClass ? ' (Special)' : ''}`,
      sub: `${ev.branchName || student?.branchName || 'Academy'}${ev.present ? ` · ${ev.hours}h logged` : ''}`,
      status: ev.status || (ev.present ? 'Present' : 'Absent')
    })),
    ...myOrders.slice(0, 2).map(ord => ({
      date: String(ord.date || '').slice(0, 10),
      title: `Receipt ${ord.invoiceNumber || ord.invoiceNo || ord.id || ''}`,
      sub: `${formatCurrency(ord.grandTotal || ord.total || ord.amount || 0, currency)} · ${ord.paymentMethod || 'Paid'}`,
      status: 'Paid'
    }))
  ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const upcomingdated = upcomingSchedules.filter(cs => cs.date);
  const nextUpcomingClass = upcomingdated[0] || upcomingSchedules[0] || null;

  const supportPhone = String(store.settings?.companyPhone || store.settings?.phone || primaryCoach?.phone || '').replace(/\D/g, '');
  const myNameRequests = student
    ? (Array.isArray(store.profileChangeRequests) ? store.profileChangeRequests : [])
        .filter(r => r && r.targetType === 'student' && String(r.targetId) === String(student.id))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    : [];
  const latestPendingReq = myNameRequests.find(r => r.status === 'Pending') || null;

  const studentHeroBg = student ? getPortalHeroGradient('student', student) : 'linear-gradient(135deg, #07131f 0%, #0b2434 55%, #071722 100%)';
  const myChildren = store.getMyStudentProfiles ? store.getMyStudentProfiles() : (student ? [student] : []);

  const KID_CHESS_TIPS = [
    'Control the center squares (d4, d5, e4, e5) — your Knight loves jumping from the middle! ♞',
    'Castle early to keep your King cozy & safe behind its pawn shield! 🏰',
    'Before every move, ask yourself: "What is my opponent\'s piece attacking?" 👀',
    'Develop your Knights and Bishops early so your whole chess team plays together! 🤝',
    'A Pawn that marches all the way to the other side can transform into a Queen! 👑',
    'Knights on the rim are dim — keep your Knight near the action in the center! ⭐',
    'Rooks love open files! Move your Rooks onto clear lanes to control the board! 🚀'
  ];
  const dailyChessTip = KID_CHESS_TIPS[(new Date().getDate()) % KID_CHESS_TIPS.length];
  const isClassToday = Boolean(nextUpcomingClass && nextUpcomingClass.date === todayIso);
  const myTournamentCount = student
    ? (Array.isArray(store.tournaments) ? store.tournaments : []).filter(t =>
        Array.isArray(t?.players) && t.players.some(p => String(p.studentId || p.id || '') === String(student.id))
      ).length
    : 0;

  const kidBadges = student ? [
    { emoji: '🌟', label: 'First Move', unlocked: true, bg: 'rgba(250,204,21,0.18)', border: 'rgba(234,179,8,0.45)', color: '#a16207', darkColor: '#fde047' },
    { emoji: '🔥', label: realPresentAtt > 0 ? `${realPresentAtt} Classes` : 'Join a Class', unlocked: realPresentAtt > 0, bg: 'rgba(249,115,22,0.16)', border: 'rgba(249,115,22,0.42)', color: '#c2410c', darkColor: '#fdba74' },
    { emoji: '⭐', label: realAttPct >= 80 && realPresentAtt > 0 ? `${realAttPct}% Star` : '80% Star Goal', unlocked: realAttPct >= 80 && realPresentAtt > 0, bg: 'rgba(16,185,129,0.16)', border: 'rgba(16,185,129,0.42)', color: '#047857', darkColor: '#6ee7b7' },
    { emoji: '⏱️', label: (attMetrics.totalHours || 0) >= 2 ? `${attMetrics.totalHours}h Hero` : '2h Practice', unlocked: (attMetrics.totalHours || 0) >= 2, bg: 'rgba(139,92,246,0.16)', border: 'rgba(139,92,246,0.42)', color: '#6d28d9', darkColor: '#c4b5fd' },
    { emoji: '🏆', label: myTournamentCount > 0 ? `${myTournamentCount} Tourney` : 'Play Tourney', unlocked: myTournamentCount > 0, bg: 'rgba(14,165,233,0.16)', border: 'rgba(14,165,233,0.42)', color: '#0369a1', darkColor: '#7dd3fc' }
  ] : [];

  const studentPhoto = student?.photoUrl || student?.photo || '';
  const coachPhoto = primaryCoach?.photoUrl || primaryCoach?.photo || '';
  const studentCerts = student && Array.isArray(student.achievements) ? student.achievements.filter(Boolean) : [];
  const firstCertImg = studentCerts.find(c => c.certificateDataUrl)?.certificateDataUrl || '';

  container.innerHTML = `
    <style>
      ${PORTAL_ANALYTICS_STYLES}
      .ncu-sp-ice-chip {
        background: color-mix(in srgb, var(--info) 12%, var(--surface-raised));
        border: 1px solid color-mix(in srgb, var(--info) 45%, transparent);
        color: var(--info);
      }
    </style>

    <div class="pp-shell">
      ${preview ? `
        <div class="pp-banner">
          <div style="display:flex;align-items:center;gap:8px;font-weight:600;">
            <span class="ui-status-dot ui-status-dot--success"></span>
            <span>Admin preview mode — viewing Student Portal as <strong>${escapeHtml(student?.name || preview.name || 'Student')}</strong></span>
          </div>
          <button type="button" id="sp-exit-preview-btn" class="ui-btn ui-btn--primary" style="min-height:36px;padding:0 14px;">
            ${Icon('x', { size: 14 })}<span>Exit preview</span>
          </button>
        </div>
      ` : ''}

      ${myChildren.length > 1 ? `
        <section class="pp-child-switcher" aria-label="Switch child profile">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:12px;font-weight:600;color:var(--text-secondary);">Switch child profile (${myChildren.length})</span>
            <span class="ui-caption">Tap to switch</span>
          </div>
          <div class="pp-child-pills" role="tablist" aria-label="Linked children">
            ${myChildren.map(ch => {
              const isAct = student && String(ch.id) === String(student.id);
              const chPhoto = ch.photoUrl || ch.photo || '';
              return `
                <button type="button" role="tab" aria-selected="${isAct ? 'true' : 'false'}" class="pp-child-pill ncu-sp-child-pill ${isAct ? 'is-active' : ''}" data-child-id="${escapeHtml(ch.id)}">
                  <span class="pp-child-av">
                    ${chPhoto
                      ? `<img src="${escapeHtml(chPhoto)}" alt="${escapeHtml(ch.name)}" />`
                      : escapeHtml(getStudentInitials(ch.name))}
                  </span>
                  <span style="display:flex;flex-direction:column;align-items:flex-start;line-height:1.15;">
                    <span>${escapeHtml(ch.name)}${isAct ? ' ✓' : ''}</span>
                    <span style="font-size:10.5px;font-weight:500;opacity:0.78;">${escapeHtml(ch.ageCategory || ch.branchName || 'Student')}</span>
                  </span>
                </button>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}

      ${latestPendingReq ? `
        <div class="pp-banner">
          <div>
            <strong>Name change pending:</strong> Requested rename to <strong>"${escapeHtml(latestPendingReq.requestedName)}"</strong>.
          </div>
          <span class="ds-badge warning">Waiting for Admin</span>
        </div>
      ` : ''}

      ${!student ? `
        <div class="pp-card" style="padding:36px;text-align:center;">
          ${renderEmptyState({
            icon: 'user',
            title: 'Student Profile Not Linked Yet',
            description: `Your email (${escapeHtml(user.email || 'N/A')}) is active for Student Portal access, but no matching student profile has been synced yet. Please contact Nintavur Chess Union administration to link your profile.`
          })}
        </div>
      ` : `
        <!-- 1. TOP CAPSULE HEADER BAR (Matching Reference Screenshot) -->
        <header class="pp-topbar">
          <button type="button" id="sp-top-profile-chip" class="pp-user-chip" title="Edit profile & photo">
            <span class="pp-user-chip-av">
              ${studentPhoto
                ? `<img src="${escapeHtml(studentPhoto)}" alt="${escapeHtml(student.name)}" />`
                : escapeHtml(getStudentInitials(student.name))}
            </span>
            <span class="pp-user-chip-text">
              <span class="pp-user-chip-title">${escapeHtml((belt?.title || student.beltLevel || 'Champion').trim())}</span>
              <span class="pp-user-chip-sub">${escapeHtml(student.studentNo || 'NCU-STU')} · NCU ${liveNcuRating}</span>
            </span>
          </button>

          <div class="pp-topbar-actions">
            <button type="button" id="sp-jump-cal-btn" class="pp-circle-btn" title="Attendance Calendar" aria-label="Jump to Attendance Calendar">
              ${Icon('bar-chart-2', { size: 18 })}
            </button>
            <button type="button" id="sp-edit-profile-btn" class="pp-circle-btn" title="Profile Settings & Customize" aria-label="Profile Settings">
              ${Icon('settings', { size: 18 })}
              ${latestPendingReq ? '<span class="pp-circle-btn-dot"></span>' : ''}
            </button>
          </div>
        </header>

        <!-- 2. SECTION HEADING + SOLID ACTION PILL -->
        <div class="pp-section-bar">
          <h1 class="pp-section-heading">My <span>profile</span></h1>
          <div class="pp-mode-group">
            <button type="button" id="sp-discover-btn" class="pp-solid-pill">
              ${Icon('camera', { size: 14 })}
              <span>Edit photo</span>
            </button>
            <button type="button" id="sp-export-pdf-btn" class="pp-mode-icon-btn" title="Export Full Student Report as PDF (Performance, Attendance, Classes & Tournaments)" aria-label="Export Full PDF Report">
              ${Icon('file-text', { size: 16 })}
            </button>
            ${supportPhone ? `
              <a href="https://wa.me/${escapeHtml(supportPhone)}" target="_blank" rel="noopener noreferrer" class="pp-mode-icon-btn" title="Contact Support on WhatsApp" aria-label="Contact Support">
                ${Icon('message-circle', { size: 17 })}
              </a>
            ` : `
              <button type="button" id="sp-req-name-btn" class="pp-mode-icon-btn" title="Request Name Change" aria-label="Request Name Change">
                ${Icon('edit-3', { size: 16 })}
              </button>
            `}
          </div>
        </div>

        <!-- 3. MAIN SHOWCASE CARD + DETAILS STACK -->
        <div class="pp-showcase-grid">
          <section class="pp-showcase-card" aria-label="Student profile card">
            <!-- Large Rounded Portrait Hero -->
            <div class="pp-portrait-box">
              ${studentPhoto
                ? `<img src="${escapeHtml(studentPhoto)}" alt="${escapeHtml(student.name)}" class="pp-portrait-bg-img" />`
                : `<div class="pp-portrait-fallback"><span class="pp-portrait-initials">${escapeHtml(getStudentInitials(student.name))}</span></div>`}
              <div class="pp-portrait-scrim"></div>

              <div class="pp-portrait-top">
                <button type="button" id="sp-hero-photo-btn" class="pp-cam-btn" title="Tap to change your photo">
                  ${Icon('camera', { size: 13 })}
                  <span>Photo</span>
                </button>
                <span class="pp-glass-pill">
                  <span>${escapeHtml((belt?.title || student.beltLevel || 'Chess Player').trim())}</span>
                  ${Icon('trophy', { size: 13 })}
                </span>
              </div>

              <div class="pp-portrait-bottom">
                <div class="pp-portrait-identity">
                  <h2 class="pp-portrait-name">${escapeHtml(student.name)}</h2>
                  <div class="pp-portrait-sub">
                    <span>${escapeHtml(student.branchName || 'Main Branch')} · ${escapeHtml(student.email || user.email || student.studentNo || 'Student')}</span>
                  </div>
                </div>
                <div class="pp-portrait-stat">
                  <div class="pp-portrait-stat-val">${realAttPct}%</div>
                  <div class="pp-portrait-stat-lbl">${realPresentAtt}/${realTotalAtt || 0} cls</div>
                </div>
              </div>
            </div>

            <!-- 3-Column Tabular Metrics Row (Exact Reference Rhythm) -->
            <div class="pp-tri-stats">
              <div class="pp-tri-cell">
                <span class="pp-tri-label">${Icon('calendar', { size: 12 })}<span>Next class</span></span>
                <span class="pp-tri-value">${isClassToday ? 'Today' : (nextUpcomingClass?.date ? escapeHtml(formatPureDate(nextUpcomingClass.date)) : 'Scheduled')}</span>
              </div>
              <button type="button" id="sp-ncu-rating-btn" class="pp-tri-cell" title="Click for NCU Rating breakdown, tournaments & FIDE rating guide" style="background:transparent;border:none;cursor:pointer;text-align:left;font:inherit;color:inherit;">
                <span class="pp-tri-label">${Icon('award', { size: 12 })}<span>NCU rating</span>${Icon('info', { size: 11 })}</span>
                <span class="pp-tri-value">${liveNcuRating}</span>
              </button>
              <div class="pp-tri-cell">
                <span class="pp-tri-label">
                  <span class="ui-status-dot ${isFrozenStatus ? 'ui-status-dot--info' : isPaid ? 'ui-status-dot--success' : 'ui-status-dot--danger'}"></span>
                  <span>Fee status</span>
                </span>
                <span class="pp-tri-value">${isFrozenStatus ? 'Frozen' : curFeeStatus.toLowerCase() === 'free' ? 'NCU CHILDS' : escapeHtml(curFeeStatus)}</span>
              </div>
            </div>

            <!-- 4-Tile Rounded Square Visual Strip -->
            <div class="pp-thumb-strip">
              <button type="button" class="pp-thumb-tile ${coachPhoto ? 'has-media' : ''}" data-sp-jump="schedule" title="My Coach">
                ${coachPhoto ? `<img src="${escapeHtml(coachPhoto)}" alt="Coach" class="pp-thumb-tile-img" /><div class="pp-thumb-tile-scrim"></div>` : ''}
                <span class="pp-thumb-tile-top">${Icon('user', { size: 15 })}</span>
                <div class="pp-thumb-tile-foot">
                  <div class="pp-thumb-tile-val">${escapeHtml((resolvedCoachesText || 'Faculty').split(',')[0].trim().split(' ').slice(0, 2).join(' '))}</div>
                  <div class="pp-thumb-tile-lbl">Coach</div>
                </div>
              </button>

              <button type="button" class="pp-thumb-tile ${firstCertImg ? 'has-media' : ''}" id="sp-jump-certs-btn" title="My Achievements & Certificates">
                ${firstCertImg ? `<img src="${escapeHtml(firstCertImg)}" alt="Certificate" class="pp-thumb-tile-img" /><div class="pp-thumb-tile-scrim"></div>` : ''}
                <span class="pp-thumb-tile-top">${Icon('trophy', { size: 15 })}</span>
                <div class="pp-thumb-tile-foot">
                  <div class="pp-thumb-tile-val">${studentCerts.length}</div>
                  <div class="pp-thumb-tile-lbl">Awards</div>
                </div>
              </button>

              <button type="button" class="pp-thumb-tile" data-sp-jump="attendance" title="Attendance History">
                <span class="pp-thumb-tile-top">${Icon('check-circle', { size: 15 })}</span>
                <div class="pp-thumb-tile-foot">
                  <div class="pp-thumb-tile-val">${realPresentAtt}/${realTotalAtt || 0}</div>
                  <div class="pp-thumb-tile-lbl">Classes</div>
                </div>
              </button>

              <button type="button" class="pp-thumb-tile" data-sp-jump="fees" title="Monthly Fees">
                <span class="pp-thumb-tile-top">${Icon('wallet', { size: 15 })}</span>
                <div class="pp-thumb-tile-foot">
                  <div class="pp-thumb-tile-val">${feeSummary.paidCount}/${feeSummary.entries.length || 1}</div>
                  <div class="pp-thumb-tile-lbl">Fees paid</div>
                </div>
              </button>
            </div>

            <!-- Bottom Pill Action Bar (••• | Accent Circle | Primary Pill | Quick Circle) -->
            <div class="pp-action-bar">
              <button type="button" id="sp-more-settings-btn" class="pp-action-circle" title="Edit Profile & Name Request" aria-label="More profile options">
                ${Icon('more-horizontal', { size: 18 })}
              </button>
              <button type="button" id="sp-quick-att-circle" class="pp-action-circle pp-action-circle--accent" title="Attendance Calendar" aria-label="View Attendance Calendar">
                ${Icon('check', { size: 18 })}
              </button>
              <button type="button" id="sp-primary-cta-btn" class="pp-cta-pill">
                <span>View attendance &amp; fees</span>
              </button>
              <button type="button" id="sp-change-pwd-btn" class="pp-action-circle" title="Change Password" aria-label="Change Password">
                ${Icon('lock', { size: 16 })}
              </button>
            </div>
          </section>

          <!-- Right Column (Desktop) / Stacked Below (Mobile): Next Class, Buddy Tip & Certificates -->
          <div class="pp-side-stack">
            ${nextUpcomingClass ? `
              <div class="pp-upcoming-glow">
                <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
                  <span class="ui-list-icon">${Icon('calendar', { size: 16 })}</span>
                  <div style="min-width:0;">
                    <div style="font-size:14px;font-weight:600;color:var(--text-primary);display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span>Next chess class</span>
                      <span class="ds-badge ${isClassToday ? 'success' : 'primary'}" style="font-size:11px;">${isClassToday ? 'Today' : (nextUpcomingClass.date ? escapeHtml(formatPureDate(nextUpcomingClass.date)) : 'Recurring')}</span>
                    </div>
                    <div class="ui-caption" style="margin-top:3px;">
                      <strong>${escapeHtml(nextUpcomingClass.branchName || student.branchName || 'Main Branch')}</strong>
                      &nbsp;·&nbsp; <span class="ds-num">${escapeHtml(nextUpcomingClass.startTime || 'TBA')}${nextUpcomingClass.endTime ? ` – ${escapeHtml(nextUpcomingClass.endTime)}` : ''}</span>
                      &nbsp;·&nbsp; ${escapeHtml(nextUpcomingClass.groupName || student.batch || 'Chess Class')}
                    </div>
                  </div>
                </div>
                ${upcomingSchedules.length > 1 ? `<span class="ds-badge neutral" style="font-size:11px;">+${upcomingSchedules.length - 1} more</span>` : ''}
              </div>
            ` : ''}

            <!-- Daily Chess Tip & Star Badges -->
            <section class="pp-card" aria-label="Chess buddy tip and earned badges">
              <div style="display:flex;align-items:center;gap:12px;">
                <span class="ui-list-icon">${Icon('sparkles', { size: 16 })}</span>
                <div style="min-width:0;flex:1;">
                  <div class="ui-caption" style="font-weight:600;">Knight Buddy’s daily tip</div>
                  <div style="font-size:13.5px;font-weight:500;color:var(--text-primary);line-height:1.4;margin-top:2px;">${escapeHtml(dailyChessTip)}</div>
                </div>
              </div>
              <div class="pp-badges-strip" role="list" aria-label="Chess star badges">
                ${kidBadges.map(b => `
                  <span role="listitem" class="pp-badge-chip ${b.unlocked ? '' : 'is-locked'}">
                    <span>${b.emoji}</span>
                    <span>${escapeHtml(b.label)}</span>
                  </span>
                `).join('')}
              </div>
              <div style="display:flex;flex-direction:column;gap:5px;padding-top:4px;border-top:1px solid var(--border);">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
                  <span class="ui-caption">Chess star attendance progress</span>
                  <strong class="ds-num" style="color:var(--text-primary);">${realAttPct}% · ${realPresentAtt}/${realTotalAtt || 0} classes</strong>
                </div>
                <div class="ui-thin-bar" role="progressbar" aria-valuenow="${realAttPct}" aria-valuemin="0" aria-valuemax="100">
                  <div class="ui-thin-bar-fill" style="width:${Math.max(realAttPct, realPresentAtt > 0 ? 10 : 4)}%;"></div>
                </div>
              </div>
            </section>

            <!-- Quick Tournaments Hub Card (Live + My Tournaments) -->
            <section class="pp-card" style="border:1.5px solid rgba(147,51,234,0.42);background:linear-gradient(135deg,rgba(124,58,237,0.08),rgba(147,51,234,0.03));">
              <div class="pp-card-head" style="margin-bottom:8px;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="ui-stat-pill-icon" style="background:rgba(124,58,237,0.16);color:#7c3aed;">${Icon('trophy', { size: 15 })}</span>
                  <div>
                    <h3 class="pp-card-title">Tournaments &amp; My Results</h3>
                    <div class="ui-caption">View published events, round pairings, prizes &amp; your personal history</div>
                  </div>
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <a href="#/live" class="ui-btn ui-btn--primary" style="flex:1;min-height:36px;text-decoration:none;justify-content:center;background:linear-gradient(135deg,#7c3aed,#9333ea);border-color:rgba(216,180,254,0.7);color:#fff;">
                  ${Icon('trophy', { size: 13 })}<span>Live Tournaments</span>
                </a>
                <a href="#/live?tab=mine" class="ui-btn ui-btn--secondary" style="flex:1;min-height:36px;text-decoration:none;justify-content:center;">
                  ${Icon('user', { size: 13 })}<span>My Tournaments</span>
                </a>
              </div>
            </section>

            <!-- Achievements & Certificates Showcase -->
            <section id="sp-certs-section" class="pp-card">
              <div class="pp-card-head">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="ui-stat-pill-icon">${Icon('trophy', { size: 15 })}</span>
                  <div>
                    <h3 class="pp-card-title">Achievements &amp; certificates</h3>
                    <div class="ui-caption">Official awards from Nintavur Chess Union</div>
                  </div>
                </div>
                <span class="ds-badge neutral">${studentCerts.length} ${studentCerts.length === 1 ? 'Certificate' : 'Certificates'}</span>
              </div>
              ${studentCerts.length === 0 ? `
                <div class="ui-caption" style="padding:var(--space-4);border-radius:var(--radius-row);background:var(--surface-raised);text-align:center;">
                  No certificates awarded yet — keep playing &amp; practicing to earn your first NCU certificate!
                </div>
              ` : `
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;">
                  ${studentCerts.map((ach) => `
                    <div style="border-radius:var(--radius-row);overflow:hidden;border:1px solid var(--border);background:var(--surface-raised);display:flex;flex-direction:column;">
                      ${ach.certificateDataUrl ? `
                        <img src="${escapeHtml(ach.certificateDataUrl)}" alt="${escapeHtml(ach.title || 'Certificate')}" class="sp-cert-zoom" data-cert-src="${escapeHtml(ach.certificateDataUrl)}" data-cert-title="${escapeHtml(ach.title || 'Certificate')}" style="width:100%;aspect-ratio:1.41/1;object-fit:cover;cursor:zoom-in;display:block;border-bottom:1px solid var(--border);" />
                      ` : ''}
                      <div style="padding:10px 12px;display:flex;flex-direction:column;gap:6px;flex:1;">
                        <div style="font-size:13px;font-weight:600;color:var(--text-primary);">${escapeHtml(ach.title || 'Certificate of Achievement')}</div>
                        <div class="ui-caption">${escapeHtml(ach.date || '')}${ach.issuedBy ? ` · ${escapeHtml(ach.issuedBy)}` : ''}</div>
                        ${ach.certificateDataUrl ? `
                          <a href="${escapeHtml(ach.certificateDataUrl)}" download="NCU_Certificate_${escapeHtml(String(ach.title || 'Award').replace(/[^a-z0-9]+/gi, '_'))}.jpg" class="ui-btn ui-btn--primary" style="margin-top:auto;min-height:34px;font-size:12px;text-decoration:none;justify-content:center;">
                            ${Icon('download', { size: 12 })}<span>Download</span>
                          </a>
                        ` : ''}
                      </div>
                    </div>
                  `).join('')}
                </div>
              `}
            </section>
          </div>
        </div>

        <!-- Progressive Slots (0ms Hero Frame -> Upcoming -> KPIs -> Tabs -> Analytics -> Calendar -> Map) -->
        <div id="sp-slot-bento"></div>
        <div id="sp-slot-tiles">${immediate ? '' : renderProgressiveSkeletonSlot('tiles')}</div>
        <div id="sp-slot-tabs">${immediate ? '' : renderProgressiveSkeletonSlot('table')}</div>
        <div id="sp-slot-analytics" class="ncu-analytics-row">
          <div id="sp-slot-chart">${immediate ? '' : renderProgressiveSkeletonSlot('heatmap')}</div>
          <div id="sp-slot-recent">${immediate ? '' : renderProgressiveSkeletonSlot('heatmap')}</div>
        </div>
        <div id="sp-slot-heatmap">${immediate ? '' : renderProgressiveSkeletonSlot('heatmap')}</div>
        <div id="sp-slot-map"></div>
      `}
      <div class="ui-caption" style="text-align:center;padding:6px 0 8px;">
        Nintavur Chess Union · Created by <strong style="color:var(--text-primary);">MOYLOXOR SYNDICATE</strong>
      </div>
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

  container.querySelectorAll('.ncu-sp-child-pill[data-child-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cid = btn.dataset.childId;
      if (!cid || (student && String(student.id) === String(cid))) return;
      store.setActiveChildStudent?.(cid);
      renderStudentPortalView(container, store, { immediate: true });
    });
  });

  container.querySelector('#sp-exit-preview-btn')?.addEventListener('click', () => {
    store.clearViewAsPreview?.();
    if (typeof window.__exitViewAsPreview === 'function') window.__exitViewAsPreview();
  });

  container.querySelectorAll('.sp-cert-zoom[data-cert-src]').forEach(img => {
    img.addEventListener('click', () => {
      const lb = document.createElement('div');
      lb.style.cssText = 'position:fixed;inset:0;z-index:10150;background:rgba(2,6,23,0.94);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;cursor:zoom-out;';
      lb.innerHTML = `
        <img src="${escapeHtml(img.dataset.certSrc)}" alt="${escapeHtml(img.dataset.certTitle || 'Certificate')}" style="max-width:94vw;max-height:85vh;border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,0.75);border:2px solid rgba(251,191,36,0.45);" />
        <div style="margin-top:12px;color:#fef3c7;font-size:14px;font-weight:800;">🏆 ${escapeHtml(img.dataset.certTitle || 'Certificate')}</div>
      `;
      lb.onclick = () => lb.remove();
      document.body.appendChild(lb);
    });
  });

  const openStuEdit = () => {
    if (!student) return;
    openPortalEditProfileModal({
      type: 'student',
      record: student,
      store,
      onSaved: () => renderStudentPortalView(container, store, { immediate: true })
    });
  };
  const openStuNameReq = () => {
    if (!student) return;
    openNameChangeRequestModal({
      type: 'student',
      record: student,
      store,
      onSubmitted: () => renderStudentPortalView(container, store, { immediate: true })
    });
  };

  container.querySelector('#sp-edit-profile-btn')?.addEventListener('click', openStuEdit);
  container.querySelector('#sp-ncu-rating-btn')?.addEventListener('click', () => {
    if (student) openNcuRatingModal(student, store);
  });
  container.querySelector('#sp-hero-photo-btn')?.addEventListener('click', openStuEdit);
  container.querySelector('#sp-top-profile-chip')?.addEventListener('click', openStuEdit);
  container.querySelector('#sp-discover-btn')?.addEventListener('click', openStuEdit);
  container.querySelector('#sp-export-pdf-btn')?.addEventListener('click', async () => {
    if (!student) return;
    const m = await import('../utils/academyExports.js');
    m.exportStudentFullReportPdf(student, store);
  });
  container.querySelector('#sp-more-settings-btn')?.addEventListener('click', openStuEdit);
  container.querySelector('#sp-req-name-btn')?.addEventListener('click', openStuNameReq);

  const scrollToCal = () => container.querySelector('#sp-slot-heatmap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  container.querySelector('#sp-jump-cal-btn')?.addEventListener('click', scrollToCal);
  container.querySelector('#sp-quick-att-circle')?.addEventListener('click', scrollToCal);
  container.querySelector('#sp-jump-certs-btn')?.addEventListener('click', () => {
    container.querySelector('#sp-certs-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  container.querySelector('#sp-primary-cta-btn')?.addEventListener('click', () => {
    container.querySelector('#sp-slot-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  container.querySelectorAll('[data-sp-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.spJump;
      if (targetTab) {
        activeStudentPortalTab = targetTab;
        renderStudentPortalView(container, store, { immediate: true });
        setTimeout(() => container.querySelector('#sp-slot-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
      }
    });
  });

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

  if (!student) return;

  const hydrateBentoAndTiles = () => {
    const bentoSlot = container.querySelector('#sp-slot-bento');
    if (bentoSlot) {
      bentoSlot.innerHTML = upcomingSchedules.length > 0 ? `
        <section class="ds-card ${immediate ? '' : 'ncu-stream-in'}" style="padding:14px 16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="ds-icon-chip" style="width:26px;height:26px;border-radius:8px;background:rgba(59,130,246,0.14);color:#2563eb;">${Icon('calendar', { size: 13 })}</span>
              <h3 style="margin:0;font-size:13.5px;font-weight:800;color:var(--ds-text);">Class Timetable (${upcomingSchedules.length} upcoming)</h3>
            </div>
            <span class="ds-caption">${escapeHtml(student.branchName || 'Your Branch')}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;">
            ${upcomingSchedules.slice(0, 3).map(cs => {
              const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:var(--ds-surface-2);border:1px solid ${isSpec ? 'rgba(139,92,246,0.4)' : 'var(--ds-border)'};">
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:12px;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(cs.groupName || student.batch || 'Chess Training')}</div>
                    <div class="ds-caption ds-num" style="font-size:10.5px;">${cs.date ? escapeHtml(formatPureDate(cs.date)) : 'Recurring'} · ${escapeHtml(cs.startTime || 'TBA')}${cs.endTime ? `–${escapeHtml(cs.endTime)}` : ''}</div>
                  </div>
                  <span class="ds-badge ${isSpec ? 'warning' : cs.date === todayIso ? 'success' : 'neutral'}" style="font-size:10px;">${isSpec ? 'Special' : cs.date === todayIso ? 'Today' : 'Scheduled'}</span>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : '';
    }

    const tilesSlot = container.querySelector('#sp-slot-tiles');
    if (tilesSlot) {
      tilesSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderFiveMetricTilesHtml([
        { themeClass: 'ncu-tile-obsidian', icon: 'calendar', label: 'Classes Held', value: realTotalAtt, sub: 'Branch & Special Sessions' },
        { themeClass: 'ncu-tile-sky', icon: 'calendar-check', label: 'Upcoming Classes', value: upcomingSchedules.length, sub: student.batch || 'Regular Batch' },
        { themeClass: 'ncu-tile-indigo', icon: 'check-circle', label: 'Attended', value: realPresentAtt, sub: `${realAttPct}% Attendance Rate` },
        { themeClass: 'ncu-tile-violet', icon: 'clock', label: 'Total Hours', value: `${attMetrics.totalHours}h`, sub: `${attMetrics.monthHours}h This Month` },
        { themeClass: 'ncu-tile-emerald', icon: isFrozenStatus ? 'snowflake' : 'wallet', label: 'Monthly Fee', value: isFrozenStatus ? 'Frozen (Ice)' : (curFeeStatus.toLowerCase() === 'free' ? 'NCU CHILDS' : curFeeStatus), sub: `${feeSummary.paidCount} paid · ${feeSummary.dueCount} due` }
      ])}</div>`;
    }
  };

  const hydrateRecentAndTabs = () => {
    const recentSlot = container.querySelector('#sp-slot-recent');
    if (recentSlot) {
      recentSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderRecentActivityCardHtml({
        title: 'Recent Activity',
        items: recentActivityItems
      })}</div>`;
    }

    const tabsSlot = container.querySelector('#sp-slot-tabs');
    if (tabsSlot) {
      tabsSlot.innerHTML = `
        <div class="${immediate ? '' : 'ncu-stream-in'}" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;justify-content:center;">
            <div class="ncu-pill-tabs" role="tablist" aria-label="Student portal detail sections">
              <button type="button" class="ncu-pill-tab ${activeStudentPortalTab === 'attendance' ? 'is-active' : ''}" data-sp-tab="attendance">
                ${Icon('calendar-check', { size: 14 })}<span>Attendance History</span>
              </button>
              <button type="button" class="ncu-pill-tab ${activeStudentPortalTab === 'fees' ? 'is-active' : ''}" data-sp-tab="fees">
                ${Icon('wallet', { size: 14 })}<span>Monthly Fees (${feeSummary.entries.length})</span>
              </button>
              <button type="button" class="ncu-pill-tab ${activeStudentPortalTab === 'schedule' ? 'is-active' : ''}" data-sp-tab="schedule">
                ${Icon('user', { size: 14 })}<span>Timetable &amp; Full Profile</span>
              </button>
              <button type="button" class="ncu-pill-tab ${activeStudentPortalTab === 'tournaments' ? 'is-active' : ''}" data-sp-tab="tournaments">
                ${Icon('trophy', { size: 14 })}<span>NCU Rating &amp; Tournaments (${ncuRatingData.tournamentsCount})</span>
              </button>
              <button type="button" class="ncu-pill-tab ${activeStudentPortalTab === 'skills' ? 'is-active' : ''}" data-sp-tab="skills">
                ${Icon('bar-chart-2', { size: 14 })}<span>Skills &amp; Level</span>
              </button>
            </div>
          </div>

          ${activeStudentPortalTab === 'attendance' ? (() => {
            const stuAvailMonths = Array.from(new Set(attendanceEvents.map(a => String(a.date || '').slice(0, 7)).filter(m => /^\d{4}-\d{2}$/.test(m)))).sort((a, b) => b.localeCompare(a));
            if (selectedStudentMonthFilter !== 'ALL' && !stuAvailMonths.includes(selectedStudentMonthFilter)) {
              selectedStudentMonthFilter = 'ALL';
            }
            const filteredStuEvents = selectedStudentMonthFilter === 'ALL'
              ? attendanceEvents
              : attendanceEvents.filter(a => String(a.date || '').startsWith(selectedStudentMonthFilter));
            const visibleStuEvents = showAllStudentHistory ? filteredStuEvents : filteredStuEvents.slice(0, 3);
            const hasMoreStuEvents = filteredStuEvents.length > 3;
            return `
            <section class="ds-card" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Daily Attendance History</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">All branch classes happened vs your attended sessions (${realPresentAtt}/${realTotalAtt})</p>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.3);color:#059669;font-size:11.5px;font-weight:800;" class="ds-num">PRESENT ${realPresentAtt}</span>
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);color:#dc2626;font-size:11.5px;font-weight:800;" class="ds-num">ABSENT ${realAbsentAtt}</span>
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(37,99,235,0.12);border:1px solid rgba(37,99,235,0.3);color:#2563eb;font-size:11.5px;font-weight:800;" class="ds-num">RATE ${realAttPct}%</span>
                  ${stuAvailMonths.length > 0 ? `
                    <select id="sp-month-filter" class="ds-select" style="height:32px;width:auto;min-width:135px;font-size:12px;">
                      <option value="ALL" ${selectedStudentMonthFilter === 'ALL' ? 'selected' : ''}>All Months (${attendanceEvents.length})</option>
                      ${stuAvailMonths.map(ym => `<option value="${escapeHtml(ym)}" ${selectedStudentMonthFilter === ym ? 'selected' : ''}>${escapeHtml(formatYmLabel(ym))}</option>`).join('')}
                    </select>
                  ` : ''}
                </div>
              </div>

              ${monthlyBreakdown.length > 0 ? `
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:14px;">
                  ${monthlyBreakdown.map(mb => `
                    <div style="padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                      <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800;">
                        <span>${escapeHtml(mb.monthLabel)}</span>
                        <span class="ds-num" style="color:${mb.pct >= 90 ? '#059669' : '#2563eb'};">${mb.pct}%</span>
                      </div>
                      <div class="ds-caption ds-num" style="margin-top:3px;">${mb.attendedCount}/${mb.totalClassesInMonth} classes · ${mb.hours}h${mb.targetHours > 0 ? ` / ${mb.targetHours}h` : ''}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${filteredStuEvents.length === 0 ? `
                <div style="padding:20px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;text-align:center;">
                  No attendance sessions recorded yet for this filter.
                </div>
              ` : `
                <div class="ncu-table-wrap" style="${showAllStudentHistory ? 'max-height:440px;overflow-y:auto;' : ''}">
                  <table class="ncu-hist-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Class / Topic</th>
                        <th class="ncu-hide-sm">Branch</th>
                        <th>Hrs</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${visibleStuEvents.map(att => `
                        <tr>
                          <td class="ds-num" style="font-weight:700;white-space:nowrap;">${escapeHtml(formatPureDate(att.date))}</td>
                          <td>
                            <div style="font-weight:700;">${escapeHtml(att.topic)}</div>
                            <div class="ds-caption">${escapeHtml(att.branchName)}${att.isSpecialClass ? ' · Special' : ''}</div>
                          </td>
                          <td class="ncu-hide-sm">${escapeHtml(att.branchName)}</td>
                          <td class="ds-num" style="font-weight:700;">${att.present ? `${att.hours}h` : '—'}</td>
                          <td>${renderBadge({ text: att.status || (att.present ? 'Present' : 'Absent'), variant: att.present ? 'success' : 'danger' })}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
                ${hasMoreStuEvents ? `
                  <div style="display:flex;justify-content:center;padding-top:12px;">
                    <button type="button" id="sp-toggle-all-history-btn" class="ds-btn ds-btn-secondary" style="border-radius:999px;padding:0 22px;height:38px;font-weight:800;font-size:12.5px;gap:6px;">
                      <span>${showAllStudentHistory ? 'Close All · Show Top 3 ↑' : `View All (${filteredStuEvents.length}) ↓`}</span>
                    </button>
                  </div>
                ` : ''}
              `}
            </section>
            `;
          })() : ''}

          ${activeStudentPortalTab === 'fees' ? `
            <section class="ds-card" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">My Monthly Fees (Joined ${escapeHtml(formatYmLabel(feeSummary.enrolledYM))})</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Active months since enrollment, previous months &amp; frozen ice months</p>
                </div>
                <span class="ds-caption ds-num" style="font-weight:800;">${feeSummary.paidCount} paid${feeSummary.frozenCount > 0 ? ` · ${feeSummary.frozenCount} frozen` : ''} · ${feeSummary.dueCount} due</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-bottom:16px;">
                ${feeSummary.entries.map(cell => `
                  <div class="${cell.isFrozen ? 'ncu-sp-ice-chip' : ''}" style="padding:10px 12px;border-radius:11px;border:1px solid ${cell.isFrozen ? 'rgba(125,211,252,0.6)' : cell.isPaid ? 'var(--ds-success-border)' : cell.isFree ? 'rgba(139,92,246,0.4)' : 'var(--ds-danger-border)'};background:${cell.isFrozen ? '' : cell.isPaid ? 'var(--ds-success-bg)' : cell.isFree ? 'rgba(139,92,246,0.12)' : 'var(--ds-danger-bg)'};">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;color:var(--ds-text);">
                      <span>${escapeHtml(cell.monthLabel)}</span>
                      ${cell.isFrozen ? Icon('snowflake', { size: 12 }) : ''}
                    </div>
                    <div style="font-size:12px;font-weight:800;margin-top:4px;color:${cell.isFrozen ? '#0284c7' : cell.isPaid ? '#059669' : cell.isFree ? '#7c3aed' : '#dc2626'};">
                      ${cell.isFrozen ? 'Frozen (Ice)' : cell.isFree ? 'NCU CHILDS' : escapeHtml(cell.status)}
                    </div>
                    <div class="ds-caption ds-num" style="margin-top:2px;">
                      ${cell.isPaid ? formatCurrency(cell.amount, currency) : cell.isFrozen ? 'Rs. 0 (Ice)' : cell.isFree ? 'NCU CHILDS (Rs. 0)' : formatCurrency(student.monthlyFee || 4500, currency)}
                    </div>
                  </div>
                `).join('')}
              </div>

              ${myOrders.length > 0 ? `
                <div>
                  <div style="font-size:13px;font-weight:800;margin-bottom:8px;color:var(--ds-text);">Payment Receipts</div>
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    ${myOrders.slice(0, 8).map(ord => `
                      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:9px;background:var(--ds-surface-2);font-size:12.5px;">
                        <div>
                          <div style="font-weight:700;color:var(--ds-text);">${escapeHtml(ord.invoiceNumber || ord.invoiceNo || ord.id || 'Receipt')}</div>
                          <div class="ds-caption">${ord.date ? escapeHtml(formatPureDate(ord.date)) : ''} • ${escapeHtml(ord.paymentMethod || 'Paid')}</div>
                        </div>
                        <div class="ds-num" style="font-weight:800;color:var(--ds-text);">${formatCurrency(ord.grandTotal || ord.total || ord.amount || 0, currency)}</div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            </section>
          ` : ''}

          ${activeStudentPortalTab === 'schedule' ? `
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
              <section class="ds-card" style="padding:20px;">
                <h3 style="margin:0 0 12px;font-size:15.5px;font-weight:800;color:var(--ds-text);">Full Class Timetable</h3>
                ${mySchedules.length === 0 ? `
                  <div style="padding:18px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;">No scheduled sessions yet.</div>
                ` : `
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    ${mySchedules.map(cs => {
                      const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
                      return `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                          <div>
                            <div style="font-weight:700;font-size:13px;">${escapeHtml(cs.groupName || 'Chess Class')}${isSpec ? ' · Special' : ''}</div>
                            <div class="ds-caption">${escapeHtml(cs.branchName || student.branchName || '')}${cs.coachName ? ` • ${escapeHtml(cs.coachName)}` : ''}</div>
                          </div>
                          <div style="text-align:right;">
                            <div class="ds-num" style="font-weight:700;font-size:12.5px;">${cs.date ? escapeHtml(formatPureDate(cs.date)) : 'Recurring'}</div>
                            <div class="ds-num" style="font-size:11.5px;color:var(--ds-accent);font-weight:700;">${escapeHtml(cs.startTime || 'TBA')}${cs.endTime ? ` – ${escapeHtml(cs.endTime)}` : ''}</div>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                `}
              </section>

              <section class="ds-card" style="padding:20px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                  <h3 style="margin:0;font-size:15.5px;font-weight:800;color:var(--ds-text);">Extended Profile &amp; Bio</h3>
                  <span class="ds-badge neutral" style="font-size:10.5px;">Admin Managed · View Only</span>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12.5px;">
                  <div style="padding:9px 10px;border-radius:8px;background:var(--ds-surface-2);">
                    <div class="ds-caption">NCU Rating / Rapid / Blitz</div>
                    <div class="ds-num" style="font-weight:700;margin-top:2px;">${liveNcuRating} / ${Number(student.rapidRating) || '-'} / ${Number(student.blitzRating) || '-'}</div>
                  </div>
                  <div style="padding:9px 10px;border-radius:8px;background:var(--ds-surface-2);">
                    <div class="ds-caption">Date of Birth / Category</div>
                    <div style="font-weight:700;margin-top:2px;">${escapeHtml(student.dob || 'Not set')} · ${escapeHtml(student.ageCategory || 'N/A')}</div>
                  </div>
                  <div style="padding:9px 10px;border-radius:8px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">Home Address</div>
                    <div style="font-weight:600;margin-top:2px;">${escapeHtml(student.address || 'Not specified')}</div>
                  </div>
                  <div style="padding:9px 10px;border-radius:8px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">Player Bio &amp; Chess Goals</div>
                    <div style="color:var(--ds-text-muted);margin-top:2px;line-height:1.45;">${escapeHtml(student.bio || 'No bio added yet — click Edit Details to customize your profile.')}</div>
                  </div>
                </div>
                ${myNameRequests.length > 0 ? `
                  <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--ds-border);display:flex;flex-direction:column;gap:5px;">
                    <div class="ds-caption" style="font-weight:700;">Name Change Request History</div>
                    ${myNameRequests.slice(0, 4).map(r => `
                      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:6px 9px;border-radius:8px;background:var(--ds-surface-2);">
                        <span>${escapeHtml(r.currentName)} &rarr; <strong>${escapeHtml(r.requestedName)}</strong></span>
                        <span class="ds-badge ${r.status === 'Approved' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warning'}" style="font-size:10px;">${escapeHtml(r.status)}</span>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </section>
            </div>
          ` : ''}

          ${activeStudentPortalTab === 'tournaments' ? `
            <section class="ds-card" style="padding:20px;display:flex;flex-direction:column;gap:14px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">NCU Rating (${liveNcuRating}) &amp; Entered Tournaments</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Member-only club rating starting at 1200 · Updated from official Nintavur Chess Union physical &amp; online tournaments.</p>
                </div>
                <button type="button" id="sp-open-rating-guide-btn" class="ds-btn ds-btn-primary ds-btn-sm">
                  ${Icon('award', { size: 14 })}<span>NCU &amp; FIDE Rating Guide</span>
                </button>
              </div>
              <div style="padding:10px 14px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);font-size:12.5px;">
                <strong>Note:</strong> NCU Rating (${liveNcuRating}) is an academy-only rating for Nintavur Chess Union members and is <strong>not</strong> an official FIDE rating. Click <strong>NCU &amp; FIDE Rating Guide</strong> above to learn how to earn an official FIDE rating.
              </div>
              ${ncuRatingData.events.length === 0 ? `
                <div style="padding:20px;border-radius:12px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;text-align:center;">
                  You are starting at <strong>1200 NCU Rating</strong>. Once you enter an Nintavur Chess Union physical or online tournament, your results and live rating calculations will appear here automatically!
                </div>
              ` : `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${ncuRatingData.events.map(ev => {
                    const sign = ev.delta > 0 ? `+${ev.delta}` : String(ev.delta);
                    const col = ev.delta > 0 ? '#059669' : ev.delta < 0 ? '#dc2626' : 'var(--ds-text-muted)';
                    return `
                      <div style="padding:12px 14px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div>
                          <div style="font-weight:700;font-size:13.5px;color:var(--ds-text);">${escapeHtml(ev.name)}</div>
                          <div class="ds-caption">${escapeHtml(ev.date || 'TBA')} · ${escapeHtml(ev.platform)} · Score ${ev.points}/${ev.maxPoints}${ev.rank ? ` · Rank #${ev.rank}` : ''}</div>
                        </div>
                        <div style="text-align:right;" class="ds-num">
                          <div style="font-weight:800;font-size:13px;color:${col};">${ev.gamesPlayed > 0 ? `${sign} (${ev.ratingBefore} → ${ev.ratingAfter})` : escapeHtml(ev.status)}</div>
                          <div class="ds-caption">${escapeHtml(ev.achievement)}</div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </section>
          ` : ''}

          ${activeStudentPortalTab === 'skills' ? `
            <div id="sp-skills-host"></div>
          ` : ''}

          ${activeStudentPortalTab !== 'skills' ? renderStudentSkillFooterBarHtml(student) : ''}
        </div>
      `;
      tabsSlot.querySelector('#sp-open-rating-guide-btn')?.addEventListener('click', () => openNcuRatingModal(student, store));
      tabsSlot.querySelector('#sp-month-filter')?.addEventListener('change', (e) => {
        selectedStudentMonthFilter = e.target.value || 'ALL';
        renderStudentPortalView(container, store, { immediate: true });
      });
      tabsSlot.querySelector('#sp-toggle-all-history-btn')?.addEventListener('click', () => {
        showAllStudentHistory = !showAllStudentHistory;
        renderStudentPortalView(container, store, { immediate: true });
      });
      tabsSlot.querySelectorAll('[data-sp-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeStudentPortalTab = btn.dataset.spTab || 'attendance';
          renderStudentPortalView(container, store, { immediate: true });
        });
      });
      tabsSlot.querySelectorAll('.ncu-jump-skills-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeStudentPortalTab = 'skills';
          renderStudentPortalView(container, store, { immediate: true });
        });
      });
      const spSkillsHost = tabsSlot.querySelector('#sp-skills-host');
      if (spSkillsHost) {
        mountStudentSkillAnalytics(spSkillsHost, store, student, { forceReadOnly: true });
      }
      tabsSlot.querySelector('#sp-tab-edit-btn')?.addEventListener('click', openStuEdit);
    }
  };

  const hydrateHeavyChartsAndHeatmap = () => {
    const peerStudents = allStudents.filter(s => s && s.status !== 'Left' && (
      (student.branchId && s.branchId === student.branchId) ||
      (student.branchName && s.branchName && s.branchName.trim().toLowerCase() === String(student.branchName).trim().toLowerCase())
    ));
    const baselinePool = peerStudents.length > 0 ? peerStudents : [student];
    const peerStats = baselinePool.map(ps => {
      const m = getStudentMonthlyAttendanceData(ps, allAttSessions, allSchedules, new Date(), branches);
      const f = getStudentFeeMonthEntries(ps);
      const hrsTargetPct = m.monthTargetHours > 0
        ? Math.min(100, Math.round((m.monthHours / m.monthTargetHours) * 100))
        : m.pct;
      return { att: m.pct, hrsPct: hrsTargetPct, feePct: f.coveragePct };
    });
    const branchAvgAtt = peerStats.length > 0 ? Math.round(peerStats.reduce((s, p) => s + p.att, 0) / peerStats.length) : realAttPct;
    const myHrsTargetPct = attMetrics.monthTargetHours > 0
      ? Math.min(100, Math.round((attMetrics.monthHours / attMetrics.monthTargetHours) * 100))
      : realAttPct;
    const branchAvgHrsPct = peerStats.length > 0 ? Math.round(peerStats.reduce((s, p) => s + p.hrsPct, 0) / peerStats.length) : myHrsTargetPct;
    const branchAvgFeePct = peerStats.length > 0 ? Math.round(peerStats.reduce((s, p) => s + p.feePct, 0) / peerStats.length) : feeSummary.coveragePct;

    const heatmapDays = new Map();
    attendanceEvents.forEach(ev => {
      if (!ev?.date) return;
      const isPresent = Boolean(ev.present);
      const stKey = isPresent ? (ev.isSpecialClass ? 'special' : 'present') : 'absent';
      const evBranch = ev.branchName || branchLabel || 'Branch';
      const evTime = ev.present ? `${ev.hours || 2}h attended` : (ev.status || 'Absent');
      const tip = `${evBranch} · ${ev.topic || 'Chess Class'} (${evTime})`;
      const sessionObj = {
        branchName: evBranch,
        title: ev.topic || (ev.isSpecialClass ? 'Special Chess Class' : 'Chess Class'),
        timeTxt: evTime,
        status: isPresent ? 'Present' : (ev.status || 'Absent'),
        isPresent,
        isSpecial: Boolean(ev.isSpecialClass)
      };
      const prev = heatmapDays.get(ev.date);
      if (!prev) {
        heatmapDays.set(ev.date, { status: stKey, tooltip: tip, sessions: [sessionObj] });
      } else {
        const nextSessions = [...prev.sessions, sessionObj];
        const hasPres = nextSessions.some(x => x.isPresent);
        const hasAbs = nextSessions.some(x => !x.isPresent);
        const combinedStatus = (hasPres && hasAbs)
          ? 'mixed'
          : (hasPres ? (nextSessions.every(x => x.isSpecial) ? 'special' : 'present') : 'absent');
        heatmapDays.set(ev.date, {
          status: combinedStatus,
          tooltip: `${prev.tooltip} | ${tip}`,
          sessions: nextSessions
        });
      }
    });

    // Also include future upcoming scheduled classes as glowing calendar cells
    upcomingSchedules.forEach(cs => {
      if (!cs?.date || cs.date <= todayIso) return;
      const dIso = String(cs.date).slice(0, 10);
      const timeTxt = (cs.startTime && cs.endTime) ? `${cs.startTime}–${cs.endTime}` : (cs.startTime || 'Scheduled');
      const brName = cs.branchName || student.branchName || 'Branch';
      const titleTxt = cs.groupName || cs.topic || 'Scheduled Chess Class';
      const note = `${brName} · ${titleTxt} (${timeTxt}) · Upcoming`;
      const sessObj = {
        branchName: brName,
        title: titleTxt,
        timeTxt,
        status: 'Upcoming',
        isPresent: false,
        isUpcoming: true,
        isSpecial: Boolean(cs.isSpecialClass || cs.classType === 'special')
      };
      const existing = heatmapDays.get(dIso);
      if (!existing) {
        heatmapDays.set(dIso, { status: 'upcoming', tooltip: note, sessions: [sessObj] });
      } else {
        heatmapDays.set(dIso, {
          status: existing.status === 'upcoming' ? 'upcoming' : existing.status,
          tooltip: `${existing.tooltip} | ${note}`,
          sessions: [...(existing.sessions || []), sessObj]
        });
      }
    });

    const chartSlot = container.querySelector('#sp-slot-chart');
    if (chartSlot) {
      chartSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderComparisonChartCardHtml({
        title: 'Attendance & Progress Analytics',
        baselineName: 'Branch Avg',
        youName: 'You',
        metrics: [
          { label: 'Class Att.', avg: branchAvgAtt, you: realAttPct, hint: `${realPresentAtt}/${realTotalAtt} classes` },
          { label: 'Hours Goal', avg: branchAvgHrsPct, you: myHrsTargetPct, hint: attMetrics.monthTargetHours > 0 ? `${attMetrics.monthHours}/${attMetrics.monthTargetHours}h` : `${attMetrics.monthHours}h` },
          { label: 'Fee Coverage', avg: branchAvgFeePct, you: feeSummary.coveragePct, hint: `${feeSummary.paidCount}/${feeSummary.entries.length} mos` }
        ],
        baselineNote: `Branch average baseline: ${baselinePool.length} active student${baselinePool.length === 1 ? '' : 's'} in ${student.branchName || 'your branch'}`
      })}</div>`;
    }

    const heatmapSlot = container.querySelector('#sp-slot-heatmap');
    if (heatmapSlot) {
      heatmapSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderAttendanceHeatmapCardHtml({
        title: 'Attendance Calendar',
        subtitle: `Monthly class attendance across ${student.branchName || 'Nintavur Chess Union'}`,
        summaryPill: `${realPresentAtt} attended`,
        dayMap: heatmapDays,
        startDate: student.enrolledDate || (student.createdAt ? String(student.createdAt).slice(0, 10) : '')
      })}</div>`;
      bindHeatmapReadout(heatmapSlot);
    }

    const mapSlot = container.querySelector('#sp-slot-map');
    if (mapSlot && studentBranch) {
      import('./BranchLocationMap.js').then(({ mountBranchLocationMap }) => {
        if (!mapSlot.isConnected) return;
        mountBranchLocationMap(mapSlot, {
          store,
          branches: [studentBranch],
          selectedBranchId: studentBranch.id,
          canEdit: false,
          compact: true
        });
      }).catch(() => {});
    }
  };

  runProgressiveStages(container, [
    { delayMs: 30, run: hydrateBentoAndTiles },
    { delayMs: 140, run: hydrateRecentAndTabs },
    { delayMs: 320, run: hydrateHeavyChartsAndHeatmap }
  ], immediate);
}
