// ==========================================================================
// HEADQUARTERS BUILDING — cutaway 3D module for the Nintavur Chess Union campus
//
// Put this file in:  SYSTEM/src/campus3d/scene/HeadquartersBuilding.js
//
// Matches the existing project: vanilla ES modules, Three.js ^0.187, no shadows,
// no post-processing, demand-driven render loop.
//
// PERFORMANCE DESIGN (the whole building is ~14 draw calls):
//  - ONE InstancedMesh holds every wall, table, step, hedge, planter, pillar...
//    (per-instance colour, so different colours still cost 1 draw call)
//  - ONE InstancedMesh for all glass, ONE for all glowing parts (screens, LED)
//  - ONE InstancedMesh for all ~120 chairs (merged chair geometry)
//  - Palms = 2 InstancedMeshes (trunks + crowns)
//  - No shadows, no per-frame updates, no textures except one tiny 256x96 canvas
//  - Nothing here is added to `pickables`, so raycasting/hover cost stays zero
// ==========================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Where the building sits on the campus (right of the glass tower, which ends ~x=39).
export const HQ_X = 108;
export const HQ_Z = 0;
// Aerial camera view, similar to your reference picture. Use with scene.fly(pos, target).
export const HQ_VIEW = { pos: [HQ_X, 58, 54], target: [HQ_X, 0, -2] };

// ---- Dimensions (local units, building centre = origin, entrance faces +z) ----
const W = 60;
const D = 38;
const HW = W / 2;
const HD = D / 2;
const FLOOR = 0.4;      // top of the base plinth
const FY = 0.44;        // top of the interior floor (things stand on this)
const WALL_H = 3.6;
const WALL_T = 0.28;

// ---- Colours: tweak here if the building looks too bright/dark under the day/night light ----
const COL = {
  stone: 0xd6dbe2,
  floor: 0xe6e8ec,
  wall: 0xf1f3f6,
  cap: 0x161a21,
  wood: 0x9c6b3c,
  woodDark: 0x5a3b22,
  dark: 0x1a1d25,
  pave: 0x9aa0a8,
  lawn: 0x4a9a4e,
  hedge: 0x2c6b33,
  planter: 0xf0f2f4,
  chair: 0x15171c,
  trunk: 0x6a4a2b,
  palm: 0x2f8a3c,
  glowWarm: 0xfff0c4,
  screen: 0x2f7cf6,
  glass: 0x9fd6ff
};

// ---------- helpers ----------

/** Splits the run [a,b] into solid segments, leaving out the door gaps. */
function segments(a, b, gaps) {
  const out = [];
  let cur = a;
  [...gaps]
    .sort((g1, g2) => g1[0] - g2[0])
    .forEach(([g0, g1]) => {
      if (g0 > cur) out.push([cur, g0]);
      cur = Math.max(cur, g1);
    });
  if (cur < b) out.push([cur, b]);
  return out;
}

