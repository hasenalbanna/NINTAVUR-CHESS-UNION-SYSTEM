// ==========================================================================
// NINTAVUR CHESS UNION — NCU RATING ENGINE (FIDE-STYLE CALCULATION) & GUIDE
// Starting rating for every registered NCU student: 1200.
// Calculates live rating progression from NCU Tournaments & Online Events
// and explains NCU Rating vs Official FIDE Rating with full guidance.
// ==========================================================================
import { escapeHtml } from './helpers.js';
import { Icon } from './uiSystem.js';

export const INITIAL_NCU_RATING = 1200;

function parsePairResultForSide(resultStr = '', isWhite = true) {
  const s = String(resultStr || '').trim();
  if (!s) return null;
  if (s === '1-0' || s === '1 - 0') return isWhite ? 1 : 0;
  if (s === '0-1' || s === '0 - 1') return isWhite ? 0 : 1;
  if (s === '0.5-0.5' || s === '1/2-1/2' || s === '0.5 - 0.5' || s === '½-½') return 0.5;
  return null;
}

function expectedScore(myRating, oppRating) {
  return 1 / (1 + Math.pow(10, (Number(oppRating || INITIAL_NCU_RATING) - Number(myRating || INITIAL_NCU_RATING)) / 400));
}

function findParticipantEntry(trn, student) {
  const parts = Array.isArray(trn?.participants) ? trn.participants : [];
  const sid = String(student?.id || '');
  const sno = String(student?.studentNo || '').trim().toLowerCase();
  const sName = String(student?.name || '').trim().toLowerCase();
  return parts.find(p =>
    p && (
      (sid && String(p.studentId || '') === sid) ||
      (sno && String(p.studentNo || '').trim().toLowerCase() === sno) ||
      (sName && String(p.name || '').trim().toLowerCase() === sName)
    )
  ) || null;
}

/**
 * Computes a student's live NCU Rating starting from 1200 across all entered NCU tournaments.
 */
