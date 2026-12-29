// Stone physics: sliding with friction, curl from the turn, sweeping that
// lengthens and straightens the stone, and elastic stone-on-stone collisions
// with a whisper of tangential throw. Pure functions over plain stone
// objects so the AI can simulate candidate shots with the exact same code
// the live game steps.

import { PHYS, SHEET, STONE_R } from './config.js';

let nextId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextId++,
    team,
    x, y,
    vx: 0, vy: 0,
    spin: 0,          // -1 in-turn, +1 out-turn, set at release
    angle: 0,         // handle rotation, purely visual
    moving: false,
    live: true,       // still in play this end
    touched: false,   // has contacted another stone (hog-line rule)
    swept: 0,         // 0..1 how hard the brush is working right now
    trail: [],        // recent positions, for the brush trail
  };
}

export function cloneStones(stones) {
  return stones.map(s => ({ ...s, trail: [] }));
}

export function speedOf(s) {
  return Math.hypot(s.vx, s.vy);
}

// Release a stone from the hack toward a target line. `aimY` is where the
// broom is held at the far end; `power` is 0..1 of full weight; `spin` is
// -1, 0 or +1.
export function releaseStone(stone, aimY, power, spin) {
  const dx = SHEET.teeX - SHEET.hackX;
  const dy = aimY - SHEET.centreY;
  const len = Math.hypot(dx, dy);
  const v = PHYS.minPower + power * (PHYS.maxPower - PHYS.minPower);
  stone.x = SHEET.hackX;
  stone.y = SHEET.centreY;
  stone.vx = (dx / len) * v;
  stone.vy = (dy / len) * v;
  stone.spin = spin;
  stone.moving = true;
  stone.touched = false;
  stone.trail = [];
  return stone;
}

// Advance every live stone by dt seconds. `sweeping` is a function taking a
// stone and returning 0..1 brush intensity in front of it. Returns the list
// of collision events {a, b, strength} that happened this step, for sound.
export function stepPhysics(stones, dt, sweeping) {
  const events = [];
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    for (const s of stones) {
      if (!s.live || !s.moving) continue;
      const v = speedOf(s);
      if (v <= PHYS.stopSpeed) {
        s.vx = 0; s.vy = 0; s.moving = false;
        continue;
      }
      const brush = sweeping ? sweeping(s) : 0;
      s.swept = brush;
      const friction = PHYS.friction + (PHYS.sweptFriction - PHYS.friction) * brush;
      const curlAccel = PHYS.curl + (PHYS.sweptCurl - PHYS.curl) * brush;
      const ux = s.vx / v, uy = s.vy / v;
      // Friction opposes travel; curl pushes across it, growing as the
      // stone slows — the late break every curler plays for.
      const slowFactor = Math.min(1.6, 190 / Math.max(v, 60));
      let ax = -ux * friction;
      let ay = -uy * friction;
      ax += -uy * s.spin * curlAccel * slowFactor;
      ay += ux * s.spin * curlAccel * slowFactor;
      s.vx += ax * h;
      s.vy += ay * h;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * (0.6 + v / 220);
      if (s.trail.length === 0 || Math.hypot(s.x - s.trail[s.trail.length - 1].x, s.y - s.trail[s.trail.length - 1].y) > 7) {
        s.trail.push({ x: s.x, y: s.y, brush });
        if (s.trail.length > 90) s.trail.shift();
      }
    }
    collide(stones, events);
  }
  return events;
}

function collide(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.live) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_R * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      // Separate the overlap so stones never interpenetrate.
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      // Exchange the normal components of velocity (equal masses), keeping
      // a little tangential throw so angles play honestly.
      const van = a.vx * nx + a.vy * ny;
      const vbn = b.vx * nx + b.vy * ny;
      const rel = van - vbn;
      if (rel <= 0) continue;
      const e = PHYS.restitution;
      const impulse = ((1 + e) / 2) * rel;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      const throwKick = 0.04 * rel;
      a.vx += -ny * throwKick * Math.sign(a.spin || 1);
      a.vy += nx * throwKick * Math.sign(a.spin || 1);
      a.moving = speedOf(a) > PHYS.stopSpeed;
      b.moving = true;
      a.touched = true;
      b.touched = true;
      events.push({ a, b, strength: Math.min(1, rel / 260) });
    }
  }
}

export function anyMoving(stones) {
  return stones.some(s => s.live && s.moving);
}

// After everything rests: remove stones out of play and apply the hog-line
// rule to the stone just delivered. Returns human-readable notes.
export function settleStones(stones, delivered) {
  const notes = [];
  for (const s of stones) {
    if (!s.live) continue;
    if (s.x - STONE_R > SHEET.backX) {
      s.live = false;
      notes.push('through the house');
    } else if (s.y - STONE_R < SHEET.top || s.y + STONE_R > SHEET.bottom) {
      s.live = false;
      notes.push('out the side');
    } else if (s.x + STONE_R < SHEET.left) {
      s.live = false;
    }
  }
  if (delivered && delivered.live && !delivered.touched) {
    if (delivered.x - STONE_R < SHEET.hogX) {
      delivered.live = false;
      notes.push('hogged — never crossed the hog line');
    }
  }
  return notes;
}

// Distance from the tee, or Infinity when the stone is not counting.
export function distanceToTee(s) {
  if (!s.live) return Infinity;
  const d = Math.hypot(s.x - SHEET.teeX, s.y - SHEET.centreY);
  return d <= 172 + STONE_R ? d : Infinity;
}

// Score the end as it stands: the team owning the closest stone scores one
// for every stone closer than the opponent's best.
export function scoreEnd(stones) {
  const ranked = stones
    .map(s => ({ s, d: distanceToTee(s) }))
    .filter(r => r.d < Infinity)
    .sort((p, q) => p.d - q.d);
  if (ranked.length === 0) return { team: -1, points: 0, counting: [] };
  const team = ranked[0].s.team;
  const counting = [];
  for (const r of ranked) {
    if (r.s.team !== team) break;
    counting.push(r.s);
  }
  return { team, points: counting.length, counting };
}

// Simulate a full shot on clones; used by the AI and the aim preview.
// Returns { stones, delivered } at rest, already settled.
export function simulateShot(stones, team, aimY, power, spin) {
  const sim = cloneStones(stones.filter(s => s.live));
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  sim.push(stone);
  releaseStone(stone, aimY, power, spin);
  let guard = 0;
  while (anyMoving(sim) && guard++ < 240 * 30) {
    stepPhysics(sim, 1 / 240, null);
  }
  settleStones(sim, stone);
  return { stones: sim, delivered: stone };
}
