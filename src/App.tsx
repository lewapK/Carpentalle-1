import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Eye,
  EyeOff,
  Map as MapIcon,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { generateWorldPlan, type WorldPlan } from './pixel/worldData';
import { paintGroundCanvas } from './pixel/worldGroundPainter';
import { PixelMapEngine, type CameraSnapshot } from './pixel/PixelMapEngine';
import { Pixel3DMapEngine } from './pixel/Pixel3DMapEngine';
import { CARPENTALL_PLACES, type PlaceTier, type RegionGroup } from './pixel/places';

type ViewMode = '2d' | '3d';

interface SharedWorld {
  plan: WorldPlan;
  groundCanvas: HTMLCanvasElement;
}

const TEXT_HALO =
  '0 1px 3px rgba(0,0,0,0.98), 0 0 6px rgba(0,0,0,0.92), 1px 0 2px rgba(0,0,0,0.95), -1px 0 2px rgba(0,0,0,0.95)';

const ALL_REGIONS = CARPENTALL_PLACES.filter((p) => p.tier === 'region');

function dotColor(group: RegionGroup): string {
  switch (group) {
    case 'nowogrod':
      return 'bg-[#d89b72]';
    case 'brzeziny':
      return 'bg-[#79b9d1]';
    case 'starepole':
      return 'bg-[#d9c36c]';
    case 'kamieniec':
      return 'bg-[#e08e5a]';
    case 'zalesie':
      return 'bg-[#8ec97e]';
    case 'zero':
      return 'bg-[#c5d66b]';
    case 'fort':
      return 'bg-[#b8bd93]';
  }
}

