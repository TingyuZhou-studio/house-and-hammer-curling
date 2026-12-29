// House & Hammer — game flow. You (red) against The Skip (gold) over four
// ends, six stones each per end. The team without the hammer throws first;
// the hammer passes to the team that did not score, and stays on a blank.
//
// Controls: move the mouse to place the broom, Q/E choose the turn, hold and
// release SPACE (or mouse) to set the weight and deliver, then sweep by
// wiggling the mouse ahead of your stone or holding SPACE. Sweeping makes
// the stone travel farther and curl less — exactly when it matters.
//
// Screenshot scenes: ?shot=1..4 renders fixed, rich positions of the real
// game (aiming, sweeping, scoring, title) for the entry dossier.

import { W, H, SHEET, ENDS, STONES_PER_END, TEAMS } from './config.js';
import {
  makeStone, releaseStone, stepPhysics, anyMoving, settleStones,
  scoreEnd, simulateShot, speedOf,
} from './physics.js';
import { chooseShot, SHOT_NAMES } from './ai.js';
import {
  drawRink, drawAim, drawPowerMeter, drawSpinChoice, drawSweepPrompt,
  drawOverlay, countingStoneIds,
} from './render.js';
import { initAudio, setTravelSound, clack, releaseWhoosh, endChime } from './audio.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');

const state = {
  stones: [],
  phase: 'title',        // title | aim | power | sliding | aiThink | endOver | matchEnd
  end: 1,
  hammer: 1,             // The Skip starts with last stone; you throw first
  turn: 0,
  stonesLeft: [STONES_PER_END, STONES_PER_END],
  endScores: [],
  totals: [0, 0],
  aimY: SHEET.centreY,
  spin: 1,
  power: 0.5,
  powerDir: 1,
  message: '',
  hint: '',
  countingIds: [],
  delivered: null,
  aiTimer: 0,
  sweepEnergy: 0,
  lastMouse: { x: 0, y: 0, t: 0 },
  spaceHeld: false,
  mouseDown: false,
  overlay: null,
  thrownThisEnd: 0,
};

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function say(message, hint) {
  state.message = message;
  state.hint = hint || '';
}

function startMatch() {
  state.endScores = [];
  state.totals = [0, 0];
  state.hammer = 1;
  state.end = 1;
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.stonesLeft = [STONES_PER_END, STONES_PER_END];
  state.thrownThisEnd = 0;
  state.countingIds = [];
  state.turn = 1 - state.hammer;
  beginTurn();
}

function beginTurn() {
  state.countingIds = countingStoneIds(state.stones);
  if (state.stonesLeft[0] === 0 && state.stonesLeft[1] === 0) {
    finishEnd();
    return;
  }
  if (state.turn === 0) {
    state.phase = 'aim';
    state.aimY = SHEET.centreY;
    state.power = 0.5;
    const left = state.stonesLeft[0];
    say(
      left === STONES_PER_END && state.thrownThisEnd === 0
        ? `End ${state.end}. ${state.hammer === 0 ? 'You hold the hammer — last stone is yours.' : 'The Skip holds the hammer. You throw first.'}`
        : `Your stone — ${left} left this end.`,
      'Move the mouse to place the broom · Q/E turn · hold SPACE for weight, release to deliver',
    );
  } else {
    state.phase = 'aiThink';
    state.aiTimer = 0.9;
    say('The Skip reads the house…', 'Gold stones are The Skip’s. Watch the line he picks.');
  }
}

function deliver(team, aimY, power, spin) {
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  state.stones.push(stone);
  releaseStone(stone, aimY, power, spin);
  state.delivered = stone;
  state.stonesLeft[team]--;
  state.thrownThisEnd++;
  state.phase = 'sliding';
  state.sweepEnergy = 0;
  releaseWhoosh();
}

