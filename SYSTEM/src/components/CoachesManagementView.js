// ==========================================================================
// NINTAVUR CHESS UNION — DEDICATED COACHES & PROFILE REQUESTS ADMIN HUB
// Centralizes:
// 1. All Student & Coach Name Change / Profile Change Requests (Pending + History)
// 2. Full Academy Coaches Directory (Search, Branch Filter, Add, Edit, 360° Profile)
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, renderPageHeader, renderEmptyState } from '../utils/uiSystem.js';
import { renderAdminNameRequestsBannerHtml, bindAdminNameRequestsHandlers } from '../utils/profileSelfService.js';
import { COACH_SECTION_STYLES, renderCoachLuxuryCardHtml } from './CoachProfileSection.js';

let coachesSearchQuery = '';
let coachesBranchFilter = 'ALL';
let reqStatusFilter = 'ALL'; // 'ALL' | 'Pending' | 'Approved' | 'Rejected'
let reqRoleFilter = 'ALL'; // 'ALL' | 'coach' | 'student'

export function renderCoachesManagementView(container, store, switchTab) {
  const coaches = Array.isArray(store.coaches) ? store.coaches.filter(c => c && c.name) : [];
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const students = Array.isArray(store.customers) ? store.customers : [];
  const coachLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const allRequests = (Array.isArray(store.profileChangeRequests) ? store.profileChangeRequests : [])
    .filter(Boolean)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  const pendingReqs = allRequests.filter(r => r.status === 'Pending');
  const approvedReqs = allRequests.filter(r => r.status === 'Approved');
  const canManageCoaches = !store.can || store.can('coaches.manage');

  const q = coachesSearchQuery.trim().toLowerCase();
  const filteredCoaches = coaches.filter(c => {
    if (coachesBranchFilter !== 'ALL') {
      const bIds = Array.isArray(c.branchIds) ? c.branchIds.map(String) : [];
      const matchB = String(c.branchId || '') === String(coachesBranchFilter) || bIds.includes(String(coachesBranchFilter));
      if (!matchB) return false;
    }
    if (!q) return true;
    return [c.name, c.email, c.phone, c.fideTitle, c.fideId, c.branchName, c.post, c.specialization]
      .some(v => String(v || '').toLowerCase().includes(q));
  });

  const filteredRequests = allRequests.filter(r => {
    if (reqStatusFilter !== 'ALL' && r.status !== reqStatusFilter) return false;
    if (reqRoleFilter !== 'ALL' && String(r.targetType || '').toLowerCase() !== reqRoleFilter) return false;
    return true;
  });

  const getCoachBranchLabel = (c) => {
    const br = branches.find(b => b.id === c.branchId);
    return br?.name || c.branchName || 'Main Academy';
  };
  const getCoachStudentCount = (c) => students.filter(s => s.coachId === c.id || (c.branchId && s.branchId === c.branchId)).length;
  const getCoachSessionCount = (c) => coachLogs.filter(l => l.coachId === c.id && l.status === 'Present').length;

  container.innerHTML = `
    <div class="ds-page" style="display:flex;flex-direction:column;gap:16px;">
      <style>
        ${COACH_SECTION_STYLES}
        .ncu-ch-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .ncu-ch-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
          gap: 14px;
        }
        .ncu-ch-req-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }
        .ncu-ch-req-table th {
          text-align: left;
          padding: 9px 10px;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--ds-text-muted);
          border-bottom: 1px solid var(--ds-border);
          white-space: nowrap;
        }
        .ncu-ch-req-table td {
          padding: 10px;
          border-bottom: 1px solid var(--ds-border);
          color: var(--ds-text);
          vertical-align: middle;
        }
        @media (max-width: 900px) {
          .ncu-ch-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        }
        @media (max-width: 640px) {
          .ncu-ch-cards-grid { grid-template-columns: 1fr; }
        }
      </style>

      ${renderPageHeader({
        title: 'Coaches & Profile Change Requests',
        description: 'Manage academy coaches, FIDE faculty, and review all Student & Coach name and profile change requests in one place.',
        breadcrumbs: ['Main', 'Coaches & Requests'],
        actionsHtml: `
          ${canManageCoaches ? `
            <button type="button" id="ch-add-coach-btn" class="ds-btn ds-btn-primary ds-btn-sm">
              ${Icon('user-plus', { size: 15 })}<span>Add New Coach</span>
            </button>
          ` : ''}
          <button type="button" id="ch-open-branches-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
            ${Icon('building', { size: 15 })}<span>Branches &amp; Attendance</span>
          </button>
        `
      })}

      <!-- KPI Strip -->
      <div class="ncu-ch-kpi-grid">
        <div class="ds-card" style="padding:14px 16px;">
          <div class="ds-caption">Total Coaches</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:var(--ds-text);margin-top:2px;">${coaches.length}</div>
          <div class="ds-caption" style="margin-top:2px;">Across ${branches.length} ${branches.length === 1 ? 'branch' : 'branches'}</div>
        </div>
        <div class="ds-card" style="padding:14px 16px;${pendingReqs.length > 0 ? 'border:1.5px solid rgba(245,158,11,0.55);' : ''}">
          <div class="ds-caption">Pending Name / Profile Requests</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:${pendingReqs.length > 0 ? '#d97706' : 'var(--ds-text)'};margin-top:2px;">${pendingReqs.length}</div>
          <div class="ds-caption" style="margin-top:2px;">${pendingReqs.length > 0 ? 'Awaiting Admin review' : 'All caught up'}</div>
        </div>
        <div class="ds-card" style="padding:14px 16px;">
          <div class="ds-caption">Approved Profile Changes</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:#10b981;margin-top:2px;">${approvedReqs.length}</div>
          <div class="ds-caption" style="margin-top:2px;">${allRequests.length} total requests</div>
        </div>
        <div class="ds-card" style="padding:14px 16px;">
          <div class="ds-caption">Logged Coaching Sessions</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:var(--ds-accent);margin-top:2px;">${coachLogs.filter(l => l.status === 'Present').length}</div>
          <div class="ds-caption" style="margin-top:2px;">Verified attendance records</div>
        </div>
      </div>

      <!-- 1. Pending Name & Profile Change Requests Banner (1-click Approve / Reject) -->
      ${renderAdminNameRequestsBannerHtml(allRequests, 'ALL')}

      <!-- 2. Complete Name & Profile Change Requests History -->
      <section class="ds-card" style="padding:16px 18px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <div>
            <h2 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">All Name &amp; Profile Change Requests (${filteredRequests.length})</h2>
            <p class="ds-caption" style="margin:2px 0 0;">Complete audit trail of name change and profile update requests from both Coaches and Students.</p>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${['ALL', 'Pending', 'Approved', 'Rejected'].map(st => `
              <button type="button" class="ds-btn ds-btn-sm ${reqStatusFilter === st ? 'ds-btn-primary' : 'ds-btn-secondary'} ch-req-status-btn" data-st="${st}">
                ${st === 'ALL' ? 'All Status' : st}
              </button>
            `).join('')}
            <select id="ch-req-role-select" class="ds-input" style="width:auto;min-width:120px;height:32px;font-size:12px;padding:0 10px;">
              <option value="ALL" ${reqRoleFilter === 'ALL' ? 'selected' : ''}>All Roles</option>
              <option value="coach" ${reqRoleFilter === 'coach' ? 'selected' : ''}>Coaches Only</option>
              <option value="student" ${reqRoleFilter === 'student' ? 'selected' : ''}>Students Only</option>
            </select>
          </div>
        </div>

        ${filteredRequests.length === 0 ? `
          <div style="padding:20px;text-align:center;border-radius:12px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;">
            No name or profile change requests match this filter yet.
          </div>
        ` : `
          <div style="overflow-x:auto;">
            <table class="ncu-ch-req-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Current Name</th>
                  <th>Requested Name</th>
                  <th>Branch / Email</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filteredRequests.map(req => {
                  const isPend = req.status === 'Pending';
                  const isApp = req.status === 'Approved';
                  const badgeCls = isPend ? 'warning' : (isApp ? 'success' : 'danger');
                  const dtStr = req.createdAt ? new Date(req.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
                  return `
                    <tr>
                      <td><span class="ds-badge ${req.targetType === 'coach' ? 'warning' : 'primary'}" style="text-transform:capitalize;">${escapeHtml(req.targetType || 'member')}</span></td>
                      <td style="font-weight:700;">${escapeHtml(req.currentName || '—')}</td>
                      <td style="font-weight:800;color:var(--ds-accent);">${escapeHtml(req.requestedName || '—')}${req.reason ? `<div class="ds-caption" style="font-weight:500;">${escapeHtml(req.reason)}</div>` : ''}</td>
                      <td>
                        <div style="font-size:12px;font-weight:600;">${escapeHtml(req.branchName || 'Academy')}</div>
                        <div class="ds-caption">${escapeHtml(req.requesterEmail || '')}</div>
                      </td>
                      <td class="ds-caption ds-num">${dtStr}</td>
                      <td><span class="ds-badge ${badgeCls}">${escapeHtml(req.status || 'Pending')}</span></td>
                      <td>
                        ${isPend ? `
                          <div style="display:flex;gap:6px;">
                            <button type="button" class="ds-btn ds-btn-primary ds-btn-sm ch-req-approve-btn" data-req-id="${escapeHtml(req.id)}" style="background:#16a34a;border-color:#16a34a;">Approve</button>
                            <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm ch-req-reject-btn" data-req-id="${escapeHtml(req.id)}" style="color:#dc2626;">Reject</button>
                          </div>
                        ` : `<span class="ds-caption">${escapeHtml(req.reviewedBy || 'Reviewed')}</span>`}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </section>

      <!-- 3. All Academy Coaches Directory -->
      <section class="ds-card" style="padding:16px 18px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <h2 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Academy Coaches &amp; Faculty (${filteredCoaches.length})</h2>
            <p class="ds-caption" style="margin:2px 0 0;">Click any coach card to open their full 360° profile, attendance log, and payroll.</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="position:relative;min-width:210px;">
              <span style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--ds-text-muted);display:flex;pointer-events:none;">${Icon('search', { size: 14 })}</span>
              <input type="text" id="ch-coach-search" class="ds-input" value="${escapeHtml(coachesSearchQuery)}" placeholder="Search coach, FIDE, email..." style="padding-left:34px !important;height:34px;font-size:12.5px;" />
            </div>
            <select id="ch-branch-filter" class="ds-input" style="width:auto;min-width:150px;height:34px;font-size:12.5px;">
              <option value="ALL" ${coachesBranchFilter === 'ALL' ? 'selected' : ''}>All Branches (${branches.length})</option>
              ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${coachesBranchFilter === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        ${filteredCoaches.length === 0 ? renderEmptyState({
          icon: 'award',
          title: coaches.length === 0 ? 'No Coaches Added Yet' : 'No Matching Coaches',
          description: coaches.length === 0
            ? 'Add your first FIDE Coach or Instructor to assign branches, attendance, and portal access.'
            : 'Try clearing your search or selecting All Branches.'
        }) : `
          <div class="ncu-ch-cards-grid">
            ${filteredCoaches.map(c => renderCoachLuxuryCardHtml(c, {
              branchLabel: getCoachBranchLabel(c),
              studentCount: getCoachStudentCount(c),
              sessionCount: getCoachSessionCount(c),
              readOnly: !canManageCoaches
            })).join('')}
          </div>
        `}
      </section>
    </div>
  `;

  // Bind pending name-change banner buttons
  bindAdminNameRequestsHandlers(container, store, () => renderCoachesManagementView(container, store, switchTab));

  // Bind table Approve / Reject buttons
  container.querySelectorAll('.ch-req-approve-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.reqId;
      if (!id) return;
      btn.disabled = true;
      try {
        await store.resolveProfileChangeRequest(id, 'Approved');
        showToast('Name change approved & profile updated!', 'success');
        renderCoachesManagementView(container, store, switchTab);
      } catch (err) {
        showToast(err?.message || 'Could not approve request.', 'error');
        btn.disabled = false;
      }
    });
  });
  container.querySelectorAll('.ch-req-reject-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.reqId;
      if (!id) return;
      btn.disabled = true;
      try {
        await store.resolveProfileChangeRequest(id, 'Rejected');
        showToast('Name change request rejected.', 'info');
        renderCoachesManagementView(container, store, switchTab);
      } catch (err) {
        showToast(err?.message || 'Could not reject request.', 'error');
        btn.disabled = false;
      }
    });
  });

  // Filters
  container.querySelectorAll('.ch-req-status-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      reqStatusFilter = btn.dataset.st || 'ALL';
      renderCoachesManagementView(container, store, switchTab);
    });
  });
  container.querySelector('#ch-req-role-select')?.addEventListener('change', (e) => {
    reqRoleFilter = e.target.value || 'ALL';
    renderCoachesManagementView(container, store, switchTab);
  });
  container.querySelector('#ch-branch-filter')?.addEventListener('change', (e) => {
    coachesBranchFilter = e.target.value || 'ALL';
    renderCoachesManagementView(container, store, switchTab);
  });
  container.querySelector('#ch-coach-search')?.addEventListener('input', (e) => {
    coachesSearchQuery = e.target.value || '';
    renderCoachesManagementView(container, store, switchTab);
    const inp = container.querySelector('#ch-coach-search');
    if (inp) {
      inp.focus();
      const len = inp.value.length;
      try { inp.setSelectionRange(len, len); } catch (_) {}
    }
  });

  // Navigation actions
  container.querySelector('#ch-add-coach-btn')?.addEventListener('click', () => {
    if (typeof switchTab === 'function') switchTab('branches_coaches', { subTab: 'coaches', openAddCoach: true });
  });
  container.querySelector('#ch-open-branches-btn')?.addEventListener('click', () => {
    if (typeof switchTab === 'function') switchTab('branches_coaches');
  });

  // Clicking a Coach luxury card opens their 360° Coach Profile
  container.querySelectorAll('.ncu-coa-lux-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button, a')) return;
      const cid = card.dataset.coachId || card.dataset.id;
      if (cid && typeof switchTab === 'function') {
        switchTab('branches_coaches', { coachId: cid });
      }
    });
  });
  container.querySelectorAll('.bc-edit-coach-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cid = btn.dataset.id;
      if (cid && typeof switchTab === 'function') {
        switchTab('branches_coaches', { coachId: cid, editCoach: true });
      }
    });
  });
  container.querySelectorAll('.bc-del-coach-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cid = btn.dataset.id;
      const co = coaches.find(x => String(x.id) === String(cid));
      if (!co) return;
      if (!confirm(`Delete coach "${co.name}" permanently?`)) return;
      const ok = store.deleteCoach?.(co.id);
      if (ok) {
        showToast(`Deleted coach "${co.name}".`, 'info');
        renderCoachesManagementView(container, store, switchTab);
      }
    });
  });
}
