// ==========================================================================
// NINTAVUR CHESS UNION — CORE ACADEMY, TOURNAMENT, ATTENDANCE,
// BRANCH, COACH, WHATSAPP & SMS ENGINE + 108 PRO FEATURES SUITE
// ==========================================================================

import { showToast } from './helpers.js';
import { cleanPhoneNumber } from './whatsappHelper.js';
import { resolveWhatsAppTargetPhone } from './creatorsEngine.js';

// --------------------------------------------------------------------------
// 1. DEFAULT CHESS ACADEMY SEED DATA (Used when initializing an empty academy)
// --------------------------------------------------------------------------

export const DEFAULT_CHESS_CATEGORIES = [
  { id: 'cat-tuition', name: 'Academy Monthly Class Fees', prefix: 'FEE', nextSeq: 1, invoiceTemplate: 'tpl-official-authentic-a4' },
  { id: 'cat-tournament', name: 'Chess Tournament Entry Fees', prefix: 'TRN', nextSeq: 1, invoiceTemplate: 'tpl-official-authentic-a4' },
  { id: 'cat-coaching', name: '1-on-1 Grandmaster Coaching', prefix: 'VIP', nextSeq: 1, invoiceTemplate: 'tpl-official-authentic-a4' },
  { id: 'cat-equipment', name: 'DGT Clocks, Boards & Books', prefix: 'EQP', nextSeq: 1, invoiceTemplate: 'tpl-official-authentic-a4' }
];

export const DEFAULT_CHESS_PRODUCTS = [
  {
    id: 'prod-chess-fee-beg',
    name: 'Monthly Chess Class Fee — Beginner / Foundation Batch',
    sku: 'NCU-FEE-001',
    category: 'Academy Monthly Class Fees',
    brand: 'Nintavur Chess Union',
    costPrice: 0,
    sellingPrice: 3500,
    stock: 999,
    minStockAlert: 5,
    warranty: 'Monthly Membership',
    description: '8 Sessions per month • Opening principles, tactics, endgames & weekly practice tournament.'
  },
  {
    id: 'prod-chess-fee-int',
    name: 'Monthly Chess Class Fee — Intermediate / FIDE Rated Batch',
    sku: 'NCU-FEE-002',
    category: 'Academy Monthly Class Fees',
    brand: 'Nintavur Chess Union',
    costPrice: 0,
    sellingPrice: 4500,
    stock: 999,
    minStockAlert: 5,
    warranty: 'Monthly Membership',
    description: '12 Sessions per month • Positional mastery, middlegame calculation, FIDE tournament prep.'
  },
  {
    id: 'prod-chess-fee-adv',
    name: 'Monthly Chess Class Fee — Advanced / Master Squad',
    sku: 'NCU-FEE-003',
    category: 'Academy Monthly Class Fees',
    brand: 'Nintavur Chess Union',
    costPrice: 0,
    sellingPrice: 6000,
    stock: 999,
    minStockAlert: 5,
    warranty: 'Monthly Membership',
    description: 'Intensive Grandmaster curriculum, opening repertoire analysis & international tournament prep.'
  },
  {
    id: 'prod-chess-trn-entry',
    name: 'Nintavur Chess Union Rapid & Blitz Championship — Tournament Entry Fee',
    sku: 'NCU-TRN-001',
    category: 'Chess Tournament Entry Fees',
    brand: 'Nintavur Chess Union',
    costPrice: 0,
    sellingPrice: 2000,
    stock: 500,
    minStockAlert: 10,
    warranty: 'Official FIDE / Academy Event',
    description: 'Official 7-Round Swiss Tournament entry including certificate, refreshments & FIDE rating evaluation.'
  },
  {
    id: 'prod-chess-board-pro',
    name: 'Weighted Staunton Tournament Chess Set (Roll-up Vinyl Mat + 34 Pieces)',
    sku: 'NCU-EQP-001',
    category: 'DGT Clocks, Boards & Books',
    brand: 'Nintavur Chess Union Official',
    costPrice: 2200,
    sellingPrice: 3800,
    stock: 45,
    minStockAlert: 8,
    warranty: '1 Year Replacement Warranty',
    description: 'FIDE Tournament standard 3.75" King triple-weighted chessmen with extra queens & algebraic mat.'
  },
  {
    id: 'prod-chess-clock-dgt',
    name: 'DGT 2010 Official FIDE Digital Chess Clock & Game Timer',
    sku: 'NCU-EQP-002',
    category: 'DGT Clocks, Boards & Books',
    brand: 'DGT Official',
    costPrice: 9500,
    sellingPrice: 14500,
    stock: 18,
    minStockAlert: 4,
    warranty: '2 Years Official Warranty',
    description: 'FIDE approved digital chess clock with Fischer increment, Bronstein delay & multi-period controls.'
  }
];

export const DEFAULT_BRANCHES = [
  {
    id: 'br-colombo-hq',
    code: 'BR-01',
    name: 'Colombo Grandmaster HQ Branch',
    city: 'Colombo 07',
    address: 'No. 42, Maitland Crescent, Cinnamon Gardens, Colombo 07',
    phone: '0771234501',
    whatsapp: '0771234501',
    headCoachId: 'coach-01',
    headCoachName: 'FM Kavindu Perera',
    capacity: 40,
    tablePairs: 8,
    schedule: 'Sat & Sun (8:30 AM – 12:30 PM) • Wed (3:30 PM – 5:30 PM)',
    monthlyTarget: 250000,
    themeColor: '#3b82f6',
    status: 'Active',
    createdAt: '2026-01-10T08:00:00.000Z'
  },
  {
    id: 'br-kandy-royal',
    code: 'BR-02',
    name: 'Kandy Royal Knights Branch',
    city: 'Kandy',
    address: 'No. 118, Peradeniya Road, Kandy',
    phone: '0771234502',
    whatsapp: '0771234502',
    headCoachId: 'coach-02',
    headCoachName: 'IM Nadeesha Silva',
    capacity: 32,
    tablePairs: 6,
    schedule: 'Sat & Sun (9:00 AM – 1:00 PM) • Thu (3:30 PM – 5:30 PM)',
    monthlyTarget: 180000,
    themeColor: '#10b981',
    status: 'Active',
    createdAt: '2026-01-15T08:00:00.000Z'
  },
  {
    id: 'br-galle-southern',
    code: 'BR-03',
    name: 'Galle Southern Masters Branch',
    city: 'Galle',
    address: 'No. 25, Wakwella Road, Galle',
    phone: '0771234503',
    whatsapp: '0771234503',
    headCoachId: 'coach-03',
    headCoachName: 'WFM Tharushi Fernando',
    capacity: 30,
    tablePairs: 6,
    schedule: 'Fri (3:00 PM – 6:00 PM) • Sun (8:30 AM – 12:00 PM)',
    monthlyTarget: 150000,
    themeColor: '#8b5cf6',
    status: 'Active',
    createdAt: '2026-02-01T08:00:00.000Z'
  }
];

export const DEFAULT_COACHES = [
  {
    id: 'coach-01',
    code: 'PK-COACH-01',
    name: 'Kavindu Perera',
    fideTitle: 'FM (FIDE Master)',
    fideId: '9901245',
    fideRating: 2315,
    branchId: 'br-colombo-hq',
    branchName: 'Colombo Grandmaster HQ Branch',
    phone: '0772345601',
    whatsapp: '0772345601',
    email: 'kavindu@nintavurchess.lk',
    specialization: 'Advanced Openings, Tactical Calculation & FIDE Tournament Prep',
    assignedBatches: ['Advanced / Master Squad', 'Intermediate / FIDE Rated'],
    commissionPct: 30,
    baseSalary: 65000,
    experienceYears: 9,
    status: 'Active',
    createdAt: '2026-01-10T08:00:00.000Z'
  },
  {
    id: 'coach-02',
    code: 'PK-COACH-02',
    name: 'Nadeesha Silva',
    fideTitle: 'IM (International Master)',
    fideId: '9904512',
    fideRating: 2410,
    branchId: 'br-kandy-royal',
    branchName: 'Kandy Royal Knights Branch',
    phone: '0772345602',
    whatsapp: '0772345602',
    email: 'nadeesha@nintavurchess.lk',
    specialization: 'Endgame Mastery, Positional Strategy & National Youth Coaching',
    assignedBatches: ['Intermediate / FIDE Rated', 'Advanced / Master Squad'],
    commissionPct: 35,
    baseSalary: 75000,
    experienceYears: 12,
    status: 'Active',
    createdAt: '2026-01-15T08:00:00.000Z'
  },
  {
    id: 'coach-03',
    code: 'PK-COACH-03',
    name: 'Tharushi Fernando',
    fideTitle: 'WFM (Woman FIDE Master)',
    fideId: '9908834',
    fideRating: 2145,
    branchId: 'br-galle-southern',
    branchName: 'Galle Southern Masters Branch',
    phone: '0772345603',
    whatsapp: '0772345603',
    email: 'tharushi@nintavurchess.lk',
    specialization: 'Junior U8/U10/U12 Foundation, Pattern Recognition & Attacking Chess',
    assignedBatches: ['Beginner / Foundation', 'Intermediate / FIDE Rated'],
    commissionPct: 28,
    baseSalary: 55000,
    experienceYears: 7,
    status: 'Active',
    createdAt: '2026-02-01T08:00:00.000Z'
  },
  {
    id: 'coach-04',
    code: 'PK-COACH-04',
    name: 'Dinesh Jayawardena',
    fideTitle: 'FI (FIDE Instructor)',
    fideId: '9910490',
    fideRating: 1980,
    branchId: 'br-colombo-hq',
    branchName: 'Colombo Grandmaster HQ Branch',
    phone: '0772345604',
    whatsapp: '0772345604',
    email: 'dinesh@nintavurchess.lk',
    specialization: 'Beginner Fundamentals, Chess Tactics & School Team Training',
    assignedBatches: ['Beginner / Foundation'],
    commissionPct: 25,
    baseSalary: 48000,
    experienceYears: 6,
    status: 'Active',
    createdAt: '2026-02-10T08:00:00.000Z'
  }
];

