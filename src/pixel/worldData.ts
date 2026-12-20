export const WORLD_W = 4800;
export const WORLD_H = 2800;

export type Biome =
  | 'ocean'
  | 'shallow'
  | 'beach'
  | 'river'
  | 'lake'
  | 'craterPond'
  | 'forest'
  | 'meadow'
  | 'farmland'
  | 'urban'
  | 'industrial'
  | 'blight'
  | 'military'
  | 'hill'
  | 'rock';

export type BuildingKind =
  | 'skyscraper'
  | 'apartment'
  | 'brickBlock'
  | 'shop'
  | 'mall'
  | 'gasStation'
  | 'hospital'
  | 'church'
  | 'school'
  | 'police'
  | 'factory'
  | 'warehouse'
  | 'workshop'
  | 'coolingTower'
  | 'reactor'
  | 'labWing'
  | 'labCore'
  | 'quarantineTent'
  | 'bunker'
  | 'hangar'
  | 'barracks'
  | 'watchtower'
  | 'admin'
  | 'station'
  | 'house'
  | 'cottage'
  | 'lodge'
  | 'cabin'
  | 'barn'
  | 'sawmill'
  | 'townHall'
  | 'ruin'
  | 'container'
  | 'silo'
  | 'waterTower'
  | 'tank'
  | 'smokestack'
  | 'tent'
  | 'lookoutTower'
  | 'controlTower'
  | 'radarDome'
  | 'ammoBunker'
  | 'guardBooth'
  | 'transformer';

export interface BuildingDef {
  x: number;
  y: number;
  w: number;
  h: number;
  height: number;
  kind: BuildingKind;
  wallColor: string;
  wallDark: string;
  roofColor: string;
  roofTrim: string;
  accentColor?: string;
  damaged?: boolean;
  collapsed?: boolean;
  overgrowth: number;
  vinesMask: number;
  rooftopTrees: number;
  mossColor: string;
  seed: number;
}

export interface RoadDef {
  points: [number, number][];
  width: number;
  style: 'highway' | 'urban' | 'industrial' | 'local' | 'forest' | 'military' | 'runway' | 'rail';
}

export interface RoundaboutDef {
  x: number;
  y: number;
  outerR: number;
  innerR: number;
}

export interface FarmFieldDef {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  colorA: string;
  colorB: string;
  hedgerow?: boolean;
}

export interface ParkingLotDef {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PierDef {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CourtDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'soccer'
    | 'tennis'
    | 'plaza'
    | 'parade'
    | 'helipad'
    | 'pool'
    | 'firepit'
    | 'switchyard'
    | 'apron'
    | 'scrapyard'
    | 'garden'
    | 'platform'
    | 'bunkerPad';
}

export interface FenceDef {
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'barbed' | 'wood' | 'concrete' | 'double';
}

export interface BarricadeDef {
  x: number;
  y: number;
  w: number;
  h: number;
  horizontal: boolean;
}

export interface VehicleDef {
  x: number;
  y: number;
  angle: number;
  kind:
    | 'sedan'
    | 'taxi'
    | 'van'
    | 'truck'
    | 'bus'
    | 'ambulance'
    | 'police'
    | 'tractor'
    | 'tank'
    | 'apc'
    | 'heli'
    | 'plane'
    | 'jet'
    | 'camper'
    | 'coach'
    | 'trainLoco'
    | 'trainCar'
    | 'ship'
    | 'boat';
  color: string;
  wrecked?: boolean;
  mossy?: boolean;
  sunken?: boolean;
}

export interface TreeDef {
  x: number;
  y: number;
  r: number;
  kind: 'pine' | 'broad' | 'dead' | 'bush' | 'vineBush';
  c1: string;
  c2: string;
}

export interface BridgeDef {
  x: number;
  y: number;
  w: number;
  h: number;
  horizontal: boolean;
  rail?: boolean;
  broken?: boolean;
}

export interface TunnelDef {
  x: number;
  y: number;
  w: number;
  h: number;
  horizontal: boolean;
}

export interface BlastScarDef {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface FxSpot {
  x: number;
  y: number;
  kind: 'mist' | 'spores' | 'dust';
  size: number;
  phase: number;
}

export interface WorldPlan {
  buildings: BuildingDef[];
  roads: RoadDef[];
  roundabouts: RoundaboutDef[];
  fields: FarmFieldDef[];
  parkingLots: ParkingLotDef[];
  piers: PierDef[];
  courts: CourtDef[];
  fences: FenceDef[];
  barricades: BarricadeDef[];
  vehicles: VehicleDef[];
  trees: TreeDef[];
  bridges: BridgeDef[];
  tunnels: TunnelDef[];
  blastScars: BlastScarDef[];
  fx: FxSpot[];
}

export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm(x: number, y: number): number {
  return (
    valueNoise(x, y) * 0.52 +
    valueNoise(x * 2.1 + 11.4, y * 2.1 - 4.7) * 0.28 +
    valueNoise(x * 4.3 - 7.1, y * 4.3 + 9.2) * 0.14 +
    valueNoise(x * 8.6 + 3.2, y * 8.6 + 1.8) * 0.06
  );
}

// ─── HYDROLOGY OF CARPENTALL (4800 x 2800) ──────────────────────────────────
/** Great Northern Forest Lake (Zalesie Lake) with 2 wooded pine islands */
export function isInZalesieLake(x: number, y: number): boolean {
  const n = (fbm(x * 0.0068 + 2.4, y * 0.0068 - 1.7) - 0.5) * 0.42;
  const d1 = Math.hypot((x - 1020) / 315, (y - 595) / 185);
  const d2 = Math.hypot((x - 755) / 170, (y - 505) / 120);
  const d3 = Math.hypot((x - 1295) / 165, (y - 680) / 115);
  const d = Math.min(d1, d2, d3) + n;
  if (d >= 1.0) return false;
  if (Math.hypot((x - 945) / 48, (y - 560) / 32) + n * 0.35 < 1.0) return false;
  if (Math.hypot((x - 1155) / 32, (y - 645) / 24) + n * 0.3 < 1.0) return false;
  return true;
}

/** Southern Rural Pond between Stare Pole & Nowiny */
export function isInSouthLake(x: number, y: number): boolean {
  const n = (fbm(x * 0.009 - 4.1, y * 0.009 + 6.2) - 0.5) * 0.36;
  return Math.hypot((x - 1720) / 126, (y - 2195) / 72) + n < 1.0;
}

/** Strefa Zero Highland Reservoir / Blight Basin Pond */
export function isInZeroPond(x: number, y: number): boolean {
  const n = (valueNoise(x * 0.018 + 1.5, y * 0.018 - 2.3) - 0.5) * 0.3;
  return Math.hypot((x - 3670) / 80, (y - 760) / 46) + n < 1.0;
}

/**
 * Main Central River flowing from Zalesie Lake outlet (1350, 710)
 * -> between Nowogród (W) and Kamieniec (E)
 * -> west of Brzeziny -> Southern Estuary Bay (2040, 2660)
 */
export function mainRiverX(y: number): number {
  const t = Math.max(0, Math.min(1, (y - 700) / 1920));
  const base = 1350 + t * 560 + Math.sin(t * Math.PI * 0.85) * 140;
  return base + Math.sin(y * 0.0038) * 85 + Math.cos(y * 0.0076 + 0.8) * 28;
}

export function mainRiverWidth(y: number): number {
  const t = Math.max(0, Math.min(1, (y - 700) / 1920));
  return 34 + t * 58 + Math.sin(y * 0.009) * 8;
}

/** Upper Mountain Stream flowing from northern rocky ridge past Wilkowo into Zalesie Lake */
export function streamX(y: number): number {
  return 1840 - (y / 540) * 440 + Math.sin(y * 0.012) * 42;
}

/** Small Creek linking South Pond -> Main River */
export function creekY(x: number): number {
  const t = (x - 1830) / 260;
  return 2195 + t * 40 + Math.sin(x * 0.016) * 14;
}

/** Full 4800x2800 Carpentall Island Coastline — ocean completely surrounds all 4 sides */
export function seaScore(x: number, y: number): number {
  const u = x / WORLD_W;
  const v = y / WORLD_H;
  const n = (fbm(x * 0.0034 + 5.1, y * 0.0034 - 2.9) - 0.5) * 0.068;
  const n2 = (valueNoise(x * 0.009 - 2.3, y * 0.009 + 4.1) - 0.5) * 0.02;

  const du = (u - 0.50) / 0.478;
  const dv = (v - 0.494) / 0.460;
  const superDist = Math.pow(Math.pow(Math.abs(du), 5.0) + Math.pow(Math.abs(dv), 5.0), 1 / 5.0);

  let score = (1.0 - superDist) * 0.44 + n + n2;

  // Gentle natural southern estuary bay where Main River meets the ocean (leaves Brzeziny fully dry!)
  const southBay = Math.hypot((u - 0.44) / 0.095, (v - 0.965) / 0.088);
  if (southBay < 1.0) score -= (1.0 - southBay) * 0.28;

  // Gentle SW coastal cove
  const swCove = Math.hypot((u - 0.055) / 0.072, (v - 0.93) / 0.078);
  if (swCove < 1.0) score -= (1.0 - swCove) * 0.16;

  // Eastern cove between Strefa Zero (NE) and Fort Wschodni (E)
  const eastCove = Math.hypot((u - 0.975) / 0.088, (v - 0.37) / 0.078);
  if (eastCove < 1.0) score -= (1.0 - eastCove) * 0.2;

  // Gentle NW coastal bay near Zalesie
  const nwCove = Math.hypot((u - 0.042) / 0.068, (v - 0.062) / 0.072);
  if (nwCove < 1.0) score -= (1.0 - nwCove) * 0.16;

  // Offshore satellite islets surrounding Carpentall
  const islSE = Math.hypot((u - 0.895) / 0.036, (v - 0.89) / 0.038) + n * 1.1;
  if (islSE < 1.0) score = Math.max(score, (1.0 - islSE) * 0.15);

  const islS = Math.hypot((u - 0.72) / 0.025, (v - 0.94) / 0.022) + n * 1.0;
  if (islS < 1.0) score = Math.max(score, (1.0 - islS) * 0.11);

  const islSW = Math.hypot((u - 0.045) / 0.021, (v - 0.72) / 0.034) + n * 1.0;
  if (islSW < 1.0) score = Math.max(score, (1.0 - islSW) * 0.11);

  const islW = Math.hypot((u - 0.029) / 0.014, (v - 0.44) / 0.032) + n * 1.0;
  if (islW < 1.0) score = Math.max(score, (1.0 - islW) * 0.1);

  const islN = Math.hypot((u - 0.34) / 0.028, (v - 0.036) / 0.018) + n * 1.0;
  if (islN < 1.0) score = Math.max(score, (1.0 - islN) * 0.11);

  // Guarantee continuous open ocean water frame around all 4 map borders
  const edgeFade = Math.min(u, 1 - u, v, 1 - v);
  if (edgeFade < 0.015) score = Math.min(score, (edgeFade / 0.015 - 1.0) * 0.12 - 0.03);

  return score;
}

export function isWater(x: number, y: number): boolean {
  if (seaScore(x, y) <= 0) return true;
  if (isInZalesieLake(x, y) || isInSouthLake(x, y) || isInZeroPond(x, y)) return true;
  if (y > 690 && y < 2760) {
    if (Math.abs(x - mainRiverX(y)) < mainRiverWidth(y) * 0.5) return true;
  }
  if (y > 180 && y < 560) {
    if (Math.abs(x - streamX(y)) < 10) return true;
  }
  if (x > 1820 && x < 2140) {
    if (Math.abs(y - creekY(x)) < 10) return true;
  }
  return false;
}

export function getBiome(x: number, y: number): Biome {
  const ss = seaScore(x, y);
  if (ss <= -0.025) return 'ocean';
  if (ss <= 0) return 'shallow';
  if (ss <= 0.017) return 'beach';

  if (isInZalesieLake(x, y) || isInSouthLake(x, y)) return 'lake';
  if (isInZeroPond(x, y)) return 'craterPond';

  if (y > 690 && y < 2760 && Math.abs(x - mainRiverX(y)) < mainRiverWidth(y) * 0.5) return 'river';
  if (y > 180 && y < 560 && Math.abs(x - streamX(y)) < 10) return 'river';
  if (x > 1820 && x < 2140 && Math.abs(y - creekY(x)) < 10) return 'river';

  const u = x / WORLD_W;
  const v = y / WORLD_H;
  const j = (fbm(x * 0.0046, y * 0.0046) - 0.5) * 0.072;

  // Dramatic northern rocky mountain ridge (Góry północne behind Wilkowo & Strefa Zero)
  if (v + j * 0.42 < 0.095 && u > 0.32 && u < 0.96) return 'rock';
  if (v + j * 0.38 < 0.14 && u > 0.62 && u < 0.98) return 'hill';

  // 7. Fort Wschodni strict military perimeter
  if (x >= 3410 && x <= 4470 && y >= 1170 && y <= 2030) return 'military';

  // 6. Strefa Zero quarantined blight highlands (NE)
  if (Math.hypot((x - 3880) / 535, (y - 545) / 345) + j * 0.65 < 1.0) return 'blight';

  // 4. Kamieniec urban core & industrial belt (Center)
  if (Math.hypot((x - 2420) / 330, (y - 1295) / 195) + j * 0.55 < 1.0) return 'urban';
  if (x >= 1860 && x <= 2955 && y >= 1095 && y <= 1855) {
    if (Math.hypot((x - 2400) / 520, (y - 1510) / 345) + j * 0.45 < 1.0) return 'industrial';
  }

  // 1. Nowogród large city footprint (West-Central)
  if (Math.hypot((x - 995) / 480, (y - 1485) / 390) + j * 0.55 < 1.0) return 'urban';

  // 2. Brzeziny small town footprint (South-Central/SE valley)
  if (Math.hypot((x - 2555) / 350, (y - 2215) / 215) + j * 0.5 < 1.0) return 'urban';

  // 3. Stare Pole — wooded corner around SW Leśniczówka, lush farmland across the rest!
  if (Math.hypot((x - 460) / 225, (y - 2280) / 195) + j * 0.55 < 1.0) return 'forest';
  if (x >= 560 && x <= 1600 && y >= 2060 && y <= 2560) return 'farmland';

  // Secondary connecting towns
  if (Math.hypot((x - 1705) / 145, (y - 980) / 115) + j * 0.4 < 1.0) return 'urban'; // Wierzbica
  if (Math.hypot((x - 3090) / 138, (y - 960) / 105) + j * 0.4 < 1.0) return 'urban'; // Grabów
  if (Math.hypot((x - 2135) / 140, (y - 1935) / 68) + j * 0.3 < 1.0) return 'urban'; // Nowiny

  // 5. Zalesie vast NW forest massif + northern woodland belt
  const dZalesie = Math.hypot((x - 920) / 960, (y - 620) / 560) + j * 0.85;
  if (dZalesie < 1.0) return 'forest';
  if (v + j * 0.55 < 0.27 && u > 0.28 && u < 0.72) return 'forest';
  if (u + j * 0.45 > 0.68 && v + j * 0.45 < 0.44) return 'forest';
  if (u + j * 0.55 < 0.11 && v < 0.72) return 'forest';

  // Birch & pine woods east/south-east of Brzeziny
  if (u > 0.68 && v > 0.72 && fbm(x * 0.007, y * 0.007) > 0.44) return 'forest';

  // Agricultural heartland
  const farmNoise = fbm(x * 0.0036 + 9.2, y * 0.0036 - 3.1);
  if (farmNoise > 0.42 && v > 0.28 && v < 0.9 && u > 0.06 && u < 0.88) return 'farmland';

  return 'meadow';
}

/** Smooth 3D elevation in world units */
export function getTerrainHeight(x: number, y: number): number {
  const ss = seaScore(x, y);
  if (ss <= -0.025) return -13;
  if (ss <= 0) return -13 + ((ss + 0.025) / 0.025) * 12.2;
  if (ss <= 0.017) return -0.8 + (ss / 0.017) * 2.3;

  if (isInZalesieLake(x, y) || isInSouthLake(x, y) || isInZeroPond(x, y)) return -2.8;
  if (y > 690 && y < 2760) {
    const rx = mainRiverX(y);
    const rw = mainRiverWidth(y) * 0.5;
    const d = Math.abs(x - rx) / rw;
    if (d < 1.0) return -2.6 * (1 - d * d) - 1.0;
  }

  // Dramatic northern mountain ridge (Góry północne)
  const u = x / WORLD_W;
  const v = y / WORLD_H;
  if (v < 0.105 && u > 0.30 && u < 0.98) {
    const ridge = Math.max(0, (0.098 - v) / 0.098);
    const fade = Math.min(1, (u - 0.30) / 0.06, (0.98 - u) / 0.04);
    const n = 0.72 + fbm(x * 0.011, y * 0.011) * 0.58;
    return 1.5 + ridge * fade * 64 * n;
  }

  return 1.5;
}

export function generateWorldPlan(): WorldPlan {
  const rng = createRng(20650707);
  const buildings: BuildingDef[] = [];
  const roads: RoadDef[] = [];
  const roundabouts: RoundaboutDef[] = [];
  const fields: FarmFieldDef[] = [];
  const parkingLots: ParkingLotDef[] = [];
  const piers: PierDef[] = [];
  const courts: CourtDef[] = [];
  const fences: FenceDef[] = [];
  const barricades: BarricadeDef[] = [];
  const vehicles: VehicleDef[] = [];
  const trees: TreeDef[] = [];
  const bridges: BridgeDef[] = [];
  const tunnels: TunnelDef[] = [];
  const blastScars: BlastScarDef[] = [];
  const fx: FxSpot[] = [];

  const mossPalette = ['#2f4924', '#3b572b', '#486232', '#293e20', '#4c5e31'];
  const pickMoss = () => mossPalette[Math.floor(rng() * mossPalette.length)];
  const randVines = (minSides = 1): number => {
    let m = 0;
    for (let i = 0; i < 4; i++) if (rng() < 0.65) m |= 1 << i;
    let c = (m & 1 ? 1 : 0) + (m & 2 ? 1 : 0) + (m & 4 ? 1 : 0) + (m & 8 ? 1 : 0);
    while (c < minSides) {
      const bit = 1 << Math.floor(rng() * 4);
      if (!(m & bit)) {
        m |= bit;
        c++;
      }
    }
    return m;
  };

  const bRects: { x: number; y: number; w: number; h: number }[] = [];
  const collides = (x: number, y: number, w: number, h: number, pad = 3): boolean => {
    for (const r of bRects) {
      if (x - pad < r.x + r.w && x + w + pad > r.x && y - pad < r.y + r.h && y + h + pad > r.y) return true;
    }
    return false;
  };

  // Exact point-to-segment distance check so no building overlaps road asphalt, curbs, rails, or roundabouts
  const rectHitsSegment = (
    rx: number, ry: number, rw: number, rh: number,
    ax: number, ay: number, bx: number, by: number,
    halfW: number,
  ): boolean => {
    const minX = Math.min(ax, bx) - halfW;
    const maxX = Math.max(ax, bx) + halfW;
    const minY = Math.min(ay, by) - halfW;
    const maxY = Math.max(ay, by) + halfW;
    if (rx > maxX || rx + rw < minX || ry > maxY || ry + rh < minY) return false;
    const segLen = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(4, Math.ceil(segLen / 3));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sx = ax + (bx - ax) * t;
      const sy = ay + (by - ay) * t;
      const nx = Math.max(rx, Math.min(rx + rw, sx));
      const ny = Math.max(ry, Math.min(ry + rh, sy));
      if (Math.hypot(sx - nx, sy - ny) < halfW) return true;
    }
    return false;
  };

