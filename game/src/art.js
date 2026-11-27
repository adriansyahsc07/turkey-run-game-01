// Gobble & Run — every picture in the game is drawn here with canvas paths.
// No image files: the turkey, the farmer, the oven, the knives and the whole
// autumn farm are original code-drawn art in a warm harvest palette.

import { GROUND_Y, OBSTACLE_SIZE } from './world.js';

export const VIEW_W = 960;
export const VIEW_H = 600;

const SKY_TOP = '#8ec9e8';
const SKY_LOW = '#ffe3ae';

function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

// Layered parallax backdrop: sky, sun, clouds, far tree line, a red barn
// with a silo, fence posts, then the dirt track the run happens on.
// `scroll` is the total pixels travelled; each layer moves at its own rate.
export function drawBackground(ctx, scroll, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(1, SKY_LOW);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // Sun with a soft halo, top right.
  ellipse(ctx, 838, 84, 62, 62, 'rgba(255, 214, 110, 0.35)');
  ellipse(ctx, 838, 84, 40, 40, '#ffd66e');

  // Clouds drift slowest of all.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 293 - scroll * 0.06) % 1120 + 1120) % 1120 - 80;
    const cy = 52 + (i % 3) * 44;
    ellipse(ctx, cx, cy, 44, 17, 'rgba(255,255,255,0.9)');
    ellipse(ctx, cx + 30, cy + 5, 32, 13, 'rgba(255,255,255,0.9)');
    ellipse(ctx, cx - 32, cy + 6, 28, 12, 'rgba(255,255,255,0.9)');
  }

  // Distant autumn tree line.
  const treeShift = (scroll * 0.18) % 130;
  for (let x = -130; x < VIEW_W + 130; x += 130) {
    const tx = x - treeShift + 65;
    const hue = ['#d97b2f', '#c9541e', '#e09f3e', '#b84a2b'][(Math.floor((x + scroll * 0.18) / 130) % 4 + 4) % 4];
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(tx - 5, GROUND_Y - 118, 10, 42);
    ellipse(ctx, tx, GROUND_Y - 138, 44, 38, hue);
    ellipse(ctx, tx - 30, GROUND_Y - 118, 28, 24, hue);
    ellipse(ctx, tx + 30, GROUND_Y - 118, 28, 24, hue);
  }

  // Rolling hill band behind the farm.
  ctx.fillStyle = '#a8bf62';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 58);
  for (let x = 0; x <= VIEW_W; x += 60) {
    ctx.lineTo(x, GROUND_Y - 58 - Math.sin((x + scroll * 0.3) * 0.011) * 13);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.fill();

  // The red barn and silo the turkey is fleeing from, mid-distance.
  const barnX = 90 - (scroll * 0.3) % 1500;
  if (barnX > -260 && barnX < VIEW_W) {
    ctx.fillStyle = '#9aa3a8';
    ctx.fillRect(barnX + 128, GROUND_Y - 178, 34, 122); // silo
    ellipse(ctx, barnX + 145, GROUND_Y - 178, 17, 12, '#7d868c');
    ctx.fillStyle = '#b3402e';
    ctx.fillRect(barnX, GROUND_Y - 132, 118, 76);
    ctx.fillStyle = '#8e2f21';
    ctx.beginPath();
    ctx.moveTo(barnX - 10, GROUND_Y - 132);
    ctx.lineTo(barnX + 59, GROUND_Y - 168);
    ctx.lineTo(barnX + 128, GROUND_Y - 132);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3e3c2';
    ctx.fillRect(barnX + 38, GROUND_Y - 108, 42, 52);
    ctx.strokeStyle = '#8e2f21';
    ctx.lineWidth = 4;
    ctx.strokeRect(barnX + 38, GROUND_Y - 108, 42, 52);
    ctx.beginPath();
    ctx.moveTo(barnX + 38, GROUND_Y - 108);
    ctx.lineTo(barnX + 80, GROUND_Y - 56);
    ctx.moveTo(barnX + 80, GROUND_Y - 108);
    ctx.lineTo(barnX + 38, GROUND_Y - 56);
    ctx.stroke();
  }

  // Fence posts whipping past in the near field.
  ctx.fillStyle = '#8a5a2b';
  const postShift = scroll % 92;
  for (let x = -92; x < VIEW_W + 92; x += 92) {
    ctx.fillRect(x - postShift, GROUND_Y - 46, 9, 46);
  }
  ctx.fillRect(0, GROUND_Y - 38, VIEW_W, 6);
  ctx.fillRect(0, GROUND_Y - 18, VIEW_W, 5);

  // The track itself: warm dirt with a grass fringe and scrolling tufts.
  ctx.fillStyle = '#c98d4e';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#7fae4c';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  ctx.fillStyle = '#6d9c3f';
  const tuftShift = scroll % 57;
  for (let x = -57; x < VIEW_W + 57; x += 57) {
    const tx = x - tuftShift;
    ctx.beginPath();
    ctx.moveTo(tx, GROUND_Y + 4);
    ctx.lineTo(tx + 4, GROUND_Y - 9);
    ctx.lineTo(tx + 8, GROUND_Y + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(120, 72, 20, 0.35)';
  const dashShift = scroll % 74;
  for (let x = -74; x < VIEW_W + 74; x += 74) {
    ctx.fillRect(x - dashShift, GROUND_Y + 52, 34, 6);
  }

  // Drifting fallen leaves for autumn feel.
  for (let i = 0; i < 7; i++) {
    const lx = ((i * 173 + time * (24 + i * 5)) % (VIEW_W + 60)) - 30;
    const ly = 90 + ((i * 67 + time * 31) % 330) + Math.sin(time * 2 + i) * 9;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(time * 1.4 + i);
    ellipse(ctx, 0, 0, 8, 4.5, ['#e07830', '#d9a441', '#c9541e'][i % 3]);
    ctx.restore();
  }
}

// The escape forest that waits at the finish: dark pines on the right edge,
// sliding in as the turkey nears 1000 m. `approach` is 0..1.
export function drawForest(ctx, approach, showLabel = true) {
  if (approach <= 0) return;
  const baseX = VIEW_W - approach * 210;
  for (let i = 0; i < 6; i++) {
    const x = baseX + i * 44 - 12;
    const h = 130 + (i % 3) * 34;
    ctx.fillStyle = '#5d4020';
    ctx.fillRect(x - 5, GROUND_Y - 26, 10, 26);
    ctx.fillStyle = i % 2 ? '#2e6b34' : '#35793c';
    ctx.beginPath();
    ctx.moveTo(x - 30, GROUND_Y - 22);
    ctx.lineTo(x, GROUND_Y - 22 - h);
    ctx.lineTo(x + 30, GROUND_Y - 22);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 22, GROUND_Y - 22 - h * 0.38);
    ctx.lineTo(x, GROUND_Y - 22 - h * 1.18);
    ctx.lineTo(x + 22, GROUND_Y - 22 - h * 0.38);
    ctx.closePath();
    ctx.fill();
  }
  if (showLabel) {
    ctx.fillStyle = 'rgba(23, 61, 30, 0.9)';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('FREEDOM FOREST →', baseX - 12, GROUND_Y - 196);
  }
}

export function drawTurkey(ctx, t, time) {
  const duck = t.ducking;
  const air = !t.grounded;
  const bob = t.grounded && !duck ? Math.sin(t.runPhase * 2) * 3 : 0;
  const baseY = t.y + bob;
  const blink = t.invulnerableUntil > t.timeNow && Math.floor(time * 14) % 2 === 0;

  ctx.save();
  ctx.translate(t.x, baseY);
  if (blink) ctx.globalAlpha = 0.45;

  // Tail feather fan behind the body, fanned wider while airborne.
  // (Canvas rotation is clockwise: positive angles swing the feather
  // anchored at the body's rear up and back, like a real tail fan.)
  const fan = air ? 0.26 : 0.19;
  const feathers = ['#8a4b1d', '#c96a24', '#e09f3e', '#b3402e', '#8a4b1d'];
  feathers.forEach((colour, i) => {
    const ang = 0.34 + i * fan + (duck ? 0.22 : 0);
    ctx.save();
    ctx.rotate(ang);
    ellipse(ctx, -34, 0, 27, 9.5, colour);
    ctx.restore();
  });

  // Legs: a scissoring run cycle on the ground, tucked in the air.
  ctx.strokeStyle = '#e08a1e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legSwing = air ? 6 : Math.sin(t.runPhase * 2) * 13;
  ctx.beginPath();
  ctx.moveTo(-6, -14);
  ctx.lineTo(-6 + legSwing, duck ? -2 : 0);
  ctx.moveTo(10, -14);
  ctx.lineTo(10 - legSwing, duck ? -2 : 0);
  ctx.stroke();

  // Body: plump and cream, squashed flat when ducking.
  const bodyRy = duck ? 19 : 27;
  const bodyY = duck ? -22 : -34;
  ellipse(ctx, 0, bodyY, 37, bodyRy, '#f6ead2');
  ellipse(ctx, 4, bodyY + 4, 30, bodyRy - 6, '#efe0c2');

  // Wing, flapping while airborne.
  const wingLift = air ? Math.sin(time * 26) * 9 : Math.sin(t.runPhase * 2) * 3;
  ctx.save();
  ctx.translate(-4, bodyY + 2);
  ctx.rotate(air ? -0.5 - wingLift * 0.02 : 0.15);
  ellipse(ctx, -4, 4, 21, 11, '#d9b878');
  ellipse(ctx, -6, 6, 14, 7, '#c8a45e');
  ctx.restore();

  // Neck and head, stretched low when ducking.
  const headX = duck ? 42 : 30;
  const headY = duck ? -34 : -64;
  ctx.strokeStyle = '#e9dcc0';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(18, bodyY - 4);
  ctx.lineTo(headX - 4, headY + 8);
  ctx.stroke();
  ellipse(ctx, headX, headY, 16, 14.5, '#f6ead2');

  // Snood and wattle, in Thanksgiving red.
  ellipse(ctx, headX + 9, headY + 9, 5, 9, '#d23b2e');
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.moveTo(headX + 12, headY - 6);
  ctx.quadraticCurveTo(headX + 20, headY + 2, headX + 13, headY + 8);
  ctx.closePath();
  ctx.fill();

  // Beak and a determined eye.
  ctx.fillStyle = '#f2a41f';
  ctx.beginPath();
  ctx.moveTo(headX + 13, headY - 3);
  ctx.lineTo(headX + 27, headY + 1);
  ctx.lineTo(headX + 13, headY + 5);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, headX + 5, headY - 4, 3.4, 3.8, '#26221c');
  ellipse(ctx, headX + 6.2, headY - 5.4, 1.2, 1.3, '#ffffff');

  ctx.restore();
}

