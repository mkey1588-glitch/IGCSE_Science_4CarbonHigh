// Deterministic continuous heightfield for Veridian Bay Island
// Ensures terrain mesh, buildings, trees, hotspots, and 60fps player physics share exact elevation

const DISTRICT_PLATEAUS: { x: number; z: number; h: number; rInner: number; rOuter: number }[] = [
  { x: -22, z: 24, h: 1.4, rInner: 8.5, rOuter: 15 },  // Harbour & Desalination Quay
  { x: -10, z: 4, h: 2.3, rInner: 7.5, rOuter: 14 },   // Sourdough & Street Kitchen Plaza
  { x: 16, z: 12, h: 2.6, rInner: 8.0, rOuter: 14 },   // St. Jude Coastal Clinic
  { x: -18, z: -18, h: 3.4, rInner: 8.5, rOuter: 15 }, // Eden Terraces Greenhouse
  { x: 22, z: -14, h: 3.0, rInner: 8.5, rOuter: 15 },  // Helios Tidal & Solar Microgrid
  { x: 2, z: -28, h: 6.6, rInner: 7.5, rOuter: 16 },   // Apex Transit & Observatory Ridge
  { x: 0, z: 14, h: 2.0, rInner: 6.0, rOuter: 12 },    // Arrival Pier / Central Promenade
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getIslandHeight(x: number, z: number): number {
  // Radial island falloff into Veridian Bay ocean
  const radialDist = Math.sqrt((x * 0.88) ** 2 + (z * 0.85) ** 2);
  const coastFalloff = 1.0 - smoothstep(28, 46, radialDist);

  // Rolling hills + northern Observatory ridge
  const baseWaves =
    Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.3 +
    Math.sin(x * 0.17 + 1.2) * Math.sin(z * 0.15) * 0.45;

  // Rise toward northern ridge (negative z)
  const ridgeBoost = smoothstep(10, -34, z) * 4.4 * Math.exp(-(x * x) / 650);

  let h = -2.4 + coastFalloff * (4.3 + baseWaves + ridgeBoost);

  // Blend smoothly into flat architectural district terraces
  for (const p of DISTRICT_PLATEAUS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.rOuter) {
      const blend = 1.0 - smoothstep(p.rInner, p.rOuter, d);
      h = h * (1 - blend) + p.h * blend;
    }
  }

  return h;
}

export function getTerrainColor(h: number, z: number): [number, number, number] {
  if (h < 0.15) {
    // Underwater / wet sandbar
    return [0.76, 0.70, 0.52];
  }
  if (h < 1.15) {
    // Golden coastal beach sand
    return [0.88, 0.81, 0.62];
  }
  if (h > 5.4 && z < -16) {
    // Slate granite Observatory ridge
    return [0.42, 0.47, 0.54];
  }
  if (h > 3.6) {
    // Highland meadow moss
    return [0.22, 0.52, 0.34];
  }
  // Lush coastal emerald turf
  return [0.18, 0.58, 0.36];
}
