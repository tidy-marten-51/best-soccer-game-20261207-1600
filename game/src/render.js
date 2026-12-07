// Aurora Cup — everything the eye sees: the stands and crowd, the striped
// pitch with its markings and goals, the players in readable kits, the ball,
// the scoreboard, and the title / goal / full-time screens. One function,
// drawScene, paints a whole frame from the match state.

import { CONTROLS, CROWD, GOAL, HOME, AWAY, PITCH, VIEW_H, VIEW_W } from './config.js';
import { makeRng, range } from './random.js';

// The crowd dots are placed once, from a fixed seed, so every frame and every
// screenshot shows the same crowd in the same seats.
const crowdRng = makeRng(20261207);
const CROWD_DOTS = [];
for (let side = 0; side < 2; side++) {
  const top = side === 0 ? 18 : VIEW_H - 78;
  for (let i = 0; i < CROWD.cols * CROWD.rows; i++) {
    const shirt = crowdRng();
    CROWD_DOTS.push({
      x: 40 + (i % CROWD.cols) * ((VIEW_W - 80) / CROWD.cols) + range(crowdRng, -4, 4),
      y: top + Math.floor(i / CROWD.cols) * 18 + range(crowdRng, -3, 3),
      r: range(crowdRng, 3.5, 5.5),
      // Mostly neutral colours, with a few amber and teal supporters mixed in.
      color: shirt < 0.12 ? HOME.kit : shirt < 0.24 ? AWAY.kit : `hsl(${Math.floor(range(crowdRng, 0, 360))}, 45%, ${Math.floor(range(crowdRng, 55, 75))}%)`,
      phase: range(crowdRng, 0, Math.PI * 2),
      speed: range(crowdRng, 6, 11),
    });
  }
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${m}:${String(rest).padStart(2, '0')}`;
}

function drawCrowd(ctx, excitement, now) {
  ctx.fillStyle = '#12291d';
  ctx.fillRect(0, 0, VIEW_W, 108);
  ctx.fillRect(0, VIEW_H - 88, VIEW_W, 88);
  for (const dot of CROWD_DOTS) {
    const bounce = Math.sin(now * dot.speed + dot.phase) * (2 + excitement * 9);
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - Math.max(0, bounce), dot.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Advertising boards between the stands and the pitch.
  ctx.fillStyle = '#0d1f15';
  ctx.fillRect(0, 100, VIEW_W, 10);
  ctx.fillRect(0, VIEW_H - 96, VIEW_W, 10);
  ctx.fillStyle = '#e8f5e9';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A U R O R A   C U P', VIEW_W / 2, 92);
}

function drawPitch(ctx) {
  // Mown stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? PITCH.stripeA : PITCH.stripeB;
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 10, PITCH.y, PITCH.w / 10, PITCH.h);
  }
  ctx.strokeStyle = PITCH.line;
  ctx.lineWidth = 3;
  // Outer boundary.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PITCH.line;
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const bx = left ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(bx, PITCH.y + PITCH.h / 2 - 105, 150, 210);
    const sx = left ? PITCH.x : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(sx, PITCH.y + PITCH.h / 2 - 62, 62, 124);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(left ? PITCH.x + 108 : PITCH.x + PITCH.w - 108, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const midY = PITCH.y + PITCH.h / 2;
  for (const side of [0, 1]) {
    const left = side === 0;
    const gx = left ? PITCH.x : PITCH.x + PITCH.w;
    const nx = left ? gx - GOAL.depth : gx;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, nx), midY - GOAL.halfWidth, GOAL.depth, GOAL.halfWidth * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.min(gx, nx), midY - GOAL.halfWidth, GOAL.depth, GOAL.halfWidth * 2);
    // Posts and crossbar, bright white so the mouth reads at a glance.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, midY - GOAL.halfWidth);
    ctx.lineTo(gx, midY + GOAL.halfWidth);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(gx, midY - GOAL.halfWidth, 5, 0, Math.PI * 2);
    ctx.arc(gx, midY + GOAL.halfWidth, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, player, isControlled, now) {
  const team = player.team;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 11, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring, pulsing gently.
  if (isControlled) {
    const pulse = 3 + Math.sin(now * 5) * 1.2;
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 19 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    // A marker above the controlled player, so they are findable at a glance.
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - 34);
    ctx.lineTo(player.x - 7, player.y - 46);
    ctx.lineTo(player.x + 7, player.y - 46);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('YOU', player.x, player.y - 50);
  }
  // Kit: a filled circle, a darker ring, and the shirt number.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = player.keeper ? '#10231a' : '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);
  ctx.textBaseline = 'alphabetic';
  // Keepers wear gloves: a pale dot on each side.
  if (player.keeper) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(player.x - 10, player.y + 6, 3, 0, Math.PI * 2);
    ctx.arc(player.x + 10, player.y + 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  const scale = 1 + ball.z / 260;
  // The shadow stays on the pitch while the ball rises.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 8, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const y = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, y, 8 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // A black pentagon and a couple of patches, so the ball reads at speed.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(ball.x, y, 3 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 5 * scale, y - 4 * scale, 1.8 * scale, 0, Math.PI * 2);
  ctx.arc(ball.x + 5 * scale, y + 3 * scale, 1.8 * scale, 0, Math.PI * 2);
  ctx.fill();
  // A faint trail when the ball is flying, to sell its speed.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, y - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x, y);
    ctx.stroke();
  }
}

function drawScoreboard(ctx, match) {
  const w = 420;
  const h = 64;
  const x = (VIEW_W - w) / 2;
  const y = 18;
  ctx.fillStyle = 'rgba(8, 20, 14, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#e8f5e9';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd8b4';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('AURORA CUP', VIEW_W / 2, y + 17);
  // Team colours flank the score.
  ctx.fillStyle = HOME.kit;
  ctx.fillRect(x + 14, y + 28, 16, 16);
  ctx.fillStyle = AWAY.kit;
  ctx.fillRect(x + w - 30, y + 28, 16, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  const score = `${HOME.short} ${match.scoreHome}  –  ${match.scoreAway} ${AWAY.short}`;
  ctx.fillText(score, VIEW_W / 2, y + 46);
  // Clock chip, to the right of the board.
  const cw = 92;
  ctx.fillStyle = 'rgba(8, 20, 14, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x + w + 12, y, cw, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#e8f5e9';
  ctx.stroke();
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(fmtClock(match.clock), x + w + 12 + cw / 2, y + 40);
  ctx.fillStyle = '#9fd8b4';
  ctx.font = 'bold 11px system-ui, sans-serif';
  const period = match.phase === 'end' ? 'FULL TIME' : match.clock > 60 ? '1ST HALF' : '2ND HALF';
  ctx.fillText(period, x + w + 12 + cw / 2, y + 58);
}

function drawStamina(ctx, match) {
  const p = match.controlled;
  if (!p || match.phase === 'title' || match.phase === 'end') return;
  const w = 170;
  const h = 12;
  const x = 24;
  const y = VIEW_H - 78;
  ctx.fillStyle = 'rgba(8, 20, 14, 0.85)';
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 20, w + 16, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#e8f5e9';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAMINA', x, y - 6);
  ctx.fillStyle = '#1d3a2a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = p.stamina > 30 ? '#7ee787' : '#f0883e';
  ctx.fillRect(x, y, w * (p.stamina / 100), h);
  ctx.strokeStyle = '#e8f5e9';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function drawHint(ctx, match) {
  if (match.phase !== 'play') return;
  const text = 'WASD move · Shift sprint · Space shoot · X pass · Click pass/shoot · M mute';
  ctx.font = '13px system-ui, sans-serif';
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(8, 20, 14, 0.85)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 24 - w - 16, VIEW_H - 80, w + 16, 24, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(232, 245, 233, 0.95)';
  ctx.textAlign = 'right';
  ctx.fillText(text, VIEW_W - 24, VIEW_H - 63);
}

function drawBanner(ctx, title, sub, color) {
  ctx.fillStyle = 'rgba(8, 20, 14, 0.55)';
  ctx.fillRect(0, 250, VIEW_W, 170);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText(title, VIEW_W / 2, 330);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(sub, VIEW_W / 2, 380);
  }
}

function drawTitleScreen(ctx, match, now) {
  ctx.fillStyle = 'rgba(6, 16, 11, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('AURORA CUP', VIEW_W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Amber vs Teal · 5-a-side · 2-minute match', VIEW_W / 2, 258);
  ctx.fillStyle = '#9fd8b4';
  ctx.font = '20px system-ui, sans-serif';
  const lines = CONTROLS.map(([key, what]) => `${key} — ${what}`);
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_W / 2, 310 + i * 30);
  });
  const blink = Math.sin(now * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('Press ENTER to kick off', VIEW_W / 2, 590);
  }
}

function drawEndScreen(ctx, match) {
  ctx.fillStyle = 'rgba(6, 16, 11, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const homeWon = match.scoreHome > match.scoreAway;
  const draw = match.scoreHome === match.scoreAway;
  const result = draw
    ? 'A DRAW'
    : homeWon ? 'AMBER WIN!' : 'TEAL WIN!';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(`${HOME.short} ${match.scoreHome} – ${match.scoreAway} ${AWAY.short}`, VIEW_W / 2, 310);
  ctx.fillStyle = draw ? '#e8f5e9' : homeWon ? HOME.kit : AWAY.kit;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(result, VIEW_W / 2, 380);
  ctx.fillStyle = '#9fd8b4';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW_W / 2, 450);
}

// Paint one frame. `now` is seconds on the wall clock (fixed in screenshot
// mode, so the crowd and the pulse are frozen the same way every time).
export function drawScene(ctx, match, now) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#0b1f16';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawCrowd(ctx, match.excitement, now);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players, sorted so the ones lower on the pitch draw last (on top).
  const all = [...match.home.players, ...match.away.players].sort((a, b) => a.y - b.y);
  for (const p of all) drawPlayer(ctx, p, p === match.controlled && match.phase === 'play', now);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);
  drawStamina(ctx, match);
  drawHint(ctx, match);
  if (match.phase === 'goal') {
    const scorer = match.goalScorer === 'home' ? HOME : AWAY;
    drawBanner(ctx, 'GOAL!', `${scorer.name} score — ${match.scoreHome} : ${match.scoreAway}`, scorer.kit);
  } else if (match.phase === 'title') {
    drawTitleScreen(ctx, match, now);
  } else if (match.phase === 'end') {
    drawEndScreen(ctx, match);
  }
}