export function drawFarmer(ctx, x, t, time) {
  const baseY = GROUND_Y + Math.abs(Math.sin(t.runPhase * 2)) * -3;
  ctx.save();
  ctx.translate(x, baseY);

  // Legs in blue overalls, pumping hard.
  ctx.strokeStyle = '#33549e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const swing = Math.sin(t.runPhase * 2) * 15;
  ctx.beginPath();
  ctx.moveTo(-4, -52);
  ctx.lineTo(-4 + swing, -2);
  ctx.moveTo(14, -52);
  ctx.lineTo(14 - swing, -2);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-10 + swing, -8, 17, 8);
  ctx.fillRect(8 - swing, -8, 17, 8);

  // Torso: red plaid shirt under overall bib.
  roundRect(ctx, -18, -116, 52, 68, 9, '#b3402e');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 3; i++) ctx.fillRect(-18, -108 + i * 22, 52, 4);
  roundRect(ctx, -8, -102, 34, 54, 5, '#33549e');

  // Rear arm pumping, front arm reaching out with a carving fork.
  ctx.strokeStyle = '#b3402e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-12, -104);
  ctx.lineTo(-26, -76 + swing * 0.5);
  ctx.moveTo(28, -104);
  ctx.lineTo(52, -88);
  ctx.stroke();
  // The fork: handle, shaft and three prongs aimed at the turkey.
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(52, -88);
  ctx.lineTo(66, -84);
  ctx.stroke();
  ctx.strokeStyle = '#cfd6da';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(66, -84);
  ctx.lineTo(84, -84);
  ctx.moveTo(84, -84);
  ctx.lineTo(84, -91);
  ctx.moveTo(84, -84);
  ctx.lineTo(84, -77);
  ctx.stroke();

  // Head with a straw hat and a very determined face.
  ellipse(ctx, 5, -128, 17, 16, '#eec39a');
  ctx.fillStyle = '#e8c33c';
  ctx.beginPath();
  ctx.ellipse(5, -140, 27, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, -9, -156, 28, 12, 4, '#e8c33c');
  ellipse(ctx, 11, -130, 2.6, 3, '#26221c');
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(8, -120);
  ctx.lineTo(18, -121);
  ctx.stroke();

  ctx.restore();
}

