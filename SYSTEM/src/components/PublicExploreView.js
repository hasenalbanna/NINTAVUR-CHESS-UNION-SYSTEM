// ==========================================================================
// NINTAVUR CHESS UNION — PUBLIC GLOBAL EXPLORER VIEW
// Open Worldwide (No Auth Required for Guest Explore · Read-Only Google Guest)
// Shows ONLY: Tournaments & Live Results, NCU History, Branches (no student
// details), NCU Shop, and WhatsApp Support (+94 76 112 3832 / 0761123832).
// ==========================================================================
import { escapeHtml } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';
import { cloudflareFetchPublicExplore } from '../store/cloudflareService.js';

const SUPPORT_WA_NUMBER = '94761123832';
const SUPPORT_PHONE_DISPLAY = '076 112 3832';

let activeExploreSection = 'tournaments'; // 'tournaments' | 'coaches' | 'branches' | 'history' | 'shop'
let selectedPublicTrnId = null;
let trnSearchQuery = '';
let cachedExplorePayload = null;
let exploreFetchPromise = null;
let _publicMapTeardown = null;

function buildSupportWaUrl(topic = 'General Inquiry') {
  const msg = `Hello Nintavur Chess Union Support! ♟️\nI am exploring the NCU Public Portal and need help with: *${topic}*.`;
  return `https://wa.me/${SUPPORT_WA_NUMBER}?text=${encodeURIComponent(msg)}`;
}

async function ensurePublicExploreData(store, forceRefresh = false) {
  const hasStorePublicData = Boolean(
    store?.currentUser &&
    (Array.isArray(store.tournaments) && store.tournaments.length > 0 ||
      Array.isArray(store.branches) && store.branches.length > 0 ||
      Array.isArray(store.coaches) && store.coaches.length > 0 ||
      Array.isArray(store.products) && store.products.length > 0)
  );
  if (!forceRefresh && hasStorePublicData) {
    return {
      tournaments: Array.isArray(store.tournaments) ? store.tournaments : [],
      branches: Array.isArray(store.branches) ? store.branches : [],
      coaches: Array.isArray(store.coaches) ? store.coaches : [],
      coachAttendanceLogs: Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [],
      products: Array.isArray(store.products) ? store.products : [],
      categories: Array.isArray(store.categories) ? store.categories : []
    };
  }
  if (!forceRefresh && cachedExplorePayload) {
    return cachedExplorePayload;
  }
  if (!exploreFetchPromise || forceRefresh) {
    exploreFetchPromise = cloudflareFetchPublicExplore()
      .then((res) => {
        const cols = res?.collections || {};
        cachedExplorePayload = {
          tournaments: Array.isArray(cols.tournaments) ? cols.tournaments : [],
          branches: Array.isArray(cols.branches) ? cols.branches : [],
          coaches: Array.isArray(cols.coaches) ? cols.coaches : [],
          coachAttendanceLogs: Array.isArray(cols.coachAttendanceLogs) ? cols.coachAttendanceLogs : [],
          products: Array.isArray(cols.products) ? cols.products : [],
          categories: Array.isArray(cols.categories) ? cols.categories : []
        };
        return cachedExplorePayload;
      })
      .finally(() => {
        exploreFetchPromise = null;
      });
  }
  return exploreFetchPromise;
}

function getStatusTone(status = '') {
  const s = String(status || '').toLowerCase();
  if (/live|ongoing|active|running/.test(s)) return 'success';
  if (/upcoming|scheduled|open/.test(s)) return 'info';
  return 'warning';
}