/** Builds one InstancedMesh from a list of {x,y,z,ry,sx,sy,sz,color}. */
function makeInstanced(geo, mat, list) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  mesh.count = list.length;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  list.forEach((it, i) => {
    q.setFromEuler(e.set(0, it.ry || 0, 0));
    p.set(it.x, it.y, it.z);
    s.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    if (it.color !== undefined) mesh.setColorAt(i, c.set(it.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

/** Small gradient "display" texture (one 256x96 canvas, created once). */
function makeScreenTexture(maxAnisotropy) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 96);
  grad.addColorStop(0, '#0b2a7a');
  grad.addColorStop(0.5, '#1d6fe8');
  grad.addColorStop(1, '#59b4ff');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = 'rgba(255,255,255,0.65)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 70);
  g.bezierCurveTo(70, 10, 140, 110, 256, 30);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAnisotropy;
  return t;
}

// ---------- main builder ----------

export function createHeadquartersBuilding({ maxAnisotropy = 4 } = {}) {
  const group = new THREE.Group();
  group.name = 'HeadquartersBuilding';
  group.position.set(HQ_X, 0, HQ_Z);

  const solid = []; // walls, tables, steps, hedges ... (1 draw call)
  const glow = [];  // screens + LED strips             (1 draw call)
  const glass = []; // windows + doors                 (1 draw call)
  const chairs = [];
  const palms = [];

  // y = BOTTOM of the box, (x,z) = centre
  const box = (list, x, y, z, w, h, d, color) =>
    list.push({ x, y: y + h / 2, z, sx: w, sy: h, sz: d, color });

  // Wall running along X at depth z, from xa to xb (with optional door gaps)
  const wallX = (z, xa, xb, gaps = [], h = WALL_H) => {
    segments(xa, xb, gaps).forEach(([a, b]) => {
      box(solid, (a + b) / 2, FLOOR, z, b - a, h, WALL_T, COL.wall);
      box(solid, (a + b) / 2, FLOOR + h, z, b - a, 0.07, WALL_T + 0.08, COL.cap);
    });
  };
  // Wall running along Z at position x, from za to zb
  const wallZ = (x, za, zb, gaps = [], h = WALL_H) => {
    segments(za, zb, gaps).forEach(([a, b]) => {
      box(solid, x, FLOOR, (a + b) / 2, WALL_T, h, b - a, COL.wall);
      box(solid, x, FLOOR + h, (a + b) / 2, WALL_T + 0.08, 0.07, b - a, COL.cap);
    });
  };

  // ===== 1. Base, floor, forecourt, steps =====
  box(solid, 0, 0, 0, W + 3, FLOOR, D + 3, COL.stone);
  box(solid, 0, FLOOR, 0, W - 0.4, FY - FLOOR, D - 0.4, COL.floor);
  // entrance steps (3 treads) + paved forecourt
  box(solid, 0, 0, 21.05, 14, 0.27, 1.1, COL.stone);
  box(solid, 0, 0, 22.15, 14, 0.14, 1.1, COL.stone);
  box(solid, 0, 0, 23.25, 14, 0.06, 1.1, COL.stone);
  box(solid, 0, 0, 28.5, 22, 0.06, 10.2, COL.pave);

  // ===== 2. Outer walls (cutaway height, no roof) =====
  wallX(-HD, -HW, HW);                 // back
  wallZ(-HW, -HD, HD);                 // left
  wallZ(HW, -HD, HD);                  // right
  wallX(HD, -HW, HW, [[-6, 6]], 1.0);  // front: low wall with entrance gap
  // front glazing above the low wall
  [[-HW, -6], [6, HW]].forEach(([a, b]) => {
    box(glass, (a + b) / 2, FLOOR + 1.0, HD, b - a, WALL_H - 1.0, 0.06, COL.glass);
  });
  for (let x = -27.5; x <= 27.5; x += 5) {
    if (Math.abs(x) < 6.5) continue;
    box(solid, x, FLOOR + 1.0, HD, 0.25, WALL_H - 1.0, 0.3, COL.wall);
  }
  box(solid, 0, FLOOR + WALL_H, HD, W, 0.12, 0.4, COL.cap); // front top beam
  box(glass, 0, FLOOR, HD, 12, 3.0, 0.05, COL.glass);       // entrance glass doors
  box(solid, 0, FLOOR + 3.0, HD, 12.4, 0.6, 0.35, COL.wall); // lintel

  // ===== 3. Side wings: 4 meeting rooms each side =====
  const roomZ = [-15.25, -7.75, -0.25, 7.25];
  const doorGaps = roomZ.map((z) => [z - 1.1, z + 1.1]);
  [-1, 1].forEach((s) => {
    const x0 = Math.min(s * 14.5, s * HW);
    const x1 = Math.max(s * 14.5, s * HW);
    wallZ(s * 14.5, -HD, 11, doorGaps);          // corridor wall with doors
    [-11.5, -4, 3.5, 11].forEach((z) => wallX(z, x0, x1)); // room dividers
    const cx = s * 22.25;
    roomZ.forEach((rz) => {
      // table
      box(solid, cx, FY, rz, 6, 0.72, 0.7, COL.woodDark);
      box(solid, cx, FY + 0.72, rz, 8.4, 0.1, 2.2, COL.wood);
      // 12 chairs (6 per side)
      for (let i = 0; i < 6; i++) {
        const x = cx + (i - 2.5) * 1.35;
        chairs.push({ x, y: FY, z: rz + 1.75, ry: Math.PI });
        chairs.push({ x, y: FY, z: rz - 1.75, ry: 0 });
      }
      // wall display
      box(glow, s * (HW - 0.22), FY + 1.0, rz, 0.06, 1.5, 3.2, COL.screen);
    });
  });

  // ===== 4. Lobby: reception desk + planters =====
  box(solid, 0, FY, 14.5, 8, 1.1, 1.3, COL.wood);
  box(solid, 0, FY + 1.1, 14.5, 8.2, 0.08, 1.5, COL.dark);
  box(glow, 0, FY + 0.05, 15.2, 7.6, 0.07, 0.06, COL.glowWarm);
  [[-11, 15.5], [11, 15.5], [-5, 9.6], [5, 9.6], [-26.5, 15], [26.5, 15]].forEach(([px, pz]) => {
    box(solid, px, FY, pz, 1.1, 0.7, 1.1, COL.planter);
    box(solid, px, FY + 0.7, pz, 0.9, 1.0, 0.9, COL.hedge);
  });

  // ===== 5. Entrance canopy + columns =====
  const canopyY = FLOOR + 4.6;
  box(solid, 0, canopyY, 24, 17, 0.7, 9.5, COL.wall);
  box(solid, 0, canopyY + 0.7, 24, 17.2, 0.08, 9.7, COL.cap);
  box(glow, 0, canopyY - 0.05, 28.7, 16.6, 0.06, 0.08, COL.glowWarm);
  [[-7, 19.8], [7, 19.8], [-7, 27.7], [7, 27.7]].forEach(([x, z]) => {
    const base = z > 25 ? 0.06 : FLOOR;
    box(solid, x, base, z, 1.0, canopyY - base, 1.0, COL.wall);
  });

  // ===== 6. Landscaping (all instanced) =====
  [-1, 1].forEach((s) => {
    const cx = s * 19;
    box(solid, cx, 0, 26, 21.6, 0.2, 9.8, COL.stone);          // curb
    box(solid, cx, 0.2, 26, 21, 0.06, 9.2, COL.lawn);          // lawn bed
    box(solid, cx, 0.26, 22.4, 20, 0.9, 1.3, COL.hedge);       // inner hedge row
    box(solid, cx, 0.26, 29.6, 20, 0.9, 1.3, COL.hedge);       // outer hedge row
    [13, 19, 25].forEach((px) => palms.push([s * px, 26, 0.26]));
    box(solid, s * (HW + 2.2), 0, 0, 1.3, 1.0, D, COL.hedge);  // side hedge
    for (let z = -17; z <= 17; z += 6.8) palms.push([s * (HW + 4.8), z, 0]);
  });
  [-24, -8, 8, 24].forEach((x) => palms.push([x, -HD - 2.5, 0]));

  // ===== 7. Turn batches into instanced meshes =====
  const solidMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0.04 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.05, metalness: 0.1,
    transparent: true, opacity: 0.22, depthWrite: false
  });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  group.add(makeInstanced(unitBox, solidMat, solid));
  group.add(makeInstanced(unitBox, glowMat, glow));
  const glassMesh = makeInstanced(unitBox, glassMat, glass);
  glassMesh.renderOrder = 2; // draw after opaque things so it blends correctly
  group.add(glassMesh);

  // chairs: one merged geometry, one draw call for ~120 chairs
  const chairGeo = mergeGeometries([
    new THREE.BoxGeometry(0.62, 0.08, 0.62).translate(0, 0.46, 0),
    new THREE.BoxGeometry(0.62, 0.75, 0.08).translate(0, 0.88, -0.3),
    new THREE.BoxGeometry(0.1, 0.42, 0.1).translate(0, 0.21, 0)
  ]);

  // ===== 8. Central round chamber =====
  const RZ = -3;   // rotunda centre z
  const R = 10.5;  // rotunda radius

  // chairs around the round table, all facing the centre
  const nCh = 26;
  for (let i = 0; i < nCh; i++) {
    const th = (i / nCh) * Math.PI * 2;
    const dx = -Math.cos(th);
    const dz = -Math.sin(th);
    chairs.push({ x: Math.cos(th) * 7.2, y: FY, z: RZ + Math.sin(th) * 7.2, ry: Math.atan2(dx, dz) });
  }
  group.add(makeInstanced(chairGeo, new THREE.MeshStandardMaterial({ color: COL.chair, roughness: 0.6 }), chairs));

  // ring wall: solid back half + glass front half
  const ringSolid = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, WALL_H, 64, 1, true, Math.PI / 2, Math.PI),
    new THREE.MeshStandardMaterial({ color: COL.wall, roughness: 0.7, side: THREE.DoubleSide })
  );
  ringSolid.position.set(0, FLOOR + WALL_H / 2, RZ);
  const ringGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, WALL_H, 64, 1, true, -Math.PI / 2, Math.PI),
    new THREE.MeshStandardMaterial({
      color: COL.glass, roughness: 0.05, transparent: true, opacity: 0.2,
      side: THREE.DoubleSide, depthWrite: false
    })
  );
  ringGlass.position.copy(ringSolid.position);
  ringGlass.renderOrder = 2;
  const ringCap = new THREE.Mesh(
    new THREE.TorusGeometry(R, 0.05, 6, 64),
    new THREE.MeshBasicMaterial({ color: COL.cap })
  );
  ringCap.rotation.x = Math.PI / 2;
  ringCap.position.set(0, FLOOR + WALL_H, RZ);

  // floor disc, emblem, glowing ring
  const discMat = new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.5 });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R - 0.2, 48), discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(0, FY + 0.01, RZ);
  const emblem = new THREE.Mesh(
    new THREE.CircleGeometry(3.3, 40),
    new THREE.MeshStandardMaterial({ color: 0xece8dc, roughness: 0.5 })
  );
  emblem.rotation.x = -Math.PI / 2;
  emblem.position.set(0, FY + 0.02, RZ);
  const emblemCore = new THREE.Mesh(
    new THREE.CircleGeometry(1.2, 32),
    new THREE.MeshStandardMaterial({ color: 0xd8d1bf, roughness: 0.5 })
  );
  emblemCore.rotation.x = -Math.PI / 2;
  emblemCore.position.set(0, FY + 0.03, RZ);
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 3.55, 56),
    new THREE.MeshBasicMaterial({ color: COL.glowWarm, toneMapped: false })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.set(0, FY + 0.04, RZ);

  // big round table (lathe ring + base ring)
  const lathe = (r0, r1, h) =>
    new THREE.LatheGeometry(
      [new THREE.Vector2(r0, 0), new THREE.Vector2(r1, 0), new THREE.Vector2(r1, h), new THREE.Vector2(r0, h), new THREE.Vector2(r0, 0)],
      56
    );
  const tableTop = new THREE.Mesh(
    lathe(3.8, 6.4, 0.12),
    new THREE.MeshStandardMaterial({ color: COL.wood, roughness: 0.5, side: THREE.DoubleSide })
  );
  tableTop.position.set(0, FY + 0.72, RZ);
  const tableBase = new THREE.Mesh(
    lathe(4.4, 5.6, 0.72),
    new THREE.MeshStandardMaterial({ color: COL.woodDark, roughness: 0.6, side: THREE.DoubleSide })
  );
  tableBase.position.set(0, FY, RZ);

  // big display on the back of the chamber
  const bigScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 2.6),
    new THREE.MeshBasicMaterial({ map: makeScreenTexture(maxAnisotropy), toneMapped: false })
  );
  bigScreen.position.set(0, FY + 1.9, RZ - R + 0.25);

  group.add(ringSolid, ringGlass, ringCap, disc, emblem, emblemCore, glowRing, tableTop, tableBase, bigScreen);

  // ===== 9. Palms (2 draw calls for all palms) =====
  const trunkList = [];
  const crownList = [];
  palms.forEach(([x, z, gy], i) => {
    const sc = 0.85 + (i % 4) * 0.12;
    trunkList.push({ x, y: gy + 2.25 * sc, z, sx: sc, sy: sc, sz: sc });
    crownList.push({
      x, y: gy + 4.6 * sc, z, ry: i * 1.3,
      sx: 1.35 * sc, sy: 0.5 * sc, sz: 1.35 * sc
    });
  });
  group.add(
    makeInstanced(
      new THREE.CylinderGeometry(0.16, 0.26, 4.5, 6),
      new THREE.MeshStandardMaterial({ color: COL.trunk, roughness: 0.9 }),
      trunkList
    ),
    makeInstanced(
      new THREE.DodecahedronGeometry(1.6, 0),
      new THREE.MeshStandardMaterial({ color: COL.palm, roughness: 0.8 }),
      crownList
    )
  );

  // Static building: freeze matrices so Three.js does zero per-frame work for it.
  group.updateMatrixWorld(true);
  group.traverse((o) => { o.matrixAutoUpdate = false; });

  const dispose = () => {
    group.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    group.clear();
  };

  return { group, dispose };
}