function afterStoneRests() {
  const notes = settleStones(state.stones, state.delivered);
  state.countingIds = countingStoneIds(state.stones);
  const now = scoreEnd(state.stones);
  let note = '';
  if (notes.includes('hogged — never crossed the hog line')) note = 'Hogged! The stone never crossed the hog line and comes off.';
  else if (notes.includes('through the house')) note = 'Through the house — too much weight.';
  else if (notes.includes('out the side')) note = 'Out the side.';
  if (now.team === 0) note = note || `You sit ${now.points} — shot stone is red.`;
  else if (now.team === 1) note = note || `The Skip sits ${now.points}.`;
  else note = note || 'The house is empty.';
  state.turn = 1 - state.turn;
  if (state.stonesLeft[state.turn] === 0 && state.stonesLeft[1 - state.turn] > 0) {
    state.turn = 1 - state.turn;
  }
  beginTurn();
  if (state.phase !== 'endOver' && state.phase !== 'matchEnd') {
    const keepHint = state.hint;
    say(note, keepHint);
  }
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  const scores = [0, 0];
  if (result.team >= 0) scores[result.team] = result.points;
  state.endScores[state.end - 1] = scores;
  state.totals[0] += scores[0];
  state.totals[1] += scores[1];
  state.countingIds = result.counting.map(s => s.id);
  endChime(result.team === 0);
  // Hammer: to the team that did not score; a blank keeps it where it is.
  if (result.team === 0) state.hammer = 1;
  else if (result.team === 1) state.hammer = 0;

  if (state.end >= ENDS) {
    state.phase = 'matchEnd';
    const [a, b] = state.totals;
    const title = a > b ? 'You take the match!' : b > a ? 'The Skip takes it' : 'Honours even';
    const lines = [
      `Final score — You ${a} · The Skip ${b}`,
      a > b ? 'The hammer was yours when it mattered. The clubhouse applauds.'
        : b > a ? 'He read the ice a fraction better. Run it back?'
        : 'Four ends, nothing between you. A rematch is owed.',
    ];
    state.overlay = { title, lines, footer: 'Press ENTER or click to play again' };
    say(title, 'ENTER — new match');
    return;
  }
  state.phase = 'endOver';
  const scoredText = result.team === -1
    ? `End ${state.end} blanked — no score.`
    : result.team === 0
      ? `You score ${result.points} in end ${state.end}!`
      : `The Skip scores ${result.points} in end ${state.end}.`;
  state.overlay = {
    title: scoredText,
    lines: [
      `You ${state.totals[0]} — ${state.totals[1]} The Skip`,
      state.hammer === 0 ? 'The hammer comes to you for the next end.' : 'The Skip keeps the hammer.',
    ],
    footer: 'Press ENTER or click for the next end',
  };
  say(scoredText, 'ENTER — next end');
}

function nextEnd() {
  state.overlay = null;
  state.end++;
  startEnd();
}

// --- Input ---------------------------------------------------------------

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousemove', event => {
  const pos = canvasPos(event);
  const now = performance.now();
  const dt = Math.max(1, now - state.lastMouse.t);
  const dist = Math.hypot(pos.x - state.lastMouse.x, pos.y - state.lastMouse.y);
  // Wiggling ahead of your travelling stone is sweeping.
  if (state.phase === 'sliding' && state.turn === 0 && state.delivered && state.delivered.moving) {
    const ahead = pos.x > state.delivered.x - 30 && pos.x < state.delivered.x + 190
      && Math.abs(pos.y - state.delivered.y) < 130;
    if (ahead) state.sweepEnergy = Math.min(1, state.sweepEnergy + dist / dt * 0.55);
  }
  state.lastMouse = { x: pos.x, y: pos.y, t: now };
  if (state.phase === 'aim') {
    state.aimY = Math.max(SHEET.top + 30, Math.min(SHEET.bottom - 30, pos.y));
  }
});

function pressStart() {
  initAudio();
  if (state.phase === 'title') { state.overlay = null; startMatch(); return; }
  if (state.phase === 'endOver') { nextEnd(); return; }
  if (state.phase === 'matchEnd') { state.overlay = null; startMatch(); return; }
  if (state.phase === 'aim') {
    state.phase = 'power';
    state.power = 0.12;
    state.powerDir = 1;
  }
}

function pressEnd() {
  if (state.phase === 'power') {
    deliver(0, state.aimY, state.power, state.spin);
    say('Away she goes!', 'Sweep to carry it farther and straighten the line.');
  }
}

