// ==========================================================================
// TECH TRIBE SOLUTIONS ERP - MEMBER ACTIVITY & ONLINE SESSION TIMELINE MODAL
// Ultra-Transparent Glassmorphism UI • Real-time Session Tracking (Zero Fake Data)
// ==========================================================================

import { showToast } from '../utils/helpers.js';

export function openUserSessionHistoryModal(store, userEmail) {
  if (typeof document === 'undefined') return;

  const emailKey = String(userEmail || (store?.currentUser?.email) || '').toLowerCase().trim();
  if (!emailKey) {
    showToast('User email not found for session tracking.', 'warning');
    return;
  }

  // Remove existing modal if open
  const existing = document.getElementById('user-session-history-modal-backdrop');
  if (existing) existing.remove();

  let activeFilter = 'all'; // 'all' | 'today' | 'week'
  let editingSessionId = null;
  let isAddSessionOpen = false;

  const backdrop = document.createElement('div');
  backdrop.id = 'user-session-history-modal-backdrop';
  backdrop.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(3, 7, 18, 0.48);
    backdrop-filter: blur(24px) saturate(190%);
    -webkit-backdrop-filter: blur(24px) saturate(190%);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 99999;
    padding: 1.25rem;
    opacity: 0;
    transition: opacity 0.22s ease-out;
  `;

  document.body.appendChild(backdrop);
  requestAnimationFrame(() => { backdrop.style.opacity = '1'; });

  function formatTime(timestamp) {
    if (!timestamp) return '--:--';
    const d = new Date(Number(timestamp));
    if (isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function formatDuration(ms) {
    if (!ms || ms < 60000) return '< 1 min';
    const totalMins = Math.floor(ms / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hrs > 0) {
      return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
    }
    return `${mins}m`;
  }

  function formatDayLabel(dateStr) {
    if (!dateStr) return 'Today Activity';
    const todayStr = new Date().toISOString().split('T')[0];
    const yestDate = new Date();
    yestDate.setDate(yestDate.getDate() - 1);
    const yestStr = yestDate.toISOString().split('T')[0];

    const parts = dateStr.split('-');
    let dateObj = new Date(dateStr);
    if (parts.length === 3) {
      dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    }
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

    if (dateStr === todayStr) {
      return `Today · ${dayName}`;
    }
    if (dateStr === yestStr) {
      return `Yesterday · ${dayName}`;
    }
    return dayName;
  }

  function renderModalContent() {
    const data = store.getUserSessionHistory ? store.getUserSessionHistory(emailKey) : { user: null, days: [], totalDurationMs: 0, totalSessions: 0 };
    const u = data.user || { name: 'Team Member', email: emailKey, role: 'user', onlineStatus: 'offline' };
    
    const isOnline = u.onlineStatus === 'online';
    const isIdle = u.onlineStatus === 'idle' || u.onlineStatus === 'away';
    const statusColor = isOnline ? '#10b981' : (isIdle ? '#f59e0b' : '#94a3b8');
    const statusBg = isOnline ? 'rgba(16, 185, 129, 0.16)' : (isIdle ? 'rgba(245, 158, 11, 0.16)' : 'rgba(148, 163, 184, 0.16)');
    const statusText = isOnline ? 'Online Now' : (isIdle ? 'Idle' : 'Offline');

    // Filter days
    const todayStr = new Date().toISOString().split('T')[0];
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    let filteredDays = data.days || [];
    if (activeFilter === 'today') {
      filteredDays = filteredDays.filter(d => d.date === todayStr);
    } else if (activeFilter === 'week') {
      filteredDays = filteredDays.filter(d => {
        const dTime = new Date(d.date).getTime();
        return dTime >= sevenDaysAgo;
      });
    }

    const todayObj = (data.days || []).find(d => d.date === todayStr);
    const todayTotalText = todayObj ? formatDuration(todayObj.totalDayMs) : '0m';
    const allTimeTotalText = formatDuration(data.totalDurationMs);

    backdrop.innerHTML = `
      <div id="user-session-history-modal-card" class="ush-glass-card">
        <style>
          @keyframes ushModalSlideUp {
            from { opacity: 0; transform: translateY(18px) scale(0.98); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
          
          /* Master Glass Card Container */
          .ush-glass-card {
            width: 100%;
            max-width: 700px;
            max-height: 90vh;
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.72) 0%, rgba(248, 250, 252, 0.62) 100%) !important;
            backdrop-filter: blur(40px) saturate(200%) !important;
            -webkit-backdrop-filter: blur(40px) saturate(200%) !important;
            border: 1.5px solid rgba(255, 255, 255, 0.85) !important;
            border-radius: 24px !important;
            box-shadow: 0 30px 90px -10px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(255, 255, 255, 0.95) inset !important;
            color: #0f172a;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            animation: ushModalSlideUp 0.22s cubic-bezier(0.16, 1, 0.3, 1);
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          }

          [data-theme="dark"] .ush-glass-card {
            background: linear-gradient(135deg, rgba(10, 15, 29, 0.74) 0%, rgba(4, 7, 16, 0.70) 100%) !important;
            backdrop-filter: blur(40px) saturate(200%) !important;
            -webkit-backdrop-filter: blur(40px) saturate(200%) !important;
            border: 1.5px solid rgba(255, 255, 255, 0.16) !important;
            box-shadow: 0 35px 100px -10px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.08) inset, 0 0 35px rgba(29, 104, 240, 0.18) !important;
            color: #ffffff;
          }

          /* Glass Header */
          .ush-glass-header {
            background: linear-gradient(135deg, rgba(29, 104, 240, 0.16) 0%, rgba(99, 102, 241, 0.10) 50%, rgba(255, 255, 255, 0.35) 100%) !important;
            border-bottom: 1.5px solid rgba(255, 255, 255, 0.6) !important;
            backdrop-filter: blur(24px) !important;
            -webkit-backdrop-filter: blur(24px) !important;
            padding: 1.25rem 1.5rem;
            position: relative;
          }
          [data-theme="dark"] .ush-glass-header {
            background: linear-gradient(135deg, rgba(29, 104, 240, 0.28) 0%, rgba(15, 23, 42, 0.65) 100%) !important;
            border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
          }

          /* Header Stat Capsule */
          .ush-glass-stat {
            background: rgba(255, 255, 255, 0.50);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1.5px solid rgba(255, 255, 255, 0.8);
            border-radius: 14px;
            padding: 6px 14px;
            text-align: center;
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);
          }
          [data-theme="dark"] .ush-glass-stat {
            background: rgba(255, 255, 255, 0.07);
            border: 1px solid rgba(255, 255, 255, 0.18);
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
          }

          /* Filter Strip */
          .ush-glass-filter-strip {
            background: rgba(255, 255, 255, 0.35);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border-bottom: 1px solid rgba(255, 255, 255, 0.45);
            padding: 0.85rem 1.5rem;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 0.75rem;
          }
          [data-theme="dark"] .ush-glass-filter-strip {
            background: rgba(255, 255, 255, 0.03);
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          }

          /* Tab Pills */
          .ush-tab-pill {
            padding: 6px 14px;
            border-radius: 10px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            border: 1px solid rgba(203, 213, 225, 0.7);
            background: rgba(255, 255, 255, 0.55);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            color: #475569;
            transition: all 0.18s ease;
          }
          .ush-tab-pill:hover {
            color: #0f172a;
            background: rgba(255, 255, 255, 0.9);
            border-color: #94a3b8;
          }
          .ush-tab-pill.active {
            background: #1d68f0 !important;
            color: #ffffff !important;
            border-color: #1d68f0 !important;
            box-shadow: 0 4px 14px rgba(29, 104, 240, 0.35);
          }
          [data-theme="dark"] .ush-tab-pill {
            color: #cbd5e1;
            background: rgba(255, 255, 255, 0.06);
            border-color: rgba(255, 255, 255, 0.12);
          }
          [data-theme="dark"] .ush-tab-pill:hover {
            color: #ffffff;
            background: rgba(255, 255, 255, 0.12);
            border-color: rgba(255, 255, 255, 0.25);
          }
          [data-theme="dark"] .ush-tab-pill.active {
            background: #2563eb !important;
            color: #ffffff !important;
            border-color: #3b82f6 !important;
            box-shadow: 0 4px 14px rgba(37, 99, 235, 0.45);
          }

          /* Day Cards */
          .ush-day-card {
            margin-bottom: 1.25rem;
            background: rgba(255, 255, 255, 0.48) !important;
            backdrop-filter: blur(20px) saturate(180%) !important;
            -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
            border: 1.5px solid rgba(255, 255, 255, 0.75) !important;
            border-radius: 16px !important;
            padding: 1rem 1.15rem;
            box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04) !important;
          }
          [data-theme="dark"] .ush-day-card {
            background: rgba(255, 255, 255, 0.04) !important;
            border: 1px solid rgba(255, 255, 255, 0.1) !important;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25) !important;
          }

          /* Session Row */
          .ush-session-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 10px 14px;
            border-radius: 12px;
            background: rgba(255, 255, 255, 0.72) !important;
            backdrop-filter: blur(14px) !important;
            -webkit-backdrop-filter: blur(14px) !important;
            border: 1.5px solid rgba(255, 255, 255, 0.85) !important;
            margin-bottom: 8px;
            transition: all 0.18s ease;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
          }
          .ush-session-row:hover {
            border-color: #1d68f0 !important;
            box-shadow: 0 4px 16px rgba(29, 104, 240, 0.14) !important;
            transform: translateY(-1px);
          }
          [data-theme="dark"] .ush-session-row {
            background: rgba(255, 255, 255, 0.05) !important;
            border: 1px solid rgba(255, 255, 255, 0.1) !important;
          }
          [data-theme="dark"] .ush-session-row:hover {
            border-color: rgba(56, 189, 248, 0.5) !important;
            box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4) !important;
          }

          /* Action Buttons */
          .ush-btn-action {
            width: 28px;
            height: 28px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            border-radius: 8px;
            border: 1px solid rgba(203, 213, 225, 0.8);
            background: rgba(255, 255, 255, 0.7);
            color: #475569;
            cursor: pointer;
            transition: all 0.15s ease;
          }
          .ush-btn-action:hover {
            background: #ffffff;
            color: #0f172a;
            border-color: #94a3b8;
            transform: scale(1.05);
          }
          [data-theme="dark"] .ush-btn-action {
            background: rgba(255, 255, 255, 0.08);
            border-color: rgba(255, 255, 255, 0.15);
            color: #a1a1aa;
          }
          [data-theme="dark"] .ush-btn-action:hover {
            background: rgba(255, 255, 255, 0.18);
            color: #ffffff;
            border-color: rgba(255, 255, 255, 0.3);
          }

          /* Inputs */
          .ush-input {
            height: 34px;
            padding: 0 10px;
            border: 1.5px solid rgba(203, 213, 225, 0.8);
            border-radius: 8px;
            font-size: 13px;
            font-family: inherit;
            background: rgba(255, 255, 255, 0.85);
            color: #0f172a;
            box-sizing: border-box;
          }
          [data-theme="dark"] .ush-input {
            background: rgba(20, 25, 40, 0.85);
            border-color: rgba(255, 255, 255, 0.18);
            color: #ffffff;
          }

          /* Footer */
          .ush-glass-footer {
            padding: 0.85rem 1.5rem;
            background: rgba(255, 255, 255, 0.35);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border-top: 1px solid rgba(255, 255, 255, 0.45);
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 11.5px;
            color: #64748b;
          }
          [data-theme="dark"] .ush-glass-footer {
            background: rgba(255, 255, 255, 0.03);
            border-top: 1px solid rgba(255, 255, 255, 0.08);
            color: #94a3b8;
          }
        </style>

        <!-- Header Banner with Glassmorphism -->
        <div class="ush-glass-header">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
            <div style="display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 800; color: #1d4ed8; letter-spacing: 0.5px;">
              <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #10B981; box-shadow: 0 0 10px #10B981;"></span>
              <span style="text-shadow: 0 1px 2px rgba(255,255,255,0.8);">STAFF SESSION &amp; ONLINE DURATION TRACKER</span>
            </div>
            <button id="ush-close-btn" style="background: rgba(255,255,255,0.45); border: 1px solid rgba(255,255,255,0.7); width: 32px; height: 32px; border-radius: 10px; color: #334155; font-size: 16px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.15s ease;" title="Close (Esc)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>

          <!-- Member Profile Strip -->
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
            <div style="display: flex; align-items: center; gap: 14px;">
              <!-- Glowing Avatar -->
              <div style="position: relative; width: 48px; height: 48px; border-radius: 14px; background: linear-gradient(135deg, #1d68f0 0%, #2563eb 100%); color: #ffffff; font-weight: 900; font-size: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 6px 18px rgba(29, 104, 240, 0.45); border: 2px solid rgba(255,255,255,0.6);">
                ${u.avatar || (u.name || 'US').slice(0, 2).toUpperCase()}
                <span style="position: absolute; bottom: -2px; right: -2px; width: 12px; height: 12px; border-radius: 50%; background: ${statusColor}; border: 2px solid #ffffff; box-shadow: 0 0 8px ${statusColor};"></span>
              </div>
              <div>
                <div style="font-weight: 800; font-size: 16px; color: var(--text, #0f172a); display: flex; align-items: center; gap: 8px;">
                  <span>${u.name}</span>
                  <span style="font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 10px; background: ${statusBg}; color: ${statusColor}; border: 1px solid ${statusColor}50; letter-spacing: 0.4px; text-transform: uppercase;">
                    ${statusText}
                  </span>
                </div>
                <div style="font-size: 12px; color: #64748b; margin-top: 3px; display: flex; align-items: center; gap: 8px;">
                  <span>${u.email}</span>
                  <span>•</span>
                  <span style="text-transform: uppercase; font-weight: 700; color: #2563eb;">${u.role || 'user'}</span>
                  <span>•</span>
                  <span>${u.device || 'Windows PC'}</span>
                </div>
              </div>
            </div>

            <!-- Header Quick Metric Badges -->
            <div style="display: flex; gap: 10px; align-items: center;">
              <div class="ush-glass-stat">
                <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase;">Today's Total</div>
                <div style="font-size: 15px; font-weight: 900; color: #059669; margin-top: 2px; font-family: monospace;">${todayTotalText}</div>
              </div>
              <div class="ush-glass-stat">
                <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase;">Recorded Spent</div>
                <div style="font-size: 15px; font-weight: 900; color: #2563eb; margin-top: 2px; font-family: monospace;">${allTimeTotalText}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Filter & Action Strip -->
        <div class="ush-glass-filter-strip">
          <div style="display: flex; align-items: center; gap: 6px;">
            <button class="ush-tab-pill ${activeFilter === 'all' ? 'active' : ''}" data-filter="all">All Days (${data.days.length})</button>
            <button class="ush-tab-pill ${activeFilter === 'today' ? 'active' : ''}" data-filter="today">Today (${todayObj ? (todayObj.sessions || []).length : 0})</button>
            <button class="ush-tab-pill ${activeFilter === 'week' ? 'active' : ''}" data-filter="week">Past 7 Days</button>
          </div>
          
          <button id="ush-toggle-add-btn" style="
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 14px;
            border-radius: 10px;
            font-size: 12px;
            font-weight: 700;
            background: ${isAddSessionOpen ? 'rgba(255,255,255,0.7)' : 'linear-gradient(135deg, #1d68f0 0%, #2563eb 100%)'};
            color: ${isAddSessionOpen ? '#0f172a' : '#ffffff'};
            border: 1px solid ${isAddSessionOpen ? '#cbd5e1' : 'rgba(255,255,255,0.4)'};
            cursor: pointer;
            box-shadow: ${isAddSessionOpen ? 'none' : '0 4px 14px rgba(29, 104, 240, 0.35)'};
            transition: all 0.15s ease;
          ">
            <span>${isAddSessionOpen ? 'Cancel' : '+ Add / Log Session'}</span>
          </button>
        </div>

        <!-- Inline Add Session Form -->
        ${isAddSessionOpen ? `
          <div style="padding: 1.15rem 1.5rem; background: rgba(239, 246, 255, 0.85); backdrop-filter: blur(20px); border-bottom: 1.5px solid rgba(191, 219, 254, 0.8); animation: ushModalSlideUp 0.15s ease-out;">
            <div style="font-weight: 800; font-size: 13px; color: #1e40af; margin-bottom: 0.65rem; display: flex; align-items: center; gap: 6px;">
              <span>+ Log Work Session Entry for ${u.name}</span>
            </div>
            <form id="ush-add-session-form" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)) auto; gap: 0.65rem; align-items: flex-end;">
              <div>
                <label style="display: block; font-size: 11px; font-weight: 700; color: #334155; margin-bottom: 3px;">Date</label>
                <input type="date" id="ush-add-date" class="ush-input" value="${todayStr}" required style="width: 100%;" />
              </div>
              <div>
                <label style="display: block; font-size: 11px; font-weight: 700; color: #334155; margin-bottom: 3px;">Login Time (From)</label>
                <input type="time" id="ush-add-start" class="ush-input" value="08:00" required style="width: 100%;" />
              </div>
              <div>
                <label style="display: block; font-size: 11px; font-weight: 700; color: #334155; margin-bottom: 3px;">Logout Time (To)</label>
                <input type="time" id="ush-add-end" class="ush-input" value="17:00" required style="width: 100%;" />
              </div>
              <div>
                <label style="display: block; font-size: 11px; font-weight: 700; color: #334155; margin-bottom: 3px;">Device / Notes</label>
                <input type="text" id="ush-add-notes" class="ush-input" placeholder="e.g. Work PC" value="Windows PC" style="width: 100%;" />
              </div>
              <div>
                <button type="submit" style="height: 34px; padding: 0 16px; border-radius: 8px; font-size: 12px; font-weight: 800; background: #2563eb; color: #ffffff; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 3px 10px rgba(37, 99, 235, 0.35);">
                  Save Record
                </button>
              </div>
            </form>
          </div>
        ` : ''}

        <!-- Scrollable Session Timeline Body (Transparent Glass) -->
        <div style="flex: 1; overflow-y: auto; padding: 1.25rem 1.5rem; background: transparent;">
          ${filteredDays.length === 0 ? `
            <div style="text-align: center; padding: 3rem 1.5rem; color: #64748b;">
              <div style="width: 52px; height: 52px; margin: 0 auto 0.75rem auto; border-radius: 16px; background: rgba(37, 99, 235, 0.12); display: flex; align-items: center; justify-content: center; border: 1px solid rgba(37, 99, 235, 0.25);">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <div style="font-weight: 800; font-size: 15px; color: var(--text, #0f172a);">No Prior Activity Logged for Today</div>
              <div style="font-size: 12.5px; margin-top: 4px; color: #64748b; max-width: 380px; margin-left: auto; margin-right: auto; line-height: 1.4;">
                Live telemetry tracks active work sessions in real time. Work hours begin counting automatically once online, or tap <strong>+ Add / Log Session</strong> to record custom hours.
              </div>
            </div>
          ` : filteredDays.map((dayObj, dayIdx) => {
            const dayLabel = formatDayLabel(dayObj.date);
            const dayTotalText = formatDuration(dayObj.totalDayMs);
            const sessions = dayObj.sessions || [];

            return `
              <div class="ush-day-card">
                <!-- Day Header Row with Total Spent on System -->
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; padding-bottom: 0.6rem; border-bottom: 1px solid rgba(203, 213, 225, 0.5); flex-wrap: wrap; gap: 0.5rem;">
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    <span style="font-weight: 800; font-size: 13.5px; color: var(--text, #0f172a);">${dayLabel}</span>
                    <span style="font-size: 11px; font-weight: 600; color: #64748b;">(${sessions.length} session${sessions.length === 1 ? '' : 's'})</span>
                  </div>
                  
                  <!-- Total Spent on System for this Day -->
                  <div style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 10px; background: rgba(16, 185, 129, 0.14); border: 1px solid rgba(16, 185, 129, 0.35); color: #047857; font-size: 12px; font-weight: 800; backdrop-filter: blur(10px);">
                    <span>Total Time Spent:</span>
                    <span style="font-size: 13px; color: #065f46; font-family: monospace;">${dayTotalText}</span>
                  </div>
                </div>

                <!-- Sessions List for this Day -->
                <div style="display: flex; flex-direction: column; gap: 6px;">
                  ${sessions.map((sess, sIdx) => {
                    const isEditing = editingSessionId === sess.id;
                    const isCurrentlyActive = sess.status === 'active' || sess.isCurrent;
                    const startTimeText = formatTime(sess.start);
                    const endTimeText = isCurrentlyActive ? 'Active Now' : formatTime(sess.end);
                    const durationText = formatDuration(sess.durationMs);

                    if (isEditing) {
                      const sDateObj = new Date(Number(sess.start));
                      const startH = String(sDateObj.getHours()).padStart(2, '0');
                      const startM = String(sDateObj.getMinutes()).padStart(2, '0');
                      const eDateObj = new Date(Number(sess.end || sess.start));
                      const endH = String(eDateObj.getHours()).padStart(2, '0');
                      const endM = String(eDateObj.getMinutes()).padStart(2, '0');

                      return `
                        <div style="background: rgba(239, 246, 255, 0.9); border: 1.5px solid #93c5fd; border-radius: 12px; padding: 12px; margin-bottom: 6px; backdrop-filter: blur(16px);">
                          <div style="font-size: 11px; font-weight: 800; color: #1e40af; margin-bottom: 6px;">
                            Edit Session #${sessions.length - sIdx} (${dayObj.date})
                          </div>
                          <form class="ush-edit-form" data-session-id="${sess.id}" style="display: grid; grid-template-columns: 1fr 1fr 1fr auto auto; gap: 6px; align-items: flex-end;">
                            <div>
                              <label style="font-size: 10px; font-weight: 700; color: #475569; display: block; margin-bottom: 2px;">From (Start)</label>
                              <input type="time" class="ush-input ush-edit-start" value="${startH}:${startM}" required style="width: 100%;" />
                            </div>
                            <div>
                              <label style="font-size: 10px; font-weight: 700; color: #475569; display: block; margin-bottom: 2px;">To (End)</label>
                              <input type="time" class="ush-input ush-edit-end" value="${endH}:${endM}" required style="width: 100%;" />
                            </div>
                            <div>
                              <label style="font-size: 10px; font-weight: 700; color: #475569; display: block; margin-bottom: 2px;">Device / Notes</label>
                              <input type="text" class="ush-input ush-edit-notes" value="${sess.notes || sess.device || 'Windows PC'}" style="width: 100%;" />
                            </div>
                            <button type="submit" style="height: 34px; padding: 0 14px; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer;">
                              Save
                            </button>
                            <button type="button" class="btn-cancel-edit-session" style="height: 34px; padding: 0 12px; background: rgba(255,255,255,0.7); color: #334155; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer;">
                              Cancel
                            </button>
                          </form>
                        </div>
                      `;
                    }

                    return `
                      <div class="ush-session-row">
                        <div style="display: flex; align-items: center; gap: 10px;">
                          <!-- Number badge -->
                          <span style="font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 6px; background: rgba(203, 213, 225, 0.45); color: #475569; border: 1px solid rgba(203, 213, 225, 0.6);">
                            #${sessions.length - sIdx}
                          </span>

                          <!-- Time Interval (e.g. 08:00 AM – 11:30 AM) -->
                          <div style="display: flex; flex-direction: column;">
                            <div style="font-weight: 800; font-size: 13px; color: var(--text, #0f172a); display: flex; align-items: center; gap: 6px;">
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                              <span>${startTimeText}</span>
                              <span style="color: #94a3b8; font-weight: 400;">→</span>
                              <span style="${isCurrentlyActive ? 'color: #059669; font-weight: 800;' : ''}">${endTimeText}</span>
                              ${isCurrentlyActive ? `
                                <span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 6px; font-size: 9px; font-weight: 800; background: rgba(16, 185, 129, 0.15); color: #047857; border: 1px solid rgba(16, 185, 129, 0.35); text-transform: uppercase;">
                                  <span style="width: 6px; height: 6px; border-radius: 50%; background: #10b981; box-shadow: 0 0 8px #10b981;"></span>
                                  Active Session
                                </span>
                              ` : ''}
                            </div>
                            <div style="font-size: 11px; color: #64748b; margin-top: 2px; display: flex; align-items: center; gap: 6px;">
                              <span>${sess.device || 'Windows PC'}</span>
                              ${sess.source === 'manual' ? `<span style="font-size: 9.5px; color: #4338ca; background: rgba(224, 231, 255, 0.8); padding: 1px 6px; border-radius: 4px; font-weight: 700; border: 1px solid rgba(199, 210, 254, 0.8);">Manual Entry</span>` : ''}
                            </div>
                          </div>
                        </div>

                        <!-- Right: Session Duration & Actions -->
                        <div style="display: flex; align-items: center; gap: 10px;">
                          <!-- Duration Pill -->
                          <div style="text-align: right;">
                            <div style="font-weight: 800; font-size: 12.5px; color: #1e40af; background: rgba(239, 246, 255, 0.85); padding: 3px 10px; border-radius: 8px; border: 1px solid rgba(191, 219, 254, 0.9); display: inline-flex; align-items: center; gap: 5px; backdrop-filter: blur(8px);">
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                              <span style="font-family: monospace;">${durationText}</span>
                            </div>
                          </div>

                          <!-- Action Buttons (Edit / Delete) -->
                          <div style="display: flex; align-items: center; gap: 4px;">
                            <button class="ush-btn-action btn-edit-session" data-session-id="${sess.id}" title="Edit session times">
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                            </button>
                            <button class="ush-btn-action btn-delete-session" data-session-id="${sess.id}" title="Delete session record" style="color: #ef4444;">
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Glass Footer Strip -->
        <div class="ush-glass-footer">
          <div style="display: flex; align-items: center; gap: 6px;">
            <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #10b981;"></span>
            <span>Live telemetry synchronized • Tracking from today</span>
          </div>
          <button id="ush-footer-close-btn" style="padding: 6px 18px; border-radius: 10px; font-size: 12px; font-weight: 700; background: rgba(255, 255, 255, 0.7); border: 1.5px solid rgba(203, 213, 225, 0.85); color: #0f172a; cursor: pointer; transition: all 0.15s ease;">
            Close
          </button>
        </div>

      </div>
    `;

    attachModalEvents();
  }

  function attachModalEvents() {
    const card = document.getElementById('user-session-history-modal-card');
    if (!card) return;

    // Close handlers
    const closeBtn = card.querySelector('#ush-close-btn');
    const footerCloseBtn = card.querySelector('#ush-footer-close-btn');
    const closeModal = () => {
      backdrop.style.opacity = '0';
      setTimeout(() => { backdrop.remove(); }, 200);
    };

    if (closeBtn) closeBtn.onclick = closeModal;
    if (footerCloseBtn) footerCloseBtn.onclick = closeModal;

    backdrop.onclick = (e) => {
      if (e.target === backdrop) closeModal();
    };

    // Filter pill tabs
    const filterPills = card.querySelectorAll('.ush-tab-pill');
    filterPills.forEach(pill => {
      pill.onclick = (e) => {
        const filter = e.currentTarget.getAttribute('data-filter');
        if (filter && filter !== activeFilter) {
          activeFilter = filter;
          renderModalContent();
        }
      };
    });

    // Toggle Add Session form
    const toggleAddBtn = card.querySelector('#ush-toggle-add-btn');
    if (toggleAddBtn) {
      toggleAddBtn.onclick = () => {
        isAddSessionOpen = !isAddSessionOpen;
        editingSessionId = null;
        renderModalContent();
      };
    }

    // Add Session form submission
    const addForm = card.querySelector('#ush-add-session-form');
    if (addForm) {
      addForm.onsubmit = (e) => {
        e.preventDefault();
        const dateVal = card.querySelector('#ush-add-date').value;
        const startVal = card.querySelector('#ush-add-start').value;
        const endVal = card.querySelector('#ush-add-end').value;
        const notesVal = card.querySelector('#ush-add-notes').value || 'Windows PC';

        if (!dateVal || !startVal || !endVal) {
          showToast('Please fill all required date and time fields.', 'warning');
          return;
        }

        const [sH, sM] = startVal.split(':').map(Number);
        const [eH, eM] = endVal.split(':').map(Number);

        const startObj = new Date(dateVal);
        startObj.setHours(sH, sM, 0, 0);

        const endObj = new Date(dateVal);
        endObj.setHours(eH, eM, 0, 0);

        if (endObj.getTime() <= startObj.getTime()) {
          showToast('Logout time must be after login time.', 'warning');
          return;
        }

        const success = store.saveUserSession ? store.saveUserSession(emailKey, {
          date: dateVal,
          start: startObj.getTime(),
          end: endObj.getTime(),
          notes: notesVal,
          device: notesVal,
          source: 'manual'
        }) : false;

        if (success) {
          showToast('Work session logged successfully!', 'success');
          isAddSessionOpen = false;
          renderModalContent();
        } else {
          showToast('Could not save session record.', 'error');
        }
      };
    }

    // Edit button clicks
    const editBtns = card.querySelectorAll('.btn-edit-session');
    editBtns.forEach(btn => {
      btn.onclick = (e) => {
        const sid = e.currentTarget.getAttribute('data-session-id');
        editingSessionId = sid;
        isAddSessionOpen = false;
        renderModalContent();
      };
    });

    // Cancel edit button
    const cancelEditBtn = card.querySelector('.btn-cancel-edit-session');
    if (cancelEditBtn) {
      cancelEditBtn.onclick = () => {
        editingSessionId = null;
        renderModalContent();
      };
    }

    // Edit form submission
    const editForm = card.querySelector('.ush-edit-form');
    if (editForm) {
      editForm.onsubmit = (e) => {
        e.preventDefault();
        const sid = editForm.getAttribute('data-session-id');
        const startVal = editForm.querySelector('.ush-edit-start').value;
        const endVal = editForm.querySelector('.ush-edit-end').value;
        const notesVal = editForm.querySelector('.ush-edit-notes').value;

        const data = store.getUserSessionHistory(emailKey);
        let foundSess = null;
        for (const d of data.days) {
          const match = d.sessions.find(s => s.id === sid);
          if (match) { foundSess = match; break; }
        }

        if (!foundSess) {
          showToast('Session record not found.', 'error');
          return;
        }

        const [sH, sM] = startVal.split(':').map(Number);
        const [eH, eM] = endVal.split(':').map(Number);

        const sDate = new Date(Number(foundSess.start));
        sDate.setHours(sH, sM, 0, 0);

        const eDate = new Date(Number(foundSess.end || foundSess.start));
        eDate.setHours(eH, eM, 0, 0);

        if (eDate.getTime() <= sDate.getTime()) {
          showToast('End time must be after start time.', 'warning');
          return;
        }

        const updated = store.saveUserSession(emailKey, {
          ...foundSess,
          start: sDate.getTime(),
          end: eDate.getTime(),
          notes: notesVal,
          device: notesVal
        });

        if (updated) {
          showToast('Session updated successfully!', 'success');
          editingSessionId = null;
          renderModalContent();
        } else {
          showToast('Failed to update session.', 'error');
        }
      };
    }

    // Delete session button
    const deleteBtns = card.querySelectorAll('.btn-delete-session');
    deleteBtns.forEach(btn => {
      btn.onclick = (e) => {
        const sid = e.currentTarget.getAttribute('data-session-id');
        if (!sid) return;
        if (confirm('Are you sure you want to delete this session entry?')) {
          const removed = store.deleteUserSession ? store.deleteUserSession(emailKey, sid) : false;
          if (removed) {
            showToast('Session entry removed.', 'info');
            renderModalContent();
          } else {
            showToast('Could not delete session record.', 'error');
          }
        }
      };
    });
  }

  // Keyboard shortcut: Esc to close
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      const b = document.getElementById('user-session-history-modal-backdrop');
      if (b) {
        b.style.opacity = '0';
        setTimeout(() => b.remove(), 200);
      }
      window.removeEventListener('keydown', onKeyDown);
    }
  };
  window.addEventListener('keydown', onKeyDown);

  renderModalContent();
}

if (typeof window !== 'undefined') {
  window.openUserSessionHistoryModal = openUserSessionHistoryModal;
}
