// ==========================================================================
// NINTAVUR CHESS UNION — BRANCH MONTHLY ATTENDANCE & FULL PROFILE PDF EXPORTS
// - Branch Monthly Student Attendance Table (PDF + Excel .xlsx)
// - Branch Monthly Coaches Attendance Table (PDF + Excel .xlsx)
// - Coach Complete Performance, Attendance, Classes & Tournaments PDF
// - Student Complete Performance, Attendance, Classes, Fees & Tournaments PDF
// ==========================================================================
import { escapeHtml, formatCurrency, showToast } from './helpers.js';
import { exportReportAsPdf } from './printHelper.js';
import { formatYmLabel, getStudentFeeMonthEntries, getStudentMonthlyAttendanceData } from './academyMetrics.js';
import { analyzeAndRankCoaches, coachMatchesRecord, computeCoachStats } from './coachAnalyzer.js';
import { computeStudentNcuRating } from './ncuRatingEngine.js';
import { normalizeInternationalCountries } from './internationalFlags.js';
import { getBeltBadgeFromRating } from './chessAcademyEngine.js';

function getCoachesForBranchLocal(coachesList, branch) {
  if (!branch) return Array.isArray(coachesList) ? coachesList : [];
  const bId = String(branch.id || '');
  const bName = String(branch.name || '').toLowerCase().trim();
  const explicitIds = Array.isArray(branch.coachIds) ? branch.coachIds.map(String) : [];
  return (Array.isArray(coachesList) ? coachesList : []).filter(c => {
    if (!c) return false;
    const cid = String(c.id || '');
    const cBranchIds = Array.isArray(c.branchIds) ? c.branchIds.map(String) : [];
    return (
      (bId && String(c.branchId || '') === bId) ||
      (bId && cBranchIds.includes(bId)) ||
      (cid && explicitIds.includes(cid)) ||
      (branch.headCoachId && cid === String(branch.headCoachId)) ||
      (branch.headCoachName && c.name && String(c.name).toLowerCase().trim() === String(branch.headCoachName).toLowerCase().trim()) ||
      (bName && c.branchName && String(c.branchName).toLowerCase().trim() === bName)
    );
  });
}

function buildReportHeaderHtml({ badge = 'OFFICIAL ACADEMY REPORT', title, subtitle, metaRight = '' }) {
  return `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;padding-bottom:12px;border-bottom:2px solid #0f172a;margin-bottom:14px;">
      <div>
        <div style="font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#1d4ed8;">NINTAVUR CHESS UNION · ${escapeHtml(badge)}</div>
        <h1 style="margin:3px 0 2px;font-size:20px;font-weight:800;color:#0f172a;line-height:1.15;">${escapeHtml(title)}</h1>
        ${subtitle ? `<div style="font-size:11.5px;color:#475569;">${escapeHtml(subtitle)}</div>` : ''}
      </div>
      <div style="text-align:right;font-size:10.5px;color:#475569;white-space:nowrap;">
        ${metaRight ? `<div style="font-weight:700;color:#0f172a;margin-bottom:2px;">${escapeHtml(metaRight)}</div>` : ''}
        <div>Generated: ${escapeHtml(new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</div>
      </div>
    </div>
  `;
}

