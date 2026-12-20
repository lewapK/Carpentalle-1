import * as THREE from 'three';
import { createRng } from './worldData';

export interface PixelTextureSet {
  ground: THREE.CanvasTexture;
  facadeConcrete: THREE.CanvasTexture;
  facadeBrick: THREE.CanvasTexture;
  facadeIndustrial: THREE.CanvasTexture;
  facadeRuin: THREE.CanvasTexture;
  roofMoss: THREE.CanvasTexture;
  roofHospital: THREE.CanvasTexture;
  vines: THREE.CanvasTexture;
  dispose: () => void;
}

function makePixelTex(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeat = false,
  pixelated = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp NearestFilter pixel-art facade & roof textures calibrated on a
 * BRIGHT neutral base (~#e6e6e0) so Three.js instance/material color multiplication
 * reproduces the EXACT 2D GTA 2 satellite map palette instead of darkening walls into mud!
 * - ZERO lit windows (every pane is dark hollow broken glass or boarded with wood planks)
 * - Authentic vertical creeping ivy, hanging vines, moss mats, rust streaks & concrete cracks
 */
export function buildPixel3DTextures(
  groundCanvas: HTMLCanvasElement,
  maxAniso: number,
): PixelTextureSet {
  const rng = createRng(441122);

  // 1. Concrete Skyscraper / Office / Admin / Hospital facade (bright neutral base for accurate tinting!)
  const cConc = document.createElement('canvas');
  cConc.width = 64;
  cConc.height = 64;
  const g1 = cConc.getContext('2d')!;
  g1.fillStyle = '#e8e8e2';
  g1.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 2) {
    for (let x = 0; x < 64; x += 2) {
      if (rng() < 0.28) {
        g1.fillStyle = rng() > 0.5 ? '#d0d0c6' : '#f4f4ee';
        g1.fillRect(x, y, 2, 2);
      }
    }
  }
  // Slab floor lines
  for (let y = 0; y < 64; y += 16) {
    g1.fillStyle = '#b4b4aa';
    g1.fillRect(0, y, 64, 2);
  }
  // Dark unpowered / broken / boarded windows
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const wx = 4 + col * 10;
      const wy = 4 + row * 16;
      const roll = rng();
      if (roll < 0.16) {
        g1.fillStyle = '#826444'; // boarded wooden plank
      } else if (roll < 0.28) {
        g1.fillStyle = '#384640'; // cracked dusty pane
      } else {
        g1.fillStyle = '#1e2421'; // dead hollow unpowered window
      }
      g1.fillRect(wx, wy, 6, 9);
      g1.fillStyle = '#9e9e92';
      g1.fillRect(wx, wy + 9, 6, 1);
    }
  }
  // Creeping moss/ivy tendrils from roof & damp base
  for (let vx = 2; vx < 62; vx += 6) {
    if (rng() < 0.65) {
      const len = 10 + Math.floor(rng() * 32);
      for (let vy = 0; vy < len; vy += 2) {
        g1.fillStyle = rng() > 0.45 ? '#6d9454' : '#80a862';
        g1.fillRect(vx + Math.floor((rng() - 0.5) * 3), vy, 3, 3);
      }
    }
    if (rng() < 0.65) {
      const h = 6 + Math.floor(rng() * 14);
      g1.fillStyle = '#5e8247';
      g1.fillRect(vx, 64 - h, 4, h);
    }
  }

  // 2. Weathered Brick Apartment / Shop / School facade (bright neutral base!)
  const cBrick = document.createElement('canvas');
  cBrick.width = 64;
  cBrick.height = 64;
  const g2 = cBrick.getContext('2d')!;
  g2.fillStyle = '#eceae4';
  g2.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 4) {
    g2.fillStyle = '#c8c2b8';
    g2.fillRect(0, y, 64, 1);
    const off = (y / 4) % 2 === 0 ? 0 : 4;
    for (let x = off; x < 64; x += 8) {
      g2.fillRect(x, y, 1, 4);
    }
  }
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const wx = 5 + col * 12;
      const wy = 4 + row * 16;
      g2.fillStyle = rng() < 0.18 ? '#866644' : '#1e2220';
      g2.fillRect(wx, wy, 7, 9);
      g2.fillStyle = '#f2efe6';
      g2.fillRect(wx - 1, wy + 9, 9, 1);
    }
  }
  for (let vx = 0; vx < 64; vx += 6) {
    if (rng() < 0.58) {
      const len = 10 + Math.floor(rng() * 28);
      for (let vy = 0; vy < len; vy += 2) {
        g2.fillStyle = rng() > 0.5 ? '#6c9152' : '#7ca45e';
        g2.fillRect(vx + Math.floor((rng() - 0.5) * 2), vy, 3, 2);
      }
    }
  }
  g2.fillStyle = '#5c7e44';
  g2.fillRect(0, 58, 64, 6);

  // 3. Corrugated Rusted Industrial / Hangar / Warehouse metal wall (bright neutral base!)
  const cInd = document.createElement('canvas');
  cInd.width = 64;
  cInd.height = 64;
  const g3 = cInd.getContext('2d')!;
  g3.fillStyle = '#e6e6de';
  g3.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 4) {
    g3.fillStyle = '#c4c4ba';
    g3.fillRect(x, 0, 2, 64);
    if (rng() < 0.36) {
      g3.fillStyle = '#a87654'; // rust streak
      g3.fillRect(x, Math.floor(rng() * 28), 2, 16 + Math.floor(rng() * 24));
    }
  }
  for (let x = 0; x < 64; x += 6) {
    const h = 8 + Math.floor(rng() * 14);
    g3.fillStyle = rng() > 0.4 ? '#6d9454' : '#7ea660';
    g3.fillRect(x, 64 - h, 5, h);
  }

  // 4. Ruined Cracked Concrete wall (bright neutral base + dark rubble gaps + moss)
  const cRuin = document.createElement('canvas');
  cRuin.width = 64;
  cRuin.height = 64;
  const g4 = cRuin.getContext('2d')!;
  g4.fillStyle = '#dcdad0';
  g4.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 140; i++) {
    g4.fillStyle = rng() < 0.42 ? '#789c5a' : rng() < 0.72 ? '#8c8a7e' : '#f0eee4';
    g4.fillRect(Math.floor(rng() * 62), Math.floor(rng() * 62), 2 + Math.floor(rng() * 5), 2 + Math.floor(rng() * 4));
  }
  g4.fillStyle = '#20221c';
  g4.fillRect(10, 12, 16, 18);
  g4.fillRect(38, 28, 14, 16);

  // 5. Overgrown Rooftop pixel texture (bright neutral base so roofColor stays exact!)
  const cRoof = document.createElement('canvas');
  cRoof.width = 64;
  cRoof.height = 64;
  const g5 = cRoof.getContext('2d')!;
  g5.fillStyle = '#ebebdf';
  g5.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 110; i++) {
    g5.fillStyle = rng() < 0.46 ? '#b8c8a0' : rng() < 0.75 ? '#d0d2c6' : '#f4f4ea';
    g5.fillRect(Math.floor(rng() * 60), Math.floor(rng() * 60), 3 + Math.floor(rng() * 8), 3 + Math.floor(rng() * 7));
  }
  g5.strokeStyle = '#92948a';
  g5.lineWidth = 1;
  g5.beginPath();
  g5.moveTo(8, 12);
  g5.lineTo(28, 24);
  g5.lineTo(42, 18);
  g5.stroke();

  // 6. Hospital Roof (matching exact 2D map faded red cross + moss encroachment)
  const cHosp = document.createElement('canvas');
  cHosp.width = 64;
  cHosp.height = 64;
  const g6 = cHosp.getContext('2d')!;
  g6.fillStyle = '#67695e';
  g6.fillRect(0, 0, 64, 64);
  g6.fillStyle = '#8b8a7e';
  g6.fillRect(1, 1, 62, 62);
  g6.fillStyle = '#67695e';
  g6.fillRect(3, 3, 58, 58);
  g6.fillStyle = '#7c7b70';
  g6.fillRect(14, 14, 36, 36);
  g6.fillStyle = '#6e342f'; // exact muted dead red cross from 2D map
  g6.fillRect(27, 20, 10, 24);
  g6.fillRect(20, 27, 24, 10);
  for (let i = 0; i < 42; i++) {
    g6.fillStyle = rng() > 0.5 ? '#354d26' : '#435b2e';
    g6.fillRect(Math.floor(rng() * 60), Math.floor(rng() * 60), 3 + Math.floor(rng() * 6), 3 + Math.floor(rng() * 5));
  }

  // 7. Alpha-cutout Hanging Ivy Vine Tendrils
  const cVines = document.createElement('canvas');
  cVines.width = 48;
  cVines.height = 64;
  const g8 = cVines.getContext('2d')!;
  g8.clearRect(0, 0, 48, 64);
  for (let strand = 0; strand < 12; strand++) {
    let sx = 2 + strand * 4;
    const len = 18 + Math.floor(rng() * 44);
    for (let y = 0; y < len; y += 2) {
      if (rng() < 0.14) continue;
      sx = Math.max(1, Math.min(44, sx + Math.floor((rng() - 0.5) * 3)));
      const w = rng() < 0.35 ? 4 : 3;
      g8.fillStyle = rng() < 0.3 ? '#4c6b31' : rng() < 0.72 ? '#344f25' : '#243a1a';
      g8.fillRect(sx, y, w, 3);
      if (y < 14 && rng() < 0.65) {
        g8.fillStyle = '#2d4620';
        g8.fillRect(Math.max(0, sx - 2), y, w + 3, 2);
      }
    }
  }

  const ground = makePixelTex(groundCanvas, maxAniso, false, true);
  // Ensure razor-sharp satellite ground texture across the full island
  ground.minFilter = THREE.LinearFilter;
  ground.magFilter = THREE.NearestFilter;
  ground.generateMipmaps = false;

  const facadeConcrete = makePixelTex(cConc, maxAniso, true, true);
  const facadeBrick = makePixelTex(cBrick, maxAniso, true, true);
  const facadeIndustrial = makePixelTex(cInd, maxAniso, true, true);
  const facadeRuin = makePixelTex(cRuin, maxAniso, true, true);
  const roofMoss = makePixelTex(cRoof, maxAniso, true, true);
  const roofHospital = makePixelTex(cHosp, maxAniso, false, true);
  const vines = makePixelTex(cVines, maxAniso, false, true);

  return {
    ground,
    facadeConcrete,
    facadeBrick,
    facadeIndustrial,
    facadeRuin,
    roofMoss,
    roofHospital,
    vines,
    dispose() {
      ground.dispose();
      facadeConcrete.dispose();
      facadeBrick.dispose();
      facadeIndustrial.dispose();
      facadeRuin.dispose();
      roofMoss.dispose();
      roofHospital.dispose();
      vines.dispose();
    },
  };
}