  const hitsRoad = (x: number, y: number, w: number, h: number, extraPad = 2.5): boolean => {
    for (const r of roads) {
      const curb = r.style === 'highway' || r.style === 'urban' || r.style === 'industrial' || r.style === 'military' || r.style === 'runway' || r.style === 'rail' ? 2.5 : 1.0;
      const halfW = r.width * 0.5 + curb + extraPad;
      for (let i = 0; i < r.points.length - 1; i++) {
        const [ax, ay] = r.points[i];
        const [bx, by] = r.points[i + 1];
        if (rectHitsSegment(x, y, w, h, ax, ay, bx, by, halfW)) return true;
      }
    }
    for (const rb of roundabouts) {
      const nx = Math.max(x, Math.min(x + w, rb.x));
      const ny = Math.max(y, Math.min(y + h, rb.y));
      if (Math.hypot(rb.x - nx, rb.y - ny) < rb.outerR + 2.5 + extraPad) return true;
    }
    return false;
  };

  const addBuilding = (
    b: Omit<BuildingDef, 'seed' | 'overgrowth' | 'vinesMask' | 'rooftopTrees' | 'mossColor'> &
      Partial<Pick<BuildingDef, 'overgrowth' | 'vinesMask' | 'rooftopTrees' | 'mossColor'>>,
    allowNudge = true,
  ): boolean => {
    let bx = b.x;
    let by = b.y;
    const isOk = (tx: number, ty: number) =>
      tx >= 16 &&
      ty >= 16 &&
      tx + b.w <= WORLD_W - 16 &&
      ty + b.h <= WORLD_H - 16 &&
      !collides(tx, ty, b.w, b.h, 2.5) &&
      !isWater(tx + b.w / 2, ty + b.h / 2) &&
      !isWater(tx + 2, ty + 2) &&
      !isWater(tx + b.w - 2, ty + b.h - 2) &&
      !hitsRoad(tx, ty, b.w, b.h, 1.5);

    if (!isOk(bx, by)) {
      if (!allowNudge) return false;
      let found = false;
      for (let rad = 6; rad <= 48 && !found; rad += 6) {
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          const tx = Math.round(bx + Math.cos(ang) * rad);
          const ty = Math.round(by + Math.sin(ang) * rad);
          if (isOk(tx, ty)) {
            bx = tx;
            by = ty;
            found = true;
            break;
          }
        }
      }
      if (!found) return false;
    }

    const isRound =
      b.kind === 'coolingTower' ||
      b.kind === 'reactor' ||
      b.kind === 'silo' ||
      b.kind === 'waterTower' ||
      b.kind === 'tank' ||
      b.kind === 'smokestack' ||
      b.kind === 'radarDome';
    const bio = getBiome(bx + b.w / 2, by + b.h / 2);
    buildings.push({
      ...b,
      x: bx,
      y: by,
      overgrowth: b.overgrowth ?? (bio === 'blight' ? 0.5 + rng() * 0.3 : 0.45 + rng() * 0.45),
      vinesMask: b.vinesMask ?? randVines(1),
      rooftopTrees:
        b.rooftopTrees ??
        (isRound ||
        b.kind === 'container' ||
        b.kind === 'quarantineTent' ||
        b.kind === 'tent' ||
        b.kind === 'watchtower' ||
        b.kind === 'lookoutTower' ||
        b.kind === 'controlTower' ||
        b.kind === 'guardBooth' ||
        b.kind === 'transformer' ||
        b.kind === 'church'
          ? 0
          : b.damaged && rng() < 0.72
            ? 1 + (b.w > 34 ? 1 : 0)
            : rng() < 0.32
              ? 1
              : 0),
      mossColor: b.mossColor ?? (bio === 'blight' ? '#4a552c' : pickMoss()),
      seed: Math.floor(rng() * 999999),
    });
    bRects.push({ x: bx, y: by, w: b.w, h: b.h });
    return true;
  };

