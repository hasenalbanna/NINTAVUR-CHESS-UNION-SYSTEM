// ==========================================================================
// NINTAVUR CHESS UNION — MULTI-TOURNAMENT CERTIFICATE STUDIO
// - Card Gallery Library (like Golden Tickets Studio — no forced first cert)
// - Unlimited saved certificate templates per tournament / category (synced to D1)
// - Toggleable Holders: Name, School, Village, School & Village, Category,
//   Rank / Prize, Achievement Title, Tournament Name, Issue Date, FIDE ID
// - Draggable & resizable Image Overlays (Logos, Seals, Signatures)
// - Load recipients directly from any NCU Tournament, Academy Students, or CSV/Paste
// - Export PNGs, Print Sheet, or Award directly to Student Profiles in D1
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';
import { adminApi } from './tournaments/tournamentApi.js';
import { computeStandings, computePrizeAssignments, getConfiguredCategories } from '../utils/tournamentEngine.js';

const FONT_FAMILIES = [
  { label: 'Classic Serif (Georgia)', value: "Georgia, 'Times New Roman', serif" },
  { label: 'Royal Display (Palatino)', value: "'Palatino Linotype', 'Book Antiqua', serif" },
  { label: 'Modern Clean (Inter)', value: 'Inter, system-ui, sans-serif' },
  { label: 'Elegant Script (Cursive)', value: "'Brush Script MT', 'Segoe Script', cursive" }
];

const CERT_CATEGORIES = [
  'Tournament',
  'Championship',
  'Participation',
  'Merit / Excellence',
  'Academy Award',
  'Custom'
];

const HOLDER_DEFS = [
  { key: 'name', label: 'Player / Student Name', tag: '{{NAME}}', defaultOn: true, xPct: 50, yPct: 48, sizePct: 5.8, color: '#0f172a', font: FONT_FAMILIES[0].value, bold: true, italic: false, uppercase: true, sample: 'A. R. MOHAMED ZAYD' },
  { key: 'schoolVillage', label: 'School & Village', tag: '{{SCHOOL_VILLAGE}}', defaultOn: false, xPct: 50, yPct: 56, sizePct: 2.8, color: '#1e293b', font: FONT_FAMILIES[0].value, bold: true, italic: false, uppercase: false, sample: 'Al-Ashraq National School, Nintavur' },
  { key: 'school', label: 'School', tag: '{{SCHOOL}}', defaultOn: false, xPct: 50, yPct: 55, sizePct: 2.8, color: '#1e293b', font: FONT_FAMILIES[0].value, bold: true, italic: false, uppercase: false, sample: 'Al-Ashraq National School' },
  { key: 'village', label: 'Village / Town', tag: '{{VILLAGE}}', defaultOn: false, xPct: 50, yPct: 60, sizePct: 2.5, color: '#334155', font: FONT_FAMILIES[2].value, bold: false, italic: false, uppercase: false, sample: 'Nintavur' },
  { key: 'category', label: 'Age Category', tag: '{{CATEGORY}}', defaultOn: false, xPct: 50, yPct: 64, sizePct: 2.6, color: '#b45309', font: FONT_FAMILIES[2].value, bold: true, italic: false, uppercase: true, sample: 'UNDER 11' },
  { key: 'rank', label: 'Rank / Prize', tag: '{{RANK_PRIZE}}', defaultOn: false, xPct: 50, yPct: 39, sizePct: 3.2, color: '#b45309', font: FONT_FAMILIES[0].value, bold: true, italic: false, uppercase: true, sample: '1ST PLACE · UNDER 11' },
  { key: 'title', label: 'Achievement Title', tag: '{{TITLE}}', defaultOn: false, xPct: 50, yPct: 68, sizePct: 2.9, color: '#b45309', font: FONT_FAMILIES[0].value, bold: true, italic: false, uppercase: false, sample: 'Certificate of Achievement' },
  { key: 'tournament', label: 'Tournament Name', tag: '{{TOURNAMENT}}', defaultOn: false, xPct: 50, yPct: 31, sizePct: 2.6, color: '#0f172a', font: FONT_FAMILIES[0].value, bold: true, italic: false, uppercase: true, sample: 'NCU OPEN CHESS CHAMPIONSHIP 2026' },
  { key: 'date', label: 'Issue Date', tag: '{{DATE}}', defaultOn: false, xPct: 50, yPct: 74, sizePct: 2.2, color: '#334155', font: FONT_FAMILIES[2].value, bold: false, italic: false, uppercase: false, sample: '2026-12-27' },
  { key: 'fideId', label: 'FIDE ID', tag: '{{FIDE_ID}}', defaultOn: false, xPct: 50, yPct: 78, sizePct: 2.0, color: '#475569', font: FONT_FAMILIES[2].value, bold: false, italic: false, uppercase: false, sample: 'FIDE ID: 575008564' }
];

function createDefaultHolders() {
  const out = {};
  for (const d of HOLDER_DEFS) {
    out[d.key] = {
      enabled: d.defaultOn,
      xPct: d.xPct,
      yPct: d.yPct,
      sizePct: d.sizePct,
      color: d.color,
      font: d.font,
      bold: d.bold,
      italic: d.italic,
      uppercase: d.uppercase
    };
  }
  return out;
}

function normalizeHolders(saved = {}) {
  const base = createDefaultHolders();
  if (!saved || typeof saved !== 'object') return base;
  for (const d of HOLDER_DEFS) {
    if (saved[d.key] && typeof saved[d.key] === 'object') {
      base[d.key] = { ...base[d.key], ...saved[d.key] };
    }
  }
  return base;
}

function createBlankCertificateCanvasUrl() {
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 990;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 1400, 990);
  grad.addColorStop(0, '#fdfbf7');
  grad.addColorStop(1, '#f4ecdc');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1400, 990);
  g.strokeStyle = '#0f172a';
  g.lineWidth = 18;
  g.strokeRect(32, 32, 1336, 926);
  g.strokeStyle = '#d4af37';
  g.lineWidth = 6;
  g.strokeRect(56, 56, 1288, 878);
  g.fillStyle = '#0f172a';
  g.font = '800 30px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('NINTAVUR CHESS UNION', 700, 155);
  g.fillStyle = '#b45309';
  g.font = '700 58px Georgia, serif';
  g.fillText('CERTIFICATE', 700, 240);
  g.fillStyle = '#475569';
  g.font = 'italic 24px Georgia, serif';
  g.fillText('Upload your own certificate design or customize holders below', 700, 310);
  g.strokeStyle = '#d4af37';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(280, 525);
  g.lineTo(1120, 525);
  g.stroke();
  g.fillStyle = '#334155';
  g.font = '700 22px Georgia, serif';
  g.fillText('President — Nintavur Chess Union', 360, 865);
  g.fillText('Chief Arbiter / Secretary', 1040, 865);
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(200, 825); g.lineTo(520, 825);
  g.moveTo(880, 825); g.lineTo(1200, 825);
  g.stroke();
  return c.toDataURL('image/jpeg', 0.82);
}

