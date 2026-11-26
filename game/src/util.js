// Small math helpers shared by the flight game's modules.
// Meridian Ridge Run — original code, written for this entry.

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function degToRad(d) {
  return (d * Math.PI) / 180;
}

export function radToDeg(r) {
  return (r * 180) / Math.PI;
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function headingDegrees(headingRad) {
  let d = radToDeg(headingRad) % 360;
  if (d < 0) d += 360;
  return d;
}

export function formatInt(n) {
  return String(Math.round(n));
}

export function formatKnots(ms) {
  return String(Math.round(ms * 1.94384));
}
