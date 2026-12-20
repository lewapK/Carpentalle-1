import {
  createRng,
  WORLD_H,
  WORLD_W,
  type BuildingDef,
  type FxSpot,
  type TreeDef,
  type VehicleDef,
  type WorldPlan,
} from './worldData';

export interface CameraSnapshot {
  camX: number;
  camY: number;
  viewW: number;
  viewH: number;
  zoom: number;
}

/**
 * Carpentall (2065) — Classic GTA 2 Satellite Pixel-Art World Engine (4800x2800, 7 regions):
 * - Crisp nearest-neighbor satellite pixel canvas showing the entire fictional island on load
 * - True camera-relative GTA 2 parallax building extrusion draped in hanging ivy, moss, shattered dark windows & rooftop trees
 * - ZERO electricity: dead unpowered facilities, cold cooling towers, dead lighthouse, darkened lab & hospital, zero lights/beacons/fires
 * - Subtle natural atmosphere: drifting valley/lake mist, pale blight spores & desert dust
 * - Effortless silent controls: drag pan, cursor-centered wheel zoom, double-click fly-in, WASD/Arrows (+Shift sprint), +/-, R reset
 */
export class PixelMapEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private groundCanvas: HTMLCanvasElement;
  private buildings: BuildingDef[];
  private vehicles: VehicleDef[];
  private trees: TreeDef[];
  private fx: FxSpot[];

  private camX = WORLD_W / 2;
  private camY = WORLD_H / 2;
  private zoom = 1;
  private targetZoom = 1;
  private targetCamX = WORLD_W / 2;
  private targetCamY = WORLD_H / 2;
  private minZoom = 0.35;
  private maxZoom = 8.0;

  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private lastPinchMidX = 0;
  private lastPinchMidY = 0;
  private lastTapTime = 0;
  private lastTapX = 0;
  private lastTapY = 0;
  private dragMoved = false;
  private keys = new Set<string>();

  private rafId = 0;
  private startTime = performance.now();
  private lastFrame = performance.now();
  private disposed = false;

  constructor(
    container: HTMLElement,
    plan: WorldPlan,
    groundCanvas: HTMLCanvasElement,
    initialCam?: { camX: number; camY: number; zoom?: number },
  ) {
    this.container = container;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'pixel-canvas block h-full w-full cursor-grab touch-none';
    this.canvas.style.touchAction = 'none';
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d', { alpha: false })!;

    this.groundCanvas = groundCanvas;
    this.buildings = [...plan.buildings].sort((a, b) => a.height - b.height);
    this.vehicles = plan.vehicles;
    this.trees = plan.trees;
    this.fx = plan.fx;

    this.resize();
    if (initialCam) {
      this.camX = initialCam.camX;
      this.camY = initialCam.camY;
      this.targetCamX = initialCam.camX;
      this.targetCamY = initialCam.camY;
      if (initialCam.zoom) {
        this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, initialCam.zoom));
        this.targetZoom = this.zoom;
      } else {
        this.fitWholeWorld(false);
      }
      this.clampCamera();
    } else {
      this.fitWholeWorld(true);
    }

    this.bindEvents();
    this.loop(performance.now());
  }

  public getCameraState(): CameraSnapshot {
    return {
      camX: this.camX,
      camY: this.camY,
      viewW: this.canvas.width / Math.max(this.zoom, 0.001),
      viewH: this.canvas.height / Math.max(this.zoom, 0.001),
      zoom: this.zoom,
    };
  }

  public projectToScreen(wx: number, wy: number): { x: number; y: number; visible: boolean; zoom: number } {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const cssW = Math.max(this.container.clientWidth, 1);
    const cssH = Math.max(this.container.clientHeight, 1);
    const px = cw / 2 + (wx - this.camX) * this.zoom;
    const py = ch / 2 + (wy - this.camY) * this.zoom;
    const x = (px / Math.max(cw, 1)) * cssW;
    const y = (py / Math.max(ch, 1)) * cssH;
    const visible = x >= -140 && x <= cssW + 140 && y >= -50 && y <= cssH + 50;
    return { x, y, visible, zoom: this.zoom };
  }

  public jumpTo(wx: number, wy: number, zoom?: number) {
    this.targetCamX = wx;
    this.targetCamY = wy;
    if (zoom !== undefined) {
      this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    }
    this.clampCamera();
  }

  public zoomBy(factor: number) {
    this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.targetZoom * factor));
    this.clampCamera();
  }

  public resetView() {
    this.fitWholeWorld(true);
  }

  private fitWholeWorld(resetCenter: boolean) {
    const w = Math.max(this.canvas.width, 1);
    const h = Math.max(this.canvas.height, 1);
    const containZoom = Math.min(w / WORLD_W, h / WORLD_H);
    this.minZoom = containZoom * 0.82;
    // Frame the full Carpentall island surrounded by deep ocean water on all 4 edges
    this.targetZoom = containZoom * 0.94;
    if (resetCenter) {
      this.zoom = this.targetZoom;
      this.camX = WORLD_W / 2;
      this.camY = WORLD_H / 2;
      this.targetCamX = this.camX;
      this.targetCamY = this.camY;
    }
  }

  private resize = () => {
    const rect = this.container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    this.ctx.imageSmoothingEnabled = false;
    const containZoom = Math.min(this.canvas.width / WORLD_W, this.canvas.height / WORLD_H);
    this.minZoom = containZoom * 0.82;
    if (this.zoom < this.minZoom) {
      this.zoom = this.minZoom;
      this.targetZoom = this.minZoom;
    }
  };

  private bindEvents() {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.canvas.addEventListener('dblclick', this.onDoubleClick);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code);
    if (e.code === 'KeyR') {
      this.fitWholeWorld(true);
    } else if (e.code === 'Equal' || e.code === 'NumpadAdd') {
      this.zoomBy(1.25);
    } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
      this.zoomBy(0.8);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private updatePinchAnchor() {
    const pts = Array.from(this.activePointers.values());
    if (pts.length >= 2) {
      const [a, b] = pts;
      this.lastPinchDist = Math.hypot(b.x - a.x, b.y - a.y);
      this.lastPinchMidX = (a.x + b.x) / 2;
      this.lastPinchMidY = (a.y + b.y) / 2;
    } else {
      this.lastPinchDist = 0;
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      this.canvas.setPointerCapture?.(e.pointerId);
    }
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.dragMoved = false;
    this.canvas.style.cursor = 'grabbing';

    if (this.activePointers.size === 2) {
      this.updatePinchAnchor();
    } else if (this.activePointers.size === 1 && e.pointerType === 'touch') {
      // Detect quick mobile double-tap to zoom right in
      const now = performance.now();
      if (now - this.lastTapTime < 280 && Math.hypot(e.clientX - this.lastTapX, e.clientY - this.lastTapY) < 28) {
        this.zoomAtClientPoint(e.clientX, e.clientY, Math.min(this.maxZoom, Math.max(this.zoom * 2.1, 1.45)));
        this.lastTapTime = 0;
      } else {
        this.lastTapTime = now;
        this.lastTapX = e.clientX;
        this.lastTapY = e.clientY;
      }
    }
  };

  private zoomAtClientPoint(clientX: number, clientY: number, nextZoom: number) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / Math.max(rect.width, 1);
    const mx = (clientX - rect.left) * dpr - this.canvas.width / 2;
    const my = (clientY - rect.top) * dpr - this.canvas.height / 2;
    const wx = this.targetCamX + mx / this.targetZoom;
    const wy = this.targetCamY + my / this.targetZoom;
    this.targetZoom = nextZoom;
    this.targetCamX = wx - mx / nextZoom;
    this.targetCamY = wy - my / nextZoom;
    this.clampCamera();
  }

  private onPointerMove = (e: PointerEvent) => {
    const prev = this.activePointers.get(e.pointerId);
    if (!prev) return;

    const moveX = e.clientX - prev.x;
    const moveY = e.clientY - prev.y;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size >= 2) {
      this.dragMoved = true;
      const pts = Array.from(this.activePointers.values());
      const [a, b] = pts;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;

      if (this.lastPinchDist > 8 && dist > 8) {
        const dpr = this.canvas.width / Math.max(this.container.clientWidth, 1);
        const factor = dist / this.lastPinchDist;
        const nextZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.targetZoom * factor));

        // Pan by midpoint drift AND scale smoothly around pinch center
        const rect = this.canvas.getBoundingClientRect();
        const pmx = (midX - rect.left) * dpr - this.canvas.width / 2;
        const pmy = (midY - rect.top) * dpr - this.canvas.height / 2;
        const oldMx = (this.lastPinchMidX - rect.left) * dpr - this.canvas.width / 2;
        const oldMy = (this.lastPinchMidY - rect.top) * dpr - this.canvas.height / 2;
        const wx = this.camX + oldMx / this.zoom;
        const wy = this.camY + oldMy / this.zoom;

        this.zoom = nextZoom;
        this.targetZoom = nextZoom;
        this.camX = wx - pmx / nextZoom;
        this.camY = wy - pmy / nextZoom;
        this.targetCamX = this.camX;
        this.targetCamY = this.camY;
        this.clampCamera();
      }

      this.lastPinchDist = dist;
      this.lastPinchMidX = midX;
      this.lastPinchMidY = midY;
      return;
    }

    if (Math.abs(moveX) + Math.abs(moveY) > 2) this.dragMoved = true;
    const dpr = this.canvas.width / Math.max(this.container.clientWidth, 1);
    const dx = (moveX * dpr) / this.zoom;
    const dy = (moveY * dpr) / this.zoom;
    this.camX -= dx;
    this.camY -= dy;
    this.targetCamX = this.camX;
    this.targetCamY = this.camY;
    this.clampCamera();
  };

  private onPointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size >= 2) {
      this.updatePinchAnchor();
    } else {
      this.lastPinchDist = 0;
    }
    if (this.activePointers.size === 0) {
      this.canvas.style.cursor = 'grab';
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
    const next = Math.max(this.minZoom, Math.min(this.maxZoom, this.targetZoom * factor));

    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / Math.max(rect.width, 1);
    const mx = (e.clientX - rect.left) * dpr - this.canvas.width / 2;
    const my = (e.clientY - rect.top) * dpr - this.canvas.height / 2;
    const wx = this.targetCamX + mx / this.targetZoom;
    const wy = this.targetCamY + my / this.targetZoom;

    this.targetZoom = next;
    this.targetCamX = wx - mx / next;
    this.targetCamY = wy - my / next;
    this.clampCamera();
  };

  private onDoubleClick = (e: MouseEvent) => {
    if (this.dragMoved) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / Math.max(rect.width, 1);
    const mx = (e.clientX - rect.left) * dpr - this.canvas.width / 2;
    const my = (e.clientY - rect.top) * dpr - this.canvas.height / 2;
    this.targetCamX = this.camX + mx / this.zoom;
    this.targetCamY = this.camY + my / this.zoom;
    this.targetZoom = Math.min(this.maxZoom, Math.max(this.zoom * 2.1, 2.0));
    this.clampCamera();
  };

  private clampCamera() {
    const halfW = this.canvas.width / (2 * this.targetZoom);
    const halfH = this.canvas.height / (2 * this.targetZoom);
    if (halfW * 2 >= WORLD_W) {
      this.targetCamX = WORLD_W / 2;
    } else {
      this.targetCamX = Math.max(halfW, Math.min(WORLD_W - halfW, this.targetCamX));
    }
    if (halfH * 2 >= WORLD_H) {
      this.targetCamY = WORLD_H / 2;
    } else {
      this.targetCamY = Math.max(halfH, Math.min(WORLD_H - halfH, this.targetCamY));
    }
    this.camX = Math.max(0, Math.min(WORLD_W, this.camX));
    this.camY = Math.max(0, Math.min(WORLD_H, this.camY));
  }

  private drawVehicles(ctx: CanvasRenderingContext2D, viewL: number, viewT: number, viewR: number, viewB: number) {
    for (const v of this.vehicles) {
      if (v.x < viewL - 90 || v.x > viewR + 90 || v.y < viewT - 90 || v.y > viewB + 90) continue;

      ctx.save();
      ctx.translate(Math.round(v.x), Math.round(v.y));
      ctx.rotate(v.angle);
      if (v.sunken) ctx.globalAlpha = 0.65;

      if (v.kind === 'ship') {
        ctx.fillStyle = 'rgba(8,14,16,0.48)';
        ctx.fillRect(-36, -9, 76, 22);
        ctx.fillStyle = v.color;
        ctx.fillRect(-38, -11, 72, 22);
        ctx.fillStyle = '#26211d';
        ctx.fillRect(-34, -8, 60, 16);
        ctx.fillStyle = '#633329';
        ctx.fillRect(-16, -6, 14, 5);
        ctx.fillRect(-16, 1, 14, 5);
        ctx.fillStyle = '#2e494d';
        ctx.fillRect(0, -6, 14, 5);
        ctx.fillStyle = '#6d552b';
        ctx.fillRect(0, 1, 14, 5);
        ctx.fillStyle = '#334a26';
        ctx.fillRect(-12, -9, 14, 3);
        ctx.fillRect(8, 6, 12, 3);
        ctx.fillStyle = '#7c7b70';
        ctx.fillRect(-32, -7, 11, 14);
        ctx.fillStyle = '#181e20';
        ctx.fillRect(-23, -5, 2, 10);
      } else if (v.kind === 'boat') {
        ctx.fillStyle = 'rgba(8,14,16,0.38)';
        ctx.fillRect(-7, -3, 16, 8);
        ctx.fillStyle = v.color;
        ctx.fillRect(-8, -4, 15, 8);
        ctx.fillStyle = '#394a29';
        ctx.fillRect(-4, -2, 6, 4);
      } else if (v.kind === 'jet') {
        // Swept-wing derelict military fighter jet
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(-10, -8, 22, 18);
        ctx.fillStyle = v.color;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-4, -9);
        ctx.lineTo(-9, -9);
        ctx.lineTo(-6, -2);
        ctx.lineTo(-10, -4);
        ctx.lineTo(-11, 4);
        ctx.lineTo(-6, 2);
        ctx.lineTo(-9, 9);
        ctx.lineTo(-4, 9);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1b2224';
        ctx.fillRect(1, -1, 5, 2);
        ctx.fillStyle = '#364d26';
        ctx.fillRect(-6, -5, 4, 3);
      } else if (v.kind === 'camper') {
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(-8, -3, 18, 8);
        ctx.fillStyle = v.color;
        ctx.fillRect(-8, -4, 16, 7);
        ctx.fillStyle = '#5c5b50';
        ctx.fillRect(-6, -3, 4, 5); // roof AC / vent hatch
        ctx.fillStyle = '#1c201e';
        ctx.fillRect(4, -3, 3, 5);
        if (v.mossy) {
          ctx.fillStyle = '#364d27';
          ctx.fillRect(-3, -4, 5, 3);
        }
      } else if (v.kind === 'coach') {
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(-10, -3, 22, 8);
        ctx.fillStyle = v.color;
        ctx.fillRect(-11, -4, 22, 7);
        ctx.fillStyle = '#242927';
        ctx.fillRect(-9, -3, 18, 2);
        ctx.fillRect(-9, 1, 18, 1);
        ctx.fillStyle = '#354e27';
        ctx.fillRect(-4, -4, 6, 3);
      } else if (v.kind === 'plane') {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(-24, -22, 54, 48);
        ctx.fillStyle = v.color;
        ctx.fillRect(-28, -5, 52, 10);
        ctx.fillRect(-6, -24, 10, 48);
        ctx.fillRect(-26, -12, 6, 24);
        ctx.fillStyle = '#1b2021';
        ctx.fillRect(19, -3, 4, 6);
        ctx.fillStyle = '#241e19';
        ctx.fillRect(-2, -6, 5, 12);
        ctx.fillStyle = '#344d25';
        ctx.fillRect(-4, -18, 6, 10);
        ctx.fillRect(-20, -4, 10, 5);
      } else if (v.kind === 'heli') {
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(-10, -4, 24, 10);
        ctx.fillStyle = v.color;
        ctx.fillRect(-8, -4, 16, 8);
        ctx.fillRect(-18, -2, 10, 4);
        ctx.fillStyle = '#1e211e';
        ctx.fillRect(-1, -14, 2, 28);
        ctx.fillRect(-14, -1, 28, 2);
        ctx.fillStyle = '#384e28';
        ctx.fillRect(-5, -3, 5, 4);
      } else if (v.kind === 'tank') {
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(-8, -5, 18, 12);
        ctx.fillStyle = '#22241f';
        ctx.fillRect(-8, -6, 16, 3);
        ctx.fillRect(-8, 3, 16, 3);
        ctx.fillStyle = v.color;
        ctx.fillRect(-7, -4, 14, 8);
        ctx.fillStyle = '#4e593d';
        ctx.fillRect(-4, -3, 7, 6);
        ctx.fillStyle = '#354925';
        ctx.fillRect(-6, -4, 4, 3);
        ctx.fillStyle = '#292622';
        ctx.fillRect(3, -1, 10, 2);
      } else if (v.kind === 'apc') {
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(-7, -4, 16, 10);
        ctx.fillStyle = v.color;
        ctx.fillRect(-7, -4, 14, 8);
        ctx.fillStyle = '#2f3825';
        ctx.fillRect(-2, -2, 5, 4);
      } else if (v.kind === 'tractor') {
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(-5, -3, 12, 8);
        // Oversized rear tractor tires
        ctx.fillStyle = '#1d1f1a';
        ctx.fillRect(-5, -5, 5, 2);
        ctx.fillRect(-5, 3, 5, 2);
        ctx.fillRect(3, -3, 3, 1);
        ctx.fillRect(3, 2, 3, 1);
        // Weathered body & cab
        ctx.fillStyle = v.wrecked ? '#523b2c' : v.color;
        ctx.fillRect(-4, -3, 9, 6);
        ctx.fillStyle = '#252924';
        ctx.fillRect(-4, -2, 4, 4);
        if (v.mossy) {
          ctx.fillStyle = '#354e27';
          ctx.fillRect(-3, -2, 3, 2);
        }
      } else if (v.kind === 'trainLoco' || v.kind === 'trainCar') {
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(-10, -3, 22, 8);
        ctx.fillStyle = v.color;
        ctx.fillRect(-10, -4, 20, 8);
        ctx.fillStyle = v.kind === 'trainLoco' ? '#6b5a34' : '#2a2824';
        ctx.fillRect(-7, -2, 14, 4);
        ctx.fillStyle = '#354e27';
        ctx.fillRect(-6, -4, 6, 3);
        ctx.fillRect(2, 1, 5, 3);
      } else if (v.kind === 'bus') {
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(-8, -3, 18, 8);
        ctx.fillStyle = v.wrecked ? '#4e3c30' : v.color;
        ctx.fillRect(-9, -4, 18, 7);
        ctx.fillStyle = '#1b2021';
        ctx.fillRect(-7, -3, 14, 2);
        if (v.mossy) {
          ctx.fillStyle = '#364d27';
          ctx.fillRect(-4, -2, 6, 3);
        }
      } else if (v.kind === 'truck') {
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(-7, -3, 16, 8);
        ctx.fillStyle = v.wrecked ? '#523c2f' : v.color;
        ctx.fillRect(2, -3, 5, 6);
        ctx.fillStyle = '#545249';
        ctx.fillRect(-8, -3, 10, 6);
        if (v.mossy) {
          ctx.fillStyle = '#354d26';
          ctx.fillRect(-7, -3, 5, 4);
        }
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.36)';
        ctx.fillRect(-4, -2, 10, 6);
        ctx.fillStyle = v.wrecked ? '#4d3a2f' : v.color;
        ctx.fillRect(-5, -3, 10, 5);
        ctx.fillStyle = v.kind === 'ambulance' ? '#6d322e' : '#181c1c';
        ctx.fillRect(-2, -2, 5, 3);
        if (v.mossy) {
          ctx.fillStyle = '#354d27';
          ctx.fillRect(-5, -3, 3, 2);
        }
      }
      ctx.restore();
    }
  }

  private drawTrees(ctx: CanvasRenderingContext2D, viewL: number, viewT: number, viewR: number, viewB: number) {
    for (const t of this.trees) {
      if (t.x < viewL - 16 || t.x > viewR + 16 || t.y < viewT - 16 || t.y > viewB + 16) continue;
      const r = t.r;
      if (t.kind === 'dead') {
        ctx.fillStyle = t.c2;
        ctx.fillRect(t.x - 1, t.y - 1, 2, 2);
        ctx.fillStyle = t.c1;
        ctx.fillRect(t.x - r, t.y, r * 2, 1);
        ctx.fillRect(t.x, t.y - r, 1, r * 2);
      } else if (t.kind === 'vineBush') {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(t.x - r + 1, t.y - r + 2, r * 2, r * 2);
        ctx.fillStyle = t.c2;
        ctx.fillRect(t.x - r, t.y - r + 1, r * 2, r * 2 - 2);
        ctx.fillStyle = t.c1;
        ctx.fillRect(t.x - r + 1, t.y - r, r * 2 - 2, r * 2 - 2);
        ctx.fillStyle = '#4e6c33';
        ctx.fillRect(t.x - 1, t.y - 1, 2, 2);
      } else if (t.kind === 'pine') {
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fillRect(t.x - r + 2, t.y - r + 3, r * 2, r * 2);
        ctx.fillStyle = t.c2;
        ctx.fillRect(t.x - r, t.y - r + 1, r * 2, r * 2 - 2);
        ctx.fillStyle = t.c1;
        ctx.fillRect(t.x - r + 2, t.y - r + 2, r * 2 - 4, r * 2 - 4);
        ctx.fillStyle = '#436034';
        ctx.fillRect(t.x - 1, t.y - 1, 2, 2);
      } else if (t.kind === 'bush') {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(t.x - r + 1, t.y - r + 1, r * 2, r * 2);
        ctx.fillStyle = t.c2;
        ctx.fillRect(t.x - r, t.y - r, r * 2, r * 2);
        ctx.fillStyle = t.c1;
        ctx.fillRect(t.x - r + 1, t.y - r + 1, Math.max(1, r * 2 - 2), Math.max(1, r * 2 - 2));
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(t.x - r + 2, t.y - r + 3, r * 2, r * 2);
        ctx.fillStyle = t.c2;
        ctx.fillRect(t.x - r, t.y - r, r * 2, r * 2);
        ctx.fillStyle = t.c1;
        ctx.fillRect(t.x - r + 1, t.y - r + 1, r * 2 - 3, r * 2 - 3);
      }
    }
  }

  /**
   * GTA 2 Parallax Buildings — Carpentall 2065, zero power, heavily overgrown!
   * Includes Strefa Zero research core/wings & quarantine tents, Kamieniec factories & hospital,
   * Fort Wschodni hangars/barracks/watchtowers, Zalesie resort lodge/cottages, and village mills/halls.
   */
  private drawBuildings(
    ctx: CanvasRenderingContext2D,
    viewL: number,
    viewT: number,
    viewR: number,
    viewB: number,
  ) {
    const parallaxScale = 0.00125;

    for (const b of this.buildings) {
      if (
        b.x + b.w < viewL - 56 ||
        b.x > viewR + 56 ||
        b.y + b.h < viewT - 56 ||
        b.y > viewB + 56
      ) {
        continue;
      }

      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;

      const shOff = Math.round(b.height * 0.4);
      ctx.fillStyle = 'rgba(8, 12, 10, 0.44)';
      const isRound =
        b.kind === 'coolingTower' ||
        b.kind === 'reactor' ||
        b.kind === 'silo' ||
        b.kind === 'waterTower' ||
        b.kind === 'tank' ||
        b.kind === 'smokestack' ||
        b.kind === 'radarDome';

      if (isRound) {
        ctx.beginPath();
        ctx.arc(cx + shOff * 0.7, cy + shOff * 0.7, b.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(b.x + shOff, b.y + shOff, b.w, b.h);
      }

      const rawOx = (cx - this.camX) * b.height * parallaxScale;
      const rawOy = (cy - this.camY) * b.height * parallaxScale;
      const maxOff = Math.min(20, b.height * 0.52);
      const ox = Math.max(-maxOff, Math.min(maxOff, rawOx));
      const oy = Math.max(-maxOff, Math.min(maxOff, rawOy));

      const rx = Math.round(b.x + ox);
      const ry = Math.round(b.y + oy);
      const rng = createRng(b.seed);

      // Circular GTA 2 extruded towers (cooling towers, reactor, smokestacks, radar domes, silos, water towers, tanks)
      if (isRound) {
        const layers = b.kind === 'coolingTower' || b.kind === 'smokestack' ? 6 : 4;
        for (let i = 0; i <= layers; i++) {
          const t = i / layers;
          const lx = cx + ox * t;
          const ly = cy + oy * t;
          const radius =
            b.kind === 'coolingTower'
              ? (b.w / 2) * (1 - Math.sin(t * Math.PI * 0.85) * 0.24)
              : b.kind === 'smokestack'
                ? (b.w / 2) * (1 - t * 0.34)
                : b.w / 2;

          ctx.fillStyle = i === layers ? b.roofTrim : i % 2 === 0 ? b.wallDark : b.wallColor;
          ctx.beginPath();
          ctx.arc(lx, ly, radius, 0, Math.PI * 2);
          ctx.fill();

          if (i < 3 && rng() < b.overgrowth) {
            ctx.fillStyle = b.mossColor;
            ctx.beginPath();
            ctx.arc(lx + (rng() - 0.5) * radius * 0.7, ly + radius * 0.35, radius * 0.42, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = b.roofColor;
        ctx.beginPath();
        ctx.arc(
          cx + ox,
          cy + oy,
          b.kind === 'coolingTower' ? b.w * 0.32 : b.kind === 'smokestack' ? b.w * 0.22 : b.w * 0.36,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        if (b.kind === 'tank') {
          ctx.fillStyle = '#292e2c';
          ctx.fillRect(Math.round(cx + ox - 2), Math.round(cy + oy - 2), 4, 4);
        } else if (b.kind === 'radarDome') {
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.beginPath();
          ctx.arc(cx + ox - 2, cy + oy - 2, b.w * 0.16, 0, Math.PI * 2);
          ctx.fill();
        }
        continue;
      }

      const drawQuad = (
        x1: number, y1: number, x2: number, y2: number,
        x3: number, y3: number, x4: number, y4: number,
        color: string,
      ) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.lineTo(x4, y4);
        ctx.closePath();
        ctx.fill();
      };

      if (ox > 0) drawQuad(b.x, b.y, b.x, b.y + b.h, rx, ry + b.h, rx, ry, b.wallColor);
      else if (ox < 0) {
        drawQuad(b.x + b.w, b.y, b.x + b.w, b.y + b.h, rx + b.w, ry + b.h, rx + b.w, ry, b.wallDark);
      }
      if (oy > 0) drawQuad(b.x, b.y, b.x + b.w, b.y, rx + b.w, ry, rx, ry, b.wallColor);
      else if (oy < 0) {
        drawQuad(b.x, b.y + b.h, b.x + b.w, b.y + b.h, rx + b.w, ry + b.h, rx, ry + b.h, b.wallDark);
      }

      // Shattered dark unpowered windows, boarded planks & hanging vertical ivy curtains when zoomed in
      if (this.zoom >= 1.1 && Math.abs(oy) > 2.0) {
        const wyBase = oy < 0 ? b.y + b.h : b.y;
        const wyTop = oy < 0 ? ry + b.h : ry;
        if (
          b.kind === 'skyscraper' ||
          b.kind === 'apartment' ||
          b.kind === 'hospital' ||
          b.kind === 'brickBlock' ||
          b.kind === 'labCore' ||
          b.kind === 'labWing' ||
          b.kind === 'admin' ||
          b.kind === 'townHall' ||
          b.kind === 'barracks'
        ) {
          for (let f = 0.22; f < 0.88; f += 0.26) {
            const wy = wyBase + (wyTop - wyBase) * f;
            const wx0 = b.x + ox * f + 3;
            for (let wx = wx0; wx < wx0 + b.w - 6; wx += 5) {
              const wr = rng();
              ctx.fillStyle = wr < 0.14 ? '#56412d' : '#161b19';
              ctx.fillRect(Math.round(wx), Math.round(wy), 2, 2);
            }
          }
        }
        if (b.overgrowth > 0.35) {
          const vineCount = Math.max(1, Math.floor((b.w / 7) * b.overgrowth));
          for (let v = 0; v < vineCount; v++) {
            const frac = 0.1 + rng() * 0.8;
            const len = 0.35 + rng() * 0.65;
            const vx0 = b.x + b.w * frac;
            for (let f = 0; f < len; f += 0.16) {
              const vy = wyTop + (wyBase - wyTop) * f;
              const vx = vx0 + ox * (1 - f) + (rng() - 0.5) * 1.5;
              ctx.fillStyle = f < 0.25 ? '#486631' : b.mossColor;
              ctx.fillRect(Math.round(vx), Math.round(vy), 2, 2);
            }
          }
        }
      }

      // Rooftop base & recessed parapet
      ctx.fillStyle = b.roofTrim;
      ctx.fillRect(rx, ry, b.w, b.h);
      ctx.fillStyle = b.roofColor;
      ctx.fillRect(rx + 2, ry + 2, Math.max(1, b.w - 4), Math.max(1, b.h - 4));

      // Distinctive unpowered pixel architectural roof details
      if (b.kind === 'hospital') {
        ctx.fillStyle = '#7c7b70';
        ctx.fillRect(rx + b.w / 2 - 11, ry + b.h / 2 - 11, 22, 22);
        ctx.fillStyle = b.accentColor || '#6e342f';
        ctx.fillRect(rx + b.w / 2 - 3, ry + b.h / 2 - 8, 6, 16);
        ctx.fillRect(rx + b.w / 2 - 8, ry + b.h / 2 - 3, 16, 6);
      } else if (b.kind === 'labCore') {
        // Clinical concrete cross-wing skylight core (dark dead glass, zero power)
        ctx.fillStyle = '#7a7f78';
        ctx.fillRect(rx + 4, ry + 4, Math.max(2, b.w - 8), Math.max(2, b.h - 8));
        ctx.fillStyle = '#242b29';
        ctx.fillRect(rx + b.w / 2 - 3, ry + 5, 6, Math.max(2, b.h - 10));
        ctx.fillRect(rx + 5, ry + b.h / 2 - 3, Math.max(2, b.w - 10), 6);
        ctx.fillStyle = b.accentColor || '#5c6640';
        ctx.fillRect(rx + b.w / 2 - 4, ry + b.h / 2 - 4, 8, 8);
      } else if (b.kind === 'labWing') {
        ctx.fillStyle = '#2c3330';
        for (let sx = rx + 5; sx < rx + b.w - 6; sx += 10) {
          ctx.fillRect(sx, ry + 4, 4, Math.max(2, b.h - 8));
        }
        ctx.fillStyle = '#5f635c';
        ctx.fillRect(rx + 4, ry + b.h - 6, 5, 3);
      } else if (b.kind === 'quarantineTent') {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(rx + 2, ry + 2, Math.max(1, b.w - 4), Math.max(1, Math.floor((b.h - 4) / 2)));
        ctx.fillStyle = b.accentColor || '#6e4e3d';
        ctx.fillRect(rx + 2, ry + Math.floor(b.h / 2) - 1, Math.max(1, b.w - 4), 2);
      } else if (b.kind === 'tent') {
        // Pitched camping canvas tent with bright ridge crest
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(rx + 1, ry + 1, Math.max(1, b.w - 2), Math.max(1, Math.floor((b.h - 2) / 2)));
        ctx.fillStyle = '#282c22';
        ctx.fillRect(rx + 1, ry + Math.floor(b.h / 2), Math.max(1, b.w - 2), 1);
      } else if (b.kind === 'controlTower') {
        // Dark shattered unpowered glass observation cab on airbase tower
        ctx.fillStyle = '#1b2324';
        ctx.fillRect(rx + 3, ry + 3, Math.max(2, b.w - 6), Math.max(2, b.h - 6));
        ctx.fillStyle = '#60665a';
        ctx.fillRect(rx + Math.floor(b.w / 2) - 2, ry + Math.floor(b.h / 2) - 2, 4, 4);
      } else if (b.kind === 'lookoutTower') {
        // Weathered timber ranger lookout deck & corner railing
        ctx.fillStyle = '#33261b';
        ctx.fillRect(rx + 2, ry + 2, Math.max(2, b.w - 4), Math.max(2, b.h - 4));
        ctx.fillStyle = '#665039';
        ctx.fillRect(rx + 4, ry + 4, Math.max(2, b.w - 8), Math.max(2, b.h - 8));
      } else if (b.kind === 'transformer') {
        // Dead cold switchyard insulators & cooling fins (zero arcs/sparks)
        ctx.fillStyle = '#2b2e2b';
        for (let tx = rx + 3; tx < rx + b.w - 3; tx += 5) {
          ctx.fillRect(tx, ry + 3, 2, Math.max(2, b.h - 6));
        }
        ctx.fillStyle = '#757568';
        ctx.fillRect(rx + 4, ry + 5, 3, 3);
        ctx.fillRect(rx + b.w - 7, ry + b.h - 8, 3, 3);
      } else if (b.kind === 'ammoBunker') {
        // Earth-bermed arched military ammo bunker with heavy moss top
        ctx.fillStyle = '#374a28';
        ctx.fillRect(rx + 2, ry + 2, Math.max(2, b.w - 4), Math.max(2, b.h - 4));
        ctx.fillStyle = '#4f5448';
        ctx.fillRect(rx + 6, ry + b.h - 5, Math.min(12, b.w - 12), 4);
      } else if (b.kind === 'guardBooth') {
        ctx.fillStyle = '#1b2021';
        ctx.fillRect(rx + 3, ry + 3, Math.max(2, b.w - 6), Math.max(2, b.h - 6));
      } else if (b.kind === 'gasStation') {
        ctx.fillStyle = b.roofTrim;
        ctx.fillRect(rx + 3, ry + 3, b.w - 6, 4);
        ctx.fillRect(rx + 3, ry + b.h - 7, b.w - 6, 4);
      } else if (b.kind === 'hangar') {
        ctx.fillStyle = b.wallDark;
        for (let hx = rx + 6; hx < rx + b.w - 4; hx += 8) {
          ctx.fillRect(hx, ry + 2, 2, b.h - 4);
        }
      } else if (b.kind === 'container') {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        for (let kx = rx + 3; kx < rx + b.w - 2; kx += 4) {
          ctx.fillRect(kx, ry + 1, 1, b.h - 2);
        }
      } else if (
        b.kind === 'house' ||
        b.kind === 'cottage' ||
        b.kind === 'lodge' ||
        b.kind === 'cabin' ||
        b.kind === 'barn' ||
        b.kind === 'sawmill'
      ) {
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(rx + 2, ry + 2, Math.max(1, b.w - 4), Math.floor((b.h - 4) / 2));
        ctx.fillStyle = b.roofTrim;
        ctx.fillRect(rx + 2, ry + Math.floor(b.h / 2) - 1, Math.max(1, b.w - 4), 2);
        if (b.kind === 'sawmill') {
          ctx.fillStyle = '#4e3c29';
          ctx.fillRect(rx + 3, ry + b.h - 5, Math.max(2, b.w - 6), 3);
        } else if (b.kind === 'lodge') {
          ctx.fillStyle = '#332c24';
          ctx.fillRect(rx + Math.floor(b.w * 0.7), ry + 3, 4, 4);
        }
      } else if (b.kind === 'townHall') {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(rx + 2, ry + 2, Math.max(1, b.w - 4), Math.floor((b.h - 4) / 2));
        // Dark square dead clock-tower cupola
        ctx.fillStyle = '#484a42';
        ctx.fillRect(Math.round(rx + b.w / 2 - 4), Math.round(ry + b.h / 2 - 4), 8, 8);
        ctx.fillStyle = '#242622';
        ctx.fillRect(Math.round(rx + b.w / 2 - 2), Math.round(ry + b.h / 2 - 2), 4, 4);
      } else if (b.kind === 'admin' || b.kind === 'barracks') {
        ctx.fillStyle = '#373b36';
        ctx.fillRect(rx + 4, ry + 4, Math.min(8, Math.max(2, b.w - 8)), Math.min(6, Math.max(2, b.h - 8)));
      } else if (b.kind === 'skyscraper' || b.kind === 'apartment') {
        ctx.fillStyle = '#2b2d2a';
        ctx.fillRect(rx + 4, ry + 4, Math.min(10, b.w - 8), Math.min(8, b.h - 8));
        ctx.fillStyle = '#585a51';
        ctx.fillRect(rx + b.w - 8, ry + 5, 4, 4);
      } else if (b.kind === 'factory' || b.kind === 'warehouse' || b.kind === 'workshop' || b.kind === 'station') {
        ctx.fillStyle = '#2d3635';
        for (let sx = rx + 6; sx < rx + b.w - 8; sx += 14) {
          ctx.fillRect(sx, ry + 5, 6, Math.max(2, b.h - 10));
        }
      } else if (b.kind === 'mall') {
        ctx.fillStyle = '#2a3332';
        for (let sx = rx + 14; sx < rx + b.w - 18; sx += 28) {
          ctx.fillRect(sx, ry + 12, 16, Math.max(6, b.h - 24));
        }
        ctx.fillStyle = '#5c5e54';
        ctx.fillRect(rx + 8, ry + 8, 12, 10);
        ctx.fillRect(rx + b.w - 24, ry + b.h - 18, 14, 10);
      } else if (b.kind === 'church') {
        // Stone church nave roof ridge + square bell tower steeple + subtle cross silhouette
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(rx + 2, ry + 2, Math.max(2, b.w - 4), Math.floor((b.h - 4) / 2));
        ctx.fillStyle = b.roofTrim;
        ctx.fillRect(rx + 2, ry + Math.floor(b.h / 2) - 1, Math.max(2, b.w - 4), 2);
        // Bell tower cap
        ctx.fillStyle = b.wallColor;
        ctx.fillRect(rx + 2, ry + Math.floor(b.h / 2) - 8, 16, 16);
        ctx.fillStyle = '#2b2d2b';
        ctx.fillRect(rx + 5, ry + Math.floor(b.h / 2) - 5, 10, 10);
      } else if (b.kind === 'school') {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(rx + 2, ry + 2, Math.max(2, b.w - 4), Math.floor((b.h - 4) / 2));
        ctx.fillStyle = b.roofTrim;
        ctx.fillRect(rx + 2, ry + Math.floor(b.h / 2) - 1, Math.max(2, b.w - 4), 2);
      } else if (b.kind === 'police') {
        ctx.fillStyle = b.accentColor ?? '#2d4c6b';
        ctx.fillRect(rx + 3, ry + 3, Math.max(2, b.w - 6), 4);
        ctx.fillStyle = '#262b30';
        ctx.fillRect(rx + 6, ry + 11, 10, 8);
      }

      // Collapsed dark rubble holes inside ruins & heavily damaged buildings
      if (b.collapsed || b.kind === 'ruin' || (b.damaged && b.w > 18 && b.h > 16)) {
        const hw = Math.max(3, Math.floor(b.w * (b.collapsed ? 0.56 : 0.34)));
        const hh = Math.max(3, Math.floor(b.h * (b.collapsed ? 0.52 : 0.32)));
        const hx = rx + 3 + Math.floor(rng() * Math.max(1, b.w - hw - 6));
        const hy = ry + 3 + Math.floor(rng() * Math.max(1, b.h - hh - 6));
        ctx.fillStyle = '#181915';
        ctx.fillRect(hx, hy, hw, hh);
        ctx.fillStyle = '#47453c';
        ctx.fillRect(hx + 2, hy + 2, Math.max(2, Math.floor(hw * 0.4)), 2);
      }

      // Thick moss & creeping vine blankets reclaiming roofs
      if (b.overgrowth > 0.2) {
        const patches = 1 + Math.floor(b.overgrowth * 5);
        for (let p = 0; p < patches; p++) {
          const pw = 3 + Math.floor(rng() * Math.max(3, b.w * 0.42));
          const ph = 3 + Math.floor(rng() * Math.max(3, b.h * 0.4));
          const px = rx + Math.floor(rng() * Math.max(1, b.w - pw));
          const py = ry + Math.floor(rng() * Math.max(1, b.h - ph));
          ctx.fillStyle = p % 2 === 0 ? b.mossColor : '#3d582c';
          ctx.fillRect(px, py, pw, ph);
        }
        ctx.fillStyle = '#293e1f';
        if (b.vinesMask & 1) ctx.fillRect(rx + 2, ry, Math.min(b.w - 4, 8), 3);
        if (b.vinesMask & 4) ctx.fillRect(rx + b.w - 9, ry + b.h - 3, Math.min(b.w - 4, 8), 3);
      }

      // Rooftop shrubs & saplings sprouting out of abandoned roofs
      for (let rt = 0; rt < b.rooftopTrees; rt++) {
        const tx = rx + 4 + Math.floor(rng() * Math.max(1, b.w - 8));
        const ty = ry + 4 + Math.floor(rng() * Math.max(1, b.h - 8));
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(tx - 1, ty, 5, 4);
        ctx.fillStyle = '#25391c';
        ctx.fillRect(tx - 2, ty - 2, 5, 5);
        ctx.fillStyle = rt % 2 === 0 ? '#45632f' : '#3a5428';
        ctx.fillRect(tx - 1, ty - 1, 3, 3);
      }
    }
  }

  /** Purely natural unpowered FX: drifting valley/lake mist, blight spores & highland dust */
  private drawFx(ctx: CanvasRenderingContext2D, elapsed: number) {
    for (const f of this.fx) {
      if (f.kind === 'mist') {
        const driftX = Math.sin(elapsed * 0.14 + f.phase) * 14;
        const driftY = Math.cos(elapsed * 0.09 + f.phase) * 6;
        ctx.fillStyle = 'rgba(138, 152, 136, 0.08)';
        ctx.beginPath();
        ctx.ellipse(f.x + driftX, f.y + driftY, f.size, f.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.kind === 'spores') {
        const sx = f.x + ((elapsed * 5 + f.phase * 10) % 28) - 14;
        const sy = f.y + Math.sin(elapsed * 0.7 + f.phase) * 6;
        ctx.fillStyle = 'rgba(142, 174, 72, 0.24)';
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      } else if (f.kind === 'dust') {
        const dx = f.x + ((elapsed * 9 + f.phase * 14) % 38) - 19;
        const dy = f.y + Math.sin(elapsed * 0.4 + f.phase) * 4;
        ctx.fillStyle = 'rgba(178, 166, 138, 0.2)';
        ctx.fillRect(Math.round(dx), Math.round(dy), 3, 2);
      }
    }
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.06, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const elapsed = (now - this.startTime) / 1000;

    if (this.keys.size > 0) {
      const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 2.2 : 1.0;
      const speed = ((520 * sprint) / this.zoom) * dt;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) this.targetCamY -= speed;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) this.targetCamY += speed;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) this.targetCamX -= speed;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) this.targetCamX += speed;
      this.clampCamera();
    }

    const k = 1 - Math.exp(-11 * dt);
    this.zoom += (this.targetZoom - this.zoom) * k;
    this.camX += (this.targetCamX - this.camX) * k;
    this.camY += (this.targetCamY - this.camY) * k;

    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#0e212e';
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(cw / 2, ch / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    const halfW = cw / (2 * this.zoom);
    const halfH = ch / (2 * this.zoom);
    const viewL = this.camX - halfW;
    const viewT = this.camY - halfH;
    const viewR = this.camX + halfW;
    const viewB = this.camY + halfH;

    ctx.drawImage(this.groundCanvas, 0, 0);
    this.drawVehicles(ctx, viewL, viewT, viewR, viewB);
    this.drawTrees(ctx, viewL, viewT, viewR, viewB);
    this.drawBuildings(ctx, viewL, viewT, viewR, viewB);
    this.drawFx(ctx, elapsed);

    ctx.restore();

    this.rafId = requestAnimationFrame(this.loop);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('dblclick', this.onDoubleClick);
    if (this.canvas.parentNode === this.container) {
      this.container.removeChild(this.canvas);
    }
  }
}
