// ==========================================================================
// NINTAVUR CHESS UNION — ADMIN USER ACTIVITY, GOOGLE LOGIN & ADOPTION MONITOR
// Tracks: Who signed in • Exact Google Account Email • Joined & First/Last Seen Time
// Every Page Seen ("what he saw") • Live Actions • Academy-Wide Adoption Analytics
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, renderEmptyState } from '../utils/uiSystem.js';
import { cloudflareFetchActivityMonitor, isCloudflareConfigured } from '../store/cloudflareService.js';

let activeMonitorTab = 'people'; // 'people' | 'timeline' | 'adoption'
let roleFilter = 'ALL'; // 'ALL' | 'student' | 'coach' | 'admin'
let statusFilter = 'ALL'; // 'ALL' | 'today' | 'adopted' | 'pending'
let searchQuery = '';
let timelineEventFilter = 'ALL'; // 'ALL' | 'login' | 'page_view' | 'action'
let timelineEmailFilter = 'ALL';
let inspectedUserEmail = null;

let cachedMonitorData = null;
let lastFetchedAt = 0;

function formatExactStamp(isoStr) {
  if (!isoStr) return 'Never';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr).slice(0, 19).replace('T', ' ');
  return d.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function getRoleBadgeHtml(role = 'viewer') {
  const r = String(role || 'viewer').toLowerCase();
  if (r === 'admin' || r === 'super_admin') {
    return '<span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(139,92,246,0.14);color:#7c3aed;border:1px solid rgba(139,92,246,0.35);text-transform:uppercase;">Admin</span>';
  }
  if (r === 'coach') {
    return '<span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(245,158,11,0.14);color:#d97706;border:1px solid rgba(245,158,11,0.35);text-transform:uppercase;">Coach</span>';
  }
  if (r === 'student') {
    return '<span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(37,99,235,0.14);color:#2563eb;border:1px solid rgba(37,99,235,0.35);text-transform:uppercase;">Student</span>';
  }
  return `<span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:var(--ds-surface-2);color:var(--ds-text-muted);border:1px solid var(--ds-border);text-transform:uppercase;">${escapeHtml(r)}</span>`;
}

function getEventBadgeHtml(evtType = 'page_view') {
  if (evtType === 'login') {
    return '<span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(16,185,129,0.14);color:#059669;border:1px solid rgba(16,185,129,0.35);text-transform:uppercase;">Sign-In</span>';
  }
  if (evtType === 'action') {
    return '<span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(245,158,11,0.14);color:#d97706;border:1px solid rgba(245,158,11,0.35);text-transform:uppercase;">Activity</span>';
  }
  return '<span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(37,99,235,0.14);color:#2563eb;border:1px solid rgba(37,99,235,0.35);text-transform:uppercase;">Page Seen</span>';
}