export const DEFAULT_STUDENTS = [
  {
    id: 'stu-001',
    studentNo: 'NCU-STU-0001',
    name: 'Aarav Wijesinghe',
    fideId: '9945102',
    rating: 1620,
    rapidRating: 1645,
    blitzRating: 1590,
    puzzleRating: 1850,
    ageCategory: 'U12',
    age: 11,
    gender: 'Boy',
    beltLevel: 'Rook Level (Advanced)',
    branchId: 'br-colombo-hq',
    branchName: 'Colombo Grandmaster HQ Branch',
    coachId: 'coach-01',
    coachName: 'FM Kavindu Perera',
    batch: 'Advanced / Master Squad',
    phone: '0778100101',
    parentName: 'Rohan Wijesinghe',
    parentPhone: '0778100101',
    whatsappPhone: '0778100101',
    email: 'rohan.w@gmail.com',
    address: 'No. 14, Flower Road, Colombo 07',
    school: 'Royal College, Colombo',
    monthlyFee: 6000,
    feeStatus: 'Paid',
    totalSpent: 18000,
    ordersCount: 3,
    attendancePct: 95,
    classesAttended: 19,
    totalClassesHeld: 20,
    tournamentPoints: 12.5,
    tournamentsPlayedCount: 2,
    tournamentsPlayed: [
      {
        tournamentId: 'trn-2026-01',
        tournamentName: 'Nintavur Chess Union Grand Prix Rapid Championship 2026',
        date: '2026-09-14',
        category: 'U12',
        points: 6.5,
        maxPoints: 7,
        rank: 1,
        achievement: 'Champion — Gold Medal & Trophy',
        ratingChange: '+28'
      },
      {
        tournamentId: 'trn-2026-02',
        tournamentName: 'All-Island Inter-Branch Classical Open 2026',
        date: '2026-10-25',
        category: 'Open',
        points: 6.0,
        maxPoints: 7,
        rank: 2,
        achievement: '1st Runner-Up — Silver Medal',
        ratingChange: '+18'
      }
    ],
    achievements: [
      'Champion — Nintavur Chess Union Grand Prix Rapid 2026 (U12)',
      '1st Runner-Up — All-Island Inter-Branch Classical Open 2026',
      'Best Tactical Combination Award — Colombo HQ',
      '1600+ FIDE Rating Milestone Badge'
    ],
    status: 'Active',
    createdAt: '2026-01-12T09:00:00.000Z',
    updatedAt: '2026-10-25T10:00:00.000Z'
  },
  {
    id: 'stu-002',
    studentNo: 'NCU-STU-0002',
    name: 'Senuri Bandara',
    fideId: '9948219',
    rating: 1540,
    rapidRating: 1560,
    blitzRating: 1510,
    puzzleRating: 1740,
    ageCategory: 'U14',
    age: 13,
    gender: 'Girl',
    beltLevel: 'Bishop Level (Intermediate+)',
    branchId: 'br-colombo-hq',
    branchName: 'Colombo Grandmaster HQ Branch',
    coachId: 'coach-01',
    coachName: 'FM Kavindu Perera',
    batch: 'Intermediate / FIDE Rated',
    phone: '0778100102',
    parentName: 'Chaminda Bandara',
    parentPhone: '0778100102',
    whatsappPhone: '0778100102',
    email: 'chaminda.b@gmail.com',
    address: 'No. 88, Havelock Road, Colombo 05',
    school: 'Visakha Vidyalaya, Colombo',
    monthlyFee: 4500,
    feeStatus: 'Paid',
    totalSpent: 13500,
    ordersCount: 3,
    attendancePct: 90,
    classesAttended: 18,
    totalClassesHeld: 20,
    tournamentPoints: 10.5,
    tournamentsPlayedCount: 2,
    tournamentsPlayed: [
      {
        tournamentId: 'trn-2026-01',
        tournamentName: 'Nintavur Chess Union Grand Prix Rapid Championship 2026',
        date: '2026-09-14',
        category: 'U14',
        points: 5.5,
        maxPoints: 7,
        rank: 2,
        achievement: 'Best Girls Player & Silver Medal ',
        ratingChange: '+16'
      },
      {
        tournamentId: 'trn-2026-02',
        tournamentName: 'All-Island Inter-Branch Classical Open 2026',
        date: '2026-10-25',
        category: 'Open',
        points: 5.0,
        maxPoints: 7,
        rank: 4,
        achievement: 'Best Female Player Award ',
        ratingChange: '+12'
      }
    ],
    achievements: [
      'Best Girls Player — Nintavur Chess Union Grand Prix Rapid 2026',
      'Best Female Player Award — Inter-Branch Classical Open',
      '90%+ Attendance Excellence Star'
    ],
    status: 'Active',
    createdAt: '2026-01-14T09:00:00.000Z',
    updatedAt: '2026-10-25T10:00:00.000Z'
  },
  {
    id: 'stu-003',
    studentNo: 'NCU-STU-0003',
    name: 'Methuka Gunasekara',
    fideId: '9951044',
    rating: 1410,
    rapidRating: 1430,
    blitzRating: 1390,
    puzzleRating: 1610,
    ageCategory: 'U10',
    age: 9,
    gender: 'Boy',
    beltLevel: 'Knight Level (Intermediate)',
    branchId: 'br-colombo-hq',
    branchName: 'Colombo Grandmaster HQ Branch',
    coachId: 'coach-04',
    coachName: 'FI Dinesh Jayawardena',
    batch: 'Intermediate / FIDE Rated',
    phone: '0778100103',
    parentName: 'Nalin Gunasekara',
    parentPhone: '0778100103',
    whatsappPhone: '0778100103',
    email: 'nalin.g@gmail.com',
    address: 'No. 21, Park Street, Colombo 02',
    school: 'Ananda College, Colombo',
    monthlyFee: 4500,
    feeStatus: 'Paid',
    totalSpent: 9000,
    ordersCount: 2,
    attendancePct: 85,
    classesAttended: 17,
    totalClassesHeld: 20,
    tournamentPoints: 5.0,
    tournamentsPlayedCount: 1,
    tournamentsPlayed: [
      {
        tournamentId: 'trn-2026-01',
        tournamentName: 'Nintavur Chess Union Grand Prix Rapid Championship 2026',
        date: '2026-09-14',
        category: 'U10',
        points: 5.0,
        maxPoints: 7,
        rank: 3,
        achievement: '2nd Runner-Up — Bronze Medal (U10)',
        ratingChange: '+14'
      }
    ],
    achievements: [
      '2nd Runner-Up — Nintavur Chess Union Grand Prix Rapid 2026 (U10)',
      'Fastest Checkmate Award (12 Moves)'
    ],
    status: 'Active',
    createdAt: '2026-01-18T09:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z'
  },
  {
    id: 'stu-004',
    studentNo: 'NCU-STU-0004',
    name: 'Dinithi Ratnayake',
    fideId: '9953890',
    rating: 1290,
    rapidRating: 1310,
    blitzRating: 1250,
    puzzleRating: 1490,
    ageCategory: 'U10',
    age: 9,
    gender: 'Girl',
    beltLevel: 'Knight Level (Foundation+)',
    branchId: 'br-colombo-hq',
    branchName: 'Colombo Grandmaster HQ Branch',
    coachId: 'coach-04',
    coachName: 'FI Dinesh Jayawardena',
    batch: 'Beginner / Foundation',
    phone: '0778100104',
    parentName: 'Sujeeva Ratnayake',
    parentPhone: '0778100104',
    whatsappPhone: '0778100104',
    email: 'sujeeva.r@gmail.com',
    address: 'No. 55, Ward Place, Colombo 07',
    school: 'Musaeus College, Colombo',
    monthlyFee: 3500,
    feeStatus: 'Due',
    totalSpent: 7000,
    ordersCount: 2,
    attendancePct: 80,
    classesAttended: 16,
    totalClassesHeld: 20,
    tournamentPoints: 4.5,
    tournamentsPlayedCount: 1,
    tournamentsPlayed: [
      {
        tournamentId: 'trn-2026-01',
        tournamentName: 'Nintavur Chess Union Grand Prix Rapid Championship 2026',
        date: '2026-09-14',
        category: 'U10',
        points: 4.5,
        maxPoints: 7,
        rank: 5,
        achievement: 'Merit Medal — U10 Girls',
        ratingChange: '+10'
      }
    ],
    achievements: [
      'Merit Medal — Nintavur Chess Union Grand Prix Rapid 2026 (U10 Girls)'
    ],
    status: 'Active',
    createdAt: '2026-01-22T09:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z'
  },
  {
    id: 'stu-005',
    studentNo: 'NCU-STU-0005',
    name: 'Kaveesha Ekanayake',
    fideId: '9956112',
    rating: 1695,
    rapidRating: 1710,
    blitzRating: 1660,
    puzzleRating: 1920,
    ageCategory: 'U15',
    age: 14,
    gender: 'Boy',
    beltLevel: 'Queen Level (Master)',
    branchId: 'br-kandy-royal',
    branchName: 'Kandy Royal Knights Branch',
    coachId: 'coach-02',
    coachName: 'IM Nadeesha Silva',
    batch: 'Advanced / Master Squad',
    phone: '0778100105',
    parentName: 'bandula Ekanayake',
    parentPhone: '0778100105',
    whatsappPhone: '0778100105',
    email: 'bandula.e@gmail.com',
    address: 'No. 19, Katugastota Road, Kandy',
    school: 'Trinity College, Kandy',
    monthlyFee: 6000,
    feeStatus: 'Paid',
    totalSpent: 18000,
    ordersCount: 3,
    attendancePct: 100,
    classesAttended: 20,
    totalClassesHeld: 20,
    tournamentPoints: 13.0,
    tournamentsPlayedCount: 2,
    tournamentsPlayed: [
      {
        tournamentId: 'trn-2026-01',
        tournamentName: 'Nintavur Chess Union Grand Prix Rapid Championship 2026',
        date: '2026-09-14',
        category: 'U15',
        points: 6.5,
        maxPoints: 7,
        rank: 1,
        achievement: 'U15 Champion — Gold Trophy',
        ratingChange: '+24'
      },
      {
        tournamentId: 'trn-2026-02',
        tournamentName: 'All-Island Inter-Branch Classical Open 2026',
        date: '2026-10-25',
        category: 'Open',
        points: 6.5,
        maxPoints: 7,
        rank: 1,
        achievement: 'Overall Grand Champion ',
        ratingChange: '+32'
      }
    ],
    achievements: [
      'Overall Grand Champion — Inter-Branch Classical Open 2026',
      'U15 Champion — Nintavur Chess Union Grand Prix Rapid 2026',
      '100% Perfect Attendance Honor Roll '
    ],
    status: 'Active',
    createdAt: '2026-01-25T09:00:00.000Z',
    updatedAt: '2026-10-25T10:00:00.000Z'
  },
  {
    id: 'stu-006',
    studentNo: 'NCU-STU-0006',
    name: 'Hiruni Dissanayake',
    fideId: '9959021',
    rating: 1480,
    rapidRating: 1495,
    blitzRating: 1440,
    puzzleRating: 1680,
    ageCategory: 'U12',
    age: 11,
    gender: 'Girl',
    beltLevel: 'Bishop Level (Intermediate+)',
    branchId: 'br-kandy-royal',
    branchName: 'Kandy Royal Knights Branch',
    coachId: 'coach-02',
    coachName: 'IM Nadeesha Silva',
    batch: 'Intermediate / FIDE Rated',
    phone: '0778100106',
    parentName: 'Upul Dissanayake',
    parentPhone: '0778100106',
    whatsappPhone: '0778100106',
    email: 'upul.d@gmail.com',
    address: 'No. 72, William Gopallawa Mawatha, Kandy',
    school: 'Mahamaya Girls College, Kandy',
    monthlyFee: 4500,
    feeStatus: 'Paid',
    totalSpent: 9000,
    ordersCount: 2,
    attendancePct: 90,
    classesAttended: 18,
    totalClassesHeld: 20,
    tournamentPoints: 5.5,
    tournamentsPlayedCount: 1,
    tournamentsPlayed: [
      {
        tournamentId: 'trn-2026-02',
        tournamentName: 'All-Island Inter-Branch Classical Open 2026',
        date: '2026-10-25',
        category: 'U12',
        points: 5.5,
        maxPoints: 7,
        rank: 3,
        achievement: '2nd Runner-Up — Kandy Royal Star',
        ratingChange: '+15'
      }
    ],
    achievements: [
      '2nd Runner-Up — All-Island Inter-Branch Classical Open 2026',
      'Endgame Solver Excellence Badge'
    ],
    status: 'Active',
    createdAt: '2026-02-02T09:00:00.000Z',
    updatedAt: '2026-10-25T10:00:00.000Z'
  },
  {
    id: 'stu-007',
    studentNo: 'NCU-STU-0007',
    name: 'Santhush De Zoysa',
    fideId: '9962310',
    rating: 1380,
    rapidRating: 1400,
    blitzRating: 1350,
    puzzleRating: 1580,
    ageCategory: 'U12',
    age: 11,
    gender: 'Boy',
    beltLevel: 'Knight Level (Intermediate)',
    branchId: 'br-galle-southern',
    branchName: 'Galle Southern Masters Branch',
    coachId: 'coach-03',
    coachName: 'WFM Tharushi Fernando',
    batch: 'Intermediate / FIDE Rated',
    phone: '0778100107',
    parentName: 'Janaka De Zoysa',
    parentPhone: '0778100107',
    whatsappPhone: '0778100107',
    email: 'janaka.dz@gmail.com',
    address: 'No. 10, Lighthouse Street, Galle Fort',
    school: 'Richmond College, Galle',
    monthlyFee: 4500,
    feeStatus: 'Paid',
    totalSpent: 9000,
    ordersCount: 2,
    attendancePct: 95,
    classesAttended: 19,
    totalClassesHeld: 20,
    tournamentPoints: 5.0,
    tournamentsPlayedCount: 1,
    tournamentsPlayed: [
      {
        tournamentId: 'trn-2026-02',
        tournamentName: 'All-Island Inter-Branch Classical Open 2026',
        date: '2026-10-25',
        category: 'U12',
        points: 5.0,
        maxPoints: 7,
        rank: 4,
        achievement: 'Southern Province Best U12 Player ',
        ratingChange: '+14'
      }
    ],
    achievements: [
      'Southern Province Best U12 Player — Classical Open 2026',
      '95% Attendance Dedication Medal'
    ],
    status: 'Active',
    createdAt: '2026-02-05T09:00:00.000Z',
    updatedAt: '2026-10-25T10:00:00.000Z'
  },
  {
    id: 'stu-008',
    studentNo: 'NCU-STU-0008',
    name: 'Oneli Samarasinghe',
    fideId: '9964805',
    rating: 1240,
    rapidRating: 1260,
    blitzRating: 1210,
    puzzleRating: 1450,
    ageCategory: 'U8',
    age: 8,
    gender: 'Girl',
    beltLevel: 'Pawn Level (Beginner)',
    branchId: 'br-galle-southern',
    branchName: 'Galle Southern Masters Branch',
    coachId: 'coach-03',
    coachName: 'WFM Tharushi Fernando',
    batch: 'Beginner / Foundation',
    phone: '0778100108',
    parentName: 'Dilshan Samarasinghe',
    parentPhone: '0778100108',
    whatsappPhone: '0778100108',
    email: 'dilshan.s@gmail.com',
    address: 'No. 33, Matara Road, Galle',
    school: 'Southlands College, Galle',
    monthlyFee: 3500,
    feeStatus: 'Paid',
    totalSpent: 7000,
    ordersCount: 2,
    attendancePct: 90,
    classesAttended: 18,
    totalClassesHeld: 20,
    tournamentPoints: 4.0,
    tournamentsPlayedCount: 1,
    tournamentsPlayed: [
      {
        tournamentId: 'trn-2026-01',
        tournamentName: 'Nintavur Chess Union Grand Prix Rapid Championship 2026',
        date: '2026-09-14',
        category: 'U8',
        points: 4.0,
        maxPoints: 7,
        rank: 2,
        achievement: 'U8 Girls Silver Medalist ',
        ratingChange: '+12'
      }
    ],
    achievements: [
      'U8 Girls Silver Medalist — Nintavur Chess Union Grand Prix Rapid 2026',
      'Rising Young Prodigy Badge '
    ],
    status: 'Active',
    createdAt: '2026-02-08T09:00:00.000Z',
    updatedAt: '2026-10-25T10:00:00.000Z'
  }
];