function compressImageFileToDataUrl(file, { maxWidth = 1400, targetMaxLen = 280000, keepTransparency = false } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl.startsWith('data:image/')) return reject(new Error('Please choose a valid image file.'));
      if (rawUrl.length <= targetMaxLen) return resolve(rawUrl);
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        try {
          const natW = img.naturalWidth || img.width || 1200;
          const natH = img.naturalHeight || img.height || 800;
          let width = Math.min(natW, maxWidth);
          let height = Math.round((natH / natW) * width);
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          const mime = keepTransparency ? 'image/png' : 'image/jpeg';
          const qualities = keepTransparency ? [1] : [0.84, 0.72, 0.6, 0.48];
          let best = rawUrl;
          for (let pass = 0; pass < 4; pass++) {
            canvas.width = Math.max(160, Math.round(width));
            canvas.height = Math.max(120, Math.round(height));
            if (!keepTransparency) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            } else {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            for (const q of qualities) {
              const out = canvas.toDataURL(mime, q);
              best = out;
              if (out.length <= targetMaxLen) return resolve(out);
            }
            width = Math.round(width * 0.78);
            height = Math.round(height * 0.78);
          }
          resolve(best);
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function loadImg(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

async function renderCertificateToCanvas(baseImg, { values, holders, imageOverlays = [], maxWidth = 2400 }) {
  const scale = baseImg.naturalWidth > maxWidth ? (maxWidth / baseImg.naturalWidth) : 1;
  const w = Math.round(baseImg.naturalWidth * scale);
  const h = Math.round(baseImg.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(baseImg, 0, 0, w, h);

  // Draw custom image overlays (logos, seals, signatures)
  for (const ov of (imageOverlays || [])) {
    if (!ov?.dataUrl) continue;
    const ovImg = await loadImg(ov.dataUrl);
    if (!ovImg || !ovImg.naturalWidth) continue;
    const drawW = ((Number(ov.widthPct) || 14) / 100) * w;
    const drawH = (ovImg.naturalHeight / ovImg.naturalWidth) * drawW;
    const cx = ((Number(ov.xPct) || 50) / 100) * w;
    const cy = ((Number(ov.yPct) || 50) / 100) * h;
    ctx.drawImage(ovImg, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  }

  // Draw enabled text holders
  for (const def of HOLDER_DEFS) {
    const holder = holders[def.key];
    const rawText = String(values[def.key] || '').trim();
    if (!holder?.enabled || !rawText) continue;
    const text = holder.uppercase ? rawText.toUpperCase() : rawText;
    const px = (holder.xPct / 100) * w;
    const py = (holder.yPct / 100) * h;
    const fontSize = Math.max(11, Math.round((holder.sizePct / 100) * h));
    const weight = holder.bold ? '800' : '600';
    const italic = holder.italic ? 'italic ' : '';
    ctx.font = `${italic}${weight} ${fontSize}px ${holder.font}`;
    ctx.fillStyle = holder.color || '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px, py);
  }
  return canvas;
}

export function renderCertificateStudioView(container, store) {
  if (!container || !store) return;

  const getSavedTemplates = () => {
    const raw = Array.isArray(store.settings?.certificateTemplates) ? store.settings.certificateTemplates : [];
    return raw.filter(t => t && t.id);
  };

  // Start in LIBRARY (cover cards) — NEVER auto-open a default first certificate!
  let viewMode = 'library'; // 'library' | 'editor'
  let libraryCategoryFilter = 'ALL';

  // Active editor template state
  let activeTemplateId = '';
  let templateName = 'Tournament Certificate';
  let templateCategory = 'Tournament';
  let templateUrl = '';
  let templateImg = new Image();
  let holders = createDefaultHolders();
  let imageOverlays = []; // [{ id, label, dataUrl, xPct, yPct, widthPct }]
  let activeHolderKey = 'name';
  let activeOverlayId = '';

  let achievementTitle = 'Certificate of Achievement';
  let achievementDate = new Date().toISOString().slice(0, 10);
  let defaultVillage = 'Nintavur';
  let customTournamentName = '';

  // Recipient source state
  let sourceMode = 'tournament'; // 'tournament' | 'students' | 'custom'
  let tournamentsList = [];
  let tournamentsLoaded = false;
  let tournamentsLoading = false;
  let selectedTournamentId = '';
  let tournamentData = null; // { tournament, players, games }
  let tournamentCatFilter = 'ALL';
  let tournamentWinnersOnly = false;
  let tournamentSearch = '';
  let selectedTournamentPlayerIds = new Set();

  const branches = Array.isArray(store.branches) ? store.branches.filter(Boolean) : [];
  const allStudents = Array.isArray(store.customers) ? store.customers.filter(s => s && s.name && !s.deleted) : [];
  let branchFilter = 'ALL';
  let selectedStudentIds = new Set();
  let customNamesText = '';
  let previewIndex = 0;

  const ensureTournamentsList = async () => {
    if (tournamentsLoaded || tournamentsLoading) return;
    tournamentsLoading = true;
    try {
      const res = await adminApi.list();
      tournamentsList = Array.isArray(res?.tournaments) ? res.tournaments : [];
      tournamentsLoaded = true;
    } catch (e) {
      console.warn('[CertificateStudio] Could not load NCU tournaments:', e);
    }
    tournamentsLoading = false;
    if (viewMode === 'editor') render();
  };

  const loadTournamentDetails = async (tid, preserveSelection = false) => {
    selectedTournamentId = tid || '';
    if (!tid) {
      tournamentData = null;
      selectedTournamentPlayerIds = new Set();
      render();
      return;
    }
    try {
      const data = await adminApi.get(tid);
      tournamentData = data;
      if (data?.tournament?.name) customTournamentName = data.tournament.name;
      if (data?.tournament?.city && !defaultVillage) defaultVillage = data.tournament.city;
      if (data?.tournament?.startDate) achievementDate = data.tournament.startDate;
      if (!preserveSelection) {
        selectedTournamentPlayerIds = new Set((data?.players || []).map(p => String(p.id)));
      }
      previewIndex = 0;
    } catch (e) {
      showToast(e.message || 'Could not load tournament players.', 'error');
    }
    render();
  };

  const getTournamentEnrichedPlayers = () => {
    if (!tournamentData?.players) return [];
    const { tournament: t, players, games } = tournamentData;
    const standings = computeStandings(players, games || [], {
      includeBlackWins: Boolean(t?.tiebreakIncludeBW),
      c07Virtual: t?.c07Virtual !== false
    });
    const onePrize = t?.onePrizePerPlayer !== undefined ? Boolean(t.onePrizePerPlayer) : true;
    const { awardsMap } = computePrizeAssignments(standings, t?.awards, t?.tournamentMode, { onePrizePerPlayer: onePrize });
    const byId = new Map(standings.map(r => [String(r.player.id), r]));
    return players.map(p => {
      const st = byId.get(String(p.id));
      const aw = awardsMap.get(p.id) || [];
      const prizeLabel = aw.length ? aw.map(a => a.label).join(' / ') : (st?.rank ? `Rank #${st.rank}` : 'Participant');
      return {
        id: String(p.id),
        name: p.name || '',
        school: p.club || '',
        village: p.village || p.city || defaultVillage || t?.city || '',
        category: p.category || 'Open',
        rank: prizeLabel,
        hasPrize: aw.length > 0,
        fideId: p.fideId ? `FIDE ID: ${p.fideId}` : '',
        tournament: t?.name || customTournamentName || '',
        student: p.studentId ? allStudents.find(s => String(s.id) === String(p.studentId)) || null : null
      };
    });
  };

  const getFilteredTournamentPlayers = () => {
    const q = tournamentSearch.trim().toLowerCase();
    return getTournamentEnrichedPlayers().filter(p => {
      if (tournamentCatFilter !== 'ALL' && String(p.category || 'Open') !== tournamentCatFilter) return false;
      if (tournamentWinnersOnly && !p.hasPrize) return false;
      if (q && !`${p.name} ${p.school} ${p.village} ${p.category} ${p.rank}`.toLowerCase().includes(q)) return false;
      return true;
    });
  };

  const getFilteredStudents = () => allStudents.filter(s =>
    branchFilter === 'ALL' ? true : String(s.branchId || '') === String(branchFilter)
  );

  const formatSchoolVillage = (school, village) => [school, village].map(s => String(s || '').trim()).filter(Boolean).join(', ');

  const getRecipientQueue = () => {
    if (sourceMode === 'tournament') {
      return getTournamentEnrichedPlayers()
        .filter(p => selectedTournamentPlayerIds.has(String(p.id)))
        .map(p => ({
          id: p.id,
          name: p.name,
          school: p.school,
          village: p.village || defaultVillage,
          schoolVillage: formatSchoolVillage(p.school, p.village || defaultVillage),
          category: p.category,
          rank: p.rank,
          tournament: p.tournament || customTournamentName,
          fideId: p.fideId,
          student: p.student
        }));
    }
    if (sourceMode === 'custom') {
      return customNamesText
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean)
        .map((line, i) => {
          const parts = line.split(',').map(x => x.trim());
          const name = parts[0] || '';
          const school = parts[1] || '';
          const village = parts[2] || defaultVillage || '';
          const category = parts[3] || '';
          const rank = parts[4] || '';
          return {
            id: `custom-${i}`,
            name,
            school,
            village,
            schoolVillage: formatSchoolVillage(school, village),
            category,
            rank,
            tournament: customTournamentName,
            fideId: '',
            student: null
          };
        });
    }
    return allStudents
      .filter(s => selectedStudentIds.has(String(s.id)))
      .map(s => {
        const school = s.school || s.branchName || '';
        const village = s.village || s.city || defaultVillage || '';
        return {
          id: String(s.id),
          name: s.name,
          school,
          village,
          schoolVillage: formatSchoolVillage(school, village),
          category: s.category || '',
          rank: '',
          tournament: customTournamentName,
          fideId: s.fideId ? `FIDE ID: ${s.fideId}` : '',
          student: s
        };
      });
  };

  const openEditorWithTemplate = (tpl = null) => {
    if (tpl) {
      activeTemplateId = tpl.id;
      templateName = tpl.name || 'Certificate';
      templateCategory = tpl.category || 'Tournament';
      templateUrl = tpl.templateUrl || createBlankCertificateCanvasUrl();
      holders = normalizeHolders(tpl.holders);
      imageOverlays = Array.isArray(tpl.imageOverlays) ? tpl.imageOverlays.map(o => ({ ...o })) : [];
      achievementTitle = tpl.achievementTitle || 'Certificate of Achievement';
      achievementDate = tpl.achievementDate || new Date().toISOString().slice(0, 10);
      defaultVillage = tpl.defaultVillage || 'Nintavur';
      customTournamentName = tpl.tournamentName || '';
      selectedTournamentId = tpl.tournamentId || '';
    } else {
      activeTemplateId = `ctpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      templateName = 'New Tournament Certificate';
      templateCategory = 'Tournament';
      templateUrl = createBlankCertificateCanvasUrl();
      holders = createDefaultHolders();
      imageOverlays = [];
      achievementTitle = 'Certificate of Achievement';
      achievementDate = new Date().toISOString().slice(0, 10);
      defaultVillage = 'Nintavur';
      customTournamentName = '';
      selectedTournamentId = '';
    }
    activeHolderKey = 'name';
    activeOverlayId = '';
    templateImg = new Image();
    templateImg.onload = () => { if (viewMode === 'editor') render(); };
    templateImg.src = templateUrl;
    viewMode = 'editor';
    ensureTournamentsList();
    if (selectedTournamentId) loadTournamentDetails(selectedTournamentId, false);
    else render();
  };

  const saveCurrentTemplate = () => {
    if (typeof store.saveCertificateTemplate !== 'function') {
      return showToast('Template saving is unavailable.', 'error');
    }
    const saved = store.saveCertificateTemplate({
      id: activeTemplateId,
      name: templateName || 'Tournament Certificate',
      category: templateCategory,
      tournamentId: selectedTournamentId,
      tournamentName: customTournamentName,
      achievementTitle,
      achievementDate,
      defaultVillage,
      templateUrl,
      holders,
      imageOverlays
    });
    activeTemplateId = saved.id;
    showToast(`Saved "${saved.name}" to Certificate Library!`, 'success');
    render();
  };

  const renderLibrary = () => {
    const templates = getSavedTemplates();
    const filtered = libraryCategoryFilter === 'ALL'
      ? templates
      : templates.filter(t => String(t.category || 'Tournament') === libraryCategoryFilter);

    container.innerHTML = `
      <div style="padding:16px 18px 80px;max-width:1360px;margin:0 auto;display:flex;flex-direction:column;gap:16px;font-family:var(--font-sans);">
        <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <h1 class="ui-page-title">Certificate <span class="ui-page-title-muted">studio</span></h1>
            <p class="ui-caption" style="margin:6px 0 0;font-size:14px;">Create and manage separate certificate templates for every tournament, school event, or academy award. Open any card to customize holders, add logos/stamps, and print for tournament players.</p>
          </div>
          <button type="button" id="cs-create-new" class="ds-btn ds-btn-primary">
            ${Icon('plus', { size: 15 })}<span>Create New Certificate</span>
          </button>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="ds-btn ds-btn-sm ${libraryCategoryFilter === 'ALL' ? 'ds-btn-primary' : 'ds-btn-secondary'} cs-lib-cat" data-cat="ALL">All (${templates.length})</button>
          ${CERT_CATEGORIES.map(c => {
            const cnt = templates.filter(t => String(t.category || 'Tournament') === c).length;
            return `<button type="button" class="ds-btn ds-btn-sm ${libraryCategoryFilter === c ? 'ds-btn-primary' : 'ds-btn-secondary'} cs-lib-cat" data-cat="${escapeHtml(c)}">${escapeHtml(c)}${cnt ? ` (${cnt})` : ''}</button>`;
          }).join('')}
        </div>

        ${filtered.length === 0 ? `
          <div class="ui-card" style="padding:40px 24px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
            <div style="width:54px;height:54px;border-radius:12px;background:var(--surface-raised);display:flex;align-items:center;justify-content:center;color:var(--text-primary);">${Icon('award', { size: 26 })}</div>
            <h2 class="ui-section-title" style="margin:0;">${templates.length === 0 ? 'No certificates created yet' : `No ${escapeHtml(libraryCategoryFilter)} certificates yet`}</h2>
            <p class="ui-caption" style="max-width:460px;margin:0;">Upload your tournament certificate design, choose only the holders you need (Name, School, Village, Category, Rank, Logos), and print directly from any NCU Tournament.</p>
            <button type="button" id="cs-create-empty" class="ds-btn ds-btn-primary" style="margin-top:4px;">${Icon('plus', { size: 15 })}<span>Create Your First Certificate</span></button>
          </div>
        ` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px;">
            ${filtered.map(tpl => {
              const normH = normalizeHolders(tpl.holders);
              const enabledLabels = HOLDER_DEFS.filter(d => normH[d.key]?.enabled).map(d => d.label.split(' ')[0]);
              const ovCount = Array.isArray(tpl.imageOverlays) ? tpl.imageOverlays.length : 0;
              return `
                <div class="ui-card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;border:1px solid var(--border);border-radius:12px;">
                  <div class="cs-card-open" data-tpl-id="${escapeHtml(tpl.id)}" style="position:relative;aspect-ratio:16/10;background:var(--surface-raised);overflow:hidden;cursor:pointer;border-bottom:1px solid var(--border);">
                    ${tpl.templateUrl
                      ? `<img src="${escapeHtml(tpl.templateUrl)}" alt="${escapeHtml(tpl.name)}" style="width:100%;height:100%;object-fit:cover;display:block;" />`
                      : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-secondary);">${Icon('award', { size: 36 })}</div>`}
                    <span style="position:absolute;top:10px;left:10px;padding:3px 9px;border-radius:6px;background:rgba(15,23,42,0.82);color:#fff;font-size:11px;font-weight:700;">${escapeHtml(tpl.category || 'Tournament')}</span>
                    ${ovCount ? `<span style="position:absolute;top:10px;right:10px;padding:3px 8px;border-radius:6px;background:rgba(37,99,235,0.9);color:#fff;font-size:11px;font-weight:700;">+${ovCount} img</span>` : ''}
                  </div>
                  <div style="padding:14px;display:flex;flex-direction:column;gap:8px;flex:1;">
                    <div>
                      <div style="font-size:15px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(tpl.name || 'Certificate')}</div>
                      <div class="ui-caption" style="font-size:12px;margin-top:2px;">${escapeHtml(tpl.tournamentName || tpl.achievementTitle || 'Ready to customize')}</div>
                    </div>
                    <div style="font-size:11.5px;color:var(--text-secondary);line-height:1.4;">
                      Holders: <strong>${escapeHtml(enabledLabels.join(' · ') || 'Name')}</strong>
                    </div>
                    <div style="display:flex;gap:6px;margin-top:auto;padding-top:6px;">
                      <button type="button" class="ds-btn ds-btn-primary ds-btn-sm cs-card-open" data-tpl-id="${escapeHtml(tpl.id)}" style="flex:1;">Open Studio</button>
                      <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm cs-card-dup" data-tpl-id="${escapeHtml(tpl.id)}" title="Duplicate">Copy</button>
                      <button type="button" class="ds-btn ds-btn-danger ds-btn-sm cs-card-del" data-tpl-id="${escapeHtml(tpl.id)}" title="Delete">×</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

    container.querySelector('#cs-create-new')?.addEventListener('click', () => openEditorWithTemplate(null));
    container.querySelector('#cs-create-empty')?.addEventListener('click', () => openEditorWithTemplate(null));
    container.querySelectorAll('.cs-lib-cat').forEach(btn => {
      btn.addEventListener('click', () => { libraryCategoryFilter = btn.dataset.cat || 'ALL'; render(); });
    });
    container.querySelectorAll('.cs-card-open').forEach(el => {
      el.addEventListener('click', () => {
        const tpl = templates.find(t => String(t.id) === String(el.dataset.tplId));
        if (tpl) openEditorWithTemplate(tpl);
      });
    });
    container.querySelectorAll('.cs-card-dup').forEach(el => {
      el.addEventListener('click', () => {
        const tpl = templates.find(t => String(t.id) === String(el.dataset.tplId));
        if (!tpl) return;
        store.saveCertificateTemplate({ ...tpl, id: '', name: `${tpl.name} (Copy)` });
        showToast('Certificate template duplicated!', 'success');
        render();
      });
    });
    container.querySelectorAll('.cs-card-del').forEach(el => {
      el.addEventListener('click', () => {
        const tpl = templates.find(t => String(t.id) === String(el.dataset.tplId));
        if (!tpl) return;
        if (!confirm(`Delete certificate template "${tpl.name}"?`)) return;
        store.deleteCertificateTemplate(tpl.id);
        showToast('Certificate template deleted.', 'info');
        render();
      });
    });
  };

  const renderEditor = () => {
    const queue = getRecipientQueue();
    if (previewIndex >= queue.length) previewIndex = Math.max(0, queue.length - 1);
    const currentRec = queue[previewIndex] || {
      name: 'A. R. MOHAMED ZAYD',
      school: 'Al-Ashraq National School',
      village: defaultVillage || 'Nintavur',
      schoolVillage: formatSchoolVillage('Al-Ashraq National School', defaultVillage || 'Nintavur'),
      category: 'Under 11',
      rank: '1st Place · Under 11',
      tournament: customTournamentName || 'NCU Open Chess Championship',
      fideId: 'FIDE ID: 575008564',
      student: null
    };

    const currentValues = {
      name: currentRec.name,
      school: currentRec.school,
      village: currentRec.village || defaultVillage,
      schoolVillage: currentRec.schoolVillage || formatSchoolVillage(currentRec.school, currentRec.village || defaultVillage),
      category: currentRec.category,
      rank: currentRec.rank,
      title: achievementTitle,
      tournament: currentRec.tournament || customTournamentName,
      date: achievementDate,
      fideId: currentRec.fideId
    };

    const activeH = holders[activeHolderKey] || holders.name;
    const activeOv = imageOverlays.find(o => o.id === activeOverlayId) || null;
    const filteredStu = getFilteredStudents();
    const filteredTournPlayers = getFilteredTournamentPlayers();
    const tournCats = tournamentData ? getConfiguredCategories(tournamentData.tournament, tournamentData.players) : [];

    container.innerHTML = `
      <div style="padding:14px 18px 80px;max-width:1380px;margin:0 auto;display:flex;flex-direction:column;gap:14px;font-family:var(--font-sans);">
        <!-- Top Editor Bar -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <button type="button" id="cs-back-lib" class="ds-btn ds-btn-secondary ds-btn-sm">← All Certificates</button>
            <input id="cs-tpl-name" class="ds-input" value="${escapeHtml(templateName)}" placeholder="Certificate Template Name" style="width:240px;min-height:34px;font-weight:700;" />
            <select id="cs-tpl-cat" class="ds-select" style="width:auto;min-height:34px;">
              ${CERT_CATEGORIES.map(c => `<option value="${escapeHtml(c)}" ${templateCategory === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="cs-save-tpl" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('check', { size: 14 })}<span>Save Card</span></button>
            <label class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;">
              ${Icon('upload', { size: 14 })}<span>Upload Background</span>
              <input type="file" id="cs-tpl-upload" accept="image/*" style="display:none;" />
            </label>
            <label class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;">
              ${Icon('plus', { size: 14 })}<span>Add Image / Logo</span>
              <input type="file" id="cs-overlay-upload" accept="image/*" style="display:none;" />
            </label>
            <button type="button" id="cs-download-one" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('download', { size: 14 })}<span>Preview PNG</span></button>
            <button type="button" id="cs-download-all" class="ds-btn ds-btn-primary ds-btn-sm" ${queue.length === 0 ? 'disabled' : ''}>${Icon('download', { size: 14 })}<span>Download All (${queue.length})</span></button>
            ${sourceMode !== 'custom' ? `
              <button type="button" id="cs-award-students" class="ds-btn ds-btn-secondary ds-btn-sm" style="border-color:var(--success);color:var(--success);" ${queue.filter(q => q.student).length === 0 ? 'disabled' : ''}>
                ${Icon('award', { size: 14 })}<span>Award to Profiles (${queue.filter(q => q.student).length})</span>
              </button>
            ` : ''}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:minmax(0,1.45fr) 400px;gap:16px;align-items:start;" class="cs-studio-grid">
          <!-- LEFT: Interactive Stage + Toggleable Holders + Style Controls -->
          <div class="ui-card" style="padding:14px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div style="font-size:14px;font-weight:700;color:var(--text-primary);">Certificate Stage <span class="ui-caption">(drag text or logos anywhere)</span></div>
              <div style="display:flex;align-items:center;gap:6px;">
                <button type="button" id="cs-prev-rec" class="ds-btn ds-btn-secondary ds-btn-sm" ${queue.length <= 1 ? 'disabled' : ''}>◀</button>
                <span style="font-size:12.5px;font-weight:700;color:var(--text-primary);min-width:130px;text-align:center;">
                  ${queue.length ? `${previewIndex + 1} / ${queue.length} · ${escapeHtml(currentRec.name.slice(0, 18))}` : 'Sample Preview'}
                </span>
                <button type="button" id="cs-next-rec" class="ds-btn ds-btn-secondary ds-btn-sm" ${queue.length <= 1 ? 'disabled' : ''}>▶</button>
              </div>
            </div>

            <!-- Stage Canvas -->
            <div id="cs-stage" style="position:relative;width:100%;border-radius:10px;overflow:hidden;border:1px solid var(--border);background:var(--surface-raised);user-select:none;touch-action:none;">
              <img id="cs-stage-img" src="${escapeHtml(templateUrl)}" alt="Certificate Template" style="display:block;width:100%;height:auto;pointer-events:none;" />

              ${imageOverlays.map(ov => `
                <div class="cs-drag-overlay" data-ov-id="${escapeHtml(ov.id)}" style="
                  position:absolute;
                  left:${ov.xPct}%;
                  top:${ov.yPct}%;
                  width:${ov.widthPct}%;
                  transform:translate(-50%,-50%);
                  cursor:grab;
                  border:2px dashed ${activeOverlayId === ov.id ? '#2563eb' : 'rgba(14,165,233,0.65)'};
                  border-radius:6px;
                  padding:2px;
                ">
                  <img src="${escapeHtml(ov.dataUrl)}" alt="${escapeHtml(ov.label || 'Overlay')}" style="display:block;width:100%;height:auto;pointer-events:none;" />
                </div>
              `).join('')}

              ${HOLDER_DEFS.map(def => {
                const holder = holders[def.key];
                if (!holder?.enabled) return '';
                const textVal = currentValues[def.key] || def.sample;
                const disp = holder.uppercase ? String(textVal).toUpperCase() : String(textVal);
                const isActive = !activeOverlayId && activeHolderKey === def.key;
                return `
                  <div class="cs-drag-box" data-drag-key="${def.key}" style="
                    position:absolute;
                    left:${holder.xPct}%;
                    top:${holder.yPct}%;
                    transform:translate(-50%,-50%);
                    cursor:grab;
                    padding:3px 10px;
                    border-radius:6px;
                    border:2px dashed ${isActive ? '#2563eb' : 'rgba(217,119,6,0.65)'};
                    background:${isActive ? 'rgba(37,99,235,0.12)' : 'rgba(255,255,255,0.06)'};
                    font-family:${holder.font};
                    font-weight:${holder.bold ? '800' : '600'};
                    font-style:${holder.italic ? 'italic' : 'normal'};
                    color:${holder.color} !important;
                    white-space:nowrap;
                    line-height:1.15;
                  " data-size-pct="${holder.sizePct}">
                    <span style="position:absolute;top:-16px;left:50%;transform:translateX(-50%);font-family:Inter,sans-serif;font-size:9px;font-weight:800;font-style:normal;background:${isActive ? '#2563eb' : '#d97706'};color:#fff;padding:1px 6px;border-radius:4px;pointer-events:none;">${def.tag}</span>
                    ${escapeHtml(disp)}
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Toggle Holders ON/OFF Bar (Add only what you need!) -->
            <div style="padding:10px 12px;border-radius:10px;background:var(--surface-raised);border:1px solid var(--border);">
              <div style="font-size:12px;font-weight:700;color:var(--text-primary);margin-bottom:7px;">Show / Hide Fields on Certificate (click to toggle ON or OFF)</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${HOLDER_DEFS.map(def => {
                  const on = Boolean(holders[def.key]?.enabled);
                  return `<button type="button" class="ds-btn ds-btn-sm ${on ? 'ds-btn-primary' : 'ds-btn-secondary'} cs-toggle-holder" data-hkey="${def.key}" style="min-height:30px;padding:0 10px;font-size:12px;">${on ? '✓ ' : '+ '}${escapeHtml(def.label)}</button>`;
                }).join('')}
              </div>
            </div>

            <!-- Active Image Overlay Controls (when an image is selected) -->
            ${activeOv ? `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;background:rgba(37,99,235,0.08);border:1px solid rgba(37,99,235,0.35);">
                <div style="font-size:12.5px;font-weight:700;color:var(--text-primary);">Selected Image: ${escapeHtml(activeOv.label || 'Overlay')} (${Number(activeOv.widthPct).toFixed(0)}% width)</div>
                <div style="display:flex;align-items:center;gap:8px;flex:1;max-width:300px;">
                  <input id="cs-ov-width" type="range" min="4" max="55" step="1" value="${activeOv.widthPct}" style="flex:1;" />
                  <button type="button" id="cs-ov-del" class="ds-btn ds-btn-danger ds-btn-sm">Remove Image</button>
                </div>
              </div>
            ` : `
              <!-- Active Text Holder Styling Controls -->
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;padding:10px 12px;border-radius:10px;background:var(--surface-raised);border:1px solid var(--border);">
                <div>
                  <label class="ds-caption" style="font-weight:700;display:block;margin-bottom:4px;">Selected Holder</label>
                  <select id="cs-holder-sel" class="ds-select" style="min-height:34px;">
                    ${HOLDER_DEFS.map(d => `<option value="${d.key}" ${activeHolderKey === d.key ? 'selected' : ''}>${escapeHtml(d.label)}${holders[d.key]?.enabled ? ' ✓' : ' (Off)'}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="ds-caption" style="font-weight:700;display:block;margin-bottom:4px;">Font Family</label>
                  <select id="cs-h-font" class="ds-select" style="min-height:34px;">
                    ${FONT_FAMILIES.map(f => `<option value="${escapeHtml(f.value)}" ${activeH.font === f.value ? 'selected' : ''}>${escapeHtml(f.label)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="ds-caption" style="font-weight:700;display:block;margin-bottom:4px;">Text Size (${Number(activeH.sizePct).toFixed(1)}%)</label>
                  <input id="cs-h-size" type="range" min="1.4" max="11" step="0.2" value="${activeH.sizePct}" style="width:100%;" />
                </div>
                <div>
                  <label class="ds-caption" style="font-weight:700;display:block;margin-bottom:4px;">Color &amp; Style</label>
                  <div style="display:flex;align-items:center;gap:5px;">
                    <input id="cs-h-color" type="color" value="${escapeHtml(activeH.color)}" style="width:32px;height:30px;border:none;border-radius:6px;cursor:pointer;" />
                    <button type="button" id="cs-h-bold" class="ds-btn ds-btn-sm ${activeH.bold ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="padding:0 8px;min-height:30px;">B</button>
                    <button type="button" id="cs-h-italic" class="ds-btn ds-btn-sm ${activeH.italic ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="padding:0 8px;min-height:30px;font-style:italic;">I</button>
                    <button type="button" id="cs-h-upper" class="ds-btn ds-btn-sm ${activeH.uppercase ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="padding:0 8px;min-height:30px;">AA</button>
                  </div>
                </div>
              </div>
            `}
          </div>

          <!-- RIGHT: Certificate Info + Recipient Source (NCU Tournament / Academy / Paste) -->
          <div class="ui-card" style="padding:14px;display:flex;flex-direction:column;gap:11px;">
            <div style="font-size:14px;font-weight:800;color:var(--text-primary);">Details &amp; Recipients (${queue.length})</div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div>
                <label class="ds-caption" style="font-weight:700;display:block;margin-bottom:3px;">Default Village / Town</label>
                <input id="cs-def-village" class="ds-input" value="${escapeHtml(defaultVillage)}" placeholder="e.g. Nintavur" style="min-height:34px;" />
              </div>
              <div>
                <label class="ds-caption" style="font-weight:700;display:block;margin-bottom:3px;">Issue Date</label>
                <input id="cs-ach-date" type="date" class="ds-input" value="${escapeHtml(achievementDate)}" style="min-height:34px;" />
              </div>
            </div>
            <div>
              <label class="ds-caption" style="font-weight:700;display:block;margin-bottom:3px;">Achievement / Event Title</label>
              <input id="cs-ach-title" class="ds-input" value="${escapeHtml(achievementTitle)}" placeholder="e.g. Merit Certificate / 1st Place" style="min-height:34px;" />
            </div>

            <!-- 3-Way Source Switcher -->
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;padding:4px;border-radius:8px;background:var(--surface-raised);border:1px solid var(--border);">
              <button type="button" id="cs-mode-tournament" class="ds-btn ds-btn-sm ${sourceMode === 'tournament' ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="font-size:11.5px;min-height:32px;padding:0 6px;">NCU Tournament</button>
              <button type="button" id="cs-mode-students" class="ds-btn ds-btn-sm ${sourceMode === 'students' ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="font-size:11.5px;min-height:32px;padding:0 6px;">Academy</button>
              <button type="button" id="cs-mode-custom" class="ds-btn ds-btn-sm ${sourceMode === 'custom' ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="font-size:11.5px;min-height:32px;padding:0 6px;">Paste / CSV</button>
            </div>

            ${sourceMode === 'tournament' ? `
              <div style="display:flex;flex-direction:column;gap:8px;">
                <select id="cs-tourn-sel" class="ds-select" style="min-height:36px;">
                  <option value="">${tournamentsLoading ? 'Loading NCU Tournaments...' : '— Select an NCU Tournament —'}</option>
                  ${tournamentsList.map(tr => `<option value="${escapeHtml(tr.id)}" ${String(selectedTournamentId) === String(tr.id) ? 'selected' : ''}>${escapeHtml(tr.name)} (${tr.playerCount || 0} players)</option>`).join('')}
                </select>
                ${tournamentData ? `
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                    <select id="cs-tourn-cat" class="ds-select" style="flex:1;min-height:32px;font-size:12px;">
                      <option value="ALL" ${tournamentCatFilter === 'ALL' ? 'selected' : ''}>All Categories</option>
                      ${tournCats.map(c => `<option value="${escapeHtml(c)}" ${tournamentCatFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                    </select>
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;cursor:pointer;">
                      <input type="checkbox" id="cs-tourn-winners" ${tournamentWinnersOnly ? 'checked' : ''} /> Winners Only
                    </label>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <input type="search" id="cs-tourn-search" class="ds-input" value="${escapeHtml(tournamentSearch)}" placeholder="Search player, school..." style="flex:1;min-height:32px;font-size:12px;" />
                    <button type="button" id="cs-tourn-all" class="ds-btn ds-btn-secondary ds-btn-sm" style="min-height:32px;">All</button>
                    <button type="button" id="cs-tourn-none" class="ds-btn ds-btn-secondary ds-btn-sm" style="min-height:32px;">None</button>
                  </div>
                  <div style="max-height:310px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;padding-right:4px;">
                    ${filteredTournPlayers.map(p => {
                      const checked = selectedTournamentPlayerIds.has(String(p.id));
                      return `
                        <label style="display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:8px;border:1px solid ${checked ? 'var(--ds-accent,#2563eb)' : 'var(--border)'};background:${checked ? 'rgba(37,99,235,0.10)' : 'transparent'};cursor:pointer;font-size:12.5px;">
                          <input type="checkbox" class="cs-tp-cb" value="${escapeHtml(p.id)}" ${checked ? 'checked' : ''} />
                          <div style="min-width:0;flex:1;">
                            <div style="font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.name)}</div>
                            <div class="ds-caption" style="font-size:11px;">${escapeHtml([p.category, p.school || 'NCU', p.rank].filter(Boolean).join(' · '))}</div>
                          </div>
                        </label>
                      `;
                    }).join('') || '<div class="ds-caption" style="padding:12px;text-align:center;">No players match this filter.</div>'}
                  </div>
                ` : `<div class="ds-caption" style="padding:12px;text-align:center;border:1px dashed var(--border);border-radius:8px;">Pick a tournament above to load all players with their School, Village, Category, and Prize Rank automatically.</div>`}
              </div>
            ` : sourceMode === 'students' ? `
              <div style="display:flex;gap:6px;align-items:center;">
                <select id="cs-branch-sel" class="ds-select" style="flex:1;min-height:34px;">
                  <option value="ALL" ${branchFilter === 'ALL' ? 'selected' : ''}>All Branches (${allStudents.length})</option>
                  ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${String(branchFilter) === String(b.id) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                </select>
                <button type="button" id="cs-select-all" class="ds-btn ds-btn-secondary ds-btn-sm">All</button>
                <button type="button" id="cs-select-none" class="ds-btn ds-btn-secondary ds-btn-sm">None</button>
              </div>
              <div style="max-height:320px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;padding-right:4px;">
                ${filteredStu.map(s => {
                  const checked = selectedStudentIds.has(String(s.id));
                  return `
                    <label style="display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:8px;border:1px solid ${checked ? 'var(--ds-accent,#2563eb)' : 'var(--border)'};background:${checked ? 'rgba(37,99,235,0.10)' : 'transparent'};cursor:pointer;font-size:12.5px;">
                      <input type="checkbox" class="cs-stu-cb" value="${escapeHtml(s.id)}" ${checked ? 'checked' : ''} />
                      <div style="min-width:0;flex:1;">
                        <div style="font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.name)}</div>
                        <div class="ds-caption" style="font-size:11px;">${escapeHtml(s.branchName || 'Branch')} · ${(s.achievements || []).length} cert(s)</div>
                      </div>
                    </label>
                  `;
                }).join('') || '<div class="ds-caption" style="padding:14px;text-align:center;">No students in this branch.</div>'}
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:8px;">
                <label class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;justify-content:center;">
                  Upload .CSV or .TXT List
                  <input type="file" id="cs-names-file" accept=".txt,.csv" style="display:none;" />
                </label>
                <textarea id="cs-custom-names" class="ds-input" rows="9" style="height:auto;padding:10px;font-size:12.5px;" placeholder="One player per line:&#10;Name, School, Village, Category, Rank&#10;A. Rahman, Al-Ashraq NS, Nintavur, Under 11, 1st Place&#10;M. Luqman, KM/Al-Akeela, Addalaichenai, Under 13">${escapeHtml(customNamesText)}</textarea>
                <div class="ds-caption">Format: <code>Name, School, Village, Category, Rank</code> (or just Name per line).</div>
              </div>
            `}
          </div>
        </div>
      </div>
      <style>
        @media (max-width: 960px) { .cs-studio-grid { grid-template-columns: 1fr !important; } }
      </style>
    `;

    // Sync overlay text sizes relative to rendered image height
    const updateOverlayFontSizes = () => {
      const stageImg = container.querySelector('#cs-stage-img');
      if (!stageImg || !stageImg.clientHeight) return;
      const h = stageImg.clientHeight;
      container.querySelectorAll('.cs-drag-box[data-size-pct]').forEach((box) => {
        const pct = Number(box.dataset.sizePct) || 4;
        box.style.fontSize = `${Math.max(10, Math.round((pct / 100) * h))}px`;
      });
    };
    const stageImg = container.querySelector('#cs-stage-img');
    if (stageImg) {
      if (stageImg.complete) updateOverlayFontSizes();
      else stageImg.onload = updateOverlayFontSizes;
    }

    // Dragging text holders
    const stageEl = container.querySelector('#cs-stage');
    container.querySelectorAll('.cs-drag-box').forEach((box) => {
      box.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const key = box.dataset.dragKey;
        activeOverlayId = '';
        activeHolderKey = key;
        const holder = holders[key];
        const rect = stageEl.getBoundingClientRect();
        box.style.cursor = 'grabbing';
        const onMove = (ev) => {
          holder.xPct = Math.round(Math.max(4, Math.min(96, ((ev.clientX - rect.left) / rect.width) * 100)) * 10) / 10;
          holder.yPct = Math.round(Math.max(4, Math.min(96, ((ev.clientY - rect.top) / rect.height) * 100)) * 10) / 10;
          box.style.left = `${holder.xPct}%`;
          box.style.top = `${holder.yPct}%`;
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          render();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    // Dragging custom image overlays
    container.querySelectorAll('.cs-drag-overlay').forEach((box) => {
      box.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const id = box.dataset.ovId;
        activeOverlayId = id;
        const ov = imageOverlays.find(o => o.id === id);
        if (!ov) return;
        const rect = stageEl.getBoundingClientRect();
        box.style.cursor = 'grabbing';
        const onMove = (ev) => {
          ov.xPct = Math.round(Math.max(4, Math.min(96, ((ev.clientX - rect.left) / rect.width) * 100)) * 10) / 10;
          ov.yPct = Math.round(Math.max(4, Math.min(96, ((ev.clientY - rect.top) / rect.height) * 100)) * 10) / 10;
          box.style.left = `${ov.xPct}%`;
          box.style.top = `${ov.yPct}%`;
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          render();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    // Top bar actions
    container.querySelector('#cs-back-lib')?.addEventListener('click', () => { viewMode = 'library'; render(); });
    container.querySelector('#cs-tpl-name')?.addEventListener('input', (e) => { templateName = e.target.value; });
    container.querySelector('#cs-tpl-cat')?.addEventListener('change', (e) => { templateCategory = e.target.value; });
    container.querySelector('#cs-save-tpl')?.addEventListener('click', saveCurrentTemplate);

    // Upload background template (compressed for D1)
    container.querySelector('#cs-tpl-upload')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (!f) return;
      try {
        templateUrl = await compressImageFileToDataUrl(f, { maxWidth: 1400, targetMaxLen: 260000, keepTransparency: false });
        templateImg = new Image();
        templateImg.onload = () => render();
        templateImg.src = templateUrl;
        showToast('Certificate background loaded! Click "Save Card" to keep it in your library.', 'success');
      } catch (err) {
        showToast(err.message || 'Could not load image.', 'error');
      }
    });

    // Upload custom image overlay (logo / seal / signature)
    container.querySelector('#cs-overlay-upload')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (!f) return;
      try {
        const dataUrl = await compressImageFileToDataUrl(f, { maxWidth: 480, targetMaxLen: 95000, keepTransparency: f.type === 'image/png' });
        const ov = { id: `ov-${Date.now()}`, label: f.name.replace(/\.[^.]+$/, '').slice(0, 24), dataUrl, xPct: 50, yPct: 22, widthPct: 14 };
        imageOverlays.push(ov);
        activeOverlayId = ov.id;
        render();
        showToast('Image added! Drag it anywhere on the certificate and resize below.', 'success');
      } catch (err) {
        showToast(err.message || 'Could not add image.', 'error');
      }
    });

    // Toggle holder chips ON/OFF
    container.querySelectorAll('.cs-toggle-holder').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.hkey;
        if (!holders[k]) return;
        holders[k].enabled = !holders[k].enabled;
        if (holders[k].enabled) { activeOverlayId = ''; activeHolderKey = k; }
        render();
      });
    });

    // Overlay resize/remove
    container.querySelector('#cs-ov-width')?.addEventListener('input', (e) => {
      if (!activeOv) return;
      activeOv.widthPct = Number(e.target.value) || 14;
      const box = container.querySelector(`.cs-drag-overlay[data-ov-id="${activeOv.id}"]`);
      if (box) box.style.width = `${activeOv.widthPct}%`;
    });
    container.querySelector('#cs-ov-width')?.addEventListener('change', () => render());
    container.querySelector('#cs-ov-del')?.addEventListener('click', () => {
      imageOverlays = imageOverlays.filter(o => o.id !== activeOverlayId);
      activeOverlayId = '';
      render();
    });

    // Text holder style controls
    container.querySelector('#cs-holder-sel')?.addEventListener('change', (e) => {
      activeOverlayId = '';
      activeHolderKey = e.target.value;
      if (holders[activeHolderKey]) holders[activeHolderKey].enabled = true;
      render();
    });
    container.querySelector('#cs-h-font')?.addEventListener('change', (e) => { activeH.font = e.target.value; render(); });
    container.querySelector('#cs-h-size')?.addEventListener('input', (e) => {
      activeH.sizePct = Number(e.target.value);
      const box = container.querySelector(`.cs-drag-box[data-drag-key="${activeHolderKey}"]`);
      if (box) box.dataset.sizePct = String(activeH.sizePct);
      updateOverlayFontSizes();
    });
    container.querySelector('#cs-h-size')?.addEventListener('change', () => render());
    container.querySelector('#cs-h-color')?.addEventListener('input', (e) => {
      activeH.color = e.target.value;
      const box = container.querySelector(`.cs-drag-box[data-drag-key="${activeHolderKey}"]`);
      if (box) box.style.setProperty('color', activeH.color, 'important');
    });
    container.querySelector('#cs-h-bold')?.addEventListener('click', () => { activeH.bold = !activeH.bold; render(); });
    container.querySelector('#cs-h-italic')?.addEventListener('click', () => { activeH.italic = !activeH.italic; render(); });
    container.querySelector('#cs-h-upper')?.addEventListener('click', () => { activeH.uppercase = !activeH.uppercase; render(); });

    // Details inputs
    container.querySelector('#cs-def-village')?.addEventListener('input', (e) => { defaultVillage = e.target.value; });
    container.querySelector('#cs-def-village')?.addEventListener('change', () => render());
    container.querySelector('#cs-ach-date')?.addEventListener('change', (e) => { achievementDate = e.target.value; render(); });
    container.querySelector('#cs-ach-title')?.addEventListener('input', (e) => { achievementTitle = e.target.value; });
    container.querySelector('#cs-ach-title')?.addEventListener('change', () => render());

    // Source tabs
    container.querySelector('#cs-mode-tournament')?.addEventListener('click', () => { sourceMode = 'tournament'; previewIndex = 0; ensureTournamentsList(); render(); });
    container.querySelector('#cs-mode-students')?.addEventListener('click', () => { sourceMode = 'students'; previewIndex = 0; render(); });
    container.querySelector('#cs-mode-custom')?.addEventListener('click', () => { sourceMode = 'custom'; previewIndex = 0; render(); });

    // Tournament controls
    container.querySelector('#cs-tourn-sel')?.addEventListener('change', (e) => loadTournamentDetails(e.target.value, false));
    container.querySelector('#cs-tourn-cat')?.addEventListener('change', (e) => { tournamentCatFilter = e.target.value; render(); });
    container.querySelector('#cs-tourn-winners')?.addEventListener('change', (e) => { tournamentWinnersOnly = Boolean(e.target.checked); render(); });
    container.querySelector('#cs-tourn-search')?.addEventListener('input', (e) => {
      tournamentSearch = e.target.value || '';
      const pos = e.target.selectionStart;
      render();
      const inp = container.querySelector('#cs-tourn-search');
      if (inp) { inp.focus(); if (typeof pos === 'number') inp.setSelectionRange(pos, pos); }
    });
    container.querySelector('#cs-tourn-all')?.addEventListener('click', () => {
      filteredTournPlayers.forEach(p => selectedTournamentPlayerIds.add(String(p.id)));
      render();
    });
    container.querySelector('#cs-tourn-none')?.addEventListener('click', () => {
      filteredTournPlayers.forEach(p => selectedTournamentPlayerIds.delete(String(p.id)));
      render();
    });
    container.querySelectorAll('.cs-tp-cb').forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.checked) selectedTournamentPlayerIds.add(cb.value);
        else selectedTournamentPlayerIds.delete(cb.value);
        render();
      });
    });

    // Academy controls
    container.querySelector('#cs-branch-sel')?.addEventListener('change', (e) => { branchFilter = e.target.value; render(); });
    container.querySelector('#cs-select-all')?.addEventListener('click', () => {
      filteredStu.forEach(s => selectedStudentIds.add(String(s.id)));
      render();
    });
    container.querySelector('#cs-select-none')?.addEventListener('click', () => {
      filteredStu.forEach(s => selectedStudentIds.delete(String(s.id)));
      render();
    });
    container.querySelectorAll('.cs-stu-cb').forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.checked) selectedStudentIds.add(cb.value);
        else selectedStudentIds.delete(cb.value);
        render();
      });
    });

    // Custom CSV/Paste controls
    container.querySelector('#cs-custom-names')?.addEventListener('input', (e) => { customNamesText = e.target.value; });
    container.querySelector('#cs-custom-names')?.addEventListener('change', () => render());
    container.querySelector('#cs-names-file')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        customNamesText = String(r.result || '').trim();
        previewIndex = 0;
        render();
        showToast(`Loaded ${getRecipientQueue().length} rows from file!`, 'success');
      };
      r.readAsText(f);
    });

    // Prev / Next preview
    container.querySelector('#cs-prev-rec')?.addEventListener('click', () => { previewIndex = (previewIndex - 1 + queue.length) % queue.length; render(); });
    container.querySelector('#cs-next-rec')?.addEventListener('click', () => { previewIndex = (previewIndex + 1) % queue.length; render(); });

    const buildValuesFor = (rec) => ({
      name: rec.name,
      school: rec.school,
      village: rec.village || defaultVillage,
      schoolVillage: rec.schoolVillage || formatSchoolVillage(rec.school, rec.village || defaultVillage),
      category: rec.category,
      rank: rec.rank,
      title: achievementTitle,
      tournament: rec.tournament || customTournamentName,
      date: achievementDate,
      fideId: rec.fideId
    });

    const triggerDownload = (dataUrl, filename) => {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };

    // Preview PNG (Full High Quality)
    container.querySelector('#cs-download-one')?.addEventListener('click', async () => {
      const base = await loadImg(templateUrl);
      if (!base) return showToast('Template image not loaded yet.', 'error');
      const canvas = await renderCertificateToCanvas(base, { values: currentValues, holders, imageOverlays, maxWidth: 2400 });
      const safeName = String(currentRec.name || 'Certificate').replace(/[^a-z0-9_-]+/gi, '_');
      triggerDownload(canvas.toDataURL('image/png'), `NCU_Certificate_${safeName}.png`);
      showToast(`Downloaded high-quality certificate (${canvas.width}×${canvas.height}px) for ${currentRec.name}!`, 'success');
    });

    // Batch Download All (Full High Quality)
    container.querySelector('#cs-download-all')?.addEventListener('click', async () => {
      if (!queue.length) return;
      const base = await loadImg(templateUrl);
      if (!base) return showToast('Template image not loaded yet.', 'error');
      showToast(`Generating ${queue.length} high-quality certificates...`, 'info');
      for (let i = 0; i < queue.length; i++) {
        const rec = queue[i];
        const canvas = await renderCertificateToCanvas(base, { values: buildValuesFor(rec), holders, imageOverlays, maxWidth: 2400 });
        const safeName = String(rec.name || `Player_${i + 1}`).replace(/[^a-z0-9_-]+/gi, '_');
        triggerDownload(canvas.toDataURL('image/png'), `NCU_Certificate_${safeName}.png`);
        await new Promise(res => setTimeout(res, 180));
      }
      showToast(`Generated & downloaded all ${queue.length} high-quality certificates!`, 'success');
    });

    // Award to Linked Student Profiles in D1 (Permanent High-Quality NCU Achievement Vault)
    container.querySelector('#cs-award-students')?.addEventListener('click', async () => {
      const stuQueue = queue.filter(q => q.student);
      if (!stuQueue.length) return showToast('Select at least one linked NCU Student first.', 'warning');
      if (!confirm(`Award "${templateName}" high-quality permanent certificate to ${stuQueue.length} student profile(s) in NCU Achievement?`)) return;
      const base = await loadImg(templateUrl);
      if (!base) return;
      const issuedBy = store.currentUser?.name || 'Nintavur Chess Union Admin';
      const nowIso = new Date().toISOString();
      let awarded = 0;
      let lastW = 0;
      let lastH = 0;
      for (const rec of stuQueue) {
        const canvas = await renderCertificateToCanvas(base, { values: buildValuesFor(rec), holders, imageOverlays, maxWidth: 2000 });
        lastW = canvas.width;
        lastH = canvas.height;
        const certDataUrl = canvas.toDataURL('image/jpeg', 0.94);
        const existingStu = (store.customers || []).find(c => String(c.id) === String(rec.student.id));
        if (!existingStu) continue;
        const prevAch = Array.isArray(existingStu.achievements) ? existingStu.achievements : [];
        const newAch = {
          id: `ach-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: rec.rank || achievementTitle || templateName,
          eventName: templateName || achievementTitle || 'Nintavur Chess Union',
          date: achievementDate || nowIso.slice(0, 10),
          issuedBy,
          permanent: true,
          qualityWidth: canvas.width,
          qualityHeight: canvas.height,
          certificateDataUrl: certDataUrl,
          issuedAt: nowIso
        };
        if (typeof store.saveStudent === 'function') {
          store.saveStudent({ ...existingStu, achievements: [newAch, ...prevAch] });
          awarded++;
        }
      }
      showToast(`Awarded ${awarded} permanent high-quality certificate(s) (${lastW}×${lastH}px) to NCU Achievement!`, 'success');
      render();
    });
  };

  const render = () => {
    if (viewMode === 'library') renderLibrary();
    else renderEditor();
  };

  render();
}
