// ==========================================================================
// NINTAVUR CHESS UNION — 4-TIER CHESS CURRICULUM & SKILL ANALYTICS ENGINE
// Grounded syllabus: Beginner -> Intermediate -> Rated Player -> Pro / Master
// ==========================================================================

export const CURRICULUM_DOMAINS = [
  { key: 'openings', label: 'Openings', color: '#2563eb' },
  { key: 'middlegame', label: 'Middlegame', color: '#7c3aed' },
  { key: 'endgame', label: 'Endgame', color: '#059669' },
  { key: 'tactics', label: 'Tactics & Calc', color: '#d97706' },
  { key: 'strategy', label: 'Rules & Prep', color: '#0891b2' }
];

export const CHESS_CURRICULUM_LEVELS = [
  {
    id: 'beginner',
    rank: 1,
    title: 'Beginner Level',
    ratingRange: 'Unrated – 1000',
    accent: '#16a34a',
    description: 'Core rules, piece safety, basic checkmates, opening principles, and eliminating 1-move blunders.',
    categories: [
      {
        id: 'beg_openings',
        domain: 'openings',
        title: 'Opening Principles',
        items: [
          { id: 'b_op_1', text: 'Control the center squares (e4, d4, e5, d5)' },
          { id: 'b_op_2', text: 'Develop minor pieces early (Knights before Bishops)' },
          { id: 'b_op_3', text: 'Castle early for king safety (Kingside & Queenside)' },
          { id: 'b_op_4', text: 'Avoid moving the Queen too early or moving the same piece twice' },
          { id: 'b_op_5', text: 'Recognize & defend Scholar’s Mate and Fool’s Mate' }
        ]
      },
      {
        id: 'beg_middlegame',
        domain: 'middlegame',
        title: 'Middlegame Safety & Piece Play',
        items: [
          { id: 'b_mg_1', text: 'Know exact piece values (P=1, N/B=3, R=5, Q=9)' },
          { id: 'b_mg_2', text: 'Spot and capture undefended ("hanging") pieces' },
          { id: 'b_mg_3', text: 'Protect own pieces before attacking' },
          { id: 'b_mg_4', text: 'Connect the rooks and activate them on open files' },
          { id: 'b_mg_5', text: 'Basic trading judgment (when up material, trade pieces)' }
        ]
      },
      {
        id: 'beg_endgame',
        domain: 'endgame',
        title: 'Basic Checkmates & Pawn Endings',
        items: [
          { id: 'b_eg_1', text: 'Ladder / Two-Rook checkmate vs lone King' },
          { id: 'b_eg_2', text: 'King + Queen vs lone King checkmate (no stalemate)' },
          { id: 'b_eg_3', text: 'King + Rook vs lone King checkmate' },
          { id: 'b_eg_4', text: 'Rule of the Square (catching a passed pawn)' },
          { id: 'b_eg_5', text: 'Basic pawn promotion with King support' }
        ]
      },
      {
        id: 'beg_tactics',
        domain: 'tactics',
        title: 'Fundamental Tactics',
        items: [
          { id: 'b_tc_1', text: 'Fork / Double Attack (Knight, Queen, Pawn forks)' },
          { id: 'b_tc_2', text: 'Absolute & Relative Pins' },
          { id: 'b_tc_3', text: 'Skewer attacks along files & diagonals' },
          { id: 'b_tc_4', text: 'Discovered Attack & Discovered Check' },
          { id: 'b_tc_5', text: 'Back-Rank Mate pattern recognition' }
        ]
      },
      {
        id: 'beg_strategy',
        domain: 'strategy',
        title: 'Rules, Notation & Habits',
        items: [
          { id: 'b_st_1', text: 'Special rules: Castling, En Passant & Pawn Promotion' },
          { id: 'b_st_2', text: 'Difference between Check, Checkmate, Stalemate & Draw' },
          { id: 'b_st_3', text: 'Read & write algebraic chess notation accurately' },
          { id: 'b_st_4', text: 'Touch-move rule & tournament clock etiquette' }
        ]
      }
    ]
  },
  {
    id: 'intermediate',
    rank: 2,
    title: 'Intermediate Level',
    ratingRange: '1000 – 1500',
    accent: '#2563eb',
    description: 'Structured opening repertoire, tactical combinations, pawn structure basics, and practical rook endings.',
    categories: [
      {
        id: 'int_openings',
        domain: 'openings',
        title: 'Opening Repertoire & Plans',
        items: [
          { id: 'i_op_1', text: 'Choose a main White weapon (1.e4 or 1.d4) with core plans' },
          { id: 'i_op_2', text: 'Defend reliably against 1.e4 (Sicilian / French / Caro-Kann / e5)' },
          { id: 'i_op_3', text: 'Defend reliably against 1.d4 (QGD / Slav / KID / Indian structures)' },
          { id: 'i_op_4', text: 'Understand ideas behind Italian Game, Ruy Lopez & Queen’s Gambit' },
          { id: 'i_op_5', text: 'Target f7/f2 weaknesses & handle early gambit traps' }
        ]
      },
      {
        id: 'int_middlegame',
        domain: 'middlegame',
        title: 'Positional Basics & Pawn Structures',
        items: [
          { id: 'i_mg_1', text: 'Identify Isolated, Doubled, Backward & Passed pawns' },
          { id: 'i_mg_2', text: 'Create & occupy Knight Outposts on weak squares' },
          { id: 'i_mg_3', text: 'Use open files, 7th rank infiltration & Bishop Pair advantage' },
          { id: 'i_mg_4', text: 'Recognize opposite-side castling pawn-storm attacks' },
          { id: 'i_mg_5', text: 'Execute basic piece coordination & central breaks' }
        ]
      },
      {
        id: 'int_endgame',
        domain: 'endgame',
        title: 'Opposition & Essential Rook Endings',
        items: [
          { id: 'i_eg_1', text: 'Direct & diagonal King opposition and Key Squares' },
          { id: 'i_eg_2', text: 'Rook endgame: Lucena Position (winning bridge technique)' },
          { id: 'i_eg_3', text: 'Rook endgame: Philidor Position (drawing 3rd-rank defense)' },
          { id: 'i_eg_4', text: 'Active King centralization in the endgame' },
          { id: 'i_eg_5', text: 'Good Bishop vs Bad Bishop & Bishop vs Knight basics' }
        ]
      },
      {
        id: 'int_tactics',
        domain: 'tactics',
        title: 'Multi-Move Tactics & Calculation',
        items: [
          { id: 'i_tc_1', text: 'Deflection, Decoy & Removing the Defender' },
          { id: 'i_tc_2', text: 'Overloading & Interference tactical motifs' },
          { id: 'i_tc_3', text: 'Clearance sacrifices & Zwischenzug (in-between moves)' },
          { id: 'i_tc_4', text: 'Use Checks → Captures → Threats thinking system' },
          { id: 'i_tc_5', text: 'Classic mating patterns (Smothered, Arabian, Anastasia, Epaulette)' }
        ]
      },
      {
        id: 'int_strategy',
        domain: 'strategy',
        title: 'Game Analysis & Time Management',
        items: [
          { id: 'i_st_1', text: 'Post-game review: find own blunders before checking engine' },
          { id: 'i_st_2', text: 'Practical clock management in Rapid & Classical games' },
          { id: 'i_st_3', text: 'Maintain a small game journal of recurring mistakes' }
        ]
      }
    ]
  },
  {
    id: 'rated',
    rank: 3,
    title: 'Rated Player Level',
    ratingRange: 'FIDE / NCU 1500 – 2000',
    accent: '#7c3aed',
    description: 'Deep opening structures, prophylaxis, dynamic sacrifices, complex rook/minor-piece endings, and tournament discipline.',
    categories: [
      {
        id: 'rat_openings',
        domain: 'openings',
        title: 'Opening Preparation & Structures',
        items: [
          { id: 'r_op_1', text: 'Deep theoretical lines in primary White & Black systems' },
          { id: 'r_op_2', text: 'Handle transpositions & sideline deviations logically' },
          { id: 'r_op_3', text: 'Master key pawn structures (Carlsbad, Maroczy, IQP, French chain)' },
          { id: 'r_op_4', text: 'Build targeted opponent prep before tournament rounds' }
        ]
      },
      {
        id: 'rat_middlegame',
        domain: 'middlegame',
        title: 'Prophylaxis & Dynamic Play',
        items: [
          { id: 'r_mg_1', text: 'Prophylactic thinking (stop opponent’s plan before executing own)' },
          { id: 'r_mg_2', text: 'Overprotection & improving the worst-placed piece' },
          { id: 'r_mg_3', text: 'Exchange sacrifices for long-term positional compensation' },
          { id: 'r_mg_4', text: 'Converting temporary advantages into permanent weaknesses' },
          { id: 'r_mg_5', text: 'Defensive resilience & active counterplay in difficult positions' }
        ]
      },
      {
        id: 'rat_endgame',
        domain: 'endgame',
        title: 'Practical & Theoretical Endgames',
        items: [
          { id: 'r_eg_1', text: 'Tarrasch Rule (rook behind passed pawn) & cutting off the King' },
          { id: 'r_eg_2', text: 'Same-colored vs Opposite-colored Bishop endings (attacking & drawing)' },
          { id: 'r_eg_3', text: 'Rook vs Minor Piece evaluation & fortress detection' },
          { id: 'r_eg_4', text: 'Queen + Pawn endings (perpetual check & centralization)' },
          { id: 'r_eg_5', text: 'Triangulation & Zugzwang in pawn and minor-piece endings' }
        ]
      },
      {
        id: 'rat_tactics',
        domain: 'tactics',
        title: 'Candidate Moves & Deep Calculation',
        items: [
          { id: 'r_tc_1', text: 'Structured Candidate Move selection & elimination' },
          { id: 'r_tc_2', text: 'Calculate forcing variations 4–6 plies cleanly without moving pieces' },
          { id: 'r_tc_3', text: 'Intuitive & sound piece sacrifices for King attack / initiative' },
          { id: 'r_tc_4', text: 'Blunder-check discipline during critical moments & time trouble' }
        ]
      },
      {
        id: 'rat_strategy',
        domain: 'strategy',
        title: 'Tournament Discipline & Study Plan',
        items: [
          { id: 'r_st_1', text: 'Annotate full classical tournament games without engine help first' },
          { id: 'r_st_2', text: 'Read classic chess literature (Dvoretsky, Silman, Nimzowitsch, Shereshevsky)' },
          { id: 'r_st_3', text: 'Score sheet accuracy, draw-offer judgment & Swiss pacing' }
        ]
      }
    ]
  },
  {
    id: 'pro',
    rank: 4,
    title: 'Pro / Master Level',
    ratingRange: 'FIDE 2000 – 2400+',
    accent: '#d97706',
    description: 'Elite opening novelties, universal style, micro-nuances, fortress/tablebase mastery, and peak psychological endurance.',
    categories: [
      {
        id: 'pro_openings',
        domain: 'openings',
        title: 'Elite Repertoire & Novelties',
        items: [
          { id: 'p_op_1', text: 'Maintain a flexible, opponent-specific dual/triple repertoire' },
          { id: 'p_op_2', text: 'Engine-backed novelty research & deep sideline testing' },
          { id: 'p_op_3', text: 'Navigate chaotic sharp theory & ultra-quiet technical lines equally' },
          { id: 'p_op_4', text: 'Use database statistics & practical surprise weapons effectively' }
        ]
      },
      {
        id: 'pro_middlegame',
        domain: 'middlegame',
        title: 'Grandmaster Strategy & Intuition',
        items: [
          { id: 'p_mg_1', text: 'Dynamic vs static imbalance evaluation (knowing when to break rules)' },
          { id: 'p_mg_2', text: 'Complex long-range maneuvering in closed & semi-closed positions' },
          { id: 'p_mg_3', text: 'High-level prophylactic mastery & zugzwang creation in middlegame' },
          { id: 'p_mg_4', text: 'Abstract positional sacrifices (long-term initiative & dark-square binds)' }
        ]
      },
      {
        id: 'pro_endgame',
        domain: 'endgame',
        title: 'Master Endgame Technique',
        items: [
          { id: 'p_eg_1', text: 'Theoretical rook defenses (Vancura, Cochrane, short-side/long-side)' },
          { id: 'p_eg_2', text: 'Complex multi-piece technical conversion & principle of two weaknesses' },
          { id: 'p_eg_3', text: 'Endgame studies & paradoxical geometric drawing resources' },
          { id: 'p_eg_4', text: 'Exact pawn breakthrough & tablebase-critical position recall' }
        ]
      },
      {
        id: 'pro_tactics',
        domain: 'tactics',
        title: 'Precision & Practical Calculation',
        items: [
          { id: 'p_tc_1', text: 'Deep tree calculation with accurate resting-point evaluations' },
          { id: 'p_tc_2', text: 'Practical time-trouble weaponization & defense accuracy' },
          { id: 'p_tc_3', text: 'Cross-check intuitive leaps with concrete tactical refutations' }
        ]
      },
      {
        id: 'pro_strategy',
        domain: 'strategy',
        title: 'Peak Performance & Psychology',
        items: [
          { id: 'p_st_1', text: 'Physical conditioning, sleep & multi-round endurance planning' },
          { id: 'p_st_2', text: 'Emotional reset after painful losses & maintaining objectivity' },
          { id: 'p_st_3', text: 'Opponent psychological profiling & match-strategy planning' },
          { id: 'p_st_4', text: 'Mentoring juniors & structured self-coaching cycles' }
        ]
      }
    ]
  }
];