  // ─── 1. COMPLETE ISLAND ROAD NETWORK, ROUNDABOUTS & RAILWAYS ──────────────
  // West-East Primary Highway: Newhaven -> Stone Town -> Fort Wschodni (follows y=1455 corridor, clear of all blocks!)
  roads.push({
    points: [
      [340, 1455], [536, 1455], [1106, 1455], [1418, 1455], [1880, 1455],
      [2492, 1455], [2862, 1455], [3360, 1455], [3410, 1442],
    ],
    width: 26,
    style: 'highway',
  });
  // North Arterial: Woodland -> Wierzbica -> Grabów -> Strefa Zero junction
  roads.push({
    points: [[1545, 855], [1705, 980], [2280, 920], [2710, 895], [3090, 960], [3420, 760], [3620, 660]],
    width: 22,
    style: 'highway',
  });
  // Direct Wierzbica -> Stone Town north ring -> Grabów -> Fort Wschodni gate
  roads.push({
    points: [[1705, 980], [1880, 1140], [2400, 1140], [2840, 1140], [3090, 960], [3360, 1180], [3360, 1455]],
    width: 20,
    style: 'highway',
  });
  // Central North-South Highway: Stone Town -> Nowiny -> Riverton (routed cleanly down x=2492 avenue!)
  roads.push({
    points: [[2492, 1140], [2492, 1455], [2492, 1805], [2340, 1865], [2135, 1935], [2135, 2205], [2540, 2205], [2880, 2205]],
    width: 20,
    style: 'highway',
  });
  // Western Highway: Woodland -> Newhaven west boulevard -> Stare Pole
  roads.push({
    points: [[720, 888], [536, 1140], [536, 1765], [645, 2110]],
    width: 20,
    style: 'highway',
  });
  // Rural Stare Pole Cross-Road: Leśniczówka -> Gospodarstwo -> Stara stodoła -> Opuszczone domy -> Riverton
  roads.push({
    points: [[495, 2324], [655, 2282], [880, 2282], [1120, 2280], [1325, 2278], [1565, 2278], [1865, 2295], [2185, 2295], [2210, 2205]],
    width: 14,
    style: 'local',
  });
  // Farm lane framing Pola uprawne
  roads.push({
    points: [[595, 2282], [595, 2414], [1392, 2414], [1392, 2278]],
    width: 10,
    style: 'local',
  });
  // Dąbrowa connector (links Newhaven SE corner -> Dąbrowa -> Nowiny cleanly)
  roads.push({
    points: [[1418, 1765], [1480, 1810], [1695, 1935], [2135, 1935]],
    width: 13,
    style: 'local',
  });
  // Woodland Forest Roads (routed south of Kemping/Ośrodek & north of Opuszczona leśniczówka)
  roads.push({
    points: [[440, 888], [720, 888], [1040, 898], [1380, 898], [1545, 855]],
    width: 12,
    style: 'forest',
  });
  roads.push({
    points: [[380, 372], [655, 372], [655, 418], [785, 418], [805, 372], [1145, 372], [1480, 480], [1670, 910]],
    width: 10,
    style: 'forest',
  });
  roads.push({
    points: [[720, 888], [575, 650], [655, 418]],
    width: 10,
    style: 'forest',
  });
  // Wilkowo Sawmill northern forest lane (south of cabins & sawmill)
  roads.push({
    points: [[1705, 910], [1910, 560], [2010, 468], [2440, 468]],
    width: 10,
    style: 'forest',
  });
  // 1. Newhaven Urban Street Grid (frames every landmark cleanly without slicing buildings!)
  roads.push({ points: [[536, 1192], [1418, 1192]], width: 16, style: 'urban' });
  roads.push({ points: [[536, 1765], [1418, 1765]], width: 16, style: 'urban' });
  roads.push({ points: [[536, 1192], [536, 1765]], width: 18, style: 'urban' });
  roads.push({ points: [[1106, 1192], [1106, 1765]], width: 18, style: 'urban' });
  roads.push({ points: [[1418, 1192], [1418, 1765]], width: 18, style: 'urban' });
  roads.push({ points: [[788, 1455], [788, 1765]], width: 16, style: 'urban' });
  roads.push({ points: [[726, 1192], [726, 1320]], width: 14, style: 'urban' });
  // 4. Stone Town Industrial Urban Street Grid (clean avenues around Fabryka, Magazyny, Elektrownia, Warsztat & Station)
  const kamXs = [1880, 2018, 2292, 2492, 2862];
  const kamYs = [1140, 1312, 1455, 1690, 1805];
  for (const x of kamXs) {
    const isShort = x === 2018 || x === 2292;
    roads.push({ points: [[x, 1140], [x, isShort ? 1312 : 1805]], width: x === 2492 ? 18 : 15, style: 'urban' });
  }
  roads.push({ points: [[2190, 1455], [2190, 1805]], width: 16, style: 'industrial' });
  for (const y of kamYs) {
    roads.push({ points: [[1880, y], [2862, y]], width: y === 1455 ? 20 : 15, style: 'industrial' });
  }
  // 2. Riverton Small-Town Street Grid (frames Centrum, Szkoła, Sklep, Kościół, Przychodnia & Stacja)
  roads.push({ points: [[2210, 2032], [2880, 2032]], width: 14, style: 'urban' });
  roads.push({ points: [[2210, 2205], [2880, 2205]], width: 17, style: 'urban' });
  roads.push({ points: [[2210, 2368], [2880, 2368]], width: 14, style: 'urban' });
  for (const bx of [2210, 2382, 2638, 2880]) {
    roads.push({ points: [[bx, 2032], [bx, 2368]], width: 14, style: 'urban' });
  }
  // 7. Fort Wschodni Military Grid & Runway (clean boulevards between Hangars, Barracks, Bunker & Ammo depot)
  roads.push({ points: [[3410, 1442], [4430, 1442]], width: 22, style: 'military' });
  roads.push({ points: [[3452, 1220], [3452, 1962]], width: 16, style: 'military' });
  roads.push({ points: [[4340, 1220], [4340, 1962]], width: 16, style: 'military' });
  roads.push({ points: [[3452, 1720], [4430, 1720]], width: 16, style: 'military' });
  roads.push({ points: [[3452, 1962], [4430, 1962]], width: 14, style: 'military' });
  roads.push({ points: [[3710, 1442], [3710, 1720]], width: 16, style: 'military' });
  roads.push({ points: [[4268, 1442], [4268, 1720]], width: 16, style: 'military' });
  roads.push({ points: [[3560, 1275], [4290, 1275]], width: 38, style: 'runway' });

  // Wierzbica & Grabów town streets
  roads.push({ points: [[1605, 980], [1805, 980]], width: 15, style: 'urban' });
  roads.push({ points: [[1705, 895], [1705, 1065]], width: 15, style: 'urban' });
  roads.push({ points: [[2995, 960], [3185, 960]], width: 15, style: 'urban' });
  roads.push({ points: [[3090, 880], [3090, 1045]], width: 15, style: 'urban' });
  // Czerwonka hamlet loop
  roads.push({ points: [[1485, 1835], [1560, 1805], [1635, 1835], [1620, 1900], [1525, 1910], [1485, 1835]], width: 10, style: 'local' });

  // Major Roundabouts (positioned strictly in open intersections!)
  roundabouts.push({ x: 1106, y: 1455, outerR: 26, innerR: 11 }); // Newhaven main avenue
  roundabouts.push({ x: 2492, y: 1455, outerR: 26, innerR: 11 }); // Stone Town central
  roundabouts.push({ x: 2540, y: 2205, outerR: 20, innerR: 9 }); // Riverton Centrum
  roundabouts.push({ x: 1705, y: 980, outerR: 22, innerR: 10 }); // Wierzbica
  roundabouts.push({ x: 3090, y: 960, outerR: 22, innerR: 10 }); // Grabów
  roundabouts.push({ x: 3360, y: 1455, outerR: 24, innerR: 10 }); // Fort Wschodni gate

  // ─── RAILWAY TRUNK LINE & FREIGHT SPURS ──────────────────────────────────
  roads.push({
    points: [
      [540, 1405], [1160, 1405], [1655, 1405], [2020, 1405], [2440, 1405],
      [2980, 1405], [3440, 1756], [4420, 1756],
    ],
    width: 12,
    style: 'rail',
  });
  // Newhaven Dworzec kolejowy extra siding
  roads.push({ points: [[605, 1392], [855, 1392]], width: 9, style: 'rail' });
  // Stone Town Station extra siding + Factory/Warehouse/Power north dock spur
  roads.push({ points: [[2030, 1392], [2310, 1392]], width: 9, style: 'rail' });
  roads.push({ points: [[2100, 1405], [2180, 1488], [2680, 1488]], width: 10, style: 'rail' });
  // Northern Restricted Rail Spur -> Strefa Zero Podziemny Obiekt (west of labWing!)
  roads.push({
    points: [[2660, 1405], [2890, 1140], [3260, 825], [3610, 620], [3610, 405], [3745, 365]],
    width: 10,
    style: 'rail',
  });
  // Fort Wschodni munitions unloading spur (south of ammo bunkers!)
  roads.push({ points: [[3640, 1756], [3775, 1922], [4355, 1922]], width: 9, style: 'rail' });

  // ─── 2. BRIDGES, TUNNEL PORTALS & QUARANTINE BARRICADES ──────────────────
  const riverCrossYs: { y: number; h: number; rail?: boolean; broken?: boolean }[] = [
    { y: 1000, h: 32 },
    { y: 1405, h: 24, rail: true },
    { y: 1455, h: 36 },
    { y: 1640, h: 28, broken: true },
    { y: 1935, h: 32 },
    { y: 2295, h: 28 },
  ];
  for (const rc of riverCrossYs) {
    const rx = mainRiverX(rc.y);
    const rw = mainRiverWidth(rc.y);
    bridges.push({
      x: rx - rw * 0.68,
      y: rc.y - rc.h / 2,
      w: rw * 1.36,
      h: rc.h,
      horizontal: true,
      rail: rc.rail,
      broken: rc.broken,
    });
  }
  bridges.push({ x: streamX(415) - 18, y: 403, w: 36, h: 26, horizontal: true });
  bridges.push({ x: 1965, y: creekY(1975) - 18, w: 26, h: 36, horizontal: false });

  tunnels.push({ x: 3824, y: 278, w: 56, h: 28, horizontal: false });

  for (const [bx, by, h] of [
    [3400, 680, true], [3425, 662, false], [3455, 654, true],
    [3396, 1428, false], [3396, 1456, false],
    [1832, 1445, false], [1488, 1445, false],
  ] as [number, number, boolean][]) {
    barricades.push({ x: bx, y: by, w: h ? 24 : 7, h: h ? 7 : 24, horizontal: h });
  }

  // ─── 3. FENCES, COURTS, APRONS, PIERS & PARKING LOTS ──────────────────────
  fences.push({ x: 3425, y: 285, w: 930, h: 560, style: 'double' }); // Strefa Zero double fence
  fences.push({ x: 3410, y: 1185, w: 1045, h: 830, style: 'concrete' }); // Fort Wschodni wall
  fences.push({ x: 2515, y: 1500, w: 345, h: 205, style: 'concrete' }); // Kamieniec Power Plant
  fences.push({ x: 762, y: 1226, w: 132, h: 92, style: 'barbed' }); // Nowogród Komisariat fence
  fences.push({ x: 678, y: 2142, w: 185, h: 126, style: 'wood' }); // Stare Pole Gospodarstwo
  fences.push({ x: 1110, y: 2124, w: 148, h: 112, style: 'wood' }); // Stare Pole Stara stodoła
  fences.push({ x: 422, y: 2210, w: 150, h: 132, style: 'wood' }); // Stare Pole Leśniczówka

