// ==========================================================================
// NINTAVUR CHESS UNION — FEEDBACK, SUGGESTIONS & 2-WAY ADMIN CHAT
// Student / Coach -> Submit Feedback, Improvements, Suggestions & Chat
// Admin -> View From Whom, What, Exact Date/Time, Filter & Reply Live
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, renderEmptyState } from '../utils/uiSystem.js';

let selectedThreadId = null;
let adminRoleFilter = 'all'; // 'all' | 'unread' | 'student' | 'coach' | 'resolved'
let adminCatFilter = 'ALL';
let adminSearchQuery = '';
let selectedComposerCategory = 'Feedback';

function formatExactDateTime(isoStr) {
  if (!isoStr) return 'Just now';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr).slice(0, 16).replace('T', ' ');
  return d.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function getCatBadgeStyle(cat = 'Feedback') {
  switch (cat) {
    case 'Improvement':
      return 'background:rgba(139,92,246,0.14);color:#7c3aed;border:1px solid rgba(139,92,246,0.35);';
    case 'Suggestion':
      return 'background:rgba(14,165,233,0.14);color:#0284c7;border:1px solid rgba(14,165,233,0.35);';
    case 'Chat':
      return 'background:rgba(16,185,129,0.14);color:#059669;border:1px solid rgba(16,185,129,0.35);';
    default:
      return 'background:rgba(245,158,11,0.15);color:#d97706;border:1px solid rgba(245,158,11,0.38);';
  }
}

