// ==========================================================================
// NINTAVUR CHESS UNION — TOURNAMENTS, SWISS PAIRINGS & ACHIEVEMENTS
// ==========================================================================
import { store } from '../store/state.js';
import { showToast, escapeHtml } from '../utils/helpers.js';
import { generateSwissPairingsForRound, sendWhatsAppToStudent, sendSmsToStudent } from '../utils/chessAcademyEngine.js';
import { Icon, renderPageHeader, bindSafeBackdropClose } from '../utils/uiSystem.js';
import { cloudflareFetchFideTournamentUrl, isCloudflareConfigured } from '../store/cloudflareService.js';

let selectedTournamentId = null;
let showCreateForm = false;
let pendingImportData = null;

const TRN_CARD_THEMES = [
  {
    c1: '#1e3a8a', c2: '#2563eb', c3: '#0f172a', glow: '#93c5fd',
    border: 'rgba(147, 197, 253, 0.50)',
    pieceSvg: '<path d="M95 170H25v-16h70v16zm-6-24H31l8-36-18-8 14-34 22-22 14-18 12 10-4 14 26 24-12 20-20-6-8 18 24 38z"/>'
  },
  {
    c1: '#064e3b', c2: '#059669', c3: '#06201b', glow: '#6ee7b7',
    border: 'rgba(110, 231, 183, 0.50)',
    pieceSvg: '<path d="M98 170H22v-16h76v16zm-8-24H30l-14-76 26 28 18-48 18 48 26-28-14 76z"/><circle cx="60" cy="36" r="9"/><circle cx="16" cy="60" r="7"/><circle cx="104" cy="60" r="7"/>'
  },
  {
    c1: '#4c1d95', c2: '#7c3aed', c3: '#1e1038', glow: '#d8b4fe',
    border: 'rgba(216, 180, 254, 0.50)',
    pieceSvg: '<path d="M98 170H22v-16h76v16zm-12-24H34l6-64-12-12V36h18v14h10V36h16v14h10V36h18v34l-12 12 6 64z"/>'
  },
  {
    c1: '#78350f', c2: '#d97706', c3: '#1c1208', glow: '#fde68a',
    border: 'rgba(253, 230, 138, 0.50)',
    pieceSvg: '<path d="M54 20h12v14h14v12H66v14H54V46H40V34h14V20zm-24 150h60v-16H30v16zm6-24h48l12-62c-14-12-30-14-36-4-6-10-22-8-36 4l12 62z"/>'
  },
  {
    c1: '#881337', c2: '#e11d48', c3: '#220914', glow: '#fda4af',
    border: 'rgba(253, 164, 175, 0.50)',
    pieceSvg: '<circle cx="60" cy="34" r="10"/><path d="M96 170H24v-16h72v16zm-10-24H34l10-34C28 96 28 66 60 48c32 18 32 48 16 64l10 34z"/>'
  },
  {
    c1: '#164e63', c2: '#0891b2', c3: '#081b26', glow: '#a5f3fc',
    border: 'rgba(165, 243, 252, 0.50)',
    pieceSvg: '<path d="M94 170H26v-16h68v16zm-10-24H36l12-52c-10-8-14-20-10-32 4-12 16-20 22-20s18 8 22 20c4 12 0 24-10 32l12 52z"/>'
  }
];

function renderTournamentBackdropSvg(theme, uidKey) {
  const uid = `trn-bg-${uidKey}`;
  return `
    <svg class="NCU-br-bg-svg" aria-hidden="true" viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="${uid}-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${theme.c1}"/>
          <stop offset="55%" stop-color="${theme.c2}"/>
          <stop offset="100%" stop-color="${theme.c3}"/>
        </linearGradient>
        <radialGradient id="${uid}-glow" cx="82%" cy="18%" r="65%">
          <stop offset="0%" stop-color="${theme.glow}" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="${theme.glow}" stop-opacity="0"/>
        </radialGradient>
        <pattern id="${uid}-chk" width="38" height="38" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
          <rect width="19" height="19" fill="#ffffff" fill-opacity="0.08"/>
          <rect x="19" y="19" width="19" height="19" fill="#ffffff" fill-opacity="0.08"/>
        </pattern>
      </defs>
      <rect width="400" height="280" fill="url(#${uid}-bg)"/>
      <rect width="400" height="280" fill="url(#${uid}-chk)"/>
      <rect width="400" height="280" fill="url(#${uid}-glow)"/>
      <g fill="#ffffff" fill-opacity="0.18" transform="translate(220,28) scale(1.25)">${theme.pieceSvg}</g>
    </svg>
  `;
}

