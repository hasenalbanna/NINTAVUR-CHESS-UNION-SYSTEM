// ==========================================================================
// NINTAVUR CHESS UNION — HOME PAGE CLASS & BRANCH SCHEDULE CALENDAR
// Supports Multiple Class Groups per Branch, Time Slots & Assigned Students
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, renderBadge } from '../utils/uiSystem.js';

let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth(); // 0-indexed
let selectedDate = new Date().toISOString().slice(0, 10);
let filterBranchId = 'ALL';

export function mountClassScheduleCalendar(hostEl, store, onNavigate) {
  if (!hostEl || !store) return;

  const realUserRole = String(store?.currentUser?.role || '').toLowerCase().trim();
  const isSuperAdminUser = Boolean(
    !store?.isViewer?.() &&
    !store?.isStudent?.() &&
    !store?.isCoach?.() &&
    !store?.isBranchAdmin?.() &&
    store?.currentUser &&
    (store?.isSuperAdmin?.(store.currentUser.email) || ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(realUserRole))
  );
  const renderCalendar = () => {
    const branches = Array.isArray(store.branches) ? store.branches : [];
    const coaches = Array.isArray(store.coaches) ? store.coaches : [];
    const students = Array.isArray(store.customers) ? store.customers : [];
    const schedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];

    const filteredSchedules = filterBranchId === 'ALL'
      ? schedules
      : schedules.filter(s => s.branchId === filterBranchId);

    const monthName = new Date(calYear, calMonth, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    const firstDay = new Date(calYear, calMonth, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const todayStr = new Date().toISOString().slice(0, 10);

    const daySchedules = filteredSchedules
      .filter(s => s.date === selectedDate)
      .sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || '')));

    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(calMonth + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push(`${calYear}-${mm}-${dd}`);
    }

    hostEl.innerHTML = `
      <div class="ds-card" style="margin-bottom: 1.25rem;">
        <div class="ds-card-header" style="flex-wrap: wrap;">
          <div class="ds-card-title-wrap">
            <span class="ds-icon-chip info">${Icon('calendar', { size: 18 })}</span>
            <div>
              <h2 class="ds-section-title">Academy Class &amp; Branch Schedule Calendar</h2>
              <div class="ds-caption">Schedule multiple class groups, times, and assigned students for each branch</div>
            </div>
          </div>
          <div class="NCU-cal-toolbar" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
            <select id="cal-branch-filter" class="ui-select" style="width:auto;min-height:40px;min-width:170px;" aria-label="Filter calendar by branch">
              <option value="ALL" ${filterBranchId === 'ALL' ? 'selected' : ''}>All branches</option>
              ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${filterBranchId === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
            </select>
            <div style="display:inline-flex;align-items:center;flex-shrink:0;border:1px solid var(--border);border-radius:var(--radius-pill);background:var(--surface-raised);overflow:hidden;">
              <button type="button" id="cal-prev-month" class="ui-btn ui-btn--icon" style="border:none;border-radius:0;min-height:40px;" aria-label="Previous month">${Icon('chevron-left', { size: 16 })}</button>
              <span style="padding:0 12px;font-size:13.5px;font-weight:600;color:var(--text-primary);white-space:nowrap;">${monthName}</span>
              <button type="button" id="cal-next-month" class="ui-btn ui-btn--icon" style="border:none;border-radius:0;min-height:40px;" aria-label="Next month">${Icon('chevron-right', { size: 16 })}</button>
            </div>
            <button type="button" id="cal-add-class-btn" class="ui-btn ui-btn--primary">
              ${Icon('plus', { size: 15 })}<span>Schedule class</span>
            </button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:minmax(0, 1.8fr) minmax(260px, 1fr);gap:14px;align-items:start;" class="NCU-cal-layout">
          <!-- Monthly Grid -->
          <div style="border:1px solid var(--border);border-radius:18px;overflow:hidden;min-width:0;background:var(--surface);">
            <div class="NCU-cal-weekdays" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));background:var(--surface-raised);border-bottom:1px solid var(--border);">
              ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => `
                <div style="padding:8px 4px;text-align:center;font-size:13px;font-weight:600;color:var(--text-secondary);">${w}</div>
              `).join('')}
            </div>
            <div class="NCU-cal-days" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));">
              ${cells.map(dateStr => {
                if (!dateStr) {
                  return `<div class="cal-day-empty" style="min-height:76px;min-width:0;border-right:1px solid var(--border);border-bottom:1px solid var(--border);background:var(--surface-raised);opacity:0.45;"></div>`;
                }
                const dayNum = Number(dateStr.slice(-2));
                const isToday = dateStr === todayStr;
                const isSel = dateStr === selectedDate;
                const items = filteredSchedules.filter(s => s.date === dateStr);
                return `
                  <button type="button" class="cal-day-cell" data-date="${dateStr}" style="min-height:76px;min-width:0;overflow:hidden;padding:6px;border:none;border-right:1px solid var(--border);border-bottom:1px solid var(--border);background:${isSel ? 'var(--input)' : 'var(--surface)'};text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:4px;vertical-align:top;">
                    <div style="display:flex;justify-content:space-between;align-items:center;width:100%;">
                      <span class="ui-num" style="font-size:13.5px;font-weight:${isToday || isSel ? '700' : '500'};color:${isToday ? 'var(--info)' : 'var(--text-primary)'};">${dayNum}</span>
                      ${items.length > 0 ? `<span class="ui-num" style="font-size:12px;font-weight:600;padding:1px 6px;border-radius:99px;background:var(--action-bg);color:var(--action-text);">${items.length}</span>` : ''}
                    </div>
                    ${items.slice(0, 2).map(it => `
                      <div style="font-size:13px;line-height:1.25;padding:2px 5px;border-radius:6px;background:var(--surface-raised);border-left:3px solid ${(it.isSpecialClass || it.classType === 'special') ? 'var(--warning)' : 'var(--info)'};color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;box-sizing:border-box;" title="${escapeHtml(it.startTime)} ${escapeHtml(it.groupName)} (${escapeHtml(it.branchName)})">
                        <b>${escapeHtml(it.startTime)}</b> ${escapeHtml(it.groupName)}
                      </div>
                    `).join('')}
                    ${items.length > 2 ? `<div style="font-size:12px;color:var(--text-secondary);">+${items.length - 2} more</div>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Selected Date Agenda -->
          <div style="border:1px solid var(--ds-border);border-radius:12px;padding:14px;background:var(--ds-surface-2);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <div>
                <div style="font-size:13.5px;font-weight:600;color:var(--ds-text);">Classes on ${escapeHtml(selectedDate)}</div>
                <div class="ds-caption">${daySchedules.length} ${daySchedules.length === 1 ? 'class group' : 'class groups'} scheduled</div>
              </div>
              <button type="button" id="cal-add-for-day" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('plus', { size: 13 })}<span>Add</span></button>
            </div>

            ${daySchedules.length === 0 ? `
              <div style="padding:24px 12px;text-align:center;color:var(--ds-text-muted);font-size:12.5px;border:1px dashed var(--ds-border-strong);border-radius:10px;background:var(--ds-surface);">
                No classes scheduled for this date. Click <b>Add</b> to schedule a branch class group.
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${daySchedules.map(cls => {
                  const stuCount = Array.isArray(cls.studentIds) ? cls.studentIds.length : 0;
                  return `
                    <div class="ds-card" style="padding:12px;">
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px;">
                        <div>
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <div style="font-weight:600;font-size:13.5px;color:var(--ds-text);">${escapeHtml(cls.groupName)}</div>
                            ${(cls.isSpecialClass || cls.classType === 'special') ? renderBadge({ text: 'Special Class', variant: 'info' }) : ''}
                          </div>
                          <div class="ds-caption">${escapeHtml(cls.branchName)}</div>
                        </div>
                        ${renderBadge({ text: `${cls.startTime} - ${cls.endTime}`, variant: 'primary', icon: 'clock' })}
                      </div>
                      <div class="ds-caption" style="margin-bottom:10px;">
                        Coach: <b>${escapeHtml(cls.coachName || 'Assigned')}</b> · <b>${stuCount}</b> ${stuCount === 1 ? 'student' : 'students'} assigned
                      </div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="ds-btn ds-btn-primary ds-btn-sm cal-mark-att" data-id="${escapeHtml(cls.id)}">${Icon('calendar-check', { size: 13 })}<span>Mark Attendance</span></button>
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm cal-edit-cls" data-id="${escapeHtml(cls.id)}">Edit</button>
                        ${isSuperAdminUser ? `<button type="button" class="ds-btn ds-btn-danger ds-btn-icon cal-del-cls" data-id="${escapeHtml(cls.id)}" style="width:30px;height:30px;" title="Delete class (Super Admin Only)" aria-label="Delete class">${Icon('trash', { size: 13 })}</button>` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    const openScheduleModal = (editId = null) => {
      const existing = editId ? schedules.find(s => s.id === editId) : null;
      const defaultBranchId = existing?.branchId || (filterBranchId !== 'ALL' ? filterBranchId : branches[0]?.id || '');
      const selectedStudentSet = new Set(existing?.studentIds || students.filter(s => s.branchId === defaultBranchId).map(s => s.id));

      const backdrop = document.createElement('div');
      backdrop.style.cssText = 'position:fixed;inset:0;z-index:99985;background:rgba(9,13,22,0.55);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;';

      const renderModalBody = (branchIdForStus) => {
        const branchStus = students.filter(s => !branchIdForStus || s.branchId === branchIdForStus);
        const listEl = backdrop.querySelector('#cal-stu-checklist');
        if (!listEl) return;
        listEl.innerHTML = branchStus.length === 0
          ? `<div class="ds-caption" style="padding:8px;">No students in this branch yet.</div>`
          : branchStus.map(s => `
            <label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;border:1px solid var(--ds-border);cursor:pointer;font-size:12.5px;">
              <input type="checkbox" class="cal-stu-cb" value="${escapeHtml(s.id)}" ${selectedStudentSet.has(s.id) ? 'checked' : ''} />
              <span style="font-weight:500;flex:1;">${escapeHtml(s.name)}</span>
              <span class="ds-caption ds-num">${escapeHtml(s.ageCategory || 'U12')} · ${s.rating || 1200}</span>
            </label>
          `).join('');
        listEl.querySelectorAll('.cal-stu-cb').forEach(cb => {
          cb.onchange = () => {
            if (cb.checked) selectedStudentSet.add(cb.value);
            else selectedStudentSet.delete(cb.value);
          };
        });
      };

      backdrop.innerHTML = `
        <div role="dialog" aria-modal="true" style="width:min(540px,100%);max-height:90vh;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:14px;box-shadow:var(--ds-shadow-lg);display:flex;flex-direction:column;overflow:hidden;">
          <div style="padding:16px 20px;border-bottom:1px solid var(--ds-border);display:flex;justify-content:space-between;align-items:center;">
            <h3 class="ds-section-title">${existing ? 'Edit Scheduled Class' : 'Schedule Branch Class Group'}</h3>
            <button type="button" id="cal-modal-close" class="ds-btn ds-btn-ghost ds-btn-icon" aria-label="Close">${Icon('x', { size: 16 })}</button>
          </div>
          <div style="padding:18px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;">
            <div>
              <label class="ds-caption" style="display:block;margin-bottom:4px;">Class / Group Name *</label>
              <input id="cal-f-group" class="ds-input" value="${escapeHtml(existing?.groupName || '')}" placeholder="e.g. Morning U10 Foundation or Special Coaching Session" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;margin-bottom:4px;">Class Category</label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--ds-border);border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;">
                  <input type="radio" name="cal-f-type" value="regular" ${!(existing?.isSpecialClass || existing?.classType === 'special') ? 'checked' : ''} />
                  <span>Regular Branch Class</span>
                </label>
                <label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid rgba(139,92,246,0.45);background:rgba(139,92,246,0.08);border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;color:#7c3aed;">
                  <input type="radio" name="cal-f-type" value="special" ${(existing?.isSpecialClass || existing?.classType === 'special') ? 'checked' : ''} />
                  <span>Special Class (Manual Select)</span>
                </label>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div>
                <label class="ds-caption" style="display:block;margin-bottom:4px;">Branch</label>
                <select id="cal-f-branch" class="ds-select">
                  ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${b.id === defaultBranchId ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="ds-caption" style="display:block;margin-bottom:4px;">Coach</label>
                <select id="cal-f-coach" class="ds-select">
                  ${coaches.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === existing?.coachId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px;">
              <div>
                <label class="ds-caption" style="display:block;margin-bottom:4px;">Date</label>
                <input id="cal-f-date" type="date" class="ds-input" value="${escapeHtml(existing?.date || selectedDate)}" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;margin-bottom:4px;">Start Time</label>
                <input id="cal-f-start" type="time" class="ds-input" value="${escapeHtml(existing?.startTime || '16:00')}" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;margin-bottom:4px;">End Time</label>
                <input id="cal-f-end" type="time" class="ds-input" value="${escapeHtml(existing?.endTime || '17:30')}" />
              </div>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <label class="ds-caption">Assign Students to this Class Group</label>
                <button type="button" id="cal-select-all-stu" class="ds-btn ds-btn-ghost ds-btn-sm" style="height:24px;font-size:11px;">Select all in branch</button>
              </div>
              <div id="cal-stu-checklist" style="max-height:170px;overflow-y:auto;display:grid;grid-template-columns:1fr;gap:6px;"></div>
            </div>
          </div>
          <div style="padding:14px 20px;border-top:1px solid var(--ds-border);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" id="cal-modal-cancel" class="ds-btn ds-btn-secondary">Cancel</button>
            <button type="button" id="cal-modal-save" class="ds-btn ds-btn-primary">Save Class</button>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
      renderModalBody(defaultBranchId);

      backdrop.querySelector('#cal-f-branch').onchange = (e) => {
        const bId = e.target.value;
        const isSpec = backdrop.querySelector('input[name="cal-f-type"]:checked')?.value === 'special';
        selectedStudentSet.clear();
        if (!isSpec) {
          students.filter(s => s.branchId === bId).forEach(s => selectedStudentSet.add(s.id));
        }
        renderModalBody(bId);
      };
      backdrop.querySelectorAll('input[name="cal-f-type"]').forEach(r => {
        r.onchange = () => {
          const isSpec = backdrop.querySelector('input[name="cal-f-type"]:checked')?.value === 'special';
          const bId = backdrop.querySelector('#cal-f-branch').value;
          if (isSpec && !existing) {
            selectedStudentSet.clear();
            renderModalBody(bId);
          }
        };
      });
      backdrop.querySelector('#cal-select-all-stu').onclick = () => {
        const bId = backdrop.querySelector('#cal-f-branch').value;
        students.filter(s => s.branchId === bId).forEach(s => selectedStudentSet.add(s.id));
        renderModalBody(bId);
      };
      const closeModal = () => backdrop.remove();
      backdrop.querySelector('#cal-modal-close').onclick = closeModal;
      backdrop.querySelector('#cal-modal-cancel').onclick = closeModal;
      backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };

      backdrop.querySelector('#cal-modal-save').onclick = () => {
        const groupName = backdrop.querySelector('#cal-f-group').value.trim();
        if (!groupName) {
          showToast('Please enter a Class / Group Name.', 'error');
          return;
        }
        const isSpecialClass = backdrop.querySelector('input[name="cal-f-type"]:checked')?.value === 'special';
        if (isSpecialClass && selectedStudentSet.size === 0) {
          showToast('Select at least 1 student for a Special Class.', 'error');
          return;
        }
        const dateVal = backdrop.querySelector('#cal-f-date').value || selectedDate;
        store.saveClassSchedule({
          id: existing?.id,
          groupName,
          classType: isSpecialClass ? 'special' : 'regular',
          isSpecialClass,
          branchId: backdrop.querySelector('#cal-f-branch').value,
          coachId: backdrop.querySelector('#cal-f-coach').value,
          date: dateVal,
          startTime: backdrop.querySelector('#cal-f-start').value || '16:00',
          endTime: backdrop.querySelector('#cal-f-end').value || '17:30',
          studentIds: Array.from(selectedStudentSet)
        });
        selectedDate = dateVal;
        closeModal();
        showToast(`${isSpecialClass ? 'Special Class' : 'Class'} "${groupName}" scheduled for ${dateVal}.`, 'success');
        renderCalendar();
      };
    };

    hostEl.querySelector('#cal-branch-filter')?.addEventListener('change', (e) => {
      filterBranchId = e.target.value;
      renderCalendar();
    });
    hostEl.querySelector('#cal-prev-month')?.addEventListener('click', () => {
      calMonth--;
      if (calMonth < 0) { calMonth = 11; calYear--; }
      renderCalendar();
    });
    hostEl.querySelector('#cal-next-month')?.addEventListener('click', () => {
      calMonth++;
      if (calMonth > 11) { calMonth = 0; calYear++; }
      renderCalendar();
    });
    hostEl.querySelectorAll('.cal-day-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        selectedDate = cell.dataset.date;
        renderCalendar();
      });
    });
    hostEl.querySelector('#cal-add-class-btn')?.addEventListener('click', () => openScheduleModal(null));
    hostEl.querySelector('#cal-add-for-day')?.addEventListener('click', () => openScheduleModal(null));
    hostEl.querySelectorAll('.cal-edit-cls').forEach(btn => {
      btn.addEventListener('click', () => openScheduleModal(btn.dataset.id));
    });
    hostEl.querySelectorAll('.cal-del-cls').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!isSuperAdminUser) {
          showToast('Only Super Admin can delete scheduled classes.', 'error');
          return;
        }
        const ok = store.deleteClassSchedule(btn.dataset.id);
        if (ok) {
          showToast('Scheduled class deleted.', 'info');
          renderCalendar();
        }
      });
    });
    hostEl.querySelectorAll('.cal-mark-att').forEach(btn => {
      btn.addEventListener('click', () => {
        const cls = schedules.find(s => s.id === btn.dataset.id);
        if (cls && onNavigate) {
          onNavigate('branches_coaches', {
            subTab: 'attendance',
            branchId: cls.branchId,
            date: cls.date,
            classId: cls.id
          });
        }
      });
    });
  };

  renderCalendar();
}
