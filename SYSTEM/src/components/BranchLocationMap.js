// ==========================================================================
// NINTAVUR CHESS UNION — FREE 3D BRANCH LOCATION MAP (MAPLIBRE GL + OPENFREEMAP)
// - Zero API keys: https://tiles.openfreemap.org/styles/liberty (3D buildings)
// - Initial 3D View: pitch 60, bearing -20, rotate/tilt/zoom enabled
// - 2D/3D Toggle + Reset View + Fit All Pinned Branches
// - Never invents coordinates: unpinned branches explicitly show "Location not set"
// - Admin Pinning: Click map or drag marker or use GPS -> saves locationLat/locationLng
// ==========================================================================
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';

// Point MapLibre GL v6 explicitly to its static ESM worker so Vite/Cloudflare SPA routing never returns HTML for the worker
if (typeof maplibregl.setWorkerUrl === 'function') {
  maplibregl.setWorkerUrl('/assets/maplibre-gl-worker.mjs');
}

export const NINTAVUR_LNG_LAT = [81.8498, 7.3418]; // [lng, lat] for MapLibre GL
const LIBERTY_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const DEFAULT_PITCH = 60;
const DEFAULT_BEARING = -20;

function hasValidCoords(branch) {
  const lat = Number(branch?.locationLat ?? branch?.lat);
  const lng = Number(branch?.locationLng ?? branch?.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
}

function getBranchLngLat(branch) {
  if (!hasValidCoords(branch)) return null;
  return [Number(branch.locationLng ?? branch.lng), Number(branch.locationLat ?? branch.lat)];
}

function injectMapLibreStyles() {
  if (document.getElementById('ncu-ml-map-styles')) return;
  const st = document.createElement('style');
  st.id = 'ncu-ml-map-styles';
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
      gap: 8px;
      overflow-x: auto;
      scrollbar-width: none;
      padding-bottom: 2px;
    }
    .ncu-map-pills::-webkit-scrollbar { display: none; }
    .ncu-map-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 40px;
      padding: 0 14px;
      border-radius: var(--radius-pill, 9999px);
      border: 1px solid var(--border, #d0d2d7);
      background: var(--surface-raised, #f2f3f5);
      color: var(--text-primary, #0e0e10);
      font-size: 13px;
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
      height: 390px;
      border-radius: 20px;
      overflow: hidden;
      border: 1px solid var(--border, #d0d2d7);
      background: var(--surface-raised, #f2f3f5);
      isolation: isolate;
    }
    .ncu-map-stage.is-compact { height: 250px; }
    .ncu-map-canvas { width: 100%; height: 100%; }
    .ncu-map-stage.is-pinning .maplibregl-canvas { cursor: crosshair !important; }
    .ncu-map-loader,
    .ncu-map-error {
      position: absolute;
      inset: 0;
      z-index: 20;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 20px;
      text-align: center;
      background: var(--surface-raised, #f2f3f5);
      color: var(--text-primary, #0e0e10);
    }
    .ncu-map-float-tl {
      position: absolute;
      top: 12px;
      left: 12px;
      z-index: 10;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 8px 14px;
      border-radius: 9999px;
      background: var(--surface-raised, #f2f3f5);
      color: var(--text-primary, #0e0e10);
      border: 1px solid var(--border, #d0d2d7);
      font-size: 13px;
      font-weight: 600;
      max-width: calc(100% - 130px);
    }
    .ncu-map-float-tl.is-pinning {
      background: var(--warning, #8a5a00);
      color: #ffffff;
      border-color: transparent;
    }
    .ncu-map-float-tr {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 10;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .ncu-map-fab {
      min-width: 40px;
      height: 40px;
      padding: 0 12px;
      border-radius: 9999px;
      border: 1px solid var(--border, #d0d2d7);
      background: var(--surface-raised, #f2f3f5);
      color: var(--text-primary, #0e0e10);
      font-size: 13px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      cursor: pointer;
      transition: background 150ms ease, color 150ms ease;
    }
    .ncu-map-fab.is-active {
      background: var(--action-bg, #111113);
      color: var(--action-text, #ffffff);
      border-color: var(--action-bg, #111113);
    }
    .ncu-ml-pin {
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
    }
    .ncu-ml-pin-tag {
      padding: 3px 9px;
      border-radius: 9999px;
      background: #111113;
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
      margin-bottom: 4px;
      border: 1px solid rgba(255, 255, 255, 0.22);
    }
    .ncu-ml-pin-dot {
      width: 20px;
      height: 20px;
      border-radius: 9999px;
      border: 3px solid #ffffff;
      background: #2456c9;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
    }
    .ncu-ml-pin.is-selected .ncu-ml-pin-dot {
      background: #111113;
      transform: scale(1.15);
    }
    .ncu-ml-pin.is-draft .ncu-ml-pin-dot {
      background: #e8401f;
      transform: scale(1.2);
    }
    .ncu-map-bottom-card {
      background: var(--surface-raised, #f2f3f5);
      border: 1px solid var(--border, #d0d2d7);
      border-radius: 18px;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .ncu-map-stats-capsule {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      padding: 12px 16px;
      border-radius: 18px;
      background: var(--sidebar, #1c1c1f);
      color: var(--sidebar-text, #f4f4f6);
    }
    .ncu-map-stat-lbl { font-size: 13px; color: var(--sidebar-muted, #a9abb4); }
    .ncu-map-stat-val { font-size: 18px; font-weight: 600; font-variant-numeric: tabular-nums; margin-top: 2px; }
    .ncu-map-pin-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 12px 14px;
      border-radius: 16px;
      background: var(--surface-raised, #f2f3f5);
      border: 1px solid var(--warning, #8a5a00);
    }
    @media (max-width: 640px) {
      .ncu-map-stage { height: 300px; }
      .ncu-map-stage.is-compact { height: 220px; }
    }
  `;
  document.head.appendChild(st);
}

/**
 * Mounts a free 3D MapLibre GL map (OpenFreeMap Liberty style, zero API keys).
 */
export function mountBranchLocationMap(host, opts = {}) {
  if (!host) return () => {};
  injectMapLibreStyles();

  const store = opts.store;
  const branches = Array.isArray(opts.branches) ? opts.branches.filter(Boolean) : [];
  const canEdit = Boolean(opts.canEdit);
  const compact = Boolean(opts.compact);
  const students = Array.isArray(store?.customers) ? store.customers : [];
  const coaches = Array.isArray(store?.coaches) ? store.coaches : [];

  let activeId = opts.selectedBranchId && branches.some(b => String(b.id) === String(opts.selectedBranchId))
    ? opts.selectedBranchId
    : (branches[0]?.id || null);
  let is3D = true;
  let isPinning = false;
  let draftLngLat = null;
  let map = null;
  let markers = [];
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

  function clearMarkers() {
    markers.forEach(m => { try { m.remove(); } catch (_) {} });
    markers = [];
    if (draftMarker) {
      try { draftMarker.remove(); } catch (_) {}
      draftMarker = null;
    }
  }

  function syncMarkers() {
    if (!map) return;
    clearMarkers();
    const active = getActiveBranch();

    pinnedBranches().forEach(b => {
      const lngLat = getBranchLngLat(b);
      if (!lngLat) return;
      const isSel = active && String(b.id) === String(active.id);
      const el = document.createElement('div');
      el.className = `ncu-ml-pin ${isSel ? 'is-selected' : ''}`;
      el.innerHTML = `<span class="ncu-ml-pin-tag">${escapeHtml(b.name)}</span><span class="ncu-ml-pin-dot"></span>`;
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (isPinning) return;
        activeId = b.id;
        syncMarkers();
        updateUiChrome();
        map.flyTo({ center: lngLat, zoom: Math.max(map.getZoom(), 16), pitch: is3D ? DEFAULT_PITCH : 0, duration: 600 });
      });
      const mk = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(lngLat).addTo(map);
      markers.push(mk);
    });

    if (isPinning && draftLngLat && active) {
      const el = document.createElement('div');
      el.className = 'ncu-ml-pin is-draft';
      el.innerHTML = `<span class="ncu-ml-pin-tag">Pin: ${escapeHtml(active.name)}</span><span class="ncu-ml-pin-dot"></span>`;
      draftMarker = new maplibregl.Marker({ element: el, anchor: 'bottom', draggable: true })
        .setLngLat(draftLngLat)
        .addTo(map);
      draftMarker.on('dragend', () => {
        const ll = draftMarker.getLngLat();
        draftLngLat = [Number(ll.lng.toFixed(6)), Number(ll.lat.toFixed(6))];
        updateUiChrome();
      });
    }
  }

  function fitAllBranches() {
    if (!map) return;
    const pts = pinnedBranches().map(getBranchLngLat).filter(Boolean);
    if (pts.length >= 2) {
      const bounds = new maplibregl.LngLatBounds();
      pts.forEach(p => bounds.extend(p));
      map.fitBounds(bounds, { padding: 60, maxZoom: 16, pitch: is3D ? DEFAULT_PITCH : 0, bearing: is3D ? DEFAULT_BEARING : 0 });
    } else if (pts.length === 1) {
      map.flyTo({ center: pts[0], zoom: 16, pitch: is3D ? DEFAULT_PITCH : 0, bearing: is3D ? DEFAULT_BEARING : 0, duration: 600 });
    } else {
      map.flyTo({ center: NINTAVUR_LNG_LAT, zoom: 14.5, pitch: is3D ? DEFAULT_PITCH : 0, bearing: is3D ? DEFAULT_BEARING : 0, duration: 600 });
    }
  }

  function updateUiChrome() {
    const active = getActiveBranch();
    const pinnedCount = pinnedBranches().length;
    const lngLat = active ? getBranchLngLat(active) : null;
    const displayLngLat = isPinning && draftLngLat ? draftLngLat : lngLat;

    const badgeEl = host.querySelector('#ncu-map-status-badge');
    if (badgeEl) {
      badgeEl.classList.toggle('is-pinning', isPinning);
      badgeEl.innerHTML = isPinning
        ? `${Icon('map-pin', { size: 14 })}<span>Tap map to pin <strong>${escapeHtml(active?.name || 'Branch')}</strong></span>`
        : `${Icon('map-pin', { size: 14 })}<span>${pinnedCount} of ${branches.length} pinned · Nintavur 3D</span>`;
    }

    host.querySelector('#ncu-map-stage')?.classList.toggle('is-pinning', isPinning);

    const toggle3dBtn = host.querySelector('#ncu-map-3d-btn');
    if (toggle3dBtn) {
      toggle3dBtn.classList.toggle('is-active', is3D);
      toggle3dBtn.textContent = is3D ? '3D' : '2D';
    }

    host.querySelectorAll('.ncu-map-pill[data-br-id]').forEach(p => {
      p.classList.toggle('is-active', active && String(p.dataset.brId) === String(active.id));
    });

    const pinBar = host.querySelector('#ncu-map-pin-bar');
    if (pinBar) {
      if (isPinning && active) {
        pinBar.style.display = 'flex';
        pinBar.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
            <span class="ui-status-dot ui-status-dot--warning"></span>
            <div style="font-size:13px;color:var(--text-primary);min-width:0;">
              <strong>Pinning ${escapeHtml(active.name)}:</strong>
              ${draftLngLat
                ? `<span class="ds-num">${draftLngLat[1].toFixed(5)}° N, ${draftLngLat[0].toFixed(5)}° E</span> (drag pin to adjust)`
                : 'Click on the map or tap Use GPS'}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" id="ncu-map-gps-btn" class="ui-btn ui-btn--secondary" style="min-height:40px;font-size:13px;">
              ${Icon('navigation', { size: 14 })}<span>Use GPS</span>
            </button>
            <button type="button" id="ncu-map-cancel-pin-btn" class="ui-btn ui-btn--secondary" style="min-height:40px;font-size:13px;">
              Cancel
            </button>
            <button type="button" id="ncu-map-save-pin-btn" class="ui-btn ui-btn--primary" style="min-height:40px;font-size:13px;" ${draftLngLat ? '' : 'disabled'}>
              ${Icon('check', { size: 14 })}<span>Save pin</span>
            </button>
          </div>
        `;
        pinBar.querySelector('#ncu-map-gps-btn')?.addEventListener('click', () => {
          if (!navigator.geolocation) return showToast('GPS is not supported on this device.', 'warning');
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              draftLngLat = [Number(pos.coords.longitude.toFixed(6)), Number(pos.coords.latitude.toFixed(6))];
              map?.flyTo({ center: draftLngLat, zoom: 16.5, pitch: is3D ? DEFAULT_PITCH : 0, duration: 550 });
              syncMarkers();
              updateUiChrome();
              showToast('GPS captured! Click Save pin to store.', 'success');
            },
            () => showToast('Could not read GPS. Click directly on the map instead.', 'warning'),
            { enableHighAccuracy: true, timeout: 8000 }
          );
        });
        pinBar.querySelector('#ncu-map-cancel-pin-btn')?.addEventListener('click', () => {
          isPinning = false;
          draftLngLat = null;
          syncMarkers();
          updateUiChrome();
        });
        pinBar.querySelector('#ncu-map-save-pin-btn')?.addEventListener('click', () => {
          if (!active || !draftLngLat) return;
          active.locationLng = draftLngLat[0];
          active.locationLat = draftLngLat[1];
          active.locationUpdatedAt = new Date().toISOString();
          if (typeof store?.save === 'function') store.save();
          isPinning = false;
          draftLngLat = null;
          showToast(`Saved location for ${active.name} (${active.locationLat.toFixed(4)}, ${active.locationLng.toFixed(4)})`, 'success');
          syncMarkers();
          updateUiChrome();
          if (typeof opts.onSaved === 'function') opts.onSaved(active);
        });
      } else {
        pinBar.style.display = 'none';
        pinBar.innerHTML = '';
      }
    }

    const bottomEl = host.querySelector('#ncu-map-bottom');
    if (bottomEl && active) {
      const stuCnt = countBranchStudents(active);
      const coaCnt = countBranchCoaches(active);
      const mapsUrl = displayLngLat
        ? `https://www.google.com/maps/search/?api=1&query=${displayLngLat[1]},${displayLngLat[0]}`
        : `https://www.google.com/maps/search/?api=1&query=${NINTAVUR_LNG_LAT[1]},${NINTAVUR_LNG_LAT[0]}`;

      bottomEl.innerHTML = `
        <div class="ncu-map-bottom-card">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
            <span class="ui-list-icon">${Icon('map-pin', { size: 16 })}</span>
            <div style="min-width:0;">
              <div style="font-size:15px;font-weight:600;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(active.name)}</div>
              <div class="ui-caption ds-num" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${lngLat
                  ? `${lngLat[1].toFixed(5)}° N, ${lngLat[0].toFixed(5)}° E · ${escapeHtml(active.address || active.city || 'Nintavur, Sri Lanka')}`
                  : `Location not set · ${escapeHtml(active.address || 'Nintavur, Sri Lanka')}`}
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--secondary" style="min-height:40px;font-size:13px;text-decoration:none;">
              ${Icon('navigation', { size: 14 })}<span>Directions</span>
            </a>
            ${canEdit ? `
              <button type="button" id="ncu-map-start-pin-btn" class="ui-btn ui-btn--primary" style="min-height:40px;font-size:13px;">
                ${Icon('map-pin', { size: 14 })}<span>${lngLat ? 'Move pin' : 'Pin location'}</span>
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
              <div class="ncu-map-stat-lbl">Location</div>
              <div class="ncu-map-stat-val" style="color:${lngLat ? '#4ade94' : '#f5be4f'};">${lngLat ? 'Pinned' : 'Not set'}</div>
            </div>
          </div>
        ` : ''}
      `;

      bottomEl.querySelector('#ncu-map-start-pin-btn')?.addEventListener('click', () => {
        isPinning = true;
        draftLngLat = lngLat ? [...lngLat] : null;
        map?.flyTo({
          center: lngLat || NINTAVUR_LNG_LAT,
          zoom: lngLat ? 16.5 : 15,
          pitch: is3D ? DEFAULT_PITCH : 0,
          duration: 500
        });
        syncMarkers();
        updateUiChrome();
      });
    }
  }

  host.innerHTML = `
    <section class="ncu-map-card" aria-label="Nintavur 3D Branch Map">
      <div class="ncu-map-head">
        <div>
          <h3 class="ncu-map-title">${compact ? 'Branch location' : 'Nintavur 3D branch map'}</h3>
          <div class="ui-caption">OpenFreeMap Liberty 3D · Nintavur, Sri Lanka${canEdit ? ' · Click a branch to pin or view' : ''}</div>
        </div>
        ${!compact && branches.length > 1 ? `
          <button type="button" id="ncu-map-fit-all-btn" class="ui-btn ui-btn--secondary" style="min-height:40px;font-size:13px;">
            ${Icon('maximize-2', { size: 14 })}<span>Fit all</span>
          </button>
        ` : ''}
      </div>

      ${!compact && branches.length > 0 ? `
        <div class="ncu-map-pills" role="tablist" aria-label="Select branch on map">
          ${branches.map(b => {
            const pinned = hasValidCoords(b);
            const isSel = String(b.id) === String(activeId);
            return `
              <button type="button" class="ncu-map-pill ${isSel ? 'is-active' : ''}" data-br-id="${escapeHtml(b.id)}" title="${pinned ? 'Pinned location' : 'Location not set'}">
                <span class="ui-status-dot ${pinned ? 'ui-status-dot--success' : 'ui-status-dot--warning'}"></span>
                <span>${escapeHtml(b.name)}${pinned ? '' : ' · Location not set'}</span>
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}

      <div id="ncu-map-pin-bar" class="ncu-map-pin-bar" style="display:none;"></div>

      <div id="ncu-map-stage" class="ncu-map-stage ${compact ? 'is-compact' : ''}">
        <div id="ncu-map-loader" class="ncu-map-loader">
          <div class="ui-skeleton" style="width:180px;height:14px;border-radius:999px;"></div>
          <div class="ui-caption">Loading free 3D map of Nintavur...</div>
        </div>
        <div id="ncu-map-error" class="ncu-map-error" style="display:none;">
          <div style="font-size:15px;font-weight:600;">Could not load 3D map</div>
          <div class="ui-caption" id="ncu-map-error-msg">Check your network connection or WebGL support.</div>
          <button type="button" id="ncu-map-retry-btn" class="ui-btn ui-btn--primary" style="min-height:40px;">Retry</button>
        </div>
        <div id="ncu-map-status-badge" class="ncu-map-float-tl"></div>
        <div class="ncu-map-float-tr">
          <button type="button" id="ncu-map-3d-btn" class="ncu-map-fab is-active" title="Toggle 2D / 3D View" aria-label="Toggle 2D or 3D view">3D</button>
          <button type="button" id="ncu-map-reset-btn" class="ncu-map-fab" title="Reset 3D View" aria-label="Reset map view">
            ${Icon('crosshair', { size: 16 })}
          </button>
        </div>
        <div id="ncu-map-canvas" class="ncu-map-canvas"></div>
      </div>

      <div id="ncu-map-bottom"></div>
    </section>
  `;

  const mapEl = host.querySelector('#ncu-map-canvas');
  const loaderEl = host.querySelector('#ncu-map-loader');
  const errorEl = host.querySelector('#ncu-map-error');
  const errorMsgEl = host.querySelector('#ncu-map-error-msg');

  const makeFallbackRasterStyle = () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const tileUrl = isDark
      ? 'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png'
      : 'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';
    return {
      version: 8,
      sources: {
        'osm-raster': {
          type: 'raster',
          tiles: [tileUrl],
          tileSize: 256,
          attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
        }
      },
      layers: [{ id: 'osm-raster-layer', type: 'raster', source: 'osm-raster' }]
    };
  };

  const initMap = async () => {
    if (errorEl) errorEl.style.display = 'none';
    if (loaderEl) loaderEl.style.display = 'flex';
    let styleToUse = LIBERTY_STYLE_URL;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(LIBERTY_STYLE_URL, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        styleToUse = await res.json();
      } else {
        styleToUse = makeFallbackRasterStyle();
      }
    } catch (_) {
      styleToUse = makeFallbackRasterStyle();
    }

    if (!mapEl.isConnected) return;

    try {
      const activeInit = getActiveBranch();
      const initCenter = getBranchLngLat(activeInit) || NINTAVUR_LNG_LAT;

      map = new maplibregl.Map({
        container: mapEl,
        style: styleToUse,
        center: initCenter,
        zoom: getBranchLngLat(activeInit) ? 16 : 14.5,
        pitch: DEFAULT_PITCH,
        bearing: DEFAULT_BEARING,
        attributionControl: true,
        antialias: true
      });

      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');

      const revealMap = () => {
        if (loaderEl) loaderEl.style.display = 'none';
        try { map?.resize(); } catch (_) {}
      };

      map.once('styledata', () => {
        revealMap();
        syncMarkers();
      });

      map.once('load', () => {
        revealMap();
        syncMarkers();
        if (pinnedBranches().length >= 2) fitAllBranches();
      });

      // Never leave loader stuck even on slow mobile networks
      setTimeout(revealMap, 2500);

      // Log non-fatal tile/sprite warnings without hiding the interactive 3D map
      map.on('error', (e) => {
        console.warn('[BranchLocationMap] Non-fatal MapLibre notice:', e?.error?.message || e);
      });

      map.on('click', (e) => {
        if (!isPinning) return;
        draftLngLat = [Number(e.lngLat.lng.toFixed(6)), Number(e.lngLat.lat.toFixed(6))];
        syncMarkers();
        updateUiChrome();
      });
    } catch (err) {
      if (loaderEl) loaderEl.style.display = 'none';
      if (errorEl) errorEl.style.display = 'flex';
      if (errorMsgEl) errorMsgEl.textContent = err?.message || 'WebGL is required for 3D maps.';
    }
  };

  initMap();

  host.querySelector('#ncu-map-retry-btn')?.addEventListener('click', () => {
    try { map?.remove(); } catch (_) {}
    map = null;
    initMap();
  });

  host.querySelectorAll('.ncu-map-pill[data-br-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeId = btn.dataset.brId;
      isPinning = false;
      draftLngLat = null;
      const br = getActiveBranch();
      const c = getBranchLngLat(br);
      map?.flyTo({
        center: c || NINTAVUR_LNG_LAT,
        zoom: c ? 16.5 : 14.5,
        pitch: is3D ? DEFAULT_PITCH : 0,
        bearing: is3D ? DEFAULT_BEARING : 0,
        duration: 550
      });
      syncMarkers();
      updateUiChrome();
    });
  });

  host.querySelector('#ncu-map-3d-btn')?.addEventListener('click', () => {
    is3D = !is3D;
    map?.easeTo({ pitch: is3D ? DEFAULT_PITCH : 0, bearing: is3D ? DEFAULT_BEARING : 0, duration: 400 });
    updateUiChrome();
  });

  host.querySelector('#ncu-map-reset-btn')?.addEventListener('click', () => {
    is3D = true;
    fitAllBranches();
    updateUiChrome();
  });

  host.querySelector('#ncu-map-fit-all-btn')?.addEventListener('click', fitAllBranches);

  updateUiChrome();

  return () => {
    clearMarkers();
    try { map?.remove(); } catch (_) {}
    map = null;
  };
}