function buildFallbackMonitorFromStore(store) {
  const users = Array.isArray(store?.users) ? store.users : [];
  const auditLogs = Array.isArray(store?.auditLogs) ? store.auditLogs : [];
  const presences = store?.userPresences || {};
  const todayIso = new Date().toISOString().slice(0, 10);

  const usersSummary = users.map(u => {
    const em = String(u.email || '').toLowerCase().trim();
    const p = presences[em] || {};
    const myLogs = auditLogs.filter(l => String(l.userEmail || '').toLowerCase().trim() === em);
    const lastTs = p.lastActive ? new Date(p.lastActive).toISOString() : (myLogs[0]?.timestamp || '');
    const firstTs = p.loginTime ? new Date(p.loginTime).toISOString() : (myLogs[myLogs.length - 1]?.timestamp || '');
    const hasSignedIn = Boolean(firstTs || myLogs.length > 0);
    return {
      email: em,
      userId: u.id || '',
      name: u.name || em.split('@')[0],
      role: u.role || 'viewer',
      allowGoogle: u.allow_google !== false,
      active: u.active !== false,
      branchName: '',
      linkedCode: '',
      joinedAt: u.createdAt || u.created_at || '',
      firstLoginAt: firstTs,
      lastSeenAt: lastTs,
      lastAuthProvider: u.allow_google === false ? 'password' : 'google',
      lastDevice: p.device || 'Browser',
      lastIp: '',
      lastCountry: 'LK',
      loginCount: myLogs.filter(l => l.actionType === 'USER_LOGIN').length,
      pageViewsCount: 0,
      actionsCount: myLogs.length,
      pagesVisited: [],
      recentActions: myLogs.slice(0, 10).map(l => ({ actionName: l.actionType, detail: l.details, createdAt: l.timestamp })),
      hasSignedIn,
      activeToday: Boolean(lastTs && lastTs.slice(0, 10) === todayIso),
      activeLast7d: hasSignedIn
    };
  });

  const adopted = usersSummary.filter(u => u.hasSignedIn).length;
  return {
    ok: true,
    isLocalFallback: true,
    adoptionMetrics: {
      registeredAccounts: usersSummary.length,
      adoptedAccounts: adopted,
      overallAdoptionPct: usersSummary.length > 0 ? Math.round((adopted / usersSummary.length) * 100) : 0,
      activeTodayCount: usersSummary.filter(u => u.activeToday).length,
      active7dCount: adopted,
      googleAdoptedCount: usersSummary.filter(u => u.hasSignedIn && u.lastAuthProvider === 'google').length,
      totalPageViews: 0,
      totalActions: auditLogs.length,
      totalLogins: auditLogs.filter(l => l.actionType === 'USER_LOGIN').length,
      roleStats: ['student', 'coach', 'admin'].map(r => {
        const sub = usersSummary.filter(u => r === 'admin' ? !['student', 'coach'].includes(u.role) : u.role === r);
        const sIn = sub.filter(u => u.hasSignedIn).length;
        return { role: r, total: sub.length, adopted: sIn, adoptionPct: sub.length > 0 ? Math.round((sIn / sub.length) * 100) : 0 };
      })
    },
    featureStats: [],
    usersSummary,
    recentLogs: auditLogs.slice(0, 150).map(l => ({
      id: l.id,
      email: l.userEmail || '',
      user_name: l.userName || '',
      role: l.userRole || 'user',
      auth_provider: 'session',
      event_type: l.actionType === 'USER_LOGIN' ? 'login' : 'action',
      page_id: l.category || '',
      page_label: l.category || '',
      action_name: l.actionType || '',
      detail: l.details || '',
      device: '',
      country: 'LK',
      created_at: l.timestamp || ''
    })),
    ts: new Date().toISOString()
  };
}

