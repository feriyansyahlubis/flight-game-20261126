// Game state machine: title, flying, paused, crashed, landed.
// Owns the mission (fly the rings, then land on the runway), the score,
// fuel, messages, and the win/lose conditions.
// Meridian Ridge Run — original code, written for this entry.

import { createAircraft, stepAircraft } from './aircraft.js';
import { buildRings, buildTown, buildClouds, runwayRect, RING_COUNT } from './course.js';
import { terrainHeight } from './terrain.js';
import { clamp, headingDegrees } from './util.js';
import { courseX, courseHeading } from './path.js';
import { SoundEngine } from './audio.js';

export const STATES = {
  TITLE: 'title',
  FLYING: 'flying',
  PAUSED: 'paused',
  CRASHED: 'crashed',
  LANDED: 'landed',
};

const CRASH_TEXT = {
  terrain: 'TERRAIN IMPACT — you flew into the ridge',
  water: 'DITCHED IN THE SEA — the Kestrel is swimming now',
  stall: 'STALL — the wing stopped flying and the nose dropped',
  hard: 'HARD LANDING — touchdown was far too firm',
  fast: 'TOO FAST TO LAND — you overshot the runway',
};

export class Game {
  constructor(seed) {
    this.seed = seed;
    this.sound = new SoundEngine();
    this.state = STATES.TITLE;
    this.time = 0;
    this.frozen = false; // screenshot mode: render a fixed moment
    this.bestScore = 0;
    this.reset(seed);
  }

  reset(seed) {
    this.seed = seed;
    this.aircraft = createAircraft();
    this.rings = buildRings(seed);
    this.town = buildTown(seed);
    this.clouds = buildClouds(seed);
    this.runway = runwayRect();
    this.score = 0;
    this.ringsPassed = 0;
    this.elapsed = 0;
    this.messages = [];
    this.messageTimer = 0;
    this.crashReason = null;
    this.landingQuality = 0;
    this.lowFuelWarned = false;
    this.alarmTimer = 0;
    this.state = STATES.TITLE;
    this.time = 0;
    this.frozen = false;
  }

  startMission() {
    this.reset(this.seed);
    this.state = STATES.FLYING;
    this.say('MISSION: fly all 8 rings, then land on runway 09', 5);
    this.sound.ensure();
  }

  say(text, seconds) {
    this.messages = [{ text, t: seconds || 3 }];
    this.messageTimer = seconds || 3;
  }

  addScore(n) {
    this.score += n;
  }

