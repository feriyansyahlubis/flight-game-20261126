// Canvas renderer: sky, distant ridges, projected terrain, runway, town,
// clouds, target rings, and the Kestrel K-7 in chase view.
// Meridian Ridge Run — original code, written for this entry.

import { terrainHeight, terrainColour } from './terrain.js';
import { valueNoise2 } from './rng.js';
import { clamp, lerp, smoothstep } from './util.js';
import { courseX, RUNWAY_Z, RUNWAY_ALT } from './path.js';

const FOV = 1.19; // ~68 degrees vertical
const HORIZON = 0.46; // horizon line as a fraction of canvas height

// Chase camera: behind and above the aircraft, looking along its heading.
export function makeCamera(game, W, H) {
  const a = game.aircraft;
  const fx = Math.sin(a.heading);
  const fz = Math.cos(a.heading);
  const cam = {
    x: a.x - fx * 44,
    y: a.y + 13,
    z: a.z - fz * 44,
  };
  const look = {
    x: a.x + fx * 90,
    y: a.y - Math.sin(a.pitch) * 55 + 6,
    z: a.z + fz * 90,
  };
  const fwd = norm3(look.x - cam.x, look.y - cam.y, look.z - cam.z);
  // right = normalize(cross(fwd, worldUp)); with worldUp = (0, 1, 0)
  // that is (-fwd.z, 0, fwd.x) normalised. up = cross(right, fwd).
  const rightV = norm3(-fwd.z, 0, fwd.x);
  const upV = {
    x: rightV.y * fwd.z - rightV.z * fwd.y,
    y: rightV.z * fwd.x - rightV.x * fwd.z,
    z: rightV.x * fwd.y - rightV.y * fwd.x,
  };
  const focal = (H * 0.5) / Math.tan(FOV / 2);
  return { cam, fwd, right: rightV, up: upV, focal, W, H };
}

function norm3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

// Project a world point to screen space. Returns null behind the camera.
export function project(camera, x, y, z) {
  const dx = x - camera.cam.x;
  const dy = y - camera.cam.y;
  const dz = z - camera.cam.z;
  const cz = dx * camera.fwd.x + dy * camera.fwd.y + dz * camera.fwd.z;
  if (cz < 2) return null;
  const cx = dx * camera.right.x + dy * camera.right.y + dz * camera.right.z;
  const cy = dx * camera.up.x + dy * camera.up.y + dz * camera.up.z;
  return {
    x: camera.W / 2 + (cx * camera.focal) / cz,
    y: camera.H * HORIZON - (cy * camera.focal) / cz,
    d: cz,
  };
}

function rgb(c) {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function mixColour(a, b, t) {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}

const SKY_TOP = [38, 92, 168];
const SKY_HORIZON = [196, 222, 238];
const FOG = [196, 222, 238];

export function drawScene(ctx, game, W, H) {
  const camera = makeCamera(game, W, H);
  drawSky(ctx, game, camera, W, H);
  drawRidges(ctx, game, camera, W, H);
  drawTerrain(ctx, game, camera, W, H);
  drawRunway(ctx, game, camera);
  drawTown(ctx, game, camera);
  drawClouds(ctx, game, camera);
  drawRings(ctx, game, camera);
  drawPlaneShadow(ctx, game, camera);
  drawPlane(ctx, game, W, H);
}

function drawSky(ctx, game, camera, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H * HORIZON + 40);
  g.addColorStop(0, rgb(SKY_TOP));
  g.addColorStop(1, rgb(SKY_HORIZON));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H * HORIZON + 42);
  // Sun, upper right, with a soft glow.
  const sunX = W * 0.78;
  const sunY = H * 0.12;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 230, 150, 0.55)');
  glow.addColorStop(1, 'rgba(255, 230, 150, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  // The ground below the horizon is painted by the terrain pass.
  ctx.fillStyle = rgb([112, 148, 96]);
  ctx.fillRect(0, H * HORIZON + 40, W, H - H * HORIZON - 40);
}

