// ==========================================================================
// NINTAVUR CHESS UNION — FEEDBACK INBOX & 2-WAY ADMIN CHAT (MOBILE-FIRST)
// Screen 1: Inbox (Summary Chips • Search + Category Sheet • Accent Pills • Swipe-to-Resolve)
// Screen 2: Thread (Back Bar • Collapsible Details Grid • Left/Right Bubbles • Sticky Composer)
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';

let selectedThreadId = null;
let mobileViewingThread = false;
let adminRoleFilter = 'all'; // 'all' | 'unread' | 'student' | 'coach' | 'resolved'
let adminCatFilter = 'ALL';
let adminSearchQuery = '';
let selectedComposerCategory = 'Feedback';

function getMemberInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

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

function formatRelativeTime(isoStr) {
  if (!isoStr) return 'Just now';
  const ts = Date.parse(isoStr);
  if (Number.isNaN(ts)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString('en-LK', { month: 'short', day: 'numeric' });
}

function getCatBadgeStyle(cat = 'Feedback') {
  switch (cat) {
    case 'Improvement':
      return 'background:rgba(139,92,246,0.14);color:#7c3aed;';
    case 'Suggestion':
      return 'background:rgba(14,165,233,0.14);color:#0284c7;';
    case 'Chat':
      return 'background:rgba(16,185,129,0.14);color:#059669;';
    default:
      return 'background:rgba(245,158,11,0.15);color:#d97706;';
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
    if (!selectedThreadId) mobileViewingThread = false;
  }
  const activeThread = visibleThreads.find(t => t.id === selectedThreadId) || null;

  const totalCount = allThreads.length;
  const newCount = allThreads.filter(t => t && (t.unreadByAdmin || t.status === 'New')).length;
  const stuCount = allThreads.filter(t => t && t.authorType === 'student').length;
  const coaCount = allThreads.filter(t => t && t.authorType === 'coach').length;
  const resolvedCount = allThreads.filter(t => t && t.status === 'Resolved').length;

  const renderThreadViewHtml = (thread) => {
    if (!thread) {
      return `
        <div class="fb-empty-card">
          <div class="fb-empty-icon">${Icon('chess-knight', { size: 28 })}</div>
          <h3 style="margin:0 0 6px;font-size:17px;font-weight:800;color:var(--ds-text);">${isMemberMode ? 'Start a conversation' : 'Select a conversation'}</h3>
          <p style="margin:0;font-size:13px;color:var(--ds-text-muted);">${isMemberMode ? 'Send your feedback, improvement idea, or question to chat with Admin.' : 'Tap any message from your inbox to read sender details and reply live.'}</p>
        </div>
      `;
    }
    const replies = Array.isArray(thread.replies) ? thread.replies : [];
    const roleLabel = thread.authorType === 'student' ? 'Student' : thread.authorType === 'coach' ? 'Coach' : 'Staff';
    const isResolved = thread.status === 'Resolved';
    return `
      <div class="fb-thread-shell">
        <!-- Thread Top Bar -->
        <div class="fb-thread-topbar">
          <button type="button" id="fb-mobile-back" class="fb-icon-circle fb-back-mobile-only" aria-label="Back to Inbox" title="Back to Inbox">
            ${Icon('chevron-left', { size: 20 })}
          </button>
          <div style="min-width:0;flex:1;">
            <div style="font-size:16px;font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(thread.authorName || 'Member')}</div>
            <div style="font-size:12px;color:var(--ds-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${escapeHtml(roleLabel)}${thread.branchName ? ` · ${escapeHtml(thread.branchName)}` : ''}
            </div>
          </div>
          ${!isMemberMode ? `
            ${!isResolved
              ? `<button type="button" id="fb-mark-resolved-btn" class="fb-resolve-btn" aria-label="Mark thread resolved">${Icon('check', { size: 15 })}<span>Mark resolved</span></button>`
              : `<button type="button" id="fb-reopen-btn" class="fb-reopen-btn" aria-label="Reopen thread">Reopen</button>`
            }
          ` : `
            <span class="fb-status-pill ${isResolved ? 'is-resolved' : 'is-new'}">${escapeHtml(thread.status || 'New')}</span>
          `}
        </div>

        <!-- Subject + Category Pill -->
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:0 2px;">
          <span style="padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:700;${getCatBadgeStyle(thread.category)}">${escapeHtml(thread.category || 'Feedback')}</span>
          <span class="fb-status-pill ${isResolved ? 'is-resolved' : 'is-new'}">${escapeHtml(thread.status || 'New')}</span>
          <span style="font-size:14px;font-weight:700;color:var(--ds-text);">${escapeHtml(thread.subject || thread.category || 'Message')}</span>
        </div>

        <!-- Collapsible Sender Details Card (Tidy 2-Column Grid) -->
        <details class="fb-details-card">
          <summary style="cursor:pointer;font-size:13px;font-weight:700;color:var(--ds-text);display:flex;align-items:center;justify-content:space-between;list-style:none;">
            <span>Details</span>
            <span style="font-size:11.5px;color:var(--ds-text-muted);font-weight:600;">${escapeHtml(formatRelativeTime(thread.createdAt))} · Tap to expand</span>
          </summary>
          <div class="fb-details-grid">
            <div>
              <div class="fb-det-lbl">Member ID</div>
              <div class="fb-det-val ds-num">${escapeHtml(thread.authorCode || thread.authorId || '—')}</div>
            </div>
            <div>
              <div class="fb-det-lbl">Branch</div>
              <div class="fb-det-val">${escapeHtml(thread.branchName || 'Main Academy')}</div>
            </div>
            <div>
              <div class="fb-det-lbl">Email</div>
              <div class="fb-det-val" style="word-break:break-all;">${escapeHtml(thread.authorEmail || '—')}</div>
            </div>
            <div>
              <div class="fb-det-lbl">Sent time</div>
              <div class="fb-det-val ds-num">${escapeHtml(formatExactDateTime(thread.createdAt))}</div>
            </div>
          </div>
        </details>

        <!-- Chat Bubbles Timeline -->
        <div class="fb-bubbles-scroll" aria-label="Conversation messages">
          ${(() => {
            const isSelfOrigin = isMemberMode;
            return `
              <div class="fb-bubble-row ${isSelfOrigin ? 'is-right' : 'is-left'}">
                <div class="fb-bubble ${isSelfOrigin ? 'is-accent' : 'is-grey'}">
                  <div class="fb-bubble-text">${escapeHtml(thread.message)}</div>
                  <div class="fb-bubble-time">${escapeHtml(thread.authorName || 'Member')} · ${escapeHtml(formatExactDateTime(thread.createdAt))}</div>
                </div>
              </div>
            `;
          })()}

          ${replies.map(r => {
            const sentByAdmin = r.senderRole === 'admin' || r.senderRole === 'staff';
            const isRight = isMemberMode ? !sentByAdmin : sentByAdmin;
            return `
              <div class="fb-bubble-row ${isRight ? 'is-right' : 'is-left'}">
                <div class="fb-bubble ${isRight ? 'is-accent' : 'is-grey'}">
                  <div class="fb-bubble-text">${escapeHtml(r.text)}</div>
                  <div class="fb-bubble-time">${escapeHtml(sentByAdmin ? `${r.senderName || 'Admin'}` : (r.senderName || thread.authorName))} · ${escapeHtml(formatExactDateTime(r.createdAt))}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Sticky Bottom Reply Composer -->
        <form id="fb-reply-form" class="fb-composer-bar">
          <input type="text" id="fb-reply-input" class="fb-composer-input" placeholder="${isMemberMode ? 'Write a message to Admin...' : 'Reply to ' + escapeHtml(thread.authorName || 'member') + '...'}" aria-label="Reply message" required />
          <button type="submit" id="fb-reply-send-btn" class="fb-composer-send" aria-label="Send message">
            ${Icon('arrow-right', { size: 18, color: '#ffffff' })}
          </button>
        </form>
      </div>
    `;
  };

  container.innerHTML = `
    <style>
      .fb-root {
        padding: 12px 18px 96px;
        max-width: 1280px;
        width: 100%;
        box-sizing: border-box;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
      }
      .fb-root *, .fb-root *::before, .fb-root *::after { box-sizing: border-box; }
      .fb-header-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .fb-title { margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.02em; color: var(--ds-text); line-height: 1.15; }
      .fb-subtitle { margin: 3px 0 0; font-size: 13px; font-weight: 500; color: var(--ds-text-muted); }
      .fb-icon-circle {
        width: 44px; height: 44px; min-width: 44px; border-radius: 999px; border: none;
        background: var(--ds-surface, #ffffff); color: var(--ds-text);
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.07);
        display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
        transition: transform 0.16s ease;
      }
      .fb-icon-circle:active { transform: scale(0.93); }
      html[data-theme="dark"] .fb-icon-circle { background: rgba(255,255,255,0.09); box-shadow: 0 4px 14px rgba(0,0,0,0.4); }
      .fb-summary-row { display: flex; gap: 10px; overflow-x: auto; padding: 2px 2px 6px; scrollbar-width: none; }
      .fb-summary-row::-webkit-scrollbar { display: none; }
      .fb-stat-mini {
        flex: 0 0 auto; min-width: 108px; padding: 10px 14px; border-radius: 20px;
        background: var(--ds-surface, #ffffff); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.05);
        display: flex; align-items: center; gap: 10px;
      }
      html[data-theme="dark"] .fb-stat-mini { border: 1px solid rgba(255,255,255,0.07); box-shadow: 0 6px 18px rgba(0,0,0,0.35); }
      .fb-stat-ico { width: 32px; height: 32px; border-radius: 11px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .fb-search-card {
        background: var(--ds-surface, #ffffff); border-radius: 22px; padding: 8px 8px 8px 14px;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
        display: flex; align-items: center; gap: 8px;
      }
      html[data-theme="dark"] .fb-search-card { border: 1px solid rgba(255,255,255,0.08); box-shadow: 0 8px 24px rgba(0,0,0,0.35); }
      .fb-search-input {
        flex: 1; min-width: 0; height: 44px; border: none !important; background: transparent !important;
        font-size: 14px; color: var(--ds-text); outline: none;
      }
      .fb-filter-btn {
        width: 44px; height: 44px; min-width: 44px; border-radius: 999px; border: none;
        background: var(--ds-surface-2, #f1f5f9); color: var(--ds-text);
        display: inline-flex; align-items: center; justify-content: center; cursor: pointer; position: relative;
        transition: transform 0.16s ease;
      }
      .fb-filter-btn.is-active { background: var(--ds-accent, #2563eb); color: #ffffff; }
      .fb-filter-btn:active { transform: scale(0.93); }
      .fb-pills-row { display: flex; gap: 8px; overflow-x: auto; padding: 0 2px 4px; scrollbar-width: none; }
      .fb-pills-row::-webkit-scrollbar { display: none; }
      .fb-pill {
        flex: 0 0 auto; min-height: 42px; padding: 0 15px; border-radius: 999px; border: none;
        background: var(--ds-surface, #ffffff); color: var(--ds-text-secondary, #475569);
        font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05); transition: all 0.18s ease;
      }
      .fb-pill.is-active { background: var(--ds-accent, #2563eb); color: #ffffff; box-shadow: 0 6px 16px rgba(37,99,235,0.3); }
      html[data-theme="dark"] .fb-pill { background: rgba(255,255,255,0.08); color: #cbd5e1; }
      html[data-theme="dark"] .fb-pill.is-active { background: var(--ds-accent, #2563eb); color: #ffffff; }
      .fb-layout { display: grid; grid-template-columns: minmax(320px, 0.92fr) minmax(360px, 1.08fr); gap: 16px; align-items: start; width: 100%; min-width: 0; }
      .fb-inbox-col, .fb-thread-col { min-width: 0; max-width: 100%; display: flex; flex-direction: column; gap: 12px; }
      .fb-thread-col {
        background: var(--ds-surface, #ffffff); border-radius: 24px; padding: 18px;
        box-shadow: 0 8px 26px rgba(15, 23, 42, 0.06); min-height: 460px;
      }
      html[data-theme="dark"] .fb-thread-col { border: 1px solid rgba(255,255,255,0.08); box-shadow: 0 8px 26px rgba(0,0,0,0.4); }
      .fb-conv-list { display: flex; flex-direction: column; gap: 10px; }
      .fb-conv-card {
        width: 100%; text-align: left; border: none; cursor: pointer;
        background: var(--ds-surface, #ffffff); border-radius: 22px; padding: 14px;
        box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
        display: flex; align-items: flex-start; gap: 12px; min-width: 0;
        transition: transform 0.18s ease, box-shadow 0.18s ease;
      }
      .fb-conv-card:active { transform: scale(0.985); }
      .fb-conv-card.is-selected { box-shadow: 0 0 0 2px var(--ds-accent, #2563eb), 0 8px 24px rgba(37,99,235,0.14); }
      html[data-theme="dark"] .fb-conv-card { border: 1px solid rgba(255,255,255,0.08); box-shadow: 0 6px 20px rgba(0,0,0,0.35); }
      .fb-avatar {
        width: 44px; height: 44px; min-width: 44px; border-radius: 15px;
        background: rgba(37,99,235,0.12); color: #2563eb;
        display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; position: relative;
      }
      .fb-avatar.is-coach { background: rgba(217,119,6,0.14); color: #d97706; }
      .fb-unread-dot {
        position: absolute; top: -2px; right: -2px; width: 10px; height: 10px; border-radius: 50%;
        background: #ef4444; border: 2px solid var(--ds-surface, #ffffff);
      }
      .fb-status-pill { padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; }
      .fb-status-pill.is-new { background: rgba(245,158,11,0.15); color: #d97706; }
      .fb-status-pill.is-resolved { background: rgba(16,185,129,0.15); color: #059669; }
      .fb-thread-shell { display: flex; flex-direction: column; gap: 12px; height: 100%; min-height: 420px; }
      .fb-thread-topbar { display: flex; align-items: center; gap: 10px; padding-bottom: 10px; border-bottom: 1px solid var(--ds-border); }
      .fb-back-mobile-only { display: none; }
      .fb-resolve-btn {
        min-height: 40px; padding: 0 12px; border-radius: 999px; border: none; cursor: pointer;
        background: rgba(16,185,129,0.14); color: #059669; font-size: 12px; font-weight: 700;
        display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;
      }
      .fb-reopen-btn {
        min-height: 40px; padding: 0 12px; border-radius: 999px; border: none; cursor: pointer;
        background: var(--ds-surface-2); color: var(--ds-text); font-size: 12px; font-weight: 700; flex-shrink: 0;
      }
      .fb-details-card {
        background: var(--ds-surface-2, #f8fafc); border-radius: 16px; padding: 10px 14px;
      }
      .fb-details-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--ds-border); }
      .fb-det-lbl { font-size: 10.5px; font-weight: 600; color: var(--ds-text-muted); }
      .fb-det-val { font-size: 12.5px; font-weight: 700; color: var(--ds-text); margin-top: 2px; }
      .fb-bubbles-scroll { flex: 1; min-height: 220px; max-height: 420px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 4px 2px; }
      .fb-bubble-row { display: flex; flex-direction: column; }
      .fb-bubble-row.is-left { align-items: flex-start; }
      .fb-bubble-row.is-right { align-items: flex-end; }
      .fb-bubble { max-width: 84%; padding: 11px 14px; font-size: 13.5px; line-height: 1.48; }
      .fb-bubble.is-grey { background: var(--ds-surface-2, #f1f5f9); color: var(--ds-text); border-radius: 18px 18px 18px 6px; }
      .fb-bubble.is-accent { background: var(--ds-accent, #2563eb); color: #ffffff; border-radius: 18px 18px 6px 18px; }
      .fb-bubble-text { white-space: pre-wrap; word-break: break-word; }
      .fb-bubble-time { font-size: 10.5px; opacity: 0.78; margin-top: 4px; }
      .fb-composer-bar {
        display: flex; align-items: center; gap: 8px; padding: 8px; border-radius: 999px;
        background: var(--ds-surface-2, #f1f5f9); margin-top: auto;
      }
      .fb-composer-input {
        flex: 1; min-width: 0; height: 42px; border: none !important; background: transparent !important;
        padding: 0 12px; font-size: 14px; color: var(--ds-text); outline: none;
      }
      .fb-composer-send {
        width: 44px; height: 44px; min-width: 44px; border-radius: 999px; border: none;
        background: var(--ds-accent, #2563eb); color: #ffffff; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
        box-shadow: 0 6px 16px rgba(37,99,235,0.3); transition: transform 0.16s ease;
      }
      .fb-composer-send:active { transform: scale(0.93); }
      .fb-empty-card {
        background: var(--ds-surface, #ffffff); border-radius: 24px; padding: 34px 20px; text-align: center;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
      }
      .fb-empty-icon {
        width: 58px; height: 58px; margin: 0 auto 12px; border-radius: 20px;
        background: rgba(37,99,235,0.1); color: var(--ds-accent, #2563eb);
        display: flex; align-items: center; justify-content: center;
      }
      .fb-ptr-hint { text-align: center; font-size: 11.5px; color: var(--ds-text-muted); height: 0; overflow: hidden; transition: height 0.16s ease; }
      .fb-ptr-hint.is-pulling { height: 26px; }
      @media (max-width: 860px) {
        .fb-root { padding: 4px 12px 104px !important; }
        .fb-layout { grid-template-columns: minmax(0, 1fr) !important; }
        .fb-root.is-mob-inbox .fb-thread-col { display: none !important; }
        .fb-root.is-mob-thread .fb-inbox-col,
        .fb-root.is-mob-thread .fb-header-row,
        .fb-root.is-mob-thread .fb-summary-row { display: none !important; }
        .fb-back-mobile-only { display: inline-flex !important; }
        .fb-thread-col { padding: 14px !important; min-height: calc(100vh - 175px); }
        .fb-bubbles-scroll { max-height: none; flex: 1; }
        .fb-composer-bar { position: sticky; bottom: 82px; z-index: 20; box-shadow: 0 8px 24px rgba(15,23,42,0.12); background: var(--ds-surface, #ffffff); }
      }
    </style>

    <div class="fb-root ${mobileViewingThread && activeThread ? 'is-mob-thread' : 'is-mob-inbox'}" id="fb-pull-zone">
      <div id="fb-ptr-hint" class="fb-ptr-hint">Release to refresh inbox...</div>

      ${preview ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:16px;background:rgba(245,158,11,0.14);color:var(--ds-text);">
          <div style="font-size:12.5px;font-weight:700;">Preview Mode — ${escapeHtml(preview.name || 'Member')}</div>
          <button type="button" id="fb-exit-preview-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="border-radius:10px;">Exit Preview</button>
        </div>
      ` : ''}

      <!-- Title + Small Header Refresh Icon -->
      <div class="fb-header-row">
        <div>
          <h1 class="fb-title">${isMemberMode ? 'Chat & Feedback' : 'Inbox'}</h1>
          <p class="fb-subtitle">${isMemberMode ? `${visibleThreads.length} ${visibleThreads.length === 1 ? 'conversation' : 'conversations'}` : `${newCount} new · ${totalCount} total`}</p>
        </div>
        ${!preview ? `
          <button type="button" id="fb-sync-btn" class="fb-icon-circle" title="Refresh inbox" aria-label="Refresh inbox">
            ${Icon('refresh', { size: 18 })}
          </button>
        ` : ''}
      </div>

      ${!isMemberMode ? `
        <!-- Horizontally Scrollable White Summary Mini Cards -->
        <div class="fb-summary-row" role="region" aria-label="Inbox summary">
          <div class="fb-stat-mini">
            <span class="fb-stat-ico" style="background:rgba(37,99,235,0.12);color:#2563eb;">${Icon('message-square', { size: 16 })}</span>
            <div>
              <div class="ds-num" style="font-size:17px;font-weight:800;color:var(--ds-text);line-height:1.1;">${totalCount}</div>
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Total</div>
            </div>
          </div>
          <div class="fb-stat-mini">
            <span class="fb-stat-ico" style="background:rgba(245,158,11,0.14);color:#d97706;">${Icon('bell', { size: 16 })}</span>
            <div>
              <div class="ds-num" style="font-size:17px;font-weight:800;color:${newCount > 0 ? '#d97706' : 'var(--ds-text)'};line-height:1.1;">${newCount}</div>
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Pending</div>
            </div>
          </div>
          <div class="fb-stat-mini">
            <span class="fb-stat-ico" style="background:rgba(16,185,129,0.12);color:#059669;">${Icon('users', { size: 16 })}</span>
            <div>
              <div class="ds-num" style="font-size:17px;font-weight:800;color:var(--ds-text);line-height:1.1;">${stuCount}</div>
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Students</div>
            </div>
          </div>
          <div class="fb-stat-mini">
            <span class="fb-stat-ico" style="background:rgba(139,92,246,0.12);color:#7c3aed;">${Icon('award', { size: 16 })}</span>
            <div>
              <div class="ds-num" style="font-size:17px;font-weight:800;color:var(--ds-text);line-height:1.1;">${coaCount}</div>
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Coaches</div>
            </div>
          </div>
        </div>
      ` : ''}

      <div class="fb-layout">
        <!-- SCREEN 1: INBOX COLUMN -->
        <div class="fb-inbox-col">
          ${isMemberMode ? `
            <section style="background:var(--ds-surface,#ffffff);border-radius:22px;padding:16px;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
              <h3 style="margin:0 0 10px;font-size:16px;font-weight:800;color:var(--ds-text);">Send feedback or chat</h3>
              <form id="fb-compose-form" style="display:flex;flex-direction:column;gap:10px;">
                <div class="fb-pills-row">
                  ${['Feedback', 'Improvement', 'Suggestion', 'Chat'].map(cat => `
                    <button type="button" class="fb-pill ${selectedComposerCategory === cat ? 'is-active' : ''}" data-fb-cat="${cat}" style="min-height:36px;padding:0 13px;font-size:12px;">${cat}</button>
                  `).join('')}
                </div>
                <input type="text" id="fb-subject-input" class="ds-input" placeholder="Topic or subject..." maxlength="140" style="height:44px;border-radius:14px;" />
                <textarea id="fb-msg-input" class="ds-input" rows="3" placeholder="Write your feedback or question for Admin..." style="border-radius:14px;padding:10px 12px;" required></textarea>
                <button type="submit" id="fb-compose-submit" class="ds-btn ds-btn-primary" style="min-height:46px;border-radius:14px;">
                  ${Icon('arrow-right', { size: 16 })}<span>Send to Admin</span>
                </button>
              </form>
            </section>
          ` : `
            <!-- Search Card + Category Bottom Sheet Trigger -->
            <div class="fb-search-card">
              <span style="color:var(--ds-text-muted);display:inline-flex;flex-shrink:0;">${Icon('search', { size: 18 })}</span>
              <input type="text" id="fb-admin-search" class="fb-search-input" placeholder="Search sender, branch, message..." value="${escapeHtml(adminSearchQuery)}" aria-label="Search inbox messages" />
              <button type="button" id="fb-cat-sheet-btn" class="fb-filter-btn ${adminCatFilter !== 'ALL' ? 'is-active' : ''}" title="Filter by category" aria-label="Filter messages by category">
                ${Icon('sliders', { size: 18 })}
              </button>
            </div>

            <!-- Horizontal Accent Filter Pills -->
            <div class="fb-pills-row" role="tablist" aria-label="Inbox filter pills">
              ${[
                ['all', `All (${totalCount})`],
                ['unread', `Unread (${newCount})`],
                ['student', `Students (${stuCount})`],
                ['coach', `Coaches (${coaCount})`],
                ['resolved', `Resolved (${resolvedCount})`]
              ].map(([key, lbl]) => `
                <button type="button" class="fb-pill ${adminRoleFilter === key ? 'is-active' : ''}" data-fb-rfilter="${key}">${lbl}</button>
              `).join('')}
            </div>
          `}

          <!-- Conversation List -->
          ${!store.isCloudSynced && allThreads.length === 0 ? `
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="ncu-skel" style="height:86px;border-radius:22px;"></div>
              <div class="ncu-skel" style="height:86px;border-radius:22px;"></div>
            </div>
          ` : visibleThreads.length === 0 ? `
            <div class="fb-empty-card">
              <div class="fb-empty-icon">${Icon('chess-knight', { size: 30 })}</div>
              <h3 style="margin:0 0 6px;font-size:18px;font-weight:800;color:var(--ds-text);">No messages yet</h3>
              <p style="margin:0;font-size:13px;color:var(--ds-text-muted);">${isMemberMode ? 'Send a message above to start chatting with Admin.' : 'New student and coach messages will appear here automatically.'}</p>
            </div>
          ` : `
            <div class="fb-conv-list">
              ${visibleThreads.map(t => {
                const isSel = activeThread && activeThread.id === t.id;
                const rCount = Array.isArray(t.replies) ? t.replies.length : 0;
                const isUnread = isMemberMode ? Boolean(t.unreadByUser) : Boolean(t.unreadByAdmin || t.status === 'New');
                const isCoachAuthor = t.authorType === 'coach';
                return `
                  <button type="button" class="fb-conv-card ${isSel ? 'is-selected' : ''}" data-fb-thread="${escapeHtml(t.id)}" aria-label="Open conversation with ${escapeHtml(t.authorName || 'Member')}">
                    <div class="fb-avatar ${isCoachAuthor ? 'is-coach' : ''}">
                      ${escapeHtml(getMemberInitials(t.authorName))}
                      ${isUnread ? `<span class="fb-unread-dot" aria-label="Unread"></span>` : ''}
                    </div>
                    <div style="min-width:0;flex:1;">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                          <span style="font-size:15px;font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(t.authorName || 'Member')}</span>
                          <span style="padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;background:${isCoachAuthor ? 'rgba(217,119,6,0.14)' : 'rgba(37,99,235,0.12)'};color:${isCoachAuthor ? '#d97706' : '#2563eb'};flex-shrink:0;">${isCoachAuthor ? 'Coach' : 'Student'}</span>
                        </div>
                        <span class="ds-num" style="font-size:11.5px;font-weight:600;color:var(--ds-text-muted);flex-shrink:0;">${escapeHtml(formatRelativeTime(t.updatedAt || t.createdAt))}</span>
                      </div>
                      <div style="font-size:13.5px;font-weight:700;color:var(--ds-text);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${escapeHtml(t.subject || t.category || 'Message')}
                      </div>
                      <div style="font-size:12.5px;color:var(--ds-text-muted);margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.4;">
                        ${escapeHtml(t.message || '')}
                      </div>
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:8px;">
                        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                          ${t.branchName ? `<span style="padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:600;background:var(--ds-surface-2);color:var(--ds-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:165px;">${escapeHtml(t.branchName)}</span>` : ''}
                          <span style="font-size:11px;font-weight:600;color:var(--ds-text-muted);">${rCount} ${rCount === 1 ? 'reply' : 'replies'}</span>
                        </div>
                        <span class="fb-status-pill ${t.status === 'Resolved' ? 'is-resolved' : 'is-new'}">${escapeHtml(t.status || 'New')}</span>
                      </div>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <!-- SCREEN 2: THREAD VIEW -->
        <section class="fb-thread-col" aria-label="Conversation thread">
          ${renderThreadViewHtml(activeThread)}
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

  // Pull-to-refresh touch gesture on Inbox
  const pullZone = container.querySelector('#fb-pull-zone');
  const ptrHint = container.querySelector('#fb-ptr-hint');
  if (pullZone && !preview) {
    let startY = 0;
    let pulling = false;
    pullZone.addEventListener('touchstart', (e) => {
      if (window.scrollY <= 2 && e.touches?.length === 1) {
        startY = e.touches[0].clientY;
        pulling = true;
      }
    }, { passive: true });
    pullZone.addEventListener('touchmove', (e) => {
      if (!pulling || !e.touches?.length) return;
      if (e.touches[0].clientY - startY > 56) ptrHint?.classList.add('is-pulling');
    }, { passive: true });
    pullZone.addEventListener('touchend', async () => {
      if (pulling && ptrHint?.classList.contains('is-pulling')) {
        ptrHint.classList.remove('is-pulling');
        await store.syncFeedbackFromCloud?.({ force: true });
        showToast('Inbox refreshed', 'info');
        renderFeedbackChatView(container, store);
      }
      pulling = false;
    }, { passive: true });
  }

  // Category Bottom Sheet
  container.querySelector('#fb-cat-sheet-btn')?.addEventListener('click', () => {
    document.getElementById('fb-cat-sheet-backdrop')?.remove();
    const sheet = document.createElement('div');
    sheet.id = 'fb-cat-sheet-backdrop';
    sheet.className = 'ncu-bs-backdrop';
    const cats = [
      ['ALL', 'All Categories'],
      ['Feedback', 'Feedback'],
      ['Improvement', 'Improvement'],
      ['Suggestion', 'Suggestion'],
      ['Chat', 'Direct Chat']
    ];
    sheet.innerHTML = `
      <div class="ncu-bs-sheet" role="dialog" aria-modal="true" aria-label="Filter by category">
        <div class="ncu-bs-handle"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-size:18px;font-weight:800;color:var(--ds-text);">Filter by category</h3>
          <button type="button" id="fb-cat-bs-close" class="ds-btn ds-btn-ghost ds-btn-icon" style="min-width:44px;min-height:44px;" aria-label="Close">${Icon('x', { size: 18 })}</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${cats.map(([val, lbl]) => `
            <button type="button" class="ds-btn ${adminCatFilter === val ? 'ds-btn-primary' : 'ds-btn-secondary'} fb-cat-opt" data-cat-val="${val}" style="justify-content:space-between;min-height:46px;border-radius:14px;">
              <span>${lbl}</span>
              ${adminCatFilter === val ? Icon('check', { size: 16 }) : ''}
            </button>
          `).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(sheet);
    const close = () => sheet.remove();
    sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
    sheet.querySelector('#fb-cat-bs-close')?.addEventListener('click', close);
    sheet.querySelectorAll('.fb-cat-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        adminCatFilter = btn.dataset.catVal || 'ALL';
        close();
        renderFeedbackChatView(container, store);
      });
    });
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

  container.querySelector('#fb-admin-search')?.addEventListener('input', (e) => {
    adminSearchQuery = e.target.value || '';
    renderFeedbackChatView(container, store);
    const inp = container.querySelector('#fb-admin-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(adminSearchQuery.length, adminSearchQuery.length);
    }
  });

  // Tap row -> open Thread screen + Swipe right to mark resolved (Admin)
  container.querySelectorAll('[data-fb-thread]').forEach(btn => {
    let sx = 0;
    let swiped = false;
    btn.addEventListener('touchstart', (e) => {
      if (e.touches?.length === 1) { sx = e.touches[0].clientX; swiped = false; }
    }, { passive: true });
    btn.addEventListener('touchend', async (e) => {
      if (isMemberMode || !e.changedTouches?.length) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (dx > 85) {
        swiped = true;
        const tid = btn.dataset.fbThread;
        if (tid) {
          await store.replyToFeedbackMessage(tid, '', 'Resolved');
          showToast('Marked as resolved', 'success');
          renderFeedbackChatView(container, store);
        }
      }
    }, { passive: true });
    btn.addEventListener('click', () => {
      if (swiped) return;
      selectedThreadId = btn.dataset.fbThread || null;
      mobileViewingThread = true;
      renderFeedbackChatView(container, store);
    });
  });

  container.querySelector('#fb-mobile-back')?.addEventListener('click', () => {
    mobileViewingThread = false;
    renderFeedbackChatView(container, store);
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
      mobileViewingThread = true;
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
    showToast('Marked as resolved.', 'success');
    renderFeedbackChatView(container, store);
  });

  container.querySelector('#fb-reopen-btn')?.addEventListener('click', async () => {
    if (!activeThread) return;
    await store.replyToFeedbackMessage(activeThread.id, '', 'New');
    showToast('Conversation reopened.', 'info');
    renderFeedbackChatView(container, store);
  });
}
