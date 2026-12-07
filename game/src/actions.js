// Pass, shoot, goals and restarts. A pass finds the teammate best placed toward
// the aim direction; a shot lofts the ball at the opposing goal with accuracy
// that rewards a passing build-up (the flow bonus); crossing the goal line inside
// the mouth is a goal, anywhere else a goal kick or a corner.
import { dropBall } from './players.js';
import { loftFor, resetBall } from './ball.js';
import { TEAMS } from './teams.js';

export function goalMouth(pitch) {
  const cy = pitch.y + pitch.h / 2;
  return { top: cy - 70, bottom: cy + 70, cy };
}

// The best passing target: a teammate ahead in the aim direction, near the pass
// lane and not marked too tightly.
export function pickPassTarget(state, from, aimX, aimY) {
  let best = null;
  let bestScore = -Infinity;
  for (const p of state.players) {
    if (p.team !== from.team || p === from || p.role === 'keeper') continue;
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || dist > 520) continue;
    const dot = (dx * aimX + dy * aimY) / (dist * Math.hypot(aimX, aimY) || 1);
    if (dot < 0.15) continue;
    let nearestFoe = Infinity;
    for (const q of state.players) {
      if (q.team === from.team) continue;
      nearestFoe = Math.min(nearestFoe, Math.hypot(q.x - p.x, q.y - p.y));
    }
    const score = dot * 2 - dist / 400 + Math.min(1, nearestFoe / 160);
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

export function doPass(state, from, aimX, aimY) {
  const target = pickPassTarget(state, from, aimX, aimY);
  if (!target) return false;
  const dx = target.x - state.ball.x;
  const dy = target.y - state.ball.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.min(620, 300 + dist * 0.9);
  dropBall(state.ball);
  state.ball.vx = (dx / dist) * speed;
  state.ball.vy = (dy / dist) * speed;
  state.ball.lastTouch = from;
  state.pendingReceiver = target;
  state.sound.kick();
  return true;
}

// A shot at the opposing goal. `power` 0..1 sets speed; accuracy grows with the
// flow bonus (consecutive completed passes) and shrinks with distance.
export function doShoot(state, from, power) {
  const dir = TEAMS[from.team].attackDir;
  const goalX = dir === 1 ? state.pitch.x + state.pitch.w : state.pitch.x;
  const mouth = goalMouth(state.pitch);
  const aimY = mouth.cy + (state.rng() - 0.5) * 110;
  const dx = goalX - state.ball.x;
  const dy = aimY - state.ball.y;
  const dist = Math.hypot(dx, dy);
  const speed = 520 + power * 320;
  const spread = (1 - Math.min(1, state.flowBonus)) * 0.35 + dist / 2400;
  const angle = Math.atan2(dy, dx) + (state.rng() - 0.5) * spread;
  dropBall(state.ball);
  state.ball.vx = Math.cos(angle) * speed;
  state.ball.vy = Math.sin(angle) * speed;
  state.ball.vz = loftFor(speed) * 6;
  state.ball.lastTouch = from;
  state.flowBonus = 0;
  state.sound.kick(true);
}

// A pass counts as complete when its intended receiver traps it: the flow bonus
// grows and the next shot gets steadier.
export function noteReception(state, receiver) {
  if (state.pendingReceiver === receiver) {
    state.flowBonus = Math.min(1, state.flowBonus + 0.25);
    state.flowChain += 1;
    state.pendingReceiver = null;
  }
}

// Goal-line decisions, run every frame while the ball is loose.
export function checkGoalLine(state) {
  const { ball, pitch } = state;
  if (ball.owner) return;
  const mouth = goalMouth(pitch);
  const inMouth = ball.y > mouth.top && ball.y < mouth.bottom;
  const leftLine = pitch.x;
  const rightLine = pitch.x + pitch.w;
  if (ball.x - ball.radius <= leftLine && inMouth) {
    registerGoal(state, 'away', ball);
    return;
  }
  if (ball.x + ball.radius >= rightLine && inMouth) {
    registerGoal(state, 'home', ball);
    return;
  }
  // Out past the line but outside the mouth: a corner or a goal kick.
  if (ball.x < leftLine - 4 || ball.x > rightLine + 4) {
    const last = ball.lastTouch;
    const attackingRight = ball.x > rightLine;
    const byAttacker = last && TEAMS[last.team].attackDir === (attackingRight ? 1 : -1);
    restartDeadBall(state, byAttacker ? 'corner' : 'goalkick', attackingRight ? 'away' : 'home');
  }
}

function registerGoal(state, team, ball) {
  state.score[team] += 1;
  const scorer = ball.lastTouch;
  if (scorer) {
    state.scorers.push({ team, name: scorer.name, number: scorer.number, minute: matchMinute(state) });
  }
  state.phase = 'goal';
  state.phaseT = 0;
  state.banner = 'GOOOL!';
  state.crowdWave = 1;
  state.shake = 14;
  state.sound.goal();
  state.lastGoalTeam = team;
}

export function matchMinute(state) {
  const played = 120 - state.clock;
  return Math.max(1, Math.ceil(played / 60));
}

// After a goal, reset for kickoff with the conceding team to restart.
export function resetKickoff(state, concedingTeam) {
  const { pitch } = state;
  for (const p of state.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.kickCooldown = 0;
  }
  resetBall(state.ball, pitch);
  const taker = state.players.find((p) => p.team === concedingTeam && p.role === 'midfield');
  if (taker) {
    taker.x = pitch.x + pitch.w / 2 - 24;
    taker.y = pitch.y + pitch.h / 2 + 10;
    state.ball.owner = taker;
    taker.hasBall = true;
    state.ball.lastTouch = taker;
  }
  state.controlled = state.players.find((p) => p.team === 'home' && p.number === 10);
  state.pendingReceiver = null;
  state.flowBonus = 0;
  state.flowChain = 0;
  state.phase = 'play';
}

function restartDeadBall(state, kind, team) {
  const { pitch } = state;
  const dir = TEAMS[team].attackDir;
  const taker = state.players.find((p) => p.team === team && p.role !== 'keeper' && p.role !== 'forward')
    ?? state.players.find((p) => p.team === team && p.role !== 'keeper');
  if (!taker) return;
  if (kind === 'corner') {
    const cornerX = dir === 1 ? pitch.x + pitch.w - 26 : pitch.x + 26;
    const cornerY = state.ball.y < pitch.y + pitch.h / 2 ? pitch.y + 26 : pitch.y + pitch.h - 26;
    state.ball.x = cornerX;
    state.ball.y = cornerY;
  } else {
    const gx = dir === 1 ? pitch.x + 40 : pitch.x + pitch.w - 40;
    state.ball.x = gx;
    state.ball.y = pitch.y + pitch.h / 2;
  }
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.owner = taker;
  taker.hasBall = true;
  taker.x = state.ball.x - dir * 22;
  taker.y = state.ball.y;
  state.ball.lastTouch = taker;
  state.pendingReceiver = null;
}

// ---- Penalties: a tied match is decided by three kicks a side. ----
export function startPenalties(state) {
  state.phase = 'penalty';
  state.phaseT = 0;
  state.penalty = {
    round: 1,
    turn: 'home', // home kicks first each round
    kicks: { home: [], away: [] },
    aiming: false,
    result: null,
    done: false,
    winner: null,
  };
  state.banner = 'PENALTIES!';
  state.sound.whistle();
}

export function takePenaltyKick(state, zone) {
  const pen = state.penalty;
  if (!pen || pen.done || pen.aiming) return;
  pen.aiming = true;
  const keeperZone = Math.floor(state.rng() * 3); // 0 left, 1 centre, 2 right
  const scored = keeperZone !== zone;
  pen.kicks[pen.turn].push(scored);
  pen.result = { zone, keeperZone, scored, team: pen.turn };
  state.sound.kick(true);
  if (scored) state.sound.goal();
}

export function advancePenalty(state) {
  const pen = state.penalty;
  if (!pen || pen.done) return;
  if (pen.turn === 'home') {
    pen.turn = 'away';
  } else {
    pen.turn = 'home';
    pen.round += 1;
  }
  pen.aiming = false;
  pen.result = null;
  if (pen.round > 3) {
    const homeGoals = pen.kicks.home.filter(Boolean).length;
    const awayGoals = pen.kicks.away.filter(Boolean).length;
    pen.done = true;
    pen.winner = homeGoals === awayGoals ? (state.rng() < 0.5 ? 'home' : 'away') : homeGoals > awayGoals ? 'home' : 'away';
    if (homeGoals === awayGoals) {
      // Sudden luck on a dead level shootout: the coin toss above decides it.
      if (pen.winner === 'home') pen.kicks.home.push(true);
      else pen.kicks.away.push(true);
    }
  }
}
