import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createRng,
  getTerrainHeight,
  isWater,
  WORLD_H,
  WORLD_W,
  type BuildingDef,
  type WorldPlan,
} from './worldData';
import { buildPixel3DTextures, type PixelTextureSet } from './pixel3DTextures';
import type { CameraSnapshot } from './PixelMapEngine';

const HALF_W = WORLD_W / 2;
const HALF_H = WORLD_H / 2;

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5);
const _hit = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _projVec = new THREE.Vector3();

/**
 * Interactive 3D Pixel-Art Satellite Engine for Carpentall (4800x2800, year 2065):
 * - Faithfully lifts the exact 2D GTA 2 satellite map into crisp, bright, readable 3D
 * - Bright neutral-base NearestFilter textures so wall/roof colors match 2D 1:1
 * - NW-to-SE sunlight matching the exact 2D map shadow direction
 * - Every building, vehicle, train, fence, barricade & tree grounded on getTerrainHeight(x, y)
 * - Unobstructed pixel coastlines, turquoise shallows, rivers & Woodland lake islands
 * - ZERO electricity / beacons / lit windows / fires
 */
export class Pixel3DMapEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: MapControls;
  private textures: PixelTextureSet;
  private isSoftwareGl: boolean;

  private keys = new Set<string>();
  private dustPoints: THREE.Points | null = null;
  private waterMesh: THREE.Mesh | null = null;
  private waterUniforms = { uTime: { value: 0 } };

  private animTargetPos: THREE.Vector3 | null = null;
  private animCamPos: THREE.Vector3 | null = null;
  private highPitch = false;

  private frameId = 0;
  private lastTime = performance.now();
  private startTime = performance.now();
  private disposed = false;

  constructor(
    container: HTMLElement,
    plan: WorldPlan,
    groundCanvas: HTMLCanvasElement,
    initialCam?: { camX: number; camY: number; zoom?: number },
  ) {
    this.container = container;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'block h-full w-full cursor-grab touch-none';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Match background & gentle horizon fog to outer deep ocean so the island stays razor-sharp
    this.scene = new THREE.Scene();
    const oceanFog = new THREE.Color('#142c39');
    this.scene.background = oceanFog;
    this.scene.fog = new THREE.FogExp2(oceanFog.getHex(), 0.000055);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, w / h, 6, 26000);

    this.controls = new MapControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.075;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 90;
    this.controls.maxDistance = 6800;
    this.controls.minPolarAngle = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.panSpeed = 1.2;
    this.controls.zoomSpeed = 1.18;
    this.controls.rotateSpeed = 0.72;
    this.controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    this.controls.addEventListener('start', this.cancelTransition);

    const initTx = initialCam ? initialCam.camX - HALF_W : 0;
    const initTz = initialCam ? initialCam.camY - HALF_H : 0;
    const initDist = initialCam?.zoom
      ? THREE.MathUtils.clamp(1150 / Math.max(initialCam.zoom, 0.2), 260, 5600)
      : 4250;
    this.controls.target.set(initTx, 1.5, initTz);
    // Crisp high satellite angle matching the 2D overview with strong 3D depth
    this.camera.position.set(initTx - initDist * 0.14, initDist * 0.84, initTz + initDist * 0.56);
    this.controls.update();

    // NW sunlight matching the exact SE shadow direction of the 2D GTA 2 satellite map
    const hemi = new THREE.HemisphereLight('#c8dad2', '#526242', 1.35);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ebe4cf', 1.85);
    sun.position.set(-1300, 1950, -1100);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -2550;
    sun.shadow.camera.right = 2550;
    sun.shadow.camera.top = 1650;
    sun.shadow.camera.bottom = -1650;
    sun.shadow.camera.near = 150;
    sun.shadow.camera.far = 5400;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.85;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight('#7e9490', 0.58);
    fill.position.set(1400, 750, 1100);
    this.scene.add(fill);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = buildPixel3DTextures(groundCanvas, maxAniso);

    this.buildTerrainAndWater();
    this.buildBuildings(plan.buildings);
    this.buildInfrastructure(plan);
    this.buildVehicles(plan.vehicles);
    this.buildTrees(plan.trees);
    this.buildMistAndSpores();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private cancelTransition = () => {
    this.animTargetPos = null;
    this.animCamPos = null;
  };

  private buildTerrainAndWater() {
    // High-resolution terrain grid so coastlines, rivers & northern mountain ridges stay crisp
    const segX = 240;
    const segZ = 140;
    const geo = new THREE.PlaneGeometry(WORLD_W, WORLD_H, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const wx = THREE.MathUtils.clamp(vx + HALF_W, 0, WORLD_W - 1);
      const wz = THREE.MathUtils.clamp(vz + HALF_H, 0, WORLD_H - 1);
      pos.setY(i, getTerrainHeight(wx, wz));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: this.textures.ground,
      roughness: 0.96,
      metalness: 0.02,
    });
    const terrain = new THREE.Mesh(geo, terrainMat);
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Outer infinite deep ocean basin matching pOceanDeep (#0e212e) seamlessly past island edges
    const deepGeo = new THREE.PlaneGeometry(24000, 24000, 1, 1);
    deepGeo.rotateX(-Math.PI / 2);
    const deepMat = new THREE.MeshStandardMaterial({
      color: '#102432',
      roughness: 0.72,
      metalness: 0.14,
    });
    const deepSea = new THREE.Mesh(deepGeo, deepMat);
    deepSea.position.y = -13.2;
    this.scene.add(deepSea);

    // Subtle translucent animated shimmer sitting strictly below beach level so pixel shores stay sharp
    const seaGeo = new THREE.PlaneGeometry(24000, 24000, 1, 1);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new THREE.MeshStandardMaterial({
      color: '#1b404e',
      roughness: 0.36,
      metalness: 0.22,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    seaMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.waterUniforms.uTime;
      shader.vertexShader =
        `varying vec2 vSeaPos;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n           vSeaPos = position.xz;`,
        );
      shader.fragmentShader =
        `uniform float uTime;\nvarying vec2 vSeaPos;\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float wave = sin(vSeaPos.x * 0.024 + uTime * 0.6) * cos(vSeaPos.y * 0.024 - uTime * 0.42);
           diffuseColor.rgb += vec3(0.035, 0.06, 0.06) * wave;`,
        );
    };
    const water = new THREE.Mesh(seaGeo, seaMat);
    water.position.y = -0.85;
    water.receiveShadow = true;
    this.waterMesh = water;
    this.scene.add(water);
  }

  private buildBuildings(buildings: BuildingDef[]) {
    const concreteGroup: BuildingDef[] = [];
    const brickGroup: BuildingDef[] = [];
    const indGroup: BuildingDef[] = [];
    const ruinGroup: BuildingDef[] = [];
    const gableGroup: BuildingDef[] = [];
    const hangarGroup: BuildingDef[] = [];

    const roofProps: { x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string }[] = [];
    const skylights: { x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string }[] = [];
    const roofTrees: { x: number; y: number; z: number; r: number }[] = [];
    const vineStrips: { x: number; y: number; z: number; w: number; h: number; ry: number }[] = [];

    const groundAt = (wx: number, wy: number) => Math.max(1.5, getTerrainHeight(wx, wy));

    const addRoofExtras = (b: BuildingDef, gy: number, h: number) => {
      const rng = createRng(b.seed);
      const cx = b.x + b.w / 2 - HALF_W;
      const cz = b.y + b.h / 2 - HALF_H;

      // Distinctive rooftop details matching the 2D satellite map
      if (
        b.kind === 'skyscraper' ||
        b.kind === 'apartment' ||
        b.kind === 'brickBlock' ||
        b.kind === 'hospital' ||
        b.kind === 'admin' ||
        b.kind === 'barracks'
      ) {
        roofProps.push({
          x: cx - b.w * 0.16,
          y: gy + h + 2.0,
          z: cz - b.h * 0.12,
          sx: Math.min(10, Math.max(3, b.w * 0.3)),
          sy: 3.8,
          sz: Math.min(8, Math.max(3, b.h * 0.3)),
          color: '#343832',
        });
      } else if (b.kind === 'factory' || b.kind === 'warehouse' || b.kind === 'workshop' || b.kind === 'station') {
        for (let sx = -b.w * 0.38; sx <= b.w * 0.38; sx += 14) {
          skylights.push({
            x: cx + sx,
            y: gy + h + 1.5,
            z: cz,
            sx: 5.5,
            sy: 0.9,
            sz: Math.max(3, b.h - 10),
            color: '#2d3635',
          });
        }
      } else if (b.kind === 'labWing') {
        for (let sx = -b.w * 0.38; sx <= b.w * 0.38; sx += 10) {
          skylights.push({
            x: cx + sx,
            y: gy + h + 1.5,
            z: cz,
            sx: 4.0,
            sy: 0.9,
            sz: Math.max(3, b.h - 8),
            color: '#2a3330',
          });
        }
      } else if (b.kind === 'townHall') {
        // Dead unpowered square clock-tower cupola + pyramidal cap
        roofProps.push({
          x: cx,
          y: gy + h + 4.8,
          z: cz,
          sx: 9,
          sy: 9.6,
          sz: 9,
          color: '#52544b',
        });
        roofProps.push({
          x: cx,
          y: gy + h + 10.6,
          z: cz,
          sx: 6.5,
          sy: 2.2,
          sz: 6.5,
          color: '#2f322c',
        });
      }

      for (let i = 0; i < b.rooftopTrees; i++) {
        const tx = cx + (rng() - 0.5) * Math.max(2, b.w - 8);
        const tz = cz + (rng() - 0.5) * Math.max(2, b.h - 8);
        roofTrees.push({ x: tx, y: gy + h, z: tz, r: 2.6 + rng() * 2.4 });
      }

      if (b.overgrowth > 0.45 && h >= 10) {
        if (b.vinesMask & 1) {
          vineStrips.push({ x: cx + (rng() - 0.5) * b.w * 0.4, y: gy + h * 0.58, z: cz - b.h / 2 - 0.38, w: b.w * (0.35 + rng() * 0.35), h: h * 0.84, ry: 0 });
        }
        if (b.vinesMask & 4) {
          vineStrips.push({ x: cx + (rng() - 0.5) * b.w * 0.4, y: gy + h * 0.54, z: cz + b.h / 2 + 0.38, w: b.w * (0.38 + rng() * 0.32), h: h * 0.88, ry: Math.PI });
        }
        if (b.vinesMask & 2) {
          vineStrips.push({ x: cx + b.w / 2 + 0.38, y: gy + h * 0.56, z: cz + (rng() - 0.5) * b.h * 0.4, w: b.h * (0.35 + rng() * 0.35), h: h * 0.84, ry: Math.PI / 2 });
        }
        if (b.vinesMask & 8) {
          vineStrips.push({ x: cx - b.w / 2 - 0.38, y: gy + h * 0.56, z: cz + (rng() - 0.5) * b.h * 0.4, w: b.h * (0.35 + rng() * 0.35), h: h * 0.84, ry: -Math.PI / 2 });
        }
      }
    };

    const foundation = 14.0; // Deep skirt so buildings on slopes never float

    for (const b of buildings) {
      const h = b.height * 1.15;
      const cx = b.x + b.w / 2 - HALF_W;
      const cz = b.y + b.h / 2 - HALF_H;
      const gy = groundAt(b.x + b.w / 2, b.y + b.h / 2);

      if (b.kind === 'coolingTower') {
        const pts: THREE.Vector2[] = [];
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          const waist = 1 - Math.sin(t * Math.PI * 0.9) * 0.25;
          pts.push(new THREE.Vector2((b.w / 2) * waist, t * h));
        }
        const tower = new THREE.Mesh(
          new THREE.LatheGeometry(pts, 18),
          new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.94, metalness: 0.04, side: THREE.DoubleSide }),
        );
        tower.position.set(cx, gy, cz);
        tower.castShadow = !this.isSoftwareGl;
        tower.receiveShadow = true;
        this.scene.add(tower);

        const cap = new THREE.Mesh(
          new THREE.CircleGeometry(b.w * 0.36, 16),
          new THREE.MeshStandardMaterial({ color: '#171a16', roughness: 1 }),
        );
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(cx, gy + h - 1.5, cz);
        this.scene.add(cap);

        const mossRing = new THREE.Mesh(
          new THREE.CylinderGeometry(b.w * 0.505, b.w * 0.52, h * 0.24, 16),
          new THREE.MeshStandardMaterial({ color: b.mossColor, roughness: 0.98 }),
        );
        mossRing.position.set(cx, gy + h * 0.12, cz);
        this.scene.add(mossRing);
        continue;
      }

      if (b.kind === 'reactor') {
        const baseCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(b.w / 2, b.w / 2, h * 0.65, 16),
          new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.92 }),
        );
        baseCyl.position.set(cx, gy + h * 0.325, cz);
        baseCyl.castShadow = !this.isSoftwareGl;
        baseCyl.receiveShadow = true;
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(b.w / 2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.9 }),
        );
        dome.position.set(cx, gy + h * 0.65, cz);
        dome.castShadow = !this.isSoftwareGl;
        this.scene.add(baseCyl, dome);
        continue;
      }

      if (b.kind === 'silo' || b.kind === 'waterTower' || b.kind === 'tank') {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(b.w / 2, b.w / 2, h, 14),
          new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.85, metalness: b.kind === 'tank' ? 0.35 : 0.22 }),
        );
        cyl.position.set(cx, gy + h / 2, cz);
        cyl.castShadow = !this.isSoftwareGl;
        cyl.receiveShadow = true;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(b.w * 0.44, b.w * 0.44, 1.3, 14),
          new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.84 }),
        );
        cap.position.set(cx, gy + h + 0.45, cz);
        this.scene.add(cyl, cap);
        continue;
      }

      if (b.kind === 'smokestack') {
        const stack = new THREE.Mesh(
          new THREE.CylinderGeometry(b.w * 0.32, b.w * 0.52, h, 12),
          new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.94 }),
        );
        stack.position.set(cx, gy + h / 2, cz);
        stack.castShadow = !this.isSoftwareGl;
        stack.receiveShadow = true;
        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(b.w * 0.35, b.w * 0.35, 2.5, 12),
          new THREE.MeshStandardMaterial({ color: '#1b1917', roughness: 1.0 }),
        );
        rim.position.set(cx, gy + h - 0.8, cz);
        this.scene.add(stack, rim);
        continue;
      }

      if (b.kind === 'radarDome') {
        const ped = new THREE.Mesh(
          new THREE.CylinderGeometry(b.w * 0.44, b.w * 0.52, Math.max(4, h * 0.55) + foundation * 0.5, 12),
          new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.92 }),
        );
        ped.position.set(cx, gy + Math.max(2, h * 0.275) - foundation * 0.25, cz);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(b.w * 0.48, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
          new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.88 }),
        );
        dome.position.set(cx, gy + Math.max(3, h * 0.52), cz);
        ped.castShadow = !this.isSoftwareGl;
        dome.castShadow = !this.isSoftwareGl;
        this.scene.add(ped, dome);
        continue;
      }

      if (b.kind === 'controlTower') {
        const shaft = new THREE.Mesh(
          new THREE.BoxGeometry(b.w * 0.62, h * 0.78 + foundation, b.h * 0.62),
          new THREE.MeshStandardMaterial({ map: this.textures.facadeConcrete, color: b.wallColor, roughness: 0.9 }),
        );
        shaft.position.set(cx, gy + h * 0.39 - foundation / 2, cz);
        shaft.castShadow = !this.isSoftwareGl;
        const cab = new THREE.Mesh(
          new THREE.CylinderGeometry(b.w * 0.65, b.w * 0.52, 7.5, 8),
          new THREE.MeshStandardMaterial({ color: '#1b2224', roughness: 0.45, metalness: 0.35 }),
        );
        cab.position.set(cx, gy + h * 0.84, cz);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(b.w * 0.72, b.w * 0.72, 2.0, 8),
          new THREE.MeshStandardMaterial({ color: b.roofTrim, roughness: 0.92 }),
        );
        cap.position.set(cx, gy + h * 0.94, cz);
        this.scene.add(shaft, cab, cap);
        continue;
      }

      if (b.kind === 'lookoutTower') {
        const legMat = new THREE.MeshStandardMaterial({ color: b.wallDark, roughness: 0.96 });
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(2.0, h * 0.78 + 4, 2.0), legMat);
            leg.position.set(cx + sx * b.w * 0.34, gy + h * 0.39 - 2, cz + sz * b.h * 0.34);
            this.scene.add(leg);
          }
        }
        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 3, 2, b.h + 3),
          new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.96 }),
        );
        deck.position.set(cx, gy + h * 0.78, cz);
        const cab = new THREE.Mesh(
          new THREE.BoxGeometry(b.w * 0.85, 7, b.h * 0.85),
          new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.92 }),
        );
        cab.position.set(cx, gy + h * 0.88, cz);
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(b.w * 0.78, 5, 4),
          new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.94 }),
        );
        cap.rotation.y = Math.PI / 4;
        cap.position.set(cx, gy + h + 3.5, cz);
        this.scene.add(deck, cab, cap);
        continue;
      }

      if (b.kind === 'ammoBunker') {
        const archGeo = new THREE.CylinderGeometry(b.h / 2, b.h / 2, b.w, 10, 1, false, 0, Math.PI);
        archGeo.rotateZ(Math.PI / 2);
        const berm = new THREE.Mesh(
          archGeo,
          new THREE.MeshStandardMaterial({ color: '#3b4d2b', roughness: 0.98 }),
        );
        berm.position.set(cx, gy, cz);
        berm.scale.set(1, h / (b.h * 0.6), 1);
        berm.receiveShadow = true;
        // Concrete blast door vestibule matching 2D map
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(Math.min(12, b.w - 12), Math.max(5, h * 0.48), 3.6),
          new THREE.MeshStandardMaterial({ color: '#4f5448', roughness: 0.92 }),
        );
        door.position.set(cx, gy + Math.max(2.5, h * 0.24), cz + b.h * 0.48);
        this.scene.add(berm, door);
        continue;
      }

      if (b.kind === 'gasStation') {
        // Open abandoned gas station canopy + 4 support pillars + recessed pump island matching 2D
        const canopy = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, 2.2, b.h),
          new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.88 }),
        );
        canopy.position.set(cx, gy + h, cz);
        canopy.castShadow = !this.isSoftwareGl;
        const trimN = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 0.6, 1.0, 2.4),
          new THREE.MeshStandardMaterial({ color: b.roofTrim, roughness: 0.9 }),
        );
        trimN.position.set(cx, gy + h + 1.0, cz - b.h / 2 + 1.2);
        const trimS = trimN.clone();
        trimS.position.z = cz + b.h / 2 - 1.2;
        const pMat = new THREE.MeshStandardMaterial({ color: '#4f5149', roughness: 0.9, metalness: 0.2 });
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const p = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 1.8), pMat);
            p.position.set(cx + sx * (b.w * 0.36), gy + h / 2, cz + sz * (b.h * 0.32));
            this.scene.add(p);
          }
        }
        const island = new THREE.Mesh(
          new THREE.BoxGeometry(b.w * 0.68, 2.6, 4.0),
          new THREE.MeshStandardMaterial({ color: '#5c5a50', roughness: 0.94 }),
        );
        island.position.set(cx, gy + 1.3, cz);
        this.scene.add(canopy, trimN, trimS, island);
        continue;
      }

      if (b.kind === 'church') {
        const nave = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, h * 0.62 + foundation, b.h),
          new THREE.MeshStandardMaterial({ map: this.textures.facadeBrick, color: b.wallColor, roughness: 0.94 }),
        );
        nave.position.set(cx, gy + h * 0.31 - foundation / 2, cz);
        nave.castShadow = !this.isSoftwareGl;
        nave.receiveShadow = true;

        const prismShape = new THREE.Shape();
        prismShape.moveTo(-0.52, 0);
        prismShape.lineTo(0.52, 0);
        prismShape.lineTo(0, 0.55);
        prismShape.closePath();
        const gGeo = new THREE.ExtrudeGeometry(prismShape, { depth: 1.04, bevelEnabled: false });
        gGeo.translate(0, 0, -0.52);
        const nRoof = new THREE.Mesh(
          gGeo,
          new THREE.MeshStandardMaterial({ map: this.textures.roofMoss, color: b.roofColor, roughness: 0.92 }),
        );
        nRoof.rotation.y = Math.PI / 2;
        nRoof.scale.set(b.h, 11, b.w);
        nRoof.position.set(cx, gy + h * 0.62, cz);
        nRoof.castShadow = !this.isSoftwareGl;

        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(16, h * 1.45 + foundation, 16),
          new THREE.MeshStandardMaterial({ map: this.textures.facadeConcrete, color: b.wallColor, roughness: 0.92 }),
        );
        tower.position.set(cx - b.w * 0.34, gy + h * 0.725 - foundation / 2, cz);
        tower.castShadow = !this.isSoftwareGl;
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(10.5, 22, 4),
          new THREE.MeshStandardMaterial({ color: '#2b2d2b', roughness: 0.88 }),
        );
        spire.rotation.y = Math.PI / 4;
        spire.position.set(cx - b.w * 0.34, gy + h * 1.45 + 11, cz);
        spire.castShadow = !this.isSoftwareGl;

        // Subtle stone cross finial on steeple apex
        const crossMat = new THREE.MeshStandardMaterial({ color: '#9a9486', roughness: 0.85 });
        const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2, 1.1), crossMat);
        crossV.position.set(cx - b.w * 0.34, gy + h * 1.45 + 24.5, cz);
        const crossH = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 1.0), crossMat);
        crossH.position.set(cx - b.w * 0.34, gy + h * 1.45 + 25.4, cz);
        this.scene.add(nave, nRoof, tower, spire, crossV, crossH);
        continue;
      }

      if (b.kind === 'school') {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, h + foundation, b.h),
          new THREE.MeshStandardMaterial({ map: this.textures.facadeBrick, color: b.wallColor, roughness: 0.92 }),
        );
        body.position.set(cx, gy + h / 2 - foundation / 2, cz);
        body.castShadow = !this.isSoftwareGl;
        body.receiveShadow = true;
        // Pitched clay-tile roof matching 2D school ridge
        const prismShape = new THREE.Shape();
        prismShape.moveTo(-0.52, 0);
        prismShape.lineTo(0.52, 0);
        prismShape.lineTo(0, 0.5);
        prismShape.closePath();
        const rGeo = new THREE.ExtrudeGeometry(prismShape, { depth: 1.04, bevelEnabled: false });
        rGeo.translate(0, 0, -0.52);
        const roof = new THREE.Mesh(
          rGeo,
          new THREE.MeshStandardMaterial({ map: this.textures.roofMoss, color: b.roofColor, roughness: 0.94 }),
        );
        const ridgeAlongX = b.w >= b.h;
        roof.rotation.y = ridgeAlongX ? Math.PI / 2 : 0;
        roof.scale.set(ridgeAlongX ? b.h : b.w, 6.8, ridgeAlongX ? b.w : b.h);
        roof.position.set(cx, gy + h, cz);
        roof.castShadow = !this.isSoftwareGl;
        this.scene.add(body, roof);
        continue;
      }

      if (b.kind === 'police') {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, h + foundation, b.h),
          new THREE.MeshStandardMaterial({ map: this.textures.facadeConcrete, color: b.wallColor, roughness: 0.92 }),
        );
        body.position.set(cx, gy + h / 2 - foundation / 2, cz);
        body.castShadow = !this.isSoftwareGl;
        body.receiveShadow = true;
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 0.8, 1.4, b.h + 0.8),
          new THREE.MeshStandardMaterial({ color: b.roofTrim, roughness: 0.92 }),
        );
        rim.position.set(cx, gy + h + 0.7, cz);
        const inner = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(2, b.w - 3.6), 1.5, Math.max(2, b.h - 3.6)),
          new THREE.MeshStandardMaterial({ map: this.textures.roofMoss, color: b.roofColor, roughness: 0.94 }),
        );
        inner.position.set(cx, gy + h + 0.75, cz);
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 1, 1.6, 4.2),
          new THREE.MeshStandardMaterial({ color: b.accentColor || '#2d4c6b', roughness: 0.85 }),
        );
        trim.position.set(cx, gy + h + 1.6, cz - b.h * 0.41);
        this.scene.add(body, rim, inner, trim);
        addRoofExtras(b, gy, h + 1.2);
        continue;
      }

      if (b.kind === 'mall') {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, h + foundation, b.h),
          new THREE.MeshStandardMaterial({ map: this.textures.facadeConcrete, color: b.wallColor, roughness: 0.92 }),
        );
        body.position.set(cx, gy + h / 2 - foundation / 2, cz);
        body.castShadow = !this.isSoftwareGl;
        body.receiveShadow = true;
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 1.0, 1.6, b.h + 1.0),
          new THREE.MeshStandardMaterial({ color: b.roofTrim, roughness: 0.92 }),
        );
        rim.position.set(cx, gy + h + 0.8, cz);
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(2, b.w - 4), 1.7, Math.max(2, b.h - 4)),
          new THREE.MeshStandardMaterial({ map: this.textures.roofMoss, color: b.roofColor, roughness: 0.95 }),
        );
        roof.position.set(cx, gy + h + 0.85, cz);
        this.scene.add(body, rim, roof);
        for (let sx = -b.w * 0.34; sx <= b.w * 0.34; sx += 28) {
          const sky = new THREE.Mesh(
            new THREE.BoxGeometry(15, 2.2, Math.max(6, b.h - 24)),
            new THREE.MeshStandardMaterial({ color: '#242f2e', roughness: 0.52, metalness: 0.25 }),
          );
          sky.position.set(cx + sx, gy + h + 2.0, cz);
          this.scene.add(sky);
        }
        roofProps.push({ x: cx - b.w * 0.42, y: gy + h + 3.2, z: cz - b.h * 0.32, sx: 12, sy: 3.4, sz: 10, color: '#5c5e54' });
        roofProps.push({ x: cx + b.w * 0.38, y: gy + h + 3.2, z: cz + b.h * 0.3, sx: 14, sy: 3.4, sz: 10, color: '#5c5e54' });
        addRoofExtras(b, gy, h + 1.6);
        continue;
      }

      if (b.kind === 'hospital') {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, h + foundation, b.h),
          new THREE.MeshStandardMaterial({ map: this.textures.facadeConcrete, color: b.wallColor, roughness: 0.9 }),
        );
        body.position.set(cx, gy + h / 2 - foundation / 2, cz);
        body.castShadow = !this.isSoftwareGl;
        body.receiveShadow = true;
        const hRoof = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 0.8, 1.5, b.h + 0.8),
          new THREE.MeshStandardMaterial({ map: this.textures.roofHospital, roughness: 0.94 }),
        );
        hRoof.position.set(cx, gy + h + 0.75, cz);
        hRoof.receiveShadow = true;
        this.scene.add(body, hRoof);
        addRoofExtras(b, gy, h + 1.4);
        continue;
      }

      if (b.kind === 'labCore') {
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, h + foundation, b.h),
          new THREE.MeshStandardMaterial({ map: this.textures.facadeConcrete, color: b.wallColor, roughness: 0.88 }),
        );
        base.position.set(cx, gy + h / 2 - foundation / 2, cz);
        base.castShadow = !this.isSoftwareGl;
        base.receiveShadow = true;

        const armX = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 4, h * 0.34, Math.max(8, b.h * 0.34)),
          new THREE.MeshStandardMaterial({ color: '#7a7f78', roughness: 0.9 }),
        );
        armX.position.set(cx, gy + h + h * 0.14, cz);

        const armZ = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(8, b.w * 0.34), h * 0.34, b.h + 4),
          new THREE.MeshStandardMaterial({ color: '#7a7f78', roughness: 0.9 }),
        );
        armZ.position.set(cx, gy + h + h * 0.14, cz);

        const coreHub = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(8, b.w * 0.28), 5.0, Math.max(8, b.h * 0.28)),
          new THREE.MeshStandardMaterial({ color: b.accentColor || '#5c6640', roughness: 0.92 }),
        );
        coreHub.position.set(cx, gy + h + h * 0.34, cz);
        // Dark dead skylight cross strips matching 2D
        skylights.push({ x: cx, y: gy + h + h * 0.32, z: cz, sx: b.w - 10, sy: 0.8, sz: 5.5, color: '#242b29' });
        skylights.push({ x: cx, y: gy + h + h * 0.32, z: cz, sx: 5.5, sy: 0.8, sz: b.h - 10, color: '#242b29' });

        this.scene.add(base, armX, armZ, coreHub);
        addRoofExtras(b, gy, h + h * 0.34);
        continue;
      }

      if (b.kind === 'hangar') {
        hangarGroup.push(b);
        continue;
      }

      if (
        b.kind === 'house' ||
        b.kind === 'cottage' ||
        b.kind === 'lodge' ||
        b.kind === 'cabin' ||
        b.kind === 'barn' ||
        b.kind === 'sawmill' ||
        b.kind === 'quarantineTent' ||
        b.kind === 'tent'
      ) {
        gableGroup.push(b);
        continue;
      }

      if (b.kind === 'ruin') {
        ruinGroup.push(b);
      } else if (b.kind === 'brickBlock' || b.kind === 'shop' || b.kind === 'townHall') {
        brickGroup.push(b);
      } else if (
        b.kind === 'factory' ||
        b.kind === 'warehouse' ||
        b.kind === 'workshop' ||
        b.kind === 'container' ||
        b.kind === 'station' ||
        b.kind === 'transformer'
      ) {
        indGroup.push(b);
      } else {
        concreteGroup.push(b);
      }
      addRoofExtras(b, gy, h);
    }

    const buildBoxInst = (list: BuildingDef[], map: THREE.Texture, roughness = 0.92, metalness = 0.08) => {
      if (list.length === 0) return;
      const bodyInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ map, roughness, metalness }),
        list.length,
      );
      bodyInst.castShadow = !this.isSoftwareGl;
      bodyInst.receiveShadow = true;

      // Crisp parapet rim matching 2D roofTrim around every building!
      const trimInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 }),
        list.length,
      );
      trimInst.receiveShadow = true;

      const roofInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ map: this.textures.roofMoss, roughness: 0.96, metalness: 0.02 }),
        list.length,
      );
      roofInst.receiveShadow = true;

      const roofHoles: { x: number; y: number; z: number; sx: number; sz: number }[] = [];

      list.forEach((b, i) => {
        const h = b.height * 1.15;
        const cx = b.x + b.w / 2 - HALF_W;
        const cz = b.y + b.h / 2 - HALF_H;
        const gy = groundAt(b.x + b.w / 2, b.y + b.h / 2);

        _dummy.position.set(cx, gy + (h - foundation) / 2, cz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(b.w, h + foundation, b.h);
        _dummy.updateMatrix();
        bodyInst.setMatrixAt(i, _dummy.matrix);
        bodyInst.setColorAt(i, _color.set(b.wallColor));

        _dummy.position.set(cx, gy + h + 0.55, cz);
        _dummy.scale.set(b.w + 0.6, 1.1, b.h + 0.6);
        _dummy.updateMatrix();
        trimInst.setMatrixAt(i, _dummy.matrix);
        trimInst.setColorAt(i, _color.set(b.roofTrim));

        _dummy.position.set(cx, gy + h + 0.66, cz);
        _dummy.scale.set(Math.max(1, b.w - 3.2), 1.0, Math.max(1, b.h - 3.2));
        _dummy.updateMatrix();
        roofInst.setMatrixAt(i, _dummy.matrix);
        _color.set(b.roofColor).lerp(new THREE.Color(b.mossColor), b.overgrowth * 0.28);
        roofInst.setColorAt(i, _color);

        if (b.collapsed || b.kind === 'ruin') {
          roofHoles.push({
            x: cx,
            y: gy + h + 1.24,
            z: cz,
            sx: Math.max(4, b.w * 0.52),
            sz: Math.max(4, b.h * 0.48),
          });
        }
      });

      bodyInst.instanceMatrix.needsUpdate = true;
      if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
      bodyInst.computeBoundingSphere();

      trimInst.instanceMatrix.needsUpdate = true;
      if (trimInst.instanceColor) trimInst.instanceColor.needsUpdate = true;
      trimInst.computeBoundingSphere();

      roofInst.instanceMatrix.needsUpdate = true;
      if (roofInst.instanceColor) roofInst.instanceColor.needsUpdate = true;
      roofInst.computeBoundingSphere();

      this.scene.add(bodyInst, trimInst, roofInst);

      if (roofHoles.length > 0) {
        const holeInst = new THREE.InstancedMesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshStandardMaterial({ color: '#141612', roughness: 1.0, polygonOffset: true, polygonOffsetFactor: -1 }),
          roofHoles.length,
        );
        roofHoles.forEach((hDef, idx) => {
          _dummy.position.set(hDef.x, hDef.y, hDef.z);
          _dummy.rotation.set(-Math.PI / 2, 0, 0);
          _dummy.scale.set(hDef.sx, hDef.sz, 1);
          _dummy.updateMatrix();
          holeInst.setMatrixAt(idx, _dummy.matrix);
        });
        holeInst.instanceMatrix.needsUpdate = true;
        holeInst.computeBoundingSphere();
        this.scene.add(holeInst);
      }
    };

    buildBoxInst(concreteGroup, this.textures.facadeConcrete, 0.9, 0.08);
    buildBoxInst(brickGroup, this.textures.facadeBrick, 0.94, 0.04);
    buildBoxInst(indGroup, this.textures.facadeIndustrial, 0.84, 0.22);
    buildBoxInst(ruinGroup, this.textures.facadeRuin, 0.98, 0.02);

    // Gable Houses, Cottages, Lodges, Cabins, Barns, Sawmills & Quarantine Tents
    if (gableGroup.length > 0) {
      const wallInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94 }),
        gableGroup.length,
      );
      wallInst.castShadow = !this.isSoftwareGl;
      wallInst.receiveShadow = true;

      const prismShape = new THREE.Shape();
      prismShape.moveTo(-0.55, 0);
      prismShape.lineTo(0.55, 0);
      prismShape.lineTo(0, 0.55);
      prismShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(prismShape, { depth: 1.04, bevelEnabled: false });
      roofGeo.translate(0, 0, -0.52);
      const roofInst = new THREE.InstancedMesh(
        roofGeo,
        new THREE.MeshStandardMaterial({ map: this.textures.roofMoss, roughness: 0.95 }),
        gableGroup.length,
      );
      roofInst.castShadow = !this.isSoftwareGl;
      roofInst.receiveShadow = true;

      gableGroup.forEach((b, i) => {
        const isTent = b.kind === 'quarantineTent' || b.kind === 'tent';
        const h = b.kind === 'tent' ? b.height * 0.28 : isTent ? b.height * 0.45 : b.height * 0.85;
        const cx = b.x + b.w / 2 - HALF_W;
        const cz = b.y + b.h / 2 - HALF_H;
        const gy = groundAt(b.x + b.w / 2, b.y + b.h / 2);

        _dummy.position.set(cx, gy + (h - foundation) / 2, cz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(b.w, h + foundation, b.h);
        _dummy.updateMatrix();
        wallInst.setMatrixAt(i, _dummy.matrix);
        wallInst.setColorAt(i, _color.set(b.wallColor));

        const ridgeAlongX = b.w >= b.h;
        _dummy.position.set(cx, gy + h, cz);
        _dummy.rotation.set(0, ridgeAlongX ? Math.PI / 2 : 0, 0);
        _dummy.scale.set(ridgeAlongX ? b.h : b.w, isTent ? 5.2 : 6.8, ridgeAlongX ? b.w : b.h);
        _dummy.updateMatrix();
        roofInst.setMatrixAt(i, _dummy.matrix);
        roofInst.setColorAt(i, _color.set(b.roofColor).lerp(new THREE.Color(b.mossColor), isTent ? 0.1 : 0.24));
      });
      wallInst.instanceMatrix.needsUpdate = true;
      if (wallInst.instanceColor) wallInst.instanceColor.needsUpdate = true;
      wallInst.computeBoundingSphere();
      roofInst.instanceMatrix.needsUpdate = true;
      if (roofInst.instanceColor) roofInst.instanceColor.needsUpdate = true;
      roofInst.computeBoundingSphere();
      this.scene.add(wallInst, roofInst);
    }

    // Military Arched Barrel-Vault Hangars with dark recessed door bays
    for (const b of hangarGroup) {
      const h = b.height * 1.15;
      const cx = b.x + b.w / 2 - HALF_W;
      const cz = b.y + b.h / 2 - HALF_H;
      const gy = groundAt(b.x + b.w / 2, b.y + b.h / 2);
      const archGeo = new THREE.CylinderGeometry(b.h / 2, b.h / 2, b.w, 12, 1, false, 0, Math.PI);
      archGeo.rotateZ(Math.PI / 2);
      const arch = new THREE.Mesh(
        archGeo,
        new THREE.MeshStandardMaterial({ map: this.textures.facadeIndustrial, color: b.roofColor, roughness: 0.88, metalness: 0.24 }),
      );
      arch.position.set(cx, gy, cz);
      arch.scale.set(1, h / (b.h * 0.55), 1);
      arch.castShadow = !this.isSoftwareGl;
      arch.receiveShadow = true;
      const doorW = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, h * 0.58, b.h * 0.72),
        new THREE.MeshStandardMaterial({ color: '#1b1f1a', roughness: 0.96 }),
      );
      doorW.position.set(cx - b.w / 2 + 0.5, gy + h * 0.29, cz);
      const doorE = doorW.clone();
      doorE.position.x = cx + b.w / 2 - 0.5;
      this.scene.add(arch, doorW, doorE);
    }

    if (roofProps.length > 0) {
      const rpInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 }),
        roofProps.length,
      );
      roofProps.forEach((p, i) => {
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(p.sx, p.sy, p.sz);
        _dummy.updateMatrix();
        rpInst.setMatrixAt(i, _dummy.matrix);
        rpInst.setColorAt(i, _color.set(p.color));
      });
      rpInst.instanceMatrix.needsUpdate = true;
      if (rpInst.instanceColor) rpInst.instanceColor.needsUpdate = true;
      rpInst.computeBoundingSphere();
      this.scene.add(rpInst);
    }

    if (skylights.length > 0) {
      const skInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.52, metalness: 0.26 }),
        skylights.length,
      );
      skylights.forEach((s, i) => {
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(s.sx, s.sy, s.sz);
        _dummy.updateMatrix();
        skInst.setMatrixAt(i, _dummy.matrix);
        skInst.setColorAt(i, _color.set(s.color));
      });
      skInst.instanceMatrix.needsUpdate = true;
      if (skInst.instanceColor) skInst.instanceColor.needsUpdate = true;
      skInst.computeBoundingSphere();
      this.scene.add(skInst);
    }

    if (vineStrips.length > 0) {
      const vInst = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshStandardMaterial({
          map: this.textures.vines,
          alphaTest: 0.42,
          roughness: 0.96,
          side: THREE.DoubleSide,
        }),
        vineStrips.length,
      );
      vineStrips.forEach((v, i) => {
        _dummy.position.set(v.x, v.y, v.z);
        _dummy.rotation.set(0, v.ry, 0);
        _dummy.scale.set(v.w, v.h, 1);
        _dummy.updateMatrix();
        vInst.setMatrixAt(i, _dummy.matrix);
        vInst.setColorAt(i, _color.set(i % 2 === 0 ? '#d8e6cc' : '#b8cea4'));
      });
      vInst.instanceMatrix.needsUpdate = true;
      if (vInst.instanceColor) vInst.instanceColor.needsUpdate = true;
      vInst.computeBoundingSphere();
      this.scene.add(vInst);
    }

    if (roofTrees.length > 0) {
      const rtInst = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 }),
        roofTrees.length,
      );
      roofTrees.forEach((t, i) => {
        _dummy.position.set(t.x, t.y + t.r * 0.72, t.z);
        _dummy.rotation.set(0, i * 1.1, 0);
        _dummy.scale.set(t.r, t.r * 0.85, t.r);
        _dummy.updateMatrix();
        rtInst.setMatrixAt(i, _dummy.matrix);
        rtInst.setColorAt(i, _color.set(i % 3 === 0 ? '#2f4922' : i % 3 === 1 ? '#456130' : '#3a5429'));
      });
      rtInst.instanceMatrix.needsUpdate = true;
      if (rtInst.instanceColor) rtInst.instanceColor.needsUpdate = true;
      rtInst.computeBoundingSphere();
      this.scene.add(rtInst);
    }
  }

  private buildInfrastructure(plan: WorldPlan) {
    const deckMat = new THREE.MeshStandardMaterial({ color: '#686a5e', roughness: 0.94 });
    const railMat = new THREE.MeshStandardMaterial({ color: '#3b4e2b', roughness: 0.98 });

    for (const b of plan.bridges) {
      const cx = b.x + b.w / 2 - HALF_W;
      const cz = b.y + b.h / 2 - HALF_H;
      if (b.broken) {
        const s1 = new THREE.Mesh(new THREE.BoxGeometry(b.w, 3, b.h * 0.36), deckMat);
        s1.position.set(cx, 3.0, cz - b.h * 0.32);
        s1.rotation.x = 0.08;
        const s2 = new THREE.Mesh(new THREE.BoxGeometry(b.w, 3, b.h * 0.34), deckMat);
        s2.position.set(cx, 2.2, cz + b.h * 0.32);
        s2.rotation.x = -0.14;
        const chunk = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.6, 2.6, 12), deckMat);
        chunk.position.set(cx - 2, -0.4, cz + 2);
        chunk.rotation.set(0.18, 0.25, -0.22);
        this.scene.add(s1, s2, chunk);
      } else {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(b.w, 2.6, b.h), deckMat);
        deck.position.set(cx, 3.1, cz);
        deck.castShadow = !this.isSoftwareGl;
        deck.receiveShadow = true;
        this.scene.add(deck);

        const pierMat = new THREE.MeshStandardMaterial({ color: '#3b4036', roughness: 0.98 });
        const pier1 = new THREE.Mesh(new THREE.BoxGeometry(b.horizontal ? 4 : b.w * 0.85, 8, b.horizontal ? b.h * 0.85 : 4), pierMat);
        pier1.position.set(cx + (b.horizontal ? -b.w * 0.25 : 0), -1.0, cz + (b.horizontal ? 0 : -b.h * 0.25));
        const pier2 = new THREE.Mesh(new THREE.BoxGeometry(b.horizontal ? 4 : b.w * 0.85, 8, b.horizontal ? b.h * 0.85 : 4), pierMat);
        pier2.position.set(cx + (b.horizontal ? b.w * 0.25 : 0), -1.0, cz + (b.horizontal ? 0 : b.h * 0.25));
        this.scene.add(pier1, pier2);

        if (!b.horizontal) {
          const rL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, b.h), railMat);
          rL.position.set(cx - b.w / 2 + 1.2, 4.7, cz);
          const rR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, b.h), railMat);
          rR.position.set(cx + b.w / 2 - 1.2, 4.7, cz);
          this.scene.add(rL, rR);
        } else {
          const rT = new THREE.Mesh(new THREE.BoxGeometry(b.w, 2.4, 2.0), railMat);
          rT.position.set(cx, 4.4, cz - b.h / 2 + 1.0);
          const rB = new THREE.Mesh(new THREE.BoxGeometry(b.w, 2.4, 2.0), railMat);
          rB.position.set(cx, 4.4, cz + b.h / 2 - 1.0);
          this.scene.add(rT, rB);
        }
      }
    }

    const pilingMat = new THREE.MeshStandardMaterial({ color: '#3b4238', roughness: 0.96 });
    for (const p of plan.piers) {
      const horiz = p.w > p.h;
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(p.w, 1.4, p.h),
        new THREE.MeshStandardMaterial({ color: '#634f38', roughness: 0.96 }),
      );
      deck.position.set(p.x + p.w / 2 - HALF_W, 0.8, p.y + p.h / 2 - HALF_H);
      this.scene.add(deck);

      const count = Math.max(2, Math.floor((horiz ? p.w : p.h) / 28));
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const px = horiz ? p.x + 6 + (p.w - 12) * t - HALF_W : p.x + p.w / 2 - HALF_W;
        const pz = horiz ? p.y + p.h / 2 - HALF_H : p.y + 6 + (p.h - 12) * t - HALF_H;
        const post = new THREE.Mesh(new THREE.BoxGeometry(3.0, 9, 3.0), pilingMat);
        post.position.set(px, -3.0, pz);
        this.scene.add(post);
      }
    }

    // Tunnel / Underground Bunker Blast-Door Portal in Strefa Zero ridge
    const darkMat = new THREE.MeshStandardMaterial({ color: '#0f1210', roughness: 1 });
    for (const t of plan.tunnels) {
      const cx = t.x + t.w / 2 - HALF_W;
      const cz = t.y + t.h / 2 - HALF_H;
      const gy = getTerrainHeight(t.x + t.w / 2, t.y + t.h / 2);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(t.w + 8, 22, 18), deckMat);
      frame.position.set(cx, gy + 9.5, cz - 4);
      const hole = new THREE.Mesh(new THREE.BoxGeometry(Math.max(4, t.w - 10), 15, 19), darkMat);
      hole.position.set(cx, gy + 6.5, cz - 3.5);
      this.scene.add(frame, hole);
    }

    if (plan.barricades.length > 0) {
      const barInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#78776a', roughness: 0.96 }),
        plan.barricades.length,
      );
      plan.barricades.forEach((b, i) => {
        const gy = Math.max(1.5, getTerrainHeight(b.x + b.w / 2, b.y + b.h / 2));
        _dummy.position.set(b.x + b.w / 2 - HALF_W, gy + 2.1, b.y + b.h / 2 - HALF_H);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(b.w, 4.2, b.h);
        _dummy.updateMatrix();
        barInst.setMatrixAt(i, _dummy.matrix);
      });
      barInst.instanceMatrix.needsUpdate = true;
      barInst.computeBoundingSphere();
      this.scene.add(barInst);
    }

    // Perimeter Fences segmented cleanly along actual terrain height so nothing floats on slopes
    const fenceMat = new THREE.MeshStandardMaterial({ color: '#53564c', roughness: 0.94 });
    const addFenceSpan = (x0: number, y0: number, x1: number, y1: number, height: number, thick: number) => {
      const len = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(1, Math.ceil(len / 80));
      const ang = -Math.atan2(y1 - y0, x1 - x0);
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        const mx = x0 + (x1 - x0) * ((t0 + t1) / 2);
        const my = y0 + (y1 - y0) * ((t0 + t1) / 2);
        const gy = Math.max(1.5, getTerrainHeight(mx, my));
        const segLen = len / steps + 0.4;
        const m = new THREE.Mesh(new THREE.BoxGeometry(segLen, height + 3.0, thick), fenceMat);
        m.position.set(mx - HALF_W, gy + (height - 3.0) / 2, my - HALF_H);
        m.rotation.y = ang;
        this.scene.add(m);
      }
    };
    const addFenceRing = (fx: number, fy: number, fw: number, fhBox: number, height: number, thick: number) => {
      addFenceSpan(fx, fy, fx + fw, fy, height, thick);
      addFenceSpan(fx, fy + fhBox, fx + fw, fy + fhBox, height, thick);
      addFenceSpan(fx, fy, fx, fy + fhBox, height, thick);
      addFenceSpan(fx + fw, fy, fx + fw, fy + fhBox, height, thick);
    };
    for (const f of plan.fences) {
      const fh = f.style === 'concrete' ? 7 : f.style === 'barbed' || f.style === 'double' ? 5.5 : 3.2;
      const thick = f.style === 'concrete' ? 2.8 : 1.4;
      addFenceRing(f.x, f.y, f.w, f.h, fh, thick);
      if (f.style === 'double') {
        addFenceRing(f.x + 8, f.y + 8, Math.max(8, f.w - 16), Math.max(8, f.h - 16), fh, 1.2);
      }
    }

    // Dead unpowered rusted utility poles cleanly along the actual 4800x2800 E-W highway corridor
    const poleCoords: [number, number, number][] = [];
    for (let x = 1480; x <= 3260; x += 120) {
      const py = 1435;
      if (!isWater(x, py) && Math.abs(x - 2492) > 40) {
        poleCoords.push([x, py, x % 3 === 0 ? 0.1 : -0.07]);
      }
    }
    if (poleCoords.length > 0) {
      const poleInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.45, 0.65, 16, 5),
        new THREE.MeshStandardMaterial({ color: '#454036', roughness: 0.9, metalness: 0.32 }),
        poleCoords.length,
      );
      poleCoords.forEach(([px, py, tilt], idx) => {
        const gy = Math.max(1.5, getTerrainHeight(px, py));
        _dummy.position.set(px - HALF_W, gy + 7.5, py - HALF_H);
        _dummy.rotation.set(tilt * 0.4, 0, tilt);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        poleInst.setMatrixAt(idx, _dummy.matrix);
      });
      poleInst.instanceMatrix.needsUpdate = true;
      poleInst.computeBoundingSphere();
      this.scene.add(poleInst);
    }
  }

  private buildVehicles(vehicles: WorldPlan['vehicles']) {
    const cars = vehicles.filter(
      (v) =>
        !['ship', 'boat', 'plane', 'jet', 'heli', 'tank', 'apc', 'tractor', 'coach', 'trainLoco', 'trainCar'].includes(
          v.kind,
        ),
    );
    if (cars.length > 0) {
      // Pure white base material so v.color shines through at exact 2D brightness
      const carInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.84, metalness: 0.2 }),
        cars.length,
      );
      const cabinInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#222826', roughness: 0.68, metalness: 0.2 }),
        cars.length,
      );
      carInst.castShadow = !this.isSoftwareGl;
      cars.forEach((v, i) => {
        const gy = Math.max(1.5, getTerrainHeight(v.x, v.y));
        const len =
          v.kind === 'bus' ? 18 : v.kind === 'camper' ? 16 : v.kind === 'truck' ? 15 : v.kind === 'van' ? 12 : 10;
        const wid = v.kind === 'bus' ? 7 : v.kind === 'camper' ? 6.4 : v.kind === 'truck' ? 6.5 : 5.2;
        const ht = v.kind === 'bus' ? 3.8 : v.kind === 'camper' ? 4.2 : v.kind === 'truck' ? 3.4 : 2.3;
        const tilt = v.wrecked ? 0.08 : 0;
        const baseColor = v.wrecked ? '#5e4738' : v.color;

        _dummy.position.set(v.x - HALF_W, gy + ht / 2, v.y - HALF_H);
        _dummy.rotation.set(0, -v.angle, tilt);
        _dummy.scale.set(len, ht, wid);
        _dummy.updateMatrix();
        carInst.setMatrixAt(i, _dummy.matrix);
        carInst.setColorAt(i, _color.set(baseColor));

        const cabLen = v.kind === 'bus' ? len * 0.92 : v.kind === 'truck' ? len * 0.36 : v.kind === 'van' ? len * 0.78 : len * 0.56;
        const cabHt = v.kind === 'bus' ? 2.1 : v.kind === 'truck' ? 2.4 : 1.7;
        const cabShift = v.kind === 'truck' ? len * 0.26 : 0;
        _dummy.position.set(
          v.x - HALF_W + Math.cos(v.angle) * cabShift,
          gy + ht + cabHt / 2 - 0.15,
          v.y - HALF_H + Math.sin(v.angle) * cabShift,
        );
        _dummy.scale.set(cabLen, cabHt, wid * 0.88);
        _dummy.updateMatrix();
        cabinInst.setMatrixAt(i, _dummy.matrix);
      });
      carInst.instanceMatrix.needsUpdate = true;
      if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
      carInst.computeBoundingSphere();
      cabinInst.instanceMatrix.needsUpdate = true;
      cabinInst.computeBoundingSphere();
      this.scene.add(carInst, cabinInst);
    }

    for (const v of vehicles) {
      const vx = v.x - HALF_W;
      const vz = v.y - HALF_H;
      const gy = Math.max(1.5, getTerrainHeight(v.x, v.y));

      if (v.kind === 'plane') {
        const plane = new THREE.Group();
        const pm = new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.82, metalness: 0.28 });
        const fuse = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.8, 52, 10), pm);
        fuse.rotation.z = Math.PI / 2;
        const wing = new THREE.Mesh(new THREE.BoxGeometry(11, 1.4, 52), pm);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(6, 12, 1.6), pm);
        tail.position.set(-23, 6, 0);
        const cockpit = new THREE.Mesh(new THREE.BoxGeometry(6, 3.5, 5), new THREE.MeshStandardMaterial({ color: '#1b2224', roughness: 0.5 }));
        cockpit.position.set(19, 2.2, 0);
        plane.add(fuse, wing, tail, cockpit);
        plane.position.set(vx, gy + 2.9, vz);
        plane.rotation.set(0.06, -v.angle, -0.08);
        this.scene.add(plane);
      } else if (v.kind === 'tank' || v.kind === 'apc') {
        const tank = new THREE.Group();
        const tm = new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.88, metalness: 0.35 });
        const trackM = new THREE.MeshStandardMaterial({ color: '#22241f', roughness: 0.96 });
        const hull = new THREE.Mesh(new THREE.BoxGeometry(15, 4.2, 8.2), tm);
        hull.position.y = 2.4;
        const trL = new THREE.Mesh(new THREE.BoxGeometry(16, 2.6, 2.0), trackM);
        trL.position.set(0, 1.3, -4.4);
        const trR = trL.clone();
        trR.position.z = 4.4;
        const turret = new THREE.Mesh(new THREE.BoxGeometry(7, 3.2, 6), tm);
        turret.position.set(-1, 5.8, 0);
        tank.add(hull, trL, trR, turret);
        if (v.kind === 'tank') {
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 11, 6), tm);
          barrel.rotation.z = Math.PI / 2;
          barrel.position.set(7, 6, 0);
          tank.add(barrel);
        }
        tank.position.set(vx, gy, vz);
        tank.rotation.y = -v.angle;
        this.scene.add(tank);
      } else if (v.kind === 'tractor') {
        const tr = new THREE.Group();
        const tm = new THREE.MeshStandardMaterial({ color: v.wrecked ? '#523b2c' : v.color, roughness: 0.9 });
        const wm = new THREE.MeshStandardMaterial({ color: '#1e201b', roughness: 0.96 });
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.8, 5.2), tm);
        chassis.position.set(0.5, 2.2, 0);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 4.4), new THREE.MeshStandardMaterial({ color: '#2b302a', roughness: 0.82 }));
        cab.position.set(-1.8, 5.0, 0);
        const rWheelL = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.5, 8), wm);
        rWheelL.rotation.x = Math.PI / 2;
        rWheelL.position.set(-2.0, 2.4, -3.2);
        const rWheelR = rWheelL.clone();
        rWheelR.position.z = 3.2;
        tr.add(chassis, cab, rWheelL, rWheelR);
        tr.position.set(vx, gy, vz);
        tr.rotation.y = -v.angle;
        this.scene.add(tr);
      } else if (v.kind === 'heli') {
        const heli = new THREE.Group();
        const hm = new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.86, metalness: 0.25 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 7), hm);
        body.position.y = 4;
        const tail = new THREE.Mesh(new THREE.BoxGeometry(12, 2.5, 2.2), hm);
        tail.position.set(-13, 4.6, 0);
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(26, 0.6, 1.6), new THREE.MeshStandardMaterial({ color: '#222420' }));
        r1.position.y = 8;
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 26), new THREE.MeshStandardMaterial({ color: '#222420' }));
        r2.position.y = 8;
        heli.add(body, tail, r1, r2);
        heli.position.set(vx, gy, vz);
        heli.rotation.set(0.08, -v.angle, 0.06);
        this.scene.add(heli);
      } else if (v.kind === 'jet') {
        const jet = new THREE.Group();
        const jm = new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.78, metalness: 0.35 });
        const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 22, 8), jm);
        fuse.rotation.z = Math.PI / 2;
        const deltaWing = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 19), jm);
        deltaWing.position.set(-2, 0, 0);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(5, 6, 0.8), jm);
        fin.position.set(-8, 3.2, 0);
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(5, 1.5, 2.2), new THREE.MeshStandardMaterial({ color: '#1b2224', roughness: 0.4 }));
        canopy.position.set(4, 1.8, 0);
        jet.add(fuse, deltaWing, fin, canopy);
        jet.position.set(vx, gy + 1.8, vz);
        jet.rotation.y = -v.angle;
        this.scene.add(jet);
      } else if (v.kind === 'coach' || v.kind === 'trainLoco' || v.kind === 'trainCar') {
        // Detailed multi-part abandoned train car / locomotive matching 2D map
        const tr = new THREE.Group();
        const chassis = new THREE.Mesh(
          new THREE.BoxGeometry(20.6, 2.0, 8.6),
          new THREE.MeshStandardMaterial({ color: '#24221e', roughness: 0.96 }),
        );
        chassis.position.y = 1.0;
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(20, 5.4, 8.0),
          new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.86, metalness: 0.25 }),
        );
        body.position.y = 4.6;
        body.castShadow = !this.isSoftwareGl;
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(20.2, 1.1, 7.6),
          new THREE.MeshStandardMaterial({ color: v.kind === 'trainLoco' ? '#6b5a34' : '#353833', roughness: 0.92 }),
        );
        roof.position.y = 7.7;
        tr.add(chassis, body, roof);
        if (v.kind === 'coach') {
          const winBand = new THREE.Mesh(
            new THREE.BoxGeometry(17.5, 1.8, 8.2),
            new THREE.MeshStandardMaterial({ color: '#181e1c', roughness: 0.5 }),
          );
          winBand.position.y = 5.2;
          tr.add(winBand);
        }
        tr.position.set(vx, gy, vz);
        tr.rotation.set(v.wrecked ? 0.1 : 0, -v.angle, 0);
        this.scene.add(tr);
      } else if (v.kind === 'boat') {
        const boat = new THREE.Mesh(
          new THREE.BoxGeometry(15, 3.0, 6.8),
          new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.9 }),
        );
        boat.position.set(vx, 0.2, vz);
        boat.rotation.y = -v.angle;
        this.scene.add(boat);
      }
    }
  }

  private buildTrees(trees: WorldPlan['trees']) {
    const pines = trees.filter((t) => t.kind === 'pine');
    const broads = trees.filter((t) => t.kind === 'broad' || t.kind === 'vineBush');
    const deads = trees.filter((t) => t.kind === 'dead');
    const bushes = trees.filter((t) => t.kind === 'bush');

    if (pines.length > 0) {
      // 2-tier layered evergreen cones matching the rich 2D satellite pine canopies
      const pLowerInst = new THREE.InstancedMesh(
        new THREE.ConeGeometry(1, 1.7, 6),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 }),
        pines.length,
      );
      const pUpperInst = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.76, 1.5, 6),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }),
        pines.length,
      );
      const ptInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.42, 0.72, 1, 5),
        new THREE.MeshStandardMaterial({ color: '#3b2e22', roughness: 0.98 }),
        pines.length,
      );
      pines.forEach((t, i) => {
        const gy = Math.max(-0.1, getTerrainHeight(t.x, t.y));
        const h = t.r * 3.1;
        _dummy.position.set(t.x - HALF_W, gy + h * 0.16, t.y - HALF_H);
        _dummy.rotation.set(0, i * 0.7, 0);
        _dummy.scale.set(1, h * 0.34, 1);
        _dummy.updateMatrix();
        ptInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(t.x - HALF_W, gy + h * 0.44, t.y - HALF_H);
        _dummy.scale.set(t.r * 1.0, h * 0.34, t.r * 1.0);
        _dummy.updateMatrix();
        pLowerInst.setMatrixAt(i, _dummy.matrix);
        pLowerInst.setColorAt(i, _color.set(t.c2).lerp(new THREE.Color(t.c1), 0.5));

        _dummy.position.set(t.x - HALF_W, gy + h * 0.68, t.y - HALF_H);
        _dummy.scale.set(t.r * 0.92, h * 0.34, t.r * 0.92);
        _dummy.updateMatrix();
        pUpperInst.setMatrixAt(i, _dummy.matrix);
        pUpperInst.setColorAt(i, _color.set(t.c1));
      });
      ptInst.instanceMatrix.needsUpdate = true;
      ptInst.computeBoundingSphere();
      pLowerInst.instanceMatrix.needsUpdate = true;
      if (pLowerInst.instanceColor) pLowerInst.instanceColor.needsUpdate = true;
      pLowerInst.computeBoundingSphere();
      pUpperInst.instanceMatrix.needsUpdate = true;
      if (pUpperInst.instanceColor) pUpperInst.instanceColor.needsUpdate = true;
      pUpperInst.computeBoundingSphere();
      this.scene.add(ptInst, pLowerInst, pUpperInst);
    }

    if (broads.length > 0) {
      const bInst = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 }),
        broads.length,
      );
      const tallBroads = broads.filter((t) => t.kind !== 'vineBush');
      const btInst =
        tallBroads.length > 0
          ? new THREE.InstancedMesh(
              new THREE.CylinderGeometry(0.45, 0.78, 1, 5),
              new THREE.MeshStandardMaterial({ color: '#3f3124', roughness: 0.98 }),
              tallBroads.length,
            )
          : null;
      let ti = 0;
      broads.forEach((t, i) => {
        const gy = Math.max(-0.1, getTerrainHeight(t.x, t.y));
        const isBush = t.kind === 'vineBush';
        const ry = isBush ? t.r * 0.65 : t.r * 1.15;
        if (!isBush && btInst) {
          _dummy.position.set(t.x - HALF_W, gy + t.r * 0.72, t.y - HALF_H);
          _dummy.rotation.set(0, i * 0.8, 0);
          _dummy.scale.set(1, t.r * 1.45, 1);
          _dummy.updateMatrix();
          btInst.setMatrixAt(ti++, _dummy.matrix);
        }
        _dummy.position.set(t.x - HALF_W, gy + (isBush ? ry * 0.58 : t.r * 1.65), t.y - HALF_H);
        _dummy.rotation.set(0, i * 1.3, 0);
        _dummy.scale.set(t.r * 1.1, ry, t.r * 1.1);
        _dummy.updateMatrix();
        bInst.setMatrixAt(i, _dummy.matrix);
        bInst.setColorAt(i, _color.set(t.c1));
      });
      bInst.instanceMatrix.needsUpdate = true;
      if (bInst.instanceColor) bInst.instanceColor.needsUpdate = true;
      bInst.computeBoundingSphere();
      if (btInst) {
        btInst.instanceMatrix.needsUpdate = true;
        btInst.computeBoundingSphere();
        this.scene.add(btInst);
      }
      this.scene.add(bInst);
    }

    if (bushes.length > 0) {
      const shInst = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 }),
        bushes.length,
      );
      bushes.forEach((t, i) => {
        const gy = Math.max(-0.1, getTerrainHeight(t.x, t.y));
        _dummy.position.set(t.x - HALF_W, gy + t.r * 0.45, t.y - HALF_H);
        _dummy.rotation.set(0, i * 1.1, 0);
        _dummy.scale.set(t.r * 1.15, t.r * 0.65, t.r * 1.15);
        _dummy.updateMatrix();
        shInst.setMatrixAt(i, _dummy.matrix);
        shInst.setColorAt(i, _color.set(t.c1));
      });
      shInst.instanceMatrix.needsUpdate = true;
      if (shInst.instanceColor) shInst.instanceColor.needsUpdate = true;
      shInst.computeBoundingSphere();
      this.scene.add(shInst);
    }

    if (deads.length > 0) {
      // Bare slender skeletal trunk + dead cross branches matching 2D blight trees
      const dTrunk = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.24, 0.52, 2.2, 5),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.98 }),
        deads.length,
      );
      const dBranch = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 0.35, 0.35),
        new THREE.MeshStandardMaterial({ color: '#474135', roughness: 0.98 }),
        deads.length,
      );
      deads.forEach((t, i) => {
        const gy = Math.max(-0.1, getTerrainHeight(t.x, t.y));
        const h = t.r * 2.3;
        _dummy.position.set(t.x - HALF_W, gy + h * 0.45, t.y - HALF_H);
        _dummy.rotation.set(0.12, i * 0.9, -0.09);
        _dummy.scale.set(1.0, h * 0.45, 1.0);
        _dummy.updateMatrix();
        dTrunk.setMatrixAt(i, _dummy.matrix);
        dTrunk.setColorAt(i, _color.set(t.c1));

        _dummy.position.set(t.x - HALF_W, gy + h * 0.72, t.y - HALF_H);
        _dummy.rotation.set(0, i * 1.4, 0.14);
        _dummy.scale.set(t.r * 1.85, 1.0, 1.0);
        _dummy.updateMatrix();
        dBranch.setMatrixAt(i, _dummy.matrix);
      });
      dTrunk.instanceMatrix.needsUpdate = true;
      if (dTrunk.instanceColor) dTrunk.instanceColor.needsUpdate = true;
      dTrunk.computeBoundingSphere();
      dBranch.instanceMatrix.needsUpdate = true;
      dBranch.computeBoundingSphere();
      this.scene.add(dTrunk, dBranch);
    }
  }

  private buildMistAndSpores() {
    const rng = createRng(771199);
    const count = 380;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rng() - 0.5) * WORLD_W * 0.92;
      pos[i * 3 + 1] = 12 + rng() * 68;
      pos[i * 3 + 2] = (rng() - 0.5) * WORLD_H * 0.92;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#b4c0ad',
      size: 5,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  public getCameraState(): CameraSnapshot {
    const dist = this.camera.position.distanceTo(this.controls.target);
    const zoomApprox = THREE.MathUtils.clamp(1150 / Math.max(dist, 40), 0.18, 7.0);
    const spanW = Math.min(WORLD_W, dist * 1.45 * this.camera.aspect);
    const spanH = Math.min(WORLD_H, dist * 1.25);
    return {
      camX: THREE.MathUtils.clamp(this.controls.target.x + HALF_W, 0, WORLD_W),
      camY: THREE.MathUtils.clamp(this.controls.target.z + HALF_H, 0, WORLD_H),
      viewW: spanW,
      viewH: spanH,
      zoom: zoomApprox,
    };
  }

  public projectToScreen(
    wx: number,
    wy: number,
    yOffset = 18,
  ): { x: number; y: number; visible: boolean; zoom: number } {
    const gy = Math.max(1.5, getTerrainHeight(wx, wy));
    _projVec.set(wx - HALF_W, gy + yOffset, wy - HALF_H);
    const dist = this.camera.position.distanceTo(_projVec);
    _projVec.project(this.camera);
    const cssW = Math.max(this.container.clientWidth, 1);
    const cssH = Math.max(this.container.clientHeight, 1);
    const inFront = _projVec.z >= -1 && _projVec.z <= 1;
    const x = (_projVec.x * 0.5 + 0.5) * cssW;
    const y = (-_projVec.y * 0.5 + 0.5) * cssH;
    const visible = inFront && x >= -140 && x <= cssW + 140 && y >= -50 && y <= cssH + 50;
    const zoom = THREE.MathUtils.clamp(1150 / Math.max(dist, 40), 0.18, 7.0);
    return { x, y, visible, zoom };
  }

  public jumpTo(wx: number, wy: number, dist?: number) {
    const tx = THREE.MathUtils.clamp(wx - HALF_W, -HALF_W, HALF_W);
    const tz = THREE.MathUtils.clamp(wy - HALF_H, -HALF_H, HALF_H);
    _offset.copy(this.camera.position).sub(this.controls.target);
    if (dist !== undefined) {
      _offset.setLength(THREE.MathUtils.clamp(dist, this.controls.minDistance, this.controls.maxDistance));
    }
    this.animTargetPos = new THREE.Vector3(tx, 1.5, tz);
    this.animCamPos = new THREE.Vector3(tx + _offset.x, 1.5 + _offset.y, tz + _offset.z);
  }

  public zoomBy(factor: number) {
    _offset.copy(this.camera.position).sub(this.controls.target);
    const dist = _offset.length();
    const nextDist = THREE.MathUtils.clamp(dist / factor, this.controls.minDistance, this.controls.maxDistance);
    _offset.setLength(nextDist);
    this.animTargetPos = this.controls.target.clone();
    this.animCamPos = this.controls.target.clone().add(_offset);
  }

  public rotateBy(rad: number) {
    _offset.copy(this.camera.position).sub(this.controls.target);
    _offset.applyAxisAngle(_up, rad);
    this.animTargetPos = this.controls.target.clone();
    this.animCamPos = this.controls.target.clone().add(_offset);
  }

  public togglePitch() {
    this.highPitch = !this.highPitch;
    _offset.copy(this.camera.position).sub(this.controls.target);
    const dist = _offset.length();
    const yaw = Math.atan2(_offset.x, _offset.z);
    const polar = this.highPitch ? 0.24 : 0.72;
    const sinP = Math.sin(polar);
    this.animTargetPos = this.controls.target.clone();
    this.animCamPos = new THREE.Vector3(
      this.controls.target.x + Math.sin(yaw) * dist * sinP,
      this.controls.target.y + Math.cos(polar) * dist,
      this.controls.target.z + Math.cos(yaw) * dist * sinP,
    );
  }

  public resetView() {
    this.highPitch = false;
    this.animTargetPos = new THREE.Vector3(0, 1.5, 0);
    this.animCamPos = new THREE.Vector3(-595, 3570, 2380);
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.addEventListener('dblclick', this.onDoubleClick);
  }

  private onResize = () => {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code);
    if (e.code === 'KeyR') this.resetView();
    else if (e.code === 'Equal' || e.code === 'NumpadAdd') this.zoomBy(1.25);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') this.zoomBy(0.8);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onDoubleClick = (e: MouseEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.camera);
    if (_raycaster.ray.intersectPlane(_groundPlane, _hit)) {
      const tx = THREE.MathUtils.clamp(_hit.x, -HALF_W, HALF_W);
      const tz = THREE.MathUtils.clamp(_hit.z, -HALF_H, HALF_H);
      _offset.copy(this.camera.position).sub(this.controls.target);
      const nextDist = Math.max(this.controls.minDistance + 40, Math.min(_offset.length() * 0.56, 720));
      _offset.setLength(nextDist);
      this.animTargetPos = new THREE.Vector3(tx, 1.5, tz);
      this.animCamPos = new THREE.Vector3(tx + _offset.x, 1.5 + _offset.y, tz + _offset.z);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.06, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const elapsed = (now - this.startTime) / 1000;

    if (this.keys.size > 0) {
      const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 2.1 : 1.0;
      const dist = this.camera.position.distanceTo(this.controls.target);
      const panStep = Math.max(220, dist * 0.65) * sprint * dt;
      this.camera.getWorldDirection(_fwd);
      _fwd.y = 0;
      _fwd.normalize();
      _right.crossVectors(_fwd, _up).normalize();

      let moved = false;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
        this.controls.target.addScaledVector(_fwd, panStep);
        this.camera.position.addScaledVector(_fwd, panStep);
        moved = true;
      }
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
        this.controls.target.addScaledVector(_fwd, -panStep);
        this.camera.position.addScaledVector(_fwd, -panStep);
        moved = true;
      }
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) {
        this.controls.target.addScaledVector(_right, -panStep);
        this.camera.position.addScaledVector(_right, -panStep);
        moved = true;
      }
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) {
        this.controls.target.addScaledVector(_right, panStep);
        this.camera.position.addScaledVector(_right, panStep);
        moved = true;
      }
      if (this.keys.has('KeyQ')) {
        _offset.copy(this.camera.position).sub(this.controls.target);
        _offset.applyAxisAngle(_up, 1.15 * dt);
        this.camera.position.copy(this.controls.target).add(_offset);
        moved = true;
      }
      if (this.keys.has('KeyE')) {
        _offset.copy(this.camera.position).sub(this.controls.target);
        _offset.applyAxisAngle(_up, -1.15 * dt);
        this.camera.position.copy(this.controls.target).add(_offset);
        moved = true;
      }
      if (moved) {
        this.cancelTransition();
        this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -HALF_W, HALF_W);
        this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -HALF_H, HALF_H);
      }
    }

    if (this.animTargetPos && this.animCamPos) {
      const lam = 6.5;
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.animTargetPos.x, lam, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.animTargetPos.y, lam, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.animTargetPos.z, lam, dt);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.animCamPos.x, lam, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.animCamPos.y, lam, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.animCamPos.z, lam, dt);
      if (
        this.controls.target.distanceTo(this.animTargetPos) < 1.2 &&
        this.camera.position.distanceTo(this.animCamPos) < 2.2
      ) {
        this.controls.target.copy(this.animTargetPos);
        this.camera.position.copy(this.animCamPos);
        this.cancelTransition();
      }
    }

    this.waterUniforms.uTime.value = elapsed;
    if (this.dustPoints) {
      this.dustPoints.position.x = Math.sin(elapsed * 0.08) * 32;
      this.dustPoints.position.z = Math.cos(elapsed * 0.06) * 20;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.removeEventListener('dblclick', this.onDoubleClick);
    this.controls.removeEventListener('start', this.cancelTransition);
    this.controls.dispose();
    this.textures.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    if (this.waterMesh) {
      this.waterMesh.geometry.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
