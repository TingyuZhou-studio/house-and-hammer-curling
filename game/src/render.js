// Rendering: the whole rink from above. Pebble-textured ice with a soft
// vignette, the house rings, painted lines, granite stones with coloured
// handles and a specular kiss, brush trails that fade as the frost settles,
// and a club scoreboard across the top. Everything is drawn with canvas
// paths — no images — so the screenshots are the game's own code at work.

import { W, H, SHEET, RINGS, STONE_R, TEAMS, COLOURS, ENDS } from './config.js';
import { distanceToTee } from './physics.js';

let pebblePattern = null;

function makePebble(ctx) {
  const c = document.createElement('canvas');
  c.width = 140; c.height = 140;
  const g = c.getContext('2d');
  g.fillStyle = COLOURS.ice;
  g.fillRect(0, 0, 140, 140);
  // Deterministic pseudo-random pebble so the ice never shimmers.
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 900; i++) {
    const x = rand() * 140, y = rand() * 140, r = 0.6 + rand() * 1.5;
    g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(150,185,215,0.35)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  pebblePattern = ctx.createPattern(c, 'repeat');
}

export function drawRink(ctx, state, time) {
  if (!pebblePattern) makePebble(ctx);
  // Boards and the dark hall beyond.
  const hall = ctx.createLinearGradient(0, 0, 0, H);
  hall.addColorStop(0, '#10243a');
  hall.addColorStop(1, '#081523');
  ctx.fillStyle = hall;
  ctx.fillRect(0, 0, W, H);

  // Ice sheet with rounded corners.
  ctx.save();
  roundRect(ctx, 28, 96, W - 56, 532, 18);
  ctx.clip();
  ctx.fillStyle = pebblePattern;
  ctx.fillRect(28, 96, W - 56, 532);
  const sheen = ctx.createLinearGradient(0, 96, W, 628);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(90,140,185,0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(28, 96, W - 56, 532);
  drawLines(ctx);
  drawHouse(ctx);
  drawTrails(ctx, state);
  ctx.restore();

  ctx.strokeStyle = 'rgba(160,205,240,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, 28, 96, W - 56, 532, 18);
  ctx.stroke();

  drawStones(ctx, state, time);
  drawScoreboard(ctx, state);
  drawFooter(ctx, state);
}

function drawLines(ctx) {
  ctx.strokeStyle = COLOURS.line;
  ctx.lineWidth = 2;
  // Side lines.
  line(ctx, SHEET.left - 14, SHEET.top, SHEET.right + 14, SHEET.top);
  line(ctx, SHEET.left - 14, SHEET.bottom, SHEET.right + 14, SHEET.bottom);
  // Centre line, dashed through the house.
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(90,140,180,0.55)';
  line(ctx, SHEET.left, SHEET.centreY, SHEET.right, SHEET.centreY);
  ctx.restore();
  // Tee line.
  ctx.strokeStyle = 'rgba(90,140,180,0.8)';
  line(ctx, SHEET.teeX, SHEET.top, SHEET.teeX, SHEET.bottom);
  // Hog lines, the far one in warning red.
  ctx.strokeStyle = 'rgba(198,58,58,0.75)';
  ctx.lineWidth = 5;
  line(ctx, SHEET.hogX, SHEET.top, SHEET.hogX, SHEET.bottom);
  ctx.strokeStyle = 'rgba(90,140,180,0.6)';
  ctx.lineWidth = 3;
  line(ctx, 330, SHEET.top, 330, SHEET.bottom);
  // Back line.
  ctx.strokeStyle = 'rgba(90,140,180,0.8)';
  ctx.lineWidth = 2;
  line(ctx, SHEET.backX, SHEET.top, SHEET.backX, SHEET.bottom);
  // The hack: two rubber footholds.
  ctx.fillStyle = '#33506b';
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY - 30, 12, 24, 4);
  ctx.fill();
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY + 6, 12, 24, 4);
  ctx.fill();
  label(ctx, 'HOG LINE', SHEET.hogX, SHEET.top + 16, 'rgba(150,50,50,0.8)', 11);
  label(ctx, 'BACK LINE', SHEET.backX, SHEET.bottom - 10, 'rgba(70,110,145,0.85)', 11);
}

