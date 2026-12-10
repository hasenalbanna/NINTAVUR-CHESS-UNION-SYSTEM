// ==========================================================================
// NINTAVUR CHESS UNION — 3D GRASS CAMPUS, LEFT BRANCH WALLS & GLASS TOWER API
// - Left Side: 1 Big 20-Student Wall per Branch (Name, Contact Number, Percentage %)
// - Right Side: 5-Floor Transparent Nintavur Chess Union Tower (President, CEO, Coaches)
// ==========================================================================

export const REFRESH_MS = 30000;
export const WALL_SLOT_CAPACITY = 20;

export const TOWER_FLOOR_DEFS = [
  { floor: 5, code: 'F5', title: 'Executive Penthouse', subtitle: 'President & CEO Suites', accent: '#f59e0b' },
  { floor: 4, code: 'F4', title: 'Union Board Floor', subtitle: 'Vice President, Secretary & Directors', accent: '#a855f7' },
  { floor: 3, code: 'F3', title: 'Head Coaches Floor', subtitle: 'Head Coaches & Strategy Rooms', accent: '#38bdf8' },
  { floor: 2, code: 'F2', title: 'Coaches & Arbiters', subtitle: 'FIDE Coaches & Trainers', accent: '#10b981' },
  { floor: 1, code: 'F1', title: 'Ground Reception & Ops', subtitle: 'Union Lobby & Coordinators', accent: '#06b6d4' }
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
  return {
    settings: s.settings || {},
    students: toArr(s.customers),
    branches: toArr(s.branches),
    coaches: toArr(s.coaches)
  };
}

export function dataSignature(store) {
  const s = readSource(store);
  const stuSig = s.students.map((st) => {
    const contact = st.phone || st.whatsappPhone || st.parentPhone || '';
    const pct = st.attendancePct !== undefined ? num(st.attendancePct) : 100;
    return `${st.id}:${st.name}:${st.branchId || ''}:${st.branchName || ''}:${contact}:${pct}`;
  }).join(',');
  const brSig = s.branches.map((b) => `${b.id}:${b.name}:${b.themeColor || ''}`).join(',');
  const coSig = s.coaches.map((c) => `${c.id}:${c.name}:${c.post || ''}:${c.towerFloor || ''}:${c.branchId || ''}:${c.phone || ''}`).join(',');
  return [
    s.students.length,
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

  const students = src.students.filter(Boolean).map((st) => {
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
  }).sort((a, b) => {
    if (a.createdAt && b.createdAt && a.createdAt !== b.createdAt) {
      return a.createdAt < b.createdAt ? -1 : 1;
    }
    return a.studentNo.localeCompare(b.studentNo);
  });

  const wallPalette = ['#38bdf8', '#f59e0b', '#10b981', '#a855f7', '#ec4899', '#06b6d4'];
  const assignedIds = new Set();

  let rawBranches = src.branches.filter(Boolean).map((br, idx) => {
    const branchStudents = students.filter(
      (s) => (s.branchId && s.branchId === str(br.id)) || (!s.branchId && s.branchName === str(br.name))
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
        themeColor: '#38bdf8',
        isVirtualStarter: true,
        students: unassigned
      }
    ];
  } else if (unassigned.length > 0) {
    rawBranches[0].students = [...rawBranches[0].students, ...unassigned];
  }

  // Left-side 20-Student Branch Walls
  const walls = [];
  rawBranches.forEach((br) => {
    const list = br.students || [];
    const wallCount = Math.max(1, Math.ceil(list.length / WALL_SLOT_CAPACITY));
    for (let wIdx = 0; wIdx < wallCount; wIdx++) {
      const slice = list.slice(wIdx * WALL_SLOT_CAPACITY, (wIdx + 1) * WALL_SLOT_CAPACITY);
      const avgPct = slice.length
        ? Math.round(slice.reduce((sum, s) => sum + s.percentage, 0) / slice.length)
        : 0;
      const slots = Array.from({ length: WALL_SLOT_CAPACITY }, (_, sIdx) => ({
        slotIndex: sIdx,
        slotNumber: wIdx * WALL_SLOT_CAPACITY + sIdx + 1,
        student: slice[sIdx] || null
      }));
      walls.push({
        wallId: wallCount > 1 ? `${br.id}__w${wIdx + 1}` : br.id,
        branchId: br.id,
        branchName: br.name,
        wallTitle: wallCount > 1 ? `${br.name} (Wall ${wIdx + 1})` : br.name,
        code: br.code,
        themeColor: br.themeColor,
        isVirtualStarter: br.isVirtualStarter,
        capacity: WALL_SLOT_CAPACITY,
        filledCount: slice.length,
        totalBranchStudents: list.length,
        avgPercentage: avgPct,
        slots,
        students: slice
      });
    }
  });

  // Officials & Coaches mapped onto the 5-Floor Transparent Nintavur Chess Union Tower
  const officials = src.coaches.filter(Boolean).map((c) => {
    const post = str(c.post || 'FIDE Coach').trim();
    const rawFl = Number(c.towerFloor);
    const towerFloor = rawFl >= 1 && rawFl <= 5 ? Math.round(rawFl) : inferFloorFromPost(post);
    const isExec = /president|ceo|director|secretary|treasurer/i.test(post);
    return {
      id: str(c.id),
      name: str(c.name || 'Official').trim(),
      post,
      towerFloor,
      fideTitle: str(c.fideTitle || ''),
      phone: str(c.phone || c.whatsapp || '').trim(),
      email: str(c.email || '').trim(),
      branchId: str(c.branchId || ''),
      branchName: str(c.branchName || 'Nintavur Chess Union HQ'),
      isExecutive: isExec
    };
  });

  const towerFloors = TOWER_FLOOR_DEFS.map((def) => {
    const occupants = officials.filter((o) => o.towerFloor === def.floor);
    const roomCount = Math.max(2, occupants.length);
    const rooms = Array.from({ length: roomCount }, (_, rIdx) => ({
      roomIndex: rIdx,
      roomNumber: `${def.floor}0${rIdx + 1}`,
      floor: def.floor,
      occupant: occupants[rIdx] || null,
      suggestedPost: def.floor === 5
        ? (rIdx === 0 ? 'President' : 'CEO')
        : def.floor === 4
          ? (rIdx === 0 ? 'Vice President' : 'General Secretary')
          : def.floor === 3
            ? 'Head Coach'
            : def.floor === 2
              ? 'FIDE Coach'
              : 'Assistant Coach'
    }));
    return {
      ...def,
      occupants,
      rooms
    };
  });

  const avgPercentage = students.length
    ? Math.round(students.reduce((a, s) => a + s.percentage, 0) / students.length)
    : 0;

  return {
    loaded: true,
    company: str(src.settings.companyName || 'NINTAVUR CHESS UNION'),
    students,
    branches: rawBranches,
    officials,
    towerFloors,
    realBranchCount: src.branches.filter(Boolean).length,
    walls,
    kpis: {
      totalBranches: src.branches.filter(Boolean).length,
      totalWalls: walls.length,
      totalStudents: students.length,
      totalOfficials: officials.length,
      avgPercentage
    },
    refreshedAt: Date.now()
  };
}
