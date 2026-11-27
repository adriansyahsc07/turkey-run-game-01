// Gobble & Run — the world simulation: turkey physics, the chasing farmer,
// obstacle and corn spawning, collisions and scoring. Pure logic with no DOM
// access, so the same module can be stepped by a test harness under Node.

export const GOAL_METRES = 1000;
export const GROUND_Y = 500;

const GRAVITY = 2600;
const JUMP_VELOCITY = -1040;
const FAST_FALL = 3400;

export const OBSTACLE_KINDS = ['oven', 'haybale', 'fence', 'knife'];

// Sizes (width, height) of each obstacle's body, in canvas pixels.
export const OBSTACLE_SIZE = {
  oven: { w: 62, h: 74 },
  haybale: { w: 58, h: 46 },
  fence: { w: 66, h: 52 },
  knife: { w: 74, h: 20 },
};

function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed = 20261126) {
    this.rand = mulberry(seed);
    this.reset();
  }

  reset() {
    this.metres = 0;
    this.score = 0;
    this.corn = 0;
    this.cornStreak = 0;
    this.speed = 265; // px per second the world scrolls past
    this.turkey = {
      x: 210,
      y: GROUND_Y,
      vy: 0,
      ducking: false,
      grounded: true,
      runPhase: 0,
      invulnerableUntil: 0,
      stumbleFlash: 0,
    };
    this.farmerGap = 130; // pixels of daylight between farmer and turkey
    this.time = 0;
    this.obstacles = [];
    this.cobs = [];
    this.nextSpawnIn = 340; // px of travel until the next obstacle
    this.nextCornIn = 190;
    this.outcome = null; // null | 'caught' | 'escaped'
  }

  get farmerX() {
    return this.turkey.x - this.farmerGap - 58;
  }

  jump() {
    const t = this.turkey;
    if (this.outcome) return false;
    if (t.grounded) {
      t.vy = JUMP_VELOCITY;
      t.grounded = false;
      t.ducking = false;
      return true;
    }
    return false;
  }

  setDuck(down) {
    const t = this.turkey;
    t.ducking = down && t.grounded;
    if (down && !t.grounded) t.vy += FAST_FALL * 0.016; // slam down sooner
  }

  // The turkey's hit box, smaller while ducking (that is how it slips
  // under the flying carving knives).
  turkeyBox() {
    const t = this.turkey;
    if (t.ducking) return { x: t.x - 32, y: t.y - 28, w: 70, h: 28 };
    // The box ends a few px above the feet line: skimming an obstacle's
    // top corner by a feather's width counts as clearing it.
    return { x: t.x - 27, y: t.y - 56, w: 56, h: 48 };
  }

  // Hit boxes are deliberately a little smaller than the drawings:
  // brushing a corner should look close, not cost a stumble.
  obstacleBox(o) {
    const s = OBSTACLE_SIZE[o.kind];
    if (o.kind === 'knife') {
      // The knife flies at standing-turkey head height.
      return { x: o.x + 5, y: GROUND_Y - 56, w: s.w - 10, h: s.h };
    }
    return { x: o.x + 7, y: GROUND_Y - s.h + 8, w: s.w - 14, h: s.h - 8 };
  }

  spawnObstacle() {
    const roll = this.rand();
    const kind = roll < 0.3 ? 'oven' : roll < 0.55 ? 'haybale' : roll < 0.78 ? 'fence' : 'knife';
    this.obstacles.push({ kind, x: 1010, passed: false });
    const crowding = Math.min(170, this.metres * 0.09);
    this.nextSpawnIn = 360 + this.rand() * 300 - crowding;
  }

  spawnCorn() {
    // Corn comes in little arcs of three: two low, one to jump for.
    const high = this.rand() < 0.45;
    for (let i = 0; i < 3; i++) {
      const lift = high ? (i === 1 ? 118 : 78) : 26;
      this.cobs.push({ x: 1010 + i * 52, lift, taken: false, bob: this.rand() * 6 });
    }
    this.nextCornIn = 420 + this.rand() * 420;
  }

  stumble() {
    const t = this.turkey;
    t.invulnerableUntil = this.time + 1.6;
    t.stumbleFlash = 0.45;
    this.farmerGap -= 40;
    this.cornStreak = 0;
    if (this.farmerGap <= 4) {
      this.farmerGap = 0;
      this.outcome = 'caught';
    }
    return true;
  }

  step(dt) {
    if (this.outcome) return;
    this.time += dt;
    const t = this.turkey;

    // The run gets faster the further the turkey gets.
    this.speed = 265 + Math.min(215, this.metres * 0.34);
    const travel = this.speed * dt;
    this.metres += travel / 46; // 46 px of scroll ≈ 1 metre
    this.score = Math.floor(this.metres) + this.corn * 25;

    // Farmer pressure: he gains slowly late in the run, and corn gives
    // the turkey a second wind that opens the gap again.
    if (this.metres > 380) this.farmerGap -= dt * 2.1;
    if (this.farmerGap <= 0) {
      this.farmerGap = 0;
      this.outcome = 'caught';
      return;
    }

    // Turkey vertical physics.
    if (!t.grounded) {
      t.vy += GRAVITY * dt;
      t.y += t.vy * dt;
      if (t.y >= GROUND_Y) {
        t.y = GROUND_Y;
        t.vy = 0;
        t.grounded = true;
      }
    }
    t.runPhase += dt * (this.speed / 26);
    if (t.stumbleFlash > 0) t.stumbleFlash -= dt;

    // Spawning.
    this.nextSpawnIn -= travel;
    if (this.nextSpawnIn <= 0) this.spawnObstacle();
    this.nextCornIn -= travel;
    if (this.nextCornIn <= 0) this.spawnCorn();

    // Obstacles scroll, collide, and score a dodge bonus when cleared.
    const box = this.turkeyBox();
    for (const o of this.obstacles) {
      o.x -= travel;
      const ob = this.obstacleBox(o);
      const hit = box.x < ob.x + ob.w && box.x + box.w > ob.x && box.y < ob.y + ob.h && box.y + box.h > ob.y;
      if (hit && this.time >= t.invulnerableUntil) {
        if (this.stumble()) return;
      }
      if (!o.passed && o.x + OBSTACLE_SIZE[o.kind].w < t.x - 30) {
        o.passed = true;
        this.score += 10;
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x > -120);

    // Corn pickup.
    for (const c of this.cobs) {
      c.x -= travel;
      if (c.taken) continue;
      const cx = c.x + 13;
      const cy = GROUND_Y - c.lift;
      if (Math.abs(cx - t.x) < 44 && cy > box.y - 14 && cy < box.y + box.h + 14) {
        c.taken = true;
        this.corn += 1;
        this.cornStreak += 1;
        this.farmerGap = Math.min(150, this.farmerGap + 7);
      }
    }
    this.cobs = this.cobs.filter((c) => !c.taken && c.x > -60);

    if (this.metres >= GOAL_METRES) {
      this.metres = GOAL_METRES;
      this.outcome = 'escaped';
    }
  }
}
