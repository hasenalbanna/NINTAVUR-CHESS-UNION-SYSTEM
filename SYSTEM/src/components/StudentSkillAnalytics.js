// ==========================================================================
// NINTAVUR CHESS UNION — STUDENT SKILL ANALYTICS & CURRICULUM CHECKLIST
// Coaches & Admins can tick/promote levels; Students see strictly READ-ONLY.
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, bindSafeBackdropClose } from '../utils/uiSystem.js';
import {
  CHESS_CURRICULUM_LEVELS,
  computeCurriculumAnalytics,
  getAllSkillIdsUpToLevel
} from '../utils/chessCurriculum.js';

export function canUserEditStudentSkills(store) {
  if (!store || !store.currentUser) return false;
  if (store.isViewer?.() || store.isStudent?.() || store.isGuest?.()) return false;
  const role = String(store.currentUser.role || '').toLowerCase().trim();
  if (store.isCoach?.()) return true;
  if (store.isBranchAdmin?.()) return true;
  if (store.isSuperAdmin?.(store.currentUser.email)) return true;
  return ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root', 'coach', 'branch_admin', 'staff'].includes(role);
}

export function renderStudentSkillFooterBarHtml(student) {
  const stats = computeCurriculumAnalytics(student);
  return `
    <div class="ncu-skill-footer" style="margin-top:16px;padding:12px 16px;border-radius:16px;background:var(--surface,var(--ds-surface));border:1px solid var(--border,var(--ds-border));display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        <span style="width:10px;height:10px;border-radius:999px;background:${stats.activeLevel.accent};flex-shrink:0;"></span>
        <div style="min-width:0;">
          <div style="font-size:13px;font-weight:800;color:var(--text-primary,var(--ds-text));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            Chess Level: <span style="color:${stats.activeLevel.accent};">${escapeHtml(stats.activeLevel.title)}</span> · ${stats.overallPct}% Complete
          </div>
          <div class="ds-caption ds-num" style="font-size:11px;">${stats.totalTicked}/${stats.totalItems} curriculum skills ticked${stats.updatedBy ? ` · Updated by ${escapeHtml(stats.updatedBy)}` : ''}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <div style="width:120px;height:7px;border-radius:999px;background:var(--surface-raised,var(--ds-surface-2));overflow:hidden;">
          <div style="width:${stats.overallPct}%;height:100%;background:${stats.activeLevel.accent};border-radius:999px;transition:width 0.25s ease;"></div>
        </div>
        <button type="button" class="ncu-jump-skills-btn ds-btn ds-btn-secondary ds-btn-sm" style="height:30px;font-size:11.5px;font-weight:700;">
          ${Icon('bar-chart-2', { size: 13 })}<span>View Skill Analytics</span>
        </button>
      </div>
    </div>
  `;
}

