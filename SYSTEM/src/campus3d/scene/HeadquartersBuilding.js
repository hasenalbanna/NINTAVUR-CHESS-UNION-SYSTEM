// ==========================================================================
// NINTAVUR CHESS UNION — 3D HEADQUARTERS BUILDING MODULE
// Modular, 60fps procedural architectural 5-Floor Transparent Glass HQ:
// - Grand stepped entrance plaza, illuminated glass canopy & flanking Chess Rooks
// - Architectural steel exoskeleton with 100% transparent glass curtain walls
// - 5 live data-driven floors with furnished rooms, golden chessboards & 3D avatars
// - Panoramic glass elevator shaft on the east wing
// - Rooftop glass sky-terrace, golden crown spire & NCU illuminated crown sign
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
 * Builds a stylized 3D Executive / Coach Avatar Figure inside a Transparent HQ Room
 */
function buildAvatarFigure(isExecutive = false, accentHex = '#38bdf8') {
  const fig = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({
    color: isExecutive ? 0x0f172a : 0x1e3a8a,
    roughness: 0.48,
    metalness: 0.15
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.7 });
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
 * Builds a flanking decorative 3D Chess Rook Pillar Sculpture for the HQ Entrance
 */
function buildEntranceRook(mat, goldMat) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.76, 0.38, 12), mat);
  base.position.y = 0.19;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 1.35, 12), mat);
  shaft.position.y = 1.05;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.42, 0.22, 12), goldMat);
  collar.position.y = 1.82;
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.5, 0.42, 12), mat);
  turret.position.y = 2.12;
  g.add(base, shaft, collar, turret);

  // 4 battlements on top of the rook crown
  const merlonGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  [
    [0.36, 0], [-0.36, 0], [0, 0.36], [0, -0.36]
  ].forEach(([mx, mz]) => {
    const m = new THREE.Mesh(merlonGeo, goldMat);
    m.position.set(mx, 2.42, mz);
    g.add(m);
  });
  return g;
}

