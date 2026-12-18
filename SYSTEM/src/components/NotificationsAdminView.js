// ==========================================================================
// NINTAVUR CHESS UNION — ADMIN "SET NOTIFICATION" STUDIO
// Create & manage academy announcements (image + text + audience) that appear
// as centered iPhone Glassmorphism cards on login and inside the Top Bell Panel.
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, renderEmptyState, renderPageHeader } from '../utils/uiSystem.js';
import { compressProfilePhotoFile } from '../utils/profileSelfService.js';
import { openNotificationGlassCard } from './NotificationGlassPopup.js';

let editingNotifId = null;
let draftTitle = '';
let draftMessage = '';
let draftAudience = 'All';
let draftImageUrl = '';
let draftActive = true;

function resetDraft() {
  editingNotifId = null;
  draftTitle = '';
  draftMessage = '';
  draftAudience = 'All';
  draftImageUrl = '';
  draftActive = true;
}

export function renderNotificationsAdminView(container, store) {
  if (!container || !store) return;

  const notices = [...(Array.isArray(store.notifications) ? store.notifications : [])]
    .filter(Boolean)
    .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));

  const activeCount = notices.filter(n => n.active !== false).length;

  container.innerHTML = `
    <div class="ds-page" style="display:flex;flex-direction:column;gap:18px;">
      ${renderPageHeader({
        title: 'Set Notification',
        description: 'Publish announcements with image and message text. Students and Coaches see an iPhone glassmorphism popup card upon opening the system and inside the top notification bell.',
        breadcrumbs: ['Events & Public', 'Set Notification'],
        actionsHtml: `
          <span class="ds-badge primary" style="font-size:12px;">${activeCount} Active · ${notices.length} Total</span>
        `
      })}

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px;align-items:start;">
        <!-- Compose Notification Card -->
        <section class="ds-card" style="padding:20px;display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <h2 style="margin:0;font-size:17px;font-weight:700;color:var(--text-primary);">${editingNotifId ? 'Edit Notification' : 'Create New Notification'}</h2>
            ${editingNotifId ? `<button type="button" id="na-cancel-edit" class="ds-btn ds-btn-secondary ds-btn-sm">New Notice</button>` : ''}
          </div>

          <form id="na-form" style="display:flex;flex-direction:column;gap:12px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Notification Title *</label>
              <input id="na-title" type="text" class="ds-input" required value="${escapeHtml(draftTitle)}" placeholder="e.g., Inter-Branch Rapid Championship 2026" />
            </div>

            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Message Text *</label>
              <textarea id="na-message" class="ds-textarea" rows="4" required placeholder="Write the short announcement students and coaches will see...">${escapeHtml(draftMessage)}</textarea>
            </div>

            <div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end;">
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Send To Audience</label>
                <select id="na-audience" class="ds-select">
                  <option value="All" ${draftAudience === 'All' ? 'selected' : ''}>Everyone (Students &amp; Coaches)</option>
                  <option value="Students" ${draftAudience === 'Students' ? 'selected' : ''}>Students Only</option>
                  <option value="Coaches" ${draftAudience === 'Coaches' ? 'selected' : ''}>Coaches Only</option>
                </select>
              </div>
              <label style="display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 12px;border-radius:12px;background:var(--surface-raised);border:1px solid var(--border);font-size:13px;font-weight:600;cursor:pointer;">
                <input id="na-active" type="checkbox" ${draftActive ? 'checked' : ''} />
                <span>Active</span>
              </label>
            </div>

            <div style="padding:12px;border-radius:14px;background:var(--surface-raised);border:1px solid var(--border);display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="font-size:13px;font-weight:700;color:var(--text-primary);">Banner Image (Optional)</span>
                <div style="display:flex;gap:8px;">
                  <label for="na-image-inp" class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;">
                    ${Icon('camera', { size: 13 })}<span>${draftImageUrl ? 'Change Image' : 'Upload Image'}</span>
                  </label>
                  <input id="na-image-inp" type="file" accept="image/*" style="display:none;" />
                  ${draftImageUrl ? `<button type="button" id="na-remove-img" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:var(--danger);">Remove</button>` : ''}
                </div>
              </div>
              ${draftImageUrl ? `
                <img src="${escapeHtml(draftImageUrl)}" alt="Notification banner preview" style="width:100%;max-height:190px;object-fit:cover;border-radius:12px;border:1px solid var(--border);" />
              ` : `
                <div class="ds-caption">Upload an event poster, tournament banner, or announcement card photo (automatically compressed).</div>
              `}
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:4px;">
              <button type="submit" class="ds-btn ds-btn-primary" style="flex:1;min-width:160px;">
                ${Icon('bell', { size: 15 })}<span>${editingNotifId ? 'Update Notification' : 'Publish Notification'}</span>
              </button>
              <button type="button" id="na-preview-btn" class="ds-btn ds-btn-secondary">
                ${Icon('eye', { size: 15 })}<span>Preview Card</span>
              </button>
            </div>
          </form>
        </section>

        <!-- Published Notifications List -->
        <section class="ds-card" style="padding:20px;display:flex;flex-direction:column;gap:12px;">
          <div>
            <h2 style="margin:0;font-size:17px;font-weight:700;color:var(--text-primary);">Published Notifications (${notices.length})</h2>
            <p class="ds-caption" style="margin:2px 0 0;">Click any notification to preview its centered iPhone glassmorphism card.</p>
          </div>

          ${notices.length === 0 ? renderEmptyState({
            icon: 'bell',
            title: 'No Notifications Published Yet',
            description: 'Use the form to send an image and text notice to Students and Coaches.'
          }) : `
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${notices.map(n => {
                const isActive = n.active !== false;
                const dt = n.updatedAt || n.createdAt
                  ? new Date(n.updatedAt || n.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                  : '';
                return `
                  <article class="ui-list-row" style="padding:12px 14px;border-radius:16px;background:var(--surface-raised);border:1px solid var(--border);display:flex;gap:12px;align-items:flex-start;">
                    ${n.imageUrl
                      ? `<img src="${escapeHtml(n.imageUrl)}" alt="${escapeHtml(n.title)}" class="na-preview-item" data-nid="${escapeHtml(n.id)}" style="width:62px;height:62px;border-radius:12px;object-fit:cover;flex-shrink:0;cursor:pointer;border:1px solid var(--border);" />`
                      : `<span class="na-preview-item" data-nid="${escapeHtml(n.id)}" style="width:44px;height:44px;border-radius:9999px;background:var(--action-bg);color:var(--action-text);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;">${Icon('bell', { size: 17 })}</span>`
                    }
                    <div style="flex:1;min-width:0;">
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <strong class="na-preview-item" data-nid="${escapeHtml(n.id)}" style="font-size:14.5px;color:var(--text-primary);cursor:pointer;">${escapeHtml(n.title)}</strong>
                        <span class="ds-badge ${isActive ? 'success' : 'neutral'}" style="font-size:11px;">${isActive ? 'Active' : 'Paused'}</span>
                        <span class="ds-badge primary" style="font-size:11px;">${escapeHtml(n.audience || 'All')}</span>
                      </div>
                      <p style="margin:4px 0 6px;font-size:13px;color:var(--text-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(n.message || '')}</p>
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                        <span class="ds-caption">${dt ? `Updated ${escapeHtml(dt)}` : ''}</span>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm na-preview-item" data-nid="${escapeHtml(n.id)}">Preview</button>
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm na-toggle-item" data-nid="${escapeHtml(n.id)}">${isActive ? 'Pause' : 'Activate'}</button>
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm na-edit-item" data-nid="${escapeHtml(n.id)}">Edit</button>
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm na-del-item" data-nid="${escapeHtml(n.id)}" style="color:var(--danger);">Delete</button>
                        </div>
                      </div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}
        </section>
      </div>
    </div>
  `;

  const syncFields = () => {
    draftTitle = container.querySelector('#na-title')?.value || '';
    draftMessage = container.querySelector('#na-message')?.value || '';
    draftAudience = container.querySelector('#na-audience')?.value || 'All';
    draftActive = Boolean(container.querySelector('#na-active')?.checked);
  };

  container.querySelector('#na-cancel-edit')?.addEventListener('click', () => {
    resetDraft();
    renderNotificationsAdminView(container, store);
  });

  container.querySelector('#na-image-inp')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    syncFields();
    try {
      draftImageUrl = await compressProfilePhotoFile(file, 960, 0.84);
      renderNotificationsAdminView(container, store);
    } catch (err) {
      showToast(err?.message || 'Could not process image.', 'error');
    }
  });

  container.querySelector('#na-remove-img')?.addEventListener('click', () => {
    syncFields();
    draftImageUrl = '';
    renderNotificationsAdminView(container, store);
  });

  container.querySelector('#na-preview-btn')?.addEventListener('click', () => {
    syncFields();
    openNotificationGlassCard({
      id: editingNotifId || 'preview',
      title: draftTitle || 'Sample NCU Announcement',
      message: draftMessage || 'This is how your notification appears as a centered iPhone glassmorphism card for Students & Coaches.',
      imageUrl: draftImageUrl,
      audience: draftAudience,
      updatedAt: new Date().toISOString()
    });
  });

  container.querySelector('#na-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    syncFields();
    if (!draftTitle.trim() && !draftMessage.trim() && !draftImageUrl) {
      return showToast('Please add a title, message, or image.', 'error');
    }
    store.saveNotification?.({
      id: editingNotifId || undefined,
      title: draftTitle.trim() || 'NCU Announcement',
      message: draftMessage.trim(),
      imageUrl: draftImageUrl,
      audience: draftAudience,
      active: draftActive
    });
    showToast(editingNotifId ? 'Notification updated & pushed!' : 'Notification published to Students & Coaches!', 'success');
    resetDraft();
    renderNotificationsAdminView(container, store);
  });

  container.querySelectorAll('.na-preview-item[data-nid]').forEach(el => {
    el.addEventListener('click', () => {
      const n = notices.find(x => String(x.id) === String(el.dataset.nid));
      if (n) openNotificationGlassCard(n);
    });
  });

  container.querySelectorAll('.na-edit-item[data-nid]').forEach(btn => {
    btn.addEventListener('click', () => {
      const n = notices.find(x => String(x.id) === String(btn.dataset.nid));
      if (!n) return;
      editingNotifId = n.id;
      draftTitle = n.title || '';
      draftMessage = n.message || '';
      draftAudience = n.audience || 'All';
      draftImageUrl = n.imageUrl || '';
      draftActive = n.active !== false;
      renderNotificationsAdminView(container, store);
      container.querySelector('#na-title')?.focus();
    });
  });

  container.querySelectorAll('.na-toggle-item[data-nid]').forEach(btn => {
    btn.addEventListener('click', () => {
      const n = notices.find(x => String(x.id) === String(btn.dataset.nid));
      if (!n) return;
      store.saveNotification?.({ ...n, active: n.active === false });
      showToast(n.active === false ? 'Notification activated!' : 'Notification paused.', 'info');
      renderNotificationsAdminView(container, store);
    });
  });

  container.querySelectorAll('.na-del-item[data-nid]').forEach(btn => {
    btn.addEventListener('click', () => {
      const n = notices.find(x => String(x.id) === String(btn.dataset.nid));
      if (!n) return;
      if (!confirm(`Delete notification "${n.title}"?`)) return;
      store.deleteNotification?.(n.id);
      if (editingNotifId === n.id) resetDraft();
      showToast('Notification deleted.', 'info');
      renderNotificationsAdminView(container, store);
    });
  });
}