canvas.addEventListener('mousedown', () => { state.mouseDown = true; pressStart(); });
window.addEventListener('mouseup', () => { if (state.mouseDown) { state.mouseDown = false; pressEnd(); } });

window.addEventListener('keydown', event => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === 'q') state.spin = -1;
  if (key === 'e') state.spin = 1;
  if (key === ' ') {
    event.preventDefault();
    state.spaceHeld = true;
    pressStart();
  }
  if (key === 'enter') {
    initAudio();
    if (state.phase === 'title' || state.phase === 'matchEnd') { state.overlay = null; startMatch(); }
    else if (state.phase === 'endOver') nextEnd();
  }
});
window.addEventListener('keyup', event => {
  if (event.key === ' ') {
    state.spaceHeld = false;
    pressEnd();
  }
});

// --- Preview -------------------------------------------------------------

function aimPreview() {
  if (state.phase !== 'aim' && state.phase !== 'power') return null;
  const sim = state.stones.filter(s => s.live).map(s => ({ ...s, trail: [] }));
  const stone = makeStone(0, SHEET.hackX, SHEET.centreY);
  sim.push(stone);
  releaseStone(stone, state.aimY, state.power, state.spin);
  const path = [];
  let guard = 0;
  while (anyMoving(sim) && guard++ < 240 * 20) {
    stepPhysics(sim, 1 / 60, null);
    if (guard % 4 === 0) path.push({ x: stone.x, y: stone.y });
  }
  path.push({ x: stone.x, y: stone.y });
  return path;
}

// --- Main loop -----------------------------------------------------------

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw(now / 1000);
  requestAnimationFrame(frame);
}

function update(dt) {
  if (state.phase === 'power') {
    state.power += state.powerDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0.1) { state.power = 0.1; state.powerDir = 1; }
  }

  if (state.phase === 'aiThink') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const shot = chooseShot(state.stones, 1, {
        stonesLeftMine: state.stonesLeft[1],
        stonesLeftTheirs: state.stonesLeft[0],
        iHaveHammer: state.hammer === 1,
        stonesThrown: state.thrownThisEnd,
      });
      say(`The Skip ${SHOT_NAMES[shot.kind]}.`, 'Gold stone away…');
      deliver(1, shot.aimY, shot.power, shot.spin);
    }
  }

  if (state.phase === 'sliding') {
    state.sweepEnergy = Math.max(0, state.sweepEnergy - dt * 1.6);
    const brush = state.turn === 0
      ? Math.max(state.sweepEnergy, state.spaceHeld ? 0.85 : 0)
      : 0;
    const events = stepPhysics(state.stones, dt, s => (s === state.delivered ? brush : 0));
    for (const ev of events) clack(ev.strength);
    const fastest = Math.max(0, ...state.stones.filter(s => s.live).map(speedOf));
    setTravelSound(fastest / 430, brush);
    if (!anyMoving(state.stones)) {
      setTravelSound(0, 0);
      afterStoneRests();
    }
  }
}

function draw(time) {
  drawRink(ctx, state, time);
  if (state.phase === 'aim' || state.phase === 'power') {
    drawAim(ctx, state, aimPreview());
    drawSpinChoice(ctx, state);
    drawPowerMeter(ctx, state);
  }
  drawSweepPrompt(ctx, state, time);
  if (state.overlay) {
    drawOverlay(ctx, state.overlay.title, state.overlay.lines, state.overlay.footer);
  }
}

// --- Screenshot scenes ---------------------------------------------------
// Fixed positions of the real game, rendered by the same code, so the
// dossier screenshots show exactly what a player sees.

function placeStone(team, x, y, angle) {
  const s = makeStone(team, x, y);
  s.angle = angle || 0;
  state.stones.push(s);
  return s;
}

function baseScene() {
  state.endScores = [[2, 0], [0, 1]];
  state.totals = [2, 1];
  state.end = 3;
  state.hammer = 0;
}

