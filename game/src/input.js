// Keyboard and mouse. WASD or arrows to move, Shift to sprint, Space or left
// click to pass, J or right click to shoot, Tab or clicking a teammate to switch
// control. During penalties a click picks a corner of the goal to aim at.
import { switchControl } from './players.js';

export function makeInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    passQueued: false,
    shootQueued: false,
    switchQueued: false,
    aimX: 1,
    aimY: 0,
  };
}

const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
};

export function attachInput(state, canvas) {
  const input = state.input;
  window.addEventListener('keydown', (e) => {
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = true;
      e.preventDefault();
    }
    if (e.code === 'Space') {
      input.passQueued = true;
      e.preventDefault();
    }
    if (e.code === 'KeyJ') input.shootQueued = true;
    if (e.code === 'Tab') {
      input.switchQueued = true;
      e.preventDefault();
    }
    if (e.code === 'Enter' && state.phase === 'fulltime') state.restartRequested = true;
  });
  window.addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseX = x;
    input.mouseY = y;
    if (state.phase === 'penalty') {
      state.penaltyClick = { x, y };
      return;
    }
    if (state.phase === 'fulltime') {
      state.fulltimeClick = { x, y };
      return;
    }
    if (e.button === 0) {
      // Left click: pass toward the click, or switch to a clicked teammate.
      const mate = state.players.find(
        (p) => p.team === 'home' && p.role !== 'keeper' && Math.hypot(p.x - x, p.y - y) < 26,
      );
      if (mate && mate !== state.controlled && state.ball.owner !== state.controlled) {
        state.controlled = mate;
        return;
      }
      const c = state.controlled;
      if (c) {
        input.aimX = x - c.x;
        input.aimY = y - c.y;
      }
      input.passQueued = true;
    }
    if (e.button === 2) input.shootQueued = true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.sprint = false;
  });
}

// Consume one-shot queued actions each frame; returns what fired.
export function consumeQueued(state) {
  const input = state.input;
  const fired = { pass: input.passQueued, shoot: input.shootQueued, switch: input.switchQueued };
  input.passQueued = false;
  input.shootQueued = false;
  input.switchQueued = false;
  if (fired.switch) switchControl(state);
  return fired;
}
