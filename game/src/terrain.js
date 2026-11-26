// Procedural terrain: rolling hills, a mountain ridge, a western sea coast,
// and a flattened valley floor along the course and around the runway.
// Meridian Ridge Run — original code, written for this entry.

import { fbm2 } from './rng.js';
import { clamp, lerp, smoothstep } from './util.js';
import { courseX, RUNWAY_Z, RUNWAY_ALT, runwayCenterX } from './path.js';

export const SEA_LEVEL = 0;

// Terrain height in metres at world (x, z). Deterministic per seed.
export function terrainHeight(x, z, seed) {
  const d = x - courseX(z);
  const valley = smoothstep(220, 1100, Math.abs(d)); // 0 on the course, 1 far away
  const hills = fbm2(x * 0.0016, z * 0.0016, seed, 3) * 130;
  const ridge = fbm2(x * 0.0007 + 31.7, z * 0.0007 + 11.3, seed + 5, 3);
  const mountains = valley * (140 + ridge * 330);
  let h = 18 + hills * 0.55 + mountains;

  // Flatten a disc around the runway so the strip sits on level ground.
  const rdx = x - runwayCenterX();
  const rdz = z - RUNWAY_Z;
  const rd = Math.hypot(rdx, rdz);
  const flat = 1 - smoothstep(280, 850, rd);
  h = lerp(h, RUNWAY_ALT, flat);

  // The sea, far to the west: the ground sinks below sea level.
  const sea = smoothstep(-1900, -3400, x);
  h = lerp(h, -26, sea);
  return h;
}

// Base ground colour for a terrain sample, as [r, g, b].
// Snow on the high ridge, rock on steep ground, sand at the shore,
// meadow green in the valley, with a little noise so fields read as fields.
export function terrainColour(h, x, z, seed) {
  if (h <= 0.5) return [47, 111, 178]; // sea surface
  const n = fbm2(x * 0.01 + 3.1, z * 0.01 + 8.7, seed + 11, 2);
  const shade = 0.93 + n * 0.14;
  let c;
  if (h < 7) c = [216, 194, 122]; // beach sand
  else if (h < 150) {
    // Meadow, broken up so the valley floor reads as real farmland:
    // broad noise picks out straw-coloured harvested fields, and dense
    // forest blobs cut dark green patches into the grass.
    const field = fbm2(x * 0.0011 + 5.5, z * 0.0011 + 9.1, seed + 31, 2);
    const forest = fbm2(x * 0.004 + 13.7, z * 0.004 + 5.2, seed + 23, 2);
    if (forest > 0.64) c = [44, 86, 42]; // conifer forest
    else if (field > 0.62) c = [150 + n * 20, 146 + n * 18, 82 + n * 12]; // straw field
    else c = [74 + n * 26, 124 + n * 30, 58 + n * 18]; // meadow
  } else if (h < 240) c = [96 + n * 22, 110 + n * 18, 66 + n * 14]; // forested slopes
  else if (h < 400) c = [138, 122, 104]; // bare rock
  else c = [238, 242, 245]; // snow
  const s = clamp(shade, 0.7, 1.12);
  return [Math.round(c[0] * s), Math.round(c[1] * s), Math.round(c[2] * s)];
}
