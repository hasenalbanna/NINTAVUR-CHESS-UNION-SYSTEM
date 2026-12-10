// ==========================================================================
// NINTAVUR CHESS UNION — 3D ACADEMY CAMPUS ENTRY POINT
// ==========================================================================
import { loadCampusData, dataSignature, REFRESH_MS } from './services/campusApi.js';
import { CampusScene } from './scene/CampusScene.js';
import { createCampusUI } from './components/CampusUI.js';
import { isWebGLAvailable } from './utils/three-helpers.js';

export function mountCampus3D(root, store, onNavigate) {
  if (!root) return () => {};

  let sig = '';
  let scene = null;
  let timer = null;
  let dead = false;
  let data = null;

  try {
    data = loadCampusData(store);
    sig = dataSignature(store);
  } catch (err) {
    console.warn('[Campus3D] initial data load error:', err);
    data = { loaded: false, students: [], branches: [], coaches: [], tournaments: [], kpis: {}, company: 'NINTAVUR CHESS UNION' };
  }

  const ui = createCampusUI(root, {
    onView: (v) => {
      if (!scene) return;
      scene.setViewPreset(v);
    },
    onTimeOfDay: (mode) => {
      if (scene) scene.setTimeOfDay(mode);
    },
    onZoom: (factor) => {
      if (scene) scene.zoomBy(factor);
    },
    onToggleQuality: () => {
      if (scene) scene.setLowQuality(!scene._lowQuality);
    },
    onSearchStudent: (studentId) => {
      if (scene) scene.flyToStudent(studentId);
    },
    onSearchBranch: (branchId) => {
      if (scene) scene.flyToBranch(branchId);
    },
    onEnterBranchPortal: (branch) => {
      if (scene && branch) scene.enterBranchPortal(branch.id);
    },
    onOpenBranchPage: (branch) => {
      if (typeof onNavigate === 'function' && branch) {
        onNavigate('branches_coaches', { branchId: branch.id, subTab: 'attendance' });
      }
    },
    onOpenStudentPage: (student) => {
      if (typeof onNavigate === 'function' && student) {
        onNavigate('customers', { studentId: student.id });
      }
    }
  });

  ui.update(data);

  if (!isWebGLAvailable()) {
    ui.showWebGLFallback();
    return () => ui.destroy();
  }

  const host = root.querySelector('#c3-host');
  scene = new CampusScene(host, {
    onHover: (info, x, y) => ui.hover(info, x, y),
    onLabels: (anchors, camPos) => ui.updateLabels(anchors, camPos),
    onClick: (info) => {
      if (!info) return;
      if (info.type === 'student' && info.student) {
        scene.flyToStudent(info.student.id);
        ui.openStudentDrawer(info.student);
      } else if (info.type === 'portal' && info.branch) {
        scene.enterBranchPortal(info.branch.id);
        ui.openBranchDrawer(info.branch);
      } else if (info.type === 'branch' && info.branch) {
        scene.flyToBranch(info.branch.id);
        ui.openBranchDrawer(info.branch);
      }
    }
  });

  scene.setData(data);
  setTimeout(() => !dead && ui.hideLoader(), 280);

  // Expose lightweight debug hook for automated visual verification
  if (typeof window !== 'undefined') {
    window.__campus3d = { scene, ui };
  }

  function refresh(force) {
    if (dead) return;
    try {
      const s = dataSignature(store);
      if (!force && s === sig) return;
      sig = s;
      data = loadCampusData(store);
      ui.update(data);
      scene.setData(data);
    } catch (err) {
      console.warn('[Campus3D] refresh failed:', err);
    }
  }

  const unsubStore = (store && typeof store.subscribe === 'function')
    ? store.subscribe(() => refresh(false))
    : null;

  const t1 = setTimeout(() => refresh(true), 350);
  timer = setInterval(() => refresh(false), REFRESH_MS);

  function teardown() {
    dead = true;
    clearInterval(timer);
    clearTimeout(t1);
    if (unsubStore) unsubStore();
    if (typeof window !== 'undefined' && window.__campus3d?.scene === scene) {
      delete window.__campus3d;
    }
    try { scene.dispose(); } catch (_) {}
    ui.destroy();
  }
  teardown.update = (newStore) => {
    if (newStore) store = newStore;
    refresh(true);
  };
  return teardown;
}
