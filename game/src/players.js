// Movement, stamina and switching control. The human drives one Garuda Senja
// player at a time; holding Shift sprints and drains stamina, walking slowly
// refills it, and an empty tank forces a jog until it recovers a little.
import { TEAMS } from './teams.js';

export const STAMINA_MAX = 100;
const SPRINT_DRAIN = 34; // per second while sprinting
const STAMINA_REGEN = 16; // per second while walking
const SPRINT_MULT = 1.55;
const TIRED_MULT = 0.62;

export function clampToPitch(p, pitch, margin) {
  const m = margin ?? 14;
  p.x = Math.max(pitch.x + m, Math.min(pitch.x + pitch.w - m, p.x));
  p.y = Math.max(pitch.y + m, Math.min(pitch.y + pitch.h - m, p.y));
}

// Move a player toward a point at up to `speed` px/s, with simple easing.
export function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.facing = Math.atan2(dy, dx);
}

// Drive the controlled player from the keyboard state. Returns true when the
// player actually moved (used to decide stamina drain vs regen).
export function driveControlled(p, input, dt) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (dx === 0 && dy === 0) {
    p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
    return false;
  }
  const len = Math.hypot(dx, dy);
  dx /= len;
  dy /= len;
  const wantsSprint = input.sprint && p.stamina > 1;
  let mult = wantsSprint ? SPRINT_MULT : 1;
  if (p.stamina <= 0) mult = TIRED_MULT;
  p.x += dx * p.speed * mult * dt;
  p.y += dy * p.speed * mult * dt;
  p.facing = Math.atan2(dy, dx);
  if (wantsSprint) p.stamina = Math.max(0, p.stamina - SPRINT_DRAIN * dt);
  else p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * 0.5 * dt);
  return true;
}

// Hand control to the teammate nearest the ball (Tab, or clicking a teammate).
export function switchControl(state) {
  const mates = state.players.filter((p) => p.team === 'home' && p.role !== 'keeper');
  let best = null;
  let bestD = Infinity;
  for (const p of mates) {
    const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) state.controlled = best;
}

// When the ball is loose, the nearest player of a team can pick it up by touch.
export function tryCollect(ball, players) {
  if (ball.owner || ball.z > 18) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 420) return; // a rocket cannot be trapped first time
  for (const p of players) {
    if (p.role === 'keeper') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < 20) {
      ball.owner = p;
      p.hasBall = true;
      ball.lastTouch = p;
      return;
    }
  }
}

// Release the dribble link when a player loses the ball.
export function dropBall(ball) {
  if (ball.owner) ball.owner.hasBall = false;
  ball.owner = null;
}

// Team colour helpers for the renderer.
export function teamColor(teamKey) {
  return TEAMS[teamKey].color;
}

export function teamTrim(teamKey) {
  return TEAMS[teamKey].trim;
}
