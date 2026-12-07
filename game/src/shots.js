// Aurora Cup — the fixed screenshot scenes. Each one builds a match state by
// hand (score, clock, where everyone stands, where the ball is) so a screenshot
// shows the game at its best and most complete, the same way on every load.
// The names match shots.json: start, play, goal, end.

import { PITCH } from './config.js';
import { makeRng, range } from './random.js';
import { resetPositions } from './world.js';

// Nudge every outfield player a little off their formation spot, so a scene
// looks like a match in progress rather than a team photo.
function scatter(match, rng, amount) {
  for (const team of [match.home, match.away]) {
    for (const p of team.players) {
      if (p.keeper) continue;
      p.x = p.homeX + range(rng, -amount, amount);
      p.y = p.homeY + range(rng, -amount, amount);
    }
  }
}

export function applyShot(match, name, seed) {
  const rng = makeRng(seed || 1);
  resetPositions(match);
  match.excitement = 0.12;
  match.message = '';
  if (name === 'start') {
    match.phase = 'title';
    match.scoreHome = 0;
    match.scoreAway = 0;
    match.clock = 120;
    return;
  }
  if (name === 'play') {
    match.phase = 'play';
    match.scoreHome = 1;
    match.scoreAway = 0;
    match.clock = 72;
    scatter(match, rng, 55);
    // Amber are building an attack: their midfielder has the ball just
    // outside the teal box, a team-mate is making a run, teal are pressing.
    const carrier = match.home.players[3];
    carrier.x = PITCH.x + PITCH.w * 0.78;
    carrier.y = PITCH.y + PITCH.h * 0.42;
    match.ball.owner = carrier;
    carrier.hasBall = true;
    match.ball.x = carrier.x;
    match.ball.y = carrier.y;
    match.controlled = carrier;
    match.home.players[4].x = PITCH.x + PITCH.w * 0.86;
    match.home.players[4].y = PITCH.y + PITCH.h * 0.68;
    match.away.players[2].x = carrier.x - 42;
    match.away.players[2].y = carrier.y + 30;
    match.away.players[3].x = carrier.x + 30;
    match.away.players[3].y = carrier.y - 64;
    return;
  }
  if (name === 'goal') {
    match.phase = 'goal';
    match.phaseTimer = 0.9;
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.clock = 34;
    match.goalScorer = 'home';
    match.excitement = 1;
    scatter(match, rng, 40);
    // The ball is in the back of the teal net; the scorer and a team-mate
    // are celebrating in front of it, the keeper is on the ground.
    const scorer = match.home.players[4];
    scorer.x = PITCH.x + PITCH.w - 170;
    scorer.y = PITCH.y + PITCH.h * 0.44;
    match.home.players[3].x = scorer.x - 70;
    match.home.players[3].y = scorer.y + 60;
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.w + 14;
    match.ball.y = PITCH.y + PITCH.h / 2 - 8;
    match.ball.z = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.controlled = scorer;
    const keeper = match.away.players[0];
    keeper.x = PITCH.x + PITCH.w - 60;
    keeper.y = PITCH.y + PITCH.h / 2 + 74;
    return;
  }
  // 'end' and anything unknown: the full-time screen.
  match.phase = 'end';
  match.scoreHome = 3;
  match.scoreAway = 2;
  match.clock = 0;
  match.excitement = 0.7;
}
