// ==========================================================================
// NINTAVUR CHESS UNION — 3D VERSAILLES ROYAL CHESS PALACE
// Main 3D Environment:
// - Cutaway Versailles-inspired Royal Palace (Golden Gates, Limestone & Gold
//   Moldings, Marble Floors, Chandelier Rotunda, Formal Gardens & Palms)
// - Central Round Council Table: Seated Realistic Human 3D Officials, CEO & Coaches
// - 8 Side Royal Classrooms (4 West + 4 East): Every Room = An Academy Branch
//   with Seated Realistic Human 3D Students & Chessboards on every table
// - Interactive Rideable 3D Royal Horse with animated trotting gait +
//   Auto-Tour & WASD/Arrow steering ride inside the Palace!
// - Ultra-fast 60fps: Instanced architecture/chairs/palms, no shadows
// ==========================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const HQ_X = 0;
export const HQ_Z = 0;
export const SAFA_X = 0;
export const SAFA_Z = -48;
export const HQ_VIEW = { pos: [0, 72, 86], target: [0, 1.5, -16] };
export const COUNCIL_VIEW = { pos: [0, 16, 17], target: [0, 2.0, -3] };
export const SAFA_VIEW = { pos: [0, 36, -6], target: [0, 1.2, -48] };

// ---- Dimensions (building centre = origin, entrance faces +z) ----
const W = 60;
const D = 38;
const HW = W / 2;
const HD = D / 2;
const FLOOR = 0.4;
const FY = 0.44;
const WALL_H = 0.72;       // Low cutaway outer walls so every room is 100% visible
const ROOM_WALL_H = 0.36;  // Ultra-low interior room walls topped with a crisp red line
const WALL_T = 0.28;

// ---- Versailles Royal Palace Palette ----
const COL = {
  stone: 0xe6dfd3,      // Warm Versailles limestone
  floor: 0xf4efe6,      // Cream royal marble
  wall: 0xf7f2e8,       // Palace ivory plaster
  cap: 0xdc2626,        // Crisp Royal Red top line marking every wall & room boundary
  gold: 0xd4af37,
  goldBright: 0xfbbf24,
  wood: 0x8b5a2b,       // Mahogany royal tables
  woodDark: 0x4a2c15,
  carpet: 0x7f1d1d,     // Royal Versailles crimson runner
  dark: 0x1e293b,
  pave: 0xd5cec2,
  lawn: 0x3b8c47,
  hedge: 0x225c2c,
  planter: 0xf5efe6,
  chair: 0x1e1b2e,
  trunk: 0x6a4a2b,
  palm: 0x2a7d38,
  glowWarm: 0xfff3c4,
  screen: 0x1e3a8a,
  glass: 0xbbe6ff
};

const SKIN_TONES = [0xf1c29b, 0xe0ac69, 0xc68642, 0x8d5524, 0xf6d5b8];
const HAIR_TONES = [0x111827, 0x1f2937, 0x3b2416, 0x09090b, 0x451a03];
const STUDENT_SHIRTS = [0x2563eb, 0x059669, 0x7c3aed, 0xd97706, 0xe11d48, 0x0891b2, 0x4f46e5, 0x16a34a];
const OFFICIAL_SUITS = [0x0f172a, 0x1e293b, 0x172554, 0x312e81, 0x3f1d2e];

// ---------- Helpers ----------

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

function makeBranchSignTexture(title, sub, maxAnisotropy = 4) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 512, 192);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e293b');
  grad.addColorStop(1, '#1e3a8a');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 192);
  g.strokeStyle = '#d4af37';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 176);

  g.fillStyle = '#fbbf24';
  g.font = 'bold 20px system-ui, -apple-system, sans-serif';
  g.textAlign = 'center';
  g.fillText('NINTAVUR CHESS UNION · BRANCH ROOM', 256, 48);

  g.fillStyle = '#ffffff';
  g.font = '900 30px system-ui, -apple-system, sans-serif';
  const cleanTitle = String(title || 'Branch Classroom').slice(0, 28);
  g.fillText(cleanTitle, 256, 108);

  g.fillStyle = '#93c5fd';
  g.font = '700 22px system-ui, -apple-system, sans-serif';
  g.fillText(String(sub || 'Chess Training Hall'), 256, 152);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAnisotropy;
  return t;
}

function makeCouncilScreenTexture(companyName, officialCount, maxAnisotropy = 4) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 512, 192);
  grad.addColorStop(0, '#1e1b4b');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#451a03');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 192);
  g.strokeStyle = '#f59e0b';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 176);

  g.fillStyle = '#fbbf24';
  g.font = '800 20px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('ROYAL COUNCIL CHAMBER', 256, 48);

  g.fillStyle = '#ffffff';
  g.font = '900 32px system-ui, sans-serif';
  g.fillText(String(companyName || 'NINTAVUR CHESS UNION').slice(0, 26), 256, 104);

  g.fillStyle = '#fde68a';
  g.font = '700 20px system-ui, sans-serif';
  g.fillText(`Leadership, CEO & Coaches (${officialCount} Seated)`, 256, 150);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAnisotropy;
  return t;
}

function makeFloatingLabelSprite(text, { bg = 'rgba(15,23,42,0.88)', border = '#d4af37', color = '#ffffff', sub = '' } = {}) {
  const c = document.createElement('canvas');
  c.width = 224;
  c.height = sub ? 68 : 46;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);

  const r = 12;
  const w = c.width - 8;
  const h = c.height - 8;
  g.fillStyle = bg;
  g.strokeStyle = border;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(4 + r, 4);
  g.lineTo(4 + w - r, 4);
  g.quadraticCurveTo(4 + w, 4, 4 + w, 4 + r);
  g.lineTo(4 + w, 4 + h - r);
  g.quadraticCurveTo(4 + w, 4 + h, 4 + w - r, 4 + h);
  g.lineTo(4 + r, 4 + h);
  g.quadraticCurveTo(4, 4 + h, 4, 4 + h - r);
  g.lineTo(4, 4 + r);
  g.quadraticCurveTo(4, 4, 4 + r, 4);
  g.closePath();
  g.fill();
  g.stroke();

  g.fillStyle = color;
  g.font = '800 17px system-ui, -apple-system, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(text || '').slice(0, 20), c.width / 2, sub ? 24 : c.height / 2);

  if (sub) {
    g.fillStyle = '#fde68a';
    g.font = '700 12px system-ui, -apple-system, sans-serif';
    g.fillText(String(sub || '').slice(0, 24), c.width / 2, 46);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(sub ? 2.4 : 1.9, sub ? 0.72 : 0.44, 1);
  return sp;
}

function makeBuildingBannerSprite(title, sub = '', border = '#fbbf24', scaleW = 14.5) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 160;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);

  const r = 24;
  const w = c.width - 16;
  const h = c.height - 16;
  g.fillStyle = 'rgba(10, 15, 36, 0.92)';
  g.strokeStyle = border;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(8 + r, 8);
  g.lineTo(8 + w - r, 8);
  g.quadraticCurveTo(8 + w, 8, 8 + w, 8 + r);
  g.lineTo(8 + w, 8 + h - r);
  g.quadraticCurveTo(8 + w, 8 + h, 8 + w - r, 8 + h);
  g.lineTo(8 + r, 8 + h);
  g.quadraticCurveTo(8, 8 + h, 8, 8 + h - r);
  g.lineTo(8, 8 + r);
  g.quadraticCurveTo(8, 8, 8 + r, 8);
  g.closePath();
  g.fill();
  g.stroke();

  g.fillStyle = '#ffffff';
  g.font = '800 34px system-ui, -apple-system, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(title || '').toUpperCase().slice(0, 28), c.width / 2, sub ? 58 : 80);

  if (sub) {
    g.fillStyle = '#fde68a';
    g.font = '700 24px system-ui, -apple-system, sans-serif';
    g.fillText(String(sub || '').slice(0, 36), c.width / 2, 112);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (160 / 640), 1);
  return sprite;
}