export function renderPublicExploreView(container, store, options = {}) {
  if (!container) return;
  const isStandalone = Boolean(options?.isPublicStandalone || !store?.currentUser);
  const initialTab = options?.initialSection;
  if (initialTab && ['tournaments', 'coaches', 'branches', 'history', 'shop'].includes(initialTab)) {
    activeExploreSection = initialTab;
  }

  let dataState = cachedExplorePayload || {
    tournaments: Array.isArray(store?.tournaments) ? store.tournaments : [],
    branches: Array.isArray(store?.branches) ? store.branches : [],
    coaches: Array.isArray(store?.coaches) ? store.coaches : [],
    coachAttendanceLogs: Array.isArray(store?.coachAttendanceLogs) ? store.coachAttendanceLogs : [],
    products: Array.isArray(store?.products) ? store.products : [],
    categories: Array.isArray(store?.categories) ? store.categories : []
  };
  let isLoading = !(dataState.tournaments.length || dataState.branches.length || dataState.products.length);
  let loadError = '';
  let showBranchesMap = false;

  const teardownMap = () => {
    if (typeof _publicMapTeardown === 'function') {
      try { _publicMapTeardown(); } catch (_) {}
      _publicMapTeardown = null;
    }
  };

  const renderTournamentsHtml = () => {
    const allTrns = Array.isArray(dataState.tournaments) ? dataState.tournaments : [];
    const sorted = [...allTrns].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const q = trnSearchQuery.trim().toLowerCase();
    const list = q
      ? sorted.filter(t => [t.name, t.code, t.branchName, t.status, t.timeControl].some(v => String(v || '').toLowerCase().includes(q)))
      : sorted;

    if (selectedPublicTrnId) {
      const trn = allTrns.find(t => String(t.id) === String(selectedPublicTrnId));
      if (trn) {
        const parts = [...(Array.isArray(trn.participants) ? trn.participants : [])]
          .sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0) || (Number(b.rating) || 0) - (Number(a.rating) || 0));
        const pairs = Array.isArray(trn.pairings) ? trn.pairings : [];
        return `
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <button type="button" id="pub-trn-back" class="ui-btn ui-btn--secondary">
                ${Icon('chevron-left', { size: 15 })}
                <span>All Tournaments (${allTrns.length})</span>
              </button>
              <a href="${buildSupportWaUrl(`Tournament Inquiry: ${trn.name}`)}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--secondary">
                ${Icon('message-circle', { size: 15 })}
                <span>Ask on WhatsApp (${SUPPORT_PHONE_DISPLAY})</span>
              </a>
            </div>

            <div class="ui-card" style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="ui-pill">${escapeHtml(trn.code || 'NCU-TRN')}</span>
                  <span class="ui-pill">
                    <span class="ui-status-dot ui-status-dot--${getStatusTone(trn.status)}"></span>
                    <span>${escapeHtml(trn.status || 'Active')}</span>
                  </span>
                </div>
                <h2 style="margin:10px 0 4px;font-size:24px;font-weight:600;color:var(--text-primary);letter-spacing:-0.02em;">${escapeHtml(trn.name)}</h2>
                <div class="ui-caption">
                  ${escapeHtml(trn.date || 'Date TBA')} · ${escapeHtml(trn.branchName || 'All Branches')} · ${escapeHtml(trn.timeControl || 'Rapid')} · Rounds: ${Number(trn.rounds || 5)} · Arbiter: ${escapeHtml(trn.chiefArbiter || 'FA')}
                </div>
              </div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <div class="ui-stat-pill">
                  <span class="ui-stat-pill-icon">${Icon('users', { size: 14 })}</span>
                  <span class="ui-stat-pill-meta">
                    <span class="ui-stat-pill-label">Players</span>
                    <span class="ui-stat-pill-value">${parts.length}</span>
                  </span>
                </div>
                <div class="ui-stat-pill">
                  <span class="ui-stat-pill-icon">${Icon('trophy', { size: 14 })}</span>
                  <span class="ui-stat-pill-meta">
                    <span class="ui-stat-pill-label">Matches</span>
                    <span class="ui-stat-pill-value">${pairs.length}</span>
                  </span>
                </div>
              </div>
            </div>

            <div class="ui-card">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
                <div>
                  <h3 class="ui-section-title" style="margin:0;">Live Standings &amp; Results</h3>
                  <div class="ui-caption">Official rankings, points &amp; tournament honors</div>
                </div>
              </div>
              ${parts.length === 0 ? `
                <div class="ui-caption" style="padding:18px;text-align:center;background:var(--surface-raised);border-radius:var(--radius-row);">
                  Standings will appear here once pairings begin.
                </div>
              ` : `
                <div style="overflow-x:auto;">
                  <table class="ui-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Player</th>
                        <th>FIDE ID &amp; Rating</th>
                        <th>Category</th>
                        <th>Points</th>
                        <th>Achievement / Honor</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${parts.map((p, idx) => `
                        <tr>
                          <td class="ui-tabular" style="font-weight:600;">#${idx + 1}</td>
                          <td style="font-weight:600;color:var(--text-primary);">${escapeHtml(p.name || 'Player')}</td>
                          <td class="ui-tabular">${escapeHtml(p.fideId || 'Unrated')} · ${Number(p.rating || 1200)}</td>
                          <td><span class="ui-pill">${escapeHtml(p.category || 'Open')}</span></td>
                          <td class="ui-tabular" style="font-weight:600;">${Number(p.points ?? 0)}</td>
                          <td>${p.achievement ? `<span class="ui-pill">${escapeHtml(p.achievement)}</span>` : '<span class="ui-caption">—</span>'}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </div>

            <div class="ui-card">
              <div style="margin-bottom:12px;">
                <h3 class="ui-section-title" style="margin:0;">Board Pairings &amp; Match Results</h3>
                <div class="ui-caption">Round-by-round Swiss pairings</div>
              </div>
              ${pairs.length === 0 ? `
                <div class="ui-caption" style="padding:18px;text-align:center;background:var(--surface-raised);border-radius:var(--radius-row);">
                  No round pairings published yet.
                </div>
              ` : `
                <div style="overflow-x:auto;">
                  <table class="ui-table">
                    <thead>
                      <tr>
                        <th>Rd · Bd</th>
                        <th>White</th>
                        <th>Black</th>
                        <th>Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${pairs.map(pr => `
                        <tr>
                          <td class="ui-tabular" style="font-weight:600;">R${escapeHtml(pr.round)} · B${escapeHtml(pr.board)}</td>
                          <td style="font-weight:600;">${escapeHtml(pr.whiteName || 'White')}</td>
                          <td style="font-weight:600;">${escapeHtml(pr.blackName || 'Black')}</td>
                          <td><span class="ui-pill ui-tabular">${escapeHtml(pr.result || 'Pending')}</span></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </div>
          </div>
        `;
      }
      selectedPublicTrnId = null;
    }

    const liveCount = allTrns.filter(t => /live|ongoing|active|running/i.test(String(t?.status || ''))).length;
    const completedCount = allTrns.filter(t => /completed|finished|closed/i.test(String(t?.status || ''))).length;

    return `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <div class="ui-stat-pill">
              <span class="ui-stat-pill-icon">${Icon('trophy', { size: 14 })}</span>
              <span class="ui-stat-pill-meta">
                <span class="ui-stat-pill-label">Events</span>
                <span class="ui-stat-pill-value">${allTrns.length}</span>
              </span>
            </div>
            <div class="ui-stat-pill">
              <span class="ui-stat-pill-icon">${Icon('activity', { size: 14 })}</span>
              <span class="ui-stat-pill-meta">
                <span class="ui-stat-pill-label">Live / Active</span>
                <span class="ui-stat-pill-value">${liveCount}</span>
              </span>
            </div>
            <div class="ui-stat-pill">
              <span class="ui-stat-pill-icon">${Icon('check-circle', { size: 14 })}</span>
              <span class="ui-stat-pill-meta">
                <span class="ui-stat-pill-label">Completed</span>
                <span class="ui-stat-pill-value">${completedCount}</span>
              </span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <a href="#/live" class="ui-btn ui-btn--primary" style="text-decoration:none;">
              ${Icon('activity', { size: 15 })}
              <span>Live Tournaments &amp; NCU Ratings</span>
            </a>
            <input id="pub-trn-search" type="search" class="ui-input" value="${escapeHtml(trnSearchQuery)}" placeholder="Search tournament, branch or status..." style="max-width:300px;" />
          </div>
        </div>

        ${list.length === 0 ? `
          <div class="ui-card" style="text-align:center;padding:36px 20px;">
            <h3 class="ui-section-title" style="margin:0 0 6px;">No Tournaments Published Yet</h3>
            <p class="ui-caption" style="margin:0 0 16px;">Live Nintavur Chess Union tournaments, Swiss pairings, and official results appear here as events go live.</p>
            <a href="${buildSupportWaUrl('Upcoming Tournament Schedule')}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--primary">
              ${Icon('message-circle', { size: 15 })}
              <span>Ask About Upcoming Events (${SUPPORT_PHONE_DISPLAY})</span>
            </a>
          </div>
        ` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;">
            ${list.map(t => {
              const pCount = Array.isArray(t.participants) ? t.participants.length : 0;
              const matchCount = Array.isArray(t.pairings) ? t.pairings.length : 0;
              return `
                <div class="ui-card pub-trn-card" data-trn-id="${escapeHtml(t.id)}" role="button" tabindex="0" style="cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
                      <span class="ui-pill">${escapeHtml(t.code || 'NCU-TRN')}</span>
                      <span class="ui-pill">
                        <span class="ui-status-dot ui-status-dot--${getStatusTone(t.status)}"></span>
                        <span>${escapeHtml(t.status || 'Active')}</span>
                      </span>
                    </div>
                    <h3 style="margin:0 0 6px;font-size:18px;font-weight:600;color:var(--text-primary);line-height:1.28;">${escapeHtml(t.name)}</h3>
                    <div class="ui-caption">${escapeHtml(t.date || 'TBA')} · ${escapeHtml(t.branchName || 'All Branches')} · ${escapeHtml(t.timeControl || 'Rapid')}</div>
                  </div>
                  <div style="display:flex;align-items:center;justify-content:space-between;padding-top:10px;border-top:1px solid var(--border);gap:8px;">
                    <span class="ui-caption ui-tabular">${pCount} players · ${matchCount} boards</span>
                    <span style="display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:600;color:var(--text-primary);">
                      <span>View Results</span>
                      ${Icon('chevron-right', { size: 14 })}
                    </span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  };

  const renderBranchesHtml = () => {
    const branches = Array.isArray(dataState.branches) ? dataState.branches : [];
    const pinnedCount = branches.filter(b => {
      const lat = Number(b?.locationLat ?? b?.lat);
      const lng = Number(b?.locationLng ?? b?.lng);
      return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
    }).length;

    return `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="ui-card" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;">
            <span class="ui-stat-pill-icon">${Icon('building', { size: 16 })}</span>
            <div>
              <h2 class="ui-section-title" style="margin:0;">Nintavur Chess Union Branches (${branches.length})</h2>
              <div class="ui-caption">Public academy branch directory, locations &amp; seating capacity (student details remain private).</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${pinnedCount > 0 ? `
              <button type="button" id="pub-toggle-branch-map" class="ui-btn ui-btn--secondary">
                ${Icon('map-pin', { size: 15 })}
                <span>${showBranchesMap ? 'Hide 3D Map' : 'View 3D Branch Map'}</span>
              </button>
            ` : ''}
            <a href="${buildSupportWaUrl('Branch Admissions & Class Timings')}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--primary">
              ${Icon('message-circle', { size: 15 })}
              <span>Inquire on WhatsApp</span>
            </a>
          </div>
        </div>

        ${showBranchesMap ? `<div id="pub-branch-map-host"></div>` : ''}

        ${branches.length === 0 ? `
          <div class="ui-card" style="text-align:center;padding:36px 20px;">
            <h3 class="ui-section-title" style="margin:0 0 6px;">Branch Directory Updating</h3>
            <p class="ui-caption" style="margin:0;">Contact support on WhatsApp (${SUPPORT_PHONE_DISPLAY}) for branch timings and locations.</p>
          </div>
        ` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px;">
            ${branches.map(b => {
              const lat = Number(b?.locationLat ?? b?.lat);
              const lng = Number(b?.locationLng ?? b?.lng);
              const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
              const locLabel = [b.address, b.city, b.district].filter(Boolean).join(', ') || 'Nintavur, Sri Lanka';
              return `
                <div class="ui-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
                      <span class="ui-pill">${escapeHtml(b.code || 'NCU BRANCH')}</span>
                      <span class="ui-pill">
                        <span class="ui-status-dot ui-status-dot--${b.active !== false ? 'success' : 'warning'}"></span>
                        <span>${b.active !== false ? 'Open' : 'Seasonal'}</span>
                      </span>
                    </div>
                    <h3 style="margin:0 0 6px;font-size:18px;font-weight:600;color:var(--text-primary);line-height:1.28;">${escapeHtml(b.name)}</h3>
                    <div class="ui-caption" style="display:flex;align-items:flex-start;gap:6px;margin-bottom:6px;">
                      ${Icon('map-pin', { size: 14 })}
                      <span>${escapeHtml(locLabel)}</span>
                    </div>
                    ${b.schedule ? `<div class="ui-caption">Schedule: ${escapeHtml(b.schedule)}</div>` : ''}
                    ${Number(b.seatCapacity) > 0 ? `<div class="ui-caption ui-tabular" style="margin-top:4px;">Hall capacity: ${Number(b.seatCapacity)} seats</div>` : ''}
                  </div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:10px;border-top:1px solid var(--border);flex-wrap:wrap;">
                    ${hasCoords ? `
                      <a href="https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--secondary" style="min-height:36px;padding:0 12px;font-size:13px;">
                        ${Icon('compass', { size: 14 })}
                        <span>Directions</span>
                      </a>
                    ` : `<span class="ui-caption">Nintavur Campus</span>`}
                    <a href="${buildSupportWaUrl(`Branch Info: ${b.name}`)}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--secondary" style="min-height:36px;padding:0 12px;font-size:13px;">
                      ${Icon('message-circle', { size: 14 })}
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  };

  const paint = () => {
    teardownMap();
    const effectiveTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const guestUser = store?.currentUser || null;
    const isGuestSession = Boolean(guestUser && String(guestUser.role || '').toLowerCase() === 'guest');

    container.innerHTML = `
      <div style="min-height:100%;background:var(--canvas);color:var(--text-primary);font-family:var(--font-sans);padding:20px 18px 64px;box-sizing:border-box;">
        <div style="max-width:1320px;margin:0 auto;display:flex;flex-direction:column;gap:20px;">
          <!-- Header -->
          <div style="display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:14px;">
            <div>
              <div style="display:inline-flex;align-items:center;gap:8px;padding:4px 12px;border-radius:var(--radius-pill);background:var(--surface);border:1px solid var(--border);font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:10px;">
                <span class="ui-status-dot ui-status-dot--success"></span>
                <span>Public Global Explorer · Open Access${isGuestSession && guestUser.email ? ` · ${escapeHtml(guestUser.email)}` : ''}</span>
              </div>
              <h1 class="ui-page-title" style="margin:0;">
                <span>Explore </span><span class="ui-page-title--muted">Nintavur Chess Union</span>
              </h1>
              <p class="ui-caption" style="margin:6px 0 0;font-size:15px;">Live tournaments &amp; results, official academy history, branch directory, and chess gear shop.</p>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              ${isStandalone ? `
                <button type="button" id="pub-theme-btn" class="ui-btn ui-btn--secondary" title="Switch Light / Dark theme">
                  ${Icon(effectiveTheme === 'dark' ? 'sun' : 'moon', { size: 15 })}
                  <span>${effectiveTheme === 'dark' ? 'Light' : 'Dark'}</span>
                </button>
              ` : ''}
              <a href="${buildSupportWaUrl('General Academy Support')}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--secondary">
                ${Icon('phone', { size: 15 })}
                <span>Support · ${SUPPORT_PHONE_DISPLAY}</span>
              </a>
              ${(isStandalone || isGuestSession) ? `
                <button type="button" id="pub-login-btn" class="ui-btn ui-btn--primary" style="font-weight:700;">
                  ${Icon('log-in', { size: 15 })}
                  <span>Log In / Sign In</span>
                </button>
              ` : ''}
            </div>
          </div>

          <!-- Segmented Explorer Tabs -->
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
            <div class="ui-seg" role="tablist" aria-label="Public Explorer Sections">
              <button type="button" class="ui-seg-btn ${activeExploreSection === 'tournaments' ? 'is-active' : ''}" data-pub-sec="tournaments" role="tab" aria-selected="${activeExploreSection === 'tournaments'}">
                <span>Tournaments &amp; Results</span>
              </button>
              <button type="button" class="ui-seg-btn ${activeExploreSection === 'coaches' ? 'is-active' : ''}" data-pub-sec="coaches" role="tab" aria-selected="${activeExploreSection === 'coaches'}">
                <span>Coaches${dataState.coaches?.length ? ` (${dataState.coaches.length})` : ''}</span>
              </button>
              <button type="button" class="ui-seg-btn ${activeExploreSection === 'branches' ? 'is-active' : ''}" data-pub-sec="branches" role="tab" aria-selected="${activeExploreSection === 'branches'}">
                <span>Branches</span>
              </button>
              <button type="button" class="ui-seg-btn ${activeExploreSection === 'history' ? 'is-active' : ''}" data-pub-sec="history" role="tab" aria-selected="${activeExploreSection === 'history'}">
                <span>NCU History</span>
              </button>
              <button type="button" class="ui-seg-btn ${activeExploreSection === 'shop' ? 'is-active' : ''}" data-pub-sec="shop" role="tab" aria-selected="${activeExploreSection === 'shop'}">
                <span>NCU Shop</span>
              </button>
            </div>
          </div>

          <!-- Dynamic Content Area -->
          <div id="pub-explore-body">
            ${isLoading ? `
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;">
                <div class="ui-skeleton" style="height:190px;border-radius:24px;"></div>
                <div class="ui-skeleton" style="height:190px;border-radius:24px;"></div>
                <div class="ui-skeleton" style="height:190px;border-radius:24px;"></div>
              </div>
            ` : loadError ? `
              <div class="ui-card" style="text-align:center;padding:30px 20px;">
                <h3 class="ui-section-title" style="margin:0 0 6px;">Could Not Load Live Academy Data</h3>
                <p class="ui-caption" style="margin:0 0 14px;">${escapeHtml(loadError)}</p>
                <button type="button" id="pub-retry-btn" class="ui-btn ui-btn--primary">Retry</button>
              </div>
            ` : activeExploreSection === 'tournaments'
              ? renderTournamentsHtml()
              : activeExploreSection === 'branches'
                ? renderBranchesHtml()
                : `<div id="pub-nested-host"></div>`}
          </div>

          <!-- Persistent Support Card -->
          <footer class="ui-card" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
            <div>
              <div style="font-size:15px;font-weight:600;color:var(--text-primary);">Need Help or Student Account Access?</div>
              <div class="ui-caption">Message Nintavur Chess Union Support directly on WhatsApp (${SUPPORT_PHONE_DISPLAY}) for tournaments, branches, or shop orders.</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a href="tel:+${SUPPORT_WA_NUMBER}" class="ui-btn ui-btn--secondary">Call ${SUPPORT_PHONE_DISPLAY}</a>
              <a href="${buildSupportWaUrl('Support & Admissions')}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--primary">
                ${Icon('message-circle', { size: 15 })}
                <span>WhatsApp Support</span>
              </a>
            </div>
          </footer>
        </div>
      </div>
    `;

    // Top controls
    container.querySelector('#pub-theme-btn')?.addEventListener('click', () => {
      if (typeof window.__ttsToggleTheme === 'function') {
        window.__ttsToggleTheme();
      } else {
        const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', cur);
        paint();
      }
    });

    container.querySelector('#pub-login-btn')?.addEventListener('click', () => {
      teardownMap();
      if (isGuestSession && typeof store?.logoutUser === 'function') {
        store.logoutUser();
        window.location.hash = '#/dashboard';
        return;
      }
      if (typeof options?.onBackToLogin === 'function') {
        options.onBackToLogin();
      } else {
        window.location.hash = '#/dashboard';
        window.location.reload();
      }
    });

    container.querySelector('#pub-retry-btn')?.addEventListener('click', () => {
      isLoading = true;
      loadError = '';
      paint();
      ensurePublicExploreData(store, true)
        .then(d => { dataState = d; isLoading = false; paint(); })
        .catch(err => { isLoading = false; loadError = err?.message || 'Connection error.'; paint(); });
    });

    container.querySelectorAll('[data-pub-sec]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeExploreSection = btn.getAttribute('data-pub-sec') || 'tournaments';
        selectedPublicTrnId = null;
        showBranchesMap = false;
        paint();
      });
    });

    // Tournaments bindings
    const trnSearch = container.querySelector('#pub-trn-search');
    if (trnSearch) {
      trnSearch.addEventListener('input', (e) => {
        trnSearchQuery = e.target.value || '';
        const val = trnSearch.value;
        const pos = trnSearch.selectionStart;
        paint();
        const nextInput = container.querySelector('#pub-trn-search');
        if (nextInput) {
          nextInput.focus();
          nextInput.value = val;
          if (typeof pos === 'number') nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    container.querySelectorAll('.pub-trn-card').forEach(card => {
      card.addEventListener('click', () => {
        selectedPublicTrnId = card.getAttribute('data-trn-id') || null;
        paint();
      });
    });

    container.querySelector('#pub-trn-back')?.addEventListener('click', () => {
      selectedPublicTrnId = null;
      paint();
    });

    // Branches map toggle (lazy-loads BranchLocationMap without leaking students)
    container.querySelector('#pub-toggle-branch-map')?.addEventListener('click', () => {
      showBranchesMap = !showBranchesMap;
      paint();
    });

    if (!isLoading && !loadError && activeExploreSection === 'branches' && showBranchesMap) {
      const mapHost = container.querySelector('#pub-branch-map-host');
      if (mapHost) {
        import('./BranchLocationMap.js').then((m) => {
          if (!mapHost.isConnected) return;
          _publicMapTeardown = m.mountBranchLocationMap(mapHost, {
            branches: dataState.branches,
            students: [],
            coaches: [],
            isAdmin: false,
            compact: true
          });
        }).catch(() => {});
      }
    }

    // Embedded Coaches Directory, NCU History or NCU Shop
    if (!isLoading && !loadError && (activeExploreSection === 'coaches' || activeExploreSection === 'history' || activeExploreSection === 'shop')) {
      const host = container.querySelector('#pub-nested-host');
      if (host) {
        if (activeExploreSection === 'coaches') {
          import('./NcuCoachesView.js').then((m) => {
            if (!host.isConnected) return;
            const coachesStore = {
              coaches: dataState.coaches,
              branches: dataState.branches,
              coachAttendanceLogs: dataState.coachAttendanceLogs,
              attendanceSessions: [],
              ncuFundDonations: [],
              currentUser: store?.currentUser || { name: 'Public Visitor', role: 'guest' },
              isAdmin: () => false,
              isSuperAdmin: () => false,
              isBranchAdmin: () => false,
              isCoach: () => false,
              isStudent: () => false
            };
            m.renderNcuCoachesView(host, coachesStore);
          }).catch(() => {});
        } else if (activeExploreSection === 'history') {
          import('./NcuHistoryView.js').then((m) => {
            if (!host.isConnected) return;
            m.renderNcuHistoryView(host, store, { isPublicStandalone: true });
          });
        } else {
          import('./NcuShoppingView.js').then((m) => {
            if (!host.isConnected) return;
            const shopStore = {
              products: dataState.products,
              categories: dataState.categories,
              settings: { currency: 'LKR', whatsappNumber: SUPPORT_WA_NUMBER },
              currentUser: store?.currentUser || { name: 'Public Visitor', role: 'Guest' }
            };
            m.renderNcuShoppingView(host, shopStore);
          });
        }
      }
    }
  };

  paint();

  if (isLoading || isStandalone) {
    ensurePublicExploreData(store, false)
      .then((fresh) => {
        dataState = fresh;
        isLoading = false;
        loadError = '';
        paint();
      })
      .catch((err) => {
        isLoading = false;
        loadError = err?.message || 'Unable to connect to Nintavur Chess Union servers.';
        paint();
      });
  }

  return teardownMap;
}