export function mountStudentSkillAnalytics(container, store, student, options = {}) {
  if (!container || !student) return;
  const editable = options.forceReadOnly ? false : canUserEditStudentSkills(store);
  const openState = new Set(options.defaultOpenLevelId ? [options.defaultOpenLevelId] : ['beginner']);

  const render = () => {
    const freshStu = (store.customers || []).find(c => c && String(c.id) === String(student.id)) || student;
    const stats = computeCurriculumAnalytics(freshStu);

    // Auto-open the student's active level if none open yet
    if (openState.size === 0 && stats.activeLevel?.id) {
      openState.add(stats.activeLevel.id);
    }

    container.innerHTML = `
      <div class="ncu-skill-root" style="display:flex;flex-direction:column;gap:14px;">
        <!-- Analytics Summary Header Card -->
        <section style="padding:18px 20px;border-radius:20px;background:var(--surface,var(--ds-surface));border:1px solid var(--border,var(--ds-border));display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--text-primary,var(--ds-text));">Chess Skill Analytics &amp; Level Syllabus</h3>
                <span style="padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;background:${stats.activeLevel.accent}20;color:${stats.activeLevel.accent};border:1px solid ${stats.activeLevel.accent}55;">
                  ${escapeHtml(stats.activeLevel.title)}
                </span>
                ${editable
                  ? `<span class="ds-badge success" style="font-size:10.5px;">Coach Edit Access</span>`
                  : `<span class="ds-badge neutral" style="font-size:10.5px;">${Icon('lock', { size: 11 })} Read-Only</span>`}
              </div>
              <p class="ds-caption" style="margin:4px 0 0;">
                ${editable
                  ? 'Tick mastered topics under each level, or use Promote buttons to auto-tick all lower-level prerequisites.'
                  : 'Your official NCU learning progress evaluated by your coaches. Only coaches & admins can update ticks.'}
                ${stats.updatedBy ? ` · Last updated by <strong>${escapeHtml(stats.updatedBy)}</strong>${stats.updatedAt ? ` (${escapeHtml(String(stats.updatedAt).slice(0, 10))})` : ''}` : ''}
              </p>
            </div>
            <div style="text-align:right;" class="ds-num">
              <div style="font-size:28px;font-weight:900;line-height:1;color:var(--text-primary,var(--ds-text));">${stats.overallPct}%</div>
              <div class="ds-caption" style="margin-top:2px;font-weight:700;">${stats.totalTicked} / ${stats.totalItems} skills</div>
            </div>
          </div>

          <!-- 4 Level Progress Cards -->
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;">
            ${stats.levelStats.map(ls => `
              <div class="ncu-lvl-kpi" data-lvl="${escapeHtml(ls.id)}" style="padding:12px 14px;border-radius:14px;background:var(--surface-raised,var(--ds-surface-2));border:1px solid ${stats.activeLevel.id === ls.id ? ls.accent + '88' : 'var(--border,var(--ds-border))'};cursor:pointer;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="font-size:12px;font-weight:800;color:var(--text-primary,var(--ds-text));">${escapeHtml(ls.title.replace(' Level', ''))}</span>
                  <span class="ds-num" style="font-size:12.5px;font-weight:800;color:${ls.accent};">${ls.pct}%</span>
                </div>
                <div style="height:6px;border-radius:999px;background:var(--border,var(--ds-border));overflow:hidden;margin:8px 0 5px;">
                  <div style="width:${ls.pct}%;height:100%;background:${ls.accent};border-radius:999px;"></div>
                </div>
                <div class="ds-caption ds-num" style="font-size:10.5px;">${ls.done}/${ls.total} · ${escapeHtml(ls.ratingRange)}</div>
              </div>
            `).join('')}
          </div>

          <!-- Domain Skill Breakdown Bars (Opening / Middlegame / Endgame / Tactics / Strategy) -->
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;padding-top:10px;border-top:1px solid var(--border,var(--ds-border));">
            ${stats.domainStats.map(ds => `
              <div style="display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;">
                  <span style="color:var(--text-secondary,var(--ds-text-muted));">${escapeHtml(ds.label)}</span>
                  <span class="ds-num" style="color:${ds.color};">${ds.pct}% (${ds.done}/${ds.total})</span>
                </div>
                <div style="height:6px;border-radius:999px;background:var(--surface-raised,var(--ds-surface-2));overflow:hidden;">
                  <div style="width:${ds.pct}%;height:100%;background:${ds.color};border-radius:999px;"></div>
                </div>
              </div>
            `).join('')}
          </div>

          ${editable ? `
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--border,var(--ds-border));">
              <span class="ds-caption" style="font-weight:800;margin-right:4px;">Quick Level Promote (Auto-ticks all lower tiers):</span>
              ${CHESS_CURRICULUM_LEVELS.map(lvl => `
                <button type="button" class="ncu-promote-lvl-btn ds-btn ds-btn-secondary ds-btn-sm" data-lvl="${escapeHtml(lvl.id)}" style="height:30px;font-size:11.5px;font-weight:700;border-color:${lvl.accent}66;color:${lvl.accent};">
                  ${lvl.id === 'beginner' ? 'Set Beginner' : `Promote → ${escapeHtml(lvl.title.replace(' Level', ''))}`}
                </button>
              `).join('')}
            </div>
          ` : ''}
        </section>

        <!-- Collapsible Up/Down Accordion Levels -->
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${CHESS_CURRICULUM_LEVELS.map((lvl, lIdx) => {
            const ls = stats.levelStats[lIdx];
            const isOpen = openState.has(lvl.id);
            return `
              <div style="border-radius:18px;background:var(--surface,var(--ds-surface));border:1px solid ${isOpen ? lvl.accent + '66' : 'var(--border,var(--ds-border))'};overflow:hidden;">
                <button type="button" class="ncu-acc-toggle" data-lvl="${escapeHtml(lvl.id)}" aria-expanded="${isOpen ? 'true' : 'false'}" style="width:100%;padding:14px 18px;background:transparent;border:none;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;text-align:left;color:var(--text-primary,var(--ds-text));">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                    <span style="width:28px;height:28px;border-radius:10px;background:${lvl.accent}20;color:${lvl.accent};display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;flex-shrink:0;">${lvl.rank}</span>
                    <div style="min-width:0;">
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span style="font-size:15px;font-weight:800;">${escapeHtml(lvl.title)}</span>
                        <span class="ds-caption ds-num" style="font-size:11px;">${escapeHtml(lvl.ratingRange)}</span>
                      </div>
                      <div class="ds-caption" style="font-size:11.5px;margin-top:2px;">${escapeHtml(lvl.description)}</div>
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">
                    <span class="ds-num" style="padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:800;background:${ls.pct === 100 ? lvl.accent : lvl.accent + '1a'};color:${ls.pct === 100 ? '#ffffff' : lvl.accent};">${ls.done}/${ls.total} · ${ls.pct}%</span>
                    <span style="display:inline-flex;transform:rotate(${isOpen ? '180deg' : '0deg'});transition:transform 0.18s ease;">${Icon('chevron-down', { size: 18 })}</span>
                  </div>
                </button>

                ${isOpen ? `
                  <div style="padding:0 18px 18px;display:flex;flex-direction:column;gap:12px;border-top:1px solid var(--border,var(--ds-border));padding-top:14px;">
                    ${lvl.categories.map((cat, cIdx) => {
                      const cs = ls.categories[cIdx];
                      const allCatDone = cs.done === cs.total;
                      return `
                        <div style="padding:12px 14px;border-radius:14px;background:var(--surface-raised,var(--ds-surface-2));border:1px solid var(--border,var(--ds-border));">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
                            <div style="display:flex;align-items:center;gap:8px;">
                              <span style="font-size:13px;font-weight:800;color:var(--text-primary,var(--ds-text));">${escapeHtml(cat.title)}</span>
                              <span class="ds-num ds-caption" style="font-size:11px;font-weight:700;">${cs.done}/${cs.total} (${cs.pct}%)</span>
                            </div>
                            ${editable ? `
                              <button type="button" class="ncu-cat-toggle-all ds-btn ds-btn-secondary ds-btn-sm" data-cat-ids="${escapeHtml(cat.items.map(i => i.id).join(','))}" data-check="${allCatDone ? '0' : '1'}" style="height:26px;font-size:10.5px;padding:0 9px;">
                                ${allCatDone ? 'Untick All' : 'Tick All'}
                              </button>
                            ` : ''}
                          </div>
                          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:6px;">
                            ${cat.items.map(it => {
                              const checked = Boolean(stats.tickedMap[it.id]);
                              return `
                                <label style="display:flex;align-items:flex-start;gap:8px;padding:7px 9px;border-radius:10px;background:var(--surface,var(--ds-surface));border:1px solid ${checked ? lvl.accent + '55' : 'var(--border,var(--ds-border))'};cursor:${editable ? 'pointer' : 'default'};font-size:12px;line-height:1.35;color:var(--text-primary,var(--ds-text));">
                                  ${editable
                                    ? `<input type="checkbox" class="ncu-skill-chk" data-skill-id="${escapeHtml(it.id)}" ${checked ? 'checked' : ''} style="width:15px;height:15px;margin-top:1px;accent-color:${lvl.accent};flex-shrink:0;" />`
                                    : `<span style="width:16px;height:16px;border-radius:5px;border:1.5px solid ${checked ? lvl.accent : 'var(--border,var(--ds-border))'};background:${checked ? lvl.accent : 'transparent'};color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:900;flex-shrink:0;margin-top:1px;">${checked ? '✓' : ''}</span>`}
                                  <span style="${checked ? 'font-weight:600;' : 'color:var(--text-secondary,var(--ds-text-muted));'}">${escapeHtml(it.text)}</span>
                                </label>
                              `;
                            }).join('')}
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <!-- Coach Remarks Footer Card -->
        <div style="padding:14px 18px;border-radius:16px;background:var(--surface,var(--ds-surface));border:1px solid var(--border,var(--ds-border));display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:13px;font-weight:800;color:var(--text-primary,var(--ds-text));">Coach Skill Feedback Note</div>
          ${editable ? `
            <textarea id="ncu-skill-note-inp" class="ds-textarea" rows="2" placeholder="Write what this student should focus on next (visible to the student in read-only mode)...">${escapeHtml(stats.coachNote)}</textarea>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" id="ncu-skill-note-save" class="ds-btn ds-btn-primary ds-btn-sm">Save Feedback Note</button>
            </div>
          ` : `
            <div style="font-size:12.5px;color:var(--text-secondary,var(--ds-text-muted));line-height:1.5;">
              ${stats.coachNote ? escapeHtml(stats.coachNote) : 'No coach feedback note added yet.'}
            </div>
          `}
        </div>
      </div>
    `;

    // Toggle accordions
    container.querySelectorAll('.ncu-acc-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const lid = btn.dataset.lvl;
        if (openState.has(lid)) openState.delete(lid);
        else openState.add(lid);
        render();
      });
    });
    container.querySelectorAll('.ncu-lvl-kpi').forEach(card => {
      card.addEventListener('click', () => {
        const lid = card.dataset.lvl;
        if (lid) { openState.add(lid); render(); }
      });
    });

    if (!editable) return;

    const persistSkills = (nextMap, extra = {}) => {
      const ok = store.updateStudentCurriculum?.(freshStu.id, {
        skillChecklist: nextMap,
        ...extra
      });
      if (!ok) {
        showToast('Only Coaches and Admins can update student skill progress.', 'error');
        return false;
      }
      if (typeof options.onUpdated === 'function') options.onUpdated(ok);
      render();
      return true;
    };

    container.querySelectorAll('.ncu-skill-chk').forEach(chk => {
      chk.addEventListener('change', () => {
        const nextMap = { ...(freshStu.skillChecklist && typeof freshStu.skillChecklist === 'object' ? freshStu.skillChecklist : {}) };
        if (chk.checked) nextMap[chk.dataset.skillId] = true;
        else delete nextMap[chk.dataset.skillId];
        persistSkills(nextMap);
      });
    });

    container.querySelectorAll('.ncu-cat-toggle-all').forEach(btn => {
      btn.addEventListener('click', () => {
        const ids = String(btn.dataset.catIds || '').split(',').filter(Boolean);
        const shouldCheck = btn.dataset.check === '1';
        const nextMap = { ...(freshStu.skillChecklist && typeof freshStu.skillChecklist === 'object' ? freshStu.skillChecklist : {}) };
        ids.forEach(id => {
          if (shouldCheck) nextMap[id] = true;
          else delete nextMap[id];
        });
        persistSkills(nextMap);
      });
    });

    container.querySelectorAll('.ncu-promote-lvl-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetLvlId = btn.dataset.lvl;
        const targetLvl = CHESS_CURRICULUM_LEVELS.find(l => l.id === targetLvlId);
        if (!targetLvl) return;
        const nextMap = { ...(freshStu.skillChecklist && typeof freshStu.skillChecklist === 'object' ? freshStu.skillChecklist : {}) };
        if (targetLvl.rank > 1) {
          const prevLvl = CHESS_CURRICULUM_LEVELS[targetLvl.rank - 2];
          getAllSkillIdsUpToLevel(prevLvl.id).forEach(id => { nextMap[id] = true; });
        }
        openState.add(targetLvlId);
        if (persistSkills(nextMap, { curriculumLevel: targetLvlId })) {
          showToast(
            targetLvl.rank > 1
              ? `Promoted ${freshStu.name} to ${targetLvl.title}! All prerequisite levels auto-ticked.`
              : `Set ${freshStu.name} to ${targetLvl.title}.`,
            'success'
          );
        }
      });
    });

    container.querySelector('#ncu-skill-note-save')?.addEventListener('click', () => {
      const note = container.querySelector('#ncu-skill-note-inp')?.value?.trim() || '';
      const nextMap = { ...(freshStu.skillChecklist && typeof freshStu.skillChecklist === 'object' ? freshStu.skillChecklist : {}) };
      if (persistSkills(nextMap, { curriculumNote: note })) {
        showToast('Saved coach skill feedback note.', 'success');
      }
    });
  };

  render();
}

export function openStudentSkillsModal(store, studentId, onUpdated) {
  const stu = (store.customers || []).find(c => c && String(c.id) === String(studentId));
  if (!stu) return;
  document.getElementById('ncu-stu-skills-modal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'ncu-stu-skills-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(2,6,23,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;';
  modal.innerHTML = `
    <div class="ds-card" role="dialog" aria-modal="true" aria-label="Student Skill Analytics" style="width:100%;max-width:860px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;padding:0;border-radius:20px;box-shadow:0 24px 64px rgba(0,0,0,0.45);">
      <div style="padding:14px 20px;border-bottom:1px solid var(--border,var(--ds-border));display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--text-primary,var(--ds-text));">${escapeHtml(stu.name)} — Skill Analytics &amp; Level Syllabus</h3>
          <div class="ds-caption">${escapeHtml(stu.studentNo || 'NCU')} · ${escapeHtml(stu.branchName || 'Academy')}</div>
        </div>
        <button type="button" id="ncu-sm-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
      </div>
      <div id="ncu-sm-body" style="padding:16px 20px;overflow-y:auto;flex:1;"></div>
    </div>
  `;
  document.body.appendChild(modal);
  const close = () => modal.remove();
  modal.querySelector('#ncu-sm-close').onclick = close;
  bindSafeBackdropClose(modal, close);
  mountStudentSkillAnalytics(modal.querySelector('#ncu-sm-body'), store, stu, { onUpdated });
}