const HUMAN_BODY_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
HUMAN_BODY_MAT.userData.shared = true;
const HUMAN_HIT_GEO = new THREE.BoxGeometry(0.75, 1.75, 0.75);
HUMAN_HIT_GEO.userData.shared = true;
const HUMAN_HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
HUMAN_HIT_MAT.userData.shared = true;
const HUMAN_CROWN_GEO = new THREE.TorusGeometry(0.14, 0.025, 6, 14);
HUMAN_CROWN_GEO.userData.shared = true;
const HUMAN_CROWN_MAT = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
HUMAN_CROWN_MAT.userData.shared = true;
const HUMAN_HALO_GEO = new THREE.RingGeometry(0.55, 0.78, 20);
HUMAN_HALO_GEO.userData.shared = true;
const HUMAN_HALO_MAT = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
HUMAN_HALO_MAT.userData.shared = true;
const HUMAN_GEO_CACHE = new Map();

function makeColoredPart(baseGeo, hex, tx = 0, ty = 0, tz = 0, rx = 0) {
  const g = baseGeo.index ? baseGeo.toNonIndexed() : baseGeo.clone();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (rx) g.rotateX(rx);
  if (tx || ty || tz) g.translate(tx, ty, tz);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color(hex);
  for (let i = 0; i < pos.count; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

const BASE_HUMAN_PARTS = {
  thigh: new THREE.BoxGeometry(0.16, 0.14, 0.42),
  calf: new THREE.BoxGeometry(0.14, 0.44, 0.14),
  shoe: new THREE.BoxGeometry(0.15, 0.09, 0.24),
  torso: new THREE.BoxGeometry(0.46, 0.58, 0.24),
  collar: new THREE.BoxGeometry(0.16, 0.16, 0.04),
  tie: new THREE.BoxGeometry(0.06, 0.34, 0.04),
  upperArm: new THREE.CylinderGeometry(0.068, 0.06, 0.34, 6),
  foreArm: new THREE.CylinderGeometry(0.058, 0.052, 0.3, 6),
  hand: new THREE.SphereGeometry(0.055, 6, 5),
  neck: new THREE.CylinderGeometry(0.065, 0.075, 0.12, 6),
  head: new THREE.SphereGeometry(0.175, 10, 8),
  hair: new THREE.SphereGeometry(0.184, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56)
};

function getMergedHumanGeometry({ seed, isOfficial, isExecutive }) {
  const skinCol = SKIN_TONES[seed % SKIN_TONES.length];
  const hairCol = HAIR_TONES[seed % HAIR_TONES.length];
  const suitCol = isOfficial
    ? OFFICIAL_SUITS[seed % OFFICIAL_SUITS.length]
    : STUDENT_SHIRTS[seed % STUDENT_SHIRTS.length];
  const pantsCol = isOfficial ? 0x090f1f : 0x1e293b;
  const tieCol = isExecutive ? 0xf59e0b : (isOfficial ? 0x38bdf8 : 0xfef08a);
  const cacheKey = `${skinCol}_${hairCol}_${suitCol}_${pantsCol}_${isOfficial ? tieCol : 0}`;
  const cached = HUMAN_GEO_CACHE.get(cacheKey);
  if (cached) return cached;

  const parts = [];
  [-0.12, 0.12].forEach((lx) => {
    parts.push(makeColoredPart(BASE_HUMAN_PARTS.thigh, pantsCol, lx, 0.53, 0.14));
    parts.push(makeColoredPart(BASE_HUMAN_PARTS.calf, pantsCol, lx, 0.28, 0.31));
    parts.push(makeColoredPart(BASE_HUMAN_PARTS.shoe, 0x09090b, lx, 0.05, 0.35));
  });
  parts.push(makeColoredPart(BASE_HUMAN_PARTS.torso, suitCol, 0, 0.87, -0.02));
  parts.push(makeColoredPart(BASE_HUMAN_PARTS.collar, 0xf8fafc, 0, 1.08, 0.1));
  if (isOfficial) {
    parts.push(makeColoredPart(BASE_HUMAN_PARTS.tie, tieCol, 0, 0.92, 0.12));
  }
  [-0.28, 0.28].forEach((ax) => {
    parts.push(makeColoredPart(BASE_HUMAN_PARTS.upperArm, suitCol, ax, 0.96, 0.02, 0.28));
    parts.push(makeColoredPart(BASE_HUMAN_PARTS.foreArm, suitCol, ax * 0.88, 0.8, 0.2, Math.PI / 2 - 0.15));
    parts.push(makeColoredPart(BASE_HUMAN_PARTS.hand, skinCol, ax * 0.84, 0.81, 0.36));
  });
  parts.push(makeColoredPart(BASE_HUMAN_PARTS.neck, skinCol, 0, 1.2, -0.01));
  parts.push(makeColoredPart(BASE_HUMAN_PARTS.head, skinCol, 0, 1.37, 0));
  parts.push(makeColoredPart(BASE_HUMAN_PARTS.hair, hairCol, 0, 1.39, -0.02, -0.18));

  const merged = mergeGeometries(parts, false);
  merged.userData.shared = true;
  parts.forEach((p) => p.dispose());
  HUMAN_GEO_CACHE.set(cacheKey, merged);
  return merged;
}

/**
 * Builds a realistic seated human 3D character facing +Z in local coordinates
 * Merged into 1 draw call per person + pooled geometries/materials for 60fps performance
 */
function buildSeatedHuman({
  seed = 0,
  isOfficial = false,
  isExecutive = false,
  isSelfHighlight = false,
  label = '',
  subLabel = ''
} = {}) {
  const fig = new THREE.Group();
  const s = isOfficial ? 1.04 : 0.88;
  fig.scale.setScalar(s);

  const bodyMesh = new THREE.Mesh(
    getMergedHumanGeometry({ seed, isOfficial, isExecutive }),
    HUMAN_BODY_MAT
  );
  fig.add(bodyMesh);

  if (isExecutive) {
    const crown = new THREE.Mesh(HUMAN_CROWN_GEO, HUMAN_CROWN_MAT);
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 1.62, 0);
    fig.add(crown);
  }
  if (isSelfHighlight) {
    const halo = new THREE.Mesh(HUMAN_HALO_GEO, HUMAN_HALO_MAT);
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(0, 0.06, 0.1);
    fig.add(halo);
    const youTag = makeFloatingLabelSprite('YOU ARE HERE', {
      bg: 'rgba(2,132,199,0.94)',
      border: '#7dd3fc',
      color: '#ffffff'
    });
    youTag.position.set(0, 2.38, 0);
    fig.add(youTag);
  }

  if (label) {
    const sp = makeFloatingLabelSprite(label, {
      bg: isExecutive ? 'rgba(69,26,3,0.92)' : (isOfficial ? 'rgba(15,23,42,0.88)' : 'rgba(15,23,42,0.78)'),
      border: isExecutive ? '#fbbf24' : (isOfficial ? '#d4af37' : '#60a5fa'),
      color: '#ffffff',
      sub: subLabel
    });
    sp.position.set(0, isSelfHighlight ? 1.92 : 1.98, 0);
    fig.add(sp);
  }

  const hit = new THREE.Mesh(HUMAN_HIT_GEO, HUMAN_HIT_MAT);
  hit.position.set(0, 0.9, 0.05);
  hit.userData.isHumanHit = true;
  fig.add(hit);

  return { group: fig, pickMeshes: [hit] };
}

/**
 * Builds an interactive, articulated 3D Royal White & Gold Palace Horse
 * facing +Z in local coordinates, with animated leg pivots for trotting!
 */
export function createPalaceHorse() {
  const root = new THREE.Group();
  root.name = 'RoyalPalaceHorse';

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.08 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.45 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.8 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

  const bodyGrp = new THREE.Group();
  root.add(bodyGrp);

  // Sculpted Horse Torso (Barrel + Chest + Hindquarters)
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.15, 8, 14), coatMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 1.48, 0);
  bodyGrp.add(barrel);

  // Royal Burgundy & Gold Saddle + Blanket
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.88), saddleMat);
  blanket.position.set(0, 1.92, -0.02);
  const saddleTrim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.92), goldMat);
  saddleTrim.position.set(0, 1.86, -0.02);
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.2, 10), goldMat);
  pommel.position.set(0, 2.04, 0.32);
  bodyGrp.add(blanket, saddleTrim, pommel);

  // Arched Neck + Head + Muzzle + Ears + Golden Mane
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.05, 12), coatMat);
  neck.position.set(0, 2.02, 0.88);
  neck.rotation.x = 0.48;
  bodyGrp.add(neck);

  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.24), maneMat);
  mane.position.set(0, 2.12, 0.68);
  mane.rotation.x = 0.48;
  bodyGrp.add(mane);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.68), coatMat);
  head.position.set(0, 2.48, 1.32);
  head.rotation.x = 0.32;
  const bridle = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.18), goldMat);
  bridle.position.set(0, 2.42, 1.54);
  bridle.rotation.x = 0.32;
  bodyGrp.add(head, bridle);

  // Ears
  const earGeo = new THREE.ConeGeometry(0.06, 0.2, 6);
  [-0.1, 0.1].forEach((ex) => {
    const ear = new THREE.Mesh(earGeo, coatMat);
    ear.position.set(ex, 2.74, 1.14);
    ear.rotation.x = 0.15;
    bodyGrp.add(ear);
  });

  // Flowing Golden Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.62, -0.95);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 8), maneMat);
  tail.position.set(0, -0.48, -0.18);
  tail.rotation.x = -0.35;
  tailPivot.add(tail);
  bodyGrp.add(tailPivot);

  // Articulated Golden-White Pegasus Wings (fold when walking, spread & flap when Flying!)
  const wingFeatherMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.12, emissive: 0x1e3a8a, emissiveIntensity: 0.14 });
  const makeWing = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.44, 1.82, 0.22);
    // Main wing spar (gold)
    const spar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.16), goldMat);
    spar.position.set(side * 0.88, 0.18, -0.12);
    spar.rotation.z = side * 0.22;
    pivot.add(spar);
    // 5 layered luminous white & gold feather blades
    const bladeSpecs = [
      { x: 0.42, z: -0.26, len: 0.95, w: 0.34 },
      { x: 0.82, z: -0.34, len: 1.25, w: 0.36 },
      { x: 1.22, z: -0.42, len: 1.48, w: 0.36 },
      { x: 1.62, z: -0.46, len: 1.38, w: 0.32 },
      { x: 1.96, z: -0.42, len: 1.08, w: 0.26 }
    ];
    bladeSpecs.forEach((b, idx) => {
      const feather = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, 0.05, b.len),
        idx % 2 === 0 ? wingFeatherMat : goldMat
      );
      feather.position.set(side * b.x, 0.14 + idx * 0.04, b.z);
      feather.rotation.y = side * (-0.18 - idx * 0.05);
      pivot.add(feather);
    });
    // Folded resting angle
    pivot.rotation.z = side * -0.95;
    pivot.rotation.y = side * -0.35;
    bodyGrp.add(pivot);
    return pivot;
  };
  const wingL = makeWing(-1);
  const wingR = makeWing(1);

  // 4 Articulated Legs (shoulder/hip pivots at y = 1.28)
  const makeLeg = (lx, lz) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 1.28, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.68, 8), coatMat);
    upper.position.y = -0.34;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.52, 8), coatMat);
    lower.position.y = -0.92;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 8), hoofMat);
    hoof.position.y = -1.22;
    pivot.add(upper, lower, hoof);
    root.add(pivot);
    return pivot;
  };

  const legFL = makeLeg(-0.26, 0.66);
  const legFR = makeLeg(0.26, 0.66);
  const legBL = makeLeg(-0.26, -0.66);
  const legBR = makeLeg(0.26, -0.66);

  // Subtle golden ground halo + floating "Click to Ride" prompt
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.38, 32),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  root.add(ring);

  const prompt = makeFloatingLabelSprite('ROYAL HORSE', {
    bg: 'rgba(127,29,29,0.92)',
    border: '#fbbf24',
    color: '#ffffff',
    sub: 'Click to Ride Palace'
  });
  prompt.position.set(0, 3.45, 0.3);
  root.add(prompt);

  // Generous clickable hitbox
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.9, 2.8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hit.position.set(0, 1.5, 0.25);
  hit.userData.frameMesh = blanket;
  root.add(hit);

  const animateGait = (phase, speedFactor = 1, flying = false) => {
    const amp = (flying ? 0.28 : 0.52) * Math.min(1.2, speedFactor);
    const s1 = Math.sin(phase) * amp;
    const s2 = Math.sin(phase + Math.PI) * amp;
    legFL.rotation.x = flying ? (-0.35 + s1 * 0.5) : s1;
    legBR.rotation.x = flying ? (0.35 + s1 * 0.5) : s1;
    legFR.rotation.x = flying ? (-0.35 + s2 * 0.5) : s2;
    legBL.rotation.x = flying ? (0.35 + s2 * 0.5) : s2;
    bodyGrp.position.y = flying
      ? Math.sin(phase * 0.75) * 0.22
      : Math.abs(Math.sin(phase)) * 0.09 * speedFactor;
    tailPivot.rotation.x = Math.sin(phase * 2) * 0.14;

    if (flying) {
      const flap = Math.sin(phase * 1.15) * 0.62;
      wingL.rotation.y = 0.08;
      wingR.rotation.y = -0.08;
      wingL.rotation.z = -0.1 + flap;
      wingR.rotation.z = 0.1 - flap;
    } else {
      wingL.rotation.y = 0.35;
      wingR.rotation.y = -0.35;
      wingL.rotation.z = 0.95;
      wingR.rotation.z = -0.95;
    }
  };

  const resetPose = () => {
    legFL.rotation.x = 0;
    legFR.rotation.x = 0;
    legBL.rotation.x = 0;
    legBR.rotation.x = 0;
    bodyGrp.position.y = 0;
    tailPivot.rotation.x = 0;
    wingL.rotation.y = 0.35;
    wingR.rotation.y = -0.35;
    wingL.rotation.z = 0.95;
    wingR.rotation.z = -0.95;
  };

  return { group: root, pickMeshes: [hit, barrel, head, blanket], prompt, ring, animateGait, resetPose };
}

