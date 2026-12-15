// ==========================================================================
// NINTAVUR CHESS UNION — FLAGSHIP 3D HEADQUARTERS BUILDING (v2)
// Unmistakable, 60fps procedural modern chess headquarters architecture:
// - Black & White Marble Checkerboard Grand Courtyard Plaza
// - Double-Height Illuminated Golden Archway Entrance + Heroic Chess Statues
// - Cantilevered Wrap-Around Glass Balconies + Dark Bronze Structural Fins
// - 5 Live Data-Driven Transparent Glass Floors (Rooms, Golden Boards, 3D Avatars)
// - Illuminated Panoramic Glass Elevator Shaft with Glowing Cabin
// - Rooftop Chess Sky-Pavilion, Giant Golden Crown Emblem & Spire Beacon
// ==========================================================================
import * as THREE from 'three';
import {
  makeTowerCrownTexture,
  makeFloorBadgeTexture,
  makeTowerRoomPlaqueTexture
} from '../utils/three-helpers.js';

export const HQ_TOWER_X = 23;
export const HQ_TOWER_Z = 0;

/**
 * Generates a crisp checkerboard marble courtyard texture for the HQ front plaza
 */
function makeCheckerboardPlazaTexture(isDark = true) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cells = 8;
  const size = c.width / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const light = (x + y) % 2 === 0;
      ctx.fillStyle = light
        ? (isDark ? '#cbd5e1' : '#f8fafc')
        : (isDark ? '#0f172a' : '#1e293b');
      ctx.fillRect(x * size, y * size, size, size);
      ctx.strokeStyle = isDark ? 'rgba(245,158,11,0.18)' : 'rgba(245,158,11,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * size + 1, y * size + 1, size - 2, size - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

/**
 * Builds a stylized 3D Executive / Coach Avatar Figure inside a Transparent HQ Room
 */
function buildAvatarFigure(isExecutive = false, accentHex = '#38bdf8') {
  const fig = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({
    color: isExecutive ? 0x0f172a : 0x1e3a8a,
    roughness: 0.45,
    metalness: 0.18
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.68 });
  const badgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex) });

  const legs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.25, 0.95, 10),
    new THREE.MeshStandardMaterial({ color: 0x090f1f, roughness: 0.7 })
  );
  legs.position.y = 0.48;
  fig.add(legs);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.68, 5, 10), suitMat);
  torso.position.y = 1.42;
  fig.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), skinMat);
  head.position.y = 2.12;
  fig.add(head);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.46, 0.06), badgeMat);
  tie.position.set(0, 1.46, 0.31);
  fig.add(tie);

  return { group: fig, pickMeshes: [torso, head] };
}

/**
 * Builds a tall heroic 3D Chess Rook Statue on a marble pedestal
 */
function buildHeroicRookStatue(stoneMat, goldMat, glowMat) {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.8), stoneMat);
  ped.position.y = 0.45;
  const pedTrim = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.1, 1.86), glowMat);
  pedTrim.position.y = 0.92;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 0.45, 14), goldMat);
  base.position.y = 1.18;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.85, 14), stoneMat);
  shaft.position.y = 2.3;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.46, 0.26, 14), goldMat);
  collar.position.y = 3.35;
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.56, 0.52, 14), goldMat);
  turret.position.y = 3.72;
  g.add(ped, pedTrim, base, shaft, collar, turret);

  const merlonGeo = new THREE.BoxGeometry(0.26, 0.28, 0.26);
  [
    [0.42, 0], [-0.42, 0], [0, 0.42], [0, -0.42]
  ].forEach(([mx, mz]) => {
    const m = new THREE.Mesh(merlonGeo, goldMat);
    m.position.set(mx, 4.1, mz);
    g.add(m);
  });
  return g;
}

/**
 * Builds the complete Flagship 5-Floor Nintavur Chess Union Headquarters Building
 */
