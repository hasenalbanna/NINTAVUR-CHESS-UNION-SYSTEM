// ==========================================================================
// NINTAVUR CHESS UNION — STUDENT "NCU ACHIEVEMENT" PERMANENT DIARY & VAULT
// Permanent E-Certificate Showcase • Full-Res PNG Download • Light/Dark Mode
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';

function resolveCurrentStudent(store) {
  const customers = (Array.isArray(store?.customers) ? store.customers : []).filter(c => c && !c.deleted);
  const previewId = store?.viewAsPreview?.mode === 'student' ? String(store.viewAsPreview.targetId || '') : '';
  if (previewId) {
    const pStu = customers.find(c => String(c.id) === previewId);
    if (pStu) return pStu;
  }
  const u = store?.currentUser || {};
  const mySid = String(u.studentId || '').trim();
  if (mySid) {
    const byId = customers.find(c => String(c.id) === mySid);
    if (byId) return byId;
  }
  const myEmail = String(u.email || '').toLowerCase().trim();
  if (myEmail) {
    const byEm = customers.find(c => String(c.email || '').toLowerCase().trim() === myEmail);
    if (byEm) return byEm;
  }
  if (typeof store?.getMyStudentProfile === 'function') {
    return store.getMyStudentProfile() || null;
  }
  return null;
}

async function downloadHighQualityPng(dataUrl, fileBaseName) {
  const safe = String(fileBaseName || 'NCU_Certificate').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 70);
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = dataUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1600;
    canvas.height = img.naturalHeight || 1130;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `NCU_Achievement_${safe}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(`Downloaded high-quality certificate (${canvas.width}×${canvas.height}px PNG)!`, 'success');
  } catch {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `NCU_Achievement_${safe}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('Certificate downloaded!', 'success');
  }
}

