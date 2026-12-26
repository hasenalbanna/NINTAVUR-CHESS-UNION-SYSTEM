// ==========================================================================
// NCU TOURNAMENTS — SMART EXCEL / CSV PLAYER IMPORTER & EDIT-BY-EXCEL
// Features:
//  - Detects headers in any order (Phone, Mobile, Contact No, E-mail, Sex, Player ID)
//  - Inspects values when headers are unclear (email @domain, Sri Lankan mobile)
//  - Fixes Excel's dropped leading zero on 9-digit Sri Lankan mobiles (7XXXXXXXX -> 07XXXXXXXX)
//  - NEVER guesses ambiguous dates (e.g. 03/04/2015) — flags them for admin format choice
//  - NEVER guesses gender from name (accepts M, F, Male, Female, Boy, Girl, W only)
//  - Edit-by-Excel: export roster with Player ID, edit, re-import (update matching, create blank, keep missing)
// ==========================================================================
import * as XLSX from 'xlsx';
import {
  deriveAgeCategory,
  deriveCategoryFromRanges,
  findDuplicateCandidates,
  DEFAULT_AGE_CATEGORIES
} from './tournamentEngine.js';

export const EXCEL_FIELD_OPTIONS = [
  { key: '', label: '— Ignore —' },
  { key: 'playerId', label: 'Player ID (for edits)' },
  { key: 'name', label: 'Player Name' },
  { key: 'birthDate', label: 'DOB (Birth Date)' },
  { key: 'gender', label: 'Gender (M / F)' },
  { key: 'phone', label: 'Contact / Mobile' },
  { key: 'email', label: 'Email' },
  { key: 'club', label: 'Club / School' },
  { key: 'fideId', label: 'FIDE ID' },
  { key: 'fideRating', label: 'FIDE Rating' },
  { key: 'category', label: 'Category' }
];

function normHeader(h) {
  return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function normalizeSriLankanPhone(val) {
  const raw = String(val ?? '').trim();
  if (!raw) return '';
  let digits = raw.replace(/[^\d+]/g, '');
  if (/^\+947\d{8}$/.test(digits)) return `0${digits.slice(3)}`;
  if (/^947\d{8}$/.test(digits)) return `0${digits.slice(2)}`;
  const only = digits.replace(/\D/g, '');
  if (/^7\d{8}$/.test(only)) return `0${only}`; // Excel dropped leading 0!
  if (/^07\d{8}$/.test(only)) return only;
  return raw;
}

export function parseStrictGender(val) {
  const s = String(val ?? '').trim().toLowerCase();
  if (s === 'f' || s === 'female' || s === 'woman' || s === 'women' || s === 'girl' || s === 'w') return 'female';
  if (s === 'm' || s === 'male' || s === 'man' || s === 'men' || s === 'boy' || s === 'boys') return 'male';
  return '';
}

export function isAmbiguousDateString(val) {
  const s = String(val ?? '').trim();
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (!m) return false;
  const a = Number(m[1]), b = Number(m[2]);
  return a >= 1 && a <= 12 && b >= 1 && b <= 12 && a !== b;
}

export function parseExcelDate(val, dateOrder = 'DMY') {
  if (val == null || val === '') return { value: '', ambiguous: false };
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return { value: val.toISOString().slice(0, 10), ambiguous: false };
  }
  if (typeof val === 'number') {
    if (Number.isInteger(val) && val >= 1920 && val <= 2030) {
      return { value: String(val), ambiguous: false };
    }
    if (val > 2500 && val < 80000) {
      const dt = new Date(Math.round((val - 25569) * 86400 * 1000));
      if (!Number.isNaN(dt.getTime())) return { value: dt.toISOString().slice(0, 10), ambiguous: false };
    }
    // Plain small numbers (like row index 1, 2, 3...) are NOT valid dates
    return { value: '', ambiguous: false };
  }
  const s = String(val).trim();
  if (!s) return { value: '', ambiguous: false };
  if (/^\d{1,3}$/.test(s)) return { value: '', ambiguous: false };
  if (/^(19|20)\d{2}$/.test(s)) return { value: s, ambiguous: false };
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return { value: s.slice(0, 10), ambiguous: false };
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]), y = m[3];
    if (a > 12 && b <= 12) return { value: `${y}-${String(b).padStart(2, '0')}-${String(a).padStart(2, '0')}`, ambiguous: false };
    if (b > 12 && a <= 12) return { value: `${y}-${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`, ambiguous: false };
    if (a === b && a >= 1 && a <= 12) return { value: `${y}-${String(a).padStart(2, '0')}-${String(a).padStart(2, '0')}`, ambiguous: false };
    if (a <= 12 && b <= 12) {
      if (dateOrder === 'ASK') return { value: s, ambiguous: true };
      const d = dateOrder === 'MDY' ? b : a;
      const mo = dateOrder === 'MDY' ? a : b;
      return { value: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, ambiguous: true };
    }
  }
  return { value: s.slice(0, 10), ambiguous: false };
}

