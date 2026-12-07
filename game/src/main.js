// Aurora Cup — the game loop: it reads the input, drives the human's player,
// asks the AI to drive everyone else, steps the physics, watches the clock
// and the goal lines, and paints a frame. Screenshot mode (?shot=...) builds
// one fixed scene and paints it once, so a screenshot is the same every time.

import { GOAL_PAUSE, KICKOFF_PAUSE, MATCH_SECONDS, VIEW_H, VIEW_W } from './config.js';
import { createSoundBank } from './audio.js';
import { aiCarrierChoice, drivePlayer, tickCooldowns } from './ai.js';
import { createInput } from './input.js';
import {
  bestPassTarget,
  giveBall,
  kickBall,
  movePlayerToward,
  nearestOutfield,
  passTo,
  restartDeadBall,
  shootAtGoal,
  speedFor,
  stepBall,
  trapLooseBall,
  tryTackle,
} from './physics.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';
import { createMatch, resetPositions } from './world.js';
import { BALL } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const input = createInput(canvas);
const sounds = createSoundBank();
const match = createMatch();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

// Pick who the human drives: whoever on the home side has the ball, or the
// home outfielder nearest the ball when nobody has it.
function pickControlled() {
  const ball = match.ball;
  if (ball.owner && ball.owner.team === match.home && !ball.owner.keeper) {
    match.controlled = ball.owner;
    return;
  }
  match.controlled = nearestOutfield(match.home, ball.x, ball.y) || match.home.players[3];
}

function startMatch() {
  match.phase = 'play';
  match.phaseTimer = 0;
  match.kickoffFreeze = KICKOFF_PAUSE;
  sounds.ensure();
  sounds.whistle(false);
  announce('Kick off. Amber versus Teal.');
}

function onGoal(scoringSide) {
  if (scoringSide === 'home') match.scoreHome += 1;
  else match.scoreAway += 1;
  match.phase = 'goal';
  match.phaseTimer = 0;
  match.goalScorer = scoringSide;
  match.excitement = 1;
  sounds.whistle(false);
  sounds.cheer(true);
  announce(`Goal! ${scoringSide === 'home' ? 'Amber' : 'Teal'} score. ${match.scoreHome} - ${match.scoreAway}.`);
}

function endMatch() {
  match.phase = 'end';
  match.phaseTimer = 0;
  sounds.whistle(true);
  sounds.cheer(false);
  announce(`Full time. Amber ${match.scoreHome}, Teal ${match.scoreAway}. Press R to play again.`);
}

// The human's shoot and pass buttons, and mouse clicks, only act when the
// controlled player actually has the ball.
function humanBallActions() {
  const player = match.controlled;
  const ball = match.ball;
  if (!player || ball.owner !== player) return;
  if (input.shootPressed) {
    shootAtGoal(ball, player, Math.random);
    sounds.kick(true);
    pickControlled();
    return;
  }
  if (input.passPressed) {
    const mate = bestPassTarget(match, player);
    if (mate) {
      passTo(ball, player, mate);
      sounds.kick(false);
      pickControlled();
    }
    return;
  }
  if (input.click) {
    const { x, y } = input.click;
    // A click near a team-mate passes to them; a click deep in the attacking
    // third shoots at it; anything else is a pass toward the click.
    const mates = match.home.players.filter((p) => p !== player && !p.keeper);
    let nearMate = null;
    let nearDist = 130;
    for (const mate of mates) {
      const d = Math.hypot(mate.x - x, mate.y - y);
      if (d < nearDist) {
        nearMate = mate;
        nearDist = d;
      }
    }
    if (nearMate) {
      passTo(ball, player, nearMate);
      sounds.kick(false);
    } else if (x > 1000 && Math.abs(y - 360) < 180) {
      kickBall(ball, x, y, BALL.shotSpeed, BALL.shotLift);
      sounds.kick(true);
    } else {
      kickBall(ball, x, y, BALL.passSpeed, 0);
      sounds.kick(false);
    }
    pickControlled();
  }
}

// Drive the human's player from the keys: move, sprint, and stay on the ball.
function driveHuman(dt) {
  const player = match.controlled;
  if (!player) return;
  const move = input.moveVector();
  const speed = speedFor(player, input.sprint, dt);
  if (move.x !== 0 || move.y !== 0) {
    movePlayerToward(player, player.x + move.x * 60, player.y + move.y * 60, speed, dt);
  } else {
    movePlayerToward(player, player.x, player.y, speed, dt);
  }
}

function stepPlay(dt) {
  const ball = match.ball;
  // The clock runs only while the ball is live.
  if (!match.kickoffFreeze || match.kickoffFreeze <= 0) {
    match.clock -= dt;
    if (match.clock <= 0) {
      match.clock = 0;
      endMatch();
      return;
    }
  } else {
    match.kickoffFreeze -= dt;
  }

  pickControlled();
  humanBallActions();
  driveHuman(dt);

  // Everyone else thinks for themselves.
  for (const team of [match.home, match.away]) {
    for (const player of team.players) {
      drivePlayer(match, player, match.controlled, dt);
    }
  }

  // AI carriers decide to shoot or pass; the human's carrier is driven above.
  if (ball.owner && ball.owner !== match.controlled) {
    const choice = aiCarrierChoice(match, ball.owner);
    if (choice === 'shoot') {
      shootAtGoal(ball, ball.owner, Math.random);
      sounds.kick(true);
    } else if (choice === 'pass') {
      const mate = bestPassTarget(match, ball.owner);
      if (mate) {
        passTo(ball, ball.owner, mate);
        sounds.kick(false);
      }
    }
  }

  const scorer = stepBall(ball, dt);
  if (scorer) {
    onGoal(scorer);
    return;
  }
  trapLooseBall(match);
  const tackler = tryTackle(match, dt);
  if (tackler) {
    sounds.kick(false);
    pickControlled();
  }
  restartDeadBall(match);
  tickCooldowns(match, dt);
  // The crowd calms down after a goal.
  match.excitement = Math.max(0.12, match.excitement - 0.35 * dt);
}

function step(dt, now) {
  if (input.mutePressed) {
    match.muted = sounds.toggleMute();
  }
  if (match.phase === 'title') {
    if (input.enterPressed) startMatch();
  } else if (match.phase === 'play') {
    stepPlay(dt);
  } else if (match.phase === 'goal') {
    match.phaseTimer += dt;
    match.excitement = Math.max(0.12, match.excitement - 0.2 * dt);
    if (match.phaseTimer >= GOAL_PAUSE) {
      resetPositions(match);
      match.phase = 'play';
      match.phaseTimer = 0;
      match.kickoffFreeze = KICKOFF_PAUSE;
      match.goalScorer = null;
    }
  } else if (match.phase === 'end') {
    if (input.restartPressed) location.reload();
  }
  drawScene(ctx, match, now);
  input.consume();
}

// Screenshot mode: build one fixed scene and paint it once, frozen.
if (shotName) {
  applyShot(match, shotName, seed);
  drawScene(ctx, match, 1.0);
  announce('Screenshot scene: ' + shotName);
} else {
  let last = performance.now();
  function frame(nowMs) {
    const now = nowMs / 1000;
    const dt = Math.min(1 / 30, Math.max(0.001, (nowMs - last) / 1000));
    last = nowMs;
    step(dt, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // The title screen shows the teams in formation behind it.
  drawScene(ctx, match, 0);
}
