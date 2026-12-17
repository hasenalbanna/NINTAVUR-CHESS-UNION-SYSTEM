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
  // Beautiful Morning Sunrise over Frozen Mountains
  day: {
    bgTop: new THREE.Color(0x1e3a8a),
    bgMid: new THREE.Color(0xf97316),
    bgBot: new THREE.Color(0xfef08a),
    ambient: 1.55,
    keyIntensity: 2.35,
    keyColor: new THREE.Color(0xffedd5),
    rimColor: new THREE.Color(0xfbbf24),
    rimIntensity: 0.95,
    fogColor: new THREE.Color(0xfde68a),
    fogDensity: 0.00085,
    exposure: 1.08,
    showSunrise: true,
    showPartyLights: false
  },
  // Crisp Frozen Winter Frost Daylight
  sunset: {
    bgTop: new THREE.Color(0x0284c7),
    bgMid: new THREE.Color(0x7dd3fc),
    bgBot: new THREE.Color(0xf0f9ff),
    ambient: 1.7,
    keyIntensity: 2.25,
    keyColor: new THREE.Color(0xf8fafc),
    rimColor: new THREE.Color(0x93c5fd),
    rimIntensity: 0.85,
    fogColor: new THREE.Color(0xe0f2fe),
    fogDensity: 0.0008,
    exposure: 1.06,
    showSunrise: false,
    showPartyLights: false
  },
  // Evening Yellow-Lights Chess Party under Arctic Twilight
  night: {
    bgTop: new THREE.Color(0x03071e),
    bgMid: new THREE.Color(0x0f172a),
    bgBot: new THREE.Color(0x1e293b),
    ambient: 1.15,
    keyIntensity: 1.55,
    keyColor: new THREE.Color(0xfef08a),
    rimColor: new THREE.Color(0xf59e0b),
    rimIntensity: 1.15,
    fogColor: new THREE.Color(0x0b132b),
    fogDensity: 0.00115,
    exposure: 1.18,
    showSunrise: false,
    showPartyLights: true
  }
};