function buildMetricGridHtml(cards = []) {
  return `
    <div style="display:grid;grid-template-columns:repeat(${Math.min(4, Math.max(2, cards.length))},minmax(0,1fr));gap:8px;margin-bottom:14px;">
      ${cards.map(c => `
        <div style="padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;">
          <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#64748b;">${escapeHtml(c.label)}</div>
          <div style="font-size:17px;font-weight:800;color:${c.color || '#0f172a'};margin-top:2px;font-variant-numeric:tabular-nums;">${escapeHtml(String(c.value ?? '0'))}</div>
          ${c.sub ? `<div style="font-size:10px;color:#475569;margin-top:2px;">${escapeHtml(c.sub)}</div>` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function formatShortSessionDate(dateStr = '') {
  const s = String(dateStr || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '-';
  const d = new Date(`${s}T00:00:00`);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function formatYearRange(it = {}) {
  const sy = String(it.startYear || '').trim();
  const ey = String(it.endYear || '').trim();
  if (sy && ey) return `${sy} - ${ey}`;
  if (sy) return `${sy} - Present`;
  return String(it.year || '').trim() || '-';
}

// ==========================================================================
// 1. BRANCH MONTHLY STUDENT ATTENDANCE TABLE EXPORT (PDF & EXCEL)
// ==========================================================================
export async function exportBranchMonthlyStudentAttendance(branch, allStudents = [], allSessions = [], allSchedules = [], monthYm = '', format = 'pdf') {
  if (!branch) return showToast('Select a branch first.', 'warning');
  const ym = /^\d{4}-\d{2}$/.test(monthYm) ? monthYm : new Date().toISOString().slice(0, 7);
  const bId = String(branch.id || '');
  const bName = String(branch.name || '').toLowerCase().trim();
  const matchesBranch = (obj) => Boolean(
    obj && ((bId && String(obj.branchId || '') === bId) || (bName && String(obj.branchName || '').toLowerCase().trim() === bName))
  );

  const branchStudents = (Array.isArray(allStudents) ? allStudents : [])
    .filter(s => s && matchesBranch(s))
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));

  if (branchStudents.length === 0) {
    return showToast(`No students assigned to ${branch.name || 'this branch'} yet.`, 'warning');
  }

  // Collect all month sessions & scheduled classes held (or recorded) in ym
  const monthSessions = (Array.isArray(allSessions) ? allSessions : []).filter(s => matchesBranch(s) && String(s.date || '').startsWith(ym));
  const monthScheds = (Array.isArray(allSchedules) ? allSchedules : []).filter(c => matchesBranch(c) && String(c.date || '').startsWith(ym));

  const sessionCols = [];
  const usedSchedIds = new Set();
  const usedDates = new Set();

  monthSessions.forEach(sess => {
    const key = sess.scheduleId ? `sched:${sess.scheduleId}` : `date:${String(sess.date || '').slice(0, 10)}`;
    if (sess.scheduleId) usedSchedIds.add(String(sess.scheduleId));
    usedDates.add(String(sess.date || '').slice(0, 10));
    sessionCols.push({
      key,
      date: String(sess.date || '').slice(0, 10),
      label: `${formatShortSessionDate(sess.date)}`,
      topic: sess.topic || 'Chess Class',
      isSpecialClass: Boolean(sess.isSpecialClass),
      studentIds: Array.isArray(sess.studentIds) ? sess.studentIds.map(String) : null,
      records: sess.records || {}
    });
  });

  monthScheds.forEach(sc => {
    if (usedSchedIds.has(String(sc.id))) return;
    if (!sc.isSpecialClass && sc.classType !== 'special' && usedDates.has(String(sc.date || '').slice(0, 10))) return;
    sessionCols.push({
      key: `sched:${sc.id}`,
      date: String(sc.date || '').slice(0, 10),
      label: formatShortSessionDate(sc.date),
      topic: sc.groupName || 'Scheduled Class',
      isSpecialClass: Boolean(sc.isSpecialClass || sc.classType === 'special'),
      studentIds: Array.isArray(sc.studentIds) ? sc.studentIds.map(String) : null,
      records: {}
    });
  });

  sessionCols.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const branchesList = [branch];

  const rows = branchStudents.map((stu, idx) => {
    const feeSummary = getStudentFeeMonthEntries(stu);
    const feeEntry = feeSummary.entries.find(e => e.ym === ym);
    const feeStatus = feeEntry ? feeEntry.status : (stu.feeStatus || 'Due');
    const attData = getStudentMonthlyAttendanceData(stu, allSessions, allSchedules, new Date(`${ym}-15T00:00:00`), branchesList);
    const moRow = (attData.monthlyBreakdown || []).find(m => m.ym === ym);

    let pCount = 0;
    let aCount = 0;
    const marks = sessionCols.map(col => {
      const val = col.records?.[stu.id];
      if (val === 'Present') { pCount++; return 'P'; }
      if (val === 'Late') { pCount++; return 'L'; }
      if (val === 'Absent') { aCount++; return 'A'; }
      if (col.isSpecialClass && Array.isArray(col.studentIds) && !col.studentIds.includes(String(stu.id))) {
        return '—';
      }
      return '·';
    });

    const totalForPct = moRow?.totalClassesInMonth ?? (pCount + aCount);
    const pct = moRow ? moRow.pct : (totalForPct > 0 ? Math.round((pCount / totalForPct) * 100) : 0);
    const hrs = moRow ? moRow.hours : pCount * (Number(stu.hoursPerDay) || 2);

    return {
      idx: idx + 1,
      studentNo: stu.studentNo || 'NCU',
      name: stu.name || 'Student',
      phone: stu.whatsappPhone || stu.parentPhone || stu.phone || '—',
      feeStatus: feeStatus === 'Free' ? 'NCU CHILDS' : feeStatus,
      marks,
      present: moRow ? moRow.attendedCount : pCount,
      absent: aCount,
      total: totalForPct,
      hours: hrs,
      pct
    };
  });

  const safeBranch = String(branch.name || 'Branch').replace(/[^\w\s\-]/g, '').trim().replace(/\s+/g, '_');
  const monthLabel = formatYmLabel(ym);

  if (format === 'excel') {
    try {
      const XLSX = await import('xlsx');
      const sheetRows = rows.map(r => {
        const base = {
          '#': r.idx,
          'Student ID': r.studentNo,
          'Student Name': r.name,
          'Contact / WhatsApp': r.phone,
          [`Fee Status (${monthLabel})`]: r.feeStatus
        };
        sessionCols.forEach((col, i) => {
          const header = `${col.date} (${col.topic.slice(0, 14)})`;
          base[header] = r.marks[i];
        });
        base['Present'] = r.present;
        base['Absent'] = r.absent;
        base['Hours Attended'] = r.hours;
        base['Attendance %'] = `${r.pct}%`;
        return base;
      });
      const ws = XLSX.utils.json_to_sheet(sheetRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Monthly Students');
      if (sessionCols.length > 0) {
        const sessWs = XLSX.utils.json_to_sheet(sessionCols.map((c, i) => ({
          '#': i + 1,
          Date: c.date,
          Topic: c.topic,
          Type: c.isSpecialClass ? 'Special Class' : 'Regular Class',
          Present: Object.values(c.records || {}).filter(v => v === 'Present' || v === 'Late').length,
          Absent: Object.values(c.records || {}).filter(v => v === 'Absent').length
        })));
        XLSX.utils.book_append_sheet(wb, sessWs, 'Class Sessions');
      }
      XLSX.writeFile(wb, `NCU_${safeBranch}_Students_${ym}.xlsx`);
      showToast(`Exported ${monthLabel} Student Attendance Excel for ${branch.name}!`, 'success');
    } catch (err) {
      showToast(`Excel export failed: ${err?.message || 'Unknown error'}`, 'error');
    }
    return;
  }

  const totalPresentAll = rows.reduce((s, r) => s + r.present, 0);
  const avgPctAll = rows.length ? Math.round(rows.reduce((s, r) => s + r.pct, 0) / rows.length) : 0;
  const settledCount = rows.filter(r => ['Paid', 'NCU CHILDS', 'Frozen'].includes(r.feeStatus)).length;

  const html = `
    ${buildReportHeaderHtml({
      badge: 'MONTHLY STUDENT ATTENDANCE REGISTER',
      title: `${branch.name || 'Branch'} — Student Attendance (${monthLabel})`,
      subtitle: `${branch.city ? `${branch.city} · ` : ''}Head Coach: ${branch.headCoachName || 'Assigned'} · Schedule: ${branch.schedule || 'Scheduled Batches'}`,
      metaRight: `Month: ${monthLabel}`
    })}
    ${buildMetricGridHtml([
      { label: 'Total Students', value: rows.length, sub: 'Enrolled in branch' },
      { label: 'Class Sessions', value: sessionCols.length, sub: `In ${monthLabel}` },
      { label: 'Total Check-ins', value: totalPresentAll, color: '#059669', sub: `Avg Attendance: ${avgPctAll}%` },
      { label: 'Fees Settled', value: `${settledCount} / ${rows.length}`, color: '#1d4ed8', sub: `Month: ${monthLabel}` }
    ])}
    <table>
      <thead>
        <tr>
          <th style="width:24px;">#</th>
          <th>Student</th>
          <th>Contact</th>
          <th>Fee</th>
          ${sessionCols.map(c => `<th style="text-align:center;font-size:9.5px;min-width:26px;" title="${escapeHtml(c.topic)}">${escapeHtml(c.label)}</th>`).join('')}
          <th style="text-align:center;">Pres</th>
          <th style="text-align:center;">Abs</th>
          <th style="text-align:center;">Hrs</th>
          <th style="text-align:right;">Rate %</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(r => `
          <tr>
            <td style="text-align:center;font-weight:700;">${r.idx}</td>
            <td>
              <div style="font-weight:700;color:#0f172a;">${escapeHtml(r.name)}</div>
              <div style="font-size:9.5px;color:#64748b;">${escapeHtml(r.studentNo)}</div>
            </td>
            <td style="font-size:10px;white-space:nowrap;">${escapeHtml(r.phone)}</td>
            <td style="font-size:10px;font-weight:700;color:${r.feeStatus === 'Due' ? '#dc2626' : '#059669'};white-space:nowrap;">${escapeHtml(r.feeStatus)}</td>
            ${r.marks.map(m => {
              const color = m === 'P' ? '#059669' : m === 'L' ? '#d97706' : m === 'A' ? '#dc2626' : '#94a3b8';
              return `<td style="text-align:center;font-weight:800;color:${color};font-size:10px;">${escapeHtml(m)}</td>`;
            }).join('')}
            <td style="text-align:center;font-weight:700;color:#059669;">${r.present}</td>
            <td style="text-align:center;font-weight:700;color:#dc2626;">${r.absent}</td>
            <td style="text-align:center;">${r.hours}h</td>
            <td style="text-align:right;font-weight:800;color:${r.pct >= 75 ? '#059669' : '#d97706'};">${r.pct}%</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <div style="margin-top:8px;font-size:10px;color:#64748b;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
      <span>Legend: <b>P</b> = Present · <b>L</b> = Late · <b>A</b> = Absent · <b>—</b> = Not in Special Class · <b>·</b> = Unmarked</span>
      <span>Nintavur Chess Union Official Attendance Table</span>
    </div>
  `;

  return exportReportAsPdf(`NCU_${safeBranch}_Student_Attendance_${ym}`, html, {
    orientation: sessionCols.length > 6 ? 'landscape' : 'portrait'
  });
}

// ==========================================================================
// 2. BRANCH MONTHLY COACHES ATTENDANCE TABLE EXPORT (PDF & EXCEL)
// ==========================================================================
export async function exportBranchMonthlyCoachAttendance(branch, allCoaches = [], allCoachLogs = [], allSchedules = [], monthYm = '', format = 'pdf') {
  if (!branch) return showToast('Select a branch first.', 'warning');
  const ym = /^\d{4}-\d{2}$/.test(monthYm) ? monthYm : new Date().toISOString().slice(0, 7);
  const bId = String(branch.id || '');
  const bName = String(branch.name || '').toLowerCase().trim();
  const matchesBranch = (obj) => Boolean(
    obj && ((bId && String(obj.branchId || '') === bId) || (bName && String(obj.branchName || '').toLowerCase().trim() === bName))
  );

  const branchCoaches = getCoachesForBranchLocal(allCoaches, branch);
  const branchMonthLogs = (Array.isArray(allCoachLogs) ? allCoachLogs : [])
    .filter(l => l && String(l.date || '').startsWith(ym) && (matchesBranch(l) || branchCoaches.some(c => coachMatchesRecord(l, c))))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

  if (branchCoaches.length === 0 && branchMonthLogs.length === 0) {
    return showToast(`No coach attendance records found for ${branch.name} in ${formatYmLabel(ym)}.`, 'warning');
  }

  const coachRows = branchCoaches.map((c, idx) => {
    const logs = branchMonthLogs.filter(l => coachMatchesRecord(l, c));
    let present = 0;
    let halfDay = 0;
    let absent = 0;
    let hours = 0;
    let earned = 0;
    logs.forEach(l => {
      if (l.status === 'Present' || l.status === 'Present (Unpaid)') present += 1;
      else if (l.status === 'Half Day') halfDay += 1;
      else if (l.status === 'Absent') absent += 1;
      hours += Number(l.hours) || (l.status === 'Half Day' ? 1 : (l.status === 'Present' || l.status === 'Present (Unpaid)') ? 2 : 0);
      earned += l.status === 'Present (Unpaid)' ? 0 : (Number(l.earnedAmountLkr) || 0);
    });
    const equivDays = Math.round((present + halfDay * 0.5) * 10) / 10;
    const totalMarked = present + halfDay + absent;
    const ratePct = totalMarked > 0 ? Math.round((equivDays / totalMarked) * 100) : 0;
    return {
      idx: idx + 1,
      name: c.name || 'Coach',
      title: c.fideTitle && c.fideTitle !== 'None / Executive Official' ? c.fideTitle : (c.post || 'Coach'),
      present,
      halfDay,
      absent,
      equivDays,
      hours: Math.round(hours * 10) / 10,
      earned,
      ratePct
    };
  });

  const safeBranch = String(branch.name || 'Branch').replace(/[^\w\s\-]/g, '').trim().replace(/\s+/g, '_');
  const monthLabel = formatYmLabel(ym);

  if (format === 'excel') {
    try {
      const XLSX = await import('xlsx');
      const sumSheet = XLSX.utils.json_to_sheet(coachRows.map(r => ({
        '#': r.idx,
        'Coach Name': r.name,
        'Post / Title': r.title,
        'Present Days': r.present,
        'Half Days': r.halfDay,
        'Absent Days': r.absent,
        'Equivalent Days': r.equivDays,
        'Hours Taught': r.hours,
        'Attendance %': `${r.ratePct}%`,
        'Earned (LKR)': r.earned
      })));
      const logSheet = XLSX.utils.json_to_sheet(branchMonthLogs.map((l, i) => ({
        '#': i + 1,
        Date: String(l.date || '').slice(0, 10),
        Coach: l.coachName || 'Coach',
        Time: `${l.timeFrom || ''} - ${l.timeTo || ''}`.trim(),
        Topic: l.teaches || l.topic || 'Chess Class',
        Status: l.status || 'Present',
        Hours: Number(l.hours) || 0,
        'Earned (LKR)': Number(l.earnedAmountLkr) || 0
      })));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, sumSheet, 'Coach Summary');
      XLSX.utils.book_append_sheet(wb, logSheet, 'Session Logs');
      XLSX.writeFile(wb, `NCU_${safeBranch}_Coaches_${ym}.xlsx`);
      showToast(`Exported ${monthLabel} Coaches Attendance Excel for ${branch.name}!`, 'success');
    } catch (err) {
      showToast(`Excel export failed: ${err?.message || 'Unknown error'}`, 'error');
    }
    return;
  }

  const totalSessions = branchMonthLogs.length;
  const totalPres = coachRows.reduce((s, r) => s + r.present, 0);
  const totalHalf = coachRows.reduce((s, r) => s + r.halfDay, 0);
  const totalHoursAll = Math.round(coachRows.reduce((s, r) => s + r.hours, 0) * 10) / 10;

  const html = `
    ${buildReportHeaderHtml({
      badge: 'MONTHLY COACHES ATTENDANCE REPORT',
      title: `${branch.name || 'Branch'} — Coaches Attendance (${monthLabel})`,
      subtitle: `${branchCoaches.length} assigned coaches · ${totalSessions} logged sessions in ${monthLabel}`,
      metaRight: `Month: ${monthLabel}`
    })}
    ${buildMetricGridHtml([
      { label: 'Branch Coaches', value: coachRows.length, sub: branch.name || '' },
      { label: 'Sessions Logged', value: totalSessions, sub: monthLabel },
      { label: 'Present / Half Day', value: `${totalPres} / ${totalHalf}`, color: '#059669', sub: 'Full / 50% day' },
      { label: 'Total Teaching Hours', value: `${totalHoursAll}h`, color: '#1d4ed8', sub: 'Branch total' }
    ])}
    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:10px 0 6px;color:#0f172a;">Coach Attendance Summary (${escapeHtml(monthLabel)})</div>
    <table>
      <thead>
        <tr>
          <th style="width:24px;">#</th>
          <th>Coach</th>
          <th>Role / FIDE Title</th>
          <th style="text-align:center;">Present</th>
          <th style="text-align:center;">Half Day</th>
          <th style="text-align:center;">Absent</th>
          <th style="text-align:center;">Equiv Days</th>
          <th style="text-align:center;">Hours</th>
          <th style="text-align:right;">Rate %</th>
        </tr>
      </thead>
      <tbody>
        ${coachRows.map(r => `
          <tr>
            <td style="text-align:center;font-weight:700;">${r.idx}</td>
            <td style="font-weight:700;">${escapeHtml(r.name)}</td>
            <td>${escapeHtml(r.title)}</td>
            <td style="text-align:center;color:#059669;font-weight:700;">${r.present}</td>
            <td style="text-align:center;color:#d97706;font-weight:700;">${r.halfDay}</td>
            <td style="text-align:center;color:#dc2626;font-weight:700;">${r.absent}</td>
            <td style="text-align:center;font-weight:700;">${r.equivDays}</td>
            <td style="text-align:center;">${r.hours}h</td>
            <td style="text-align:right;font-weight:800;color:${r.ratePct >= 80 ? '#059669' : '#1d4ed8'};">${r.ratePct}%</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:16px 0 6px;color:#0f172a;">Session-by-Session Coach Log (${escapeHtml(monthLabel)})</div>
    ${branchMonthLogs.length === 0 ? `
      <div style="padding:14px;border:1px dashed #cbd5e1;border-radius:8px;font-size:11px;color:#64748b;">No coach attendance logs recorded in ${escapeHtml(monthLabel)}.</div>
    ` : `
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Coach</th>
            <th>Time</th>
            <th>Topic / Class</th>
            <th style="text-align:center;">Hours</th>
            <th style="text-align:right;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${branchMonthLogs.map(l => {
            const st = l.status || 'Present';
            const stColor = st === 'Present' ? '#059669' : st === 'Half Day' ? '#d97706' : st === 'Present (Unpaid)' ? '#6d28d9' : '#dc2626';
            return `
              <tr>
                <td style="white-space:nowrap;font-weight:700;">${escapeHtml(String(l.date || '').slice(0, 10))}</td>
                <td style="font-weight:600;">${escapeHtml(l.coachName || 'Coach')}</td>
                <td style="white-space:nowrap;">${escapeHtml(l.timeFrom || '—')}${l.timeTo ? ` – ${escapeHtml(l.timeTo)}` : ''}</td>
                <td>${escapeHtml(l.teaches || l.topic || 'Chess Coaching')}</td>
                <td style="text-align:center;">${Number(l.hours) || (st === 'Half Day' ? 1 : (st === 'Present' || st === 'Present (Unpaid)') ? 2 : 0)}h</td>
                <td style="text-align:right;font-weight:800;color:${stColor};">${escapeHtml(st)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `}
  `;

  return exportReportAsPdf(`NCU_${safeBranch}_Coach_Attendance_${ym}`, html, { orientation: 'portrait' });
}

// ==========================================================================
// 3. COACH FULL PERFORMANCE, ATTENDANCE, CLASSES & TOURNAMENTS PDF DOSSIER
// ==========================================================================
export async function exportCoachFullReportPdf(coach, store) {
  if (!coach || !store) return showToast('Coach record not found.', 'warning');
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const allCoaches = Array.isArray(store.coaches) ? store.coaches : [];
  const allLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const allSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
  const allSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];

  const { byId } = analyzeAndRankCoaches(allCoaches, allLogs, allSessions);
  const ranked = byId.get(String(coach.id)) || { rank: null, stats: computeCoachStats(coach, allLogs, allSessions) };
  const stats = ranked.stats;
  const rankNum = ranked.rank;

  const assignedBranches = branches.filter(b =>
    String(b.id) === String(coach.branchId) ||
    (Array.isArray(coach.branchIds) && coach.branchIds.map(String).includes(String(b.id))) ||
    (Array.isArray(b.coachIds) && b.coachIds.map(String).includes(String(coach.id))) ||
    String(b.headCoachId || '') === String(coach.id)
  );
  const branchLabel = assignedBranches.map(b => b.name).join(', ') || coach.branchName || 'Nintavur Chess Union HQ';

  const myLogs = allLogs
    .filter(l => coachMatchesRecord(l, coach))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const myBranchIds = new Set(assignedBranches.map(b => String(b.id)));
  if (coach.branchId) myBranchIds.add(String(coach.branchId));
  const mySchedules = allSchedules
    .filter(s => s && (String(s.coachId || '') === String(coach.id) || (s.branchId && myBranchIds.has(String(s.branchId)))))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  // Monthly Attendance Breakdown
  const byMonth = new Map();
  myLogs.forEach(l => {
    const ym = String(l.date || '').slice(0, 7);
    if (!ym) return;
    if (!byMonth.has(ym)) byMonth.set(ym, { present: 0, half: 0, absent: 0, hours: 0 });
    const m = byMonth.get(ym);
    if (l.status === 'Present' || l.status === 'Present (Unpaid)') m.present += 1;
    else if (l.status === 'Half Day') m.half += 1;
    else m.absent += 1;
    m.hours += Number(l.hours) || (l.status === 'Half Day' ? 1 : (l.status === 'Present' || l.status === 'Present (Unpaid)') ? 2 : 0);
  });
  const monthEntries = Array.from(byMonth.entries()).sort((a, b) => b[0].localeCompare(a[0]));

  const played = Array.isArray(coach.tournamentsPlayed) ? coach.tournamentsPlayed : [];
  const arbited = Array.isArray(coach.tournamentsArbited) ? coach.tournamentsArbited : [];
  const leadership = Array.isArray(coach.leadershipRoles) ? coach.leadershipRoles : [];
  const schools = Array.isArray(coach.schoolsPlayed) ? coach.schoolsPlayed : [];
  const awards = Array.isArray(coach.awards) ? coach.awards : [];
  const intlCountries = normalizeInternationalCountries(coach.internationalCountries);

  const renderPortfolioTable = (title, items, detailCol = 'Details / Result') => `
    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:14px 0 6px;color:#0f172a;">${escapeHtml(title)} (${items.length})</div>
    ${items.length === 0 ? `<div style="padding:8px 10px;border:1px dashed #cbd5e1;border-radius:8px;font-size:10.5px;color:#64748b;">No entries recorded yet.</div>` : `
      <table>
        <thead>
          <tr>
            <th style="width:24px;">#</th>
            <th>Title / Event</th>
            <th>${escapeHtml(detailCol)}</th>
            <th style="text-align:right;width:105px;">Years / Period</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((it, i) => `
            <tr>
              <td style="text-align:center;font-weight:700;">${i + 1}</td>
              <td style="font-weight:700;">${escapeHtml(it.name || 'Entry')}</td>
              <td>${escapeHtml(it.detail || '—')}</td>
              <td style="text-align:right;white-space:nowrap;">${escapeHtml(formatYearRange(it))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `}
  `;

  const html = `
    ${buildReportHeaderHtml({
      badge: 'OFFICIAL COACH DOSSIER & PERFORMANCE REPORT',
      title: coach.name || 'Coach Profile',
      subtitle: `${coach.post || 'FIDE Coach'}${coach.fideTitle && coach.fideTitle !== 'None / Executive Official' ? ` · ${coach.fideTitle}` : ''} · ${branchLabel}`,
      metaRight: rankNum ? `Academy Rank #${rankNum} · ${stats.tierLabel}` : stats.tierLabel
    })}

    <!-- Identity & Online Chess Profiles -->
    <div style="display:grid;grid-template-columns:1fr auto;gap:12px;padding:12px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;margin-bottom:12px;align-items:center;">
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-size:10.5px;">
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">BRANCH(ES)</span><strong>${escapeHtml(branchLabel)}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">FIDE ID &amp; RATINGS</span><strong>${escapeHtml(coach.fideId || 'N/A')} · Std ${Number(coach.fideRating) || '—'} / Rpd ${Number(coach.rapidRating) || '—'} / Blz ${Number(coach.blitzRating) || '—'}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">EXPERIENCE &amp; SPECIALIZATION</span><strong>${Number(coach.experienceYears) || 0} yrs · ${escapeHtml(coach.specialization || 'Chess Coaching')}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">EMAIL &amp; PHONE</span><strong>${escapeHtml(coach.email || '—')}${coach.phone ? ` · ${escapeHtml(coach.phone)}` : ''}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">LICHESS / CHESS.COM</span><strong>${escapeHtml(coach.lichessId || '—')} / ${escapeHtml(coach.chessComId || '—')}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">BADGES &amp; COUNTRIES</span><strong>${coach.isContentCreator ? 'Content Creator' : 'Coach'}${intlCountries.length > 0 ? ` · ${intlCountries.map(x => x.name).join(', ')}` : ''}</strong></div>
      </div>
      ${coach.photoUrl ? `<img src="${escapeHtml(coach.photoUrl)}" alt="${escapeHtml(coach.name)}" style="width:74px;height:74px;border-radius:10px;object-fit:cover;border:1px solid #cbd5e1;" />` : ''}
    </div>

    ${buildMetricGridHtml([
      { label: 'Analyzer Score & Rank', value: `${stats.totalScore} pts`, color: '#1d4ed8', sub: `${rankNum ? `Rank #${rankNum} · ` : ''}${stats.tierLabel}` },
      { label: 'Super Admin Rating', value: `${Number(stats.adminRatingStars).toFixed(1)} / 5.0 ★`, color: '#b45309', sub: 'Official Academy Rating' },
      { label: 'Class Attendance', value: `${stats.attendanceRatePct}%`, color: '#059669', sub: `${stats.presentDays} present days · ${stats.presentHours}h taught` },
      { label: 'Portfolio Credentials', value: stats.totalPortfolioCount, sub: `${played.length} played · ${arbited.length} arbited · ${awards.length} awards` }
    ])}

    ${coach.bio ? `<div style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:11px;line-height:1.5;margin-bottom:12px;"><strong>Coaching Bio:</strong> ${escapeHtml(coach.bio)}</div>` : ''}

    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:12px 0 6px;color:#0f172a;">Monthly Attendance Summary (${monthEntries.length} months)</div>
    ${monthEntries.length === 0 ? `<div style="padding:8px 10px;border:1px dashed #cbd5e1;border-radius:8px;font-size:10.5px;color:#64748b;">No monthly attendance logged yet.</div>` : `
      <table>
        <thead>
          <tr><th>Month</th><th style="text-align:center;">Present</th><th style="text-align:center;">Half Day</th><th style="text-align:center;">Absent</th><th style="text-align:center;">Hours</th><th style="text-align:right;">Rate %</th></tr>
        </thead>
        <tbody>
          ${monthEntries.map(([ym, m]) => {
            const tot = m.present + m.half + m.absent;
            const eq = m.present + m.half * 0.5;
            const pct = tot > 0 ? Math.round((eq / tot) * 100) : 0;
            return `<tr><td style="font-weight:700;">${escapeHtml(formatYmLabel(ym))}</td><td style="text-align:center;color:#059669;font-weight:700;">${m.present}</td><td style="text-align:center;color:#d97706;font-weight:700;">${m.half}</td><td style="text-align:center;color:#dc2626;font-weight:700;">${m.absent}</td><td style="text-align:center;">${Math.round(m.hours * 10) / 10}h</td><td style="text-align:right;font-weight:700;">${pct}%</td></tr>`;
          }).join('')}
        </tbody>
      </table>
    `}

    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:14px 0 6px;color:#0f172a;">Coaching Class Attendance History (${myLogs.length})</div>
    ${myLogs.length === 0 ? `<div style="padding:8px 10px;border:1px dashed #cbd5e1;border-radius:8px;font-size:10.5px;color:#64748b;">No attendance sessions recorded yet.</div>` : `
      <table>
        <thead><tr><th>Date</th><th>Branch</th><th>Time</th><th>Lesson / Topic</th><th style="text-align:right;">Status</th></tr></thead>
        <tbody>
          ${myLogs.slice(0, 60).map(l => {
            const st = l.status || 'Present';
            const stCol = st === 'Present' ? '#059669' : st === 'Half Day' ? '#d97706' : st === 'Present (Unpaid)' ? '#6d28d9' : '#dc2626';
            return `<tr><td style="white-space:nowrap;font-weight:700;">${escapeHtml(String(l.date || '').slice(0, 10))}</td><td>${escapeHtml(l.branchName || branchLabel)}</td><td style="white-space:nowrap;">${escapeHtml(l.timeFrom || '—')}${l.timeTo ? `–${escapeHtml(l.timeTo)}` : ''}</td><td>${escapeHtml(l.teaches || l.topic || coach.specialization || 'Chess Coaching')}</td><td style="text-align:right;font-weight:800;color:${stCol};">${escapeHtml(st)}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
    `}

    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:14px 0 6px;color:#0f172a;">Assigned &amp; Scheduled Classes (${mySchedules.length})</div>
    ${mySchedules.length === 0 ? `<div style="padding:8px 10px;border:1px dashed #cbd5e1;border-radius:8px;font-size:10.5px;color:#64748b;">No scheduled classes found.</div>` : `
      <table>
        <thead><tr><th>Date</th><th>Branch</th><th>Class / Batch</th><th>Time</th><th>Coach</th></tr></thead>
        <tbody>
          ${mySchedules.slice(0, 40).map(sc => `<tr><td style="white-space:nowrap;font-weight:700;">${escapeHtml(String(sc.date || '').slice(0, 10))}</td><td>${escapeHtml(sc.branchName || branchLabel)}</td><td>${escapeHtml(sc.groupName || 'Chess Class')}</td><td style="white-space:nowrap;">${escapeHtml(sc.startTime || '')}${sc.endTime ? `–${escapeHtml(sc.endTime)}` : ''}</td><td>${escapeHtml(sc.coachName || coach.name)}</td></tr>`).join('')}
        </tbody>
      </table>
    `}

    ${renderPortfolioTable('Tournaments Played', played, 'Result / Score / Venue')}
    ${renderPortfolioTable('Tournaments Arbiting / Officiated', arbited, 'Arbiter Role / Venue')}
    ${renderPortfolioTable('Leadership Roles', leadership, 'Organization / Responsibility')}
    ${renderPortfolioTable('Schools & Academies', schools, 'Role / Achievement')}
    ${renderPortfolioTable('Awards & Honours', awards, 'Issuer / Details')}
  `;

  const safeName = String(coach.name || 'Coach').replace(/[^\w\s\-]/g, '').trim().replace(/\s+/g, '_');
  return exportReportAsPdf(`NCU_Coach_Report_${safeName}`, html, { orientation: 'portrait' });
}

// ==========================================================================
// 4. STUDENT FULL PERFORMANCE, ATTENDANCE, CLASSES, FEES & TOURNAMENTS PDF
// ==========================================================================
export async function exportStudentFullReportPdf(student, store) {
  if (!student || !store) return showToast('Student record not found.', 'warning');
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const allSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
  const allSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
  const allTournaments = Array.isArray(store.tournaments) ? store.tournaments : [];
  const allCerts = Array.isArray(store.certificates) ? store.certificates : [];

  const att = getStudentMonthlyAttendanceData(student, allSessions, allSchedules, new Date(), branches);
  const feeSummary = getStudentFeeMonthEntries(student);
  const ncuRating = computeStudentNcuRating(student, allTournaments);
  const liveRating = ncuRating?.currentRating || Number(student.rating) || 1200;
  const belt = typeof getBeltBadgeFromRating === 'function' ? getBeltBadgeFromRating(liveRating) : { title: 'Chess Player' };

  const studentCerts = allCerts.filter(c =>
    c && (
      String(c.studentId || '') === String(student.id) ||
      String(c.recipientId || '') === String(student.id) ||
      (student.name && String(c.recipientName || '').trim().toLowerCase() === String(student.name).trim().toLowerCase())
    )
  );

  const studentBranch = branches.find(b => b.id === student.branchId || (b.name && student.branchName && b.name.toLowerCase().trim() === student.branchName.toLowerCase().trim()));
  const stuIdStr = String(student.id || '');
  const stuSchedules = allSchedules
    .filter(cs => {
      if (!cs) return false;
      const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
      const ids = Array.isArray(cs.studentIds) ? cs.studentIds.map(String) : [];
      if (isSpec) return ids.includes(stuIdStr);
      return ids.includes(stuIdStr) || (studentBranch && cs.branchId === studentBranch.id);
    })
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const monthlyBreakdown = [...(att.monthlyBreakdown || [])].reverse();
  const events = [...(att.events || [])];
  const trnEvents = Array.isArray(ncuRating?.events) ? ncuRating.events : [];
  const achList = Array.isArray(student.achievements) ? student.achievements : [];

  const html = `
    ${buildReportHeaderHtml({
      badge: 'OFFICIAL STUDENT PERFORMANCE & ATTENDANCE REPORT',
      title: student.name || 'Student Profile',
      subtitle: `${student.studentNo || 'NCU-STU'} · ${student.branchName || 'Academy Branch'} · ${belt?.title || 'Chess Player'} · Status: ${student.status || 'Active'}`,
      metaRight: `NCU Rating: ${liveRating}`
    })}

    <!-- Student Identity Card -->
    <div style="display:grid;grid-template-columns:1fr auto;gap:12px;padding:12px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;margin-bottom:12px;align-items:center;">
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-size:10.5px;">
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">BRANCH &amp; BATCH</span><strong>${escapeHtml(student.branchName || 'Main Academy')} · ${escapeHtml(student.batch || 'Foundation')}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">SCHOOL &amp; CATEGORY</span><strong>${escapeHtml(student.school || '—')} · ${escapeHtml(student.ageCategory || 'U12')}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">DOB &amp; ENROLLED</span><strong>${escapeHtml(student.dob || '—')} · Enr: ${escapeHtml((student.enrolledDate || student.createdAt || '').slice(0, 10) || '—')}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">GUARDIAN &amp; PHONE</span><strong>${escapeHtml(student.parentName || 'Parent')} · ${escapeHtml(student.whatsappPhone || student.parentPhone || student.phone || '—')}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">EMAIL &amp; FIDE ID</span><strong>${escapeHtml(student.email || '—')} · FIDE: ${escapeHtml(student.fideId || 'Pending')}</strong></div>
        <div><span style="color:#64748b;display:block;font-size:9.5px;font-weight:700;">RAPID / BLITZ / FEE</span><strong>Rpd ${student.rapidRating || '—'} / Blz ${student.blitzRating || '—'} · ${escapeHtml(student.feeStatus === 'Free' ? 'NCU CHILDS' : (student.feeStatus || 'Due'))}</strong></div>
      </div>
      ${student.photoUrl ? `<img src="${escapeHtml(student.photoUrl)}" alt="${escapeHtml(student.name)}" style="width:74px;height:74px;border-radius:10px;object-fit:cover;border:1px solid #cbd5e1;" />` : ''}
    </div>

    ${buildMetricGridHtml([
      { label: 'NCU Rating', value: liveRating, color: '#1d4ed8', sub: `${belt?.title || 'Player'} · Delta ${(ncuRating?.totalDelta || 0) >= 0 ? '+' : ''}${ncuRating?.totalDelta || 0}` },
      { label: 'Attendance Rate', value: `${att.pct}%`, color: att.pct >= 75 ? '#059669' : '#d97706', sub: `${att.present}/${att.total} classes · ${att.absent} absent` },
      { label: 'Hours Attended', value: `${att.totalHours}h`, sub: `This month: ${att.monthHours}h${att.monthTargetHours > 0 ? ` / ${att.monthTargetHours}h` : ''}` },
      { label: 'Tournaments & Awards', value: `${trnEvents.length} / ${studentCerts.length}`, color: '#b45309', sub: `Points: ${student.tournamentPoints ?? 0} · Fees Paid: ${feeSummary.paidCount}/${feeSummary.entries.length}` }
    ])}

    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:10px 0 6px;color:#0f172a;">Monthly Attendance Breakdown (${monthlyBreakdown.length} months)</div>
    ${monthlyBreakdown.length === 0 ? `<div style="padding:8px 10px;border:1px dashed #cbd5e1;border-radius:8px;font-size:10.5px;color:#64748b;">No monthly attendance breakdown yet.</div>` : `
      <table>
        <thead><tr><th>Month</th><th style="text-align:center;">Attended</th><th style="text-align:center;">Total Classes</th><th style="text-align:center;">Hours Attended</th><th style="text-align:center;">Target Hrs</th><th style="text-align:right;">Rate %</th></tr></thead>
        <tbody>
          ${monthlyBreakdown.map(m => `
            <tr>
              <td style="font-weight:700;">${escapeHtml(m.monthLabel)}</td>
              <td style="text-align:center;color:#059669;font-weight:700;">${m.attendedCount}</td>
              <td style="text-align:center;">${m.totalClassesInMonth}</td>
              <td style="text-align:center;">${m.hours}h</td>
              <td style="text-align:center;">${m.targetHours > 0 ? `${m.targetHours}h` : '—'}</td>
              <td style="text-align:right;font-weight:800;color:${m.pct >= 75 ? '#059669' : '#d97706'};">${m.pct}%</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `}

    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:14px 0 6px;color:#0f172a;">Class Attendance Log (${events.length})</div>
    ${events.length === 0 ? `<div style="padding:8px 10px;border:1px dashed #cbd5e1;border-radius:8px;font-size:10.5px;color:#64748b;">No attendance sessions recorded yet.</div>` : `
      <table>
        <thead><tr><th>Date</th><th>Branch</th><th>Class / Lesson Topic</th><th style="text-align:center;">Hours</th><th style="text-align:right;">Status</th></tr></thead>
        <tbody>
          ${events.slice(0, 60).map(ev => {
            const st = ev.status || (ev.present ? 'Present' : 'Absent');
            const col = ev.present ? '#059669' : '#dc2626';
            return `<tr><td style="white-space:nowrap;font-weight:700;">${escapeHtml(ev.date || '')}</td><td>${escapeHtml(ev.branchName || student.branchName || '')}</td><td>${escapeHtml(ev.topic || 'Chess Class')}${ev.isSpecialClass ? ' (Special)' : ''}</td><td style="text-align:center;">${ev.present ? `${ev.hours || 2}h` : '0h'}</td><td style="text-align:right;font-weight:800;color:${col};">${escapeHtml(st)}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
    `}

    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:14px 0 6px;color:#0f172a;">Scheduled Classes (${stuSchedules.length})</div>
    ${stuSchedules.length === 0 ? `<div style="padding:8px 10px;border:1px dashed #cbd5e1;border-radius:8px;font-size:10.5px;color:#64748b;">No classes scheduled yet.</div>` : `
      <table>
        <thead><tr><th>Date</th><th>Class / Batch</th><th>Time</th><th>Coach</th></tr></thead>
        <tbody>
          ${stuSchedules.slice(0, 30).map(cs => `<tr><td style="white-space:nowrap;font-weight:700;">${escapeHtml(String(cs.date || '').slice(0, 10))}</td><td>${escapeHtml(cs.groupName || student.batch || 'Chess Class')}</td><td style="white-space:nowrap;">${escapeHtml(cs.startTime || '')}${cs.endTime ? `–${escapeHtml(cs.endTime)}` : ''}</td><td>${escapeHtml(cs.coachName || 'Academy Coach')}</td></tr>`).join('')}
        </tbody>
      </table>
    `}

    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:14px 0 6px;color:#0f172a;">Tournaments &amp; NCU Rating History (${trnEvents.length})</div>
    ${trnEvents.length === 0 ? `<div style="padding:8px 10px;border:1px dashed #cbd5e1;border-radius:8px;font-size:10.5px;color:#64748b;">No official NCU tournaments entered yet.</div>` : `
      <table>
        <thead><tr><th>Date</th><th>Tournament</th><th>Platform / Format</th><th style="text-align:center;">Score</th><th style="text-align:center;">Rank</th><th style="text-align:right;">Rating Change</th></tr></thead>
        <tbody>
          ${trnEvents.map(t => {
            const d = Number(t.ratingChange || t.delta || 0);
            return `<tr><td style="white-space:nowrap;">${escapeHtml(String(t.date || '').slice(0, 10))}</td><td style="font-weight:700;">${escapeHtml(t.tournamentName || t.name || 'NCU Tournament')}</td><td>${escapeHtml(t.platform || t.format || 'NCU Official')}</td><td style="text-align:center;">${escapeHtml(String(t.points ?? t.score ?? '—'))}</td><td style="text-align:center;">${escapeHtml(String(t.rank || '—'))}</td><td style="text-align:right;font-weight:800;color:${d >= 0 ? '#059669' : '#dc2626'};">${d >= 0 ? '+' : ''}${d} → ${t.ratingAfter || liveRating}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
    `}

    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;margin:14px 0 6px;color:#0f172a;">Monthly Fees &amp; Certificates (${feeSummary.entries.length} months · ${studentCerts.length} certificates)</div>
    <table>
      <thead><tr><th>Month</th><th>Status</th><th style="text-align:right;">Amount</th></tr></thead>
      <tbody>
        ${feeSummary.entries.map(f => `
          <tr>
            <td style="font-weight:700;">${escapeHtml(f.monthLabel)}</td>
            <td style="font-weight:700;color:${f.isPaid ? '#059669' : f.isFree ? '#7c3aed' : f.isFrozen ? '#0284c7' : '#dc2626'};">${escapeHtml(f.isFree ? 'NCU CHILDS' : f.isFrozen ? 'Frozen (Ice)' : f.status)}</td>
            <td style="text-align:right;">${escapeHtml((f.isFree || f.isFrozen) ? 'Rs. 0' : formatCurrency(f.amount || student.monthlyFee || 4500, store.settings?.currency || 'LKR'))}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    ${(studentCerts.length > 0 || achList.length > 0) ? `
      <div style="margin-top:10px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:10.5px;">
        <strong>Achievements &amp; Certificates:</strong>
        ${[...studentCerts.map(c => c.achievementTitle || c.title || 'NCU Certificate'), ...achList.map(a => (typeof a === 'string' ? a : (a?.title || a?.name || '')))].filter(Boolean).map(x => escapeHtml(String(x))).join(' · ')}
      </div>
    ` : ''}
  `;

  const safeName = String(student.name || 'Student').replace(/[^\w\s\-]/g, '').trim().replace(/\s+/g, '_');
  return exportReportAsPdf(`NCU_Student_Report_${safeName}`, html, { orientation: 'portrait' });
}
