// ==========================================================================
// NINTAVUR CHESS UNION — PUBLIC NCU HISTORY & CANVA-STYLE STORY BUILDER
// - Publicly accessible to everyone (even without login) at #/ncu_history
// - Admins can switch into Canva-Style Visual Editor mode to add, edit,
//   reorder scrollable story sections, upload photos & publish live to D1!
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';
import { getCloudflareConfig } from '../store/cloudflareService.js';

const DEFAULT_HISTORY_DOC = {
  title: 'Nintavur Chess Union — Our Royal History',
  subtitle: 'Preserving the Legacy, Champions, Founders & Milestones of Nintavur Chess Union',
  blocks: [
    {
      id: 'blk-hero-1',
      type: 'hero',
      badge: 'EST. NINTAVUR · SRI LANKA',
      heading: 'The Legacy of Nintavur Chess Union',
      text: 'From humble beginnings to building generations of FIDE-rated players, national champions, and chess leaders across Nintavur and Sri Lanka.',
      bg: 'linear-gradient(135deg, #090d1f 0%, #1e293b 52%, #78350f 100%)',
      imageUrl: ''
    },
    {
      id: 'blk-mile-1',
      type: 'milestone',
      year: 'FOUNDATION',
      heading: 'A Vision for Chess Excellence',
      text: 'Nintavur Chess Union was founded to unite young minds, coaches, and schools under one structured academy dedicated to discipline, strategy, and international chess standards.',
      layout: 'right',
      imageUrl: ''
    },
    {
      id: 'blk-quote-1',
      type: 'quote',
      heading: '“Every grandmaster was once a beginner who refused to give up on the next move.”',
      text: '— Nintavur Chess Union Leadership'
    }
  ]
};

const BG_PRESETS = [
  { label: 'Royal Navy & Gold', value: 'linear-gradient(135deg, #090d1f 0%, #1e293b 52%, #78350f 100%)' },
  { label: 'Versailles Crimson', value: 'linear-gradient(135deg, #1e1b4b 0%, #7f1d1d 55%, #b45309 100%)' },
  { label: 'Emerald Crown', value: 'linear-gradient(135deg, #022c22 0%, #065f46 55%, #0f172a 100%)' },
  { label: 'Midnight Sapphire', value: 'linear-gradient(135deg, #020617 0%, #1d4ed8 58%, #0ea5e9 100%)' },
  { label: 'Arctic Frost', value: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #38bdf8 100%)' }
];

function compressImage(file, maxDim = 1400, quality = 0.86) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error('Read error'));
    r.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

function openPhotoLightbox(src, caption = '') {
  const lb = document.createElement('div');
  lb.style.cssText = 'position:fixed;inset:0;z-index:10150;background:rgba(2,6,23,0.94);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;cursor:zoom-out;';
  lb.innerHTML = `
    <img src="${escapeHtml(src)}" alt="${escapeHtml(caption)}" style="max-width:94vw;max-height:85vh;border-radius:16px;box-shadow:0 28px 70px rgba(0,0,0,0.75);border:1px solid rgba(251,191,36,0.35);" />
    ${caption ? `<div style="margin-top:12px;color:#f8fafc;font-size:14px;font-weight:700;">${escapeHtml(caption)}</div>` : ''}
  `;
  lb.onclick = () => lb.remove();
  document.body.appendChild(lb);
}

