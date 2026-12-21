// ==========================================================================
// NINTAVUR CHESS UNION — COACH PERFORMANCE, ATTENDANCE & RANKING ANALYZER
// Combines Coaching Class Attendance Days + Tournament/Arbiting/Award Experience
// + Super Admin 1–5 Star Rating into live Academy Rank & Performance Cards
// ==========================================================================
import { escapeHtml } from './helpers.js';

function calcHoursFromTimes(timeFrom = '', timeTo = '') {
  const parseMin = (t) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim());
    return m ? (Number(m[1]) * 60 + Number(m[2])) : NaN;
  };
  const a = parseMin(timeFrom);
  const b = parseMin(timeTo);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return 0;
  return Math.round(((b - a) / 60) * 10) / 10;
}

export function coachMatchesRecord(rec, coach) {
  if (!rec || !coach) return false;
  const cid = String(coach.id || '').trim();
  const rId = String(rec.coachId || rec.markedByCoachId || '').trim();
  if (cid && rId && cid === rId) return true;
  const cName = String(coach.name || '').toLowerCase().trim();
  const rName = String(rec.coachName || '').toLowerCase().trim();
  if (cName && rName && !rId && cName === rName) return true;
  if (cName && rName && cName === rName) return true;
  return false;
}

export function computeCoachStats(coach, coachAttendanceLogs = [], attendanceSessions = []) {
  const c = coach || {};
  const cid = String(c.id || '');
  const presentDates = new Map();
  const absentDates = new Set();
  let presentSessions = 0;
  let totalHours = 0;

  (Array.isArray(coachAttendanceLogs) ? coachAttendanceLogs : []).forEach(l => {
    if (!coachMatchesRecord(l, c)) return;
    const dKey = String(l.date || '').slice(0, 10);
    if (!dKey) return;
    if (l.status === 'Present' || l.status === 'Half Day' || l.status === 'Present (Unpaid)') {
      const weight = l.status === 'Half Day' ? 0.5 : 1;
      presentDates.set(dKey, Math.max(presentDates.get(dKey) || 0, weight));
      presentSessions += weight;
      const baseHrs = calcHoursFromTimes(l.timeFrom, l.timeTo) || 2;
      const hrs = Number(l.hours) > 0 ? Number(l.hours) : (l.status === 'Half Day' ? Math.round((baseHrs / 2) * 10) / 10 : baseHrs);
      totalHours += hrs;
    } else if (l.status === 'Absent') {
      absentDates.add(dKey);
    }
  });

  // Also credit marked class sessions conducted by this coach if not already logged on that date
  (Array.isArray(attendanceSessions) ? attendanceSessions : []).forEach(s => {
    if (!s) return;
    const sCoachId = String(s.coachId || s.markedByCoachId || '');
    const cName = String(c.name || '').toLowerCase().trim();
    const sName = String(s.coachName || '').toLowerCase().trim();
    const matches = (cid && sCoachId === cid) || (cName && sName && cName === sName);
    if (!matches) return;
    const dKey = String(s.date || '').slice(0, 10);
    if (dKey && !presentDates.has(dKey) && !absentDates.has(dKey)) {
      presentDates.set(dKey, 1);
      presentSessions += 1;
      totalHours += 2;
    }
  });

  let presentDays = 0;
  presentDates.forEach(w => { presentDays += w; });
  presentDays = Math.round(presentDays * 10) / 10;
  let onlyAbsentDays = 0;
  absentDates.forEach(d => { if (!presentDates.has(d)) onlyAbsentDays += 1; });
  const loggedDays = presentDays + onlyAbsentDays;
  const attendanceRatePct = loggedDays > 0 ? Math.round((presentDays / loggedDays) * 100) : (presentDays > 0 ? 100 : 0);

  const tournamentsPlayedCount = Array.isArray(c.tournamentsPlayed) ? c.tournamentsPlayed.length : 0;
  const tournamentsArbitedCount = Array.isArray(c.tournamentsArbited) ? c.tournamentsArbited.length : 0;
  const leadershipCount = Array.isArray(c.leadershipRoles) ? c.leadershipRoles.length : 0;
  const schoolsCount = Array.isArray(c.schoolsPlayed) ? c.schoolsPlayed.length : 0;
  const awardsCount = Array.isArray(c.awards) ? c.awards.length : 0;
  const experienceYears = Math.max(0, Number(c.experienceYears) || 0);
  const fideRating = Math.max(0, Number(c.fideRating) || 0);
  const adminRatingStars = normalizeCoachStars(c.adminRatingStars, 1);

  const totalPortfolioCount = tournamentsPlayedCount + tournamentsArbitedCount + leadershipCount + schoolsCount + awardsCount;

  const attendanceScore = presentDays * 15 + (loggedDays > 0 && attendanceRatePct >= 85 ? 20 : 0);
  const experienceScore =
    tournamentsPlayedCount * 10 +
    tournamentsArbitedCount * 12 +
    leadershipCount * 10 +
    schoolsCount * 6 +
    awardsCount * 12 +
    Math.min(20, experienceYears) * 5 +
    (fideRating > 1000 ? Math.round((fideRating - 1000) / 40) : 0);
  const ratingScore = Math.round(adminRatingStars * 25);
  const totalScore = attendanceScore + experienceScore + ratingScore;

  let tierLabel = 'Foundation Coach';
  if (totalScore >= 320) tierLabel = 'Grandmaster Tier';
  else if (totalScore >= 200) tierLabel = 'Elite Senior';
  else if (totalScore >= 110) tierLabel = 'Certified Active';

  return {
    coachId: cid,
    presentDays,
    absentDays: onlyAbsentDays,
    loggedDays,
    presentSessions,
    presentHours: Math.round(totalHours * 10) / 10,
    attendanceRatePct,
    tournamentsPlayedCount,
    tournamentsArbitedCount,
    leadershipCount,
    schoolsCount,
    awardsCount,
    totalPortfolioCount,
    experienceYears,
    fideRating,
    adminRatingStars,
    attendanceScore,
    experienceScore,
    ratingScore,
    totalScore,
    tierLabel
  };
}

