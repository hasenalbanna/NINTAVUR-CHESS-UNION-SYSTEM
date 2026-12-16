// ==========================================================================
// NINTAVUR CHESS UNION — INTERACTIVE BRANCH LOCATION MAP (NINTAVUR, SRI LANKA)
// - Centered on Nintavur, Sri Lanka (7.3418° N, 81.8498° E)
// - Admin Pinning: Click map or drag marker or use GPS -> persists to store & D1
// - Street (Light/Dark auto-themed) + Satellite layer switcher
// - One-tap Google Maps directions for Admins, Coaches & Students
// ==========================================================================
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';

export const NINTAVUR_CENTER = [7.3418, 81.8498];

function hasValidCoords(branch) {
  const lat = Number(branch?.locationLat ?? branch?.lat);
  const lng = Number(branch?.locationLng ?? branch?.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
}

function getBranchCoords(branch) {
  if (!hasValidCoords(branch)) return null;
  return [Number(branch.locationLat ?? branch.lat), Number(branch.locationLng ?? branch.lng)];
}

function makePinIcon(label, isSelected = false, isDraft = false) {
  const bg = isDraft ? '#f97316' : isSelected ? '#111113' : '#2456c9';
  const ring = isDraft ? 'rgba(249,115,22,0.34)' : isSelected ? 'rgba(17,17,19,0.28)' : 'rgba(36,86,201,0.26)';
  return L.divIcon({
    className: 'ncu-map-pin-wrap',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `
      <div class="ncu-map-pin ${isDraft ? 'is-draft' : ''} ${isSelected ? 'is-selected' : ''}" style="background:${bg};box-shadow:0 0 0 6px ${ring}, 0 6px 14px rgba(0,0,0,0.28);">
        <span class="ncu-map-pin-core"></span>
      </div>
      <div class="ncu-map-pin-tag">${escapeHtml(label)}</div>
    `
  });
}

function injectMapStyles() {
  if (document.getElementById('ncu-branch-map-styles')) return;
  const st = document.createElement('style');
  st.id = 'ncu-branch-map-styles';
  st.textContent = `
    .ncu-map-card {
      background: var(--surface, #e6e7ea);
      border: 1px solid var(--border, #d0d2d7);
      border-radius: var(--radius-card, 24px);
      padding: var(--space-4, 16px);
      display: flex;
      flex-direction: column;
      gap: var(--space-3, 12px);
      font-family: var(--font-sans, 'Inter Tight Variable', sans-serif);
    }
    .ncu-map-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .ncu-map-title {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      color: var(--text-primary, #0e0e10);
      letter-spacing: -0.02em;
    }
    .ncu-map-pills {
      display: flex;
      align-items: center;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      padding-bottom: 2px;
    }
    .ncu-map-pills::-webkit-scrollbar { display: none; }
    .ncu-map-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 36px;
      padding: 0 13px;
      border-radius: var(--radius-pill, 9999px);
      border: 1px solid var(--border, #d0d2d7);
      background: var(--surface-raised, #f2f3f5);
      color: var(--text-primary, #0e0e10);
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background 160ms ease, color 160ms ease, border-color 160ms ease;
    }
    .ncu-map-pill.is-active {
      background: var(--action-bg, #111113);
      color: var(--action-text, #ffffff);
      border-color: var(--action-bg, #111113);
    }
    .ncu-map-stage {
      position: relative;
      width: 100%;
      height: 360px;
      border-radius: 20px;
      overflow: hidden;
      border: 1px solid var(--border, #d0d2d7);
      background: var(--surface-raised, #f2f3f5);
      isolation: isolate;
    }
    .ncu-map-stage.is-compact {
      height: 240px;
    }
    .ncu-map-canvas {
      width: 100%;
      height: 100%;
      z-index: 1;
    }
    .ncu-map-stage.is-pinning .leaflet-container {
      cursor: crosshair !important;
    }
    .ncu-map-float-tl {
      position: absolute;
      top: 12px;
      left: 12px;
      z-index: 500;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 7px 13px;
      border-radius: 9999px;
      background: rgba(255, 255, 255, 0.92);
      color: #0e0e10;
      border: 1px solid rgba(14, 14, 16, 0.08);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.14);
      font-size: 12px;
      font-weight: 600;
      backdrop-filter: blur(8px);
      max-width: calc(100% - 120px);
    }
    [data-theme="dark"] .ncu-map-float-tl {
      background: rgba(23, 23, 26, 0.92);
      color: #f4f4f6;
      border-color: rgba(244, 244, 246, 0.12);
    }
    .ncu-map-float-tl.is-pinning {
      background: #f97316;
      color: #ffffff;
      border-color: transparent;
    }
    .ncu-map-float-tr {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 500;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .ncu-map-fab {
      width: 38px;
      height: 38px;
      border-radius: 9999px;
      border: 1px solid rgba(14, 14, 16, 0.1);
      background: rgba(255, 255, 255, 0.94);
      color: #0e0e10;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.14);
      transition: transform 150ms ease, background 150ms ease;
    }
    [data-theme="dark"] .ncu-map-fab {
      background: rgba(23, 23, 26, 0.94);
      color: #f4f4f6;
      border-color: rgba(244, 244, 246, 0.14);
    }
    .ncu-map-fab:hover {
      transform: scale(1.05);
    }
    .ncu-map-fab.is-active {
      background: #111113;
      color: #ffffff;
    }
    [data-theme="dark"] .ncu-map-fab.is-active {
      background: #f4f4f6;
      color: #111113;
    }
    .ncu-map-pin-wrap {
      background: transparent !important;
      border: none !important;
    }
    .ncu-map-pin {
      width: 20px;
      height: 20px;
      border-radius: 9999px;
      border: 2.5px solid #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 4px auto 0;
    }
    .ncu-map-pin-core {
      width: 6px;
      height: 6px;
      border-radius: 9999px;
      background: #ffffff;
    }
    .ncu-map-pin.is-draft {
      animation: ncuPinPulse 1.4s ease-in-out infinite;
    }
    @keyframes ncuPinPulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.18); }
    }
    .ncu-map-pin-tag {
      position: absolute;
      left: 50%;
      top: -24px;
      transform: translateX(-50%);
      white-space: nowrap;
      padding: 2px 8px;
      border-radius: 9999px;
      background: rgba(17, 17, 19, 0.9);
      color: #ffffff;
      font-size: 11px;
      font-weight: 600;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.22);
      pointer-events: none;
    }
    .ncu-map-bottom-card {
      background: var(--surface-raised, #f2f3f5);
      border: 1px solid var(--border, #d0d2d7);
      border-radius: 18px;
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .ncu-map-stats-capsule {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      padding: 12px 14px;
      border-radius: 18px;
      background: var(--sidebar, #1c1c1f);
      color: var(--sidebar-text, #f4f4f6);
    }
    .ncu-map-stat-lbl {
      font-size: 11px;
      color: var(--sidebar-muted, #a9abb4);
    }
    .ncu-map-stat-val {
      font-size: 16px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      margin-top: 2px;
    }
    .ncu-map-pin-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      padding: 10px 14px;
      border-radius: 16px;
      background: color-mix(in srgb, #f97316 12%, var(--surface-raised));
      border: 1px solid rgba(249, 115, 22, 0.45);
    }
    @media (max-width: 640px) {
      .ncu-map-stage { height: 290px; }
      .ncu-map-stage.is-compact { height: 210px; }
    }
  `;
  document.head.appendChild(st);
}

/**
 * Mounts an interactive Leaflet map centered on Nintavur, Sri Lanka.
 * @param {HTMLElement} host
 * @param {object} opts
 * @param {object} opts.store
 * @param {Array} opts.branches
 * @param {string|null} opts.selectedBranchId
 * @param {boolean} opts.canEdit - allow admin to pin/move branch coordinates
 * @param {boolean} opts.compact - compact read-only card for Student/Coach portals
 * @param {Function} [opts.onSaved] - callback after saving pin coordinates
 */
export function mountBranchLocationMap(host, opts = {}) {
  if (!host) return () => {};
  injectMapStyles();

  const store = opts.store;
  const branches = Array.isArray(opts.branches) ? opts.branches.filter(Boolean) : [];
  const canEdit = Boolean(opts.canEdit);
  const compact = Boolean(opts.compact);
  const students = Array.isArray(store?.customers) ? store.customers : [];
  const coaches = Array.isArray(store?.coaches) ? store.coaches : [];

  let activeId = opts.selectedBranchId && branches.some(b => String(b.id) === String(opts.selectedBranchId))
    ? opts.selectedBranchId
    : (branches[0]?.id || null);
  let isPinning = false;
  let draftCoords = null;
  let useSatellite = false;
  let leafletMap = null;
  let tileLayer = null;
  let markersLayer = null;
  let routeLayer = null;
  let draftMarker = null;

  const getActiveBranch = () => branches.find(b => String(b.id) === String(activeId)) || branches[0] || null;
  const pinnedBranches = () => branches.filter(hasValidCoords);

  const countBranchStudents = (b) => {
    if (!b) return 0;
    return students.filter(s => s && s.status !== 'Left' && (String(s.branchId || '') === String(b.id) || String(s.branchName || '').toLowerCase() === String(b.name || '').toLowerCase())).length;
  };
  const countBranchCoaches = (b) => {
    if (!b) return 0;
    return coaches.filter(c => {
      if (!c) return false;
      if (String(b.headCoachId || '') === String(c.id)) return true;
      if (Array.isArray(b.coachIds) && b.coachIds.map(String).includes(String(c.id))) return true;
      return String(c.branchId || '') === String(b.id) || String(c.branchName || '').toLowerCase() === String(b.name || '').toLowerCase();
    }).length;
  };

  function getTileSpec(satellite) {
    if (satellite) {
      return {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attr: 'Tiles &copy; Esri &mdash; Nintavur, Sri Lanka'
      };
    }
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return isDark
      ? {
          url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
          attr: '&copy; OpenStreetMap &copy; CARTO'
        }
      : {
          url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
          attr: '&copy; OpenStreetMap &copy; CARTO'
        };
  }

  function applyTileLayer() {
    if (!leafletMap) return;
    if (tileLayer) leafletMap.removeLayer(tileLayer);
    const spec = getTileSpec(useSatellite);
    tileLayer = L.tileLayer(spec.url, { maxZoom: 19, attribution: spec.attr }).addTo(leafletMap);
  }

  function syncMarkers() {
    if (!leafletMap || !markersLayer) return;
    markersLayer.clearLayers();
    if (routeLayer) {
      leafletMap.removeLayer(routeLayer);
      routeLayer = null;
    }

    const pinned = pinnedBranches();
    const active = getActiveBranch();

    // Subtle connecting route line between pinned Nintavur branches (inspired by reference route map)
    if (pinned.length >= 2) {
      const pts = pinned.map(b => getBranchCoords(b));
      routeLayer = L.polyline(pts, {
        color: '#f97316',
        weight: 3,
        opacity: 0.72,
        dashArray: '6 8'
      }).addTo(leafletMap);
    }

    pinned.forEach(b => {
      const coords = getBranchCoords(b);
      if (!coords) return;
      const isSel = active && String(b.id) === String(active.id);
      const m = L.marker(coords, {
        icon: makePinIcon(b.name || 'Branch', isSel, false)
      });
      m.on('click', () => {
        if (isPinning) return;
        activeId = b.id;
        updateUiChrome();
        syncMarkers();
        leafletMap.flyTo(coords, Math.max(leafletMap.getZoom(), 15), { duration: 0.45 });
      });
      m.addTo(markersLayer);
    });

    if (draftMarker) {
      leafletMap.removeLayer(draftMarker);
      draftMarker = null;
    }
    if (isPinning && draftCoords && active) {
      draftMarker = L.marker(draftCoords, {
        draggable: true,
        icon: makePinIcon(`Pin: ${active.name}`, true, true)
      }).addTo(leafletMap);
      draftMarker.on('dragend', () => {
        const ll = draftMarker.getLatLng();
        draftCoords = [Number(ll.lat.toFixed(6)), Number(ll.lng.toFixed(6))];
        updateUiChrome();
      });
    }
  }

  function updateUiChrome() {
    const active = getActiveBranch();
    const pinnedCount = pinnedBranches().length;
    const coords = active ? getBranchCoords(active) : null;
    const displayCoords = isPinning && draftCoords ? draftCoords : coords;

    // Update top-left status badge
    const badgeEl = host.querySelector('#ncu-map-status-badge');
    if (badgeEl) {
      badgeEl.classList.toggle('is-pinning', isPinning);
      badgeEl.innerHTML = isPinning
        ? `${Icon('map-pin', { size: 13 })}<span>Tap anywhere in Nintavur to pin <strong>${escapeHtml(active?.name || 'Branch')}</strong></span>`
        : `${Icon('map-pin', { size: 13 })}<span>${pinnedCount} of ${branches.length} pinned · Nintavur, Sri Lanka</span>`;
    }

    // Update stage pinning cursor
    host.querySelector('#ncu-map-stage')?.classList.toggle('is-pinning', isPinning);

    // Update branch filter pills
    host.querySelectorAll('.ncu-map-pill[data-br-id]').forEach(p => {
      p.classList.toggle('is-active', active && String(p.dataset.brId) === String(active.id));
    });

    // Update Satellite toggle button
    host.querySelector('#ncu-map-sat-btn')?.classList.toggle('is-active', useSatellite);

    // Update pin mode toolbar
    const pinBar = host.querySelector('#ncu-map-pin-bar');
    if (pinBar) {
      if (isPinning && active) {
        pinBar.style.display = 'flex';
        pinBar.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
            <span class="ui-status-dot ui-status-dot--warning"></span>
            <div style="font-size:12.5px;color:var(--text-primary);min-width:0;">
              <strong>Pinning ${escapeHtml(active.name)}:</strong>
              ${draftCoords
                ? `<span class="ds-num">${draftCoords[0].toFixed(5)}° N, ${draftCoords[1].toFixed(5)}° E</span> (drag pin to fine-tune)`
                : 'Click on the map or tap Use My GPS'}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" id="ncu-map-gps-btn" class="ui-btn ui-btn--secondary" style="min-height:34px;padding:0 12px;font-size:12px;">
              ${Icon('navigation', { size: 13 })}<span>Use GPS</span>
            </button>
            <button type="button" id="ncu-map-cancel-pin-btn" class="ui-btn ui-btn--secondary" style="min-height:34px;padding:0 12px;font-size:12px;">
              Cancel
            </button>
            <button type="button" id="ncu-map-save-pin-btn" class="ui-btn ui-btn--primary" style="min-height:34px;padding:0 14px;font-size:12px;" ${draftCoords ? '' : 'disabled'}>
              ${Icon('check', { size: 13 })}<span>Save pin</span>
            </button>
          </div>
        `;
        pinBar.querySelector('#ncu-map-gps-btn')?.addEventListener('click', () => {
          if (!navigator.geolocation) {
            showToast('GPS is not supported on this device.', 'warning');
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              draftCoords = [Number(pos.coords.latitude.toFixed(6)), Number(pos.coords.longitude.toFixed(6))];
              leafletMap?.flyTo(draftCoords, 16, { duration: 0.5 });
              syncMarkers();
              updateUiChrome();
              showToast('GPS location captured! Click Save pin to store.', 'success');
            },
            () => showToast('Could not read GPS location. Tap directly on the map instead.', 'warning'),
            { enableHighAccuracy: true, timeout: 8000 }
          );
        });
        pinBar.querySelector('#ncu-map-cancel-pin-btn')?.addEventListener('click', () => {
          isPinning = false;
          draftCoords = null;
          syncMarkers();
          updateUiChrome();
        });
        pinBar.querySelector('#ncu-map-save-pin-btn')?.addEventListener('click', () => {
          if (!active || !draftCoords) return;
          active.locationLat = draftCoords[0];
          active.locationLng = draftCoords[1];
          active.locationUpdatedAt = new Date().toISOString();
          if (typeof store?.save === 'function') store.save();
          isPinning = false;
          draftCoords = null;
          showToast(`Pinned ${active.name} in Nintavur (${active.locationLat.toFixed(4)}, ${active.locationLng.toFixed(4)})`, 'success');
          syncMarkers();
          updateUiChrome();
          if (typeof opts.onSaved === 'function') opts.onSaved(active);
        });
      } else {
        pinBar.style.display = 'none';
        pinBar.innerHTML = '';
      }
    }

    // Update bottom selected branch card
    const bottomEl = host.querySelector('#ncu-map-bottom');
    if (bottomEl && active) {
      const stuCnt = countBranchStudents(active);
      const coaCnt = countBranchCoaches(active);
      const mapsUrl = displayCoords
        ? `https://www.google.com/maps/search/?api=1&query=${displayCoords[0]},${displayCoords[1]}`
        : `https://www.google.com/maps/search/?api=1&query=${NINTAVUR_CENTER[0]},${NINTAVUR_CENTER[1]}`;

      bottomEl.innerHTML = `
        <div class="ncu-map-bottom-card">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
            <span class="ui-list-icon">${Icon('map-pin', { size: 16 })}</span>
            <div style="min-width:0;">
              <div style="font-size:15px;font-weight:600;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(active.name)}</div>
              <div class="ui-caption ds-num" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${coords
                  ? `${coords[0].toFixed(5)}° N, ${coords[1].toFixed(5)}° E · ${escapeHtml(active.address || active.city || 'Nintavur, Sri Lanka')}`
                  : `Location not pinned yet · ${escapeHtml(active.address || 'Nintavur, Sri Lanka')}`}
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--secondary" style="min-height:38px;padding:0 14px;font-size:12.5px;text-decoration:none;">
              ${Icon('navigation', { size: 13 })}<span>Directions</span>
            </a>
            ${canEdit ? `
              <button type="button" id="ncu-map-start-pin-btn" class="ui-btn ui-btn--primary" style="min-height:38px;padding:0 15px;font-size:12.5px;">
                ${Icon('map-pin', { size: 13 })}<span>${coords ? 'Move pin' : 'Pin location'}</span>
              </button>
            ` : ''}
          </div>
        </div>
        ${!compact ? `
          <div class="ncu-map-stats-capsule">
            <div>
              <div class="ncu-map-stat-lbl">Students</div>
              <div class="ncu-map-stat-val">${stuCnt}</div>
            </div>
            <div>
              <div class="ncu-map-stat-lbl">Coaches</div>
              <div class="ncu-map-stat-val">${coaCnt}</div>
            </div>
            <div>
              <div class="ncu-map-stat-lbl">Pin status</div>
              <div class="ncu-map-stat-val" style="color:${coords ? '#4ade94' : '#f5be4f'};">${coords ? 'Pinned' : 'Unpinned'}</div>
            </div>
          </div>
        ` : ''}
      `;

      bottomEl.querySelector('#ncu-map-start-pin-btn')?.addEventListener('click', () => {
        isPinning = true;
        draftCoords = coords ? [...coords] : null;
        if (coords) {
          leafletMap?.flyTo(coords, 16, { duration: 0.45 });
        } else {
          leafletMap?.flyTo(NINTAVUR_CENTER, 15, { duration: 0.45 });
        }
        syncMarkers();
        updateUiChrome();
      });
    }
  }

  host.innerHTML = `
    <section class="ncu-map-card" aria-label="Nintavur Branch Locations Map">
      <div class="ncu-map-head">
        <div>
          <h3 class="ncu-map-title">${compact ? 'Branch location' : 'Nintavur branch map'}</h3>
          <div class="ui-caption">Nintavur, Ampara District, Sri Lanka${canEdit ? ' · Pin exact locations for every branch' : ''}</div>
        </div>
        ${!compact && branches.length > 1 ? `
          <button type="button" id="ncu-map-fit-all-btn" class="ui-btn ui-btn--secondary" style="min-height:34px;padding:0 12px;font-size:12px;">
            ${Icon('maximize-2', { size: 13 })}<span>Fit all</span>
          </button>
        ` : ''}
      </div>

      ${!compact && branches.length > 0 ? `
        <div class="ncu-map-pills" role="tablist" aria-label="Select branch on map">
          ${branches.map(b => {
            const pinned = hasValidCoords(b);
            const isSel = String(b.id) === String(activeId);
            return `
              <button type="button" class="ncu-map-pill ${isSel ? 'is-active' : ''}" data-br-id="${escapeHtml(b.id)}">
                <span class="ui-status-dot ${pinned ? 'ui-status-dot--success' : 'ui-status-dot--warning'}"></span>
                <span>${escapeHtml(b.name)}</span>
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}

      <div id="ncu-map-pin-bar" class="ncu-map-pin-bar" style="display:none;"></div>

      <div id="ncu-map-stage" class="ncu-map-stage ${compact ? 'is-compact' : ''}">
        <div id="ncu-map-status-badge" class="ncu-map-float-tl"></div>
        <div class="ncu-map-float-tr">
          <button type="button" id="ncu-map-sat-btn" class="ncu-map-fab" title="Toggle Satellite View" aria-label="Toggle Satellite View">
            ${Icon('layers', { size: 16 })}
          </button>
          <button type="button" id="ncu-map-recenter-btn" class="ncu-map-fab" title="Center on Nintavur, Sri Lanka" aria-label="Center on Nintavur">
            ${Icon('crosshair', { size: 16 })}
          </button>
        </div>
        <div id="ncu-map-canvas" class="ncu-map-canvas"></div>
      </div>

      <div id="ncu-map-bottom"></div>
    </section>
  `;

  const mapEl = host.querySelector('#ncu-map-canvas');
  const activeInit = getActiveBranch();
  const initCoords = getBranchCoords(activeInit) || NINTAVUR_CENTER;

  leafletMap = L.map(mapEl, {
    center: initCoords,
    zoom: getBranchCoords(activeInit) ? 15 : 14,
    zoomControl: false,
    attributionControl: true
  });
  L.control.zoom({ position: 'bottomright' }).addTo(leafletMap);
  markersLayer = L.layerGroup().addTo(leafletMap);
  applyTileLayer();

  leafletMap.on('click', (e) => {
    if (!isPinning) return;
    draftCoords = [Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))];
    syncMarkers();
    updateUiChrome();
  });

  // Wire branch selector pills
  host.querySelectorAll('.ncu-map-pill[data-br-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeId = btn.dataset.brId;
      isPinning = false;
      draftCoords = null;
      const br = getActiveBranch();
      const c = getBranchCoords(br);
      leafletMap.flyTo(c || NINTAVUR_CENTER, c ? 16 : 14, { duration: 0.45 });
      syncMarkers();
      updateUiChrome();
    });
  });

  host.querySelector('#ncu-map-sat-btn')?.addEventListener('click', () => {
    useSatellite = !useSatellite;
    applyTileLayer();
    updateUiChrome();
  });

  host.querySelector('#ncu-map-recenter-btn')?.addEventListener('click', () => {
    leafletMap.flyTo(NINTAVUR_CENTER, 14, { duration: 0.45 });
  });

  host.querySelector('#ncu-map-fit-all-btn')?.addEventListener('click', () => {
    const pts = pinnedBranches().map(getBranchCoords).filter(Boolean);
    if (pts.length >= 2) {
      leafletMap.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 16 });
    } else if (pts.length === 1) {
      leafletMap.flyTo(pts[0], 15, { duration: 0.45 });
    } else {
      leafletMap.flyTo(NINTAVUR_CENTER, 14, { duration: 0.45 });
    }
  });

  syncMarkers();
  updateUiChrome();

  // Ensure Leaflet measures container properly after layout settle
  setTimeout(() => {
    try { leafletMap?.invalidateSize(); } catch (_) {}
  }, 150);

  return () => {
    try { leafletMap?.remove(); } catch (_) {}
    leafletMap = null;
  };
}
