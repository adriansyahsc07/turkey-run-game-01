// Gobble & Run: The Great Turkey Escape — the game itself.
// A side-scrolling runner: you are the turkey. Dodge the ovens, hay bales
// and fences, duck under the flying carving knives, grab corn for a second
// wind, and keep ahead of the farmer for 1000 m to reach Freedom Forest.
//
// States: 'title' -> 'playing' -> 'caught' | 'escaped', then restart.
// Shot mode (?shot=title|run|late|caught|escaped) freezes a staged scene
// so the maker's screenshots are real renders of this exact code.

import { SoundKitchen } from './audio.js';
import { GOAL_METRES, GROUND_Y, World } from './world.js';
import {
  VIEW_W, VIEW_H, drawBackground, drawCorn, drawFarmer, drawFence,
  drawForest, drawHayBale, drawKnife, drawOven, drawTurkey,
} from './art.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const debug = document.getElementById('debug');

const sound = new SoundKitchen();
let world = new World();
let state = 'title';
let scroll = 0;
let time = 0;
let lastStamp = 0;
let endShownAt = 0;

// Little bursts of feedback: feathers when the turkey trips, golden
// sparkles when it eats. Purely cosmetic, updated once per frame.
const particles = [];

function burst(x, y, colour, count, spread) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y, colour,
      vx: (Math.random() - 0.7) * spread,
      vy: -Math.random() * 190 - 30,
      life: 0.55 + Math.random() * 0.4,
      age: 0,
      size: 3 + Math.random() * 4,
    });
  }
}

function stepParticles(dt) {
  for (const p of particles) {
    p.age += dt;
    p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].age >= particles[i].life) particles.splice(i, 1);
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.age * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function startRun() {
  world = new World((Math.random() * 1e9) | 0);
  scroll = 0;
  state = 'playing';
  sound.unlock();
}

function endRun(outcome) {
  state = outcome;
  endShownAt = time;
  if (outcome === 'caught') {
    sound.caughtSting();
  } else {
    sound.escapeFanfare();
  }
}

function onJumpPress() {
  sound.unlock();
  if (state === 'title') {
    startRun();
    return;
  }
  if (state === 'playing') {
    if (world.jump()) sound.squawk();
    return;
  }
  if (time - endShownAt > 0.4) startRun();
}

let duckHeld = false;

function onDuck(down) {
  duckHeld = down;
  if (state !== 'playing') return;
  const was = world.turkey.ducking;
  world.setDuck(down);
  if (down && !was && world.turkey.grounded) sound.duckSqueak();
}

addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') onJumpPress();
  if (e.code === 'ArrowDown' || e.code === 'KeyS') onDuck(true);
  if (e.code === 'KeyR' && state !== 'playing') startRun();
  if (e.code === 'KeyM') sound.muted = !sound.muted;
});
addEventListener('keyup', (e) => {
  if (e.code === 'ArrowDown' || e.code === 'KeyS') onDuck(false);
});
canvas.addEventListener('mousedown', () => onJumpPress());
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  onJumpPress();
}, { passive: false });

// --- HUD -----------------------------------------------------------------

