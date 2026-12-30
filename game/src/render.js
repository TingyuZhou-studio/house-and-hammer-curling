// Rendering: a televised club final from above. Deep blue pebble ice under
// floodlights, glossy house rings, granite stones with coloured handles,
// the players themselves on the sheet — deliverer at the hack, sweepers
// working ahead of a travelling stone, the skip holding the broom — brush
// trails that polish bright, and a broadcast scoreboard. All canvas paths,
// no images: the screenshots are the game's own code at work.

import { W, H, SHEET, RINGS, STONE_R, TEAMS, COLOURS, ENDS } from './config.js';
import { distanceToTee } from './physics.js';

let pebblePattern = null;
const DRAW_R = STONE_R + 2.5;

function makePebble(ctx) {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 160;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 160, 160);
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 1100; i++) {
    const x = rand() * 160, y = rand() * 160, r = 0.5 + rand() * 1.6;
    g.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.55)' : 'rgba(120,170,220,0.4)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Fine skate scratches in the pebble tile.
  g.strokeStyle = 'rgba(255,255,255,0.18)';
  g.lineWidth = 0.7;
  for (let i = 0; i < 26; i++) {
    const x = rand() * 160, y = rand() * 160, a = rand() * Math.PI;
    const len = 14 + rand() * 42;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }
  pebblePattern = ctx.createPattern(c, 'repeat');
}

export function drawRink(ctx, state, time) {
  if (!pebblePattern) makePebble(ctx);
  // The dark hall, lit from above.
  const hall = ctx.createRadialGradient(W / 2, -120, 200, W / 2, H / 2, 950);
  hall.addColorStop(0, '#1d3d5f');
  hall.addColorStop(0.55, '#0e2238');
  hall.addColorStop(1, '#050f1c');
  ctx.fillStyle = hall;
  ctx.fillRect(0, 0, W, H);
  drawCrowd(ctx);

  // Ice sheet: deep blue base, pebble, floodlight sheen, frost.
  ctx.save();
  roundRect(ctx, 28, 96, W - 56, 532, 18);
  ctx.clip();
  const ice = ctx.createLinearGradient(28, 96, W - 28, 628);
  ice.addColorStop(0, '#b9d9ee');
  ice.addColorStop(0.38, '#dceef8');
  ice.addColorStop(0.72, '#c8e2f2');
  ice.addColorStop(1, '#a9cde8');
  ctx.fillStyle = ice;
  ctx.fillRect(28, 96, W - 56, 532);
  ctx.fillStyle = pebblePattern;
  ctx.fillRect(28, 96, W - 56, 532);
  // Floodlight pools.
  for (const [fx, fy, fr] of [[330, 300, 340], [760, 430, 380], [1080, 330, 330]]) {
    const pool = ctx.createRadialGradient(fx, fy, 20, fx, fy, fr);
    pool.addColorStop(0, 'rgba(255,255,255,0.34)');
    pool.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(28, 96, W - 56, 532);
  }
  // Long diagonal reflections off the boards.
  ctx.save();
  ctx.translate(W / 2, 362);
  ctx.rotate(-0.32);
  for (let i = -3; i < 4; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (i % 2 === 0 ? 0.035 : 0)})`;
    ctx.fillRect(-820, i * 118, 1640, 34);
  }
  ctx.restore();
  // Cold blue vignette at the sheet edges.
  const vig = ctx.createRadialGradient(W / 2, 362, 330, W / 2, 362, 760);
  vig.addColorStop(0, 'rgba(40,90,140,0)');
  vig.addColorStop(1, 'rgba(35,85,135,0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(28, 96, W - 56, 532);

  drawLines(ctx);
  drawHouse(ctx);
  drawTrails(ctx, state);
  ctx.restore();

  // Boards: white dasher with a club stripe.
  ctx.strokeStyle = 'rgba(235,245,252,0.95)';
  ctx.lineWidth = 5;
  roundRect(ctx, 28, 96, W - 56, 532, 18);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(198,58,58,0.85)';
  ctx.lineWidth = 2;
  roundRect(ctx, 33, 101, W - 66, 522, 15);
  ctx.stroke();
  drawBoardAds(ctx);

  drawPlayers(ctx, state, time);
  drawStones(ctx, state, time);
  drawScoreboard(ctx, state);
  drawFooter(ctx, state);
}

function drawCrowd(ctx) {
  // A hint of the gallery: rows of dim heads above and below the sheet.
  let seed = 987654;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (const baseY of [86, 634]) {
    for (let x = 44; x < W - 40; x += 17) {
      const y = baseY + (rand() - 0.5) * 5;
      ctx.beginPath();
      ctx.arc(x, y, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${120 + rand() * 90},${130 + rand() * 70},${160 + rand() * 70},0.16)`;
      ctx.fill();
    }
  }
}