function buildShotScene(n) {
  baseScene();
  if (n === '1') {
    // Aiming the last stone of the end: guards up, both colours in the
    // house, your red sitting shot, the broom set for the draw.
    placeStone(0, 905, 300, 0.4);
    placeStone(1, 940, 452, -0.7);
    placeStone(0, 1018, 330, 1.1);
    placeStone(1, 1086, 392, 0.2);
    placeStone(0, 1044, 372, -0.3);
    placeStone(1, 985, 268, 0.9);
    placeStone(0, 1120, 318, 0.5);
    placeStone(1, 1030, 438, -1.2);
    state.stonesLeft = [1, 0];
    state.turn = 0;
    state.phase = 'aim';
    state.aimY = 345;
    state.spin = 1;
    state.power = 0.40;
    state.countingIds = countingStoneIds(state.stones);
    say('Last stone of the end — draw to the button and take two.',
      'Move the mouse to place the broom · Q/E turn · hold SPACE for weight, release to deliver');
  } else if (n === '2') {
    // Mid-delivery: your stone travelling with the brush working, trail
    // polished bright behind it, take-out lined up on the gold shot stone.
    placeStone(1, 1046, 356, 0.3);
    placeStone(0, 1098, 414, -0.5);
    placeStone(1, 968, 292, 0.8);
    placeStone(0, 920, 438, 0.1);
    const travelling = placeStone(0, 742, 338, 0.6);
    travelling.moving = true;
    travelling.vx = 210; travelling.vy = 14;
    travelling.spin = 1;
    travelling.swept = 1;
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      travelling.trail.push({
        x: 300 + t * 442,
        y: 392 - Math.sin(t * 1.25) * 58 - t * 6,
        brush: t > 0.45 ? 1 : 0.25,
      });
    }
    state.delivered = travelling;
    state.stonesLeft = [2, 2];
    state.turn = 0;
    state.phase = 'sliding';
    state.countingIds = countingStoneIds(state.stones);
    say('Take-out weight, brush working — sweep to hold the line!',
      'Wiggle the mouse ahead of the stone — or hold SPACE — to sweep');
  } else if (n === '3') {
    // The end scored: two reds counting around the button, gold third.
    placeStone(0, 1040, 348, 0.4);
    placeStone(0, 1076, 382, -0.8);
    placeStone(1, 1006, 404, 0.2);
    placeStone(1, 1128, 330, 1.0);
    placeStone(0, 958, 286, -0.4);
    placeStone(1, 918, 452, 0.7);
    placeStone(0, 1152, 420, 0.9);
    placeStone(1, 1096, 292, -1.1);
    state.endScores = [[2, 0], [0, 1], [2, 0]];
    state.totals = [4, 1];
    state.stonesLeft = [0, 0];
    state.phase = 'endOver';
    state.countingIds = countingStoneIds(state.stones);
    state.overlay = {
      title: 'You score 2 in end 3!',
      lines: ['You 4 — 1 The Skip', 'The Skip keeps the hammer.'],
      footer: 'Press ENTER or click for the next end',
    };
    say('Two reds counting around the button.', 'ENTER — next end');
  } else {
    // Title over a dressed house.
    placeStone(0, 1036, 344, 0.4);
    placeStone(1, 1082, 390, -0.6);
    placeStone(0, 972, 420, 0.9);
    placeStone(1, 946, 300, 0.1);
    placeStone(0, 905, 352, -0.2);
    state.stonesLeft = [6, 6];
    state.end = 1;
    state.endScores = [];
    state.totals = [0, 0];
    state.hammer = 1;
    state.phase = 'title';
    state.countingIds = countingStoneIds(state.stones);
    state.overlay = {
      title: 'HOUSE & HAMMER',
      lines: [
        'A curling duel against The Skip — four ends, six stones each.',
        'Place the broom, choose your turn, judge the weight,',
        'then sweep your stone home. Guards, draws, take-outs,',
        'the freeze and the hammer: the whole club game.',
      ],
      footer: 'Click or press ENTER to throw the first stone',
    };
    say('Welcome to the rink.', 'Mouse aims · Q/E turn · SPACE weight and sweeping');
  }
}

if (shotScene) {
  buildShotScene(shotScene);
  draw(1.25);
} else {
  buildShotScene('4');
  requestAnimationFrame(frame);
}