function drawHud() {
  ctx.fillStyle = 'rgba(38, 26, 12, 0.72)';
  ctx.beginPath();
  ctx.roundRect(14, 12, VIEW_W - 28, 54, 12);
  ctx.fill();

  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${String(world.score).padStart(4, '0')}`, 30, 48);

  ctx.textAlign = 'center';
  ctx.fillText(`DIST ${Math.floor(world.metres)}m / ${GOAL_METRES}m`, VIEW_W / 2 - 30, 48);

  ctx.textAlign = 'right';
  ctx.fillText(`🌽 × ${world.corn}`, VIEW_W - 34, 48);

  // Progress to Freedom Forest.
  const px = 30;
  const pw = VIEW_W - 60;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(px, 78, pw, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7fc24c';
  ctx.beginPath();
  ctx.roundRect(px, 78, Math.max(12, pw * (world.metres / GOAL_METRES)), 12, 6);
  ctx.fill();
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#2e6b34';
  ctx.fillText('🌲', px + pw - 4, 92);
  ctx.fillStyle = '#fff';
  ctx.fillText('🦃', px + pw * (world.metres / GOAL_METRES), 93);

  // Farmer gap meter: empty means dinner.
  const gx = 30;
  const gy = VIEW_H - 34;
  ctx.fillStyle = 'rgba(38, 26, 12, 0.72)';
  ctx.beginPath();
  ctx.roundRect(gx - 8, gy - 26, 254, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARMER BEHIND YOU', gx, gy - 8);
  const frac = Math.max(0, Math.min(1, world.farmerGap / 150));
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(gx, gy + 1, 238, 10, 5);
  ctx.fill();
  ctx.fillStyle = frac < 0.3 ? '#e23b2e' : frac < 0.6 ? '#f2a41f' : '#7fc24c';
  ctx.beginPath();
  ctx.roundRect(gx, gy + 1, Math.max(10, 238 * frac), 10, 5);
  ctx.fill();
}

// --- Screens ---------------------------------------------------------------

function bigTitle(text, y, colour = '#fff7e6', size = 64) {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(94, 46, 10, 0.9)';
  ctx.strokeText(text, VIEW_W / 2, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, VIEW_W / 2, y);
}

function panel(lines, y0) {
  ctx.font = '20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#ffe9bd' : '#fff7e6';
    if (i === 0) ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(line, VIEW_W / 2, y0 + i * 30);
    if (i === 0) ctx.font = '20px system-ui, sans-serif';
  });
}

function drawTitleScreen() {
  drawBackground(ctx, scroll, time);
  drawForest(ctx, 0.35, false);
  // The hero turkey, posed mid-strut on the track.
  const hero = { x: 300, y: GROUND_Y, vy: 0, ducking: false, grounded: true, runPhase: time * 6, invulnerableUntil: 0, timeNow: 0 };
  drawTurkey(ctx, hero, time);
  drawFarmer(ctx, 92, { runPhase: time * 6 }, time);

  ctx.fillStyle = 'rgba(38, 26, 12, 0.45)';
  ctx.fillRect(0, 96, VIEW_W, 252);
  bigTitle('GOBBLE & RUN!', 178);
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd66e';
  ctx.fillText('— The Great Turkey Escape —', VIEW_W / 2, 216);
  panel([
    'Thanksgiving is coming. You are the main course. RUN!',
    'SPACE / W / ↑ or CLICK — jump      ↓ / S — duck under knives',
    `Reach Freedom Forest at ${GOAL_METRES}m. Grab corn 🌽 to stay ahead of the farmer.`,
  ], 262);

  const pulse = 0.75 + Math.sin(time * 5) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7fc24c';
  ctx.beginPath();
  ctx.roundRect(VIEW_W / 2 - 170, 356, 340, 54, 14);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#173d1e';
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText('▶  START RUNNING', VIEW_W / 2, 392);
  ctx.fillStyle = '#5e2e0a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('M mutes the squawks', VIEW_W / 2, 442);
}

function drawEndScreen(outcome) {
  drawBackground(ctx, scroll, time);
  if (outcome === 'escaped') {
    drawForest(ctx, 1);
    const hero = { x: 330, y: GROUND_Y, vy: 0, ducking: false, grounded: true, runPhase: time * 3, invulnerableUntil: 0, timeNow: 0 };
    drawTurkey(ctx, hero, time);
    drawFarmer(ctx, 40, { runPhase: 0 }, time);
    ctx.fillStyle = 'rgba(23, 61, 30, 0.55)';
    ctx.fillRect(0, 92, VIEW_W, 196);
    bigTitle('YOU ESCAPED!', 172, '#b8f0a0');
    panel([
      'Free range forever — no oven can catch you now.',
      `Final score ${world.score}  ·  Corn eaten ${world.corn}  ·  Distance ${Math.floor(world.metres)}m`,
      'Press R, SPACE or CLICK to run again',
    ], 226);
  } else {
    drawForest(ctx, 0.12);
    const caughtTurkey = { x: 430, y: GROUND_Y, vy: 0, ducking: true, grounded: true, runPhase: 0, invulnerableUntil: 0, timeNow: 0 };
    drawTurkey(ctx, caughtTurkey, time);
    drawFarmer(ctx, 330, { runPhase: 0 }, time);
    ctx.fillStyle = 'rgba(70, 16, 8, 0.55)';
    ctx.fillRect(0, 92, VIEW_W, 196);
    bigTitle('CAUGHT!', 172, '#ffb59d');
    panel([
      'The farmer got you… tonight\'s menu has been decided.',
      `Final score ${world.score}  ·  Corn eaten ${world.corn}  ·  Distance ${Math.floor(world.metres)}m of ${GOAL_METRES}m`,
      'Press R, SPACE or CLICK to run again',
    ], 226);
  }
  drawHud();
}

// --- One frame ---------------------------------------------------------------

function drawScene() {
  if (state === 'title') {
    drawTitleScreen();
    return;
  }
  if (state === 'caught' || state === 'escaped') {
    drawEndScreen(state);
    return;
  }
  drawBackground(ctx, scroll, time);
  drawForest(ctx, Math.max(0, (world.metres - 830) / 170));
  for (const c of world.cobs) drawCorn(ctx, c, time);
  for (const o of world.obstacles) {
    if (o.kind === 'oven') drawOven(ctx, o, time);
    else if (o.kind === 'haybale') drawHayBale(ctx, o);
    else if (o.kind === 'fence') drawFence(ctx, o);
    else drawKnife(ctx, o, time);
  }
  const t = world.turkey;
  drawFarmer(ctx, world.farmerX, t, time);
  const drawT = { ...t, timeNow: world.time };
  drawTurkey(ctx, drawT, time);
  drawParticles();
  if (t.stumbleFlash > 0) {
    ctx.fillStyle = `rgba(226, 59, 46, ${t.stumbleFlash * 0.35})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawHud();
}

