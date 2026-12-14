// ==========================================================================
// NINTAVUR CHESS UNION — DEDICATED STUDENT PORTAL (READ-ONLY)
// Shows ONLY the signed-in student's profile, class times, attendance & fees
// ==========================================================================
import { escapeHtml, formatCurrency, formatDate, showToast } from '../utils/helpers.js';
import { getBeltBadgeFromRating } from '../utils/chessAcademyEngine.js';
import { Icon, renderBadge, renderEmptyState, renderPageHeader, renderStatCard } from '../utils/uiSystem.js';

export function renderStudentPortalView(container, store) {
  const user = store.currentUser || {};
  const student = store.getMyStudentProfile ? store.getMyStudentProfile() : null;
  const currency = store.settings?.currency || 'LKR';

  const todayIso = new Date().toISOString().split('T')[0];
  const allSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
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
    : (student?.coachName || '');

  const mySchedules = student
    ? allSchedules
        .filter(cs => {
          if (Array.isArray(cs.studentIds) && cs.studentIds.length > 0) {
            return cs.studentIds.some(id => String(id) === String(student.id));
          }
          return (
            (student.branchId && String(cs.branchId || '') === String(student.branchId)) ||
            (student.branchName && String(cs.branchName || '').toLowerCase().trim() === String(student.branchName || '').toLowerCase().trim())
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

  const attendanceSessions = student && Array.isArray(store.attendanceSessions)
    ? store.attendanceSessions
        .map(sess => {
          if (!sess) return null;
          let status = null;
          if (sess.records && typeof sess.records === 'object' && !Array.isArray(sess.records)) {
            if (sess.records[student.id] !== undefined) status = sess.records[student.id];
          } else if (Array.isArray(sess.records)) {
            const rec = sess.records.find(r => r && String(r.studentId || r.id || '') === String(student.id));
            if (rec) status = rec.status || (rec.present === false ? 'Absent' : 'Present');
          } else if (Array.isArray(sess.presentIds) && sess.presentIds.includes(student.id)) {
            status = 'Present';
          }
          if (status === null) return null;
          const stLower = String(status).toLowerCase();
          return {
            date: sess.date || sess.createdAt || '',
            branchName: sess.branchName || student.branchName || '',
            topic: sess.topic || sess.groupName || 'Regular Training Session',
            present: stLower === 'present' || stLower === 'late' || stLower === 'excused'
          };
        })
        .filter(Boolean)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .slice(0, 12)
    : [];
  const realTotalAtt = attendanceSessions.length;
  const realPresentAtt = attendanceSessions.filter(a => a.present).length;
  const realAttPct = realTotalAtt > 0 ? Math.round((realPresentAtt / realTotalAtt) * 100) : Number(student?.attendancePct ?? 0);

  const belt = getBeltBadgeFromRating(student?.rating || 1200);
  const isPaid = String(student?.feeStatus || '').toLowerCase() === 'paid';

  container.innerHTML = `
    <style>
      @media (max-width: 768px) {
        .ncu-student-portal-root { padding: 0 0 72px !important; width: 100% !important; box-sizing: border-box !important; }
        .sp-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 8px !important; margin-bottom: 12px !important; }
        .sp-main-grid { grid-template-columns: 1fr !important; gap: 10px !important; }
      }
    </style>
    <div class="ncu-student-portal-root" style="padding:20px 24px 48px;max-width:1280px;margin:0 auto;">
      ${renderPageHeader({
        title: student ? `Welcome, ${escapeHtml(student.name)}` : 'Student Portal',
        description: student
          ? `${escapeHtml(student.studentNo || 'NCU Student')} • ${escapeHtml(student.branchName || 'Nintavur Chess Union')} • Read-Only Student Access (${escapeHtml(user.email || student.email || '')})`
          : `Signed in as ${escapeHtml(user.email || 'Student')} • Personal Profile & Class Timetable`,
        actionsHtml: `
          ${renderBadge({ text: 'Student Portal (Profile & Class Times)', variant: 'primary' })}
          <button id="sp-change-pwd-btn" class="ds-btn ds-btn-secondary">
            ${Icon('settings', { size: 15 })}
            <span>Change Password</span>
          </button>
        `
      })}

      ${!student ? `
        <div class="ds-card" style="padding:36px;text-align:center;margin-top:16px;">
          ${renderEmptyState({
            icon: 'user',
            title: 'Student Profile Not Linked Yet',
            description: `Your email (${escapeHtml(user.email || 'N/A')}) is active for Student Portal access, but no matching student profile has been synced yet. Please contact Nintavur Chess Union administration to link your profile.`
          })}
        </div>
      ` : `
        <div class="ds-kpi-grid sp-stats-grid" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:20px;">
          ${renderStatCard({
            label: 'Classical / Rapid Rating',
            value: `${Number(student.rating) || 1200} ELO`,
            delta: belt?.label || student.beltLevel || 'Academy Player',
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
            delta: `${realPresentAtt}/${realTotalAtt} classes`,
            deltaType: 'up',
            icon: 'check-circle',
            accent: 'success'
          })}
          ${renderStatCard({
            label: 'Monthly Fee Status',
            value: escapeHtml(student.feeStatus || 'Active'),
            delta: `${formatCurrency(student.monthlyFee || 0, currency)}/mo`,
            deltaType: isPaid ? 'up' : 'down',
            icon: 'credit-card',
            accent: isPaid ? 'success' : 'warning'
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
                    <p style="margin:2px 0 0;font-size:12px;color:var(--ds-text-muted);">Assigned branch &amp; training sessions for ${escapeHtml(student.name)}</p>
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
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 14px;border-radius:10px;border:1px solid ${isToday ? 'var(--ds-accent)' : 'var(--ds-border)'};background:${isToday ? 'rgba(37,99,235,0.06)' : 'var(--ds-surface)'};flex-wrap:wrap;">
                        <div>
                          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                            <span style="font-weight:700;font-size:14px;color:var(--ds-text);">${escapeHtml(cs.groupName || student.batch || 'Chess Training Class')}</span>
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
              <h3 style="margin:0 0 12px;font-size:15px;font-weight:800;color:var(--ds-text);">Recent Class Attendance</h3>
              ${attendanceSessions.length > 0 ? `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${attendanceSessions.map(att => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:8px;background:var(--ds-surface-2);font-size:13px;">
                      <div>
                        <div style="font-weight:600;color:var(--ds-text);">${escapeHtml(att.topic)}</div>
                        <div style="font-size:11px;color:var(--ds-text-muted);">${att.date ? formatDate(att.date) : ''} • ${escapeHtml(att.branchName)}</div>
                      </div>
                      ${renderBadge({ text: att.present ? 'Present' : 'Absent', variant: att.present ? 'success' : 'danger' })}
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
              <h3 style="margin:0 0 14px;font-size:15px;font-weight:800;color:var(--ds-text);">My Student Profile</h3>
              <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;font-size:13px;">
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Student ID</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.studentNo || 'N/A')}</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Age / Category</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${Number(student.age) || '-'} yrs (${escapeHtml(student.ageCategory || 'N/A')})</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Batch / Group</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.batch || 'N/A')}</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Coach</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.coachName && student.coachName !== 'FM Kavindu Perera' ? student.coachName : 'Unassigned')}</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">FIDE ID</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.fideId || 'Unrated')}</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Belt / Level</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.beltLevel || 'Academy Member')}</div>
                </div>
                <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);grid-column:span 2;">
                  <div class="ds-caption">Portal Email &amp; Guardian Contact</div>
                  <div style="font-weight:600;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.email || user.email || 'N/A')}</div>
                  <div style="font-size:12px;color:var(--ds-text-muted);margin-top:3px;">
                    ${student.parentName ? `Guardian: ${escapeHtml(student.parentName)} • ` : ''}${escapeHtml(student.parentPhone || student.phone || 'No phone on file')}
                  </div>
                </div>
                ${student.school || student.address ? `
                  <div style="padding:10px;border-radius:8px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">School &amp; Address</div>
                    ${student.school ? `<div style="font-weight:600;color:var(--ds-text);margin-top:2px;">${escapeHtml(student.school)}</div>` : ''}
                    ${student.address ? `<div style="font-size:12px;color:var(--ds-text-muted);margin-top:2px;">${escapeHtml(student.address)}</div>` : ''}
                  </div>
                ` : ''}
              </div>

              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px;">
                <div style="text-align:center;padding:8px;border-radius:8px;border:1px solid var(--ds-border);">
                  <div class="ds-caption">Classical</div>
                  <div style="font-weight:800;font-size:14px;">${Number(student.rating) || 1200}</div>
                </div>
                <div style="text-align:center;padding:8px;border-radius:8px;border:1px solid var(--ds-border);">
                  <div class="ds-caption">Rapid</div>
                  <div style="font-weight:800;font-size:14px;">${Number(student.rapidRating) > 0 ? Number(student.rapidRating) : '—'}</div>
                </div>
                <div style="text-align:center;padding:8px;border-radius:8px;border:1px solid var(--ds-border);">
                  <div class="ds-caption">Blitz</div>
                  <div style="font-weight:800;font-size:14px;">${Number(student.blitzRating) > 0 ? Number(student.blitzRating) : '—'}</div>
                </div>
                <div style="text-align:center;padding:8px;border-radius:8px;border:1px solid var(--ds-border);">
                  <div class="ds-caption">Puzzle</div>
                  <div style="font-weight:800;font-size:14px;">${Number(student.puzzleRating) > 0 && !(student.puzzleRating === 1400 && !student.hasCustomRatings && !student.fideId) ? Number(student.puzzleRating) : '—'}</div>
                </div>
              </div>
            </section>

            <section class="ds-card" style="padding:20px;">
              <h3 style="margin:0 0 12px;font-size:15px;font-weight:800;color:var(--ds-text);">My Fee Payments &amp; Receipts</h3>
              ${myOrders.length > 0 ? `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${myOrders.slice(0, 8).map(ord => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:8px;background:var(--ds-surface-2);font-size:13px;">
                      <div>
                        <div style="font-weight:700;color:var(--ds-text);">${escapeHtml(ord.invoiceNo || ord.id || 'Receipt')}</div>
                        <div style="font-size:11px;color:var(--ds-text-muted);">${ord.date ? formatDate(ord.date) : ''} • ${escapeHtml(ord.paymentMethod || 'Paid')}</div>
                      </div>
                      <div style="font-weight:800;color:var(--ds-text);">${formatCurrency(ord.total || ord.amount || 0, currency)}</div>
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div style="font-size:13px;color:var(--ds-text-muted);">Monthly Fee Plan: <strong>${formatCurrency(student.monthlyFee || 0, currency)}</strong> • Current Status: <strong>${escapeHtml(student.feeStatus || 'Active')}</strong>.</div>
              `}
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
