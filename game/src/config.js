// Aurora Cup — every tunable number for the match lives here, so the rest of
// the game reads plain English instead of magic numbers.

// The canvas the game draws into (the page scales it to the window).
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The pitch, in the same coordinate space. Crowd stands sit above and below
// it; the scoreboard hangs over the top stand.
export const PITCH = {
  x: 90,
  y: 118,
  w: 1100,
  h: 484,
  line: '#e8f5e9',
  stripeA: '#2e8b57',
  stripeB: '#2a7d4f',
};
export const GOAL = { halfWidth: 52, depth: 26 }; // mouth half-width, net depth
export const MATCH_SECONDS = 120; // a 2:00 match, then full time
export const GOAL_PAUSE = 2.6; // seconds the GOAL banner stays up
export const KICKOFF_PAUSE = 1.0; // seconds before play resumes after a kickoff

// Teams: amber attacks right, teal attacks left.
export const HOME = {
  name: 'AMBER',
  short: 'AMB',
  kit: '#f5a623',
  kitDark: '#c47f0e',
  socks: '#fff3d6',
  attack: 1, // +x
};
export const AWAY = {
  name: 'TEAL',
  short: 'TEA',
  kit: '#14b8a6',
  kitDark: '#0b7c70',
  socks: '#d6fff8',
  attack: -1,
};

// A player: radius on the pitch, walk/sprint speeds (px per second), how fast
// stamina drains while sprinting and recovers while resting, and how close a
// player must be to trap the ball.
export const PLAYER = {
  radius: 13,
  walk: 205,
  sprint: 305,
  accel: 1500,
  staminaDrain: 26,
  staminaRecover: 15,
  trapRadius: 26,
  tackleRadius: 30,
  tackleCooldown: 0.9,
};

// The ball: radius, how much speed it keeps each second (friction), how high a
// shot lifts it, and how hard a shot, a pass and a clearance are.
export const BALL = {
  radius: 8,
  friction: 0.62, // velocity kept per second while rolling
  shotSpeed: 640,
  shotLift: 150, // peak height of a shot, in px of fake altitude
  passSpeed: 430,
  clearanceSpeed: 520,
  maxSpeed: 900,
};

// Goalkeeper behaviour: how far off the line they stand, how fast they dive.
export const KEEPER = {
  offLine: 34,
  diveSpeed: 420,
  saveRadius: 34,
};

// Crowd: how many dots per stand row, how excited they get on a goal.
export const CROWD = {
  cols: 64,
  rows: 3,
  baseExcitement: 0.12,
  goalExcitement: 1,
  decay: 0.35, // excitement lost per second after a goal
};

// Keys, in the order the help text lists them.
export const CONTROLS = [
  ['WASD / Arrows', 'Move'],
  ['Shift', 'Sprint (uses stamina)'],
  ['Space / J', 'Shoot'],
  ['X / K', 'Pass to a teammate'],
  ['Mouse click', 'Pass toward the click / shoot'],
  ['Enter', 'Kick off'],
  ['R', 'Play again after full time'],
  ['M', 'Mute / unmute'],
];
