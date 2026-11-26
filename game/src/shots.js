// Screenshot presets: deterministic states of the game, rendered by the
// game's own code, so the hand-in screenshots are real renders.
// ?shot=start  title screen over the coast
// ?shot=play   mid-flight, rings ahead over the valley
// ?shot=ring   closing on a ring, low over the meadow
// ?shot=land   final approach, runway 09 ahead
// Meridian Ridge Run — original code, written for this entry.

import { STATES } from './game.js';
import { courseX, courseHeading, RUNWAY_Z } from './path.js';
import { terrainHeight } from './terrain.js';

// Advance the simulation a fixed number of steps, then freeze it so the
// rendered frame is identical every time the URL is opened.
function settle(game, input, steps) {
  for (let i = 0; i < steps; i++) {
    game.update(1 / 60, input);
    if (game.state !== STATES.FLYING) break;
  }
  game.frozen = true;
}

export function applyShot(game, input, shot) {
  if (shot === 'start') {
    game.reset(game.seed);
    // Park the camera over the green valley for a scenic title frame.
    const a = game.aircraft;
    a.x = courseX(1500);
    a.z = 1500;
    a.y = terrainHeight(a.x, a.z, game.seed) + 230;
    a.heading = courseHeading(1500);
    game.frozen = true;
    return;
  }
  game.startMission();
  const a = game.aircraft;
  if (shot === 'play') {
    // Mid-course: just past ring 2, ring 3 glowing ahead, valley and town below.
    a.z = 2700;
    a.x = courseX(2700) - 60;
    a.y = terrainHeight(a.x, a.z, game.seed) + 190;
    a.heading = courseHeading(2700);
    a.speed = 88;
    a.throttle = 0.72;
    a.pitch = 0.02;
    a.roll = -0.18;
    game.rings[0].passed = true;
    game.rings[1].passed = true;
    game.ringsPassed = 2;
    game.score = 600;
    settle(game, input, 50);
    return;
  }
  if (shot === 'ring') {
    // Closing on ring 5, close enough that it fills the frame.
    const ring = game.rings[4];
    a.z = ring.z - 420;
    a.x = ring.x - 40;
    a.y = ring.y - 12;
    a.heading = Math.atan2(ring.x - a.x, ring.z - a.z);
    a.speed = 96;
    a.throttle = 0.8;
    a.pitch = 0.05;
    a.roll = 0.12;
    game.rings[0].passed = true;
    game.rings[1].passed = true;
    game.rings[2].passed = true;
    game.rings[3].passed = true;
    game.ringsPassed = 4;
    game.score = 1150;
    settle(game, input, 25);
    return;
  }
  if (shot === 'land') {
    // Final approach: 900 m out, on the glide path, runway 09 ahead.
    a.z = RUNWAY_Z - 900;
    a.x = courseX(RUNWAY_Z) + 30;
    a.y = 166; // 120 m above the runway on the glide path
    a.heading = courseHeading(RUNWAY_Z);
    a.speed = 62;
    a.throttle = 0.42;
    a.pitch = -0.06;
    a.roll = 0;
    game.rings.forEach((r) => {
      r.passed = true;
    });
    game.ringsPassed = 8;
    game.score = 2000;
    game.say('ALL RINGS CLEAR — circle back and land on runway 09!', 5);
    settle(game, input, 20);
    return;
  }
  // Unknown shot: plain title screen.
  game.reset(game.seed);
  game.frozen = true;
}