export function getAllLevelSkillIds(levelId) {
  const lvl = CHESS_CURRICULUM_LEVELS.find(l => l.id === levelId);
  if (!lvl) return [];
  const ids = [];
  lvl.categories.forEach(cat => cat.items.forEach(it => ids.push(it.id)));
  return ids;
}

export function getAllSkillIdsUpToLevel(levelId) {
  const target = CHESS_CURRICULUM_LEVELS.find(l => l.id === levelId);
  if (!target) return [];
  const ids = [];
  CHESS_CURRICULUM_LEVELS.forEach(lvl => {
    if (lvl.rank <= target.rank) {
      lvl.categories.forEach(cat => cat.items.forEach(it => ids.push(it.id)));
    }
  });
  return ids;
}

export function computeCurriculumAnalytics(student) {
  const tickedMap = student?.skillChecklist && typeof student.skillChecklist === 'object'
    ? student.skillChecklist
    : {};
  let totalItems = 0;
  let totalTicked = 0;
  const domainTotals = {};
  const domainDone = {};
  CURRICULUM_DOMAINS.forEach(d => { domainTotals[d.key] = 0; domainDone[d.key] = 0; });

  const levelStats = CHESS_CURRICULUM_LEVELS.map(lvl => {
    let lTotal = 0;
    let lDone = 0;
    const catStats = lvl.categories.map(cat => {
      const cTotal = cat.items.length;
      const cDone = cat.items.filter(it => Boolean(tickedMap[it.id])).length;
      lTotal += cTotal;
      lDone += cDone;
      domainTotals[cat.domain] = (domainTotals[cat.domain] || 0) + cTotal;
      domainDone[cat.domain] = (domainDone[cat.domain] || 0) + cDone;
      return {
        id: cat.id,
        title: cat.title,
        domain: cat.domain,
        total: cTotal,
        done: cDone,
        pct: cTotal > 0 ? Math.round((cDone / cTotal) * 100) : 0
      };
    });
    totalItems += lTotal;
    totalTicked += lDone;
    return {
      id: lvl.id,
      rank: lvl.rank,
      title: lvl.title,
      ratingRange: lvl.ratingRange,
      accent: lvl.accent,
      total: lTotal,
      done: lDone,
      pct: lTotal > 0 ? Math.round((lDone / lTotal) * 100) : 0,
      categories: catStats
    };
  });

  const domainStats = CURRICULUM_DOMAINS.map(d => {
    const t = domainTotals[d.key] || 0;
    const dn = domainDone[d.key] || 0;
    return {
      ...d,
      total: t,
      done: dn,
      pct: t > 0 ? Math.round((dn / t) * 100) : 0
    };
  });

  // Determine current earned level (highest level whose prerequisite tiers are >=80% or explicit override)
  let computedLevel = CHESS_CURRICULUM_LEVELS[0];
  for (let i = 0; i < levelStats.length; i++) {
    const ls = levelStats[i];
    if (ls.pct >= 80 && i + 1 < levelStats.length) {
      computedLevel = CHESS_CURRICULUM_LEVELS[i + 1];
    } else if (ls.pct > 0 && i === 0) {
      computedLevel = CHESS_CURRICULUM_LEVELS[0];
    }
  }
  const explicitLvl = student?.curriculumLevel
    ? CHESS_CURRICULUM_LEVELS.find(l => l.id === student.curriculumLevel)
    : null;
  const activeLevel = explicitLvl || computedLevel;

  const overallPct = totalItems > 0 ? Math.round((totalTicked / totalItems) * 100) : 0;
  return {
    tickedMap,
    totalItems,
    totalTicked,
    overallPct,
    activeLevel,
    levelStats,
    domainStats,
    updatedBy: student?.curriculumUpdatedBy || '',
    updatedAt: student?.curriculumUpdatedAt || '',
    coachNote: student?.curriculumNote || ''
  };
}
