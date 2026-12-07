// Aurora Cup — the ball and the players on the pitch: dribbling, shooting,
// passing, tackles, bounces off the posts and goals. No decisions live here;
// the AI and the human driver choose targets, physics moves things.

import { BALL, GOAL, PITCH, PLAYER } from './config.js';
import { attackGoalCentre, attackGoalX } from './world.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// Move a player toward a target point at up to `speed` px/s, with smooth
// acceleration, and keep them inside the pitch (keepers stay near their goal).
export function movePlayerToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.vx *= 0.8;
    player.vy *= 0.8;
  } else {
    const want = speed;
    player.vx += (dx / dist) * want * (PLAYER.accel / speed) * dt * 4;
    player.vy += (dy / dist) * want * (PLAYER.accel / speed) * dt * 4;
    const sp = Math.hypot(player.vx, player.vy);
    if (sp > speed) {
      player.vx = (player.vx / sp) * speed;
      player.vy = (player.vy / sp) * speed;
    }
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const margin = PLAYER.radius + 2;
  player.x = clamp(player.x, PITCH.x + margin, PITCH.x + PITCH.w - margin);
  player.y = clamp(player.y, PITCH.y + margin, PITCH.y + PITCH.h - margin);
}

// Sprinting drains stamina, resting recovers it. Returns the speed the player
// may use this frame.
export function speedFor(player, wantSprint, dt) {
  if (wantSprint && player.stamina > 1) {
    player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
    return PLAYER.sprint;
  }
  player.stamina = Math.min(100, player.stamina + PLAYER.staminaRecover * dt);
  return PLAYER.walk;
}

// Give the ball to a player: it sticks to their feet until they pass or shoot.
export function giveBall(ball, player) {
  if (ball.owner) ball.owner.hasBall = false;
  ball.owner = player;
  ball.lastTouch = player;
  if (player) {
    player.hasBall = true;
    player.flash = 0.25;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
  }
}

// Launch the ball toward a point at a speed, optionally lifting it (a shot).
// The ball leaves its owner's feet and travels on its own.
export function kickBall(ball, tx, ty, speed, lift) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const owner = ball.owner;
  if (owner) owner.hasBall = false;
  ball.owner = null;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.z = 0;
  ball.vz = lift || 0;
}

// A shot at the goal the player's team attacks, aimed a little off-centre so
// it beats the keeper sometimes and misses sometimes.
export function shootAtGoal(ball, player, rng) {
  const goal = attackGoalCentre(player.team);
  const spread = (rng ? rng() - 0.5 : Math.random() - 0.5) * GOAL.halfWidth * 1.1;
  kickBall(ball, goal.x, goal.y + spread, BALL.shotSpeed, BALL.shotLift);
}

// A pass to a teammate, led ahead of them so they run onto it.
export function passTo(ball, from, mate) {
  const lead = 0.22; // seconds of the mate's motion to lead by
  const tx = mate.x + mate.vx * lead;
  const ty = mate.y + mate.vy * lead;
  kickBall(ball, tx, ty, BALL.passSpeed, 0);
}

// Step the free ball: friction, height (gravity pulls a lifted ball down),
// bounces off the goal posts, and the goal lines. Returns 'home' or 'away'
// when a goal is scored, or null.
export function stepBall(ball, dt) {
  if (ball.owner) {
    ball.x = ball.owner.x;
    ball.y = ball.owner.y;
    return null;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const keep = Math.pow(BALL.friction, dt);
  ball.vx *= keep;
  ball.vy *= keep;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // Height: a lifted ball rises then falls back to the pitch.
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const midY = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - midY) < GOAL.halfWidth;
  const leftX = PITCH.x;
  const rightX = PITCH.x + PITCH.w;

  // A ball crossing a goal line inside the mouth is a goal.
  if (ball.x < leftX - GOAL.depth && inMouth) return 'away';
  if (ball.x > rightX + GOAL.depth && inMouth) return 'home';
  // Otherwise the ball bounces off the pitch walls (and the posts).
  if (ball.x < leftX + BALL.radius) {
    if (inMouth) {
      // Inside the mouth the ball rolls into the net's side wall.
      if (ball.x < leftX - GOAL.depth + BALL.radius) ball.vx = Math.abs(ball.vx) * 0.55;
    } else {
      ball.x = leftX + BALL.radius;
      ball.vx = Math.abs(ball.vx) * 0.55; // post / wall bounce
    }
  }
  if (ball.x > rightX - BALL.radius) {
    if (inMouth) {
      if (ball.x > rightX + GOAL.depth - BALL.radius) ball.vx = -Math.abs(ball.vx) * 0.55;
    } else {
      ball.x = rightX - BALL.radius;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  }
  if (ball.y < PITCH.y + BALL.radius) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL.radius) {
    ball.y = PITCH.y + PITCH.h - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}

// Anyone close enough to a loose ball traps it. A keeper dives further.
export function trapLooseBall(match) {
  const ball = match.ball;
  if (ball.owner) return;
  if (ball.z > 26) return; // a ball in the air cannot be trapped
  const all = [...match.home.players, ...match.away.players];
  let best = null;
  let bestDist = Infinity;
  for (const p of all) {
    const reach = p.keeper ? 40 : PLAYER.trapRadius;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < reach && d < bestDist) {
      best = p;
      bestDist = d;
    }
  }
  if (best) giveBall(ball, best);
}

// A defender standing over the ball carrier wins it back (with a cooldown so
// one tackle cannot instantly repeat).
export function tryTackle(match, dt) {
  const ball = match.ball;
  if (!ball.owner) return null;
  const carrier = ball.owner;
  const rivals = carrier.team === match.home ? match.away.players : match.home.players;
  for (const p of rivals) {
    if (p.tackleTimer > 0) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < PLAYER.tackleRadius && ball.z === 0) {
      p.tackleTimer = PLAYER.tackleCooldown;
      giveBall(ball, p);
      return p;
    }
  }
  return null;
}

// A loose ball that stops dead is given to the nearest player, so play never
// stalls with nobody near it.
export function restartDeadBall(match) {
  const ball = match.ball;
  if (ball.owner || Math.hypot(ball.vx, ball.vy) > 2 || ball.z > 0) return;
  const all = [...match.home.players, ...match.away.players];
  let best = all[0];
  let bestDist = Infinity;
  for (const p of all) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      best = p;
      bestDist = d;
    }
  }
  if (bestDist < 320) giveBall(ball, best);
}

// The closest outfield player of a team to a point (for auto-switching the
// controlled player and for picking a pass target).
export function nearestOutfield(team, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of team.players) {
    if (p.keeper) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      best = p;
      bestDist = d;
    }
  }
  return best;
}

// The best pass target: the teammate furthest upfield who is not tightly
// marked, preferring one ahead of the passer.
export function bestPassTarget(match, passer) {
  const mates = passer.team.players.filter((p) => p !== passer && !p.keeper);
  const rivals = passer.team === match.home ? match.away.players : match.home.players;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const forward = (mate.x - passer.x) * passer.team.attack;
    let marking = 0;
    for (const r of rivals) {
      const d = Math.hypot(r.x - mate.x, r.y - mate.y);
      if (d < 60) marking += 1;
    }
    const dist = Math.hypot(mate.x - passer.x, mate.y - passer.y);
    const score = forward * 1.4 - marking * 90 - dist * 0.25;
    if (score > bestScore) {
      best = mate;
      bestScore = score;
    }
  }
  return best;
}