  // Concrete yards, plazas, courts, platforms, pads
  courts.push({ x: 890, y: 1510, w: 140, h: 120, kind: 'plaza' }); // Nowogród Rynek
  courts.push({ x: 620, y: 1372, w: 220, h: 16, kind: 'platform' }); // Nowogród Dworzec platform N
  courts.push({ x: 620, y: 1418, w: 220, h: 14, kind: 'platform' }); // Nowogród Dworzec platform S
  courts.push({ x: 615, y: 1640, w: 72, h: 46, kind: 'soccer' }); // Nowogród Osiedle pitch
  courts.push({ x: 1140, y: 1522, w: 250, h: 126, kind: 'apron' }); // Nowogród Galeria handlowa apron

  courts.push({ x: 2475, y: 2120, w: 135, h: 105, kind: 'plaza' }); // Brzeziny Centrum
  courts.push({ x: 2225, y: 2122, w: 58, h: 36, kind: 'soccer' }); // Brzeziny Szkoła pitch
  courts.push({ x: 2305, y: 2125, w: 42, h: 26, kind: 'tennis' }); // Brzeziny Szkoła court
  courts.push({ x: 2480, y: 2285, w: 96, h: 68, kind: 'garden' }); // Brzeziny Kościół courtyard

  courts.push({ x: 702, y: 2212, w: 52, h: 34, kind: 'garden' }); // Stare Pole Gospodarstwo garden

  courts.push({ x: 2345, y: 1265, w: 110, h: 105, kind: 'plaza' }); // Kamieniec square
  courts.push({ x: 1898, y: 1505, w: 255, h: 165, kind: 'apron' }); // Kamieniec Fabryka yard
  courts.push({ x: 2212, y: 1505, w: 265, h: 160, kind: 'apron' }); // Kamieniec Magazyny apron
  courts.push({ x: 2525, y: 1510, w: 325, h: 185, kind: 'switchyard' }); // Elektrownia switchyard
  courts.push({ x: 2016, y: 1705, w: 165, h: 72, kind: 'scrapyard' }); // Warsztat scrapyard
  courts.push({ x: 2055, y: 1368, w: 230, h: 18, kind: 'platform' }); // Stacja kolejowa platform N
  courts.push({ x: 2055, y: 1416, w: 230, h: 14, kind: 'platform' }); // Stacja kolejowa platform S

  courts.push({ x: 3745, y: 1560, w: 235, h: 115, kind: 'parade' }); // Fort Wschodni Plac Apelowy
  courts.push({ x: 3560, y: 1300, w: 725, h: 112, kind: 'apron' }); // Fort Hangar taxiway
  courts.push({ x: 4095, y: 1495, w: 145, h: 110, kind: 'bunkerPad' }); // Fort Bunkier forecourt
  courts.push({ x: 3765, y: 1790, w: 590, h: 135, kind: 'apron' }); // Fort Magazyn wojskowy apron

  courts.push({ x: 1320, y: 805, w: 54, h: 32, kind: 'pool' }); // Zalesie resort murky pool
  courts.push({ x: 1415, y: 780, w: 38, h: 24, kind: 'tennis' }); // Zalesie tennis court
  courts.push({ x: 705, y: 775, w: 46, h: 38, kind: 'firepit' }); // Zalesie Kemping firepit clearing
  courts.push({ x: 690, y: 372, w: 40, h: 26, kind: 'garden' }); // Leśniczówka garden

  courts.push({ x: 3960, y: 492, w: 56, h: 56, kind: 'helipad' }); // Strefa Zero helipad
  courts.push({ x: 3785, y: 318, w: 136, h: 56, kind: 'bunkerPad' }); // Podziemny obiekt forecourt
  courts.push({ x: 3655, y: 468, w: 372, h: 162, kind: 'apron' }); // Laboratorium CR-VTR courtyard

  courts.push({ x: 3115, y: 995, w: 56, h: 34, kind: 'soccer' }); // Grabów overgrown pitch

  // Zalesie Resort piers
  piers.push({ x: 1332, y: 690, w: 16, h: 72 });
  piers.push({ x: 1378, y: 682, w: 16, h: 66 });
  piers.push({ x: 968, y: 552, w: 28, h: 10 });

  // Parking Lots
  parkingLots.push({ x: 1145, y: 1658, w: 240, h: 86 }); // Nowogród Galeria handlowa lot
  parkingLots.push({ x: 1145, y: 1360, w: 120, h: 62 }); // Nowogród Szpital miejski lot
  parkingLots.push({ x: 2665, y: 2178, w: 72, h: 42 }); // Brzeziny Sklep spożywczy lot
  parkingLots.push({ x: 2145, y: 1225, w: 90, h: 65 }); // Kamieniec lot
  parkingLots.push({ x: 2625, y: 1225, w: 102, h: 65 });
  parkingLots.push({ x: 3460, y: 745, w: 88, h: 58 }); // Strefa Zero quarantine lot
  parkingLots.push({ x: 3585, y: 1560, w: 132, h: 74 }); // Fort Wschodni motor pool

  // ─── 4. NATURAL PATCHWORK FARMLANDS (incl. huge Stare Pole mosaic!) ────────
  const fieldColors: [string, string][] = [
    ['#6c6a3e', '#565532'],
    ['#485930', '#384624'],
    ['#594935', '#463828'],
    ['#6e5e3d', '#584a30'],
    ['#4d5c34', '#3d4a28'],
  ];
  const farmBlocks = [
    // 3. STARE POLE — Pola uprawne centerpiece patchwork!
    [605, 2305, 165, 96], [790, 2310, 175, 98], [985, 2305, 170, 96], [1175, 2315, 165, 94],
    [625, 2425, 175, 96], [820, 2430, 185, 98], [1025, 2425, 180, 96], [1225, 2430, 165, 96],
    [900, 2115, 185, 102], [1405, 2405, 165, 94], [1310, 2065, 165, 94],
    // Dąbrowa & mid-west farms
    [1465, 1665, 145, 92], [1630, 1640, 145, 94], [1495, 1890, 155, 86], [1675, 1820, 140, 90],
    [1315, 1850, 140, 88], [1085, 1845, 148, 86], [855, 1835, 155, 88], [625, 1825, 155, 86],
    // Valley between Nowogród, Wierzbica & Kamieniec
    [1185, 985, 145, 88], [1365, 1025, 145, 92], [1835, 995, 155, 92], [2025, 955, 145, 86],
    [2235, 985, 155, 86], [2445, 965, 155, 90], [2645, 985, 145, 88],
    // Northern meadows near Wilkowo & Grabów
    [2210, 560, 155, 92], [2405, 595, 145, 88], [2620, 560, 150, 90],
    [2825, 650, 155, 92], [3010, 625, 140, 86], [2795, 1025, 155, 92],
    // East farmland belt between Kamieniec & Brzeziny
    [2745, 1825, 165, 96], [2945, 1805, 155, 92], [3125, 1825, 155, 94],
    [2965, 1955, 165, 92], [2505, 1885, 155, 92], [1885, 1915, 140, 84],
  ];
  farmBlocks.forEach(([x, y, w, h], idx) => {
    const [ca, cb] = fieldColors[idx % fieldColors.length];
    fields.push({ x, y, w, h, angle: idx % 3, colorA: ca, colorB: cb, hedgerow: true });
    if (idx % 2 === 0) fences.push({ x: x - 2, y: y - 2, w: w + 4, h: h + 4, style: 'wood' });
  });

  // ─── 5. ALL 7 MAJOR REGIONS — HERO LANDMARKS & ARCHITECTURE ──────────────
  const contCols = ['#6b362d', '#314d56', '#72582c', '#3f5136', '#543b31', '#3f4348'];
  const cityPals = [
    ['#727166', '#484740', '#44463c', '#8b8a7c'],
    ['#6a5448', '#42342c', '#40362e', '#846d60'],
    ['#5f6563', '#3c403e', '#383d39', '#777e7a'],
    ['#7b7464', '#504b40', '#4a473a', '#948d7c'],
  ];

  // ══════════════════════════════════════════════════════════════════════════
  // REGION 1: NOWOGRÓD (Duże miasto)
  // ══════════════════════════════════════════════════════════════════════════
  // Downtown skyline framing Rynek & Szpital
  const towers: [number, number, number, number, number, boolean][] = [
    [972, 1228, 44, 36, 54, true], [1028, 1236, 36, 32, 46, false],
    [974, 1284, 38, 34, 42, true], [1024, 1286, 40, 32, 36, false],
    [976, 1344, 44, 34, 50, true], [912, 1232, 42, 34, 38, false],
  ];
  towers.forEach(([x, y, w, h, ht, dmg], i) => {
    const pal = cityPals[i % cityPals.length];
    addBuilding({ x, y, w, h, height: ht, kind: 'skyscraper', wallColor: pal[0], wallDark: pal[1], roofColor: pal[2], roofTrim: pal[3], damaged: dmg, collapsed: i === 0, overgrowth: 0.72, rooftopTrees: 2 });
  });

  // 1a) KOMISARIAT: fenced police HQ + annex + guard booth + watchtower
  addBuilding({ x: 774, y: 1238, w: 72, h: 42, height: 18, kind: 'police', wallColor: '#5c6670', wallDark: '#384047', roofColor: '#3f474f', roofTrim: '#788490', accentColor: '#2d4c6b', overgrowth: 0.62 });
  addBuilding({ x: 856, y: 1244, w: 28, h: 30, height: 11, kind: 'warehouse', wallColor: '#596169', wallDark: '#363c42', roofColor: '#3c434a', roofTrim: '#727c85', overgrowth: 0.65 });
  addBuilding({ x: 774, y: 1296, w: 14, h: 14, height: 10, kind: 'guardBooth', wallColor: '#666d72', wallDark: '#3d4246', roofColor: '#434a4f', roofTrim: '#7f878d', overgrowth: 0.4 });
  addBuilding({ x: 870, y: 1292, w: 16, h: 16, height: 22, kind: 'watchtower', wallColor: '#545a5f', wallDark: '#32363a', roofColor: '#3b4045', roofTrim: '#6f777e', overgrowth: 0.45 });

  // 1b) SZPITAL MIEJSKI: large multi-wing city hospital
  addBuilding({ x: 1148, y: 1230, w: 96, h: 64, height: 26, kind: 'hospital', wallColor: '#828276', wallDark: '#505048', roofColor: '#67695e', roofTrim: '#908f83', accentColor: '#703530', overgrowth: 0.78, rooftopTrees: 2 });
  addBuilding({ x: 1254, y: 1230, w: 66, h: 48, height: 18, kind: 'admin', wallColor: '#7a7a6e', wallDark: '#4d4d45', roofColor: '#5c5e54', roofTrim: '#858478', overgrowth: 0.72 });
  addBuilding({ x: 1254, y: 1290, w: 66, h: 32, height: 12, kind: 'warehouse', wallColor: '#6e6e63', wallDark: '#44443d', roofColor: '#505248', roofTrim: '#78786d', overgrowth: 0.74 });

  // 1c) DWORZEC KOLEJOWY: grand passenger station + signal tower on trunk rail line
  addBuilding({ x: 632, y: 1338, w: 154, h: 28, height: 17, kind: 'station', wallColor: '#745143', wallDark: '#483229', roofColor: '#3c4c50', roofTrim: '#283436', overgrowth: 0.68 });
  addBuilding({ x: 804, y: 1340, w: 22, h: 22, height: 22, kind: 'watchtower', wallColor: '#5e5449', wallDark: '#3a342d', roofColor: '#3e4542', roofTrim: '#6f695e', overgrowth: 0.5 });

  // 1d) RYNEK: historic town hall cupola + brick perimeter shops
  addBuilding({ x: 938, y: 1540, w: 46, h: 32, height: 20, kind: 'townHall', wallColor: '#816e5a', wallDark: '#524639', roofColor: '#5e382c', roofTrim: '#8f7d6a', overgrowth: 0.62 });
  for (const [sx, sy, sw, sh] of [
    [852, 1480, 42, 22], [906, 1480, 38, 22], [978, 1480, 46, 22], [1034, 1480, 36, 22],
    [852, 1642, 46, 24], [912, 1642, 42, 24], [972, 1642, 46, 24], [1030, 1642, 40, 24],
    [852, 1518, 28, 46], [852, 1574, 28, 46], [1042, 1518, 28, 46], [1042, 1574, 28, 46],
  ] as [number, number, number, number][]) {
    addBuilding({ x: sx, y: sy, w: sw, h: sh, height: 13, kind: 'shop', wallColor: '#755c4d', wallDark: '#4a3a30', roofColor: '#4c3a30', roofTrim: '#887265', damaged: rng() < 0.35, overgrowth: 0.68 });
  }

