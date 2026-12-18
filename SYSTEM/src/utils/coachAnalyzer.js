// ==========================================================================
// NINTAVUR CHESS UNION — COACH PERFORMANCE, ATTENDANCE & RANKING ANALYZER
// Combines Coaching Class Attendance Days + Tournament/Arbiting/Award Experience
// + Super Admin 1–5 Star Rating into live Academy Rank & Performance Cards
// ==========================================================================
import { escapeHtml } from './helpers.js';

export function computeCoachStats(coach, coachAttendanceLogs = [], attendanceSessions = []) {
  const c = coach || {};
  const cid = String(c.id || '');
  const presentDates = new Set();
  const absentDates = new Set();
  let presentSessions = 0;
  let totalHours = 0;

  (Array.isArray(coachAttendanceLogs) ? coachAttendanceLogs : []).forEach(l => {
    if (!l || String(l.coachId || '') !== cid) return;
    const dKey = String(l.date || '').slice(0, 10);
    if (!dKey) return;
    if (l.status === 'Present') {
      presentDates.add(dKey);
      presentSessions += 1;
      totalHours += Number(l.hours) || 0;
    } else if (l.status === 'Absent') {
      absentDates.add(dKey);
    }
  });

  // Also credit marked class sessions conducted by this coach if not already logged on that date
  (Array.isArray(attendanceSessions) ? attendanceSessions : []).forEach(s => {
    if (!s) return;
    const sCoachId = String(s.coachId || s.markedByCoachId || '');
    if (!sCoachId || sCoachId !== cid) return;
    const dKey = String(s.date || '').slice(0, 10);
    if (dKey && !presentDates.has(dKey) && !absentDates.has(dKey)) {
      presentDates.add(dKey);
      presentSessions += 1;
    }
  });

  const presentDays = presentDates.size;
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
  const adminRatingStars = Math.max(1, Math.min(5, Math.round(Number(c.adminRatingStars) || 1)));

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
  const ratingScore = adminRatingStars * 25;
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

export function renderStarRatingHtml(stars = 1, { interactive = false, coachId = '', size = 14, showLabel = true } = {}) {
  const count = Math.max(1, Math.min(5, Math.round(Number(stars) || 1)));
  const starSvg = (filled) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? '#f59e0b' : 'none'}" stroke="${filled ? '#f59e0b' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex-shrink:0;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  const cid = escapeHtml(String(coachId || ''));
  const items = [1, 2, 3, 4, 5].map(n => {
    const filled = n <= count;
    if (interactive) {
      return `<button type="button" class="ncu-star-rate-btn" data-coach-star="${n}" data-coach-id="${cid}" title="Set ${n} Star${n > 1 ? 's' : ''}" aria-label="Rate ${n} stars" style="background:none;border:none;padding:2px;cursor:pointer;color:var(--text-secondary,#7a869a);display:inline-flex;align-items:center;transition:transform .14s ease;">${starSvg(filled)}</button>`;
    }
    return `<span style="display:inline-flex;align-items:center;color:var(--text-secondary,#7a869a);opacity:${filled ? '1' : '0.35'};">${starSvg(filled)}</span>`;
  }).join('');
  return `<span class="ncu-star-rating" style="display:inline-flex;align-items:center;gap:2px;vertical-align:middle;">${items}${showLabel ? `<span style="margin-left:5px;font-size:12px;font-weight:700;color:var(--text-primary);font-variant-numeric:tabular-nums;">${count}.0</span>` : ''}</span>`;
}