function labelClass(tier: PlaceTier): string {
  switch (tier) {
    case 'region':
      return 'text-[12px] sm:text-[13px] font-bold tracking-[0.12em] sm:tracking-[0.14em] text-[#f5f8f0] uppercase';
    case 'water':
      return 'text-[10px] sm:text-[10.5px] italic font-semibold tracking-[0.06em] text-[#a7d2e6]';
    default:
      return 'text-[9px] sm:text-[9.5px] font-semibold tracking-[0.03em] text-[#edf0e6]';
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<SharedWorld | null>(null);
  const engine2dRef = useRef<PixelMapEngine | null>(null);
  const engine3dRef = useRef<Pixel3DMapEngine | null>(null);
  const labelNodesRef = useRef<(HTMLDivElement | null)[]>([]);
  const lastCamRef = useRef<CameraSnapshot | null>(null);
  const [mode, setMode] = useState<ViewMode>('2d');
  const [showLabels, setShowLabels] = useState(true);
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);

  const getWorld = (): SharedWorld => {
    if (!worldRef.current) {
      const plan = generateWorldPlan();
      const groundCanvas = paintGroundCanvas(
        plan.roads,
        plan.roundabouts,
        plan.fields,
        plan.parkingLots,
        plan.piers,
        plan.courts,
        plan.fences,
        plan.barricades,
        plan.bridges,
        plan.tunnels,
        plan.blastScars,
      );
      worldRef.current = { plan, groundCanvas };
    }
    return worldRef.current;
  };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const world = getWorld();
    const prevCam = lastCamRef.current ?? undefined;

    if (mode === '2d') {
      const engine = new PixelMapEngine(
        el,
        world.plan,
        world.groundCanvas,
        prevCam ? { camX: prevCam.camX, camY: prevCam.camY, zoom: prevCam.zoom } : undefined,
      );
      engine2dRef.current = engine;
      engine3dRef.current = null;
      return () => {
        lastCamRef.current = engine.getCameraState();
        engine.dispose();
        engine2dRef.current = null;
      };
    } else {
      const engine = new Pixel3DMapEngine(
        el,
        world.plan,
        world.groundCanvas,
        prevCam ? { camX: prevCam.camX, camY: prevCam.camY, zoom: prevCam.zoom } : undefined,
      );
      engine3dRef.current = engine;
      engine2dRef.current = null;
      return () => {
        lastCamRef.current = engine.getCameraState();
        engine.dispose();
        engine3dRef.current = null;
      };
    }
  }, [mode]);

  // Sync projected place labels directly via DOM transforms (zero React re-renders)
  useEffect(() => {
    let raf = 0;
    const sync = () => {
      if (showLabels) {
        const e2 = engine2dRef.current;
        const e3 = engine3dRef.current;
        const isNarrowPhone = window.innerWidth < 640;

        for (let i = 0; i < CARPENTALL_PLACES.length; i++) {
          const node = labelNodesRef.current[i];
          if (!node) continue;
          const p = CARPENTALL_PLACES[i];
          const proj = e2
            ? e2.projectToScreen(p.x, p.y)
            : e3
              ? e3.projectToScreen(p.x, p.y, p.yOffset3d ?? 18)
              : null;

          if (!proj || !proj.visible) {
            node.style.opacity = '0';
            continue;
          }

          // On very narrow phone overview keep all 7 regions crisp and gently show sub-locations as you zoom in
          if (isNarrowPhone && p.tier !== 'region' && proj.zoom < 0.42) {
            node.style.opacity = '0';
            continue;
          }

          const staggerScale = Math.max(0, Math.min(1, (1.15 - proj.zoom) / 0.72));
          const ox = (p.dx ?? 0) * staggerScale;
          const oy = (p.dy ?? 0) * staggerScale;
          node.style.opacity = '1';
          node.style.transform = `translate3d(${(proj.x + ox).toFixed(1)}px, ${(proj.y + oy).toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
      }
      raf = requestAnimationFrame(sync);
    };
    raf = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(raf);
  }, [showLabels, mode]);

  // Keyboard shortcuts: V = 2D/3D, L = toggle place names
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyV') setMode((m) => (m === '2d' ? '3d' : '2d'));
      else if (e.code === 'KeyL') setShowLabels((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleZoomIn = () => {
    engine2dRef.current?.zoomBy(1.32);
    engine3dRef.current?.zoomBy(1.32);
  };

  const handleZoomOut = () => {
    engine2dRef.current?.zoomBy(1 / 1.32);
    engine3dRef.current?.zoomBy(1 / 1.32);
  };

  const handleReset = () => {
    setActiveRegionId(null);
    engine2dRef.current?.resetView();
    engine3dRef.current?.resetView();
  };

  const handleRotate = () => {
    engine3dRef.current?.rotateBy(Math.PI / 4);
  };

  const handleTilt = () => {
    engine3dRef.current?.togglePitch();
  };

  const handleJumpRegion = (id: string, x: number, y: number) => {
    setActiveRegionId(id);
    const isNarrow = window.innerWidth < 640;
    if (engine2dRef.current) {
      engine2dRef.current.jumpTo(x, y, isNarrow ? 0.85 : 1.05);
    } else if (engine3dRef.current) {
      engine3dRef.current.jumpTo(x, y, isNarrow ? 1550 : 1280);
    }
  };

  const ctrlBtn =
    'flex h-10 w-10 items-center justify-center rounded-lg border border-[#3d4d40]/85 bg-[#0e1714]/84 text-[#dce4d6] shadow-lg backdrop-blur-xs transition-colors hover:bg-[#1a2620]/95 hover:text-white active:scale-95 active:bg-[#24332b]';

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden overscroll-none bg-[#0e212e] touch-none">
      <div ref={mountRef} className="absolute inset-0 h-full w-full touch-none" />

      <header
        className="pointer-events-none fixed top-3 left-3 z-30"
        style={{ paddingTop: 'env(safe-area-inset-top)', paddingLeft: 'env(safe-area-inset-left)' }}
      >
        <div className="rounded-xl border border-[#4b604f]/80 bg-[#0e1714]/88 px-3 py-2 shadow-lg backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full border border-[#c9dfaa]/70 bg-[#8fbf7c] shadow-[0_0_12px_rgba(143,191,124,0.55)]" />
            <div>
              <p className="text-[13px] font-bold tracking-[0.16em] text-[#edf3e7] uppercase">Carpentalle</p>
              <p className="text-[9px] font-medium tracking-[0.12em] text-[#93a095] uppercase">Mapa świata · 2065</p>
            </div>
          </div>
        </div>
      </header>

      {showLabels && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
          {CARPENTALL_PLACES.map((p, idx) => (
            <div
              key={p.id}
              ref={(el) => {
                labelNodesRef.current[idx] = el;
              }}
              style={{ opacity: 0, textShadow: TEXT_HALO }}
              className={`absolute top-0 left-0 flex flex-col items-center whitespace-nowrap will-change-transform ${
                p.tier === 'region' ? 'z-20' : 'z-10'
              }`}
            >
              {p.tier === 'landmark' ? (
                <div className="flex items-center gap-1 rounded border border-white/15 bg-[#0c1411]/72 px-1.5 py-[1px] shadow-sm">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotColor(p.group)}`} />
                  <span className={labelClass(p.tier)}>{p.name}</span>
                </div>
              ) : (
                <>
                  <span className={labelClass(p.tier)}>{p.name}</span>
                  {p.subtitle && (
                    <span className="mt-0.5 text-[9px] font-medium tracking-[0.08em] text-[#cedac4] sm:text-[9.5px]">
                      {p.subtitle}
                    </span>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Top-right compact toggle buttons (touch-friendly on phones) */}
      <div
        className="fixed top-3 right-3 z-30 flex items-center gap-2"
        style={{ paddingTop: 'env(safe-area-inset-top)', paddingRight: 'env(safe-area-inset-right)' }}
      >
        <button
          type="button"
          onClick={() => setMode((m) => (m === '2d' ? '3d' : '2d'))}
          aria-label={mode === '2d' ? 'Przełącz na widok 3D' : 'Przełącz na widok 2D'}
          className="flex h-10 items-center gap-1.5 rounded-lg border border-[#3d4d40]/85 bg-[#0e1714]/84 px-3 text-xs font-semibold tracking-wide text-[#dce4d6] shadow-lg backdrop-blur-xs transition-colors hover:bg-[#1a2620]/95 hover:text-white active:scale-95 active:bg-[#24332b]"
        >
          {mode === '2d' ? (
            <>
              <Box className="h-3.5 w-3.5 text-[#9bc48e]" />
              <span>3D</span>
            </>
          ) : (
            <>
              <MapIcon className="h-3.5 w-3.5 text-[#9bc48e]" />
              <span>2D</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          aria-pressed={showLabels}
          aria-label={showLabels ? 'Ukryj nazwy miejsc' : 'Pokaż nazwy miejsc'}
          className="flex h-10 items-center gap-1.5 rounded-lg border border-[#3d4d40]/85 bg-[#0e1714]/84 px-3 text-xs font-medium tracking-wide text-[#dce4d6] shadow-lg backdrop-blur-xs transition-colors hover:bg-[#1a2620]/95 hover:text-white active:scale-95 active:bg-[#24332b]"
        >
          {showLabels ? <Eye className="h-3.5 w-3.5 text-[#9bc48e]" /> : <EyeOff className="h-3.5 w-3.5 text-[#8a948a]" />}
          <span>Nazwy</span>
        </button>
      </div>

      {/* Right-edge thumb controls for zoom, reset & 3D orbit/tilt */}
      <div
        className="fixed right-3 bottom-16 z-30 flex flex-col gap-1.5 sm:bottom-20"
        style={{ paddingRight: 'env(safe-area-inset-right)' }}
      >
        <button type="button" onClick={handleZoomIn} aria-label="Przybliż" className={ctrlBtn}>
          <Plus className="h-4 w-4" />
        </button>
        <button type="button" onClick={handleZoomOut} aria-label="Oddal" className={ctrlBtn}>
          <Minus className="h-4 w-4" />
        </button>
        <button type="button" onClick={handleReset} aria-label="Cała wyspa" className={ctrlBtn}>
          <RotateCcw className="h-4 w-4" />
        </button>
        {mode === '3d' && (
          <>
            <button type="button" onClick={handleRotate} aria-label="Obróć kamerę" className={ctrlBtn}>
              <RotateCw className="h-4 w-4" />
            </button>
            <button type="button" onClick={handleTilt} aria-label="Zmień kąt widoku" className={ctrlBtn}>
              <Compass className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {/* Bottom scrollable bar with quick jump to ALL 7 regions */}
      <nav
        aria-label="Regiony Carpentall"
        className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-start gap-1.5 overflow-x-auto px-3 py-2.5 sm:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))' }}
      >
        {ALL_REGIONS.map((r) => {
          const active = activeRegionId === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => handleJumpRegion(r.id, r.x, r.y)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-semibold tracking-wide shadow-md backdrop-blur-xs transition-colors active:scale-95 ${
                active
                  ? 'border-[#9bc48e]/85 bg-[#1b2b22]/95 text-white'
                  : 'border-[#3d4d40]/80 bg-[#0e1714]/84 text-[#dce4d6] hover:bg-[#1a2620]/95 hover:text-white'
              }`}
            >
              <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor(r.group)}`} />
              <span>{r.name}</span>
            </button>
          );
        })}
      </nav>
    </main>
  );
}