function drawHouse(ctx) {
  for (const ring of RINGS) {
    ctx.beginPath();
    ctx.arc(SHEET.teeX, SHEET.centreY, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,80,115,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // The tee: a small cross at the button's heart.
  ctx.strokeStyle = '#33506b';
  ctx.lineWidth = 2;
  line(ctx, SHEET.teeX - 9, SHEET.centreY, SHEET.teeX + 9, SHEET.centreY);
  line(ctx, SHEET.teeX, SHEET.centreY - 9, SHEET.teeX, SHEET.centreY + 9);
}

function drawTrails(ctx, state) {
  // Brush trails: a swept path is polished ice — brighter, with the
  // broom's fan marks across it. Plain travel leaves a faint groove.
  for (const s of state.stones) {
    if (s.trail.length < 2) continue;
    for (let i = 1; i < s.trail.length; i++) {
      const p = s.trail[i - 1], q = s.trail[i];
      const age = i / s.trail.length;
      if (q.brush > 0.15) {
        ctx.strokeStyle = `rgba(255,255,255,${0.10 + 0.30 * age * q.brush})`;
        ctx.lineWidth = 30;
        ctx.lineCap = 'round';
        line(ctx, p.x, p.y, q.x, q.y);
        ctx.strokeStyle = `rgba(190,220,245,${0.25 * age})`;
        ctx.lineWidth = 2;
        const dx = q.x - p.x, dy = q.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        line(ctx, q.x - nx * 15, q.y - ny * 15, q.x + nx * 15, q.y + ny * 15);
      } else {
        ctx.strokeStyle = `rgba(140,180,215,${0.16 * age})`;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        line(ctx, p.x, p.y, q.x, q.y);
      }
    }
  }
}

export function drawStone(ctx, s, time, highlight) {
  const team = TEAMS[s.team];
  // Shadow.
  ctx.beginPath();
  ctx.ellipse(s.x + 3, s.y + 5, STONE_R, STONE_R * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(30,60,90,0.30)';
  ctx.fill();
  // Granite body.
  const body = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#9fb2c0');
  body.addColorStop(0.55, '#5d7182');
  body.addColorStop(1, '#33424f');
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,35,50,0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Running band.
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R - 4.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(230,240,248,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Coloured top and handle, turning with the stone.
  const top = ctx.createRadialGradient(s.x - 3, s.y - 4, 2, s.x, s.y, 11);
  top.addColorStop(0, team.light);
  top.addColorStop(1, team.colour);
  ctx.beginPath();
  ctx.arc(s.x, s.y, 10.5, 0, Math.PI * 2);
  ctx.fillStyle = top;
  ctx.fill();
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.fillStyle = team.dark;
  roundRect(ctx, -8.5, -2.6, 17, 5.2, 2.6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, -8.5, -2.6, 17, 1.8, 0.9);
  ctx.fill();
  ctx.restore();
  if (highlight) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, STONE_R + 5 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(232,185,60,0.9)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function drawStones(ctx, state, time) {
  const counting = new Set(state.countingIds || []);
  const sorted = [...state.stones].filter(s => s.live).sort((a, b) => a.y - b.y);
  for (const s of sorted) drawStone(ctx, s, time, counting.has(s.id));
  // The stone about to be delivered waits at the hack.
  if (state.phase === 'aim' || state.phase === 'power') {
    const ghost = {
      x: SHEET.hackX, y: SHEET.centreY, team: state.turn, angle: state.spin * 0.5,
    };
    drawStone(ctx, ghost, time, false);
  }
}

function drawScoreboard(ctx, state) {
  ctx.fillStyle = COLOURS.panel;
  roundRect(ctx, 28, 16, W - 56, 66, 12);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '700 25px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOUSE & HAMMER', 52, 42);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.75)';
  ctx.fillText('a curling duel in four ends', 52, 66);

  // End-by-end grid.
  const gridX = 470, cellW = 44;
  ctx.textAlign = 'center';
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.7)';
  for (let e = 0; e < ENDS; e++) {
    ctx.fillText(String(e + 1), gridX + e * cellW + cellW / 2, 30);
    if (e === state.end - 1 && state.phase !== 'matchEnd') {
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 1.5;
      roundRect(ctx, gridX + e * cellW + 3, 20, cellW - 6, 54, 6);
      ctx.stroke();
    }
  }
  ctx.fillText('TOT', gridX + ENDS * cellW + 30, 30);
  TEAMS.forEach((team, t) => {
    const y = 48 + t * 22;
    ctx.beginPath();
    ctx.arc(gridX - 26, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = team.colour;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.stroke();
    for (let e = 0; e < ENDS; e++) {
      const v = state.endScores[e] ? state.endScores[e][t] : null;
      ctx.font = '700 16px Georgia, serif';
      ctx.fillStyle = v ? COLOURS.paper : 'rgba(210,228,244,0.35)';
      ctx.fillText(v === null || v === undefined ? '·' : String(v), gridX + e * cellW + cellW / 2, y);
    }
    ctx.font = '700 19px Georgia, serif';
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText(String(state.totals[t]), gridX + ENDS * cellW + 30, y);
  });

  // End, hammer, stones remaining.
  const infoX = 1010;
  ctx.textAlign = 'left';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = COLOURS.paper;
  const endText = state.phase === 'matchEnd' ? 'Match over' : `End ${state.end} of ${ENDS}`;
  ctx.fillText(endText, infoX, 36);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.85)';
  const hammerTeam = TEAMS[state.hammer];
  ctx.fillText(`Hammer: ${hammerTeam.name}`, infoX, 58);
  // Hammer icon.
  ctx.save();
  ctx.translate(infoX + 140, 52);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(-2, 0, 4, 16);
  ctx.fillStyle = '#8d99a6';
  roundRect(ctx, -9, -7, 18, 8, 2);
  ctx.fill();
  ctx.restore();
  // Stones left, as little dots.
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < state.stonesLeft[t]; i++) {
      ctx.beginPath();
      ctx.arc(1176 + i * 15, 36 + t * 22, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = TEAMS[t].colour;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function drawFooter(ctx, state) {
  ctx.fillStyle = COLOURS.panel;
  roundRect(ctx, 28, 640, W - 56, 64, 12);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = COLOURS.paper;
  ctx.fillText(state.message || '', 52, 664);
  ctx.font = '13.5px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.75)';
  ctx.fillText(state.hint || '', 52, 690);
}

export function drawAim(ctx, state, preview) {
  // The broom: where the skip holds the target.
  const bx = SHEET.teeX + 30, by = state.aimY;
  ctx.save();
  ctx.strokeStyle = 'rgba(18,40,60,0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  line(ctx, bx + 26, by - 44, bx, by);
  ctx.fillStyle = TEAMS[state.turn].colour;
  ctx.beginPath();
  ctx.moveTo(bx - 4, by);
  ctx.lineTo(bx + 16, by - 12);
  ctx.lineTo(bx + 16, by + 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Predicted path at the chosen weight, dotted, fading with distance.
  if (preview && preview.length > 1) {
    for (let i = 0; i < preview.length; i += 2) {
      const p = preview[i];
      const fade = 1 - i / preview.length;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(18,60,100,${0.15 + 0.5 * fade})`;
      ctx.fill();
    }
    const rest = preview[preview.length - 1];
    ctx.beginPath();
    ctx.arc(rest.x, rest.y, STONE_R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(18,60,100,0.55)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawPowerMeter(ctx, state) {
  const x = 1130, y = 640, w = 98, h = 64;
  ctx.fillStyle = 'rgba(6,18,30,0.65)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.stroke();
  ctx.font = '11px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.8)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WEIGHT', x + w / 2, y + 13);
  // Zones: guard, draw, hit.
  const barX = x + 12, barW = w - 24, barY = y + 24, barH = 14;
  const zones = [
    [0.10, 0.34, '#5b84a8', 'guard'],
    [0.34, 0.56, '#3f9e63', 'draw'],
    [0.56, 1.0, '#c63a3a', 'hit'],
  ];
  for (const [from, to, colour] of zones) {
    ctx.fillStyle = colour;
    ctx.fillRect(barX + from * barW, barY, (to - from) * barW, barH);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(barX, barY, barW, barH);
  const px = barX + state.power * barW;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(px, barY - 5);
  ctx.lineTo(px - 5, barY - 12);
  ctx.lineTo(px + 5, barY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(px - 1.5, barY - 5, 3, barH + 10);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = COLOURS.paper;
  const zoneName = state.power < 0.34 ? 'guard weight' : state.power < 0.56 ? 'draw weight' : 'take-out weight';
  ctx.fillText(zoneName, x + w / 2, y + 52);
}

export function drawSpinChoice(ctx, state) {
  const labels = [
    { spin: -1, text: '◐ in-turn', key: 'Q' },
    { spin: 1, text: '◑ out-turn', key: 'E' },
  ];
  labels.forEach((item, i) => {
    const x = 880 + i * 122, y = 648, w = 112, h = 48;
    const active = state.spin === item.spin;
    ctx.fillStyle = active ? 'rgba(232,185,60,0.92)' : 'rgba(6,18,30,0.65)';
    roundRect(ctx, x, y, w, h, 9);
    ctx.fill();
    ctx.strokeStyle = active ? '#fff2cf' : COLOURS.panelEdge;
    ctx.stroke();
    ctx.fillStyle = active ? '#3a2c05' : COLOURS.paper;
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.text, x + w / 2, y + 17);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = active ? 'rgba(58,44,5,0.75)' : 'rgba(210,228,244,0.7)';
    ctx.fillText(`press ${item.key}`, x + w / 2, y + 35);
  });
}

export function drawSweepPrompt(ctx, state, time) {
  if (state.phase !== 'sliding' || state.turn !== 0) return;
  const pulse = 0.75 + Math.sin(time * 6) * 0.25;
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.strokeStyle = 'rgba(10,30,50,0.8)';
  ctx.lineWidth = 4;
  const text = 'SWEEP!  wiggle the mouse ahead of the stone — or hold SPACE';
  ctx.strokeText(text, W / 2, 150);
  ctx.fillText(text, W / 2, 150);
}

export function drawOverlay(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(6,16,28,0.45)';
  ctx.fillRect(0, 0, W, H);
  const bw = 640, bh = 150 + lines.length * 30;
  const bx = 90, by = (H - bh) / 2;
  ctx.fillStyle = 'rgba(13,32,50,0.96)';
  roundRect(ctx, bx, by, bw, bh, 16);
  ctx.fill();
  ctx.strokeStyle = COLOURS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText(title, bx + bw / 2, by + 52);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = COLOURS.paper;
  lines.forEach((text, i) => ctx.fillText(text, bx + bw / 2, by + 104 + i * 30));
  if (footer) {
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillStyle = 'rgba(210,228,244,0.85)';
    ctx.fillText(footer, bx + bw / 2, by + bh - 28);
  }
}

export function countingStoneIds(stones) {
  // Recompute who is counting for the gold highlight, without importing a
  // cycle: closest team wins, stones better than the foe's best count.
  const ranked = stones
    .map(s => ({ s, d: distanceToTee(s) }))
    .filter(r => r.d < Infinity)
    .sort((a, b) => a.d - b.d);
  if (!ranked.length) return [];
  const team = ranked[0].s.team;
  const ids = [];
  for (const r of ranked) {
    if (r.s.team !== team) break;
    ids.push(r.s.id);
  }
  return ids;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function label(ctx, text, x, y, colour, size) {
  ctx.save();
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}
