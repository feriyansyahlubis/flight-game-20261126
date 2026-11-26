// Arcade flight physics for the Kestrel K-7: throttle, pitch, banked turns,
// lift and stall, fuel burn, and terrain collision.
// Meridian Ridge Run — original code, written for this entry.

import { clamp } from './util.js';
import { courseX, courseHeading } from './path.js';

export const STALL_SPEED = 44; // m/s, below this the wing stops flying
export const MAX_SPEED = 150; // m/s at full throttle

export function createAircraft() {
  return {
    x: courseX(0),
    y: 165,
    z: 0,
    heading: courseHeading(0),
    pitch: 0,
    roll: 0,
    speed: 58,
    throttle: 0.55,
    fuel: 100,
    vs: 0,
    stallTime: 0,
    distanceFlown: 0,
  };
}

// ctl: { pitch: -1..1 (positive pulls the nose up),
//        roll: -1..1 (positive banks right),
//        throttle: -1..1 (held throttle keys) }
// terrain: (x, z) => ground height in metres.
// Returns { crashed: null | 'terrain' | 'water' | 'stall' }.
export function stepAircraft(a, ctl, dt, terrain) {
  a.throttle = clamp(a.throttle + ctl.throttle * 0.55 * dt, 0, 1);

  const targetSpeed = 38 + a.throttle * 95;
  a.speed += (targetSpeed - a.speed) * 0.22 * dt;
  a.speed = clamp(a.speed, 0, MAX_SPEED);

  const targetPitch = ctl.pitch * 0.55;
  a.pitch += clamp(targetPitch - a.pitch, -1.4 * dt, 1.4 * dt);
  a.pitch = clamp(a.pitch, -0.6, 0.6);

  const targetRoll = ctl.roll * 1.05;
  a.roll += clamp(targetRoll - a.roll, -2.2 * dt, 2.2 * dt);
  a.roll = clamp(a.roll, -1.1, 1.1);

  // Coordinated turn: a right bank (positive roll) turns the nose right,
  // i.e. heading grows; a left bank turns it left.
  const turnRate = (9.81 * Math.tan(a.roll)) / Math.max(a.speed, 30);
  a.heading += turnRate * dt;

  // Lift: below stall speed the wing stops flying. The lift factor scales
  // both the climb from pitch and the sink, so a slow aeroplane sinks
  // no matter how hard the pilot pulls.
  const lift = clamp((a.speed - 30) / (STALL_SPEED - 30), 0, 1);
  const vs = a.speed * Math.sin(a.pitch) * lift - (1 - lift) * 26;
  a.vs = vs;
  a.y += vs * dt;

  const cs = Math.cos(a.pitch);
  const dx = Math.sin(a.heading) * a.speed * cs * dt;
  const dz = Math.cos(a.heading) * a.speed * cs * dt;
  a.x += dx;
  a.z += dz;
  a.distanceFlown += Math.hypot(dx, dz);

  a.fuel -= (0.08 + a.throttle * 0.22) * dt;
  if (a.fuel <= 0) {
    a.fuel = 0;
    a.throttle = Math.max(0, a.throttle - dt * 0.5); // engine out: glide
  }

  const ground = terrain(a.x, a.z);
  if (a.y <= ground + 2) {
    return { crashed: ground < 0 ? 'water' : 'terrain' };
  }
  if (a.speed < STALL_SPEED - 8) {
    a.stallTime += dt;
    if (a.stallTime > 1.6) return { crashed: 'stall' };
  } else {
    a.stallTime = 0;
  }
  return { crashed: null };
}