/**
 * Builds the Ornate Golden Versailles Entrance Gate in front of the Palace forecourt
 */
function buildVersaillesGate(goldMat, stoneMat, glowMat) {
  const g = new THREE.Group();
  g.position.set(0, 0, 33.5);

  // Two monumental stone gate piers with golden finials
  [-10.5, 10.5].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.0, 6.2, 2.0), stoneMat);
    pier.position.set(px, 3.1, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 2.4), goldMat);
    cap.position.set(px, 6.35, 0);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), goldMat);
    finial.position.set(px, 7.05, 0);
    g.add(pier, cap, finial);
  });

  // Grand golden arch beam + Versailles Royal Crown crest at the center top
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.45, 0.45), goldMat);
  archBeam.position.set(0, 6.1, 0);
  const archGlow = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.12, 0.5), glowMat);
  archGlow.position.set(0, 6.38, 0);
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.9, 1.1, 14), goldMat);
  crownBase.position.set(0, 6.95, 0);
  const crownTop = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), glowMat);
  crownTop.position.set(0, 7.75, 0);
  g.add(archBeam, archGlow, crownBase, crownTop);

  // Open gilded side gate wings (leaving wide open central passage for the Royal Horse!)
  const barGeo = new THREE.CylinderGeometry(0.06, 0.06, 5.2, 6);
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 6; i++) {
      const bx = side * (5.2 + i * 0.85);
      const bar = new THREE.Mesh(barGeo, goldMat);
      bar.position.set(bx, 2.7, 0);
      g.add(bar);
    }
  });

  return g;
}