function parseDelimitedSheet(text) {
  const clean = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!clean) return [];
  const firstLine = clean.split('\n')[0] || '';
  const delim = firstLine.includes('\t') ? '\t' : (firstLine.includes(';') && !firstLine.includes(',')) ? ';' : ',';
  const rows = [];
  for (const line of clean.split('\n')) {
    if (!line.trim()) continue;
    const cells = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (ch === delim && !inQuotes) {
        cells.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  return rows;
}

export function renderTournamentsView(container, tabOptions = {}) {
  if (tabOptions.tournamentId) selectedTournamentId = tabOptions.tournamentId;

  const tournaments = Array.isArray(store.tournaments) ? store.tournaments : [];
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const students = Array.isArray(store.customers) ? store.customers : [];

  if (selectedTournamentId && !tournaments.some(t => t.id === selectedTournamentId)) {
    selectedTournamentId = null;
  }

  const activeTrn = selectedTournamentId ? (tournaments.find(t => t.id === selectedTournamentId) || null) : null;
  const participants = Array.isArray(activeTrn?.participants) ? activeTrn.participants : [];
  const pairings = Array.isArray(activeTrn?.pairings) ? activeTrn.pairings : [];

  const enrolledIds = new Set(participants.map(p => p.studentId));
  const availableStudents = students.filter(s => !enrolledIds.has(s.id));

  container.innerHTML = `
    <div class="ds-page" style="display:flex;flex-direction:column;gap:18px;">
      ${renderPageHeader({
        title: 'Tournaments & Swiss Pairings',
        description: 'Enroll students, generate Swiss pairings, score matches (1-0 / 0.5-0.5 / 0-1), and sync points and achievements to student profiles.',
        breadcrumbs: ['Main', 'Tournaments & Pairings'],
        actionsHtml: `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:nowrap;">
            <input type="file" id="trn-excel-input" accept=".csv,.tsv,.txt,.xls,.xlsx" style="display:none;" />
            <button id="trn-import-excel-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Import Local Tournament & Results from Excel/CSV">
              ${Icon('upload', { size: 14 })}
              <span>Import Excel</span>
            </button>
            <button id="trn-import-fide-url-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Import FIDE / Chess-Results Official Tournament Link">
              ${Icon('globe', { size: 14 })}
              <span>FIDE Link</span>
            </button>
            <button id="trn-toggle-create" class="ds-btn ${showCreateForm ? 'ds-btn-secondary' : 'ds-btn-primary'} ds-btn-sm">
              ${Icon(showCreateForm ? 'x' : 'plus', { size: 14 })}
              <span>${showCreateForm ? 'Close' : 'Create'}</span>
            </button>
          </div>
        `
      })}

      ${pendingImportData ? `
        <div class="card" style="padding:12px 14px;border-radius:12px;border:1px solid var(--ds-accent);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <div>
              <h3 style="margin:0;font-size:14px;font-weight:800;color:var(--ds-text);">Excel Sheet Analysis: ${escapeHtml(pendingImportData.tournamentName)}</h3>
              <div class="ds-num" style="font-size:11px;color:var(--ds-text-muted);">Category: <b>${escapeHtml(pendingImportData.category)}</b> · ${pendingImportData.rows.length} rows analyzed · Select Academy Student from dropdown to link &amp; add</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button id="trn-import-enroll-all" class="ds-btn ds-btn-primary ds-btn-sm">Add All Matched</button>
              <button id="trn-import-close" class="ds-btn ds-btn-secondary ds-btn-sm">Close</button>
            </div>
          </div>
          <div class="ds-table-wrap">
            <table class="ds-table" style="font-size:12px;">
              <thead>
                <tr>
                  <th>Sheet Player</th>
                  <th>Cat</th>
                  <th>Pts / Award</th>
                  <th>Match Academy Student</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${pendingImportData.rows.map((r, rIdx) => `
                  <tr>
                    <td>
                      <div style="font-weight:700;">${escapeHtml(r.playerName)}</div>
                      <div class="ds-num" style="font-size:10px;color:var(--ds-text-muted);">FIDE: ${escapeHtml(r.fideId || 'N/A')} · ELO ${r.rating || 1200}</div>
                    </td>
                    <td><span style="padding:1px 6px;border-radius:5px;background:var(--ds-surface-2);border:1px solid var(--ds-border);font-size:10.5px;font-weight:700;">${escapeHtml(r.category || pendingImportData.category)}</span></td>
                    <td class="ds-num"><b>${r.points}</b> pts ${r.achievement ? `· ${escapeHtml(r.achievement)}` : ''}</td>
                    <td>
                      <select class="input trn-import-stu-select" data-row="${rIdx}" style="width:100%;min-width:160px;padding:4px 6px;font-size:11.5px;border-radius:6px;">
                        <option value="">-- Select Academy Student --</option>
                        ${students.map(s => `<option value="${escapeHtml(s.id)}" ${s.id === r.matchedStudentId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.studentNo || '')})</option>`).join('')}
                      </select>
                    </td>
                    <td>
                      <button type="button" class="ds-btn ds-btn-primary ds-btn-sm trn-import-link-btn" data-row="${rIdx}">${r.added ? 'Added' : 'Add to Student'}</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      ${showCreateForm ? `
        <div id="trn-create-modal" class="NCU-modal-backdrop" style="position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.65);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;">
          <div class="ds-card" style="max-width:540px;width:100%;max-height:88vh;overflow-y:auto;padding:18px 20px;border-radius:16px;border:1px solid var(--ds-border);box-shadow:0 24px 60px rgba(0,0,0,0.35);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--ds-border);">
              <div>
                <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Launch New Chess Tournament</h3>
                <p style="font-size:11.5px;color:var(--ds-text-muted);margin:3px 0 0;">Creates a tournament card — click the card anytime to manage players, Swiss pairings &amp; results.</p>
              </div>
              <button type="button" id="trn-create-close" class="ds-btn ds-btn-secondary ds-btn-sm" title="Close" aria-label="Close modal">${Icon('x', { size: 15 })}</button>
            </div>
            <div class="tts-grid-2" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">
              <div>
                <label style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">Tournament Name *</label>
                <input id="trn-new-name" class="input" placeholder="e.g., Nintavur Chess Union Open" style="width:100%;padding:6px 8px;border-radius:7px;font-size:12px;" />
              </div>
              <div>
                <label style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">Host Branch</label>
                <select id="trn-new-branch" class="input" style="width:100%;padding:6px 8px;border-radius:7px;font-size:12px;">
                  ${branches.map(b => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">Date</label>
                <input id="trn-new-date" type="date" value="${new Date().toISOString().slice(0, 10)}" class="input" style="width:100%;padding:6px 8px;border-radius:7px;font-size:12px;" />
              </div>
              <div>
                <label style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">Format &amp; Rounds</label>
                <select id="trn-new-format" class="input" style="width:100%;padding:6px 8px;border-radius:7px;font-size:12px;">
                  <option value="Swiss System (7 Rounds)">Swiss System (7 Rounds)</option>
                  <option value="Swiss System (5 Rounds)">Swiss System (5 Rounds)</option>
                  <option value="Round-Robin">Round-Robin</option>
                  <option value="Blitz Arena">Blitz Arena</option>
                </select>
              </div>
              <div>
                <label style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">Time Control</label>
                <input id="trn-new-tc" class="input" value="15 mins + 10 sec (Rapid)" style="width:100%;padding:6px 8px;border-radius:7px;font-size:12px;" />
              </div>
              <div>
                <label style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">Category</label>
                <input id="trn-new-cat" class="input" value="U8 / U10 / U12 / U15 / Open" style="width:100%;padding:6px 8px;border-radius:7px;font-size:12px;" />
              </div>
              <div>
                <label style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">Entry Fee (LKR)</label>
                <input id="trn-new-fee" type="number" value="2000" class="input" style="width:100%;padding:6px 8px;border-radius:7px;font-size:12px;" />
              </div>
              <div>
                <label style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">Chief Arbiter</label>
                <input id="trn-new-arbiter" class="input" value="${escapeHtml(store.coaches?.[0]?.name || '')}" placeholder="Chief Arbiter name" style="width:100%;padding:6px 8px;border-radius:7px;font-size:12px;" />
              </div>
            </div>
            <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--ds-border);display:flex;gap:8px;justify-content:flex-end;">
              <button type="button" id="trn-create-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
              <button type="button" id="trn-create-save" class="ds-btn ds-btn-primary ds-btn-sm">Create Tournament</button>
            </div>
          </div>
        </div>
      ` : ''}

      ${!activeTrn ? `
        <!-- DEFAULT VIEW: TOURNAMENT CARDS ONLY (Click any card to open results, standings & pairings) -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div>
            <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">Academy Tournaments (${tournaments.length})</h3>
            <div style="font-size:12px;color:var(--ds-text-muted);margin-top:2px;">Select a tournament card to view standings, match results &amp; Swiss pairings.</div>
          </div>
        </div>

        ${tournaments.length === 0 ? `
          <div class="card" style="padding:28px 20px;text-align:center;border:1px dashed var(--ds-border);border-radius:14px;">
            <div style="font-weight:700;color:var(--ds-text);font-size:14px;">No tournaments created yet</div>
            <div style="font-size:12px;color:var(--ds-text-muted);margin-top:4px;">Click <b>+ Create</b> above to launch your first chess tournament card.</div>
          </div>
        ` : `
          <div class="NCU-branch-grid">
            ${tournaments.map((t, idx) => {
              const theme = TRN_CARD_THEMES[idx % TRN_CARD_THEMES.length];
              const tParts = Array.isArray(t.participants) ? t.participants : [];
              const tPairs = Array.isArray(t.pairings) ? t.pairings : [];
              const maxRound = tPairs.reduce((m, p) => Math.max(m, Number(p.round) || 0), 0);
              const feeNum = Number(t.entryFee) || 0;
              const feeLbl = feeNum >= 1000 ? `${(feeNum / 1000).toFixed(feeNum % 1000 === 0 ? 0 : 1)}k` : `${feeNum}`;
              return `
                <div class="NCU-branch-glass-card trn-card-clickable" data-id="${escapeHtml(t.id)}" style="background-color:${theme.c1};border-color:${theme.border};" title="Click to open ${escapeHtml(t.name)}">
                  ${renderTournamentBackdropSvg(theme, idx)}
                  <div class="NCU-branch-glass-inner">
                    <div class="NCU-br-top-row">
                      <span class="NCU-br-code ds-num">${escapeHtml(t.code || 'TRN')}</span>
                      <div class="NCU-br-actions" onclick="event.stopPropagation()">
                        <span class="NCU-br-att">${escapeHtml(t.status || 'Active')}</span>
                        <button type="button" class="NCU-br-icon-btn NCU-br-icon-del trn-card-del-btn" data-id="${escapeHtml(t.id)}" title="Delete tournament" aria-label="Delete tournament">${Icon('trash', { size: 12 })}</button>
                      </div>
                    </div>

                    <div class="NCU-br-body">
                      <h4 class="NCU-br-title">${escapeHtml(t.name)}</h4>
                      <div class="NCU-br-meta">
                        <span class="NCU-br-meta-line">${Icon('calendar', { size: 11 })}<span>${escapeHtml(t.date || 'TBA')} · ${escapeHtml(t.timeControl || 'Rapid')}</span></span>
                        <span class="NCU-br-meta-line">${Icon('map-pin', { size: 11 })}<span>${escapeHtml(t.branchName || 'All Branches')}</span></span>
                      </div>
                    </div>

                    <div class="NCU-br-stats ds-num">
                      <div class="NCU-br-stat-pill">
                        <span class="NCU-br-stat-val">${tParts.length}</span>
                        <span class="NCU-br-stat-lbl">${Icon('users', { size: 10 })}Ply</span>
                      </div>
                      <div class="NCU-br-stat-pill">
                        <span class="NCU-br-stat-val">${maxRound || 0}</span>
                        <span class="NCU-br-stat-lbl">${Icon('trophy', { size: 10 })}Rnd</span>
                      </div>
                      <div class="NCU-br-stat-pill">
                        <span class="NCU-br-stat-val">${feeLbl}</span>
                        <span class="NCU-br-stat-lbl">${Icon('wallet', { size: 10 })}LKR</span>
                      </div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      ` : `
        <!-- DETAIL VIEW (Only visible after clicking a tournament card) -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <button type="button" id="trn-back-to-cards" class="ds-btn ds-btn-secondary ds-btn-sm">
            ${Icon('chevron-left', { size: 14 })}<span>All Tournaments (${tournaments.length})</span>
          </button>
        </div>

        <!-- Active Tournament Banner -->
        <div class="card trn-banner-card" style="padding:14px 18px;border-radius:12px;border:1px solid var(--ds-border);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="ds-num" style="font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:5px;background:var(--ds-surface-2);border:1px solid var(--ds-border);color:var(--ds-text-muted);">${escapeHtml(activeTrn.code || 'NCU-TRN')}</span>
              <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">${escapeHtml(activeTrn.name)}</h3>
              <span style="font-size:10.5px;font-weight:700;padding:1px 8px;border-radius:99px;background:var(--ds-surface-2);border:1px solid var(--ds-border);color:var(--ds-text);">${escapeHtml(activeTrn.status || 'Active')}</span>
            </div>
            <div class="ds-num trn-banner-meta" style="font-size:11.5px;color:var(--ds-text-muted);margin-top:4px;">
              <b>${escapeHtml(activeTrn.date)}</b> · ${escapeHtml(activeTrn.branchName || 'All Branches')} · ${escapeHtml(activeTrn.timeControl || 'Rapid')} · Arbiter: <b>${escapeHtml(activeTrn.chiefArbiter || 'FA')}</b> · LKR ${(activeTrn.entryFee || 0).toLocaleString()}
            </div>
          </div>
          <div class="trn-banner-actions" style="display:flex;gap:6px;flex-wrap:nowrap;">
            <button id="trn-gen-pairings" class="ds-btn ds-btn-primary ds-btn-sm">Next Round</button>
            <button id="trn-del-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:var(--ds-danger);">Delete</button>
          </div>
        </div>

        <!-- Enroll Student Bar -->
        <div class="card trn-enroll-bar" style="padding:10px 14px;border-radius:12px;border:1px solid var(--ds-border);display:flex;flex-wrap:nowrap;align-items:center;gap:8px;">
          <span class="trn-enroll-lbl" style="font-size:12px;font-weight:700;color:var(--ds-text);white-space:nowrap;">Enroll:</span>
          <select id="trn-enroll-student" class="input" style="flex:1;min-width:0;padding:6px 8px;border-radius:8px;font-size:12px;">
            ${availableStudents.length === 0 ? `<option value="">All students enrolled</option>` : availableStudents.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} (${escapeHtml(s.studentNo)} · ELO ${s.rating || 1200})</option>`).join('')}
          </select>
          <input id="trn-enroll-cat" class="input" placeholder="Cat (U12)" style="width:90px;padding:6px 8px;border-radius:8px;font-size:12px;" />
          <button id="trn-enroll-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="white-space:nowrap;" ${availableStudents.length === 0 ? 'disabled' : ''}>Enroll</button>
        </div>

        <!-- Standings & Points Leaderboard (Editable Points + Achievements -> Syncs to Student Profile) -->
        <div class="card" style="padding:18px 20px;border-radius:12px;border:1px solid var(--ds-border);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
            <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">Live Standings, Points &amp; Achievements (Auto-Syncs to Student Profile)</h3>
            <span style="font-size:12px;color:var(--ds-text-muted);">Click any player name to open their Student Profile</span>
          </div>
          <div style="overflow-x:auto;">
            <table class="ds-table" style="font-size:13px;">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player / Student</th>
                  <th>FIDE ID &amp; ELO</th>
                  <th>Branch</th>
                  <th>Cat</th>
                  <th>Points</th>
                  <th>Achievement / Medal / Trophy</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${participants.length === 0 ? `
                  <tr><td colspan="8" style="padding:18px;text-align:center;color:var(--ds-text-muted);">No players enrolled yet. Use the Enroll dropdown above to add academy students.</td></tr>
                ` : participants.map((p, idx) => `
                  <tr>
                    <td class="ds-num" style="font-weight:800;font-size:14px;color:${idx === 0 ? 'var(--ds-accent)' : 'var(--ds-text)'};">#${p.rank || idx + 1}</td>
                    <td>
                      <div class="trn-open-stu" data-stu="${escapeHtml(p.studentId)}" style="font-weight:700;color:var(--ds-text);cursor:pointer;">${escapeHtml(p.name)}</div>
                      <div class="ds-num" style="font-size:11px;color:var(--ds-text-muted);">${escapeHtml(p.studentNo || '')}</div>
                    </td>
                    <td class="ds-num"><b>${escapeHtml(p.fideId || 'N/A')}</b> <span style="color:var(--ds-text-muted);">(${p.rating || 1200})</span></td>
                    <td style="font-size:12px;color:var(--ds-text-muted);">${escapeHtml(p.branchName || '-')}</td>
                    <td><span style="padding:2px 8px;border-radius:6px;background:var(--ds-surface-2);border:1px solid var(--ds-border);font-weight:700;font-size:11px;color:var(--ds-text);">${escapeHtml(p.category || 'Open')}</span></td>
                    <td>
                      <input type="number" step="0.5" min="0" max="20" class="input ds-num trn-pts-input" data-stu="${escapeHtml(p.studentId)}" value="${p.points ?? 0}" style="width:68px;padding:5px 7px;border-radius:6px;font-weight:700;text-align:center;" />
                    </td>
                    <td>
                      <input type="text" class="input trn-ach-input" data-stu="${escapeHtml(p.studentId)}" value="${escapeHtml(p.achievement || '')}" placeholder="e.g., Champion Gold Medal" style="width:210px;padding:5px 8px;border-radius:6px;font-size:12px;" />
                    </td>
                    <td>
                      <div style="display:flex;gap:6px;align-items:center;">
                        <button class="ds-btn ds-btn-primary ds-btn-sm trn-save-row" data-stu="${escapeHtml(p.studentId)}">Save</button>
                        <button class="ds-btn ds-btn-secondary ds-btn-icon trn-wa-player" data-stu="${escapeHtml(p.studentId)}" title="Send Result via WhatsApp" aria-label="Send Result via WhatsApp">${Icon('message-circle', { size: 14 })}</button>
                        <button class="ds-btn ds-btn-secondary ds-btn-icon trn-sms-player" data-stu="${escapeHtml(p.studentId)}" title="Send Result via SMS" aria-label="Send Result via SMS">${Icon('message-square', { size: 14 })}</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Swiss Pairings & Match Result Scorer (Bordered Table) -->
        <div class="card" style="padding:14px 16px;border-radius:12px;border:1px solid var(--ds-border);">
          <h3 style="margin:0 0 10px;font-size:14px;font-weight:800;color:var(--ds-text);">Swiss Board Pairings &amp; Live Match Scoring</h3>
          ${pairings.length === 0 ? `
            <p style="color:var(--ds-text-muted);font-size:12.5px;margin:0;">Click <b>Next Round</b> above to pair enrolled players by points &amp; FIDE rating.</p>
          ` : `
            <div class="ds-table-wrap">
              <table class="ds-table" style="font-size:12.5px;">
                <thead>
                  <tr>
                    <th>Rd · Bd</th>
                    <th>White</th>
                    <th>Black</th>
                    <th>Result / Score</th>
                  </tr>
                </thead>
                <tbody>
                  ${pairings.map((pair, pIdx) => `
                    <tr>
                      <td class="ds-num" style="font-weight:700;color:var(--ds-text-muted);">R${pair.round} · B${pair.board}</td>
                      <td style="font-weight:700;color:var(--ds-text);">${escapeHtml(pair.whiteName)}</td>
                      <td style="font-weight:700;color:var(--ds-text);">${escapeHtml(pair.blackName)}</td>
                      <td>
                        ${pair.result === 'Pending' && pair.blackId !== 'BYE' ? `
                          <div style="display:inline-flex;gap:4px;">
                            <button class="ds-btn ds-btn-secondary ds-btn-sm trn-score-match" data-idx="${pIdx}" data-res="1-0">1-0</button>
                            <button class="ds-btn ds-btn-secondary ds-btn-sm trn-score-match" data-idx="${pIdx}" data-res="½-½">½-½</button>
                            <button class="ds-btn ds-btn-secondary ds-btn-sm trn-score-match" data-idx="${pIdx}" data-res="0-1">0-1</button>
                          </div>
                        ` : `<span class="ds-num" style="font-weight:700;color:var(--ds-accent);">${escapeHtml(pair.result || 'Pending')}</span>`}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `}
    </div>
  `;

  container.querySelector('#trn-import-excel-btn')?.addEventListener('click', () => {
    container.querySelector('#trn-excel-input')?.click();
  });

  container.querySelector('#trn-import-fide-url-btn')?.addEventListener('click', async () => {
    const url = prompt('Paste official FIDE or Chess-Results tournament URL (e.g. https://ratings.fide.com/tournament_report.phtml?event16=...):');
    if (!url || !url.trim()) return;
    if (!isCloudflareConfigured()) {
      return showToast('Connect your Cloudflare Worker in Settings first to auto-fetch live FIDE tournament links (or use Import Excel / CSV for offline import).', 'info');
    }
    try {
      showToast('Fetching official FIDE tournament table...', 'info');
      const data = await cloudflareFetchFideTournamentUrl(url.trim());
      const rows = (data.rows || []).map(r => {
        const matched = students.find(s =>
          (r.fideId && String(s.fideId || '').trim() === String(r.fideId).trim()) ||
          String(s.name || '').trim().toLowerCase() === String(r.playerName || '').trim().toLowerCase()
        );
        return { ...r, matchedStudentId: matched?.id || '', added: false };
      });
      const targetTrn = store.saveTournament({
        name: data.tournamentName || 'FIDE Rated Tournament',
        date: new Date().toISOString().slice(0, 10),
        category: 'Open',
        branchId: branches[0]?.id || '',
        format: 'Swiss System (7 Rounds)',
        timeControl: 'Standard / Rapid',
        entryFee: 0,
        chiefArbiter: 'FA'
      });
      selectedTournamentId = targetTrn.id;
      pendingImportData = { tournamentId: targetTrn.id, tournamentName: targetTrn.name, category: 'Open', rows };
      showToast(`Loaded ${rows.length} players from FIDE link! Link Academy students below.`, 'success');
      renderTournamentsView(container);
    } catch (err) {
      showToast(err.message || 'Could not import FIDE tournament URL.', 'error');
    }
  });

  container.querySelector('#trn-excel-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const matrix = parseDelimitedSheet(text);
      if (matrix.length < 2) {
        showToast('Sheet is empty or unreadable. Export as CSV/TSV from Excel and try again.', 'error');
        return;
      }
      const headers = matrix[0].map(h => h.toLowerCase().trim());
      const findCol = (keys) => headers.findIndex(h => keys.some(k => h.includes(k)));
      const colEvent = findCol(['tournament', 'event', 'title']);
      const colDate = findCol(['date']);
      const colCat = findCol(['category', 'cat', 'group', 'age']);
      const colName = findCol(['player', 'student', 'name']);
      const colFide = findCol(['fide', 'id']);
      const colElo = findCol(['elo', 'rating']);
      const colPts = findCol(['point', 'pts', 'score']);
      const colAch = findCol(['achieve', 'medal', 'trophy', 'award', 'prize']);

      const firstData = matrix[1] || [];
      const trnName = (colEvent >= 0 && firstData[colEvent]) ? firstData[colEvent] : file.name.replace(/\.[^.]+$/, '');
      const trnDate = (colDate >= 0 && firstData[colDate]) ? firstData[colDate] : new Date().toISOString().slice(0, 10);
      const trnCat = (colCat >= 0 && firstData[colCat]) ? firstData[colCat] : 'Open';

      // Create or select matching tournament with category
      let targetTrn = tournaments.find(t => String(t.name || '').toLowerCase() === trnName.toLowerCase());
      if (!targetTrn) {
        targetTrn = store.saveTournament({
          name: trnName,
          date: trnDate,
          category: trnCat,
          branchId: branches[0]?.id || '',
          format: 'Swiss System (7 Rounds)',
          timeControl: 'Rapid',
          entryFee: 0,
          chiefArbiter: 'FA'
        });
      } else if (trnCat && !String(targetTrn.category || '').includes(trnCat)) {
        targetTrn.category = `${targetTrn.category || ''} / ${trnCat}`.replace(/^ \/ /, '');
        store.saveTournament(targetTrn);
      }
      selectedTournamentId = targetTrn.id;

      const parsedRows = matrix.slice(1).map(cols => {
        const playerName = (colName >= 0 ? cols[colName] : cols[0]) || 'Unknown Player';
        const fideId = colFide >= 0 ? (cols[colFide] || '') : '';
        const rating = colElo >= 0 ? (Number(cols[colElo]) || 1200) : 1200;
        const category = colCat >= 0 ? (cols[colCat] || trnCat) : trnCat;
        const points = colPts >= 0 ? (Number(cols[colPts]) || 0) : 0;
        const achievement = colAch >= 0 ? (cols[colAch] || '') : '';
        const matched = students.find(s =>
          (fideId && String(s.fideId || '').trim() === fideId.trim()) ||
          String(s.name || '').trim().toLowerCase() === playerName.trim().toLowerCase()
        );
        return { playerName, fideId, rating, category, points, achievement, matchedStudentId: matched?.id || '', added: false };
      });

      pendingImportData = { tournamentId: targetTrn.id, tournamentName: trnName, category: trnCat, rows: parsedRows };
      showToast(`Analyzed ${parsedRows.length} rows into "${trnName}" (${trnCat}).`, 'success');
      renderTournamentsView(container);
    };
    reader.readAsText(file);
  });

  container.querySelector('#trn-import-close')?.addEventListener('click', () => {
    pendingImportData = null;
    renderTournamentsView(container);
  });

  const applyImportedRowToStudent = (rIdx, stuId) => {
    if (!pendingImportData || !stuId) return false;
    const row = pendingImportData.rows[rIdx];
    const trn = (store.tournaments || []).find(t => t.id === pendingImportData.tournamentId) || activeTrn;
    if (!row || !trn) return false;
    store.enrollStudentInTournament(trn.id, stuId, row.category || pendingImportData.category);
    store.updateTournamentParticipantResult(trn.id, stuId, { points: row.points, achievement: row.achievement });
    row.matchedStudentId = stuId;
    row.added = true;
    return true;
  };

  container.querySelectorAll('.trn-import-link-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const rIdx = Number(btn.dataset.row);
      const sel = container.querySelector(`.trn-import-stu-select[data-row="${rIdx}"]`);
      const stuId = sel?.value;
      if (!stuId) return showToast('Select an academy student from the dropdown first.', 'warning');
      if (applyImportedRowToStudent(rIdx, stuId)) {
        showToast('Student added to tournament & achievement synced!', 'success');
        renderTournamentsView(container);
      }
    });
  });

  container.querySelector('#trn-import-enroll-all')?.addEventListener('click', () => {
    if (!pendingImportData) return;
    let count = 0;
    pendingImportData.rows.forEach((r, idx) => {
      const sel = container.querySelector(`.trn-import-stu-select[data-row="${idx}"]`);
      const stuId = sel?.value || r.matchedStudentId;
      if (stuId && applyImportedRowToStudent(idx, stuId)) count++;
    });
    showToast(`Added ${count} matched academy students to tournament!`, 'success');
    renderTournamentsView(container);
  });

  container.querySelector('#trn-toggle-create')?.addEventListener('click', () => {
    showCreateForm = !showCreateForm;
    renderTournamentsView(container);
  });

  if (typeof window !== 'undefined' && window._ncuTrnEscHandler) {
    document.removeEventListener('keydown', window._ncuTrnEscHandler);
    window._ncuTrnEscHandler = null;
  }

  const closeCreateModal = () => {
    if (typeof window !== 'undefined' && window._ncuTrnEscHandler) {
      document.removeEventListener('keydown', window._ncuTrnEscHandler);
      window._ncuTrnEscHandler = null;
    }
    showCreateForm = false;
    renderTournamentsView(container);
  };
  container.querySelector('#trn-create-close')?.addEventListener('click', closeCreateModal);
  container.querySelector('#trn-create-cancel')?.addEventListener('click', closeCreateModal);
  bindSafeBackdropClose(container.querySelector('#trn-create-modal'), closeCreateModal);
  if (showCreateForm && typeof window !== 'undefined') {
    window._ncuTrnEscHandler = (ev) => {
      if (ev.key === 'Escape') closeCreateModal();
    };
    document.addEventListener('keydown', window._ncuTrnEscHandler);
  }

  container.querySelector('#trn-create-save')?.addEventListener('click', () => {
    const name = container.querySelector('#trn-new-name')?.value?.trim();
    if (!name) return showToast('Please enter a tournament name.', 'error');
    store.saveTournament({
      name,
      branchId: container.querySelector('#trn-new-branch')?.value,
      date: container.querySelector('#trn-new-date')?.value,
      format: container.querySelector('#trn-new-format')?.value,
      timeControl: container.querySelector('#trn-new-tc')?.value,
      category: container.querySelector('#trn-new-cat')?.value,
      entryFee: Number(container.querySelector('#trn-new-fee')?.value) || 2000,
      chiefArbiter: container.querySelector('#trn-new-arbiter')?.value
    });
    selectedTournamentId = null;
    showCreateForm = false;
    showToast(`Tournament "${name}" created as a card! Click the card to open results.`, 'success');
    renderTournamentsView(container);
  });

  container.querySelectorAll('.trn-card-clickable').forEach(card => {
    card.addEventListener('click', () => {
      selectedTournamentId = card.dataset.id;
      renderTournamentsView(container);
    });
  });

  container.querySelectorAll('.trn-card-del-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = tournaments.find(t => t.id === btn.dataset.id);
      if (confirm(`Delete tournament "${target?.name || 'this tournament'}"?`)) {
        store.deleteTournament(btn.dataset.id);
        if (selectedTournamentId === btn.dataset.id) selectedTournamentId = null;
        showToast('Tournament deleted.', 'info');
        renderTournamentsView(container);
      }
    });
  });

  container.querySelector('#trn-back-to-cards')?.addEventListener('click', () => {
    selectedTournamentId = null;
    renderTournamentsView(container);
  });

  if (activeTrn) {
    container.querySelector('#trn-del-btn')?.addEventListener('click', () => {
      if (confirm(`Delete tournament "${activeTrn.name}"?`)) {
        store.deleteTournament(activeTrn.id);
        selectedTournamentId = null;
        showToast('Tournament deleted.', 'info');
        renderTournamentsView(container);
      }
    });

    container.querySelector('#trn-enroll-btn')?.addEventListener('click', () => {
      const stuId = container.querySelector('#trn-enroll-student')?.value;
      const cat = container.querySelector('#trn-enroll-cat')?.value?.trim();
      if (!stuId) return;
      store.enrollStudentInTournament(activeTrn.id, stuId, { category: cat || undefined });
      showToast('Student enrolled & synced to Student Profile!', 'success');
      renderTournamentsView(container);
    });

    container.querySelectorAll('.trn-open-stu').forEach(el => {
      el.addEventListener('click', () => {
        if (typeof window.__navigateToTab === 'function') {
          window.__navigateToTab('customers', { studentId: el.dataset.stu });
        }
      });
    });

    container.querySelectorAll('.trn-save-row').forEach(btn => {
      btn.addEventListener('click', () => {
        const stuId = btn.dataset.stu;
        const pts = Number(container.querySelector(`.trn-pts-input[data-stu="${stuId}"]`)?.value || 0);
        const ach = container.querySelector(`.trn-ach-input[data-stu="${stuId}"]`)?.value || '';
        store.updateTournamentParticipant(activeTrn.id, stuId, { points: pts, achievement: ach });
        showToast('Score & Achievement saved and synced to Student Profile!', 'success');
        renderTournamentsView(container);
      });
    });

    container.querySelectorAll('.trn-wa-player').forEach(btn => {
      btn.addEventListener('click', () => {
        const stu = students.find(s => s.id === btn.dataset.stu);
        const p = participants.find(x => x.studentId === btn.dataset.stu);
        if (!stu || !p) return;
        const msg = `*${store.settings?.companyName || 'NINTAVUR CHESS UNION'}*\n*TOURNAMENT RESULT UPDATE*\n\n*Event:* ${activeTrn.name}\n*Player:* ${stu.name} (${stu.studentNo})\n*FIDE ID:* ${stu.fideId || 'N/A'}\n*Score:* ${p.points} Points (Rank #${p.rank})\n*Achievement:* ${p.achievement || 'Official Participant'}\n\nCongratulations on representing NINTAVUR CHESS UNION! `;
        sendWhatsAppToStudent(stu, msg);
      });
    });

    container.querySelectorAll('.trn-sms-player').forEach(btn => {
      btn.addEventListener('click', () => {
        const stu = students.find(s => s.id === btn.dataset.stu);
        const p = participants.find(x => x.studentId === btn.dataset.stu);
        if (!stu || !p) return;
        const msg = `NINTAVUR CHESS UNION: ${stu.name} scored ${p.points} pts (Rank #${p.rank}) in ${activeTrn.name}. Award: ${p.achievement || 'Participant'}.`;
        sendSmsToStudent(stu, msg);
      });
    });

    container.querySelector('#trn-gen-pairings')?.addEventListener('click', () => {
      if (participants.length < 2) return showToast('Enroll at least 2 players to generate Swiss pairings.', 'error');
      const nextRound = (pairings.reduce((m, p) => Math.max(m, Number(p.round) || 0), 0)) + 1;
      const newPairs = generateSwissPairingsForRound(participants, pairings, nextRound);
      activeTrn.pairings = [...newPairs, ...pairings];
      activeTrn.currentRound = nextRound;
      store.saveTournament(activeTrn);
      showToast(`Round ${nextRound} Swiss Pairings generated (${newPairs.length} boards)!`, 'success');
      renderTournamentsView(container);
    });

    container.querySelectorAll('.trn-score-match').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const res = btn.dataset.res;
        const pair = activeTrn.pairings[idx];
        if (!pair || pair.result !== 'Pending') return;
        pair.result = res;
        const w = activeTrn.participants.find(p => p.studentId === pair.whiteId);
        const b = activeTrn.participants.find(p => p.studentId === pair.blackId);
        if (res === '1-0') {
          if (w) { w.points = (Number(w.points) || 0) + 1; w.wins = (w.wins || 0) + 1; }
          if (b) { b.losses = (b.losses || 0) + 1; }
        } else if (res === '0-1') {
          if (b) { b.points = (Number(b.points) || 0) + 1; b.wins = (b.wins || 0) + 1; }
          if (w) { w.losses = (w.losses || 0) + 1; }
        } else if (res === '½-½') {
          if (w) { w.points = (Number(w.points) || 0) + 0.5; w.draws = (w.draws || 0) + 1; }
          if (b) { b.points = (Number(b.points) || 0) + 0.5; b.draws = (b.draws || 0) + 1; }
        }
        store.recalculateTournamentStandings(activeTrn);
        store.saveTournament(activeTrn);
        showToast(`Match scored (${res}) & Student Profiles updated!`, 'success');
        renderTournamentsView(container);
      });
    });
  }
}