export const DEFAULT_TOURNAMENTS = [
  {
    id: 'trn-2026-01',
    code: 'NCU-TRN-2026-01',
    name: 'Nintavur Chess Union Grand Prix Rapid Championship 2026',
    branchId: 'br-colombo-hq',
    branchName: 'Colombo Grandmaster HQ Branch',
    date: '2026-09-14',
    format: 'Swiss System (7 Rounds)',
    timeControl: '15 mins + 10 sec increment (Rapid)',
    category: 'All Age Categories (U8 / U10 / U12 / U15)',
    entryFee: 2000,
    totalRounds: 7,
    currentRound: 7,
    chiefArbiter: 'FA Kavindu Perera',
    prizeFund: 'Rs. 100,000 + Trophies, FIDE Medals & Official Certificates',
    status: 'Completed',
    participants: [
      {
        studentId: 'stu-001',
        studentNo: 'NCU-STU-0001',
        name: 'Aarav Wijesinghe',
        fideId: '9945102',
        rating: 1620,
        branchName: 'Colombo Grandmaster HQ Branch',
        category: 'U12',
        points: 6.5,
        wins: 6,
        draws: 1,
        losses: 0,
        buchholz: 29.5,
        rank: 1,
        achievement: 'Champion — Gold Medal & Trophy',
        ratingChange: '+28'
      },
      {
        studentId: 'stu-005',
        studentNo: 'NCU-STU-0005',
        name: 'Kaveesha Ekanayake',
        fideId: '9956112',
        rating: 1695,
        branchName: 'Kandy Royal Knights Branch',
        category: 'U15',
        points: 6.5,
        wins: 6,
        draws: 1,
        losses: 0,
        buchholz: 28.0,
        rank: 1,
        achievement: 'U15 Champion — Gold Trophy',
        ratingChange: '+24'
      },
      {
        studentId: 'stu-002',
        studentNo: 'NCU-STU-0002',
        name: 'Senuri Bandara',
        fideId: '9948219',
        rating: 1540,
        branchName: 'Colombo Grandmaster HQ Branch',
        category: 'U14',
        points: 5.5,
        wins: 5,
        draws: 1,
        losses: 1,
        buchholz: 26.5,
        rank: 2,
        achievement: 'Best Girls Player & Silver Medal ',
        ratingChange: '+16'
      },
      {
        studentId: 'stu-003',
        studentNo: 'NCU-STU-0003',
        name: 'Methuka Gunasekara',
        fideId: '9951044',
        rating: 1410,
        branchName: 'Colombo Grandmaster HQ Branch',
        category: 'U10',
        points: 5.0,
        wins: 5,
        draws: 0,
        losses: 2,
        buchholz: 24.0,
        rank: 3,
        achievement: '2nd Runner-Up — Bronze Medal (U10)',
        ratingChange: '+14'
      },
      {
        studentId: 'stu-004',
        studentNo: 'NCU-STU-0004',
        name: 'Dinithi Ratnayake',
        fideId: '9953890',
        rating: 1290,
        branchName: 'Colombo Grandmaster HQ Branch',
        category: 'U10',
        points: 4.5,
        wins: 4,
        draws: 1,
        losses: 2,
        buchholz: 22.5,
        rank: 5,
        achievement: 'Merit Medal — U10 Girls',
        ratingChange: '+10'
      },
      {
        studentId: 'stu-008',
        studentNo: 'NCU-STU-0008',
        name: 'Oneli Samarasinghe',
        fideId: '9964805',
        rating: 1240,
        branchName: 'Galle Southern Masters Branch',
        category: 'U8',
        points: 4.0,
        wins: 4,
        draws: 0,
        losses: 3,
        buchholz: 20.0,
        rank: 2,
        achievement: 'U8 Girls Silver Medalist ',
        ratingChange: '+12'
      }
    ],
    pairings: [
      { round: 1, board: 1, whiteId: 'stu-005', whiteName: 'Kaveesha Ekanayake', blackId: 'stu-003', blackName: 'Methuka Gunasekara', result: '1-0' },
      { round: 1, board: 2, whiteId: 'stu-001', whiteName: 'Aarav Wijesinghe', blackId: 'stu-004', blackName: 'Dinithi Ratnayake', result: '1-0' },
      { round: 1, board: 3, whiteId: 'stu-002', whiteName: 'Senuri Bandara', blackId: 'stu-008', blackName: 'Oneli Samarasinghe', result: '1-0' },
      { round: 2, board: 1, whiteId: 'stu-001', whiteName: 'Aarav Wijesinghe', blackId: 'stu-005', blackName: 'Kaveesha Ekanayake', result: '½-½' }
    ],
    createdAt: '2026-09-01T08:00:00.000Z',
    updatedAt: '2026-09-14T18:00:00.000Z'
  },
  {
    id: 'trn-2026-02',
    code: 'NCU-TRN-2026-02',
    name: 'All-Island Inter-Branch Classical Open 2026',
    branchId: 'br-kandy-royal',
    branchName: 'Kandy Royal Knights Branch',
    date: '2026-10-25',
    format: 'Swiss System (7 Rounds)',
    timeControl: '60 mins + 30 sec increment (Classical)',
    category: 'Open & Age Group Championship',
    entryFee: 2500,
    totalRounds: 7,
    currentRound: 7,
    chiefArbiter: 'IA Nadeesha Silva',
    prizeFund: 'Rs. 150,000 + Grandmaster Challenge Cup',
    status: 'Completed',
    participants: [
      {
        studentId: 'stu-005',
        studentNo: 'NCU-STU-0005',
        name: 'Kaveesha Ekanayake',
        fideId: '9956112',
        rating: 1695,
        branchName: 'Kandy Royal Knights Branch',
        category: 'Open',
        points: 6.5,
        wins: 6,
        draws: 1,
        losses: 0,
        buchholz: 30.5,
        rank: 1,
        achievement: 'Overall Grand Champion ',
        ratingChange: '+32'
      },
      {
        studentId: 'stu-001',
        studentNo: 'NCU-STU-0001',
        name: 'Aarav Wijesinghe',
        fideId: '9945102',
        rating: 1620,
        branchName: 'Colombo Grandmaster HQ Branch',
        category: 'Open',
        points: 6.0,
        wins: 5,
        draws: 2,
        losses: 0,
        buchholz: 29.0,
        rank: 2,
        achievement: '1st Runner-Up — Silver Medal',
        ratingChange: '+18'
      },
      {
        studentId: 'stu-006',
        studentNo: 'NCU-STU-0006',
        name: 'Hiruni Dissanayake',
        fideId: '9959021',
        rating: 1480,
        branchName: 'Kandy Royal Knights Branch',
        category: 'U12',
        points: 5.5,
        wins: 5,
        draws: 1,
        losses: 1,
        buchholz: 27.0,
        rank: 3,
        achievement: '2nd Runner-Up — Kandy Royal Star',
        ratingChange: '+15'
      },
      {
        studentId: 'stu-002',
        studentNo: 'NCU-STU-0002',
        name: 'Senuri Bandara',
        fideId: '9948219',
        rating: 1540,
        branchName: 'Colombo Grandmaster HQ Branch',
        category: 'Open',
        points: 5.0,
        wins: 4,
        draws: 2,
        losses: 1,
        buchholz: 25.5,
        rank: 4,
        achievement: 'Best Female Player Award ',
        ratingChange: '+12'
      },
      {
        studentId: 'stu-007',
        studentNo: 'NCU-STU-0007',
        name: 'Santhush De Zoysa',
        fideId: '9962310',
        rating: 1380,
        branchName: 'Galle Southern Masters Branch',
        category: 'U12',
        points: 5.0,
        wins: 5,
        draws: 0,
        losses: 2,
        buchholz: 24.5,
        rank: 4,
        achievement: 'Southern Province Best U12 Player ',
        ratingChange: '+14'
      }
    ],
    pairings: [
      { round: 1, board: 1, whiteId: 'stu-005', whiteName: 'Kaveesha Ekanayake', blackId: 'stu-006', blackName: 'Hiruni Dissanayake', result: '1-0' },
      { round: 1, board: 2, whiteId: 'stu-001', whiteName: 'Aarav Wijesinghe', blackId: 'stu-007', blackName: 'Santhush De Zoysa', result: '1-0' }
    ],
    createdAt: '2026-10-05T08:00:00.000Z',
    updatedAt: '2026-10-25T18:00:00.000Z'
  }
];

