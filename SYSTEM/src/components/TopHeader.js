// ==========================================================================
// TECH TRIBE SOLUTIONS / EVENTS / TOURS - DYNAMIC MULTI-SYSTEM TOP HEADER
// ==========================================================================
import { PREMIUM_ICONS } from '../utils/premiumIcons.js';
import { openCommandPalette, Icon } from '../utils/uiSystem.js';
import { bindAdminNameRequestsHandlers, openPortalEditProfileModal } from '../utils/profileSelfService.js';
import { openNotificationGlassCard, getMissingPhotoReminder } from './NotificationGlassPopup.js';
import { openGoldenTicketPopup, resolveDisplayRecipientName } from '../utils/goldenTicketEngine.js';
import { isAppInstalled, triggerAppInstall } from './InstallAppPrompt.js';

let keyboardListenerAttached = false;

function computeStudentAlertNotifications(store) {
  const students = Array.isArray(store?.customers) ? store.customers : [];
  const active = students.filter(s => s && s.status !== 'Left');
  const unpaidStudents = active.filter(s => s.feeStatus === 'Due');
  const lowAttStudents = active.filter(s => s.attendancePct !== undefined && s.attendancePct !== null && Number(s.attendancePct) < 75);
  const nameRequests = (Array.isArray(store?.profileChangeRequests) ? store.profileChangeRequests : [])
    .filter(r => r && r.status === 'Pending');
  const feedbackItems = (Array.isArray(store?.feedbackMessages) ? store.feedbackMessages : [])
    .filter(fb => fb && (fb.unreadByAdmin || fb.status === 'New'));
  const adminNotices = typeof store?.getActiveNotificationsForUser === 'function'
    ? store.getActiveNotificationsForUser()
    : [];
  const goldenTickets = (store?.isBranchAdmin?.() && typeof store?.getActiveGoldenTicketsForUser === 'function')
    ? store.getActiveGoldenTicketsForUser()
    : [];
  const photoReminder = store?.isBranchAdmin?.() ? getMissingPhotoReminder(store) : null;
  return {
    unpaidStudents,
    lowAttStudents,
    nameRequests,
    feedbackItems,
    adminNotices,
    goldenTickets,
    photoReminder,
    totalCount: (photoReminder ? 1 : 0) + goldenTickets.length + adminNotices.length + unpaidStudents.length + lowAttStudents.length + nameRequests.length + feedbackItems.length
  };
}

function computeMemberNotifications(store, isStuMode) {
  const todayIso = new Date().toISOString().split('T')[0];
  const schedules = Array.isArray(store?.classSchedules) ? store.classSchedules : [];
  const stu = isStuMode ? store?.getMyStudentProfile?.() : null;
  const coa = !isStuMode ? store?.getMyCoachProfile?.() : null;
  const actor = stu || coa || null;
  const upcomingClasses = actor
    ? schedules.filter(cs => {
        if (!cs) return false;
        if (cs.date && cs.date < todayIso) return false;
        if (isStuMode) {
          if (Boolean(cs.isSpecialClass || cs.classType === 'special')) {
            return Array.isArray(cs.studentIds) && cs.studentIds.some(id => String(id) === String(actor.id));
          }
          if (Array.isArray(cs.studentIds) && cs.studentIds.length > 0) {
            return cs.studentIds.some(id => String(id) === String(actor.id));
          }
        } else if (cs.coachId && String(cs.coachId) === String(actor.id)) {
          return true;
        }
        return (
          (actor.branchId && String(cs.branchId || '') === String(actor.branchId)) ||
          (actor.branchName && String(cs.branchName || '').toLowerCase().trim() === String(actor.branchName).toLowerCase().trim())
        );
      }).sort((a, b) => `${a.date || '9999'} ${a.startTime || ''}`.localeCompare(`${b.date || '9999'} ${b.startTime || ''}`))
    : [];
  const cleanEmail = String(actor?.email || store?.currentUser?.email || '').toLowerCase().trim();
  const adminReplies = (Array.isArray(store?.feedbackMessages) ? store.feedbackMessages : [])
    .filter(fb => fb && (fb.unreadByUser || fb.status === 'Replied') && (
      (actor?.id && String(fb.authorId || '') === String(actor.id)) ||
      (cleanEmail && String(fb.authorEmail || '').toLowerCase().trim() === cleanEmail)
    ));
  const adminNotices = typeof store?.getActiveNotificationsForUser === 'function'
    ? store.getActiveNotificationsForUser()
    : [];
  const goldenTickets = typeof store?.getActiveGoldenTicketsForUser === 'function'
    ? store.getActiveGoldenTicketsForUser()
    : [];
  const photoReminder = getMissingPhotoReminder(store);
  return {
    todayIso,
    actor,
    upcomingClasses,
    adminReplies,
    adminNotices,
    goldenTickets,
    photoReminder,
    totalCount: (photoReminder ? 1 : 0) + goldenTickets.length + adminNotices.length + upcomingClasses.length + adminReplies.length
  };
}

function escapeHeaderHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function renderTopHeader(container, onToggleSidebar, onSearch, store, onRefreshView) {
  const currentSysKey = store?.activeSystem || 'solutions';
  const binCount = store && store.recycleBin ? store.recycleBin.length : 0;
  const canUndo = store ? store.canUndo() : false;
  const canRedo = store ? store.canRedo() : false;
  const isOnline = store ? store.isOnline : true;
  const isSaving = store ? store.isSaving : false;
  const isCloudSynced = store ? store.isCloudSynced : false;

  const currentTheme = (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme')) || 
    (typeof localStorage !== 'undefined' && localStorage.getItem('tts_theme_mode')) || 
    'dark';
  const isDark = currentTheme === 'dark';

  const systemBadges = {
    solutions: { 
      name: 'Solutions ERP', 
      port: ':5173', 
      icon: (color) => PREMIUM_ICONS.solutionsBuilding(15, color), 
      color: '#1d68f0', 
      bg: '#eff6ff', 
      border: '#bfdbfe' 
    },
    events: { 
      name: 'Events ERP', 
      port: ':5175', 
      icon: (color) => PREMIUM_ICONS.eventsStage(15, color), 
      color: '#7c3aed', 
      bg: '#faf5ff', 
      border: '#d8b4fe' 
    },
    tours: { 
      name: 'Tours ERP', 
      port: ':5174', 
      icon: (color) => PREMIUM_ICONS.toursPlane(15, color), 
      color: '#059669', 
      bg: '#f0fdf4', 
      border: '#a7f3d0' 
    }
  };
  const activeBadge = systemBadges[currentSysKey] || systemBadges.solutions;

  const previewMode = store?.viewAsPreview?.mode || '';
  const isStudent = previewMode === 'student' || (!previewMode && Boolean(store?.isStudent?.() || store?.currentUser?.role === 'student'));
  const isCoachPortal = previewMode === 'coach' || (!previewMode && Boolean(store?.isCoach?.() || store?.currentUser?.role === 'coach'));
  const isGuest = !previewMode && !isStudent && !isCoachPortal && Boolean(store?.isGuest?.() || store?.currentUser?.role === 'guest');
  const isBranchAdmin = !previewMode && !isStudent && !isCoachPortal && !isGuest && Boolean(store?.isBranchAdmin?.());
  const isPortalRestricted = isStudent || isCoachPortal || isBranchAdmin || isGuest;
  const isRealAdminOrStaff = Boolean(store?.currentUser && !['student', 'coach', 'viewer', 'branch_admin', 'guest'].includes(String(store.currentUser.role || '').toLowerCase().trim()) && !store?.isBranchAdmin?.());
  const isViewer = store?.currentUser?.role === 'viewer';
  const canPos = !isPortalRestricted && !previewMode && !isViewer && (!store?.hasPermission || (store.hasPermission('shop_pos') && (!store?.can || store.can('pos.sell'))));
  const canRecycle = !isPortalRestricted && !previewMode && !isViewer && (store?.can ? store.can('recycle.manage') : store?.currentUser?.role === 'admin');
  const canAlerts = !isGuest && (isStudent || isCoachPortal || !store?.hasPermission || store.hasPermission('customers'));
  const canUndoRedo = !isPortalRestricted && !previewMode && !isViewer;

  container.innerHTML = `
    <header class="erp-top-header ${isPortalRestricted ? 'is-portal-restricted' : ''} ${isBranchAdmin ? 'is-branch-admin' : ''}" style="height: 56px; padding: 0 1.25rem;">
      <div class="header-left-group" style="display: flex; align-items: center; gap: 0.75rem;">
        <button id="sidebar-hamburger-btn" class="header-toggle-btn" title="Toggle Navigation Sidebar" aria-label="Toggle navigation sidebar" style="width: 36px; height: 36px; padding: 0;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>

        ${!isPortalRestricted ? `
          <div class="header-search-bar" style="height: 38px; padding: 0 0.75rem 0 1rem; border-radius: 8px; display: flex; align-items: center; gap: 8px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input type="text" id="global-erp-search" placeholder="Search students, invoices, pages..." aria-label="Global ERP search" />
            <button type="button" id="header-cmdk-trigger" title="Open Command Palette (Ctrl+K)" aria-label="Open Command Palette" style="display:inline-flex;align-items:center;gap:3px;padding:2px 6px;border-radius:5px;border:1px solid var(--ds-border);background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0;">
              <span>Ctrl</span><span>K</span>
            </button>
          </div>
        ` : `
          <div class="pk-hdr-mobile-emblem" title="${isCoachPortal ? 'Coach Portal' : 'Student Portal'}" style="display:none;width:30px;height:30px;border-radius:9px;background:var(--ds-surface-2);border:1px solid var(--ds-border);align-items:center;justify-content:center;color:var(--ds-text);">
            ${Icon('chess-knight', { size: 15 })}
          </div>
          <div class="pk-hdr-portal-title" style="font-size:13px;font-weight:700;color:var(--ds-text);padding-left:4px;">${isCoachPortal ? 'Coach Portal' : isGuest ? 'Public Explorer' : 'Student Portal'}</div>
        `}
      </div>

      <div class="header-right-group" style="display: flex; align-items: center; gap: 0.65rem;">
        ${!isPortalRestricted ? (() => {
          const curTab = (typeof window !== 'undefined' && (window.__ncuActiveTab || String(window.location.hash || '').replace(/^#\/?/, '').split('?')[0])) || 'dashboard';
          const onMainMenu = !curTab || curTab === 'dashboard';
          return `
            <button id="header-exit-menu-btn" type="button" class="ds-btn ds-btn-secondary ds-btn-sm pk-exit-menu-btn ${onMainMenu ? 'is-on-main' : 'is-subpage'}" title="Exit current view and go to Main Menu (Dashboard)" aria-label="Exit to Main Menu">
              ${Icon('home', { size: 14 })}
              <span class="pk-exit-menu-label">${onMainMenu ? 'Main Menu' : 'Exit to Menu'}</span>
            </button>
          `;
        })() : ''}
        ${canPos ? `
          <button id="header-new-sale-btn" type="button" class="ds-btn ds-btn-primary ds-btn-sm" title="Open Fee Billing & Chess POS" aria-label="New Sale">
            ${Icon('plus', { size: 14 })}
            <span>New Sale</span>
          </button>
        ` : ''}
        ${isStudent ? `
          <a id="header-student-tournaments-btn" href="#/live" class="ncu-hdr-trn-purple-btn" title="Open Live Tournaments &amp; My Tournaments" aria-label="Tournaments">
            <span class="ncu-kq-stage" aria-hidden="true">
              <svg class="ncu-kq-king" width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                <path d="M11 2h2v2h2v2h-2v2.2c2.8.5 5 2.7 5 5.3 0 1.6-.7 3-1.9 4H7.9C6.7 16.5 6 15.1 6 13.5c0-2.6 2.2-4.8 5-5.3V6H9V4h2V2Zm-4 17h10v2H7v-2Z"/>
              </svg>
              <svg class="ncu-kq-queen" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="5" cy="7" r="1.8"/><circle cx="12" cy="5" r="1.8"/><circle cx="19" cy="7" r="1.8"/>
                <path d="M4.5 9.2 7.5 14l4.5-6.2L16.5 14l3-4.8-1.4 8.3H5.9L4.5 9.2ZM6 19h12v2H6v-2Z"/>
              </svg>
            </span>
            <span class="ncu-hdr-trn-label">Tournaments</span>
          </a>
          <span class="pk-hdr-role-pill" style="padding:3px 9px;border-radius:99px;background:rgba(37,99,235,0.16);border:1px solid rgba(37,99,235,0.4);color:#2563eb;font-size:10.5px;font-weight:800;letter-spacing:0.04em;white-space:nowrap;">STUDENT PORTAL</span>
        ` : isCoachPortal ? `
          <span class="pk-hdr-role-pill" style="padding:3px 9px;border-radius:99px;background:rgba(217,119,6,0.16);border:1px solid rgba(217,119,6,0.4);color:#d97706;font-size:10.5px;font-weight:800;letter-spacing:0.04em;white-space:nowrap;">COACH PORTAL</span>
        ` : isGuest ? `
          <span class="pk-hdr-role-pill" style="padding:3px 9px;border-radius:99px;background:rgba(100,116,139,0.14);border:1px solid rgba(100,116,139,0.38);color:var(--ds-text-muted,#475569);font-size:10.5px;font-weight:800;letter-spacing:0.04em;white-space:nowrap;">NOT LOGGED IN</span>
          <a href="https://wa.me/94761123832?text=${encodeURIComponent('Hello Nintavur Chess Union Support! I need assistance from the Public Explorer.')}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-secondary ds-btn-sm" style="white-space:nowrap;">
            ${Icon('phone', { size: 13 })}
            <span class="pk-exit-menu-label">Support 076 112 3832</span>
          </a>
          <button id="header-guest-login-btn" type="button" class="ds-btn ds-btn-primary ds-btn-sm" style="white-space:nowrap;font-weight:800;" title="Sign in to your Student, Coach, or Admin account">
            ${Icon('log-in', { size: 14 })}
            <span>Log In</span>
          </button>
        ` : isViewer ? `
          <span class="pk-hdr-role-pill" style="padding:3px 9px;border-radius:99px;background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.4);color:#d97706;font-size:10.5px;font-weight:800;letter-spacing:0.04em;white-space:nowrap;">VIEW ONLY</span>
        ` : ''}

        ${isRealAdminOrStaff ? (() => {
          const stuList = Array.isArray(store?.customers) ? store.customers : [];
          const coaList = Array.isArray(store?.coaches) ? store.coaches : [];
          return `
            <div id="header-view-as-wrap" style="position:relative;">
              ${previewMode ? `
                <button id="header-exit-view-as-btn" type="button" class="ds-btn ds-btn-sm" style="background:rgba(245,158,11,0.18);border-color:rgba(245,158,11,0.55);color:#f59e0b;font-weight:800;white-space:nowrap;" title="Return to Admin View" aria-label="Return to Admin View">
                  ${Icon('eye', { size: 14 })}
                  <span class="pk-exit-menu-label">Exit ${previewMode === 'coach' ? 'Coach' : 'Student'} View</span>
                </button>
              ` : `
                <button id="header-view-as-btn" type="button" class="ds-btn ds-btn-secondary ds-btn-sm" title="Preview UI as Student or Coach" aria-label="View Portal as Student or Coach" aria-expanded="false" style="white-space:nowrap;">
                  ${Icon('eye', { size: 14 })}
                  <span class="pk-exit-menu-label">View As</span>
                </button>
              `}
              <div id="header-view-as-popover" style="display:none;position:fixed;top:58px;right:16px;width:310px;max-width:calc(100vw - 24px);background:var(--ds-surface,#ffffff);border:1px solid var(--ds-border-strong,#cbd5e1);border-radius:14px;box-shadow:0 18px 44px rgba(0,0,0,0.28);z-index:1060;padding:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;border-bottom:1px solid var(--ds-border);margin-bottom:8px;">
                  <div>
                    <div style="font-size:13px;font-weight:800;color:var(--ds-text);">Portal UI Switcher</div>
                    <div style="font-size:11px;color:var(--ds-text-muted);">Preview how Students &amp; Coaches see the app</div>
                  </div>
                  <button type="button" id="header-view-as-close" class="ds-btn ds-btn-secondary ds-btn-sm" style="padding:3px 7px;min-height:24px;">${Icon('x', { size: 13 })}</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">View as Student</label>
                    <div style="display:flex;gap:6px;">
                      <select id="hdr-preview-student-sel" class="ds-select" style="height:32px;font-size:12px;flex:1;">
                        ${stuList.length === 0 ? '<option value="">No students yet</option>' : stuList.map(s => `<option value="${escapeHeaderHtml(s.id)}">${escapeHeaderHtml(s.name)} (${escapeHeaderHtml(s.studentNo || 'STU')})</option>`).join('')}
                      </select>
                      <button type="button" id="hdr-preview-student-go" class="ds-btn ds-btn-primary ds-btn-sm" ${stuList.length === 0 ? 'disabled' : ''}>Open</button>
                    </div>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">View as Coach</label>
                    <div style="display:flex;gap:6px;">
                      <select id="hdr-preview-coach-sel" class="ds-select" style="height:32px;font-size:12px;flex:1;">
                        ${coaList.length === 0 ? '<option value="">No coaches yet</option>' : coaList.map(c => `<option value="${escapeHeaderHtml(c.id)}">${escapeHeaderHtml(c.name)} (${escapeHeaderHtml(c.post || 'Coach')})</option>`).join('')}
                      </select>
                      <button type="button" id="hdr-preview-coach-go" class="ds-btn ds-btn-primary ds-btn-sm" ${coaList.length === 0 ? 'disabled' : ''}>Open</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          `;
        })() : ''}
        
        <!-- Merged Single Status Indicator (Online, Auto-Saved & Active Users) -->
        ${(() => {
          const onlineUsers = store && store.getOnlineUsers ? store.getOnlineUsers() : [];
          const activeCount = onlineUsers.filter(u => u.onlineStatus === 'online').length;
          const currentU = store && store.currentUser ? store.currentUser : {};
          const isStaffOrAdmin = currentU.role === 'super_admin' || currentU.role === 'admin';
          return `
            <div id="header-status-indicator-wrap" style="position: relative;">
              <button id="header-status-indicator-btn" 
                style="display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--ds-border); background: var(--ds-surface); cursor: pointer; transition: all 0.15s ease;" 
                title="System Status: ${isOnline ? (isCloudSynced ? 'Cloud Synced' : 'Online') : 'Offline'} · ${activeCount} Online · Click for details"
                aria-label="System status and active sessions indicator"
                aria-expanded="false">
                <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${isOnline ? '#22c55e' : '#f97316'}; box-shadow: 0 0 6px ${isOnline ? 'rgba(34,197,94,0.6)' : 'rgba(249,115,22,0.6)'}; flex-shrink: 0;"></span>
              </button>

              <!-- Status Popover -->
              <div id="status-details-popover" style="display: none; position: absolute; top: calc(100% + 8px); right: 0; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.18); width: 340px; z-index: 1001; padding: 0.85rem;">
                <div style="font-weight: 800; font-size: 0.82rem; color: #0f172a; margin-bottom: 0.65rem; padding-bottom: 0.45rem; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;">
                  <span style="display: flex; align-items: center; gap: 6px;">
                    <span style="width: 8px; height: 8px; border-radius: 50%; background: ${isOnline ? '#10b981' : '#f97316'}; display: inline-block;"></span>
                    <span>System Status & Cloud Sync</span>
                  </span>
                  <span style="font-size: 0.68rem; color: ${activeBadge.color}; font-weight: 700;">Live Engine</span>
                </div>

                <!-- Connectivity details -->
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; border-radius: 6px; background: #f8fafc; border: 1px solid #f1f5f9; margin-bottom: 0.45rem;">
                  <div style="display: flex; align-items: center; gap: 7px;">
                    <span style="width: 7px; height: 7px; border-radius: 50%; background: ${isOnline ? '#22c55e' : '#f97316'};"></span>
                    <div>
                      <div style="font-weight: 700; font-size: 0.78rem; color: #0f172a;">${isOnline ? 'Firebase Cloud Connected' : 'Offline Mode'}</div>
                      <div style="font-size: 0.68rem; color: #64748b;">${isOnline ? (isCloudSynced ? 'Realtime Firestore Cloud Replication' : 'Cloud Sync Active') : 'All records saved locally in IndexedDB'}</div>
                    </div>
                  </div>
                  <span style="font-size: 0.65rem; font-weight: 800; padding: 2px 6px; border-radius: 4px; background: ${isOnline ? '#dcfce7' : '#fed7aa'}; color: ${isOnline ? '#166534' : '#9a3412'};">
                    ${isOnline ? 'LIVE' : 'LOCAL'}
                  </span>
                </div>

                <!-- Auto-Save status -->
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; border-radius: 6px; background: #f8fafc; border: 1px solid #f1f5f9; margin-bottom: 0.55rem;">
                  <div style="display: flex; align-items: center; gap: 7px;">
                    ${isSaving ? `<svg class="animate-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--primary-blue)" stroke-width="2.5"><circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-linecap="round"></circle></svg>` : PREMIUM_ICONS.check(13, '#10b981')}
                    <div>
                      <div style="font-weight: 700; font-size: 0.78rem; color: #0f172a;">${isSaving ? 'Saving Changes...' : 'Auto-Save Engine'}</div>
                      <div style="font-size: 0.68rem; color: #64748b;">Continuous local snapshot & zero data loss</div>
                    </div>
                  </div>
                  <span style="font-size: 0.65rem; font-weight: 800; padding: 2px 6px; border-radius: 4px; background: #dcfce7; color: #166534;">AUTO</span>
                </div>

                <!-- Active users section -->
                <div style="font-weight: 700; font-size: 0.75rem; color: #475569; margin-bottom: 0.45rem; display: flex; justify-content: space-between; align-items: center;">
                  <span>Team Sessions (${activeCount} Online • ${onlineUsers.length - activeCount} Away)</span>
                  <span style="font-size: 0.68rem; color: #10b981; font-weight: 800;">● Live Real-Time</span>
                </div>
                <div style="display: flex; flex-direction: column; gap: 0.45rem; max-height: 180px; overflow-y: auto;">
                  ${(onlineUsers.length > 0 ? onlineUsers : [{ name: currentU.name || 'Nintavur Chess Admin', email: currentU.email || 'admin@nintavurchess.lk', role: currentU.role || 'admin', timeLabel: 'Online Now', onlineStatus: 'online', sessionDurationLabel: '< 1 min', todayDurationLabel: '< 1 min', startedAtFormatted: 'Just now', device: 'Windows PC', avatar: 'NC' }]).map(u => `
                    <div class="header-online-user-item" data-user-email="${u.email || ''}" title="Click to view online session timeline & time spent" style="display: flex; flex-direction: column; gap: 5px; padding: 7px 10px; border-radius: 8px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 4px rgba(0,0,0,0.03); cursor: pointer; transition: transform 0.15s ease, border-color 0.15s ease;">
                      <div style="display: flex; align-items: center; justify-content: space-between;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                          <div style="position: relative; width: 28px; height: 28px; border-radius: 8px; background: linear-gradient(135deg, #090f1d, #1e40af); color: #ffffff; font-weight: 800; font-size: 0.7rem; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 6px rgba(10, 42, 102, 0.25);">
                            ${u.avatar || (u.name || 'US').slice(0,2).toUpperCase()}
                            <span style="position: absolute; bottom: -1px; right: -1px; width: 8px; height: 8px; border-radius: 50%; background: ${u.onlineStatus === 'online' ? '#10b981' : '#f59e0b'}; border: 1.5px solid #ffffff;"></span>
                          </div>
                          <div>
                            <div style="font-weight: 800; font-size: 0.78rem; color: #0f172a; line-height: 1.1;">${u.name}</div>
                            <div style="font-size: 0.64rem; color: #64748b;">${u.email} • <strong style="text-transform: uppercase;">${u.role || 'user'}</strong></div>
                          </div>
                        </div>
                        <span style="font-size: 0.62rem; font-weight: 800; padding: 2px 7px; border-radius: 10px; background: ${u.onlineStatus === 'online' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)'}; color: ${u.onlineStatus === 'online' ? '#059669' : '#b45309'}; border: 1px solid ${u.onlineStatus === 'online' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}; white-space: nowrap; text-transform: uppercase; letter-spacing: 0.3px;">
                          ${u.onlineStatus === 'online' ? 'Active' : 'Away'}
                        </span>
                      </div>
                      <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.66rem; color: #475569; padding-top: 4px; border-top: 1px dashed #e2e8f0;">
                        <span style="color: #047857; font-weight: 700; display: inline-flex; align-items: center; gap: 3px;">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                          <span>24h: <strong>${u.active24hLabel || u.todayDurationLabel || '< 1 min'}</strong> <span style="color:#4338ca;">(${u.sessions24hCount || 1}x)</span></span>
                        </span>
                        <span style="display: inline-flex; align-items: center; gap: 3px; color: #1d68f0; font-weight: 700;">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                          <span>Session: <strong>${u.sessionDurationLabel || '< 1 min'}</strong></span>
                        </span>
                        <span style="color: #64748b;">${u.startedAtFormatted ? `Since ${u.startedAtFormatted}` : ''}</span>
                      </div>
                    </div>
                  `).join('')}
                </div>

                ${isStaffOrAdmin ? `
                  <div style="margin-top: 0.55rem; padding-top: 0.45rem; border-top: 1px solid #e2e8f0; text-align: center;">
                    <button id="popover-open-audit-btn" style="background: none; border: none; color: var(--primary-blue); font-size: 0.72rem; font-weight: 800; cursor: pointer; text-decoration: underline; display: inline-flex; align-items: center; gap: 4px;">
                      <span>Open Admin Activity & Security Monitor</span>
                      ${PREMIUM_ICONS.arrowRight(11, 'var(--primary-blue)')}
                    </button>
                  </div>
                ` : ''}
              </div>
            </div>
          `;
        })()}

        ${canUndoRedo ? `
          <!-- Quick Undo / Redo Toolbar (Icon-Only Buttons) -->
          <div style="display: flex; align-items: center; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; height: 34px;">
            <button id="header-undo-btn" title="Undo (Ctrl+Z)" aria-label="Undo" ${canUndo ? '' : 'disabled'} style="width: 32px; height: 100%; border: none; background: ${canUndo ? '#ffffff' : '#f8fafc'}; color: ${canUndo ? '#0f172a' : '#cbd5e1'}; cursor: ${canUndo ? 'pointer' : 'not-allowed'}; display: flex; align-items: center; justify-content: center;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>
            </button>
            <div style="width: 1px; height: 16px; background: #e2e8f0;"></div>
            <button id="header-redo-btn" title="Redo (Ctrl+Y)" aria-label="Redo" ${canRedo ? '' : 'disabled'} style="width: 32px; height: 100%; border: none; background: ${canRedo ? '#ffffff' : '#f8fafc'}; color: ${canRedo ? '#0f172a' : '#cbd5e1'}; cursor: ${canRedo ? 'pointer' : 'not-allowed'}; display: flex; align-items: center; justify-content: center;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg>
            </button>
          </div>
        ` : ''}

        ${canRecycle ? `
          <!-- Recycle Bin Button (Icon with Red Count Badge) -->
          <button id="header-recycle-bin-btn" class="erp-btn erp-btn-outline erp-btn-sm" title="Recycle Bin (Deleted Items)" aria-label="Recycle Bin" style="height: 34px; padding: 0 9px; border-color: ${binCount > 0 ? '#fca5a5' : '#e2e8f0'}; background: ${binCount > 0 ? '#fff1f2' : '#ffffff'}; color: ${binCount > 0 ? '#e11d48' : '#64748b'}; display: flex; align-items: center; gap: 4px; border-radius: 6px;">
            ${PREMIUM_ICONS.trash(15, binCount > 0 ? '#e11d48' : '#64748b')}
            ${binCount > 0 ? `<span style="background: #e11d48; color: #fff; font-size: 0.65rem; padding: 1px 5px; border-radius: 4px; font-weight: 800;">${binCount}</span>` : ''}
          </button>
        ` : ''}

        <!-- Notifications Bell (Upcoming Classes for Student/Coach · Academy Alerts & Feedback for Admin) -->
        ${!canAlerts ? '' : (() => {
          const isMemberAlerts = isStudent || isCoachPortal;
          if (isMemberAlerts) {
            const { todayIso, actor, upcomingClasses, adminReplies, adminNotices, goldenTickets, photoReminder, totalCount } = computeMemberNotifications(store, isStudent);
            return `
              ${isStudent ? `
                <button id="header-mobile-chat-btn" type="button" class="ncu-hdr-mobile-chat-btn" title="Feedback &amp; Admin Chat" aria-label="Chat">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  ${adminReplies.length > 0 ? `<span class="ncu-hdr-chat-badge">${adminReplies.length}</span>` : ''}
                </button>
              ` : ''}
              <div id="header-alerts-wrap" style="position: relative;">
                <button id="header-alerts-btn"
                  type="button"
                  style="position: relative; display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--ds-border); background: var(--ds-surface); color: var(--ds-text); cursor: pointer;"
                  title="Notifications: ${adminNotices.length} Announcements · ${upcomingClasses.length} Upcoming Classes · ${adminReplies.length} Admin Replies"
                  aria-label="Class and chat notifications"
                  aria-expanded="false">
                  ${Icon('bell', { size: 16 })}
                  <span id="header-alerts-badge" style="display: ${totalCount > 0 ? 'inline-flex' : 'none'}; position: absolute; top: -5px; right: -5px; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: #2563eb; color: #ffffff; font-size: 10px; font-weight: 800; align-items: center; justify-content: center; border: 1.5px solid var(--ds-bg, #090a0f); line-height: 1;">${totalCount}</span>
                </button>

                <div id="header-alerts-dropdown" style="display: none; position: fixed; top: 58px; right: 12px; width: 360px; max-width: calc(100vw - 24px); max-height: 76vh; overflow-y: auto; background: var(--ds-surface, #ffffff); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid var(--ds-border-strong, #cbd5e1); border-radius: 14px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); z-index: 1050; padding: 12px;">
                  <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 8px; border-bottom: 1px solid var(--ds-border);">
                    <div>
                      <div style="font-size: 13px; font-weight: 800; color: var(--ds-text);">Notifications &amp; Classes</div>
                      <div style="font-size: 11px; color: var(--ds-text-muted);">${adminNotices.length} Notices · ${upcomingClasses.length} Classes · ${adminReplies.length} Replies</div>
                    </div>
                    <button type="button" id="header-alerts-close-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="padding: 3px 7px; min-height: 24px;" aria-label="Close notifications">${Icon('x', { size: 13 })}</button>
                  </div>

                  ${totalCount === 0 ? `
                    <div style="padding: 18px 8px; text-align: center; font-size: 12px; color: var(--ds-text-muted);">
                      No notifications or upcoming class alerts right now for ${escapeHeaderHtml(actor?.branchName || 'your branch')}.
                    </div>
                  ` : `
                    ${photoReminder ? `
                      <div style="margin-top: 10px;">
                        <div style="font-size: 10.5px; font-weight: 800; color: #dc2626; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                          Profile Action Needed
                        </div>
                        <button type="button" id="hdr-alert-upload-photo-btn" style="width:100%;text-align:left;padding:9px 10px;border-radius:10px;background:rgba(239,68,68,0.10);border:1px solid rgba(239,68,68,0.35);display:flex;align-items:center;gap:9px;cursor:pointer;">
                          <span style="width:32px;height:32px;border-radius:9999px;background:#ef4444;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${Icon('camera', { size: 14 })}</span>
                          <div style="min-width:0;flex:1;">
                            <div style="font-size:12px;font-weight:700;color:var(--ds-text);">${escapeHeaderHtml(photoReminder.title)}</div>
                            <div style="font-size:11px;color:var(--ds-text-muted);">Upload your photo so your profile is complete</div>
                          </div>
                          <span style="font-size:10.5px;font-weight:700;color:#dc2626;flex-shrink:0;">Upload →</span>
                        </button>
                      </div>
                    ` : ''}
                    ${(goldenTickets || []).length > 0 ? `
                      <div style="margin-top: 10px;">
                        <div style="font-size: 10.5px; font-weight: 800; color: #d97706; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                          Golden Tickets (${goldenTickets.length})
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 6px;">
                          ${goldenTickets.slice(0, 5).map(t => `
                            <button type="button" class="ncu-gt-bell-item" data-gt-id="${escapeHeaderHtml(t.id)}" style="width:100%;text-align:left;padding:8px 10px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(217,119,6,0.38);display:flex;align-items:center;gap:9px;cursor:pointer;">
                              <span style="width:32px;height:32px;border-radius:9999px;background:linear-gradient(135deg,#f59e0b,#b45309);color:#ffffff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${Icon('ticket', { size: 15 })}</span>
                              <div style="min-width:0;flex:1;">
                                <div style="font-size:12px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(t.offerTitle || t.title || 'NCU Golden Ticket')}</div>
                                <div style="font-size:11px;color:var(--ds-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(resolveDisplayRecipientName(t, store))}${t.ticketCode ? ` · ${escapeHeaderHtml(t.ticketCode)}` : ''}</div>
                              </div>
                              <span style="font-size:10px;font-weight:700;color:#b45309;flex-shrink:0;">Download →</span>
                            </button>
                          `).join('')}
                        </div>
                      </div>
                    ` : ''}
                    ${adminNotices.length > 0 ? `
                      <div style="margin-top: 10px;">
                        <div style="font-size: 10.5px; font-weight: 800; color: #b45309; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                          Academy Announcements (${adminNotices.length})
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 6px;">
                          ${adminNotices.slice(0, 8).map(n => `
                            <button type="button" class="ncu-notif-bell-item" data-nid="${escapeHeaderHtml(n.id)}" style="width:100%;text-align:left;padding:8px 10px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;align-items:center;gap:9px;cursor:pointer;">
                              ${n.imageUrl
                                ? `<img src="${escapeHeaderHtml(n.imageUrl)}" alt="" style="width:36px;height:36px;border-radius:8px;object-fit:cover;flex-shrink:0;" />`
                                : `<span style="width:32px;height:32px;border-radius:9999px;background:var(--action-bg,#111113);color:var(--action-text,#fff);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${Icon('bell', { size: 14 })}</span>`
                              }
                              <div style="min-width:0;flex:1;">
                                <div style="font-size:12px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(n.title || 'Announcement')}</div>
                                <div style="font-size:11px;color:var(--ds-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(n.message || 'Tap to view card')}</div>
                              </div>
                              <span style="font-size:10px;font-weight:700;color:var(--info,#2456c9);flex-shrink:0;">View →</span>
                            </button>
                          `).join('')}
                        </div>
                      </div>
                    ` : ''}
                    ${upcomingClasses.length > 0 ? `
                      <div style="margin-top: 10px;">
                        <div style="font-size: 10.5px; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                          Upcoming Class Place &amp; Time (${upcomingClasses.length})
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 6px;">
                          ${upcomingClasses.slice(0, 8).map(cs => `
                            <div style="padding: 8px 10px; border-radius: 9px; background: var(--ds-surface-2); border: 1px solid ${cs.date === todayIso ? 'rgba(16,185,129,0.45)' : 'var(--ds-border)'};">
                              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                                <div style="font-size: 12px; font-weight: 800; color: var(--ds-text);">${escapeHeaderHtml(cs.groupName || 'Chess Class')}</div>
                                <span style="font-size:9.5px;font-weight:800;padding:1px 6px;border-radius:999px;background:${cs.date === todayIso ? 'rgba(16,185,129,0.16)' : 'rgba(37,99,235,0.14)'};color:${cs.date === todayIso ? '#059669' : '#2563eb'};">${cs.date === todayIso ? 'TODAY' : escapeHeaderHtml(cs.date || 'Recurring')}</span>
                              </div>
                              <div style="font-size: 11px; color: var(--ds-text-muted); margin-top: 3px;">
                                <strong>Place:</strong> ${escapeHeaderHtml(cs.branchName || actor?.branchName || 'Main Branch')}<br/>
                                <strong>Time:</strong> ${escapeHeaderHtml(cs.startTime || 'TBA')}${cs.endTime ? ` – ${escapeHeaderHtml(cs.endTime)}` : ''}
                              </div>
                            </div>
                          `).join('')}
                        </div>
                      </div>
                    ` : ''}
                    ${adminReplies.length > 0 ? `
                      <div style="margin-top: 12px;">
                        <div style="font-size: 10.5px; font-weight: 800; color: #059669; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                          Admin Feedback Replies (${adminReplies.length})
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 6px;">
                          ${adminReplies.slice(0, 5).map(fb => `
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:9px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                              <div style="min-width:0;flex:1;">
                                <div style="font-size:11.5px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(fb.subject || fb.category || 'Reply from Admin')}</div>
                                <div style="font-size:10.5px;color:#059669;font-weight:700;">Admin replied — tap to read &amp; chat</div>
                              </div>
                              <button type="button" class="hdr-alert-open-fb ds-btn ds-btn-secondary ds-btn-sm" style="padding:3px 8px;font-size:10.5px;min-height:24px;">Open</button>
                            </div>
                          `).join('')}
                        </div>
                      </div>
                    ` : ''}
                  `}
                </div>
              </div>
            `;
          }

          const { unpaidStudents, lowAttStudents, nameRequests, feedbackItems, adminNotices, goldenTickets, photoReminder, totalCount } = computeStudentAlertNotifications(store);
          return `
            <div id="header-alerts-wrap" style="position: relative;">
              <button id="header-alerts-btn"
                type="button"
                style="position: relative; display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--ds-border); background: var(--ds-surface); color: var(--ds-text); cursor: pointer;"
                title="Notifications: ${adminNotices.length} Announcements · ${feedbackItems.length} Feedback · ${nameRequests.length} Name Requests · ${unpaidStudents.length} Fee Due"
                aria-label="System notifications"
                aria-expanded="false">
                ${Icon('bell', { size: 16 })}
                <span id="header-alerts-badge" style="display: ${totalCount > 0 ? 'inline-flex' : 'none'}; position: absolute; top: -5px; right: -5px; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: #ef4444; color: #ffffff; font-size: 10px; font-weight: 800; align-items: center; justify-content: center; border: 1.5px solid var(--ds-bg, #090a0f); line-height: 1;">${totalCount}</span>
              </button>

              <div id="header-alerts-dropdown" style="display: none; position: fixed; top: 58px; right: 12px; width: 360px; max-width: calc(100vw - 24px); max-height: 76vh; overflow-y: auto; background: var(--ds-surface, #ffffff); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid var(--ds-border-strong, #cbd5e1); border-radius: 14px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); z-index: 1050; padding: 12px;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 8px; border-bottom: 1px solid var(--ds-border);">
                  <div>
                    <div style="font-size: 13px; font-weight: 800; color: var(--ds-text);">Academy Notifications</div>
                    <div style="font-size: 11px; color: var(--ds-text-muted);">${adminNotices.length} Notices · ${feedbackItems.length} Feedback · ${unpaidStudents.length} Due</div>
                  </div>
                  <button type="button" id="header-alerts-close-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="padding: 3px 7px; min-height: 24px;" aria-label="Close notifications">${Icon('x', { size: 13 })}</button>
                </div>

                ${totalCount === 0 ? `
                  <div style="padding: 18px 8px; text-align: center; font-size: 12px; color: var(--ds-text-muted);">
                    No pending feedback, name requests, fee dues, or attendance alerts.
                  </div>
                ` : `
                  ${photoReminder ? `
                    <div style="margin-top: 10px;">
                      <button type="button" id="hdr-alert-upload-photo-btn" style="width:100%;text-align:left;padding:9px 10px;border-radius:10px;background:rgba(239,68,68,0.10);border:1px solid rgba(239,68,68,0.35);display:flex;align-items:center;gap:9px;cursor:pointer;">
                        <span style="width:32px;height:32px;border-radius:9999px;background:#ef4444;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${Icon('camera', { size: 14 })}</span>
                        <div style="min-width:0;flex:1;">
                          <div style="font-size:12px;font-weight:700;color:var(--ds-text);">${escapeHeaderHtml(photoReminder.title)}</div>
                          <div style="font-size:11px;color:var(--ds-text-muted);">Upload your photo so your profile is complete</div>
                        </div>
                        <span style="font-size:10.5px;font-weight:700;color:#dc2626;flex-shrink:0;">Upload →</span>
                      </button>
                    </div>
                  ` : ''}
                  ${(goldenTickets || []).length > 0 ? `
                    <div style="margin-top: 10px;">
                      <div style="font-size: 10.5px; font-weight: 800; color: #d97706; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                        Golden Tickets &amp; Offers (${goldenTickets.length})
                      </div>
                      <div style="display: flex; flex-direction: column; gap: 6px;">
                        ${goldenTickets.slice(0, 5).map(t => `
                          <button type="button" class="ncu-gt-bell-item" data-gt-id="${escapeHeaderHtml(t.id)}" style="width:100%;text-align:left;padding:8px 10px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(217,119,6,0.38);display:flex;align-items:center;gap:9px;cursor:pointer;">
                            <span style="width:32px;height:32px;border-radius:9999px;background:linear-gradient(135deg,#f59e0b,#b45309);color:#ffffff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${Icon('ticket', { size: 15 })}</span>
                            <div style="min-width:0;flex:1;">
                              <div style="font-size:12px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(t.offerTitle || t.title || 'NCU Golden Ticket')}</div>
                              <div style="font-size:11px;color:var(--ds-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(resolveDisplayRecipientName(t, store))}${t.ticketCode ? ` · ${escapeHeaderHtml(t.ticketCode)}` : ''}</div>
                            </div>
                            <span style="font-size:10px;font-weight:700;color:#b45309;flex-shrink:0;">Download →</span>
                          </button>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                  ${adminNotices.length > 0 ? `
                    <div style="margin-top: 10px;">
                      <div style="font-size: 10.5px; font-weight: 800; color: #b45309; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                        Published Announcements (${adminNotices.length})
                      </div>
                      <div style="display: flex; flex-direction: column; gap: 6px;">
                        ${adminNotices.slice(0, 6).map(n => `
                          <button type="button" class="ncu-notif-bell-item" data-nid="${escapeHeaderHtml(n.id)}" style="width:100%;text-align:left;padding:8px 9px;border-radius:9px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;align-items:center;gap:8px;cursor:pointer;">
                            ${n.imageUrl ? `<img src="${escapeHeaderHtml(n.imageUrl)}" alt="" style="width:32px;height:32px;border-radius:7px;object-fit:cover;flex-shrink:0;" />` : ''}
                            <div style="min-width:0;flex:1;">
                              <div style="font-size:11.5px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(n.title || 'Announcement')}</div>
                              <div style="font-size:10.5px;color:var(--ds-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(n.message || '')}</div>
                            </div>
                          </button>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                  ${feedbackItems.length > 0 ? `
                    <div style="margin-top: 10px;">
                      <div style="font-size: 10.5px; font-weight: 800; color: #059669; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                        Feedback &amp; Chat Messages (${feedbackItems.length})
                      </div>
                      <div style="display: flex; flex-direction: column; gap: 6px;">
                        ${feedbackItems.slice(0, 5).map(fb => `
                          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 9px;border-radius:9px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                            <div style="min-width:0;flex:1;">
                              <div style="font-size:11.5px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">[${escapeHeaderHtml(fb.authorType || 'member')}] ${escapeHeaderHtml(fb.authorName || 'Member')}</div>
                              <div style="font-size:10.5px;color:var(--ds-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHeaderHtml(fb.category || 'Feedback')}: ${escapeHeaderHtml(fb.message || '')}</div>
                            </div>
                            <button type="button" class="hdr-alert-open-fb ds-btn ds-btn-secondary ds-btn-sm" style="padding:3px 8px;font-size:10.5px;min-height:24px;flex-shrink:0;">Reply</button>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                  ${nameRequests.length > 0 ? `
                    <div style="margin-top: 10px;">
                      <div style="font-size: 10.5px; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                        Name Change Requests (${nameRequests.length})
                      </div>
                      <div style="display: flex; flex-direction: column; gap: 6px;">
                        ${nameRequests.map(req => `
                          <div style="padding: 8px 9px; border-radius: 9px; background: var(--ds-surface-2); border: 1px solid var(--ds-border);">
                            <div style="font-size: 11.5px; font-weight: 700; color: var(--ds-text);">
                              <span style="text-transform:uppercase;font-size:9.5px;color:#2563eb;">[${escapeHeaderHtml(req.targetType || 'student')}]</span>
                              ${escapeHeaderHtml(req.currentName)} &rarr; <strong>${escapeHeaderHtml(req.requestedName)}</strong>
                            </div>
                            ${req.reason ? `<div style="font-size: 10.5px; color: var(--ds-text-muted); margin-top: 2px;">${escapeHeaderHtml(req.reason)}</div>` : ''}
                            <div style="display:flex;gap:6px;margin-top:6px;">
                              <button type="button" class="ncu-ncreq-approve ds-btn ds-btn-primary ds-btn-sm" data-req-id="${escapeHeaderHtml(req.id)}" style="padding:2px 8px;font-size:10.5px;min-height:24px;background:#059669;border-color:#059669;">Approve</button>
                              <button type="button" class="ncu-ncreq-reject ds-btn ds-btn-secondary ds-btn-sm" data-req-id="${escapeHeaderHtml(req.id)}" style="padding:2px 8px;font-size:10.5px;min-height:24px;color:#dc2626;">Reject</button>
                            </div>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                  ${unpaidStudents.length > 0 ? `
                    <div style="margin-top: 10px;">
                      <div style="font-size: 10.5px; font-weight: 800; color: #f59e0b; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                        Non-Paid / Fee Due (${unpaidStudents.length})
                      </div>
                      <div style="display: flex; flex-direction: column; gap: 6px;">
                        ${unpaidStudents.map(s => `
                          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 9px; border-radius: 9px; background: var(--ds-surface-2); border: 1px solid var(--ds-border);">
                            <div style="min-width: 0; flex: 1;">
                              <div style="font-size: 12px; font-weight: 700; color: var(--ds-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHeaderHtml(s.name)}</div>
                              <div style="font-size: 10.5px; color: var(--ds-text-muted);">${escapeHeaderHtml(s.branchName || 'Academy')} · Rs. ${(Number(s.monthlyFee) || 4500).toLocaleString()} Due</div>
                            </div>
                            <button type="button" class="hdr-alert-open-stu ds-btn ds-btn-secondary ds-btn-sm" data-stu="${escapeHeaderHtml(s.id)}" style="padding: 3px 8px; font-size: 10.5px; min-height: 24px; flex-shrink: 0;">View</button>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}

                  ${lowAttStudents.length > 0 ? `
                    <div style="margin-top: 12px;">
                      <div style="font-size: 10.5px; font-weight: 800; color: #ef4444; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                        Low Attendance &lt;75% (${lowAttStudents.length})
                      </div>
                      <div style="display: flex; flex-direction: column; gap: 6px;">
                        ${lowAttStudents.map(s => `
                          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 9px; border-radius: 9px; background: var(--ds-surface-2); border: 1px solid var(--ds-border);">
                            <div style="min-width: 0; flex: 1;">
                              <div style="font-size: 12px; font-weight: 700; color: var(--ds-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHeaderHtml(s.name)}</div>
                              <div style="font-size: 10.5px; color: #ef4444; font-weight: 700;">${Number(s.attendancePct)}% Attendance · ${escapeHeaderHtml(s.branchName || 'Academy')}</div>
                            </div>
                            <button type="button" class="hdr-alert-open-stu ds-btn ds-btn-secondary ds-btn-sm" data-stu="${escapeHeaderHtml(s.id)}" style="padding: 3px 8px; font-size: 10.5px; min-height: 24px; flex-shrink: 0;">View</button>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                `}
              </div>
            </div>
          `;
        })()}

        <!-- Light / Dark / System Segmented Control -->
        ${(() => {
          const pref = (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme-pref')) || 'system';
          return `
            <div class="ui-seg" role="radiogroup" aria-label="Color theme" style="padding:2px;">
              <button type="button" class="ui-seg-btn ${pref === 'light' ? 'is-active' : ''}" onclick="window.__ttsSetTheme && window.__ttsSetTheme('light')" title="Light theme" aria-checked="${pref === 'light'}" role="radio" style="padding:4px 9px;font-size:12px;">Light</button>
              <button type="button" class="ui-seg-btn ${pref === 'dark' ? 'is-active' : ''}" onclick="window.__ttsSetTheme && window.__ttsSetTheme('dark')" title="Dark theme" aria-checked="${pref === 'dark'}" role="radio" style="padding:4px 9px;font-size:12px;">Dark</button>
              <button type="button" class="ui-seg-btn ${pref === 'system' ? 'is-active' : ''}" onclick="window.__ttsSetTheme && window.__ttsSetTheme('system')" title="Match system theme" aria-checked="${pref === 'system'}" role="radio" style="padding:4px 9px;font-size:12px;">Auto</button>
            </div>
          `;
        })()}

        <!-- User Area: Avatar Only with Dropdown -->
        ${(() => {
          const currentUser = store && store.currentUser ? store.currentUser : { name: 'Nintavur Chess User', role: 'admin', avatar: 'NC' };
          const roleMap = {
            super_admin: 'Super Admin',
            admin: 'Admin',
            manager: 'Manager',
            coach: 'FIDE Coach',
            cashier: 'Cashier',
            stock_keeper: 'Stock Keeper',
            accountant: 'Accountant',
            viewer: 'Viewer (Read-Only)',
            guest: 'Global Public Explorer',
            student: 'Student'
          };
          const roleTitle = roleMap[String(currentUser.role || '').toLowerCase()] || 'Staff Member';
          const roleBg = currentUser.role === 'super_admin' ? '#f59e0b' : (currentUser.role === 'admin' ? '#2563eb' : (currentUser.role === 'student' ? '#0284c7' : (currentUser.role === 'cashier' ? '#10b981' : '#8b5cf6')));
          
          return `
            <div id="header-user-menu-wrap" style="position: relative;">
              <button id="header-user-avatar-btn" 
                style="background: transparent; border: none; padding: 0; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; flex-shrink: 0; transition: transform 0.15s ease;" 
                title="User Menu: ${currentUser.name} (${roleTitle})"
                aria-label="User profile menu"
                aria-expanded="false">
                ${currentUser.photoURL ? `
                  <img src="${currentUser.photoURL}" alt="${currentUser.name}" style="width: 30px; height: 30px; min-width: 30px; border-radius: 50%; object-fit: cover; border: 2px solid ${roleBg}; display: block;" />
                ` : `
                  <div class="user-avatar-circle" style="width: 30px; height: 30px; min-width: 30px; font-size: 0.72rem; background: ${roleBg}; color: #ffffff; font-weight: 800; border: 1.5px solid #ffffff; border-radius: 50%; box-shadow: 0 1px 3px rgba(0,0,0,0.15);">${currentUser.avatar || 'AD'}</div>
                `}
              </button>

              <!-- User Dropdown Menu -->
              <div id="header-user-dropdown" style="display: none; position: absolute; top: calc(100% + 8px); right: 0; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.18); width: 230px; z-index: 1000; padding: 0.75rem;">
                <div style="display: flex; align-items: center; gap: 0.6rem; padding-bottom: 0.65rem; border-bottom: 1px solid #f1f5f9;">
                  ${currentUser.photoURL ? `
                    <img src="${currentUser.photoURL}" alt="${currentUser.name}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover;" />
                  ` : `
                    <div style="width: 36px; height: 36px; border-radius: 50%; background: ${roleBg}; color: #ffffff; font-weight: 800; font-size: 0.85rem; display: flex; align-items: center; justify-content: center;">${currentUser.avatar || 'AD'}</div>
                  `}
                  <div style="min-width: 0; flex: 1;">
                    <div style="font-weight: 800; font-size: 0.84rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${currentUser.name}</div>
                    <div style="font-size: 0.7rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${currentUser.email || ''}</div>
                    <div style="margin-top: 3px;">
                      <span style="font-size: 0.65rem; font-weight: 800; background: ${roleBg}18; color: ${roleBg}; border: 1px solid ${roleBg}40; padding: 1px 6px; border-radius: 4px;">${roleTitle}</span>
                    </div>
                  </div>
                </div>

                <div style="padding-top: 0.5rem; display: flex; flex-direction: column; gap: 4px;">
                  <button type="button" id="user-menu-theme-btn" onclick="window.__ttsToggleTheme && window.__ttsToggleTheme(event)" style="width: 100%; text-align: left; background: none; border: none; padding: 8px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 600; color: var(--ds-text, #334155); cursor: pointer; display: flex; align-items: center; gap: 8px; min-height: 40px;">
                    ${isDark ? Icon('sun', { size: 15 }) : Icon('moon', { size: 15 })}
                    <span>Switch to ${isDark ? 'Light' : 'Dark'} Mode</span>
                  </button>
                  ${!isAppInstalled() ? `
                    <button type="button" id="user-menu-install-btn" style="width: 100%; text-align: left; background: none; border: none; padding: 8px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; color: var(--info, #2456c9); cursor: pointer; display: flex; align-items: center; gap: 8px; min-height: 40px;">
                      ${Icon('download', { size: 15 })}
                      <span>Install App Shortcut</span>
                    </button>
                  ` : ''}
                  ${!isPortalRestricted && store?.isSuperAdmin?.() && !store?.isBranchAdmin?.() ? `
                    <button type="button" id="user-menu-my-coach-btn" onclick="window.switchTab && window.switchTab('my_coach_view')" style="width: 100%; text-align: left; background: none; border: none; padding: 8px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; color: var(--info, #2456c9); cursor: pointer; display: flex; align-items: center; gap: 8px; min-height: 40px;">
                      ${Icon('user', { size: 15 })}
                      <span>My Coach & Quick Mark</span>
                    </button>
                  ` : ''}
                  ${!isPortalRestricted ? `
                    <button type="button" id="user-menu-home-btn" onclick="window.switchTab && window.switchTab('dashboard')" style="width: 100%; text-align: left; background: none; border: none; padding: 8px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 600; color: var(--ds-text, #334155); cursor: pointer; display: flex; align-items: center; gap: 8px; min-height: 40px;">
                      ${Icon('home', { size: 15 })}
                      <span>Dashboard Home</span>
                    </button>
                  ` : ''}
                  ${canPos ? `
                    <button type="button" id="user-menu-pos-btn" onclick="window.switchTab && window.switchTab('shop_pos')" style="width: 100%; text-align: left; background: none; border: none; padding: 8px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 600; color: var(--ds-text, #334155); cursor: pointer; display: flex; align-items: center; gap: 8px; min-height: 40px;">
                      ${Icon('plus', { size: 15 })}
                      <span>New Fee Bill / POS</span>
                    </button>
                  ` : ''}
                  ${isRealAdminOrStaff ? `
                    <button type="button" id="user-menu-viewas-btn" onclick="document.getElementById('header-view-as-btn')?.click(); document.getElementById('header-exit-view-as-btn')?.click();" style="width: 100%; text-align: left; background: none; border: none; padding: 8px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 600; color: var(--ds-text, #334155); cursor: pointer; display: flex; align-items: center; gap: 8px; min-height: 40px;">
                      ${Icon('eye', { size: 15 })}
                      <span>${previewMode ? 'Exit Portal Preview' : 'Preview Student / Coach UI'}</span>
                    </button>
                  ` : ''}
                  <div style="display:flex;align-items:center;gap:8px;padding:6px 10px;font-size:0.74rem;color:#64748b;border-top:1px solid #f1f5f9;margin-top:2px;">
                    <span style="width:8px;height:8px;border-radius:50%;background:${isOnline ? '#22c55e' : '#f97316'};display:inline-block;"></span>
                    <span>${isOnline ? (isCloudSynced ? 'Cloud Synced (D1)' : 'Online') : 'Offline Mode'}</span>
                  </div>
                  ${currentUser.authProvider === 'company' ? `
                    <button id="user-menu-change-pwd-btn" style="width: 100%; text-align: left; background: none; border: none; padding: 8px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 600; color: var(--ds-text, #334155); cursor: pointer; display: flex; align-items: center; gap: 8px; min-height: 40px; transition: background 0.15s ease;">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                      <span>Change Password</span>
                    </button>
                  ` : ''}

                  <button id="user-menu-logout-btn" style="width: 100%; text-align: left; background: none; border: none; padding: 8px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; color: ${isGuest ? 'var(--info, #2456c9)' : '#ef4444'}; cursor: pointer; display: flex; align-items: center; gap: 8px; min-height: 40px; transition: background 0.15s ease;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                    <span>${isGuest ? 'Log In to Account' : 'Sign Out / Lock'}</span>
                  </button>
                </div>
              </div>
            </div>
          `;
        })()}

      </div>
    </header>
  `;

  // Attach Toggle Sidebar Click
  const hamburgerBtn = container.querySelector('#sidebar-hamburger-btn');
  if (hamburgerBtn && onToggleSidebar) {
    hamburgerBtn.onclick = () => onToggleSidebar();
  }

  const mobileChatBtn = container.querySelector('#header-mobile-chat-btn');
  if (mobileChatBtn) {
    mobileChatBtn.onclick = () => {
      if (typeof window.switchTab === 'function') window.switchTab('feedback_chat');
      else window.location.hash = '#/feedback_chat';
    };
  }

  const homeBtn = container.querySelector('#header-home-btn');
  if (homeBtn) {
    homeBtn.onclick = () => {
      if (typeof window.switchTab === 'function') {
        window.switchTab('dashboard');
      } else {
        window.location.hash = '#/dashboard';
      }
    };
  }

  // Merged Status Indicator Popover Toggle
  const statusBtn = container.querySelector('#header-status-indicator-btn');
  const statusPopover = container.querySelector('#status-details-popover');
  const statusWrap = container.querySelector('#header-status-indicator-wrap');
  if (statusBtn && statusPopover && statusWrap) {
    statusBtn.onclick = (e) => {
      e.stopPropagation();
      const isVisible = statusPopover.style.display === 'block';
      statusPopover.style.display = isVisible ? 'none' : 'block';
      statusBtn.setAttribute('aria-expanded', !isVisible);
    };

    statusWrap.onmouseenter = () => {
      statusPopover.style.display = 'block';
      statusBtn.setAttribute('aria-expanded', 'true');
    };

    statusWrap.onmouseleave = () => {
      statusPopover.style.display = 'none';
      statusBtn.setAttribute('aria-expanded', 'false');
    };

    const handleStatusOutsideClick = (e) => {
      if (!container.isConnected) {
        document.removeEventListener('click', handleStatusOutsideClick);
        return;
      }
      if (!statusWrap.contains(e.target)) {
        statusPopover.style.display = 'none';
        statusBtn.setAttribute('aria-expanded', 'false');
      }
    };
    document.addEventListener('click', handleStatusOutsideClick);
  }

  // Open Admin Activity & Adoption Monitor from Status Popover
  container.querySelector('#popover-open-audit-btn')?.addEventListener('click', () => {
    if (statusPopover) statusPopover.style.display = 'none';
    if (typeof window.__navigateToTab === 'function') {
      window.__navigateToTab('activity_monitor');
    } else if (typeof window.switchTab === 'function') {
      window.switchTab('activity_monitor');
    }
  });

  // Online Team Members inside Popover -> open session history modal
  container.querySelectorAll('.header-online-user-item').forEach(item => {
    item.onclick = async (e) => {
      e.stopPropagation();
      const email = item.getAttribute('data-user-email');
      if (email) {
        const m = await import('./UserSessionHistoryModal.js');
        m.openUserSessionHistoryModal(store, email);
      }
    };
  });

  // User Profile Avatar Dropdown Toggle
  const userAvatarBtn = container.querySelector('#header-user-avatar-btn');
  const userDropdown = container.querySelector('#header-user-dropdown');
  if (userAvatarBtn && userDropdown) {
    userAvatarBtn.onclick = (e) => {
      e.stopPropagation();
      const isVisible = userDropdown.style.display === 'block';
      userDropdown.style.display = isVisible ? 'none' : 'block';
      userAvatarBtn.setAttribute('aria-expanded', !isVisible);
    };
    const handleUserOutsideClick = (e) => {
      if (!container.isConnected) {
        document.removeEventListener('click', handleUserOutsideClick);
        return;
      }
      if (!userDropdown.contains(e.target) && e.target !== userAvatarBtn && !userAvatarBtn.contains(e.target)) {
        userDropdown.style.display = 'none';
        userAvatarBtn.setAttribute('aria-expanded', 'false');
      }
    };
    document.addEventListener('click', handleUserOutsideClick);
  }

  // Install PWA App button from User Dropdown
  container.querySelector('#user-menu-install-btn')?.addEventListener('click', () => {
    if (userDropdown) userDropdown.style.display = 'none';
    triggerAppInstall();
  });

  // Change Password Modal from Dropdown
  const changePwdBtn = container.querySelector('#user-menu-change-pwd-btn');
  if (changePwdBtn && store) {
    changePwdBtn.onclick = async () => {
      if (userDropdown) userDropdown.style.display = 'none';
      const m = await import('./ChangePasswordModal.js');
      m.openChangePasswordModal(store, onRefreshView);
    };
  }

  // Logout Handlers (from dropdown and global header)
  const handleLogout = () => {
    if (confirm('Are you sure you want to sign out from the ERP terminal?')) {
      store.logoutUser();
      if (typeof onRefreshView === 'function') {
        onRefreshView();
      }
    }
  };

  const userLogoutBtn = container.querySelector('#user-menu-logout-btn');
  if (userLogoutBtn && store) {
    userLogoutBtn.onclick = handleLogout;
  }

  const legacyLogoutBtn = container.querySelector('#header-logout-btn');
  if (legacyLogoutBtn && store) {
    legacyLogoutBtn.onclick = handleLogout;
  }
  const guestLoginBtn = container.querySelector('#header-guest-login-btn');
  if (guestLoginBtn && store) {
    guestLoginBtn.onclick = handleLogout;
  }

  const searchInput = container.querySelector('#global-erp-search');
  if (searchInput && onSearch) {
    searchInput.oninput = (e) => onSearch(e.target.value);
  }

  const undoBtn = container.querySelector('#header-undo-btn');
  if (undoBtn && store) {
    undoBtn.onclick = () => {
      if (store.undo()) {
        if (onRefreshView) onRefreshView();
      }
    };
  }

  const redoBtn = container.querySelector('#header-redo-btn');
  if (redoBtn && store) {
    redoBtn.onclick = () => {
      if (store.redo()) {
        if (onRefreshView) onRefreshView();
      }
    };
  }

  const binBtn = container.querySelector('#header-recycle-bin-btn');
  if (binBtn && store) {
    binBtn.onclick = async () => {
      const m = await import('./RecycleBinModal.js');
      m.openRecycleBinModal(store, onRefreshView);
    };
  }

  // View As (Student / Coach) Preview Switcher
  const viewAsBtn = container.querySelector('#header-view-as-btn');
  const viewAsPop = container.querySelector('#header-view-as-popover');
  const exitViewAsBtn = container.querySelector('#header-exit-view-as-btn');
  if (exitViewAsBtn && store) {
    exitViewAsBtn.onclick = () => {
      store.clearViewAsPreview?.();
      if (typeof window.__exitViewAsPreview === 'function') window.__exitViewAsPreview();
    };
  }
  if (viewAsBtn && viewAsPop) {
    viewAsBtn.onclick = (e) => {
      e.stopPropagation();
      const open = viewAsPop.style.display === 'block';
      viewAsPop.style.display = open ? 'none' : 'block';
      viewAsBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
    };
    viewAsPop.querySelector('#header-view-as-close')?.addEventListener('click', () => {
      viewAsPop.style.display = 'none';
      viewAsBtn.setAttribute('aria-expanded', 'false');
    });
    viewAsPop.querySelector('#hdr-preview-student-go')?.addEventListener('click', () => {
      const sel = viewAsPop.querySelector('#hdr-preview-student-sel');
      const sid = sel?.value;
      const stuObj = (store.customers || []).find(s => s.id === sid);
      if (!stuObj) return;
      viewAsPop.style.display = 'none';
      store.setViewAsPreview?.({ mode: 'student', studentId: stuObj.id, name: stuObj.name });
      if (typeof window.__navigateToTab === 'function') window.__navigateToTab('student_portal');
    });
    viewAsPop.querySelector('#hdr-preview-coach-go')?.addEventListener('click', () => {
      const sel = viewAsPop.querySelector('#hdr-preview-coach-sel');
      const cid = sel?.value;
      const coaObj = (store.coaches || []).find(c => c.id === cid);
      if (!coaObj) return;
      viewAsPop.style.display = 'none';
      store.setViewAsPreview?.({ mode: 'coach', coachId: coaObj.id, name: coaObj.name });
      if (typeof window.__navigateToTab === 'function') window.__navigateToTab('coach_portal');
    });
    document.addEventListener('click', (ev) => {
      if (!container.isConnected) return;
      if (!viewAsPop.contains(ev.target) && ev.target !== viewAsBtn && !viewAsBtn.contains(ev.target)) {
        viewAsPop.style.display = 'none';
        viewAsBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Student Alerts Notification Bell Handler
  const alertsBtn = container.querySelector('#header-alerts-btn');
  const alertsDropdown = container.querySelector('#header-alerts-dropdown');
  const alertsCloseBtn = container.querySelector('#header-alerts-close-btn');
  if (alertsBtn && alertsDropdown) {
    alertsBtn.onclick = (e) => {
      e.stopPropagation();
      const isOpen = alertsDropdown.style.display === 'block';
      alertsDropdown.style.display = isOpen ? 'none' : 'block';
      alertsBtn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    };
    alertsCloseBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      alertsDropdown.style.display = 'none';
      alertsBtn.setAttribute('aria-expanded', 'false');
    });
    alertsDropdown.querySelector('#hdr-alert-upload-photo-btn')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      alertsDropdown.style.display = 'none';
      alertsBtn.setAttribute('aria-expanded', 'false');
      const isStu = Boolean(store?.isStudent?.() || store?.viewAsPreview?.mode === 'student');
      const actor = isStu ? store?.getMyStudentProfile?.() : store?.getMyCoachProfile?.();
      if (actor) {
        openPortalEditProfileModal({
          type: isStu ? 'student' : 'coach',
          record: actor,
          store,
          onSaved: () => { if (typeof onRefreshView === 'function') onRefreshView(); }
        });
      }
    });
    alertsDropdown.querySelectorAll('.ncu-notif-bell-item[data-nid]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        alertsDropdown.style.display = 'none';
        alertsBtn.setAttribute('aria-expanded', 'false');
        const n = (Array.isArray(store?.notifications) ? store.notifications : []).find(x => String(x?.id) === String(btn.dataset.nid));
        if (n) {
          openNotificationGlassCard(n, { userEmail: store?.currentUser?.email || '', markSeen: true });
        }
      });
    });
    alertsDropdown.querySelectorAll('.ncu-gt-bell-item[data-gt-id]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        alertsDropdown.style.display = 'none';
        alertsBtn.setAttribute('aria-expanded', 'false');
        const allowedTickets = typeof store?.getActiveGoldenTicketsForUser === 'function'
          ? store.getActiveGoldenTicketsForUser()
          : [];
        const t = allowedTickets.find(x => String(x?.id) === String(btn.dataset.gtId));
        if (t) {
          openGoldenTicketPopup(t, { store, markSeen: true });
        }
      });
    });
    alertsDropdown.querySelectorAll('.hdr-alert-open-stu').forEach(btn => {
      btn.addEventListener('click', () => {
        alertsDropdown.style.display = 'none';
        alertsBtn.setAttribute('aria-expanded', 'false');
        if (typeof window.__navigateToTab === 'function') {
          window.__navigateToTab('customers', { studentId: btn.dataset.stu });
        }
      });
    });
    alertsDropdown.querySelectorAll('.hdr-alert-open-fb').forEach(btn => {
      btn.addEventListener('click', () => {
        alertsDropdown.style.display = 'none';
        alertsBtn.setAttribute('aria-expanded', 'false');
        if (typeof window.__navigateToTab === 'function') {
          window.__navigateToTab('feedback_chat');
        }
      });
    });
    bindAdminNameRequestsHandlers(alertsDropdown, store, () => {
      alertsDropdown.style.display = 'none';
      if (typeof onRefreshView === 'function') onRefreshView();
    });
    document.addEventListener('click', (ev) => {
      if (!alertsDropdown.contains(ev.target) && ev.target !== alertsBtn && !alertsBtn.contains(ev.target)) {
        alertsDropdown.style.display = 'none';
        alertsBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Animated Dark / Light Mode Toggle Click Handler
  const themeToggleBtn = container.querySelector('#header-theme-toggle-btn');
  if (themeToggleBtn) {
    themeToggleBtn.onclick = (e) => {
      if (typeof window !== 'undefined' && typeof window.__ttsToggleTheme === 'function') {
        window.__ttsToggleTheme(e);
        return;
      }

      const activeTheme = document.documentElement.getAttribute('data-theme') || 'dark';
      const targetTheme = activeTheme === 'dark' ? 'light' : 'dark';

      document.documentElement.setAttribute('data-theme', targetTheme);
      if (targetTheme === 'dark') {
        document.documentElement.classList.add('dark-theme');
        document.body?.classList.add('dark-theme');
      } else {
        document.documentElement.classList.remove('dark-theme');
        document.body?.classList.remove('dark-theme');
      }

      try {
        localStorage.setItem('tts_theme_mode', targetTheme);
      } catch (err) {}

      window.dispatchEvent(new CustomEvent('tts-theme-changed', { detail: { theme: targetTheme } }));

      // Re-render header to refresh theme button and active states
      renderTopHeader(container, onToggleSidebar, onSearch, store, onRefreshView);
      if (typeof onRefreshView === 'function') {
        onRefreshView();
      }
    };
  }

  const exitMenuBtn = container.querySelector('#header-exit-menu-btn');
  if (exitMenuBtn) {
    exitMenuBtn.onclick = () => {
      document.getElementById('sp-fee-popover-backdrop')?.remove();
      document.getElementById('sp-pin-modal-backdrop')?.remove();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ncu-exit-to-main-menu'));
        if (window.__navigateToTab) {
          window.__navigateToTab('dashboard');
        }
      }
    };
  }

  const newSaleBtn = container.querySelector('#header-new-sale-btn');
  if (newSaleBtn) {
    newSaleBtn.onclick = () => {
      if (typeof window !== 'undefined' && window.__navigateToTab) {
        window.__navigateToTab('shop_pos');
      }
    };
  }

  const cmdkTrigger = container.querySelector('#header-cmdk-trigger');
  if (cmdkTrigger) {
    cmdkTrigger.onclick = () => {
      openCommandPalette(store, (tab, opts) => {
        if (typeof window !== 'undefined' && window.__navigateToTab) {
          window.__navigateToTab(tab, opts);
        }
      });
    };
  }

  // Attach global keyboard shortcuts (Ctrl+K, Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z) once
  if (!keyboardListenerAttached && typeof window !== 'undefined') {
    keyboardListenerAttached = true;
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (store?.isStudent?.() || store?.isCoach?.() || store?.viewAsPreview) return;
        e.preventDefault();
        openCommandPalette(store, (tab, opts) => {
          if (typeof window !== 'undefined' && window.__navigateToTab) {
            window.__navigateToTab(tab, opts);
          }
        });
        return;
      }

      const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (store?.isViewer?.() || store?.isStudent?.()) return;
        if (e.shiftKey) {
          if (store && store.redo()) {
            e.preventDefault();
            if (onRefreshView) onRefreshView();
          }
        } else {
          if (store && store.undo()) {
            e.preventDefault();
            if (onRefreshView) onRefreshView();
          }
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (store?.isViewer?.() || store?.isStudent?.()) return;
        if (store && store.redo()) {
          e.preventDefault();
          if (onRefreshView) onRefreshView();
        }
      }
    });
  }
}


/**
 * In-Place Top Header Dynamic Patch (Zero DOM tearing, Zero Profile Avatar Blinking)
 */
export function updateTopHeader(container, store) {
  if (!container) return;
  const header = container.querySelector('.erp-top-header');
  if (!header) {
    renderTopHeader(container, null, null, store);
    return;
  }

  // 0. Update Exit to Main Menu button state
  const exitMenuBtn = header.querySelector('#header-exit-menu-btn');
  if (exitMenuBtn) {
    const curTab = (typeof window !== 'undefined' && (window.__ncuActiveTab || String(window.location.hash || '').replace(/^#\/?/, '').split('?')[0])) || 'dashboard';
    const onMainMenu = !curTab || curTab === 'dashboard';
    exitMenuBtn.classList.toggle('is-on-main', onMainMenu);
    exitMenuBtn.classList.toggle('is-subpage', !onMainMenu);
    const lbl = exitMenuBtn.querySelector('.pk-exit-menu-label');
    if (lbl) lbl.textContent = onMainMenu ? 'Main Menu' : 'Exit to Menu';
  }

  // 1. Update online status pill without re-creating DOM
  const isOnline = store ? store.isOnline : true;
  const isCloudSynced = store ? store.isCloudSynced : false;
  const onlineUsers = store && store.getOnlineUsers ? store.getOnlineUsers() : [];
  const activeCount = onlineUsers.filter(u => u.onlineStatus === 'online').length;
  
  const statusBtn = header.querySelector('#header-status-indicator-btn');
  if (statusBtn) {
    statusBtn.title = `System Status: ${isOnline ? (isCloudSynced ? 'Cloud Synced' : 'Online') : 'Offline'} · ${activeCount} Online · Click for details`;
    statusBtn.style.borderColor = isOnline ? '#bbf7d0' : '#fed7aa';
    statusBtn.style.background = isOnline ? '#f0fdf4' : '#fff7ed';
    statusBtn.style.color = isOnline ? '#166534' : '#9a3412';
    
    const dot = statusBtn.querySelector('span:first-child');
    if (dot) {
      dot.style.background = isOnline ? '#22c55e' : '#f97316';
      dot.style.boxShadow = `0 0 6px ${isOnline ? 'rgba(34,197,94,0.6)' : 'rgba(249,115,22,0.6)'}`;
    }
  }

  // 2. Update recycle bin badge
  const binCount = store && store.recycleBin ? store.recycleBin.length : 0;
  const binBtn = header.querySelector('#recycle-bin-top-header-btn');
  if (binBtn) {
    const existingBadge = binBtn.querySelector('span');
    if (binCount > 0) {
      if (existingBadge) {
        existingBadge.textContent = String(binCount);
      } else {
        binBtn.insertAdjacentHTML('beforeend', `<span style="background: #e11d48; color: #fff; font-size: 0.65rem; padding: 1px 5px; border-radius: 4px; font-weight: 800;">${binCount}</span>`);
      }
    } else if (existingBadge) {
      existingBadge.remove();
    }
  }

  // 3. Update Undo / Redo buttons
  const undoBtn = header.querySelector('#header-undo-btn');
  if (undoBtn) {
    const canUndo = store ? store.canUndo() : false;
    undoBtn.disabled = !canUndo;
    undoBtn.style.opacity = canUndo ? '1' : '0.4';
    undoBtn.style.cursor = canUndo ? 'pointer' : 'not-allowed';
  }
  const redoBtn = header.querySelector('#header-redo-btn');
  if (redoBtn) {
    const canRedo = store ? store.canRedo() : false;
    redoBtn.disabled = !canRedo;
    redoBtn.style.opacity = canRedo ? '1' : '0.4';
    redoBtn.style.cursor = canRedo ? 'pointer' : 'not-allowed';
  }

  // 4. Update avatar ONLY IF photo URL changed
  const avatarWrap = header.querySelector('#header-user-avatar-btn');
  if (avatarWrap && store.currentUser) {
    const currentImg = avatarWrap.querySelector('img');
    const newPhoto = store.currentUser.photoURL || '';
    if (newPhoto) {
      if (!currentImg) {
        avatarWrap.innerHTML = `<img src="${newPhoto}" alt="${store.currentUser.name || 'User'}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 2px solid #2563eb;" />`;
      } else if (currentImg.src !== newPhoto) {
        currentImg.src = newPhoto;
      }
    }
  }

  // 5. Update Notifications Bell Badge (Upcoming Classes for Member vs Admin Alerts)
  const alertsBadge = header.querySelector('#header-alerts-badge');
  const alertsBtnEl = header.querySelector('#header-alerts-btn');
  if (alertsBadge && store) {
    const pMode = store?.viewAsPreview?.mode || '';
    const isStu = pMode === 'student' || (!pMode && Boolean(store?.isStudent?.() || store?.currentUser?.role === 'student'));
    const isCoa = pMode === 'coach' || (!pMode && Boolean(store?.isCoach?.() || store?.currentUser?.role === 'coach'));
    if (isStu || isCoa) {
      const { upcomingClasses, adminReplies, totalCount } = computeMemberNotifications(store, isStu);
      alertsBadge.textContent = String(totalCount);
      alertsBadge.style.display = totalCount > 0 ? 'inline-flex' : 'none';
      if (alertsBtnEl) {
        alertsBtnEl.title = `Notifications: ${upcomingClasses.length} Upcoming Classes · ${adminReplies.length} Admin Replies`;
      }
    } else {
      const { unpaidStudents, lowAttStudents, feedbackItems, totalCount } = computeStudentAlertNotifications(store);
      alertsBadge.textContent = String(totalCount);
      alertsBadge.style.display = totalCount > 0 ? 'inline-flex' : 'none';
      if (alertsBtnEl) {
        alertsBtnEl.title = `Notifications: ${feedbackItems.length} Feedback · ${unpaidStudents.length} Fee Due · ${lowAttStudents.length} Low Attendance (<75%)`;
      }
    }
  }
}
