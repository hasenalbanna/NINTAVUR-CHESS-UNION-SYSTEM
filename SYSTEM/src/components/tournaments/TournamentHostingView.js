import './tournament-hosting.css';
import { adminApi } from './tournamentApi.js';
import { esc, statusPill, tournamentMeta, boardsHtml, standingsHtml, arbitersStripHtml, downloadText, fedFlagHtml } from './tournamentParts.js';
import {
  generateSwissRound,
  generateCategorySwissRound,
  generateRoundRobinRound,
  roundRobinTotalRounds,
  computeStandings,
  computeAwardWinners,
  computePrizeAssignments,
  deriveAgeCategory,
  deriveCategoryFromRanges,
  normalizeCategoryRanges,
  formatCategoryRangeLabel,
  getConfiguredCategories,
  buildAwardsForCategories,
  UNDER_AGE_OPTIONS,
  DEFAULT_CATEGORY_RANGES,
  OFFICIAL_ROLE_GROUPS,
  ARBITER_TITLE_LEVELS,
  getOfficialGroupForRole,
  isArbiterRole,
  findDuplicateCandidates,
  findIntraTournamentDuplicates,
  canMergeTournamentPlayers,
  checkCategoryAttention,
  auditTournamentHealth,
  getForfeitAbsentIds,
  tournamentToTRF,
  DEFAULT_AGE_CATEGORIES,
  DEFAULT_AWARDS,
  AWARD_COLORS,
  AWARD_TYPES,
  getAwardColorSpec,
  normalizeGender,
  isFemalePlayer
} from '../../utils/tournamentEngine.js';
import {
  inspectTournamentPlayersFile,
  applyExcelMapping,
  exportPlayersForEditExcel,
  downloadTournamentPlayerTemplate,
  EXCEL_FIELD_OPTIONS
} from '../../utils/tournamentExcelImport.js';
import { exportStandingsPdf, exportRoundPairingsPdf, exportArbiterMarkingSheetPdf, exportPlayersRosterPdf, exportPrizeSheetPdf, exportResultSlipsPdf } from '../../utils/tournamentPdfExport.js';
import { exportRankingListExcel, exportRoundPairingsExcel, exportFullTournamentExcel } from '../../utils/tournamentExcelExport.js';
import { parseMultipleChessResultsFiles } from '../../utils/tournamentChessResultsImport.js';
import { playerProfileModalHtml } from './TournamentPlayerProfileModal.js';

/**
 * Full-featured NCU Tournament Hosting Console.
 *   renderTournamentHostingView(container, { getStudents, isAdmin, onRatingUpdated })
 */
