// The Skip: an AI opponent that reads the house the way a club skip does.
// It enumerates candidate shots — draws to spots in the house, guards in
// front, take-outs on exposed stones, freezes behind cover — simulates each
// with the real physics, and values the resulting position: points it would
// score now, stones buried behind guards, the hammer still to come, and a
// small preference for keeping the house clean when it holds last stone.
// A touch of execution error keeps it human; the error shrinks as the end
// goes on, so the last stones are its best.

import { SHEET } from './config.js';
import { scoreEnd, simulateShot, distanceToTee } from './physics.js';

function evaluate(stones, team, stonesLeftMine, stonesLeftTheirs, iHaveHammer) {
  const foe = 1 - team;
  const now = scoreEnd(stones);
  let value = 0;
  if (now.team === team) value += now.points * 10;
  else if (now.team === foe) value -= now.points * 10;

  for (const s of stones) {
    if (!s.live) continue;
    const d = distanceToTee(s);
    if (d === Infinity) {
      // A guard in front of the house is worth something; a stone in the
      // wings is mostly decoration.
      const inFront = s.x > SHEET.hogX && s.x < SHEET.teeX - 150 && Math.abs(s.y - SHEET.centreY) < 120;
      if (inFront) value += s.team === team ? 1.6 : -1.6;
      continue;
    }
    // Closer is better, with a premium for shot stone and for being buried
    // on the centre line where a take-out has to thread the guards.
    const closeness = Math.max(0, 1 - d / 190);
    const buried = Math.abs(s.y - SHEET.centreY) < 46 && s.x < SHEET.teeX ? 1.4 : 0;
    const w = closeness * closeness * 6 + buried;
    value += s.team === team ? w : -w;
  }

  // With the hammer, a blank end keeps last stone: prefer not to score one
  // cheap point early. Without it, force them to one.
  if (iHaveHammer && stonesLeftMine <= 1 && now.team === team && now.points === 1) value -= 2.5;
  if (!iHaveHammer && now.team === foe && now.points >= 2) value -= 3;
  value += (stonesLeftMine - stonesLeftTheirs) * 0.15;
  return value;
}

function candidates(stones, team) {
  const foe = 1 - team;
  const list = [];
  const tee = SHEET.centreY;
  // Draws: to the button, to the four-foot edges, behind guards.
  for (const aimOffset of [-70, -38, -16, 0, 16, 38, 70]) {
    for (const power of [0.34, 0.38, 0.42, 0.46]) {
      for (const spin of [-1, 1]) list.push({ aimY: tee + aimOffset, power, spin, kind: 'draw' });
    }
  }
  // Guards: short stones on the centre line and the wings.
  for (const aimOffset of [-55, -25, 0, 25, 55]) {
    for (const power of [0.24, 0.28, 0.32]) {
      for (const spin of [-1, 1]) list.push({ aimY: tee + aimOffset, power, spin, kind: 'guard' });
    }
  }
  // Take-outs and runbacks on every opposing stone in or near the house.
  for (const s of stones) {
    if (!s.live || s.team !== foe) continue;
    if (s.x < SHEET.hogX - 40) continue;
    const aimY = tee + (s.y - tee) * ((SHEET.teeX - SHEET.hackX) / Math.max(1, s.x - SHEET.hackX));
    for (const power of [0.66, 0.76, 0.86, 0.96]) {
      for (const spin of [-1, 1]) {
        for (const nudge of [-14, 0, 14]) {
          list.push({ aimY: aimY + nudge, power, spin, kind: 'takeout' });
        }
      }
    }
    // The freeze: soft weight to sit right on top of their stone.
    for (const power of [0.38, 0.42, 0.46]) {
      list.push({ aimY, power, spin: s.y >= tee ? -1 : 1, kind: 'freeze' });
    }
  }
  // Peel our own guard away when it only helps them.
  for (const s of stones) {
    if (!s.live || s.team !== team) continue;
    if (distanceToTee(s) !== Infinity) continue;
    const aimY = tee + (s.y - tee) * ((SHEET.teeX - SHEET.hackX) / Math.max(1, s.x - SHEET.hackX));
    list.push({ aimY, power: 0.9, spin: 1, kind: 'peel' });
    list.push({ aimY, power: 0.9, spin: -1, kind: 'peel' });
  }
  return list;
}

// Choose a shot. `context`: { stonesLeftMine, stonesLeftTheirs, iHaveHammer,
// stonesThrown } — execution error is applied to the chosen shot, not the
// evaluation, exactly like a real delivery.
export function chooseShot(stones, team, context, rng) {
  const rand = rng || Math.random;
  let best = null;
  let bestValue = -Infinity;
  for (const cand of candidates(stones, team)) {
    const { stones: after } = simulateShot(stones, team, cand.aimY, cand.power, cand.spin);
    let value = evaluate(after, team, context.stonesLeftMine, context.stonesLeftTheirs, context.iHaveHammer);
    // A whisper of variety so identical houses do not always draw the
    // identical stone.
    value += rand() * 0.35;
    if (cand.kind === 'takeout') value += 0.2;
    if (value > bestValue) {
      bestValue = value;
      best = cand;
    }
  }
  // Execution error: bigger early, ice-read by the last stones.
  const errScale = Math.max(0.35, 1 - context.stonesThrown * 0.09);
  const aimError = (rand() + rand() - 1) * 26 * errScale;
  const powerError = (rand() + rand() - 1) * 0.035 * errScale;
  return {
    aimY: best.aimY + aimError,
    power: Math.min(1, Math.max(0.05, best.power + powerError)),
    spin: best.spin,
    kind: best.kind,
  };
}

export const SHOT_NAMES = {
  draw: 'calls the draw',
  guard: 'puts up a guard',
  takeout: 'calls the take-out',
  freeze: 'freezes onto yours',
  peel: 'peels the guard',
};
