// The brains of the other twenty-one players. Teammates open space instead of
// chasing the ball; opponents press the carrier and cut passing lanes; keepers
// shuffle along their line and read shots. All decisions use the seeded match
// generator, so the same seed replays the same moves.
import { moveToward, clampToPitch } from './players.js';
import { TEAMS } from './teams.js';

// Where a player should stand when their team has the ball: spread out, push a
// winger wide, and let one forward gamble near the box.
function supportSpot(p, state) {
  const dir = TEAMS[p.team].attackDir;
  const goalX = dir === 1 ? state.pitch.x + state.pitch.w : state.pitch.x;
  const t = (p.homeX - state.pitch.x) / state.pitch.w; // 0..1 across the pitch
  const push = p.role === 'forward' ? 0.16 : p.role === 'midfield' ? 0.09 : 0.03;
  const tx = state.pitch.x + Math.min(0.92, Math.max(0.08, t + push * dir)) * state.pitch.w;
  const spread = p.number % 2 === 0 ? -1 : 1;
  const ty = state.pitch.y + state.pitch.h * 0.5 + spread * state.pitch.h * 0.22;
  void goalX;
  return { x: tx, y: ty };
}

// Where a player should stand when defending: goal-side of the ball, between the
// ball and their own goal, with the nearest two closing down.
function defendSpot(p, state) {
  const ownGoalX = TEAMS[p.team].attackDir === 1 ? state.pitch.x : state.pitch.x + state.pitch.w;
  const midX = (state.ball.x + ownGoalX) / 2;
  const ty = state.pitch.y + state.pitch.h * 0.5 + (p.homeY - (state.pitch.y + state.pitch.h / 2)) * 0.5;
  return { x: midX, y: ty };
}

function nearestOpponentToBall(state, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== team || p.role === 'keeper') continue;
    const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, dist: bestD };
}

export function updateAI(state, dt) {
  const ballTeam = state.ball.owner ? state.ball.owner.team : state.ball.lastTouch ? state.ball.lastTouch.team : null;
  for (const p of state.players) {
    if (p === state.controlled && state.phase === 'play') continue;
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    if (p.role === 'keeper') {
      updateKeeper(p, state, dt);
      continue;
    }
    // The carrier dribbles upfield on their own; everyone else takes a spot.
    if (state.ball.owner === p) {
      dribbleUpfield(p, state, dt);
      continue;
    }
    const attacking = ballTeam === p.team;
    const spot = attacking ? supportSpot(p, state) : defendSpot(p, state);
    let speed = p.speed * 0.82;
    // The two nearest defenders press the carrier instead of holding shape.
    if (!attacking && state.ball.owner) {
      const { player, dist } = nearestOpponentToBall(state, p.team);
      if (player === p && dist < 320) {
        moveToward(p, state.ball.x, state.ball.y, p.speed * 0.98, dt);
        clampToPitch(p, state.pitch, 14);
        continue;
      }
    }
    // A loose ball is chased by the nearest player of each team.
    if (!state.ball.owner) {
      const { player } = nearestOpponentToBall(state, p.team);
      if (player === p) {
        moveToward(p, state.ball.x, state.ball.y, p.speed, dt);
        clampToPitch(p, state.pitch, 14);
        continue;
      }
    }
    moveToward(p, spot.x, spot.y, speed, dt);
    clampToPitch(p, state.pitch, 14);
  }
}

// The carrier pushes toward the opposing goal, veering away from the closest
// defender, and shoots once inside range.
function dribbleUpfield(p, state, dt) {
  const dir = TEAMS[p.team].attackDir;
  const goalX = dir === 1 ? state.pitch.x + state.pitch.w : state.pitch.x;
  const goalY = state.pitch.y + state.pitch.h / 2;
  let tx = goalX;
  let ty = goalY;
  let nearest = null;
  let nearestD = Infinity;
  for (const q of state.players) {
    if (q.team === p.team) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = q;
    }
  }
  if (nearest && nearestD < 90) {
    // Swerve away from the tackler.
    ty += p.y < nearest.y ? -70 : 70;
  }
  const distGoal = Math.hypot(goalX - p.x, goalY - p.y);
  if (distGoal < 250 && p.kickCooldown <= 0) {
    state.queueShot = { player: p, power: 0.8 + state.rng() * 0.2 };
    p.kickCooldown = 1.2;
    return;
  }
  // Sometimes lay it off instead of running into a wall.
  if (nearestD < 55 && p.kickCooldown <= 0 && state.rng() < 0.35) {
    state.queuePass = { player: p };
    p.kickCooldown = 1.0;
    return;
  }
  moveToward(p, tx, ty, p.speed * 0.9, dt);
  clampToPitch(p, state.pitch, 14);
}

// Keepers shuffle along the goal line tracking the ball, and dive at shots.
function updateKeeper(p, state, dt) {
  const ownGoalX = TEAMS[p.team].attackDir === 1 ? state.pitch.x : state.pitch.x + state.pitch.w;
  const lineX = ownGoalX + (TEAMS[p.team].attackDir === 1 ? 14 : -14);
  const trackY = state.pitch.y + state.pitch.h / 2 + (state.ball.y - (state.pitch.y + state.pitch.h / 2)) * 0.35;
  const minY = state.pitch.y + state.pitch.h / 2 - 78;
  const maxY = state.pitch.y + state.pitch.h / 2 + 78;
  const targetY = Math.max(minY, Math.min(maxY, trackY));
  moveToward(p, lineX, targetY, p.speed, dt);
  // Dive at a loose ball rolling toward the goal.
  if (!state.ball.owner && Math.abs(state.ball.x - ownGoalX) < 130 && Math.abs(state.ball.vx) > 120) {
    const toward = state.ball.vx * TEAMS[p.team].attackDir < 0;
    if (toward) moveToward(p, state.ball.x, state.ball.y, p.speed * 1.15, dt);
  }
  clampToPitch(p, state.pitch, 14);
}