  // One fixed simulation step. Called by the main loop while flying.
  update(dt, input) {
    this.time += dt;
    if (this.state === STATES.TITLE) {
      if (input.wasPressed('Enter') || input.wasPressed('Space')) this.startMission();
      return;
    }
    if (this.state === STATES.FLYING) {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
        this.state = STATES.PAUSED;
        return;
      }
      if (input.wasPressed('KeyM')) this.sound.muted = !this.sound.muted;
      this.elapsed += dt;
      const a = this.aircraft;
      const prevZ = a.z;
      const prevX = a.x;
      const prevY = a.y;
      const ctl = input.axes();
      const result = stepAircraft(a, ctl, dt, (x, z) => terrainHeight(x, z, this.seed));
      this.checkRings(prevX, prevZ, prevY);
      this.sound.setEngine(a.throttle, a.speed, true);      if (a.fuel < 25 && !this.lowFuelWarned) {
        this.lowFuelWarned = true;
        this.say('LOW FUEL — rings refuel +6', 4);
      }
      if (a.fuel < 25) {
        this.alarmTimer -= dt;
        if (this.alarmTimer <= 0) {
          this.alarmTimer = 1.2;
          this.sound.alarm();
        }
      }
      if (result.crashed) {
        // A gentle touchdown on the strip is a landing, not a crash: the
        // landing check runs first and wins over the terrain impact.
        const landed = this.checkLanding();
        if (landed === 'ok') return this.land();
        if (landed) return this.crash(landed);
        return this.crash(result.crashed);
      }
      const landed = this.checkLanding();
      if (landed === 'ok') return this.land();
      if (landed) return this.crash(landed);
      if (this.messageTimer > 0) this.messageTimer -= dt;
      return;
    }
    if (this.state === STATES.PAUSED) {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Enter')) {
        this.state = STATES.FLYING;
      }
      if (input.wasPressed('KeyR')) this.startMission();
      return;
    }
    // CRASHED / LANDED: R restarts, Enter starts a new sortie.
    if (input.wasPressed('KeyR') || input.wasPressed('Enter')) this.startMission();
  }

  checkRings(prevX, prevZ, prevY) {
    const a = this.aircraft;
    for (const ring of this.rings) {
      if (ring.passed) continue;
      if (prevZ < ring.z && a.z >= ring.z) {
        // Interpolate the aircraft position at the ring plane.
        const t = (ring.z - prevZ) / Math.max(0.001, a.z - prevZ);
        const crossX = prevX + (a.x - prevX) * t;
        const crossY = prevY + (a.y - prevY) * t;
        const dist = Math.hypot(crossX - ring.x, crossY - ring.y);
        if (dist < ring.r) {
          ring.passed = true;
          this.ringsPassed++;
          const perfect = dist < ring.r * 0.4;
          ring.perfect = perfect;
          this.addScore(perfect ? 350 : 250);
          this.aircraft.fuel = clamp(this.aircraft.fuel + 6, 0, 100);
          if (perfect) {
            this.say(`RING ${ring.index + 1}/${RING_COUNT} — DEAD CENTRE! +350`, 2.5);
            this.sound.perfect();
          } else {
            this.say(`RING ${ring.index + 1}/${RING_COUNT} — +250  (fuel +6)`, 2.5);
            this.sound.ring();
          }
          if (this.ringsPassed === RING_COUNT) {
            this.say('ALL RINGS CLEAR — circle back and land on runway 09!', 5);
          }
        } else {
          this.say(`MISSED RING ${ring.index + 1} — keep flying, it stays open`, 2.5);
        }
      }
    }
  }

  // Returns 'ok' for a good touchdown, a crash reason string, or null.
  checkLanding() {
    const a = this.aircraft;
    const r = this.runway;
    const along = (a.z - r.cz) * Math.cos(r.heading) + (a.x - r.cx) * Math.sin(r.heading);
    const across = (a.x - r.cx) * Math.cos(r.heading) - (a.z - r.cz) * Math.sin(r.heading);
    if (Math.abs(along) > r.length / 2 || Math.abs(across) > r.width / 2 + 6) return null;
    if (a.y > r.alt + 10) return null; // still above the flare window
    if (a.vs < -6) return 'hard';
    if (a.speed > 78) return 'fast';
    if (a.speed < 30) return 'hard';
    return 'ok';
  }

  land() {
    const a = this.aircraft;
    const firmness = clamp(1 - Math.abs(a.vs) / 6, 0, 1);
    const speedBonus = clamp(1 - Math.abs(a.speed - 55) / 40, 0, 1);
    this.landingQuality = Math.round((firmness * 0.6 + speedBonus * 0.4) * 100);
    const ringBonus = this.ringsPassed * 250;
    const timeBonus = Math.max(0, Math.round(500 - this.elapsed * 1.2));
    const landingScore = 1000 + Math.round(this.landingQuality * 5);
    this.addScore(landingScore + timeBonus);
    this.state = STATES.LANDED;
    this.bestScore = Math.max(this.bestScore, this.score);
    this.sound.setEngine(0, 0, false);
    this.sound.land();
    this.say(
      `LANDED! Quality ${this.landingQuality}%  +${landingScore}  Time +${timeBonus}  Rings ${ringBonus}`,
      8,
    );
  }

  crash(reason) {
    this.state = STATES.CRASHED;
    this.crashReason = reason;
    this.bestScore = Math.max(this.bestScore, this.score);
    this.sound.setEngine(0, 0, false);
    this.sound.crash();
  }

  crashText() {
    return CRASH_TEXT[this.crashReason] || 'CRASHED';
  }

  nextRing() {
    for (const ring of this.rings) if (!ring.passed) return ring;
    return null;
  }

  ringDistance() {
    const ring = this.nextRing();
    if (!ring) return 0;
    return Math.max(0, ring.z - this.aircraft.z);
  }

  altitudeFeet() {
    return this.aircraft.y * 3.28084;
  }

  speedKnots() {
    return this.aircraft.speed * 1.94384;
  }

  headingDeg() {
    return headingDegrees(this.aircraft.heading);
  }

  // Helpers the renderer and screenshots use.
  groundBelow() {
    return terrainHeight(this.aircraft.x, this.aircraft.z, this.seed);
  }
}