/**
 * Builds the complete 5-Floor Nintavur Chess Union Headquarters Building
 * and registers all interactive pickables, officialNodes, and floorNodes.
 *
 * @param {object} ctx - { parentGroup, maxAnisotropy, isDark, tagPick, officialNodes, floorNodes }
 * @param {object} d - Campus data payload ({ company, officials, towerFloors })
 * @returns {THREE.Group}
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
  towerGroup.name = 'NCU_Headquarters_Building';
  towerGroup.position.set(HQ_TOWER_X, 0, HQ_TOWER_Z);
  parentGroup.add(towerGroup);

  const towerW = 27.6;
  const towerD = 14.4;
  const floorH = 4.2;
  const numFloors = 5;
  const totalH = floorH * numFloors;
  const baseH = 0.85;

  // Shared Architectural Materials
  const plinthMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x0b1224 : 0x1e293b,
    roughness: 0.52,
    metalness: 0.28
  });
  const stepMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x1e293b : 0x334155,
    roughness: 0.62,
    metalness: 0.18
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x1e293b : 0x334155,
    roughness: 0.34,
    metalness: 0.68
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.75
  });
  const goldGlowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

  // Crystal-Clear Transparent Architectural Glass (depthWrite: false = zero occlusion of interiors!)
  const outerGlassMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x7dd3fc : 0xbae6fd,
    roughness: 0.08,
    metalness: 0.18,
    transparent: true,
    opacity: isDark ? 0.14 : 0.18,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const innerGlassPartitionMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const elevatorGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.25,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const slabMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x172554 : 0x1e3a8a,
    roughness: 0.45,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88
  });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.42 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const boardAccentMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // ------------------------------------------------------------------------
  // 1. GRAND STEPPED ENTRANCE PLAZA + ILLUMINATED CANOPY + FLANKING ROOKS
  // ------------------------------------------------------------------------
  const lowerPad = new THREE.Mesh(new THREE.BoxGeometry(towerW + 8.0, 0.28, towerD + 8.6), stepMat);
  lowerPad.position.set(0.8, 0.14, 1.0);
  towerGroup.add(lowerPad);

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(towerW + 5.6, baseH - 0.28, towerD + 6.0), plinthMat);
  foundation.position.set(0.6, 0.28 + (baseH - 0.28) / 2, 0.5);
  towerGroup.add(foundation);

  // Illuminated front entrance steps
  const frontSteps = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.42, 2.2), stepMat);
  frontSteps.position.set(0, 0.21, towerD / 2 + 2.8);
  towerGroup.add(frontSteps);

  const stepGlow = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, 0.1), goldGlowMat);
  stepGlow.position.set(0, 0.44, towerD / 2 + 3.92);
  towerGroup.add(stepGlow);

  // Grand Architectural Glass Entrance Canopy
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.22, 3.6), steelMat);
  canopyRoof.position.set(0, baseH + 3.45, towerD / 2 + 1.85);
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.1, 0.12), goldGlowMat);
  canopyTrim.position.set(0, baseH + 3.45, towerD / 2 + 3.68);
  towerGroup.add(canopyRoof, canopyTrim);

  // Two slim golden canopy support pillars
  const canPilGeo = new THREE.CylinderGeometry(0.14, 0.16, 3.45, 10);
  [-3.8, 3.8].forEach((px) => {
    const pil = new THREE.Mesh(canPilGeo, goldMat);
    pil.position.set(px, baseH + 1.72, towerD / 2 + 3.2);
    towerGroup.add(pil);
  });

  // Flanking 3D Chess Rook Sculptures at the HQ Entrance
  [-5.6, 5.6].forEach((rx) => {
    const rook = buildEntranceRook(plinthMat, goldMat);
    rook.position.set(rx, baseH, towerD / 2 + 2.45);
    towerGroup.add(rook);
  });

  // ------------------------------------------------------------------------
  // 2. ARCHITECTURAL STEEL EXOSKELETON COLUMNS
  // ------------------------------------------------------------------------
  const colGeo = new THREE.BoxGeometry(0.62, totalH + 0.8, 0.62);
  [
    [-towerW / 2, -towerD / 2],
    [towerW / 2, -towerD / 2],
    [-towerW / 2, towerD / 2],
    [towerW / 2, towerD / 2]
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(colGeo, steelMat);
    col.position.set(cx, baseH + (totalH + 0.8) / 2, cz);
    towerGroup.add(col);
  });

  // Slim vertical gold accent fins on front-left & front-right corners
  const cornerFinGeo = new THREE.BoxGeometry(0.14, totalH + 0.4, 0.18);
  [-towerW / 2 - 0.28, towerW / 2 + 0.28].forEach((fx) => {
    const fin = new THREE.Mesh(cornerFinGeo, goldGlowMat);
    fin.position.set(fx, baseH + totalH / 2 + 0.1, towerD / 2 + 0.22);
    towerGroup.add(fin);
  });

  // ------------------------------------------------------------------------
  // 3. PANORAMIC GLASS ELEVATOR SHAFT (EAST / RIGHT WING)
  // ------------------------------------------------------------------------
  const elevW = 3.2;
  const elevD = 3.6;
  const elevX = towerW / 2 + elevW / 2 + 0.25;
  const elevGlass = new THREE.Mesh(new THREE.BoxGeometry(elevW, totalH, elevD), elevatorGlassMat);
  elevGlass.position.set(elevX, baseH + totalH / 2, 0);
  towerGroup.add(elevGlass);

  // Elevator steel guide rails + illuminated panoramic cabin at Floor 3
  const railGeo = new THREE.BoxGeometry(0.14, totalH + 0.4, 0.14);
  [
    [elevX - elevW / 2, -elevD / 2],
    [elevX + elevW / 2, -elevD / 2],
    [elevX - elevW / 2, elevD / 2],
    [elevX + elevW / 2, elevD / 2]
  ].forEach(([rx, rz]) => {
    const rail = new THREE.Mesh(railGeo, steelMat);
    rail.position.set(rx, baseH + totalH / 2 + 0.2, rz);
    towerGroup.add(rail);
  });

  const elevCab = new THREE.Mesh(
    new THREE.BoxGeometry(elevW - 0.5, 3.0, elevD - 0.5),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.65 })
  );
  elevCab.position.set(elevX, baseH + floorH * 2.5, 0);
  const elevCabGlow = new THREE.Mesh(
    new THREE.BoxGeometry(elevW - 0.4, 0.22, elevD - 0.4),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  elevCabGlow.position.set(elevX, baseH + floorH * 2.5 + 1.55, 0);
  towerGroup.add(elevCab, elevCabGlow);

  // ------------------------------------------------------------------------
  // 4. FLOORS 1..5 — TRANSPARENT GLASS ROOMS, FURNITURE & LIVE 3D AVATARS
  // ------------------------------------------------------------------------
  const floors = Array.isArray(d.towerFloors) ? d.towerFloors : [];
  floors.forEach((fl) => {
    const fIdx = fl.floor - 1;
    const y0 = baseH + fIdx * floorH;
    const accentColor = new THREE.Color(fl.accent || '#38bdf8');
    const accentGlowMat = new THREE.MeshBasicMaterial({ color: accentColor });

    // Floor Slab + Front & Side Glowing LED Trim
    const slab = new THREE.Mesh(new THREE.BoxGeometry(towerW + 0.5, 0.24, towerD + 0.5), slabMat);
    slab.position.set(0, y0 + 0.12, 0);
    towerGroup.add(slab);

    const frontRim = new THREE.Mesh(new THREE.BoxGeometry(towerW + 0.6, 0.14, 0.18), accentGlowMat);
    frontRim.position.set(0, y0 + 0.19, towerD / 2 + 0.26);
    towerGroup.add(frontRim);

    // Exterior Transparent Glass Curtain Walls (Front, Back, Left, Right)
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerW - 0.5, floorH - 0.28), outerGlassMat);
    frontGlass.position.set(0, y0 + floorH / 2 + 0.05, towerD / 2);
    const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerW - 0.5, floorH - 0.28), outerGlassMat);
    backGlass.position.set(0, y0 + floorH / 2 + 0.05, -towerD / 2);
    const leftGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerD - 0.5, floorH - 0.28), outerGlassMat);
    leftGlass.rotation.y = Math.PI / 2;
    leftGlass.position.set(-towerW / 2, y0 + floorH / 2 + 0.05, 0);
    const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerD - 0.5, floorH - 0.28), outerGlassMat);
    rightGlass.rotation.y = Math.PI / 2;
    rightGlass.position.set(towerW / 2, y0 + floorH / 2 + 0.05, 0);
    towerGroup.add(frontGlass, backGlass, leftGlass, rightGlass);

    // Side Floor Level Directory Badge (F1..F5) mounted on west facade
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
    badgeMesh.position.set(-towerW / 2 - 3.1, y0 + floorH * 0.52, towerD / 2 - 0.5);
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
      part.position.set(dx, y0 + floorH / 2 + 0.05, 0);
      towerGroup.add(part);

      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.08, floorH - 0.3, 0.08), accentGlowMat);
      mul.position.set(dx, y0 + floorH / 2 + 0.05, towerD / 2 + 0.03);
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
      desk.position.set(rx, y0 + 0.24 + 0.41, 0.6);
      towerGroup.add(desk);

      const miniBoard = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.85), boardAccentMat);
      miniBoard.position.set(rx, y0 + 0.24 + 0.85, 0.6);
      towerGroup.add(miniBoard);

      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.9), chairMat);
      chair.position.set(rx, y0 + 0.24 + 0.62, -0.85);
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
      plaqueMesh.position.set(rx, y0 + floorH - plaqueH / 2 - 0.24, towerD / 2 + 0.14);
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
        avatarGrp.position.set(rx, y0 + 0.24, -0.35);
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
  // 5. ROOFTOP SKY-TERRACE, GLASS BALUSTRADE, GOLDEN SPIRE & NCU CROWN SIGN
  // ------------------------------------------------------------------------
  const roofY = baseH + totalH;
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(towerW + 1.6, 0.52, towerD + 1.6), steelMat);
  roofSlab.position.set(0, roofY + 0.26, 0);
  towerGroup.add(roofSlab);

  // Elevator penthouse cap
  const elevCap = new THREE.Mesh(new THREE.BoxGeometry(elevW + 0.4, 0.85, elevD + 0.4), steelMat);
  elevCap.position.set(elevX, roofY + 0.42, 0);
  towerGroup.add(elevCap);

  // Rooftop glass balustrade perimeter
  const railH = 1.1;
  const frontRail = new THREE.Mesh(new THREE.PlaneGeometry(towerW + 1.2, railH), outerGlassMat);
  frontRail.position.set(0, roofY + 0.52 + railH / 2, towerD / 2 + 0.72);
  const backRail = new THREE.Mesh(new THREE.PlaneGeometry(towerW + 1.2, railH), outerGlassMat);
  backRail.position.set(0, roofY + 0.52 + railH / 2, -towerD / 2 - 0.72);
  towerGroup.add(frontRail, backRail);

  const roofGold = new THREE.Mesh(new THREE.BoxGeometry(towerW + 1.7, 0.16, 0.18), goldGlowMat);
  roofGold.position.set(0, roofY + 0.54, towerD / 2 + 0.78);
  towerGroup.add(roofGold);

  // Architectural Rooftop Chess Spire
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 1.2, 12), steelMat);
  spireBase.position.set(0, roofY + 1.1, -2.5);
  const spireMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 5.2, 10), goldMat);
  spireMast.position.set(0, roofY + 4.1, -2.5);
  const spireBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), goldGlowMat);
  spireBeacon.position.set(0, roofY + 6.85, -2.5);
  towerGroup.add(spireBase, spireMast, spireBeacon);

  // Monumental NINTAVUR CHESS UNION Crown Signboard
  const crownTex = makeTowerCrownTexture(d.company || 'NINTAVUR CHESS UNION', (d.officials || []).length);
  crownTex.anisotropy = maxAnisotropy;
  const crownBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(24.8, 4.95),
    new THREE.MeshBasicMaterial({ map: crownTex })
  );
  crownBoard.position.set(0, roofY + 3.15, towerD / 2 + 0.28);
  towerGroup.add(crownBoard);
  tagPick(crownBoard, { type: 'tower_root' });

  return towerGroup;
}
