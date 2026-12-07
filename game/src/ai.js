// Aurora Cup — the brains: teammates make support runs and call for the ball,
// opponents press the carrier and mark up, and keepers hold their line and
// dive at shots. Each player gets a target point every frame; physics moves
// them there.

import { KEEPER, PLAYER } from './config.js';
import { attackGoalX, defendGoalX } from './world.js';
import { movePlayerToward, nearestOutfield, speedFor } from './physics.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// Where a player should stand when their team has the ball: a little ahead of
// their formation spot, spread wide, ready for a pass.
function supportSpot(player, ball) {
  const push = player.team.attack * 46;
  const spread = player.index % 2 === 0 ? -38 : 38;
  return {
    x: clamp(player.homeX + push, 120, 1160),
    y: clamp(player.homeY + spread + (ball.y - 360) * 0.12, 150, 570),
  };
}

// Where a player should stand when the other team has the ball: between the
// ball and their own goal, goal-side of their man.
function defendSpot(player, ball) {
  const goalX = defendGoalX(player.team);
  return {
    x: ball.x + (goalX - ball.x) * 0.22 + (player.homeX - ball.x) * 0.18,
    y: ball.y + (player.homeY - ball.y) * 0.3,
  };
}

// A keeper shuffles along the goal line, tracking the ball, and rushes out to
// smother a slow ball rolling toward them.
export function keeperTarget(player, ball) {
  const goalX = defendGoalX(player.team);
  const offLine = player.team.attack > 0 ? KEEPER.offLine : -KEEPER.offLine;
  const trackY = clamp(ball.y, 300, 420);
  const dist = Math.hypot(ball.x - player.x, ball.y - player.y);
  if (!ball.owner && dist < 190 && Math.abs(ball.x - goalX) < 260) {
    return { x: ball.x, y: ball.y, speed: KEEPER.diveSpeed };
  }
  return { x: goalX + offLine, y: trackY, speed: PLAYER.walk };
}

// Decide one AI player's target for this frame. `controlled` is the human's
// player and is never driven by the AI.
export function drivePlayer(match, player, controlled, dt) {
  if (player === controlled) return;
  const ball = match.ball;
  const myTeam = player.team;
  const hasIt = ball.owner === player;
  const weHaveIt = ball.owner && ball.owner.team === myTeam;

  if (player.keeper) {
    const t = keeperTarget(player, ball);
    movePlayerToward(player, t.x, t.y, t.speed, dt);
    return;
  }

  if (hasIt) {
    // With the ball: dribble toward the goal, veering away from the nearest
    // opponent, and shoot when close enough to have a real chance.
    const goalX = attackGoalX(myTeam);
    const goalY = 360;
    let tx = goalX;
    let ty = goalY + (player.y - goalY) * 0.3;
    const rivals = myTeam === match.home ? match.away.players : match.home.players;
    let nearest = null;
    let nearestDist = Infinity;
    for (const r of rivals) {
      const d = Math.hypot(r.x - player.x, r.y - player.y);
      if (d < nearestDist) {
        nearest = r;
        nearestDist = d;
      }
    }
    if (nearest && nearestDist < 90) {
      // Sidestep the presser instead of running straight into them.
      const away = player.y < nearest.y ? -1 : 1;
      ty = player.y + away * 90;
      tx = player.x + myTeam.attack * 60;
    }
    const speed = speedFor(player, nearestDist < 120, dt);
    movePlayerToward(player, tx, ty, speed, dt);
    return;
  }

  if (weHaveIt) {
    // A teammate has it: make a support run upfield.
    const spot = supportSpot(player, ball);
    movePlayerToward(player, spot.x, spot.y, speedFor(player, false, dt), dt);
    return;
  }

  if (ball.owner) {
    // They have it: the closest outfielder presses the carrier, the rest drop
    // goal-side and mark.
    const closest = nearestOutfield(myTeam, ball.x, ball.y);
    if (player === closest) {
      movePlayerToward(player, ball.x, ball.y, speedFor(player, true, dt), dt);
    } else {
      const spot = defendSpot(player, ball);
      movePlayerToward(player, spot.x, spot.y, speedFor(player, false, dt), dt);
    }
    return;
  }

  // Loose ball: the closest outfielder chases it, the rest hold shape.
  const closest = nearestOutfield(myTeam, ball.x, ball.y);
  if (player === closest) {
    movePlayerToward(player, ball.x, ball.y, speedFor(player, true, dt), dt);
  } else {
    movePlayerToward(player, player.homeX, player.homeY, speedFor(player, false, dt), dt);
  }
}

// The AI's shooting and passing choices for a carrier the AI drives. Returns
// 'shoot', 'pass' or null. The human carrier never reaches this function.
export function aiCarrierChoice(match, carrier) {
  const ball = match.ball;
  const goalX = attackGoalX(carrier.team);
  const distToGoal = Math.abs(goalX - ball.x);
  const centred = Math.abs(ball.y - 360) < 130;
  if (distToGoal < 250 && centred) return 'shoot';
  // Pass when a defender is breathing down the carrier's neck.
  const rivals = carrier.team === match.home ? match.away.players : match.home.players;
  for (const r of rivals) {
    if (Math.hypot(r.x - carrier.x, r.y - carrier.y) < 55) return 'pass';
  }
  return null;
}

// Count down every player's tackle cooldown.
export function tickCooldowns(match, dt) {
  for (const team of [match.home, match.away]) {
    for (const p of team.players) {
      if (p.tackleTimer > 0) p.tackleTimer -= dt;
      if (p.flash > 0) p.flash -= dt;
    }
  }
}