export function renderFeedbackChatView(container, store) {
  if (!container || !store) return;

  const preview = store.viewAsPreview || null;
  const isMemberMode = Boolean(
    preview?.mode === 'student' ||
    preview?.mode === 'coach' ||
    store.isStudent?.() ||
    store.isCoach?.()
  );
  const memberRole = preview?.mode || (store.isStudent?.() ? 'student' : store.isCoach?.() ? 'coach' : 'staff');
  const myStudent = memberRole === 'student' ? store.getMyStudentProfile?.() : null;
  const myCoach = memberRole === 'coach' ? store.getMyCoachProfile?.() : null;

  const allThreads = [...(Array.isArray(store.feedbackMessages) ? store.feedbackMessages : [])]
    .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));

  const cleanMyEmail = String(myStudent?.email || myCoach?.email || store.currentUser?.email || '').toLowerCase().trim();
  const myActorId = String(myStudent?.id || myCoach?.id || store.currentUser?.id || '');

  const visibleThreads = isMemberMode
    ? allThreads.filter(t => {
        if (!t) return false;
        if (myActorId && String(t.authorId || '') === myActorId) return true;
        if (cleanMyEmail && String(t.authorEmail || '').toLowerCase().trim() === cleanMyEmail) return true;
        return false;
      })
    : allThreads.filter(t => {
        if (!t) return false;
        if (adminRoleFilter === 'unread' && !(t.unreadByAdmin || t.status === 'New')) return false;
        if (adminRoleFilter === 'student' && t.authorType !== 'student') return false;
        if (adminRoleFilter === 'coach' && t.authorType !== 'coach') return false;
        if (adminRoleFilter === 'resolved' && t.status !== 'Resolved') return false;
        if (adminCatFilter !== 'ALL' && t.category !== adminCatFilter) return false;
        if (adminSearchQuery.trim()) {
          const q = adminSearchQuery.trim().toLowerCase();
          const hay = `${t.authorName || ''} ${t.authorEmail || ''} ${t.branchName || ''} ${t.subject || ''} ${t.message || ''} ${t.category || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

  if (!selectedThreadId || !visibleThreads.some(t => t.id === selectedThreadId)) {
    selectedThreadId = visibleThreads[0]?.id || null;
  }
  const activeThread = visibleThreads.find(t => t.id === selectedThreadId) || null;

  const totalCount = allThreads.length;
  const newCount = allThreads.filter(t => t && (t.unreadByAdmin || t.status === 'New')).length;
  const stuCount = allThreads.filter(t => t && t.authorType === 'student').length;
  const coaCount = allThreads.filter(t => t && t.authorType === 'coach').length;

  const renderChatConversationHtml = (thread) => {
    if (!thread) {
      return `
        <div style="padding:36px 20px;text-align:center;">
          ${renderEmptyState({
            icon: 'message-square',
            title: isMemberMode ? 'No Conversation Selected' : 'Select a Message to Reply',
            description: isMemberMode
              ? 'Send your feedback, improvement idea, or question using the form to start chatting with Admin.'
              : 'Click any Student or Coach message from the inbox to inspect sender details, timestamp, and reply.'
          })}
        </div>
      `;
    }
    const replies = Array.isArray(thread.replies) ? thread.replies : [];
    const roleTagColor = thread.authorType === 'student' ? '#2563eb' : thread.authorType === 'coach' ? '#d97706' : '#059669';
    return `
      <div style="display:flex;flex-direction:column;height:100%;gap:12px;">
        <!-- Thread Header: From Whom + What + Exact Time -->
        <div style="padding:12px 14px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
              <span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;text-transform:uppercase;${getCatBadgeStyle(thread.category)}">${escapeHtml(thread.category || 'Feedback')}</span>
              <span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;text-transform:uppercase;background:${roleTagColor}18;color:${roleTagColor};border:1px solid ${roleTagColor}44;">
                ${escapeHtml(thread.authorType === 'student' ? 'Student' : thread.authorType === 'coach' ? 'Coach' : 'Staff')}
              </span>
              <span class="ds-badge ${thread.status === 'Resolved' ? 'success' : thread.status === 'Replied' ? 'primary' : 'warning'}" style="font-size:10px;">
                ${escapeHtml(thread.status || 'New')}
              </span>
            </div>
            <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">${escapeHtml(thread.subject || thread.category || 'Message')}</h3>
            <div class="ds-caption" style="margin-top:4px;">
              <strong>From:</strong> ${escapeHtml(thread.authorName || 'Member')}
              ${thread.authorCode ? ` (${escapeHtml(thread.authorCode)})` : ''}
              ${thread.branchName ? ` · <strong>Branch:</strong> ${escapeHtml(thread.branchName)}` : ''}
              ${thread.authorEmail ? ` · ${escapeHtml(thread.authorEmail)}` : ''}
            </div>
            <div class="ds-caption ds-num" style="margin-top:2px;">
              <strong>Sent At:</strong> ${escapeHtml(formatExactDateTime(thread.createdAt))}
            </div>
          </div>
          ${!isMemberMode ? `
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${thread.status !== 'Resolved'
                ? `<button type="button" id="fb-mark-resolved-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:#059669;border-color:rgba(16,185,129,0.4);">Mark Resolved</button>`
                : `<button type="button" id="fb-reopen-btn" class="ds-btn ds-btn-secondary ds-btn-sm">Reopen</button>`
              }
            </div>
          ` : ''}
        </div>

        <!-- Chat Bubble Timeline -->
        <div class="ncu-chat-scroll" style="flex:1;min-height:220px;max-height:420px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:6px 4px;">
          <!-- Initial Message -->
          ${(() => {
            const isSelfOrigin = isMemberMode;
            return `
              <div style="display:flex;flex-direction:column;align-items:${isSelfOrigin ? 'flex-end' : 'flex-start'};">
                <div style="max-width:86%;padding:11px 14px;border-radius:${isSelfOrigin ? '14px 14px 4px 14px' : '14px 14px 14px 4px'};background:${isSelfOrigin ? 'linear-gradient(135deg,#0f172a,#1e3a8a)' : 'var(--ds-surface-2)'};color:${isSelfOrigin ? '#ffffff' : 'var(--ds-text)'};border:1px solid ${isSelfOrigin ? 'rgba(59,130,246,0.4)' : 'var(--ds-border)'};">
                  <div style="font-size:10.5px;font-weight:800;opacity:0.85;margin-bottom:3px;">
                    ${escapeHtml(thread.authorName || 'Member')} · ${escapeHtml(formatExactDateTime(thread.createdAt))}
                  </div>
                  <div style="font-size:13px;line-height:1.5;white-space:pre-wrap;">${escapeHtml(thread.message)}</div>
                </div>
              </div>
            `;
          })()}

          <!-- Replies -->
          ${replies.map(r => {
            const sentByAdmin = r.senderRole === 'admin';
            const isSelf = isMemberMode ? !sentByAdmin : sentByAdmin;
            return `
              <div style="display:flex;flex-direction:column;align-items:${isSelf ? 'flex-end' : 'flex-start'};">
                <div style="max-width:86%;padding:10px 13px;border-radius:${isSelf ? '14px 14px 4px 14px' : '14px 14px 14px 4px'};background:${isSelf ? 'linear-gradient(135deg,#065f46,#047857)' : 'var(--ds-surface-2)'};color:${isSelf ? '#ffffff' : 'var(--ds-text)'};border:1px solid ${isSelf ? 'rgba(16,185,129,0.45)' : 'var(--ds-border)'};">
                  <div style="font-size:10.5px;font-weight:800;opacity:0.88;margin-bottom:3px;">
                    ${escapeHtml(sentByAdmin ? `${r.senderName || 'Admin'} (Admin Reply)` : (r.senderName || thread.authorName))} · ${escapeHtml(formatExactDateTime(r.createdAt))}
                  </div>
                  <div style="font-size:13px;line-height:1.5;white-space:pre-wrap;">${escapeHtml(r.text)}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Inline Reply / Chat Box -->
        <form id="fb-reply-form" style="display:flex;gap:8px;align-items:flex-end;padding-top:10px;border-top:1px solid var(--ds-border);">
          <textarea id="fb-reply-input" class="ds-input" rows="2" placeholder="${isMemberMode ? 'Write a follow-up message to Admin...' : 'Write your reply to ' + escapeHtml(thread.authorName || 'member') + '...'}" style="flex:1;min-height:46px;resize:vertical;" required></textarea>
          <button type="submit" id="fb-reply-send-btn" class="ds-btn ds-btn-primary" style="min-height:46px;padding:0 16px;flex-shrink:0;">
            ${Icon('arrow-right', { size: 15 })}<span>${isMemberMode ? 'Send' : 'Reply'}</span>
          </button>
        </form>
      </div>
    `;
  };

  container.innerHTML = `
    <style>
      .ncu-fb-root { padding: 14px 18px 64px; max-width: 1320px; width: 100%; box-sizing: border-box; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; min-width: 0; }
      .ncu-fb-root *, .ncu-fb-root *::before, .ncu-fb-root *::after { box-sizing: border-box; }
      .ncu-fb-grid { display: grid; grid-template-columns: minmax(300px, 0.92fr) minmax(340px, 1.08fr); gap: 16px; align-items: start; width: 100%; min-width: 0; }
      .ncu-fb-grid > * { min-width: 0; max-width: 100%; }
      .ncu-fb-root .ds-card { min-width: 0; max-width: 100%; overflow: hidden; }
      .ncu-fb-cat-row { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; max-width: 100%; }
      .ncu-fb-cat-pill {
        padding: 5px 11px; border-radius: 999px; font-size: 11.5px; font-weight: 700; cursor: pointer;
        border: 1px solid var(--ds-border); background: var(--ds-surface-2); color: var(--ds-text-muted); transition: all 0.15s ease;
        max-width: 100%;
      }
      .ncu-fb-cat-pill.is-active {
        background: #2563eb; color: #ffffff; border-color: #2563eb;
      }
      .ncu-fb-item {
        padding: 11px 12px; border-radius: 11px; border: 1px solid var(--ds-border); background: var(--ds-surface-2);
        cursor: pointer; transition: border-color 0.15s ease, transform 0.12s ease; text-align: left; width: 100%; max-width: 100%; min-width: 0; overflow: hidden;
      }
      .ncu-fb-item.is-selected {
        border-color: var(--ds-accent, #2563eb);
        box-shadow: 0 0 0 2px rgba(37,99,235,0.18);
      }
      @media (max-width: 900px) {
        .ncu-fb-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 12px !important; }
      }
      @media (max-width: 768px) {
        .ncu-fb-root { padding: 10px 8px 80px !important; }
      }
    </style>

    <div class="ncu-fb-root">
      ${preview ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:12px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.45);color:var(--ds-text);">
          <div style="font-size:13px;font-weight:700;">Admin Preview Mode — Viewing Feedback &amp; Chat as <strong>${escapeHtml(preview.name || 'Member')}</strong></div>
          <button type="button" id="fb-exit-preview-btn" class="ds-btn ds-btn-primary ds-btn-sm">Exit Preview</button>
        </div>
      ` : ''}

      <section style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;">
        <div>
          <h2 style="margin:0;font-size:21px;font-weight:900;color:var(--ds-text);">
            ${isMemberMode ? 'Feedback, Suggestions &amp; Admin Chat' : 'Student &amp; Coach Feedback Inbox &amp; Chat'}
          </h2>
          <p class="ds-caption" style="margin:3px 0 0;">
            ${isMemberMode
              ? 'Share your feedback, class improvements, suggestions, or chat directly with Nintavur Chess Union Admin.'
              : 'Review every message with sender identity, role, branch, timestamp, and send live replies back.'}
          </p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          ${!isMemberMode ? `
            <span class="ds-badge neutral">Total: ${totalCount}</span>
            <span class="ds-badge ${newCount > 0 ? 'warning' : 'success'}">Pending / New: ${newCount}</span>
            <span class="ds-badge primary">Students: ${stuCount}</span>
            <span class="ds-badge neutral">Coaches: ${coaCount}</span>
          ` : ''}
          ${!preview ? `
            <button type="button" id="fb-sync-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Sync latest chats &amp; messages from cloud">
              ${Icon('refresh', { size: 13 })}<span>Refresh</span>
            </button>
          ` : ''}
        </div>
      </section>

      <div class="ncu-fb-grid">
        <!-- Left Column: Composer (Members) OR Filterable Inbox (Admin) -->
        <div style="display:flex;flex-direction:column;gap:14px;">
          ${isMemberMode ? `
            <section class="ds-card" style="padding:18px;">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
                <span class="ds-icon-chip primary" style="width:30px;height:30px;border-radius:9px;">${Icon('message-square', { size: 15 })}</span>
                <div>
                  <h3 style="margin:0;font-size:15px;font-weight:800;">Send Feedback or Start Chat</h3>
                  <p class="ds-caption" style="margin:1px 0 0;">Delivered directly to Admin with your name &amp; time</p>
                </div>
              </div>
              <form id="fb-compose-form" style="display:flex;flex-direction:column;gap:10px;">
                <div>
                  <div class="ds-caption" style="margin-bottom:5px;font-weight:700;">Type</div>
                  <div class="ncu-fb-cat-row">
                    ${['Feedback', 'Improvement', 'Suggestion', 'Chat'].map(cat => `
                      <button type="button" class="ncu-fb-cat-pill ${selectedComposerCategory === cat ? 'is-active' : ''}" data-fb-cat="${cat}">${cat}</button>
                    `).join('')}
                  </div>
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Topic / Subject</label>
                  <input type="text" id="fb-subject-input" class="ds-input" placeholder="e.g. Weekend tournament timing or branch facilities" maxlength="140" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Your Message</label>
                  <textarea id="fb-msg-input" class="ds-input" rows="3" placeholder="Write your feedback, improvement idea, or question for Admin..." required></textarea>
                </div>
                <button type="submit" id="fb-compose-submit" class="ds-btn ds-btn-primary">
                  ${Icon('arrow-right', { size: 15 })}<span>Send to Admin</span>
                </button>
              </form>
            </section>
          ` : `
            <section class="ds-card" style="padding:14px;display:flex;flex-direction:column;gap:10px;">
              <input type="text" id="fb-admin-search" class="ds-input" placeholder="Search sender name, branch, message..." value="${escapeHtml(adminSearchQuery)}" />
              <div class="ncu-fb-cat-row">
                ${[
                  ['all', `All (${totalCount})`],
                  ['unread', `New / Unread (${newCount})`],
                  ['student', `Students (${stuCount})`],
                  ['coach', `Coaches (${coaCount})`],
                  ['resolved', 'Resolved']
                ].map(([key, lbl]) => `
                  <button type="button" class="ncu-fb-cat-pill ${adminRoleFilter === key ? 'is-active' : ''}" data-fb-rfilter="${key}">${lbl}</button>
                `).join('')}
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <label class="ds-caption" style="font-weight:700;">Category:</label>
                <select id="fb-admin-cat-sel" class="ds-select" style="height:32px;font-size:12px;flex:1;">
                  <option value="ALL" ${adminCatFilter === 'ALL' ? 'selected' : ''}>All Types</option>
                  <option value="Feedback" ${adminCatFilter === 'Feedback' ? 'selected' : ''}>Feedback</option>
                  <option value="Improvement" ${adminCatFilter === 'Improvement' ? 'selected' : ''}>Improvement</option>
                  <option value="Suggestion" ${adminCatFilter === 'Suggestion' ? 'selected' : ''}>Suggestion</option>
                  <option value="Chat" ${adminCatFilter === 'Chat' ? 'selected' : ''}>Direct Chat</option>
                </select>
              </div>
            </section>
          `}

          <!-- Threads List -->
          <section class="ds-card" style="padding:14px;">
            <div style="font-size:13.5px;font-weight:800;margin-bottom:10px;color:var(--ds-text);">
              ${isMemberMode ? `Your Conversations (${visibleThreads.length})` : `Messages (${visibleThreads.length})`}
            </div>
            ${visibleThreads.length === 0 ? `
              <div style="padding:20px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:12.5px;text-align:center;">
                ${isMemberMode ? 'You have not sent any feedback or chat messages yet.' : 'No feedback messages match your filters yet.'}
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:8px;max-height:460px;overflow-y:auto;">
                ${visibleThreads.map(t => {
                  const isSel = activeThread && activeThread.id === t.id;
                  const rCount = Array.isArray(t.replies) ? t.replies.length : 0;
                  const roleCol = t.authorType === 'student' ? '#2563eb' : t.authorType === 'coach' ? '#d97706' : '#059669';
                  return `
                    <button type="button" class="ncu-fb-item ${isSel ? 'is-selected' : ''}" data-fb-thread="${escapeHtml(t.id)}">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                          <span style="padding:1px 7px;border-radius:999px;font-size:9.5px;font-weight:800;${getCatBadgeStyle(t.category)}">${escapeHtml(t.category || 'Feedback')}</span>
                          <span style="font-size:10px;font-weight:800;color:${roleCol};text-transform:uppercase;">${escapeHtml(t.authorType || 'member')}</span>
                          ${(isMemberMode ? t.unreadByUser : t.unreadByAdmin) ? `<span style="width:7px;height:7px;border-radius:50%;background:#ef4444;display:inline-block;" title="Unread"></span>` : ''}
                        </div>
                        <span class="ds-badge ${t.status === 'Resolved' ? 'success' : t.status === 'Replied' ? 'primary' : 'warning'}" style="font-size:9.5px;">${escapeHtml(t.status || 'New')}</span>
                      </div>
                      <div style="font-size:13px;font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${escapeHtml(t.authorName || 'Member')} · ${escapeHtml(t.subject || t.category || 'Message')}
                      </div>
                      <div class="ds-caption" style="margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                        ${escapeHtml(t.message || '')}
                      </div>
                      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;margin-top:6px;font-size:10.5px;color:var(--ds-text-muted);">
                        <span class="ds-num">${escapeHtml(formatExactDateTime(t.updatedAt || t.createdAt))}</span>
                        <span>${t.branchName ? `${escapeHtml(t.branchName)} · ` : ''}${rCount} ${rCount === 1 ? 'reply' : 'replies'}</span>
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            `}
          </section>
        </div>

        <!-- Right Column: Live Chat & Reply View -->
        <section class="ds-card" style="padding:18px;min-height:420px;display:flex;flex-direction:column;">
          ${renderChatConversationHtml(activeThread)}
        </section>
      </div>
    </div>
  `;

  container.querySelector('#fb-exit-preview-btn')?.addEventListener('click', () => {
    store.clearViewAsPreview?.();
    if (typeof window.__exitViewAsPreview === 'function') window.__exitViewAsPreview();
  });

  if (!preview && typeof store.syncFeedbackFromCloud === 'function') {
    store.syncFeedbackFromCloud().catch(() => {});
  }

  container.querySelector('#fb-sync-btn')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    btn.disabled = true;
    try {
      await store.syncFeedbackFromCloud?.({ force: true });
      renderFeedbackChatView(container, store);
    } finally {
      if (document.body.contains(btn)) btn.disabled = false;
    }
  });

  container.querySelectorAll('[data-fb-cat]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedComposerCategory = btn.dataset.fbCat || 'Feedback';
      container.querySelectorAll('[data-fb-cat]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });

  container.querySelectorAll('[data-fb-rfilter]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminRoleFilter = btn.dataset.fbRfilter || 'all';
      renderFeedbackChatView(container, store);
    });
  });

  container.querySelector('#fb-admin-cat-sel')?.addEventListener('change', (e) => {
    adminCatFilter = e.target.value || 'ALL';
    renderFeedbackChatView(container, store);
  });

  container.querySelector('#fb-admin-search')?.addEventListener('input', (e) => {
    adminSearchQuery = e.target.value || '';
    renderFeedbackChatView(container, store);
    const inp = container.querySelector('#fb-admin-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(adminSearchQuery.length, adminSearchQuery.length);
    }
  });

  container.querySelectorAll('[data-fb-thread]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedThreadId = btn.dataset.fbThread || null;
      renderFeedbackChatView(container, store);
    });
  });

  container.querySelector('#fb-compose-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const subj = container.querySelector('#fb-subject-input')?.value || '';
    const msg = container.querySelector('#fb-msg-input')?.value || '';
    const btn = container.querySelector('#fb-compose-submit');
    if (btn) btn.disabled = true;
    try {
      const saved = await store.submitFeedbackMessage({
        category: selectedComposerCategory,
        subject: subj || `${selectedComposerCategory} from ${myStudent?.name || myCoach?.name || store.currentUser?.name || 'Member'}`,
        message: msg
      });
      selectedThreadId = saved?.id || selectedThreadId;
      showToast('Sent to Admin!', 'success');
      renderFeedbackChatView(container, store);
    } catch (err) {
      showToast(err?.message || 'Failed to send feedback.', 'error');
      if (btn) btn.disabled = false;
    }
  });

  container.querySelector('#fb-reply-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeThread) return;
    const text = container.querySelector('#fb-reply-input')?.value || '';
    const btn = container.querySelector('#fb-reply-send-btn');
    if (btn) btn.disabled = true;
    try {
      await store.replyToFeedbackMessage(activeThread.id, text);
      showToast(isMemberMode ? 'Message sent!' : 'Reply sent!', 'success');
      renderFeedbackChatView(container, store);
    } catch (err) {
      showToast(err?.message || 'Failed to send reply.', 'error');
      if (btn) btn.disabled = false;
    }
  });

  container.querySelector('#fb-mark-resolved-btn')?.addEventListener('click', async () => {
    if (!activeThread) return;
    await store.replyToFeedbackMessage(activeThread.id, '', 'Resolved');
    showToast('Marked as Resolved.', 'success');
    renderFeedbackChatView(container, store);
  });

  container.querySelector('#fb-reopen-btn')?.addEventListener('click', async () => {
    if (!activeThread) return;
    await store.replyToFeedbackMessage(activeThread.id, '', 'New');
    showToast('Conversation reopened.', 'info');
    renderFeedbackChatView(container, store);
  });
}
