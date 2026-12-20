import {
  createRng,
  getBiome,
  seaScore,
  valueNoise,
  WORLD_H,
  WORLD_W,
  type BarricadeDef,
  type BlastScarDef,
  type BridgeDef,
  type CourtDef,
  type FarmFieldDef,
  type FenceDef,
  type ParkingLotDef,
  type PierDef,
  type RoadDef,
  type RoundaboutDef,
  type TunnelDef,
} from './worldData';

function pixHash(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function rgb(r: number, g: number, b: number): [number, number, number] {
  return [r, g, b];
}

/**
 * Generates the 3200x1800 crisp Google-Earth-in-GTA-2-Pixel-Art satellite ground canvas of CARPENTALL (2065).
 * Features authentic natural biomes, irregular patchwork farmland with hedgerows, detailed lake/bay shorelines,
 * roundabouts, plazas, parade ground, sports courts, helipad, blast scars, cracked mossy roads,
 * rusted railway spurs, bridges, tunnel portal, quarantine fences & 7,000+ micro-debris pixels.
 */
export function paintGroundCanvas(
  roads: RoadDef[],
  roundabouts: RoundaboutDef[],
  fields: FarmFieldDef[],
  parkingLots: ParkingLotDef[],
  piers: PierDef[],
  courts: CourtDef[],
  fences: FenceDef[],
  barricades: BarricadeDef[],
  bridges: BridgeDef[],
  tunnels: TunnelDef[],
  blastScars: BlastScarDef[],
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const img = ctx.createImageData(WORLD_W, WORLD_H);
  const data = img.data;

  // Natural Google Earth satellite palette adapted for crisp GTA 2 pixel art (year 2065)
  const pOcean = rgb(20, 44, 58);
  const pOceanDeep = rgb(14, 33, 46);
  const pShallow = rgb(38, 86, 90);
  const pShallowFoam = rgb(88, 126, 118);
  const pBeach = rgb(156, 140, 102);
  const pRiver = rgb(30, 62, 68);
  const pLake = rgb(26, 56, 70);
  const pCraterPond = rgb(44, 72, 52);
  const pForest = rgb(42, 64, 36);
  const pForestDark = rgb(31, 48, 27);
  const pMeadow = rgb(72, 86, 48);
  const pMeadowDry = rgb(86, 94, 54);
  const pFarmland = rgb(94, 92, 54);
  const pUrban = rgb(72, 74, 66);
  const pUrbanMoss = rgb(58, 72, 42);
  const pIndustrial = rgb(66, 66, 60);
  const pBlight = rgb(68, 70, 48);
  const pBlightMud = rgb(54, 54, 40);
  const pMilitary = rgb(66, 72, 58);
  const pHill = rgb(64, 74, 46);
  const pRock = rgb(84, 84, 76);
  const pRockDark = rgb(56, 56, 50);

  for (let y = 0; y < WORLD_H; y += 2) {
    for (let x = 0; x < WORLD_W; x += 2) {
      const bio = getBiome(x, y);
      const h = pixHash(x >> 1, y >> 1);
      const n = valueNoise(x * 0.02, y * 0.02);
      const m = valueNoise(x * 0.045 + 7.2, y * 0.045 - 3.9);

      let c: [number, number, number];
      switch (bio) {
        case 'ocean':
          c = n > 0.56 ? pOcean : pOceanDeep;
          if (h > 0.986) c = rgb(44, 74, 86);
          break;
        case 'shallow': {
          const ss = seaScore(x, y);
          c = ss > -0.008 && h > 0.44 ? pShallowFoam : pShallow;
          break;
        }
        case 'beach':
          c = h > 0.36 ? pBeach : rgb(132, 118, 86);
          if (m > 0.72 && h > 0.5) c = rgb(92, 96, 60);
          break;
        case 'river':
          c = h > 0.72 ? rgb(42, 78, 82) : pRiver;
          if (m > 0.78) c = rgb(44, 70, 50);
          break;
        case 'lake':
          c = n > 0.52 ? rgb(32, 68, 82) : pLake;
          if (m > 0.8) c = rgb(42, 72, 62);
          break;
        case 'craterPond':
          c = n > 0.55 ? rgb(58, 92, 54) : pCraterPond;
          break;
        case 'forest':
          c = n > 0.48 ? (h > 0.25 ? pForest : rgb(52, 76, 40)) : pForestDark;
          break;
        case 'meadow':
          c = n > 0.5 ? pMeadow : pMeadowDry;
          if (m > 0.72) c = rgb(58, 76, 40);
          break;
        case 'farmland':
          c = n > 0.5 ? pFarmland : rgb(80, 82, 46);
          if (h > 0.88) c = rgb(110, 102, 60);
          break;
        case 'urban':
          c = m > 0.52 ? pUrbanMoss : n > 0.5 ? pUrban : rgb(82, 80, 70);
          if (h > 0.92) c = rgb(48, 60, 36);
          break;
        case 'industrial':
          c = m > 0.58 ? rgb(54, 62, 42) : h > 0.42 ? pIndustrial : rgb(58, 56, 52);
          break;
        case 'blight':
          c = n > 0.48 ? pBlight : pBlightMud;
          if (h > 0.935) c = rgb(88, 98, 46);
          break;
        case 'military':
          c = m > 0.6 ? rgb(54, 66, 42) : h > 0.4 ? pMilitary : rgb(58, 62, 50);
          break;
        case 'hill':
          c = n > 0.48 ? pHill : rgb(52, 62, 38);
          if (m > 0.75) c = rgb(82, 82, 72);
          break;
        case 'rock':
          c = n > 0.46 ? pRock : pRockDark;
          if (m > 0.7) c = rgb(66, 74, 52);
          break;
      }

      const j = Math.round((h - 0.5) * 14);
      const r = Math.max(0, Math.min(255, c[0] + j));
      const g = Math.max(0, Math.min(255, c[1] + j));
      const b = Math.max(0, Math.min(255, c[2] + j));

      for (let dy = 0; dy < 2; dy++) {
        const row = ((y + dy) * WORLD_W + x) * 4;
        data[row] = r;
        data[row + 1] = g;
        data[row + 2] = b;
        data[row + 3] = 255;
        data[row + 4] = r;
        data[row + 5] = g;
        data[row + 6] = b;
        data[row + 7] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  const rng = createRng(206577);

  // Step 2: Authentic Patchwork Farmland Fields with Furrows, Overgrowth & Hedgerows
  for (const f of fields) {
    ctx.fillStyle = f.colorA;
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = f.colorB;
    if (f.angle === 0) {
      for (let fy = f.y + 2; fy < f.y + f.h; fy += 6) ctx.fillRect(f.x + 2, fy, f.w - 4, 2);
    } else if (f.angle === 1) {
      for (let fx = f.x + 2; fx < f.x + f.w; fx += 6) ctx.fillRect(fx, f.y + 2, 2, f.h - 4);
    } else {
      for (let d = 4; d < f.w + f.h; d += 8) {
        ctx.fillRect(f.x + Math.min(d, f.w - 6), f.y + Math.max(0, d - f.w), 2, 6);
      }
    }
    // Natural wild fallow patches creeping over fields after 21 years
    for (let k = 0; k < 20; k++) {
      ctx.fillStyle = rng() > 0.5 ? '#354925' : '#4b5a2e';
      ctx.fillRect(
        f.x + Math.floor(rng() * (f.w - 10)),
        f.y + Math.floor(rng() * (f.h - 8)),
        5 + Math.floor(rng() * 12),
        3 + Math.floor(rng() * 7),
      );
    }
    // Hedgerow shrubs framing field edges (authentic satellite patchwork look!)
    if (f.hedgerow) {
      ctx.fillStyle = '#2c4120';
      for (let hx = f.x; hx < f.x + f.w; hx += 12) {
        if (rng() > 0.25) ctx.fillRect(hx, f.y - 2, 5, 4);
        if (rng() > 0.25) ctx.fillRect(hx, f.y + f.h - 2, 5, 4);
      }
      for (let hy = f.y; hy < f.y + f.h; hy += 12) {
        if (rng() > 0.25) ctx.fillRect(f.x - 2, hy, 4, 5);
        if (rng() > 0.25) ctx.fillRect(f.x + f.w - 2, hy, 4, 5);
      }
    }
  }

  // Step 3: Base Concrete Pads for Nowogród, Brzeziny, Kamieniec, Fort Wschodni & Strefa Zero
  ctx.fillStyle = '#494c44';
  ctx.fillRect(3422, 1195, 1020, 810); // 7. Fort Wschodni tarmac
  ctx.fillStyle = '#4e5047';
  ctx.fillRect(1892, 1495, 980, 290); // 4. Kamieniec industrial yard
  ctx.fillStyle = '#4c4e44';
  ctx.fillRect(3435, 295, 910, 540); // 6. Strefa Zero outer compound apron
  for (let gx = 3440; gx < 4335; gx += 30) {
    for (let gy = 300; gy < 825; gy += 30) {
      if (rng() < 0.58) {
        ctx.fillStyle = rng() > 0.5 ? '#3a4a2a' : '#4a5238';
        ctx.fillRect(gx + Math.floor(rng() * 14), gy + Math.floor(rng() * 14), 10 + Math.floor(rng() * 14), 8 + Math.floor(rng() * 12));
      }
    }
  }
  ctx.fillStyle = '#4b4c45';
  ctx.fillRect(760, 1222, 136, 98); // 1. Nowogród Komisariat yard
  ctx.fillRect(1135, 1515, 265, 240); // 1. Nowogród Galeria handlowa apron
  ctx.fillStyle = '#4d4f46';
  ctx.fillRect(2462, 2112, 165, 120); // 2. Brzeziny Centrum square base
  ctx.fillRect(2220, 2048, 145, 118); // 2. Brzeziny Szkoła ground

  // Step 4: Plazas, Parade Ground, Courts, Aprons, Pool, Firepit, Switchyard, Scrapyard, Platforms & Bunker Pads
  for (const ct of courts) {
    if (ct.kind === 'plaza') {
      ctx.fillStyle = '#626258';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.fillStyle = '#384e29';
      ctx.fillRect(ct.x + 12, ct.y + 12, ct.w - 24, ct.h - 24);
      ctx.fillStyle = '#737266';
      ctx.fillRect(ct.x + ct.w / 2 - 4, ct.y, 8, ct.h);
      ctx.fillRect(ct.x, ct.y + ct.h / 2 - 4, ct.w, 8);
      ctx.fillStyle = '#4e4c44';
      ctx.fillRect(ct.x + ct.w / 2 - 9, ct.y + ct.h / 2 - 9, 18, 18);
    } else if (ct.kind === 'parade') {
      ctx.fillStyle = '#4f544a';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.strokeStyle = '#898a7a';
      ctx.lineWidth = 2;
      ctx.strokeRect(ct.x + 4, ct.y + 4, ct.w - 8, ct.h - 8);
      ctx.fillStyle = '#898a7a';
      for (let x = ct.x + 24; x < ct.x + ct.w - 20; x += 26) {
        ctx.fillRect(x, ct.y + 18, 2, ct.h - 36);
      }
      ctx.fillStyle = '#3a3c35';
      ctx.fillRect(Math.round(ct.x + ct.w / 2 - 4), Math.round(ct.y + 8), 8, 8); // dead flagpole base
      for (let k = 0; k < 28; k++) {
        ctx.fillStyle = '#344c26';
        ctx.fillRect(ct.x + Math.floor(rng() * (ct.w - 8)), ct.y + Math.floor(rng() * (ct.h - 6)), 4 + Math.floor(rng() * 8), 3);
      }
    } else if (ct.kind === 'apron') {
      ctx.fillStyle = '#565950';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.strokeStyle = '#3c3e37';
      ctx.lineWidth = 1;
      for (let ax = ct.x + 24; ax < ct.x + ct.w; ax += 24) {
        ctx.beginPath();
        ctx.moveTo(ax, ct.y);
        ctx.lineTo(ax, ct.y + ct.h);
        ctx.stroke();
      }
      for (let ay = ct.y + 24; ay < ct.y + ct.h; ay += 24) {
        ctx.beginPath();
        ctx.moveTo(ct.x, ay);
        ctx.lineTo(ct.x + ct.w, ay);
        ctx.stroke();
      }
      for (let k = 0; k < 22; k++) {
        ctx.fillStyle = k % 2 === 0 ? '#3a4c2b' : 'rgba(28,30,26,0.4)';
        ctx.fillRect(ct.x + Math.floor(rng() * (ct.w - 10)), ct.y + Math.floor(rng() * (ct.h - 8)), 6 + Math.floor(rng() * 10), 4);
      }
    } else if (ct.kind === 'switchyard') {
      ctx.fillStyle = '#4d4d44';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.fillStyle = '#626256';
      ctx.fillRect(ct.x + 8, ct.y + 68, ct.w - 16, 48); // gravel transformer bed
      ctx.strokeStyle = '#2d312c';
      ctx.lineWidth = 1;
      for (let sx = ct.x + 18; sx < ct.x + ct.w - 12; sx += 28) {
        ctx.beginPath();
        ctx.moveTo(sx, ct.y + 68);
        ctx.lineTo(sx, ct.y + 116);
        ctx.stroke();
      }
      for (let k = 0; k < 26; k++) {
        ctx.fillStyle = '#384c28';
        ctx.fillRect(ct.x + Math.floor(rng() * (ct.w - 8)), ct.y + Math.floor(rng() * (ct.h - 6)), 4 + Math.floor(rng() * 6), 3);
      }
    } else if (ct.kind === 'scrapyard') {
      ctx.fillStyle = '#4c463c';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      // Dark grease/oil stains & scattered rusted metal scrap pixels
      for (let k = 0; k < 18; k++) {
        ctx.fillStyle = k % 3 === 0 ? '#24221e' : k % 3 === 1 ? '#614231' : '#3a4a2a';
        ctx.fillRect(ct.x + 4 + Math.floor(rng() * (ct.w - 12)), ct.y + 4 + Math.floor(rng() * (ct.h - 10)), 4 + Math.floor(rng() * 8), 3 + Math.floor(rng() * 4));
      }
    } else if (ct.kind === 'platform') {
      ctx.fillStyle = '#707166';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      // Faded unpowered safety stripe along track edge
      ctx.fillStyle = 'rgba(168, 152, 74, 0.55)';
      ctx.fillRect(ct.x + 2, ct.y + ct.h - 3, ct.w - 4, 2);
      ctx.fillStyle = '#3a4c2a';
      for (let k = 0; k < 10; k++) {
        ctx.fillRect(ct.x + Math.floor(rng() * (ct.w - 6)), ct.y + 1, 5, 2);
      }
    } else if (ct.kind === 'bunkerPad') {
      ctx.fillStyle = '#5a5c53';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.strokeStyle = '#353730';
      ctx.lineWidth = 2;
      ctx.strokeRect(ct.x + 2, ct.y + 2, ct.w - 4, ct.h - 4);
      // Faded black/yellow caution chevron strip across blast approach
      ctx.fillStyle = 'rgba(148, 134, 62, 0.45)';
      for (let hx = ct.x + 6; hx < ct.x + ct.w - 8; hx += 12) {
        ctx.fillRect(hx, ct.y + ct.h - 5, 6, 3);
      }
    } else if (ct.kind === 'pool') {
      // Cracked abandoned resort pool filled with murky green rainwater!
      ctx.fillStyle = '#7d7a6e';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.fillStyle = '#2d574f';
      ctx.fillRect(ct.x + 4, ct.y + 4, ct.w - 8, ct.h - 8);
      ctx.fillStyle = '#3a6e5b';
      ctx.fillRect(ct.x + 7, ct.y + 7, ct.w - 14, Math.max(2, ct.h - 16));
      ctx.fillStyle = '#3a5228';
      ctx.fillRect(ct.x + 6, ct.y + 5, 9, 4); // algae scum patch
    } else if (ct.kind === 'firepit') {
      // Gravel circular camping clearing + cold stone ring (zero fire!)
      ctx.fillStyle = '#635c4b';
      ctx.beginPath();
      ctx.ellipse(ct.x + ct.w / 2, ct.y + ct.h / 2, ct.w / 2, ct.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#36342f';
      ctx.beginPath();
      ctx.arc(ct.x + ct.w / 2, ct.y + ct.h / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a5a52';
      ctx.fillRect(ct.x + ct.w / 2 - 2, ct.y + ct.h / 2 - 2, 4, 4); // cold ash
      // Fallen log benches
      ctx.fillStyle = '#4e3c28';
      ctx.fillRect(ct.x + ct.w / 2 - 12, ct.y + ct.h / 2 - 8, 8, 2);
      ctx.fillRect(ct.x + ct.w / 2 + 5, ct.y + ct.h / 2 + 6, 8, 2);
    } else if (ct.kind === 'garden') {
      ctx.fillStyle = '#4a3d2d';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.fillStyle = '#3d572c';
      for (let gy = ct.y + 3; gy < ct.y + ct.h - 3; gy += 5) {
        ctx.fillRect(ct.x + 3, gy, ct.w - 6, 2);
      }
    } else if (ct.kind === 'soccer') {
      ctx.fillStyle = '#3e5c2e';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.strokeStyle = 'rgba(182,188,166,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(ct.x + 3, ct.y + 3, ct.w - 6, ct.h - 6);
      ctx.beginPath();
      ctx.moveTo(ct.x + ct.w / 2, ct.y + 3);
      ctx.lineTo(ct.x + ct.w / 2, ct.y + ct.h - 3);
      ctx.stroke();
    } else if (ct.kind === 'tennis') {
      ctx.fillStyle = '#4b5a46';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.strokeStyle = 'rgba(182,188,168,0.42)';
      ctx.strokeRect(ct.x + 2, ct.y + 2, ct.w - 4, ct.h - 4);
      ctx.beginPath();
      ctx.moveTo(ct.x + ct.w / 2, ct.y + 2);
      ctx.lineTo(ct.x + ct.w / 2, ct.y + ct.h - 2);
      ctx.stroke();
    } else if (ct.kind === 'helipad') {
      ctx.fillStyle = '#494c46';
      ctx.fillRect(ct.x, ct.y, ct.w, ct.h);
      ctx.strokeStyle = '#8b8a76';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ct.x + ct.w / 2, ct.y + ct.h / 2, ct.w * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#8b8a76';
      ctx.fillRect(ct.x + ct.w / 2 - 6, ct.y + ct.h / 2 - 8, 3, 16);
      ctx.fillRect(ct.x + ct.w / 2 + 3, ct.y + ct.h / 2 - 8, 3, 16);
      ctx.fillRect(ct.x + ct.w / 2 - 6, ct.y + ct.h / 2 - 1, 12, 3);
    }
  }

  // Blast / containment breach scars inside Strefa Zero
  for (const bs of blastScars) {
    ctx.fillStyle = 'rgba(26, 26, 22, 0.72)';
    ctx.beginPath();
    ctx.ellipse(bs.x, bs.y, bs.rx, bs.ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(62, 54, 42, 0.55)';
    ctx.beginPath();
    ctx.ellipse(bs.x, bs.y, bs.rx * 0.6, bs.ry * 0.6, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Step 5: Abandoned Parking Lots with Faded Stall Lines & Weeds
  for (const pl of parkingLots) {
    ctx.fillStyle = '#383a36';
    ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
    ctx.strokeStyle = '#737265';
    ctx.lineWidth = 2;
    ctx.strokeRect(pl.x + 1, pl.y + 1, pl.w - 2, pl.h - 2);
    ctx.fillStyle = '#706e60';
    for (let sx = pl.x + 11; sx < pl.x + pl.w - 8; sx += 11) {
      ctx.fillRect(sx, pl.y + 4, 2, 13);
      ctx.fillRect(sx, pl.y + pl.h - 17, 2, 13);
    }
    for (let k = 0; k < 18; k++) {
      ctx.fillStyle = rng() > 0.4 ? '#354f26' : '#4a6230';
      ctx.fillRect(pl.x + Math.floor(rng() * (pl.w - 6)), pl.y + Math.floor(rng() * (pl.h - 6)), 3 + Math.floor(rng() * 8), 3 + Math.floor(rng() * 6));
    }
  }

  // Step 6: Harbor Quay & Wooden Zalesie Lakeside Piers
  for (const p of piers) {
    ctx.fillStyle = 'rgba(12, 22, 24, 0.45)';
    ctx.fillRect(p.x - 2, p.y + 3, p.w + 4, p.h + 2);
    ctx.fillStyle = p.w > p.h ? '#5e6056' : '#634f38';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#3b4e29';
    ctx.fillRect(p.x, p.y, p.w, 2);
    if (p.w <= p.h) {
      for (let py = p.y + 6; py < p.y + p.h - 4; py += 6) {
        ctx.fillStyle = '#3a2e20';
        ctx.fillRect(p.x + 1, py, p.w - 2, 1);
      }
    }
  }

  // Step 7: Complete Road, Highway, Runway & Railway Network
  const drawPolyline = (pts: [number, number][], width: number, color: string, dash?: number[]) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    ctx.restore();
  };

  for (const r of roads) {
    if (r.style === 'highway' || r.style === 'urban' || r.style === 'industrial' || r.style === 'military') {
      drawPolyline(r.points, r.width + 7, '#3a4f2b');
      drawPolyline(r.points, r.width + 4, '#6d6c60');
      drawPolyline(r.points, r.width + 1, '#262922');
    } else if (r.style === 'rail') {
      drawPolyline(r.points, r.width + 8, '#384a28');
      drawPolyline(r.points, r.width + 4, '#4e473a');
    }
  }

  for (const r of roads) {
    if (r.style === 'highway') {
      drawPolyline(r.points, r.width, '#353834');
      drawPolyline(r.points, 2, '#82713b', [12, 15]);
    } else if (r.style === 'urban' || r.style === 'industrial') {
      drawPolyline(r.points, r.width, '#3c3e3a');
      drawPolyline(r.points, 2, '#706e60', [7, 12]);
    } else if (r.style === 'military') {
      drawPolyline(r.points, r.width, '#3f423a');
      drawPolyline(r.points, 2, '#7c7b6a', [10, 12]);
    } else if (r.style === 'local') {
      drawPolyline(r.points, r.width, '#4e4b40');
    } else if (r.style === 'forest') {
      drawPolyline(r.points, r.width, '#5e4f38');
      drawPolyline(r.points, Math.max(2, r.width - 5), '#6e5e44');
    } else if (r.style === 'runway') {
      drawPolyline(r.points, r.width + 4, '#5a5c54');
      drawPolyline(r.points, r.width, '#2e312d');
      drawPolyline(r.points, 2, '#919082', [18, 16]);
      const [x0, y0] = r.points[0];
      const [x1, y1] = r.points[r.points.length - 1];
      ctx.fillStyle = '#919082';
      for (let t = -11; t <= 11; t += 5) {
        ctx.fillRect(x0 + 5, y0 + t - 1, 10, 2);
        ctx.fillRect(x1 - 15, y1 + t - 1, 10, 2);
      }
    } else if (r.style === 'rail') {
      drawPolyline(r.points, r.width, '#3e3125', [3, 6]);
      drawPolyline(r.points, 5, '#344c26', [5, 7]);
      const offPts = (d: number): [number, number][] => r.points.map(([x, y]) => [x, y + d]);
      drawPolyline(offPts(-3), 2, '#5c3e2e');
      drawPolyline(offPts(3), 2, '#5c3e2e');
    }
  }

  // Roundabouts (`ronda`)
  for (const rb of roundabouts) {
    ctx.fillStyle = '#3a4f2b';
    ctx.beginPath();
    ctx.arc(rb.x, rb.y, rb.outerR + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d6c60';
    ctx.beginPath();
    ctx.arc(rb.x, rb.y, rb.outerR + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#363935';
    ctx.beginPath();
    ctx.arc(rb.x, rb.y, rb.outerR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c7a69';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(rb.x, rb.y, (rb.outerR + rb.innerR) / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#384e28';
    ctx.beginPath();
    ctx.arc(rb.x, rb.y, rb.innerR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cracked moss & grass encroaching across asphalt roads (2065 decay!)
  for (const r of roads) {
    if (r.style === 'rail') continue;
    for (let i = 0; i < r.points.length - 1; i++) {
      const [x0, y0] = r.points[i];
      const [x1, y1] = r.points[i + 1];
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(2, Math.floor(dist / 9));
      for (let s = 0; s <= steps; s++) {
        if (rng() > 0.65) continue;
        const t = s / steps;
        const px = x0 + (x1 - x0) * t + (rng() - 0.5) * r.width * 0.92;
        const py = y0 + (y1 - y0) * t + (rng() - 0.5) * r.width * 0.65;
        ctx.fillStyle = rng() > 0.5 ? '#354d26' : '#435b2e';
        ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 3 + Math.floor(rng() * 5), 2 + Math.floor(rng() * 4));
      }
    }
  }

  // Step 8: Bridges & Strefa Zero Underground Facility Portal
  for (const b of bridges) {
    ctx.fillStyle = 'rgba(14, 24, 24, 0.5)';
    ctx.fillRect(b.x + 4, b.y + 4, b.w, b.h);
    ctx.fillStyle = b.rail ? '#52493d' : '#6c6d62';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = b.rail ? '#3f3428' : '#353833';
    ctx.fillRect(b.x + 4, b.y + 2, b.w - 8, b.h - 4);
    ctx.fillStyle = '#364e27';
    ctx.fillRect(b.x, b.y + 2, 3, b.h - 4);
    ctx.fillRect(b.x + b.w - 3, b.y + 2, 3, b.h - 4);
    if (b.broken) {
      ctx.fillStyle = '#1f3e42';
      ctx.fillRect(b.x - 1, b.y + b.h * 0.32, b.w + 2, b.h * 0.36);
      ctx.fillStyle = '#504136';
      ctx.fillRect(b.x + 3, b.y + b.h * 0.34, b.w - 6, 6);
      ctx.fillRect(b.x + 2, b.y + b.h * 0.56, b.w - 4, 5);
    }
  }
  for (const t of tunnels) {
    ctx.fillStyle = '#383833';
    ctx.fillRect(t.x - 6, t.y - 6, t.w + 12, t.h + 4);
    ctx.fillStyle = '#5c5c53';
    ctx.fillRect(t.x, t.y, t.w, 8);
    ctx.fillStyle = '#101210';
    ctx.fillRect(t.x + 6, t.y + 8, t.w - 12, t.h - 8);
  }

  // Step 9: Barricades & Fences (including Strefa Zero double perimeter!)
  for (const bar of barricades) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(bar.x + 2, bar.y + 2, bar.w, bar.h);
    ctx.fillStyle = '#6f6d63';
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    ctx.fillStyle = '#613c2e';
    ctx.fillRect(bar.x + 1, bar.y + 1, Math.max(2, bar.w - 4), 2);
  }
  for (const f of fences) {
    if (f.style === 'double') {
      ctx.strokeStyle = '#4e5248';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4]);
      ctx.strokeRect(f.x, f.y, f.w, f.h);
      ctx.strokeRect(f.x + 6, f.y + 6, f.w - 12, f.h - 12);
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = f.style === 'barbed' ? '#3d443c' : f.style === 'concrete' ? '#6d6e64' : '#523f2c';
      ctx.lineWidth = f.style === 'concrete' ? 4 : 2;
      ctx.setLineDash(f.style === 'barbed' ? [6, 4] : f.style === 'wood' ? [14, 4] : [30, 2]);
      ctx.strokeRect(f.x, f.y, f.w, f.h);
      ctx.setLineDash([]);
    }
  }

  // Step 10: 12,000+ Crisp Satellite Micro-Debris Pixels across enlarged Carpentall
  for (let i = 0; i < 12000; i++) {
    const x = Math.floor(rng() * WORLD_W);
    const y = Math.floor(rng() * WORLD_H);
    const bio = getBiome(x, y);
    if (bio === 'ocean' || bio === 'shallow' || bio === 'river' || bio === 'lake' || bio === 'craterPond') continue;
    if (bio === 'urban' || bio === 'industrial') {
      ctx.fillStyle = rng() < 0.45 ? '#324924' : rng() < 0.78 ? '#4f4c43' : '#262520';
      ctx.fillRect(x, y, 2 + Math.floor(rng() * 4), 2 + Math.floor(rng() * 3));
    } else if (bio === 'blight') {
      ctx.fillStyle = rng() > 0.5 ? '#525736' : '#353429';
      ctx.fillRect(x, y, 3 + Math.floor(rng() * 4), 2 + Math.floor(rng() * 3));
    } else {
      ctx.fillStyle = rng() > 0.5 ? '#2e4221' : '#5a574b';
      ctx.fillRect(x, y, 2 + Math.floor(rng() * 2), 2);
    }
  }

  return canvas;
}