export function renderTournamentHostingView(container, options = {}) {
  // Prevent stacked listeners when re-entering NCU Tournaments (fixes duplicate PDF downloads!)
  if (container.__tnAbort) {
    try { container.__tnAbort.abort(); } catch {}
  }
  const ac = new AbortController();
  container.__tnAbort = ac;
  const sig = { signal: ac.signal };

  const getStudents = options.getStudents || (() => []);
  const canAdjustRatings = Boolean(options.isAdmin);
  const currentUserObj = options.currentUser || null;
  const TOURNAMENT_SUPER_ADMIN_EMAIL = 'hasenalbanna123@gmail.com';
  const defaultIsSuperAdmin = options.isSuperAdmin !== undefined
    ? Boolean(options.isSuperAdmin)
    : Boolean(currentUserObj?.role === 'admin' && String(currentUserObj?.email || '').toLowerCase().trim() === TOURNAMENT_SUPER_ADMIN_EMAIL);
  const defaultCanCreate = options.canCreate !== undefined ? Boolean(options.canCreate) : true;
  const onRatingUpdated = typeof options.onRatingUpdated === 'function' ? options.onRatingUpdated : null;

  const S = {
    isSuperAdmin: defaultIsSuperAdmin,
    canCreate: defaultCanCreate,
    screen: 'list',
    homeTab: 'events',
    list: [],
    ratingsList: [],
    ratingQuery: '',
    data: null,
    tab: 'players',
    round: 1,
    standingsRound: 0,
    catFilter: 'ALL',
    genderFilter: 'ALL',
    awardsFilter: 'ALL',
    roundCatFilter: 'ALL',
    playerSearch: '',
    letterFilter: 'ALL',
    playerSort: 'sno',
    standingsSort: 'rank',
    prizeEditTab: 'ALL',
    showPrizeEditor: false,
    showPrintModal: false,
    showAddPlayers: false,
    healthExpanded: false,
    settingsSubTab: 'details',
    arbPickerOpen: false,
    arbRoleFilter: 'ALL',
    arbSearch: '',
    selectedOfficialRole: 'Chief Arbiter (CA)',
    expandedAwardIds: [],
    draftOnePrize: true,
    editingPlayerId: null,
    viewingPlayerId: null,
    mergePlayerId: null,
    mergeSearch: '',
    mergeSelectedMid: null,
    mergeChoices: {},
    deleteTarget: null,
    deleteAgree: false,
    cloudBackups: [],
    cloudBackupsLoading: false,
    auditLogs: [],
    auditLoading: false,
    excelInspection: null,
    excelDateOrder: 'DMY',
    excelPreview: null,
    crImport: null, // parsed Chess-Results / TRF16 import preview
    draftCats: [...DEFAULT_AGE_CATEGORIES],
    draftCategoryRanges: DEFAULT_CATEGORY_RANGES.map(r => ({ ...r })),
    draftArbiters: [],
    draftAwards: [],
    draftCoverUrl: '',
    draftManagers: [],
    mgrSearch: '',
    mgrRoleFilter: 'ALL',
    draft: [],
    notice: null,
    busy: false,
    loading: true,
    ratingsLoading: false,
    editing: false,
    newMode: 'open',
    newCats: [...DEFAULT_AGE_CATEGORIES]
  };

  const say = (text, kind = 'error') => { S.notice = text ? { text, kind } : null; };
  const publicLink = id => `${location.origin}${location.pathname}#/live?t=${id}`;

  const getTourYear = (t) => {
    const m = String(t?.startDate || '').match(/(\d{4})/);
    return m ? Number(m[1]) : new Date().getFullYear();
  };

  const getTourCategories = (t) => getConfiguredCategories(t, S.data?.players || []);

  const getCategoryRangeMeta = (t, catName) => {
    const ranges = normalizeCategoryRanges(t?.categoryRanges || []);
    return ranges.find(r => r.name.toLowerCase() === String(catName || '').trim().toLowerCase()) || null;
  };

  const getTourAwards = (t) => (Array.isArray(t?.awards) && t.awards.length ? t.awards : DEFAULT_AWARDS);

  function syncDraftMetaFromData() {
    const t = S.data?.tournament;
    if (!t) return;
    S.draftCats = Array.isArray(t.categories) && t.categories.length ? [...t.categories] : [...DEFAULT_AGE_CATEGORIES];
    const existingRanges = normalizeCategoryRanges(t.categoryRanges || []);
    if (existingRanges.length) {
      S.draftCategoryRanges = existingRanges.map(r => ({ ...r }));
    } else if (Array.isArray(t.categories) && t.categories.length) {
      S.draftCategoryRanges = t.categories.map(c => ({ name: c, fromYear: '', toYear: '', from: '', to: '' }));
    } else {
      S.draftCategoryRanges = DEFAULT_CATEGORY_RANGES.map(r => ({ ...r }));
    }
    S.draftArbiters = Array.isArray(t.arbiters) ? t.arbiters.map(a => ({ ...a })) : [];
    S.draftAwards = Array.isArray(t.awards) && t.awards.length ? t.awards.map(a => ({ ...a })) : DEFAULT_AWARDS.map(a => ({ ...a }));
    S.draftOnePrize = t.onePrizePerPlayer !== undefined ? Boolean(t.onePrizePerPlayer) : true;
    S.draftCoverUrl = String(t.coverUrl || '');
    S.draftManagers = Array.isArray(t.managers) ? t.managers.map(m => ({ ...m })) : [];
  }

  function defaultTournamentBannerSvg(t) {
    const isFin = t?.status === 'finished';
    const bgA = isFin ? '#1b160c' : '#0f172a';
    const bgB = isFin ? '#3a2c10' : '#1e293b';
    const accent = isFin ? '#e6c25b' : '#60a5fa';
    const label = String(t?.tournamentMode === 'category' ? 'AGE CATEGORY' : 'OPEN SWISS').replace(/[^A-Z0-9 ]/gi, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 310"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgA}"/><stop offset="100%" stop-color="${bgB}"/></linearGradient></defs><rect width="640" height="310" fill="url(#g)"/><g opacity="0.09" fill="${accent}">${Array.from({ length: 8 }, (_, r) => Array.from({ length: 10 }, (_, c) => (r + c) % 2 === 0 ? `<rect x="${c * 64}" y="${r * 40}" width="64" height="40"/>` : '').join('')).join('')}</g><circle cx="525" cy="155" r="95" fill="${accent}" opacity="0.12"/><text x="525" y="182" text-anchor="middle" font-size="112" fill="${accent}" opacity="0.88" font-family="serif">♞</text><text x="34" y="252" font-size="14" font-weight="700" letter-spacing="3" fill="${accent}" font-family="system-ui,sans-serif">${label}</text><text x="34" y="280" font-size="22" font-weight="800" fill="#ffffff" opacity="0.92" font-family="system-ui,sans-serif">NINTAVUR CHESS UNION</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function formatCreatedAtLabel(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
    try {
      return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return String(iso).slice(0, 16).replace('T', ' ');
    }
  }

  async function compressCoverFile(file) {
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error('Could not read image file.'));
      fr.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Invalid image file.'));
      im.src = dataUrl;
    });
    const maxW = 960;
    const scale = img.naturalWidth > maxW ? (maxW / img.naturalWidth) : 1;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    let out = c.toDataURL('image/jpeg', 0.78);
    if (out.length > 240000) out = c.toDataURL('image/jpeg', 0.6);
    if (out.length > 255000) throw new Error('Cover image is still too large. Please pick a smaller image.');
    return out;
  }

  async function run(fn) {
    S.busy = true; say(null); draw();
    try { await fn(); } catch (e) { say(e.message || 'Something went wrong.'); }
    S.busy = false; draw();
  }

  async function loadList() {
    const cached = adminApi.readListCache?.();
    if (cached?.tournaments) {
      S.list = cached.tournaments;
      if (typeof cached.isSuperAdmin === 'boolean') S.isSuperAdmin = cached.isSuperAdmin;
      if (typeof cached.canCreate === 'boolean') S.canCreate = cached.canCreate;
      S.loading = false;
      draw();
    } else {
      S.loading = true;
      draw();
    }
    try {
      const res = await adminApi.list();
      S.list = res.tournaments || [];
      if (typeof res.isSuperAdmin === 'boolean') S.isSuperAdmin = res.isSuperAdmin;
      if (typeof res.canCreate === 'boolean') S.canCreate = res.canCreate;
    } catch (e) { if (!cached?.tournaments) say(e.message); }
    S.loading = false; draw();
  }

  async function loadRatings() {
    S.ratingsLoading = true; draw();
    try {
      const res = await adminApi.ratings();
      S.ratingsList = Array.isArray(res?.ratings) ? res.ratings : [];
    } catch (e) { say(e.message); }
    S.ratingsLoading = false; draw();
  }

  async function applyRatingChange(payload) {
    await run(async () => {
      const res = await adminApi.adjustRating(payload);
      const sign = res.delta >= 0 ? `+${res.delta}` : String(res.delta);
      say(`Updated ${res.name}'s NCU rating: ${res.previousRating} → ${res.rating} (${sign}).`, 'ok');
      if (onRatingUpdated) onRatingUpdated(res);
      if (S.screen === 'detail' && S.data?.tournament?.id) {
        S.data = await adminApi.get(S.data.tournament.id);
        S.draft = S.data.players.map(p => ({ ...p }));
      }
      if (S.homeTab === 'ratings') {
        const resList = await adminApi.ratings();
        S.ratingsList = Array.isArray(resList?.ratings) ? resList.ratings : S.ratingsList;
      }
    });
  }

  const TN_UI_KEY = 'ncu__tn_ui_state';
  const saveUiState = () => {
    try {
      if (S.screen === 'detail' && S.data?.tournament?.id) {
        sessionStorage.setItem(TN_UI_KEY, JSON.stringify({
          id: S.data.tournament.id,
          tab: S.tab,
          round: S.round,
          standingsRound: S.standingsRound,
          settingsSubTab: S.settingsSubTab
        }));
      } else {
        sessionStorage.removeItem(TN_UI_KEY);
      }
    } catch {}
  };
  const readUiState = () => {
    try {
      const raw = sessionStorage.getItem(TN_UI_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && parsed.id ? parsed : null;
    } catch { return null; }
  };
  const clearUiState = () => { try { sessionStorage.removeItem(TN_UI_KEY); } catch {} };

  async function open(id, restore = null) {
    await run(async () => {
      S.data = await adminApi.get(id);
      S.screen = 'detail';
      S.draft = S.data.players.map(p => ({ ...p }));
      const maxR = Math.max(1, Number(S.data.tournament.currentRound) || 0);
      S.round = restore?.round ? Math.min(maxR, Math.max(1, Number(restore.round) || 1)) : maxR;
      S.standingsRound = restore?.standingsRound ? Math.min(Number(S.data.tournament.currentRound) || 0, Math.max(0, Number(restore.standingsRound) || 0)) : 0;
      const validTabs = ['players', 'rounds', 'standings', 'awards', 'settings', 'arbiters', 'finish', 'details'];
      S.tab = restore?.tab && validTabs.includes(restore.tab)
        ? restore.tab
        : (S.data.tournament.currentRound > 0 ? 'rounds' : 'players');
      if (restore?.settingsSubTab && ['details', 'arbiters', 'publish', 'audit'].includes(restore.settingsSubTab)) {
        S.settingsSubTab = restore.settingsSubTab;
      }
      S.catFilter = 'ALL';
      S.awardsFilter = 'ALL';
      S.roundCatFilter = 'ALL';
      S.excelPreview = null;
      S.editingPlayerId = null;
      S.mergePlayerId = null;
      S.showAddPlayers = false;
      syncDraftMetaFromData();
      saveUiState();
      if (S.tab === 'settings' && S.settingsSubTab === 'audit') {
        try { S.auditLogs = (await adminApi.auditLogs(id)).logs || []; } catch {}
      }
    });
  }

  const setData = d => {
    S.data = d;
    S.draft = d.players.map(p => ({ ...p }));
    syncDraftMetaFromData();
  };

  const playerSearchBarHtml = (list, { sortOptions = null, sortVal = '', sortId = '' } = {}) => {
    const letters = [...new Set((list || [])
      .map(p => String(p?.name || '').trim().charAt(0).toUpperCase())
      .filter(ch => /^[A-Z0-9]$/.test(ch))
    )].sort();
    return `
      <div style="display:flex;flex-direction:column;gap:6px;margin:8px 0 10px;">
        <div class="tn-row" style="gap:6px;align-items:center;flex-wrap:wrap;">
          <input type="search" id="tn-player-search" class="tn-input" style="flex:1;min-width:190px;max-width:340px;min-height:34px;" value="${esc(S.playerSearch)}" placeholder="Search player by name, #, school, FIDE ID..." />
          ${sortOptions ? `
            <select id="${esc(sortId)}" class="tn-input" style="width:auto;min-height:34px;">
              ${sortOptions.map(([v, l]) => `<option value="${esc(v)}" ${sortVal === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}
            </select>
          ` : ''}
          ${(S.playerSearch || S.letterFilter !== 'ALL') ? `<button type="button" class="tn-btn sm" data-action="clear-player-search">Clear</button>` : ''}
        </div>
        ${letters.length > 1 ? `
          <div class="tn-filter-bar" role="group" aria-label="Filter by first letter" style="margin:0;gap:3px;">
            <button type="button" class="tn-filter-chip ${S.letterFilter === 'ALL' ? 'is-active' : ''}" data-action="letter-filter" data-letter="ALL" style="padding:2px 8px;min-height:26px;font-size:0.74rem;">All</button>
            ${letters.map(ch => `<button type="button" class="tn-filter-chip ${S.letterFilter === ch ? 'is-active' : ''}" data-action="letter-filter" data-letter="${ch}" style="padding:2px 7px;min-height:26px;font-size:0.74rem;min-width:26px;">${ch}</button>`).join('')}
          </div>
        ` : ''}
      </div>
    `;
  };

  function notice() {
    return S.notice ? `<div class="tn-notice ${S.notice.kind}" role="status">${esc(S.notice.text)}</div>` : '';
  }

  function mergedRatingsList() {
    const map = new Map();
    for (const r of (S.ratingsList || [])) {
      if (!r?.studentId) continue;
      map.set(String(r.studentId), { ...r });
    }
    for (const m of (getStudents() || [])) {
      const id = String(m?.id || '');
      if (!id) continue;
      const prev = map.get(id);
      if (prev) {
        if (!prev.studentNo && m.studentNo) prev.studentNo = m.studentNo;
        if (!prev.branchName && m.branchName) prev.branchName = m.branchName;
        if (!prev.memberType && m.memberType) prev.memberType = m.memberType;
      } else {
        map.set(id, {
          studentId: id,
          name: m.name || 'Member',
          memberType: m.memberType || 'Member',
          studentNo: m.studentNo || m.memberType || '',
          branchName: m.branchName || 'NCU',
          rating: Number(m.rating) || 1200,
          games: 0,
          updatedAt: ''
        });
      }
    }
    return [...map.values()].sort((a, b) => (Number(b.rating) - Number(a.rating)) || String(a.name || '').localeCompare(String(b.name || '')));
  }

  function ratingsView() {
    const q = String(S.ratingQuery || '').trim().toLowerCase();
    const list = mergedRatingsList().filter(r =>
      !q || [r.name, r.studentNo, r.branchName, r.memberType].some(v => String(v || '').toLowerCase().includes(q))
    );
    return `
      <div class="tn-card">
        <div class="tn-head" style="margin-bottom:14px;">
          <div>
            <h3 style="margin:0;">NCU Player Ratings (${list.length})</h3>
            <p class="tn-meta" style="margin:4px 0 0;">Everyone in the system (Students, Coaches, CEO &amp; Staff).${canAdjustRatings ? ' Admin can manually increase or set any player’s rating without affecting any other profile details.' : ' Only Admin can manually adjust player ratings.'}</p>
          </div>
          <div class="tn-row">
            <input type="search" class="tn-input" id="tn-rating-search" value="${esc(S.ratingQuery)}" placeholder="Search player, coach, CEO, branch..." style="width:240px;" />
            <button type="button" class="tn-btn" data-action="refresh-ratings" ${S.ratingsLoading || S.busy ? 'disabled' : ''}>Refresh</button>
          </div>
        </div>
        ${S.ratingsLoading && list.length === 0 ? '<div class="tn-empty">Loading player ratings...</div>' : list.length === 0 ? '<div class="tn-empty">No matching players found.</div>' : `
          <div class="tn-tablewrap">
            <table class="tn-table">
              <thead>
                <tr>
                  <th class="num">#</th>
                  <th>Player</th>
                  <th>Role / Branch</th>
                  <th class="num">Games</th>
                  <th class="num">NCU Rating</th>
                  ${canAdjustRatings ? '<th>Manual Rating Adjustment (Admin)</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${list.map((r, i) => `
                  <tr data-rating-row="${esc(r.studentId)}">
                    <td class="num">${i + 1}</td>
                    <td><strong>${esc(r.name)}</strong></td>
                    <td><span class="tn-rt">${esc(r.memberType || 'Member')}${r.studentNo && r.studentNo !== r.memberType ? ` · ${esc(r.studentNo)}` : ''}${r.branchName ? ` · ${esc(r.branchName)}` : ''}</span></td>
                    <td class="num">${Number(r.games) || 0}</td>
                    <td class="num"><strong>${Number(r.rating) || 1200}</strong></td>
                    ${canAdjustRatings ? `
                      <td>
                        <div class="tn-row" style="gap:5px;flex-wrap:nowrap;">
                          <button type="button" class="tn-btn sm" data-action="boost-rating" data-sid="${esc(r.studentId)}" data-name="${esc(r.name)}" data-delta="10" ${S.busy ? 'disabled' : ''}>+10</button>
                          <button type="button" class="tn-btn sm" data-action="boost-rating" data-sid="${esc(r.studentId)}" data-name="${esc(r.name)}" data-delta="25" ${S.busy ? 'disabled' : ''}>+25</button>
                          <button type="button" class="tn-btn sm" data-action="boost-rating" data-sid="${esc(r.studentId)}" data-name="${esc(r.name)}" data-delta="50" ${S.busy ? 'disabled' : ''}>+50</button>
                          <input type="number" min="100" max="3500" class="tn-input tn-rating-custom-inp" data-sid="${esc(r.studentId)}" value="${Number(r.rating) || 1200}" style="width:78px;min-height:30px;padding:0 7px;font-size:12.5px;" />
                          <button type="button" class="tn-btn primary sm" data-action="set-rating" data-sid="${esc(r.studentId)}" data-name="${esc(r.name)}" ${S.busy ? 'disabled' : ''}>Set</button>
                        </div>
                      </td>
                    ` : ''}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  async function loadCloudBackups() {
    S.cloudBackupsLoading = true; draw();
    try {
      const res = await adminApi.cloudBackups();
      S.cloudBackups = res.backups || [];
    } catch (e) { say(e.message || 'Could not load cloud backups.'); }
    S.cloudBackupsLoading = false; draw();
  }

  function cloudBackupsView() {
    if (S.cloudBackupsLoading && S.cloudBackups.length === 0) return '<div class="tn-empty">Loading cloud backups...</div>';
    if (!S.cloudBackups.length) return '<div class="tn-empty">No cloud backups yet. Whenever a tournament is deleted with <strong>Backup &amp; Delete</strong>, a full cloud snapshot is saved here automatically.</div>';
    return `<div class="tn-card">
      <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
        <div>
          <h3 style="margin:0;">Cloud Backups (${S.cloudBackups.length})</h3>
          <p class="tn-meta" style="margin:2px 0 0;">Automatic D1 snapshots saved before deleting a tournament. Restore anytime with all rounds, players &amp; results intact.</p>
        </div>
        <button type="button" class="tn-btn sm" data-action="refresh-cloud-backups">Refresh</button>
      </div>
      <div class="tn-tablewrap"><table class="tn-table">
        <thead><tr><th>Tournament</th><th>Status</th><th class="num">Players</th><th class="num">Games</th><th>Backed Up</th><th>Actions</th></tr></thead>
        <tbody>${S.cloudBackups.map(b => `<tr>
          <td><strong>${esc(b.name)}</strong><div class="tn-rt">${esc(b.city || '')}${b.startDate ? ` · ${esc(b.startDate)}` : ''}</div></td>
          <td>${statusPill(b)}</td>
          <td class="num">${b.playerCount}</td>
          <td class="num">${b.gameCount}</td>
          <td><span class="tn-rt">${b.backedUpAt ? esc(new Date(b.backedUpAt).toLocaleString()) : '—'}</span></td>
          <td><div class="tn-row" style="gap:5px;flex-wrap:nowrap;">
            <button type="button" class="tn-btn primary sm" data-action="restore-cloud-backup" data-snap="${esc(b.snapshotId)}" data-name="${esc(b.name)}" ${S.busy ? 'disabled' : ''}>Restore</button>
            <button type="button" class="tn-btn sm" data-action="download-cloud-backup" data-snap="${esc(b.snapshotId)}" data-name="${esc(b.name)}" ${S.busy ? 'disabled' : ''}>Download JSON</button>
          </div></td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  }

  const cardIcon = (name) => {
    const paths = {
      cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
      pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
      clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
      users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      crown: '<path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>',
      key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
      scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
      lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
    };
    return `<span class="tn-tcard-ico" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.crown}</svg></span>`;
  };

  function listView() {
    const cards = S.list.map(t => {
      const isFin = t.status === 'finished';
      const coverSrc = t.coverUrl || defaultTournamentBannerSvg(t);
      const creatorName = t.createdByName || t.createdByEmail || t.createdBy || 'NCU Admin';
      const creatorSub = t.createdByEmail && t.createdByEmail !== creatorName ? ` (${t.createdByEmail})` : '';
      const createdLbl = formatCreatedAtLabel(t.createdAt || t.updatedAt);
      const mgrCount = Array.isArray(t.managers) ? t.managers.length : 0;
      const canDel = Boolean(S.isSuperAdmin);
      return `
      <article class="tn-tcard ${isFin ? 'is-finished' : ''}" data-action="open" data-id="${esc(t.id)}">
        <div class="tn-tcard-cover">
          <img src="${esc(coverSrc)}" alt="${esc(t.name)}" loading="lazy" />
          <div class="tn-tcard-badges">
            ${statusPill(t)}
            <span class="tn-tcard-pub">${t.publishedAt ? 'Published' : 'Private'}</span>
          </div>
        </div>
        <div class="tn-tcard-body">
          <h3 class="tn-tcard-title">${esc(t.name)}</h3>
          <div class="tn-tcard-specs">
            <span class="tn-tcard-spec" title="Start date & time">${cardIcon('cal')}<span>${esc(t.startDate || 'Date TBA')}${t.startTime ? ` · ${esc(t.startTime)}` : ''}</span></span>
            <span class="tn-tcard-spec" title="Venue / City">${cardIcon('pin')}<span>${esc([t.venue, t.city].filter(Boolean).join(', ') || 'NCU')}</span></span>
            <span class="tn-tcard-spec" title="Time control">${cardIcon('clock')}<span>${esc(t.timeControl || 'Standard')}</span></span>
            <span class="tn-tcard-spec" title="Format & Players">${cardIcon('users')}<span>${Number(t.playerCount) || 0} players · R${t.currentRound}/${t.roundsTotal}</span></span>
            <span class="tn-tcard-spec" title="Tournament mode">${cardIcon('crown')}<span>${t.tournamentMode === 'category' ? 'Age Categories' : 'Open'} · ${t.pairingFormat === 'round_robin' ? 'Round Robin' : 'Swiss'}</span></span>
            ${mgrCount > 0 ? `<span class="tn-tcard-spec" title="Assigned managers">${cardIcon('key')}<span>${mgrCount} manager${mgrCount > 1 ? 's' : ''}</span></span>` : `<span class="tn-tcard-spec">${cardIcon('scale')}<span>${esc(t.arbiter || 'NCU Event')}</span></span>`}
          </div>
          <div class="tn-tcard-creator">
            <div>Created by: <strong>${esc(creatorName)}</strong>${esc(creatorSub)}</div>
            <div>Created on: <strong>${esc(createdLbl)}</strong></div>
          </div>
          <div class="tn-tcard-foot">
            <span class="tn-btn primary sm" style="pointer-events:none;">${isFin ? 'View / Manage' : 'Manage'} →</span>
            ${canDel
              ? `<button type="button" class="tn-btn danger sm" data-action="open-delete" data-id="${esc(t.id)}" data-name="${esc(t.name)}" data-status="${esc(t.status)}" data-players="${Number(t.playerCount) || 0}" title="Backup & Delete tournament (Super Admin only)">Delete</button>`
              : `<span class="tn-meta" style="display:inline-flex;align-items:center;gap:4px;font-size:0.72rem;" title="Only Super Admin (hasenalbanna123@gmail.com) can delete">${cardIcon('lock')}<span>Locked</span></span>`
            }
          </div>
        </div>
      </article>`;
    }).join('');
    return `
      <div class="tn-head">
        <div>
          <h1 class="tn-title">NCU Tournaments</h1>
          <p class="tn-sub">Host Open or Age-Category tournaments with Swiss pairings, arbiters, medals, A4 PDFs, Excel import, duplicate merging &amp; automatic backups.</p>
        </div>
        <div class="tn-row">
          <a class="tn-btn" href="#/live">Public Live Page</a>
          ${S.canCreate ? `
            <button type="button" class="tn-btn" data-action="export-archive" ${S.busy ? 'disabled' : ''} title="Download ALL tournaments in 1 JSON archive">Archive Backup (.json)</button>
            <label class="tn-btn" style="cursor:pointer;" title="Import 1 Cross-Table/TRF16 file OR select multiple Round Excel files at once from Chess-Results.com">
              Import Chess-Results (.xlsx / .trf)
              <input type="file" multiple accept=".xlsx,.xls,.csv,.trf,.txt" id="tn-cr-import-file" style="display:none;" />
            </label>
            <label class="tn-btn" style="cursor:pointer;">
              Upload Backup (.json)
              <input type="file" accept=".json,application/json" id="tn-restore-list-file" style="display:none;" />
            </label>
            <button class="tn-btn primary" data-action="new">New tournament</button>
          ` : `<span class="tn-pill">Manager Access (No Delete)</span>`}
        </div>
      </div>
      <div class="tn-steps" role="tablist">
        <button type="button" data-action="home-tab" data-tab="events" aria-current="${S.homeTab === 'events'}">Tournaments (${S.list.length})</button>
        ${S.canCreate ? `<button type="button" data-action="home-tab" data-tab="ratings" aria-current="${S.homeTab === 'ratings'}">NCU Player Ratings (${mergedRatingsList().length})</button>` : ''}
        ${S.canCreate ? `<button type="button" data-action="home-tab" data-tab="backups" aria-current="${S.homeTab === 'backups'}">Cloud Backups (${S.cloudBackups.length})</button>` : ''}
      </div>
      ${notice()}
      ${S.homeTab === 'ratings' && S.canCreate ? ratingsView() : S.homeTab === 'backups' && S.canCreate ? cloudBackupsView() : `
        ${S.editing && S.canCreate ? detailsForm(null) : ''}
        ${S.loading ? '<div class="tn-empty">Loading...</div>'
          : cards ? `<div class="tn-list">${cards}</div>`
          : `<div class="tn-empty">${S.canCreate ? 'No tournaments yet. Choose New tournament or Upload Backup (.json).' : 'No tournaments are assigned to you as manager yet.'}</div>`}
      `}
      ${deleteModalHtml()}${crImportModalHtml()}`;
  }

  function crImportModalHtml() {
    if (!S.crImport) return '';
    const imp = S.crImport;
    const t = imp.tournament || {};
    const linkedCount = (imp.players || []).filter(p => p.selectedMemberId).length;
    const matchedPlayers = (imp.players || []).filter(p => (p.candidateMatches || []).length > 0);
    return `
      <div class="tn-modal-backdrop" data-action="close-cr-import-bg">
        <div class="tn-modal" style="max-width:780px;max-height:88vh;overflow-y:auto;" role="dialog" aria-modal="true" aria-label="Import Chess-Results Tournament">
          <div class="tn-row" style="justify-content:space-between;align-items:center;">
            <div>
              <h3 style="margin:0;">Import Chess-Results / Swiss-Manager Tournament</h3>
              <p class="tn-meta" style="margin:2px 0 0;">Detected: <strong>${esc(imp.format)}</strong> · <b>${imp.players.length}</b> players · <b>${t.currentRound || 0}</b> rounds · <b>${imp.games.length}</b> games</p>
            </div>
            <button type="button" class="tn-btn sm" data-action="close-cr-import">Cancel</button>
          </div>
          <div class="tn-grid">
            <label class="tn-field">Tournament Name<input class="tn-input" id="tn-cr-name" value="${esc(t.name || '')}" /></label>
            <label class="tn-field">City / Venue<input class="tn-input" id="tn-cr-city" value="${esc(t.city || '')}" /></label>
            <label class="tn-field">Start Date<input class="tn-input" type="date" id="tn-cr-date" value="${esc(t.startDate || '')}" /></label>
            <label class="tn-field">Chief Arbiter<input class="tn-input" id="tn-cr-arbiter" value="${esc(t.arbiter || '')}" /></label>
            <label class="tn-field">Time Control<input class="tn-input" id="tn-cr-tc" value="${esc(t.timeControl || '')}" placeholder="15 min + 5 sec" /></label>
            <label class="tn-field">Import Status
              <select class="tn-input" id="tn-cr-status">
                <option value="finished" ${t.status === 'finished' ? 'selected' : ''}>Finished (Calculate &amp; Save NCU Ratings)</option>
                <option value="live" ${t.status === 'live' ? 'selected' : ''}>Live (Continue Entering Results)</option>
                <option value="draft" ${t.status === 'draft' ? 'selected' : ''}>Draft (Roster Only / Pair Round 1)</option>
              </select>
            </label>
          </div>
          <label class="tn-check" style="font-size:0.84rem;font-weight:700;">
            <input type="checkbox" id="tn-cr-calc-ratings" ${imp.games.length > 0 ? 'checked' : ''} />
            Match returning NCU ratings (by ID / FIDE / Name) &amp; calculate new ratings automatically on import
          </label>
          ${matchedPlayers.length > 0 ? `
            <div style="border:1px solid var(--border);border-radius:10px;padding:10px;background:var(--surface-raised);">
              <div style="font-size:0.82rem;font-weight:700;margin-bottom:6px;">Matched Existing NCU Members (${linkedCount} selected to link)</div>
              <div style="max-height:200px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;">
                ${matchedPlayers.map((p) => {
                  const pIdx = imp.players.indexOf(p);
                  return `<div class="tn-row" style="justify-content:space-between;gap:8px;font-size:0.82rem;">
                    <span style="font-weight:700;">#${p.startNo} ${esc(p.name)}${p.fideId ? ` <span class="tn-rt">FIDE ${esc(p.fideId)}</span>` : ''}</span>
                    <select class="tn-input" style="max-width:300px;min-height:30px;font-size:0.78rem;" data-cr-match-idx="${pIdx}">
                      <option value="">Keep as Guest / Tournament-Only</option>
                      ${p.candidateMatches.map(dm => `<option value="${esc(dm.member.id)}" ${p.selectedMemberId === dm.member.id ? 'selected' : ''}>Link → ${esc(dm.member.name)} (${esc(dm.reasons.join(', '))})</option>`).join('')}
                    </select>
                  </div>`;
                }).join('')}
              </div>
            </div>
          ` : ''}
          <div class="tn-tablewrap" style="max-height:220px;overflow-y:auto;">
            <table class="tn-table">
              <thead><tr><th class="num">#</th><th>Player</th><th>Club / School</th><th>Cat</th><th>FIDE ID</th><th class="num">FIDE Rtg</th></tr></thead>
              <tbody>
                ${imp.players.slice(0, 60).map(p => `<tr>
                  <td class="num">${p.startNo}</td>
                  <td><strong>${esc(p.name)}</strong>${p.selectedMemberId ? ' <span class="tn-cat-chip">Linked</span>' : ''}</td>
                  <td>${esc(p.club || '—')}</td>
                  <td>${esc(p.category || 'Open')}</td>
                  <td>${esc(p.fideId || '—')}</td>
                  <td class="num">${p.fideRating || '—'}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
          <div class="tn-row" style="justify-content:flex-end;gap:8px;">
            <button type="button" class="tn-btn" data-action="close-cr-import">Cancel</button>
            <button type="button" class="tn-btn primary" data-action="confirm-cr-import" ${S.busy ? 'disabled' : ''}>Import Tournament (${imp.players.length} players · ${imp.games.length} games)</button>
          </div>
        </div>
      </div>
    `;
  }

  function detailsForm(t) {
    const mode = t ? (t.tournamentMode || 'open') : S.newMode;
    const cats = t ? (Array.isArray(t.categories) && t.categories.length ? t.categories : DEFAULT_AGE_CATEGORIES) : S.newCats;
    const v = t || { name: '', venue: '', city: 'Nintavur', startDate: '', endDate: '', roundsTotal: 5, timeControl: '', arbiter: '', federation: 'SRI', fideRated: false, isPublic: true };
    return `<form class="tn-card" data-form="details">
      <h3>${t ? 'Tournament Settings & Categories' : 'New Tournament'}</h3>
      <div class="tn-grid">
        <label class="tn-field">Tournament Name<input class="tn-input" name="name" value="${esc(v.name)}" required placeholder="NCU Open Chess Championship"></label>
        <label class="tn-field">Tournament Type
          <select class="tn-input" name="tournamentMode" id="tn-mode-select">
            <option value="open" ${mode !== 'category' ? 'selected' : ''}>Open Tournament (Everyone Together)</option>
            <option value="category" ${mode === 'category' ? 'selected' : ''}>Age Category Tournament (Separate Pairings)</option>
          </select>
        </label>
        <label class="tn-field">Pairing Format
          <select class="tn-input" name="pairingFormat">
            <option value="swiss" ${v.pairingFormat !== 'round_robin' ? 'selected' : ''}>Swiss System (8–128+ players)</option>
            <option value="round_robin" ${v.pairingFormat === 'round_robin' ? 'selected' : ''}>Round Robin (All-play-all, 4–7 players)</option>
          </select>
        </label>
        <label class="tn-field">Country Flag (FED)
          <select class="tn-input" name="federation">
            ${[['SRI', 'Sri Lanka (SRI)'], ['IND', 'India (IND)'], ['MAS', 'Malaysia (MAS)'], ['SGP', 'Singapore (SGP)'], ['PAK', 'Pakistan (PAK)'], ['BAN', 'Bangladesh (BAN)'], ['MDV', 'Maldives (MDV)'], ['UAE', 'UAE (UAE)'], ['GBR', 'United Kingdom (GBR)'], ['USA', 'USA (USA)'], ['AUS', 'Australia (AUS)'], ['CAN', 'Canada (CAN)']].map(([c, l]) =>
              `<option value="${c}" ${(v.federation || 'SRI') === c ? 'selected' : ''}>${l}</option>`
            ).join('')}
          </select>
        </label>
        <label class="tn-field">Tie Policy (When Exact TIE)
          <select class="tn-input" name="tiePolicy">
            <option value="start_no" ${(v.tiePolicy || 'start_no') === 'start_no' ? 'selected' : ''}>Starting Number (Default)</option>
            <option value="playoff" ${v.tiePolicy === 'playoff' ? 'selected' : ''}>Play-off Required</option>
            <option value="shared" ${v.tiePolicy === 'shared' ? 'selected' : ''}>Shared Prize</option>
          </select>
        </label>
        <label class="tn-field">Venue / Hall<input class="tn-input" name="venue" value="${esc(v.venue)}" placeholder="NCU Main Hall"></label>
        <label class="tn-field">City<input class="tn-input" name="city" value="${esc(v.city)}" placeholder="Nintavur"></label>
        <label class="tn-field">Start Date<input class="tn-input" type="date" name="startDate" value="${esc(v.startDate)}"></label>
        <label class="tn-field">Start Time<input class="tn-input" type="time" name="startTime" value="${esc(v.startTime || '')}"></label>
        <label class="tn-field">End Date<input class="tn-input" type="date" name="endDate" value="${esc(v.endDate)}"></label>
        <label class="tn-field">Rounds<input class="tn-input" type="number" min="1" max="15" name="roundsTotal" value="${v.roundsTotal}"></label>
        <label class="tn-field">Time Control<input class="tn-input" name="timeControl" value="${esc(v.timeControl)}" placeholder="15 min + 5 sec"></label>
        <label class="tn-field">Chief Arbiter<input class="tn-input" name="arbiter" value="${esc(v.arbiter)}" placeholder="Name, Title"></label>
      </div>
      <div style="margin-top:12px;padding:11px 12px;border-radius:10px;background:var(--surface-raised);border:1px solid var(--border);display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
        <div style="width:150px;height:76px;border-radius:8px;overflow:hidden;border:1px solid var(--border);background:#0f172a;flex-shrink:0;">
          <img src="${esc(S.draftCoverUrl || defaultTournamentBannerSvg(v))}" alt="Tournament Cover" style="width:100%;height:100%;object-fit:cover;display:block;" />
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;min-width:180px;flex:1;">
          <strong style="font-size:0.86rem;">Tournament Card Cover Image</strong>
          <span class="tn-meta" style="font-size:0.75rem;">Shown at the top of the tournament card on the Events page.</span>
          <div class="tn-row" style="gap:8px;">
            <label class="tn-btn sm" style="cursor:pointer;">Upload Cover Image<input type="file" accept="image/*" id="tn-cover-upload" style="display:none;" /></label>
            ${S.draftCoverUrl ? `<button type="button" class="tn-btn danger sm" data-action="clear-cover">Remove Cover</button>` : ''}
          </div>
        </div>
      </div>
      <div style="margin-top:14px;padding:12px;border-radius:10px;background:var(--surface-raised);border:1px solid var(--border);">
        <div class="tn-row" style="justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div>
            <strong style="font-size:0.88rem;">Age Categories &amp; Birth Year Rules <span style="color:var(--danger,#dc2626);">*</span></strong>
            <div class="tn-meta" style="margin:2px 0 0;font-size:0.76rem;">Select categories from <b>Under 1</b> to <b>Under 22</b> (or <b>Open</b>) and set birth years (e.g., <code>2011</code> – <code>2020</code>). Shown as buttons in Standings &amp; tabs in Prizes. Editable anytime, even after the tournament finishes.</div>
          </div>
          <button type="button" class="tn-btn sm" data-action="add-cat-range">+ Add Age Category</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          ${(S.draftCategoryRanges || []).map((cr, idx) => {
            const curName = String(cr.name || '').trim();
            const hasCurInOpts = UNDER_AGE_OPTIONS.some(o => o.toLowerCase() === curName.toLowerCase());
            const optsHtml = [
              ...(curName && !hasCurInOpts ? [`<option value="${esc(curName)}" selected>${esc(curName)}</option>`] : []),
              ...UNDER_AGE_OPTIONS.map(o => `<option value="${esc(o)}" ${o.toLowerCase() === curName.toLowerCase() ? 'selected' : ''}>${esc(o)}</option>`)
            ].join('');
            const isOpenRow = /^open$/i.test(curName);
            const fy = cr.fromYear || (cr.from ? String(cr.from).slice(0, 4) : '');
            const ty = cr.toYear || (cr.to ? String(cr.to).slice(0, 4) : '');
            const badge = formatCategoryRangeLabel({ name: curName, fromYear: fy, toYear: ty });
            return `
              <div class="tn-row" style="gap:8px;align-items:center;flex-wrap:wrap;padding:7px 9px;border-radius:8px;background:var(--surface);border:1px solid var(--border);">
                <label class="tn-aw-field" style="min-width:130px;flex:1;">
                  <span>Category</span>
                  <select class="tn-input" data-cr-field="name" data-cr-idx="${idx}" style="min-height:34px;">${optsHtml}</select>
                </label>
                <label class="tn-aw-field" style="width:110px;">
                  <span>From Year</span>
                  <input type="number" min="1940" max="2035" class="tn-input" data-cr-field="fromYear" data-cr-idx="${idx}" value="${esc(fy)}" placeholder="${isOpenRow ? 'Any' : 'e.g. 2011'}" style="min-height:34px;" />
                </label>
                <label class="tn-aw-field" style="width:110px;">
                  <span>To Year</span>
                  <input type="number" min="1940" max="2035" class="tn-input" data-cr-field="toYear" data-cr-idx="${idx}" value="${esc(ty)}" placeholder="${isOpenRow ? 'Any' : 'e.g. 2020'}" style="min-height:34px;" />
                </label>
                <span class="tn-cat-chip" style="margin-top:14px;">${esc(badge || 'All ages')}</span>
                <button type="button" class="tn-btn danger sm" data-action="del-cat-range" data-idx="${idx}" title="Remove category" style="margin-top:14px;" ${(S.draftCategoryRanges || []).length <= 1 ? 'disabled' : ''}>×</button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="tn-row" style="margin-top:10px;gap:14px;">
          <label class="tn-check" style="font-size:0.8rem;">
            <input type="checkbox" name="autoCategoryPrizes" ${!t ? 'checked' : ''}>
            Auto-add Top 1–3 medal prizes for each age category (Open champions skipped via One Prize Rule)
          </label>
        </div>
      </div>
      <div class="tn-row" style="margin-top:12px;gap:16px;">
        <label class="tn-check"><input type="checkbox" name="isPublic" ${v.isPublic !== false ? 'checked' : ''}> Show on Public Live Link (<code>#/live</code>)</label>
        <label class="tn-check"><input type="checkbox" name="fideRated" ${v.fideRated ? 'checked' : ''}> FIDE-Rated Event (TRF Export)</label>
        <label class="tn-check"><input type="checkbox" name="c07Virtual" ${v.c07Virtual !== false ? 'checked' : ''}> FIDE C.07 Virtual Opponent (Byes/Forfeits in BH)</label>
        <label class="tn-check"><input type="checkbox" name="tiebreakIncludeBW" ${v.tiebreakIncludeBW ? 'checked' : ''}> Use Black Wins (BW) as TB6</label>
      </div>
      <div class="tn-row" style="margin-top:14px">
        <button class="tn-btn primary" type="submit" ${S.busy ? 'disabled' : ''}>${t ? 'Save Settings' : 'Create Tournament'}</button>
        ${t ? '' : '<button class="tn-btn" type="button" data-action="cancel-new">Cancel</button>'}
      </div></form>`;
  }

  function nextStep() {
    const { tournament: t, players, games } = S.data;
    const roundGames = games.filter(g => g.round === t.currentRound);
    const pending = roundGames.filter(g => !g.result).length;
    let text = '', action = '', label = '';
    if (t.status === 'finished') text = 'Tournament finished. Export FIDE-style A4 PDFs, check Awards, or download a JSON backup.';
    else if (players.length < 2 && S.draft.length >= 2) { text = `${S.draft.length} players ready to save. Click "Save Players to Cloud" first to unlock Round 1 pairings.`; action = 'save-players'; label = 'Save Players to Cloud'; }
    else if (players.length < 2) text = 'Step 1: Add players (Dropdown, Excel/CSV import, Comma-separated names, or External form).';
    else if (t.currentRound === 0) { text = `Players saved (${players.length}). Create ${t.tournamentMode === 'category' ? 'category-wise ' : ''}pairings for Round 1.`; action = 'make-round'; label = 'Create Round 1'; }
    else if (pending > 0) text = `Round ${t.currentRound}: enter results (${pending} game${pending > 1 ? 's' : ''} open).`;
    else if (t.currentRound < t.roundsTotal) { text = `Round ${t.currentRound} complete! Ready to create Round ${t.currentRound + 1}.`; action = 'make-round'; label = `Create Round ${t.currentRound + 1}`; }
    else { text = 'All rounds complete. Review Standings & Awards, download Backup, or Finish to lock NCU ratings.'; action = 'go-finish'; label = 'Backup & Finish'; }
    return `<div class="tn-next"><p>${esc(text)}</p>${action ? `<button class="tn-btn" data-action="${action}" ${S.busy ? 'disabled' : ''}>${label}</button>` : ''}</div>`;
  }

  function playersTab() {
    const { tournament: t } = S.data;
    const locked = t.currentRound > 0;
    const members = getStudents();
    const cats = getTourCategories(t);
    const taken = new Set(S.draft.map(p => p.studentId).filter(Boolean));
    const options = members.filter(s => !taken.has(s.id))
      .sort((a, b) => String(a.memberType || '').localeCompare(String(b.memberType || '')) || String(a.name).localeCompare(String(b.name)))
      .map(s => `<option value="${esc(s.id)}">${esc(s.name)} — [${esc(s.memberType || 'Member')}${s.branchName ? ` · ${s.branchName}` : ''}]</option>`).join('');

    // Auto-detect unlinked draft/saved players that match an existing NCU member
    const dupFlags = S.draft
      .filter(p => !p.studentId)
      .map(p => ({ player: p, matches: findDuplicateCandidates(p, members, 2) }))
      .filter(x => x.matches.length > 0 && !taken.has(x.matches[0].member.id));

    const editingPlayer = S.editingPlayerId ? S.draft.find(x => String(x.id) === String(S.editingPlayerId)) : null;

    // Auto-detect intra-tournament duplicates (e.g. same player entered twice inside THIS event!)
    const intraDups = findIntraTournamentDuplicates(S.draft);
    const intraDupBanner = intraDups.length > 0 ? `
      <div class="tn-attn-banner" role="alert">
        <strong>Duplicate Players Inside This Tournament (${intraDups.length})</strong>
        <span class="tn-meta">Merge duplicates safely — games move to the kept record (blocked automatically if they played each other or in the same round).</span>
        ${intraDups.slice(0, 6).map(({ a, b, reasons }) => {
          const check = canMergeTournamentPlayers(S.data.games, a.id, b.id);
          return `<div class="tn-row" style="justify-content:space-between;background:var(--input,#fff);padding:7px 10px;border-radius:10px;border:1px solid var(--border);">
            <span style="font-size:0.83rem;"><strong>#${a.startNo || '?'} ${esc(a.name)}</strong> &amp; <strong>#${b.startNo || '?'} ${esc(b.name)}</strong> <span class="tn-rt">[${esc(reasons.join(', '))}]</span>${!check.ok ? ` <em style="color:var(--danger);font-size:0.78rem;">(${esc(check.reason)})</em>` : ''}</span>
            <div class="tn-row" style="gap:4px;">
              ${check.ok && !String(a.id).startsWith('tmp-') && !String(b.id).startsWith('tmp-') ? `
                <button type="button" class="tn-btn primary sm" data-action="merge-local" data-keep="${esc(a.id)}" data-drop="${esc(b.id)}">Keep #${a.startNo || '?'} &amp; Merge</button>
                <button type="button" class="tn-btn sm" data-action="merge-local" data-keep="${esc(b.id)}" data-drop="${esc(a.id)}">Keep #${b.startNo || '?'}</button>
              ` : (!check.ok ? '<span class="tn-abs-badge">Blocked</span>' : '<span class="tn-rt">Save players first</span>')}
            </div>
          </div>`;
        }).join('')}
      </div>
    ` : '';

    // Strict Age Category DOB Attention Warning (only in category mode)
    const catAttention = checkCategoryAttention(S.draft, t.categoryRanges?.length ? t.categoryRanges : cats, t.tournamentMode);
    const catAttentionBanner = catAttention.length > 0 ? `
      <div class="tn-attn-banner" role="status">
        <strong>Needs Attention — Missing DOB or Category (${catAttention.length})</strong>
        <span class="tn-meta">Fix these before creating Round 1 in Age Category mode: ${catAttention.slice(0, 6).map(x => `${esc(x.player.name)} (${esc(x.issue)})`).join(', ')}${catAttention.length > 6 ? '…' : ''}</span>
      </div>
    ` : '';

    const dupBanner = `${intraDupBanner}${catAttentionBanner}${dupFlags.length > 0 ? `
      <div class="tn-dup-banner">
        <div class="tn-row" style="justify-content:space-between;">
          <strong>Possible Existing NCU Members Detected (${dupFlags.length})</strong>
          <span class="tn-meta">Merge so their NCU rating &amp; profile link safely without creating duplicates!</span>
        </div>
        ${dupFlags.slice(0, 6).map(({ player, matches }) => {
          const top = matches[0];
          return `<div class="tn-row" style="justify-content:space-between;background:var(--input,#fff);padding:7px 10px;border-radius:10px;border:1px solid var(--border);">
            <span style="font-size:0.84rem;"><strong>${esc(player.name)}</strong> looks like <strong>${esc(top.member.name)}</strong> (${esc(top.member.memberType || 'Member')} · ${esc(top.member.branchName || 'NCU')} · Rtg ${top.member.rating || 1200}) <span class="tn-rt">[${esc(top.reasons.join(', '))}]</span></span>
            <button type="button" class="tn-btn primary sm" data-action="open-merge" data-pid="${esc(player.id)}">Review &amp; Merge</button>
          </div>`;
        }).join('')}
      </div>
    ` : ''}`;

    const excelMapperHtml = S.excelInspection && S.excelInspection.headers?.length ? `
      <div class="tn-card tn-card--accent" style="margin-bottom:10px;">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:8px;">
          <h3 style="margin:0;">Column Mapping — ${esc(S.excelInspection.fileName)}</h3>
          <button type="button" class="tn-btn sm" data-action="cancel-excel">Cancel</button>
        </div>
        <p class="tn-meta" style="margin:0 0 8px;">Auto-detected columns (including values like emails &amp; Sri Lankan mobiles — leading <code>0</code> restored automatically). Fix any column below:</p>
        <div class="tn-map-grid">
          ${S.excelInspection.headers.map(h => `
            <label class="tn-aw-field">
              <span title="${esc(h)}">${esc(h)}</span>
              <select class="tn-input" data-excel-col-map="${esc(h)}">
                ${EXCEL_FIELD_OPTIONS.map(opt => `<option value="${opt.key}" ${S.excelInspection.mapping[h] === opt.key ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
              </select>
            </label>
          `).join('')}
        </div>
        ${S.excelInspection.ambiguousCount > 0 ? `
          <div class="tn-row" style="padding:8px 10px;border-radius:10px;background:rgba(245,158,11,0.16);border:1px solid rgba(217,119,6,0.45);margin-bottom:8px;">
            <strong style="font-size:0.82rem;">⚠ ${S.excelInspection.ambiguousCount} ambiguous date(s) like 03/04/2015 found — pick format:</strong>
            <select class="tn-input" id="tn-excel-date-order" style="width:auto;min-height:30px;">
              <option value="DMY" ${S.excelDateOrder === 'DMY' ? 'selected' : ''}>Day / Month / Year (DD/MM/YYYY)</option>
              <option value="MDY" ${S.excelDateOrder === 'MDY' ? 'selected' : ''}>Month / Day / Year (MM/DD/YYYY)</option>
            </select>
          </div>
        ` : ''}
      </div>
    ` : '';

    const excelPreviewHtml = S.excelPreview ? `${excelMapperHtml}
      <div class="tn-card tn-card--accent">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:8px;">
          <h3 style="margin:0;">Excel Import Preview (${S.excelPreview.length} Rows · ${S.excelPreview.filter(r => r.isUpdate).length} Updates / ${S.excelPreview.filter(r => !r.isUpdate).length} New)</h3>
          <div class="tn-row">
            <button type="button" class="tn-btn primary sm" data-action="confirm-excel">Apply All ${S.excelPreview.length} Rows</button>
            <button type="button" class="tn-btn sm" data-action="cancel-excel">Cancel</button>
          </div>
        </div>
        <p class="tn-meta" style="margin:0 0 8px;">Matching <b>Player ID</b> rows update safely (missing rows stay untouched). Blank IDs create new players. Gender is never guessed from names.</p>
        <div class="tn-tablewrap">
          <table class="tn-table">
            <thead><tr><th>Status</th><th>Name</th><th>DOB</th><th>G</th><th>Cat.</th><th>School / Club</th><th>FIDE ID</th><th>Match / Changes</th></tr></thead>
            <tbody>
              ${S.excelPreview.map((r, i) => `
                <tr>
                  <td><span class="tn-cat-chip">${r.isUpdate ? 'Update' : 'New'}</span></td>
                  <td><strong>${esc(r.name)}</strong></td>
                  <td>${esc(r.birthDate || '—')}${r.dateAmbiguous ? ' <span class="tn-tie-badge" title="Ambiguous date — verify DD/MM vs MM/DD">?</span>' : ''}</td>
                  <td>${r.gender === 'female' ? 'F' : (r.gender === 'male' ? 'M' : '—')}</td>
                  <td><span class="tn-cat-chip">${esc(r.category || 'Open')}</span></td>
                  <td>${esc(r.club || '—')}</td>
                  <td>${esc(r.fideId || '—')}</td>
                  <td>
                    ${r.isUpdate ? `<span class="tn-rt">${esc(r.changes.length ? r.changes.join(' · ') : 'No changes')}</span>` : (r.duplicateMatches?.length ? `
                      <select class="tn-input" style="min-height:30px;padding:0 6px;font-size:0.78rem;" data-excel-match="${i}">
                        <option value="">Keep as Tournament-Only</option>
                        ${r.duplicateMatches.map(dm => `<option value="${esc(dm.member.id)}" ${r.selectedMatchId === dm.member.id ? 'selected' : ''}>Merge → ${esc(dm.member.name)} (${esc(dm.reasons.join(', '))})</option>`).join('')}
                      </select>
                    ` : '<span class="tn-rt">New player</span>')}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : '';

    const editBox = editingPlayer ? `
      <form class="tn-card tn-card--accent" data-form="edit-player" data-pid="${esc(editingPlayer.id)}">
        <h3>Edit Tournament Player (Tournament Copy Only)</h3>
        <p class="tn-meta" style="margin:0 0 10px;">Changes apply ONLY inside this tournament — external student/coach profiles stay untouched.</p>
        <div class="tn-grid">
          <label class="tn-field">Player Name<input class="tn-input" name="name" value="${esc(editingPlayer.name)}" required /></label>
          <label class="tn-field">Age Category
            <select class="tn-input" name="category">
              ${cats.map(c => `<option value="${esc(c)}" ${(editingPlayer.category || 'Open') === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              ${editingPlayer.category && !cats.includes(editingPlayer.category) ? `<option value="${esc(editingPlayer.category)}" selected>${esc(editingPlayer.category)}</option>` : ''}
            </select>
          </label>
          <label class="tn-field">Club / Branch / School<input class="tn-input" name="club" value="${esc(editingPlayer.club || '')}" /></label>
          <label class="tn-field">Date of Birth<input class="tn-input" type="date" name="birthDate" value="${esc(editingPlayer.birthDate || '')}" /></label>
          <label class="tn-field">Gender
            <select class="tn-input" name="gender">
              <option value="" ${!editingPlayer.gender ? 'selected' : ''}>Not set</option>
              <option value="male" ${editingPlayer.gender === 'male' ? 'selected' : ''}>Male</option>
              <option value="female" ${editingPlayer.gender === 'female' ? 'selected' : ''}>Female</option>
            </select>
          </label>
          <label class="tn-field">Contact Number<input class="tn-input" name="phone" value="${esc(editingPlayer.phone || '')}" /></label>
          <label class="tn-field">Email<input class="tn-input" type="email" name="email" value="${esc(editingPlayer.email || '')}" /></label>
          <label class="tn-field">FIDE ID<input class="tn-input" name="fideId" value="${esc(editingPlayer.fideId || '')}" /></label>
          <label class="tn-field">FIDE Rating<input class="tn-input" type="number" min="0" name="fideRating" value="${Number(editingPlayer.fideRating) || 0}" /></label>
        </div>
        <div class="tn-row" style="margin-top:12px;">
          <button type="submit" class="tn-btn primary" ${S.busy ? 'disabled' : ''}>Save Player Changes</button>
          <button type="button" class="tn-btn" data-action="cancel-edit-tp">Cancel</button>
        </div>
      </form>
    ` : '';

    const qP = String(S.playerSearch || '').trim().toLowerCase();
    const lP = String(S.letterFilter || 'ALL').toUpperCase();
    const visibleDraft = S.draft
      .map((p, origIdx) => ({ p, origIdx }))
      .filter(({ p }) => {
        if (lP !== 'ALL' && String(p.name || '').trim().charAt(0).toUpperCase() !== lP) return false;
        if (qP && !`${p.name || ''} ${p.startNo || ''} ${p.club || ''} ${p.fideId || ''} ${p.category || ''}`.toLowerCase().includes(qP)) return false;
        return true;
      })
      .sort((a, b) => {
        if (S.playerSort === 'name_asc') return String(a.p.name || '').localeCompare(String(b.p.name || ''));
        if (S.playerSort === 'name_desc') return String(b.p.name || '').localeCompare(String(a.p.name || ''));
        if (S.playerSort === 'cat') return String(a.p.category || 'Open').localeCompare(String(b.p.category || 'Open')) || String(a.p.name || '').localeCompare(String(b.p.name || ''));
        if (S.playerSort === 'rtg_desc') return (Number(b.p.ratingAfter ?? b.p.ratingBefore ?? 1200)) - (Number(a.p.ratingAfter ?? a.p.ratingBefore ?? 1200));
        return (Number(a.p.startNo) || a.origIdx + 1) - (Number(b.p.startNo) || b.origIdx + 1);
      });

    const rows = visibleDraft.map(({ p, origIdx: i }) => {
      const displayRating = Number(p.ratingAfter ?? p.ratingBefore ?? 1200);
      const isTmp = String(p.id || '').startsWith('tmp-');
      const roleTag = p.studentId ? (members.find(m => String(m.id) === String(p.studentId))?.memberType || 'NCU Member') : 'Guest';
      const dupMatch = !p.studentId ? findDuplicateCandidates(p, members, 1)[0] : null;
      const nextRd = (Number(t.currentRound) || 0) + 1;
      const reqByeVal = t.requestedByes?.[String(nextRd)]?.[p.id] || '';
      const gCode = normalizeGender(p.gender);
      return `<tr class="${dupMatch ? 'tn-row-dup' : ''}${gCode === 'F' ? ' tn-row-female' : ''}">
        <td class="num">${p.startNo || i + 1}</td>
        <td class="${p.withdrawn ? 'tn-out' : ''}">
          ${fedFlagHtml(p.federation || t.federation || 'SRI')}<button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(p.id)}" title="Open Player Profile (email & contact stored privately inside profile)"><strong>${esc(p.name)}</strong>${gCode === 'F' ? ' <span class="tn-w-badge">W</span>' : ''}</button>
          ${reqByeVal ? ` <span class="tn-cat-chip" title="Requested bye for Round ${nextRd}">Rd.${nextRd} ${reqByeVal === 'half-bye' ? '½-bye' : '0-bye'}</span>` : ''}
          ${dupMatch ? ` <button type="button" class="tn-cat-chip" style="background:#fef08a;color:#713f12;border-color:#eab308;cursor:pointer;" data-action="open-merge" data-pid="${esc(p.id)}">Match Found — Merge (${esc(dupMatch.member.name)})</button>` : ''}
          <div class="tn-rt">${esc(p.club || roleTag)}${p.fideId ? ` · FIDE ${esc(p.fideId)}` : ''}</div>
        </td>
        <td><span class="tn-rt">${esc(p.birthDate || '—')}</span></td>
        <td>${gCode || '—'}</td>
        <td><span class="tn-cat-chip">${esc(p.category || 'Open')}</span></td>
        <td class="num"><strong>${displayRating}</strong></td>
        <td class="num">
          <div class="tn-row" style="justify-content:flex-end;gap:4px;flex-wrap:nowrap;">
            ${canAdjustRatings ? `
              <button type="button" class="tn-btn sm" data-action="boost-tp-rating" data-pid="${esc(p.id)}" data-index="${i}" data-sid="${esc(p.studentId || '')}" data-name="${esc(p.name)}" data-delta="10" ${S.busy ? 'disabled' : ''}>+10</button>
              <button type="button" class="tn-btn sm" data-action="boost-tp-rating" data-pid="${esc(p.id)}" data-index="${i}" data-sid="${esc(p.studentId || '')}" data-name="${esc(p.name)}" data-delta="25" ${S.busy ? 'disabled' : ''}>+25</button>
              <button type="button" class="tn-btn sm" data-action="edit-tp-rating" data-pid="${esc(p.id)}" data-index="${i}" data-sid="${esc(p.studentId || '')}" data-cur="${displayRating}" data-name="${esc(p.name)}" ${S.busy ? 'disabled' : ''}>Set</button>
            ` : ''}
            ${!isTmp && t.status !== 'finished' && !p.withdrawn ? `<button type="button" class="tn-btn sm" data-action="cycle-req-bye" data-pid="${esc(p.id)}" title="Request ½-pt or 0-pt bye for Round ${nextRd}">${reqByeVal === 'half-bye' ? '½ Bye' : (reqByeVal === 'zero-bye' ? '0 Bye' : 'Bye?')}</button>` : ''}
            ${!p.studentId ? `<button type="button" class="tn-btn sm" data-action="open-merge" data-pid="${esc(p.id)}" title="Find & link to existing NCU Student/Coach">Merge</button>` : ''}
            <button type="button" class="tn-btn sm" data-action="edit-tp-info" data-pid="${esc(p.id)}">Edit</button>
            ${locked ? `<button type="button" class="tn-btn sm" data-action="withdraw" data-id="${p.id}">${p.withdrawn ? 'Return' : 'Withdraw'}</button>` : ''}
            <button type="button" class="tn-btn danger sm" data-action="${isTmp ? 'remove-player' : 'delete-tp-player'}" data-pid="${esc(p.id)}" data-name="${esc(p.name)}" data-index="${i}">Delete</button>
          </div>
        </td>
      </tr>`;
    }).join('');

    const showAddPanel = !locked && (S.showAddPlayers || S.draft.length === 0);
    const adders = !showAddPanel ? '' : `
      <div class="tn-card">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;">Add Players (Students, Coaches, CEO, Excel or Comma-Separated)</h3>
          ${S.draft.length > 0 ? `<button type="button" class="tn-btn sm" data-action="close-add-players">Close ×</button>` : ''}
        </div>
        <div class="tn-row" style="margin-bottom:12px;">
          <select class="tn-input" id="tn-student" style="max-width:380px;"><option value="">Choose an NCU Student, Coach, CEO or Staff...</option>${options}</select>
          <button class="tn-btn primary" type="button" data-action="add-student">Add Member</button>
          <label class="tn-btn" style="cursor:pointer;">
            Import Excel / CSV
            <input type="file" accept=".xlsx,.xls,.csv" id="tn-excel-file" style="display:none;" />
          </label>
          <button class="tn-btn" type="button" data-action="download-template">Excel Template</button>
        </div>

        <div style="padding:12px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);margin-bottom:12px;">
          <label class="tn-field">Quick Bulk Add (separate names with commas or new lines — edit details anytime)
            <textarea class="tn-input" id="tn-bulk-names" placeholder="Example: Mohamed Ali, Sarah Khan, Nimal Perera, Kamal Silva"></textarea>
          </label>
          <div class="tn-row" style="margin-top:8px;">
            <select class="tn-input" id="tn-bulk-cat" style="width:auto;min-height:34px;">
              ${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
            </select>
            <button type="button" class="tn-btn primary sm" data-action="add-bulk-names">Add Comma-Separated Names</button>
          </div>
        </div>

        <form data-form="outsider">
          <p class="tn-meta" style="margin:0 0 8px;">Add Individual External / Guest Player (isolated from academy students &amp; coaches):</p>
          <div class="tn-grid">
            <label class="tn-field">Name<input class="tn-input" name="name" required placeholder="Full Name"></label>
            <label class="tn-field">Category
              <select class="tn-input" name="category">
                ${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select>
            </label>
            <label class="tn-field">Birth Date (DOB)<input class="tn-input" type="date" name="birthDate"></label>
            <label class="tn-field">Contact Number<input class="tn-input" name="phone" placeholder="0771234567"></label>
            <label class="tn-field">Email<input class="tn-input" type="email" name="email" placeholder="email@example.com"></label>
            <label class="tn-field">Club / School<input class="tn-input" name="club" placeholder="School or Club"></label>
            <label class="tn-field">Gender<select class="tn-input" name="gender"><option value="">Not set</option><option value="male">Male</option><option value="female">Female</option></select></label>
            <label class="tn-field">FIDE ID (if any)<input class="tn-input" name="fideId" placeholder="Optional"></label>
            <label class="tn-field">FIDE Rating<input class="tn-input" type="number" min="0" name="fideRating" placeholder="0"></label>
          </div>
          <div class="tn-row" style="margin-top:10px;"><button class="tn-btn" type="submit">Add Player</button></div>
        </form>
      </div>`;

    return `${dupBanner}${excelPreviewHtml}${editBox}${adders}
      <div class="tn-card">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;">Players (${S.draft.length})</h3>
          <div class="tn-row">
            ${S.draft.length ? `<button type="button" class="tn-btn sm" data-action="export-edit-excel" title="Export with Player IDs to edit in Excel & re-import">Export Excel (Edit)</button>` : ''}
            ${S.draft.length ? `<button type="button" class="tn-btn sm" data-action="pdf-players">Export Players PDF (A4)</button>` : ''}
            ${!locked ? `<button class="tn-btn primary sm" data-action="save-players" ${S.busy || S.draft.length < 2 ? 'disabled' : ''}>Save Players to Cloud</button>` : ''}
          </div>
        </div>
        ${playerSearchBarHtml(S.draft, {
          sortId: 'tn-player-sort',
          sortVal: S.playerSort,
          sortOptions: [
            ['sno', 'Sort: Start No. (1→N)'],
            ['name_asc', 'Sort: Name (A → Z)'],
            ['name_desc', 'Sort: Name (Z → A)'],
            ['cat', 'Sort: Category'],
            ['rtg_desc', 'Sort: Rating (High → Low)']
          ]
        })}
        ${rows ? `<div class="tn-tablewrap"><table class="tn-table"><thead><tr><th class="num">#</th><th>Player / School</th><th>DOB</th><th>G</th><th>Category</th><th class="num">NCU Rtg</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
          : '<div class="tn-empty">No matching players.</div>'}
      </div>`;
  }

  function roundsTab() {
    const { tournament: t, players, games } = S.data;
    if (t.currentRound === 0) {
      return players.length >= 2
        ? `<div class="tn-empty">No rounds yet. <strong>${players.length}</strong> players saved and ready.<div style="margin-top:12px;"><button type="button" class="tn-btn primary" data-action="make-round" ${S.busy ? 'disabled' : ''}>Create Round 1 Pairings</button></div></div>`
        : '<div class="tn-empty">No rounds yet. Save at least 2 players, then click <strong>Create Round 1</strong> above.</div>';
    }
    const cats = getTourCategories(t);
    const tabs = Array.from({ length: t.currentRound }, (_, i) => i + 1).map(r =>
      `<button type="button" class="tn-btn sm ${r === S.round ? 'primary' : ''}" data-action="pick-round" data-round="${r}">Round ${r}</button>`).join('');
    const currentPending = games.filter(g => g.round === t.currentRound && !g.result).length;
    const canPairNext = t.status !== 'finished' && currentPending === 0 && t.currentRound < t.roundsTotal;
    const catFilters = t.tournamentMode === 'category' || cats.length > 1 ? `
      <div class="tn-filter-bar">
        <button type="button" class="tn-filter-chip ${S.roundCatFilter === 'ALL' ? 'is-active' : ''}" data-action="round-cat" data-cat="ALL">All Categories</button>
        ${cats.map(c => `<button type="button" class="tn-filter-chip ${S.roundCatFilter === c ? 'is-active' : ''}" data-action="round-cat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
    ` : '';
    const isLatestRound = S.round === t.currentRound && t.status !== 'finished';
    const roundResultsEntered = games.filter(g => g.round === S.round && g.result && !['bye', 'half-bye', 'zero-bye'].includes(g.result)).length;
    return `
      ${arbitersStripHtml(t)}
      <div class="tn-card">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
          <div class="tn-row">${tabs}</div>
          <div class="tn-row" style="gap:6px;">
            <button type="button" class="tn-btn sm" data-action="pdf-round" ${S.busy ? 'disabled' : ''} title="Download Round ${S.round} Pairings PDF (A4)">Pairings PDF</button>
            <button type="button" class="tn-btn sm" data-action="pdf-arbiter-sheet" ${S.busy ? 'disabled' : ''} title="Print blank black-and-white Arbiter Result Marking Sheet PDF for Round ${S.round}">Arbiter Sheet PDF</button>
            <button type="button" class="tn-btn sm" data-action="excel-round" ${S.busy ? 'disabled' : ''} title="Export Round ${S.round} pairings as Excel (.xlsx)">Round ${S.round} Excel</button>
            ${canPairNext ? `<button type="button" class="tn-btn primary sm" data-action="make-round" ${S.busy ? 'disabled' : ''}>Create Round ${t.currentRound + 1}</button>` : ''}
            ${isLatestRound ? `<button type="button" class="tn-btn danger sm" data-action="undo-round" ${S.busy ? 'disabled' : ''} title="Delete Round ${S.round} (downloads backup first) so you can fix previous round results and re-pair">${roundResultsEntered > 0 ? `Delete Round ${S.round} (${roundResultsEntered} results)` : `Delete Round ${S.round}`}</button>` : ''}
          </div>
        </div>
        ${catFilters}
        ${playerSearchBarHtml(players)}
        ${boardsHtml(players, games, S.round, t.status !== 'finished', { tournament: t, categoryFilter: S.roundCatFilter, searchQuery: S.playerSearch, letterFilter: S.letterFilter })}
        ${isLatestRound ? `<div style="margin-top:12px"><button type="button" class="tn-btn danger sm" data-action="undo-round" ${S.busy ? 'disabled' : ''}>Delete Round ${S.round} &amp; Pair Again</button></div>` : ''}
      </div>`;
  }

  function standingsTab() {
    const { tournament: t, players, games } = S.data;
    const cats = getTourCategories(t);
    const maxR = Math.max(0, Number(t.currentRound) || 0);
    const activeRd = S.standingsRound > 0 && S.standingsRound <= maxR ? S.standingsRound : 0;
    const gamesUpTo = activeRd ? games.filter(g => (Number(g.round) || 0) <= activeRd) : games;
    const isFinalView = t.status === 'finished' && (!activeRd || activeRd === maxR);
    const heading = activeRd
      ? `Standings after Round ${activeRd}${activeRd === maxR && t.status === 'finished' ? ' (Final)' : ''}`
      : (t.status === 'finished' ? 'Final Standings' : 'Live Standings');
    const roundBtns = maxR > 0 ? `
      <div class="tn-filter-bar" role="group" aria-label="Standings after round">
        <span class="tn-rt" style="font-weight:700;margin-right:2px;">After round:</span>
        ${Array.from({ length: maxR }, (_, i) => i + 1).map(r =>
          `<button type="button" class="tn-filter-chip ${activeRd === r ? 'is-active' : ''}" data-action="standings-round" data-round="${r}">Rd. ${r}</button>`
        ).join('')}
        <button type="button" class="tn-filter-chip ${!activeRd ? 'is-active' : ''}" data-action="standings-round" data-round="0">${t.status === 'finished' ? 'Final (All)' : 'Latest (All)'}</button>
      </div>
    ` : '';
    const activeCatMeta = S.catFilter !== 'ALL' ? getCategoryRangeMeta(t, S.catFilter) : null;
    const catCount = S.catFilter !== 'ALL'
      ? players.filter(p => (String(p.category || 'Open').trim() || 'Open') === S.catFilter).length
      : players.length;
    const catBanner = S.catFilter !== 'ALL' ? `
      <div class="tn-notice ok" style="margin:8px 0 10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <div>
          <strong>${esc(S.catFilter)}</strong>
          ${activeCatMeta ? ` · <span>${esc(formatCategoryRangeLabel(activeCatMeta))}</span>` : ''}
          · <span>${catCount} player${catCount === 1 ? '' : 's'}</span>
        </div>
        <button type="button" class="tn-btn sm" data-action="cat-filter" data-cat="ALL">Show All Categories</button>
      </div>
    ` : '';
    return `
      <div class="tn-card">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;">${esc(heading)}</h3>
          <div class="tn-row" style="gap:6px;">
            <button type="button" class="tn-btn sm" data-action="pdf-standings" title="Export Standings as A4 PDF">Standings PDF</button>
            <button type="button" class="tn-btn sm" data-action="excel-ranking" title="Export Ranking List as Excel (.xlsx)">Ranking Excel (.xlsx)</button>
            <button type="button" class="tn-btn primary sm" data-action="pdf-standings-dob" title="Admin-only: Export Standings with Date of Birth (DOB), all tiebreaks, and Prizes as PDF">DOB + Prizes PDF</button>
            <button type="button" class="tn-btn primary sm" data-action="excel-ranking-dob" title="Admin-only: Export Standings with Date of Birth (DOB), all tiebreaks, and Prizes as Excel (.xlsx)">DOB + Prizes Excel</button>
            ${activeRd ? `<button type="button" class="tn-btn sm" data-action="standings-round" data-round="0">Show Latest</button>` : ''}
          </div>
        </div>
        ${roundBtns}
        <div class="tn-filter-bar">
          <button type="button" class="tn-filter-chip ${S.catFilter === 'ALL' ? 'is-active' : ''}" data-action="cat-filter" data-cat="ALL">All Categories</button>
          ${cats.map(c => {
            const rm = getCategoryRangeMeta(t, c);
            const yrTip = rm ? formatCategoryRangeLabel(rm) : '';
            return `<button type="button" class="tn-filter-chip ${S.catFilter === c ? 'is-active' : ''}" data-action="cat-filter" data-cat="${esc(c)}" title="${esc(yrTip)}">${esc(c)}</button>`;
          }).join('')}
        </div>
        ${catBanner}
        <div class="tn-filter-bar">
          <button type="button" class="tn-filter-chip ${S.genderFilter === 'ALL' ? 'is-active' : ''}" data-action="gender-filter" data-gender="ALL">All</button>
          <button type="button" class="tn-filter-chip is-women ${S.genderFilter === 'F' ? 'is-active' : ''}" data-action="gender-filter" data-gender="F">Women (W)</button>
          <button type="button" class="tn-filter-chip ${S.genderFilter === 'M' ? 'is-active' : ''}" data-action="gender-filter" data-gender="M">Men</button>
        </div>
        <div class="tn-filter-bar">
          <button type="button" class="tn-filter-chip ${S.awardsFilter === 'ALL' ? 'is-active' : ''}" data-action="awards-filter" data-val="ALL">All Players</button>
          <button type="button" class="tn-filter-chip is-gold ${S.awardsFilter === 'TOP3' ? 'is-active' : ''}" data-action="awards-filter" data-val="TOP3">Top 1–3 Prize Winners</button>
          <button type="button" class="tn-filter-chip is-gold ${S.awardsFilter === '1' ? 'is-active' : ''}" data-action="awards-filter" data-val="1">1st Place (Gold)</button>
          <button type="button" class="tn-filter-chip ${S.awardsFilter === '2' ? 'is-active' : ''}" data-action="awards-filter" data-val="2">2nd Place (Silver)</button>
          <button type="button" class="tn-filter-chip ${S.awardsFilter === '3' ? 'is-active' : ''}" data-action="awards-filter" data-val="3">3rd Place (Bronze)</button>
        </div>
        ${playerSearchBarHtml(players, {
          sortId: 'tn-standings-sort',
          sortVal: S.standingsSort,
          sortOptions: [
            ['rank', 'Sort: Official Rank'],
            ['name_asc', 'Sort: Name (A → Z)'],
            ['name_desc', 'Sort: Name (Z → A)'],
            ['sno', 'Sort: Start No. (1→N)']
          ]
        })}
        ${standingsHtml(players, gamesUpTo, isFinalView, { tournament: t, categoryFilter: S.catFilter, genderFilter: S.genderFilter, awardsFilter: S.awardsFilter, searchQuery: S.playerSearch, letterFilter: S.letterFilter, sortBy: S.standingsSort })}
      </div>`;
  }

  function awardsTab() {
    const { tournament: t, players, games } = S.data;
    const cats = getTourCategories(t);
    const allStandings = computeStandings(players, games);
    const { awardsMap, assignments } = computePrizeAssignments(allStandings, S.draftAwards, t.tournamentMode, { onePrizePerPlayer: S.draftOnePrize });
    const winnersCount = allStandings.filter(r => (awardsMap.get(r.player.id) || []).length > 0).length;
    const notAwardedCount = assignments.filter(a => a.status === 'not_awarded').length;
    const awardTypeLabel = { trophy: 'Trophy', medal: 'Medal', cash: 'Cash', certificate: 'Cert' };

    const prizeTabs = [
      { key: 'ALL', label: `All Prizes (${S.draftAwards.length})` },
      { key: 'OVERALL', label: 'Open / Overall' },
      ...cats.map(c => ({ key: c, label: c })),
      { key: 'WOMEN', label: 'Women (F)' },
      { key: 'SPECIAL', label: 'Special' }
    ];

    const filteredDraft = S.draftAwards
      .map((aw, idx) => ({ aw, idx }))
      .filter(({ aw }) => {
        if (S.prizeEditTab === 'ALL') return true;
        if (S.prizeEditTab === 'OVERALL') return !aw.manualPlayerId && !aw.category && (aw.scope === 'overall' || (!aw.scope || aw.scope === 'auto') && t.tournamentMode !== 'category');
        if (S.prizeEditTab === 'WOMEN') return normalizeGender(aw.gender) === 'F';
        if (S.prizeEditTab === 'SPECIAL') return Boolean(String(aw.manualPlayerId || '').trim());
        return String(aw.category || '').trim() === S.prizeEditTab;
      });

    const addTargetLabel = S.prizeEditTab === 'ALL' || S.prizeEditTab === 'OVERALL'
      ? 'Open'
      : (S.prizeEditTab === 'WOMEN' ? 'Best Female' : (S.prizeEditTab === 'SPECIAL' ? 'Special Prize' : S.prizeEditTab));

    const filteredAssignments = assignments.filter(a => {
      if (S.prizeEditTab === 'ALL') return true;
      if (S.prizeEditTab === 'OVERALL') return !a.manual && (a.scope === 'overall' || String(a.category || '').toLowerCase() === 'overall');
      if (S.prizeEditTab === 'WOMEN') return normalizeGender(a.gender) === 'F';
      if (S.prizeEditTab === 'SPECIAL') return Boolean(a.manual);
      return String(a.category || '').trim().toLowerCase() === String(S.prizeEditTab || '').trim().toLowerCase();
    });

    const activePrizeCatMeta = !['ALL', 'OVERALL', 'WOMEN', 'SPECIAL'].includes(S.prizeEditTab)
      ? getCategoryRangeMeta(t, S.prizeEditTab)
      : null;

    return `
      <div class="tn-card">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
          <div>
            <h3 style="margin:0;">Prize List (${winnersCount} winners${notAwardedCount ? ` · ${notAwardedCount} not awarded` : ''})</h3>
            <p class="tn-meta" style="margin:2px 0 0;">Rule: <b>${S.draftOnePrize ? 'One main prize per player (ON — Open winners skipped from Age Category medals)' : 'Multiple prizes allowed (OFF)'}</b>. Category Rank in standings stays unchanged.</p>
          </div>
          <div class="tn-row">
            <button type="button" class="tn-btn ${S.showPrizeEditor ? 'primary' : ''} sm" data-action="toggle-prize-editor">${S.showPrizeEditor ? 'Done Editing' : 'Edit Prize Rules'}</button>
            <button type="button" class="tn-btn sm" data-action="pdf-prize-sheet">Prize Sheet PDF</button>
            <button type="button" class="tn-btn sm" data-action="open-print-modal">Print</button>
          </div>
        </div>

        <div class="tn-aw-tabs" role="tablist" aria-label="Prize category tabs" style="margin-bottom:10px;">
          ${prizeTabs.map(pt => `<button type="button" role="tab" aria-selected="${S.prizeEditTab === pt.key}" class="tn-filter-chip ${pt.key === 'WOMEN' ? 'is-women' : ''} ${S.prizeEditTab === pt.key ? 'is-active' : ''}" data-action="prize-tab" data-tab="${esc(pt.key)}">${esc(pt.label)}</button>`).join('')}
        </div>

        ${activePrizeCatMeta ? `
          <div class="tn-notice ok" style="margin:0 0 10px;">
            <strong>${esc(activePrizeCatMeta.name)}</strong> · ${esc(formatCategoryRangeLabel(activePrizeCatMeta))}
            ${S.draftOnePrize ? ' · Players who won an Open championship/trophy are skipped here so medals go to the next eligible players.' : ''}
          </div>
        ` : ''}

        ${S.showPrizeEditor ? `
          <div style="margin-bottom:14px;padding:12px;border-radius:14px;background:var(--surface);border:1px solid var(--border);">
            <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
              <label class="tn-check" style="padding:4px 10px;border-radius:9999px;background:var(--surface-raised);border:1px solid var(--border);font-size:0.8rem;font-weight:700;">
                <input type="checkbox" id="tn-one-prize-toggle" ${S.draftOnePrize ? 'checked' : ''} /> One main prize per player
              </label>
              <div class="tn-row">
                <button type="button" class="tn-btn sm" data-action="add-award-top3">+ Top 1–3 (${esc(addTargetLabel)})</button>
                <button type="button" class="tn-btn sm" data-action="add-award">+ Add Prize</button>
                <button type="button" class="tn-btn primary sm" data-action="save-awards" ${S.busy ? 'disabled' : ''}>Save Prizes</button>
              </div>
            </div>

            ${filteredDraft.length === 0 ? `<div class="tn-empty">No prizes in <strong>${esc(addTargetLabel)}</strong> yet. Click <strong>+ Top 1–3 (${esc(addTargetLabel)})</strong> or <strong>+ Add Prize</strong>.</div>` : `
              <div style="display:flex;flex-direction:column;gap:7px;">
                ${filteredDraft.map(({ aw, idx: i }) => {
                  const selPlayer = aw.manualPlayerId ? players.find(p => p.id === aw.manualPlayerId) : null;
                  const rowKey = String(aw.id || i);
                  const isOpen = S.expandedAwardIds.includes(rowKey) || Boolean(aw.manualPlayerId) || Boolean(aw.allowWithdrawnOverride);
                  return `
                    <div class="tn-aw-row">
                      <div class="tn-aw-line">
                        <label class="tn-aw-field">
                          <span>Ord</span>
                          <input type="number" min="1" max="99" class="tn-input" value="${Number(aw.priority) || (i + 1)}" data-aw-field="priority" data-aw-idx="${i}" title="Priority order (1 fills first)" />
                        </label>
                        <label class="tn-aw-field">
                          <span>Place</span>
                          <input type="number" min="1" max="50" class="tn-input" value="${Number(aw.place) || 1}" data-aw-field="place" data-aw-idx="${i}" title="1st, 2nd, 3rd" />
                        </label>
                        <label class="tn-aw-field">
                          <span>Prize Name</span>
                          <input type="text" class="tn-input" value="${esc(aw.label || '')}" data-aw-field="label" data-aw-idx="${i}" placeholder="e.g., 1st Place · U-11" />
                        </label>
                        <label class="tn-aw-field">
                          <span>Category</span>
                          <select class="tn-input" data-aw-field="category" data-aw-idx="${i}">
                            <option value="">Open / All</option>
                            ${cats.map(c => `<option value="${esc(c)}" ${aw.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                          </select>
                        </label>
                        <label class="tn-aw-field">
                          <span>Gender</span>
                          <select class="tn-input" data-aw-field="gender" data-aw-idx="${i}">
                            <option value="ALL" ${(!aw.gender || aw.gender === 'ALL') ? 'selected' : ''}>Any</option>
                            <option value="F" ${aw.gender === 'F' ? 'selected' : ''}>Women</option>
                            <option value="M" ${aw.gender === 'M' ? 'selected' : ''}>Men</option>
                          </select>
                        </label>
                        <label class="tn-aw-field">
                          <span>Award</span>
                          <select class="tn-input" data-aw-field="awardType" data-aw-idx="${i}">
                            ${AWARD_TYPES.map(at => `<option value="${at.key}" ${(aw.awardType || 'trophy') === at.key ? 'selected' : ''}>${esc(at.label)}</option>`).join('')}
                          </select>
                        </label>
                        <div class="tn-aw-actions">
                          <button type="button" class="tn-btn sm" data-action="toggle-award-more" data-key="${esc(rowKey)}" title="Color, scope & special manual winner">${isOpen ? 'Less ▴' : 'More ▾'}</button>
                          <button type="button" class="tn-btn danger sm" data-action="del-award" data-idx="${i}" title="Remove prize">×</button>
                        </div>
                      </div>
                      ${isOpen ? `
                        <div class="tn-aw-extra">
                          <label class="tn-aw-field">
                            <span>Row Color</span>
                            <select class="tn-input" data-aw-field="color" data-aw-idx="${i}">
                              ${AWARD_COLORS.map(c => `<option value="${c.key}" ${aw.color === c.key ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
                            </select>
                          </label>
                          <label class="tn-aw-field">
                            <span>Applies To</span>
                            <select class="tn-input" data-aw-field="scope" data-aw-idx="${i}">
                              <option value="auto" ${(!aw.scope || aw.scope === 'auto') ? 'selected' : ''}>Auto (${t.tournamentMode === 'category' ? 'Per Category' : 'Overall'})</option>
                              <option value="overall" ${aw.scope === 'overall' ? 'selected' : ''}>Overall Only</option>
                              <option value="category" ${aw.scope === 'category' ? 'selected' : ''}>Per Category</option>
                            </select>
                          </label>
                          <label class="tn-aw-field">
                            <span>Special Manual Winner</span>
                            <select class="tn-input" data-aw-field="manualPlayerId" data-aw-idx="${i}">
                              <option value="">Auto Rank</option>
                              ${players.map(p => `<option value="${esc(p.id)}" ${aw.manualPlayerId === p.id ? 'selected' : ''}>Manual: ${esc(p.name)}${p.withdrawn ? ' (W/D)' : ''}</option>`).join('')}
                            </select>
                          </label>
                          ${selPlayer?.withdrawn ? `
                            <label class="tn-aw-field">
                              <span>Withdrawn Override Reason</span>
                              <div class="tn-row" style="gap:6px;flex-wrap:nowrap;">
                                <input type="checkbox" data-aw-field="allowWithdrawnOverride" data-aw-idx="${i}" ${aw.allowWithdrawnOverride ? 'checked' : ''} />
                                <input type="text" class="tn-input" value="${esc(aw.overrideReason || '')}" data-aw-field="overrideReason" data-aw-idx="${i}" placeholder="Required reason (logged)" />
                              </div>
                            </label>
                          ` : ''}
                        </div>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        ` : ''}

        <div class="tn-tablewrap">
          <table class="tn-table tn-standings-table">
            <thead>
              <tr>
                <th class="num">Ord</th>
                <th>Prize</th>
                <th>Category</th>
                <th>Award</th>
                <th>Winner</th>
                <th class="num">Open Rk</th>
                <th class="num">Pts</th>
              </tr>
            </thead>
            <tbody>
              ${filteredAssignments.length === 0 ? `<tr><td colspan="7" style="text-align:center;color:var(--text-secondary);padding:16px;">No prizes configured for <strong>${esc(addTargetLabel)}</strong> yet. Click <strong>Edit Prize Rules</strong> → <strong>+ Top 1–3 (${esc(addTargetLabel)})</strong> to add them.</td></tr>` : filteredAssignments.map(a => {
                const sp = a.spec || getAwardColorSpec(a.color);
                const rowCls = a.status === 'awarded' ? 'tn-award-row' : '';
                const rowSty = a.status === 'awarded' ? `background:${sp.bg};color:${sp.fg};` : '';
                return `<tr class="${rowCls}" style="${rowSty}">
                  <td class="num">${a.priority}</td>
                  <td><strong>${esc(a.label)}</strong></td>
                  <td><span class="tn-cat-chip">${esc(a.category || 'Overall')}</span></td>
                  <td>${esc(awardTypeLabel[a.awardType] || 'Trophy')}</td>
                  <td>${a.winner ? `<strong>${esc(a.winner.player.name)}</strong>${isFemalePlayer(a.winner.player) ? ' <span class="tn-w-badge">W</span>' : ''}${a.withdrawnOverride ? ` <span class="tn-rt">(Override: ${esc(a.overrideReason)})</span>` : ''}` : `<span class="tn-aw-not-awarded">Not awarded${a.reason ? ` · ${esc(a.reason)}` : ''}</span>`}</td>
                  <td class="num">${a.winner ? a.winner.rank : '—'}</td>
                  <td class="num">${a.winner ? a.winner.points : '—'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function arbitersTab() {
    const { tournament: t } = S.data;
    const cats = getTourCategories(t);
    const members = getStudents();
    const roleChips = [
      ['ALL', 'All'],
      ['coach', 'Coaches'],
      ['teacher', 'Teachers'],
      ['senior_player', 'Senior Players'],
      ['student', 'Players'],
      ['staff', 'Staff / CEO']
    ];
    const q = String(S.arbSearch || '').trim().toLowerCase();
    const filteredMembers = members.filter(m => {
      const mRoles = Array.isArray(m.roles) ? m.roles : [String(m.memberType || '').toLowerCase()];
      const roleOk = S.arbRoleFilter === 'ALL' || mRoles.includes(S.arbRoleFilter);
      if (!roleOk) return false;
      if (!q) return true;
      return `${m.name} ${m.phone || ''} ${m.email || ''} ${m.branchName || ''} ${m.memberType || ''}`.toLowerCase().includes(q);
    }).slice(0, 40);

    const allRoleDefs = OFFICIAL_ROLE_GROUPS.flatMap(g => g.roles.map(r => ({ ...r, group: g.group, groupLabel: g.label })));
    const curRoleDef = allRoleDefs.find(r => r.role === S.selectedOfficialRole) || allRoleDefs[0];
    const roleOptionsHtml = (selectedVal) => {
      const sel = String(selectedVal || '').trim();
      const known = allRoleDefs.some(r => r.role === sel);
      return `${sel && !known ? `<option value="${esc(sel)}" selected>${esc(sel)}</option>` : ''}` +
        OFFICIAL_ROLE_GROUPS.map(g =>
          `<optgroup label="${esc(g.label)}">${g.roles.map(r =>
            `<option value="${esc(r.role)}" ${r.role === sel ? 'selected' : ''}>${esc(r.role)}</option>`
          ).join('')}</optgroup>`
        ).join('');
    };

    const groupedRows = [];
    for (const g of OFFICIAL_ROLE_GROUPS) {
      const items = S.draftArbiters
        .map((a, idx) => ({ a, idx }))
        .filter(({ a }) => (a.group || getOfficialGroupForRole(a.role)) === g.group);
      if (items.length) groupedRows.push({ group: g.group, label: g.label, items });
    }

    return `
      <div class="tn-card">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
          <div>
            <h3 style="margin:0;">Arbiters, Organizing Officials &amp; Appeals Committee</h3>
            <p class="tn-meta" style="margin:2px 0 0;">Select an official category below, then pick from existing Coaches, Teachers, Senior Players, Students or Staff — or create a new external official. <b>Only categories you add</b> will appear in the system and on the Public Live link (with their contact number).</p>
          </div>
          <button type="button" class="tn-btn primary sm" data-action="save-arbiters" ${S.busy ? 'disabled' : ''}>Save Officials</button>
        </div>

        <div style="margin-bottom:14px;padding:12px;border-radius:10px;background:var(--surface-raised);border:1px solid var(--border);">
          <div class="tn-row" style="gap:8px;align-items:flex-end;flex-wrap:wrap;">
            <label class="tn-aw-field" style="min-width:220px;flex:1;">
              <span>Select Official Role / Category to Add</span>
              <select class="tn-input" id="tn-official-role-select" style="min-height:36px;">
                ${roleOptionsHtml(S.selectedOfficialRole)}
              </select>
            </label>
            <button type="button" class="tn-btn sm" data-action="toggle-arb-picker">${S.arbPickerOpen ? 'Hide System Picker' : '+ Pick from System'}</button>
            <button type="button" class="tn-btn sm" data-action="add-arbiter">+ Create New (${esc(S.selectedOfficialRole)})</button>
          </div>
          ${curRoleDef ? `<div class="tn-meta" style="margin-top:6px;font-size:0.76rem;"><strong>${esc(curRoleDef.groupLabel)} · ${esc(curRoleDef.role)}:</strong> ${esc(curRoleDef.desc)}</div>` : ''}
        </div>

        ${S.arbPickerOpen ? `
          <div style="margin-bottom:14px;padding:12px;border-radius:10px;background:var(--surface);border:1px solid var(--border);">
            <div class="tn-row" style="justify-content:space-between;margin-bottom:8px;gap:8px;">
              <div class="tn-filter-bar" style="margin:0;">
                ${roleChips.map(([k, lbl]) => `<button type="button" class="tn-filter-chip ${S.arbRoleFilter === k ? 'is-active' : ''}" data-action="arb-role-filter" data-role="${k}">${lbl}</button>`).join('')}
              </div>
              <input type="search" id="tn-arb-search" class="tn-input" style="max-width:260px;min-height:34px;" value="${esc(S.arbSearch || '')}" placeholder="Search name, phone, email, branch..." />
            </div>
            ${filteredMembers.length === 0 ? '<div class="tn-empty">No matching system members found.</div>' : `
              <div class="tn-arb-picker-list">
                ${filteredMembers.map(m => `
                  <div class="tn-arb-pick-item">
                    <div style="min-width:0;flex:1;">
                      <div style="font-weight:700;font-size:0.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.name)} <span class="tn-cat-chip">${esc(m.memberType || 'Member')}</span></div>
                      <div class="tn-meta" style="font-size:0.74rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.branchName || 'NCU')}${m.phone ? ` · ${esc(m.phone)}` : ' · No phone yet'}${m.email ? ` · ${esc(m.email)}` : ''}</div>
                    </div>
                    <button type="button" class="tn-btn sm primary" data-action="pick-arbiter" data-mid="${esc(m.id)}">+ Add as ${esc(S.selectedOfficialRole)}</button>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        ` : ''}

        ${S.draftArbiters.length === 0 ? '<div class="tn-empty">No officials added yet. Choose a role above (e.g., Chief Arbiter, Tournament Director, Secretary, Appeals Committee) and click <strong>+ Pick from System</strong> or <strong>+ Create New</strong>. Unadded categories stay completely hidden.</div>' : `
          <div style="display:flex;flex-direction:column;gap:14px;">
            ${groupedRows.map(grp => `
              <div>
                <div style="font-size:0.8rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:var(--text-secondary);margin-bottom:6px;">${esc(grp.label)} (${grp.items.length})</div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${grp.items.map(({ a, idx: i }) => {
                    const showBoards = isArbiterRole(a.role);
                    return `
                      <div class="tn-aw-row">
                        <div class="tn-arb-line">
                          <label class="tn-aw-field">
                            <span>Official Role</span>
                            <select class="tn-input" data-arb-field="role" data-arb-idx="${i}">
                              ${roleOptionsHtml(a.role || 'Chief Arbiter (CA)')}
                            </select>
                          </label>
                          <label class="tn-aw-field">
                            <span>Name</span>
                            <input type="text" class="tn-input" value="${esc(a.name || '')}" data-arb-field="name" data-arb-idx="${i}" placeholder="Full Name" />
                          </label>
                          <label class="tn-aw-field">
                            <span>Contact Number</span>
                            <input type="tel" class="tn-input" value="${esc(a.phone || '')}" data-arb-field="phone" data-arb-idx="${i}" placeholder="07X XXX XXXX" />
                          </label>
                          <label class="tn-aw-field">
                            <span>Arbiter Level</span>
                            <select class="tn-input" data-arb-field="title" data-arb-idx="${i}">
                              ${ARBITER_TITLE_LEVELS.map(ti => `<option value="${ti.key}" ${(a.title || '') === ti.key ? 'selected' : ''}>${esc(ti.label)}</option>`).join('')}
                            </select>
                          </label>
                          <label class="tn-aw-field">
                            <span>Email (Login &amp; Profile)</span>
                            <input type="email" class="tn-input" value="${esc(a.email || '')}" data-arb-field="email" data-arb-idx="${i}" placeholder="name@email.com" />
                          </label>
                          ${showBoards ? `
                            <label class="tn-aw-field">
                              <span>Category</span>
                              <select class="tn-input" data-arb-field="category" data-arb-idx="${i}">
                                <option value="">All / Open</option>
                                ${cats.map(c => `<option value="${esc(c)}" ${a.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                              </select>
                            </label>
                            <label class="tn-aw-field">
                              <span>From Bd</span>
                              <input type="number" min="1" class="tn-input" value="${esc(a.boardFrom || '')}" data-arb-field="boardFrom" data-arb-idx="${i}" placeholder="1" />
                            </label>
                            <label class="tn-aw-field">
                              <span>To Bd</span>
                              <input type="number" min="1" class="tn-input" value="${esc(a.boardTo || '')}" data-arb-field="boardTo" data-arb-idx="${i}" placeholder="10" />
                            </label>
                          ` : ''}
                          <button type="button" class="tn-btn danger sm" data-action="del-arbiter" data-idx="${i}" title="Remove official">×</button>
                        </div>
                        ${a.memberType ? `<div class="tn-meta" style="font-size:0.72rem;">Source: <strong>${esc(a.memberType)}</strong>${a.phone ? ` · Contact: <strong>${esc(a.phone)}</strong>` : ' · <em>Add contact number so players can reach this official</em>'}${a.email ? ` · Login: <strong>${esc(a.email)}</strong>` : ''}</div>` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  }

  function finishTab() {
    const { tournament: t, games } = S.data;
    const openGames = games.filter(g => !g.result).length;
    const finished = t.status === 'finished';
    const link = publicLink(t.id);
    return `
      <div class="tn-card">
        <h3>Public Results Publishing (Swiss-Manager Control)</h3>
        <p class="tn-meta" style="margin-top:0;">${t.publishedAt ? (t.hasUnpublishedChanges ? `Published on ${esc(new Date(t.publishedAt).toLocaleString())}, with <strong>unpublished local changes</strong> hidden from the public link.` : `Live &amp; up to date on the public link (published ${esc(new Date(t.publishedAt).toLocaleString())}).`) : 'Not published yet. All pairings, standings and edits stay PRIVATE in admin until you click <strong>Publish Results</strong>.'}</p>
        <div class="tn-row" style="margin-bottom:10px;">
          <button type="button" class="tn-btn publish" data-action="publish-results" ${S.busy ? 'disabled' : ''}>${t.publishedAt ? 'Publish Updated Results' : 'Publish Results'}</button>
          ${t.publishedAt ? `<button type="button" class="tn-btn danger" data-action="unpublish-results" ${S.busy ? 'disabled' : ''}>Unpublish (Hide)</button>` : ''}
          <input class="tn-input" style="max-width:420px" readonly value="${esc(link)}" id="tn-link">
          <button type="button" class="tn-btn" data-action="copy-link">Copy Link</button>
          <a class="tn-btn" href="${esc(link)}">Open Public View</a>
        </div>
      </div>

      <div class="tn-card">
        <h3>Tournament Backup &amp; Safety (Local JSON + Cloud D1)</h3>
        <p class="tn-meta" style="margin-top:0;">Download a complete backup of this tournament (metadata, categories, arbiters, awards, every player &amp; contact, every round &amp; result). Upload anytime to restore safely.</p>
        <div class="tn-row">
          <button type="button" class="tn-btn primary" data-action="download-backup">Download Tournament Backup (.json)</button>
          <label class="tn-btn" style="cursor:pointer;">
            Upload &amp; Restore Over This Tournament
            <input type="file" accept=".json,application/json" id="tn-restore-overwrite-file" style="display:none;" />
          </label>
          <label class="tn-btn" style="cursor:pointer;">
            Restore Backup as New Copy
            <input type="file" accept=".json,application/json" id="tn-restore-copy-file" style="display:none;" />
          </label>
        </div>
      </div>

      <div class="tn-card">
        <h3>Official A4 PDF Reports (FIDE Style)</h3>
        <div class="tn-row">
          <button type="button" class="tn-btn" data-action="pdf-standings">Final Standings PDF</button>
          <button type="button" class="tn-btn" data-action="pdf-awards">Awards &amp; Medals PDF</button>
          <button type="button" class="tn-btn" data-action="pdf-round" ${t.currentRound < 1 ? 'disabled' : ''}>Current Round Pairings PDF</button>
          <button type="button" class="tn-btn" data-action="pdf-players">Players &amp; Contacts PDF</button>
          <button type="button" class="tn-btn" data-action="trf" ${S.data.games.length ? '' : 'disabled'}>Download TRF16 (FIDE)</button>
        </div>
      </div>

      <div class="tn-card">
        <h3>Finish &amp; Update NCU Ratings</h3>
        ${finished ? `<div class="tn-notice ok" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;"><span>Finished! Results are locked and NCU ratings were calculated for all players.</span><button type="button" class="tn-btn sm" data-action="sync-ratings" ${S.busy ? 'disabled' : ''}>Re-Sync Ratings to Profiles</button></div>`
          : `<p class="tn-meta" style="margin-top:0">${openGames > 0 ? `${openGames} game${openGames > 1 ? 's' : ''} still need a result.` : 'All games have results. Finishing locks the results and updates NCU ratings.'}</p>
          <button type="button" class="tn-btn primary" data-action="finish" ${S.busy || openGames > 0 || t.currentRound < 1 ? 'disabled' : ''}>Finish Tournament</button>`}
      </div>

      <div class="tn-card">
        <h3>Delete Tournament (Super Admin Only · Automatic Backup)</h3>
        ${S.isSuperAdmin
          ? `<p class="tn-meta" style="margin-top:0;">Deleting removes all matches and player rows for this tournament (and rolls back rating changes if finished). A full backup is automatically saved to <strong>both Cloud D1 and your Desktop</strong> first.</p>
             <button type="button" class="tn-btn danger" data-action="open-delete" data-id="${esc(t.id)}" data-name="${esc(t.name)}" data-status="${esc(t.status)}" data-players="${Number(S.draft.length) || 0}">Backup &amp; Delete Tournament</button>`
          : `<p class="tn-meta" style="margin:0;">🔒 Only Super Admin (<strong>${TOURNAMENT_SUPER_ADMIN_EMAIL}</strong>) can delete tournaments. Branch Admins and Tournament Managers can create/manage everything else safely.</p>`
        }
      </div>`;
  }

  function deleteModalHtml() {
    if (!S.deleteTarget) return '';
    const dt = S.deleteTarget;
    return `
      <div class="tn-modal-backdrop" data-action="close-delete-bg">
        <div class="tn-modal" role="dialog" aria-modal="true" aria-label="Backup and Delete Tournament">
          <div class="tn-row" style="justify-content:space-between;">
            <h3 style="margin:0;color:var(--danger,#c02b22);">Backup &amp; Delete Tournament</h3>
            <button type="button" class="tn-btn sm" data-action="close-delete">Cancel</button>
          </div>
          <p style="margin:0;">You are about to delete <strong>${esc(dt.name)}</strong> (${dt.playerCount} players${dt.status === 'finished' ? ' · Finished — rating updates will be rolled back' : ''}).</p>
          <div class="tn-notice warn" style="margin:0;">
            Before deleting, the system will automatically:
            <ul style="margin:6px 0 0 18px;padding:0;">
              <li>Save a full snapshot to <strong>Cloud Backups</strong> (D1)</li>
              <li>Download a <strong>.json backup file</strong> to your Desktop</li>
              <li>Delete all matches, pairings, and player rows of this tournament</li>
            </ul>
          </div>
          <label class="tn-check" style="padding:10px 12px;border-radius:12px;background:var(--surface-raised);border:1px solid var(--border);font-weight:700;">
            <input type="checkbox" id="tn-delete-agree" ${S.deleteAgree ? 'checked' : ''} />
            I agree to automatically back up (Cloud + Desktop) and delete this tournament.
          </label>
          <div class="tn-row" style="justify-content:flex-end;">
            <button type="button" class="tn-btn" data-action="close-delete">Cancel</button>
            <button type="button" class="tn-btn danger primary" style="background:#b91c1c;color:#fff;border-color:#b91c1c;" data-action="confirm-delete" ${!S.deleteAgree || S.busy ? 'disabled' : ''}>Backup &amp; Delete</button>
          </div>
        </div>
      </div>
    `;
  }

  function mergeModalHtml() {
    if (!S.mergePlayerId) return '';
    const p = S.draft.find(x => String(x.id) === String(S.mergePlayerId));
    if (!p) return '';
    const members = getStudents();
    const selMember = S.mergeSelectedMid ? members.find(m => String(m.id) === String(S.mergeSelectedMid)) : null;

    if (selMember) {
      const fields = [
        ['name', 'Name', selMember.name || '', p.name || ''],
        ['club', 'Club / School', selMember.branchName || '', p.club || ''],
        ['birthDate', 'Date of Birth', selMember.dob || '', p.birthDate || ''],
        ['gender', 'Gender', selMember.gender || '', p.gender || ''],
        ['phone', 'Phone', selMember.phone || '', p.phone || ''],
        ['email', 'Email', selMember.email || '', p.email || ''],
        ['fideId', 'FIDE ID', selMember.fideId || '', p.fideId || ''],
        ['fideRating', 'FIDE Rating', selMember.fideRating ? String(selMember.fideRating) : '', p.fideRating ? String(p.fideRating) : '']
      ];
      return `
        <div class="tn-modal-backdrop" id="tn-merge-backdrop">
          <div class="tn-modal" style="max-width:720px;" role="dialog" aria-modal="true" aria-label="Compare and Merge Profiles">
            <div class="tn-row" style="justify-content:space-between;">
              <h3 style="margin:0;">Compare &amp; Merge Into One Profile</h3>
              <button type="button" class="tn-btn sm" data-action="merge-back">← Pick Different</button>
            </div>
            <p class="tn-meta" style="margin:0;">Choose which value to keep for each field (blanks auto-fill from the other profile). Merging keeps ALL tournament games intact and never overwrites external branch profiles.</p>
            <div class="tn-merge-compare">
              <strong style="font-size:0.74rem;text-transform:uppercase;color:var(--text-secondary);">Field</strong>
              <strong style="font-size:0.78rem;">Existing NCU Profile (${esc(selMember.memberType || 'Member')})</strong>
              <strong style="font-size:0.78rem;">Tournament / Excel Profile</strong>
              ${fields.map(([key, label, leftVal, rightVal]) => {
                const autoSide = (!leftVal && rightVal) ? 'right' : 'left';
                const picked = S.mergeChoices[key] || autoSide;
                return `
                  <span style="font-weight:700;font-size:0.8rem;">${esc(label)}</span>
                  <button type="button" class="tn-merge-opt ${picked === 'left' ? 'is-picked' : ''}" data-action="merge-pick-field" data-key="${key}" data-side="left"><span>${leftVal ? esc(leftVal) : '<em>(blank)</em>'}</span></button>
                  <button type="button" class="tn-merge-opt ${picked === 'right' ? 'is-picked' : ''}" data-action="merge-pick-field" data-key="${key}" data-side="right"><span>${rightVal ? esc(rightVal) : '<em>(blank)</em>'}</span></button>
                `;
              }).join('')}
            </div>
            <div class="tn-row" style="justify-content:flex-end;margin-top:8px;">
              <button type="button" class="tn-btn" data-action="close-merge">Cancel</button>
              <button type="button" class="tn-btn primary" data-action="do-merge" data-pid="${esc(p.id)}" data-mid="${esc(selMember.id)}" ${S.busy ? 'disabled' : ''}>Merge into One Profile</button>
            </div>
          </div>
        </div>
      `;
    }

    const q = S.mergeSearch.trim().toLowerCase();
    const autoMatches = findDuplicateCandidates(p, members, 6);
    const autoIds = new Set(autoMatches.map(m => m.member.id));
    const extraMatches = q
      ? members.filter(m => !autoIds.has(m.id) && [m.name, m.email, m.phone, m.studentNo, m.fideId, m.branchName].some(v => String(v || '').toLowerCase().includes(q))).slice(0, 12)
      : members.filter(m => !autoIds.has(m.id)).slice(0, 8);

    return `
      <div class="tn-modal-backdrop" id="tn-merge-backdrop">
        <div class="tn-modal" role="dialog" aria-modal="true" aria-label="Merge Tournament Player">
          <div class="tn-row" style="justify-content:space-between;">
            <h3 style="margin:0;">Merge "${esc(p.name)}" with NCU Member</h3>
            <button type="button" class="tn-btn sm" data-action="close-merge">Close</button>
          </div>
          <p class="tn-meta" style="margin:0;">Select the existing Student, Coach, Teacher, Senior Player or Staff profile to compare side-by-side and fill in any blanks.</p>
          <input type="search" class="tn-input" id="tn-merge-search" value="${esc(S.mergeSearch)}" placeholder="Search by name, phone, email, FIDE ID, or branch..." />
          ${autoMatches.length ? `<div class="tn-meta" style="font-weight:700;">Recommended Matches</div>` : ''}
          ${autoMatches.map(({ member, reasons }) => `
            <div class="tn-row" style="justify-content:space-between;padding:9px 11px;border-radius:12px;background:var(--input);border:1.5px solid #eab308;">
              <div>
                <strong>${esc(member.name)}</strong> <span class="tn-cat-chip">${esc(member.memberType || 'Member')}</span>
                <div class="tn-rt">${esc(member.branchName || 'NCU')} · Rtg ${member.rating || 1200}${member.fideId ? ` · FIDE ${esc(member.fideId)}` : ''} · <strong>${esc(reasons.join(', '))}</strong></div>
              </div>
              <button type="button" class="tn-btn primary sm" data-action="select-merge-member" data-mid="${esc(member.id)}">Compare &amp; Merge</button>
            </div>
          `).join('')}
          ${extraMatches.length ? `<div class="tn-meta" style="font-weight:700;margin-top:4px;">All NCU Members</div>` : ''}
          ${extraMatches.map(member => `
            <div class="tn-row" style="justify-content:space-between;padding:8px 11px;border-radius:12px;background:var(--input);border:1px solid var(--border);">
              <div>
                <strong>${esc(member.name)}</strong> <span class="tn-cat-chip">${esc(member.memberType || 'Member')}</span>
                <div class="tn-rt">${esc(member.branchName || 'NCU')} · Rtg ${member.rating || 1200}${member.phone ? ` · ${esc(member.phone)}` : ''}</div>
              </div>
              <button type="button" class="tn-btn sm" data-action="select-merge-member" data-mid="${esc(member.id)}">Compare</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function auditLogTab() {
    const rows = (S.auditLogs || []).map(l => `
      <tr>
        <td style="white-space:nowrap;font-size:0.78rem;">${esc(new Date(l.createdAt).toLocaleString())}</td>
        <td><strong>${esc(l.actor)}</strong></td>
        <td><span class="tn-cat-chip">${esc(l.action)}</span></td>
        <td style="font-size:0.8rem;">${esc(l.oldValue || '—')}</td>
        <td style="font-size:0.8rem;">${esc(l.newValue || '—')}</td>
      </tr>
    `).join('');
    return `<div class="tn-card">
      <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
        <h3 style="margin:0;">Audit Log (${S.auditLogs.length})</h3>
        <button type="button" class="tn-btn sm" data-action="refresh-audit" ${S.auditLoading ? 'disabled' : ''}>Refresh Log</button>
      </div>
      <p class="tn-meta" style="margin:0 0 10px;">Every result change, forfeit, redo, merge, publish, and override is logged with who, when, old value, and new value.</p>
      ${S.auditLoading ? '<div class="tn-empty">Loading audit logs...</div>' : (rows ? `<div class="tn-tablewrap"><table class="tn-table"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Old Value</th><th>New Value</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="tn-empty">No audit entries logged yet.</div>')}
    </div>`;
  }

  function managersTab() {
    const t = S.data?.tournament;
    const allMembers = getStudents() || [];
    const q = String(S.mgrSearch || '').toLowerCase().trim();
    const roleF = S.mgrRoleFilter || 'ALL';
    const pickedKeys = new Set((S.draftManagers || []).map(m => String(m.memberId || m.email || '').toLowerCase()));
    const candidates = allMembers.filter(m => {
      if (!m || !m.name) return false;
      const mt = String(m.memberType || '').toLowerCase();
      const roles = Array.isArray(m.roles) ? m.roles.map(r => String(r).toLowerCase()) : [];
      if (roleF === 'coach' && !mt.includes('coach') && !roles.includes('coach')) return false;
      if (roleF === 'senior' && !mt.includes('senior') && !roles.includes('senior_player')) return false;
      if (roleF === 'teacher' && !mt.includes('teacher') && !roles.includes('teacher')) return false;
      if (roleF === 'student' && !mt.includes('student') && !roles.includes('student')) return false;
      if (!q) return true;
      return `${m.name} ${m.email || ''} ${m.memberType || ''} ${m.branchName || ''}`.toLowerCase().includes(q);
    }).slice(0, 40);

    return `<div class="tn-card">
      <div class="tn-row" style="justify-content:space-between;align-items:flex-start;margin-bottom:10px;">
        <div>
          <h3 style="margin:0;">Tournament Managers (Full Manage Access · Cannot Delete)</h3>
          <p class="tn-meta" style="margin:4px 0 0;">Add existing <strong>Coaches, Senior Players, Teachers, or Students</strong> to manage this tournament (add players, pair rounds, enter results, publish). <strong>Nobody except Super Admin (${TOURNAMENT_SUPER_ADMIN_EMAIL}) can delete tournaments.</strong></p>
        </div>
        ${S.canCreate ? `<button type="button" class="tn-btn primary sm" data-action="save-managers" ${S.busy ? 'disabled' : ''}>Save Managers</button>` : ''}
      </div>

      ${(S.draftManagers || []).length === 0
        ? `<div class="tn-empty" style="margin-bottom:12px;">No extra managers assigned yet. Add a Coach, Senior Player, or Teacher below.</div>`
        : `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;margin-bottom:14px;">
            ${S.draftManagers.map((m, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:10px;background:var(--surface-raised);border:1px solid var(--border);">
                <div style="min-width:0;">
                  <div style="font-weight:700;font-size:0.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.name)}</div>
                  <div class="tn-meta" style="font-size:0.74rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.memberType || 'Manager')}${m.email ? ` · ${esc(m.email)}` : ''}</div>
                </div>
                ${S.canCreate ? `<button type="button" class="tn-btn danger sm" data-action="rm-manager" data-idx="${idx}">Remove</button>` : ''}
              </div>
            `).join('')}
          </div>`
      }

      ${S.canCreate ? `
        <div style="padding:12px;border-radius:10px;background:var(--surface-raised);border:1px solid var(--border);display:flex;flex-direction:column;gap:10px;">
          <div class="tn-row" style="gap:6px;flex-wrap:wrap;">
            ${[['ALL', 'All Members'], ['coach', 'Coaches'], ['senior', 'Senior Players'], ['teacher', 'Teachers'], ['student', 'Students']].map(([k, l]) =>
              `<button type="button" class="tn-filter-chip ${roleF === k ? 'is-active' : ''}" data-action="mgr-role-filter" data-role="${k}">${l}</button>`
            ).join('')}
            <input type="search" id="tn-mgr-search" class="tn-input" value="${esc(S.mgrSearch || '')}" placeholder="Search coach, senior player, teacher by name or email..." style="flex:1;min-width:210px;min-height:34px;" />
          </div>
          <div style="max-height:260px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:6px;">
            ${candidates.map(m => {
              const already = pickedKeys.has(String(m.id || '').toLowerCase()) || (m.email && pickedKeys.has(String(m.email).toLowerCase()));
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:8px;background:var(--input,#fff);border:1px solid var(--border);">
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:0.82rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.name)}</div>
                    <div class="tn-meta" style="font-size:0.71rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.memberType || 'Member')}${m.email ? ` · ${esc(m.email)}` : ' · No email'}</div>
                  </div>
                  <button type="button" class="tn-btn sm ${already ? '' : 'primary'}" data-action="add-manager-member" data-mid="${esc(m.id)}" ${already ? 'disabled' : ''}>${already ? 'Added' : '+ Add'}</button>
                </div>
              `;
            }).join('')}
          </div>
          <div class="tn-row" style="gap:6px;padding-top:8px;border-top:1px solid var(--border);">
            <input type="text" id="tn-mgr-manual-name" class="tn-input" placeholder="Manual manager name" style="flex:1;min-width:150px;min-height:34px;" />
            <input type="email" id="tn-mgr-manual-email" class="tn-input" placeholder="Gmail / login email *" style="flex:1.2;min-width:190px;min-height:34px;" />
            <button type="button" class="tn-btn sm" data-action="add-manager-manual">+ Add by Email</button>
          </div>
        </div>
      ` : ''}
    </div>`;
  }

  function settingsTab() {
    const { tournament: t, players, games } = S.data;
    const openGames = games.filter(g => !g.result).length;
    const subTabs = [
      ['details', 'Details'],
      ['arbiters', 'Arbiters & Officials'],
      ['managers', `Managers (${(S.draftManagers || []).length})`],
      ['publish', 'Publish & Backup'],
      ['audit', 'Audit Log']
    ];
    const subBody = S.settingsSubTab === 'arbiters'
      ? arbitersTab()
      : (S.settingsSubTab === 'managers' ? managersTab() : (S.settingsSubTab === 'publish' ? finishTab() : (S.settingsSubTab === 'audit' ? auditLogTab() : detailsForm(t))));
    return `
      <div class="tn-card" style="padding:12px 14px;">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:8px;">
          <strong style="font-size:0.9rem;">Tournament Quick Controls</strong>
          <span class="tn-rt">${players.length} players · Rd ${t.currentRound}/${t.roundsTotal} · ${openGames} open · ${t.pairingFormat === 'round_robin' ? 'Round Robin' : 'Swiss'} · ${t.publishedAt ? (t.hasUnpublishedChanges ? 'Unpublished changes' : 'Published') : 'Private'}</span>
        </div>
        <div class="tn-row" style="gap:6px;">
          <button type="button" class="tn-btn publish sm" data-action="publish-results" ${S.busy ? 'disabled' : ''}>${t.publishedAt ? 'Publish Updates' : 'Publish Live'}</button>
          ${t.publishedAt ? `<button type="button" class="tn-btn danger sm" data-action="unpublish-results" ${S.busy ? 'disabled' : ''}>Hide from Public</button>` : ''}
          <button type="button" class="tn-btn sm" data-action="copy-link">Copy Public Link</button>
          <button type="button" class="tn-btn sm" data-action="download-backup">Backup (.json)</button>
          ${S.canCreate ? `<button type="button" class="tn-btn sm" data-action="export-archive" ${S.busy ? 'disabled' : ''}>Archive All (.json)</button>` : ''}
          <button type="button" class="tn-btn sm" data-action="export-edit-excel" ${players.length ? '' : 'disabled'}>Export Excel (Edit)</button>
          <button type="button" class="tn-btn sm" data-action="trf" ${games.length ? '' : 'disabled'}>TRF16 (FIDE)</button>
          <button type="button" class="tn-btn sm" data-action="open-print-modal">Print / PDF</button>
          ${t.status !== 'finished' && t.currentRound > 0 && openGames === 0 ? `<button type="button" class="tn-btn primary sm" data-action="finish" ${S.busy ? 'disabled' : ''}>Finish &amp; Rate</button>` : ''}
          ${S.isSuperAdmin ? `<button type="button" class="tn-btn danger sm" data-action="open-delete" data-id="${esc(t.id)}" data-name="${esc(t.name)}" data-status="${esc(t.status)}" data-players="${Number(players.length) || 0}">Backup &amp; Delete</button>` : ''}
        </div>
      </div>
      <div class="tn-aw-tabs" style="margin-bottom:12px;border-bottom:1px solid var(--border);padding-bottom:10px;">
        ${subTabs.map(([k, l]) => `<button type="button" class="tn-filter-chip ${S.settingsSubTab === k ? 'is-active' : ''}" data-action="settings-subtab" data-subtab="${k}">${l}</button>`).join('')}
      </div>
      ${subBody}
    `;
  }

  function printModalHtml() {
    if (!S.showPrintModal || !S.data) return '';
    const { tournament: t } = S.data;
    const cats = getTourCategories(t);
    const maxR = Math.max(0, Number(t.currentRound) || 0);
    return `
      <div class="tn-modal-backdrop" data-action="close-print-modal-bg">
        <div class="tn-modal" role="dialog" aria-modal="true" aria-label="Print & Export">
          <div class="tn-row" style="justify-content:space-between;align-items:center;">
            <h3 style="margin:0;">Print &amp; Export (A4 PDF)</h3>
            <button type="button" class="tn-btn sm" data-action="close-print-modal">Close</button>
          </div>
          <p class="tn-meta" style="margin:0;">Choose exactly what you want to print. Each click downloads <strong>1</strong> clean PDF.</p>
          <div class="tn-grid" style="grid-template-columns:1fr 1fr;">
            <label class="tn-aw-field">
              <span>Category Filter</span>
              <select class="tn-input" id="tn-print-cat">
                <option value="ALL" ${S.catFilter === 'ALL' ? 'selected' : ''}>All Categories</option>
                ${cats.map(c => `<option value="${esc(c)}" ${S.catFilter === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </label>
            <label class="tn-aw-field">
              <span>Gender Filter</span>
              <select class="tn-input" id="tn-print-gender">
                <option value="ALL" ${S.genderFilter === 'ALL' ? 'selected' : ''}>All</option>
                <option value="F" ${S.genderFilter === 'F' ? 'selected' : ''}>Women (W)</option>
                <option value="M" ${S.genderFilter === 'M' ? 'selected' : ''}>Men</option>
              </select>
            </label>
          </div>
          ${maxR > 0 ? `
            <label class="tn-aw-field">
              <span>Round (for Pairings / Result Slips)</span>
              <select class="tn-input" id="tn-print-round">
                ${Array.from({ length: maxR }, (_, i) => i + 1).map(r => `<option value="${r}" ${r === S.round ? 'selected' : ''}>Round ${r}</option>`).join('')}
              </select>
            </label>
          ` : ''}
          <div style="display:flex;flex-direction:column;gap:8px;">
            <button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="standings"><span>Standings Table (A4 Landscape)</span><span class="tn-sm-ico">PDF</span></button>
            <button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="prize-sheet"><span>Ceremony Prize Sheet (A4 Portrait)</span><span class="tn-sm-ico">PDF</span></button>
            <button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="winners-standings"><span>Winners Standings (Highlighted)</span><span class="tn-sm-ico">PDF</span></button>
            ${maxR > 0 ? `
              <button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="arbiter-sheet"><span>Arbiter Marking Sheet (Blank W/B Result Boxes)</span><span class="tn-sm-ico">PDF</span></button>
              <button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="pairings"><span>Round Pairings Sheet (A4 Landscape)</span><span class="tn-sm-ico">PDF</span></button>
              <button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="slips"><span>Board Result Slips (8 per page, Signed)</span><span class="tn-sm-ico">PDF</span></button>
            ` : ''}
            <button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="roster"><span>Player List (with Contacts)</span><span class="tn-sm-ico">PDF</span></button>
            <button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="standings-contacts"><span>Standings with Phone &amp; Email</span><span class="tn-sm-ico">PDF</span></button>
            <div style="border-top:1px solid var(--border);margin:4px 0;padding-top:8px;font-size:0.78rem;font-weight:700;color:var(--text-secondary);">Excel Spreadsheets (.xlsx)</div>
            <button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="xlsx-ranking"><span>Ranking List (+ Age Category Sheets)</span><span class="tn-sm-ico">XLSX</span></button>
            ${maxR > 0 ? `<button type="button" class="tn-btn" style="justify-content:space-between;" data-action="print-choice" data-choice="xlsx-pairings"><span>Selected Round Pairings (+ Not Paired)</span><span class="tn-sm-ico">XLSX</span></button>` : ''}
            <button type="button" class="tn-btn primary" style="justify-content:space-between;" data-action="print-choice" data-choice="xlsx-full"><span>Complete Workbook (Ranking + Every Round Pairings)</span><span class="tn-sm-ico">XLSX</span></button>
          </div>
        </div>
      </div>
    `;
  }

  function healthStripHtml() {
    if (!S.data?.tournament) return '';
    const { tournament: t, players, games } = S.data;
    const h = auditTournamentHealth(t, players, games, getStudents(), S.draft);
    if (h.ok) return '';
    const hasBlockers = h.blockers.length > 0;
    const total = h.blockers.length + h.warnings.length;
    const open = S.healthExpanded || hasBlockers;
    const cls = hasBlockers ? 'tn-attn-banner' : 'tn-dup-banner';
    const items = [...h.blockers.map(x => ({ ...x, sev: 'BLOCKER' })), ...h.warnings.map(x => ({ ...x, sev: 'REVIEW' }))];
    return `
      <div class="${cls}" role="status" style="margin-bottom:12px;">
        <div class="tn-row" style="justify-content:space-between;align-items:center;">
          <strong style="font-size:0.86rem;">
            ${hasBlockers ? `⚠ Action Required Before Round 1 (${h.blockers.length} blocker${h.blockers.length > 1 ? 's' : ''}${h.warnings.length ? `, ${h.warnings.length} review` : ''})` : `Admin Review Check (${total} item${total > 1 ? 's' : ''} detected)`}
          </strong>
          <button type="button" class="tn-btn sm" data-action="toggle-health">${open ? 'Hide Details ▴' : 'Review Issues ▾'}</button>
        </div>
        ${open ? items.map(it => `
          <div class="tn-row" style="justify-content:space-between;background:var(--input,#fff);padding:7px 10px;border-radius:6px;border:1px solid var(--border);">
            <div style="font-size:0.82rem;">
              <span class="${it.sev === 'BLOCKER' ? 'tn-abs-badge' : 'tn-tie-badge'}" style="margin-right:6px;">${it.sev}</span>
              <strong>${esc(it.title)}</strong> — <span class="tn-rt">${esc(it.detail)}</span>
            </div>
            <button type="button" class="tn-btn sm ${it.sev === 'BLOCKER' ? 'primary' : ''}" data-action="tab" data-tab="${esc(it.fixTab || 'players')}">Review &amp; Fix</button>
          </div>
        `).join('') : ''}
      </div>
    `;
  }

  function detailView() {
    const { tournament: t } = S.data;
    const activeTab = (S.tab === 'arbiters' || S.tab === 'finish' || S.tab === 'details') ? 'settings' : S.tab;
    if (S.tab === 'arbiters') S.settingsSubTab = 'arbiters';
    if (S.tab === 'finish') S.settingsSubTab = 'publish';
    if (S.tab === 'details') S.settingsSubTab = 'details';

    const body = { players: playersTab, rounds: roundsTab, standings: standingsTab, awards: awardsTab, settings: settingsTab }[activeTab]();
    const pubPill = t.publishedAt
      ? (t.hasUnpublishedChanges ? '<span class="tn-pill unpublished">Unpublished</span>' : '<span class="tn-pill done">Published</span>')
      : '<span class="tn-pill unpublished">Private</span>';
    const smNav = [
      ['players', 'SP', `Players (${S.draft.length})`],
      ['rounds', 'A↔B', `Pairings (${t.currentRound}/${t.roundsTotal})`],
      ['standings', '1:0', 'Standings'],
      ['awards', 'PRZ', 'Prizes']
    ];
    const getPhotoForPlayer = (tp) => {
      if (!tp) return '';
      const pick = (m) => m?.photoUrl || m?.photoURL || m?.avatar || '';
      const list = getStudents() || [];
      if (tp.studentId) {
        const byId = list.find(m => String(m.id) === String(tp.studentId));
        if (pick(byId)) return pick(byId);
      }
      const fid = String(tp.fideId || '').replace(/[^\d]/g, '');
      if (fid) {
        const byFid = list.find(m => String(m.fideId || '').replace(/[^\d]/g, '') === fid);
        if (pick(byFid)) return pick(byFid);
      }
      const em = String(tp.email || '').trim().toLowerCase();
      if (em) {
        const byEm = list.find(m => String(m.email || '').trim().toLowerCase() === em);
        if (pick(byEm)) return pick(byEm);
      }
      const nk = String(tp.name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (nk) {
        const byNm = list.find(m => String(m.name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() === nk);
        if (pick(byNm)) return pick(byNm);
      }
      return '';
    };
    return `
      <div class="tn-sm-shell">
        <div class="tn-sm-titlebar">
          <div class="tn-sm-titleleft">
            <button type="button" class="tn-btn sm" data-action="back">← Events</button>
            <span class="tn-sm-name">${esc(t.name)}</span>
            <span class="tn-sm-meta">${tournamentMeta(t)}</span>
            ${statusPill(t)}
            ${pubPill}
          </div>
          <div class="tn-row" style="gap:6px;">
            ${t.publishedAt && t.isPublic !== false ? `<a class="tn-btn sm" href="${esc(publicLink(t.id))}">Live ↗</a>` : ''}
            <button type="button" class="tn-btn publish sm" data-action="publish-results" ${S.busy ? 'disabled' : ''}>${t.publishedAt ? (t.hasUnpublishedChanges ? 'Publish Changes' : 'Re-Publish') : 'Publish Results'}</button>
          </div>
        </div>
        <div class="tn-sm-bar" role="toolbar" aria-label="Tournament toolbar">
          ${smNav.map(([k, ico, lbl]) =>
            `<button type="button" class="tn-sm-btn" data-action="tab" data-tab="${k}" aria-current="${activeTab === k}"><span class="tn-sm-ico">${ico}</span><span>${esc(lbl)}</span></button>`
          ).join('')}
          ${!t.currentRound ? `<button type="button" class="tn-sm-btn" data-action="toggle-add-players" aria-expanded="${activeTab === 'players' && (S.showAddPlayers || S.draft.length === 0)}" title="Show or hide Add Players (Dropdown, Excel, Comma-Separated & Guest)"><span class="tn-sm-ico">+</span><span>Add Players ${activeTab === 'players' && (S.showAddPlayers || S.draft.length === 0) ? '▴' : '▾'}</span></button>` : ''}
          <span class="tn-sm-sep" aria-hidden="true"></span>
          <button type="button" class="tn-sm-btn tn-sm-print" data-action="open-print-modal" title="Print & Export PDFs"><span class="tn-sm-ico">PRT</span><span>Print</span></button>
          <button type="button" class="tn-sm-btn tn-sm-settings" data-action="tab" data-tab="settings" aria-current="${activeTab === 'settings'}" title="Details, Arbiters, Backup, Publish & Finish"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span>Settings</span></button>
        </div>
      </div>
      ${notice()}${nextStep()}${healthStripHtml()}${body}${printModalHtml()}${mergeModalHtml()}${deleteModalHtml()}${playerProfileModalHtml(S.viewingPlayerId, S.data.players, S.data.games, t, { clickableOpponents: true, showPrivateContact: true, getPhotoForPlayer })}`;
  }

  function draw() {
    container.innerHTML = `<div class="tn-page">${S.screen === 'list' ? listView() : detailView()}</div>`;
    if (S.screen === 'detail') saveUiState();
  }

  /* ----------------------------- file handlers ----------------------------- */
  async function handleRestoreFile(file, mode, targetId = '') {
    if (!file) return;
    try {
      const txt = await file.text();
      const json = JSON.parse(txt);
      const tName = json?.tournament?.name || 'Tournament';
      const pCount = Array.isArray(json?.players) ? json.players.length : 0;
      const gCount = Array.isArray(json?.games) ? json.games.length : 0;
      const msg = mode === 'overwrite'
        ? `Restore "${tName}" (${pCount} players, ${gCount} games) OVER this current tournament? Current data here will be replaced.`
        : `Restore "${tName}" (${pCount} players, ${gCount} games) as a new tournament copy?`;
      if (!confirm(msg)) return;
      await run(async () => {
        const res = await adminApi.restore({ ...json, mode, targetId });
        if (res?.restored?.tournament?.id) {
          S.data = res.restored;
          S.draft = S.data.players.map(p => ({ ...p }));
          S.screen = 'detail';
          S.tab = 'players';
          syncDraftMetaFromData();
          say('Tournament backup restored successfully!', 'ok');
        }
      });
    } catch (err) {
      say(`Invalid backup file: ${err?.message || 'Could not parse JSON.'}`);
      draw();
    }
  }

  container.addEventListener('change', async e => {
    if (e.target?.id === 'tn-excel-file') {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const insp = await inspectTournamentPlayersFile(file);
        if (!insp.rawRows.length) {
          say('No rows found in that Excel/CSV file.', 'warn');
        } else {
          S.excelInspection = insp;
          S.excelDateOrder = 'DMY';
          S.excelPreview = applyExcelMapping(insp, {
            mapping: insp.mapping,
            dateOrder: S.excelDateOrder,
            tournamentYear: getTourYear(S.data?.tournament),
            categories: getTourCategories(S.data?.tournament),
            categoryRanges: S.data?.tournament?.categoryRanges || [],
            mode: S.data?.tournament?.tournamentMode || 'open',
            existingMembers: getStudents(),
            existingPlayers: S.draft
          });
          say(`Loaded ${S.excelPreview.length} rows from ${file.name}. Verify column mapping${insp.ambiguousCount ? ` and ${insp.ambiguousCount} date format(s)` : ''}, then click Apply All.`, 'ok');
        }
      } catch (err) {
        say(`Could not read Excel file: ${err.message}`);
      }
      draw();
    } else if (e.target?.dataset?.excelColMap !== undefined) {
      const hdr = e.target.dataset.excelColMap;
      if (S.excelInspection) {
        S.excelInspection.mapping[hdr] = e.target.value || '';
        S.excelPreview = applyExcelMapping(S.excelInspection, {
          mapping: S.excelInspection.mapping,
          dateOrder: S.excelDateOrder,
          tournamentYear: getTourYear(S.data?.tournament),
          categories: getTourCategories(S.data?.tournament),
          categoryRanges: S.data?.tournament?.categoryRanges || [],
          mode: S.data?.tournament?.tournamentMode || 'open',
          existingMembers: getStudents(),
          existingPlayers: S.draft
        });
        draw();
      }
    } else if (e.target?.id === 'tn-excel-date-order') {
      S.excelDateOrder = e.target.value === 'MDY' ? 'MDY' : 'DMY';
      if (S.excelInspection) {
        S.excelPreview = applyExcelMapping(S.excelInspection, {
          mapping: S.excelInspection.mapping,
          dateOrder: S.excelDateOrder,
          tournamentYear: getTourYear(S.data?.tournament),
          categories: getTourCategories(S.data?.tournament),
          categoryRanges: S.data?.tournament?.categoryRanges || [],
          mode: S.data?.tournament?.tournamentMode || 'open',
          existingMembers: getStudents(),
          existingPlayers: S.draft
        });
        draw();
      }
    } else if (e.target?.dataset?.excelMatch !== undefined) {
      const idx = Number(e.target.dataset.excelMatch);
      if (S.excelPreview?.[idx]) S.excelPreview[idx].selectedMatchId = e.target.value || '';
    } else if (e.target?.id === 'tn-cr-import-file') {
      const files = Array.from(e.target.files || []); e.target.value = '';
      if (!files.length) return;
      try {
        S.busy = true; draw();
        S.crImport = await parseMultipleChessResultsFiles(files, getStudents());
        S.crImport.calcRatings = S.crImport.games.length > 0;
        say(`Loaded ${files.length === 1 ? `"${files[0].name}"` : `${files.length} files`} (${S.crImport.format}). Review details and click Import Tournament.`, 'ok');
      } catch (err) {
        say(err.message || 'Could not parse this Chess-Results file.', 'error');
      }
      S.busy = false; draw();
    } else if (e.target?.dataset?.crMatchIdx !== undefined) {
      const idx = Number(e.target.dataset.crMatchIdx);
      if (S.crImport?.players?.[idx]) S.crImport.players[idx].selectedMemberId = e.target.value || '';
    } else if (e.target?.id === 'tn-cr-name' && S.crImport) {
      S.crImport.tournament.name = e.target.value;
    } else if (e.target?.id === 'tn-cr-city' && S.crImport) {
      S.crImport.tournament.city = e.target.value;
    } else if (e.target?.id === 'tn-cr-date' && S.crImport) {
      S.crImport.tournament.startDate = e.target.value;
    } else if (e.target?.id === 'tn-cr-arbiter' && S.crImport) {
      S.crImport.tournament.arbiter = e.target.value;
    } else if (e.target?.id === 'tn-cr-tc' && S.crImport) {
      S.crImport.tournament.timeControl = e.target.value;
    } else if (e.target?.id === 'tn-cr-status' && S.crImport) {
      S.crImport.tournament.status = e.target.value;
    } else if (e.target?.id === 'tn-cr-calc-ratings' && S.crImport) {
      S.crImport.calcRatings = Boolean(e.target.checked);
    } else if (e.target?.id === 'tn-restore-list-file') {
      const f = e.target.files?.[0]; e.target.value = '';
      await handleRestoreFile(f, 'new');
    } else if (e.target?.id === 'tn-restore-copy-file') {
      const f = e.target.files?.[0]; e.target.value = '';
      await handleRestoreFile(f, 'new');
    } else if (e.target?.id === 'tn-restore-overwrite-file') {
      const f = e.target.files?.[0]; e.target.value = '';
      await handleRestoreFile(f, 'overwrite', S.data?.tournament?.id);
    } else if (e.target?.id === 'tn-delete-agree') {
      S.deleteAgree = Boolean(e.target.checked);
      draw();
    } else if (e.target?.id === 'tn-one-prize-toggle') {
      S.draftOnePrize = Boolean(e.target.checked);
      draw();
    } else if (e.target?.dataset?.awField) {
      const idx = Number(e.target.dataset.awIdx);
      const fld = e.target.dataset.awField;
      if (S.draftAwards[idx]) {
        if (fld === 'place' || fld === 'priority') S.draftAwards[idx][fld] = Number(e.target.value) || 1;
        else if (fld === 'allowWithdrawnOverride') S.draftAwards[idx][fld] = Boolean(e.target.checked);
        else S.draftAwards[idx][fld] = e.target.value;
        draw();
      }
    } else if (e.target?.id === 'tn-player-sort') {
      S.playerSort = e.target.value || 'sno';
      draw();
    } else if (e.target?.id === 'tn-standings-sort') {
      S.standingsSort = e.target.value || 'rank';
      draw();
    } else if (e.target?.id === 'tn-official-role-select') {
      S.selectedOfficialRole = e.target.value || 'Chief Arbiter (CA)';
      draw();
    } else if (e.target?.dataset?.arbField) {
      const idx = Number(e.target.dataset.arbIdx);
      const fld = e.target.dataset.arbField;
      if (S.draftArbiters[idx]) {
        S.draftArbiters[idx][fld] = e.target.value;
        if (fld === 'role') {
          S.draftArbiters[idx].group = getOfficialGroupForRole(e.target.value);
          draw();
        }
      }
    } else if (e.target?.id === 'tn-cover-upload' && e.target.files?.[0]) {
      try {
        S.draftCoverUrl = await compressCoverFile(e.target.files[0]);
        say('Cover image ready! Click Save Tournament / Save Details to apply.', 'ok');
      } catch (err) {
        say(err.message || 'Could not process cover image.');
      }
      draw();
    } else if (e.target?.dataset?.crField) {
      const idx = Number(e.target.dataset.crIdx);
      const fld = e.target.dataset.crField;
      if (S.draftCategoryRanges[idx]) {
        S.draftCategoryRanges[idx][fld] = e.target.value;
        if (fld === 'fromYear') S.draftCategoryRanges[idx].from = e.target.value ? `${e.target.value}-01-01` : '';
        if (fld === 'toYear') S.draftCategoryRanges[idx].to = e.target.value ? `${e.target.value}-12-31` : '';
        draw();
      }
    }
  }, sig);

  container.addEventListener('input', e => {
    if (e.target?.id === 'tn-player-search') {
      S.playerSearch = e.target.value || '';
      const pos = e.target.selectionStart;
      draw();
      const inp = document.getElementById('tn-player-search');
      if (inp) { inp.focus(); if (typeof pos === 'number') inp.setSelectionRange(pos, pos); }
    } else if (e.target?.id === 'tn-rating-search') {
      S.ratingQuery = e.target.value || '';
      const pos = e.target.selectionStart;
      draw();
      const inp = document.getElementById('tn-rating-search');
      if (inp) { inp.focus(); if (typeof pos === 'number') inp.setSelectionRange(pos, pos); }
    } else if (e.target?.id === 'tn-arb-search') {
      S.arbSearch = e.target.value || '';
      const pos = e.target.selectionStart;
      draw();
      const inp = document.getElementById('tn-arb-search');
      if (inp) { inp.focus(); if (typeof pos === 'number') inp.setSelectionRange(pos, pos); }
    } else if (e.target?.id === 'tn-mgr-search') {
      S.mgrSearch = e.target.value || '';
      const pos = e.target.selectionStart;
      draw();
      const inp = document.getElementById('tn-mgr-search');
      if (inp) { inp.focus(); if (typeof pos === 'number') inp.setSelectionRange(pos, pos); }
    } else if (e.target?.id === 'tn-merge-search') {
      S.mergeSearch = e.target.value || '';
      const pos = e.target.selectionStart;
      draw();
      const inp = document.getElementById('tn-merge-search');
      if (inp) { inp.focus(); if (typeof pos === 'number') inp.setSelectionRange(pos, pos); }
    } else if (e.target?.id === 'tn-delete-agree') {
      S.deleteAgree = Boolean(e.target.checked);
      draw();
    } else if (e.target?.id === 'tn-one-prize-toggle') {
      S.draftOnePrize = Boolean(e.target.checked);
      draw();
    } else if (e.target?.dataset?.awField) {
      const idx = Number(e.target.dataset.awIdx);
      const fld = e.target.dataset.awField;
      if (S.draftAwards[idx]) {
        if (fld === 'place' || fld === 'priority') S.draftAwards[idx][fld] = Number(e.target.value) || 1;
        else if (fld === 'allowWithdrawnOverride') S.draftAwards[idx][fld] = Boolean(e.target.checked);
        else S.draftAwards[idx][fld] = e.target.value;
      }
    } else if (e.target?.id === 'tn-player-sort') {
      S.playerSort = e.target.value || 'sno';
      draw();
    } else if (e.target?.id === 'tn-standings-sort') {
      S.standingsSort = e.target.value || 'rank';
      draw();
    } else if (e.target?.id === 'tn-official-role-select') {
      S.selectedOfficialRole = e.target.value || 'Chief Arbiter (CA)';
      draw();
    } else if (e.target?.dataset?.arbField) {
      const idx = Number(e.target.dataset.arbIdx);
      const fld = e.target.dataset.arbField;
      if (S.draftArbiters[idx]) {
        S.draftArbiters[idx][fld] = e.target.value;
        if (fld === 'role') {
          S.draftArbiters[idx].group = getOfficialGroupForRole(e.target.value);
          draw();
        }
      }
    } else if (e.target?.dataset?.crField) {
      const idx = Number(e.target.dataset.crIdx);
      const fld = e.target.dataset.crField;
      if (S.draftCategoryRanges[idx]) {
        S.draftCategoryRanges[idx][fld] = e.target.value;
        if (fld === 'fromYear') S.draftCategoryRanges[idx].from = e.target.value ? `${e.target.value}-01-01` : '';
        if (fld === 'toYear') S.draftCategoryRanges[idx].to = e.target.value ? `${e.target.value}-12-31` : '';
      }
    }
  }, sig);

  const formData = form => Object.fromEntries(new FormData(form).entries());

  container.addEventListener('submit', async e => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form;
    const d = formData(form);

    if (kind === 'details') {
      const normRanges = normalizeCategoryRanges(S.draftCategoryRanges || []);
      if (!normRanges.length) {
        say('Please configure at least one Age Category (Under 1 to Under 22 or Open) before saving.', 'error');
        draw();
        return;
      }
      await run(async () => {
        const categories = normRanges.map(r => r.name);
        const autoPrizes = Boolean(form.elements.autoCategoryPrizes?.checked);
        const existingAwards = S.screen === 'detail' ? S.draftAwards : DEFAULT_AWARDS;
        const payload = {
          ...d,
          categories,
          categoryRanges: normRanges,
          syncPlayerCategories: true,
          ...(autoPrizes ? { awards: buildAwardsForCategories(normRanges, existingAwards), onePrizePerPlayer: true } : {}),
          tournamentMode: d.tournamentMode === 'category' ? 'category' : 'open',
          pairingFormat: d.pairingFormat === 'round_robin' ? 'round_robin' : 'swiss',
          federation: String(d.federation || 'SRI').toUpperCase(),
          tiePolicy: ['start_no', 'playoff', 'shared'].includes(d.tiePolicy) ? d.tiePolicy : 'start_no',
          c07Virtual: Boolean(form.elements.c07Virtual?.checked),
          tiebreakIncludeBW: Boolean(form.elements.tiebreakIncludeBW?.checked),
          fideRated: Boolean(form.elements.fideRated?.checked),
          isPublic: Boolean(form.elements.isPublic?.checked),
          coverUrl: S.draftCoverUrl || '',
          startTime: String(d.startTime || '').trim(),
          id: S.data?.tournament?.id
        };
        const saved = await adminApi.save(payload);
        S.editing = false;
        if (S.screen === 'detail') { setData(saved); say('Tournament settings & age categories saved (players re-categorized automatically).', 'ok'); }
        else { await open(saved.tournament.id); }
      });
    } else if (kind === 'outsider') {
      const t = S.data?.tournament;
      const fromRanges = t?.categoryRanges?.length ? deriveCategoryFromRanges(d.birthDate, t.categoryRanges) : '';
      const autoCat = d.category || fromRanges || (t?.tournamentMode === 'category' ? deriveAgeCategory(d.birthDate, getTourYear(t), getTourCategories(t)) : 'Open');
      S.draft.push({
        id: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: d.name.trim(),
        studentId: '',
        category: autoCat,
        phone: (d.phone || '').trim(),
        email: (d.email || '').trim().toLowerCase(),
        club: (d.club || '').trim(),
        gender: d.gender || '',
        birthDate: d.birthDate || '',
        fideId: (d.fideId || '').trim(),
        fideRating: Number(d.fideRating) || 0,
        ratingBefore: 1200
      });
      form.reset();
      draw();
    } else if (kind === 'edit-player') {
      const pid = form.dataset.pid;
      const isTmp = String(pid || '').startsWith('tmp-');
      if (isTmp) {
        const tp = S.draft.find(x => String(x.id) === String(pid));
        if (tp) {
          tp.name = d.name.trim();
          tp.category = d.category || 'Open';
          tp.club = d.club.trim();
          tp.birthDate = d.birthDate || '';
          tp.gender = d.gender || '';
          tp.phone = (d.phone || '').trim();
          tp.email = (d.email || '').trim().toLowerCase();
          tp.fideId = (d.fideId || '').trim();
          tp.fideRating = Number(d.fideRating) || 0;
        }
        S.editingPlayerId = null;
        say('Tournament player updated.', 'ok');
        draw();
      } else {
        await run(async () => {
          setData(await adminApi.editPlayer(S.data.tournament.id, pid, {
            name: d.name.trim(),
            category: d.category || 'Open',
            club: d.club.trim(),
            birthDate: d.birthDate || '',
            gender: d.gender || '',
            phone: (d.phone || '').trim(),
            email: (d.email || '').trim().toLowerCase(),
            fideId: (d.fideId || '').trim(),
            fideRating: Number(d.fideRating) || 0
          }));
          S.editingPlayerId = null;
          say('Tournament player details updated (tournament only).', 'ok');
        });
      }
    }
  }, sig);

  container.addEventListener('click', async e => {
    if (e.target?.id === 'tn-merge-backdrop') { S.mergePlayerId = null; draw(); return; }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const t = S.data?.tournament;

    switch (a) {
      case 'home-tab':
        S.homeTab = ['ratings', 'backups'].includes(el.dataset.tab) ? el.dataset.tab : 'events';
        say(null);
        if (S.homeTab === 'ratings' && S.ratingsList.length === 0) await loadRatings();
        else if (S.homeTab === 'backups') await loadCloudBackups();
        else draw();
        break;
      case 'refresh-cloud-backups':
        await loadCloudBackups(); break;
      case 'restore-cloud-backup': {
        const snapId = el.dataset.snap, bName = el.dataset.name || 'Tournament';
        if (confirm(`Restore "${bName}" from Cloud Backup with all rounds, players & results?`)) {
          await run(async () => {
            const res = await adminApi.restoreCloudBackup(snapId);
            if (res?.restored?.tournament?.id) {
              setData(res.restored);
              S.screen = 'detail';
              S.tab = 'players';
              syncDraftMetaFromData();
              say(`Restored "${bName}" from Cloud Backup!`, 'ok');
            }
          });
        }
        break;
      }
      case 'download-cloud-backup': {
        const snapId = el.dataset.snap, bName = String(el.dataset.name || 'NCU_Tournament').replace(/[^\w-]+/g, '_');
        await run(async () => {
          const snap = await adminApi.downloadCloudBackup(snapId);
          downloadText(`${bName}_CLOUD_BACKUP.json`, JSON.stringify(snap, null, 2), 'application/json');
          say('Cloud backup JSON downloaded!', 'ok');
        });
        break;
      }
      case 'refresh-ratings': await loadRatings(); break;
      case 'boost-rating': await applyRatingChange({ studentId: el.dataset.sid, name: el.dataset.name, delta: Number(el.dataset.delta) || 10 }); break;
      case 'set-rating': {
        const val = Number(el.closest('tr')?.querySelector('.tn-rating-custom-inp')?.value);
        if (!Number.isFinite(val) || val < 100 || val > 3500) { say('Enter a valid rating between 100 and 3500.', 'warn'); draw(); break; }
        await applyRatingChange({ studentId: el.dataset.sid, name: el.dataset.name, newRating: val });
        break;
      }
      case 'boost-tp-rating': {
        const pid = el.dataset.pid, idx = Number(el.dataset.index), sid = el.dataset.sid || '', dVal = Number(el.dataset.delta) || 10;
        if (String(pid).startsWith('tmp-')) {
          if (S.draft[idx]) S.draft[idx].ratingBefore = Math.min(3500, Math.max(100, (Number(S.draft[idx].ratingBefore) || 1200) + dVal));
          if (sid) await applyRatingChange({ studentId: sid, name: el.dataset.name, delta: dVal });
          else { say(`Updated ${el.dataset.name || 'player'} draft rating (+${dVal}).`, 'ok'); draw(); }
        } else {
          await applyRatingChange({ tournamentId: t?.id, playerId: pid, studentId: sid || undefined, name: el.dataset.name, delta: dVal });
        }
        break;
      }
      case 'edit-tp-rating': {
        const pid = el.dataset.pid, idx = Number(el.dataset.index), sid = el.dataset.sid || '', cur = Number(el.dataset.cur) || 1200;
        const raw = prompt(`Set new NCU Rating for ${el.dataset.name || 'Player'} (current: ${cur}):`, String(cur));
        if (raw === null) break;
        const nextVal = Number(raw);
        if (!Number.isFinite(nextVal) || nextVal < 100 || nextVal > 3500) { say('Enter a valid rating between 100 and 3500.', 'warn'); draw(); break; }
        if (String(pid).startsWith('tmp-')) {
          if (S.draft[idx]) S.draft[idx].ratingBefore = Math.round(nextVal);
          if (sid) await applyRatingChange({ studentId: sid, name: el.dataset.name, newRating: Math.round(nextVal) });
          else { say(`Set ${el.dataset.name || 'player'} draft rating to ${Math.round(nextVal)}.`, 'ok'); draw(); }
        } else {
          await applyRatingChange({ tournamentId: t?.id, playerId: pid, studentId: sid || undefined, name: el.dataset.name, newRating: Math.round(nextVal) });
        }
        break;
      }
      case 'edit-tp-info': S.editingPlayerId = el.dataset.pid || null; draw(); break;
      case 'cancel-edit-tp': S.editingPlayerId = null; draw(); break;
      case 'open-merge': S.mergePlayerId = el.dataset.pid || null; S.mergeSearch = ''; S.mergeSelectedMid = null; S.mergeChoices = {}; draw(); break;
      case 'close-merge': S.mergePlayerId = null; S.mergeSelectedMid = null; S.mergeChoices = {}; draw(); break;
      case 'merge-back': S.mergeSelectedMid = null; S.mergeChoices = {}; draw(); break;
      case 'select-merge-member': S.mergeSelectedMid = el.dataset.mid || null; S.mergeChoices = {}; draw(); break;
      case 'merge-pick-field':
        S.mergeChoices[el.dataset.key] = el.dataset.side === 'right' ? 'right' : 'left';
        draw(); break;
      case 'do-merge': {
        const pid = el.dataset.pid, mid = el.dataset.mid;
        const member = getStudents().find(x => String(x.id) === String(mid));
        const p = S.draft.find(x => String(x.id) === String(pid));
        if (!member || !p) break;
        const pick = (key, leftVal, rightVal) => {
          const side = S.mergeChoices[key] || ((!leftVal && rightVal) ? 'right' : 'left');
          return side === 'right' ? (rightVal || leftVal || '') : (leftVal || rightVal || '');
        };
        const merged = {
          name: pick('name', member.name, p.name),
          club: pick('club', member.branchName, p.club),
          birthDate: pick('birthDate', member.dob, p.birthDate),
          gender: pick('gender', member.gender, p.gender),
          phone: pick('phone', member.phone, p.phone),
          email: pick('email', member.email, p.email),
          fideId: pick('fideId', member.fideId, p.fideId),
          fideRating: Number(pick('fideRating', member.fideRating ? String(member.fideRating) : '', p.fideRating ? String(p.fideRating) : '')) || 0
        };
        const isTmp = String(pid).startsWith('tmp-');
        if (isTmp) {
          p.studentId = member.id;
          Object.assign(p, merged);
          p.ratingBefore = Number(member.rating) || 1200;
          S.mergePlayerId = null; S.mergeSelectedMid = null; S.mergeChoices = {};
          say(`Merged into one profile ("${merged.name}"). Click Save Players to commit.`, 'ok');
          draw();
        } else {
          await run(async () => {
            setData(await adminApi.mergePlayer(t.id, pid, {
              memberId: member.id,
              memberName: merged.name,
              useMemberName: true,
              club: merged.club,
              fideId: merged.fideId,
              fideRating: merged.fideRating,
              gender: merged.gender,
              birthDate: merged.birthDate,
              phone: merged.phone,
              email: merged.email
            }));
            S.mergePlayerId = null; S.mergeSelectedMid = null; S.mergeChoices = {};
            say(`Merged into one profile ("${merged.name}")! All games & details kept intact.`, 'ok');
          });
        }
        break;
      }
      case 'delete-tp-player': {
        const pName = el.dataset.name || 'this player';
        if (confirm(`Delete "${pName}" from this tournament only?\n\nExternal Student / Coach profiles will NOT be affected.`)) {
          await run(async () => {
            setData(await adminApi.deletePlayer(t.id, el.dataset.pid));
            say(`Removed "${pName}" from this tournament only.`, 'ok');
          });
        }
        break;
      }
      case 'download-template': downloadTournamentPlayerTemplate(); break;
      case 'export-edit-excel': exportPlayersForEditExcel(t, S.draft); break;
      case 'export-archive':
        await run(async () => {
          const arc = await adminApi.archiveExport();
          downloadText(`NCU_ALL_TOURNAMENTS_ARCHIVE_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(arc, null, 2), 'application/json');
          say(`Downloaded full archive (${arc.count || 0} tournaments)!`, 'ok');
        });
        break;
      case 'refresh-audit':
        S.auditLoading = true; draw();
        try { S.auditLogs = (await adminApi.auditLogs(t.id)).logs || []; } catch (err) { say(err.message); }
        S.auditLoading = false; draw(); break;
      case 'merge-local': {
        const keepId = el.dataset.keep, dropId = el.dataset.drop;
        const kp = S.draft.find(x => x.id === keepId), dp = S.draft.find(x => x.id === dropId);
        if (!kp || !dp) break;
        if (confirm(`Merge "#${dp.startNo || '?'} ${dp.name}" into "#${kp.startNo || '?'} ${kp.name}"?\n\nAll games move cleanly to "${kp.name}". Blocked automatically if they played each other or in the same round.`)) {
          await run(async () => {
            setData(await adminApi.mergeLocalPlayers(t.id, keepId, { dropPlayerId: dropId }));
            say(`Merged "${dp.name}" into "${kp.name}" safely!`, 'ok');
          });
        }
        break;
      }
      case 'cycle-req-bye': {
        const pid = el.dataset.pid;
        const nextRdKey = String((Number(t.currentRound) || 0) + 1);
        const curMap = { ...(t.requestedByes || {}) };
        const rdMap = { ...(curMap[nextRdKey] || {}) };
        const curVal = rdMap[pid] || '';
        const nextVal = curVal === '' ? 'half-bye' : (curVal === 'half-bye' ? 'zero-bye' : '');
        if (nextVal) rdMap[pid] = nextVal;
        else delete rdMap[pid];
        curMap[nextRdKey] = rdMap;
        await run(async () => {
          setData(await adminApi.save({ id: t.id, name: t.name, requestedByes: curMap }));
          say(nextVal ? `Requested ${nextVal === 'half-bye' ? '½-point' : '0-point'} bye for Round ${nextRdKey}.` : `Cleared requested bye for Round ${nextRdKey}.`, 'ok');
        });
        break;
      }
      case 'cancel-excel': S.excelPreview = null; S.excelInspection = null; draw(); break;
      case 'confirm-excel': {
        const members = getStudents();
        let added = 0, updated = 0;
        for (const r of (S.excelPreview || [])) {
          if (r.isUpdate && r.playerId) {
            const idx = S.draft.findIndex(x => String(x.id) === String(r.playerId));
            if (idx >= 0) {
              Object.assign(S.draft[idx], {
                name: r.name, category: r.category, phone: r.phone, email: r.email,
                club: r.club, gender: r.gender, birthDate: r.birthDate,
                fideId: r.fideId, fideRating: Number(r.fideRating) || 0
              });
              updated++;
            }
            continue;
          }
          const matched = r.selectedMatchId ? members.find(m => String(m.id) === String(r.selectedMatchId)) : null;
          S.draft.push({
            id: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: r.name,
            studentId: matched ? matched.id : '',
            category: r.category || 'Open',
            phone: r.phone || matched?.phone || '',
            email: r.email || matched?.email || '',
            club: r.club || matched?.branchName || '',
            gender: r.gender || matched?.gender || '',
            birthDate: r.birthDate || matched?.dob || '',
            fideId: r.fideId || matched?.fideId || '',
            fideRating: Number(r.fideRating || matched?.fideRating) || 0,
            ratingBefore: matched ? (Number(matched.rating) || 1200) : 1200
          });
          added++;
        }
        S.excelPreview = null; S.excelInspection = null;
        say(`Excel applied: ${added} new player(s) added, ${updated} existing player(s) updated. Click "Save Players to Cloud" to persist.`, 'ok');
        draw();
        break;
      }
      case 'add-bulk-names': {
        const raw = document.getElementById('tn-bulk-names')?.value || '';
        const cat = document.getElementById('tn-bulk-cat')?.value || 'Open';
        const names = raw.split(/[,\n;]+/).map(s => s.trim()).filter(Boolean);
        if (!names.length) { say('Type one or more names separated by commas.', 'warn'); draw(); break; }
        names.forEach(nm => {
          S.draft.push({
            id: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: nm,
            studentId: '',
            category: cat,
            phone: '',
            email: '',
            club: '',
            gender: '',
            birthDate: '',
            fideId: '',
            fideRating: 0,
            ratingBefore: 1200
          });
        });
        say(`Added ${names.length} players! Edit details or Merge duplicates anytime, then click "Save Players to Cloud".`, 'ok');
        draw();
        break;
      }
      case 'close-cr-import':
        S.crImport = null; draw(); break;
      case 'close-cr-import-bg':
        if (e.target === el) { S.crImport = null; draw(); }
        break;
      case 'confirm-cr-import': {
        if (!S.crImport) break;
        const imp = S.crImport;
        const name = (container.querySelector('#tn-cr-name')?.value || imp.tournament.name || 'Imported Tournament').trim();
        const city = (container.querySelector('#tn-cr-city')?.value || imp.tournament.city || '').trim();
        const startDate = (container.querySelector('#tn-cr-date')?.value || imp.tournament.startDate || '').trim();
        const arbiter = (container.querySelector('#tn-cr-arbiter')?.value || imp.tournament.arbiter || '').trim();
        const timeControl = (container.querySelector('#tn-cr-tc')?.value || imp.tournament.timeControl || '').trim();
        const status = container.querySelector('#tn-cr-status')?.value || imp.tournament.status || 'finished';
        const calcRatings = Boolean(container.querySelector('#tn-cr-calc-ratings')?.checked ?? imp.calcRatings);
        run(async () => {
          const payload = {
            mode: 'new',
            appendCopyLabel: false,
            resolveRatings: calcRatings,
            calculateRatings: calcRatings && status === 'finished',
            tournament: { ...imp.tournament, name, city, startDate, endDate: imp.tournament.endDate || startDate, arbiter, timeControl, status },
            players: imp.players.map(p => ({
              id: p.id, startNo: p.startNo, name: p.name, studentId: p.selectedMemberId || '',
              club: p.club, gender: p.gender, birthDate: p.birthDate, category: p.category || 'Open',
              phone: p.phone || '', email: p.email || '', fideId: p.fideId || '', fideRating: p.fideRating || 0, fideTitle: p.fideTitle || ''
            })),
            games: imp.games
          };
          const res = await adminApi.restore(payload);
          if (onRatingUpdated && Array.isArray(res?.ratingUpdates)) {
            res.ratingUpdates.forEach(u => onRatingUpdated(u));
          }
          S.crImport = null;
          if (res?.restored?.tournament?.id) {
            await open(res.restored.tournament.id);
            say(`Imported "${name}" (${res.restored.players.length} players, ${res.restored.games.length} games${res.ratingUpdates?.length ? `, ${res.ratingUpdates.length} profiles rated` : ''})!`, 'ok');
          } else {
            await loadList();
          }
        });
        break;
      }
      case 'new':
        if (!S.canCreate) { say('Only admins and branch admins can create new tournaments.'); draw(); break; }
        S.draftCoverUrl = '';
        S.draftManagers = [];
        S.draftCategoryRanges = DEFAULT_CATEGORY_RANGES.map(r => ({ ...r }));
        S.editing = true; draw(); break;
      case 'clear-cover':
        S.draftCoverUrl = ''; draw(); break;
      case 'mgr-role-filter':
        S.mgrRoleFilter = el.dataset.role || 'ALL'; draw(); break;
      case 'add-manager-member': {
        const mid = el.dataset.mid;
        const m = (getStudents() || []).find(x => String(x.id) === String(mid));
        if (!m) break;
        if (!S.draftManagers.some(x => String(x.memberId) === String(m.id) || (m.email && x.email && x.email.toLowerCase() === m.email.toLowerCase()))) {
          S.draftManagers.push({
            memberId: String(m.id),
            memberType: String(m.memberType || 'Member'),
            name: String(m.name || ''),
            email: String(m.email || '').toLowerCase().trim(),
            phone: String(m.phone || ''),
            photoUrl: String(m.photoUrl || '')
          });
        }
        draw(); break;
      }
      case 'add-manager-manual': {
        const nm = document.getElementById('tn-mgr-manual-name')?.value?.trim() || '';
        const em = document.getElementById('tn-mgr-manual-email')?.value?.trim().toLowerCase() || '';
        if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
          say('Please enter a valid login email address for the manager.'); draw(); break;
        }
        if (!S.draftManagers.some(x => x.email && x.email.toLowerCase() === em)) {
          S.draftManagers.push({ memberId: '', memberType: 'Manager', name: nm || em.split('@')[0], email: em, phone: '', photoUrl: '' });
        }
        draw(); break;
      }
      case 'rm-manager':
        S.draftManagers.splice(Number(el.dataset.idx), 1); draw(); break;
      case 'save-managers':
        if (!t) break;
        await run(async () => {
          setData(await adminApi.save({ id: t.id, name: t.name, managers: S.draftManagers }));
          say('Tournament managers saved! Assigned users can now manage this tournament (except Delete).', 'ok');
        });
        break;
      case 'cancel-new': S.editing = false; draw(); break;
      case 'add-cat-range': {
        const used = new Set((S.draftCategoryRanges || []).map(r => String(r.name || '').toLowerCase()));
        const nextOpt = UNDER_AGE_OPTIONS.find(o => !used.has(o.toLowerCase())) || 'Under 15';
        S.draftCategoryRanges.push({ name: nextOpt, fromYear: '', toYear: '', from: '', to: '' });
        draw(); break;
      }
      case 'del-cat-range': {
        const idx = Number(el.dataset.idx);
        if ((S.draftCategoryRanges || []).length > 1 && idx >= 0) {
          S.draftCategoryRanges.splice(idx, 1);
          draw();
        }
        break;
      }
      case 'open': open(el.dataset.id); break;
      case 'back': S.screen = 'list'; S.data = null; clearUiState(); say(null); loadList(); break;
      case 'tab': S.tab = el.dataset.tab; say(null); draw(); break;
      case 'toggle-add-players':
        if (S.tab !== 'players') {
          S.tab = 'players';
          S.showAddPlayers = true;
        } else {
          S.showAddPlayers = !S.showAddPlayers;
        }
        say(null); draw(); break;
      case 'close-add-players':
        S.showAddPlayers = false; draw(); break;
      case 'pick-round': S.round = Number(el.dataset.round); draw(); break;
      case 'standings-round': S.standingsRound = Number(el.dataset.round) || 0; draw(); break;
      case 'round-cat': S.roundCatFilter = el.dataset.cat || 'ALL'; draw(); break;
      case 'cat-filter': S.catFilter = el.dataset.cat || 'ALL'; draw(); break;
      case 'letter-filter': S.letterFilter = el.dataset.letter || 'ALL'; draw(); break;
      case 'clear-player-search': S.playerSearch = ''; S.letterFilter = 'ALL'; draw(); break;
      case 'pdf-prize-sheet':
        exportPrizeSheetPdf({ ...t, awards: S.draftAwards, onePrizePerPlayer: S.draftOnePrize }, S.data.players, S.data.games);
        break;
      case 'gender-filter': S.genderFilter = el.dataset.gender || 'ALL'; draw(); break;
      case 'awards-filter': S.awardsFilter = el.dataset.val || 'ALL'; draw(); break;
      case 'go-finish': S.tab = 'finish'; draw(); break;
      case 'copy-link':
        try { await navigator.clipboard.writeText(publicLink(t.id)); say('Public link copied!', 'ok'); }
        catch { document.getElementById('tn-link')?.select(); say('Press Ctrl+C to copy the link.', 'warn'); }
        draw(); break;
      case 'add-student': {
        const id = document.getElementById('tn-student')?.value;
        const s = getStudents().find(x => x.id === id);
        if (!s) break;
        const fromRanges = t?.categoryRanges?.length ? deriveCategoryFromRanges(s.dob, t.categoryRanges) : '';
        const autoCat = fromRanges || (t?.tournamentMode === 'category' ? deriveAgeCategory(s.dob, getTourYear(t), getTourCategories(t)) : 'Open');
        S.draft.push({
          id: `tmp-${Date.now()}`,
          name: s.name,
          studentId: s.id,
          category: autoCat,
          phone: s.phone || '',
          email: s.email || '',
          club: s.branchName || 'NCU',
          gender: s.gender || '',
          birthDate: s.dob || '',
          fideId: s.fideId || '',
          fideRating: Number(s.fideRating || s.classicalRating) || 0,
          ratingBefore: Number(s.rating) || 1200
        });
        draw(); break;
      }
      case 'remove-player': S.draft.splice(Number(el.dataset.index), 1); draw(); break;
      case 'save-players':
        run(async () => {
          const saved = await adminApi.savePlayers(t.id, S.draft);
          setData(saved);
          const carried = (saved?.players || []).filter(p => (Number(p.gamesBefore) || 0) > 0 || Number(p.ratingBefore) !== 1200).length;
          say(carried > 0
            ? `Players saved! ${carried} returning player(s) carried over their previous NCU rating.`
            : 'Players saved to Cloud D1!', 'ok');
        });
        break;
      case 'withdraw': {
        const p = S.data.players.find(x => x.id === el.dataset.id);
        run(async () => setData(await adminApi.withdraw(t.id, p.id, !p.withdrawn)));
        break;
      }
      case 'toggle-health': S.healthExpanded = !S.healthExpanded; draw(); break;
      case 'make-round':
        run(async () => {
          const round = t.currentRound + 1;
          if (round === 1) {
            const h = auditTournamentHealth(t, S.data.players, S.data.games, getStudents(), S.draft);
            if (h.blockers.length > 0) {
              S.tab = 'players';
              S.healthExpanded = true;
              throw new Error(`Cannot start Round 1 yet — fix ${h.blockers.length} blocker(s) first: ${h.blockers.map(b => b.title).join(' · ')}`);
            }
          }
          const reqByes = t.requestedByes?.[String(round)] || {};
          const res = t.pairingFormat === 'round_robin'
            ? generateRoundRobinRound(S.data.players, round)
            : (t.tournamentMode === 'category'
                ? generateCategorySwissRound(S.data.players, S.data.games, round, getTourCategories(t))
                : generateSwissRound(S.data.players, S.data.games, round, { requestedByes: reqByes }));
          if (!res.pairings.length) throw new Error(res.warnings[0] || 'Could not create pairings.');
          setData(await adminApi.saveRound(t.id, round, res.pairings));
          S.tab = 'rounds'; S.round = round;
          if (res.warnings?.length) say(res.warnings.join(' '), 'warn');
          else say(`Round ${round} (${t.pairingFormat === 'round_robin' ? 'Round Robin' : 'Swiss'}) pairings created!`, 'ok');
        });
        break;
      case 'undo-round': {
        const enteredCount = S.data.games.filter(g => g.round === S.round && g.result && !['bye', 'half-bye', 'zero-bye'].includes(g.result)).length;
        const warnExtra = enteredCount > 0
          ? `\nWARNING: Round ${S.round} already has ${enteredCount} result(s) entered — they will be cleared.\n`
          : '\n';
        const typed = prompt(
          `Delete Round ${S.round} (works even after publishing).\n` +
          `A full backup JSON will download automatically first.${warnExtra}` +
          `Type REDO to confirm deleting Round ${S.round}:`
        );
        if (String(typed || '').trim().toUpperCase() !== 'REDO') {
          if (typed !== null) say('Cancelled: you must type REDO exactly to delete a round.', 'warn');
          draw(); break;
        }
        run(async () => {
          const removedRd = S.round;
          try {
            const snap = await adminApi.backup(t.id);
            const safe = String(t.name || 'NCU_Tournament').replace(/[^\w-]+/g, '_');
            downloadText(`${safe}_BEFORE_REDO_R${removedRd}.json`, JSON.stringify(snap, null, 2), 'application/json');
          } catch (_) {}
          setData(await adminApi.removeRound(t.id, removedRd, {
            note: `Pairings revised (Round ${removedRd} redone)`,
            force: enteredCount > 0
          }));
          S.round = Math.max(1, S.data.tournament.currentRound);
          say(`Round ${removedRd} deleted (backup downloaded). Edit Round ${S.round} results if needed, click Create Round ${removedRd}, then click Publish Changes to update the live link.`, 'ok');
        });
        break;
      }
      case 'result': {
        const g = S.data.games.find(x => x.id === el.dataset.game);
        const next = g.result === el.dataset.result ? '' : el.dataset.result;
        if (g.round < t.currentRound) {
          const latestRound = t.currentRound;
          const nextRoundStarted = S.data.games.some(x => x.round === latestRound && x.result && x.result !== 'bye');
          if (!nextRoundStarted) {
            const wantRepair = confirm(
              `Round ${latestRound} is already paired, and NO game in Round ${latestRound} has started yet.\n\n` +
              `Click OK to "Correct & Re-Pair Round ${latestRound}" (downloads backup first, updates Round ${g.round}, deletes Round ${latestRound}, and pairs again).\n` +
              `Click Cancel to keep Round ${latestRound} pairings and only update this result.`
            );
            if (wantRepair) {
              run(async () => {
                try {
                  const snap = await adminApi.backup(t.id);
                  const safe = String(t.name || 'NCU_Tournament').replace(/[^\w-]+/g, '_');
                  downloadText(`${safe}_BEFORE_REPAIR_R${latestRound}.json`, JSON.stringify(snap, null, 2), 'application/json');
                } catch (_) {}
                await adminApi.removeRound(t.id, latestRound, { note: `Pairings revised after Round ${g.round} correction` });
                const afterRes = await adminApi.setResult(t.id, g.id, next, { revisedNote: `Result corrected in Round ${g.round} — Round ${latestRound} re-paired` });
                const pairRes = afterRes.tournament.tournamentMode === 'category'
                  ? generateCategorySwissRound(afterRes.players, afterRes.games, latestRound, getTourCategories(afterRes.tournament))
                  : generateSwissRound(afterRes.players, afterRes.games, latestRound);
                if (!pairRes.pairings.length) {
                  setData(afterRes);
                  say(`Updated Round ${g.round} & deleted Round ${latestRound}, but could not auto-pair: ${pairRes.warnings?.[0] || 'Check results.'}`, 'warn');
                  return;
                }
                setData(await adminApi.saveRound(t.id, latestRound, pairRes.pairings));
                S.round = latestRound;
                say(`Corrected Round ${g.round} and re-paired Round ${latestRound}! Public page shows "Pairings revised".`, 'ok');
              });
              break;
            }
          } else {
            if (!confirm(`Round ${latestRound} has ALREADY started.\n\nCorrect Round ${g.round} result and KEEP Round ${latestRound} pairings?`)) break;
          }
          run(async () => {
            setData(await adminApi.setResult(t.id, g.id, next, { revisedNote: `Result corrected in Round ${g.round} (pairings kept)` }));
            say(`Result updated in Round ${g.round}; Round ${latestRound} pairings kept.`, 'ok');
          });
          break;
        }
        run(async () => {
          const updated = await adminApi.setResult(t.id, g.id, next);
          setData(updated);
          const absIds = getForfeitAbsentIds(g, next);
          if (absIds.length) {
            const absNames = absIds.map(id => updated.players.find(x => x.id === id)?.name || 'Player').join(' & ');
            say(`Recorded ${next.replace('-', '–')}. Marked ${absNames} as Absent — moved to "Not paired" for upcoming rounds. Click "Return" if they arrive later.`, 'warn');
          } else if (getForfeitAbsentIds(g, g.result).length && !absIds.length) {
            say(`Forfeit cleared/updated — player restored to active pairings.`, 'ok');
          }
        });
        break;
      }
      case 'view-player':
        S.viewingPlayerId = el.dataset.playerId || null;
        draw(); break;
      case 'close-player-modal':
        S.viewingPlayerId = null;
        draw(); break;
      case 'close-player-modal-bg':
        if (e.target === el) { S.viewingPlayerId = null; draw(); }
        break;
      case 'publish-results': {
        const h = auditTournamentHealth(t, S.data.players, S.data.games, getStudents(), S.draft);
        const warnLines = [...h.blockers, ...h.warnings].map(x => `• ${x.title}`).join('\n');
        const msg = warnLines
          ? `Admin Review Alerts detected:\n${warnLines}\n\nPublish current pairings, standings and player results to the public link anyway?`
          : 'Publish current pairings, standings and player results to the public link?';
        if (confirm(msg)) {
          run(async () => { setData(await adminApi.publish(t.id)); say('Results published to the public live link!', 'ok'); });
        }
        break;
      }
      case 'unpublish-results':
        if (confirm('Hide this tournament from the public live link? It will stay safely in admin.')) {
          run(async () => { setData(await adminApi.unpublish(t.id)); say('Tournament unpublished (now private in admin).', 'ok'); });
        }
        break;
      case 'prize-tab':
        S.prizeEditTab = el.dataset.tab || 'ALL';
        draw(); break;
      case 'toggle-prize-editor':
        S.showPrizeEditor = !S.showPrizeEditor;
        draw(); break;
      case 'settings-subtab':
        S.settingsSubTab = el.dataset.subtab || 'details';
        S.tab = 'settings';
        if (S.settingsSubTab === 'audit' && t?.id) {
          S.auditLoading = true; draw();
          try { S.auditLogs = (await adminApi.auditLogs(t.id)).logs || []; } catch (err) { say(err.message); }
          S.auditLoading = false;
        }
        draw(); break;
      case 'open-print-modal':
        S.showPrintModal = true;
        draw(); break;
      case 'close-print-modal':
        S.showPrintModal = false;
        draw(); break;
      case 'close-print-modal-bg':
        if (e.target === el) { S.showPrintModal = false; draw(); }
        break;
      case 'print-choice': {
        const ch = el.dataset.choice;
        const pCat = container.querySelector('#tn-print-cat')?.value || S.catFilter;
        const pGen = container.querySelector('#tn-print-gender')?.value || S.genderFilter;
        const pRnd = Number(container.querySelector('#tn-print-round')?.value) || S.round;
        const tWithAwards = { ...t, awards: S.draftAwards, onePrizePerPlayer: S.draftOnePrize };
        const stGames = S.standingsRound > 0 ? S.data.games.filter(g => (Number(g.round) || 0) <= S.standingsRound) : S.data.games;
        const tForSt = S.standingsRound > 0 ? { ...tWithAwards, currentRound: S.standingsRound } : tWithAwards;
        S.showPrintModal = false;
        draw();
        if (ch === 'standings') exportStandingsPdf(tForSt, S.data.players, stGames, { categoryFilter: pCat, genderFilter: pGen });
        if (ch === 'prize-sheet') exportPrizeSheetPdf(tWithAwards, S.data.players, S.data.games);
        if (ch === 'winners-standings') exportStandingsPdf(tForSt, S.data.players, stGames, { categoryFilter: pCat, genderFilter: pGen, awardsOnly: true });
        if (ch === 'arbiter-sheet') exportArbiterMarkingSheetPdf(t, S.data.players, S.data.games, pRnd, pCat);
        if (ch === 'pairings') exportRoundPairingsPdf(t, S.data.players, S.data.games, pRnd, pCat);
        if (ch === 'slips') exportResultSlipsPdf(t, S.data.players, S.data.games, pRnd, pCat);
        if (ch === 'roster') exportPlayersRosterPdf(t, S.draft);
        if (ch === 'standings-contacts') exportStandingsPdf(tForSt, S.data.players, stGames, { categoryFilter: pCat, genderFilter: pGen, includeContacts: true });
        if (ch === 'xlsx-ranking') exportRankingListExcel(tWithAwards, S.data.players, S.data.games, { categoryFilter: pCat, genderFilter: pGen, upToRound: S.standingsRound || 0 });
        if (ch === 'xlsx-pairings') exportRoundPairingsExcel(tWithAwards, S.data.players, S.data.games, pRnd, { categoryFilter: pCat });
        if (ch === 'xlsx-full') exportFullTournamentExcel(tWithAwards, S.data.players, S.data.games, { categoryFilter: pCat, genderFilter: pGen });
        break;
      }
      case 'excel-ranking':
        exportRankingListExcel({ ...t, awards: S.draftAwards, onePrizePerPlayer: S.draftOnePrize }, S.data.players, S.data.games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter, upToRound: S.standingsRound || 0 });
        break;
      case 'pdf-standings-dob': {
        const stGames = S.standingsRound > 0 ? S.data.games.filter(g => (Number(g.round) || 0) <= S.standingsRound) : S.data.games;
        const tForSt = { ...t, awards: S.draftAwards, onePrizePerPlayer: S.draftOnePrize, ...(S.standingsRound > 0 ? { currentRound: S.standingsRound } : {}) };
        exportStandingsPdf(tForSt, S.data.players, stGames, { categoryFilter: S.catFilter, genderFilter: S.genderFilter, includeDob: true });
        break;
      }
      case 'excel-ranking-dob':
        exportRankingListExcel({ ...t, awards: S.draftAwards, onePrizePerPlayer: S.draftOnePrize }, S.data.players, S.data.games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter, upToRound: S.standingsRound || 0, includeDob: true });
        break;
      case 'pdf-arbiter-sheet':
        exportArbiterMarkingSheetPdf(t, S.data.players, S.data.games, S.round, S.roundCatFilter);
        break;
      case 'excel-round':
        exportRoundPairingsExcel({ ...t, awards: S.draftAwards, onePrizePerPlayer: S.draftOnePrize }, S.data.players, S.data.games, S.round, { categoryFilter: S.roundCatFilter });
        break;
      case 'toggle-award-more': {
        const key = String(el.dataset.key || '');
        if (S.expandedAwardIds.includes(key)) S.expandedAwardIds = S.expandedAwardIds.filter(x => x !== key);
        else S.expandedAwardIds.push(key);
        draw(); break;
      }
      case 'add-award-top3': {
        const isOver = S.prizeEditTab === 'ALL' || S.prizeEditTab === 'OVERALL';
        const isWomen = S.prizeEditTab === 'WOMEN';
        const catName = (!isOver && !isWomen && S.prizeEditTab !== 'SPECIAL') ? S.prizeEditTab : '';
        const basePrio = S.draftAwards.reduce((m, a) => Math.max(m, Number(a.priority) || 0), 0);
        const colors = ['gold', 'silver', 'bronze'];
        const ords = ['1st', '2nd', '3rd'];
        for (let k = 0; k < 3; k++) {
          const lbl = isWomen ? `${ords[k]} Best Female` : (catName ? `${ords[k]} Place · ${catName}` : `${ords[k]} Place · Open`);
          S.draftAwards.push({
            id: `aw-${Date.now()}-${k}`,
            place: k + 1,
            priority: basePrio + k + 1,
            label: lbl,
            color: colors[k],
            scope: catName ? 'category' : 'overall',
            category: catName,
            gender: isWomen ? 'F' : 'ALL',
            awardType: 'trophy',
            manualPlayerId: '',
            allowWithdrawnOverride: false,
            overrideReason: ''
          });
        }
        draw(); break;
      }
      case 'add-award': {
        const isOver = S.prizeEditTab === 'ALL' || S.prizeEditTab === 'OVERALL';
        const isWomen = S.prizeEditTab === 'WOMEN';
        const catName = (!isOver && !isWomen && S.prizeEditTab !== 'SPECIAL') ? S.prizeEditTab : '';
        const basePrio = S.draftAwards.reduce((m, a) => Math.max(m, Number(a.priority) || 0), 0);
        S.draftAwards.push({
          id: `aw-${Date.now()}`,
          place: 1,
          priority: basePrio + 1,
          label: isWomen ? 'Best Female' : (catName ? `1st Place · ${catName}` : (S.prizeEditTab === 'SPECIAL' ? 'Special Prize' : 'Winner')),
          color: isWomen ? 'purple' : 'gold',
          scope: catName ? 'category' : 'overall',
          category: catName,
          gender: isWomen ? 'F' : 'ALL',
          awardType: 'trophy',
          manualPlayerId: '',
          allowWithdrawnOverride: false,
          overrideReason: ''
        });
        draw(); break;
      }
      case 'del-award':
        S.draftAwards.splice(Number(el.dataset.idx), 1);
        draw(); break;
      case 'save-awards':
        run(async () => { setData(await adminApi.save({ id: t.id, name: t.name, awards: S.draftAwards, onePrizePerPlayer: S.draftOnePrize })); say('Prize rules saved!', 'ok'); });
        break;
      case 'pdf-prize-sheet':
        exportPrizeSheetPdf({ ...t, awards: S.draftAwards, onePrizePerPlayer: S.draftOnePrize }, S.data.players, S.data.games);
        break;
      case 'pdf-slips':
        exportResultSlipsPdf(t, S.data.players, S.data.games, S.round, S.roundCatFilter);
        break;
      case 'toggle-arb-picker':
        S.arbPickerOpen = !S.arbPickerOpen;
        draw(); break;
      case 'arb-role-filter':
        S.arbRoleFilter = el.dataset.role || 'ALL';
        draw(); break;
      case 'pick-arbiter': {
        const mem = getStudents().find(m => String(m.id) === String(el.dataset.mid));
        if (mem) {
          const role = S.selectedOfficialRole || 'Chief Arbiter (CA)';
          S.draftArbiters.push({
            name: mem.name,
            phone: mem.phone || '',
            email: mem.email || '',
            memberId: mem.id,
            memberType: mem.memberType || 'Member',
            photoUrl: mem.photoUrl || '',
            title: isArbiterRole(role) ? 'NA' : '',
            role,
            group: getOfficialGroupForRole(role),
            category: '',
            boardFrom: '',
            boardTo: ''
          });
          S.arbPickerOpen = false;
          say(`Added ${mem.name} (${mem.memberType || 'Member'}) as ${role}. Verify contact number & click Save Officials.`, 'ok');
          draw();
        }
        break;
      }
      case 'add-arbiter': {
        const role = S.selectedOfficialRole || 'Chief Arbiter (CA)';
        S.draftArbiters.push({
          name: '',
          phone: '',
          email: '',
          memberId: '',
          memberType: 'External',
          photoUrl: '',
          title: isArbiterRole(role) ? 'NA' : '',
          role,
          group: getOfficialGroupForRole(role),
          category: '',
          boardFrom: '',
          boardTo: ''
        });
        draw(); break;
      }
      case 'del-arbiter':
        S.draftArbiters.splice(Number(el.dataset.idx), 1);
        draw(); break;
      case 'save-arbiters':
        run(async () => {
          const cleanList = S.draftArbiters
            .filter(a => String(a.name || '').trim())
            .map(a => ({ ...a, group: a.group || getOfficialGroupForRole(a.role) }));
          setData(await adminApi.save({ id: t.id, name: t.name, arbiters: cleanList }));
          say('Officials & Arbiters saved!', 'ok');
        });
        break;
      case 'pdf-standings':
        exportStandingsPdf(t, S.data.players, S.data.games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter });
        break;
      case 'pdf-awards':
        exportStandingsPdf({ ...t, awards: S.draftAwards, onePrizePerPlayer: S.draftOnePrize }, S.data.players, S.data.games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter, awardsOnly: true });
        break;
      case 'pdf-standings-contacts':
        exportStandingsPdf(t, S.data.players, S.data.games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter, includeContacts: true });
        break;
      case 'pdf-round':
        exportRoundPairingsPdf(t, S.data.players, S.data.games, S.round, S.roundCatFilter);
        break;
      case 'pdf-players':
        exportPlayersRosterPdf(t, S.draft);
        break;
      case 'download-backup':
        await run(async () => {
          const snap = await adminApi.backup(t.id);
          const safe = String(t.name || 'NCU_Tournament').replace(/[^\w-]+/g, '_');
          downloadText(`${safe}_BACKUP_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(snap, null, 2), 'application/json');
          say('Full tournament backup downloaded!', 'ok');
        });
        break;
      case 'finish': {
        const h = auditTournamentHealth(t, S.data.players, S.data.games, getStudents(), S.draft);
        const warnLines = [...h.blockers, ...h.warnings].map(x => `• ${x.title}`).join('\n');
        const msg = warnLines
          ? `Admin Review Alerts detected:\n${warnLines}\n\nFinish this tournament anyway? Results will be locked and NCU ratings updated.`
          : 'Finish this tournament? Results are locked and NCU ratings are updated for every player.';
        if (confirm(msg)) {
          run(async () => {
            const res = await adminApi.finish(t.id);
            setData(res);
            if (onRatingUpdated && Array.isArray(res?.ratingUpdates)) {
              res.ratingUpdates.forEach(u => onRatingUpdated(u));
            }
            S.tab = 'standings';
            say(`Tournament finished! NCU ratings updated (${(res?.players || []).length} players saved to rating list, ${(res?.ratingUpdates || []).length} student/coach profiles updated).`, 'ok');
          });
        }
        break;
      }
      case 'sync-ratings': {
        run(async () => {
          const res = await adminApi.syncRatings(t.id);
          setData(res);
          if (onRatingUpdated && Array.isArray(res?.ratingUpdates)) {
            res.ratingUpdates.forEach(u => onRatingUpdated(u));
          }
          say(`Synced all ${(res?.players || []).length} player ratings to NCU Rating List and ${(res?.ratingUpdates || []).length} linked profile(s)!`, 'ok');
        });
        break;
      }
      case 'trf': {
        const { text, warnings } = tournamentToTRF(t, S.data.players, S.data.games);
        const file = `${String(t.name || 'NCU').replace(/[^\w-]+/g, '_')}.trf`;
        downloadText(file, text);
        say(warnings.length ? `TRF downloaded. Check: ${warnings.slice(0, 3).join('; ')}` : 'TRF file downloaded.', warnings.length ? 'warn' : 'ok');
        draw(); break;
      }
      case 'open-delete':
        e.stopPropagation();
        if (!S.isSuperAdmin) {
          say(`Only Super Admin (${TOURNAMENT_SUPER_ADMIN_EMAIL}) can delete tournaments.`, 'error');
          draw(); break;
        }
        S.deleteTarget = {
          id: el.dataset.id,
          name: el.dataset.name || 'Tournament',
          status: el.dataset.status || 'draft',
          playerCount: Number(el.dataset.players) || 0
        };
        S.deleteAgree = false;
        draw(); break;
      case 'close-delete':
        S.deleteTarget = null; S.deleteAgree = false; draw(); break;
      case 'close-delete-bg':
        if (e.target === el) { S.deleteTarget = null; S.deleteAgree = false; draw(); }
        break;
      case 'confirm-delete': {
        if (!S.isSuperAdmin) { say(`Only Super Admin (${TOURNAMENT_SUPER_ADMIN_EMAIL}) can delete tournaments.`, 'error'); draw(); break; }
        const dt = S.deleteTarget;
        if (!dt || !S.deleteAgree) break;
        await run(async () => {
          const res = await adminApi.remove(dt.id);
          if (res?.backup) {
            const safe = String(dt.name || 'NCU_Tournament').replace(/[^\w-]+/g, '_');
            downloadText(`${safe}_DELETED_BACKUP_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(res.backup, null, 2), 'application/json');
          }
          S.deleteTarget = null; S.deleteAgree = false;
          if (S.data?.tournament?.id === dt.id) { S.screen = 'list'; S.data = null; clearUiState(); }
          say(`Backed up (Cloud + Desktop JSON) and deleted "${dt.name}". Restore anytime from Cloud Backups or Upload Tournament (.json).`, 'ok');
          await loadList();
        });
        break;
      }
    }
  }, sig);

  (async () => {
    const saved = readUiState();
    await loadList();
    if (saved?.id && S.list.some(item => String(item.id) === String(saved.id))) {
      await open(saved.id, saved);
    } else if (saved?.id) {
      clearUiState();
    }
  })();
  return () => ac.abort();
}
