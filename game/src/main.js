// Bootstrap: canvas setup, fixed-step loop, input wiring, screenshot mode.
// Meridian Ridge Run — original code, written for this entry.

import { Game, STATES } from './game.js';
import { Input } from './input.js';
import { drawScene } from './render.js';
import { drawHUD } from './hud.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) >>> 0 || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

const game = new Game(seed);
const input = new Input();
input.attach(canvas);
input.onFirstGesture = () => game.sound.ensure();

// Click (or tap) starts a sortie from the title screen, and resumes from pause.
canvas.addEventListener('pointerdown', () => {
  if (game.state === STATES.TITLE) game.startMission();
  else if (game.state === STATES.PAUSED) game.state = STATES.FLYING;
});

if (shot) {
  applyShot(game, input, shot);
}

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!game.frozen) {
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      game.update(STEP, input);
      input.endFrame();
      acc -= STEP;
      guard++;
    }
    if (guard >= 5) acc = 0;
  } else {
    // Frozen screenshot frame: keep the clock still so blinking lights
    // and messages render identically every time.
    input.endFrame();
  }
  const W = canvas.width;
  const H = canvas.height;
  drawScene(ctx, game, W, H);
  drawHUD(ctx, game, W, H);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
