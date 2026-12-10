// ==========================================================================
// NINTAVUR CHESS UNION — 3D GRASS CAMPUS, LEFT WALLS & GLASS TOWER ENTRY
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
    data = { loaded: false, students: [], branches: [], officials: [], towerFloors: [], walls: [], kpis: {}, company: 'NINTAVUR CHESS UNION' };
  }

  const ui = createCampusUI(root, {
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
    onSearchStudent: (studentId) => {
      if (scene) scene.flyToStudent(studentId);
    },
    onSearchBranch: (branchId) => {
      if (scene) scene.flyToBranch(branchId);
    },
    onFocusOfficial: (officialId) => {
      if (scene) scene.flyToOfficial(officialId);
    },
    onCreateBranchWall: ({ name, themeColor }) => {
      if (!store || typeof store.saveBranch !== 'function') return null;
      const saved = store.saveBranch({
        name,
        themeColor,
        capacity: 20
      });
      refresh(true);
      if (scene && saved?.id) {
        ui.setViewTabActive('walls');
        setTimeout(() => scene.flyToWall(saved.id), 40);
      }
      return saved;
    },
    onCreateStudentOnWall: ({ wall, branchName, name, contact, percentage }) => {
      if (!store || typeof store.saveStudent !== 'function') return;
      let targetBranchId = wall?.branchId || '';
      let targetBranchName = branchName || wall?.branchName || 'Nintavur Main Branch';

      if (wall?.isVirtualStarter || !targetBranchId || targetBranchId === '__starter_branch_1__') {
        if (typeof store.saveBranch === 'function') {
          const createdBranch = store.saveBranch({
            name: targetBranchName,
            themeColor: wall?.themeColor || '#38bdf8',
            capacity: 20
          });
          if (createdBranch) {
            targetBranchId = createdBranch.id;
            targetBranchName = createdBranch.name;
          }
        }
      }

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
        ui.setViewTabActive('walls');
        setTimeout(() => scene.flyToWall(targetBranchId), 40);
      }
    },
    onUpdateStudentOnWall: (studentId, { name, contact, percentage }) => {
      if (!store) return;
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
      if (!store || typeof store.saveCoach !== 'function') return null;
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
        ui.setViewTabActive('tower');
        setTimeout(() => scene.flyToOfficial(saved.id), 40);
      }
      return saved;
    },
    onOpenCoachProfile: (official) => {
      if (typeof onNavigate === 'function') {
        onNavigate('branches_coaches', official?.id ? { subTab: 'coaches', coachId: official.id, editCoach: true } : { subTab: 'coaches' });
      }
    },
    onOpenBranchPage: (branch) => {
      if (typeof onNavigate === 'function') {
        onNavigate('branches_coaches', branch?.id && branch.id !== '__starter_branch_1__' ? { branchId: branch.id } : {});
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
    onClick: (info) => {
      if (!info) return;
      if (info.type === 'student' && info.student) {
        ui.setViewTabActive('walls');
        scene.flyToStudent(info.student.id);
        if (info.wall) ui.setActiveWall(info.wall.wallId);
        ui.openStudentDrawer(info.student);
      } else if (info.type === 'empty_slot' && info.wall) {
        ui.setViewTabActive('walls');
        scene.flyToWall(info.wall.wallId);
        ui.setActiveWall(info.wall.wallId);
        ui.openAddStudentDrawer(info.wall, info.slotNumber);
      } else if (info.type === 'wall' && info.wall) {
        ui.setViewTabActive('walls');
        scene.flyToWall(info.wall.wallId);
        ui.setActiveWall(info.wall.wallId);
        ui.openWallDrawer(info.wall);
      } else if (info.type === 'tower_occupant' && info.occupant) {
        ui.setViewTabActive('tower');
        scene.flyToOfficial(info.occupant.id);
        ui.openAssignTowerPostDrawer({ existingOfficial: info.occupant });
      } else if (info.type === 'tower_vacant_room' && info.floorData) {
        ui.setViewTabActive('tower');
        scene.focusTower(info.floorData.floor);
        ui.openAssignTowerPostDrawer({
          defaultFloor: info.floorData.floor,
          defaultPost: info.room?.suggestedPost || 'FIDE Coach'
        });
      } else if (info.type === 'tower_floor' && info.floorData) {
        ui.setViewTabActive('tower');
        scene.focusTower(info.floorData.floor);
        ui.openTowerDirectoryDrawer(info.floorData.floor);
      } else if (info.type === 'tower_root') {
        ui.setViewTabActive('tower');
        scene.focusTower();
        ui.openTowerDirectoryDrawer();
      }
    }
  });

  scene.setData(data);
  setTimeout(() => !dead && ui.hideLoader(), 160);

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
