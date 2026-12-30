// ==========================================================================
// NCU TOURNAMENTS — CHESS-RESULTS.COM & SWISS-MANAGER FULL IMPORTER
// Supports:
//  1. TRF16 / FIDE Tournament Report (.trf / .txt)
//  2. Chess-Results Crosstable Excel / CSV (.xlsx / .xls / .csv) with 1.Rd, 2.Rd...
//  3. Multi-sheet / Single-sheet Round Pairings Excel (.xlsx / .xls / .csv)
//  4. Chess-Results Starting Rank / Standings Excel / CSV (roster only)
//  5. NCU Tournament Backup (.json) — handled separately by existing restore flow
// ==========================================================================
import { INITIAL_RATING, findDuplicateCandidates, normalizeGender } from './tournamentEngine.js';

function normHeader(h) {
  return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cleanStr(v, max = 120) {
  return String(v ?? '').trim().slice(0, max);
}

function parseDateIso(raw) {
  if (!raw) return '';
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw.toISOString().slice(0, 10);
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (dmy) {
    const [, a, b, y] = dmy;
    if (Number(a) > 12) return `${y}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`;
    return `${y}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`;
  }
  const ymdSlash = s.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (ymdSlash) return `${ymdSlash[1]}-${ymdSlash[2].padStart(2, '0')}-${ymdSlash[3].padStart(2, '0')}`;
  return '';
}

function normalizePairResult(raw) {
  const s = String(raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (!s || s === '-' || s === 'PENDING') return '';
  if (/BYE/.test(s)) {
    if (/½|0\.5|1\/2|HALF/.test(s)) return 'half-bye';
    if (/^0/.test(s) || /ZERO/.test(s)) return 'zero-bye';
    return 'bye';
  }
  if (s === '1-0' || s === '1:0' || s === '1–0') return '1-0';
  if (s === '0-1' || s === '0:1' || s === '0–1') return '0-1';
  if (['1/2-1/2', '½-½', '½:½', '0.5-0.5', '0.5:0.5', '½', '=', '1/2', '0.5', 'DRAW'].includes(s)) return '1/2-1/2';
  if (s === '1F-0F' || s === '+-' || s === '+:-' || s === '1-0F' || s === '1F-0') return '1F-0F';
  if (s === '0F-1F' || s === '-+' || s === '-:+' || s === '0-1F' || s === '0F-1') return '0F-1F';
  if (s === '0F-0F' || s === '--' || s === '-:-' || s === '0-0F') return '0F-0F';
  return '';
}

function mapPlayerResult(color, code) {
  const c = String(color || 'w').toLowerCase() === 'b' ? 'b' : 'w';
  const r = String(code || '').trim().toUpperCase();
  if (r === '1') return c === 'w' ? '1-0' : '0-1';
  if (r === '0') return c === 'w' ? '0-1' : '1-0';
  if (r === '=' || r === '½' || r === '0.5' || r === '1/2') return '1/2-1/2';
  if (r === '+' || r === '+F' || r === 'F+') return c === 'w' ? '1F-0F' : '0F-1F';
  if (r === '-' || r === '-F' || r === 'F-') return c === 'w' ? '0F-1F' : '1F-0F';
  return '';
}

function mergeGameRecord(gamesMap, round, whiteSno, blackSno, result, boardHint = 0, category = '') {
  if (!round || !whiteSno) return;
  if (!blackSno) {
    const key = `R${round}:BYE:${whiteSno}`;
    if (!gamesMap.has(key)) {
      gamesMap.set(key, { round, board: boardHint || 0, category, whiteSno, blackSno: null, result: result || 'bye' });
    }
    return;
  }
  const lo = Math.min(whiteSno, blackSno);
  const hi = Math.max(whiteSno, blackSno);
  const key = `R${round}:${lo}-${hi}`;
  if (!gamesMap.has(key)) {
    gamesMap.set(key, { round, board: boardHint || 0, category, whiteSno, blackSno, result: result || '' });
  } else {
    const ex = gamesMap.get(key);
    if (!ex.result && result) ex.result = result;
    if (!ex.board && boardHint) ex.board = boardHint;
  }
}

function finalizeGames(gamesMap, playersBySno) {
  const all = [...gamesMap.values()].sort((a, b) => (a.round - b.round) || ((a.board || 9999) - (b.board || 9999)));
  const boardCounter = new Map();
  return all
    .filter(g => playersBySno.has(g.whiteSno) && (!g.blackSno || playersBySno.has(g.blackSno)))
    .map(g => {
      const nextB = (boardCounter.get(g.round) || 0) + 1;
      boardCounter.set(g.round, nextB);
      const w = playersBySno.get(g.whiteSno);
      const b = g.blackSno ? playersBySno.get(g.blackSno) : null;
      return {
        id: `imp-g-r${g.round}-b${g.board || nextB}`,
        round: g.round,
        board: g.board || nextB,
        category: g.category || w?.category || 'Open',
        whiteId: w.id,
        blackId: b ? b.id : '',
        result: g.result || (b ? '' : 'bye')
      };
    });
}

/* ------------------------------------------------------------------ */
/* 1. TRF16 / FIDE / Swiss-Manager Tournament Report Parser (.trf)     */
/* ------------------------------------------------------------------ */
export function parseTrf16Tournament(text, fileName = 'tournament.trf') {
  const lines = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const tournament = {
    name: fileName.replace(/\.[^.]+$/, ''),
    venue: '',
    city: '',
    federation: 'SRI',
    startDate: '',
    endDate: '',
    roundsTotal: 5,
    currentRound: 0,
    timeControl: '',
    arbiter: '',
    fideRated: false,
    status: 'finished',
    tournamentMode: 'open',
    categories: ['Open'],
    isPublic: true
  };
  const players = [];
  const playersBySno = new Map();
  const gamesMap = new Map();
  let maxRound = 0;

  for (const rawLine of lines) {
    if (!rawLine || rawLine.length < 4) continue;
    const tag = rawLine.slice(0, 3);
    const val = rawLine.slice(4).trim();
    if (tag === '012' && val) tournament.name = cleanStr(val, 120);
    else if (tag === '022' && val) { tournament.city = cleanStr(val, 80); tournament.venue = tournament.venue || tournament.city; }
    else if (tag === '032' && val) tournament.federation = cleanStr(val, 3).toUpperCase() || 'SRI';
    else if (tag === '042' && val) tournament.startDate = parseDateIso(val) || cleanStr(val, 10);
    else if (tag === '052' && val) tournament.endDate = parseDateIso(val) || cleanStr(val, 10);
    else if (tag === '092' && val) tournament.arbiter = cleanStr(val, 100);
    else if (tag === '102' && val) tournament.timeControl = cleanStr(val, 60);
    else if (tag === '112' && val) tournament.roundsTotal = Math.max(1, Math.min(15, Number(val) || 5));
    else if (tag === '001') {
      const startNo = Number(rawLine.slice(4, 8).trim()) || (players.length + 1);
      const genderRaw = rawLine.slice(9, 10).trim().toLowerCase();
      const gender = genderRaw === 'w' || genderRaw === 'f' ? 'female' : (genderRaw === 'm' ? 'male' : '');
      const fideTitle = cleanStr(rawLine.slice(10, 13), 3);
      const name = cleanStr(rawLine.slice(14, 47), 80);
      if (!name) continue;
      const fideRating = Math.max(0, Number(rawLine.slice(48, 52).trim()) || 0);
      const fed = cleanStr(rawLine.slice(53, 56), 3).toUpperCase();
      const fideId = rawLine.slice(57, 68).replace(/[^\d]/g, '').slice(0, 12);
      const birthDate = parseDateIso(rawLine.slice(69, 79).trim());

      const p = {
        id: `imp-p-${startNo}`,
        startNo,
        name,
        studentId: '',
        club: fed || '',
        gender,
        birthDate,
        category: 'Open',
        phone: '',
        email: '',
        fideId,
        fideRating,
        fideTitle,
        ratingBefore: INITIAL_RATING,
        gamesBefore: 0,
        withdrawn: false
      };
      players.push(p);
      playersBySno.set(startNo, p);

      // Parse round-by-round tuples robustly across FIDE / Swiss-Manager / Chess-Results / JaVaFo TRF16 spacing variants
      const tailFromDob = rawLine.slice(Math.min(rawLine.length, 79));
      const tupleRe = /(?:^|\s)(\d{1,4})\s+([wbWB-])\s+([10=+\-HFZU])(?=\s|$)/g;
      let match;
      let rd = 1;
      while ((match = tupleRe.exec(tailFromDob)) !== null) {
        const oppTok = match[1].trim();
        const colTok = match[2].trim().toLowerCase();
        const resTok = match[3].trim().toUpperCase();
        // Skip accidental rank/score pair if colTok is '-' and oppTok > 0
        if (colTok === '-' && Number(oppTok) > 0 && !/^[HFZU+\-]$/.test(resTok)) {
          continue;
        }
        maxRound = Math.max(maxRound, rd);
        const oppSno = Number(oppTok) || 0;
        if (!oppSno || oppTok === '0000' || colTok === '-') {
          if (resTok === 'H') mergeGameRecord(gamesMap, rd, startNo, null, 'half-bye');
          else if (resTok === 'Z' || resTok === 'U' || resTok === '-') mergeGameRecord(gamesMap, rd, startNo, null, 'zero-bye');
          else if (resTok === 'F' || resTok === '1' || resTok === '+') mergeGameRecord(gamesMap, rd, startNo, null, 'bye');
        } else if (colTok === 'w') {
          mergeGameRecord(gamesMap, rd, startNo, oppSno, mapPlayerResult('w', resTok));
        } else if (colTok === 'b') {
          mergeGameRecord(gamesMap, rd, oppSno, startNo, mapPlayerResult('b', resTok));
        }
        rd++;
      }
    }
  }

  const games = finalizeGames(gamesMap, playersBySno);
  tournament.currentRound = maxRound;
  tournament.roundsTotal = Math.max(tournament.roundsTotal, maxRound || 1);
  tournament.status = maxRound > 0 && games.every(g => g.result) ? 'finished' : (maxRound > 0 ? 'live' : 'draft');

  return { format: 'TRF16 / FIDE Report', tournament, players, games };
}

/* ------------------------------------------------------------------ */
/* 2. Chess-Results Excel / CSV Parser (Crosstable / Pairings / List)  */
/* ------------------------------------------------------------------ */
function extractRoundColNum(header) {
  const s = String(header || '').trim();
  let m = s.match(/^(\d{1,2})\s*\.?\s*(?:rd|rnd|round|t|turno|turni)\.?$/i);
  if (m) return Number(m[1]);
  m = s.match(/^(?:rd|rnd|round|r|turno|t)\.?\s*(\d{1,2})$/i);
  if (m) return Number(m[1]);
  return 0;
}

function parseCrosstableCell(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return null;
  // Bye / forfeit-bye cells like "-1", "+1", "bye", "-0", "1", "½", "H"
  if (/^[-+]?\s*(bye|fbye)$/i.test(s) || s === '+') return { oppSno: 0, color: '', result: 'bye' };
  if (/^(-\s*0?|z|0f)$/i.test(s)) return { oppSno: 0, color: '', result: 'zero-bye' };
  if (/^(h|½|1\/2|0\.5)$/i.test(s)) return { oppSno: 0, color: '', result: 'half-bye' };
  if (/^-1$/i.test(s)) return { oppSno: 0, color: '', result: 'bye' };
  // Standard Chess-Results cell: "12w1", "5b0", "8w½", "14b=", "12w1F", "12w+F", "12b-", "12 w ½"
  const m = s.match(/^(\d{1,4})\s*([wbWB])\s*(1F|0F|\+F|-F|\+|-|1\/2|½|0\.5|1|0|=)$/i);
  if (m) {
    const oppSno = Number(m[1]);
    const color = m[2].toLowerCase();
    const resRaw = m[3].toUpperCase();
    if (resRaw === '1F') return { oppSno, color, result: color === 'w' ? '1F-0F' : '0F-1F' };
    if (resRaw === '0F') return { oppSno, color, result: color === 'w' ? '0F-1F' : '1F-0F' };
    return { oppSno, color, result: mapPlayerResult(color, resRaw) };
  }
  return null;
}

function findHeaderRow(matrix, matcher) {
  let bestIdx = 0;
  let bestScore = 0;
  for (let i = 0; i < Math.min(matrix.length, 25); i++) {
    const row = Array.isArray(matrix[i]) ? matrix[i] : [];
    const score = row.reduce((acc, cell) => acc + (matcher(cell) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return { idx: bestIdx, score: bestScore };
}

function extractMetaFromTopRows(matrix, headerRowIdx, fallbackName) {
  const meta = { name: fallbackName, city: '', arbiter: '', startDate: '' };
  for (let i = 0; i < headerRowIdx; i++) {
    const line = (matrix[i] || []).map(c => String(c ?? '').trim()).filter(Boolean).join(' ').trim();
    if (!line) continue;
    if (i === 0 && line.length > 3 && !/^last update/i.test(line)) meta.name = cleanStr(line, 120);
    const arb = line.match(/chief arbiter[:\s]+([^|;]+)/i);
    if (arb) meta.arbiter = cleanStr(arb[1], 100);
    const dt = line.match(/(\d{4}[./-]\d{1,2}[./-]\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{4})/);
    if (dt && !meta.startDate) meta.startDate = parseDateIso(dt[1]);
  }
  return meta;
}

export async function parseChessResultsFile(file, existingMembers = []) {
  const name = String(file?.name || 'tournament');
  const ext = name.toLowerCase().split('.').pop();

  let parsed = null;
  if (ext === 'trf' || ext === 'txt') {
    const text = await file.text();
    if (/^\s*(001|012|022|042)\s/m.test(text)) {
      parsed = parseTrf16Tournament(text, name);
    } else {
      throw new Error('This text file is not a valid TRF16 / FIDE Tournament Report.');
    }
  } else {
    const XLSX = await import('xlsx');
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array', cellDates: true });
    if (!wb.SheetNames.length) throw new Error('The uploaded spreadsheet has no sheets.');

    // Detect if this workbook has per-round pairing sheets (e.g. Round_1_Pairings, Rd.1, Round 1)
    const roundSheets = wb.SheetNames
      .map(sn => {
        const m = sn.match(/(?:round|rd|r)[_\s.-]*(\d{1,2})/i);
        return m ? { name: sn, round: Number(m[1]) } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.round - b.round);

    if (roundSheets.length > 0) {
      // Multi-sheet Pairings / Results workbook (also supports NCU's own exported Excel!)
      const playersByName = new Map();
      const players = [];
      const gamesMap = new Map();
      const ensurePlayer = (nm, snoHint = 0, meta = {}) => {
        const cleanN = cleanStr(nm, 80);
        if (!cleanN || /^bye$/i.test(cleanN) || /^-+\s*not paired/i.test(cleanN)) return null;
        const key = cleanN.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        if (playersByName.has(key)) {
          const ex = playersByName.get(key);
          if (!ex.club && meta.club) ex.club = meta.club;
          if (!ex.fideId && meta.fideId) ex.fideId = meta.fideId;
          if (!ex.category && meta.category) ex.category = meta.category;
          if (!ex.gender && meta.gender) ex.gender = meta.gender;
          return ex;
        }
        const p = {
          id: `imp-p-${players.length + 1}`,
          startNo: Number(snoHint) || (players.length + 1),
          name: cleanN,
          studentId: '',
          club: cleanStr(meta.club, 80),
          gender: normalizeGender(meta.gender) === 'F' ? 'female' : (normalizeGender(meta.gender) === 'M' ? 'male' : ''),
          birthDate: parseDateIso(meta.birthDate),
          category: cleanStr(meta.category, 32) || 'Open',
          phone: '',
          email: '',
          fideId: String(meta.fideId || '').replace(/[^\d]/g, '').slice(0, 12),
          fideRating: Math.max(0, Number(meta.fideRating) || 0),
          fideTitle: '',
          ratingBefore: INITIAL_RATING,
          gamesBefore: 0,
          withdrawn: false
        };
        players.push(p);
        playersByName.set(key, p);
        return p;
      };

      // Check for a Starting_Rank / Ranking_List sheet to enrich player details
      const rosterSheetName = wb.SheetNames.find(sn => /starting|ranking|standings|players/i.test(sn));
      if (rosterSheetName) {
        const rRows = XLSX.utils.sheet_to_json(wb.Sheets[rosterSheetName], { defval: '' });
        for (const row of rRows) {
          const nm = row.Name || row['Player Name'] || row.Player || '';
          if (!nm) continue;
          ensurePlayer(nm, row.SNo || row.No || row['No.'] || 0, {
            club: row.School_Club || row['Club/City'] || row.Club || row.School || '',
            fideId: row.FIDE_ID || row.FideID || row['Fide ID'] || '',
            category: row.Category || row.Cat || '',
            gender: row.Gender || row.Sex || row.G || '',
            birthDate: row.DOB || row.Birth || '',
            fideRating: row.FIDE_Rating || row.Rtg || 0
          });
        }
      }

      let maxRound = 0;
      for (const rs of roundSheets) {
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[rs.name], { defval: '' });
        maxRound = Math.max(maxRound, rs.round);
        for (const row of rows) {
          const keys = Object.keys(row);
          const pick = (re) => {
            const k = keys.find(x => re.test(normHeader(x)));
            return k ? row[k] : '';
          };
          const wName = String(pick(/^(whitename|white|playerwhite)$/) || '').trim();
          const bName = String(pick(/^(blackname|black|playerblack)$/) || '').trim();
          if (!wName || /^-+\s*not paired/i.test(wName)) continue;
          const wNo = Number(pick(/^(whiteno|sno|no)$/)) || 0;
          const bNo = Number(pick(/^(blackno)$/)) || 0;
          const resRaw = pick(/^(result|res|score)$/);
          const cat = cleanStr(pick(/^(category|cat|whitecat)$/), 32);
          const bo = Number(pick(/^(board|bo)$/)) || 0;
          const w = ensurePlayer(wName, wNo, { category: cat });
          if (!w) continue;
          const isBye = !bName || /^bye$/i.test(bName) || /bye/i.test(String(resRaw));
          const b = isBye ? null : ensurePlayer(bName, bNo, { category: cleanStr(pick(/^(blackcat)$/), 32) || cat });
          const res = normalizePairResult(resRaw) || (isBye ? 'bye' : '');
          mergeGameRecord(gamesMap, rs.round, w.startNo, b ? b.startNo : null, res, bo, cat);
        }
      }

      const playersBySno = new Map(players.map(p => [p.startNo, p]));
      const games = finalizeGames(gamesMap, playersBySno);
      const cats = [...new Set(players.map(p => p.category || 'Open'))];
      parsed = {
        format: `Multi-Round Pairings Excel (${roundSheets.length} rounds)`,
        tournament: {
          name: cleanStr(name.replace(/\.[^.]+$/, '').replace(/_+/g, ' '), 120),
          venue: '', city: '', federation: 'SRI', startDate: '', endDate: '',
          roundsTotal: maxRound, currentRound: maxRound, timeControl: '', arbiter: '',
          fideRated: false,
          status: maxRound > 0 && games.every(g => g.result) ? 'finished' : 'live',
          tournamentMode: 'open', categories: cats.length ? cats : ['Open'], isPublic: true
        },
        players,
        games
      };
    } else {
      // Single-sheet Chess-Results Crosstable / Standings / Starting Rank Excel
      const ws = wb.Sheets[wb.SheetNames[0]];
      const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      const { idx: hIdx } = findHeaderRow(matrix, cell => {
        const hk = normHeader(cell);
        return /^(name|nome|player|giocatore|rk|rank|pos|sno|no|n|fideid|rtg|elo|pts|pti|1rd|rd1|r1|1t)$/.test(hk) || extractRoundColNum(cell) > 0;
      });
      const headers = (matrix[hIdx] || []).map(c => String(c ?? '').trim());
      const topMeta = extractMetaFromTopRows(matrix, hIdx, cleanStr(name.replace(/\.[^.]+$/, '').replace(/_+/g, ' '), 120));
      const colOf = (re) => headers.findIndex(h => re.test(normHeader(h)));

      const cName = colOf(/^(name|nome|fullname|playername|player|giocatore|cognomeenome)$/);
      if (cName < 0) {
        throw new Error('Could not find a "Name" / "Nome" column in this file. Make sure it is a Chess-Results Excel export or TRF16 file.');
      }
      const cSno = colOf(/^(sno|startno|startingno|stno|nl|numlist)$/);
      const cNo = colOf(/^(no|n|rk|rank|pos)$/);
      const cClub = colOf(/^(clubcity|club|circolo|clubcitta|school|schoolclub|branch|team|squadra|city|citta)$/);
      const cFideId = colOf(/^(fideid|fidid|idfide|fide)$/);
      const cRtg = colOf(/^(rtg|rating|fiderating|elo|elofide)$/);
      const cSex = colOf(/^(sex|sesso|gender|g|s)$/);
      const cFed = colOf(/^(fed|fede|federation|federazione|country|naz)$/);
      const cCat = colOf(/^(category|cat|typ|type|gr|gruppo|agegroup|division)$/);
      const cDob = colOf(/^(dob|birth|dateofbirth|nascita|datadinascita|byear|yob|anno)$/);

      const roundCols = headers
        .map((h, i) => ({ idx: i, round: extractRoundColNum(h) }))
        .filter(x => x.round > 0)
        .sort((a, b) => a.round - b.round);

      const players = [];
      const playersBySno = new Map();
      const gamesMap = new Map();
      let maxRound = 0;

      for (let r = hIdx + 1; r < matrix.length; r++) {
        const row = Array.isArray(matrix[r]) ? matrix[r] : [];
        const nm = cleanStr(row[cName], 80);
        if (!nm || /^(annotation|program|chess-results|generated|note|tiebreak)/i.test(nm)) continue;
        const snoVal = Number(cSno >= 0 ? row[cSno] : (cNo >= 0 ? row[cNo] : 0)) || (players.length + 1);
        const rawG = cSex >= 0 ? row[cSex] : '';
        const gNorm = normalizeGender(rawG);
        const p = {
          id: `imp-p-${snoVal}-${players.length}`,
          startNo: snoVal,
          name: nm,
          studentId: '',
          club: cClub >= 0 ? cleanStr(row[cClub], 80) : '',
          gender: gNorm === 'F' ? 'female' : (gNorm === 'M' ? 'male' : ''),
          birthDate: cDob >= 0 ? parseDateIso(row[cDob]) : '',
          category: (cCat >= 0 && cleanStr(row[cCat], 32)) || 'Open',
          phone: '',
          email: '',
          fideId: cFideId >= 0 ? String(row[cFideId] || '').replace(/[^\d]/g, '').slice(0, 12) : '',
          fideRating: cRtg >= 0 ? Math.max(0, Number(row[cRtg]) || 0) : 0,
          fideTitle: '',
          ratingBefore: INITIAL_RATING,
          gamesBefore: 0,
          withdrawn: false
        };
        players.push(p);
        playersBySno.set(snoVal, p);

        for (const rc of roundCols) {
          const parsedCell = parseCrosstableCell(row[rc.idx]);
          if (!parsedCell) continue;
          maxRound = Math.max(maxRound, rc.round);
          if (!parsedCell.oppSno) {
            mergeGameRecord(gamesMap, rc.round, snoVal, null, parsedCell.result);
          } else if (parsedCell.color === 'w') {
            mergeGameRecord(gamesMap, rc.round, snoVal, parsedCell.oppSno, parsedCell.result);
          } else {
            mergeGameRecord(gamesMap, rc.round, parsedCell.oppSno, snoVal, parsedCell.result);
          }
        }
      }

      if (!players.length) throw new Error('No player rows found in this spreadsheet.');
      const games = finalizeGames(gamesMap, playersBySno);
      const cats = [...new Set(players.map(p => p.category || 'Open'))];
      const fed = cFed >= 0 ? cleanStr((matrix[hIdx + 1] || [])[cFed], 3).toUpperCase() : 'SRI';

      parsed = {
        format: roundCols.length > 0 ? `Chess-Results Crosstable Excel (${roundCols.length} rounds)` : 'Chess-Results Starting Rank / Standings Excel',
        tournament: {
          name: topMeta.name,
          venue: '',
          city: topMeta.city,
          federation: fed || 'SRI',
          startDate: topMeta.startDate,
          endDate: topMeta.startDate,
          roundsTotal: Math.max(maxRound, roundCols.length, 5),
          currentRound: maxRound,
          timeControl: '',
          arbiter: topMeta.arbiter,
          fideRated: false,
          status: maxRound > 0 && games.every(g => g.result) ? 'finished' : (maxRound > 0 ? 'live' : 'draft'),
          tournamentMode: 'open',
          categories: cats.length ? cats : ['Open'],
          isPublic: true
        },
        players,
        games
      };
    }
  }

  // Auto-match imported players against existing NCU Students & Coaches (let admin review before importing)
  const usedMids = new Set();
  parsed.players = parsed.players.map(p => {
    const matches = findDuplicateCandidates(p, existingMembers, 3).filter(m => !usedMids.has(m.member.id));
    const best = matches[0];
    const autoPick = best && (best.score >= 95 || best.reasons.includes('FIDE ID') || best.reasons.includes('Exact Name')) ? best.member.id : '';
    if (autoPick) usedMids.add(autoPick);
    return { ...p, candidateMatches: matches, selectedMemberId: autoPick };
  });

  return parsed;
}

/**
 * Supports selecting ONE file (Cross-Table / Multi-sheet Excel / TRF16) OR
 * MULTIPLE individual round Excel exports at once (e.g., Round 1..8 + Starting Rank).
 */
export async function parseMultipleChessResultsFiles(fileList, existingMembers = []) {
  const files = Array.from(fileList || []).filter(Boolean);
  if (!files.length) throw new Error('No file selected.');
  if (files.length === 1) return parseChessResultsFile(files[0], existingMembers);

  const XLSX = await import('xlsx');
  const normN = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const playersByName = new Map();
  const players = [];
  const usedSnos = new Set();
  const gamesMap = new Map();
  let maxRound = 0;
  let titleName = '';

  const pickUniqueSno = (hint) => {
    const h = Number(hint) || 0;
    if (h > 0 && !usedSnos.has(h)) {
      usedSnos.add(h);
      return h;
    }
    let next = players.length + 1;
    while (usedSnos.has(next)) next++;
    usedSnos.add(next);
    return next;
  };

  const ensurePlayer = (nm, snoHint = 0, meta = {}) => {
    const cleanN = cleanStr(nm, 80);
    if (!cleanN || /^bye$/i.test(cleanN) || /^-+\s*not paired/i.test(cleanN)) return null;
    const key = normN(cleanN);
    if (playersByName.has(key)) {
      const ex = playersByName.get(key);
      if (!ex.club && meta.club) ex.club = cleanStr(meta.club, 80);
      if (!ex.fideId && meta.fideId) ex.fideId = String(meta.fideId).replace(/[^\d]/g, '').slice(0, 12);
      if (!ex.gender && meta.gender) ex.gender = normalizeGender(meta.gender) === 'F' ? 'female' : (normalizeGender(meta.gender) === 'M' ? 'male' : '');
      if (!ex.fideRating && Number(meta.fideRating) > 0) ex.fideRating = Math.round(Number(meta.fideRating));
      if ((!ex.category || ex.category === 'Open') && meta.category) ex.category = cleanStr(meta.category, 32);
      return ex;
    }
    const gNorm = normalizeGender(meta.gender);
    const p = {
      id: `imp-p-${players.length + 1}`,
      startNo: pickUniqueSno(snoHint),
      name: cleanN,
      studentId: '',
      club: cleanStr(meta.club, 80),
      gender: gNorm === 'F' ? 'female' : (gNorm === 'M' ? 'male' : ''),
      birthDate: parseDateIso(meta.birthDate),
      category: cleanStr(meta.category, 32) || 'Open',
      phone: '', email: '',
      fideId: String(meta.fideId || '').replace(/[^\d]/g, '').slice(0, 12),
      fideRating: Math.max(0, Number(meta.fideRating) || 0),
      fideTitle: '',
      ratingBefore: INITIAL_RATING,
      gamesBefore: 0,
      withdrawn: false
    };
    players.push(p);
    playersByName.set(key, p);
    return p;
  };

  for (const file of files) {
    const ext = String(file.name || '').toLowerCase().split('.').pop();
    if (ext === 'trf' || ext === 'txt') return parseChessResultsFile(file, existingMembers);
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array', cellDates: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    if (!ws) continue;
    const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    if (!matrix.length) continue;

    // Detect if this file is a Round Pairings/Results table (White/Bianco & Black/Nero columns)
    const pairHead = findHeaderRow(matrix, cell => /^(white|bianco|whitename|black|nero|blackname|result|ris|risultato|bo|board|scacchiera)$/.test(normHeader(cell)));
    if (pairHead.score >= 2) {
      const headers = (matrix[pairHead.idx] || []).map(c => String(c ?? '').trim());
      const topMeta = extractMetaFromTopRows(matrix, pairHead.idx, '');
      if (!titleName && topMeta.name) titleName = topMeta.name;
      const fileRdMatch = String(file.name || '').match(/(?:round|rd|turno|r)[_\s.-]*(\d{1,2})/i);
      const topRdText = matrix.slice(0, pairHead.idx + 1).flat().join(' ');
      const topRdMatch = topRdText.match(/(?:round|turno|rd\.?)\s*(\d{1,2})/i);
      const rdNum = Number(topRdMatch?.[1] || fileRdMatch?.[1] || 0);
      const colOf = (re) => headers.findIndex(h => re.test(normHeader(h)));
      const cBo = colOf(/^(bo|board|scacchiera)$/);
      const cW = colOf(/^(white|whitename|bianco|playerwhite)$/);
      const cB = colOf(/^(black|blackname|nero|playerblack)$/);
      const cRes = colOf(/^(result|res|ris|risultato|score)$/);
      const cWNo = colOf(/^(whiteno|sno|no|n)$/);
      const cBNo = colOf(/^(blackno)$/);
      if (cW >= 0 && rdNum > 0) {
        maxRound = Math.max(maxRound, rdNum);
        for (let r = pairHead.idx + 1; r < matrix.length; r++) {
          const row = matrix[r] || [];
          const wName = cleanStr(row[cW], 80);
          if (!wName || /^(annotation|chess-results|generated)/i.test(wName)) continue;
          const bName = cB >= 0 ? cleanStr(row[cB], 80) : '';
          const w = ensurePlayer(wName, cWNo >= 0 ? row[cWNo] : 0);
          if (!w) continue;
          const isBye = !bName || /^bye$/i.test(bName);
          const b = isBye ? null : ensurePlayer(bName, cBNo >= 0 ? row[cBNo] : 0);
          const res = normalizePairResult(cRes >= 0 ? row[cRes] : '') || (isBye ? 'bye' : '');
          mergeGameRecord(gamesMap, rdNum, w.startNo, b ? b.startNo : null, res, cBo >= 0 ? Number(row[cBo]) || 0 : 0);
        }
        continue;
      }
    }

    // Otherwise try parsing as Crosstable / Starting Rank / Standings file
    try {
      const one = await parseChessResultsFile(file, existingMembers);
      if (!titleName && one.tournament?.name) titleName = one.tournament.name;
      for (const p of one.players) {
        ensurePlayer(p.name, p.startNo, p);
      }
      if (one.games.length) {
        const byId = new Map(one.players.map(p => [p.id, p]));
        for (const g of one.games) {
          const wp = byId.get(g.whiteId);
          const bp = g.blackId ? byId.get(g.blackId) : null;
          if (!wp) continue;
          const wLocal = ensurePlayer(wp.name, wp.startNo, wp);
          const bLocal = bp ? ensurePlayer(bp.name, bp.startNo, bp) : null;
          maxRound = Math.max(maxRound, g.round);
          mergeGameRecord(gamesMap, g.round, wLocal.startNo, bLocal ? bLocal.startNo : null, g.result, g.board, g.category);
        }
      }
    } catch {}
  }

  if (!players.length) throw new Error('No valid Chess-Results player or round rows found across the selected files.');
  const playersBySno = new Map(players.map(p => [p.startNo, p]));
  const games = finalizeGames(gamesMap, playersBySno);
  const usedMids = new Set();
  const matched = players.map(p => {
    const matches = findDuplicateCandidates(p, existingMembers, 3).filter(m => !usedMids.has(m.member.id));
    const best = matches[0];
    const autoPick = best && (best.score >= 95 || best.reasons.includes('FIDE ID') || best.reasons.includes('Exact Name')) ? best.member.id : '';
    if (autoPick) usedMids.add(autoPick);
    return { ...p, candidateMatches: matches, selectedMemberId: autoPick };
  });

  return {
    format: `Combined Import (${files.length} files · ${maxRound} rounds)`,
    tournament: {
      name: titleName || 'Imported Chess-Results Tournament',
      venue: '', city: '', federation: 'SRI', startDate: '', endDate: '',
      roundsTotal: Math.max(maxRound, 1), currentRound: maxRound, timeControl: '', arbiter: '',
      fideRated: false,
      status: maxRound > 0 && games.every(g => g.result) ? 'finished' : (maxRound > 0 ? 'live' : 'draft'),
      tournamentMode: 'open',
      categories: [...new Set(players.map(p => p.category || 'Open'))],
      isPublic: true
    },
    players: matched,
    games
  };
}