export const DEFAULT_ATTENDANCE_SESSIONS = [
  {
    id: 'att-2026-11-08-colombo',
    date: '2026-11-08',
    branchId: 'br-colombo-hq',
    branchName: 'Colombo Grandmaster HQ Branch',
    coachName: 'FM Kavindu Perera',
    topic: 'Sicilian Defense Najdorf & Tactical Pin Combinations',
    records: {
      'stu-001': 'Present',
      'stu-002': 'Present',
      'stu-003': 'Present',
      'stu-004': 'Absent'
    },
    presentCount: 3,
    absentCount: 1,
    lateCount: 0,
    totalStudents: 4
  },
  {
    id: 'att-2026-11-15-colombo',
    date: '2026-11-15',
    branchId: 'br-colombo-hq',
    branchName: 'Colombo Grandmaster HQ Branch',
    coachName: 'FM Kavindu Perera',
    topic: 'Rook & Pawn Endgame Technique (Lucena & Philidor Positions)',
    records: {
      'stu-001': 'Present',
      'stu-002': 'Present',
      'stu-003': 'Present',
      'stu-004': 'Present'
    },
    presentCount: 4,
    absentCount: 0,
    lateCount: 0,
    totalStudents: 4
  },
  {
    id: 'att-2026-11-15-kandy',
    date: '2026-11-15',
    branchId: 'br-kandy-royal',
    branchName: 'Kandy Royal Knights Branch',
    coachName: 'IM Nadeesha Silva',
    topic: 'Queen’s Gambit Declined — Carlsbad Pawn Structure',
    records: {
      'stu-005': 'Present',
      'stu-006': 'Present'
    },
    presentCount: 2,
    absentCount: 0,
    lateCount: 0,
    totalStudents: 2
  },
  {
    id: 'att-2026-11-15-galle',
    date: '2026-11-15',
    branchId: 'br-galle-southern',
    branchName: 'Galle Southern Masters Branch',
    coachName: 'WFM Tharushi Fernando',
    topic: 'Double Attack, Discovered Check & Knight Forks',
    records: {
      'stu-007': 'Present',
      'stu-008': 'Present'
    },
    presentCount: 2,
    absentCount: 0,
    lateCount: 0,
    totalStudents: 2
  }
];

// --------------------------------------------------------------------------
// 2. WHATSAPP & SMS RECEIPT / REPORT / ALERT DISPATCHERS
// --------------------------------------------------------------------------