function frame(stamp) {
  const dt = Math.min(0.033, (stamp - lastStamp) / 1000 || 0.016);
  lastStamp = stamp;
  time += dt;
  if (state === 'playing') {
    const cornBefore = world.corn;
    const gapBefore = world.farmerGap;
    // Re-apply a held duck every frame, so holding ↓ while airborne
    // ducks the moment the turkey lands.
    if (duckHeld && world.turkey.grounded && !world.turkey.ducking) world.setDuck(true);
    if (!duckHeld && world.turkey.ducking) world.setDuck(false);
    world.step(dt);
    scroll += world.speed * dt;
    stepParticles(dt);
    if (world.corn > cornBefore) {
      sound.cornDing(world.cornStreak);
      burst(world.turkey.x + 26, world.turkey.y - 52, '#f7c948', 7, 130);
    }
    if (world.farmerGap < gapBefore - 20) {
      sound.farmerShout();
      burst(world.turkey.x - 14, world.turkey.y - 34, '#f6ead2', 11, 210);
    }
    if (world.outcome) endRun(world.outcome);
  }
  drawScene();
  if (debug) {
    debug.textContent = JSON.stringify({
      state, metres: Math.floor(world.metres), score: world.score,
      corn: world.corn, turkeyY: Math.round(world.turkey.y),
      farmerGap: Math.round(world.farmerGap),
      obstacles: world.obstacles.length,
    });
  }
  if (!shot) requestAnimationFrame(frame);
}

// --- Shot staging ------------------------------------------------------------
// Deterministic scenes for the maker's screenshots: each one is a genuine
// render of the game's own drawing code with a staged world.

function stageShot(name) {
  time = 2.4;
  if (name === 'title') {
    state = 'title';
    scroll = 120;
  } else if (name === 'run' || name === 'late') {
    state = 'playing';
    const late = name === 'late';
    world.metres = late ? 902 : 342;
    world.score = Math.floor(world.metres) + (late ? 275 : 125);
    world.corn = late ? 11 : 5;
    world.cornStreak = 2;
    world.farmerGap = late ? 62 : 108;
    scroll = late ? 4450 : 1500;
    world.turkey.y = late ? GROUND_Y - 96 : GROUND_Y;
    world.turkey.grounded = late;
    world.turkey.runPhase = 3.1;
    world.obstacles = late
      ? [{ kind: 'knife', x: 560, passed: false }, { kind: 'oven', x: 800, passed: false }]
      : [{ kind: 'oven', x: 520, passed: false }, { kind: 'haybale', x: 742, passed: false }, { kind: 'knife', x: 905, passed: false }];
    world.cobs = late
      ? [{ x: 380, lift: 118, taken: false, bob: 1 }, { x: 432, lift: 118, taken: false, bob: 3 }]
      : [{ x: 330, lift: 26, taken: false, bob: 1 }, { x: 382, lift: 26, taken: false, bob: 4 }, { x: 640, lift: 80, taken: false, bob: 2 }];
    world.speed = late ? 480 : 380;
  } else if (name === 'caught' || name === 'escaped') {
    state = name;
    world.metres = name === 'caught' ? 512 : GOAL_METRES;
    world.corn = name === 'caught' ? 7 : 14;
    world.score = name === 'caught' ? 712 : 1350;
    world.farmerGap = name === 'caught' ? 0 : 96;
    scroll = 2600;
    endShownAt = 0;
  }
  drawScene();
  if (debug) {
    debug.textContent = JSON.stringify({ state, shot: name, metres: Math.floor(world.metres), score: world.score });
  }
}

if (shot) {
  stageShot(shot);
} else {
  requestAnimationFrame(frame);
}
