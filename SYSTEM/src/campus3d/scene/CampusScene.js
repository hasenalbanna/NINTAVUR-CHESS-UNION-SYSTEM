// ==========================================================================
// NINTAVUR CHESS UNION — ULTRA-SMOOTH 60FPS 3D GRASS CAMPUS
// - Grass Campus Floor + Stone Walkways + Trees & Lamps (Instanced = fast!)
// - LEFT SIDE: Monumental 20-Student Branch Walls (Name, Contact No, Percentage %)
// - RIGHT SIDE: 5-Floor Nintavur Chess Union Transparent Glass Tower
//   (Every room 100% transparent glass — reflects President, CEO & Coaches by Floor)
// ==========================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  disposeObject,
  ease,
  makeGrassTexture,
  makeStoneWalkwayTexture,
  makeWallHeaderTexture,
  makeStudentPlaqueTexture,
  makeEmptySlotPlaqueTexture,
  makeTowerCrownTexture,
  makeFloorBadgeTexture,
  makeTowerRoomPlaqueTexture
} from '../utils/three-helpers.js';

const WALL_START_X = -25;
const WALL_SPACING_X = 38.5;
const TOWER_X = 23;
const TOWER_Z = 0;

const TIME_PRESETS = {
  day: {
    bgTop: new THREE.Color(0x1d4ed8),
    bgMid: new THREE.Color(0x60a5fa),
    bgBot: new THREE.Color(0xe0f2fe),
    ambient: 1.55,
    keyIntensity: 2.15,
    keyColor: new THREE.Color(0xfffbeb),
    rimColor: new THREE.Color(0x93c5fd),
    rimIntensity: 0.65,
    fogColor: new THREE.Color(0xcbd5e1),
    fogDensity: 0.0011,
    wallBody: 0x132347,
    plinthColor: 0x0f172a,
    pillarColor: 0x1e3a6e,
    exposure: 1.06
  },
  sunset: {
    bgTop: new THREE.Color(0x16194a),
    bgMid: new THREE.Color(0x7c3468),
    bgBot: new THREE.Color(0xf98c48),
    ambient: 1.38,
    keyIntensity: 2.1,
    keyColor: new THREE.Color(0xffc994),
    rimColor: new THREE.Color(0xf59e0b),
    rimIntensity: 0.95,
    fogColor: new THREE.Color(0x4c2f4f),
    fogDensity: 0.0014,
    wallBody: 0x131c38,
    plinthColor: 0x0b1024,
    pillarColor: 0x1c274c,
    exposure: 1.1
  },
  night: {
    bgTop: new THREE.Color(0x030921),
    bgMid: new THREE.Color(0x0a1e4d),
    bgBot: new THREE.Color(0x133170),
    ambient: 1.4,
    keyIntensity: 1.95,
    keyColor: new THREE.Color(0xe0f2fe),
    rimColor: new THREE.Color(0x38bdf8),
    rimIntensity: 0.95,
    fogColor: new THREE.Color(0x06122e),
    fogDensity: 0.0014,
    wallBody: 0x0b1633,
    plinthColor: 0x060d21,
    pillarColor: 0x0f1f47,
    exposure: 1.14
  }
};

const SKY_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uBot;
  varying vec3 vWorldPos;
  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.85 + 0.15, 0.0, 1.0);
    vec3 col = mix(uBot, uMid, smoothstep(0.0, 0.32, h));
    col = mix(col, uTop, smoothstep(0.28, 0.90, h));
    gl_FragColor = vec4(col, 1.0);
  }
