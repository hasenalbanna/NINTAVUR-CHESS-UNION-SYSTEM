// ==========================================================================
// NINTAVUR CHESS UNION — 3D VERSAILLES ROYAL CHESS PALACE ENTRY
// ==========================================================================
import { loadCampusData, dataSignature, REFRESH_MS } from './services/campusApi.js';
import { CampusScene } from './scene/CampusScene.js';
import { createCampusUI } from './components/CampusUI.js';
import { isWebGLAvailable } from './utils/three-helpers.js';

export function mountCampus3D(root, store, onNavigate, options = {}) {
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
    data = { loaded: false, privacyMode: false, students: [], palaceStudents: [], branches: [], officials: [], towerFloors: [], walls: [], kpis: {}, company: 'NINTAVUR CHESS UNION' };
  }

  const ui = createCampusUI(root, {
    autoMobileLandscape: Boolean(options?.autoMobileLandscape),
    onView: (v) => {
      if (scene) scene.setViewPreset(v);
    },
    onTimeOfDay: (mode) => {
      if (scene) scene.setTimeOfDay(mode);
    },
    onZoom: (factor) => {
      if (scene) scene.zoomBy(factor);
    },
    onSelectWall: (wallId) => {
      if (scene) scene.flyToWall(wallId);
    },
    onStepWall: (delta) => {
      if (!scene) return;
      scene.stepWall(delta);
      const activeNode = scene.wallNodes[scene.activeWallIndex];
      if (activeNode) ui.setActiveWall(activeNode.wallId);
    },
    onToggleHorseRide: () => {
      if (scene) scene.toggleHorseRide();
    },
    onToggleHorseFly: () => {
      if (scene) scene.toggleHorseFly();
    },
    onStopHorseRide: () => {
      if (scene) scene.stopHorseRide();
    },
    onHorseJoystick: (jx, jy) => {
      if (scene) scene.setHorseJoystick(jx, jy);
    },
    onCssLandscape: (enabled) => {
      if (scene) scene.setCssLandscape(enabled);
    },
    onHorseSteer: (dir, pressed) => {
      if (scene) scene.setHorseSteer(dir, pressed);
    },
    onSearchStudent: (studentId) => {
      if (scene) scene.flyToStudent(studentId);
    },
    onSearchBranch: (branchId) => {
      if (scene) scene.flyToBranch(branchId);
    },
    onFocusOfficial: (officialId) => {
      if (scene) scene.flyToOfficial(officialId);
    },
    onCreateStudentOnWall: ({ wall, branchName, name, contact, percentage }) => {
      if (data?.privacyMode || !store || typeof store.saveStudent !== 'function') return;
      let targetBranchId = wall?.branchId || '';
      let targetBranchName = branchName || wall?.branchName || 'Nintavur Main Branch';
      store.saveStudent({
        name,
        phone: contact,
        parentPhone: contact,
        whatsappPhone: contact,
        attendancePct: percentage,
        branchId: targetBranchId,
        branchName: targetBranchName
      });
      refresh(true);
      if (scene && targetBranchId) {
        ui.setActiveWall(targetBranchId);
        ui.setViewTabActive('rooms');
        setTimeout(() => scene.flyToWall(targetBranchId), 40);
      }
    },
    onUpdateStudentOnWall: (studentId, { name, contact, percentage }) => {
      if (data?.privacyMode || !store) return;
      const existing = (store.customers || []).find((c) => String(c?.id) === String(studentId));
      if (existing && typeof store.saveStudent === 'function') {
        store.saveStudent({
          ...existing,
          name,
          phone: contact,
          parentPhone: contact,
          whatsappPhone: contact,
          attendancePct: percentage
        });
      } else if (typeof store.updateCustomer === 'function') {
        store.updateCustomer(studentId, {
          name,
          phone: contact,
          parentPhone: contact,
          whatsappPhone: contact,
          attendancePct: percentage
        });
      }
      refresh(true);
    },
    onSaveTowerOfficial: ({ id, name, post, towerFloor, phone, branchId }) => {
      if (data?.privacyMode || !store || typeof store.saveCoach !== 'function') return null;
      const saved = store.saveCoach({
        id: id || undefined,
        name,
        post,
        towerFloor: Number(towerFloor) || 2,
        phone,
        branchId
      });
      refresh(true);
      if (scene && saved?.id) {
        ui.setViewTabActive('council');
        setTimeout(() => scene.flyToOfficial(saved.id), 40);
      }
      return saved;
    },
    onOpenCoachProfile: (official) => {
      if (data?.privacyMode) return;
      if (typeof onNavigate === 'function') {
        onNavigate('branches_coaches', official?.id ? { subTab: 'coaches', coachId: official.id, editCoach: true } : { subTab: 'coaches' });
      }
    },
    onOpenBranchPage: (branch) => {
      if (data?.privacyMode) return;
      if (typeof onNavigate === 'function') {
        onNavigate('branches_coaches', branch?.id && branch.id !== '__starter_branch_1__' ? { branchId: branch.id } : {});
      }
    },
    onOpenStudentPage: (student) => {
      if (data?.privacyMode) return;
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
    onHorseRideChange: (riding, autoTour, flying) => ui.setHorseRideState(riding, autoTour, flying),
    onHorseTourStop: (stopName) => ui.setHorseTourStop(stopName),
    onClick: (info) => {
      if (!info) return;
      if (info.type === 'palace_horse') {
        scene.startHorseRide();
      } else if (info.type === 'student' && info.student) {
        ui.setViewTabActive('rooms');
        scene.flyToStudent(info.student.id);
        ui.openStudentDrawer(info.student, { isSelf: Boolean(info.isSelf) });
      } else if (info.type === 'branch_room' && info.branch) {
        ui.setViewTabActive('rooms');
        scene.flyToBranch(info.branch.id);
        ui.setActiveWall(info.branch.id);
        const w = (data?.walls || []).find((x) => x.branchId === info.branch.id) || {
          wallId: info.branch.id,
          branchId: info.branch.id,
          branchName: info.branch.name,
          wallTitle: info.branch.name,
          students: info.branch.students || []
        };
        ui.openWallDrawer(w);
      } else if (info.type === 'tower_occupant' && info.occupant) {
        ui.setViewTabActive('council');
        scene.flyToOfficial(info.occupant.id);
        ui.openAssignTowerPostDrawer({ existingOfficial: info.occupant });
      } else if (info.type === 'tower_root') {
        ui.setViewTabActive('council');
        scene.focusTower();
        ui.openTowerDirectoryDrawer();
      }
    }
  });

  scene.setData(data);
  ui.hideLoader();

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

  timer = setInterval(() => refresh(false), REFRESH_MS);

  function teardown() {
    dead = true;
    clearInterval(timer);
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