export function analyzeAndRankCoaches(coaches = [], coachAttendanceLogs = [], attendanceSessions = []) {
  const active = (Array.isArray(coaches) ? coaches : []).filter(c => c && !c.archived && c.status !== 'Inactive');
  const enriched = active.map(c => ({
    coach: c,
    stats: computeCoachStats(c, coachAttendanceLogs, attendanceSessions)
  }));
  enriched.sort((a, b) => {
    if (b.stats.totalScore !== a.stats.totalScore) return b.stats.totalScore - a.stats.totalScore;
    if (b.stats.presentDays !== a.stats.presentDays) return b.stats.presentDays - a.stats.presentDays;
    if (b.stats.adminRatingStars !== a.stats.adminRatingStars) return b.stats.adminRatingStars - a.stats.adminRatingStars;
    if (b.stats.totalPortfolioCount !== a.stats.totalPortfolioCount) return b.stats.totalPortfolioCount - a.stats.totalPortfolioCount;
    return String(a.coach.name || '').localeCompare(String(b.coach.name || ''));
  });
  const byId = new Map();
  const ranked = enriched.map((item, idx) => {
    const withRank = { ...item, rank: idx + 1, stats: { ...item.stats, rank: idx + 1 } };
    byId.set(String(item.coach.id), withRank);
    return withRank;
  });
  return { ranked, byId };
}

let _starGradSeq = 0;

export function normalizeCoachStars(val, fallback = 1) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.max(0.5, Math.min(5, Math.round(n * 2) / 2));
}

export function renderStarRatingHtml(stars = 1, { interactive = false, coachId = '', size = 14, showLabel = true } = {}) {
  const count = normalizeCoachStars(stars, 1);
  const starSvg = (mode) => {
    // mode: 'full' | 'half' | 'empty'
    if (mode === 'half') {
      const gid = `ncuHalfStar_${++_starGradSeq}`;
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex-shrink:0;"><defs><linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="50%" stop-color="#f59e0b"/><stop offset="50%" stop-color="transparent" stop-opacity="0"/></linearGradient></defs><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="url(#${gid})"/></svg>`;
    }
    const filled = mode === 'full';
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? '#f59e0b' : 'none'}" stroke="${filled ? '#f59e0b' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex-shrink:0;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  };
  const cid = escapeHtml(String(coachId || ''));
  const items = [1, 2, 3, 4, 5].map(n => {
    const mode = count >= n ? 'full' : (count >= n - 0.5 ? 'half' : 'empty');
    if (interactive) {
      const halfVal = n - 0.5;
      return `
        <span style="position:relative;display:inline-flex;align-items:center;padding:2px;color:var(--text-secondary,#7a869a);opacity:${mode === 'empty' ? '0.42' : '1'};">
          ${starSvg(mode)}
          <button type="button" class="ncu-star-rate-btn" data-coach-star="${halfVal}" data-coach-id="${cid}" title="Set ${halfVal} Stars" aria-label="Rate ${halfVal} stars" style="position:absolute;inset:0 auto 0 0;width:50%;height:100%;background:transparent;border:none;padding:0;cursor:pointer;z-index:2;"></button>
          <button type="button" class="ncu-star-rate-btn" data-coach-star="${n}" data-coach-id="${cid}" title="Set ${n}.0 Stars" aria-label="Rate ${n} stars" style="position:absolute;inset:0 0 0 50%;width:50%;height:100%;background:transparent;border:none;padding:0;cursor:pointer;z-index:2;"></button>
        </span>`;
    }
    return `<span style="display:inline-flex;align-items:center;color:var(--text-secondary,#7a869a);opacity:${mode === 'empty' ? '0.35' : '1'};">${starSvg(mode)}</span>`;
  }).join('');
  return `<span class="ncu-star-rating" style="display:inline-flex;align-items:center;gap:2px;vertical-align:middle;">${items}${showLabel ? `<span style="margin-left:5px;font-size:12px;font-weight:700;color:var(--text-primary);font-variant-numeric:tabular-nums;">${count.toFixed(1)}</span>` : ''}</span>`;
}