`;

export class CampusScene {
  constructor(host, handlers = {}) {
    this.host = host;
    this.h = handlers;
    this.data = null;
    this.pickables = [];
    this.studentNodes = new Map();
    this.officialNodes = new Map();
    this.branchNodes = new Map();
    this.floorNodes = new Map();
    this.wallNodes = [];
    this.activeWallIndex = 0;
    this._fly = null;
    this._disposed = false;
    this._hoveredMesh = null;
    this._lowQuality = false;
    this._initialFramed = false;
    this._wallBodyMeshes = [];
    this._plinthMeshes = [];
    this._pillarMeshes = [];
    this._awakeUntil = performance.now() + 900;

    const w = host.clientWidth || 960;
    const hgt = host.clientHeight || 620;
    if (w < 720) this._lowQuality = true;

    const initTheme = typeof document !== 'undefined'
      ? (document.documentElement.getAttribute('data-theme') || 'dark')
      : 'dark';
    this._timeMode = initTheme === 'dark' ? 'night' : 'day';

    // Direct WebGLRenderer (no heavy multi-pass bloom composer = zero input delay & 60fps)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this._lowQuality,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._lowQuality ? 1.0 : 1.25));
    this.renderer.setSize(w, hgt);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = TIME_PRESETS[this._timeMode].exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;outline:none;touch-action:none;';

    this._maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);

    const p = TIME_PRESETS[this._timeMode];
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(p.fogColor.getHex(), p.fogDensity);

    this.camera = new THREE.PerspectiveCamera(44, w / hgt, 0.5, 950);
    this.camera.position.set(-2, 16, 58);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(-2, 10.5, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.screenSpacePanning = true;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.025;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 280;
    this.controls.autoRotate = false;
    this.controls.update();

    this.controls.addEventListener('start', () => this.wake(2500));
    this.controls.addEventListener('change', () => this.wake(800));

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.staticGroup = new THREE.Group();
    this.dataGroup = new THREE.Group();
    this.scene.add(this.staticGroup, this.dataGroup);

    this._buildSkyAndLights();
    this._buildGrassCampusEnvironment();

    this._onResize = () => {
      this.resize();
      this.wake(600);
    };
    window.addEventListener('resize', this._onResize);
    this._ro = new ResizeObserver(this._onResize);
    this._ro.observe(host);

    this._isInView = true;
    this._io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          this._isInView = Boolean(entries[0]?.isIntersecting);
          if (this._isInView) this.wake(1000);
        }, { threshold: 0.02 })
      : null;
    if (this._io) this._io.observe(host);

    this._themeObs = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          const t = document.documentElement.getAttribute('data-theme') || 'dark';
          this.setTimeOfDay(t === 'dark' ? 'night' : 'day');
        })
      : null;
    if (this._themeObs) {
      this._themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    const el = this.renderer.domElement;
    this._isDragging = false;
    this._down = null;
    this._pendingMove = null;
    this._moveRaf = null;

    this._onDown = (e) => {
      this._down = { x: e.clientX, y: e.clientY };
      this.wake(2000);
    };
    this._onMove = (e) => {
      if (this._down && Math.hypot(e.clientX - this._down.x, e.clientY - this._down.y) >= 6) {
        this._isDragging = true;
        this.wake(1200);
        return;
      }
      if (this._isDragging) return;
      this._pendingMove = { clientX: e.clientX, clientY: e.clientY };
      if (!this._moveRaf) {
        this._moveRaf = requestAnimationFrame(() => {
          this._moveRaf = null;
          if (this._pendingMove && !this._isDragging) {
            this._pointerMove(this._pendingMove);
            this._pendingMove = null;
          }
        });
      }
    };
    this._onUp = (e) => {
      if (this._down && Math.hypot(e.clientX - this._down.x, e.clientY - this._down.y) < 6) {
        this._pointerClick(e);
      }
      this._down = null;
      this._isDragging = false;
      this.wake(1000);
    };
    this._onWheel = () => this.wake(1200);

    el.addEventListener('pointerdown', this._onDown);
    el.addEventListener('pointermove', this._onMove, { passive: true });
    el.addEventListener('wheel', this._onWheel, { passive: true });
    window.addEventListener('pointerup', this._onUp);
    el.addEventListener('pointerleave', () => {
      this._setHover(null);
      if (this.h.onHover) this.h.onHover(null);
    });

    this._clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    this._raf = requestAnimationFrame(this._loop);
  }

  wake(ms = 1200) {
    const target = performance.now() + ms;
    if (target > this._awakeUntil) this._awakeUntil = target;
  }

  _buildSkyAndLights() {
    const p = TIME_PRESETS[this._timeMode];
    this._skyUniforms = {
      uTop: { value: p.bgTop.clone() },
      uMid: { value: p.bgMid.clone() },
      uBot: { value: p.bgBot.clone() }
    };
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(480, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: this._skyUniforms,
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false
      })
    );
    this.scene.add(sky);

    this._hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x2d4f28, p.ambient);
    this.scene.add(this._hemiLight);

    this._keyLight = new THREE.DirectionalLight(p.keyColor.getHex(), p.keyIntensity);
    this._keyLight.position.set(28, 45, 52);
    this.scene.add(this._keyLight);

    this._rimLight = new THREE.DirectionalLight(p.rimColor.getHex(), p.rimIntensity);
    this._rimLight.position.set(-34, 24, -36);
    this.scene.add(this._rimLight);
  }

  /**
   * Lush Green Grass Campus Ground + Paved Stone Promenade + Trees & Lamps
   */
  _buildGrassCampusEnvironment() {
    disposeObject(this.staticGroup);
    this.staticGroup.clear();

    const isDark = this._timeMode === 'night';
    const grassTex = makeGrassTexture(isDark);
    grassTex.anisotropy = this._maxAnisotropy;

    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(640, 420),
      new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.92,
        metalness: 0.02
      })
    );
    grass.rotation.x = -Math.PI / 2;
    this.staticGroup.add(grass);

    // Paved Stone Campus Promenade connecting Left Branch Walls <-> Right NCU Glass Tower
    const stoneTex = makeStoneWalkwayTexture(isDark);
    stoneTex.anisotropy = this._maxAnisotropy;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.72,
      metalness: 0.06
    });

    const promenade = new THREE.Mesh(new THREE.BoxGeometry(280, 0.1, 14), stoneMat);
    promenade.position.set(-55, 0.05, 8.5);
    this.staticGroup.add(promenade);

    // Central Chess Courtyard connecting Left Walls & Right Glass Tower
    const centerPlaza = new THREE.Mesh(new THREE.BoxGeometry(16, 0.12, 18), stoneMat);
    centerPlaza.position.set(0, 0.06, 6.5);
    this.staticGroup.add(centerPlaza);

    // Golden Chess King Monument between Left Walls & Right NCU Tower
    const kingMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.72 });
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 2.1, 0.9, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    ped.position.set(0, 0.5, 5.5);
    const kBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.98, 2.8, 16), kingMat);
    kBody.position.set(0, 2.35, 5.5);
    const kCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.52, 0.72, 16), kingMat);
    kCrown.position.set(0, 4.05, 5.5);
    const kCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.88, 0.2), kingMat);
    kCrossV.position.set(0, 4.82, 5.5);
    const kCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.2, 0.2), kingMat);
    kCrossH.position.set(0, 4.96, 5.5);
    this.staticGroup.add(ped, kBody, kCrown, kCrossV, kCrossH);

    // Instanced Campus Trees (2 draw calls total)
    const treeCoords = [
      [-150, -28], [-115, -30], [-78, -28], [-42, -30], [-6, -28], [24, -30], [56, -26],
      [-140, 36], [-95, 42], [-50, 40], [0, 38], [46, 36], [66, 12], [64, -14]
    ];
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.35, 0.52, 3.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }),
      treeCoords.length
    );
    const crownInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.7, 1),
      new THREE.MeshStandardMaterial({ color: isDark ? 0x1f5129 : 0x2e6f38, roughness: 0.82 }),
      treeCoords.length
    );
    const dummy = new THREE.Object3D();
    treeCoords.forEach(([tx, tz], i) => {
      const sc = 0.88 + (i % 3) * 0.2;
      dummy.position.set(tx, 1.7 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 4.4 * sc, tz);
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    });
    this.staticGroup.add(trunkInst, crownInst);

    // Instanced Walkway Lamp Posts (2 draw calls total)
    const lampCoords = [[-96, 15], [-64, 15], [-32, 15], [-8, 15], [8, 15], [38, 15]];
    const poleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.11, 0.16, 4.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 }),
      lampCoords.length
    );
    const bulbInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.38, 10, 8),
      new THREE.MeshBasicMaterial({ color: isDark ? 0xfef08a : 0xfffbeb }),
      lampCoords.length
    );
    dummy.scale.set(1, 1, 1);
    lampCoords.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 2.4, lz);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, 4.95, lz);
      dummy.updateMatrix();
      bulbInst.setMatrixAt(i, dummy.matrix);
    });
    this.staticGroup.add(poleInst, bulbInst);
  }

  setTimeOfDay(mode) {
    if (mode === 'evening') mode = 'night';
    if (!TIME_PRESETS[mode] || mode === this._timeMode) return;
    this._timeMode = mode;
    const p = TIME_PRESETS[mode];

    this._skyUniforms.uTop.value.copy(p.bgTop);
    this._skyUniforms.uMid.value.copy(p.bgMid);
    this._skyUniforms.uBot.value.copy(p.bgBot);
    this._hemiLight.intensity = p.ambient;
    this._keyLight.color.copy(p.keyColor);
    this._keyLight.intensity = p.keyIntensity;
    this._rimLight.color.copy(p.rimColor);
    this._rimLight.intensity = p.rimIntensity;
    this.scene.fog.color.copy(p.fogColor);
    this.scene.fog.density = p.fogDensity;
    this.renderer.toneMappingExposure = p.exposure;

    this._wallBodyMeshes.forEach((m) => m.material.color.setHex(p.wallBody));
    this._plinthMeshes.forEach((m) => m.material.color.setHex(p.plinthColor));
    this._pillarMeshes.forEach((m) => m.material.color.setHex(p.pillarColor));
    this._buildGrassCampusEnvironment();
    this.wake(1000);
  }

  setLowQuality(low) {
    this._lowQuality = !!low;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._lowQuality ? 1.0 : 1.25));
    this.wake(600);
  }

  _clearData() {
    this.pickables = [];
    this.studentNodes.clear();
    this.officialNodes.clear();
    this.branchNodes.clear();
    this.floorNodes.clear();
    this.wallNodes = [];
    this._wallBodyMeshes = [];
    this._plinthMeshes = [];
    this._pillarMeshes = [];
    this._hoveredMesh = null;
    disposeObject(this.dataGroup);
    this.dataGroup.clear();
  }

  _tagPick(mesh, info) {
    mesh.userData.info = info;
    this.pickables.push(mesh);
  }

  setData(data) {
    this.data = data;
    this._rebuildSceneObjects();
    this.wake(1500);
  }

  _rebuildSceneObjects() {
    this._clearData();
    const d = this.data;
    if (!d) return;

    const walls = Array.isArray(d.walls) && d.walls.length > 0 ? d.walls : [];
    const p = TIME_PRESETS[this._timeMode];

    // 1. LEFT SIDE OF GRASS CAMPUS: Monumental 20-Student Branch Walls
    walls.forEach((wall, wIdx) => {
      const centerX = WALL_START_X - wIdx * WALL_SPACING_X;
      this._buildSingleBranchWall(wall, wIdx, centerX, p);
    });

    // 2. RIGHT SIDE OF GRASS CAMPUS: Nintavur Chess Union 5-Floor Transparent Glass Tower
    this._buildTransparentGlassTower(d);

    if (this.activeWallIndex >= walls.length) {
      this.activeWallIndex = Math.max(0, walls.length - 1);
    }

    if (!this._initialFramed) {
      this._initialFramed = true;
      this.setViewPreset('campus', true);
    }
  }

  /**
   * Builds 1 Big Monumental 20-Student Branch Wall on the Left Side of the Grass Campus
   */
  _buildSingleBranchWall(wall, wIdx, centerX, preset) {
    const g = new THREE.Group();
    g.position.set(centerX, 0, 0);
    this.dataGroup.add(g);

    const accentHex = wall.themeColor || '#38bdf8';
    const accentColor = new THREE.Color(accentHex);

    const wallWidth = 33.4;
    const wallHeight = 20.6;
    const wallDepth = 1.3;

    // Stone apron pad on the grass beneath the wall
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(wallWidth + 4.0, 0.12, 7.2),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
    );
    apron.position.set(0, 0.06, 1.8);
    g.add(apron);

    // Base Plinth
    const plinthMat = new THREE.MeshStandardMaterial({
      color: preset.plinthColor,
      roughness: 0.55,
      metalness: 0.25
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(wallWidth + 2.2, 0.85, 3.4), plinthMat);
    plinth.position.set(0, 0.425, 0.3);
    g.add(plinth);
    this._plinthMeshes.push(plinth);

    const ledBase = new THREE.Mesh(
      new THREE.BoxGeometry(wallWidth + 2.25, 0.12, 0.14),
      new THREE.MeshBasicMaterial({ color: accentColor })
    );
    ledBase.position.set(0, 0.86, 2.02);
    g.add(ledBase);

    // Main Big Wall Slab
    const wallBodyMat = new THREE.MeshStandardMaterial({
      color: preset.wallBody,
      roughness: 0.62,
      metalness: 0.18
    });
    const wallSlab = new THREE.Mesh(new THREE.BoxGeometry(wallWidth, wallHeight, wallDepth), wallBodyMat);
    wallSlab.position.set(0, 0.85 + wallHeight / 2, 0);
    g.add(wallSlab);
    this._wallBodyMeshes.push(wallSlab);

    // Flanking Columns
    const pillarMat = new THREE.MeshStandardMaterial({
      color: preset.pillarColor,
      roughness: 0.45,
      metalness: 0.32
    });
    [-wallWidth / 2 - 0.55, wallWidth / 2 + 0.55].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, wallHeight + 0.5, 2.0), pillarMat);
      pillar.position.set(px, 0.85 + (wallHeight + 0.5) / 2, 0.2);
      g.add(pillar);
      this._pillarMeshes.push(pillar);

      const vStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, wallHeight - 0.4, 0.14),
        new THREE.MeshBasicMaterial({ color: accentColor })
      );
      vStrip.position.set(px, 0.85 + wallHeight / 2, 1.24);
      g.add(vStrip);
    });

    // Top Cornice & Canopy
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(wallWidth + 2.6, 0.75, 2.8), pillarMat);
    cornice.position.set(0, 0.85 + wallHeight + 0.35, 0.45);
    g.add(cornice);
    this._pillarMeshes.push(cornice);

    const topGlow = new THREE.Mesh(
      new THREE.BoxGeometry(wallWidth + 2.62, 0.14, 0.16),
      new THREE.MeshBasicMaterial({ color: accentColor })
    );
    topGlow.position.set(0, 0.85 + wallHeight + 0.72, 1.86);
    g.add(topGlow);

    // Header Board
    const headerTex = makeWallHeaderTexture({
      title: wall.wallTitle || wall.branchName,
      filledCount: wall.filledCount,
      capacity: wall.capacity,
      avgPercentage: wall.avgPercentage,
      accentHex,
      isVirtualStarter: wall.isVirtualStarter
    });
    headerTex.anisotropy = this._maxAnisotropy;

    const headerFace = new THREE.Mesh(
      new THREE.PlaneGeometry(30.3, 3.48),
      new THREE.MeshBasicMaterial({ map: headerTex })
    );
    headerFace.position.set(0, 18.85, wallDepth / 2 + 0.18);
    g.add(headerFace);
    this._tagPick(headerFace, { type: 'wall', wall, wallIndex: wIdx });

    // 20 Student Plaques (5 × 4)
    const cols = 5;
    const cardW = 5.55;
    const cardH = 3.12;
    const stepX = 6.1;
    const stepY = 3.62;
    const topRowY = 14.35;

    const frameGeo = new THREE.BoxGeometry(cardW + 0.16, cardH + 0.16, 0.18);
    const faceGeo = new THREE.PlaneGeometry(cardW, cardH);

    for (let sIdx = 0; sIdx < 20; sIdx++) {
      const slot = wall.slots[sIdx] || { slotIndex: sIdx, slotNumber: sIdx + 1, student: null };
      const col = sIdx % cols;
      const row = Math.floor(sIdx / cols);
      const lx = (col - (cols - 1) / 2) * stepX;
      const ly = topRowY - row * stepY;

      const isFilled = Boolean(slot.student);
      const frameMat = new THREE.MeshStandardMaterial({
        color: isFilled ? 0x102a63 : 0x081330,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
        roughness: 0.4,
        metalness: 0.3
      });
      const frameMesh = new THREE.Mesh(frameGeo, frameMat);
      frameMesh.position.set(lx, ly, wallDepth / 2 + 0.1);
      g.add(frameMesh);

      const plaqueTex = isFilled
        ? makeStudentPlaqueTexture({
            slotNumber: slot.slotNumber,
            name: slot.student.name,
            contact: slot.student.contact,
            percentage: slot.student.percentage,
            accentHex,
            maxAnisotropy: this._maxAnisotropy
          })
        : makeEmptySlotPlaqueTexture({
            slotNumber: slot.slotNumber,
            accentHex,
            maxAnisotropy: this._maxAnisotropy
          });

      const faceMesh = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: plaqueTex }));
      faceMesh.position.set(lx, ly, wallDepth / 2 + 0.2);
      faceMesh.userData.frameMesh = frameMesh;
      g.add(faceMesh);

      const worldPos = new THREE.Vector3(centerX + lx, ly, wallDepth / 2 + 0.2);

      if (isFilled) {
        const payload = {
          type: 'student',
          student: slot.student,
          wall,
          wallIndex: wIdx,
          slotNumber: slot.slotNumber,
          worldPos
        };
        this._tagPick(faceMesh, payload);
        this._tagPick(frameMesh, payload);
        this.studentNodes.set(slot.student.id, { pos: worldPos, student: slot.student, wallIndex: wIdx, wall });
      } else {
        const emptyPayload = {
          type: 'empty_slot',
          wall,
          wallIndex: wIdx,
          slotNumber: slot.slotNumber,
          worldPos
        };
        this._tagPick(faceMesh, emptyPayload);
        this._tagPick(frameMesh, emptyPayload);
      }
    }

    const wallNode = {
      wallId: wall.wallId,
      branchId: wall.branchId,
      wallIndex: wIdx,
      centerX,
      pos: new THREE.Vector3(centerX, 10.6, 0),
      wall
    };
    this.wallNodes.push(wallNode);
    if (!this.branchNodes.has(wall.branchId)) {
      this.branchNodes.set(wall.branchId, wallNode);
    }
  }

  /**
   * Builds a stylized 3D Executive / Coach Avatar Figure inside a Transparent Tower Room
   */
  _buildTowerAvatar(isExecutive = false, accentHex = '#38bdf8') {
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

    // Tie / Executive Lapel Crest
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.46, 0.06), badgeMat);
    tie.position.set(0, 1.46, 0.31);
    fig.add(tie);

    return { group: fig, pickMeshes: [torso, head] };
  }

  /**
   * RIGHT SIDE OF GRASS CAMPUS:
   * NINTAVUR CHESS UNION 5-FLOOR TRANSPARENT GLASS HEADQUARTERS TOWER
   * Every single room on every floor is 100% transparent glass so President, CEO,
   * Union Officials, and Coaches are visible inside their assigned floor rooms!
   */
  _buildTransparentGlassTower(d) {
    const towerGroup = new THREE.Group();
    towerGroup.position.set(TOWER_X, 0, TOWER_Z);
    this.dataGroup.add(towerGroup);

    const towerW = 27.0;
    const towerD = 14.0;
    const floorH = 4.15;
    const numFloors = 5;
    const totalH = floorH * numFloors;
    const baseH = 0.7;

    // Paved Stone Tower Plaza Foundation
    const foundation = new THREE.Mesh(
      new THREE.BoxGeometry(towerW + 5.5, baseH, towerD + 6.0),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.25 })
    );
    foundation.position.set(0, baseH / 2, 0.5);
    towerGroup.add(foundation);

    // 4 Slim Structural Corner Steel Mullion Columns (leaves all 4 facades 100% open transparent glass!)
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 });
    const colGeo = new THREE.BoxGeometry(0.55, totalH + 0.6, 0.55);
    [
      [-towerW / 2, -towerD / 2],
      [towerW / 2, -towerD / 2],
      [-towerW / 2, towerD / 2],
      [towerW / 2, towerD / 2]
    ].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(colGeo, steelMat);
      col.position.set(cx, baseH + (totalH + 0.6) / 2, cz);
      towerGroup.add(col);
    });

    // Crystal-Clear Transparent Architectural Glass Material (depthWrite: false = zero occlusion of interior rooms!)
    const outerGlassMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.13,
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

    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x172554,
      roughness: 0.45,
      metalness: 0.25,
      transparent: true,
      opacity: 0.86
    });
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.42 });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
    const boardAccentMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const floors = Array.isArray(d.towerFloors) ? d.towerFloors : [];

    // Build Floors 1..5
    floors.forEach((fl) => {
      const fIdx = fl.floor - 1; // 0..4
      const y0 = baseH + fIdx * floorH;
      const accentColor = new THREE.Color(fl.accent || '#38bdf8');

      // Floor slab + glowing front edge LED trim
      const slab = new THREE.Mesh(new THREE.BoxGeometry(towerW + 0.4, 0.22, towerD + 0.4), slabMat);
      slab.position.set(0, y0 + 0.11, 0);
      towerGroup.add(slab);

      const frontRim = new THREE.Mesh(
        new THREE.BoxGeometry(towerW + 0.5, 0.14, 0.16),
        new THREE.MeshBasicMaterial({ color: accentColor })
      );
      frontRim.position.set(0, y0 + 0.18, towerD / 2 + 0.22);
      towerGroup.add(frontRim);

      // Exterior Transparent Glass Curtain Walls (Front, Back, Left, Right)
      const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerW - 0.5, floorH - 0.26), outerGlassMat);
      frontGlass.position.set(0, y0 + floorH / 2 + 0.05, towerD / 2);
      const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerW - 0.5, floorH - 0.26), outerGlassMat);
      backGlass.position.set(0, y0 + floorH / 2 + 0.05, -towerD / 2);
      const leftGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerD - 0.5, floorH - 0.26), outerGlassMat);
      leftGlass.rotation.y = Math.PI / 2;
      leftGlass.position.set(-towerW / 2, y0 + floorH / 2 + 0.05, 0);
      const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(towerD - 0.5, floorH - 0.26), outerGlassMat);
      rightGlass.rotation.y = Math.PI / 2;
      rightGlass.position.set(towerW / 2, y0 + floorH / 2 + 0.05, 0);
      towerGroup.add(frontGlass, backGlass, leftGlass, rightGlass);

      // Side Floor Level Directory Badge (F1..F5) mounted on left side of facade
      const badgeTex = makeFloorBadgeTexture({
        code: fl.code,
        title: fl.title,
        accent: fl.accent
      });
      badgeTex.anisotropy = this._maxAnisotropy;
      const badgeMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.62),
        new THREE.MeshBasicMaterial({ map: badgeTex })
      );
      badgeMesh.position.set(-towerW / 2 - 3.0, y0 + floorH * 0.52, towerD / 2 - 0.5);
      towerGroup.add(badgeMesh);
      this._tagPick(badgeMesh, { type: 'tower_floor', floorData: fl });

      // Transparent Interior Rooms across this Floor
      const rooms = fl.rooms || [];
      const roomCount = Math.max(2, rooms.length);
      const roomW = (towerW - 0.8) / roomCount;

      // Transparent Glass Partitions between rooms
      for (let div = 1; div < roomCount; div++) {
        const dx = -towerW / 2 + 0.4 + div * roomW;
        const part = new THREE.Mesh(new THREE.PlaneGeometry(towerD - 0.8, floorH - 0.35), innerGlassPartitionMat);
        part.rotation.y = Math.PI / 2;
        part.position.set(dx, y0 + floorH / 2 + 0.05, 0);
        towerGroup.add(part);

        // Slim glowing vertical glass mullion frame
        const mul = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, floorH - 0.3, 0.08),
          new THREE.MeshBasicMaterial({ color: accentColor })
        );
        mul.position.set(dx, y0 + floorH / 2 + 0.05, towerD / 2 + 0.02);
        towerGroup.add(mul);
      }

      // Furnish each Transparent Room (Desk + Chair + Ceiling Light + 3D Official/Coach Figure + Transom Nameplate)
      rooms.forEach((rm, rIdx) => {
        const rx = -towerW / 2 + 0.4 + roomW * (rIdx + 0.5);

        // Ceiling glowing LED panel inside room
        const ceilLight = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(4.2, roomW * 0.55), 1.8),
          new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide })
        );
        ceilLight.rotation.x = Math.PI / 2;
        ceilLight.position.set(rx, y0 + floorH - 0.06, 0);
        towerGroup.add(ceilLight);

        // Executive Desk inside transparent glass room
        const deskW = Math.min(3.6, roomW * 0.52);
        const desk = new THREE.Mesh(new THREE.BoxGeometry(deskW, 0.82, 1.5), deskMat);
        desk.position.set(rx, y0 + 0.22 + 0.41, 0.6);
        towerGroup.add(desk);

        // Mini Golden Chessboard on Executive Desk
        const miniBoard = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.85), boardAccentMat);
        miniBoard.position.set(rx, y0 + 0.22 + 0.85, 0.6);
        towerGroup.add(miniBoard);

        // Executive Chair behind desk
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.9), chairMat);
        chair.position.set(rx, y0 + 0.22 + 0.62, -0.85);
        towerGroup.add(chair);

        // Upper Glass Transom Suite Nameplate (positioned near top of room glass so interior & avatar stay 100% visible below!)
        const plaqueW = Math.min(6.2, roomW * 0.84);
        const plaqueH = plaqueW * (230 / 560);
        const plaqueTex = makeTowerRoomPlaqueTexture({
          roomNumber: rm.roomNumber,
          occupant: rm.occupant,
          suggestedPost: rm.suggestedPost,
          accent: fl.accent,
          maxAnisotropy: this._maxAnisotropy
        });
        const plaqueMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(plaqueW, plaqueH),
          new THREE.MeshBasicMaterial({ map: plaqueTex, transparent: true })
        );
        plaqueMesh.position.set(rx, y0 + floorH - plaqueH / 2 - 0.24, towerD / 2 + 0.12);
        towerGroup.add(plaqueMesh);

        // Clickable transparent room hitbox covering the room facade
        const roomHit = new THREE.Mesh(
          new THREE.BoxGeometry(roomW - 0.25, floorH - 0.35, 1.2),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        roomHit.position.set(rx, y0 + floorH / 2, towerD / 2 - 0.2);
        roomHit.userData.frameMesh = plaqueMesh;
        towerGroup.add(roomHit);

        const worldRoomPos = new THREE.Vector3(TOWER_X + rx, y0 + floorH * 0.5, TOWER_Z + towerD / 2);

        if (rm.occupant) {
          const { group: avatarGrp, pickMeshes } = this._buildTowerAvatar(rm.occupant.isExecutive, fl.accent);
          avatarGrp.position.set(rx, y0 + 0.22, -0.35);
          towerGroup.add(avatarGrp);

          const occPayload = {
            type: 'tower_occupant',
            occupant: rm.occupant,
            floorData: fl,
            room: rm,
            worldPos: worldRoomPos
          };
          this._tagPick(plaqueMesh, occPayload);
          this._tagPick(roomHit, occPayload);
          pickMeshes.forEach((m) => this._tagPick(m, occPayload));
          this.officialNodes.set(rm.occupant.id, { pos: worldRoomPos, occupant: rm.occupant, floor: fl.floor });
        } else {
          const vacPayload = {
            type: 'tower_vacant_room',
            floorData: fl,
            room: rm,
            worldPos: worldRoomPos
          };
          this._tagPick(plaqueMesh, vacPayload);
          this._tagPick(roomHit, vacPayload);
        }
      });

      this.floorNodes.set(fl.floor, {
        floor: fl.floor,
        pos: new THREE.Vector3(TOWER_X, y0 + floorH * 0.5, TOWER_Z),
        floorData: fl
      });
    });

    // Top Roof Slab + Glowing Gold Rim + Monumental NINTAVUR CHESS UNION Crown Sign
    const roofY = baseH + totalH;
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(towerW + 1.4, 0.5, towerD + 1.4), steelMat);
    roofSlab.position.set(0, roofY + 0.25, 0);
    towerGroup.add(roofSlab);

    const roofGold = new THREE.Mesh(
      new THREE.BoxGeometry(towerW + 1.5, 0.16, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    roofGold.position.set(0, roofY + 0.52, towerD / 2 + 0.72);
    towerGroup.add(roofGold);

    const crownTex = makeTowerCrownTexture(d.company || 'NINTAVUR CHESS UNION', (d.officials || []).length);
    crownTex.anisotropy = this._maxAnisotropy;
    const crownBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(24.5, 4.9),
      new THREE.MeshBasicMaterial({ map: crownTex })
    );
    crownBoard.position.set(0, roofY + 3.05, towerD / 2 + 0.25);
    towerGroup.add(crownBoard);
    this._tagPick(crownBoard, { type: 'tower_root' });
  }

  fly(pos, target, dur = 0.75) {
    this._fly = {
      t: 0,
      dur,
      p0: this.camera.position.clone(),
      p1: new THREE.Vector3(...pos),
      t0: this.controls.target.clone(),
      t1: new THREE.Vector3(...target)
    };
    this.wake(dur * 1000 + 800);
  }

  focusWallByIndex(idx, instant = false) {
    if (!this.wallNodes.length) return false;
    const clamped = Math.max(0, Math.min(this.wallNodes.length - 1, idx));
    this.activeWallIndex = clamped;
    const node = this.wallNodes[clamped];
    const aspect = Math.max(0.75, (this.host.clientWidth || 960) / Math.max(1, this.host.clientHeight || 620));
    const distForHeight = 23.8 / (2 * Math.tan(THREE.MathUtils.degToRad(22)));
    const distForWidth = (36.8 / aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(22)));
    const zDist = Math.max(distForHeight, distForWidth, 27.5);

    if (instant) {
      this.camera.position.set(node.centerX, 10.8, zDist);
      this.controls.target.set(node.centerX, 10.6, 0);
      this.controls.update();
      this.wake(800);
    } else {
      this.fly([node.centerX, 10.8, zDist], [node.centerX, 10.6, 0], 0.75);
    }
    return true;
  }

  focusTower(floorNum = null) {
    if (floorNum && this.floorNodes.has(Number(floorNum))) {
      const fn = this.floorNodes.get(Number(floorNum));
      this.fly([TOWER_X, fn.pos.y + 0.6, 26.5], [TOWER_X, fn.pos.y, 0], 0.75);
      return true;
    }
    this.fly([TOWER_X + 4, 13.5, 38], [TOWER_X - 1, 12.0, 0], 0.8);
    return true;
  }

  flyToOfficial(officialId) {
    const node = this.officialNodes.get(officialId);
    if (!node) return false;
    this.fly([node.pos.x, node.pos.y + 0.4, 19.5], [node.pos.x, node.pos.y, 0], 0.75);
    return true;
  }

  stepWall(delta) {
    if (!this.wallNodes.length) return false;
    const next = (this.activeWallIndex + delta + this.wallNodes.length) % this.wallNodes.length;
    return this.focusWallByIndex(next, false);
  }

  flyToWall(wallId) {
    const idx = this.wallNodes.findIndex((w) => w.wallId === wallId || w.branchId === wallId);
    if (idx < 0) return false;
    return this.focusWallByIndex(idx, false);
  }

  flyToBranch(branchId) {
    return this.flyToWall(branchId);
  }

  enterBranchPortal(branchId) {
    return this.flyToWall(branchId);
  }

  flyToStudent(studentId) {
    const node = this.studentNodes.get(studentId);
    if (!node) return false;
    this.activeWallIndex = node.wallIndex;
    this.fly([node.pos.x, node.pos.y, 12.2], [node.pos.x, node.pos.y, 0], 0.72);
    return true;
  }

  setViewPreset(preset, instant = false) {
    if (preset === 'campus' || preset === 'all') {
      // Frames BOTH the Left-Side Branch Wall(s) and the Right-Side 5-Floor Transparent NCU Glass Tower on the Grass Campus!
      const pos = [-2, 16.5, 62];
      const tgt = [-2, 11.2, 0];
      if (instant) {
        this.camera.position.set(...pos);
        this.controls.target.set(...tgt);
        this.controls.update();
        this.wake(1000);
      } else {
        this.fly(pos, tgt, 0.85);
      }
    } else if (preset === 'walls' || preset === 'front' || preset === 'students') {
      this.focusWallByIndex(this.activeWallIndex, instant);
    } else if (preset === 'tower' || preset === 'branches') {
      this.focusTower();
    } else if (preset === 'top') {
      this.fly([-2, 92, 24], [-2, 6, 0], 0.85);
    }
  }

  zoomBy(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    offset.setLength(nextLen);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
    this.wake(800);
  }

  _setHover(mesh) {
    if (this._hoveredMesh === mesh) return;
    if (this._hoveredMesh) {
      const prevFrame = this._hoveredMesh.userData?.frameMesh || this._hoveredMesh;
      if (prevFrame?.material?.emissive) {
        prevFrame.material.emissive.setHex(0x000000);
        prevFrame.material.emissiveIntensity = 0;
      }
      prevFrame.scale.set(1, 1, 1);
      if (this._hoveredMesh !== prevFrame) this._hoveredMesh.scale.set(1, 1, 1);
    }
    this._hoveredMesh = mesh;
    if (mesh) {
      const frame = mesh.userData?.frameMesh || mesh;
      if (frame?.material?.emissive) {
        frame.material.emissive.setHex(0x38bdf8);
        frame.material.emissiveIntensity = 0.6;
      }
      frame.scale.set(1.025, 1.025, 1.04);
      if (mesh !== frame) mesh.scale.set(1.025, 1.025, 1);
    }
    this.wake(350);
  }

  _pickHit(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    return hits.length ? hits[0] : null;
  }

  _pointerMove(e) {
    const hit = this._pickHit(e);
    const info = hit ? hit.object.userData.info : null;
    this.renderer.domElement.style.cursor = info ? 'pointer' : 'grab';
    this._setHover(hit ? hit.object : null);
    if (this.h.onHover) this.h.onHover(info, e.clientX, e.clientY);
  }

  _pointerClick(e) {
    const hit = this._pickHit(e);
    if (!hit || !hit.object.userData.info) return;
    if (this.h.onClick) this.h.onClick(hit.object.userData.info);
  }

  resize() {
    if (this._disposed) return;
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _loop() {
    if (this._disposed) return;
    if (!this.host.isConnected) {
      this.dispose();
      return;
    }
    this._raf = requestAnimationFrame(this._loop);
    if (document.hidden || !this._isInView) return;

    const now = performance.now();
    if (!this._fly && !this._isDragging && now > this._awakeUntil) {
      return; // Demand-driven sleep when completely stationary = 0% idle GPU & instant 60fps wakeup!
    }

    const dt = Math.min(this._clock.getDelta(), 0.05);

    if (this._fly) {
      const f = this._fly;
      f.t += dt / f.dur;
      const k = ease(Math.min(1, f.t));
      this.camera.position.lerpVectors(f.p0, f.p1, k);
      this.controls.target.lerpVectors(f.t0, f.t1, k);
      if (f.t >= 1) this._fly = null;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._moveRaf) cancelAnimationFrame(this._moveRaf);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointerup', this._onUp);
    if (this._ro) this._ro.disconnect();
    if (this._io) this._io.disconnect();
    if (this._themeObs) this._themeObs.disconnect();
    try { this.controls.dispose(); } catch (_) {}
    disposeObject(this.staticGroup);
    disposeObject(this.dataGroup);
    try { this.renderer.dispose(); } catch (_) {}
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