function guessFieldByHeader(header) {
  const hk = normHeader(header);
  if (!hk || /^(no|sno|slno|srno|serial|serialno|num|number|rank|pos|index|row)$/.test(hk)) return '';
  if (/^(playerid|pid|tnid|^id$)$/.test(hk)) return 'playerId';
  if (/^name|fullname|playername|studentname|initials/.test(hk)) return 'name';
  if (/dob|dateofbirth|birth|birthday|byear|yob|yearofbirth/.test(hk)) return 'birthDate';
  if (/gender|^sex$|mf/.test(hk)) return 'gender';
  if (/contact|phone|mobile|whatsapp|^tel$|phoneno|mobileno|contactno/.test(hk)) return 'phone';
  if (/email|mail|gmail/.test(hk)) return 'email';
  if (/fideid|fidid|^fide$|^fid$/.test(hk)) return 'fideId';
  if (/fiderating|fidrating|fiderate|^rtg$|^rating$|elo/.test(hk)) return 'fideRating';
  if (/club|school|branch|academy|team|college/.test(hk)) return 'club';
  if (/category|agegroup|^cat$|division|section/.test(hk)) return 'category';
  return '';
}

function looksLikeRowIndexColumn(samples = []) {
  const vals = samples.map(v => String(v ?? '').trim()).filter(Boolean).slice(0, 10);
  if (vals.length < 3) return false;
  return vals.every((v, idx) => /^\d{1,3}$/.test(v) && Number(v) === idx + 1);
}

function guessFieldByValues(samples = []) {
  const nonEmpty = samples.map(v => String(v ?? '').trim()).filter(Boolean).slice(0, 15);
  if (!nonEmpty.length || looksLikeRowIndexColumn(nonEmpty)) return '';
  const emailHits = nonEmpty.filter(v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)).length;
  if (emailHits / nonEmpty.length >= 0.5) return 'email';
  const phoneHits = nonEmpty.filter(v => /^(\+?94|0)?7\d{8}$/.test(v.replace(/[\s\-()]/g, ''))).length;
  if (phoneHits / nonEmpty.length >= 0.5) return 'phone';
  const genderHits = nonEmpty.filter(v => Boolean(parseStrictGender(v))).length;
  if (genderHits / nonEmpty.length >= 0.7) return 'gender';
  const dateHits = nonEmpty.filter(v =>
    /^\d{4}-\d{2}-\d{2}/.test(v) ||
    /^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test(v) ||
    /^(19[4-9]\d|20[0-2]\d)$/.test(v)
  ).length;
  if (dateHits / nonEmpty.length >= 0.6) return 'birthDate';
  return '';
}

export async function inspectTournamentPlayersFile(file) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return { headers: [], rawRows: [], mapping: {}, ambiguousCount: 0, fileName: file.name };
  const ws = wb.Sheets[sheetName];

  // Auto-detect header row (handles Excel sheets with a title banner on Row 1)
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  let headerRowIdx = 0;
  let bestScore = -1;
  for (let i = 0; i < Math.min(matrix.length, 10); i++) {
    const row = Array.isArray(matrix[i]) ? matrix[i] : [];
    const score = row.reduce((acc, cell) => acc + (guessFieldByHeader(cell) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      headerRowIdx = i;
    }
  }
  const rawRows = XLSX.utils.sheet_to_json(ws, { defval: '', range: headerRowIdx });
  const headers = rawRows.length ? Object.keys(rawRows[0]) : [];

  const mapping = {};
  const used = new Set();
  for (const h of headers) {
    const g = guessFieldByHeader(h);
    const samples = rawRows.map(r => r[h]);
    if (g === 'birthDate' && looksLikeRowIndexColumn(samples)) {
      mapping[h] = '';
    } else if (g && !used.has(g)) {
      mapping[h] = g;
      used.add(g);
    } else {
      mapping[h] = '';
    }
  }
  // Value inspection pass for unmapped columns
  for (const h of headers) {
    if (mapping[h]) continue;
    const samples = rawRows.map(r => r[h]);
    const g = guessFieldByValues(samples);
    if (g && !used.has(g)) {
      mapping[h] = g;
      used.add(g);
    }
  }

  const dobHeader = headers.find(h => mapping[h] === 'birthDate');
  const ambiguousCount = dobHeader ? rawRows.filter(r => isAmbiguousDateString(r[dobHeader])).length : 0;

  return { headers, rawRows, mapping, ambiguousCount, fileName: file.name };
}