export async function renderActivityMonitorView(container, store) {
  if (!container || !store) return;

  const paintLoadingFrame = () => {
    container.innerHTML = `
      <div style="padding:18px 20px;max-width:1360px;margin:0 auto;">
        <div class="ds-card" style="padding:28px;text-align:center;">
          <div style="font-size:15px;font-weight:800;color:var(--ds-text);">Loading Live Activity, Google Accounts &amp; Adoption Telemetry...</div>
          <div class="ds-caption" style="margin-top:4px;">Fetching real-time logs from Cloudflare D1</div>
        </div>
      </div>
    `;
  };

  if (!cachedMonitorData || (Date.now() - lastFetchedAt) > 15000) {
    if (!cachedMonitorData) paintLoadingFrame();
    try {
      if (isCloudflareConfigured()) {
        const fresh = await cloudflareFetchActivityMonitor();
        if (fresh?.ok) {
          cachedMonitorData = fresh;
          lastFetchedAt = Date.now();
        }
      }
    } catch (err) {
      console.warn('[ActivityMonitor] D1 fetch notice:', err?.message || err);
    }
    if (!cachedMonitorData) {
      cachedMonitorData = buildFallbackMonitorFromStore(store);
    }
  }

  const data = cachedMonitorData;
  const metrics = data.adoptionMetrics || {};
  const allUsers = Array.isArray(data.usersSummary) ? data.usersSummary : [];
  const allLogs = Array.isArray(data.recentLogs) ? data.recentLogs : [];
  const featureStats = Array.isArray(data.featureStats) ? data.featureStats : [];

  const q = searchQuery.trim().toLowerCase();
  const filteredUsers = allUsers.filter(u => {
    if (roleFilter === 'student' && u.role !== 'student') return false;
    if (roleFilter === 'coach' && u.role !== 'coach') return false;
    if (roleFilter === 'admin' && ['student', 'coach'].includes(u.role)) return false;
    if (statusFilter === 'today' && !u.activeToday) return false;
    if (statusFilter === 'adopted' && !u.hasSignedIn) return false;
    if (statusFilter === 'pending' && u.hasSignedIn) return false;
    if (q) {
      const hay = `${u.name || ''} ${u.email || ''} ${u.branchName || ''} ${u.linkedCode || ''} ${u.role || ''} ${(u.pagesVisited || []).map(p => p.label).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredLogs = allLogs.filter(ev => {
    if (timelineEventFilter !== 'ALL' && ev.event_type !== timelineEventFilter) return false;
    if (timelineEmailFilter !== 'ALL' && String(ev.email || '').toLowerCase() !== timelineEmailFilter) return false;
    if (q) {
      const hay = `${ev.user_name || ''} ${ev.email || ''} ${ev.page_label || ''} ${ev.page_id || ''} ${ev.action_name || ''} ${ev.detail || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const inspectedUser = inspectedUserEmail ? allUsers.find(u => u.email === inspectedUserEmail) : null;
  const inspectedLogs = inspectedUserEmail ? allLogs.filter(ev => String(ev.email || '').toLowerCase() === inspectedUserEmail) : [];
  const unadoptedUsers = allUsers.filter(u => !u.hasSignedIn);

  container.innerHTML = `
    <style>
      .ncu-am-root { padding: 14px 18px 64px; width: 100%; max-width: 1380px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; box-sizing: border-box; overflow-x: hidden; }
      .ncu-am-root > * { min-width: 0; max-width: 100%; box-sizing: border-box; }
      .ncu-am-kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; width: 100%; }
      .ncu-am-kpi { padding: 14px 16px; border-radius: 14px; border: 1px solid var(--ds-border); background: var(--ds-surface); display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .ncu-am-table-wrap { width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; border: 1px solid var(--ds-border); border-radius: 12px; }
      .ncu-am-table { width: 100%; border-collapse: collapse; min-width: 860px; font-size: 12.5px; }
      .ncu-am-table th { text-align: left; padding: 10px 12px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: var(--ds-text-muted); background: var(--ds-surface-2); border-bottom: 1px solid var(--ds-border); }
      .ncu-am-table td { padding: 11px 12px; border-bottom: 1px solid var(--ds-border); vertical-align: top; color: var(--ds-text); }
      .ncu-am-table tr:last-child td { border-bottom: none; }
      .ncu-am-pill { padding: 6px 13px; border-radius: 999px; font-size: 12px; font-weight: 700; border: 1px solid var(--ds-border); background: var(--ds-surface-2); color: var(--ds-text-muted); cursor: pointer; }
      .ncu-am-pill.is-active { background: var(--ds-accent, #2563eb); color: #ffffff; border-color: var(--ds-accent, #2563eb); }
      @media (max-width: 1080px) { .ncu-am-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
      @media (max-width: 768px) {
        .ncu-am-root { padding: 10px 8px 84px !important; }
        .ncu-am-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 8px; }
      }
    </style>

    <div class="ncu-am-root">
      <!-- Header -->
      <section style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;">
        <div>
          <h1 style="margin:0;font-size:22px;font-weight:900;color:var(--ds-text);">User Activity, Google Sign-In &amp; Adoption Monitor</h1>
          <p class="ds-caption" style="margin:3px 0 0;">
            Track which person signed in with which Google email address, exact join/sign-in timestamps, every page viewed, live actions, and academy-wide adoption.
          </p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="am-refresh-btn" class="ds-btn ds-btn-primary ds-btn-sm">
            ${Icon('refresh', { size: 14 })}<span>Refresh Live Logs</span>
          </button>
          <button type="button" id="am-export-csv-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
            ${Icon('download', { size: 14 })}<span>Export Activity CSV</span>
          </button>
        </div>
      </section>

      <!-- 5 Adoption & Monitoring KPI Cards -->
      <section class="ncu-am-kpis">
        <div class="ncu-am-kpi">
          <div class="ds-caption" style="font-weight:700;text-transform:uppercase;">System Adoption</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:#10b981;">${Number(metrics.overallAdoptionPct || 0)}%</div>
          <div class="ds-caption ds-num">${Number(metrics.adoptedAccounts || 0)} of ${Number(metrics.registeredAccounts || 0)} accounts signed in</div>
        </div>
        <div class="ncu-am-kpi">
          <div class="ds-caption" style="font-weight:700;text-transform:uppercase;">Google Accounts</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:#2563eb;">${Number(metrics.googleAdoptedCount || 0)}</div>
          <div class="ds-caption">Active users via Google Sign-In</div>
        </div>
        <div class="ncu-am-kpi">
          <div class="ds-caption" style="font-weight:700;text-transform:uppercase;">Active Today / 7d</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:#7c3aed;">${Number(metrics.activeTodayCount || 0)} <span style="font-size:13px;font-weight:700;color:var(--ds-text-muted);">/ ${Number(metrics.active7dCount || 0)}</span></div>
          <div class="ds-caption">Today vs Last 7 Days</div>
        </div>
        <div class="ncu-am-kpi">
          <div class="ds-caption" style="font-weight:700;text-transform:uppercase;">Total Pages Seen</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:var(--ds-text);">${Number(metrics.totalPageViews || 0)}</div>
          <div class="ds-caption ds-num">${Number(metrics.totalLogins || 0)} recorded logins</div>
        </div>
        <div class="ncu-am-kpi">
          <div class="ds-caption" style="font-weight:700;text-transform:uppercase;">Monitored Actions</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:#d97706;">${Number(metrics.totalActions || 0)}</div>
          <div class="ds-caption">Edits, photos, chat, POS &amp; alerts</div>
        </div>
      </section>

      <!-- Tabs & Global Filter Bar -->
      <section class="ds-card" style="padding:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="ncu-am-pill ${activeMonitorTab === 'people' ? 'is-active' : ''}" data-am-tab="people">
            People, Google Emails &amp; Seen Pages (${allUsers.length})
          </button>
          <button type="button" class="ncu-am-pill ${activeMonitorTab === 'timeline' ? 'is-active' : ''}" data-am-tab="timeline">
            Live Activity Timeline (${allLogs.length})
          </button>
          <button type="button" class="ncu-am-pill ${activeMonitorTab === 'adoption' ? 'is-active' : ''}" data-am-tab="adoption">
            Adoption &amp; Feature Breakdown
          </button>
        </div>
        <div style="display:flex;gap:8px;flex:1;min-width:220px;max-width:420px;">
          <input type="text" id="am-search-input" class="ds-input" placeholder="Filter by name, Gmail, branch, or page seen..." value="${escapeHtml(searchQuery)}" style="height:36px;" />
        </div>
      </section>

      ${activeMonitorTab === 'people' ? `
        <section class="ds-card" style="padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${[['ALL', 'All Roles'], ['student', 'Students'], ['coach', 'Coaches'], ['admin', 'Admins & Staff']].map(([k, lbl]) => `
                <button type="button" class="ncu-am-pill ${roleFilter === k ? 'is-active' : ''}" data-am-role="${k}">${lbl}</button>
              `).join('')}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${[['ALL', 'All Status'], ['today', 'Active Today'], ['adopted', 'Adopted'], ['pending', 'Not Signed In Yet']].map(([k, lbl]) => `
                <button type="button" class="ncu-am-pill ${statusFilter === k ? 'is-active' : ''}" data-am-status="${k}">${lbl}</button>
              `).join('')}
            </div>
          </div>

          ${filteredUsers.length === 0 ? `
            <div style="padding:28px;text-align:center;">
              ${renderEmptyState({ icon: 'users', title: 'No Matching Accounts', description: 'Try clearing your search or role filters.' })}
            </div>
          ` : `
            <div class="ncu-am-table-wrap">
              <table class="ncu-am-table">
                <thead>
                  <tr>
                    <th>Person &amp; Role</th>
                    <th>Google Account Email</th>
                    <th>Joined / First Sign-In</th>
                    <th>Last Seen &amp; Device</th>
                    <th>Everything Seen (Pages &amp; Hits)</th>
                    <th>Activity</th>
                    <th style="text-align:right;">Journey</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredUsers.map(u => {
                    const pages = Array.isArray(u.pagesVisited) ? u.pagesVisited : [];
                    return `
                      <tr>
                        <td>
                          <div style="display:flex;align-items:center;gap:8px;">
                            <div style="width:32px;height:32px;border-radius:9px;background:linear-gradient(135deg,#0f172a,#1e3a8a);color:#fff;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                              ${escapeHtml(String(u.name || 'NC').slice(0, 2).toUpperCase())}
                            </div>
                            <div style="min-width:0;">
                              <div style="font-weight:800;color:var(--ds-text);">${escapeHtml(u.name)}</div>
                              <div style="display:flex;align-items:center;gap:5px;margin-top:2px;flex-wrap:wrap;">
                                ${getRoleBadgeHtml(u.role)}
                                ${u.branchName ? `<span class="ds-caption">${escapeHtml(u.branchName)}</span>` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style="font-weight:700;color:var(--ds-text);word-break:break-all;">${escapeHtml(u.email)}</div>
                          <div style="margin-top:3px;">
                            <span style="font-size:10px;font-weight:800;padding:1px 7px;border-radius:999px;background:${u.lastAuthProvider === 'google' ? 'rgba(37,99,235,0.12)' : 'rgba(100,116,139,0.14)'};color:${u.lastAuthProvider === 'google' ? '#2563eb' : 'var(--ds-text-muted)'};">
                              ${u.lastAuthProvider === 'google' ? 'Google Account' : 'Email/Password'}
                            </span>
                          </div>
                        </td>
                        <td class="ds-num">
                          <div style="font-size:11.5px;font-weight:700;">Account: ${escapeHtml(formatExactStamp(u.joinedAt))}</div>
                          <div class="ds-caption" style="margin-top:2px;color:${u.firstLoginAt ? '#059669' : '#d97706'};font-weight:700;">
                            First Login: ${u.firstLoginAt ? escapeHtml(formatExactStamp(u.firstLoginAt)) : 'Not signed in yet'}
                          </div>
                        </td>
                        <td class="ds-num">
                          <div style="font-size:11.5px;font-weight:700;color:${u.activeToday ? '#059669' : 'var(--ds-text)'};">
                            ${u.activeToday ? '● Today · ' : ''}${u.lastSeenAt ? escapeHtml(formatExactStamp(u.lastSeenAt)) : 'Never'}
                          </div>
                          <div class="ds-caption" style="margin-top:2px;">
                            ${escapeHtml(u.lastDevice || 'Pending')}${u.lastCountry ? ` · ${escapeHtml(u.lastCountry)}` : ''}
                          </div>
                        </td>
                        <td>
                          ${pages.length === 0 ? `
                            <span class="ds-caption">${u.hasSignedIn ? 'Signed in (no page events yet)' : 'No pages seen yet'}</span>
                          ` : `
                            <div style="display:flex;flex-wrap:wrap;gap:4px;max-width:290px;">
                              ${pages.slice(0, 6).map(p => `
                                <span style="padding:2px 7px;border-radius:6px;background:var(--ds-surface-2);border:1px solid var(--ds-border);font-size:10.5px;font-weight:700;">
                                  ${escapeHtml(p.label)} <span style="color:#2563eb;">×${p.count}</span>
                                </span>
                              `).join('')}
                              ${pages.length > 6 ? `<span class="ds-caption">+${pages.length - 6} more</span>` : ''}
                            </div>
                          `}
                        </td>
                        <td class="ds-num">
                          <div><strong>${u.pageViewsCount}</strong> views</div>
                          <div class="ds-caption"><strong>${u.actionsCount}</strong> actions · <strong>${u.loginCount}</strong> logins</div>
                        </td>
                        <td style="text-align:right;">
                          <button type="button" class="am-inspect-btn ds-btn ds-btn-secondary ds-btn-sm" data-email="${escapeHtml(u.email)}">
                            View Full Trace
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </section>
      ` : ''}

      ${activeMonitorTab === 'timeline' ? `
        <section class="ds-card" style="padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${[['ALL', 'All Events'], ['login', 'Google / Email Sign-Ins'], ['page_view', 'Pages Seen'], ['action', 'User Activities']].map(([k, lbl]) => `
                <button type="button" class="ncu-am-pill ${timelineEventFilter === k ? 'is-active' : ''}" data-am-ev="${k}">${lbl}</button>
              `).join('')}
            </div>
            <select id="am-email-filter" class="ds-select" style="height:34px;width:auto;min-width:230px;font-size:12px;">
              <option value="ALL" ${timelineEmailFilter === 'ALL' ? 'selected' : ''}>All Users (${allUsers.length})</option>
              ${allUsers.map(u => `<option value="${escapeHtml(u.email)}" ${timelineEmailFilter === u.email ? 'selected' : ''}>${escapeHtml(u.name)} (${escapeHtml(u.email)})</option>`).join('')}
            </select>
          </div>

          ${filteredLogs.length === 0 ? `
            <div style="padding:26px;text-align:center;">
              ${renderEmptyState({ icon: 'activity', title: 'No Activity Logs Match Filter', description: 'Logs will stream automatically as Students, Coaches, and Admins sign in and navigate.' })}
            </div>
          ` : `
            <div class="ncu-am-table-wrap">
              <table class="ncu-am-table">
                <thead>
                  <tr>
                    <th>Exact Time</th>
                    <th>Person &amp; Google Account Email</th>
                    <th>Type</th>
                    <th>Page Seen / Activity</th>
                    <th>Detail &amp; Device</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredLogs.slice(0, 200).map(ev => `
                    <tr>
                      <td class="ds-num" style="white-space:nowrap;font-weight:700;">${escapeHtml(formatExactStamp(ev.created_at))}</td>
                      <td>
                        <div style="font-weight:800;">${escapeHtml(ev.user_name || ev.email)}</div>
                        <div class="ds-caption">${escapeHtml(ev.email)} · ${escapeHtml(ev.role || 'user')}</div>
                      </td>
                      <td>${getEventBadgeHtml(ev.event_type)}</td>
                      <td>
                        <div style="font-weight:700;">${escapeHtml(ev.page_label || ev.action_name || ev.page_id || 'System')}</div>
                        ${ev.action_name && ev.action_name !== ev.page_label ? `<div class="ds-caption">${escapeHtml(ev.action_name)}</div>` : ''}
                      </td>
                      <td>
                        <div>${escapeHtml(ev.detail || 'Visited view')}</div>
                        <div class="ds-caption">${escapeHtml(ev.device || '')}${ev.country ? ` · ${escapeHtml(ev.country)}` : ''}</div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </section>
      ` : ''}

      ${activeMonitorTab === 'adoption' ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
          <section class="ds-card" style="padding:18px;">
            <h3 style="margin:0 0 12px;font-size:15.5px;font-weight:800;">Adoption by Role</h3>
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${(metrics.roleStats || []).map(rs => `
                <div style="padding:11px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:13px;margin-bottom:6px;">
                    <span style="text-transform:capitalize;">${escapeHtml(rs.role)} Accounts</span>
                    <span class="ds-num" style="color:${rs.adoptionPct >= 70 ? '#059669' : '#2563eb'};">${rs.adoptionPct}% (${rs.adopted}/${rs.total})</span>
                  </div>
                  <div style="height:8px;border-radius:999px;background:rgba(148,163,184,0.22);overflow:hidden;">
                    <div style="height:100%;width:${rs.adoptionPct}%;background:linear-gradient(90deg,#2563eb,#10b981);border-radius:999px;"></div>
                  </div>
                </div>
              `).join('')}
            </div>

            <h3 style="margin:18px 0 10px;font-size:15.5px;font-weight:800;">Accounts Not Signed In Yet (${unadoptedUsers.length})</h3>
            ${unadoptedUsers.length === 0 ? `
              <div style="padding:14px;border-radius:10px;background:rgba(16,185,129,0.12);color:#059669;font-size:12.5px;font-weight:700;">
                100% of registered accounts have signed in at least once!
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:7px;max-height:280px;overflow-y:auto;">
                ${unadoptedUsers.map(u => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:9px;background:var(--ds-surface-2);border:1px solid var(--ds-border);font-size:12px;">
                    <div style="min-width:0;">
                      <div style="font-weight:800;">${escapeHtml(u.name)}</div>
                      <div class="ds-caption">${escapeHtml(u.email)}${u.branchName ? ` · ${escapeHtml(u.branchName)}` : ''}</div>
                    </div>
                    ${getRoleBadgeHtml(u.role)}
                  </div>
                `).join('')}
              </div>
            `}
          </section>

          <section class="ds-card" style="padding:18px;">
            <h3 style="margin:0 0 12px;font-size:15.5px;font-weight:800;">Feature &amp; Page Engagement Leaderboard</h3>
            ${featureStats.length === 0 ? `
              <div style="padding:20px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:12.5px;text-align:center;">
                Page view stats will populate automatically as members open Student Portal, NCU Shopping, Feedback &amp; Chat, and Admin modules.
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${featureStats.map(f => `
                  <div style="padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:800;margin-bottom:5px;">
                      <span>${escapeHtml(f.label)}</span>
                      <span class="ds-num">${f.uniqueUsers} users · ${f.views} views (${f.adoptionPct}%)</span>
                    </div>
                    <div style="height:7px;border-radius:999px;background:rgba(148,163,184,0.22);overflow:hidden;">
                      <div style="height:100%;width:${f.adoptionPct}%;background:linear-gradient(90deg,#6366f1,#0ea5e9);border-radius:999px;"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </section>
        </div>
      ` : ''}
    </div>

    ${inspectedUser ? `
      <div id="am-user-modal" style="position:fixed;inset:0;z-index:2600;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;">
        <div class="ds-card" style="width:100%;max-width:740px;max-height:90vh;overflow:hidden;display:flex;flex-direction:column;padding:20px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--ds-border);">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 style="margin:0;font-size:17px;font-weight:900;">${escapeHtml(inspectedUser.name)}</h3>
                ${getRoleBadgeHtml(inspectedUser.role)}
              </div>
              <div class="ds-caption" style="margin-top:3px;">
                <strong>Google / Account Email:</strong> ${escapeHtml(inspectedUser.email)} · <strong>Joined:</strong> ${escapeHtml(formatExactStamp(inspectedUser.joinedAt))} · <strong>First Login:</strong> ${inspectedUser.firstLoginAt ? escapeHtml(formatExactStamp(inspectedUser.firstLoginAt)) : 'Never'}
              </div>
            </div>
            <button type="button" id="am-modal-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
          </div>
          <div style="overflow-y:auto;padding-top:12px;display:flex;flex-direction:column;gap:8px;max-height:66vh;">
            ${inspectedLogs.length === 0 ? `
              <div style="padding:20px;text-align:center;color:var(--ds-text-muted);font-size:13px;">No recorded events yet for this account.</div>
            ` : inspectedLogs.map(ev => `
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:9px 11px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);font-size:12px;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;">
                    ${getEventBadgeHtml(ev.event_type)}
                    <strong>${escapeHtml(ev.page_label || ev.action_name || ev.page_id || 'Event')}</strong>
                  </div>
                  ${ev.detail ? `<div class="ds-caption" style="margin-top:3px;">${escapeHtml(ev.detail)}</div>` : ''}
                </div>
                <div class="ds-num ds-caption" style="white-space:nowrap;text-align:right;">
                  <div>${escapeHtml(formatExactStamp(ev.created_at))}</div>
                  ${ev.device ? `<div>${escapeHtml(ev.device)}</div>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    ` : ''}
  `;

  container.querySelector('#am-refresh-btn')?.addEventListener('click', async () => {
    lastFetchedAt = 0;
    cachedMonitorData = null;
    await renderActivityMonitorView(container, store);
    showToast('Activity & Adoption logs refreshed.', 'success');
  });

  container.querySelector('#am-export-csv-btn')?.addEventListener('click', () => {
    const header = ['Timestamp', 'Name', 'Google_Email', 'Role', 'Event_Type', 'Page_Or_Action', 'Details', 'Device', 'Country'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [header.join(','), ...allLogs.map(ev => [
      esc(ev.created_at), esc(ev.user_name), esc(ev.email), esc(ev.role),
      esc(ev.event_type), esc(ev.page_label || ev.action_name || ev.page_id),
      esc(ev.detail), esc(ev.device), esc(ev.country)
    ].join(','))];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ncu-user-activity-adoption-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    showToast('Exported Activity & Adoption CSV!', 'success');
  });

  container.querySelectorAll('[data-am-tab]').forEach(b => {
    b.addEventListener('click', () => {
      activeMonitorTab = b.dataset.amTab || 'people';
      renderActivityMonitorView(container, store);
    });
  });

  container.querySelectorAll('[data-am-role]').forEach(b => {
    b.addEventListener('click', () => {
      roleFilter = b.dataset.amRole || 'ALL';
      renderActivityMonitorView(container, store);
    });
  });

  container.querySelectorAll('[data-am-status]').forEach(b => {
    b.addEventListener('click', () => {
      statusFilter = b.dataset.amStatus || 'ALL';
      renderActivityMonitorView(container, store);
    });
  });

  container.querySelectorAll('[data-am-ev]').forEach(b => {
    b.addEventListener('click', () => {
      timelineEventFilter = b.dataset.amEv || 'ALL';
      renderActivityMonitorView(container, store);
    });
  });

  container.querySelector('#am-email-filter')?.addEventListener('change', (e) => {
    timelineEmailFilter = e.target.value || 'ALL';
    renderActivityMonitorView(container, store);
  });

  container.querySelector('#am-search-input')?.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    renderActivityMonitorView(container, store);
    const inp = container.querySelector('#am-search-input');
    if (inp) {
      inp.focus();
      try { inp.setSelectionRange(searchQuery.length, searchQuery.length); } catch (_) {}
    }
  });

  container.querySelectorAll('.am-inspect-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      inspectedUserEmail = btn.dataset.email || null;
      renderActivityMonitorView(container, store);
    });
  });

  container.querySelector('#am-modal-close')?.addEventListener('click', () => {
    inspectedUserEmail = null;
    renderActivityMonitorView(container, store);
  });
}