export function buildHeadquartersBuilding(ctx, d) {
  const {
    parentGroup,
    maxAnisotropy = 4,
    isDark = true,
    tagPick,
    officialNodes,
    floorNodes
  } = ctx;

  const towerGroup = new THREE.Group();
  towerGroup.name = 'NCU_Headquarters_Building_v2';
  towerGroup.position.set(HQ_TOWER_X, 0, HQ_TOWER_Z);
  parentGroup.add(towerGroup);

  const towerW = 28.0;
  const towerD = 14.6;
  const floorH = 4.25;
  const numFloors = 5;
  const totalH = floorH * numFloors;
  const baseH = 1.0;

  // Shared Architectural Materials
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x091022 : 0x111827,
    roughness: 0.36,
    metalness: 0.45
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xe2e8f0 : 0xf8fafc,
    roughness: 0.28,
    metalness: 0.12
  });
  const bronzeSteelMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x1e293b : 0x334155,
    roughness: 0.32,
    metalness: 0.72
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.82
  });
  const goldGlowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Crystal-Clear Transparent Architectural Glass
  const outerGlassMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x7dd3fc : 0xbae6fd,
    roughness: 0.06,
    metalness: 0.22,
    transparent: true,
    opacity: isDark ? 0.14 : 0.19,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const innerGlassPartitionMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const elevatorGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.28,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const slabMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x0f1d3d : 0x1e3a8a,
    roughness: 0.42,
    metalness: 0.32,
    transparent: true,
    opacity: 0.9
  });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.42 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const boardAccentMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // ------------------------------------------------------------------------
  // 1. CHECKERBOARD MARBLE GRAND COURTYARD & STEPPED PODIUM
  // ------------------------------------------------------------------------
  const checkerTex = makeCheckerboardPlazaTexture(isDark);
  checkerTex.anisotropy = maxAnisotropy;
  const courtyard = new THREE.Mesh(
    new THREE.BoxGeometry(towerW + 12.0, 0.26, towerD + 12.5),
    new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.45, metalness: 0.14 })
  );
  courtyard.position.set(1.2, 0.13, 2.2);
  towerGroup.add(courtyard);

  // Illuminated Golden Perimeter Frame around the Checkerboard Courtyard
  const plazaRimFront = new THREE.Mesh(new THREE.BoxGeometry(towerW + 12.2, 0.12, 0.22), goldGlowMat);
  plazaRimFront.position.set(1.2, 0.28, 2.2 + (towerD + 12.5) / 2);
  towerGroup.add(plazaRimFront);

  // Elevated Obsidian & Marble Building Plinth
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(towerW + 4.4, baseH - 0.26, towerD + 4.8), obsidianMat);
  foundation.position.set(0.4, 0.26 + (baseH - 0.26) / 2, 0.4);
  towerGroup.add(foundation);

  // Grand White Marble Front Stairs
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.32, 3.2), marbleMat);
  step1.position.set(0, 0.42, towerD / 2 + 2.9);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.32, 2.0), marbleMat);
  step2.position.set(0, 0.72, towerD / 2 + 2.3);
  const stepGlow = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.08, 0.12), goldGlowMat);
  stepGlow.position.set(0, 0.6, towerD / 2 + 4.52);
  towerGroup.add(step1, step2, stepGlow);

  // Grand Double-Height Golden Entrance Portico Archway
  const porticoTop = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.48, 4.2), obsidianMat);
  porticoTop.position.set(0, baseH + 4.2, towerD / 2 + 2.1);
  const porticoGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.16, 0.22), goldGlowMat);
  porticoGoldTrim.position.set(0, baseH + 4.42, towerD / 2 + 4.22);
  towerGroup.add(porticoTop, porticoGoldTrim);

  const pilGeo = new THREE.CylinderGeometry(0.24, 0.28, 4.2, 14);
  [-4.6, 4.6].forEach((px) => {
    const pil = new THREE.Mesh(pilGeo, goldMat);
    pil.position.set(px, baseH + 2.1, towerD / 2 + 3.6);
    towerGroup.add(pil);
  });

  // Flanking Heroic 3D Chess Rook Statues on Marble Pedestals
  [-7.2, 7.2].forEach((rx) => {
    const rook = buildHeroicRookStatue(obsidianMat, goldMat, goldGlowMat);
    rook.position.set(rx, 0.26, towerD / 2 + 4.4);
    towerGroup.add(rook);
  });

  // ------------------------------------------------------------------------
  // 2. ARCHITECTURAL EXOSKELETON COLUMNS & VERTICAL GOLD LIGHT FINS
  // ------------------------------------------------------------------------
  const colGeo = new THREE.BoxGeometry(0.75, totalH + 1.0, 0.75);
  [
    [-towerW / 2, -towerD / 2],
    [towerW / 2, -towerD / 2],
    [-towerW / 2, towerD / 2],
    [towerW / 2, towerD / 2]
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(colGeo, bronzeSteelMat);
    col.position.set(cx, baseH + (totalH + 1.0) / 2, cz);
    towerGroup.add(col);
  });

  // Glowing Vertical Golden Architectural Corner Blades
  const finGeo = new THREE.BoxGeometry(0.2, totalH + 0.8, 0.36);
  [-towerW / 2 - 0.38, towerW / 2 + 0.38].forEach((fx) => {
    const fin = new THREE.Mesh(finGeo, goldGlowMat);
    fin.position.set(fx, baseH + totalH / 2 + 0.2, towerD / 2 + 0.3);
    towerGroup.add(fin);
  });

  // ------------------------------------------------------------------------
  // 3. PANORAMIC GLASS ELEVATOR TOWER (EAST WING)
  // ------------------------------------------------------------------------
  const elevW = 3.8;
  const elevD = 4.2;
  const elevX = towerW / 2 + elevW / 2 + 0.35;
  const elevGlass = new THREE.Mesh(new THREE.BoxGeometry(elevW, totalH + 0.6, elevD), elevatorGlassMat);
  elevGlass.position.set(elevX, baseH + (totalH + 0.6) / 2, 0);
  towerGroup.add(elevGlass);

  const railGeo = new THREE.BoxGeometry(0.18, totalH + 1.0, 0.18);
  [
    [elevX - elevW / 2, -elevD / 2],
    [elevX + elevW / 2, -elevD / 2],
    [elevX - elevW / 2, elevD / 2],
    [elevX + elevW / 2, elevD / 2]
  ].forEach(([rx, rz]) => {
    const rail = new THREE.Mesh(railGeo, bronzeSteelMat);
    rail.position.set(rx, baseH + (totalH + 1.0) / 2, rz);
    towerGroup.add(rail);
  });

  // Glowing Sky-Bridge Connector Bands linking Elevator Shaft to each Floor
  const elevCab = new THREE.Mesh(new THREE.BoxGeometry(elevW - 0.6, 3.2, elevD - 0.6), obsidianMat);
  elevCab.position.set(elevX, baseH + floorH * 2.5, 0);
  const elevCabTop = new THREE.Mesh(new THREE.BoxGeometry(elevW - 0.45, 0.26, elevD - 0.45), cyanGlowMat);
  elevCabTop.position.set(elevX, baseH + floorH * 2.5 + 1.65, 0);
  const elevCabBot = new THREE.Mesh(new THREE.BoxGeometry(elevW - 0.45, 0.2, elevD - 0.45), goldGlowMat);
  elevCabBot.position.set(elevX, baseH + floorH * 2.5 - 1.65, 0);
  towerGroup.add(elevCab, elevCabTop, elevCabBot);

  // ------------------------------------------------------------------------
  // 4. FLOORS 1..5 — CANTILEVERED BALCONIES, GLASS ROOMS & LIVE 3D AVATARS
  // ------------------------------------------------------------------------
  const floors = Array.isArray(d.towerFloors) ? d.towerFloors : [];
  floors.forEach((fl) => {
    const fIdx = fl.floor - 1;
    const y0 = baseH + fIdx * floorH;
    const accentColor = new THREE.Color(fl.accent || '#38bdf8');
    const accentGlowMat = new THREE.MeshBasicMaterial({ color: accentColor });

    // Cantilevered Floor Slab (extends slightly forward as sleek balcony ledge)
    const slab = new THREE.Mesh(new THREE.BoxGeometry(towerW + 1.2, 0.28, towerD + 1.2), slabMat);
    slab.position.set(0, y0 + 0.14, 0.2);
    towerGroup.add(slab);

    // Glowing Wrap-Around Architectural Floor Trim
    const frontRim = new THREE.Mesh(new THREE.BoxGeometry(towerW + 1.3, 0.16, 0.2), accentGlowMat);
    frontRim.position.set(0, y0 + 0.22, towerD / 2 + 0.82);
    towerGroup.add(frontRim);

    // Exterior Transparent Glass Curtain Walls
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerW - 0.5, floorH - 0.3), outerGlassMat);
    frontGlass.position.set(0, y0 + floorH / 2 + 0.06, towerD / 2);
    const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerW - 0.5, floorH - 0.3), outerGlassMat);
    backGlass.position.set(0, y0 + floorH / 2 + 0.06, -towerD / 2);
    const leftGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerD - 0.5, floorH - 0.3), outerGlassMat);
    leftGlass.rotation.y = Math.PI / 2;
    leftGlass.position.set(-towerW / 2, y0 + floorH / 2 + 0.06, 0);
    const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerD - 0.5, floorH - 0.3), outerGlassMat);
    rightGlass.rotation.y = Math.PI / 2;
    rightGlass.position.set(towerW / 2, y0 + floorH / 2 + 0.06, 0);
    towerGroup.add(frontGlass, backGlass, leftGlass, rightGlass);

    // Side Floor Directory Badge (F1..F5)
    const badgeTex = makeFloorBadgeTexture({
      code: fl.code,
      title: fl.title,
      accent: fl.accent
    });
    badgeTex.anisotropy = maxAnisotropy;
    const badgeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.62),
      new THREE.MeshBasicMaterial({ map: badgeTex })
    );
    badgeMesh.position.set(-towerW / 2 - 3.3, y0 + floorH * 0.52, towerD / 2 - 0.3);
    towerGroup.add(badgeMesh);
    tagPick(badgeMesh, { type: 'tower_floor', floorData: fl });

    // Transparent Interior Rooms across this Floor
    const rooms = fl.rooms || [];
    const roomCount = Math.max(2, rooms.length);
    const roomW = (towerW - 0.8) / roomCount;

    for (let div = 1; div < roomCount; div++) {
      const dx = -towerW / 2 + 0.4 + div * roomW;
      const part = new THREE.Mesh(new THREE.PlaneGeometry(towerD - 0.8, floorH - 0.35), innerGlassPartitionMat);
      part.rotation.y = Math.PI / 2;
      part.position.set(dx, y0 + floorH / 2 + 0.06, 0);
      towerGroup.add(part);

      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.09, floorH - 0.3, 0.09), accentGlowMat);
      mul.position.set(dx, y0 + floorH / 2 + 0.06, towerD / 2 + 0.04);
      towerGroup.add(mul);
    }

    rooms.forEach((rm, rIdx) => {
      const rx = -towerW / 2 + 0.4 + roomW * (rIdx + 0.5);

      const ceilLight = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(4.2, roomW * 0.55), 1.8),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide })
      );
      ceilLight.rotation.x = Math.PI / 2;
      ceilLight.position.set(rx, y0 + floorH - 0.06, 0);
      towerGroup.add(ceilLight);

      const deskW = Math.min(3.6, roomW * 0.52);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(deskW, 0.82, 1.5), deskMat);
      desk.position.set(rx, y0 + 0.28 + 0.41, 0.6);
      towerGroup.add(desk);

      const miniBoard = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.05, 0.88), boardAccentMat);
      miniBoard.position.set(rx, y0 + 0.28 + 0.85, 0.6);
      towerGroup.add(miniBoard);

      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.9), chairMat);
      chair.position.set(rx, y0 + 0.28 + 0.62, -0.85);
      towerGroup.add(chair);

      const plaqueW = Math.min(6.2, roomW * 0.84);
      const plaqueH = plaqueW * (230 / 560);
      const plaqueTex = makeTowerRoomPlaqueTexture({
        roomNumber: rm.roomNumber,
        occupant: rm.occupant,
        suggestedPost: rm.suggestedPost,
        accent: fl.accent,
        maxAnisotropy
      });
      const plaqueMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(plaqueW, plaqueH),
        new THREE.MeshBasicMaterial({ map: plaqueTex, transparent: true })
      );
      plaqueMesh.position.set(rx, y0 + floorH - plaqueH / 2 - 0.24, towerD / 2 + 0.16);
      towerGroup.add(plaqueMesh);

      const roomHit = new THREE.Mesh(
        new THREE.BoxGeometry(roomW - 0.25, floorH - 0.35, 1.2),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      roomHit.position.set(rx, y0 + floorH / 2, towerD / 2 - 0.2);
      roomHit.userData.frameMesh = plaqueMesh;
      towerGroup.add(roomHit);

      const worldRoomPos = new THREE.Vector3(HQ_TOWER_X + rx, y0 + floorH * 0.5, HQ_TOWER_Z + towerD / 2);

      if (rm.occupant) {
        const { group: avatarGrp, pickMeshes } = buildAvatarFigure(rm.occupant.isExecutive, fl.accent);
        avatarGrp.position.set(rx, y0 + 0.28, -0.35);
        towerGroup.add(avatarGrp);

        const occPayload = {
          type: 'tower_occupant',
          occupant: rm.occupant,
          floorData: fl,
          room: rm,
          worldPos: worldRoomPos
        };
        tagPick(plaqueMesh, occPayload);
        tagPick(roomHit, occPayload);
        pickMeshes.forEach((m) => tagPick(m, occPayload));
        officialNodes.set(rm.occupant.id, { pos: worldRoomPos, occupant: rm.occupant, floor: fl.floor });
      } else {
        const vacPayload = {
          type: 'tower_vacant_room',
          floorData: fl,
          room: rm,
          worldPos: worldRoomPos
        };
        tagPick(plaqueMesh, vacPayload);
        tagPick(roomHit, vacPayload);
      }
    });

    floorNodes.set(fl.floor, {
      floor: fl.floor,
      pos: new THREE.Vector3(HQ_TOWER_X, y0 + floorH * 0.5, HQ_TOWER_Z),
      floorData: fl
    });
  });

  // ------------------------------------------------------------------------
  // 5. ROOFTOP SKY-PAVILION, GIANT GOLDEN CHESS CROWN & SPIRE BEACON
  // ------------------------------------------------------------------------
  const roofY = baseH + totalH;
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(towerW + 2.2, 0.58, towerD + 2.2), obsidianMat);
  roofSlab.position.set(0, roofY + 0.29, 0.2);
  towerGroup.add(roofSlab);

  // Elevator penthouse cap with cyan beacon ring
  const elevCap = new THREE.Mesh(new THREE.BoxGeometry(elevW + 0.6, 1.1, elevD + 0.6), obsidianMat);
  elevCap.position.set(elevX, roofY + 0.55, 0);
  const elevCapRing = new THREE.Mesh(new THREE.BoxGeometry(elevW + 0.7, 0.16, elevD + 0.7), cyanGlowMat);
  elevCapRing.position.set(elevX, roofY + 1.12, 0);
  towerGroup.add(elevCap, elevCapRing);

  // Glass Sky-Terrace Balustrades
  const railH = 1.25;
  const frontRail = new THREE.Mesh(new THREE.PlaneGeometry(towerW + 1.8, railH), outerGlassMat);
  frontRail.position.set(0, roofY + 0.58 + railH / 2, towerD / 2 + 1.0);
  const backRail = new THREE.Mesh(new THREE.PlaneGeometry(towerW + 1.8, railH), outerGlassMat);
  backRail.position.set(0, roofY + 0.58 + railH / 2, -towerD / 2 - 0.6);
  towerGroup.add(frontRail, backRail);

  const roofGold = new THREE.Mesh(new THREE.BoxGeometry(towerW + 2.3, 0.2, 0.24), goldGlowMat);
  roofGold.position.set(0, roofY + 0.62, towerD / 2 + 1.28);
  towerGroup.add(roofGold);

  // Giant Rooftop Golden Chess King Crown Spire (Iconic Landmark Silhouette!)
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 1.4, 16), obsidianMat);
  spireBase.position.set(0, roofY + 1.25, -2.6);
  const crownCup = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.15, 1.6, 16), goldMat);
  crownCup.position.set(0, roofY + 2.75, -2.6);
  const spireMast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 6.2, 12), goldMat);
  spireMast.position.set(0, roofY + 6.4, -2.6);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.7, 0.32), goldGlowMat);
  crossV.position.set(0, roofY + 9.9, -2.6);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.32, 0.32), goldGlowMat);
  crossH.position.set(0, roofY + 10.15, -2.6);
  towerGroup.add(spireBase, crownCup, spireMast, crossV, crossH);

  // Monumental NINTAVUR CHESS UNION Crown Signboard
  const crownTex = makeTowerCrownTexture(d.company || 'NINTAVUR CHESS UNION', (d.officials || []).length);
  crownTex.anisotropy = maxAnisotropy;
  const crownBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(25.4, 5.1),
    new THREE.MeshBasicMaterial({ map: crownTex })
  );
  crownBoard.position.set(0, roofY + 3.25, towerD / 2 + 0.45);
  towerGroup.add(crownBoard);
  tagPick(crownBoard, { type: 'tower_root' });

  return towerGroup;
}