export function drawOven(ctx, o, time) {
  const { w, h } = OBSTACLE_SIZE.oven;
  const x = o.x;
  const y = GROUND_Y - h;
  // Body and chimney with a wisp of smoke.
  roundRect(ctx, x, y, w, h, 7, '#3d3a38');
  ellipse(ctx, x + w - 13, y - 16 - Math.sin(time * 3 + o.x) * 2, 6, 8, 'rgba(200,200,200,0.55)');
  ctx.fillStyle = '#55504c';
  ctx.fillRect(x + w - 17, y - 8, 8, 10);
  // Glowing door window: something is already roasting in there.
  roundRect(ctx, x + 9, y + 22, w - 18, 34, 5, '#2a2725');
  const glow = ctx.createLinearGradient(0, y + 22, 0, y + 56);
  glow.addColorStop(0, '#ff9a3c');
  glow.addColorStop(1, '#e2541e');
  roundRect(ctx, x + 13, y + 26, w - 26, 26, 4, '#e2541e');
  ctx.fillStyle = glow;
  ctx.fillRect(x + 13, y + 26, w - 26, 26);
  // Dial and warning label.
  ellipse(ctx, x + 14, y + 11, 5, 5, '#cfd6da');
  ellipse(ctx, x + 30, y + 11, 5, 5, '#cfd6da');
  ctx.fillStyle = '#ffb03a';
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', x + w - 13, y + 14);
}