async function fetchPublicHistory() {
  const base = getCloudflareConfig()?.workerUrl || '';
  if (!base) return null;
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/api/public/ncu-history`);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.history || null;
  } catch (_) {
    return null;
  }
}

async function publishPublicHistory(doc) {
  const base = getCloudflareConfig()?.workerUrl || '';
  const jwt = localStorage.getItem('ncu_cf_jwt') || sessionStorage.getItem('ncu_cf_jwt') || '';
  if (!base || !jwt) throw new Error('Cloudflare API connection & Admin login required to publish.');
  const res = await fetch(`${base.replace(/\/$/, '')}/api/public/ncu-history`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwt}`
    },
    body: JSON.stringify(doc)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Publish failed (${res.status})`);
  return data;
}

export function renderNcuHistoryView(container, store, { isPublicStandalone = false, onBackToLogin = null } = {}) {
  if (!container) return;

  const isAdmin = Boolean(
    !isPublicStandalone &&
    store?.currentUser &&
    !store?.viewAsPreview &&
    ((typeof store.isSuperAdmin === 'function' && store.isSuperAdmin()) ||
     (typeof store.isAdmin === 'function' && store.isAdmin() && !(typeof store.isBranchAdmin === 'function' && store.isBranchAdmin())))
  );

  let historyDoc = JSON.parse(JSON.stringify(DEFAULT_HISTORY_DOC));
  let isEditing = false;
  let selectedBlockId = null;
  let loading = true;

  const renderBlockPublic = (blk) => {
    if (blk.type === 'hero') {
      return `
        <section class="ncu-hist-hero" style="background:${escapeHtml(blk.bg || BG_PRESETS[0].value)};position:relative;overflow:hidden;border-radius:24px;padding:56px 32px;color:#fff;text-align:center;box-shadow:0 24px 60px rgba(2,6,23,0.35);">
          ${blk.imageUrl ? `<img src="${escapeHtml(blk.imageUrl)}" alt="${escapeHtml(blk.heading || '')}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.32;pointer-events:none;" />` : ''}
          <div style="position:relative;z-index:2;max-width:760px;margin:0 auto;">
            ${blk.badge ? `<span style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(251,191,36,0.18);border:1px solid rgba(251,191,36,0.5);color:#fde68a;font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:14px;">${escapeHtml(blk.badge)}</span>` : ''}
            <h1 style="margin:0 0 14px;font-size:clamp(28px,4.5vw,46px);font-weight:900;line-height:1.12;letter-spacing:-0.02em;color:#fff;">${escapeHtml(blk.heading || '')}</h1>
            ${blk.text ? `<p style="margin:0;font-size:16px;line-height:1.7;color:rgba(241,245,249,0.92);white-space:pre-line;">${escapeHtml(blk.text)}</p>` : ''}
          </div>
        </section>
      `;
    }

    if (blk.type === 'milestone' || blk.type === 'story') {
      const imgLeft = blk.layout === 'left';
      const hasImg = Boolean(blk.imageUrl);
      return `
        <section class="ncu-hist-card" style="display:grid;grid-template-columns:${hasImg ? 'repeat(auto-fit,minmax(280px,1fr))' : '1fr'};gap:24px;align-items:center;padding:28px;border-radius:22px;background:var(--ds-card-bg,#0f172a);border:1px solid var(--ds-border,rgba(148,163,184,0.2));box-shadow:0 16px 40px rgba(2,6,23,0.16);">
          ${hasImg && imgLeft ? `<img src="${escapeHtml(blk.imageUrl)}" alt="${escapeHtml(blk.heading || '')}" data-hist-zoom="${escapeHtml(blk.imageUrl)}" data-hist-cap="${escapeHtml(blk.heading || '')}" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;cursor:zoom-in;border:1px solid rgba(251,191,36,0.28);" />` : ''}
          <div>
            ${blk.year ? `<span style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(217,119,6,0.18);border:1px solid rgba(251,191,36,0.45);color:#fbbf24;font-size:11.5px;font-weight:900;letter-spacing:0.08em;margin-bottom:10px;">${escapeHtml(blk.year)}</span>` : ''}
            <h2 style="margin:0 0 10px;font-size:24px;font-weight:900;color:var(--ds-text,#f8fafc);line-height:1.25;">${escapeHtml(blk.heading || '')}</h2>
            <p style="margin:0;font-size:14.5px;line-height:1.75;color:var(--ds-text-muted,#cbd5e1);white-space:pre-line;">${escapeHtml(blk.text || '')}</p>
          </div>
          ${hasImg && !imgLeft ? `<img src="${escapeHtml(blk.imageUrl)}" alt="${escapeHtml(blk.heading || '')}" data-hist-zoom="${escapeHtml(blk.imageUrl)}" data-hist-cap="${escapeHtml(blk.heading || '')}" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;cursor:zoom-in;border:1px solid rgba(251,191,36,0.28);" />` : ''}
        </section>
      `;
    }

    if (blk.type === 'gallery') {
      const photos = Array.isArray(blk.photos) ? blk.photos.filter(Boolean) : [];
      return `
        <section class="ncu-hist-card" style="padding:26px;border-radius:22px;background:var(--ds-card-bg,#0f172a);border:1px solid var(--ds-border,rgba(148,163,184,0.2));">
          ${blk.heading ? `<h2 style="margin:0 0 6px;font-size:22px;font-weight:900;color:var(--ds-text,#f8fafc);">${escapeHtml(blk.heading)}</h2>` : ''}
          ${blk.text ? `<p style="margin:0 0 16px;font-size:14px;color:var(--ds-text-muted,#94a3b8);">${escapeHtml(blk.text)}</p>` : ''}
          ${photos.length ? `
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;">
              ${photos.map((p, i) => `
                <img src="${escapeHtml(p)}" alt="${escapeHtml(blk.heading || 'Photo ' + (i + 1))}" data-hist-zoom="${escapeHtml(p)}" data-hist-cap="${escapeHtml(blk.heading || '')}" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px;cursor:zoom-in;border:1px solid rgba(251,191,36,0.24);transition:transform 0.16s ease;" />
              `).join('')}
            </div>
          ` : `<div style="padding:24px;text-align:center;border:1px dashed var(--ds-border,rgba(148,163,184,0.3));border-radius:14px;color:var(--ds-text-muted,#94a3b8);font-size:13px;">No gallery photos uploaded yet.</div>`}
        </section>
      `;
    }

    // Quote banner
    return `
      <section style="padding:36px 28px;border-radius:22px;background:linear-gradient(135deg,rgba(217,119,6,0.14),rgba(30,58,138,0.18));border:1px solid rgba(251,191,36,0.35);text-align:center;">
        <blockquote style="margin:0 auto 10px;max-width:740px;font-size:21px;font-weight:800;font-style:italic;line-height:1.45;color:var(--ds-text,#f8fafc);">${escapeHtml(blk.heading || '')}</blockquote>
        ${blk.text ? `<div style="font-size:13px;font-weight:700;color:#fbbf24;">${escapeHtml(blk.text)}</div>` : ''}
      </section>
    `;
  };

  const render = () => {
    const blocks = Array.isArray(historyDoc.blocks) ? historyDoc.blocks : [];
    const selBlk = blocks.find(b => b.id === selectedBlockId) || blocks[0] || null;
    if (isEditing && selBlk) selectedBlockId = selBlk.id;

    container.innerHTML = `
      <div style="min-height:${isPublicStandalone ? '100vh' : 'auto'};background:${isPublicStandalone ? 'radial-gradient(circle at top right, rgba(251,191,36,0.08), transparent 45%), var(--ds-bg, #070b14)' : 'transparent'};color:var(--ds-text,#f8fafc);font-family:'Inter',system-ui,sans-serif;padding:${isPublicStandalone ? '18px 16px 60px' : '14px 18px 80px'};box-sizing:border-box;">
        <div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:18px;">

          <!-- Top Header Bar -->
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 16px;border-radius:16px;background:var(--ds-card-bg,rgba(15,23,42,0.86));border:1px solid var(--ds-border,rgba(212,175,55,0.28));backdrop-filter:blur(10px);">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:38px;height:38px;border-radius:12px;background:rgba(251,191,36,0.16);border:1px solid rgba(251,191,36,0.42);display:flex;align-items:center;justify-content:center;">
                ${Icon('chess-knight', { size: 20, color: '#fbbf24' })}
              </div>
              <div>
                <div style="font-size:15px;font-weight:900;color:var(--ds-text,#fff);">Nintavur Chess Union — Public History</div>
                <div style="font-size:11.5px;color:var(--ds-text-muted,#94a3b8);">Scrollable Story &amp; Photo Archive · Publicly Viewable by Everyone</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button type="button" id="hist-copy-link-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
                ${Icon('share', { size: 13 })}<span>Copy Public Link</span>
              </button>
              ${isAdmin ? `
                <button type="button" id="hist-toggle-edit-btn" class="ds-btn ds-btn-sm" style="background:${isEditing ? '#475569' : 'linear-gradient(135deg,#d97706,#b45309)'};color:#fff;border:none;font-weight:700;">
                  ${Icon(isEditing ? 'eye' : 'edit', { size: 13 })}<span>${isEditing ? 'Preview Public Page' : 'Canva Story Builder'}</span>
                </button>
                ${isEditing ? `
                  <button type="button" id="hist-publish-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="background:#16a34a;border-color:#16a34a;font-weight:800;">
                    ${Icon('check', { size: 13 })}<span>Publish Live</span>
                  </button>
                ` : ''}
              ` : ''}
              ${isPublicStandalone ? `
                <button type="button" id="hist-login-btn" class="ds-btn ds-btn-primary ds-btn-sm">
                  <span>Sign In to Portal →</span>
                </button>
              ` : ''}
            </div>
          </div>

          ${loading ? `
            <div style="text-align:center;padding:60px 20px;color:var(--ds-text-muted,#94a3b8);font-weight:600;">Loading NCU History...</div>
          ` : isEditing && isAdmin ? `
            <!-- CANVA-STYLE VISUAL BUILDER MODE -->
            <div style="display:flex;gap:8px;flex-wrap:wrap;padding:10px 14px;border-radius:14px;background:var(--ds-card-bg,rgba(15,23,42,0.8));border:1px solid rgba(251,191,36,0.32);align-items:center;">
              <span style="font-size:11.5px;font-weight:800;color:#fbbf24;text-transform:uppercase;margin-right:4px;">+ Add Section:</span>
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-add-blk="hero">🎨 Hero Cover</button>
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-add-blk="milestone">📅 Milestone + Photo</button>
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-add-blk="story">📖 Story + Image</button>
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-add-blk="gallery">🖼️ Photo Gallery</button>
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-add-blk="quote">💬 Royal Quote</button>
            </div>

            <div style="display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;align-items:start;" class="ncu-hist-builder-grid">
              <!-- Live Scrollable Canvas -->
              <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
                ${blocks.map((blk, idx) => `
                  <div data-select-blk="${escapeHtml(blk.id)}" style="position:relative;border-radius:26px;padding:4px;border:2px solid ${blk.id === selectedBlockId ? '#fbbf24' : 'transparent'};cursor:pointer;transition:border-color 0.15s ease;">
                    <div style="position:absolute;top:12px;right:12px;z-index:10;display:flex;gap:4px;background:rgba(2,6,23,0.88);padding:4px 6px;border-radius:10px;border:1px solid rgba(251,191,36,0.35);">
                      <button type="button" class="ds-btn ds-btn-sm" data-move-blk="${escapeHtml(blk.id)}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} style="padding:2px 7px;font-size:11px;">▲</button>
                      <button type="button" class="ds-btn ds-btn-sm" data-move-blk="${escapeHtml(blk.id)}" data-dir="1" ${idx === blocks.length - 1 ? 'disabled' : ''} style="padding:2px 7px;font-size:11px;">▼</button>
                      <button type="button" class="ds-btn ds-btn-sm" data-del-blk="${escapeHtml(blk.id)}" style="padding:2px 7px;font-size:11px;background:rgba(220,38,38,0.25);color:#fca5a5;border-color:rgba(220,38,38,0.4);">✕</button>
                    </div>
                    ${renderBlockPublic(blk)}
                  </div>
                `).join('')}
              </div>

              <!-- Right Canva Inspector Panel -->
              <div style="position:sticky;top:14px;background:var(--ds-card-bg,#0f172a);border:1px solid var(--ds-border,rgba(251,191,36,0.3));border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:12px;">
                ${selBlk ? `
                  <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#fbbf24;">Editing ${escapeHtml(selBlk.type)} Block</div>
                  ${selBlk.type === 'hero' ? `
                    <div><label style="font-size:11px;font-weight:700;">Top Badge</label><input id="hb-badge" class="ds-input" value="${escapeHtml(selBlk.badge || '')}" /></div>
                    <div>
                      <label style="font-size:11px;font-weight:700;">Cover Background</label>
                      <select id="hb-bg" class="ds-select">
                        ${BG_PRESETS.map(p => `<option value="${escapeHtml(p.value)}" ${selBlk.bg === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
                      </select>
                    </div>
                  ` : ''}
                  ${selBlk.type === 'milestone' || selBlk.type === 'story' ? `
                    <div><label style="font-size:11px;font-weight:700;">Year / Label Badge</label><input id="hb-year" class="ds-input" value="${escapeHtml(selBlk.year || '')}" placeholder="e.g., 2018 or FOUNDERS" /></div>
                    <div>
                      <label style="font-size:11px;font-weight:700;">Image Side</label>
                      <select id="hb-layout" class="ds-select">
                        <option value="right" ${selBlk.layout !== 'left' ? 'selected' : ''}>Image on Right</option>
                        <option value="left" ${selBlk.layout === 'left' ? 'selected' : ''}>Image on Left</option>
                      </select>
                    </div>
                  ` : ''}
                  <div><label style="font-size:11px;font-weight:700;">Heading / Quote</label><input id="hb-heading" class="ds-input" value="${escapeHtml(selBlk.heading || '')}" /></div>
                  <div><label style="font-size:11px;font-weight:700;">Story Text / Author</label><textarea id="hb-text" class="ds-input" rows="4" style="height:auto;padding:8px 10px;">${escapeHtml(selBlk.text || '')}</textarea></div>

                  ${selBlk.type !== 'quote' && selBlk.type !== 'gallery' ? `
                    <div>
                      <label style="font-size:11px;font-weight:700;display:block;margin-bottom:6px;">Section Image</label>
                      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                        <label class="ds-btn ds-btn-primary ds-btn-sm" style="cursor:pointer;">
                          📷 Upload Photo
                          <input type="file" id="hb-img-file" accept="image/*" style="display:none;" />
                        </label>
                        ${selBlk.imageUrl ? `<button type="button" id="hb-img-clear" class="ds-btn ds-btn-sm" style="color:#fca5a5;">Remove Image</button>` : ''}
                      </div>
                    </div>
                  ` : ''}

                  ${selBlk.type === 'gallery' ? `
                    <div>
                      <label style="font-size:11px;font-weight:700;display:block;margin-bottom:6px;">Gallery Photos (${(selBlk.photos || []).length})</label>
                      <label class="ds-btn ds-btn-primary ds-btn-sm" style="cursor:pointer;margin-bottom:8px;display:inline-flex;">
                        📷 Add Gallery Photos
                        <input type="file" id="hb-gal-files" accept="image/*" multiple style="display:none;" />
                      </label>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        ${(selBlk.photos || []).map((p, i) => `
                          <div style="position:relative;">
                            <img src="${escapeHtml(p)}" style="width:54px;height:42px;object-fit:cover;border-radius:6px;" />
                            <button type="button" data-del-gal="${i}" style="position:absolute;top:-5px;right:-5px;width:18px;height:18px;border-radius:999px;border:none;background:#dc2626;color:#fff;font-size:10px;cursor:pointer;">×</button>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                ` : '<div style="font-size:12.5px;color:#94a3b8;">Click any section on the left to edit it, or add a new section above.</div>'}
              </div>
            </div>
          ` : `
            <!-- PUBLIC SCROLLABLE STORY READER -->
            <div style="display:flex;flex-direction:column;gap:22px;">
              ${blocks.map(renderBlockPublic).join('')}
            </div>
            <div style="text-align:center;font-size:11.5px;color:var(--ds-text-muted,#64748b);padding:12px 0;">
              Nintavur Chess Union · Official Public History Archive · Created by <strong style="color:var(--ds-text,#cbd5e1);">MOYLOXOR SYNDICATE</strong>
            </div>
          `}
        </div>
      </div>
      <style>
        @media (max-width: 900px) {
          .ncu-hist-builder-grid { grid-template-columns: 1fr !important; }
        }
      </style>
    `;

    // Bind top actions
    container.querySelector('#hist-copy-link-btn')?.addEventListener('click', () => {
      const url = `${window.location.origin}${window.location.pathname}#/ncu_history`;
      navigator.clipboard?.writeText(url).then(() => showToast('Public NCU History link copied!', 'success')).catch(() => showToast(url, 'info'));
    });

    container.querySelector('#hist-login-btn')?.addEventListener('click', () => {
      if (typeof onBackToLogin === 'function') onBackToLogin();
      else {
        window.location.hash = '#/dashboard';
        window.location.reload();
      }
    });

    container.querySelector('#hist-toggle-edit-btn')?.addEventListener('click', () => {
      isEditing = !isEditing;
      render();
    });

    container.querySelector('#hist-publish-btn')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Publishing...';
      try {
        await publishPublicHistory(historyDoc);
        showToast('NCU History published live for everyone!', 'success');
      } catch (err) {
        showToast(err?.message || 'Could not publish NCU History.', 'error');
      } finally {
        btn.disabled = false;
        render();
      }
    });

    // Zoom photos
    container.querySelectorAll('[data-hist-zoom]').forEach((img) => {
      img.addEventListener('click', (e) => {
        if (isEditing) return;
        e.stopPropagation();
        openPhotoLightbox(img.dataset.histZoom, img.dataset.histCap || '');
      });
    });

    if (isEditing && isAdmin) {
      container.querySelectorAll('[data-add-blk]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const type = btn.dataset.addBlk;
          const id = `blk-${Date.now()}`;
          const newBlk = type === 'hero'
            ? { id, type: 'hero', badge: 'NINTAVUR CHESS UNION', heading: 'New Royal Cover', text: 'Write your opening story here...', bg: BG_PRESETS[0].value, imageUrl: '' }
            : type === 'milestone'
              ? { id, type: 'milestone', year: String(new Date().getFullYear()), heading: 'Historic Milestone', text: 'Describe this milestone and upload a memorable photo.', layout: 'right', imageUrl: '' }
              : type === 'story'
                ? { id, type: 'story', year: 'STORY', heading: 'Chapter Title', text: 'Tell the story of our coaches, tournaments, and champions.', layout: 'left', imageUrl: '' }
                : type === 'gallery'
                  ? { id, type: 'gallery', heading: 'Historic Photo Gallery', text: 'Memorable moments from Nintavur Chess Union.', photos: [] }
                  : { id, type: 'quote', heading: '“Chess is the gymnasium of the mind.”', text: '— Nintavur Chess Union' };
          historyDoc.blocks.push(newBlk);
          selectedBlockId = id;
          render();
        });
      });

      container.querySelectorAll('[data-select-blk]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          selectedBlockId = el.dataset.selectBlk;
          render();
        });
      });

      container.querySelectorAll('[data-move-blk]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = historyDoc.blocks.findIndex(b => b.id === btn.dataset.moveBlk);
          const dir = Number(btn.dataset.dir);
          const target = idx + dir;
          if (idx >= 0 && target >= 0 && target < historyDoc.blocks.length) {
            const [item] = historyDoc.blocks.splice(idx, 1);
            historyDoc.blocks.splice(target, 0, item);
            render();
          }
        });
      });

      container.querySelectorAll('[data-del-blk]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          historyDoc.blocks = historyDoc.blocks.filter(b => b.id !== btn.dataset.delBlk);
          if (selectedBlockId === btn.dataset.delBlk) selectedBlockId = historyDoc.blocks[0]?.id || null;
          render();
        });
      });

      if (selBlk) {
        const bindLive = (id, field) => {
          container.querySelector('#' + id)?.addEventListener('input', (e) => {
            selBlk[field] = e.target.value;
          });
          container.querySelector('#' + id)?.addEventListener('change', (e) => {
            selBlk[field] = e.target.value;
            render();
          });
        };
        bindLive('hb-badge', 'badge');
        bindLive('hb-bg', 'bg');
        bindLive('hb-year', 'year');
        bindLive('hb-layout', 'layout');
        bindLive('hb-heading', 'heading');
        bindLive('hb-text', 'text');

        container.querySelector('#hb-img-file')?.addEventListener('change', async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            selBlk.imageUrl = await compressImage(f, 1400, 0.86);
            render();
          } catch (_) {
            showToast('Could not read image.', 'error');
          }
        });
        container.querySelector('#hb-img-clear')?.addEventListener('click', () => {
          selBlk.imageUrl = '';
          render();
        });

        container.querySelector('#hb-gal-files')?.addEventListener('change', async (e) => {
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          if (!Array.isArray(selBlk.photos)) selBlk.photos = [];
          for (const f of files.slice(0, 8)) {
            try {
              selBlk.photos.push(await compressImage(f, 1200, 0.84));
            } catch (_) {}
          }
          render();
        });

        container.querySelectorAll('[data-del-gal]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selBlk.photos?.splice(Number(btn.dataset.delGal), 1);
            render();
          });
        });
      }
    }
  };

  render();
  fetchPublicHistory().then((remoteDoc) => {
    loading = false;
    if (remoteDoc && Array.isArray(remoteDoc.blocks) && remoteDoc.blocks.length > 0) {
      historyDoc = remoteDoc;
    }
    render();
  });
}
