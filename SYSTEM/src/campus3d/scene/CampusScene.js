// ==========================================================================
// NINTAVUR CHESS UNION — CINEMATIC SUNSET 3D ACADEMY CAMPUS
// - Walls-only cutaway buildings (NO roofs) with camera-facing wall fade
// - Procedural Sunset / Day / Night sky dome + 1.5s smooth lighting transitions
// - Instanced chairs, chessboards, chess pieces, lamp posts, trees & hedges
// - Screen-space label projection + hover highlight + prefers-reduced-motion
// ==========================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  disposeObject,
  ease,
  makeGrassTexture,
  makeWoodFloorTexture,
  makePlazaChessTexture,
  makeChessboardTexture,
  makeFacadeSignTexture
} from '../utils/three-helpers.js';

const PALETTE = [0x3b82f6, 0x8b5cf6, 0x10b981, 0xf59e0b, 0xec4899, 0x06b6d4, 0x6366f1, 0x14b8a6];
const hashIdx = (s) => {
  let h = 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h % PALETTE.length;
};

const TIME_PRESETS = {
  sunset: {
    zenith: new THREE.Color(0x161b4f),
    mid: new THREE.Color(0x883e6e),
    horizon: new THREE.Color(0xff9a52),
    sunColor: new THREE.Color(0xffb066),
    sunDisc: new THREE.Color(0xffd28a),
    sunPos: new THREE.Vector3(-34, 24, -125),
    sunIntensity: 2.35,
    hemiSky: new THREE.Color(0x6c7ac9),
    hemiGround: new THREE.Color(0x3a2834),
    hemiIntensity: 1.05,
    rimColor: new THREE.Color(0xffcfa0),
    rimIntensity: 0.75,
    fogColor: new THREE.Color(0x8b5a6e),
    fogDensity: 0.0024,
    windowEmissive: 1.35,
    lampEmissive: 1.8,
    pointLightIntensity: 2.2,
    bloomStrength: 0.34,
    starAlpha: 0.25,
    exposure: 1.12
  },
  day: {
    zenith: new THREE.Color(0x2563eb),
    mid: new THREE.Color(0x60a5fa),
    horizon: new THREE.Color(0xe0f2fe),
    sunColor: new THREE.Color(0xfff7ed),
    sunDisc: new THREE.Color(0xfffbeb),
    sunPos: new THREE.Vector3(65, 115, 55),
    sunIntensity: 2.4,
    hemiSky: new THREE.Color(0xbae6fd),
    hemiGround: new THREE.Color(0x475569),
    hemiIntensity: 1.25,
    rimColor: new THREE.Color(0xe0f2fe),
    rimIntensity: 0.35,
    fogColor: new THREE.Color(0xcbd5e1),
    fogDensity: 0.0012,
    windowEmissive: 0.15,
    lampEmissive: 0.15,
    pointLightIntensity: 0.35,
    bloomStrength: 0.1,
    starAlpha: 0.0,
    exposure: 1.05
  },
  night: {
    zenith: new THREE.Color(0x1c3054),
    mid: new THREE.Color(0x3b5984),
    horizon: new THREE.Color(0x70829e),
    sunColor: new THREE.Color(0xffe9b5),
    sunDisc: new THREE.Color(0xffdf9e),
    sunPos: new THREE.Vector3(45, 78, -80),
    sunIntensity: 1.45,
    hemiSky: new THREE.Color(0x8ea8cf),
    hemiGround: new THREE.Color(0x264d36),
    hemiIntensity: 1.12,
    rimColor: new THREE.Color(0xffdf9e),
    rimIntensity: 0.72,
    fogColor: new THREE.Color(0x334b6e),
    fogDensity: 0.0014,
    windowEmissive: 1.45,
    lampEmissive: 1.85,
    pointLightIntensity: 2.6,
    bloomStrength: 0.28,
    starAlpha: 0.18,
    exposure: 1.38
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
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunDisc;
  uniform float uStarAlpha;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
    col = mix(col, uZenith, smoothstep(0.20, 0.78, h));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float glow = pow(sunDot, 10.0) * 0.42;
    float disc = smoothstep(0.9965, 0.9992, sunDot);
    col += uSunDisc * (glow + disc * 1.4);

    if (uStarAlpha > 0.01 && h > 0.18) {
      vec2 grid = floor(dir.xz / max(dir.y, 0.2) * 95.0);
      float s = hash(grid);
      if (s > 0.994) {
        col += vec3(0.92, 0.95, 1.0) * uStarAlpha * smoothstep(0.18, 0.65, h);
      }
    }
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
    this.branchNodes = new Map();
    this.labelAnchors = [];
    this._cutawayWalls = [];
    this._interiorLights = [];
    this._animNodes = { heads: [], coaches: [], chessPieces: [], portals: [] };
    this._fly = null;
    this._timeMode = 'day';
    this._timeLerp = null;
    this._disposed = false;
    this._textures = {};
    this._hoveredMeshes = [];
    this._lowQuality = false;
    this._frameTimes = [];
    this._autoLowChecked = false;
    this._idleTimer = 0;
    this._reducedMotion = typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

    const w = host.clientWidth || 900;
    const hgt = host.clientHeight || 620;
    const isMobile = w < 720;
    const lowCores = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 8) <= 4;
    if (isMobile) this._lowQuality = true;

    const initTheme = typeof document !== 'undefined' ? (document.documentElement.getAttribute('data-theme') || 'light') : 'light';
    this._timeMode = initTheme === 'dark' ? 'night' : 'day';
    this._isScrolling = false;
    this._isInView = true;
    this._isDragging = false;
    this._lastDrawTime = 0;
    this._cachedRect = null;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !isMobile && !lowCores,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._lowQuality ? 1.0 : 1.5));
    this.renderer.setSize(w, hgt);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = TIME_PRESETS[this._timeMode].exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;outline:none;touch-action:none;';

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(TIME_PRESETS[this._timeMode].fogColor.getHex(), TIME_PRESETS[this._timeMode].fogDensity);

    this.camera = new THREE.PerspectiveCamera(44, w / hgt, 0.5, 650);
    // Cinematic 3/4 aerial angle looking toward HQ & sunset horizon
    this.camera.position.set(42, 46, 82);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 1.5, -10);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 210;
    this.controls.autoRotate = !this._reducedMotion;
    this.controls.autoRotateSpeed = 0.35;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.controls.autoRotate = false;
      this._idleTimer = 0;
    });

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.staticGroup = new THREE.Group();
    this.dataGroup = new THREE.Group();
    this.scene.add(this.staticGroup, this.dataGroup);

    this._initSharedMaterials();
    this._buildSkyAndLights();
    this._buildPostProcessing(w, hgt);
    this._buildCampusGroundAndPaths();

    this._onResize = () => {
      this._cachedRect = null;
      this.resize();
    };
    window.addEventListener('resize', this._onResize);
    this._ro = new ResizeObserver(this._onResize);
    this._ro.observe(host);

    // Pause WebGL during active page scroll (+180ms cooldown) & when off-screen
    this._scrollTimer = null;
    this._onScroll = () => {
      this._isScrolling = true;
      if (this._scrollTimer) clearTimeout(this._scrollTimer);
      this._scrollTimer = setTimeout(() => { this._isScrolling = false; }, 180);
    };
    window.addEventListener('scroll', this._onScroll, { passive: true, capture: true });

    this._io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          this._isInView = Boolean(entries[0]?.isIntersecting);
        }, { threshold: 0.02 })
      : null;
    if (this._io) this._io.observe(host);

    // Auto-sync app data-theme <-> 3D Day/Evening mode
    this._themeObs = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          const t = document.documentElement.getAttribute('data-theme') || 'light';
          this.setTimeOfDay(t === 'dark' ? 'night' : 'day');
        })
      : null;
    if (this._themeObs) {
      this._themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', () => { this._isDragging = true; });
    window.addEventListener('pointerup', () => { this._isDragging = false; });
    this._pendingPointerEvent = null;
    this._pointerRaf = null;
    this._onMove = (e) => {
      if (this._isDragging) return;
      this._pendingPointerEvent = { clientX: e.clientX, clientY: e.clientY };
      if (!this._pointerRaf) {
        this._pointerRaf = requestAnimationFrame(() => {
          this._pointerRaf = null;
          if (this._pendingPointerEvent && !this._isDragging) {
            this._pointerMove(this._pendingPointerEvent);
            this._pendingPointerEvent = null;
          }
        });
      }
    };
    this._onDown = (e) => { this._down = { x: e.clientX, y: e.clientY }; };
    this._onUp = (e) => {
      if (this._down && Math.hypot(e.clientX - this._down.x, e.clientY - this._down.y) < 6) {
        this._pointerClick(e);
      }
      this._down = null;
    };

    el.addEventListener('pointermove', this._onMove);
    el.addEventListener('pointerdown', this._onDown);
    el.addEventListener('pointerup', this._onUp);
    el.addEventListener('pointerleave', () => {
      this._clearHoverHighlight();
      if (this.h.onHover) this.h.onHover(null);
    });

    this._clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    this._raf = requestAnimationFrame(this._loop);
  }

  _initSharedMaterials() {
    this._windowMat = new THREE.MeshStandardMaterial({
      color: 0xffe4b5,
      emissive: 0xffa94d,
      emissiveIntensity: TIME_PRESETS.day.windowEmissive,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88
    });
    this._lampGlobeMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d6,
      emissive: 0xffb347,
      emissiveIntensity: TIME_PRESETS.day.lampEmissive,
      roughness: 0.2
    });
  }

  _buildSkyAndLights() {
    const p = TIME_PRESETS.day;
    this._skyUniforms = {
      uZenith: { value: p.zenith.clone() },
      uMid: { value: p.mid.clone() },
      uHorizon: { value: p.horizon.clone() },
      uSunDir: { value: p.sunPos.clone().normalize() },
      uSunDisc: { value: p.sunDisc.clone() },
      uStarAlpha: { value: p.starAlpha }
    };
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(280, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: this._skyUniforms,
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false
      })
    );
    this.scene.add(sky);

    // Stylized clouds near horizon
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfdba74, transparent: true, opacity: 0.28, depthWrite: false });
    this._cloudMat = cloudMat;
    const cloudGroup = new THREE.Group();
    [[-65, 36, -135, 1.3], [-10, 44, -155, 1.6], [58, 34, -130, 1.2], [90, 40, -100, 1.0]].forEach(([cx, cy, cz, sc]) => {
      const c = new THREE.Group();
      [[0, 0, 0, 9, 3.2, 5], [-6, -0.6, 1, 6, 2.5, 4], [6, -0.5, -1, 6.5, 2.4, 4]].forEach(([ox, oy, oz, sx, sy, sz]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMat);
        puff.position.set(ox, oy, oz);
        puff.scale.set(sx, sy, sz);
        c.add(puff);
      });
      c.position.set(cx, cy, cz);
      c.scale.setScalar(sc);
      cloudGroup.add(c);
    });
    this.scene.add(cloudGroup);

    // Hemisphere ambient fill (cool blue-purple shadow fill)
    this._hemiLight = new THREE.HemisphereLight(p.hemiSky.getHex(), p.hemiGround.getHex(), p.hemiIntensity);
    this.scene.add(this._hemiLight);

    // Warm low-angle sun directional light with full-campus shadow frustum
    this._sunLight = new THREE.DirectionalLight(p.sunColor.getHex(), p.sunIntensity);
    this._sunLight.position.copy(p.sunPos);
    this._sunLight.castShadow = true;
    const shadowSize = this._lowQuality ? 1024 : 2048;
    this._sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this._sunLight.shadow.bias = -0.0005;
    Object.assign(this._sunLight.shadow.camera, {
      left: -130,
      right: 130,
      top: 110,
      bottom: -110,
      near: 10,
      far: 320
    });
    this.scene.add(this._sunLight);

    // Subtle rim light from sunset side
    this._rimLight = new THREE.DirectionalLight(p.rimColor.getHex(), p.rimIntensity);
    this._rimLight.position.set(-25, 18, -95);
    this.scene.add(this._rimLight);
  }

  _buildPostProcessing(w, hgt) {
    this._composer = new EffectComposer(this.renderer);
    this._composer.addPass(new RenderPass(this.scene, this.camera));
    this._bloomPass = new UnrealBloomPass(new THREE.Vector2(w, hgt), TIME_PRESETS.day.bloomStrength, 0.55, 0.82);
    this._composer.addPass(this._bloomPass);
    this._composer.addPass(new OutputPass());
  }

  setTimeOfDay(mode) {
    if (mode === 'evening') mode = 'night';
    if (!TIME_PRESETS[mode] || mode === this._timeMode) return;
    this._timeMode = mode;
    this.renderer.shadowMap.needsUpdate = true;
    this._interiorLights.forEach((pt, idx) => {
      pt.color.setHex(0xffcf5c);
      pt.visible = (mode !== 'day') && (!this._lowQuality || idx < 2);
    });
    const target = TIME_PRESETS[mode];
    this._timeLerp = {
      t: 0,
      dur: 1.5,
      from: {
        zenith: this._skyUniforms.uZenith.value.clone(),
        mid: this._skyUniforms.uMid.value.clone(),
        horizon: this._skyUniforms.uHorizon.value.clone(),
        sunColor: this._sunLight.color.clone(),
        sunDisc: this._skyUniforms.uSunDisc.value.clone(),
        sunPos: this._sunLight.position.clone(),
        sunIntensity: this._sunLight.intensity,
        hemiSky: this._hemiLight.color.clone(),
        hemiGround: this._hemiLight.groundColor.clone(),
        hemiIntensity: this._hemiLight.intensity,
        rimColor: this._rimLight.color.clone(),
        rimIntensity: this._rimLight.intensity,
        fogColor: this.scene.fog.color.clone(),
        fogDensity: this.scene.fog.density,
        windowEmissive: this._windowMat.emissiveIntensity,
        lampEmissive: this._lampGlobeMat.emissiveIntensity,
        bloomStrength: this._bloomPass.strength,
        starAlpha: this._skyUniforms.uStarAlpha.value,
        exposure: this.renderer.toneMappingExposure
      },
      to: target
    };
  }

  setLowQuality(low) {
    this._lowQuality = !!low;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._lowQuality ? 1.0 : 1.5));
    this._interiorLights.forEach((l, i) => {
      l.visible = !this._lowQuality || i < 2;
    });
    if (this.h.onQualityChange) this.h.onQualityChange(this._lowQuality);
  }

  _buildCampusGroundAndPaths() {
    const grassTex = this._textures.grass || (this._textures.grass = makeGrassTexture());
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(380, 300),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, metalness: 0.02 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.staticGroup.add(ground);

    // Central Stone Courtyard Plaza (44 x 44)
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85, metalness: 0.05 });
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(44, 0.14, 44), stoneMat);
    plaza.position.set(0, 0.07, 0);
    plaza.receiveShadow = true;
    this.staticGroup.add(plaza);

    // Subtle inlaid Chessboard Plaza Motif (24 x 24)
    const plazaChessTex = this._textures.plazaChess || (this._textures.plazaChess = makePlazaChessTexture());
    const chessPlaza = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: plazaChessTex, roughness: 0.72, metalness: 0.08 })
    );
    chessPlaza.rotation.x = -Math.PI / 2;
    chessPlaza.position.set(0, 0.15, 0);
    chessPlaza.receiveShadow = true;
    this.staticGroup.add(chessPlaza);

    // Central Giant Chess King Statue & Fountain
    const statueGroup = new THREE.Group();
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.9, 0.7, 24),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 })
    );
    basin.position.y = 0.45;
    basin.castShadow = true;
    basin.receiveShadow = true;
    statueGroup.add(basin);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(3.9, 3.9, 0.15, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.35, emissive: 0x0ea5e9, emissiveIntensity: 0.25 })
    );
    water.position.y = 0.75;
    statueGroup.add(water);

    const kingMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.68 });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 1.1, 16), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
    pedestal.position.y = 1.25;
    pedestal.castShadow = true;
    statueGroup.add(pedestal);

    const kingBody = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.05, 3.2, 16), kingMat);
    kingBody.position.y = 3.35;
    kingBody.castShadow = true;
    statueGroup.add(kingBody);

    const kingCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.6, 0.85, 16), kingMat);
    kingCrown.position.y = 5.25;
    kingCrown.castShadow = true;
    statueGroup.add(kingCrown);

    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.24), kingMat);
    crossV.position.y = 6.15;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.24), kingMat);
    crossH.position.y = 6.32;
    statueGroup.add(crossV, crossH);
    this.staticGroup.add(statueGroup);

    // Paved Stone Paths from Plaza to HQ & Student Hall
    const mkPath = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), new THREE.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.88 }));
      m.position.set(x, 0.05, z);
      m.receiveShadow = true;
      this.staticGroup.add(m);
    };
    mkPath(7.5, 34, 0, -34);   // Plaza -> HQ
    mkPath(26, 6.5, -28, 10);  // Plaza -> Student Training Hall
    mkPath(26, 6.5, 28, -22);  // Plaza -> East Branch Wing 1
    mkPath(26, 6.5, 28, 18);   // Plaza -> East Branch Wing 2
    mkPath(6.5, 30, 0, 32);    // Plaza -> South Branch Wing

    // Plaza Benches (4 benches around courtyard)
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    [[14, 14, -Math.PI / 4], [-14, 14, Math.PI / 4], [14, -14, -3 * Math.PI / 4], [-14, -14, 3 * Math.PI / 4]].forEach(([bx, bz, rot]) => {
      const b = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 1.0), benchMat);
      seat.position.y = 0.72;
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.8, 0.16), benchMat);
      back.position.set(0, 1.15, -0.42);
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 0.85), legMat);
      l1.position.set(-1.3, 0.35, 0);
      const l2 = l1.clone();
      l2.position.x = 1.3;
      b.add(seat, back, l1, l2);
      b.position.set(bx, 0, bz);
      b.rotation.y = rot;
      this.staticGroup.add(b);
    });

    // Biophilic Perimeter Boundary Wall, Pier Lanterns, Entrance Gate & Hedges
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2e6f40, roughness: 0.9 });
    const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xffcf5c, emissiveIntensity: 1.4 });
    const perim = 96;
    [
      { x: 0, z: -perim, w: perim * 2, d: 1.1 },
      { x: -perim, z: 0, w: 1.1, d: perim * 2 },
      { x: perim, z: 0, w: 1.1, d: perim * 2 },
      { x: -53, z: perim, w: 86, d: 1.1 },
      { x: 53, z: perim, w: 86, d: 1.1 }
    ].forEach(({ x, z, w, d }) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4, d), plinthMat);
      wall.position.set(x, 0.7, z);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, d * 0.6), railMat);
      rail.position.set(x, 2.0, z);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(w > 5 ? w - 2 : 1.4, 1.15, d > 5 ? d - 2 : 1.4), hedgeMat);
      hedge.position.set(x + (x === -perim ? 1.5 : x === perim ? -1.5 : 0), 0.58, z + (z === -perim ? 1.5 : z === perim ? -1.5 : 0));
      this.staticGroup.add(wall, rail, hedge);
    });
    // Twin Front Entrance Gate Pylons + Pier Lanterns
    [-10, 10].forEach(gx => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.4, 2.2), railMat);
      pylon.position.set(gx, 2.7, perim);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.6), lanternMat);
      cap.position.set(gx, 5.75, perim);
      this.staticGroup.add(pylon, cap);
    });

    // Instanced Lamp Posts along paths
    const lampPositions = [
      [-5.5, -24], [5.5, -24], [-5.5, -39], [5.5, -39],
      [-24, 5.5], [-24, 14.5], [24, -18], [24, 22],
      [-20, 20], [20, 20], [-20, -20], [20, -20]
    ];
    const poleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.12, 0.18, 5.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 }),
      lampPositions.length
    );
    poleInst.castShadow = true;
    const globeInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.42, 12, 10),
      this._lampGlobeMat,
      lampPositions.length
    );
    const dummy = new THREE.Object3D();
    lampPositions.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 2.6, lz);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 5.35, lz);
      dummy.updateMatrix();
      globeInst.setMatrixAt(i, dummy.matrix);
    });
    this.staticGroup.add(poleInst, globeInst);

    // Instanced Trees & Hedges around campus perimeter (plenty of open space)
    const treePositions = [
      [-48, -48], [-32, -58], [32, -58], [48, -48],
      [-82, -25], [-84, 12], [-78, 46], [-48, 56],
      [82, -45], [88, -6], [85, 38], [48, 58],
      [-24, 46], [24, 46]
    ];
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.38, 0.55, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }),
      treePositions.length
    );
    trunkInst.castShadow = true;
    const crownInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.8, 1),
      new THREE.MeshStandardMaterial({ color: 0x2f5e3b, roughness: 0.82 }),
      treePositions.length
    );
    crownInst.castShadow = true;
    crownInst.receiveShadow = true;
    treePositions.forEach(([tx, tz], i) => {
      const sc = 0.85 + (i % 3) * 0.22;
      dummy.position.set(tx, 1.8 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 4.6 * sc, tz);
      dummy.scale.set(sc * 1.05, sc * 1.15, sc * 1.05);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    });
    this.staticGroup.add(trunkInst, crownInst);
  }

  /**
   * Builds a walls-only (NO roof) cutaway building with:
   * - Wooden interior floor
   * - 4 walls with baseboard, top cap trim, accent stripe, doorway & window cutouts
   * - Courtyard entrance steps, doormat, planter & lantern
   * - Architectural facade sign above entrance
   * - Camera-facing wall fade registration
   */
  _buildCutawayBuilding({
    width,
    depth,
    height = 3.8,
    doorSide = 'south', // 'north' (-Z), 'south' (+Z), 'east' (+X), 'west' (-X)
    accentHex = '#3b82f6',
    title = '',
    subtitle = '',
    parent,
    worldPos,
    pickInfo = null
  }) {
    const g = new THREE.Group();
    g.position.set(worldPos.x, 0, worldPos.z);
    parent.add(g);

    const accentColor = parseInt(String(accentHex).replace('#', ''), 16) || 0x3b82f6;
    const woodTex = this._textures.wood || (this._textures.wood = makeWoodFloorTexture());
    const floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.3, 0.22, depth - 0.3),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.05 })
    );
    floorMesh.position.y = 0.11;
    floorMesh.receiveShadow = true;
    g.add(floorMesh);
    if (pickInfo) this._tagPick(floorMesh, pickInfo);

    const wallThick = 0.45;
    const wallColor = 0xe9e2d8;
    const baseColor = 0x475569;

    const addWallSegment = (w, h, d, lx, ly, lz, normalLocal, matColor = wallColor, isWindow = false) => {
      const mat = isWindow
        ? this._windowMat
        : new THREE.MeshStandardMaterial({
            color: matColor,
            roughness: 0.78,
            metalness: 0.05,
            transparent: true,
            opacity: 1.0
          });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = !isWindow;
      m.receiveShadow = true;
      g.add(m);

      // Register for camera-facing cutaway fade
      this._cutawayWalls.push({
        mesh: m,
        isSharedMat: isWindow,
        normal: normalLocal.clone(),
        worldCenter: new THREE.Vector3(worldPos.x + lx, ly, worldPos.z + lz)
      });
      return m;
    };

    const buildWallSide = (side) => {
      const isNS = side === 'north' || side === 'south';
      const span = isNS ? width : depth;
      const offset = (isNS ? depth : width) / 2 - wallThick / 2;
      const sign = (side === 'south' || side === 'east') ? 1 : -1;
      const normal = isNS ? new THREE.Vector3(0, 0, sign) : new THREE.Vector3(sign, 0, 0);
      const hasDoor = side === doorSide;

      const place = (along, y, segLen, segH, thick, col = wallColor, isWin = false) => {
        const lx = isNS ? along : sign * offset;
        const lz = isNS ? sign * offset : along;
        const w = isNS ? segLen : thick;
        const d = isNS ? thick : segLen;
        addWallSegment(w, segH, d, lx, y, lz, normal, col, isWin);
      };

      if (hasDoor) {
        const doorW = 4.2;
        const sideLen = Math.max(2.0, (span - doorW) / 2);
        const leftCenter = -(doorW / 2 + sideLen / 2);
        const rightCenter = doorW / 2 + sideLen / 2;

        // Left & Right wall piers with window cutouts
        [leftCenter, rightCenter].forEach((cx) => {
          place(cx, 0.25, sideLen, 0.5, wallThick, baseColor);
          place(cx, 0.85, sideLen, 0.7, wallThick, wallColor);
          place(cx, 2.0, sideLen * 0.55, 1.4, wallThick * 0.4, 0xffffff, true);
          place(cx, 2.0, sideLen * 0.22, 1.4, wallThick, wallColor); // frame
          place(cx, 3.25, sideLen, 1.1, wallThick, wallColor);
          place(cx, height + 0.08, sideLen + 0.1, 0.2, wallThick + 0.14, accentColor);
        });
        // Header lintel above door
        place(0, height - 0.45, doorW, 0.9, wallThick, wallColor);
        place(0, height + 0.08, doorW, 0.2, wallThick + 0.14, accentColor);
      } else {
        // Solid wall with 2 or 3 window cutouts
        const winCount = span >= 26 ? 3 : 2;
        const winW = 2.6;
        const pierW = (span - winCount * winW) / (winCount + 1);
        // Baseboard + lower wall + upper wall + top accent cap
        place(0, 0.25, span, 0.5, wallThick, baseColor);
        place(0, 0.85, span, 0.7, wallThick, wallColor);
        place(0, 3.25, span, 1.1, wallThick, wallColor);
        place(0, height + 0.08, span + 0.15, 0.2, wallThick + 0.14, accentColor);

        for (let i = 0; i <= winCount; i++) {
          const px = -span / 2 + pierW / 2 + i * (pierW + winW);
          place(px, 1.95, pierW, 1.5, wallThick, wallColor);
          if (i < winCount) {
            const wx = -span / 2 + pierW + winW / 2 + i * (pierW + winW);
            place(wx, 1.95, winW, 1.4, wallThick * 0.35, 0xffffff, true);
          }
        }
      }
    };

    ['north', 'south', 'east', 'west'].forEach(buildWallSide);

    // Courtyard entrance steps, doormat, planter & lantern
    const dirVec = {
      north: [0, -1, 0],
      south: [0, 1, Math.PI],
      east: [1, 0, -Math.PI / 2],
      west: [-1, 0, Math.PI / 2]
    }[doorSide] || [0, 1, 0];

    const entDist = (doorSide === 'north' || doorSide === 'south' ? depth : width) / 2 + 1.2;
    const entGroup = new THREE.Group();
    entGroup.position.set(dirVec[0] * entDist, 0, dirVec[1] * entDist);
    entGroup.rotation.y = dirVec[2];
    g.add(entGroup);

    const step = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.18, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 })
    );
    step.position.y = 0.09;
    step.receiveShadow = true;
    entGroup.add(step);

    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.05, 1.2),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.9 })
    );
    mat.position.set(0, 0.2, 0.2);
    entGroup.add(mat);

    // Planters flanking entrance
    [-2.2, 2.2].forEach((px) => {
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.7), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 }));
      pot.position.set(px, 0.35, -0.2);
      const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 }));
      shrub.position.set(px, 0.85, -0.2);
      entGroup.add(pot, shrub);
    });

    // Architectural Facade Sign mounted above entrance
    if (title) {
      const signTex = makeFacadeSignTexture(title, subtitle, accentHex);
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 1.8),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      const signDist = (doorSide === 'north' || doorSide === 'south' ? depth : width) / 2 + 0.08;
      signMesh.position.set(dirVec[0] * signDist, height + 0.95, dirVec[1] * signDist);
      if (doorSide === 'north') signMesh.rotation.y = Math.PI;
      else if (doorSide === 'east') signMesh.rotation.y = Math.PI / 2;
      else if (doorSide === 'west') signMesh.rotation.y = -Math.PI / 2;
      g.add(signMesh);
    }

    // Soft interior warm point light
    const pt = new THREE.PointLight(0xffb86c, TIME_PRESETS[this._timeMode].pointLightIntensity, 28, 1.6);
    pt.position.set(0, 3.2, 0);
    pt.visible = !this._lowQuality || this._interiorLights.length < 2;
    g.add(pt);
    this._interiorLights.push(pt);

    return { group: g, floorMesh };
  }

  _clearData() {
    this.pickables = [];
    this._cutawayWalls = [];
    this._interiorLights = [];
    this._animNodes = { heads: [], coaches: [], chessPieces: [], portals: [] };
    this._hoveredMeshes = [];
    this.labelAnchors = [];
    disposeObject(this.dataGroup);
    this.dataGroup.clear();
    this.studentNodes.clear();
    this.branchNodes.clear();
  }

  _tagPick(mesh, info) {
    mesh.userData.info = info;
    this.pickables.push(mesh);
  }

  _buildStylizedFigure(shirtHex, { isCoach = false, seated = true, scale = 1 } = {}) {
    const g = new THREE.Group();
    const shirtMat = new THREE.MeshStandardMaterial({
      color: isCoach ? 0x1e293b : shirtHex,
      roughness: 0.52,
      metalness: isCoach ? 0.2 : 0.06
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.72 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.72, 6, 12), shirtMat);
    torso.position.set(0, seated ? 1.52 : 1.75, 0);
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), skinMat);
    head.position.set(0, seated ? 2.28 : 2.52, 0);
    head.castShadow = true;
    g.add(head);
    this._animNodes.heads.push({ mesh: head, baseY: head.position.y, phase: Math.random() * Math.PI * 2 });

    if (seated) {
      const legs = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.22, 0.68),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
      );
      legs.position.set(0, 0.96, 0.26);
      legs.castShadow = true;
      g.add(legs);
    } else {
      const legs = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 1.05, 10),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
      );
      legs.position.set(0, 0.56, 0);
      legs.castShadow = true;
      g.add(legs);
    }

    if (isCoach) {
      // Gold coach badge on chest
      const badge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.2 })
      );
      badge.rotation.x = Math.PI / 2;
      badge.position.set(0.18, seated ? 1.65 : 1.9, 0.36);
      g.add(badge);
    }

    g.scale.setScalar(scale);
    return { group: g, pickMeshes: [torso, head] };
  }

  _buildInstancedChairs(transforms, parent) {
    if (!transforms.length) return;
    const seatGeo = new THREE.BoxGeometry(1.05, 0.14, 1.05);
    const backGeo = new THREE.BoxGeometry(1.05, 0.95, 0.14);
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const backMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });

    const seats = new THREE.InstancedMesh(seatGeo, seatMat, transforms.length);
    const backs = new THREE.InstancedMesh(backGeo, backMat, transforms.length);
    seats.castShadow = true;
    backs.castShadow = true;

    const dummy = new THREE.Object3D();
    transforms.forEach(({ x, z, rotY }, i) => {
      dummy.position.set(x, 0.82, z);
      dummy.rotation.set(0, rotY, 0);
      dummy.updateMatrix();
      seats.setMatrixAt(i, dummy.matrix);

      const bx = x - Math.sin(rotY) * 0.46;
      const bz = z - Math.cos(rotY) * 0.46;
      dummy.position.set(bx, 1.32, bz);
      dummy.updateMatrix();
      backs.setMatrixAt(i, dummy.matrix);
    });
    parent.add(seats, backs);
  }

  setData(data) {
    this.data = data;
    this._rebuildData();
  }

  _rebuildData() {
    this._clearData();
    const d = this.data;
    if (!d) return;

    this._buildHQBuilding(d);
    this._buildStudentTrainingHall(d.students || []);
    this._buildBranchBuildings(d.branches || []);
    this._updateWallCutaway();
  }

  _buildHQBuilding(d) {
    const k = d.kpis || {};
    const { group } = this._buildCutawayBuilding({
      width: 36,
      depth: 20,
      height: 4.5,
      doorSide: 'south',
      accentHex: '#f59e0b',
      title: d.company || 'NINTAVUR CHESS UNION',
      subtitle: `${k.totalStudents || 0} Students • ${k.totalBranches || 0} Branches • ${k.totalTournaments || 0} Tournaments`,
      parent: this.dataGroup,
      worldPos: { x: 0, z: -58 }
    });

    // Reception desk & trophy display pedestals inside HQ
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(10, 1.2, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45 })
    );
    desk.position.set(0, 0.72, -3.5);
    desk.castShadow = true;
    group.add(desk);

    [-9, 9].forEach((tx) => {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
      ped.position.set(tx, 0.8, -5.5);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.2, 0.85, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 }));
      cup.position.set(tx, 1.95, -5.5);
      group.add(ped, cup);
    });

    this.labelAnchors.push({
      id: 'hq',
      kind: 'hq',
      worldPos: new THREE.Vector3(0, 7.2, -58),
      title: d.company || 'Academy HQ',
      sub: `${k.totalStudents || 0} Students • ${k.totalBranches || 0} Branches`,
      accent: '#f59e0b'
    });
  }

  _buildStudentTrainingHall(students) {
    const hallCenter = { x: -54, z: 10 };
    const cols = 4;
    const rows = Math.max(2, Math.ceil(students.length / cols));
    const hallDepth = Math.max(28, rows * 6.8 + 10);

    const { group } = this._buildCutawayBuilding({
      width: 34,
      depth: hallDepth,
      height: 3.8,
      doorSide: 'east',
      accentHex: '#38bdf8',
      title: 'STUDENT TRAINING HALL',
      subtitle: `${students.length} Active Students • Click Any Student for Profile`,
      parent: this.dataGroup,
      worldPos: hallCenter
    });

    const chairTransforms = [];
    const deskGeo = new THREE.BoxGeometry(2.4, 0.14, 1.5);
    const deskMat = new THREE.MeshStandardMaterial({ color: 0xb48456, roughness: 0.55 });
    const desks = students.length ? new THREE.InstancedMesh(deskGeo, deskMat, students.length) : null;
    if (desks) {
      desks.castShadow = true;
      desks.receiveShadow = true;
    }

    const dummy = new THREE.Object3D();
    const startZ = -((rows - 1) * 6.4) / 2;

    students.forEach((stu, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      // Clear center aisle between col 1 and col 2
      const aisleOffset = col >= 2 ? 1.8 : -1.8;
      const lx = (col - (cols - 1) / 2) * 6.4 + aisleOffset;
      const lz = startZ + row * 6.4;

      if (desks) {
        dummy.position.set(lx, 1.38, lz + 1.15);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        desks.setMatrixAt(idx, dummy.matrix);
      }

      chairTransforms.push({ x: lx, z: lz, rotY: 0 });
      const { group: fg, pickMeshes } = this._buildStylizedFigure(PALETTE[hashIdx(stu.name)], { seated: true, scale: 0.96 });
      fg.position.set(lx, 0, lz);
      group.add(fg);

      pickMeshes.forEach((m) => this._tagPick(m, { type: 'student', student: stu }));
      const worldStudentPos = new THREE.Vector3(hallCenter.x + lx, 1.8, hallCenter.z + lz);
      this.studentNodes.set(stu.id, { pos: worldStudentPos, student: stu });

      this.labelAnchors.push({
        id: `stu-${stu.id}`,
        kind: 'student',
        student: stu,
        worldPos: new THREE.Vector3(hallCenter.x + lx, 3.3, hallCenter.z + lz),
        title: stu.name,
        sub: `${stu.rating} ELO • ${stu.attendancePct}% Att`
      });
    });

    if (desks) group.add(desks);
    this._buildInstancedChairs(chairTransforms, group);

    this.labelAnchors.push({
      id: 'hall-students',
      kind: 'zone',
      worldPos: new THREE.Vector3(hallCenter.x, 6.2, hallCenter.z),
      title: 'Student Training Hall',
      sub: `${students.length} Seated Students`,
      accent: '#38bdf8'
    });
  }

  _buildBranchBuildings(branches) {
    const slots = [
      { x: 52, z: -22, doorSide: 'west' },
      { x: 54, z: 18, doorSide: 'west' },
      { x: 0, z: 58, doorSide: 'north' },
      { x: 52, z: 56, doorSide: 'west' },
      { x: -52, z: -38, doorSide: 'east' }
    ];

    const boardTex = this._textures.board || (this._textures.board = makeChessboardTexture());
    const boardGeo = new THREE.BoxGeometry(1.75, 0.06, 1.75);
    const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.35 });
    const pieceGeo = new THREE.CylinderGeometry(0.08, 0.13, 0.32, 8);
    const whitePieceMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    const darkPieceMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 });

    branches.forEach((br, bIdx) => {
      const slot = slots[bIdx] || {
        x: 54 + (bIdx - slots.length) * 34,
        z: 56,
        doorSide: 'north'
      };
      const branchStudents = Array.isArray(br.students) ? br.students : [];
      const pairs = Math.max(4, Math.ceil(branchStudents.length / 2), Math.min(8, br.tablePairs || 4));
      const tableLen = pairs * 3.8 + 2.0;
      const bWidth = Math.max(20, tableLen + 9);
      const bDepth = 18;

      const { group } = this._buildCutawayBuilding({
        width: bWidth,
        depth: bDepth,
        height: 3.7,
        doorSide: slot.doorSide,
        accentHex: br.themeColor || '#3b82f6',
        title: br.name,
        subtitle: `Coach: ${br.headCoachName} • ${branchStudents.length} Students • ${br.avgAttendancePct}% Att`,
        parent: this.dataGroup,
        worldPos: { x: slot.x, z: slot.z },
        pickInfo: { type: 'branch', branch: br }
      });

      this._buildBranchPortal(group, {
        width: bWidth,
        depth: bDepth,
        height: 3.7,
        doorSide: slot.doorSide,
        accentHex: br.themeColor || '#3b82f6',
        branch: br,
        phase: bIdx * 1.1
      });

      // Long Rectangular Chess Table
      const tableTop = new THREE.Mesh(
        new THREE.BoxGeometry(tableLen, 0.18, 3.2),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.42 })
      );
      tableTop.position.set(0, 1.44, 0);
      tableTop.castShadow = true;
      tableTop.receiveShadow = true;
      group.add(tableTop);
      this._tagPick(tableTop, { type: 'branch', branch: br });

      [-tableLen / 2 + 1.0, 0, tableLen / 2 - 1.0].forEach((lx) => {
        [-1.1, 1.1].forEach((lz) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.38, 0.22), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
          leg.position.set(lx, 0.69, lz);
          group.add(leg);
        });
      });

      // Instanced 8x8 Chessboards & Chess Pieces
      const boards = new THREE.InstancedMesh(boardGeo, boardMat, pairs);
      const whitePieces = new THREE.InstancedMesh(pieceGeo, whitePieceMat, pairs * 4);
      const darkPieces = new THREE.InstancedMesh(pieceGeo, darkPieceMat, pairs * 4);
      const dummy = new THREE.Object3D();
      const chairTransforms = [];

      for (let p = 0; p < pairs; p++) {
        const px = -tableLen / 2 + 2.8 + p * 3.8;
        dummy.position.set(px, 1.56, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        boards.setMatrixAt(p, dummy.matrix);

        for (let k = 0; k < 4; k++) {
          const ox = -0.5 + k * 0.34;
          dummy.position.set(px + ox, 1.75, -0.55);
          dummy.updateMatrix();
          whitePieces.setMatrixAt(p * 4 + k, dummy.matrix);

          dummy.position.set(px + ox, 1.75, 0.55);
          dummy.updateMatrix();
          darkPieces.setMatrixAt(p * 4 + k, dummy.matrix);
        }

        const stuA = branchStudents[p * 2];
        if (stuA) {
          chairTransforms.push({ x: px, z: -2.4, rotY: 0 });
          const { group: gA, pickMeshes: pmA } = this._buildStylizedFigure(PALETTE[hashIdx(stuA.name)], { seated: true, scale: 0.92 });
          gA.position.set(px, 0, -2.4);
          group.add(gA);
          pmA.forEach((m) => this._tagPick(m, { type: 'student', student: stuA }));
          this.labelAnchors.push({
            id: `br-${br.id}-stu-${stuA.id}`,
            kind: 'student',
            student: stuA,
            worldPos: new THREE.Vector3(slot.x + px, 3.1, slot.z - 2.4),
            title: stuA.name,
            sub: `${stuA.rating} ELO • ${stuA.attendancePct}%`
          });
        }

        const stuB = branchStudents[p * 2 + 1];
        if (stuB) {
          chairTransforms.push({ x: px, z: 2.4, rotY: Math.PI });
          const { group: gB, pickMeshes: pmB } = this._buildStylizedFigure(PALETTE[hashIdx(stuB.name)], { seated: true, scale: 0.92 });
          gB.position.set(px, 0, 2.4);
          gB.rotation.y = Math.PI;
          group.add(gB);
          pmB.forEach((m) => this._tagPick(m, { type: 'student', student: stuB }));
          this.labelAnchors.push({
            id: `br-${br.id}-stu-${stuB.id}`,
            kind: 'student',
            student: stuB,
            worldPos: new THREE.Vector3(slot.x + px, 3.1, slot.z + 2.4),
            title: stuB.name,
            sub: `${stuB.rating} ELO • ${stuB.attendancePct}%`
          });
        }
      }

      group.add(boards, whitePieces, darkPieces);
      this._buildInstancedChairs(chairTransforms, group);

      // Standing Head Coach Figure (with gold badge & gentle pacing)
      const { group: coachGroup, pickMeshes: coachPick } = this._buildStylizedFigure(0x1e293b, { isCoach: true, seated: false, scale: 1.06 });
      coachGroup.position.set(-tableLen / 2 - 1.8, 0, 0);
      coachGroup.rotation.y = Math.PI / 2;
      group.add(coachGroup);
      coachPick.forEach((m) => this._tagPick(m, { type: 'branch', branch: br }));
      this._animNodes.coaches.push({ mesh: coachGroup, baseZ: 0, phase: bIdx * 1.4 });

      this.branchNodes.set(br.id, {
        pos: new THREE.Vector3(slot.x, 1.8, slot.z),
        doorSide: slot.doorSide,
        width: bWidth,
        depth: bDepth,
        branch: br
      });
      this.labelAnchors.push({
        id: `branch-${br.id}`,
        kind: 'branch',
        branch: br,
        worldPos: new THREE.Vector3(slot.x, 6.2, slot.z),
        title: br.name,
        sub: `${branchStudents.length} Students • ${br.headCoachName}`,
        accent: br.themeColor || '#3b82f6'
      });
    });
  }

  _updateWallCutaway() {
    const camPos = this.camera.position;
    const dir = new THREE.Vector3();
    for (let i = 0; i < this._cutawayWalls.length; i++) {
      const w = this._cutawayWalls[i];
      if (w.isSharedMat) continue;
      dir.subVectors(camPos, w.worldCenter).normalize();
      const facing = w.normal.dot(dir);
      const targetOpacity = facing > 0.2 ? 0.28 : 1.0;
      if (Math.abs(w.mesh.material.opacity - targetOpacity) > 0.02) {
        w.mesh.material.opacity += (targetOpacity - w.mesh.material.opacity) * 0.18;
        w.mesh.material.depthWrite = w.mesh.material.opacity > 0.85;
      }
    }
  }

  fly(pos, target, dur = 1.05) {
    this._fly = {
      t: 0,
      dur: this._reducedMotion ? 0.05 : dur,
      p0: this.camera.position.clone(),
      p1: new THREE.Vector3(...pos),
      t0: this.controls.target.clone(),
      t1: new THREE.Vector3(...target)
    };
  }

  setViewPreset(preset) {
    if (preset === 'campus') this.fly([42, 46, 82], [0, 1.5, -10]);
    else if (preset === 'students') this.fly([-24, 24, 34], [-54, 1.5, 10]);
    else if (preset === 'branches') this.fly([22, 32, 46], [52, 1.5, -2]);
    else if (preset === 'top') this.fly([0, 145, 0.2], [0, 0, -4]);
  }

  zoomBy(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const len = offset.length();
    const nextLen = THREE.MathUtils.clamp(len * factor, this.controls.minDistance, this.controls.maxDistance);
    offset.setLength(nextLen);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  flyToStudent(id) {
    const node = this.studentNodes.get(id);
    if (!node) return false;
    this.fly([node.pos.x + 8, 9, node.pos.z + 11], [node.pos.x, 1.8, node.pos.z]);
    return true;
  }

  _makePortalTexture(accentHex = '#3b82f6') {
    const key = `portal:${accentHex}`;
    if (this._textures[key]) return this._textures[key];
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, accentHex);
    grad.addColorStop(0.75, accentHex + '66');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer ring & inner ring for Plan View clarity
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(128, 128, 86, 0, Math.PI * 2);
    ctx.stroke();

    // Inward directional chevron pointing toward -Z (UV top = -Z when rotated -PI/2)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(128, 42);
    ctx.lineTo(168, 96);
    ctx.lineTo(144, 96);
    ctx.lineTo(144, 152);
    ctx.lineTo(112, 152);
    ctx.lineTo(112, 96);
    ctx.lineTo(88, 96);
    ctx.closePath();
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._textures[key] = tex;
    return tex;
  }

  _buildBranchPortal(group, { width, depth, height, doorSide, accentHex, branch, phase = 0 }) {
    const accentColor = new THREE.Color(accentHex);
    const dirVec = {
      north: [0, -1, 0],
      south: [0, 1, Math.PI],
      east: [1, 0, -Math.PI / 2],
      west: [-1, 0, Math.PI / 2]
    }[doorSide] || [0, 1, Math.PI];

    const entDist = (doorSide === 'north' || doorSide === 'south' ? depth : width) / 2 + 1.35;
    const pGroup = new THREE.Group();
    pGroup.position.set(dirVec[0] * entDist, 0, dirVec[1] * entDist);
    pGroup.rotation.y = dirVec[2];
    group.add(pGroup);

    // 1. Plan-view (Top-down) glowing portal pad on entrance threshold
    const padTex = this._makePortalTexture(accentHex);
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(2.65, 32),
      new THREE.MeshBasicMaterial({ map: padTex, transparent: true, opacity: 0.94, depthWrite: false })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.24, 0.2);
    pGroup.add(pad);
    this._tagPick(pad, { type: 'portal', branch });

    // 2. Animated pulsing outer ring (clearly visible in Plan View & 3D)
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pulseRing = new THREE.Mesh(new THREE.RingGeometry(2.45, 2.9, 32), pulseRingMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.set(0, 0.26, 0.2);
    pGroup.add(pulseRing);
    this._animNodes.portals.push({ mesh: pulseRing, mat: pulseRingMat, phase });

    // 3. 3D Glowing Portal Archway framing the doorway
    const pillarMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.85,
      roughness: 0.25
    });
    [-2.15, 2.15].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, height - 0.1, 10), pillarMat);
      pillar.position.set(px, (height - 0.1) / 2, -1.35);
      pGroup.add(pillar);
    });
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.26, 0.34), pillarMat);
    archBeam.position.set(0, height - 0.12, -1.35);
    pGroup.add(archBeam);

    // 4. Shimmering translucent energy curtain inside the doorway
    const curtainMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(4.0, height - 0.28), curtainMat);
    curtain.position.set(0, (height - 0.28) / 2 + 0.05, -1.35);
    pGroup.add(curtain);

    // 5. Generous invisible click hitbox for effortless clicking from Plan View or 3D
    const pickBox = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 4.4, 5.6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    pickBox.position.set(0, 2.1, -0.4);
    pGroup.add(pickBox);
    this._tagPick(pickBox, { type: 'portal', branch });
  }

  flyToBranch(id) {
    const node = this.branchNodes.get(id);
    if (!node) return false;
    this.fly([node.pos.x - 18, 18, node.pos.z + 22], [node.pos.x, 1.5, node.pos.z]);
    return true;
  }

  enterBranchPortal(id) {
    const node = this.branchNodes.get(id);
    if (!node) return false;
    const vec = {
      north: [0, -1],
      south: [0, 1],
      east: [1, 0],
      west: [-1, 0]
    }[node.doorSide] || [0, 1];
    const halfSpan = (node.doorSide === 'north' || node.doorSide === 'south' ? node.depth : node.width) / 2;
    const camDist = halfSpan + 6.5;
    this.fly(
      [node.pos.x + vec[0] * camDist, 7.2, node.pos.z + vec[1] * camDist],
      [node.pos.x - vec[0] * 2.5, 1.6, node.pos.z - vec[1] * 2.5],
      1.15
    );
    return true;
  }

  _clearHoverHighlight() {
    this._hoveredMeshes.forEach((m) => {
      if (m.material && m.userData._origEmissive !== undefined) {
        m.material.emissive.setHex(m.userData._origEmissive);
        m.material.emissiveIntensity = m.userData._origEmissiveInt || 0;
      }
    });
    this._hoveredMeshes = [];
  }

  _applyHoverHighlight(mesh) {
    this._clearHoverHighlight();
    if (!mesh || !mesh.material || !mesh.material.emissive) return;
    if (mesh.userData._origEmissive === undefined) {
      mesh.userData._origEmissive = mesh.material.emissive.getHex();
      mesh.userData._origEmissiveInt = mesh.material.emissiveIntensity || 0;
    }
    mesh.material.emissive.setHex(0x60a5fa);
    mesh.material.emissiveIntensity = 0.42;
    this._hoveredMeshes.push(mesh);
  }

  _pickHit(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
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
    if (hit) this._applyHoverHighlight(hit.object);
    else this._clearHoverHighlight();
    if (this.h.onHover) this.h.onHover(info, e.clientX, e.clientY);
  }

  _pointerClick(e) {
    const hit = this._pickHit(e);
    if (!hit || !hit.object.userData.info) return;
    if (this.h.onClick) this.h.onClick(hit.object.userData.info);
  }

  _projectLabels() {
    if (!this.h.onLabels) return;
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    const camPos = this.camera.position;
    const v = new THREE.Vector3();
    const out = [];

    for (let i = 0; i < this.labelAnchors.length; i++) {
      const a = this.labelAnchors[i];
      const dist = camPos.distanceTo(a.worldPos);
      if (a.kind === 'student' && dist > 44) continue;
      if (dist > 195) continue;

      v.copy(a.worldPos).project(this.camera);
      if (v.z > 1) continue;
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) continue;

      out.push({
        id: a.id,
        kind: a.kind,
        x: sx,
        y: sy,
        dist,
        title: a.title,
        sub: a.sub,
        accent: a.accent,
        branch: a.branch,
        student: a.student
      });
    }
    this.h.onLabels(out, camPos, this.controls.target);
  }

  resize() {
    if (this._disposed) return;
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this._composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _updateTimeLerp(dt) {
    if (!this._timeLerp) return;
    const l = this._timeLerp;
    l.t += dt / l.dur;
    const k = ease(Math.min(1, l.t));
    const { from, to } = l;

    this._skyUniforms.uZenith.value.lerpColors(from.zenith, to.zenith, k);
    this._skyUniforms.uMid.value.lerpColors(from.mid, to.mid, k);
    this._skyUniforms.uHorizon.value.lerpColors(from.horizon, to.horizon, k);
    this._skyUniforms.uSunDisc.value.lerpColors(from.sunDisc, to.sunDisc, k);
    this._skyUniforms.uStarAlpha.value = THREE.MathUtils.lerp(from.starAlpha, to.starAlpha, k);

    this._sunLight.color.lerpColors(from.sunColor, to.sunColor, k);
    this._sunLight.position.lerpVectors(from.sunPos, to.sunPos, k);
    this._skyUniforms.uSunDir.value.copy(this._sunLight.position).normalize();
    this._sunLight.intensity = THREE.MathUtils.lerp(from.sunIntensity, to.sunIntensity, k);

    this._hemiLight.color.lerpColors(from.hemiSky, to.hemiSky, k);
    this._hemiLight.groundColor.lerpColors(from.hemiGround, to.hemiGround, k);
    this._hemiLight.intensity = THREE.MathUtils.lerp(from.hemiIntensity, to.hemiIntensity, k);

    this._rimLight.color.lerpColors(from.rimColor, to.rimColor, k);
    this._rimLight.intensity = THREE.MathUtils.lerp(from.rimIntensity, to.rimIntensity, k);

    this.scene.fog.color.lerpColors(from.fogColor, to.fogColor, k);
    this.scene.fog.density = THREE.MathUtils.lerp(from.fogDensity, to.fogDensity, k);

    this._windowMat.emissiveIntensity = THREE.MathUtils.lerp(from.windowEmissive, to.windowEmissive, k);
    this._lampGlobeMat.emissiveIntensity = THREE.MathUtils.lerp(from.lampEmissive, to.lampEmissive, k);
    this._bloomPass.strength = THREE.MathUtils.lerp(from.bloomStrength, to.bloomStrength, k);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(from.exposure, to.exposure, k);

    const ptInt = THREE.MathUtils.lerp(from.pointLightIntensity || 2.2, to.pointLightIntensity, k);
    this._interiorLights.forEach((pt) => { pt.intensity = ptInt; });

    if (l.t >= 1) this._timeLerp = null;
  }

  _loop() {
    if (this._disposed) return;
    if (!this.host.isConnected) { this.dispose(); return; }
    this._raf = requestAnimationFrame(this._loop);

    if (document.hidden || !this._isInView || this._isScrolling) return;

    const tStart = performance.now();
    const isInteracting = Boolean(this._fly || this._timeLerp || this._isDragging);
    if (!isInteracting && tStart - this._lastDrawTime < 83) return; // ~12 FPS idle throttle
    this._lastDrawTime = tStart;
    const dt = Math.min(this._clock.getDelta(), 0.05);
    const elapsed = this._clock.elapsedTime;

    if (!this._reducedMotion) {
      if (!this.controls.autoRotate) {
        this._idleTimer += dt;
        if (this._idleTimer > 12) this.controls.autoRotate = true;
      }
      // Subtle idle animations (head bob & coach gentle pacing)
      for (let i = 0; i < this._animNodes.heads.length; i++) {
        const h = this._animNodes.heads[i];
        h.mesh.position.y = h.baseY + Math.sin(elapsed * 1.6 + h.phase) * 0.028;
      }
      for (let i = 0; i < this._animNodes.coaches.length; i++) {
        const c = this._animNodes.coaches[i];
        c.mesh.position.z = c.baseZ + Math.sin(elapsed * 0.65 + c.phase) * 1.6;
      }
      for (let i = 0; i < this._animNodes.portals.length; i++) {
        const p = this._animNodes.portals[i];
        const s = 1 + Math.sin(elapsed * 2.6 + p.phase) * 0.09;
        p.mesh.scale.set(s, s, 1);
        p.mat.opacity = 0.5 + 0.4 * Math.sin(elapsed * 2.6 + p.phase);
      }
    }

    if (this._fly) {
      const f = this._fly;
      f.t += dt / f.dur;
      const k = ease(Math.min(1, f.t));
      this.camera.position.lerpVectors(f.p0, f.p1, k);
      this.controls.target.lerpVectors(f.t0, f.t1, k);
      if (f.t >= 1) this._fly = null;
    }

    this._updateTimeLerp(dt);
    this.controls.update();
    this._updateWallCutaway();

    if (this._lowQuality) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this._composer.render();
    }

    this._projectLabels();

    // Auto low-quality fallback if frame times exceed 32ms consistently
    if (!this._autoLowChecked) {
      this._frameTimes.push(performance.now() - tStart);
      if (this._frameTimes.length >= 45) {
        const avg = this._frameTimes.reduce((a, b) => a + b, 0) / this._frameTimes.length;
        this._autoLowChecked = true;
        if (avg > 32 && !this._lowQuality) {
          this.setLowQuality(true);
        }
      }
    }
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    cancelAnimationFrame(this._raf);
    if (this._pointerRaf) cancelAnimationFrame(this._pointerRaf);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('scroll', this._onScroll, { capture: true });
    if (this._scrollTimer) clearTimeout(this._scrollTimer);
    this._io && this._io.disconnect();
    this._themeObs && this._themeObs.disconnect();
    this._ro && this._ro.disconnect();
    Object.values(this._textures || {}).forEach((tx) => tx && tx.dispose());
    this.controls.dispose();
    if (this._composer) this._composer.dispose();
    disposeObject(this.scene);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