export function computeStudentNcuRating(student, allTournaments = []) {
  const s = student || {};
  const sid = String(s.id || '');
  const sno = String(s.studentNo || '').trim().toLowerCase();
  const manualBase = Number(s.rating) > 0 ? Number(s.rating) : INITIAL_NCU_RATING;
  const startingRating = INITIAL_NCU_RATING;

  const sortedTrns = [...(Array.isArray(allTournaments) ? allTournaments : [])]
    .filter(Boolean)
    .sort((a, b) => String(a.date || a.createdAt || '').localeCompare(String(b.date || b.createdAt || '')));

  const events = [];
  let runningRating = startingRating;
  let totalGames = 0;
  let totalPoints = 0;

  sortedTrns.forEach(trn => {
    const part = findParticipantEntry(trn, s);
    const pairings = Array.isArray(trn.pairings) ? trn.pairings : [];
    const myPairs = pairings.filter(pr =>
      pr && (
        (sid && (String(pr.whiteId || '') === sid || String(pr.blackId || '') === sid))
      )
    );

    if (!part && myPairs.length === 0) return;

    const ratingBefore = runningRating;
    const K = totalGames < 30 ? 40 : 20;
    let delta = 0;
    let gamesPlayed = 0;
    let pts = Number(part?.points ?? 0);

    // 1. Exact per-match FIDE calculation if pairings with results exist
    const scoredPairs = myPairs.filter(pr => parsePairResultForSide(pr.result, String(pr.whiteId || '') === sid) !== null);
    if (scoredPairs.length > 0) {
      let sumDelta = 0;
      let pairPts = 0;
      const allParts = Array.isArray(trn.participants) ? trn.participants : [];
      scoredPairs.forEach(pr => {
        const isWhite = String(pr.whiteId || '') === sid;
        const sc = parsePairResultForSide(pr.result, isWhite);
        const oppId = isWhite ? String(pr.blackId || '') : String(pr.whiteId || '');
        const oppPart = allParts.find(x => String(x?.studentId || '') === oppId);
        const oppRating = Number(pr.opponentRating || oppPart?.rating) || INITIAL_NCU_RATING;
        sumDelta += K * (sc - expectedScore(ratingBefore, oppRating));
        pairPts += sc;
        gamesPlayed += 1;
      });
      delta = Math.round(sumDelta);
      if (!(part?.points > 0)) pts = pairPts;
    } else if (part) {
      // 2. Fallback to participant W/D/L or scored points vs tournament field average
      const w = Number(part.wins) || 0;
      const d = Number(part.draws) || 0;
      const l = Number(part.losses) || 0;
      const wdlGames = w + d + l;
      const explicitDeltaMatch = String(part.ratingChange || '').match(/^([+-]?\d+)$/);
      const explicitDelta = explicitDeltaMatch ? Number(explicitDeltaMatch[1]) : null;

      if (wdlGames > 0) {
        gamesPlayed = wdlGames;
        if (!(part.points > 0)) pts = w + d * 0.5;
        const others = (trn.participants || []).filter(x => x && String(x.studentId || '') !== sid);
        const avgOpp = others.length > 0
          ? others.reduce((sum, x) => sum + (Number(x.rating) || INITIAL_NCU_RATING), 0) / others.length
          : INITIAL_NCU_RATING;
        delta = explicitDelta !== null && explicitDelta !== 0
          ? explicitDelta
          : Math.round(K * (pts - gamesPlayed * expectedScore(ratingBefore, avgOpp)));
      } else if (pts > 0 || (explicitDelta !== null && explicitDelta !== 0)) {
        const roundsNum = Number(trn.totalRounds) || 5;
        gamesPlayed = pts > 0 ? Math.max(Math.ceil(pts), Math.min(roundsNum, 7)) : roundsNum;
        const others = (trn.participants || []).filter(x => x && String(x.studentId || '') !== sid);
        const avgOpp = others.length > 0
          ? others.reduce((sum, x) => sum + (Number(x.rating) || INITIAL_NCU_RATING), 0) / others.length
          : INITIAL_NCU_RATING;
        delta = (explicitDelta !== null && explicitDelta !== 0)
          ? explicitDelta
          : Math.round(K * (pts - gamesPlayed * expectedScore(ratingBefore, avgOpp)));
      }
    }

    const ratingAfter = Math.max(400, ratingBefore + delta);
    runningRating = ratingAfter;
    totalGames += gamesPlayed;
    totalPoints += pts;

    events.push({
      tournamentId: trn.id,
      name: trn.name || 'NCU Tournament',
      date: trn.date || String(trn.createdAt || '').slice(0, 10),
      format: trn.format || 'NCU Official Event',
      platform: trn.platform || trn.venue || trn.branchName || 'Nintavur Chess Union',
      category: part?.category || trn.category || 'Open',
      points: pts,
      maxPoints: Number(trn.totalRounds) || 7,
      rank: part?.rank || null,
      wins: Number(part?.wins) || 0,
      draws: Number(part?.draws) || 0,
      losses: Number(part?.losses) || 0,
      gamesPlayed,
      ratingBefore,
      delta,
      ratingAfter,
      achievement: part?.achievement || 'Registered Player',
      status: gamesPlayed > 0 ? 'Rated' : 'Entered (Pending Results)'
    });
  });

  // Preserve manual admin override only when no NCU tournament deltas changed the 1200 base yet
  const currentRating = events.some(e => e.gamesPlayed > 0 || e.delta !== 0)
    ? runningRating
    : manualBase;

  return {
    baseRating: INITIAL_NCU_RATING,
    currentRating,
    totalDelta: currentRating - INITIAL_NCU_RATING,
    tournamentsCount: events.length,
    totalGames,
    totalPoints,
    events
  };
}

/**
 * Opens the interactive NCU Rating breakdown, Tournament history & FIDE Guidance Modal.
 */