function drawRidges(ctx, game, camera, W, H) {
  const horizonY = H * HORIZON;
  const heading = game.aircraft.heading;
  // Two layered silhouettes, parallaxed by heading, for depth.
  const layers = [
    { amp: 66, base: 8, colour: [122, 148, 178], seed: 41 },
    { amp: 40, base: 2, colour: [158, 180, 200], seed: 87 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = rgb(layer.colour);
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 2);
    for (let sx = 0; sx <= W; sx += 16) {
      const ang = heading + (sx / W - 0.5) * 1.5;
      const n = valueNoise2(ang * 3.1, layer.seed * 0.37, layer.seed);
      const y = horizonY - layer.base - n * layer.amp;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(W, horizonY + 2);
    ctx.closePath();
    ctx.fill();
  }
}

// Terrain as a camera-space heightfield: rows recede geometrically, columns
// span the visible width. Painted far to near so near quads overlap far ones.
function drawTerrain(ctx, game, camera, W, H) {
  const seed = game.seed;
  const rows = 34; // far enough that the last row sits on the horizon line
  const cols = 26;
  const dists = [];
  let d = 26;
  for (let i = 0; i < rows; i++) {
    dists.push(d);
    d *= 1.17;
  }
  // Precompute the projected grid, far row first.
  const grid = [];
  for (let i = 0; i < rows; i++) {
    const dist = dists[i];
    const halfSpan = dist * Math.tan(FOV * 0.62) * 1.25;
    const row = [];
    for (let j = 0; j <= cols; j++) {
      const lat = -halfSpan + (2 * halfSpan * j) / cols;
      const wx = camera.cam.x + camera.fwd.x * dist + camera.right.x * lat;
      const wz = camera.cam.z + camera.fwd.z * dist + camera.right.z * lat;
      const h = terrainHeight(wx, wz, seed);
      const wy = Math.max(h, 0);
      const p = project(camera, wx, wy, wz);
      row.push({ p, h, wx, wz });
    }
    grid.push(row);
  }
  for (let i = rows - 1; i > 0; i--) {
    const far = grid[i];
    const near = grid[i - 1];
    const fogT = clamp(dists[i] / 2600, 0, 0.85);
    for (let j = 0; j < cols; j++) {
      const a = far[j];
      const b = far[j + 1];
      const c = near[j + 1];
      const e = near[j];
      if (!a.p || !b.p || !c.p || !e.p) continue;
      const hAvg = (a.h + b.h + c.h + e.h) / 4;
      let col = terrainColour(hAvg, (a.wx + c.wx) / 2, (a.wz + c.wz) / 2, seed);
      if (fogT > 0) col = mixColour(col, FOG, fogT);
      ctx.fillStyle = rgb(col);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y);
      ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(c.p.x, c.p.y);
      ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  // The farthest row ends just short of the horizon; the sky gradient
  // below it reads as haze, so no band is painted here.
}

function drawRunway(ctx, game, camera) {
  const r = game.runway;
  const halfL = r.length / 2;
  const halfW = r.width / 2;
  const fx = Math.sin(r.heading);
  const fz = Math.cos(r.heading);
  const rx = Math.cos(r.heading);
  const rz = -Math.sin(r.heading);
  const corner = (al, ac) => {
    const x = r.cx + fx * al + rx * ac;
    const z = r.cz + fz * al + rz * ac;
    return project(camera, x, r.alt + 0.6, z);
  };
  const p1 = corner(-halfL, -halfW);
  const p2 = corner(halfL, -halfW);
  const p3 = corner(halfL, halfW);
  const p4 = corner(-halfL, halfW);
  if (!p1 || !p2 || !p3 || !p4) return;
  ctx.fillStyle = '#3a3f45';
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.lineTo(p4.x, p4.y);
  ctx.closePath();
  ctx.fill();
  // White edge lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.moveTo(p4.x, p4.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.stroke();
  // Centreline dashes.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  const dashes = 12;
  for (let i = 0; i < dashes; i++) {
    const t0 = -halfL + ((i + 0.15) * r.length) / dashes;
    const t1 = -halfL + ((i + 0.75) * r.length) / dashes;
    const a = corner(t0, 0);
    const b = corner(t1, 0);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Threshold bars at the near end.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  for (let k = -2; k <= 2; k++) {
    const a = corner(-halfL + 26, k * 8 - 4);
    const b = corner(-halfL + 26, k * 8 + 4);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Runway number "09" painted near the threshold.
  const num = corner(-halfL + 90, 0);
  if (num && num.d < 2400) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = `bold ${Math.max(10, 900 / num.d)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('09', num.x, num.y);
  }
}

function drawTown(ctx, game, camera) {
  for (const b of game.town) {
    const base = project(camera, b.x, b.y, b.z);
    if (!base || base.d > 2600) continue;
    const s = camera.focal / base.d;
    const w = b.w * s;
    const hgt = b.h * s;
    const dep = b.d * s;
    if (w < 2 || hgt < 2) continue;
    const top = project(camera, b.x, b.y + b.h, b.z);
    if (!top) continue;
    const shade = clamp(1 - base.d / 3200, 0.25, 1);
    // Front face (south side, facing the camera approach).
    ctx.fillStyle = rgb([Math.round(168 * shade), Math.round(148 * shade), Math.round(122 * shade)]);
    ctx.fillRect(base.x - w / 2, base.y - hgt, w, hgt);
    // Roof.
    ctx.fillStyle = rgb([Math.round(196 * shade), Math.round(84 * shade), Math.round(62 * shade)]);
    ctx.beginPath();
    ctx.moveTo(base.x - w / 2, base.y - hgt);
    ctx.lineTo(base.x - w / 2 + dep * 0.35, top.y - hgt * 0.12);
    ctx.lineTo(base.x + w / 2 + dep * 0.35, top.y - hgt * 0.12);
    ctx.lineTo(base.x + w / 2, base.y - hgt);
    ctx.closePath();
    ctx.fill();
    // Lit windows: a few warm dots on the front face.
    ctx.fillStyle = 'rgba(255, 214, 120, 0.9)';
    const cols = Math.max(1, Math.floor(w / 14));
    const rows = Math.max(1, Math.floor(hgt / 16));
    for (let i = 0; i < cols * rows; i++) {
      if ((i * 7 + b.h) % 5 !== 0) continue;
      const wx = base.x - w / 2 + ((i % cols) + 0.5) * (w / cols);
      const wy = base.y - hgt + (Math.floor(i / cols) + 0.5) * (hgt / rows);
      ctx.fillRect(wx - 1.5, wy - 2, 3, 4);
    }
  }
}

function drawClouds(ctx, game, camera) {
  const list = [];
  for (const c of game.clouds) {
    const p = project(camera, c.x, c.y, c.z);
    if (!p || p.d < 30 || p.d > 3200) continue;
    if (p.x < -200 || p.x > camera.W + 200 || p.y < -80 || p.y > camera.H * 0.7) continue;
    list.push({ c, p });
  }
  list.sort((a, b) => b.p.d - a.p.d);
  for (const { c, p } of list) {
    const s = (c.s * camera.focal) / p.d;
    const alpha = clamp(1 - p.d / 3400, 0.15, 0.85);
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    for (let k = 0; k < c.puffs; k++) {
      const ox = (k - c.puffs / 2) * s * 0.55;
      const oy = Math.sin(k * 2.3) * s * 0.12;
      const r = s * (0.32 + 0.1 * Math.sin(k * 5.1));
      ctx.beginPath();
      ctx.ellipse(p.x + ox, p.y + oy, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRings(ctx, game, camera) {
  const rings = [...game.rings].sort((a, b) => {
    const da = Math.hypot(a.x - game.aircraft.x, a.z - game.aircraft.z);
    const db = Math.hypot(b.x - game.aircraft.x, b.z - game.aircraft.z);
    return db - da;
  });
  for (const ring of rings) {
    const p = project(camera, ring.x, ring.y, ring.z);
    if (!p || p.d < 10 || p.d > 3000) continue;
    const s = (ring.r * camera.focal) / p.d;
    if (s < 3) continue;
    // Faint guide column down to the ground, so the ring reads in 3D.
    const g = project(camera, ring.x, terrainHeight(ring.x, ring.z, game.seed) + 1, ring.z);
    if (g) {
      ctx.strokeStyle = ring.passed
        ? 'rgba(120, 220, 140, 0.25)'
        : 'rgba(255, 176, 66, 0.22)';
      ctx.lineWidth = Math.max(1, s * 0.06);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(g.x, g.y);
      ctx.stroke();
    }
    const colour = ring.passed ? '#7ddc8a' : '#ffb042';
    const glow = ring.passed ? 'rgba(125,220,138,0.35)' : 'rgba(255,176,66,0.4)';
    ctx.lineWidth = Math.max(2, s * 0.09);
    ctx.strokeStyle = glow;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, s * 1.18, s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.5, s * 0.05);
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, s, s * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Beacon light on top of the ring.
    const blink = 0.6 + 0.4 * Math.sin(game.time * 4 + ring.index);
    ctx.fillStyle = `rgba(255,255,255,${blink.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y - s * 0.86, Math.max(2, s * 0.07), 0, Math.PI * 2);
    ctx.fill();
    if (!ring.passed && s > 14) {
      ctx.fillStyle = colour;
      ctx.font = `bold ${Math.max(11, Math.min(20, s * 0.22))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(ring.index + 1), p.x, p.y);
    }
  }
}

function drawPlaneShadow(ctx, game, camera) {
  const a = game.aircraft;
  const ground = game.groundBelow();
  const p = project(camera, a.x, ground + 1.5, a.z);
  if (!p || p.d > 1200) return;
  const alt = Math.max(4, a.y - ground);
  const s = clamp((camera.focal / p.d) * (26 / Math.max(1, alt * 0.06)), 4, 90);
  ctx.fillStyle = `rgba(20, 30, 20, ${clamp(0.34 - alt * 0.0006, 0.06, 0.34).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, s * 1.6, s * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The Kestrel K-7, drawn from behind and slightly below, banking with roll.
function drawPlane(ctx, game, W, H) {
  const a = game.aircraft;
  const cx = W / 2;
  const cy = H * 0.62 - a.pitch * 90;
  // A right bank (positive roll) drops the right wing: clockwise on screen.
  const bank = a.roll;
  const scale = 1 + clamp(a.speed / 150, 0, 1) * 0.08;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank);
  ctx.scale(scale, scale);
  // Engine exhaust glow at high throttle.
  if (a.throttle > 0.4 && game.state === 'flying') {
    const glowLen = 26 + a.throttle * 30;
    const g = ctx.createLinearGradient(0, 34, 0, 34 + glowLen);
    g.addColorStop(0, `rgba(255, 190, 90, ${0.25 + a.throttle * 0.45})`);
    g.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-13, 34);
    ctx.lineTo(13, 34);
    ctx.lineTo(5, 34 + glowLen);
    ctx.lineTo(-5, 34 + glowLen);
    ctx.closePath();
    ctx.fill();
  }
  // Main wings (swept, teal with orange tips).
  ctx.fillStyle = '#1f7a7a';
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-118, 26);
  ctx.lineTo(-112, 38);
  ctx.lineTo(-6, 16);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, -6);
  ctx.lineTo(118, 26);
  ctx.lineTo(112, 38);
  ctx.lineTo(6, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff8c2e';
  ctx.beginPath();
  ctx.moveTo(-118, 26);
  ctx.lineTo(-104, 22);
  ctx.lineTo(-100, 34);
  ctx.lineTo(-112, 38);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(118, 26);
  ctx.lineTo(104, 22);
  ctx.lineTo(100, 34);
  ctx.lineTo(112, 38);
  ctx.closePath();
  ctx.fill();
  // Tail fins.
  ctx.fillStyle = '#176060';
  ctx.beginPath();
  ctx.moveTo(-16, 26);
  ctx.lineTo(-34, -2);
  ctx.lineTo(-24, -4);
  ctx.lineTo(-8, 24);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, 26);
  ctx.lineTo(34, -2);
  ctx.lineTo(24, -4);
  ctx.lineTo(8, 24);
  ctx.closePath();
  ctx.fill();
  // Fuselage: rounded body, pale belly, teal spine.
  ctx.fillStyle = '#e8eef2';
  ctx.beginPath();
  ctx.ellipse(0, 8, 17, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f7a7a';
  ctx.beginPath();
  ctx.ellipse(0, -2, 13, 30, 0, Math.PI, 0);
  ctx.fill();
  // Canopy.
  ctx.fillStyle = '#12324a';
  ctx.beginPath();
  ctx.ellipse(0, -18, 8, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 225, 255, 0.7)';
  ctx.beginPath();
  ctx.ellipse(-2, -21, 3, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Orange cheatline along the fuselage.
  ctx.fillStyle = '#ff8c2e';
  ctx.fillRect(-14, 2, 28, 4);
  // Twin engine nozzles.
  ctx.fillStyle = '#2b343c';
  ctx.beginPath();
  ctx.ellipse(-9, 36, 6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(9, 36, 6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Navigation lights: red left, green right, blinking white tail.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(-116, 31, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#34d17b';
  ctx.beginPath();
  ctx.arc(116, 31, 3, 0, Math.PI * 2);
  ctx.fill();
  const blink = 0.5 + 0.5 * Math.sin(game.time * 6);
  if (blink > 0.5) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 44, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
