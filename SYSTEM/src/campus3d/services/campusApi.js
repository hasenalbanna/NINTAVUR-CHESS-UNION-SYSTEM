// ==========================================================================
// NINTAVUR CHESS UNION — 3D ARENA DATA LAYER (READ-ONLY)
// Reads live branches, coaches, students, tournaments & attendance from store.
// ==========================================================================

export const REFRESH_MS = 30000;

const num = (v) => Number(v) || 0;
const str = (v) => (v == null ? '' : String(v));

function toArr(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (typeof val === 'object') return Object.values(val);
  return [];
}

function readSource(store) {
  const s = store || (typeof window !== 'undefined' && window.__ttsStore) || {};
  return {
    settings: s.settings || {},
    students: toArr(s.customers),
    branches: toArr(s.branches),
    coaches: toArr(s.coaches),
    tournaments: toArr(s.tournaments),
    attendanceSessions: toArr(s.attendanceSessions),
    orders: toArr(s.orders)
  };
}

export function dataSignature(store) {
  const s = readSource(store);
  const stuSig = s.students.map(st => {
    const mfCount = st.monthlyFees ? Object.keys(st.monthlyFees).length : 0;
    const mfPaid = st.monthlyFees
      ? Object.values(st.monthlyFees).filter(v => v && (v.status === 'paid' || v.status === 'free')).length
      : 0;
    return `${st.id}:${st.name}:${st.branchId || ''}:${num(st.fideRating || st.rating)}:${st.status || ''}:${st.feeStatus || ''}:${mfCount}/${mfPaid}:${num(st.tournamentPoints)}:${num(st.attendancePct)}`;
  }).join(',');
  const brSig = s.branches.map(b => `${b.id}:${b.name}:${b.headCoachName || ''}`).join(',');
  const coSig = s.coaches.map(c => `${c.id}:${c.name}:${c.branchId || ''}`).join(',');
  return [
    s.students.length,
    s.branches.length,
    s.coaches.length,
    s.tournaments.length,
    s.attendanceSessions.length,
    (store?.orders || []).length,
    s.settings.companyName || '',
    stuSig,
    brSig,
    coSig
  ].join('|');
}

export function loadCampusData(store) {
  const src = readSource(store);

  const students = src.students.filter(Boolean).map((st) => ({
    id: str(st.id),
    studentNo: str(st.studentNo || 'NCU-STU'),
    name: str(st.name || 'Unnamed Student'),
    fideId: str(st.fideId || 'Pending'),
    rating: num(st.rating) || 1200,
    branchId: str(st.branchId),
    branchName: str(st.branchName || 'Main Branch'),
    coachId: str(st.coachId),
    coachName: str(st.coachName || 'Academy Coach'),
    batch: str(st.batch || 'Intermediate'),
    ageCategory: str(st.ageCategory || 'U12'),
    phone: str(st.phone),
    parentName: str(st.parentName),
    parentPhone: str(st.parentPhone || st.phone),
    whatsappPhone: str(st.whatsappPhone || st.parentPhone || st.phone),
    attendancePct: st.attendancePct !== undefined ? num(st.attendancePct) : 100,
    tournamentPoints: num(st.tournamentPoints),
    tournamentsPlayedCount: Array.isArray(st.tournamentsPlayed) ? st.tournamentsPlayed.length : num(st.tournamentsPlayedCount),
    achievements: Array.isArray(st.achievements) ? st.achievements : [],
    feeStatus: str(st.feeStatus || 'Paid')
  }));

  const branches = src.branches.filter(Boolean).map((br) => {
    const branchStudents = students.filter(s => s.branchId === br.id || s.branchName === br.name);
    const branchCoaches = src.coaches.filter(c => c && (c.branchId === br.id || c.branchName === br.name));
    const avgAtt = branchStudents.length
      ? Math.round(branchStudents.reduce((a, s) => a + s.attendancePct, 0) / branchStudents.length)
      : 100;
    return {
      id: str(br.id),
      code: str(br.code || 'BR'),
      name: str(br.name || 'Academy Branch'),
      city: str(br.city),
      headCoachName: str(br.headCoachName || branchCoaches[0]?.name || 'Head Coach'),
      capacity: num(br.capacity) || 32,
      tablePairs: Math.max(4, num(br.tablePairs) || 6, Math.ceil(branchStudents.length / 2)),
      themeColor: str(br.themeColor || '#3b82f6'),
      students: branchStudents,
      coachesCount: branchCoaches.length,
      avgAttendancePct: avgAtt
    };
  });

  const avgAttendance = students.length
    ? Math.round(students.reduce((a, s) => a + s.attendancePct, 0) / students.length)
    : 100;

  const kpis = {
    totalStudents: students.length,
    totalBranches: branches.length,
    totalCoaches: src.coaches.length,
    totalTournaments: src.tournaments.length,
    avgAttendance
  };

  return {
    loaded: true,
    company: str(src.settings.companyName || 'NINTAVUR CHESS UNION'),
    students,
    branches,
    coaches: src.coaches,
    tournaments: src.tournaments,
    kpis,
    refreshedAt: Date.now()
  };
}