export function openNcuRatingModal(student, store) {
  if (typeof document === 'undefined' || !student) return;
  document.getElementById('ncu-rating-info-modal')?.remove();

  const allTrns = Array.isArray(store?.tournaments) ? store.tournaments : [];
  const calc = computeStudentNcuRating(student, allTrns);
  const fideId = String(student.fideId || '').trim();
  const fideRating = Number(student.fideRating) > 0 ? Number(student.fideRating) : null;

  const modal = document.createElement('div');
  modal.id = 'ncu-rating-info-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:10220;background:rgba(10,12,18,0.52);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;font-family:var(--font-sans,"Inter Tight Variable",system-ui,sans-serif);';

  const deltaColor = calc.totalDelta > 0 ? 'var(--success,#137a48)' : calc.totalDelta < 0 ? 'var(--danger,#c02b22)' : 'var(--text-secondary,#4f515a)';
  const deltaSign = calc.totalDelta > 0 ? `+${calc.totalDelta}` : String(calc.totalDelta);

  modal.innerHTML = `
    <div role="dialog" aria-modal="true" aria-label="NCU Rating and FIDE Guide" style="width:100%;max-width:680px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;border-radius:26px;background:var(--canvas,#d4d5d8);color:var(--text-primary,#0e0e10);border:1px solid var(--border,#d0d2d7);box-shadow:0 28px 64px rgba(0,0,0,0.42);">
      <div style="padding:18px 22px;background:var(--surface,#e6e7ea);border-bottom:1px solid var(--border,#d0d2d7);display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <div style="display:flex;align-items:center;gap:12px;min-width:0;">
          <span style="width:40px;height:40px;border-radius:9999px;background:var(--action-bg,#111113);color:var(--action-text,#ffffff);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
            ${Icon('award', { size: 18 })}
          </span>
          <div style="min-width:0;">
            <div style="font-size:12px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.05em;">Nintavur Chess Union</div>
            <h2 style="margin:2px 0 0;font-size:20px;font-weight:700;letter-spacing:-0.02em;">NCU Rating &amp; FIDE Guide</h2>
          </div>
        </div>
        <button type="button" id="ncu-rm-close" class="ds-btn ds-btn-secondary ds-btn-sm" aria-label="Close">Close</button>
      </div>

      <div style="flex:1;overflow-y:auto;padding:18px 22px;display:flex;flex-direction:column;gap:16px;">
        <!-- Live Rating Hero -->
        <section style="border-radius:20px;padding:18px;background:var(--surface,#e6e7ea);border:1px solid var(--border);display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;align-items:center;">
          <div>
            <div style="font-size:12px;font-weight:600;color:var(--text-secondary);">Current NCU Rating</div>
            <div style="font-size:40px;font-weight:700;line-height:1.05;font-variant-numeric:tabular-nums;margin-top:4px;">${calc.currentRating}</div>
            <div style="font-size:12.5px;font-weight:700;color:${deltaColor};margin-top:4px;">
              Started at ${calc.baseRating} · ${calc.totalDelta === 0 ? 'Initial rating' : `${deltaSign} from tournaments`}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div style="padding:10px 12px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:12.5px;color:var(--text-secondary);">NCU Tournaments</span>
              <strong class="ds-num" style="font-size:14px;">${calc.tournamentsCount} Entered</strong>
            </div>
            <div style="padding:10px 12px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:12.5px;color:var(--text-secondary);">Official FIDE ID</span>
              <strong class="ds-num" style="font-size:14px;">${fideId ? `#${escapeHtml(fideId)}${fideRating ? ` (${fideRating})` : ''}` : 'Not linked yet'}</strong>
            </div>
          </div>
        </section>

        <!-- Important Notice: Club-Only Rating -->
        <div style="padding:14px 16px;border-radius:16px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.4);display:flex;gap:10px;align-items:flex-start;">
          <span style="color:var(--warning,#8a5a00);flex-shrink:0;margin-top:2px;">${Icon('alert-triangle', { size: 17 })}</span>
          <div style="font-size:13px;line-height:1.5;">
            <strong>Club Rating Disclaimer:</strong> The <strong>NCU Rating</strong> is strictly an internal rating for <strong>Nintavur Chess Union members only</strong>. It is <strong>NOT an official FIDE rating</strong> issued by the International Chess Federation (FIDE).
          </div>
        </div>

        <!-- Entered Tournaments & Rating Calculation -->
        <section style="border-radius:20px;padding:16px 18px;background:var(--surface,#e6e7ea);border:1px solid var(--border);display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:15.5px;font-weight:700;">Entered Tournaments &amp; NCU Calculation</h3>
              <div style="font-size:12.5px;color:var(--text-secondary);">Calculated dynamically from NCU tournaments &amp; online arenas using FIDE-style Elo math (K=40).</div>
            </div>
          </div>

          ${calc.events.length === 0 ? `
            <div style="padding:16px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px dashed var(--border);font-size:13px;color:var(--text-secondary);text-align:center;">
              No Nintavur Chess Union tournaments entered yet for <strong>${escapeHtml(student.name || 'this player')}</strong>. Once you join an NCU tournament or official online event, it will appear here and update your NCU rating!
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${calc.events.map(ev => {
                const evSign = ev.delta > 0 ? `+${ev.delta}` : String(ev.delta);
                const evCol = ev.delta > 0 ? 'var(--success,#137a48)' : ev.delta < 0 ? 'var(--danger,#c02b22)' : 'var(--text-secondary)';
                return `
                  <div style="padding:12px 14px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:14px;font-weight:700;color:var(--text-primary);">${escapeHtml(ev.name)}</div>
                      <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">
                        ${escapeHtml(ev.date || 'TBA')} · ${escapeHtml(ev.platform)} · Score: <strong>${ev.points}/${ev.maxPoints}</strong>${ev.rank ? ` · Rank #${ev.rank}` : ''}
                      </div>
                    </div>
                    <div style="text-align:right;" class="ds-num">
                      <div style="font-size:13px;font-weight:700;color:${evCol};">${ev.gamesPlayed > 0 ? `${evSign} (${ev.ratingBefore} → ${ev.ratingAfter})` : ev.status}</div>
                      <div style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(ev.achievement)}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </section>

        <!-- Instructions: How to Get NCU Rating -->
        <section style="border-radius:20px;padding:16px 18px;background:var(--surface,#e6e7ea);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">
          <h3 style="margin:0;font-size:15.5px;font-weight:700;">How to Get &amp; Increase Your NCU Rating</h3>
          <ol style="margin:4px 0 0;padding-left:20px;font-size:13.5px;line-height:1.65;color:var(--text-primary);">
            <li><strong>Register with Nintavur Chess Union:</strong> Every new player automatically begins at a <strong>1200 NCU Rating</strong> upon enrollment.</li>
            <li><strong>Play NCU Organized Tournaments:</strong> Register and compete in over-the-board tournaments organized by Nintavur Chess Union branches.</li>
            <li><strong>Play Official NCU Online Events:</strong> Participate in official Nintavur Chess Union tournaments hosted on online platforms (Lichess &amp; Chess.com NCU clubs).</li>
            <li><strong>Automatic Rating Calculation:</strong> After each tournament, your score against opponent ratings adjusts your NCU Rating using the FIDE Elo formula (expected score vs actual points).</li>
          </ol>
        </section>

        <!-- What is FIDE Rating & Guidance -->
        <section style="border-radius:20px;padding:16px 18px;background:var(--surface,#e6e7ea);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">
          <h3 style="margin:0;font-size:15.5px;font-weight:700;">What is an Official FIDE Rating &amp; How to Earn One</h3>
          <p style="margin:0;font-size:13.5px;line-height:1.6;color:var(--text-secondary);">
            A <strong style="color:var(--text-primary);">FIDE Rating</strong> is the official international chess skill rating managed by the <strong>International Chess Federation (FIDE)</strong> across Standard, Rapid, and Blitz formats (minimum published FIDE rating is <strong>1400</strong>). Unlike NCU Rating, a FIDE Rating is recognized worldwide at national and international championships.
          </p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:4px;">
            <div style="padding:12px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);font-size:13px;line-height:1.5;">
              <strong>1. Register for a FIDE ID (CFSL)</strong><br/>
              Apply through the <strong>Chess Federation of Sri Lanka (CFSL)</strong> before entering rated events. Ask your NCU Coach or Branch Admin for registration help.
            </div>
            <div style="padding:12px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);font-size:13px;line-height:1.5;">
              <strong>2. Play FIDE-Rated Tournaments</strong><br/>
              Compete in official FIDE-approved / CFSL national or open district tournaments supervised by licensed FIDE Arbiters.
            </div>
            <div style="padding:12px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);font-size:13px;line-height:1.5;">
              <strong>3. Play 5+ Rated Games &amp; Score 1400+</strong><br/>
              Complete at least <strong>5 games</strong> against FIDE-rated opponents, score at least <strong>0.5 points</strong>, and achieve a performance rating of <strong>1400 or higher</strong>.
            </div>
            <div style="padding:12px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);font-size:13px;line-height:1.5;">
              <strong>4. Verify on FIDE &amp; Link to NCU</strong><br/>
              Once published at <code>ratings.fide.com</code> at the start of the month, give your FIDE ID to NCU Admin so it displays on your student profile!
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  modal.querySelector('#ncu-rm-close')?.addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}
