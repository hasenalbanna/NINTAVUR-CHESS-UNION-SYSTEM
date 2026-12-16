// ==========================================================================
// NINTAVUR CHESS UNION — 3D VERSAILLES ROYAL CHESS PALACE SCENE
// - Single Main Building: Cutaway Versailles Royal Chess Palace at (0, 0, 0)
// - Central Round Council Table: Seated 3D Officials, CEO, President & Coaches
// - 8 Branch Classrooms (4 West + 4 East): Seated 3D Students per Branch
// - Interactive Rideable 3D Royal Horse inside the Palace (Auto-Tour + WASD)
// ==========================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  disposeObject,
  ease,
  makeGrassTexture,
  makeStoneWalkwayTexture
} from '../utils/three-helpers.js';
import {
  createHeadquartersBuilding,
  populatePalacePeople,
  createPalaceHorse,
  HQ_X,
  HQ_Z,
  HQ_VIEW,
  COUNCIL_VIEW,
  SAFA_VIEW
} from './HeadquartersBuilding.js';

const TIME_PRESETS = {
  day: {
    bgTop: new THREE.Color(0x1d4ed8),
    bgMid: new THREE.Color(0x60a5fa),
    bgBot: new THREE.Color(0xe0f2fe),
    ambient: 1.6,
    keyIntensity: 2.2,
    keyColor: new THREE.Color(0xfffbeb),
    rimColor: new THREE.Color(0x93c5fd),
    rimIntensity: 0.7,
    fogColor: new THREE.Color(0xcbd5e1),
    fogDensity: 0.001,
    exposure: 1.06
  },
  sunset: {
    bgTop: new THREE.Color(0x16194a),
    bgMid: new THREE.Color(0x7c3468),
    bgBot: new THREE.Color(0xf98c48),
    ambient: 1.4,
    keyIntensity: 2.15,
    keyColor: new THREE.Color(0xffc994),
    rimColor: new THREE.Color(0xf59e0b),
    rimIntensity: 0.95,
    fogColor: new THREE.Color(0x4c2f4f),
    fogDensity: 0.0013,
    exposure: 1.1
  },
  night: {
    bgTop: new THREE.Color(0x030921),
    bgMid: new THREE.Color(0x0a1e4d),
    bgBot: new THREE.Color(0x133170),
    ambient: 1.45,
    keyIntensity: 2.0,
    keyColor: new THREE.Color(0xe0f2fe),
    rimColor: new THREE.Color(0x38bdf8),
    rimIntensity: 0.95,
    fogColor: new THREE.Color(0x06122e),
    fogDensity: 0.0013,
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

const HORSE_HOME_POS = new THREE.Vector3(HQ_X, 0.08, HQ_Z + 37.5);
const HORSE_HOME_YAW = Math.PI; // Facing -Z toward the Versailles Golden Gate & Palace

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
    this._awakeUntil = performance.now() + 1200;

    // Horse ride state
    this._ridingHorse = false;
    this._horseAutoTour = true;
    this._horseTourT = 0;
    this._horsePhase = 0;
    this._horseYaw = HORSE_HOME_YAW;
    this._horseSteer = { forward: false, back: false, left: false, right: false };
    this._horseCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(HQ_X + 0, 0.08, HQ_Z + 37.5),
        new THREE.Vector3(HQ_X + 0, 0.25, HQ_Z + 28.0),
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z + 18.5),
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z + 11.2),
        new THREE.Vector3(HQ_X + 12.6, 0.44, HQ_Z + 9.2),
        new THREE.Vector3(HQ_X + 12.6, 0.44, HQ_Z - 14.5),
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z - 16.5),
        new THREE.Vector3(HQ_X - 12.6, 0.44, HQ_Z - 14.5),
        new THREE.Vector3(HQ_X - 12.6, 0.44, HQ_Z + 9.2),
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z + 11.2),
        new THREE.Vector3(HQ_X + 0, 0.25, HQ_Z + 27.0)
      ],
      true,
      'catmullrom',
      0.35
    );

    const w = host.clientWidth || 960;
    const hgt = host.clientHeight || 620;
    if (w < 720) this._lowQuality = true;

    const initTheme = typeof document !== 'undefined'
      ? (document.documentElement.getAttribute('data-theme') || 'dark')
      : 'dark';
    this._timeMode = initTheme === 'dark' ? 'night' : 'day';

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

    this.camera = new THREE.PerspectiveCamera(44, w / hgt, 0.4, 950);
    this.camera.position.set(...HQ_VIEW.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...HQ_VIEW.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.screenSpacePanning = true;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.025;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 210;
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
    this._buildPalaceGrounds();

    // Sole Main Building: Versailles Royal Chess Palace
    this._hq = createHeadquartersBuilding({ maxAnisotropy: this._maxAnisotropy });
    this.scene.add(this._hq.group);

    // Interactive Rideable 3D Royal Horse prominently standing in front of the Versailles Gate
    this._horse = createPalaceHorse();
    this._horse.group.position.copy(HORSE_HOME_POS);
    this._horse.group.rotation.y = HORSE_HOME_YAW;
    this._horse.group.scale.setScalar(1.38);
    this.scene.add(this._horse.group);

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

    // Keyboard controls for riding the Royal Horse
    this._onKeyDown = (e) => {
      if (!this._ridingHorse) return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        this.stopHorseRide();
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') { this._horseSteer.forward = true; this._horseAutoTour = false; e.preventDefault(); }
      else if (k === 's' || e.key === 'ArrowDown') { this._horseSteer.back = true; this._horseAutoTour = false; e.preventDefault(); }
      else if (k === 'a' || e.key === 'ArrowLeft') { this._horseSteer.left = true; this._horseAutoTour = false; e.preventDefault(); }
      else if (k === 'd' || e.key === 'ArrowRight') { this._horseSteer.right = true; this._horseAutoTour = false; e.preventDefault(); }
    };
    this._onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') this._horseSteer.forward = false;
      else if (k === 's' || e.key === 'ArrowDown') this._horseSteer.back = false;
      else if (k === 'a' || e.key === 'ArrowLeft') this._horseSteer.left = false;
      else if (k === 'd' || e.key === 'ArrowRight') this._horseSteer.right = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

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

    this._hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x2d4f28, p.ambient);
    this.scene.add(this._hemiLight);

    this._keyLight = new THREE.DirectionalLight(p.keyColor.getHex(), p.keyIntensity);
    this._keyLight.position.set(32, 52, 48);
    this.scene.add(this._keyLight);

    this._rimLight = new THREE.DirectionalLight(p.rimColor.getHex(), p.rimIntensity);
    this._rimLight.position.set(-36, 26, -34);
    this.scene.add(this._rimLight);
  }

  /**
   * Lush Versailles Estate Gardens, Grand Approach Boulevard, Perimeter Trees & Golden Lamps
   */
  _buildPalaceGrounds() {
    disposeObject(this.staticGroup);
    this.staticGroup.clear();

    const isDark = this._timeMode === 'night';
    const grassTex = makeGrassTexture(isDark);
    grassTex.anisotropy = this._maxAnisotropy;

    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 420),
      new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.92,
        metalness: 0.02
      })
    );
    grass.rotation.x = -Math.PI / 2;
    this.staticGroup.add(grass);

    // Grand Royal Approach Avenue leading up to the Versailles Golden Gate
    const stoneTex = makeStoneWalkwayTexture(isDark);
    stoneTex.anisotropy = this._maxAnisotropy;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.72,
      metalness: 0.06
    });
    const avenue = new THREE.Mesh(new THREE.BoxGeometry(18, 0.05, 42), stoneMat);
    avenue.position.set(HQ_X, 0.025, HQ_Z + 52);
    this.staticGroup.add(avenue);

    // Instanced Perimeter Estate Trees (cleanly outside Head Office, Safa Hall & all West/East Branch Pavilions)
    const treeCoords = [
      [-78, -76], [-45, -78], [0, -79], [45, -78], [78, -76],
      [-78, -48], [-78, -18], [-78, 12], [-72, 38], [-44, 48], [-18, 54],
      [78, -48], [78, -18], [78, 12], [72, 38], [44, 48], [18, 54]
    ];
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.35, 0.52, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }),
      treeCoords.length
    );
    const crownInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.8, 1),
      new THREE.MeshStandardMaterial({ color: isDark ? 0x1f5129 : 0x2e6f38, roughness: 0.82 }),
      treeCoords.length
    );
    const dummy = new THREE.Object3D();
    treeCoords.forEach(([tx, tz], i) => {
      const sc = 0.9 + (i % 3) * 0.18;
      dummy.position.set(tx, 1.8 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 4.6 * sc, tz);
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    });
    this.staticGroup.add(trunkInst, crownInst);

    // Instanced Versailles Avenue Lamp Posts along the Royal Approach
    const lampCoords = [[-10.5, 42], [10.5, 42], [-10.5, 56], [10.5, 56]];
    const poleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.11, 0.16, 4.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 }),
      lampCoords.length
    );
    const bulbInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.4, 10, 8),
      new THREE.MeshBasicMaterial({ color: isDark ? 0xfef08a : 0xfffbeb }),
      lampCoords.length
    );
    dummy.scale.set(1, 1, 1);
    lampCoords.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 2.4, lz);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, 5.0, lz);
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

    this._buildPalaceGrounds();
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

    // Populate Versailles Royal Palace with Seated 3D Officials/Coaches + Seated Branch Students
    populatePalacePeople({
      parentGroup: this.dataGroup,
      layout: this._hq,
      data: d,
      maxAnisotropy: this._maxAnisotropy,
      tagPick: (m, info) => this._tagPick(m, info),
      officialNodes: this.officialNodes,
      studentNodes: this.studentNodes,
      branchNodes: this.branchNodes,
      highlightStudentId: d.highlightStudentId || '',
      privacyMode: Boolean(d.privacyMode)
    });

    // Build wallNodes mirror from branchNodes so branch selector / stepping works seamlessly
    this.wallNodes = Array.from(this.branchNodes.values()).map((bn, idx) => ({
      wallId: bn.branchId,
      branchId: bn.branchId,
      wallIndex: idx,
      isSafaHall: Boolean(bn.isSafaHall),
      isPavilion: Boolean(bn.isPavilion),
      pos: bn.pos,
      side: bn.side,
      branch: bn.branch
    }));

    // Always keep the Interactive Royal Horse clickable!
    if (this._horse?.pickMeshes) {
      this._horse.pickMeshes.forEach((m) => this._tagPick(m, { type: 'palace_horse' }));
    }

    if (this.activeWallIndex >= this.wallNodes.length) {
      this.activeWallIndex = Math.max(0, this.wallNodes.length - 1);
    }

    if (!this._initialFramed) {
      this._initialFramed = true;
      this.setViewPreset('campus', true);
    }
  }

  // ---------- Interactive Horse Riding Controller ----------

  startHorseRide() {
    if (this._ridingHorse) return;
    this._ridingHorse = true;
    this._horseAutoTour = true;
    this._horseTourT = 0.0;
    this._fly = null;
    this.controls.enabled = false;
    if (this._horse?.prompt) this._horse.prompt.visible = false;
    if (this._horse?.ring) this._horse.ring.visible = false;
    if (this.h.onHorseRideChange) this.h.onHorseRideChange(true, this._horseAutoTour);
    this.wake(2000);
  }

  stopHorseRide() {
    if (!this._ridingHorse) return;
    this._ridingHorse = false;
    this._horseSteer = { forward: false, back: false, left: false, right: false };
    this.controls.enabled = true;
    if (this._horse) {
      this._horse.resetPose();
      if (this._horse.prompt) this._horse.prompt.visible = true;
      if (this._horse.ring) this._horse.ring.visible = true;
    }
    if (this.h.onHorseRideChange) this.h.onHorseRideChange(false, false);
    this.setViewPreset('campus', false);
  }

  toggleHorseRide() {
    if (this._ridingHorse) this.stopHorseRide();
    else this.startHorseRide();
  }

  setHorseSteer(control, pressed) {
    if (control === 'auto') {
      if (!this._ridingHorse) this.startHorseRide();
      this._horseAutoTour = true;
      this._horseSteer = { forward: false, back: false, left: false, right: false };
      if (this.h.onHorseRideChange) this.h.onHorseRideChange(true, true);
      return;
    }
    if (control in this._horseSteer) {
      if (pressed) {
        if (!this._ridingHorse) this.startHorseRide();
        this._horseAutoTour = false;
        if (this.h.onHorseRideChange) this.h.onHorseRideChange(true, false);
      }
      this._horseSteer[control] = Boolean(pressed);
    }
  }

  _updateHorseRide(dt) {
    if (!this._horse) return;
    const hg = this._horse.group;
    let speedFactor = 0;

    if (this._horseAutoTour) {
      this._horseTourT = (this._horseTourT + dt * 0.042) % 1;
      const pos = this._horseCurve.getPointAt(this._horseTourT);
      const ahead = this._horseCurve.getPointAt((this._horseTourT + 0.015) % 1);
      hg.position.copy(pos);
      this._horseYaw = Math.atan2(ahead.x - pos.x, ahead.z - pos.z);
      hg.rotation.y = this._horseYaw;
      speedFactor = 1.0;
    } else {
      const turnSpeed = 2.05;
      const moveSpeed = 9.5;
      if (this._horseSteer.left) this._horseYaw += turnSpeed * dt;
      if (this._horseSteer.right) this._horseYaw -= turnSpeed * dt;
      let dir = 0;
      if (this._horseSteer.forward) dir += 1;
      if (this._horseSteer.back) dir -= 0.65;
      if (dir !== 0) {
        const nx = hg.position.x + Math.sin(this._horseYaw) * moveSpeed * dir * dt;
        const nz = hg.position.z + Math.cos(this._horseYaw) * moveSpeed * dir * dt;
        hg.position.x = THREE.MathUtils.clamp(nx, HQ_X - 72, HQ_X + 72);
        hg.position.z = THREE.MathUtils.clamp(nz, HQ_Z - 72, HQ_Z + 46);
        speedFactor = Math.abs(dir);
      }
      hg.rotation.y = this._horseYaw;
    }

    if (speedFactor > 0.05) {
      this._horsePhase += dt * (8.5 * speedFactor);
      this._horse.animateGait(this._horsePhase, speedFactor);
    } else {
      this._horse.resetPose();
    }

    // Smooth horseback rider camera trailing behind & above the saddle
    const sinY = Math.sin(this._horseYaw);
    const cosY = Math.cos(this._horseYaw);
    const desiredCam = new THREE.Vector3(
      hg.position.x - sinY * 5.2,
      hg.position.y + 3.7,
      hg.position.z - cosY * 5.2
    );
    const lookTarget = new THREE.Vector3(
      hg.position.x + sinY * 9.5,
      hg.position.y + 2.0,
      hg.position.z + cosY * 9.5
    );
    this.camera.position.lerp(desiredCam, Math.min(1, dt * 6.5));
    this.controls.target.lerp(lookTarget, Math.min(1, dt * 8.0));
    this.camera.lookAt(this.controls.target);
  }

  // ---------- Camera Navigation ----------

  fly(pos, target, dur = 0.78) {
    if (this._ridingHorse) {
      this._ridingHorse = false;
      this.controls.enabled = true;
      if (this._horse) {
        this._horse.resetPose();
        if (this._horse.prompt) this._horse.prompt.visible = true;
        if (this._horse.ring) this._horse.ring.visible = true;
      }
      if (this.h.onHorseRideChange) this.h.onHorseRideChange(false, false);
    }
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
    if (!this.wallNodes.length) {
      this.setViewPreset('campus', instant);
      return false;
    }
    const clamped = Math.max(0, Math.min(this.wallNodes.length - 1, idx));
    this.activeWallIndex = clamped;
    const node = this.wallNodes[clamped];
    if (node.isSafaHall) {
      if (instant) {
        this.camera.position.set(...SAFA_VIEW.pos);
        this.controls.target.set(...SAFA_VIEW.target);
        this.controls.update();
        this.wake(800);
      } else {
        this.fly(SAFA_VIEW.pos, SAFA_VIEW.target, 0.8);
      }
      return true;
    }
    if (node.isPavilion) {
      const camPos = [node.pos.x, 22, node.pos.z + 24];
      const tgtPos = [node.pos.x, 1.4, node.pos.z];
      if (instant) {
        this.camera.position.set(...camPos);
        this.controls.target.set(...tgtPos);
        this.controls.update();
        this.wake(800);
      } else {
        this.fly(camPos, tgtPos, 0.78);
      }
      return true;
    }
    const side = node.side || (node.pos.x < 0 ? -1 : 1);
    const camPos = [node.pos.x + side * 6.5, 13.5, node.pos.z + 10.5];
    const tgtPos = [node.pos.x, 1.4, node.pos.z];
    if (instant) {
      this.camera.position.set(...camPos);
      this.controls.target.set(...tgtPos);
      this.controls.update();
      this.wake(800);
    } else {
      this.fly(camPos, tgtPos, 0.75);
    }
    return true;
  }

  focusTower() {
    this.fly(COUNCIL_VIEW.pos, COUNCIL_VIEW.target, 0.8);
    return true;
  }

  flyToOfficial(officialId) {
    const node = this.officialNodes.get(officialId);
    if (!node) return false;
    const dirX = node.pos.x - HQ_X;
    const dirZ = node.pos.z - (HQ_Z - 3);
    const len = Math.max(0.1, Math.hypot(dirX, dirZ));
    const camPos = [
      node.pos.x + (dirX / len) * 6.8,
      7.2,
      node.pos.z + (dirZ / len) * 6.8 + 2.2
    ];
    this.fly(camPos, [node.pos.x, 1.6, node.pos.z], 0.75);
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
    if (typeof node.roomIndex === 'number') this.activeWallIndex = node.roomIndex;
    this.fly([node.pos.x, 8.2, node.pos.z + 7.5], [node.pos.x, 1.4, node.pos.z], 0.72);
    return true;
  }

  setViewPreset(preset, instant = false) {
    if (preset === 'horse') {
      this.startHorseRide();
      return;
    }
    if (preset === 'campus' || preset === 'all' || preset === 'hq' || preset === 'headquarters' || preset === 'palace') {
      if (instant) {
        this.camera.position.set(...HQ_VIEW.pos);
        this.controls.target.set(...HQ_VIEW.target);
        this.controls.update();
        this.wake(1000);
      } else {
        this.fly(HQ_VIEW.pos, HQ_VIEW.target, 0.85);
      }
    } else if (preset === 'council' || preset === 'tower' || preset === 'officials') {
      if (instant) {
        this.camera.position.set(...COUNCIL_VIEW.pos);
        this.controls.target.set(...COUNCIL_VIEW.target);
        this.controls.update();
        this.wake(1000);
      } else {
        this.fly(COUNCIL_VIEW.pos, COUNCIL_VIEW.target, 0.8);
      }
    } else if (preset === 'safa') {
      if (instant) {
        this.camera.position.set(...SAFA_VIEW.pos);
        this.controls.target.set(...SAFA_VIEW.target);
        this.controls.update();
        this.wake(1000);
      } else {
        this.fly(SAFA_VIEW.pos, SAFA_VIEW.target, 0.8);
      }
    } else if (preset === 'rooms' || preset === 'walls' || preset === 'front' || preset === 'students' || preset === 'branches') {
      this.focusWallByIndex(this.activeWallIndex, instant);
    } else if (preset === 'top') {
      this.fly([HQ_X, 82, HQ_Z + 16], [HQ_X, 0, HQ_Z - 2], 0.85);
    }
  }

  zoomBy(factor) {
    if (this._ridingHorse) return;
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
    }
    this._hoveredMesh = mesh;
    if (mesh) {
      const frame = mesh.userData?.frameMesh || mesh;
      if (frame?.material?.emissive) {
        frame.material.emissive.setHex(0xfbbf24);
        frame.material.emissiveIntensity = 0.45;
      }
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
    if (!this._ridingHorse && !this._fly && !this._isDragging && now > this._awakeUntil) {
      return;
    }

    const dt = Math.min(this._clock.getDelta(), 0.05);

    if (this._ridingHorse) {
      this._updateHorseRide(dt);
    } else {
      if (this._fly) {
        const f = this._fly;
        f.t += dt / f.dur;
        const k = ease(Math.min(1, f.t));
        this.camera.position.lerpVectors(f.p0, f.p1, k);
        this.controls.target.lerpVectors(f.t0, f.t1, k);
        if (f.t >= 1) this._fly = null;
      }
      this.controls.update();
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._moveRaf) cancelAnimationFrame(this._moveRaf);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    if (this._ro) this._ro.disconnect();
    if (this._io) this._io.disconnect();
    if (this._themeObs) this._themeObs.disconnect();
    try { this.controls.dispose(); } catch (_) {}
    disposeObject(this.staticGroup);
    disposeObject(this.dataGroup);
    if (this._horse?.group) disposeObject(this._horse.group);
    try { this._hq?.dispose?.(); } catch (_) {}
    try { this.renderer.dispose(); } catch (_) {}
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
