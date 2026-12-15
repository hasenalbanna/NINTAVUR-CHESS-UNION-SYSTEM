// ==========================================================================
// NINTAVUR CHESS UNION — 3D VERSAILLES ROYAL CHESS PALACE DATA API
// - Central Round Council Table: Officials, CEO, President & Coaches
// - 8 Branch Classrooms: Students seated in their Branch Rooms
// - Strict Privacy Mode for Students & Coaches: ZERO student personal data
//   (only Student Name + Branch Classroom; Coach public details visible)
// ==========================================================================

export const REFRESH_MS = 30000;
export const WALL_SLOT_CAPACITY = 12;

export const TOWER_FLOOR_DEFS = [
  { floor: 5, code: 'F5', title: 'Executive Council', subtitle: 'President & CEO', accent: '#f59e0b' },
  { floor: 4, code: 'F4', title: 'Union Board', subtitle: 'Vice President, Secretary & Directors', accent: '#a855f7' },
  { floor: 3, code: 'F3', title: 'Head Coaches', subtitle: 'Head Coaches & Strategy Leads', accent: '#38bdf8' },
  { floor: 2, code: 'F2', title: 'FIDE Coaches & Arbiters', subtitle: 'Academy Coaches & Trainers', accent: '#10b981' },
  { floor: 1, code: 'F1', title: 'Palace Coordinators', subtitle: 'Assistant Coaches & Operations', accent: '#06b6d4' }
];

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const str = (v) => (v == null ? '' : String(v));

function toArr(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (typeof val === 'object') return Object.values(val);
  return [];
}

export function inferFloorFromPost(postStr) {
  const p = String(postStr || '').toLowerCase();
  if (p.includes('president') && !p.includes('vice')) return 5;
  if (p.includes('ceo') || p.includes('chief executive')) return 5;
  if (p.includes('vice') || p.includes('secretary') || p.includes('treasurer') || p.includes('director')) return 4;
  if (p.includes('head coach')) return 3;
  if (p.includes('assistant') || p.includes('coordinator') || p.includes('reception')) return 1;
  return 2;
}

function readSource(store) {
  const s = store || (typeof window !== 'undefined' && window.__ttsStore) || {};
  const isStudent = typeof s.isStudent === 'function' ? s.isStudent() : false;
  const isCoach = typeof s.isCoach === 'function' ? s.isCoach() : false;
  const viewAsMode = s.viewAsPreview?.mode || '';
  const privacyMode = Boolean(isStudent || isCoach || viewAsMode === 'student' || viewAsMode === 'coach');
  let highlightStudentId = '';
  if (isStudent || viewAsMode === 'student') {
    const myProfile = typeof s.getMyStudentProfile === 'function' ? s.getMyStudentProfile() : null;
    highlightStudentId = str(myProfile?.id || '');
  }
  const palaceRoster = toArr(s.palaceRoster);
  return {
    settings: s.settings || {},
    students: toArr(s.customers),
    palaceRoster,
    branches: toArr(s.branches),
    coaches: toArr(s.coaches),
    privacyMode,
    highlightStudentId
  };
}

export function dataSignature(store) {
  const s = readSource(store);
  const stuList = s.privacyMode && s.palaceRoster.length > 0 ? s.palaceRoster : s.students;
  const stuSig = stuList.map((st) => `${st.id}:${st.name}:${st.branchId || ''}:${st.branchName || ''}`).join(',');
  const brSig = s.branches.map((b) => `${b.id}:${b.name}:${b.themeColor || ''}`).join(',');
  const coSig = s.coaches.map((c) => `${c.id}:${c.name}:${c.post || ''}:${c.fideTitle || ''}:${c.branchId || ''}`).join(',');
  return [
    s.privacyMode ? 'P' : 'A',
    s.highlightStudentId,
    stuList.length,
    s.branches.length,
    s.coaches.length,
    s.settings.companyName || '',
    stuSig,
    brSig,
    coSig
  ].join('|');
}

