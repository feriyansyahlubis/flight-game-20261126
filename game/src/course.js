// The mission course: target rings, the runway, and the towns the route flies past.
// Meridian Ridge Run — original code, written for this entry.

import { mulberry32 } from './rng.js';
import { terrainHeight } from './terrain.js';
import { courseX, courseHeading, RUNWAY_Z, RUNWAY_ALT, runwayCenterX } from './path.js';

export const RING_COUNT = 8;
export const RING_RADIUS = 72; // generous: a near miss still counts as flown

// Eight glowing rings along the valley. Each one hangs above the terrain
// on alternating sides of the centreline, so the pilot keeps banking.
export function buildRings(seed) {
  const rings = [];
  for (let i = 0; i < RING_COUNT; i++) {
    const z = 1300 + i * 1400;
    const side = i % 2 === 0 ? -1 : 1;
    const offset = side * (120 + (i % 3) * 60);
    const x = courseX(z) + offset;
    const y = terrainHeight(x, z, seed) + 150 + (i % 3) * 45;
    rings.push({ index: i, x, y, z, r: RING_RADIUS, passed: false, perfect: false });
  }
  return rings;
}

export function runwayRect() {
  return {
    cx: runwayCenterX(),
    cz: RUNWAY_Z,
    alt: RUNWAY_ALT,
    length: 760,
    width: 46,
    heading: courseHeading(RUNWAY_Z),
  };
}

// Two settlements: a small harbour village near the start (west, by the sea)
// and a town beside the runway, so the terrain reads as inhabited land.
export function buildTown(seed) {
  const rng = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const buildings = [];
  const addBlock = (cx, cz, cols, rows, spacing) => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rng() < 0.18) continue; // gaps: streets and gardens
        const x = cx + (c - (cols - 1) / 2) * spacing + (rng() - 0.5) * 18;
        const z = cz + (r - (rows - 1) / 2) * spacing + (rng() - 0.5) * 18;
        const w = 24 + rng() * 22;
        const d = 24 + rng() * 22;
        const h = 16 + rng() * rng() * 58;
        buildings.push({ x, z, w, d, h, y: terrainHeight(x, z, seed) });
      }
    }
  };
  addBlock(courseX(700) - 430, 700, 5, 4, 78); // harbour village
  addBlock(runwayCenterX() + 430, RUNWAY_Z - 320, 8, 6, 82); // Meridian town
  return buildings;
}

// Scattered clouds along the route, for depth in the sky.
export function buildClouds(seed) {
  const rng = mulberry32((seed ^ 0x51ed) >>> 0);
  const clouds = [];
  for (let i = 0; i < 42; i++) {
    const z = rng() * 12500 - 400;
    const x = courseX(Math.max(0, z)) + (rng() - 0.5) * 3600;
    const y = 420 + rng() * 320;
    const s = 60 + rng() * 130;
    clouds.push({ x, y, z, s, puffs: 3 + Math.floor(rng() * 3) });
  }
  return clouds;
}
