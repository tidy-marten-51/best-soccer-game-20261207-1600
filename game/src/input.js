// Aurora Cup — keyboard and mouse state, kept in one place so the game loop
// reads "what is the player doing right now" instead of raw events.

import { VIEW_H, VIEW_W } from './config.js';

const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false,
    shootPressed: false, // set on keydown, consumed by the game loop
    passPressed: false,
    click: null, // {x, y} in canvas coordinates, consumed by the game loop
    enterPressed: false,
    restartPressed: false,
    mutePressed: false,
    // Convert a pointer event to canvas coordinates (the canvas is scaled to
    // the window, so the event's offset is not the game's coordinate).
    toCanvas(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
        y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
      };
    },
  };

  window.addEventListener('keydown', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) {
      input[move] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprint = true;
    if (event.code === 'Space' || event.code === 'KeyJ') {
      if (!event.repeat) input.shootPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyX' || event.code === 'KeyK') {
      if (!event.repeat) input.passPressed = true;
    }
    if (event.code === 'Enter' && !event.repeat) input.enterPressed = true;
    if (event.code === 'KeyR' && !event.repeat) input.restartPressed = true;
    if (event.code === 'KeyM' && !event.repeat) input.mutePressed = true;
  });

  window.addEventListener('keyup', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) input[move] = false;
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprint = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    input.click = input.toCanvas(event);
  });

  // The game loop calls this after each frame to clear one-shot presses.
  input.consume = function consume() {
    input.shootPressed = false;
    input.passPressed = false;
    input.enterPressed = false;
    input.restartPressed = false;
    input.mutePressed = false;
    input.click = null;
  };

  // The direction the player is pushing, as a unit vector (or 0, 0).
  input.moveVector = function moveVector() {
    const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(x, y);
    return len === 0 ? { x: 0, y: 0 } : { x: x / len, y: y / len };
  };

  return input;
}
