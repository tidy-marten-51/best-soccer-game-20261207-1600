// Aurora Cup — the match state: who is where, who has the ball, the score and
// the clock. Everything the loop, the AI and the renderer need lives in one
// object, so a screenshot scene can build a state by hand and render it.

// Formation spots, as fractions of the pitch (0..1 across, 0..1 down), from
// each team's own goal outward: keeper, two defenders, two midfielders.
// Home attacks right, so its spots are mirrored for the away team.
const SPOTS = [
  { x: 0.05, y: 0.50, keeper: true },
  { x: 0.28, y: 0.24 },
  { x: 0.28, y: 0.76 },
  { x: 0.55, y: 0.32 },
  { x: 0.55, y: 0.68 },
];

import { GOAL, HOME, AWAY, MATCH_SECONDS, PITCH } from './config.js';

function makePlayer(team, index, spot, pitchX, pitchY) {
  return {
    team,
    index,
    number: index + 1,
    keeper: !!spot.keeper,
    homeX: pitchX, // formation anchor, the spot the player drifts back to
    homeY: pitchY,
    x: pitchX,
    y: pitchY,
    vx: 0,
    vy: 0,
    stamina: 100,
    tackleTimer: 0,
    hasBall: false,
    // A short flash timer that marks "I just received the ball / was tackled".
    flash: 0,
  };
}

function makeTeam(side, attack) {
  // The team object is what every player points at (player.team), so it
  // carries the side's kit colours as well as its players and direction.
  const team = {
    side,
    attack,
    name: side.name,
    short: side.short,
    kit: side.kit,
    kitDark: side.kitDark,
    socks: side.socks,
    players: [],
  };
  team.players = SPOTS.map((spot, i) => {
    const fx = attack > 0 ? spot.x : 1 - spot.x;
    const px = PITCH.x + fx * PITCH.w;
    const py = PITCH.y + spot.y * PITCH.h;
    return makePlayer(team, i, spot, px, py);
  });
  return team;
}

export function createMatch() {
  const match = {
    phase: 'title', // title | play | goal | end
    home: makeTeam(HOME, HOME.attack),
    away: makeTeam(AWAY, AWAY.attack),
    ball: {
      x: PITCH.x + PITCH.w / 2,
      y: PITCH.y + PITCH.h / 2,
      vx: 0,
      vy: 0,
      z: 0, // height above the pitch, for shots that rise
      vz: 0,
      owner: null, // the player dribbling it, or null while it travels
      lastTouch: null,
    },
    scoreHome: 0,
    scoreAway: 0,
    clock: MATCH_SECONDS, // seconds left
    phaseTimer: 0, // seconds spent in the current phase
    goalScorer: null, // team that scored the goal being celebrated
    excitement: 0.12, // crowd excitement, 0..1
    controlled: null, // the home outfield player the human drives
    message: '', // short banner text ("GOAL!", "FULL TIME", ...)
    muted: false,
  };
  resetPositions(match);
  match.controlled = match.home.players[3];
  return match;
}

// Put everyone back on their formation spots and the ball on the centre spot,
// ready for a kickoff. The home midfielders start nearest the ball.
export function resetPositions(match) {
  for (const team of [match.home, match.away]) {
    for (const p of team.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.hasBall = false;
      p.tackleTimer = 0;
      p.flash = 0;
    }
  }
  match.ball.x = PITCH.x + PITCH.w / 2;
  match.ball.y = PITCH.y + PITCH.h / 2;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.z = 0;
  match.ball.vz = 0;
  match.ball.owner = null;
  match.ball.lastTouch = null;
  // The home side kicks off: a midfielder starts with the ball at his feet.
  const kicker = match.home.players[3];
  match.ball.owner = kicker;
  match.ball.x = kicker.x;
  match.ball.y = kicker.y;
  kicker.hasBall = true;
  match.controlled = kicker;
}

// The goal line a team attacks: home attacks the right-hand goal.
export function attackGoalX(team) {
  return team.attack > 0 ? PITCH.x + PITCH.w : PITCH.x;
}

// The centre of the goal a team attacks (for aiming shots).
export function attackGoalCentre(team) {
  return { x: attackGoalX(team), y: PITCH.y + PITCH.h / 2 };
}

// The goal line a team defends.
export function defendGoalX(team) {
  return team.attack > 0 ? PITCH.x : PITCH.x + PITCH.w;
}

export { GOAL, PITCH };