export function renderStudentAchievementsView(container, store) {
  if (!container || !store) return;

  const student = resolveCurrentStudent(store);
  const certs = (Array.isArray(student?.achievements) ? student.achievements : [])
    .filter(a => a && (a.certificateDataUrl || a.title))
    .slice()
    .sort((a, b) => String(b.issuedAt || b.date || '').localeCompare(String(a.issuedAt || a.date || '')));

  container.innerHTML = `
    <div class="ds-page" style="max-width:1120px;margin:0 auto;padding:18px 16px 100px;display:flex;flex-direction:column;gap:18px;">
      <style>
        .ncu-ach-hero {
          display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;
          padding: 18px 22px; border-radius: 16px;
          background: var(--surface, var(--ds-surface));
          border: 1.5px solid #d4af37;
          box-shadow: 0 8px 26px rgba(212, 175, 55, 0.14);
        }
        html[data-theme="dark"] .ncu-ach-hero {
          border-color: #e6c25b;
          box-shadow: 0 10px 30px rgba(230, 194, 91, 0.16);
        }
        .ncu-ach-grid {
          display: grid; gap: 16px;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        }
        .ncu-ach-card {
          display: flex; flex-direction: column; overflow: hidden; border-radius: 16px;
          background: var(--surface-raised, var(--ds-surface));
          border: 2px solid #d4af37;
          box-shadow: 0 8px 22px rgba(212, 175, 55, 0.13);
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        html[data-theme="dark"] .ncu-ach-card {
          border-color: #e6c25b;
          box-shadow: 0 8px 26px rgba(230, 194, 91, 0.16);
        }
        .ncu-ach-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 30px rgba(212, 175, 55, 0.24);
        }
        .ncu-ach-img-wrap {
          position: relative; width: 100%; aspect-ratio: 1.414 / 1;
          background: linear-gradient(135deg, #161822, #2b2416);
          overflow: hidden; cursor: zoom-in;
          border-bottom: 1px solid rgba(212, 175, 55, 0.35);
        }
        .ncu-ach-img-wrap img {
          width: 100%; height: 100%; object-fit: cover; display: block;
        }
        .ncu-ach-perm {
          position: absolute; top: 10px; right: 10px;
          padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 800;
          background: rgba(17, 17, 19, 0.78); color: #f6d575;
          border: 1px solid rgba(230, 194, 91, 0.7);
          backdrop-filter: blur(6px);
        }
        .ncu-ach-body {
          padding: 14px 16px; display: flex; flex-direction: column; gap: 7px; flex: 1;
        }
        .ncu-ach-lightbox {
          position: fixed; inset: 0; z-index: 99999; padding: 18px;
          background: rgba(2, 6, 23, 0.86); backdrop-filter: blur(8px);
          display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 14px;
        }
        .ncu-ach-lightbox img {
          max-width: min(96vw, 1100px); max-height: 76vh; border-radius: 12px;
          border: 2px solid #e6c25b; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
        }
      </style>

      <div class="ncu-ach-hero">
        <div style="display:flex;align-items:center;gap:14px;min-width:0;">
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(212,175,55,0.16);border:1.5px solid #d4af37;display:flex;align-items:center;justify-content:center;color:#b8860b;flex-shrink:0;">
            ${Icon('book-open', { size: 22 })}
          </div>
          <div style="min-width:0;">
            <h1 style="margin:0;font-size:clamp(1.35rem,3vw,1.75rem);font-weight:800;color:var(--text-primary,var(--ds-text));">NCU Achievement</h1>
            <p class="ds-caption" style="margin:2px 0 0;">
              ${student ? `Official permanent certificate diary for <strong>${escapeHtml(student.name)}</strong>` : 'Your permanent Nintavur Chess Union e-certificate vault'} · Saved forever &amp; ready for high-quality download.
            </p>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="ds-badge" style="background:rgba(212,175,55,0.16);color:#b8860b;border:1px solid rgba(212,175,55,0.55);font-weight:800;">
            ${certs.length} ${certs.length === 1 ? 'Certificate' : 'Certificates'}
          </span>
        </div>
      </div>

      ${certs.length === 0 ? `
        <div class="ds-card" style="padding:46px 24px;text-align:center;border:1.5px dashed rgba(212,175,55,0.55);border-radius:16px;">
          <div style="width:56px;height:56px;margin:0 auto 12px;border-radius:16px;background:rgba(212,175,55,0.12);display:flex;align-items:center;justify-content:center;color:#d4af37;">
            ${Icon('award', { size: 26 })}
          </div>
          <h3 style="margin:0 0 6px;font-size:17px;font-weight:800;color:var(--text-primary,var(--ds-text));">Your Achievement Diary is Waiting</h3>
          <p class="ds-caption" style="max-width:440px;margin:0 auto;">
            Whenever Nintavur Chess Union awards you a certificate from a tournament or training milestone, it will appear right here automatically and stay forever.
          </p>
        </div>
      ` : `
        <div class="ncu-ach-grid">
          ${certs.map((ach, idx) => {
            const title = ach.title || 'Certificate of Achievement';
            const eventLine = ach.eventName && ach.eventName !== title ? ach.eventName : '';
            const resBadge = (ach.qualityWidth && ach.qualityHeight) ? `${ach.qualityWidth}×${ach.qualityHeight}px` : 'HD Print';
            return `
              <article class="ncu-ach-card">
                ${ach.certificateDataUrl ? `
                  <div class="ncu-ach-img-wrap ncu-ach-preview-trigger" data-idx="${idx}" title="Click to preview full certificate">
                    <img src="${escapeHtml(ach.certificateDataUrl)}" alt="${escapeHtml(title)}" loading="lazy" />
                    <span class="ncu-ach-perm">★ Permanent</span>
                  </div>
                ` : `
                  <div class="ncu-ach-img-wrap" style="display:flex;align-items:center;justify-content:center;color:#e6c25b;cursor:default;">
                    ${Icon('award', { size: 42 })}
                    <span class="ncu-ach-perm">★ Permanent</span>
                  </div>
                `}
                <div class="ncu-ach-body">
                  <div style="font-size:15.5px;font-weight:800;color:var(--text-primary,var(--ds-text));line-height:1.25;">${escapeHtml(title)}</div>
                  ${eventLine ? `<div class="ds-caption" style="font-weight:700;">${escapeHtml(eventLine)}</div>` : ''}
                  <div class="ds-caption" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                    ${ach.date ? `<span>📅 ${escapeHtml(ach.date)}</span>` : ''}
                    ${ach.issuedBy ? `<span>· Issued by ${escapeHtml(ach.issuedBy)}</span>` : ''}
                  </div>
                  <div style="display:flex;gap:8px;margin-top:auto;padding-top:10px;border-top:1px solid var(--border,var(--ds-border));align-items:center;">
                    ${ach.certificateDataUrl ? `
                      <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm ncu-ach-preview-trigger" data-idx="${idx}" style="flex:1;justify-content:center;">
                        ${Icon('eye', { size: 13 })}<span>View</span>
                      </button>
                      <button type="button" class="ds-btn ds-btn-primary ds-btn-sm ncu-ach-download-btn" data-idx="${idx}" style="flex:1.4;justify-content:center;background:#b8860b;border-color:#d4af37;color:#ffffff;" title="Download crisp ${escapeHtml(resBadge)} PNG">
                        ${Icon('download', { size: 13 })}<span>HD Download</span>
                      </button>
                    ` : `<span class="ds-caption">Verified NCU Record</span>`}
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;

  container.querySelectorAll('.ncu-ach-download-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ach = certs[Number(btn.dataset.idx)];
      if (!ach?.certificateDataUrl) return;
      downloadHighQualityPng(ach.certificateDataUrl, `${student?.name || 'Student'}_${ach.title || 'Certificate'}`);
    });
  });

  container.querySelectorAll('.ncu-ach-preview-trigger').forEach(el => {
    el.addEventListener('click', () => {
      const ach = certs[Number(el.dataset.idx)];
      if (!ach?.certificateDataUrl) return;
      document.getElementById('ncu-ach-lightbox')?.remove();
      const box = document.createElement('div');
      box.id = 'ncu-ach-lightbox';
      box.className = 'ncu-ach-lightbox';
      box.innerHTML = `
        <img src="${escapeHtml(ach.certificateDataUrl)}" alt="${escapeHtml(ach.title || 'Certificate')}" />
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;">
          <button type="button" id="ncu-ach-lb-dl" class="ds-btn ds-btn-primary" style="background:#b8860b;border-color:#e6c25b;color:#fff;font-weight:700;">
            ${Icon('download', { size: 15 })}<span>Download High-Quality PNG</span>
          </button>
          <button type="button" id="ncu-ach-lb-close" class="ds-btn ds-btn-secondary">Close</button>
        </div>
      `;
      document.body.appendChild(box);
      box.addEventListener('click', (ev) => { if (ev.target === box) box.remove(); });
      box.querySelector('#ncu-ach-lb-close')?.addEventListener('click', () => box.remove());
      box.querySelector('#ncu-ach-lb-dl')?.addEventListener('click', () => {
        downloadHighQualityPng(ach.certificateDataUrl, `${student?.name || 'Student'}_${ach.title || 'Certificate'}`);
      });
    });
  });
}