export function applyExcelMapping(inspection, options = {}) {
  const {
    mapping = inspection?.mapping || {},
    dateOrder = 'DMY',
    tournamentYear = new Date().getFullYear(),
    categories = DEFAULT_AGE_CATEGORIES,
    categoryRanges = [],
    mode = 'open',
    existingMembers = [],
    existingPlayers = []
  } = options;

  const byField = {};
  for (const [hdr, fld] of Object.entries(mapping)) {
    if (fld && !byField[fld]) byField[fld] = hdr;
  }
  const existingById = new Map((existingPlayers || []).map(p => [String(p.id), p]));

  const rows = [];
  for (const raw of (inspection?.rawRows || [])) {
    const val = (f) => byField[f] !== undefined ? raw[byField[f]] : '';
    const name = String(val('name') || '').trim();
    const playerId = String(val('playerId') || '').trim();
    if (!name && !playerId) continue;

    const dobParsed = parseExcelDate(val('birthDate'), dateOrder);
    const phone = normalizeSriLankanPhone(val('phone'));
    const email = String(val('email') || '').trim().toLowerCase();
    const fideId = String(val('fideId') || '').replace(/[^\d]/g, '').slice(0, 12);
    const fideRating = Math.max(0, Math.round(Number(val('fideRating')) || 0));
    const club = String(val('club') || '').trim();
    const gender = parseStrictGender(val('gender'));
    const catRaw = String(val('category') || '').trim();
    const derivedFromRanges = Array.isArray(categoryRanges) && categoryRanges.length
      ? deriveCategoryFromRanges(dobParsed.value, categoryRanges)
      : '';
    const category = catRaw || derivedFromRanges || (mode === 'category' ? deriveAgeCategory(dobParsed.value, tournamentYear, categories) : 'Open');

    const prev = playerId ? existingById.get(playerId) : null;
    const changes = [];
    if (prev) {
      if (name && name !== prev.name) changes.push(`Name: ${prev.name} → ${name}`);
      if (dobParsed.value && dobParsed.value !== prev.birthDate) changes.push(`DOB: ${prev.birthDate || '—'} → ${dobParsed.value}`);
      if (phone && phone !== prev.phone) changes.push(`Phone: ${prev.phone || '—'} → ${phone}`);
      if (email && email !== prev.email) changes.push(`Email: ${prev.email || '—'} → ${email}`);
      if (gender && gender !== prev.gender) changes.push(`Gender: ${prev.gender || '—'} → ${gender}`);
      if (club && club !== prev.club) changes.push(`Club: ${prev.club || '—'} → ${club}`);
      if (category && category !== prev.category) changes.push(`Cat: ${prev.category || '—'} → ${category}`);
      if (fideId && fideId !== prev.fideId) changes.push(`FIDE ID: ${prev.fideId || '—'} → ${fideId}`);
    }

    const candidate = {
      playerId: prev ? prev.id : '',
      isUpdate: Boolean(prev),
      changes,
      name: name || prev?.name || '',
      birthDate: dobParsed.value || prev?.birthDate || '',
      dateAmbiguous: dobParsed.ambiguous,
      phone: phone || prev?.phone || '',
      email: email || prev?.email || '',
      fideId: fideId || prev?.fideId || '',
      fideRating: fideRating || prev?.fideRating || 0,
      club: club || prev?.club || '',
      gender: gender || prev?.gender || '',
      category: category || prev?.category || 'Open',
      ratingBefore: prev?.ratingBefore || 1200,
      studentId: prev?.studentId || ''
    };
    const matches = prev ? [] : findDuplicateCandidates(candidate, existingMembers, 3);
    rows.push({ ...candidate, duplicateMatches: matches, selectedMatchId: '' });
  }
  return rows;
}

export async function parseTournamentPlayersFile(file, options = {}) {
  const inspection = await inspectTournamentPlayersFile(file);
  return applyExcelMapping(inspection, options);
}

export function exportPlayersForEditExcel(tournament, players = []) {
  const sorted = [...players].sort((a, b) => (a.startNo || 0) - (b.startNo || 0));
  const data = sorted.map(p => ({
    'Player ID': p.id,
    'Start No': p.startNo || '',
    'Name': p.name,
    'DOB': p.birthDate || '',
    'Gender': p.gender === 'female' ? 'F' : (p.gender === 'male' ? 'M' : ''),
    'Contact Number': p.phone || '',
    'Email': p.email || '',
    'Club / School': p.club || '',
    'FIDE ID': p.fideId || '',
    'FIDE Rating': Number(p.fideRating) || '',
    'Category': p.category || 'Open'
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Players');
  const safe = String(tournament?.name || 'NCU_Tournament').replace(/[^\w-]+/g, '_');
  XLSX.writeFile(wb, `${safe}_Players_Edit.xlsx`);
}

export function downloadTournamentPlayerTemplate() {
  const headers = [
    {
      'Player ID': '',
      'Name': 'A. Example Player',
      'DOB': '2014-05-18',
      'Gender': 'Male',
      'Contact Number': '0771234567',
      'Email': 'player@example.com',
      'Club / School': 'Nintavur Chess Union',
      'FIDE ID': '80808247',
      'FIDE Rating': 1420,
      'Category': 'U-12'
    },
    {
      'Player ID': '',
      'Name': 'B. Second Player',
      'DOB': '2016-09-02',
      'Gender': 'Female',
      'Contact Number': '0769876543',
      'Email': 'second@example.com',
      'Club / School': 'Al Ashraq School',
      'FIDE ID': '',
      'FIDE Rating': '',
      'Category': 'U-10'
    }
  ];
  const ws = XLSX.utils.json_to_sheet(headers);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Players');
  XLSX.writeFile(wb, 'NCU_Tournament_Players_Template.xlsx');
}