  // 1e) OSIEDLE MIESZKANIOWE: brutalist housing blocks + courtyards
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const bx = 576 + col * 84;
      const by = 1495 + row * 72;
      if (row === 2 && col === 0) continue; // soccer pitch
      addBuilding({
        x: bx, y: by, w: 66, h: 28, height: 22 + ((row + col) % 2) * 8,
        kind: 'apartment', wallColor: '#707168', wallDark: '#464740', roofColor: '#44463d', roofTrim: '#87877b',
        damaged: (row + col) % 3 === 0, overgrowth: 0.74, rooftopTrees: 1,
      });
      if (row < 2) {
        addBuilding({
          x: bx + 8, y: by + 36, w: 50, h: 22, height: 17,
          kind: 'brickBlock', wallColor: '#6b5346', wallDark: '#43332b', roofColor: '#3f352e', roofTrim: '#826b5e',
          damaged: rng() < 0.4, overgrowth: 0.7,
        });
      }
    }
  }

  // 1f) GALERIA HANDLOWA: huge derelict shopping mall + anchor store
  addBuilding({ x: 1152, y: 1532, w: 162, h: 86, height: 18, kind: 'mall', wallColor: '#7a7a70', wallDark: '#4b4b45', roofColor: '#565952', roofTrim: '#8c8c80', damaged: true, overgrowth: 0.72, rooftopTrees: 2 });
  addBuilding({ x: 1326, y: 1538, w: 58, h: 74, height: 15, kind: 'shop', wallColor: '#6e6a60', wallDark: '#44423c', roofColor: '#4b4a42', roofTrim: '#7e796e', overgrowth: 0.74 });
  addBuilding({ x: 1094, y: 1472, w: 40, h: 24, height: 9, kind: 'gasStation', wallColor: '#6f6c62', wallDark: '#48463f', roofColor: '#703b2e', roofTrim: '#918c7d', overgrowth: 0.65 });
  // Additional city infill blocks around Nowogród perimeter
  for (let i = 0; i < 20; i++) {
    const rx = 565 + Math.floor(rng() * 810);
    const ry = 1190 + Math.floor(rng() * 545);
    if (rx > 1130 && ry > 1510) continue;
    if (rx > 830 && rx < 1085 && ry > 1215 && ry < 1685) continue;
    if (rx > 610 && rx < 890 && ry > 1220 && ry < 1445) continue;
    const pal = cityPals[i % cityPals.length];
    addBuilding({ x: rx, y: ry, w: 20 + Math.floor(rng() * 22), h: 16 + Math.floor(rng() * 18), height: 9 + Math.floor(rng() * 10), kind: i % 3 === 0 ? 'ruin' : 'brickBlock', wallColor: pal[0], wallDark: pal[1], roofColor: pal[2], roofTrim: pal[3], damaged: true, collapsed: i % 3 === 0, overgrowth: 0.76 });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // REGION 2: BRZEZINY (Małe miasteczko)
  // ══════════════════════════════════════════════════════════════════════════
  // 2a) CENTRUM: town hall + quaint surrounding shops
  addBuilding({ x: 2516, y: 2138, w: 46, h: 30, height: 16, kind: 'townHall', wallColor: '#816f5c', wallDark: '#51463a', roofColor: '#5c3b2e', roofTrim: '#8e7c68', overgrowth: 0.6 });
  addBuilding({ x: 2472, y: 2124, w: 32, h: 20, height: 10, kind: 'shop', wallColor: '#786858', wallDark: '#4b4137', roofColor: '#523b30', roofTrim: '#857463', overgrowth: 0.64 });
  addBuilding({ x: 2576, y: 2124, w: 32, h: 20, height: 10, kind: 'shop', wallColor: '#6f6c5e', wallDark: '#45433a', roofColor: '#484d42', roofTrim: '#7e7a6b', overgrowth: 0.64 });

  // 2b) SZKOŁA: classic U-shaped brick school + sports yard
  addBuilding({ x: 2232, y: 2056, w: 120, h: 26, height: 14, kind: 'school', wallColor: '#85654e', wallDark: '#533f31', roofColor: '#4e392d', roofTrim: '#91745c', overgrowth: 0.66 });
  addBuilding({ x: 2232, y: 2082, w: 28, h: 36, height: 13, kind: 'school', wallColor: '#85654e', wallDark: '#533f31', roofColor: '#4e392d', roofTrim: '#91745c', overgrowth: 0.68 });
  addBuilding({ x: 2324, y: 2082, w: 28, h: 36, height: 13, kind: 'school', wallColor: '#85654e', wallDark: '#533f31', roofColor: '#4e392d', roofTrim: '#91745c', overgrowth: 0.68 });

  // 2c) SKLEP SPOŻYWCZY: neighborhood grocery market + storage annex
  addBuilding({ x: 2668, y: 2120, w: 58, h: 34, height: 11, kind: 'shop', wallColor: '#7a7768', wallDark: '#4d4b41', roofColor: '#4b5b49', roofTrim: '#8b8876', accentColor: '#566f4a', overgrowth: 0.62 });
  addBuilding({ x: 2734, y: 2126, w: 30, h: 24, height: 9, kind: 'warehouse', wallColor: '#6b685c', wallDark: '#434139', roofColor: '#4a4a42', roofTrim: '#787467', overgrowth: 0.68 });

  // 2d) KOŚCIÓŁ: iconic stone church with nave & tall steeple tower!
  addBuilding({ x: 2504, y: 2296, w: 58, h: 30, height: 22, kind: 'church', wallColor: '#858074', wallDark: '#545149', roofColor: '#3f3e3b', roofTrim: '#9a9486', overgrowth: 0.62 });

  // 2e) PRZYCHODNIA: small town medical clinic
  addBuilding({ x: 2266, y: 2248, w: 66, h: 40, height: 14, kind: 'hospital', wallColor: '#86867a', wallDark: '#54544c', roofColor: '#67695e', roofTrim: '#949386', accentColor: '#703530', overgrowth: 0.72 });

  // 2f) STACJA BENZYNOWA: abandoned roadside gas station on south highway
  addBuilding({ x: 2758, y: 2248, w: 56, h: 32, height: 10, kind: 'gasStation', wallColor: '#737065', wallDark: '#4a4840', roofColor: '#703b2e', roofTrim: '#938e7f', overgrowth: 0.62 });
  addBuilding({ x: 2822, y: 2254, w: 28, h: 20, height: 9, kind: 'shop', wallColor: '#6c695f', wallDark: '#45433c', roofColor: '#4a4b44', roofTrim: '#7b786d', overgrowth: 0.66 });

  // Cozy small-town houses & cottages throughout Brzeziny
  const brzezinyHouses: [number, number][] = [
    [2398, 2065], [2438, 2065], [2595, 2065], [2638, 2065], [2685, 2065],
    [2232, 2195], [2315, 2195], [2362, 2195], [2635, 2285], [2685, 2285],
    [2365, 2325], [2412, 2325], [2615, 2335], [2670, 2335], [2728, 2335],
    [2795, 2135], [2835, 2135], [2795, 2192],
  ];
  brzezinyHouses.forEach(([hx, hy], i) => {
    addBuilding({
      x: hx, y: hy, w: 22 + (i % 2) * 4, h: 16, height: 9,
      kind: i % 2 === 0 ? 'house' : 'cottage',
      wallColor: i % 3 === 0 ? '#7d6e59' : '#746756',
      wallDark: '#4a4136',
      roofColor: i % 2 === 0 ? '#5c3b2d' : '#4a473a',
      roofTrim: '#3a271f',
      damaged: i === 4 || i === 11,
      overgrowth: 0.7,
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // REGION 3: STARE POLE (Wieś i okolice)
  // ══════════════════════════════════════════════════════════════════════════
  // 3a) GOSPODARSTWO: fenced rural farmstead with house, shed, twin silos & garden
  addBuilding({ x: 696, y: 2158, w: 46, h: 28, height: 11, kind: 'house', wallColor: '#7f725c', wallDark: '#50473a', roofColor: '#5c3b2d', roofTrim: '#3f281e', overgrowth: 0.74 });
  addBuilding({ x: 758, y: 2160, w: 58, h: 26, height: 10, kind: 'barn', wallColor: '#694032', wallDark: '#42281f', roofColor: '#434138', roofTrim: '#2d2b25', overgrowth: 0.78 });
  addBuilding({ x: 826, y: 2158, w: 24, h: 24, height: 22, kind: 'silo', wallColor: '#7f7f74', wallDark: '#4f4f48', roofColor: '#61645a', roofTrim: '#919184', overgrowth: 0.5 });
  addBuilding({ x: 826, y: 2192, w: 24, h: 24, height: 18, kind: 'silo', wallColor: '#79796e', wallDark: '#4b4b44', roofColor: '#5c5f56', roofTrim: '#8b8b7f', overgrowth: 0.55 });
  addBuilding({ x: 768, y: 2206, w: 42, h: 24, height: 9, kind: 'warehouse', wallColor: '#685948', wallDark: '#42382d', roofColor: '#4a4337', roofTrim: '#6f6556', overgrowth: 0.8 });

  // 3b) STARA STODOŁA: weathered damaged timber barn & hay shed
  addBuilding({ x: 1134, y: 2140, w: 86, h: 42, height: 15, kind: 'barn', wallColor: '#613c2e', wallDark: '#3d251d', roofColor: '#3f3830', roofTrim: '#574c40', damaged: true, overgrowth: 0.88 });
  addBuilding({ x: 1142, y: 2196, w: 48, h: 24, height: 9, kind: 'warehouse', wallColor: '#5c4b39', wallDark: '#3a2f24', roofColor: '#443e33', roofTrim: '#665b4a', damaged: true, overgrowth: 0.9 });

  // 3c) LEŚNICZÓWKA: cozy timber forester lodge + wood barn + lookout tower
  addBuilding({ x: 438, y: 2224, w: 48, h: 28, height: 12, kind: 'lodge', wallColor: '#664f39', wallDark: '#403123', roofColor: '#3f5039', roofTrim: '#293525', damaged: true, overgrowth: 0.86 });
  addBuilding({ x: 498, y: 2228, w: 34, h: 22, height: 10, kind: 'cabin', wallColor: '#5e4935', wallDark: '#3b2e21', roofColor: '#434136', roofTrim: '#2d2b24', overgrowth: 0.9 });
  addBuilding({ x: 522, y: 2280, w: 18, h: 18, height: 32, kind: 'lookoutTower', wallColor: '#614a34', wallDark: '#3a2b1f', roofColor: '#443528', roofTrim: '#2e231a', overgrowth: 0.55 });

  // 3d) OPUSZCZONE DOMY: quiet rural cluster of decaying houses & ruins
  const abSpots: [number, number, boolean][] = [
    [1340, 2235, false], [1390, 2248, true], [1448, 2232, false],
    [1362, 2292, true], [1422, 2305, false], [1484, 2288, true],
    [1536, 2246, false],
  ];
  abSpots.forEach(([x, y, isRuin], i) => {
    addBuilding({
      x, y, w: 28 + (i % 2) * 8, h: 20, height: isRuin ? 8 : 9,
      kind: isRuin ? 'ruin' : 'house',
      wallColor: isRuin ? '#524e44' : '#716554',
      wallDark: '#3b352c',
      roofColor: isRuin ? '#373a2f' : '#4f3a30',
      roofTrim: '#635648',
      damaged: true,
      collapsed: isRuin,
      overgrowth: 0.9,
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // REGION 4: KAMIENIEC (Miasto przemysłowe)
  // ══════════════════════════════════════════════════════════════════════════
  addBuilding({ x: 1906, y: 1510, w: 136, h: 52, height: 19, kind: 'factory', wallColor: '#5c5d54', wallDark: '#383933', roofColor: '#43463d', roofTrim: '#6e7064', damaged: true, overgrowth: 0.7 });
  addBuilding({ x: 1906, y: 1572, w: 96, h: 52, height: 16, kind: 'factory', wallColor: '#5a5048', wallDark: '#362f2a', roofColor: '#3f4441', roofTrim: '#666a64', damaged: true, overgrowth: 0.66 });
  addBuilding({ x: 2052, y: 1510, w: 84, h: 48, height: 16, kind: 'factory', wallColor: '#57584f', wallDark: '#34352f', roofColor: '#41453c', roofTrim: '#696c60', overgrowth: 0.68 });
  addBuilding({ x: 2022, y: 1582, w: 14, h: 14, height: 50, kind: 'smokestack', wallColor: '#694438', wallDark: '#412921', roofColor: '#1a1816', roofTrim: '#57534a', overgrowth: 0.42 });
  addBuilding({ x: 2042, y: 1582, w: 13, h: 13, height: 45, kind: 'smokestack', wallColor: '#634136', wallDark: '#3c261f', roofColor: '#1a1816', roofTrim: '#545048', overgrowth: 0.46 });

  addBuilding({ x: 2534, y: 1522, w: 66, h: 66, height: 44, kind: 'coolingTower', wallColor: '#6d6f64', wallDark: '#42443c', roofColor: '#1f221d', roofTrim: '#7e8074', overgrowth: 0.74 });
  addBuilding({ x: 2616, y: 1522, w: 66, h: 66, height: 44, kind: 'coolingTower', wallColor: '#66685e', wallDark: '#3e4038', roofColor: '#1d201b', roofTrim: '#76786c', damaged: true, overgrowth: 0.78 });
  addBuilding({ x: 2700, y: 1526, w: 94, h: 58, height: 24, kind: 'factory', wallColor: '#575a50', wallDark: '#353730', roofColor: '#42453b', roofTrim: '#686b5f', damaged: true, overgrowth: 0.75 });
  addBuilding({ x: 2806, y: 1546, w: 15, h: 15, height: 54, kind: 'smokestack', wallColor: '#6e6d63', wallDark: '#45443e', roofColor: '#181816', roofTrim: '#807e73', overgrowth: 0.38 });
  for (let i = 0; i < 3; i++) {
    addBuilding({ x: 2545 + i * 44, y: 1626, w: 28, h: 24, height: 11, kind: 'transformer', wallColor: '#4c524c', wallDark: '#2e322e', roofColor: '#3f453f', roofTrim: '#6a7068', overgrowth: 0.65 });
  }

  for (let i = 0; i < 4; i++) {
    addBuilding({ x: 2224 + (i % 2) * 124, y: 1514 + Math.floor(i / 2) * 108, w: 108, h: 36, height: 13, kind: 'warehouse', wallColor: '#5c5f57', wallDark: '#383a34', roofColor: '#464a44', roofTrim: '#6b6f67', damaged: i === 2, overgrowth: 0.62 });
  }
  for (let i = 0; i < 16; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const cc = contCols[(i + row) % contCols.length];
    addBuilding({ x: 2248 + col * 38 + (col >= 2 ? 12 : 0), y: 1562 + row * 14, w: 28, h: 10, height: 8 + (i % 2) * 3, kind: 'container', wallColor: cc, wallDark: '#1f1d1a', roofColor: cc, roofTrim: '#282520', overgrowth: 0.45 });
  }

  addBuilding({ x: 2028, y: 1716, w: 84, h: 34, height: 11, kind: 'workshop', wallColor: '#665b4c', wallDark: '#3f382e', roofColor: '#4c463d', roofTrim: '#756d5e', damaged: true, overgrowth: 0.7 });
  addBuilding({ x: 2124, y: 1720, w: 42, h: 28, height: 9, kind: 'warehouse', wallColor: '#5e5548', wallDark: '#3b352d', roofColor: '#433e36', roofTrim: '#6b6458', overgrowth: 0.74 });
  fences.push({ x: 2012, y: 1702, w: 172, h: 78, style: 'barbed' });

  addBuilding({ x: 2070, y: 1336, w: 148, h: 28, height: 16, kind: 'station', wallColor: '#6d4f42', wallDark: '#443129', roofColor: '#3e4d50', roofTrim: '#2a3537', overgrowth: 0.72 });
  addBuilding({ x: 2236, y: 1340, w: 22, h: 22, height: 22, kind: 'watchtower', wallColor: '#5e5449', wallDark: '#3a342d', roofColor: '#3e4542', roofTrim: '#6f695e', overgrowth: 0.55 });

  addBuilding({ x: 2515, y: 1226, w: 66, h: 48, height: 18, kind: 'hospital', wallColor: '#7e7e72', wallDark: '#4f4f47', roofColor: '#66685d', roofTrim: '#8b8a7e', accentColor: '#703530', overgrowth: 0.78 });
  for (let gx = 0; gx < kamXs.length - 1; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const bx0 = kamXs[gx] + 18;
      const by0 = kamYs[gy] + 18;
      const bw = kamXs[gx + 1] - kamXs[gx] - 36;
      const bh = kamYs[gy + 1] - kamYs[gy] - 36;
      if (bx0 > 2310 && bx0 < 2480 && by0 > 1230 && by0 < 1380) continue;
      if (bx0 > 2130 && bx0 < 2255 && by0 > 1210 && by0 < 1300) continue;
      if (bx0 > 2610 && bx0 < 2740 && by0 > 1210 && by0 < 1300) continue;
      for (let k = 0; k < 3; k++) {
        const w = 22 + Math.floor(rng() * 24);
        const h = 16 + Math.floor(rng() * 18);
        const x = bx0 + Math.floor(rng() * Math.max(2, bw - w));
        const y = by0 + Math.floor(rng() * Math.max(2, bh - h));
        const pal = cityPals[Math.floor(rng() * cityPals.length)];
        const kind: BuildingKind = k === 0 && rng() < 0.25 ? 'ruin' : rng() < 0.65 ? 'apartment' : 'brickBlock';
        addBuilding({
          x, y, w, h,
          height: kind === 'apartment' ? 16 + Math.floor(rng() * 14) : kind === 'ruin' ? 8 + Math.floor(rng() * 8) : 12 + Math.floor(rng() * 8),
          kind, wallColor: pal[0], wallDark: pal[1], roofColor: pal[2], roofTrim: pal[3],
          damaged: kind === 'ruin' || rng() < 0.45, collapsed: kind === 'ruin',
        });
      }
    }
  }
  for (const [gx, gy] of [[1905, 1342], [2885, 1358], [2160, 1882], [1615, 1012], [3125, 892]]) {
    addBuilding({ x: gx, y: gy, w: 38, h: 24, height: 9, kind: 'gasStation', wallColor: '#6f6c62', wallDark: '#48463f', roofColor: '#703b2e', roofTrim: '#918c7d', overgrowth: 0.65 });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // REGION 5: ZALESIE (Miejscowość leśna)
  // ══════════════════════════════════════════════════════════════════════════
  addBuilding({ x: 1315, y: 838, w: 72, h: 34, height: 14, kind: 'lodge', wallColor: '#755c44', wallDark: '#4a3a2b', roofColor: '#4c382a', roofTrim: '#34251c', overgrowth: 0.64 });
  const resortCottages: [number, number][] = [
    [1180, 825], [1208, 825], [1236, 825], [1264, 825], [1292, 825],
    [1406, 825], [1434, 825], [1462, 825], [1490, 825], [1434, 855],
  ];
  resortCottages.forEach(([cx, cy], i) => {
    addBuilding({ x: cx, y: cy, w: 20, h: 14, height: 8, kind: 'cottage', wallColor: '#786248', wallDark: '#4c3e2e', roofColor: i % 2 === 0 ? '#563c2d' : '#4a4332', roofTrim: '#3a271e', damaged: i === 2 || i === 7, overgrowth: 0.78 });
  });

  const tentCols = ['#5c6642', '#70654a', '#48595e', '#6d543c', '#535f48', '#786a52'];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    addBuilding({ x: Math.round(722 + Math.cos(a) * 42), y: Math.round(788 + Math.sin(a) * 32), w: 13, h: 10, height: 6, kind: 'tent', wallColor: tentCols[i], wallDark: '#303428', roofColor: tentCols[i], roofTrim: '#23261d', overgrowth: 0.35 });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.75;
    addBuilding({ x: Math.round(720 + Math.cos(a) * 66), y: Math.round(788 + Math.sin(a) * 48), w: 18, h: 13, height: 7, kind: 'cabin', wallColor: '#66523c', wallDark: '#3f3224', roofColor: '#3f4f38', roofTrim: '#2b3626', overgrowth: 0.82 });
  }
  addBuilding({ x: 642, y: 785, w: 22, h: 16, height: 7, kind: 'shop', wallColor: '#686455', wallDark: '#3f3d34', roofColor: '#484d40', roofTrim: '#757161', overgrowth: 0.72 });

  addBuilding({ x: 690, y: 318, w: 38, h: 24, height: 12, kind: 'lodge', wallColor: '#634d38', wallDark: '#3d2f22', roofColor: '#3e4e38', roofTrim: '#293525', damaged: true, overgrowth: 0.88 });
  addBuilding({ x: 738, y: 324, w: 28, h: 18, height: 10, kind: 'barn', wallColor: '#56412f', wallDark: '#36281c', roofColor: '#3f3c33', roofTrim: '#2a2822', overgrowth: 0.9 });
  addBuilding({ x: 748, y: 360, w: 16, h: 16, height: 32, kind: 'lookoutTower', wallColor: '#614a34', wallDark: '#3a2b1f', roofColor: '#443528', roofTrim: '#2e231a', overgrowth: 0.55 });
  fences.push({ x: 678, y: 308, w: 104, h: 98, style: 'wood' });

  addBuilding({ x: 932, y: 552, w: 22, h: 15, height: 8, kind: 'cabin', wallColor: '#5d4a36', wallDark: '#3b2e22', roofColor: '#3a4a36', roofTrim: '#263123', overgrowth: 0.92 });
  for (const [hx, hy] of [[390, 420], [455, 635], [415, 865], [1020, 315], [1165, 365], [510, 520]]) {
    addBuilding({ x: hx, y: hy, w: 22, h: 16, height: 8, kind: 'cabin', wallColor: '#69553e', wallDark: '#423526', roofColor: '#4c382c', roofTrim: '#34251d', overgrowth: 0.85 });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // REGION 6: STREFA ZERO (Strefa skażona)
  // ══════════════════════════════════════════════════════════════════════════
  addBuilding({ x: 3795, y: 492, w: 94, h: 92, height: 32, kind: 'labCore', wallColor: '#767a72', wallDark: '#474a44', roofColor: '#595e55', roofTrim: '#8c9086', damaged: true, overgrowth: 0.7, rooftopTrees: 2 });
  addBuilding({ x: 3682, y: 518, w: 106, h: 42, height: 20, kind: 'labWing', wallColor: '#6c7068', wallDark: '#42453f', roofColor: '#4f544b', roofTrim: '#7e8279', damaged: true, overgrowth: 0.76 });
  addBuilding({ x: 3896, y: 518, w: 106, h: 42, height: 20, kind: 'labWing', wallColor: '#6c7068', wallDark: '#42453f', roofColor: '#4f544b', roofTrim: '#7e8279', collapsed: true, damaged: true, overgrowth: 0.82 });
  addBuilding({ x: 3814, y: 592, w: 56, h: 44, height: 18, kind: 'labWing', wallColor: '#696e65', wallDark: '#40433d', roofColor: '#4c5148', roofTrim: '#7b7f76', damaged: true, overgrowth: 0.75 });
  for (let i = 0; i < 4; i++) {
    addBuilding({ x: 4065 + (i % 2) * 34, y: 530 + Math.floor(i / 2) * 34, w: 26, h: 26, height: 16, kind: 'tank', wallColor: '#555d4c', wallDark: '#34392f', roofColor: '#667542', roofTrim: '#343b25', overgrowth: 0.62 });
  }
  for (const [wx, wy] of [[3432, 294], [4332, 294], [3432, 822], [4332, 822]]) {
    addBuilding({ x: wx, y: wy, w: 18, h: 18, height: 26, kind: 'watchtower', wallColor: '#505248', wallDark: '#30322b', roofColor: '#3d3f37', roofTrim: '#686a5e', overgrowth: 0.52 });
  }

  addBuilding({ x: 4085, y: 405, w: 82, h: 52, height: 15, kind: 'ruin', wallColor: '#4c4b43', wallDark: '#2c2b26', roofColor: '#35372d', roofTrim: '#5e5d52', collapsed: true, damaged: true, overgrowth: 0.86 });
  addBuilding({ x: 4178, y: 432, w: 48, h: 48, height: 13, kind: 'ruin', wallColor: '#48463e', wallDark: '#292823', roofColor: '#33352b', roofTrim: '#5a584d', collapsed: true, damaged: true, overgrowth: 0.88 });
  addBuilding({ x: 4020, y: 402, w: 54, h: 38, height: 11, kind: 'ruin', wallColor: '#4f4e45', wallDark: '#2f2e28', roofColor: '#36382d', roofTrim: '#605f54', collapsed: true, damaged: true, overgrowth: 0.84 });
  addBuilding({ x: 4110, y: 585, w: 74, h: 42, height: 14, kind: 'ruin', wallColor: '#54574d', wallDark: '#32342e', roofColor: '#3f433a', roofTrim: '#66695e', collapsed: true, damaged: true, overgrowth: 0.78 });
  blastScars.push({ x: 3985, y: 545, rx: 56, ry: 34 });
  blastScars.push({ x: 4135, y: 445, rx: 58, ry: 38 });
  blastScars.push({ x: 4145, y: 605, rx: 42, ry: 28 });

  for (let i = 0; i < 4; i++) {
    addBuilding({ x: 3448 + (i % 2) * 42, y: 586 + Math.floor(i / 2) * 34, w: 34, h: 24, height: 9, kind: 'quarantineTent', wallColor: '#8d8c7b', wallDark: '#5b5a4e', roofColor: i % 2 === 0 ? '#848672' : '#717860', roofTrim: '#a6a591', accentColor: '#753932', overgrowth: 0.56 });
  }
  addBuilding({ x: 3538, y: 625, w: 42, h: 28, height: 11, kind: 'admin', wallColor: '#6a6d64', wallDark: '#42443d', roofColor: '#4f524a', roofTrim: '#7a7d73', overgrowth: 0.68 });
  addBuilding({ x: 3432, y: 702, w: 14, h: 14, height: 10, kind: 'guardBooth', wallColor: '#6c6e64', wallDark: '#41433c', roofColor: '#505248', roofTrim: '#808278', overgrowth: 0.45 });
  addBuilding({ x: 3610, y: 678, w: 14, h: 14, height: 10, kind: 'guardBooth', wallColor: '#6c6e64', wallDark: '#41433c', roofColor: '#505248', roofTrim: '#808278', overgrowth: 0.45 });

  addBuilding({ x: 3802, y: 326, w: 98, h: 48, height: 18, kind: 'bunker', wallColor: '#5c5f57', wallDark: '#383a35', roofColor: '#4c4f47', roofTrim: '#72756b', overgrowth: 0.8 });
  for (let i = 0; i < 3; i++) {
    addBuilding({ x: 3788 + i * 44, y: 248, w: 20, h: 20, height: 12, kind: 'radarDome', wallColor: '#5e6158', wallDark: '#3a3d37', roofColor: '#44473f', roofTrim: '#787a70', overgrowth: 0.6 });
  }
  addBuilding({ x: 3648, y: 332, w: 72, h: 42, height: 15, kind: 'admin', wallColor: '#6d7066', wallDark: '#43453e', roofColor: '#50534a', roofTrim: '#7f8278', damaged: true, overgrowth: 0.74 });
  addBuilding({ x: 3756, y: 338, w: 22, h: 22, height: 12, kind: 'tank', wallColor: '#565952', wallDark: '#343631', roofColor: '#4a4e46', roofTrim: '#72756c', overgrowth: 0.55 });

  // ══════════════════════════════════════════════════════════════════════════
  // REGION 7: FORT WSCHODNI (Teren wojskowy)
  // ══════════════════════════════════════════════════════════════════════════
  for (let i = 0; i < 4; i++) {
    addBuilding({ x: 3615 + i * 165, y: 1320, w: 118, h: 66, height: 24, kind: 'hangar', wallColor: '#4f5646', wallDark: '#30352b', roofColor: '#545c4b', roofTrim: '#363b30', damaged: i === 2, overgrowth: 0.64 });
  }
  addBuilding({ x: 3558, y: 1326, w: 24, h: 24, height: 38, kind: 'controlTower', wallColor: '#63685a', wallDark: '#3d4037', roofColor: '#3f453e', roofTrim: '#777c6e', overgrowth: 0.45 });

  for (let i = 0; i < 5; i++) {
    addBuilding({ x: 3485, y: 1490 + i * 42, w: 88, h: 28, height: 13, kind: 'barracks', wallColor: '#595f4e', wallDark: '#373b30', roofColor: '#43493a', roofTrim: '#6a705e', overgrowth: 0.66 });
  }
  addBuilding({ x: 3600, y: 1495, w: 74, h: 48, height: 14, kind: 'admin', wallColor: '#5a6150', wallDark: '#383d32', roofColor: '#454b3c', roofTrim: '#6d7362', overgrowth: 0.64 });

  addBuilding({ x: 4125, y: 1502, w: 94, h: 68, height: 18, kind: 'bunker', wallColor: '#58584f', wallDark: '#35352f', roofColor: '#4a4a42', roofTrim: '#6f6f63', overgrowth: 0.78 });
  addBuilding({ x: 4092, y: 1500, w: 18, h: 18, height: 10, kind: 'radarDome', wallColor: '#5a5b52', wallDark: '#373832', roofColor: '#484942', roofTrim: '#74756a', overgrowth: 0.7 });
  addBuilding({ x: 4092, y: 1552, w: 18, h: 18, height: 10, kind: 'radarDome', wallColor: '#5a5b52', wallDark: '#373832', roofColor: '#484942', roofTrim: '#74756a', overgrowth: 0.7 });
  addBuilding({ x: 4156, y: 1458, w: 28, h: 28, height: 26, kind: 'radarDome', wallColor: '#66685e', wallDark: '#3e4038', roofColor: '#808278', roofTrim: '#52544b', overgrowth: 0.35 });
  addBuilding({ x: 3995, y: 1505, w: 86, h: 52, height: 18, kind: 'admin', wallColor: '#5e6253', wallDark: '#3a3d33', roofColor: '#494d40', roofTrim: '#727665', overgrowth: 0.64 });

  for (let i = 0; i < 3; i++) {
    addBuilding({ x: 3785 + i * 185, y: 1796, w: 138, h: 52, height: 15, kind: 'warehouse', wallColor: '#4d5345', wallDark: '#2f332a', roofColor: '#3f4539', roofTrim: '#626859', damaged: i === 1, overgrowth: 0.72 });
    addBuilding({ x: 3805 + i * 185, y: 1864, w: 98, h: 32, height: 12, kind: 'ammoBunker', wallColor: '#4c5440', wallDark: '#2d3226', roofColor: '#3e4d2f', roofTrim: '#5a6349', overgrowth: 0.9 });
  }
  fences.push({ x: 3762, y: 1785, w: 598, h: 140, style: 'barbed' });

  for (const [wx, wy] of [[3426, 1200], [4428, 1200], [3426, 1986], [4428, 1986]]) {
    addBuilding({ x: wx, y: wy, w: 20, h: 20, height: 28, kind: 'watchtower', wallColor: '#525046', wallDark: '#32302a', roofColor: '#3f3d35', roofTrim: '#6a6659', overgrowth: 0.58 });
  }

  // ─── 6. SIX CONNECTING TOWNS & VILLAGES ──────────────────────────────────
  [[1375, 1795], [1435, 1790], [1470, 1825], [1345, 1845], [1405, 1865], [1455, 1880]].forEach(([x, y], i) => {
    addBuilding({ x, y, w: 24 + (i % 2) * 6, h: 16 + (i % 2) * 4, height: 9, kind: i % 3 === 0 ? 'barn' : 'house', wallColor: i % 3 === 0 ? '#683f30' : '#7a6d59', wallDark: '#48382c', roofColor: '#633c2e', roofTrim: '#3d281f', overgrowth: 0.72 });
  });
  addBuilding({ x: 1718, y: 948, w: 32, h: 22, height: 15, kind: 'townHall', wallColor: '#7e6c5a', wallDark: '#504438', roofColor: '#5d372b', roofTrim: '#8d7b68', overgrowth: 0.55 });
  for (let i = 0; i < 34; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 36 + rng() * 78;
    const x = Math.round(1705 + Math.cos(a) * rad);
    const y = Math.round(980 + Math.sin(a) * rad);
    if (Math.abs(x - 1705) < 18 || Math.abs(y - 980) < 18) continue;
    const pal = cityPals[i % cityPals.length];
    addBuilding({ x, y, w: 16 + Math.floor(rng() * 14), h: 14 + Math.floor(rng() * 12), height: 9 + Math.floor(rng() * 7), kind: i % 4 === 0 ? 'shop' : 'house', wallColor: pal[0], wallDark: pal[1], roofColor: i % 2 === 0 ? '#5c392b' : pal[2], roofTrim: pal[3], damaged: rng() < 0.35, overgrowth: 0.62 });
  }
  for (let i = -5; i <= 5; i++) {
    if (i === 0) continue;
    const hx = 2135 + i * 28;
    addBuilding({ x: hx, y: 1892 - (i % 2) * 8, w: 20, h: 15, height: 9, kind: i === 2 ? 'shop' : 'house', wallColor: '#766b5b', wallDark: '#4c4439', roofColor: '#54382c', roofTrim: '#787266', damaged: i === -2, overgrowth: 0.68 });
    if (i % 2 === 0) {
      addBuilding({ x: hx + 4, y: 1960, w: 20, h: 15, height: 8, kind: 'house', wallColor: '#6f6556', wallDark: '#484137', roofColor: '#4c342a', roofTrim: '#34241c', overgrowth: 0.72 });
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addBuilding({ x: Math.round(1560 + Math.cos(a) * 58), y: Math.round(1855 + Math.sin(a) * 44), w: i % 3 === 0 ? 28 : 18, h: i % 3 === 0 ? 18 : 14, height: 8, kind: i % 3 === 0 ? 'barn' : 'house', wallColor: '#6b4236', wallDark: '#442a22', roofColor: '#443c35', roofTrim: '#5c4d44', damaged: true, overgrowth: 0.88 });
  }
  addBuilding({ x: 2150, y: 365, w: 54, h: 26, height: 12, kind: 'sawmill', wallColor: '#634d38', wallDark: '#3f3023', roofColor: '#43453c', roofTrim: '#6c685a', overgrowth: 0.78 });
  for (let i = 0; i < 10; i++) {
    addBuilding({ x: 1980 + i * 24, y: 395 + Math.round(Math.sin(i * 0.55) * 32), w: 18, h: 13, height: 8, kind: 'cabin', wallColor: '#685038', wallDark: '#403122', roofColor: '#414f38', roofTrim: '#2b3625', overgrowth: 0.85 });
  }
  for (let i = 0; i < 28; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 34 + rng() * 76;
    const x = Math.round(3090 + Math.cos(a) * rad);
    const y = Math.round(960 + Math.sin(a) * rad);
    if (Math.abs(x - 3090) < 18 || Math.abs(y - 960) < 18) continue;
    const pal = cityPals[i % cityPals.length];
    addBuilding({ x, y, w: 16 + Math.floor(rng() * 14), h: 14 + Math.floor(rng() * 12), height: 9 + Math.floor(rng() * 9), kind: i % 5 === 0 ? 'apartment' : i % 4 === 0 ? 'shop' : 'house', wallColor: pal[0], wallDark: pal[1], roofColor: pal[2], roofTrim: pal[3], damaged: rng() < 0.35, overgrowth: 0.65 });
  }
  addBuilding({ x: 2995, y: 995, w: 16, h: 16, height: 24, kind: 'waterTower', wallColor: '#5c554c', wallDark: '#38332e', roofColor: '#445856', roofTrim: '#6f7974', overgrowth: 0.55 });

  // ─── 7. VEHICLES, TRAINS, AIRCRAFT, TANKS & BOATS ─────────────────────────
  const rustCars = ['#5e3c2f', '#4e483c', '#574234', '#414c3b', '#525651', '#6b5c46', '#383d3e', '#6d4732'];
  for (let i = 0; i < 330; i++) {
    const road = roads[Math.floor(rng() * Math.min(10, roads.length))];
    const seg = Math.floor(rng() * (road.points.length - 1));
    const [x0, y0] = road.points[seg];
    const [x1, y1] = road.points[seg + 1];
    const t = rng();
    const x = x0 + (x1 - x0) * t + (rng() - 0.5) * 12;
    const y = y0 + (y1 - y0) * t + (rng() - 0.5) * 12;
    if (isWater(x, y)) continue;
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const r = rng();
    const kind = r < 0.08 ? 'bus' : r < 0.2 ? 'truck' : r < 0.34 ? 'van' : r < 0.4 ? 'taxi' : r < 0.46 ? 'police' : r < 0.5 ? 'ambulance' : 'sedan';
    const wrecked = rng() < 0.46;
    vehicles.push({
      x, y,
      angle: ang + (wrecked ? (rng() - 0.5) * 1.2 : (rng() - 0.5) * 0.2),
      kind,
      color: kind === 'taxi' ? '#877035' : kind === 'ambulance' ? '#8c8a7e' : kind === 'police' ? '#303c46' : rustCars[Math.floor(rng() * rustCars.length)],
      wrecked,
      mossy: rng() < 0.82,
    });
  }
  // Nowogród Komisariat parked police cruisers
  for (let i = 0; i < 3; i++) {
    vehicles.push({ x: 800 + i * 22, y: 1300, angle: 0, kind: 'police', color: '#2b3945', mossy: true });
  }
  // Nowogród Galeria handlowa abandoned parking lot cars
  for (let i = 0; i < 16; i++) {
    vehicles.push({ x: 1165 + (i % 8) * 26, y: 1680 + Math.floor(i / 8) * 36, angle: (rng() - 0.5) * 0.25, kind: i % 5 === 0 ? 'van' : 'sedan', color: rustCars[i % rustCars.length], wrecked: i % 3 === 0, mossy: true });
  }
  // Nowogród Dworzec kolejowy abandoned passenger train
  for (let i = 0; i < 5; i++) {
    vehicles.push({ x: 650 + i * 28, y: 1392, angle: 0, kind: i === 0 ? 'trainLoco' : 'coach', color: i === 0 ? '#3f504f' : '#3c524b', mossy: true });
  }
  // Brzeziny clinic ambulance, grocery van, gas station cars
  vehicles.push({ x: 2348, y: 2266, angle: 0.2, kind: 'ambulance', color: '#8c8a7e', mossy: true });
  vehicles.push({ x: 2688, y: 2198, angle: 0.05, kind: 'van', color: '#6b6d62', mossy: true });
  vehicles.push({ x: 2780, y: 2292, angle: -0.1, kind: 'sedan', color: '#6b3e2e', wrecked: true, mossy: true });
  // Stare Pole farm tractors & ranger truck
  vehicles.push({ x: 750, y: 2248, angle: -0.25, kind: 'tractor', color: '#3b5234', mossy: true });
  vehicles.push({ x: 1205, y: 2214, angle: 0.4, kind: 'tractor', color: '#6b3828', wrecked: true, mossy: true });
  vehicles.push({ x: 472, y: 2285, angle: 0.15, kind: 'truck', color: '#3b4e34', mossy: true });
  // Strefa Zero quarantine ambulances
  for (let i = 0; i < 8; i++) {
    vehicles.push({ x: 3340 + i * 18, y: 745 - i * 9, angle: -0.46, kind: i % 2 === 0 ? 'ambulance' : 'truck', color: i % 2 === 0 ? '#8c8b7f' : '#4a5342', mossy: true });
  }
  // Fort Wschodni motor pool + aircraft
  for (let i = 0; i < 8; i++) {
    vehicles.push({ x: 3602 + (i % 4) * 28, y: 1580 + Math.floor(i / 4) * 30, angle: (rng() - 0.5) * 0.1, kind: i % 2 === 0 ? 'tank' : 'apc', color: '#454e38', mossy: true });
  }
  vehicles.push({ x: 3988, y: 520, angle: 0.4, kind: 'heli', color: '#414b38', wrecked: true, mossy: true });
  vehicles.push({ x: 3960, y: 1275, angle: 0.04, kind: 'plane', color: '#787e70', wrecked: true, mossy: true });
  vehicles.push({ x: 3685, y: 1308, angle: -0.1, kind: 'jet', color: '#535e54', mossy: true });
  vehicles.push({ x: 3850, y: 1308, angle: 0.05, kind: 'jet', color: '#4d574f', wrecked: true, mossy: true });
  vehicles.push({ x: 4165, y: 1308, angle: 0.35, kind: 'heli', color: '#434d3a', mossy: true });
  // Zalesie campers, ranger truck, rowboats
  vehicles.push({ x: 755, y: 745, angle: 0.3, kind: 'camper', color: '#8f8b7a', mossy: true });
  vehicles.push({ x: 685, y: 752, angle: -0.5, kind: 'camper', color: '#7c8270', mossy: true });
  vehicles.push({ x: 742, y: 368, angle: 0.1, kind: 'truck', color: '#3b4e34', mossy: true });
  vehicles.push({ x: 1348, y: 735, angle: 0.2, kind: 'boat', color: '#6d5c46', mossy: true });
  vehicles.push({ x: 1394, y: 722, angle: -0.35, kind: 'boat', color: '#635c4e', mossy: true });
  vehicles.push({ x: 1005, y: 558, angle: 0.1, kind: 'boat', color: '#69543e', mossy: true });
  // Kamieniec Warsztat wrecks & station freight + passenger trains
  vehicles.push({ x: 2042, y: 1762, angle: 0.1, kind: 'sedan', color: '#6b3e2e', wrecked: true, mossy: true });
  vehicles.push({ x: 2078, y: 1762, angle: -0.05, kind: 'van', color: '#4a5554', wrecked: true, mossy: true });
  vehicles.push({ x: 2116, y: 1762, angle: 0.3, kind: 'truck', color: '#66543a', wrecked: true, mossy: true });
  for (let i = 0; i < 6; i++) {
    vehicles.push({ x: 2055 + i * 28, y: 1405 + (i === 5 ? 4 : 0), angle: i === 5 ? 0.2 : 0, kind: i === 0 ? 'trainLoco' : 'trainCar', color: i === 0 ? '#3f504f' : contCols[i % contCols.length], wrecked: i >= 4, mossy: true });
  }
  for (let i = 0; i < 4; i++) {
    vehicles.push({ x: 2065 + i * 28, y: 1392, angle: 0, kind: 'coach', color: '#3c524b', mossy: true });
  }
  vehicles.push({ x: 1545, y: 1850, angle: 0.6, kind: 'tractor', color: '#6b3828', wrecked: true, mossy: true });
  vehicles.push({ x: 1410, y: 1835, angle: -0.4, kind: 'tractor', color: '#3b5234', mossy: true });

  // ─── 8. NATURAL FORESTS, HEDGEROWS & URBAN TREES (13,500+) ────────────────
  for (let i = 0; i < 42000 && trees.length < 13500; i++) {
    const x = Math.floor(rng() * WORLD_W);
    const y = Math.floor(rng() * WORLD_H);
    const bio = getBiome(x, y);
    if (bio === 'ocean' || bio === 'shallow' || bio === 'river' || bio === 'lake' || bio === 'craterPond' || bio === 'beach') continue;
    if (collides(x - 3, y - 3, 6, 6, 1)) continue;

    if (x > 3530 && x < 4320 && y > 1245 && y < 1305) continue;
    if (x > 3735 && x < 3990 && y > 1545 && y < 1685) continue;

    if (bio === 'forest') {
      const isPine = rng() < 0.62;
      trees.push({
        x, y, r: 5 + Math.floor(rng() * 7),
        kind: isPine ? 'pine' : 'broad',
        c1: isPine ? (rng() > 0.5 ? '#263f22' : '#2e4b28') : rng() > 0.5 ? '#3d5529' : '#4d632f',
        c2: isPine ? '#192917' : '#28381c',
      });
    } else if (bio === 'blight') {
      if (rng() > 0.45) continue;
      trees.push({ x, y, r: 4 + Math.floor(rng() * 4), kind: rng() < 0.68 ? 'dead' : 'vineBush', c1: rng() < 0.68 ? '#474135' : '#48552a', c2: '#2d2821' });
    } else if (bio === 'urban' || bio === 'industrial') {
      if (rng() > 0.25) continue;
      trees.push({ x, y, r: 3 + Math.floor(rng() * 4), kind: rng() < 0.55 ? 'vineBush' : 'broad', c1: rng() > 0.5 ? '#385227' : '#445e2e', c2: '#213119' });
    } else if (bio === 'military') {
      if (rng() > 0.14) continue;
      trees.push({ x, y, r: 3 + Math.floor(rng() * 3), kind: 'vineBush', c1: '#3a5228', c2: '#24341b' });
    } else if (bio === 'farmland') {
      if (rng() > 0.16) continue;
      trees.push({ x, y, r: 4 + Math.floor(rng() * 4), kind: rng() > 0.35 ? 'broad' : 'bush', c1: '#42592c', c2: '#2b3b1e' });
    } else if (bio === 'hill' || bio === 'rock') {
      if (rng() > 0.36) continue;
      trees.push({ x, y, r: 4 + Math.floor(rng() * 4), kind: 'pine', c1: '#283e23', c2: '#1a2917' });
    } else {
      if (rng() > 0.32) continue;
      trees.push({ x, y, r: 4 + Math.floor(rng() * 5), kind: rng() > 0.5 ? 'broad' : 'pine', c1: '#3b512a', c2: '#25351b' });
    }
  }

  // ─── 9. SUBTLE NATURAL UNPOWERED ATMOSPHERE ─────────────────────────────────
  for (let i = 0; i < 24; i++) {
    const my = 760 + i * 74;
    fx.push({ x: mainRiverX(my) + (rng() - 0.5) * 32, y: my, kind: 'mist', size: 32 + rng() * 36, phase: rng() * 6 });
  }
  fx.push({ x: 1020, y: 595, kind: 'mist', size: 78, phase: 0.4 });
  fx.push({ x: 3860, y: 525, kind: 'mist', size: 64, phase: 1.8 });
  for (let i = 0; i < 24; i++) {
    fx.push({ x: 3440 + rng() * 880, y: 310 + rng() * 500, kind: 'spores', size: 12, phase: rng() * 6 });
  }

  return {
    buildings,
    roads,
    roundabouts,
    fields,
    parkingLots,
    piers,
    courts,
    fences,
    barricades,
    vehicles,
    trees,
    bridges,
    tunnels,
    blastScars,
    fx,
  };
}