function drawBoardAds(ctx) {
  ctx.save();
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ads = ['HOUSE & HAMMER CURLING CLUB', '★ EST. 2026 ★', 'SWEEP HARD', '★ FOUR ENDS ★'];
  ads.forEach((text, i) => {
    const x = 210 + i * 300;
    ctx.fillStyle = i % 2 ? 'rgba(190,140,30,0.55)' : 'rgba(90,140,180,0.5)';
    ctx.fillText(text, x, 112);
    ctx.fillText(text, x, 612);
  });
  ctx.restore();
}

function drawLines(ctx) {
  ctx.strokeStyle = COLOURS.line;
  ctx.lineWidth = 2;
  line(ctx, SHEET.left - 14, SHEET.top, SHEET.right + 14, SHEET.top);
  line(ctx, SHEET.left - 14, SHEET.bottom, SHEET.right + 14, SHEET.bottom);
  ctx.save();
  ctx.setLineDash([12, 9]);
  ctx.strokeStyle = 'rgba(70,125,175,0.6)';
  ctx.lineWidth = 2.5;
  line(ctx, SHEET.left, SHEET.centreY, SHEET.right, SHEET.centreY);
  ctx.restore();
  ctx.strokeStyle = 'rgba(70,125,175,0.85)';
  ctx.lineWidth = 2.5;
  line(ctx, SHEET.teeX, SHEET.top, SHEET.teeX, SHEET.bottom);
  // Hog line in warning red with a soft glow.
  ctx.save();
  ctx.shadowColor = 'rgba(198,58,58,0.7)';
  ctx.shadowBlur = 7;
  ctx.strokeStyle = 'rgba(205,45,45,0.9)';
  ctx.lineWidth = 6;
  line(ctx, SHEET.hogX, SHEET.top, SHEET.hogX, SHEET.bottom);
  ctx.restore();
  ctx.strokeStyle = 'rgba(70,125,175,0.65)';
  ctx.lineWidth = 3;
  line(ctx, 330, SHEET.top, 330, SHEET.bottom);
  ctx.strokeStyle = 'rgba(70,125,175,0.85)';
  ctx.lineWidth = 2.5;
  line(ctx, SHEET.backX, SHEET.top, SHEET.backX, SHEET.bottom);
  // The hack.
  ctx.fillStyle = '#24425e';
  roundRect(ctx, SHEET.hackX - 28, SHEET.centreY - 32, 13, 26, 4);
  ctx.fill();
  roundRect(ctx, SHEET.hackX - 28, SHEET.centreY + 6, 13, 26, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(SHEET.hackX - 28, SHEET.centreY - 32, 13, 3);
  ctx.fillRect(SHEET.hackX - 28, SHEET.centreY + 6, 13, 3);
  label(ctx, 'HOG LINE', SHEET.hogX, SHEET.top + 18, 'rgba(165,40,40,0.9)', 12);
  label(ctx, 'BACK LINE', SHEET.backX, SHEET.bottom - 12, 'rgba(55,100,140,0.9)', 12);
  label(ctx, 'TEE LINE', SHEET.teeX, SHEET.top + 18, 'rgba(55,100,140,0.75)', 11);
}

function drawHouse(ctx) {
  // Glow under the house so it reads as the arena's heart.
  const glow = ctx.createRadialGradient(SHEET.teeX, SHEET.centreY, 40, SHEET.teeX, SHEET.centreY, 235);
  glow.addColorStop(0, 'rgba(255,255,255,0.5)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(SHEET.teeX, SHEET.centreY, 235, 0, Math.PI * 2);
  ctx.fill();

  const shades = [
    ['#4a90d9', '#1d5da8'],   // 12-foot blue
    ['#ffffff', '#d7e7f2'],   // 8-foot white
    ['#e84a4a', '#a81f1f'],   // 4-foot red
    ['#ffffff', '#dcebf5'],   // button
  ];
  RINGS.forEach((ring, i) => {
    const [hi, lo] = shades[i];
    const g = ctx.createRadialGradient(
      SHEET.teeX - ring.r * 0.35, SHEET.centreY - ring.r * 0.4, ring.r * 0.15,
      SHEET.teeX, SHEET.centreY, ring.r);
    g.addColorStop(0, hi);
    g.addColorStop(1, lo);
    ctx.beginPath();
    ctx.arc(SHEET.teeX, SHEET.centreY, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(25,60,95,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Painted edge highlight.
    ctx.beginPath();
    ctx.arc(SHEET.teeX, SHEET.centreY, ring.r - 2.5, Math.PI * 1.05, Math.PI * 1.75);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });
  // The tee cross.
  ctx.strokeStyle = '#24425e';
  ctx.lineWidth = 2.5;
  line(ctx, SHEET.teeX - 10, SHEET.centreY, SHEET.teeX + 10, SHEET.centreY);
  line(ctx, SHEET.teeX, SHEET.centreY - 10, SHEET.teeX, SHEET.centreY + 10);
}

function drawTrails(ctx, state) {
  for (const s of state.stones) {
    if (s.trail.length < 2) continue;
    for (let i = 1; i < s.trail.length; i++) {
      const p = s.trail[i - 1], q = s.trail[i];
      const age = i / s.trail.length;
      if (q.brush > 0.15) {
        ctx.strokeStyle = `rgba(255,255,255,${0.14 + 0.38 * age * q.brush})`;
        ctx.lineWidth = 34;
        ctx.lineCap = 'round';
        line(ctx, p.x, p.y, q.x, q.y);
        ctx.strokeStyle = `rgba(170,215,250,${0.35 * age})`;
        ctx.lineWidth = 2.5;
        const dx = q.x - p.x, dy = q.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        line(ctx, q.x - nx * 17, q.y - ny * 17, q.x + nx * 17, q.y + ny * 17);
      } else {
        ctx.strokeStyle = `rgba(110,165,210,${0.22 * age})`;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        line(ctx, p.x, p.y, q.x, q.y);
      }
    }
  }
}

// --- The players -----------------------------------------------------------
// Stylised figures seen from the broadcast gantry: team jacket, head, legs
// in a lunge or stride, and a broom. They sell the scene in a still frame.

function drawPlayer(ctx, x, y, team, pose, time, flip) {
  const t = TEAMS[team];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 1);
  // Shadow.
  ctx.beginPath();
  ctx.ellipse(2, 26, 20, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(25,55,85,0.35)';
  ctx.fill();
  const bob = pose === 'sweep' ? Math.sin(time * 14 + x) * 2.2 : 0;
  ctx.translate(0, bob * 0.4);
  // Legs.
  ctx.strokeStyle = '#1c2f42';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  if (pose === 'deliver') {
    line(ctx, 0, 4, -20, 22);       // trailing leg stretched back
    line(ctx, 0, 4, 14, 16);        // sliding knee bent
  } else if (pose === 'sweep') {
    const stride = Math.sin(time * 14 + x) * 7;
    line(ctx, 0, 4, -8 + stride, 24);
    line(ctx, 0, 4, 8 - stride, 24);
  } else {
    line(ctx, 0, 4, -7, 24);
    line(ctx, 0, 4, 8, 24);
  }
  // Jacket: a capsule leaning into the shot.
  const lean = pose === 'deliver' ? 0.5 : pose === 'sweep' ? 0.42 : 0.12;
  ctx.save();
  ctx.rotate(lean);
  const jacket = ctx.createLinearGradient(0, -26, 0, 8);
  jacket.addColorStop(0, t.light);
  jacket.addColorStop(0.45, t.colour);
  jacket.addColorStop(1, t.dark);
  ctx.fillStyle = jacket;
  roundRect(ctx, -9, -26, 18, 34, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-9, -8, 18, 3.5);    // chest stripe
  ctx.restore();
  // Head with team cap.
  const hx = Math.sin(lean) * 30, hy = -Math.cos(lean) * 30 + 2;
  ctx.beginPath();
  ctx.arc(hx, hy, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b98f';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy - 1.5, 8, Math.PI * 1.02, Math.PI * 2.02);
  ctx.fillStyle = t.dark;
  ctx.fill();
  ctx.fillStyle = t.colour;
  ctx.fillRect(hx + 4, hy - 4, 9, 3);  // cap brim
  // Arms + broom.
  ctx.strokeStyle = t.dark;
  ctx.lineWidth = 5;
  if (pose === 'deliver') {
    line(ctx, hx - 4, hy + 12, 26, 20);          // stone hand low
    line(ctx, hx - 6, hy + 10, -16, -2);         // broom arm back
    drawBroom(ctx, -16, -2, -34, -26);
  } else if (pose === 'sweep') {
    const sweep = Math.sin(time * 14 + x) * 9;
    line(ctx, hx - 2, hy + 12, 24 + sweep, 16);
    line(ctx, hx - 6, hy + 12, 14 + sweep, 22);
    drawBroom(ctx, 14 + sweep, 22, 38 + sweep, 30);
  } else {
    // Skip: broom planted on the ice as the target.
    line(ctx, hx - 4, hy + 12, 16, 14);
    drawBroom(ctx, 16, 14, 26, 30);
  }
  ctx.restore();
}

function drawBroom(ctx, x1, y1, x2, y2) {
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  line(ctx, x1, y1, x2, y2);
  ctx.save();
  ctx.translate(x2, y2);
  ctx.rotate(Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2);
  ctx.fillStyle = '#2e6db4';
  roundRect(ctx, -11, -3, 22, 7, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(-11, -3, 22, 2);
  ctx.restore();
}

function drawPlayers(ctx, state, time) {
  // The skip of the throwing team holds the broom beside the house.
  if (state.phase === 'aim' || state.phase === 'power' || state.phase === 'sliding') {
    drawPlayer(ctx, SHEET.teeX + 118, state.aimY - 6, state.turn, 'skip', time, true);
  }
  if (state.phase === 'aim' || state.phase === 'power') {
    // Deliverer crouched in the hack, stone in hand.
    drawPlayer(ctx, SHEET.hackX - 34, SHEET.centreY + 4, state.turn, 'deliver', time, false);
  }
  if (state.phase === 'sliding' && state.delivered) {
    // Two sweepers working ahead of the travelling stone.
    const s = state.delivered;
    const speed = Math.hypot(s.vx || 0, s.vy || 0) || 1;
    const ux = (s.vx || 1) / speed, uy = (s.vy || 0) / speed;
    const px = -uy, py = ux;
    drawPlayer(ctx, s.x + ux * 46 + px * 34, s.y + uy * 46 + py * 34, s.team, 'sweep', time, ux < 0);
    drawPlayer(ctx, s.x + ux * 58 - px * 36, s.y + uy * 58 - py * 36, s.team, 'sweep', time + 0.4, ux < 0);
  }
}

export function drawStone(ctx, s, time, highlight) {
  const team = TEAMS[s.team];
  const R = DRAW_R;
  // Contact shadow + reflection smear on the ice.
  ctx.beginPath();
  ctx.ellipse(s.x + 4, s.y + 7, R + 2, R * 0.9, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(25,55,85,0.38)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s.x, s.y + R + 6, R * 0.8, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fill();
  // Granite body with speckle.
  const body = ctx.createRadialGradient(s.x - 7, s.y - 8, 3, s.x, s.y, R + 2);
  body.addColorStop(0, '#c3d2de');
  body.addColorStop(0.45, '#7d93a6');
  body.addColorStop(0.8, '#47596a');
  body.addColorStop(1, '#2b3a47');
  ctx.beginPath();
  ctx.arc(s.x, s.y, R, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,30,45,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  let seed = (s.id || 1) * 7919 + 13;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2, d = rand() * (R - 3);
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 0.8 + rand(), 0, Math.PI * 2);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(20,35,50,0.35)';
    ctx.fill();
  }
  // Running band.
  ctx.beginPath();
  ctx.arc(s.x, s.y, R - 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(235,245,252,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Coloured top and handle, turning with the stone.
  const top = ctx.createRadialGradient(s.x - 4, s.y - 5, 2, s.x, s.y, 13);
  top.addColorStop(0, team.light);
  top.addColorStop(0.6, team.colour);
  top.addColorStop(1, team.dark);
  ctx.beginPath();
  ctx.arc(s.x, s.y, 12.5, 0, Math.PI * 2);
  ctx.fillStyle = top;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, -9.5, -1.4, 19, 5.6, 2.8);
  ctx.fill();
  ctx.fillStyle = team.dark;
  roundRect(ctx, -9.5, -3.2, 19, 5.6, 2.8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  roundRect(ctx, -9.5, -3.2, 19, 2, 1);
  ctx.fill();
  ctx.restore();
  // Specular kiss.
  ctx.beginPath();
  ctx.ellipse(s.x - 7, s.y - 9, 5.5, 3.2, -0.7, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();
  if (highlight) {
    ctx.save();
    ctx.shadowColor = 'rgba(232,185,60,0.95)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(s.x, s.y, R + 6 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,205,70,0.95)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
}

function drawStones(ctx, state, time) {
  const counting = new Set(state.countingIds || []);
  const sorted = [...state.stones].filter(s => s.live).sort((a, b) => a.y - b.y);
  for (const s of sorted) drawStone(ctx, s, time, counting.has(s.id));
  if (state.phase === 'aim' || state.phase === 'power') {
    const ghost = {
      x: SHEET.hackX, y: SHEET.centreY, team: state.turn, angle: state.spin * 0.5, id: 99,
    };
    drawStone(ctx, ghost, time, false);
  }
}

function drawScoreboard(ctx, state) {
  const bar = ctx.createLinearGradient(0, 16, 0, 82);
  bar.addColorStop(0, 'rgba(22,48,72,0.96)');
  bar.addColorStop(1, 'rgba(7,20,34,0.96)');
  ctx.fillStyle = bar;
  roundRect(ctx, 28, 16, W - 56, 66, 12);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = COLOURS.gold;
  ctx.fillRect(28, 16, 6, 66);

  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '700 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOUSE & HAMMER', 54, 41);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.8)';
  ctx.fillText('a curling duel in four ends', 54, 66);

  const gridX = 486, cellW = 46;
  ctx.textAlign = 'center';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.75)';
  for (let e = 0; e < ENDS; e++) {
    ctx.fillText(String(e + 1), gridX + e * cellW + cellW / 2, 29);
    if (e === state.end - 1 && state.phase !== 'matchEnd') {
      ctx.fillStyle = 'rgba(232,185,60,0.16)';
      roundRect(ctx, gridX + e * cellW + 2, 19, cellW - 4, 56, 7);
      ctx.fill();
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = 'rgba(210,228,244,0.75)';
    }
  }
  ctx.fillText('TOT', gridX + ENDS * cellW + 32, 29);
  TEAMS.forEach((team, t) => {
    const y = 48 + t * 22;
    ctx.beginPath();
    ctx.arc(gridX - 52, y, 8.5, 0, Math.PI * 2);
    const dot = ctx.createRadialGradient(gridX - 55, y - 3, 1, gridX - 52, y, 9);
    dot.addColorStop(0, team.light);
    dot.addColorStop(1, team.dark);
    ctx.fillStyle = dot;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke();
    ctx.font = '700 12px Georgia, serif';
    ctx.fillStyle = COLOURS.paper;
    ctx.textAlign = 'left';
    ctx.fillText(team.short, gridX - 38, y);
    ctx.textAlign = 'center';
    for (let e = 0; e < ENDS; e++) {
      const v = state.endScores[e] ? state.endScores[e][t] : null;
      ctx.font = '700 17px Georgia, serif';
      ctx.fillStyle = v ? COLOURS.paper : 'rgba(210,228,244,0.35)';
      ctx.fillText(v === null || v === undefined ? '·' : String(v), gridX + e * cellW + cellW / 2, y);
    }
    ctx.font = '700 21px Georgia, serif';
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText(String(state.totals[t]), gridX + ENDS * cellW + 32, y);
  });

  const infoX = 1006;
  ctx.textAlign = 'left';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillStyle = COLOURS.paper;
  const endText = state.phase === 'matchEnd' ? 'Match over' : `End ${state.end} of ${ENDS}`;
  ctx.fillText(endText, infoX, 35);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.9)';
  ctx.fillText(`Hammer: ${TEAMS[state.hammer].name}`, infoX, 58);
  ctx.save();
  ctx.translate(infoX + 142, 52);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(-2, 0, 4.5, 17);
  ctx.fillStyle = '#aeb9c4';
  roundRect(ctx, -10, -8, 20, 9, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(-10, -8, 20, 3);
  ctx.restore();
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < state.stonesLeft[t]; i++) {
      const x = 1180 + i * 15, y = 35 + t * 23;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      const dot = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, 6.5);
      dot.addColorStop(0, TEAMS[t].light);
      dot.addColorStop(1, TEAMS[t].dark);
      ctx.fillStyle = dot;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function drawFooter(ctx, state) {
  const bar = ctx.createLinearGradient(0, 640, 0, 704);
  bar.addColorStop(0, 'rgba(22,48,72,0.96)');
  bar.addColorStop(1, 'rgba(7,20,34,0.96)');
  ctx.fillStyle = bar;
  roundRect(ctx, 28, 640, W - 56, 64, 12);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = COLOURS.gold;
  ctx.fillRect(28, 640, 6, 64);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'italic 700 20px Georgia, serif';
  ctx.fillStyle = COLOURS.paper;
  ctx.fillText(state.message || '', 54, 663);
  ctx.font = '13.5px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.8)';
  ctx.fillText(state.hint || '', 54, 690);
}

export function drawAim(ctx, state, preview) {
  // Predicted path: glowing gold beads fading down the sheet.
  if (preview && preview.length > 1) {
    ctx.save();
    ctx.shadowColor = 'rgba(232,185,60,0.8)';
    ctx.shadowBlur = 6;
    for (let i = 0; i < preview.length; i += 2) {
      const p = preview[i];
      const fade = 1 - i / preview.length;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2 + 2.2 * fade, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,196,54,${0.25 + 0.65 * fade})`;
      ctx.fill();
    }
    ctx.restore();
    const rest = preview[preview.length - 1];
    ctx.beginPath();
    ctx.arc(rest.x, rest.y, DRAW_R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,196,54,0.9)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
    // Target reticle where the stone would rest.
    ctx.strokeStyle = 'rgba(255,196,54,0.85)';
    ctx.lineWidth = 2;
    line(ctx, rest.x - 12, rest.y, rest.x - 4, rest.y);
    line(ctx, rest.x + 4, rest.y, rest.x + 12, rest.y);
    line(ctx, rest.x, rest.y - 12, rest.x, rest.y - 4);
    line(ctx, rest.x, rest.y + 4, rest.x, rest.y + 12);
  }
}

export function drawPowerMeter(ctx, state) {
  const x = 1130, y = 640, w = 98, h = 64;
  ctx.fillStyle = 'rgba(6,18,30,0.78)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.stroke();
  ctx.font = '700 11px Georgia, serif';
  ctx.fillStyle = 'rgba(210,228,244,0.9)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WEIGHT', x + w / 2, y + 13);
  const barX = x + 12, barW = w - 24, barY = y + 24, barH = 14;
  const zones = [
    [0.10, 0.34, '#5b84a8'],
    [0.34, 0.56, '#2fae5f'],
    [0.56, 1.0, '#d63a3a'],
  ];
  for (const [from, to, colour] of zones) {
    ctx.fillStyle = colour;
    ctx.fillRect(barX + from * barW, barY, (to - from) * barW, barH);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(barX, barY, barW, 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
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
    if (active) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#ffd968');
      g.addColorStop(1, '#d9a41f');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = 'rgba(6,18,30,0.72)';
    }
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
    ctx.fillStyle = active ? 'rgba(58,44,5,0.8)' : 'rgba(210,228,244,0.75)';
    ctx.fillText(`press ${item.key}`, x + w / 2, y + 35);
  });
}

export function drawSweepPrompt(ctx, state, time) {
  if (state.phase !== 'sliding' || state.turn !== 0) return;
  const pulse = 0.8 + Math.sin(time * 6) * 0.2;
  ctx.save();
  ctx.font = '700 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text = 'SWEEP!  wiggle the mouse ahead of the stone — or hold SPACE';
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(8,24,40,0.72)';
  roundRect(ctx, W / 2 - tw / 2 - 22, 128, tw + 44, 42, 21);
  ctx.fill();
  ctx.strokeStyle = `rgba(255,205,70,${pulse})`;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = `rgba(255,232,170,${pulse})`;
  ctx.fillText(text, W / 2, 150);
  ctx.restore();
}

export function drawOverlay(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(4,12,22,0.52)';
  ctx.fillRect(0, 0, W, H);
  const bw = 660, bh = 168 + lines.length * 31;
  const bx = 80, by = (H - bh) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 10;
  const panel = ctx.createLinearGradient(0, by, 0, by + bh);
  panel.addColorStop(0, 'rgba(24,52,78,0.98)');
  panel.addColorStop(1, 'rgba(9,24,40,0.98)');
  ctx.fillStyle = panel;
  roundRect(ctx, bx, by, bw, bh, 18);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = COLOURS.gold;
  ctx.lineWidth = 2.5;
  roundRect(ctx, bx, by, bw, bh, 18);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232,185,60,0.4)';
  ctx.lineWidth = 1;
  roundRect(ctx, bx + 7, by + 7, bw - 14, bh - 14, 13);
  ctx.stroke();
  // Decorative stones flanking the title.
  drawStone(ctx, { x: bx + 52, y: by + 54, team: 0, angle: 0.4, id: 71 }, 0, false);
  drawStone(ctx, { x: bx + bw - 52, y: by + 54, team: 1, angle: -0.5, id: 72 }, 0, false);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.shadowColor = 'rgba(232,185,60,0.55)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLOURS.gold;
  ctx.font = '700 43px Georgia, serif';
  ctx.fillText(title, bx + bw / 2, by + 56);
  ctx.restore();
  // Gold rule under the title.
  ctx.fillStyle = 'rgba(232,185,60,0.8)';
  ctx.fillRect(bx + bw / 2 - 90, by + 86, 180, 2.5);
  ctx.font = '19.5px Georgia, serif';
  ctx.fillStyle = COLOURS.paper;
  lines.forEach((text, i) => ctx.fillText(text, bx + bw / 2, by + 118 + i * 31));
  if (footer) {
    ctx.font = 'italic 700 16.5px Georgia, serif';
    ctx.fillStyle = '#ffd968';
    ctx.fillText(footer, bx + bw / 2, by + bh - 30);
  }
}

export function countingStoneIds(stones) {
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
