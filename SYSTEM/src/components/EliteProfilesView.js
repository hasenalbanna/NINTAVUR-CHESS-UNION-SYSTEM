// ==========================================================================
// NINTAVUR CHESS UNION — SENIOR PLAYERS & NCU TEACHERS (LUXURY BLACK & GOLD)
// - Admin-only NCU Senior Players + NCU Teachers hubs
// - 3-Way Connected Roles: Coach ↔ Senior Player ↔ NCU Teacher
// - Classy Obsidian Black & Metallic Champagne Gold profile cards
// - LinkedIn-style Chess Experience, Qualifications (with image upload), & Awards
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, renderEmptyState, renderPageHeader } from '../utils/uiSystem.js';

const GOLD_PATTERN_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84">
    <path d="M42 4 L80 42 L42 80 L4 42 Z" fill="none" stroke="rgba(212,175,55,0.16)" stroke-width="1"/>
    <path d="M42 18 L66 42 L42 66 L18 42 Z" fill="none" stroke="rgba(245,215,142,0.10)" stroke-width="0.8"/>
    <circle cx="42" cy="42" r="2.2" fill="rgba(212,175,55,0.22)"/>
  </svg>`
);

const LUXURY_GOLD_CSS = `
  .ncu-gold-shell {
    padding: 14px 18px 80px;
    max-width: 1360px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
    font-family: var(--font-sans);
  }
  .ncu-gold-hero-banner {
    position: relative;
    overflow: hidden;
    border-radius: 22px;
    padding: 20px 22px;
    color: #fdf6e3;
    background:
      radial-gradient(circle at 88% 18%, rgba(212,175,55,0.32) 0%, rgba(212,175,55,0) 48%),
      radial-gradient(circle at 12% 85%, rgba(180,134,36,0.24) 0%, rgba(0,0,0,0) 52%),
      url("data:image/svg+xml,${GOLD_PATTERN_SVG}"),
      linear-gradient(135deg, #070605 0%, #141009 48%, #0b0907 100%);
    border: 1.5px solid rgba(212,175,55,0.48);
    box-shadow: 0 20px 50px rgba(0,0,0,0.35), inset 0 1px 0 rgba(245,215,142,0.35);
  }
  .ncu-gold-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 16px;
  }
  @media (max-width: 600px) {
    .ncu-gold-grid { grid-template-columns: 1fr; gap: 12px; }
    .ncu-gold-hero-banner { padding: 16px; }
  }
  .ncu-gold-card {
    position: relative;
    overflow: hidden;
    border-radius: 20px;
    padding: 18px;
    color: #fbf3df;
    cursor: pointer;
    background:
      radial-gradient(circle at 95% 5%, rgba(212,175,55,0.26) 0%, transparent 50%),
      url("data:image/svg+xml,${GOLD_PATTERN_SVG}"),
      linear-gradient(155deg, #090806 0%, #17120a 58%, #0d0a06 100%);
    border: 1.5px solid rgba(212,175,55,0.42);
    box-shadow: 0 12px 30px rgba(0,0,0,0.28), inset 0 1px 0 rgba(245,215,142,0.28);
    display: flex;
    flex-direction: column;
    gap: 12px;
    transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
  }
  .ncu-gold-card:hover {
    transform: translateY(-3px);
    border-color: rgba(245,215,142,0.82);
    box-shadow: 0 18px 40px rgba(0,0,0,0.38), 0 0 0 1px rgba(212,175,55,0.35);
  }
  .ncu-gold-avatar {
    width: 64px;
    height: 64px;
    border-radius: 999px;
    padding: 2.5px;
    background: linear-gradient(135deg, #fde68a 0%, #d4af37 45%, #8a641c 100%);
    flex-shrink: 0;
    box-shadow: 0 6px 18px rgba(212,175,55,0.28);
  }
  .ncu-gold-avatar-lg {
    width: 96px;
    height: 96px;
    padding: 3.5px;
  }
  .ncu-gold-avatar-inner {
    width: 100%;
    height: 100%;
    border-radius: 999px;
    overflow: hidden;
    background: #141009;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    color: #f5d78e;
    font-size: 20px;
  }
  .ncu-gold-avatar-inner img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .ncu-gold-role-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 9px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.03em;
    border: 1px solid rgba(212,175,55,0.52);
    background: rgba(212,175,55,0.16);
    color: #fde68a;
  }
  .ncu-gold-role-pill.is-coach {
    border-color: rgba(96,165,250,0.48);
    background: rgba(59,130,246,0.18);
    color: #bfdbfe;
  }
  .ncu-gold-role-pill.is-teacher {
    border-color: rgba(251,191,36,0.62);
    background: linear-gradient(135deg, rgba(212,175,55,0.28), rgba(146,102,22,0.22));
    color: #fef3c7;
  }
  .ncu-gold-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    padding: 0 14px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 800;
    cursor: pointer;
    border: 1px solid rgba(245,215,142,0.75);
    background: linear-gradient(135deg, #f5d78e 0%, #d4af37 55%, #b58927 100%);
    color: #161005;
    transition: transform 0.14s ease, filter 0.14s ease;
  }
  .ncu-gold-btn:hover { filter: brightness(1.06); transform: translateY(-1px); }
  .ncu-gold-btn-ghost {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    padding: 0 13px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    border: 1px solid rgba(212,175,55,0.42);
    background: rgba(212,175,55,0.1);
    color: #f5d78e;
    transition: background 0.14s ease;
  }
  .ncu-gold-btn-ghost:hover { background: rgba(212,175,55,0.22); }
  .ncu-gold-section {
    border-radius: 18px;
    padding: 18px 20px;
    background:
      linear-gradient(160deg, rgba(16,13,9,0.97) 0%, rgba(10,9,7,0.98) 100%);
    border: 1px solid rgba(212,175,55,0.34);
    color: #f7eed6;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ncu-gold-timeline-item {
    position: relative;
    padding: 12px 14px;
    border-radius: 13px;
    background: rgba(212,175,55,0.06);
    border: 1px solid rgba(212,175,55,0.22);
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
  }
  .ncu-gold-text {
    background: linear-gradient(135deg, #fff3cc 0%, #d4af37 60%, #f5d78e 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
`;

function getInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function compressUploadToDataUrl(file, maxWidth = 960, targetLen = 220000) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error('Could not read file'));
    r.onload = () => {
      const raw = String(r.result || '');
      if (!raw.startsWith('data:image/')) return reject(new Error('Please upload an image file.'));
      if (raw.length <= targetLen) return resolve(raw);
      const img = new Image();
      img.onerror = () => resolve(raw);
      img.onload = () => {
        const w = Math.min(img.naturalWidth || 960, maxWidth);
        const h = Math.round(((img.naturalHeight || 600) / (img.naturalWidth || 960)) * w);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        let out = c.toDataURL('image/jpeg', 0.8);
        if (out.length > targetLen) out = c.toDataURL('image/jpeg', 0.58);
        resolve(out);
      };
      img.src = raw;
    };
    r.readAsDataURL(file);
  });
}

function buildConnectedProfiles(store, category) {
  const isSenior = category === 'senior';
  const coaches = (Array.isArray(store.coaches) ? store.coaches : []).filter(c => c && c.name && !c.deleted);
  const eliteList = (Array.isArray(store.settings?.eliteProfiles) ? store.settings.eliteProfiles : []).filter(Boolean);

  const merged = [];
  const usedCoachIds = new Set();

  // 1. Coaches connected to this category
  coaches.forEach(c => {
    const flag = isSenior ? Boolean(c.isSeniorPlayer) : Boolean(c.isNcuTeacher);
    if (!flag) return;
    usedCoachIds.add(String(c.id));
    merged.push({
      id: `coach::${c.id}`,
      rawId: String(c.id),
      source: 'coach',
      name: c.name,
      title: c.post || c.fideTitle || (isSenior ? 'NCU Senior Player' : 'NCU Chess Teacher'),
      fideId: c.fideId || '',
      rating: Number(c.fideRating || c.rating) || 0,
      email: c.email || '',
      phone: c.phone || c.whatsapp || '',
      school: c.school || '',
      subject: c.subject || c.specialization || '',
      branchName: c.branchName || 'Nintavur Chess Union',
      bio: c.bio || c.about || '',
      photoUrl: c.photoUrl || c.avatarUrl || '',
      isCoach: true,
      isSeniorPlayer: Boolean(c.isSeniorPlayer),
      isNcuTeacher: Boolean(c.isNcuTeacher),
      chessExperience: Array.isArray(c.chessExperience)
        ? c.chessExperience
        : (Array.isArray(c.tournamentExperience) ? c.tournamentExperience.map(t => ({
            id: t.id || `exp-${Math.random().toString(36).slice(2, 7)}`,
            role: t.role || t.position || 'Tournament / Arbitering',
            org: t.event || t.tournament || t.name || 'NCU Event',
            period: t.year || t.date || '',
            details: t.award || t.details || t.notes || ''
          })) : []),
      qualifications: Array.isArray(c.qualifications) ? c.qualifications : [],
      achievements: Array.isArray(c.achievements) ? c.achievements : []
    });
  });

  // 2. Standalone Senior Players / Teachers
  eliteList.forEach(p => {
    if (p.linkedCoachId && usedCoachIds.has(String(p.linkedCoachId))) return;
    const flag = isSenior ? Boolean(p.isSeniorPlayer) : Boolean(p.isNcuTeacher);
    if (!flag) return;
    merged.push({
      id: String(p.id),
      rawId: String(p.id),
      source: 'elite',
      name: p.name || 'NCU Member',
      title: p.title || (isSenior ? 'NCU Senior Player' : 'NCU Chess Teacher'),
      fideId: p.fideId || '',
      rating: Number(p.rating) || 0,
      email: p.email || '',
      phone: p.phone || '',
      school: p.school || '',
      subject: p.subject || '',
      branchName: p.branchName || 'Nintavur Chess Union',
      bio: p.bio || '',
      photoUrl: p.photoUrl || '',
      isCoach: Boolean(p.isCoach || p.linkedCoachId),
      isSeniorPlayer: Boolean(p.isSeniorPlayer),
      isNcuTeacher: Boolean(p.isNcuTeacher),
      linkedCoachId: p.linkedCoachId || '',
      chessExperience: Array.isArray(p.chessExperience) ? p.chessExperience : [],
      qualifications: Array.isArray(p.qualifications) ? p.qualifications : [],
      achievements: Array.isArray(p.achievements) ? p.achievements : []
    });
  });

  return merged.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
}

export function renderEliteProfilesView(container, store, { category = 'senior', switchTab = null } = {}) {
  if (!container || !store) return;
  const isSenior = category === 'senior';
  const pageTitle = isSenior ? 'NCU Senior Players' : 'NCU Teachers';
  const roleSingular = isSenior ? 'Senior Player' : 'NCU Teacher';
  const canManage = Boolean(store.isAdmin?.() || store.isSuperAdmin?.()) && !store.isBranchAdmin?.();

  let selectedProfileId = null;
  let searchQuery = '';

  const persistProfileChanges = (profile, patch = {}) => {
    if (profile.source === 'coach') {
      const coach = (store.coaches || []).find(c => c && String(c.id) === String(profile.rawId));
      if (!coach) return null;
      return store.saveCoach({ ...coach, ...patch, id: coach.id });
    }
    return store.saveEliteProfile({ ...profile, ...patch, id: profile.rawId });
  };

  const openProfileFormModal = (existing = null) => {
    const isEdit = Boolean(existing);
    let photoUrl = existing?.photoUrl || '';
    const backdrop = document.createElement('div');
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(5,5,5,0.72);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:14px;overflow-y:auto;';
    backdrop.innerHTML = `
      <div style="width:100%;max-width:560px;max-height:92vh;overflow-y:auto;border-radius:20px;padding:20px 22px;background:linear-gradient(155deg,#120f0a,#080705);border:1.5px solid rgba(212,175,55,0.52);color:#fbf3df;display:flex;flex-direction:column;gap:14px;box-shadow:0 24px 64px rgba(0,0,0,0.65);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div>
            <h2 class="ncu-gold-text" style="margin:0;font-size:19px;font-weight:900;">${isEdit ? `Edit ${roleSingular}` : `Add New ${roleSingular}`}</h2>
            <p style="margin:2px 0 0;font-size:12px;color:#cbbf9f;">Connect roles freely across Coaches, Senior Players, and NCU Teachers.</p>
          </div>
          <button type="button" id="epm-close" class="ncu-gold-btn-ghost" style="width:34px;height:34px;padding:0;">${Icon('x', { size: 15 })}</button>
        </div>

        <div style="display:flex;align-items:center;gap:12px;padding:10px;border-radius:14px;background:rgba(212,175,55,0.06);border:1px solid rgba(212,175,55,0.22);">
          <div class="ncu-gold-avatar"><div class="ncu-gold-avatar-inner" id="epm-photo-prev">${photoUrl ? `<img src="${escapeHtml(photoUrl)}" alt="Photo" />` : getInitials(existing?.name || 'NC')}</div></div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <label class="ncu-gold-btn-ghost" style="cursor:pointer;height:32px;font-size:12px;">
              ${Icon('upload', { size: 13 })}<span>Upload Photo</span>
              <input id="epm-photo-file" type="file" accept="image/*" style="display:none;" />
            </label>
            <span style="font-size:11px;color:#cbbf9f;">Auto-compressed for fast Gold profile loading.</span>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div style="grid-column:1 / -1;">
            <label style="font-size:11px;font-weight:700;color:#e8d39a;display:block;margin-bottom:4px;">Full Name *</label>
            <input id="epm-name" class="ds-input" value="${escapeHtml(existing?.name || '')}" placeholder="e.g., IM / Senior Member Full Name" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;color:#e8d39a;display:block;margin-bottom:4px;">Title / Designation</label>
            <input id="epm-title" class="ds-input" value="${escapeHtml(existing?.title || '')}" placeholder="${isSenior ? 'e.g., Senior Player / National Arbiter' : 'e.g., Senior Chess Teacher'}" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;color:#e8d39a;display:block;margin-bottom:4px;">FIDE / NCU Rating</label>
            <input id="epm-rating" type="number" class="ds-input" value="${existing?.rating || ''}" placeholder="e.g., 1950" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;color:#e8d39a;display:block;margin-bottom:4px;">Phone / WhatsApp</label>
            <input id="epm-phone" class="ds-input" value="${escapeHtml(existing?.phone || '')}" placeholder="077..." style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;color:#e8d39a;display:block;margin-bottom:4px;">Email</label>
            <input id="epm-email" type="email" class="ds-input" value="${escapeHtml(existing?.email || '')}" placeholder="name@gmail.com" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;color:#e8d39a;display:block;margin-bottom:4px;">${isSenior ? 'Branch / Club' : 'School / Institution'}</label>
            <input id="epm-school" class="ds-input" value="${escapeHtml(isSenior ? (existing?.branchName || 'Nintavur Chess Union') : (existing?.school || ''))}" placeholder="${isSenior ? 'Nintavur Chess Union' : 'e.g., Al-Akeela Maha Vidyalaya'}" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;color:#e8d39a;display:block;margin-bottom:4px;">${isSenior ? 'FIDE ID (Optional)' : 'Subject / Specialty'}</label>
            <input id="epm-extra" class="ds-input" value="${escapeHtml(isSenior ? (existing?.fideId || '') : (existing?.subject || ''))}" placeholder="${isSenior ? 'e.g., 9901234' : 'e.g., Chess Strategy & Pedagogy'}" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          </div>
          <div style="grid-column:1 / -1;">
            <label style="font-size:11px;font-weight:700;color:#e8d39a;display:block;margin-bottom:4px;">Executive Bio / About</label>
            <textarea id="epm-bio" class="ds-input" rows="3" style="height:auto;padding:8px 10px;background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" placeholder="Write a short LinkedIn-style chess biography...">${escapeHtml(existing?.bio || '')}</textarea>
          </div>
          <div style="grid-column:1 / -1;padding:10px 12px;border-radius:12px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.28);display:flex;flex-direction:column;gap:7px;">
            <div style="font-size:11.5px;font-weight:800;color:#f5d78e;">Connected NCU Roles (Multi-Category Link)</div>
            <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;">
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="epm-role-senior" ${(existing ? existing.isSeniorPlayer : isSenior) ? 'checked' : ''} /><span>♛ Senior Player</span></label>
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="epm-role-teacher" ${(existing ? existing.isNcuTeacher : !isSenior) ? 'checked' : ''} /><span>🎓 NCU Teacher</span></label>
              ${existing?.source === 'coach' ? `<span class="ncu-gold-role-pill is-coach">♟ Linked Coach Account</span>` : `<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="epm-role-coach" ${existing?.isCoach ? 'checked' : ''} /><span>♟ Coach</span></label>`}
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px solid rgba(212,175,55,0.2);">
          <button type="button" id="epm-cancel" class="ncu-gold-btn-ghost">Cancel</button>
          <button type="button" id="epm-save" class="ncu-gold-btn">${Icon('check', { size: 15 })}<span>${isEdit ? 'Save Profile' : 'Create Gold Profile'}</span></button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const close = () => backdrop.remove();
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    backdrop.querySelector('#epm-close')?.addEventListener('click', close);
    backdrop.querySelector('#epm-cancel')?.addEventListener('click', close);
    backdrop.querySelector('#epm-photo-file')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        photoUrl = await compressUploadToDataUrl(f, 520, 120000);
        const prev = backdrop.querySelector('#epm-photo-prev');
        if (prev) prev.innerHTML = `<img src="${escapeHtml(photoUrl)}" alt="Photo" />`;
      } catch (err) {
        showToast(err?.message || 'Could not process photo', 'warning');
      }
    });
    backdrop.querySelector('#epm-save')?.addEventListener('click', () => {
      const name = (backdrop.querySelector('#epm-name')?.value || '').trim();
      if (!name) return showToast('Name is required.', 'warning');
      const patch = {
        name,
        title: (backdrop.querySelector('#epm-title')?.value || '').trim(),
        rating: Number(backdrop.querySelector('#epm-rating')?.value) || 0,
        phone: (backdrop.querySelector('#epm-phone')?.value || '').trim(),
        email: (backdrop.querySelector('#epm-email')?.value || '').trim(),
        ...(isSenior
          ? { branchName: (backdrop.querySelector('#epm-school')?.value || '').trim() || 'Nintavur Chess Union', fideId: (backdrop.querySelector('#epm-extra')?.value || '').trim() }
          : { school: (backdrop.querySelector('#epm-school')?.value || '').trim(), subject: (backdrop.querySelector('#epm-extra')?.value || '').trim() }),
        bio: (backdrop.querySelector('#epm-bio')?.value || '').trim(),
        photoUrl,
        isSeniorPlayer: Boolean(backdrop.querySelector('#epm-role-senior')?.checked),
        isNcuTeacher: Boolean(backdrop.querySelector('#epm-role-teacher')?.checked),
        ...(existing?.source === 'coach' ? {} : { isCoach: Boolean(backdrop.querySelector('#epm-role-coach')?.checked) })
      };
      if (isEdit) {
        persistProfileChanges(existing, patch);
        showToast(`Updated "${name}" Gold Profile.`, 'success');
      } else {
        const created = store.saveEliteProfile(patch);
        selectedProfileId = created.id;
        showToast(`Created "${name}" Gold Profile!`, 'success');
      }
      close();
      render();
    });
  };

  const openLinkCoachModal = () => {
    const coaches = (Array.isArray(store.coaches) ? store.coaches : []).filter(c => c && c.name && !c.deleted);
    const flagKey = isSenior ? 'isSeniorPlayer' : 'isNcuTeacher';
    const backdrop = document.createElement('div');
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(5,5,5,0.72);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:14px;';
    backdrop.innerHTML = `
      <div style="width:100%;max-width:500px;max-height:85vh;overflow-y:auto;border-radius:20px;padding:18px 20px;background:linear-gradient(155deg,#120f0a,#080705);border:1.5px solid rgba(212,175,55,0.52);color:#fbf3df;display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div>
            <h3 class="ncu-gold-text" style="margin:0;font-size:17px;font-weight:900;">Connect Existing Coaches</h3>
            <p style="margin:2px 0 0;font-size:12px;color:#cbbf9f;">Toggle any coach to also appear in <strong>${escapeHtml(pageTitle)}</strong>.</p>
          </div>
          <button type="button" id="lc-close" class="ncu-gold-btn-ghost" style="width:32px;height:32px;padding:0;">${Icon('x', { size: 14 })}</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${coaches.length === 0 ? `<div style="color:#cbbf9f;font-size:13px;padding:16px;text-align:center;">No coaches found.</div>` : coaches.map(c => {
            const linked = Boolean(c[flagKey]);
            return `
              <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;background:${linked ? 'rgba(212,175,55,0.16)' : 'rgba(255,255,255,0.04)'};border:1px solid ${linked ? 'rgba(212,175,55,0.62)' : 'rgba(212,175,55,0.18)'};cursor:pointer;">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <input type="checkbox" class="lc-chk" data-cid="${escapeHtml(c.id)}" ${linked ? 'checked' : ''} style="width:16px;height:16px;" />
                  <div style="min-width:0;">
                    <div style="font-weight:800;font-size:13px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.name)}</div>
                    <div style="font-size:11px;color:#d6c6a0;">${escapeHtml(c.post || 'Coach')} · ${escapeHtml(c.branchName || 'NCU')}</div>
                  </div>
                </div>
                <span class="ncu-gold-role-pill" style="font-size:10px;">${linked ? 'Connected' : 'Link'}</span>
              </label>
            `;
          }).join('')}
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" id="lc-done" class="ncu-gold-btn">Done</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const close = () => { backdrop.remove(); render(); };
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    backdrop.querySelector('#lc-close')?.addEventListener('click', close);
    backdrop.querySelector('#lc-done')?.addEventListener('click', close);
    backdrop.querySelectorAll('.lc-chk').forEach(chk => {
      chk.addEventListener('change', () => {
        store.toggleCoachEliteRole?.(chk.dataset.cid, flagKey, chk.checked);
        showToast(chk.checked ? `Connected coach to ${pageTitle}!` : `Removed link from ${pageTitle}.`, 'info');
      });
    });
  };

  const openAddEntryModal = (profile, type) => {
    // type: 'experience' | 'qualification' | 'achievement'
    let certImg = '';
    const isExp = type === 'experience';
    const isQual = type === 'qualification';
    const backdrop = document.createElement('div');
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(5,5,5,0.72);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:14px;';
    backdrop.innerHTML = `
      <div style="width:100%;max-width:480px;border-radius:18px;padding:18px 20px;background:linear-gradient(155deg,#120f0a,#080705);border:1.5px solid rgba(212,175,55,0.5);color:#fbf3df;display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 class="ncu-gold-text" style="margin:0;font-size:16.5px;font-weight:900;">${isExp ? 'Add Chess Experience' : (isQual ? 'Add Qualification / Certificate' : 'Add Achievement / Award')}</h3>
          <button type="button" id="ae-close" class="ncu-gold-btn-ghost" style="width:30px;height:30px;padding:0;">${Icon('x', { size: 14 })}</button>
        </div>
        ${isExp ? `
          <input id="ae-role" class="ds-input" placeholder="Role / Title (e.g., Chief Arbiter, Senior Player, Mentor)" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          <input id="ae-org" class="ds-input" placeholder="Tournament / Club / Organization" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          <input id="ae-period" class="ds-input" placeholder="Period / Year (e.g., 2021 – Present)" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          <textarea id="ae-desc" class="ds-input" rows="3" placeholder="Highlights, boards handled, achievements..." style="height:auto;padding:8px 10px;background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);"></textarea>
        ` : isQual ? `
          <input id="ae-qtitle" class="ds-input" placeholder="Qualification / Certificate (e.g., FIDE Arbiter, B.Ed, National Instructor)" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          <input id="ae-qorg" class="ds-input" placeholder="Issuing Body (e.g., FIDE / Sri Lanka Chess Federation)" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          <input id="ae-qyear" class="ds-input" placeholder="Year (e.g., 2025)" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
          <label class="ncu-gold-btn-ghost" style="cursor:pointer;">
            ${Icon('upload', { size: 13 })}<span id="ae-qfile-lbl">Upload Certificate Image (Optional)</span>
            <input id="ae-qfile" type="file" accept="image/*" style="display:none;" />
          </label>
        ` : `
          <input id="ae-ach" class="ds-input" placeholder="e.g., Ampara District Champion 2025" style="background:#19150d;color:#fff;border-color:rgba(212,175,55,0.35);" />
        `}
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="ae-cancel" class="ncu-gold-btn-ghost">Cancel</button>
          <button type="button" id="ae-save" class="ncu-gold-btn">Save</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const close = () => backdrop.remove();
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    backdrop.querySelector('#ae-close')?.addEventListener('click', close);
    backdrop.querySelector('#ae-cancel')?.addEventListener('click', close);
    backdrop.querySelector('#ae-qfile')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        certImg = await compressUploadToDataUrl(f, 900, 180000);
        const lbl = backdrop.querySelector('#ae-qfile-lbl');
        if (lbl) lbl.textContent = '✓ Certificate image ready';
      } catch (err) {
        showToast(err?.message || 'Image upload failed', 'warning');
      }
    });
    backdrop.querySelector('#ae-save')?.addEventListener('click', () => {
      const entryId = `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (isExp) {
        const role = (backdrop.querySelector('#ae-role')?.value || '').trim();
        const org = (backdrop.querySelector('#ae-org')?.value || '').trim();
        if (!role && !org) return showToast('Enter a role or organization.', 'warning');
        const next = [{ id: entryId, role: role || 'Chess Experience', org, period: (backdrop.querySelector('#ae-period')?.value || '').trim(), details: (backdrop.querySelector('#ae-desc')?.value || '').trim() }, ...(profile.chessExperience || [])];
        persistProfileChanges(profile, { chessExperience: next });
      } else if (isQual) {
        const title = (backdrop.querySelector('#ae-qtitle')?.value || '').trim();
        if (!title) return showToast('Enter a qualification title.', 'warning');
        const next = [{ id: entryId, title, issuer: (backdrop.querySelector('#ae-qorg')?.value || '').trim(), year: (backdrop.querySelector('#ae-qyear')?.value || '').trim(), imageUrl: certImg }, ...(profile.qualifications || [])];
        persistProfileChanges(profile, { qualifications: next });
      } else {
        const txt = (backdrop.querySelector('#ae-ach')?.value || '').trim();
        if (!txt) return showToast('Enter an achievement.', 'warning');
        const next = [txt, ...(profile.achievements || [])];
        persistProfileChanges(profile, { achievements: next });
      }
      showToast('Profile updated!', 'success');
      close();
      render();
    });
  };

  const renderDetailView = (profile) => {
    container.innerHTML = `
      <style>${LUXURY_GOLD_CSS}</style>
      <div class="ncu-gold-shell">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <button type="button" id="ep-back-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
            ${Icon('arrow-left', { size: 14 })}<span>All ${escapeHtml(pageTitle)}</span>
          </button>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${canManage ? `
              <button type="button" id="ep-edit-btn" class="ncu-gold-btn">${Icon('edit', { size: 14 })}<span>Edit Gold Profile</span></button>
              ${profile.source === 'coach' ? `
                <button type="button" id="ep-open-coach-btn" class="ncu-gold-btn-ghost">${Icon('user', { size: 14 })}<span>Open Coach Attendance</span></button>
              ` : `
                <button type="button" id="ep-del-btn" class="ncu-gold-btn-ghost" style="border-color:rgba(239,68,68,0.5);color:#fca5a5;">${Icon('trash', { size: 14 })}<span>Delete</span></button>
              `}
            ` : ''}
          </div>
        </div>

        <!-- Luxury Black & Gold Profile Hero -->
        <section class="ncu-gold-hero-banner">
          <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;">
            <div class="ncu-gold-avatar ncu-gold-avatar-lg">
              <div class="ncu-gold-avatar-inner" style="font-size:28px;">
                ${profile.photoUrl ? `<img src="${escapeHtml(profile.photoUrl)}" alt="${escapeHtml(profile.name)}" />` : getInitials(profile.name)}
              </div>
            </div>
            <div style="min-width:0;flex:1;">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#d4af37;">Nintavur Chess Union · Official ${escapeHtml(roleSingular)}</div>
              <h1 class="ncu-gold-text" style="margin:4px 0 6px;font-size:28px;font-weight:900;line-height:1.15;">${escapeHtml(profile.name)}</h1>
              <div style="font-size:13.5px;color:#ead9ab;font-weight:600;">${escapeHtml(profile.title)}${profile.branchName ? ` · ${escapeHtml(profile.branchName)}` : ''}${profile.school ? ` · ${escapeHtml(profile.school)}` : ''}</div>
              <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;">
                ${profile.isSeniorPlayer ? `<span class="ncu-gold-role-pill">♛ Senior Player</span>` : ''}
                ${profile.isNcuTeacher ? `<span class="ncu-gold-role-pill is-teacher">🎓 NCU Teacher</span>` : ''}
                ${profile.isCoach ? `<span class="ncu-gold-role-pill is-coach">♟ Coach</span>` : ''}
                ${profile.rating > 0 ? `<span class="ncu-gold-role-pill ds-num">★ Rating ${profile.rating}</span>` : ''}
                ${profile.fideId ? `<span class="ncu-gold-role-pill ds-num">FIDE #${escapeHtml(profile.fideId)}</span>` : ''}
              </div>
            </div>
          </div>
          ${profile.bio ? `<p style="margin:14px 0 0;padding-top:12px;border-top:1px solid rgba(212,175,55,0.22);font-size:13.5px;line-height:1.6;color:#ece1c3;">${escapeHtml(profile.bio)}</p>` : ''}
        </section>

        <!-- LinkedIn-Style Chess Experience -->
        <section class="ncu-gold-section">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <h2 class="ncu-gold-text" style="margin:0;font-size:18px;font-weight:900;">Chess Experience &amp; Career</h2>
            ${canManage ? `<button type="button" id="ep-add-exp" class="ncu-gold-btn-ghost">${Icon('plus', { size: 13 })}<span>Add Experience</span></button>` : ''}
          </div>
          ${(profile.chessExperience || []).length === 0 ? `<div style="font-size:13px;color:#b9aa85;">No chess experience entries added yet.</div>` : `
            <div style="display:flex;flex-direction:column;gap:9px;">
              ${profile.chessExperience.map((e, i) => `
                <div class="ncu-gold-timeline-item">
                  <div style="min-width:0;flex:1;">
                    <div style="font-size:14.5px;font-weight:800;color:#fef3c7;">${escapeHtml(e.role || 'Chess Role')}</div>
                    <div style="font-size:12.5px;color:#d4af37;font-weight:600;">${escapeHtml(e.org || '')}${e.period ? ` · ${escapeHtml(e.period)}` : ''}</div>
                    ${e.details ? `<div style="font-size:12.5px;color:#dfd4b5;margin-top:4px;line-height:1.45;">${escapeHtml(e.details)}</div>` : ''}
                  </div>
                  ${canManage ? `<button type="button" class="ncu-gold-btn-ghost ep-del-exp" data-idx="${i}" style="height:28px;width:28px;padding:0;color:#fca5a5;border-color:rgba(239,68,68,0.35);">${Icon('trash', { size: 12 })}</button>` : ''}
                </div>
              `).join('')}
            </div>
          `}
        </section>

        <!-- Qualifications & Uploaded Certificates -->
        <section class="ncu-gold-section">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <h2 class="ncu-gold-text" style="margin:0;font-size:18px;font-weight:900;">Qualifications &amp; Certificates</h2>
            ${canManage ? `<button type="button" id="ep-add-qual" class="ncu-gold-btn-ghost">${Icon('plus', { size: 13 })}<span>Upload Qualification</span></button>` : ''}
          </div>
          ${(profile.qualifications || []).length === 0 ? `<div style="font-size:13px;color:#b9aa85;">No qualifications or certificates uploaded yet.</div>` : `
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;">
              ${profile.qualifications.map((q, i) => `
                <div class="ncu-gold-timeline-item" style="flex-direction:column;">
                  ${q.imageUrl ? `<img src="${escapeHtml(q.imageUrl)}" alt="${escapeHtml(q.title)}" style="width:100%;height:140px;object-fit:cover;border-radius:10px;border:1px solid rgba(212,175,55,0.35);" />` : ''}
                  <div style="width:100%;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                    <div>
                      <div style="font-size:13.5px;font-weight:800;color:#fef3c7;">${escapeHtml(q.title || 'Qualification')}</div>
                      <div style="font-size:12px;color:#d4af37;">${escapeHtml(q.issuer || '')}${q.year ? ` · ${escapeHtml(q.year)}` : ''}</div>
                    </div>
                    ${canManage ? `<button type="button" class="ncu-gold-btn-ghost ep-del-qual" data-idx="${i}" style="height:28px;width:28px;padding:0;color:#fca5a5;border-color:rgba(239,68,68,0.35);">${Icon('trash', { size: 12 })}</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </section>

        <!-- Achievements & Awards -->
        <section class="ncu-gold-section">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <h2 class="ncu-gold-text" style="margin:0;font-size:18px;font-weight:900;">Achievements &amp; Awards</h2>
            ${canManage ? `<button type="button" id="ep-add-ach" class="ncu-gold-btn-ghost">${Icon('plus', { size: 13 })}<span>Add Award</span></button>` : ''}
          </div>
          ${(profile.achievements || []).length === 0 ? `<div style="font-size:13px;color:#b9aa85;">No awards recorded yet.</div>` : `
            <div style="display:flex;flex-direction:column;gap:7px;">
              ${profile.achievements.map((a, i) => `
                <div class="ncu-gold-timeline-item" style="align-items:center;padding:9px 13px;">
                  <span style="font-size:13px;color:#fef3c7;font-weight:600;">🏆 ${escapeHtml(typeof a === 'string' ? a : (a?.title || a?.name || ''))}</span>
                  ${canManage ? `<button type="button" class="ncu-gold-btn-ghost ep-del-ach" data-idx="${i}" style="height:26px;width:26px;padding:0;color:#fca5a5;border-color:rgba(239,68,68,0.35);">${Icon('trash', { size: 12 })}</button>` : ''}
                </div>
              `).join('')}
            </div>
          `}
        </section>
      </div>
    `;

    container.querySelector('#ep-back-btn')?.addEventListener('click', () => { selectedProfileId = null; render(); });
    container.querySelector('#ep-edit-btn')?.addEventListener('click', () => openProfileFormModal(profile));
    container.querySelector('#ep-open-coach-btn')?.addEventListener('click', () => {
      if (typeof switchTab === 'function') switchTab('branches_coaches', { subTab: 'coaches', coachId: profile.rawId });
    });
    container.querySelector('#ep-del-btn')?.addEventListener('click', () => {
      if (!confirm(`Delete ${profile.name} from ${pageTitle}?`)) return;
      store.deleteEliteProfile(profile.rawId);
      selectedProfileId = null;
      showToast('Profile deleted.', 'info');
      render();
    });
    container.querySelector('#ep-add-exp')?.addEventListener('click', () => openAddEntryModal(profile, 'experience'));
    container.querySelector('#ep-add-qual')?.addEventListener('click', () => openAddEntryModal(profile, 'qualification'));
    container.querySelector('#ep-add-ach')?.addEventListener('click', () => openAddEntryModal(profile, 'achievement'));
    container.querySelectorAll('.ep-del-exp').forEach(btn => btn.addEventListener('click', () => {
      const next = (profile.chessExperience || []).filter((_, i) => i !== Number(btn.dataset.idx));
      persistProfileChanges(profile, { chessExperience: next });
      render();
    }));
    container.querySelectorAll('.ep-del-qual').forEach(btn => btn.addEventListener('click', () => {
      const next = (profile.qualifications || []).filter((_, i) => i !== Number(btn.dataset.idx));
      persistProfileChanges(profile, { qualifications: next });
      render();
    }));
    container.querySelectorAll('.ep-del-ach').forEach(btn => btn.addEventListener('click', () => {
      const next = (profile.achievements || []).filter((_, i) => i !== Number(btn.dataset.idx));
      persistProfileChanges(profile, { achievements: next });
      render();
    }));
  };

  const render = () => {
    const allProfiles = buildConnectedProfiles(store, category);
    if (selectedProfileId) {
      const found = allProfiles.find(p => String(p.id) === String(selectedProfileId));
      if (found) return renderDetailView(found);
      selectedProfileId = null;
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = allProfiles.filter(p => !q || [p.name, p.title, p.branchName, p.school, p.subject].some(v => String(v || '').toLowerCase().includes(q)));

    container.innerHTML = `
      <style>${LUXURY_GOLD_CSS}</style>
      <div class="ncu-gold-shell">
        ${renderPageHeader({
          title: pageTitle,
          description: isSenior
            ? 'Exclusive Admin-managed Black & Gold showcase of Nintavur Chess Union Senior Players — connected with Coaches & NCU Teachers.'
            : 'Classy Black & Gold directory of NCU Chess Teachers with LinkedIn-style experience, qualifications, and Coach links.',
          breadcrumbs: ['Main', pageTitle],
          actionsHtml: canManage ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" id="ep-link-coach-btn" class="ncu-gold-btn-ghost">${Icon('users', { size: 14 })}<span>Connect Coaches</span></button>
              <button type="button" id="ep-add-new-btn" class="ncu-gold-btn">${Icon('plus', { size: 15 })}<span>Add ${escapeHtml(roleSingular)}</span></button>
            </div>
          ` : ''
        })}

        <section class="ncu-gold-hero-banner" style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
          <div>
            <div style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#d4af37;">${isSenior ? '♛ Royal Gold Division · Admin Only' : '🎓 Official Faculty · Black & Gold Edition'}</div>
            <h2 class="ncu-gold-text" style="margin:4px 0 4px;font-size:22px;font-weight:900;">${allProfiles.length} Connected ${escapeHtml(pageTitle)}</h2>
            <p style="margin:0;font-size:12.5px;color:#dfd4b5;">Connected seamlessly across <strong>Coaches</strong>, <strong>Senior Players</strong>, and <strong>NCU Teachers</strong>.</p>
          </div>
          <input id="ep-search" type="text" class="ds-input" value="${escapeHtml(searchQuery)}" placeholder="Search name, title, school..." style="width:260px;max-width:100%;height:38px;background:rgba(15,12,8,0.85);color:#fff;border-color:rgba(212,175,55,0.45);" />
        </section>

        ${filtered.length === 0 ? renderEmptyState({
          icon: isSenior ? 'crown' : 'award',
          title: `No ${pageTitle} Connected Yet`,
          description: canManage
            ? `Click "Connect Coaches" to link existing NCU Coaches or "Add ${roleSingular}" to create a new Black & Gold profile.`
            : `No ${pageTitle.toLowerCase()} are listed yet.`
        }) : `
          <div class="ncu-gold-grid">
            ${filtered.map(p => `
              <article class="ncu-gold-card ep-open-card" data-ep-id="${escapeHtml(p.id)}">
                <div style="display:flex;align-items:center;gap:12px;">
                  <div class="ncu-gold-avatar"><div class="ncu-gold-avatar-inner">${p.photoUrl ? `<img src="${escapeHtml(p.photoUrl)}" alt="${escapeHtml(p.name)}" />` : getInitials(p.name)}</div></div>
                  <div style="min-width:0;flex:1;">
                    <h3 class="ncu-gold-text" style="margin:0;font-size:16px;font-weight:900;line-height:1.2;">${escapeHtml(p.name)}</h3>
                    <div style="font-size:12px;color:#e5d3a1;margin-top:3px;">${escapeHtml(p.title)}</div>
                    ${p.rating > 0 ? `<div class="ds-num" style="font-size:11px;color:#d4af37;font-weight:700;margin-top:2px;">★ Rating ${p.rating}</div>` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:5px;flex-wrap:wrap;">
                  ${p.isSeniorPlayer ? `<span class="ncu-gold-role-pill">♛ Senior Player</span>` : ''}
                  ${p.isNcuTeacher ? `<span class="ncu-gold-role-pill is-teacher">🎓 Teacher</span>` : ''}
                  ${p.isCoach ? `<span class="ncu-gold-role-pill is-coach">♟ Coach</span>` : ''}
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid rgba(212,175,55,0.22);font-size:11.5px;color:#cbbf9f;">
                  <span>${(p.chessExperience || []).length} Exp · ${(p.qualifications || []).length} Quals</span>
                  <span style="color:#fde68a;font-weight:800;">Open Gold Profile →</span>
                </div>
              </article>
            `).join('')}
          </div>
        `}
      </div>
    `;

    container.querySelector('#ep-link-coach-btn')?.addEventListener('click', openLinkCoachModal);
    container.querySelector('#ep-add-new-btn')?.addEventListener('click', () => openProfileFormModal(null));
    container.querySelector('#ep-search')?.addEventListener('input', (e) => {
      searchQuery = e.target.value || '';
      render();
      const inp = container.querySelector('#ep-search');
      if (inp) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_) {} }
    });
    container.querySelectorAll('.ep-open-card').forEach(el => {
      el.addEventListener('click', () => {
        selectedProfileId = el.dataset.epId;
        render();
      });
    });
  };

  render();
}