export function buildStudentFeeWhatsAppAndSmsText(student, orderOrPayment, store) {
  const settings = store?.settings || {};
  const academyName = settings.companyName || 'NINTAVUR CHESS UNION';
  const stuName = student?.name || orderOrPayment?.customer?.name || orderOrPayment?.customerName || 'Student';
  const stuNo = student?.studentNo || 'NCU-STU';
  const fideId = student?.fideId || 'Unrated / Pending';
  const branchName = student?.branchName || 'Main Academy Branch';
  const coachName = student?.coachName || 'Academy Head Coach';
  const invNo = orderOrPayment?.invoiceNumber || orderOrPayment?.receiptNo || 'REC-PKCA';
  const amount = Number(orderOrPayment?.grandTotal || orderOrPayment?.amount || student?.monthlyFee || 0).toLocaleString();
  const paidAmt = Number(orderOrPayment?.advancePayment || orderOrPayment?.amount || student?.monthlyFee || 0).toLocaleString();
  const balance = Number(orderOrPayment?.balancePayment || 0);
  const dateStr = new Date(orderOrPayment?.date || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return ` *${academyName}* 
*OFFICIAL PAYMENT & CLASS RECEIPT*
━━━━━━━━━━━━━━━━━━━━━
 *Receipt / Invoice:* ${invNo}
 *Date:* ${dateStr}

 *Student Name:* ${stuName}
🆔 *Student ID:* ${stuNo}
 *FIDE Official ID:* ${fideId}
 *Branch:* ${branchName}
 *Coach:* ${coachName}
 *Attendance Rate:* ${student?.attendancePct ?? 100}%
 *Tournament Points:* ${student?.tournamentPoints ?? 0} pts

 *Total Billed:* LKR ${amount}
 *Amount Paid:* LKR ${paidAmt}
${balance > 0 ? ` *Balance Due:* LKR ${balance.toLocaleString()}\n` : ' *Status:* PAID IN FULL\n'}━━━━━━━━━━━━━━━━━━━━━
Thank you for training with *${academyName}*! Keep making Grandmaster moves! `;
}

export function buildStudentProgressReportMessage(student, store) {
  const academyName = store?.settings?.companyName || 'NINTAVUR CHESS UNION';
  const achievementsList = Array.isArray(student?.achievements) && student.achievements.length > 0
    ? student.achievements.map((a, i) => ` ${i + 1}. ${a}`).join('\n')
    : ' • Active Academy Tournament Player';

  const tournamentsList = Array.isArray(student?.tournamentsPlayed) && student.tournamentsPlayed.length > 0
    ? student.tournamentsPlayed.map((t, i) => ` ${i + 1}. ${t.tournamentName} (${t.points}/${t.maxPoints || 7} pts — ${t.achievement || 'Participant'})`).join('\n')
    : ' • Enrolled for upcoming Academy Swiss Championship';

  return ` *${academyName}* 
*OFFICIAL STUDENT PERFORMANCE & FIDE REPORT*
━━━━━━━━━━━━━━━━━━━━━
 *Student:* ${student?.name || 'Student'} (${student?.studentNo || 'PKCA'})
 *FIDE ID:* ${student?.fideId || 'N/A'} |  *FIDE Rating:* ${student?.rating || 1200}
 *Branch:* ${student?.branchName || 'Main Branch'}
 *Assigned Coach:* ${student?.coachName || 'Academy Coach'}
 *Academy Rank:* ${student?.beltLevel || 'Knight Level'}

 *ATTENDANCE SUMMARY:*
• Attendance Percentage: *${student?.attendancePct ?? 100}%* (${student?.classesAttended ?? 0}/${student?.totalClassesHeld ?? 0} classes)

 *TOURNAMENTS PLAYED (${student?.tournamentsPlayed?.length || 0}) & POINTS (${student?.tournamentPoints || 0} PTS):*
${tournamentsList}

 *ACHIEVEMENTS & TITLES:*
${achievementsList}
━━━━━━━━━━━━━━━━━━━━━
*${academyName}* — Shaping Future Grandmasters! `;
}

export function sendWhatsAppToStudent(studentOrPhone, messageText) {
  const rawPhone = typeof studentOrPhone === 'string'
    ? studentOrPhone
    : (studentOrPhone?.whatsappPhone || studentOrPhone?.parentPhone || studentOrPhone?.phone || '');
  const resolvedPhone = resolveWhatsAppTargetPhone(rawPhone);
  const cleaned = cleanPhoneNumber(resolvedPhone);
  const encoded = encodeURIComponent(messageText);
  const url = cleaned
    ? `https://api.whatsapp.com/send?phone=${cleaned}&text=${encoded}`
    : `https://api.whatsapp.com/send?text=${encoded}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  showToast(`WhatsApp message opened for ${cleaned || 'recipient'}!`, 'success');
}

export function sendSmsToStudent(studentOrPhone, messageText) {
  const rawPhone = typeof studentOrPhone === 'string'
    ? studentOrPhone
    : (studentOrPhone?.parentPhone || studentOrPhone?.phone || studentOrPhone?.whatsappPhone || '');
  const cleaned = String(rawPhone || '').replace(/[^0-9+]/g, '');
  // Standard SMS URI works across Windows Phone Link, Android, iOS, and desktop SMS handlers
  const sep = /iPad|iPhone|iPod/i.test(navigator.userAgent || '') ? '&' : '?';
  const smsUrl = cleaned
    ? `sms:${cleaned}${sep}body=${encodeURIComponent(messageText)}`
    : `sms:${sep}body=${encodeURIComponent(messageText)}`;
  window.open(smsUrl, '_self');
  // Also copy to clipboard automatically as a helpful backup for desktop operators
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(messageText).catch(() => {});
  }
  showToast(` SMS message dispatched to ${cleaned || 'phone'} (and copied to clipboard)!`, 'success');
}

// --------------------------------------------------------------------------
// 3. FIDE ELO CALCULATOR & SWISS PAIRING GENERATOR
// --------------------------------------------------------------------------

export function calculateFideEloChange(playerRating, opponentRating, score, kFactor = 20) {
  const rA = Number(playerRating) || 1200;
  const rB = Number(opponentRating) || 1200;
  const s = Number(score); // 1 = win, 0.5 = draw, 0 = loss
  const expected = 1 / (1 + Math.pow(10, (rB - rA) / 400));
  const delta = Math.round(kFactor * (s - expected));
  return {
    expectedScore: Number(expected.toFixed(2)),
    delta,
    newRating: Math.max(1000, rA + delta)
  };
}

export function generateSwissPairingsForRound(participants = [], existingPairings = [], roundNo = 1) {
  // Sort by points descending, then rating descending
  const sorted = [...participants].sort((a, b) => {
    if ((b.points || 0) !== (a.points || 0)) return (b.points || 0) - (a.points || 0);
    return (b.rating || 1200) - (a.rating || 1200);
  });

  const playedSet = new Set();
  (existingPairings || []).forEach(p => {
    if (p.whiteId && p.blackId) {
      playedSet.add(`${p.whiteId}__${p.blackId}`);
      playedSet.add(`${p.blackId}__${p.whiteId}`);
    }
  });

  const used = new Set();
  const roundPairings = [];
  let board = 1;

  for (let i = 0; i < sorted.length; i++) {
    const p1 = sorted[i];
    if (!p1 || used.has(p1.studentId)) continue;
    used.add(p1.studentId);

    // Find highest-ranked available opponent not yet played
    let opponent = null;
    for (let j = i + 1; j < sorted.length; j++) {
      const cand = sorted[j];
      if (!cand || used.has(cand.studentId)) continue;
      if (!playedSet.has(`${p1.studentId}__${cand.studentId}`)) {
        opponent = cand;
        break;
      }
    }
    // Fallback if all possible opponents already played
    if (!opponent) {
      for (let j = i + 1; j < sorted.length; j++) {
        const cand = sorted[j];
        if (cand && !used.has(cand.studentId)) {
          opponent = cand;
          break;
        }
      }
    }

    if (opponent) {
      used.add(opponent.studentId);
      const swapColors = (roundNo + board) % 2 === 0;
      roundPairings.push({
        round: roundNo,
        board: board++,
        whiteId: swapColors ? opponent.studentId : p1.studentId,
        whiteName: swapColors ? opponent.name : p1.name,
        whiteRating: swapColors ? opponent.rating : p1.rating,
        blackId: swapColors ? p1.studentId : opponent.studentId,
        blackName: swapColors ? p1.name : opponent.name,
        blackRating: swapColors ? p1.rating : opponent.rating,
        result: 'Pending'
      });
    } else {
      // Odd player receives a 1-point BYE
      roundPairings.push({
        round: roundNo,
        board: board++,
        whiteId: p1.studentId,
        whiteName: p1.name,
        whiteRating: p1.rating,
        blackId: 'BYE',
        blackName: 'BYE (Full Point)',
        blackRating: 0,
        result: '1-0'
      });
    }
  }

  return roundPairings;
}

export function getBeltBadgeFromRating(rating) {
  const r = Number(rating) || 1200;
  if (r >= 2200) return { title: 'Grandmaster Crown ', color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' };
  if (r >= 1800) return { title: 'King Level (Master) ', color: '#a855f7', bg: 'rgba(168,85,247,0.15)' };
  if (r >= 1600) return { title: 'Queen Level (Elite) ', color: '#ec4899', bg: 'rgba(236,72,153,0.15)' };
  if (r >= 1450) return { title: 'Rook Level (Advanced) ', color: '#3b82f6', bg: 'rgba(59,130,246,0.15)' };
  if (r >= 1300) return { title: 'Bishop Level (Inter+) ', color: '#10b981', bg: 'rgba(16,185,129,0.15)' };
  if (r >= 1150) return { title: 'Knight Level (Inter) ', color: '#06b6d4', bg: 'rgba(6,182,212,0.15)' };
  return { title: 'Pawn Level (Foundation) ', color: '#64748b', bg: 'rgba(100,116,139,0.15)' };
}

// --------------------------------------------------------------------------
// 4. 108 PRO CHESS ACADEMY FEATURES REGISTRY (Grouped into 9 Core Pillars)
// --------------------------------------------------------------------------

export const PRO_CHESS_108_FEATURES = [
  // Pillar 1: Multi-Branch & 3D Classroom Table Management (1-12)
  { id: 1, cat: 'Branches & 3D Arena', name: 'Multi-Branch Academy Hub', desc: 'Create and manage unlimited academy branches with city, capacity, schedule, and head coach.' },
  { id: 2, cat: 'Branches & 3D Arena', name: 'Auto-Spawned 3D Branch Zones', desc: 'Every new branch automatically spawns a dedicated 3D classroom space in the 3D Arena.' },
  { id: 3, cat: 'Branches & 3D Arena', name: 'Long Rectangular Double-Sided Chess Tables', desc: 'Face-to-face seated student pairs with 3D chessboards between them for every branch.' },
  { id: 4, cat: 'Branches & 3D Arena', name: 'Roofless Transparent 3D Architecture', desc: 'Open, crystal-clear 3D campus with no roof obstruction and a single central Grandmaster Podium.' },
  { id: 5, cat: 'Branches & 3D Arena', name: '3D Seated Student Rows (No Tables)', desc: 'All students sit in clean auditorium rows in the general student zone with floating overhead details.' },
  { id: 6, cat: 'Branches & 3D Arena', name: '3D Student Click-to-Profile Navigation', desc: 'Clicking any student in the 3D scene immediately opens their full Student Profile Page.' },
  { id: 7, cat: 'Branches & 3D Arena', name: 'Live 3D Overhead Student Badges', desc: 'Displays Student Name, Student ID, FIDE ID, Rating, and Attendance % above each 3D student.' },
  { id: 8, cat: 'Branches & 3D Arena', name: '2D Interactive Branch Chess Table Map', desc: 'Visual double-sided long table board showing face-to-face pairings and live attendance buttons.' },
  { id: 9, cat: 'Branches & 3D Arena', name: 'Branch Capacity & Seat Utilization Meter', desc: 'Real-time tracking of enrolled students vs. branch seating capacity.' },
  { id: 10, cat: 'Branches & 3D Arena', name: 'Branch Revenue & Target Progress Bar', desc: 'Track monthly fee collection against each branch’s financial target.' },
  { id: 11, cat: 'Branches & 3D Arena', name: 'Inter-Branch Student Transfer Tool', desc: 'Reassign students seamlessly between branches while preserving FIDE & attendance history.' },
  { id: 12, cat: 'Branches & 3D Arena', name: 'Branch Timetable & Batch Scheduler', desc: 'Configure class days and time slots for each branch.' },

  // Pillar 2: Grandmaster & FIDE Coach Management (13-24)
  { id: 13, cat: 'Coaches & Faculty', name: 'FIDE Titled Coach Directory', desc: 'Manage GM, IM, FM, WGM, WFM, FI, and NI coaches with official FIDE IDs and ratings.' },
  { id: 14, cat: 'Coaches & Faculty', name: 'Coach-to-Branch Assignment', desc: 'Assign head coaches and assistant coaches to specific branches.' },
  { id: 15, cat: 'Coaches & Faculty', name: 'Coach Student Roster & Load Tracker', desc: 'View exact student count and students assigned under each coach.' },
  { id: 16, cat: 'Coaches & Faculty', name: 'Coach Commission & Payroll Calculator', desc: 'Automatically computes coach monthly base salary + revenue share commission %.' },
  { id: 17, cat: 'Coaches & Faculty', name: 'Coach Specialization Tagging', desc: 'Tag coaches by expertise (Openings, Endgames, Junior Foundation, Tactical Calculation).' },
  { id: 18, cat: 'Coaches & Faculty', name: '1-Click WhatsApp Coach Dispatch', desc: 'Message any coach directly on WhatsApp with class schedules or rosters.' },
  { id: 19, cat: 'Coaches & Faculty', name: 'Coach Student Average Rating KPI', desc: 'Tracks the average FIDE rating and tournament points of each coach’s students.' },
  { id: 20, cat: 'Coaches & Faculty', name: 'Coach Attendance & Session Logger', desc: 'Tracks classes conducted by each coach across branches.' },
  { id: 21, cat: 'Coaches & Faculty', name: 'Chief Arbiter Tournament Assignment', desc: 'Assign FIDE Arbiters (FA/IA) to officiate academy tournaments.' },
  { id: 22, cat: 'Coaches & Faculty', name: 'VIP 1-on-1 Coaching Billing', desc: 'Bill private Grandmaster coaching sessions through POS.' },
  { id: 23, cat: 'Coaches & Faculty', name: 'Coach Performance Leaderboard', desc: 'Ranks coaches by student tournament medals and attendance retention.' },
  { id: 24, cat: 'Coaches & Faculty', name: 'Syllabus & Lesson Topic Tracking', desc: 'Record the chess lesson topic taught in each branch attendance session.' },

  // Pillar 3: Student FIDE CRM & 360° Profile Page (25-40)
  { id: 25, cat: 'Student FIDE CRM', name: 'Unique Student Number Generator', desc: 'Auto-generates sequential `NCU-STU-XXXX` student IDs.' },
  { id: 26, cat: 'Student FIDE CRM', name: 'Official FIDE ID Integration', desc: 'Stores and validates official FIDE ID numbers with direct FIDE profile lookup.' },
  { id: 27, cat: 'Student FIDE CRM', name: 'Triple Rating Tracker (Standard, Rapid, Blitz)', desc: 'Tracks Standard FIDE Rating, Rapid Rating, and Blitz Rating per student.' },
  { id: 28, cat: 'Student FIDE CRM', name: 'Academy Tactical Puzzle Rating', desc: 'Tracks student puzzle rush and tactical calculation rating.' },
  { id: 29, cat: 'Student FIDE CRM', name: 'Parent & Guardian Contact Directory', desc: 'Stores Parent Name, Parent Phone Number, and dedicated WhatsApp Number.' },
  { id: 30, cat: 'Student FIDE CRM', name: 'Chess Belt / Piece Level Progression', desc: 'Automatic rank badges from Pawn Level up to Knight, Bishop, Rook, Queen, King & GM Crown.' },
  { id: 31, cat: 'Student FIDE CRM', name: 'Age Category Auto-Classifier', desc: 'Classifies students into U8, U10, U12, U14, U15, U18, and Open categories.' },
  { id: 32, cat: 'Student FIDE CRM', name: '360° Student Profile Drawer & Full Page', desc: 'Dedicated view showing bio, FIDE stats, branch, coach, tournaments, achievements, attendance, and bills.' },
  { id: 33, cat: 'Student FIDE CRM', name: 'Student Tournament History Timeline', desc: 'Lists every tournament played, date, category, score, rank, and rating gain.' },
  { id: 34, cat: 'Student FIDE CRM', name: 'Student Trophy & Achievement Showcase', desc: 'Displays all medals, trophies, certificates, and special awards won by the student.' },
  { id: 35, cat: 'Student FIDE CRM', name: 'Custom Achievement Awarder', desc: 'Add custom titles or achievements directly to any student profile.' },
  { id: 36, cat: 'Student FIDE CRM', name: 'School & Club Affiliation Field', desc: 'Track each student’s school chess team alongside academy branch.' },
  { id: 37, cat: 'Student FIDE CRM', name: 'Student Fee Status Badge (Paid / Due)', desc: 'Visual status indicator for monthly class fee settlement.' },
  { id: 38, cat: 'Student FIDE CRM', name: '1-Click Bill Student in POS', desc: 'Jump straight from a student profile to POS with student & monthly fee pre-filled.' },
  { id: 39, cat: 'Student FIDE CRM', name: 'Student Search by FIDE ID, No, Name or Phone', desc: 'Instant multi-field filtering across all branches.' },
  { id: 40, cat: 'Student FIDE CRM', name: 'Printable Student FIDE ID Card & Certificate', desc: 'Generate printable academy player profile summary.' },

  // Pillar 4: Classroom Attendance & Participation Analytics (41-54)
  { id: 41, cat: 'Attendance Engine', name: 'Interactive Branch Table Attendance Board', desc: 'Mark Present, Absent, Late, or Excused directly on the double-sided branch chess table.' },
  { id: 42, cat: 'Attendance Engine', name: 'Date-Specific Attendance Calendar', desc: 'Select any class date to view or record student participation for that day.' },
  { id: 43, cat: 'Attendance Engine', name: 'Daily Participation Counter', desc: 'Calculates exact number of students Present, Absent, and Late on each date.' },
  { id: 44, cat: 'Attendance Engine', name: 'Auto-Calculated Student Attendance %', desc: 'Recomputes each student’s lifetime attendance percentage immediately when attendance is saved.' },
  { id: 45, cat: 'Attendance Engine', name: '1-Click Mark All Present / Reset', desc: 'Fast batch roll-call actions for large branch classes.' },
  { id: 46, cat: 'Attendance Engine', name: 'Lesson Topic & Homework Note per Session', desc: 'Record what opening or endgame was taught on each attendance date.' },
  { id: 47, cat: 'Attendance Engine', name: 'Low-Attendance Warning Filter (<75%)', desc: 'Highlights students whose attendance percentage drops below 75%.' },
  { id: 48, cat: 'Attendance Engine', name: 'Parent Absent Alert via WhatsApp & SMS', desc: 'Send instant WhatsApp or SMS notification to parents when a student is marked absent.' },
  { id: 49, cat: 'Attendance Engine', name: 'Date-Wise Participation History Log', desc: 'Review past class dates showing how many students participated on each day.' },
  { id: 50, cat: 'Attendance Engine', name: 'Branch Attendance Comparison KPI', desc: 'Compare average attendance rates across Colombo, Kandy, Galle, and new branches.' },
  { id: 51, cat: 'Attendance Engine', name: '100% Perfect Attendance Honor Badge', desc: 'Automatically flags students with 100% attendance.' },
  { id: 52, cat: 'Attendance Engine', name: 'Student Individual Attendance Log', desc: 'Shows date-by-date Present/Absent badges inside the Student Profile Page.' },
  { id: 53, cat: 'Attendance Engine', name: '3D Scene Attendance Sync', desc: 'Updates 3D student overhead attendance % and seat status in real time.' },
  { id: 54, cat: 'Attendance Engine', name: 'CSV Attendance Sheet Export', desc: 'Export branch attendance records for academy administration.' },

  // Pillar 5: Tournaments, Swiss Pairings, Points & Achievements (55-72)
  { id: 55, cat: 'Tournaments & Swiss', name: 'Multi-Format Tournament Creator', desc: 'Create Swiss System, Round-Robin, Arena, or Knockout chess tournaments.' },
  { id: 56, cat: 'Tournaments & Swiss', name: 'Time Control Presets', desc: 'Support Classical (60+30), Rapid (15+10), and Blitz (3+2) time controls.' },
  { id: 57, cat: 'Tournaments & Swiss', name: '1-Click Academy Student Enrollment', desc: 'Enroll existing students from any branch into a tournament with their FIDE ID and rating.' },
  { id: 58, cat: 'Tournaments & Swiss', name: 'Automated Swiss Pairing Engine', desc: 'Generates Round-by-Round board pairings matching players with equal points and avoiding repeats.' },
  { id: 59, cat: 'Tournaments & Swiss', name: 'Interactive Match Result Buttons (1-0, ½-½, 0-1)', desc: 'Click to score White Win (`1-0`), Draw (`½-½`), or Black Win (`0-1`) on each board.' },
  { id: 60, cat: 'Tournaments & Swiss', name: 'Automatic Player Points Calculation', desc: 'Adds `1.0` for Win, `0.5` for Draw, and `0.0` for Loss to tournament standings.' },
  { id: 61, cat: 'Tournaments & Swiss', name: 'Buchholz Tie-Break Calculator', desc: 'Computes tie-break scores to rank players tied on points.' },
  { id: 62, cat: 'Tournaments & Swiss', name: 'Live Tournament Leaderboard & Standings', desc: 'Real-time ranked table showing Rank, Player, FIDE ID, Branch, W/D/L, Points, and Achievement.' },
  { id: 63, cat: 'Tournaments & Swiss', name: 'Achievement & Medal Awarder per Player', desc: 'Assign Gold Champion , Silver , Bronze , or Best Category awards in the tournament.' },
  { id: 64, cat: 'Tournaments & Swiss', name: '2-Way Student Profile Sync', desc: 'Saving tournament points or achievements immediately updates the Student Profile Page!' },
  { id: 65, cat: 'Tournaments & Swiss', name: 'Automatic FIDE Rating Delta Calculation', desc: 'Calculates rating gain/loss (`+24`, `+16`, etc.) from tournament performance.' },
  { id: 66, cat: 'Tournaments & Swiss', name: 'Odd-Player Full-Point BYE Handling', desc: 'Automatically assigns a 1-point BYE when player count is odd.' },
  { id: 67, cat: 'Tournaments & Swiss', name: 'Tournament Entry Fee POS Integration', desc: 'Collect tournament entry fees and issue official receipts.' },
  { id: 68, cat: 'Tournaments & Swiss', name: 'WhatsApp & SMS Tournament Invite Sender', desc: 'Broadcast tournament details and registration confirmation to parents.' },
  { id: 69, cat: 'Tournaments & Swiss', name: 'Printable Official Tournament Certificate', desc: 'Generate a printable A4 Achievement Certificate for any tournament participant.' },
  { id: 70, cat: 'Tournaments & Swiss', name: 'Category Prize Filter (U8/U10/U12/U15/Open)', desc: 'Filter standings by age category and girls division.' },
  { id: 71, cat: 'Tournaments & Swiss', name: 'Chief Arbiter & Prize Fund Banner', desc: 'Display official FIDE Arbiter and prize pool details on tournament sheets.' },
  { id: 72, cat: 'Tournaments & Swiss', name: 'Cross-Branch Medal Tally', desc: 'Track which branch won the most tournament points and medals.' },

  // Pillar 6: POS Fee Billing, WhatsApp & SMS Receipts (73-86)
  { id: 73, cat: 'Billing, WhatsApp & SMS', name: 'Instant WhatsApp Receipt Dispatch', desc: 'Sends formatted receipt with Student ID, FIDE ID, Branch, Coach & Paid Amount to WhatsApp.' },
  { id: 74, cat: 'Billing, WhatsApp & SMS', name: 'Instant SMS Receipt Dispatch (`sms:`)', desc: 'Triggers native SMS message to parent/student phone number + copies SMS text.' },
  { id: 75, cat: 'Billing, WhatsApp & SMS', name: 'Official Authentic A4 Print Invoice & Receipt', desc: 'Standardized single A4 print template (`tpl-official-authentic-a4`) for all academy billing.' },
  { id: 76, cat: 'Billing, WhatsApp & SMS', name: 'Monthly Tuition Fee Quick-Bill Presets', desc: '1-click billing for Beginner, Intermediate, and Advanced monthly class fees.' },
  { id: 77, cat: 'Billing, WhatsApp & SMS', name: 'Student Progress Report WhatsApp & SMS', desc: 'Send complete FIDE rating, attendance %, and tournament achievement report to parents.' },
  { id: 78, cat: 'Billing, WhatsApp & SMS', name: 'Fee Due Reminder via WhatsApp & SMS', desc: '1-click gentle fee reminder message for students with pending monthly fees.' },
  { id: 79, cat: 'Billing, WhatsApp & SMS', name: 'Chess Shop Inventory & Equipment POS', desc: 'Sell DGT chess clocks, weighted tournament sets, mats, and books with stock deduction.' },
  { id: 80, cat: 'Billing, WhatsApp & SMS', name: 'Advance & Partial Fee Settlement', desc: 'Support partial fee payments and balance clearance receipts.' },
  { id: 81, cat: 'Billing, WhatsApp & SMS', name: 'School / Corporate Chess Quotation Builder', desc: 'Issue formal quotations for school chess clubs and tournament sponsorships.' },
  { id: 82, cat: 'Billing, WhatsApp & SMS', name: '1-Click Quotation to Invoice Conversion', desc: 'Convert approved quotations into official academy invoices.' },
  { id: 83, cat: 'Billing, WhatsApp & SMS', name: 'Auto PDF Download + WhatsApp Drag-and-Drop', desc: 'Downloads vector A4 PDF receipt while opening the parent’s WhatsApp chat.' },
  { id: 84, cat: 'Billing, WhatsApp & SMS', name: 'Multi-Method Payment Ledger', desc: 'Track Cash, Bank Transfer, and Card fee collections.' },
  { id: 85, cat: 'Billing, WhatsApp & SMS', name: 'Supplier & Chess Equipment Restocking', desc: 'Record inbound purchases of chess boards, clocks, medals, and trophies.' },
  { id: 86, cat: 'Billing, WhatsApp & SMS', name: 'Soft-Delete Recycle Bin with Tombstones', desc: 'Safely recover deleted invoices, students, or products.' },

  // Pillar 7: Interactive Chess Training & Arbiter Tools (87-98)
  { id: 87, cat: 'Chess Tools & Training', name: 'Interactive FIDE ELO Rating Calculator', desc: 'Calculate exact FIDE rating changes (`K=40`, `K=20`, `K=10`) for any match.' },
  { id: 88, cat: 'Chess Tools & Training', name: 'Built-In Digital Chess Clock & Game Timer', desc: 'Interactive 2-player chess clock with Fischer increment for classroom practice.' },
  { id: 89, cat: 'Chess Tools & Training', name: 'Daily Chess Tactics & Puzzle Trainer', desc: 'Built-in tactical mate-in-2 and fork/pin puzzles for classroom projection.' },
  { id: 90, cat: 'Chess Tools & Training', name: 'Opening Repertoire Explorer', desc: 'Quick reference for Sicilian, Ruy Lopez, Italian, Queen’s Gambit & King’s Indian.' },
  { id: 91, cat: 'Chess Tools & Training', name: 'Printable A4 Achievement Certificate Studio', desc: 'Generate customized champion & merit certificates for any student.' },
  { id: 92, cat: 'Chess Tools & Training', name: 'FIDE Rules & Arbiter Quick Reference', desc: 'Touch-move, illegal move penalties, draw claims, and tie-break rules.' },
  { id: 93, cat: 'Chess Tools & Training', name: 'Algebraic Notation & PGN Scoresheet Guide', desc: 'Interactive guide for students learning tournament move recording.' },
  { id: 94, cat: 'Chess Tools & Training', name: 'Student Belt Promotion Exam Checklist', desc: 'Criteria for promoting students from Pawn to Knight, Bishop, Rook, and Queen levels.' },
  { id: 95, cat: 'Chess Tools & Training', name: 'Top 10 Academy FIDE Leaderboard', desc: 'Live ranking of the highest-rated students across all branches.' },
  { id: 96, cat: 'Chess Tools & Training', name: 'Top Tournament Point Scorers Leaderboard', desc: 'Ranks students by cumulative tournament points and medals.' },
  { id: 97, cat: 'Chess Tools & Training', name: 'Sibling & Merit Scholarship Discount Calculator', desc: 'Compute fee discounts for siblings or national medalists.' },
  { id: 98, cat: 'Chess Tools & Training', name: 'Parent Portal Summary Card', desc: 'Shareable one-page student summary for parents.' },

  // Pillar 8: Creators Creation, Analytics & Enterprise Security (99-108)
  { id: 99, cat: 'Customization & ERP', name: 'Creators Creation Brand & Logo Studio', desc: 'Customize Academy Name, Logo, Subtitle, and Dashboard Video in real time.' },
  { id: 100, cat: 'Customization & ERP', name: 'Per-Page & Global Visual Theme Customizer', desc: 'Customize background, card color, font family, and accent colors for any page.' },
  { id: 101, cat: 'Customization & ERP', name: 'Sidebar Page Manager (Add, Rename, Hide)', desc: 'Rename any navigation tab, hide unused pages, or add custom academy pages.' },
  { id: 102, cat: 'Customization & ERP', name: 'Canva Studio Visual Invoice Layout Editor', desc: 'Drag-and-drop customization of invoice elements, watermarks, and seals.' },
  { id: 103, cat: 'Customization & ERP', name: '100% Offline-First Local IndexedDB Engine', desc: 'Zero external dependencies; ultra-fast local persistence in `pkca_enterprise_db_v1`.' },
  { id: 104, cat: 'Customization & ERP', name: 'Full JSON Backup & 1-Click Restore', desc: 'Export and import complete academy state including branches, students, and tournaments.' },
  { id: 105, cat: 'Customization & ERP', name: 'Role-Based Staff & Coach Access Control', desc: 'Configure allowed pages per staff member or branch coordinator.' },
  { id: 106, cat: 'Customization & ERP', name: 'Comprehensive System Audit Trail', desc: 'Logs every invoice, student update, attendance session, and tournament action.' },
  { id: 107, cat: 'Customization & ERP', name: 'Multi-Step Undo & Redo Snapshot Engine', desc: 'Instantly undo or redo recent data changes.' },
  { id: 108, cat: 'Customization & ERP', name: 'Executive Financial & Academy Analytics', desc: 'Visual charts for branch revenue, student growth, attendance %, and tournament activity.' }
];

/**
 * Generates temporary connected mockup orders/receipts linked to real DEFAULT_STUDENTS
 * and DEFAULT_CHESS_PRODUCTS across the last 6 months up to today.
 */
export function generateDefaultMockOrders() {
  const now = new Date();
  const makeDate = (monthsAgo, dayOfMonth) => {
    const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, Math.min(dayOfMonth, 28));
    return d.toISOString().slice(0, 10);
  };
  const todayStr = now.toISOString().slice(0, 10);
  const yr = now.getFullYear();

  const configs = [
    { stuIdx: 0, prodIdx: 2, date: todayStr, status: 'Paid', method: 'Bank Transfer', paidRatio: 1 },
    { stuIdx: 1, prodIdx: 1, date: todayStr, status: 'Paid', method: 'Cash', paidRatio: 1 },
    { stuIdx: 2, prodIdx: 3, date: makeDate(0, 2), status: 'Partial', method: 'Cash', paidRatio: 0.5 },
    { stuIdx: 3, prodIdx: 0, date: makeDate(1, 14), status: 'Paid', method: 'Bank Transfer', paidRatio: 1 },
    { stuIdx: 4, prodIdx: 4, date: makeDate(2, 18), status: 'Paid', method: 'Credit Card', paidRatio: 1 },
    { stuIdx: 5, prodIdx: 1, date: makeDate(3, 11), status: 'Paid', method: 'Bank Transfer', paidRatio: 1 },
    { stuIdx: 6, prodIdx: 5, date: makeDate(4, 20), status: 'Paid', method: 'Bank Transfer', paidRatio: 1 },
    { stuIdx: 7, prodIdx: 0, date: makeDate(5, 9), status: 'Paid', method: 'Cash', paidRatio: 1 }
  ];

  return configs.map((cfg, i) => {
    const stu = DEFAULT_STUDENTS[cfg.stuIdx] || DEFAULT_STUDENTS[0];
    const prod = DEFAULT_CHESS_PRODUCTS[cfg.prodIdx] || DEFAULT_CHESS_PRODUCTS[0];
    const unitPrice = Number(prod.sellingPrice) || Number(stu.monthlyFee) || 4500;
    const qty = 1;
    const grandTotal = unitPrice * qty;
    const amountPaid = Math.round(grandTotal * cfg.paidRatio);
    const invNo = `NCU-${yr}-${String(i + 1).padStart(5, '0')}`;

    return {
      id: `ord-mock-${i + 1}`,
      invoiceNumber: invNo,
      date: cfg.date,
      createdAt: `${cfg.date}T10:15:00.000Z`,
      categoryId: prod.categoryId || 'cat-tuition',
      categoryName: prod.category || 'Academy Monthly Class Fees',
      customerId: stu.id,
      customer: {
        id: stu.id,
        name: stu.name,
        phone: stu.parentPhone || stu.phone,
        address: stu.branchName || stu.address,
        serialNo: stu.studentNo || stu.fideId || '',
        model: stu.batch || '',
        equipment: `Monthly Chess Fee (${cfg.date.slice(0, 7)})`
      },
      items: [
        {
          id: prod.id,
          itemCode: prod.sku || prod.itemCode || 'NCU-FEE',
          name: prod.name,
          unitPrice,
          discountPrice: 0,
          quantity: qty,
          total: grandTotal,
          warranty: 'Academy Official Receipt'
        }
      ],
      subtotal: grandTotal,
      discount: 0,
      serviceCharges: 0,
      grandTotal,
      amountPaid,
      paidAmount: amountPaid,
      balanceDue: Math.max(0, grandTotal - amountPaid),
      paymentStatus: cfg.status,
      paymentMethod: cfg.method,
      notes: `${stu.branchName} • Coach: ${stu.coachName}`
    };
  });
}

/**
 * Generates temporary connected mockup quotations linked to real DEFAULT_STUDENTS.
 */
export function generateDefaultMockQuotations() {
  const now = new Date();
  const yr = now.getFullYear();
  const todayStr = now.toISOString().slice(0, 10);
  const stu0 = DEFAULT_STUDENTS[0];
  const stu3 = DEFAULT_STUDENTS[3] || DEFAULT_STUDENTS[1];
  const prodClock = DEFAULT_CHESS_PRODUCTS[5] || DEFAULT_CHESS_PRODUCTS[0];
  const prodSet = DEFAULT_CHESS_PRODUCTS[4] || DEFAULT_CHESS_PRODUCTS[0];

  return [
    {
      id: 'qt-mock-1',
      quotationNumber: `QT-${yr}-00001`,
      date: todayStr,
      validUntil: new Date(now.getTime() + 14 * 86400000).toISOString().slice(0, 10),
      customerId: stu0.id,
      customer: { id: stu0.id, name: stu0.name, phone: stu0.parentPhone || stu0.phone, address: stu0.branchName },
      items: [{ id: prodClock.id, name: prodClock.name, unitPrice: prodClock.sellingPrice, discountPrice: 0, quantity: 1, total: prodClock.sellingPrice }],
      grandTotal: prodClock.sellingPrice,
      status: 'Open'
    },
    {
      id: 'qt-mock-2',
      quotationNumber: `QT-${yr}-00002`,
      date: todayStr,
      validUntil: new Date(now.getTime() + 14 * 86400000).toISOString().slice(0, 10),
      customerId: stu3.id,
      customer: { id: stu3.id, name: stu3.name, phone: stu3.parentPhone || stu3.phone, address: stu3.branchName },
      items: [{ id: prodSet.id, name: prodSet.name, unitPrice: prodSet.sellingPrice, discountPrice: 0, quantity: 2, total: prodSet.sellingPrice * 2 }],
      grandTotal: prodSet.sellingPrice * 2,
      status: 'Sent'
    }
  ];
}

/**
 * Generates class schedule sessions across every day of the current month
 * so the Home Page Class & Branch Schedule Calendar has tasks & classes every day.
 */
export function generateDefaultClassSchedules() {
  const now = new Date();
  const yr = now.getFullYear();
  const mo = now.getMonth();
  const daysInMonth = new Date(yr, mo + 1, 0).getDate();
  const sessions = [];

  const groupTemplates = [
    { branchIdx: 0, coachIdx: 0, groupName: 'Foundation & Tactics Squad', startTime: '15:30', endTime: '17:00' },
    { branchIdx: 0, coachIdx: 3, groupName: 'FIDE Rated Master Prep', startTime: '17:15', endTime: '19:00' },
    { branchIdx: 1, coachIdx: 1, groupName: 'Kandy Intermediate Batch', startTime: '16:00', endTime: '17:45' },
    { branchIdx: 2, coachIdx: 2, groupName: 'Galle Endgame & Rapid Lab', startTime: '15:45', endTime: '17:30' }
  ];

  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const primary = groupTemplates[day % groupTemplates.length];
    const secondary = groupTemplates[(day + 1) % groupTemplates.length];

    [primary, secondary].forEach((tpl, slotIdx) => {
      const br = DEFAULT_BRANCHES[tpl.branchIdx] || DEFAULT_BRANCHES[0];
      const coach = DEFAULT_COACHES[tpl.coachIdx] || DEFAULT_COACHES[0];
      const brStudents = DEFAULT_STUDENTS.filter(s => s.branchId === br.id).map(s => s.id);
      sessions.push({
        id: `cls-auto-${yr}-${mo + 1}-${day}-${slotIdx}`,
        date: dStr,
        startTime: tpl.startTime,
        endTime: tpl.endTime,
        branchId: br.id,
        branchName: br.name,
        groupName: tpl.groupName,
        coachId: coach.id,
        coachName: coach.name,
        studentIds: brStudents
      });
    });
  }

  return sessions;
}
