export type PlaceTier = 'region' | 'landmark' | 'water';
export type RegionGroup = 'nowogrod' | 'brzeziny' | 'starepole' | 'kamieniec' | 'zalesie' | 'zero' | 'fort';

export interface PlaceLabel {
  id: string;
  name: string;
  subtitle?: string;
  x: number;
  y: number;
  tier: PlaceTier;
  group: RegionGroup;
  /** Offset in CSS pixels at full-island overview so zero labels collide; eases smoothly to 0 on zoom-in */
  dx?: number;
  dy?: number;
  /** Vertical lift in 3D view so labels clear tall roofs */
  yOffset3d?: number;
}

/**
 * Exact 7 regions of Carpentall (4800x2800) + all 35 requested sub-locations (42 total labels).
 */
export const CARPENTALL_PLACES: PlaceLabel[] = [
  // ── 1. NEWHAVEN (Duże miasto) ────────────────────────────────────────────
  { id: 'nowogrod', name: '1. Newhaven', subtitle: 'Duże miasto', x: 960, y: 1410, tier: 'region', group: 'nowogrod', dy: -10, yOffset3d: 44 },
  { id: 'komisariat', name: 'Komisariat', x: 816, y: 1264, tier: 'landmark', group: 'nowogrod', dx: -44, dy: -26, yOffset3d: 28 },
  { id: 'szpital-miejski', name: 'Szpital miejski', x: 1200, y: 1264, tier: 'landmark', group: 'nowogrod', dx: 38, dy: -24, yOffset3d: 36 },
  { id: 'dworzec-kolejowy', name: 'Dworzec kolejowy', x: 716, y: 1352, tier: 'landmark', group: 'nowogrod', dx: -60, dy: -4, yOffset3d: 26 },
  { id: 'osiedle-mieszkaniowe', name: 'Osiedle mieszkaniowe', x: 645, y: 1555, tier: 'landmark', group: 'nowogrod', dx: -56, dy: 24, yOffset3d: 30 },
  { id: 'rynek', name: 'Rynek', x: 960, y: 1565, tier: 'landmark', group: 'nowogrod', dx: -10, dy: 28, yOffset3d: 26 },
  { id: 'galeria-handlowa', name: 'Galeria handlowa', x: 1235, y: 1580, tier: 'landmark', group: 'nowogrod', dx: 38, dy: 28, yOffset3d: 26 },

  // ── 2. RIVERTON (Małe miasteczko) ────────────────────────────────────────
  { id: 'brzeziny', name: '2. Riverton', subtitle: 'Małe miasteczko', x: 2540, y: 2050, tier: 'region', group: 'brzeziny', dy: -18, yOffset3d: 32 },
  { id: 'szkola', name: 'Szkoła', x: 2292, y: 2075, tier: 'landmark', group: 'brzeziny', dx: -48, dy: -16, yOffset3d: 22 },
  { id: 'centrum', name: 'Centrum', x: 2540, y: 2158, tier: 'landmark', group: 'brzeziny', dx: -4, dy: 0, yOffset3d: 24 },
  { id: 'sklep-spozywczy', name: 'Sklep spożywczy', x: 2705, y: 2138, tier: 'landmark', group: 'brzeziny', dx: 46, dy: -8, yOffset3d: 20 },
  { id: 'przychodnia', name: 'Przychodnia', x: 2300, y: 2268, tier: 'landmark', group: 'brzeziny', dx: -48, dy: 24, yOffset3d: 22 },
  { id: 'kosciol', name: 'Kościół', x: 2530, y: 2310, tier: 'landmark', group: 'brzeziny', dx: 0, dy: 30, yOffset3d: 44 },
  { id: 'stacja-benzynowa', name: 'Stacja benzynowa', x: 2790, y: 2264, tier: 'landmark', group: 'brzeziny', dx: 48, dy: 24, yOffset3d: 20 },

  // ── 3. STARE POLE (Wieś i okolice) ───────────────────────────────────────
  { id: 'stare-pole', name: '3. Stare Pole', subtitle: 'Wieś i okolice', x: 1020, y: 2045, tier: 'region', group: 'starepole', dy: -18, yOffset3d: 28 },
  { id: 'lesniczowka-sp', name: 'Leśniczówka', x: 482, y: 2258, tier: 'landmark', group: 'starepole', dx: -52, dy: 0, yOffset3d: 32 },
  { id: 'gospodarstwo', name: 'Gospodarstwo', x: 765, y: 2188, tier: 'landmark', group: 'starepole', dx: -24, dy: -10, yOffset3d: 24 },
  { id: 'stara-stodola', name: 'Stara stodoła', x: 1175, y: 2168, tier: 'landmark', group: 'starepole', dx: 12, dy: -12, yOffset3d: 24 },
  { id: 'opuszczone-domy', name: 'Opuszczone domy', x: 1425, y: 2268, tier: 'landmark', group: 'starepole', dx: 46, dy: 8, yOffset3d: 20 },
  { id: 'pola-uprawne', name: 'Pola uprawne', x: 960, y: 2445, tier: 'landmark', group: 'starepole', dx: 0, dy: 26, yOffset3d: 14 },

  // ── 4. STONE TOWN (Miasto przemysłowe) ───────────────────────────────────
  { id: 'kamieniec', name: '4. Stone Town', subtitle: 'Miasto przemysłowe', x: 2400, y: 1280, tier: 'region', group: 'kamieniec', dy: -14, yOffset3d: 40 },
  { id: 'stacja-kolejowa', name: 'Stacja kolejowa', x: 2150, y: 1352, tier: 'landmark', group: 'kamieniec', dx: -26, dy: -8, yOffset3d: 26 },
  { id: 'fabryka', name: 'Fabryka', x: 2010, y: 1560, tier: 'landmark', group: 'kamieniec', dx: -44, dy: 8, yOffset3d: 34 },
  { id: 'magazyny', name: 'Magazyny', x: 2340, y: 1575, tier: 'landmark', group: 'kamieniec', dx: 4, dy: 4, yOffset3d: 22 },
  { id: 'elektrownia', name: 'Elektrownia', x: 2680, y: 1575, tier: 'landmark', group: 'kamieniec', dx: 44, dy: 12, yOffset3d: 54 },
  { id: 'warsztat', name: 'Warsztat', x: 2095, y: 1735, tier: 'landmark', group: 'kamieniec', dx: -6, dy: 26, yOffset3d: 18 },

  // ── 5. WHISPERING WOOD (Miejscowość leśna) ───────────────────────────────
  { id: 'zalesie', name: '5. Whispering Wood', subtitle: 'Miejscowość leśna', x: 1050, y: 345, tier: 'region', group: 'zalesie', dx: 18, dy: -14, yOffset3d: 28 },
  { id: 'lesniczowka', name: 'Opuszczona leśniczówka', x: 730, y: 345, tier: 'landmark', group: 'zalesie', dx: -44, dy: -20, yOffset3d: 34 },
  { id: 'las', name: 'Las', x: 430, y: 580, tier: 'landmark', group: 'zalesie', dx: -16, yOffset3d: 18 },
  { id: 'jezioro', name: 'Jezioro', x: 1020, y: 600, tier: 'water', group: 'zalesie', yOffset3d: 10 },
  { id: 'kemping', name: 'Kemping', x: 720, y: 790, tier: 'landmark', group: 'zalesie', dx: -28, dy: 18, yOffset3d: 16 },
  { id: 'osrodek', name: 'Ośrodek wypoczynkowy', x: 1350, y: 855, tier: 'landmark', group: 'zalesie', dx: 24, dy: 24, yOffset3d: 20 },

  // ── 6. STREFA ZERO (Strefa skażona) ──────────────────────────────────────
  { id: 'strefa-zero', name: '6. Strefa Zero', subtitle: 'Strefa skażona', x: 3860, y: 465, tier: 'region', group: 'zero', dy: -8, yOffset3d: 44 },
  { id: 'podziemny-obiekt', name: 'Podziemny obiekt', x: 3850, y: 340, tier: 'landmark', group: 'zero', dx: -40, dy: -24, yOffset3d: 28 },
  { id: 'ruiny-lab', name: 'Ruiny kompleksu badawczego', x: 4135, y: 435, tier: 'landmark', group: 'zero', dx: 48, dy: -16, yOffset3d: 22 },
  { id: 'lab-crvtr', name: 'Laboratorium CR-VTR', x: 3845, y: 560, tier: 'landmark', group: 'zero', dx: 22, dy: 24, yOffset3d: 36 },
  { id: 'punkt-kwarantanny', name: 'Punkt kwarantanny', x: 3525, y: 675, tier: 'landmark', group: 'zero', dx: -46, dy: 26, yOffset3d: 18 },

  // ── 7. FORT WSCHODNI (Teren wojskowy) ────────────────────────────────────
  { id: 'fort-wschodni', name: '7. Fort Wschodni', subtitle: 'Teren wojskowy', x: 3920, y: 1585, tier: 'region', group: 'fort', dy: 2, yOffset3d: 34 },
  { id: 'hangar', name: 'Hangar', x: 3900, y: 1350, tier: 'landmark', group: 'fort', dy: -26, yOffset3d: 30 },
  { id: 'koszary', name: 'Koszary', x: 3545, y: 1580, tier: 'landmark', group: 'fort', dx: -40, dy: 6, yOffset3d: 20 },
  { id: 'bunkier', name: 'Bunkier', x: 4165, y: 1530, tier: 'landmark', group: 'fort', dx: 36, dy: -6, yOffset3d: 30 },
  { id: 'magazyn-wojskowy', name: 'Magazyn wojskowy', x: 4050, y: 1845, tier: 'landmark', group: 'fort', dy: 24, yOffset3d: 22 },
];
