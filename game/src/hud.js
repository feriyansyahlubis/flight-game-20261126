// Heads-up display: altitude, speed, heading, fuel, throttle, attitude,
// score, mission progress, and the title / pause / end screens.
// Meridian Ridge Run — original code, written for this entry.

import { STATES } from './game.js';
import { clamp, formatInt, formatKnots, headingDegrees } from './util.js';
import { RING_COUNT } from './course.js';

const PANEL = 'rgba(8, 20, 28, 0.72)';
const PANEL_EDGE = 'rgba(110, 220, 255, 0.35)';
const CYAN = '#8fe3ff';
const AMBER = '#ffb042';
const GREEN = '#7ddc8a';
const RED = '#ff5a4e';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, colour, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(2, w * clamp(frac, 0, 1)), h, 3);
  ctx.fill();
}

export function drawHUD(ctx, game, W, H) {
  const a = game.aircraft;
  // --- Top-left: primary flight instruments (lit panels) ---
  panel(ctx, 14, 12, 252, 96);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#9fb6c4';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ALTITUDE', 28, 34);
  ctx.fillText('SPEED', 28, 62);
  ctx.fillText('HEADING', 28, 90);
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${formatInt(game.altitudeFeet())} ft`, 252, 36);
  ctx.fillText(`${formatKnots(a.speed)} kt`, 252, 64);
  ctx.fillText(`${String(Math.round(game.headingDeg())).padStart(3, '0')}°`, 252, 92);

  // --- Top-centre: compass tape ---
  const tapeW = 300;
  const tapeX = W / 2 - tapeW / 2;
  panel(ctx, tapeX, 12, tapeW, 40);
  ctx.save();
  ctx.beginPath();
  ctx.rect(tapeX, 12, tapeW, 40);
  ctx.clip();
  const hdg = game.headingDeg();
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  for (let off = -60; off <= 60; off += 5) {
    // Snap the tick to the 5-degree grid: with a raw round() the labels
    // vanished whenever the heading's fractional part kept every tick off
    // a multiple of 30 (the tape showed ticks but no numbers at all).
    let d = Math.round((hdg + off) / 5) * 5;
    d = ((d % 360) + 360) % 360;
    const x = W / 2 + off * (tapeW / 130);
    const major = d % 30 === 0;
    ctx.strokeStyle = major ? CYAN : 'rgba(143,227,255,0.4)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, major ? 34 : 28);
    ctx.stroke();
    if (major) {
      const label = d === 0 ? 'N' : d === 90 ? 'E' : d === 180 ? 'S' : d === 270 ? 'W' : String(d);
      ctx.fillText(label, x, 48);
    }
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 6, 12);
  ctx.lineTo(W / 2 + 6, 12);
  ctx.lineTo(W / 2, 22);
  ctx.closePath();
  ctx.fill();

  // --- Top-right: score, rings, fuel ---
  panel(ctx, W - 266, 12, 252, 96);
  ctx.fillStyle = '#9fb6c4';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', W - 252, 34);
  ctx.fillText('RINGS', W - 252, 62);
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(formatInt(game.score), W - 28, 36);
  ctx.fillText(`${game.ringsPassed}/${RING_COUNT}`, W - 28, 64);
  ctx.fillStyle = a.fuel < 25 ? RED : '#9fb6c4';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(a.fuel < 25 ? 'FUEL — LOW!' : 'FUEL', W - 252, 90);
  bar(ctx, W - 196, 80, 168, 12, a.fuel / 100, a.fuel < 25 ? RED : GREEN);

  // --- Bottom-left: throttle ---
  panel(ctx, 14, H - 118, 52, 104);
  ctx.fillStyle = '#9fb6c4';
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('THR', 40, H - 100);
  bar(ctx, 30, H - 92, 20, 62, a.throttle, AMBER);
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`${Math.round(a.throttle * 100)}%`, 40, H - 22);

  // --- Bottom-centre: attitude indicator ---
  const ax = W / 2;
  const ay = H - 62;
  const ar = 46;
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(ax, ay);
  ctx.rotate(-a.roll);
  ctx.translate(0, a.pitch * 70);
  ctx.fillStyle = '#3d7ab8';
  ctx.fillRect(-ar - 2, -ar * 2 - 2, ar * 2 + 4, ar * 2 + 2);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(-ar - 2, 0, ar * 2 + 4, ar * 2 + 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-ar, 0);
  ctx.lineTo(ar, 0);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(ax - 14, ay);
  ctx.lineTo(ax + 14, ay);
  ctx.lineTo(ax, ay + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fb6c4';
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', ax, ay + ar + 14);

  // --- Bottom-right: mission + next ring ---
  panel(ctx, W - 266, H - 118, 252, 104);
  const ring = game.nextRing();
  ctx.fillStyle = '#9fb6c4';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('MISSION', W - 252, H - 96);
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 13px monospace';
  if (ring) {
    ctx.fillText(`NEXT RING ${ring.index + 1} — ${formatInt(game.ringDistance())} m`, W - 252, H - 74);
  } else {
    ctx.fillText('ALL RINGS CLEAR — LAND!', W - 252, H - 74);
  }
  ctx.fillStyle = '#9fb6c4';
  ctx.font = '11px monospace';
  ctx.fillText(`TIME ${formatTime(game.elapsed)}`, W - 252, H - 52);
  ctx.fillText(`VERT ${a.vs >= 0 ? '+' : ''}${a.vs.toFixed(1)} m/s`, W - 252, H - 34);
  ctx.fillText('P pause · M sound · R restart', W - 252, H - 18);

  // --- Centre messages ---
  if (game.messages.length > 0 && game.messageTimer > 0) {
    const msg = game.messages[0].text;
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(msg).width;
    panel(ctx, W / 2 - tw / 2 - 18, H * 0.24, tw + 36, 40);
    ctx.fillStyle = AMBER;
    ctx.fillText(msg, W / 2, H * 0.24 + 27);
  }

  // --- Warnings ---
  const ground = game.groundBelow();
  const agl = a.y - ground;
  if (game.state === STATES.FLYING && agl < 60 && a.vs < 0) {
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = (Math.sin(game.time * 10) > 0 ? RED : '#ffffff');
    ctx.fillText('⚠ PULL UP ⚠', W / 2, H * 0.36);
  }
  if (game.state === STATES.FLYING && a.speed < 50) {
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = RED;
    ctx.fillText('STALL WARNING — ADD THROTTLE', W / 2, H * 0.4);
  }

  if (game.state === STATES.TITLE) drawTitle(ctx, game, W, H);
  if (game.state === STATES.PAUSED) drawOverlay(ctx, W, H, 'PAUSED', 'P / Enter to resume · R to restart the sortie');
  if (game.state === STATES.CRASHED) {
    drawOverlay(
      ctx,
      W,
      H,
      game.crashText(),
      `Score ${formatInt(game.score)} · Rings ${game.ringsPassed}/${RING_COUNT} · Press R or Enter to fly again`,
    );
  }
  if (game.state === STATES.LANDED) {
    drawOverlay(
      ctx,
      W,
      H,
      `MISSION COMPLETE — LANDED ON RUNWAY 09`,
      `Landing quality ${game.landingQuality}% · Score ${formatInt(game.score)} · Press R or Enter to fly again`,
    );
  }
}

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawTitle(ctx, game, W, H) {
  ctx.fillStyle = 'rgba(6, 16, 24, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px monospace';
  ctx.fillText('MERIDIAN RIDGE RUN', W / 2, H * 0.26);
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('A KESTREL K-7 VALLEY SORTIE', W / 2, H * 0.26 + 36);
  ctx.fillStyle = '#cfe8f5';
  ctx.font = '16px monospace';
  ctx.fillText('Fly the valley from the coast to Meridian Ridge.', W / 2, H * 0.42);
  ctx.fillText('Thread all 8 glowing rings, then put her down on runway 09.', W / 2, H * 0.42 + 26);
  ctx.fillText('Watch your fuel — every ring tops you up.', W / 2, H * 0.42 + 52);
  ctx.fillStyle = CYAN;
  ctx.font = '15px monospace';
  ctx.fillText('W / ↑  climb      S / ↓  descend      A D / ← →  bank & turn', W / 2, H * 0.56);
  ctx.fillText('SHIFT  throttle up      CTRL  throttle down      P  pause      M  sound', W / 2, H * 0.56 + 26);
  const pulse = 0.65 + 0.35 * Math.sin(game.time * 3);
  ctx.fillStyle = `rgba(255, 176, 66, ${pulse.toFixed(2)})`;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', W / 2, H * 0.68);
  ctx.fillStyle = '#9fb6c4';
  ctx.font = '13px monospace';
  ctx.fillText('An original game — no network, no downloads, just you and the valley.', W / 2, H * 0.78);
}

function drawOverlay(ctx, W, H, title, sub) {
  ctx.fillStyle = 'rgba(6, 16, 24, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px monospace';
  const maxW = W - 120;
  let font = 34;
  while (ctx.measureText(title).width > maxW && font > 18) {
    font -= 2;
    ctx.font = `bold ${font}px monospace`;
  }
  ctx.fillText(title, W / 2, H * 0.44);
  ctx.fillStyle = AMBER;
  ctx.font = '18px monospace';
  ctx.fillText(sub, W / 2, H * 0.44 + 40);
}
