// ==========================================================================
// NCU TOURNAMENTS — EXCEL / CSV BULK PLAYER IMPORTER + TEMPLATE DOWNLOAD
// Parses Name, DOB, Contact Number, Email, FIDE ID, FIDE Rating, Club, Gender, Category
// Auto-detects duplicates against NCU system members (Students, Coaches, CEO).
// ==========================================================================
import * as XLSX from 'xlsx';
import { deriveAgeCategory, findDuplicateCandidates, DEFAULT_AGE_CATEGORIES } from './tournamentEngine.js';

function normHeader(h) {
  return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseExcelDate(val) {
  if (val == null || val === '') return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === 'number' && val > 1000 && val < 80000) {
    const dt = new Date(Math.round((val - 25569) * 86400 * 1000));
    if (!Number.isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (dmy) {
    const d = String(dmy[1]).padStart(2, '0');
    const m = String(dmy[2]).padStart(2, '0');
    const y = dmy[3];
    return `${y}-${m}-${d}`;
  }
  return s.slice(0, 10);
}

function mapRow(rawObj, tournamentYear, categories, mode, existingMembers) {
  const entries = Object.entries(rawObj || {}).map(([k, v]) => [normHeader(k), v]);
  const pick = (...patterns) => {
    for (const pat of patterns) {
      const hit = entries.find(([hk]) => pat.test(hk));
      if (hit && hit[1] != null && String(hit[1]).trim() !== '') return hit[1];
    }
    return '';
  };

  const name = String(pick(/^name/, /fullname/, /player/, /studentname/, /initials/) || '').trim();
  if (!name) return null;

  const birthDate = parseExcelDate(pick(/dob/, /dateofbirth/, /birth/, /birthday/, /byear/));
  const phone = String(pick(/contact/, /phone/, /mobile/, /whatsapp/, /tel/, /number/) || '').trim();
  const email = String(pick(/email/, /mail/, /gmail/) || '').trim().toLowerCase();
  const fideId = String(pick(/fideid/, /fidid/, /^fide$/, /^fid$/) || '').replace(/[^\d]/g, '').slice(0, 12);
  const fideRatingRaw = pick(/fiderating/, /fidrating/, /rating/, /elo/);
  const fideRating = Math.max(0, Math.round(Number(fideRatingRaw) || 0));
  const club = String(pick(/club/, /school/, /branch/, /academy/, /team/) || '').trim();
  const genderRaw = String(pick(/gender/, /sex/) || '').trim().toLowerCase();
  const gender = /^f|girl|woman|^w/.test(genderRaw) ? 'female' : (/^m|boy|man/.test(genderRaw) ? 'male' : '');
  const catRaw = String(pick(/category/, /agegroup/, /^cat$/, /division/, /section/) || '').trim();
  const category = catRaw || (mode === 'category' ? deriveAgeCategory(birthDate, tournamentYear, categories) : 'Open');

  const candidate = { name, birthDate, phone, email, fideId, fideRating, club, gender, category, ratingBefore: 1200, studentId: '' };
  const matches = findDuplicateCandidates(candidate, existingMembers, 3);
  return { ...candidate, duplicateMatches: matches, selectedMatchId: '' };
}

export async function parseTournamentPlayersFile(file, options = {}) {
  const { tournamentYear = new Date().getFullYear(), categories = DEFAULT_AGE_CATEGORIES, mode = 'open', existingMembers = [] } = options;
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
  return rows
    .map(r => mapRow(r, tournamentYear, categories, mode, existingMembers))
    .filter(Boolean);
}

export function downloadTournamentPlayerTemplate() {
  const headers = [
    {
      'Name': 'A. Example Player',
      'DOB': '2014-05-18',
      'Contact Number': '0771234567',
      'Email': 'player@example.com',
      'FIDE ID': '80808247',
      'FIDE Rating': 1420,
      'Club / School': 'Nintavur Chess Union',
      'Gender': 'Male',
      'Category': 'U-12'
    },
    {
      'Name': 'B. Second Player',
      'DOB': '2016-09-02',
      'Contact Number': '0769876543',
      'Email': 'second@example.com',
      'FIDE ID': '',
      'FIDE Rating': '',
      'Club / School': 'Al Ashraq School',
      'Gender': 'Female',
      'Category': 'U-10'
    }
  ];
  const ws = XLSX.utils.json_to_sheet(headers);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Players');
  XLSX.writeFile(wb, 'NCU_Tournament_Players_Template.xlsx');
}