function makeFrozenSnowTexture(mode = 'day') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  const isNight = mode === 'night';
  const isSunrise = mode === 'day';
  g.fillStyle = isNight ? '#1e293b' : (isSunrise ? '#f1f5f9' : '#e8f4fc');
  g.fillRect(0, 0, 512, 512);

  // Soft glacial snow drifts & icy frost patches
  for (let i = 0; i < 42; i++) {
    const x = (i * 97) % 512;
    const y = (i * 173) % 512;
    const r = 34 + (i % 5) * 18;
    const grad = g.createRadialGradient(x, y, 4, x, y, r);
    if (isNight) {
      grad.addColorStop(0, 'rgba(148, 197, 255, 0.22)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    } else if (isSunrise) {
      grad.addColorStop(0, i % 2 === 0 ? 'rgba(254, 243, 199, 0.48)' : 'rgba(186, 230, 253, 0.42)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    } else {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
      grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    }
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // Sparkling ice crystals
  g.fillStyle = isNight ? 'rgba(224, 242, 254, 0.28)' : 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 180; i++) {
    const sx = (i * 53 + 17) % 512;
    const sy = (i * 109 + 31) % 512;
    g.fillRect(sx, sy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

    // Horse ride state (supports ground trot, Pegasus Flying, 360 joystick & swipe look!)
    this._ridingHorse = false;
    this._horseFlying = false;
    this._horseFlyAlt = 0;
    this._horseAutoTour = true;
    this._horseTourT = 0;
    this._horsePhase = 0;
    this._horseYaw = HORSE_HOME_YAW;
    this._rideCamYaw = HORSE_HOME_YAW;
    this._rideCamPitch = 0.28;
    this._lastLookSwipeAt = 0;
    this._cssLandscape = false;
    this._horseJoy = { x: 0, y: 0 };
    this._horseSteer = { forward: false, back: false, left: false, right: false };
    this._horseStopName = '';
    this._horseCurve = new THREE.CatmullRomCurve3(
      [
        // 1. Grand Entrance & Versailles Golden Gate
        new THREE.Vector3(HQ_X + 0, 0.08, HQ_Z + 37.5),
        new THREE.Vector3(HQ_X + 0, 0.25, HQ_Z + 26.5),
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z + 16.5),
        // 2. Central Round Council Table & East Head Office Classrooms
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z + 10.5),
        new THREE.Vector3(HQ_X + 12.6, 0.44, HQ_Z + 8.5),
        new THREE.Vector3(HQ_X + 12.6, 0.44, HQ_Z - 14.5),
        // 3. East Wing Pavilions: GAZZALY CHESS UNION & ARAFA CHESS UNION
        new THREE.Vector3(HQ_X + 35.5, 0.12, HQ_Z + 4.0),
        new THREE.Vector3(HQ_X + 45.5, 0.44, HQ_Z + 4.0),
        new THREE.Vector3(HQ_X + 36.5, 0.12, HQ_Z - 10.0),
        new THREE.Vector3(HQ_X + 45.5, 0.44, HQ_Z - 24.0),
        new THREE.Vector3(HQ_X + 36.5, 0.12, HQ_Z - 38.0),
        // 4. SAFA CHESS UNION (100-Seat Grand Hall behind Head Office)
        new THREE.Vector3(HQ_X + 0, 0.25, HQ_Z - 26.0),
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z - 38.0),
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z - 57.5),
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z - 36.0),
        // 5. West Wing Pavilions: MAZHAR, MATHINA & ASHRAQIAN CHESS UNION
        new THREE.Vector3(HQ_X - 36.5, 0.12, HQ_Z - 52.0),
        new THREE.Vector3(HQ_X - 45.5, 0.44, HQ_Z - 52.0),
        new THREE.Vector3(HQ_X - 36.5, 0.12, HQ_Z - 38.0),
        new THREE.Vector3(HQ_X - 45.5, 0.44, HQ_Z - 24.0),
        new THREE.Vector3(HQ_X - 36.5, 0.12, HQ_Z - 10.0),
        new THREE.Vector3(HQ_X - 45.5, 0.44, HQ_Z + 4.0),
        new THREE.Vector3(HQ_X - 35.5, 0.12, HQ_Z + 4.0),
        // 6. West Head Office Classrooms (Al Akeela & NCU Online) & Return to Gate
        new THREE.Vector3(HQ_X - 12.6, 0.44, HQ_Z - 12.0),
        new THREE.Vector3(HQ_X - 12.6, 0.44, HQ_Z + 9.0),
        new THREE.Vector3(HQ_X + 0, 0.44, HQ_Z + 12.5),
        new THREE.Vector3(HQ_X + 0, 0.25, HQ_Z + 27.0)
      ],
      true,
      'catmullrom',
      0.35
    );

    const w = host.clientWidth || 960;
    const hgt = host.clientHeight || 620;
    const isCoarseTouch = typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)')?.matches || ('ontouchstart' in window));
    if (w < 720 || isCoarseTouch) this._lowQuality = true;

    const initTheme = typeof document !== 'undefined'
      ? (document.documentElement.getAttribute('data-theme') || 'dark')
      : 'dark';
    this._timeMode = initTheme === 'dark' ? 'night' : 'day';

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this._lowQuality,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._lowQuality ? 1.0 : 1.35));
    this.renderer.setSize(w, hgt);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = TIME_PRESETS[this._timeMode].exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;outline:none;touch-action:none;';

    this._maxAnisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy() || 2);

    const p = TIME_PRESETS[this._timeMode];
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(p.fogColor.getHex(), p.fogDensity);

    this.camera = new THREE.PerspectiveCamera(44, w / hgt, 0.4, 950);
    this.camera.position.set(...HQ_VIEW.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...HQ_VIEW.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.rotateSpeed = this._lowQuality ? 1.05 : 0.9;
    this.controls.screenSpacePanning = true;
    this.controls.minPolarAngle = 0.08;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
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
      if (e.code === 'Space') {
        this.toggleHorseFly();
        e.preventDefault();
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
    this._lookLast = null;
    this._lookPointerId = null;
    this._pendingMove = null;
    this._moveRaf = null;

    this._onDown = (e) => {
      this._down = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
      if (this._ridingHorse && this._lookPointerId === null) {
        this._lookPointerId = e.pointerId;
        this._lookLast = { x: e.clientX, y: e.clientY };
      }
      this.wake(2000);
    };
    this._onMove = (e) => {
      if (this._ridingHorse && this._lookPointerId === e.pointerId && this._lookLast) {
        const dxRaw = e.clientX - this._lookLast.x;
        const dyRaw = e.clientY - this._lookLast.y;
        this._lookLast = { x: e.clientX, y: e.clientY };
        const dx = this._cssLandscape ? dyRaw : dxRaw;
        const dy = this._cssLandscape ? -dxRaw : dyRaw;
        if (Math.hypot(dxRaw, dyRaw) > 0) {
          this._isDragging = true;
          this.adjustRideLook(dx, dy);
        }
        return;
      }
      if (this._down && Math.hypot(e.clientX - this._down.x, e.clientY - this._down.y) >= 6) {
        this._isDragging = true;
        this.wake(1200);
        return;
      }
      if (this._isDragging || e.pointerType === 'touch') return;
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
      if (this._lookPointerId === e.pointerId) {
        this._lookPointerId = null;
        this._lookLast = null;
      }
      if (this._down && e.pointerId === this._down.pointerId && Math.hypot(e.clientX - this._down.x, e.clientY - this._down.y) < 6) {
        this._pointerClick(e);
      }
      if (!this._down || e.pointerId === this._down.pointerId) {
        this._down = null;
        this._isDragging = false;
      }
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

    this._hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, p.ambient);
    this.scene.add(this._hemiLight);

    this._keyLight = new THREE.DirectionalLight(p.keyColor.getHex(), p.keyIntensity);
    this._keyLight.position.set(62, 46, -42);
    this.scene.add(this._keyLight);

    this._rimLight = new THREE.DirectionalLight(p.rimColor.getHex(), p.rimIntensity);
    this._rimLight.position.set(-48, 28, 42);
    this.scene.add(this._rimLight);

    // Warm Golden Chess Party PointLights (lit during Evening Chess Party mode!)
    this._partyLightHQ = new THREE.PointLight(0xfacc15, p.showPartyLights ? 85 : 0, 95, 1.4);
    this._partyLightHQ.position.set(HQ_X, 14, HQ_Z);
    this._partyLightSafa = new THREE.PointLight(0xfde047, p.showPartyLights ? 75 : 0, 85, 1.4);
    this._partyLightSafa.position.set(HQ_X, 14, HQ_Z - 48);
    this.scene.add(this._partyLightHQ, this._partyLightSafa);

    // Morning Sunrise Glowing Sun & Halo rising over the Eastern Snow-Capped Mountains
    this._sunriseGroup = new THREE.Group();
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(14, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, toneMapped: false })
    );
    const sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(24, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false })
    );
    this._sunriseGroup.add(sunOrb, sunHalo);
    this._sunriseGroup.position.set(132, 34, -145);
    this._sunriseGroup.visible = Boolean(p.showSunrise);
    this.scene.add(this._sunriseGroup);
  }

  /**
   * Frozen Winter Wonderland Ground + Snow-Capped Alpine Mountain Ring +
   * Frosted Evergreen Pines + Evening Yellow-Lights Chess Party Garlands + Falling Snow
   */
  _buildPalaceGrounds() {
    disposeObject(this.staticGroup);
    this.staticGroup.clear();

    const p = TIME_PRESETS[this._timeMode] || TIME_PRESETS.day;
    const isParty = Boolean(p.showPartyLights);
    const snowTex = makeFrozenSnowTexture(this._timeMode);
    snowTex.anisotropy = this._maxAnisotropy;

    const snowGround = new THREE.Mesh(
      new THREE.PlaneGeometry(660, 560),
      new THREE.MeshStandardMaterial({
        map: snowTex,
        roughness: 0.65,
        metalness: 0.08
      })
    );
    snowGround.rotation.x = -Math.PI / 2;
    this.staticGroup.add(snowGround);

    // Grand Frosted Stone Approach Avenue leading up to the Versailles Golden Gate
    const stoneTex = makeStoneWalkwayTexture(isParty);
    stoneTex.anisotropy = this._maxAnisotropy;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.62,
      metalness: 0.1
    });
    const avenue = new THREE.Mesh(new THREE.BoxGeometry(18, 0.05, 42), stoneMat);
    avenue.position.set(HQ_X, 0.025, HQ_Z + 52);
    this.staticGroup.add(avenue);

    // 360-Degree Ring of Majestic Snow-Capped Alpine Mountains (2 InstancedMeshes = 60fps!)
    const mtnCount = 28;
    const rockInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(28, 56, 6),
      new THREE.MeshStandardMaterial({
        color: isParty ? 0x1e293b : 0x475569,
        roughness: 0.88,
        flatShading: true
      }),
      mtnCount
    );
    const snowCapInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(13.5, 25, 6),
      new THREE.MeshStandardMaterial({
        color: isParty ? 0xcbd5e1 : (p.showSunrise ? 0xfff7ed : 0xffffff),
        roughness: 0.55,
        flatShading: true
      }),
      mtnCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < mtnCount; i++) {
      const ang = (i / mtnCount) * Math.PI * 2;
      const dist = 175 + (i % 3) * 28;
      const mx = Math.cos(ang) * dist;
      const mz = Math.sin(ang) * dist - 22;
      const hScale = 0.72 + ((i * 7) % 5) * 0.22;
      const rScale = 0.85 + ((i * 5) % 4) * 0.24;

      dummy.position.set(mx, 28 * hScale - 2, mz);
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.scale.set(rScale, hScale, rScale);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(mx, 44.5 * hScale - 2, mz);
      dummy.scale.set(rScale * 0.96, hScale * 0.98, rScale * 0.96);
      dummy.updateMatrix();
      snowCapInst.setMatrixAt(i, dummy.matrix);
    }
    this.staticGroup.add(rockInst, snowCapInst);

    // Snow-Dusted Alpine Evergreen Pine Trees around the Campus Perimeter (3 InstancedMeshes)
    const treeCoords = [
      [-78, -76], [-45, -78], [0, -79], [45, -78], [78, -76],
      [-78, -48], [-78, -18], [-78, 12], [-72, 38], [-44, 48], [-18, 54],
      [78, -48], [78, -18], [78, 12], [72, 38], [44, 48], [18, 54]
    ];
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.32, 0.48, 3.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x4a2f1b, roughness: 0.9 }),
      treeCoords.length
    );
    const pineInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.6, 6.2, 7),
      new THREE.MeshStandardMaterial({ color: isParty ? 0x0f3d2e : 0x1e5a42, roughness: 0.82, flatShading: true }),
      treeCoords.length
    );
    const pineSnowInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.55, 3.1, 7),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, flatShading: true }),
      treeCoords.length
    );
    treeCoords.forEach(([tx, tz], i) => {
      const sc = 0.92 + (i % 3) * 0.2;
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(tx, 1.6 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 5.2 * sc, tz);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      pineInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 6.9 * sc, tz);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      pineSnowInst.setMatrixAt(i, dummy.matrix);
    });
    this.staticGroup.add(trunkInst, pineInst, pineSnowInst);

    // Instanced Royal Avenue Lamp Posts along the Entrance Boulevard
    const lampCoords = [[-10.5, 42], [10.5, 42], [-10.5, 56], [10.5, 56]];
    const poleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.11, 0.16, 4.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 }),
      lampCoords.length
    );
    const bulbInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.45, 10, 8),
      new THREE.MeshBasicMaterial({ color: isParty ? 0xfde047 : 0xfffbeb, toneMapped: false }),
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

    // EVENING YELLOW-LIGHTS CHESS PARTY: Festive Golden-Yellow Fairy Bulbs across HQ, Safa Hall & Pavilions!
    if (isParty) {
      const partyBulbs = [];
      // Head Office perimeter & courtyard festival string lights
      for (let x = -28; x <= 28; x += 4.0) {
        partyBulbs.push([x, 3.4, 19.2]);
        partyBulbs.push([x, 3.4, -19.2]);
      }
      for (let z = -16; z <= 16; z += 4.5) {
        partyBulbs.push([-30.2, 3.4, z]);
        partyBulbs.push([30.2, 3.4, z]);
      }
      // Central Council Rotunda glowing golden party crown
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        partyBulbs.push([Math.cos(a) * 10.6, 3.8, -3 + Math.sin(a) * 10.6]);
      }
      // Safa Hall (100-seat hall) perimeter yellow party lights
      for (let x = -27; x <= 27; x += 4.5) {
        partyBulbs.push([x, 3.4, -31.0]);
        partyBulbs.push([x, 3.4, -65.0]);
      }
      // West & East Branch Pavilions festive corner & roofline yellow lights
      [[-52, 4], [-52, -24], [-52, -52], [52, 4], [52, -24], [52, -52]].forEach(([px, pz]) => {
        for (let dx = -10; dx <= 10; dx += 5) {
          partyBulbs.push([px + dx, 3.2, pz - 10.0]);
          partyBulbs.push([px + dx, 3.2, pz + 10.0]);
        }
      });

      const partyBulbInst = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.36, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xfde047, toneMapped: false }),
        partyBulbs.length
      );
      const partyHaloInst = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.82, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }),
        partyBulbs.length
      );
      partyBulbs.forEach(([bx, by, bz], i) => {
        dummy.position.set(bx, by, bz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        partyBulbInst.setMatrixAt(i, dummy.matrix);
        partyHaloInst.setMatrixAt(i, dummy.matrix);
      });
      this.staticGroup.add(partyBulbInst, partyHaloInst);
    }

    // GPU-driven Falling Winter Snowflakes (0% CPU particle update per frame!)
    const snowCount = this._lowQuality ? 180 : 320;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 190;
      snowPositions[i * 3 + 1] = 0.6 + Math.random() * 57.4;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 180 - 15;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    this._snowUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: isParty ? 0.72 : 0.85 },
      uSize: { value: this._lowQuality ? 14.0 : 18.0 }
    };
    const snowPts = new THREE.Points(
      snowGeo,
      new THREE.ShaderMaterial({
        uniforms: this._snowUniforms,
        vertexShader: `
          uniform float uTime;
          uniform float uSize;
          void main() {
            vec3 pos = position;
            pos.y = 0.6 + mod(position.y - uTime * 3.6 - 0.6, 57.4);
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = clamp(uSize * (12.0 / max(1.0, -mvPosition.z)), 1.5, 5.5);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform float uOpacity;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            gl_FragColor = vec4(1.0, 1.0, 1.0, uOpacity * (1.0 - d * 1.6));
          }
        `,
        transparent: true,
        depthWrite: false
      })
    );
    this._snowPoints = snowPts;
    this.staticGroup.add(snowPts);

    // Freeze static world matrices so Three.js skips redundant tree traversals each frame
    this.staticGroup.updateMatrixWorld(true);
    this.staticGroup.traverse((o) => { o.matrixAutoUpdate = false; });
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
    if (this._sunriseGroup) this._sunriseGroup.visible = Boolean(p.showSunrise);
    if (this._partyLightHQ) this._partyLightHQ.intensity = p.showPartyLights ? 85 : 0;
    if (this._partyLightSafa) this._partyLightSafa.intensity = p.showPartyLights ? 75 : 0;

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

    // Freeze populated room/people matrices so rendering uses 0% tree-traversal CPU
    this.dataGroup.updateMatrixWorld(true);
    this.dataGroup.traverse((o) => { o.matrixAutoUpdate = false; });
  }

  // ---------- Interactive Horse Riding Controller ----------

  startHorseRide() {
    if (this._ridingHorse) return;
    this._ridingHorse = true;
    this._horseAutoTour = true;
    this._horseTourT = 0.0;
    this._horseJoy = { x: 0, y: 0 };
    this._rideCamYaw = this._horseYaw;
    this._rideCamPitch = 0.26;
    this._lastLookSwipeAt = 0;
    this._fly = null;
    this.controls.enabled = false;
    if (this._horse?.prompt) this._horse.prompt.visible = false;
    if (this._horse?.ring) this._horse.ring.visible = false;
    if (this.h.onHorseRideChange) this.h.onHorseRideChange(true, this._horseAutoTour, this._horseFlying);
    this.wake(2000);
  }

  stopHorseRide() {
    if (!this._ridingHorse) return;
    this._ridingHorse = false;
    this._horseFlying = false;
    this._horseFlyAlt = 0;
    this._horseJoy = { x: 0, y: 0 };
    this._horseSteer = { forward: false, back: false, left: false, right: false };
    this.controls.enabled = true;
    if (this._horse) {
      this._horse.group.position.y = HORSE_HOME_POS.y;
      this._horse.resetPose();
      if (this._horse.prompt) this._horse.prompt.visible = true;
      if (this._horse.ring) this._horse.ring.visible = true;
    }
    if (this.h.onHorseRideChange) this.h.onHorseRideChange(false, false, false);
    this.setViewPreset('campus', false);
  }

  setCssLandscape(enabled) {
    this._cssLandscape = Boolean(enabled);
    this.resize();
    this.wake(600);
  }

  setHorseJoystick(jx, jy) {
    const mag = Math.hypot(jx, jy);
    if (mag > 0.08) {
      if (!this._ridingHorse) this.startHorseRide();
      if (this._horseAutoTour) {
        this._horseAutoTour = false;
        if (this.h.onHorseRideChange) this.h.onHorseRideChange(true, false, this._horseFlying);
      }
      const scale = mag > 1 ? 1 / mag : 1;
      this._horseJoy.x = jx * scale;
      this._horseJoy.y = jy * scale;
      this.wake(1500);
    } else {
      this._horseJoy.x = 0;
      this._horseJoy.y = 0;
    }
  }

  adjustRideLook(dx, dy) {
    if (!this._ridingHorse) return;
    this._rideCamYaw -= dx * 0.0062;
    this._rideCamPitch = THREE.MathUtils.clamp(this._rideCamPitch + dy * 0.0055, -0.45, 1.05);
    this._lastLookSwipeAt = performance.now();
    this.wake(1500);
  }

  toggleHorseFly() {
    if (!this._ridingHorse) {
      this.startHorseRide();
      this._horseFlying = true;
    } else {
      this._horseFlying = !this._horseFlying;
    }
    if (this.h.onHorseRideChange) this.h.onHorseRideChange(true, this._horseAutoTour, this._horseFlying);
    this.wake(2000);
  }

  toggleHorseRide() {
    if (this._ridingHorse) this.stopHorseRide();
    else this.startHorseRide();
  }

  setHorseSteer(control, pressed) {
    if (control === 'auto') {
      if (!this._ridingHorse) this.startHorseRide();
      this._horseAutoTour = true;
      this._horseJoy = { x: 0, y: 0 };
      this._horseSteer = { forward: false, back: false, left: false, right: false };
      if (this.h.onHorseRideChange) this.h.onHorseRideChange(true, true, this._horseFlying);
      return;
    }
    if (control in this._horseSteer) {
      if (pressed) {
        if (!this._ridingHorse) this.startHorseRide();
        this._horseAutoTour = false;
        if (this.h.onHorseRideChange) this.h.onHorseRideChange(true, false, this._horseFlying);
      }
      this._horseSteer[control] = Boolean(pressed);
    }
  }

  _updateHorseRide(dt) {
    if (!this._horse) return;
    const hg = this._horse.group;
    let speedFactor = 0;

    if (this._horseAutoTour) {
      this._horseTourT = (this._horseTourT + dt * (this._horseFlying ? 0.024 : 0.017)) % 1;
      const pos = this._horseCurve.getPointAt(this._horseTourT);
      const ahead = this._horseCurve.getPointAt((this._horseTourT + 0.008) % 1);
      hg.position.x = pos.x;
      hg.position.z = pos.z;
      this._horseYaw = Math.atan2(ahead.x - pos.x, ahead.z - pos.z);
      hg.rotation.y = this._horseYaw;
      if (performance.now() - this._lastLookSwipeAt > 1600) {
        let diffCam = ((this._horseYaw - this._rideCamYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diffCam < -Math.PI) diffCam += Math.PI * 2;
        this._rideCamYaw += diffCam * Math.min(1, dt * 3.0);
      }
      speedFactor = 1.0;
    } else {
      const moveSpeed = this._horseFlying ? 16.0 : 10.5;
      const jx = this._horseJoy.x;
      const jy = this._horseJoy.y;
      const jMag = Math.min(1, Math.hypot(jx, jy));

      if (jMag > 0.08) {
        // Camera-relative 360-degree analog circle joystick movement
        const fwdX = Math.sin(this._rideCamYaw);
        const fwdZ = Math.cos(this._rideCamYaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;
        const forwardInput = -jy; // Up drag = negative jy = forward
        const mx = fwdX * forwardInput + rightX * jx;
        const mz = fwdZ * forwardInput + rightZ * jx;
        const targetYaw = Math.atan2(mx, mz);

        let diff = ((targetYaw - this._horseYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        this._horseYaw += diff * Math.min(1, dt * 9.0);

        const nx = hg.position.x + Math.sin(targetYaw) * moveSpeed * jMag * dt;
        const nz = hg.position.z + Math.cos(targetYaw) * moveSpeed * jMag * dt;
        hg.position.x = THREE.MathUtils.clamp(nx, HQ_X - 78, HQ_X + 78);
        hg.position.z = THREE.MathUtils.clamp(nz, HQ_Z - 78, HQ_Z + 52);
        speedFactor = jMag;

        // Subtle camera gentle alignment when riding sideways unless finger-swiping recently
        if (performance.now() - this._lastLookSwipeAt > 1400 && Math.abs(jx) > 0.12 && jy < 0.25) {
          let cDiff = ((this._horseYaw - this._rideCamYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (cDiff < -Math.PI) cDiff += Math.PI * 2;
          this._rideCamYaw += cDiff * Math.min(1, dt * 0.85);
        }
      } else {
        const turnSpeed = 2.05;
        if (this._horseSteer.left) {
          this._horseYaw += turnSpeed * dt;
          if (performance.now() - this._lastLookSwipeAt > 1000) this._rideCamYaw += turnSpeed * dt;
        }
        if (this._horseSteer.right) {
          this._horseYaw -= turnSpeed * dt;
          if (performance.now() - this._lastLookSwipeAt > 1000) this._rideCamYaw -= turnSpeed * dt;
        }
        let dir = 0;
        if (this._horseSteer.forward) dir += 1;
        if (this._horseSteer.back) dir -= 0.65;
        if (dir !== 0) {
          const nx = hg.position.x + Math.sin(this._horseYaw) * moveSpeed * dir * dt;
          const nz = hg.position.z + Math.cos(this._horseYaw) * moveSpeed * dir * dt;
          hg.position.x = THREE.MathUtils.clamp(nx, HQ_X - 78, HQ_X + 78);
          hg.position.z = THREE.MathUtils.clamp(nz, HQ_Z - 78, HQ_Z + 52);
          speedFactor = Math.abs(dir);
        }
      }
      hg.rotation.y = this._horseYaw;
    }

    // Smooth Pegasus Flying Altitude transition
    const targetAlt = this._horseFlying ? 12.5 : 0;
    this._horseFlyAlt += (targetAlt - this._horseFlyAlt) * Math.min(1, dt * 3.8);
    hg.position.y = 0.44 + this._horseFlyAlt;

    if (speedFactor > 0.05 || this._horseFlying) {
      this._horsePhase += dt * (this._horseFlying ? 7.2 : 8.5 * Math.max(0.5, speedFactor));
      this._horse.animateGait(this._horsePhase, Math.max(0.7, speedFactor), this._horseFlying);
    } else {
      this._horse.resetPose();
    }

    // Orbitable trailing horseback / Pegasus rider camera (supports looking up/down & 360°!)
    const dist = this._horseFlying ? 11.2 : 6.8;
    const cosP = Math.cos(this._rideCamPitch);
    const sinP = Math.sin(this._rideCamPitch);
    const sinV = Math.sin(this._rideCamYaw);
    const cosV = Math.cos(this._rideCamYaw);
    const camHoriz = cosP * dist;
    const desiredCam = new THREE.Vector3(
      hg.position.x - sinV * camHoriz,
      Math.max(1.25, hg.position.y + 1.9 + sinP * dist),
      hg.position.z - cosV * camHoriz
    );
    const lookTarget = new THREE.Vector3(
      hg.position.x + sinV * 6.5,
      hg.position.y + 1.85 - sinP * 3.6,
      hg.position.z + cosV * 6.5
    );
    this.camera.position.lerp(desiredCam, Math.min(1, dt * 9.5));
    this.controls.target.lerp(lookTarget, Math.min(1, dt * 11.0));
    this.camera.lookAt(this.controls.target);

    // Live Guided Tour Stop announcement based on horse position
    const hx = hg.position.x - HQ_X;
    const hz = hg.position.z - HQ_Z;
    let stopName = 'NCU Head Office Palace';
    if (hz > 22) stopName = 'Versailles Golden Gate';
    else if (hz < -30 && Math.abs(hx) < 32) stopName = 'SAFA CHESS UNION (100 Seats)';
    else if (hx > 32 && hz > -10) stopName = 'GAZZALY CHESS UNION';
    else if (hx > 32 && hz <= -10 && hz > -38) stopName = 'ARAFA CHESS UNION';
    else if (hx > 32) stopName = 'East Branch Pavilion';
    else if (hx < -32 && hz <= -38) stopName = 'MAZHAR CHESS UNION';
    else if (hx < -32 && hz > -38 && hz <= -10) stopName = 'MATHINA CHESS UNION';
    else if (hx < -32) stopName = 'ASHRAQIAN CHESS UNION';
    else if (Math.abs(hx) < 12 && hz <= 10 && hz >= -15) stopName = 'Central Council Round Table';
    else stopName = 'Head Office Branch Classrooms';

    if (stopName !== this._horseStopName) {
      this._horseStopName = stopName;
      if (this.h.onHorseTourStop) this.h.onHorseTourStop(stopName);
    }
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

    // Zero-CPU GPU snow drift uniform advance
    if (this._snowUniforms?.uTime) {
      this._snowUniforms.uTime.value += dt;
    }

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