export function loadCampusData(store) {
  const src = readSource(store);
  const privacyMode = src.privacyMode;

  // Build students list: in privacyMode, strictly strip ALL personal fields (ONLY id, name, branchId, branchName)
  const rawStudentSource = privacyMode && src.palaceRoster.length > 0
    ? src.palaceRoster
    : src.students;

  const students = rawStudentSource.filter(Boolean).map((st) => {
    if (privacyMode) {
      return {
        id: str(st.id),
        name: str(st.name || 'Student').trim(),
        branchId: str(st.branchId || ''),
        branchName: str(st.branchName || 'Nintavur Main Branch')
      };
    }
    const contact = str(st.phone || st.whatsappPhone || st.parentPhone || '').trim();
    const rawPct = st.attendancePct !== undefined && st.attendancePct !== '' ? num(st.attendancePct) : 100;
    const percentage = Math.max(0, Math.min(100, Math.round(rawPct)));
    return {
      id: str(st.id),
      studentNo: str(st.studentNo || 'NCU-STU'),
      name: str(st.name || 'Unnamed Student').trim(),
      contact: contact || 'Not Set',
      rawContact: contact,
      percentage,
      attendancePct: percentage,
      branchId: str(st.branchId),
      branchName: str(st.branchName || 'Nintavur Main Branch'),
      createdAt: str(st.createdAt || '')
    };
  }).sort((a, b) => a.name.localeCompare(b.name));

  // Always provide palaceStudents (clean array used by HeadquartersBuilding.populatePalacePeople)
  const palaceStudents = students;

  const wallPalette = ['#d4af37', '#38bdf8', '#10b981', '#a855f7', '#ec4899', '#06b6d4'];
  const assignedIds = new Set();

  let rawBranches = src.branches.filter(Boolean).map((br, idx) => {
    const branchStudents = students.filter(
      (s) => (s.branchId && s.branchId === str(br.id)) ||
             (!s.branchId && s.branchName && s.branchName.toLowerCase().trim() === str(br.name).toLowerCase().trim())
    );
    branchStudents.forEach((s) => assignedIds.add(s.id));
    return {
      id: str(br.id),
      code: str(br.code || `BR-${String(idx + 1).padStart(2, '0')}`),
      name: str(br.name || `Branch ${idx + 1}`),
      city: str(br.city || ''),
      themeColor: str(br.themeColor || wallPalette[idx % wallPalette.length]),
      isVirtualStarter: false,
      students: branchStudents
    };
  });

  const unassigned = students.filter((s) => !assignedIds.has(s.id));
  if (rawBranches.length === 0) {
    rawBranches = [
      {
        id: '__starter_branch_1__',
        code: 'BR-01',
        name: 'Nintavur Main Branch',
        city: 'Nintavur',
        themeColor: '#d4af37',
        isVirtualStarter: true,
        students: unassigned
      }
    ];
  } else if (unassigned.length > 0) {
    rawBranches[0].students = [...rawBranches[0].students, ...unassigned];
  }

  // Branch classroom summaries (compatible with wall tabs / branch selector)
  const walls = rawBranches.map((br) => {
    const list = br.students || [];
    const avgPct = !privacyMode && list.length
      ? Math.round(list.reduce((sum, s) => sum + (s.percentage || 0), 0) / list.length)
      : 0;
    return {
      wallId: br.id,
      branchId: br.id,
      branchName: br.name,
      wallTitle: br.name,
      code: br.code,
      themeColor: br.themeColor,
      isVirtualStarter: br.isVirtualStarter,
      capacity: WALL_SLOT_CAPACITY,
      filledCount: list.length,
      totalBranchStudents: list.length,
      avgPercentage: avgPct,
      students: list
    };
  });

  // Officials, CEO, President & Coaches seated around the Central Round Council Table
  const officials = src.coaches.filter(Boolean).map((c) => {
    const post = str(c.post || 'FIDE Coach').trim();
    const rawFl = Number(c.towerFloor);
    const towerFloor = rawFl >= 1 && rawFl <= 5 ? Math.round(rawFl) : inferFloorFromPost(post);
    const isExec = /president|ceo|founder|director|secretary|treasurer/i.test(post);
    return {
      id: str(c.id),
      name: str(c.name || 'Official').trim(),
      post,
      towerFloor,
      fideTitle: str(c.fideTitle || ''),
      fideId: str(c.fideId || ''),
      specialization: str(c.specialization || ''),
      experienceYears: num(c.experienceYears || c.experience || 0),
      avatarDataUrl: str(c.avatarDataUrl || ''),
      // Never expose coach phone/email in student/coach privacy mode
      phone: privacyMode ? '' : str(c.phone || c.whatsapp || '').trim(),
      email: privacyMode ? '' : str(c.email || '').trim(),
      branchId: str(c.branchId || ''),
      branchName: str(c.branchName || 'Nintavur Chess Union HQ'),
      isExecutive: isExec
    };
  }).sort((a, b) => (b.towerFloor - a.towerFloor) || a.name.localeCompare(b.name));

  const towerFloors = TOWER_FLOOR_DEFS.map((def) => ({
    ...def,
    occupants: officials.filter((o) => o.towerFloor === def.floor)
  }));

  return {
    loaded: true,
    privacyMode,
    highlightStudentId: src.highlightStudentId,
    company: str(src.settings.companyName || 'NINTAVUR CHESS UNION'),
    students,
    palaceStudents,
    branches: rawBranches,
    officials,
    towerFloors,
    realBranchCount: src.branches.filter(Boolean).length,
    walls,
    kpis: {
      totalBranches: rawBranches.length,
      totalWalls: walls.length,
      totalStudents: students.length,
      totalOfficials: officials.length
    },
    refreshedAt: Date.now()
  };
}