// ---------- Main Palace Static Architecture Builder ----------

export function createHeadquartersBuilding({ maxAnisotropy = 4 } = {}) {
  const group = new THREE.Group();
  group.name = 'VersaillesRoyalPalace';
  group.position.set(HQ_X, 0, HQ_Z);

  const solid = [];
  const glow = [];
  const glass = [];
  const chairs = [];
  const palms = [];

  const box = (list, x, y, z, w, h, d, color) =>
    list.push({ x, y: y + h / 2, z, sx: w, sy: h, sz: d, color });

  const wallX = (z, xa, xb, gaps = [], h = WALL_H) => {
    segments(xa, xb, gaps).forEach(([a, b]) => {
      box(solid, (a + b) / 2, FLOOR, z, b - a, h, WALL_T, COL.wall);
      box(solid, (a + b) / 2, FLOOR + h, z, b - a, 0.1, WALL_T + 0.12, COL.cap);
    });
  };
  const wallZ = (x, za, zb, gaps = [], h = WALL_H) => {
    segments(za, zb, gaps).forEach(([a, b]) => {
      box(solid, x, FLOOR, (a + b) / 2, WALL_T, h, b - a, COL.wall);
      box(solid, x, FLOOR + h, (a + b) / 2, WALL_T + 0.12, 0.1, b - a, COL.cap);
    });
  };

  // ===== 1. Royal Base, Marble Floor, Crimson Carpet Runners, Steps =====
  box(solid, 0, 0, 0, W + 4, FLOOR, D + 4, COL.stone);
  box(solid, 0, FLOOR, 0, W - 0.4, FY - FLOOR, D - 0.4, COL.floor);
  // Royal crimson carpet runners down lobby & side corridors
  box(solid, 0, FY, 14.5, 4.4, 0.02, 11.0, COL.carpet);
  box(solid, -12.8, FY, -4.0, 2.2, 0.02, 29.0, COL.carpet);
  box(solid, 12.8, FY, -4.0, 2.2, 0.02, 29.0, COL.carpet);

  // Grand entrance steps & Versailles forecourt
  box(solid, 0, 0, 21.05, 16, 0.27, 1.1, COL.stone);
  box(solid, 0, 0, 22.15, 16, 0.14, 1.1, COL.stone);
  box(solid, 0, 0, 23.25, 16, 0.06, 1.1, COL.stone);
  box(solid, 0, 0, 28.5, 22, 0.06, 11.0, COL.pave);

  // ===== 2. Outer Cutaway Palace Walls (Low Cutaway with Crisp Red Line) =====
  wallX(-HD, -HW, HW, [], WALL_H);
  wallZ(-HW, -HD, HD, [], WALL_H);
  wallZ(HW, -HD, HD, [], WALL_H);
  wallX(HD, -HW, HW, [[-6.5, 6.5]], WALL_H);

  // ===== 3. Side Wings: 8 Royal Branch Classrooms (4 West + 4 East) =====
  const roomZ = [-15.25, -7.75, -0.25, 7.25];
  const doorGaps = roomZ.map((z) => [z - 1.25, z + 1.25]);
  const branchRooms = [];

  [-1, 1].forEach((s) => {
    const x0 = Math.min(s * 14.5, s * HW);
    const x1 = Math.max(s * 14.5, s * HW);
    wallZ(s * 14.5, -HD, 11, doorGaps, ROOM_WALL_H);
    [-11.5, -4, 3.5, 11].forEach((z) => wallX(z, x0, x1, [], ROOM_WALL_H));
    const cx = s * 22.25;

    roomZ.forEach((rz) => {
      // Classroom Chess Table
      box(solid, cx, FY, rz, 6.4, 0.72, 0.75, COL.woodDark);
      box(solid, cx, FY + 0.72, rz, 8.6, 0.12, 2.3, COL.wood);
      // 3 Mini Golden Chessboards along each classroom table
      [-2.6, 0, 2.6].forEach((bx) => {
        box(solid, cx + bx, FY + 0.84, rz, 1.05, 0.04, 1.05, COL.goldBright);
      });

      // 12 Seats (6 north side facing south, 6 south side facing north)
      const seats = [];
      for (let i = 0; i < 6; i++) {
        const sx = cx + (i - 2.5) * 1.36;
        chairs.push({ x: sx, y: FY, z: rz + 1.72, ry: Math.PI });
        chairs.push({ x: sx, y: FY, z: rz - 1.72, ry: 0 });
        seats.push({ x: sx, y: FY, z: rz - 1.72, ry: 0 });
        seats.push({ x: sx, y: FY, z: rz + 1.72, ry: Math.PI });
      }

      branchRooms.push({
        side: s,
        cx,
        rz,
        signPos: [s * (HW - 0.35), FY + 1.35, rz],
        signRy: s < 0 ? Math.PI / 2 : -Math.PI / 2,
        seats
      });
    });
  });

  // ===== 4. Royal Lobby: Reception Desk + Golden Planters =====
  box(solid, 0, FY, 14.5, 8.2, 1.1, 1.3, COL.wood);
  box(solid, 0, FY + 1.1, 14.5, 8.5, 0.1, 1.55, COL.gold);
  box(glow, 0, FY + 0.06, 15.2, 7.8, 0.08, 0.07, COL.glowWarm);
  [[-10.5, 15.5], [10.5, 15.5], [-5.2, 9.6], [5.2, 9.6], [-26.5, 15], [26.5, 15]].forEach(([px, pz]) => {
    box(solid, px, FY, pz, 1.15, 0.72, 1.15, COL.planter);
    box(solid, px, FY + 0.72, pz, 0.92, 1.05, 0.92, COL.hedge);
  });

  // ===== 5. Grand Royal Entrance Portico Canopy =====
  const canopyY = FLOOR + 4.4;
  box(solid, 0, canopyY, 24, 17.6, 0.72, 9.6, COL.wall);
  box(solid, 0, canopyY + 0.72, 24, 18.0, 0.14, 10.0, COL.gold);
  box(glow, 0, canopyY - 0.05, 28.8, 17.0, 0.08, 0.1, COL.glowWarm);
  [[-7.2, 19.8], [7.2, 19.8], [-7.2, 27.8], [7.2, 27.8]].forEach(([x, z]) => {
    const base = z > 25 ? 0.06 : FLOOR;
    box(solid, x, base, z, 1.05, canopyY - base, 1.05, COL.wall);
    box(solid, x, canopyY - 0.2, z, 1.25, 0.2, 1.25, COL.gold);
  });

  // ===== 6. Versailles Formal Gardens & Palms =====
  [-1, 1].forEach((s) => {
    const cx = s * 19.5;
    box(solid, cx, 0, 26, 22.0, 0.22, 9.8, COL.stone);
    box(solid, cx, 0.22, 26, 21.2, 0.06, 9.2, COL.lawn);
    box(solid, cx, 0.28, 22.4, 20.2, 0.92, 1.3, COL.hedge);
    box(solid, cx, 0.28, 29.6, 20.2, 0.92, 1.3, COL.hedge);
    [13, 19.5, 26].forEach((px) => palms.push([s * px, 26, 0.28]));
    box(solid, s * (HW + 2.3), 0, 0, 1.35, 1.05, D, COL.hedge);
    for (let z = -17; z <= 17; z += 6.8) palms.push([s * (HW + 5.0), z, 0]);
  });

  // ===== 6B. SAFA CHESS UNION — 100-SEAT GRAND HALL BEHIND HEAD OFFICE =====
  const SW = 58;
  const SD = 34;
  const SHW = SW / 2;
  const SHD = SD / 2;
  const SZ = SAFA_Z; // -48 (spans z = -31 to -65 behind Head Office)

  // Connecting Royal Walkway from back of Head Office (-19) to Safa Hall (-31)
  box(solid, 0, 0, -25, 12, 0.08, 12.5, COL.pave);
  box(solid, 0, 0.08, -25, 4.4, 0.03, 12.2, COL.carpet);
  // Courtyard steps into Safa Hall
  box(solid, 0, 0, SZ + SHD + 1.1, 12, 0.22, 1.1, COL.stone);

  // Safa Hall Base Plinth, Marble Floor & Central Crimson Carpet Aisle
  box(solid, 0, 0, SZ, SW + 3.6, FLOOR, SD + 3.6, COL.stone);
  box(solid, 0, FLOOR, SZ, SW - 0.4, FY - FLOOR, SD - 0.4, COL.floor);
  box(solid, 0, FY, SZ + 1.0, 4.4, 0.02, SD - 3.0, COL.carpet);

  // Low Cutaway Outer Walls with Crisp Red Boundary Line (open entrance facing Head Office at +z)
  wallX(SZ - SHD, -SHW, SHW, [], WALL_H);
  wallZ(-SHW, SZ - SHD, SZ + SHD, [], WALL_H);
  wallZ(SHW, SZ - SHD, SZ + SHD, [], WALL_H);
  wallX(SZ + SHD, -SHW, SHW, [[-5.5, 5.5]], WALL_H);

  // Head Coach / Arbiter Podium at the back of Safa Hall
  box(solid, 0, FY, SZ - SHD + 2.4, 10.5, 0.45, 2.8, COL.stone);
  box(solid, 0, FY + 0.45, SZ - SHD + 2.4, 5.8, 0.85, 1.1, COL.wood);
  box(solid, 0, FY + 1.3, SZ - SHD + 2.4, 6.1, 0.08, 1.25, COL.gold);

  // 100 SEATS = 2 Wings (West & East) × 5 Long Chess Tables × 10 Seats per Table (5 North + 5 South)
  const safaSeats = [];
  const safaRowZ = [SZ - 9.8, SZ - 4.4, SZ + 1.0, SZ + 6.4, SZ + 11.8];
  [-1, 1].forEach((side) => {
    const tx = side * 15.6;
    safaRowZ.forEach((rz) => {
      // Long 10-seat Chess Table (19m wide)
      box(solid, tx, FY, rz, 18.2, 0.72, 0.75, COL.woodDark);
      box(solid, tx, FY + 0.72, rz, 19.6, 0.12, 2.2, COL.wood);
      // 5 Mini Golden Chessboards along each table (50 boards total across the 100-seat hall)
      for (let b = 0; b < 5; b++) {
        const bx = tx + (b - 2) * 3.6;
        box(solid, bx, FY + 0.84, rz, 1.05, 0.04, 1.05, COL.goldBright);
        // Pair of opposing seats per chessboard (5 pairs × 2 = 10 seats per table)
        chairs.push({ x: bx, y: FY, z: rz - 1.65, ry: 0 });
        chairs.push({ x: bx, y: FY, z: rz + 1.65, ry: Math.PI });
        safaSeats.push({ x: bx, y: FY, z: rz - 1.65, ry: 0 });
        safaSeats.push({ x: bx, y: FY, z: rz + 1.65, ry: Math.PI });
      }
    });
    // Side hedges & palms flanking Safa Hall
    box(solid, side * (SHW + 2.2), 0, SZ, 1.3, 1.0, SD, COL.hedge);
    for (let z = SZ - 14; z <= SZ + 14; z += 7.0) palms.push([side * (SHW + 4.8), z, 0]);
  });
  [-22, -7, 7, 22].forEach((x) => palms.push([x, SZ - SHD - 2.8, 0]));

  const safaHall = {
    cx: SAFA_X,
    cz: SZ,
    capacity: 100,
    signPos: [0, FY + 2.55, SZ - SHD + 0.55],
    seats: safaSeats
  };

  // ===== 6C. DEDICATED ROYAL BRANCH PAVILIONS (WEST & EAST CAMPUS WINGS) =====
  // Houses ASHRAQIAN, MATHINA, MAZHAR (West Wing) & GAZZALY, ARAFA + 1 extra (East Wing)
  const PAV_W = 24;
  const PAV_D = 20;
  const PAV_HW = PAV_W / 2;
  const PAV_HD = PAV_D / 2;
  const PAV_SPECS = [
    { key: 'ashraqian', defaultName: 'ASHRAQIAN CHESS UNION', cx: -52, cz: 4,   side: -1, color: '#f59e0b' },
    { key: 'mathina',   defaultName: 'MATHINA CHESS UNION',   cx: -52, cz: -24, side: -1, color: '#8b5cf6' },
    { key: 'mazhar',    defaultName: 'MAZHAR CHESS UNION',    cx: -52, cz: -52, side: -1, color: '#06b6d4' },
    { key: 'gazzaly',   defaultName: 'GAZZALY CHESS UNION',   cx:  52, cz: 4,   side:  1, color: '#ec4899' },
    { key: 'arafa',     defaultName: 'ARAFA CHESS UNION',     cx:  52, cz: -24, side:  1, color: '#14b8a6' },
    { key: 'extra',     defaultName: 'NCU BRANCH PAVILION',   cx:  52, cz: -52, side:  1, color: '#38bdf8' }
  ];

  const branchPavilions = [];
  PAV_SPECS.forEach((spec) => {
    const { cx, cz, side } = spec;
    // Connecting stone walkway + crimson runner to Head Office / Safa Hall
    const walkX = side < 0 ? (cx + PAV_HW + 5.5) : (cx - PAV_HW - 5.5);
    box(solid, walkX, 0, cz, 12.5, 0.08, 6.2, COL.pave);
    box(solid, walkX, 0.08, cz, 12.0, 0.03, 2.2, COL.carpet);

    // Pavilion Base Plinth & Marble Floor
    box(solid, cx, 0, cz, PAV_W + 2.4, FLOOR, PAV_D + 2.4, COL.stone);
    box(solid, cx, FLOOR, cz, PAV_W - 0.4, FY - FLOOR, PAV_D - 0.4, COL.floor);
    box(solid, cx, FY, cz, PAV_W - 4.0, 0.02, 2.4, COL.carpet);

    // Low Cutaway Outer Walls with Crisp Red Boundary Line (doorway facing the central campus)
    wallX(cz - PAV_HD, cx - PAV_HW, cx + PAV_HW, [], WALL_H);
    wallX(cz + PAV_HD, cx - PAV_HW, cx + PAV_HW, [], WALL_H);
    if (side < 0) {
      wallZ(cx - PAV_HW, cz - PAV_HD, cz + PAV_HD, [], WALL_H);
      wallZ(cx + PAV_HW, cz - PAV_HD, cz + PAV_HD, [[cz - 2.6, cz + 2.6]], WALL_H);
    } else {
      wallZ(cx + PAV_HW, cz - PAV_HD, cz + PAV_HD, [], WALL_H);
      wallZ(cx - PAV_HW, cz - PAV_HD, cz + PAV_HD, [[cz - 2.6, cz + 2.6]], WALL_H);
    }

    // 20 Seats = 2 Long Chess Tables (North & South inside Pavilion) × 10 Seats each + 10 Chessboards
    const seats = [];
    [-4.6, 4.6].forEach((dz) => {
      const rz = cz + dz;
      box(solid, cx, FY, rz, 16.4, 0.72, 0.72, COL.woodDark);
      box(solid, cx, FY + 0.72, rz, 17.8, 0.12, 2.1, COL.wood);
      for (let b = 0; b < 5; b++) {
        const bx = cx + (b - 2) * 3.3;
        box(solid, bx, FY + 0.84, rz, 1.0, 0.04, 1.0, COL.goldBright);
        chairs.push({ x: bx, y: FY, z: rz - 1.58, ry: 0 });
        chairs.push({ x: bx, y: FY, z: rz + 1.58, ry: Math.PI });
        seats.push({ x: bx, y: FY, z: rz - 1.58, ry: 0 });
        seats.push({ x: bx, y: FY, z: rz + 1.58, ry: Math.PI });
      }
    });

    // Corner Palms flanking outer edge of each pavilion
    palms.push([cx + side * (PAV_HW + 3.2), cz - PAV_HD + 2, 0]);
    palms.push([cx + side * (PAV_HW + 3.2), cz + PAV_HD - 2, 0]);

    branchPavilions.push({
      ...spec,
      seats
    });
  });

  // ===== 7. Instanced Architecture Batches =====
  const solidMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.08 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.05, metalness: 0.14,
    transparent: true, opacity: 0.2, depthWrite: false
  });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  group.add(makeInstanced(unitBox, solidMat, solid));
  group.add(makeInstanced(unitBox, glowMat, glow));
  const glassMesh = makeInstanced(unitBox, glassMat, glass);
  glassMesh.renderOrder = 2;
  group.add(glassMesh);

  // ===== 8. Central Round Council Chamber (Officials, CEO & Coaches) =====
  const RZ = -3;
  const R = 10.5;
  const councilSeats = [];
  const nCh = 20;
  for (let i = 0; i < nCh; i++) {
    const th = (i / nCh) * Math.PI * 2 + Math.PI / 2;
    const dx = -Math.cos(th);
    const dz = -Math.sin(th);
    const sx = Math.cos(th) * 7.25;
    const sz = RZ + Math.sin(th) * 7.25;
    const ry = Math.atan2(dx, dz);
    chairs.push({ x: sx, y: FY, z: sz, ry });
    councilSeats.push({ x: sx, y: FY, z: sz, ry });
  }

  const chairGeo = mergeGeometries([
    new THREE.BoxGeometry(0.62, 0.08, 0.62).translate(0, 0.46, 0),
    new THREE.BoxGeometry(0.62, 0.78, 0.08).translate(0, 0.89, -0.3),
    new THREE.BoxGeometry(0.11, 0.42, 0.11).translate(0, 0.21, 0)
  ]);
  group.add(makeInstanced(chairGeo, new THREE.MeshStandardMaterial({ color: COL.chair, roughness: 0.55 }), chairs));

  // Low Rotunda ring wall topped with crisp Royal Red outline so all seated officials are 100% visible
  const ringSolid = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, ROOM_WALL_H, 64, 1, true, 0, Math.PI * 2),
    new THREE.MeshStandardMaterial({ color: COL.wall, roughness: 0.68, side: THREE.DoubleSide })
  );
  ringSolid.position.set(0, FLOOR + ROOM_WALL_H / 2, RZ);
  const ringGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, 0.02, 16, 1, true),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  ringGlass.position.copy(ringSolid.position);
  const ringCap = new THREE.Mesh(
    new THREE.TorusGeometry(R, 0.11, 8, 64),
    new THREE.MeshBasicMaterial({ color: COL.cap })
  );
  ringCap.rotation.x = Math.PI / 2;
  ringCap.position.set(0, FLOOR + ROOM_WALL_H + 0.04, RZ);

  // Versailles Crystal Chandelier Glowing Halo Ring suspended above the Council Table
  const chandRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.2, 0.11, 8, 48),
    new THREE.MeshBasicMaterial({ color: COL.glowWarm, toneMapped: false })
  );
  chandRing.rotation.x = Math.PI / 2;
  chandRing.position.set(0, FLOOR + 4.4, RZ);

  // Royal Marble Floor Disc + Golden Emblem Ring
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(R - 0.18, 48),
    new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.42 })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(0, FY + 0.01, RZ);
  const emblem = new THREE.Mesh(
    new THREE.CircleGeometry(3.3, 40),
    new THREE.MeshStandardMaterial({ color: 0xefe7d6, roughness: 0.45 })
  );
  emblem.rotation.x = -Math.PI / 2;
  emblem.position.set(0, FY + 0.02, RZ);
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(3.35, 3.55, 56),
    new THREE.MeshBasicMaterial({ color: COL.goldBright, toneMapped: false })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.set(0, FY + 0.03, RZ);

  // Grand Round Royal Council Table
  const lathe = (r0, r1, h) =>
    new THREE.LatheGeometry(
      [new THREE.Vector2(r0, 0), new THREE.Vector2(r1, 0), new THREE.Vector2(r1, h), new THREE.Vector2(r0, h), new THREE.Vector2(r0, 0)],
      56
    );
  const tableTop = new THREE.Mesh(
    lathe(3.8, 6.45, 0.14),
    new THREE.MeshStandardMaterial({ color: COL.wood, roughness: 0.45, side: THREE.DoubleSide })
  );
  tableTop.position.set(0, FY + 0.72, RZ);
  const tableBase = new THREE.Mesh(
    lathe(4.4, 5.65, 0.72),
    new THREE.MeshStandardMaterial({ color: COL.woodDark, roughness: 0.58, side: THREE.DoubleSide })
  );
  tableBase.position.set(0, FY, RZ);

  // Radiant Golden-White Sky Light Beacon shooting straight up to the sky from the center of the Round Table!
  const skyBeamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.9, 170, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    })
  );
  skyBeamCore.position.set(0, FY + 85, RZ);
  skyBeamCore.renderOrder = 3;

  const skyBeamOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 1.55, 170, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    })
  );
  skyBeamOuter.position.set(0, FY + 85, RZ);
  skyBeamOuter.renderOrder = 3;

  const skyBeamBase = new THREE.Mesh(
    new THREE.CircleGeometry(1.85, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    })
  );
  skyBeamBase.rotation.x = -Math.PI / 2;
  skyBeamBase.position.set(0, FY + 0.05, RZ);

  // Ornate Golden Versailles Entrance Gate
  const goldMat = new THREE.MeshStandardMaterial({ color: COL.gold, roughness: 0.24, metalness: 0.82 });
  const gateStoneMat = new THREE.MeshStandardMaterial({ color: COL.stone, roughness: 0.62 });
  const gateGlowMat = new THREE.MeshBasicMaterial({ color: COL.goldBright, toneMapped: false });
  const versaillesGate = buildVersaillesGate(goldMat, gateStoneMat, gateGlowMat);

  group.add(ringSolid, ringGlass, ringCap, chandRing, disc, emblem, glowRing, skyBeamCore, skyBeamOuter, skyBeamBase, tableTop, tableBase, versaillesGate);

  // ===== 9. Palms (2 draw calls) =====
  const trunkList = [];
  const crownList = [];
  palms.forEach(([x, z, gy], i) => {
    const sc = 0.88 + (i % 4) * 0.12;
    trunkList.push({ x, y: gy + 2.25 * sc, z, sx: sc, sy: sc, sz: sc });
    crownList.push({
      x, y: gy + 4.6 * sc, z, ry: i * 1.3,
      sx: 1.35 * sc, sy: 0.52 * sc, sz: 1.35 * sc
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

  // Freeze static architecture matrices for 0% per-frame CPU overhead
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

  return {
    group,
    dispose,
    councilSeats,
    branchRooms,
    safaHall,
    branchPavilions,
    councilCenter: { x: HQ_X, z: HQ_Z + RZ, radius: R }
  };
}

/**
 * Populates the Palace with live Seated Human 3D Officials/CEO/Coaches at the
 * Central Round Table + Seated Human 3D Students in each Branch Classroom Room.
 */
export function populatePalacePeople({
  parentGroup,
  layout,
  data,
  maxAnisotropy = 4,
  tagPick,
  officialNodes,
  studentNodes,
  branchNodes,
  highlightStudentId = '',
  privacyMode = false
}) {
  if (!layout || !data) return;

  // 1. Central Council Chamber Screen
  const officials = Array.isArray(data.officials) ? data.officials : [];
  const screenTex = makeCouncilScreenTexture(data.company || 'NINTAVUR CHESS UNION', officials.length, maxAnisotropy);
  const bigScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 2.8),
    new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })
  );
  bigScreen.position.set(HQ_X, FY + 2.0, layout.councilCenter.z - layout.councilCenter.radius + 0.35);
  parentGroup.add(bigScreen);
  tagPick(bigScreen, { type: 'tower_root' });

  // 2. Seat Officials, CEO, President & Coaches around the Central Round Table
  const councilSeats = layout.councilSeats || [];
  officials.slice(0, councilSeats.length).forEach((occ, idx) => {
    const seat = councilSeats[idx];
    const isExec = Boolean(occ.isExecutive || /president|ceo|founder|director|secretary|treasurer/i.test(String(occ.post || '')));
    const { group: fig, pickMeshes } = buildSeatedHuman({
      seed: idx + 1,
      isOfficial: true,
      isExecutive: isExec,
      label: occ.name,
      subLabel: occ.post || occ.fideTitle || 'Coach'
    });
    fig.position.set(HQ_X + seat.x, seat.y, HQ_Z + seat.z);
    fig.rotation.y = seat.ry;
    parentGroup.add(fig);

    const worldPos = new THREE.Vector3(HQ_X + seat.x, seat.y + 1.4, HQ_Z + seat.z);
    const payload = {
      type: 'tower_occupant',
      occupant: occ,
      worldPos
    };
    pickMeshes.forEach((m) => tagPick(m, payload));
    officialNodes.set(occ.id, { pos: worldPos, occupant: occ, floor: occ.towerFloor || 2 });
  });

  // 3. Assign Branches to:
  //    (A) SAFA CHESS UNION -> 100-Seat Grand Hall behind Head Office
  //    (B) ASHRAQIAN, MATHINA, MAZHAR, GAZZALY, ARAFA -> Dedicated West/East Branch Pavilions
  //    (C) Remaining Branches (Al Akeela, NCU Online, etc.) -> Head Office Palace Classrooms
  const allBranches = Array.isArray(data.branches) ? data.branches : [];
  const allStudents = Array.isArray(data.palaceStudents) ? data.palaceStudents : [];
  const usedBranchIds = new Set();

  const normName = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const getBranchStudents = (br) => {
    if (!br) return [];
    const seen = new Set();
    const out = [];
    const pushIfNew = (s) => {
      if (!s || !s.id || seen.has(String(s.id))) return;
      seen.add(String(s.id));
      out.push(s);
    };
    if (Array.isArray(br.students)) br.students.forEach(pushIfNew);
    const brNorm = normName(br.name);
    allStudents.forEach((s) => {
      if (!s) return;
      const idMatch = br.id && s.branchId && String(s.branchId) === String(br.id);
      const nameMatch = brNorm && s.branchName && normName(s.branchName) === brNorm;
      if (idMatch || nameMatch) pushIfNew(s);
    });
    return out;
  };

  // Overhead banner for Head Office
  const hqBanner = makeBuildingBannerSprite(data.company || 'NINTAVUR CHESS UNION', 'HEAD OFFICE & COUNCIL PALACE', '#fbbf24', 18.5);
  hqBanner.position.set(HQ_X, 9.2, HQ_Z - 3);
  parentGroup.add(hqBanner);

  // 3A. Populate SAFA CHESS UNION 100-Seat Hall behind Head Office
  const safaBranch = allBranches.find((b) => /safa/i.test(String(b?.name || '')));
  if (safaBranch) usedBranchIds.add(safaBranch.id);

  if (layout.safaHall) {
    const sh = layout.safaHall;
    const safaStudents = getBranchStudents(safaBranch);
    const safaSignTex = makeBranchSignTexture(
      safaBranch ? safaBranch.name : 'SAFA CHESS UNION',
      `100-Seat Chess Hall • ${safaStudents.length} / 100 Seated`,
      maxAnisotropy
    );
    const safaSign = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 3.6),
      new THREE.MeshBasicMaterial({ map: safaSignTex, toneMapped: false })
    );
    safaSign.position.set(HQ_X + sh.signPos[0], sh.signPos[1], HQ_Z + sh.signPos[2]);
    parentGroup.add(safaSign);

    const safaBanner = makeBuildingBannerSprite(
      safaBranch ? safaBranch.name : 'SAFA CHESS UNION',
      `100-Seat Hall • ${safaStudents.length} / 100 Seated`,
      '#dc2626',
      17.0
    );
    safaBanner.position.set(HQ_X + sh.cx, 7.6, HQ_Z + sh.cz);
    parentGroup.add(safaBanner);

    const safaCenter = new THREE.Vector3(HQ_X + sh.cx, FY + 1.5, HQ_Z + sh.cz);
    const safaBranchObj = safaBranch || { id: 'br-safa-chess-union', name: 'SAFA CHESS UNION', students: safaStudents };
    const safaPayload = {
      type: 'branch_room',
      branch: safaBranchObj,
      roomIndex: 99,
      studentCount: safaStudents.length,
      worldPos: safaCenter
    };
    tagPick(safaSign, safaPayload);
    tagPick(safaBanner, safaPayload);
    branchNodes.set(safaBranchObj.id, {
      branchId: safaBranchObj.id,
      branch: safaBranchObj,
      roomIndex: 99,
      isSafaHall: true,
      pos: safaCenter,
      side: 0
    });

    safaStudents.slice(0, sh.seats.length).forEach((stu, sIdx) => {
      const seat = sh.seats[sIdx];
      const isSelf = Boolean(highlightStudentId && String(stu.id) === String(highlightStudentId));
      const shortName = String(stu.name || 'Student').split(/\s+/).slice(0, 2).join(' ');
      const { group: fig, pickMeshes } = buildSeatedHuman({
        seed: 200 + sIdx,
        isOfficial: false,
        isExecutive: false,
        isSelfHighlight: isSelf,
        label: shortName
      });
      fig.position.set(HQ_X + seat.x, seat.y, HQ_Z + seat.z);
      fig.rotation.y = seat.ry;
      parentGroup.add(fig);

      const worldPos = new THREE.Vector3(HQ_X + seat.x, seat.y + 1.3, HQ_Z + seat.z);
      const stuPayload = {
        type: 'student',
        student: privacyMode
          ? { id: stu.id, name: stu.name, branchName: safaBranchObj.name }
          : stu,
        branch: safaBranchObj,
        isSelf,
        privacyMode,
        worldPos
      };
      pickMeshes.forEach((m) => tagPick(m, stuPayload));
      studentNodes.set(stu.id, { pos: worldPos, student: stu, branch: safaBranchObj, roomIndex: 99 });
    });
  }

  // 3B. Populate Dedicated West & East Campus Branch Pavilions (ASHRAQIAN, MATHINA, MAZHAR, GAZZALY, ARAFA)
  const pavilions = layout.branchPavilions || [];
  pavilions.forEach((pav, pIdx) => {
    const matched = pav.key !== 'extra'
      ? allBranches.find((b) => !usedBranchIds.has(b.id) && new RegExp(pav.key, 'i').test(String(b?.name || '')))
      : null;
    if (matched) usedBranchIds.add(matched.id);
    if (pav.key === 'extra' && !matched) return;

    const brObj = matched || { id: `br-${pav.key}-chess-union`, name: pav.defaultName, students: [] };
    const pavStudents = getBranchStudents(matched);

    const pavBanner = makeBuildingBannerSprite(
      brObj.name,
      `${pavStudents.length} / 20 Seated`,
      pav.color || '#fbbf24',
      14.5
    );
    pavBanner.position.set(HQ_X + pav.cx, 6.2, HQ_Z + pav.cz);
    parentGroup.add(pavBanner);

    const pavCenter = new THREE.Vector3(HQ_X + pav.cx, FY + 1.5, HQ_Z + pav.cz);
    const pavPayload = {
      type: 'branch_room',
      branch: brObj,
      roomIndex: 50 + pIdx,
      studentCount: pavStudents.length,
      worldPos: pavCenter
    };
    tagPick(pavBanner, pavPayload);
    branchNodes.set(brObj.id, {
      branchId: brObj.id,
      branch: brObj,
      roomIndex: 50 + pIdx,
      isPavilion: true,
      pos: pavCenter,
      side: pav.side
    });

    pavStudents.slice(0, pav.seats.length).forEach((stu, sIdx) => {
      const seat = pav.seats[sIdx];
      const isSelf = Boolean(highlightStudentId && String(stu.id) === String(highlightStudentId));
      const shortName = String(stu.name || 'Student').split(/\s+/).slice(0, 2).join(' ');
      const { group: fig, pickMeshes } = buildSeatedHuman({
        seed: 400 + pIdx * 23 + sIdx,
        isOfficial: false,
        isExecutive: false,
        isSelfHighlight: isSelf,
        label: shortName
      });
      fig.position.set(HQ_X + seat.x, seat.y, HQ_Z + seat.z);
      fig.rotation.y = seat.ry;
      parentGroup.add(fig);

      const worldPos = new THREE.Vector3(HQ_X + seat.x, seat.y + 1.3, HQ_Z + seat.z);
      const stuPayload = {
        type: 'student',
        student: privacyMode
          ? { id: stu.id, name: stu.name, branchName: brObj.name }
          : stu,
        branch: brObj,
        isSelf,
        privacyMode,
        worldPos
      };
      pickMeshes.forEach((m) => tagPick(m, stuPayload));
      studentNodes.set(stu.id, { pos: worldPos, student: stu, branch: brObj, roomIndex: 50 + pIdx });
    });
  });

  // 3C. Populate the 8 Head Office Branch Classrooms with remaining Branches (Al Akeela, NCU Online, etc.)
  // Auto-allocates an adjacent Extra Class right next to Al Akeela (or any branch) if students exceed 12 seats!
  const palaceBranches = allBranches.filter((b) => !usedBranchIds.has(b.id));
  const rooms = layout.branchRooms || [];
  const roomAssignments = [];
  palaceBranches.forEach((br) => {
    const list = getBranchStudents(br);
    const perRoom = 12;
    const needed = Math.max(1, Math.ceil(list.length / perRoom));
    for (let k = 0; k < needed; k++) {
      roomAssignments.push({
        br,
        roomTitle: k === 0 ? br.name : `${br.name} (Extra Class ${k + 1})`,
        isOverflow: k > 0,
        students: list.slice(k * perRoom, (k + 1) * perRoom)
      });
    }
  });

  rooms.forEach((room, rIdx) => {
    const assign = roomAssignments[rIdx] || null;
    const br = assign?.br || null;
    const brStudents = assign?.students || [];

    // Branch Classroom Wall Signboard
    const signTex = makeBranchSignTexture(
      assign ? assign.roomTitle : `Royal Classroom ${rIdx + 1}`,
      assign ? `${brStudents.length} ${brStudents.length === 1 ? 'Student' : 'Students'} Seated` : 'Available Branch Room',
      maxAnisotropy
    );
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.65),
      new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })
    );
    signMesh.position.set(HQ_X + room.signPos[0], room.signPos[1], HQ_Z + room.signPos[2]);
    signMesh.rotation.y = room.signRy;
    parentGroup.add(signMesh);

    const roomCenter = new THREE.Vector3(HQ_X + room.cx, FY + 1.5, HQ_Z + room.rz);
    if (br) {
      const brPayload = {
        type: 'branch_room',
        branch: br,
        roomIndex: rIdx,
        studentCount: brStudents.length,
        worldPos: roomCenter
      };
      tagPick(signMesh, brPayload);
      if (!assign.isOverflow || !branchNodes.has(br.id)) {
        branchNodes.set(br.id, {
          branchId: br.id,
          branch: br,
          roomIndex: rIdx,
          pos: roomCenter,
          side: room.side
        });
      }
    }

    // Seat Students in this Branch Classroom's Chairs
    brStudents.slice(0, room.seats.length).forEach((stu, sIdx) => {
      const seat = room.seats[sIdx];
      const isSelf = Boolean(highlightStudentId && String(stu.id) === String(highlightStudentId));
      // Privacy: only show student name on floating tag (never phone, fee, email, or rating!)
      const shortName = String(stu.name || 'Student').split(/\s+/).slice(0, 2).join(' ');
      const { group: fig, pickMeshes } = buildSeatedHuman({
        seed: rIdx * 17 + sIdx + 3,
        isOfficial: false,
        isExecutive: false,
        isSelfHighlight: isSelf,
        label: shortName
      });
      fig.position.set(HQ_X + seat.x, seat.y, HQ_Z + seat.z);
      fig.rotation.y = seat.ry;
      parentGroup.add(fig);

      const worldPos = new THREE.Vector3(HQ_X + seat.x, seat.y + 1.3, HQ_Z + seat.z);
      const stuPayload = {
        type: 'student',
        student: privacyMode
          ? { id: stu.id, name: stu.name, branchName: br?.name || stu.branchName || '' }
          : stu,
        branch: br,
        isSelf,
        privacyMode,
        worldPos
      };
      pickMeshes.forEach((m) => tagPick(m, stuPayload));
      studentNodes.set(stu.id, { pos: worldPos, student: stu, branch: br, roomIndex: rIdx });
    });
  });
}