export function drawHayBale(ctx, o) {
  const { w, h } = OBSTACLE_SIZE.haybale;
  const x = o.x;
  const y = GROUND_Y - h;
  ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2, '#dfa92e');
  ctx.strokeStyle = '#b9821d';
  ctx.lineWidth = 3;
  for (const r of [7, 13, 19]) {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, r + 4, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 4);
  ctx.lineTo(x + 8, y + h - 4);
  ctx.moveTo(x + w - 8, y + 4);
  ctx.lineTo(x + w - 8, y + h - 4);
  ctx.stroke();
}

export function drawFence(ctx, o) {
  const { w, h } = OBSTACLE_SIZE.fence;
  const x = o.x;
  const y = GROUND_Y - h;
  ctx.fillStyle = '#a06a30';
  ctx.fillRect(x + 4, y, 10, h);
  ctx.fillRect(x + w - 14, y, 10, h);
  ctx.fillStyle = '#b57e3c';
  ctx.fillRect(x, y + 8, w, 11);
  ctx.fillRect(x, y + 30, w, 11);
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.lineTo(x + 9, y - 7);
  ctx.lineTo(x + 14, y);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w - 14, y);
  ctx.lineTo(x + w - 9, y - 7);
  ctx.lineTo(x + w - 4, y);
  ctx.closePath();
  ctx.fill();
}

export function drawKnife(ctx, o, time) {
  const bobY = Math.sin(time * 9 + o.x * 0.05) * 4;
  const y = GROUND_Y - 58 + bobY;
  ctx.save();
  ctx.translate(o.x, y);
  // Motion streaks behind the blade.
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(66, 2);
  ctx.lineTo(84, 2);
  ctx.moveTo(70, 10);
  ctx.lineTo(90, 10);
  ctx.stroke();
  // Blade: a big carving knife pointing back the way it came.
  ctx.fillStyle = '#d7dee2';
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.quadraticCurveTo(18, -4, 46, -2);
  ctx.lineTo(48, 10);
  ctx.quadraticCurveTo(24, 15, 0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#aeb8bd';
  ctx.fillRect(6, 8, 38, 3);
  // Handle.
  roundRect(ctx, 48, 1, 24, 10, 4, '#6e4520');
  ellipse(ctx, 56, 6, 2.4, 2.4, '#cfd6da');
  ellipse(ctx, 65, 6, 2.4, 2.4, '#cfd6da');
  ctx.restore();
}

export function drawCorn(ctx, c, time) {
  const x = c.x;
  const y = GROUND_Y - c.lift + Math.sin(time * 4 + c.bob) * 4;
  ctx.save();
  ctx.translate(x + 13, y);
  ctx.rotate(-0.35);
  // Husk leaves.
  ctx.fillStyle = '#5d9c3f';
  ctx.beginPath();
  ctx.moveTo(-4, 12);
  ctx.quadraticCurveTo(-14, 2, -9, -12);
  ctx.quadraticCurveTo(-3, 0, -1, 12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.quadraticCurveTo(14, 2, 9, -12);
  ctx.quadraticCurveTo(3, 0, 1, 12);
  ctx.closePath();
  ctx.fill();
  // Cob with kernel rows.
  ellipse(ctx, 0, -2, 8.5, 15, '#f7c948');
  ctx.fillStyle = '#e0a91f';
  for (let r = -10; r <= 8; r += 6) {
    for (let cx = -5; cx <= 5; cx += 5) {
      ctx.fillRect(cx - 1.6, r - 1.6, 3.2, 3.2);
    }
  }
  ctx.restore();
  // Sparkle so the eye catches it at speed.
  ctx.fillStyle = 'rgba(255, 240, 170, 0.9)';
  const s = 3 + Math.sin(time * 6 + c.bob) * 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 26, y - 14 - s);
  ctx.lineTo(x + 28, y - 14);
  ctx.lineTo(x + 26, y - 14 + s);
  ctx.lineTo(x + 24, y - 14);
  ctx.closePath();
  ctx.fill();
}
