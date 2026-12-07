// Derby Senja — bootstrap and game loop. One match lasts two minutes of play;
// the clock only runs while the ball is live, and the match ends at 00:00 with
// a full-time screen, or penalties when the score is level.
import { makeRng } from './rng.js';
import { makePlayers, captain } from './teams.js';
import { makeBall, updateBall, resetBall } from './ball.js';
import { driveControlled, tryCollect, dropBall, clampToPitch, switchControl } from './players.js';
import { updateAI } from './ai.js';
import {
  doPass,
  doShoot,
  checkGoalLine,
  resetKickoff,
  noteReception,
  startPenalties,
  takePenaltyKick,
  advancePenalty,
} from './actions.js';
import { makeInput, attachInput, consumeQueued } from './input.js';
import { drawGame } from './render.js';
import { SoundFX } from './audio.js';
import { applyShot } from './shots.js';

const W = 1280;
const H = 800;
const MATCH_SECONDS = 120;

const params = new URLSearchParams(window.location.search);
const SEED = Number(params.get('seed') || 7);
const SHOT = params.get('shot');
const AUTOPLAY = params.get('autoplay') === '1';
const FAST = Number(params.get('ff') || 1); // clock multiplier for self-tests
const SELFTEST = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  pitch: { x: 90, y: 110, w: 1100, h: 620 },
  rng: makeRng(SEED),
  phase: 'kickoff',
  phaseT: 0,
  clock: MATCH_SECONDS,
  score: { home: 0, away: 0 },
  scorers: [],
  flowChain: 0,
  flowBonus: 0,
  pendingReceiver: null,
  banner: null,
  crowdWave: 0,
  shake: 0,
  queuePass: null,
  queueShot: null,
  penalty: null,
  penaltyWinner: null,
  lastGoalTeam: null,
  restartRequested: false,
  fulltimeClick: null,
  penaltyClick: null,
  playAgainRect: null,
  input: makeInput(),
  sound: new SoundFX(),
  ball: null,
  players: [],
  controlled: null,
  goalsSeen: 0,
  time: 0,
};

state.ball = makeBall(state.pitch);
state.players = makePlayers(state.pitch, state.rng);
state.controlled = captain(state.players);
// The captain starts with the ball at his feet.
state.ball.owner = state.controlled;
state.controlled.hasBall = true;
state.ball.lastTouch = state.controlled;

attachInput(state, canvas);
window.addEventListener('pointerdown', () => state.sound.unlock(), { once: true });
window.addEventListener('keydown', () => state.sound.unlock(), { once: true });

let shotApplied = false;
if (SHOT) {
  shotApplied = applyShot(state, SHOT);
  if (shotApplied) state.frozen = true; // screenshot scenes do not advance
}
window.__derby = state; // inspectable for play-tests, not part of gameplay

function restartMatch() {
  state.score = { home: 0, away: 0 };
  state.scorers = [];
  state.clock = MATCH_SECONDS;
  state.flowChain = 0;
  state.flowBonus = 0;
  state.penalty = null;
  state.penaltyWinner = null;
  state.banner = null;
  state.crowdWave = 0;
  state.goalsSeen = 0;
  state.rng = makeRng(SEED);
  state.players = makePlayers(state.pitch, state.rng);
  state.ball = makeBall(state.pitch);
  state.controlled = captain(state.players);
  state.ball.owner = state.controlled;
  state.controlled.hasBall = true;
  state.ball.lastTouch = state.controlled;
  state.phase = 'kickoff';
  state.phaseT = 0;
  state.sound.whistle();
}

function update(dt) {
  state.time += dt;
  state.phaseT += dt;
  if (state.crowdWave > 0) state.crowdWave = Math.max(0, state.crowdWave - dt * 0.35);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);

  if (state.phase === 'kickoff') {
    if (state.input.passQueued || state.input.shootQueued || state.input.up || state.input.down || state.input.left || state.input.right) {
      state.phase = 'play';
      state.phaseT = 0;
      state.sound.whistle();
      state.input.passQueued = false;
      state.input.shootQueued = false;
    }
    return;
  }

  if (state.phase === 'goal') {
    // Let the banner breathe, then kick off again.
    updateBall(state.ball, dt, state.pitch);
    if (state.phaseT > 2.2) resetKickoff(state, state.lastGoalTeam === 'home' ? 'away' : 'home');
    return;
  }

  if (state.phase === 'penalty') {
    handlePenaltyClicks();
    if (state.penalty && state.penalty.done && state.phaseT > 1.6) {
      state.penaltyWinner = state.penalty.winner;
      state.phase = 'fulltime';
      state.phaseT = 0;
      state.sound.whistle(true);
    }
    return;
  }

  if (state.phase === 'fulltime') {
    if (state.restartRequested) {
      state.restartRequested = false;
      restartMatch();
      return;
    }
    if (state.fulltimeClick && state.playAgainRect) {
      const c = state.fulltimeClick;
      const r = state.playAgainRect;
      if (c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h) restartMatch();
      state.fulltimeClick = null;
    }
    return;
  }

  if (state.phase !== 'play') return;

  // The clock runs only while the ball is live.
  state.clock = Math.max(0, state.clock - dt);
  if (state.clock <= 0) {
    endOfMatch();
    return;
  }

  const fired = consumeQueued(state);
  const carrier = state.ball.owner;

  if (AUTOPLAY) {
    autopilot(dt);
  } else if (state.controlled) {
    driveControlled(state.controlled, state.input, dt);
    clampToPitch(state.controlled, state.pitch, 14);
  }

  if (carrier === state.controlled || (AUTOPLAY && carrier)) {
    const me = carrier;
    if (fired.pass) {
      const aimX = state.input.aimX || 1;
      const aimY = state.input.aimY || 0;
      if (doPass(state, me, aimX, aimY)) state.flowChain = Math.max(state.flowChain, 0);
    }
    if (fired.shoot) doShoot(state, me, 0.85);
  }
  if (state.queuePass && state.queuePass.player === state.ball.owner) {
    const p = state.queuePass.player;
    const mates = state.players.filter((q) => q.team === p.team && q !== p && q.role !== 'keeper');
    const target = mates.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b), mates[0]);
    if (target) doPass(state, p, target.x - p.x, target.y - p.y);
  }
  if (state.queueShot && state.queueShot.player === state.ball.owner) {
    doShoot(state, state.queueShot.player, state.queueShot.power);
  }
  state.queuePass = null;
  state.queueShot = null;

  updateAI(state, dt);
  updateBall(state.ball, dt, state.pitch);
  tryCollect(state.ball, state.players);
  if (state.ball.owner && state.pendingReceiver === state.ball.owner) {
    noteReception(state, state.ball.owner);
  }
  checkGoalLine(state);
  if (state.phase === 'play' && state.score.home + state.score.away > state.goalsSeen) {
    state.goalsSeen = state.score.home + state.score.away;
  }
}

// Autopilot: drives the controlled player like a simple AI so a full match can
// be played without a human — used by the self-test and by ?autoplay=1.
function autopilot(dt) {
  const me = state.controlled;
  if (!me) return;
  const ball = state.ball;
  if (ball.owner === me) {
    const goalX = state.pitch.x + state.pitch.w;
    const goalY = state.pitch.y + state.pitch.h / 2;
    const dist = Math.hypot(goalX - me.x, goalY - me.y);
    if (dist < 260) {
      doShoot(state, me, 0.85);
      return;
    }
    const dir = Math.atan2(goalY - me.y, goalX - me.x);
    me.x += Math.cos(dir) * me.speed * dt;
    me.y += Math.sin(dir) * me.speed * dt;
    me.facing = dir;
    clampToPitch(me, state.pitch, 14);
    return;
  }
  if (ball.owner && ball.owner.team === 'home') {
    // Support the carrier from a wide lane.
    const tx = ball.x + 120;
    const ty = me.y < state.pitch.y + state.pitch.h / 2 ? state.pitch.y + 160 : state.pitch.y + state.pitch.h - 160;
    const d = Math.hypot(tx - me.x, ty - me.y);
    if (d > 12) {
      me.x += ((tx - me.x) / d) * me.speed * 0.85 * dt;
      me.y += ((ty - me.y) / d) * me.speed * 0.85 * dt;
    }
    return;
  }
  // Chase the loose ball; switch control to whoever is nearest it.
  const nearest = state.players
    .filter((p) => p.team === 'home' && p.role !== 'keeper')
    .reduce((a, b) => (Math.hypot(a.x - ball.x, a.y - ball.y) < Math.hypot(b.x - ball.x, b.y - ball.y) ? a : b));
  if (nearest !== me) state.controlled = nearest;
  const d = Math.hypot(ball.x - me.x, ball.y - me.y);
  if (d > 10) {
    me.x += ((ball.x - me.x) / d) * me.speed * dt;
    me.y += ((ball.y - me.y) / d) * me.speed * dt;
    me.facing = Math.atan2(ball.y - me.y, ball.x - me.x);
  }
  clampToPitch(me, state.pitch, 14);
}

function handlePenaltyClicks() {
  const pen = state.penalty;
  if (!pen || pen.done) return;
  // In autopilot the shootout picks the middle zone with a seeded wobble.
  if (AUTOPLAY && !pen.aiming) {
    takePenaltyKick(state, Math.floor(state.rng() * 3));
    state.penaltyT = 0;
    return;
  }
  if (state.penaltyClick) {
    const c = state.penaltyClick;
    state.penaltyClick = null;
    const W = 1280;
    const gx = W / 2 - 210;
    const gy = 230;
    const gw = 420;
    const gh = 190;
    if (c.x >= gx && c.x <= gx + gw && c.y >= gy && c.y <= gy + gh) {
      const zone = Math.min(2, Math.floor(((c.x - gx) / gw) * 3));
      takePenaltyKick(state, zone);
    }
  }
  if (pen.result && state.phaseT > 1.1) {
    advancePenalty(state);
    state.phaseT = 0;
  }
}

function endOfMatch() {
  state.clock = 0;
  dropBall(state.ball);
  state.sound.whistle(true);
  if (state.score.home === state.score.away) {
    startPenalties(state);
  } else {
    state.phase = 'fulltime';
    state.phaseT = 0;
  }
}

let last = performance.now();
let selftestStage = 0; // 0 playing, 1 full-time reached, 2 restarted, 3 done
function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const dt = state.frozen ? 0 : rawDt * FAST;
  if (dt > 0) update(dt);
  drawGame(ctx, state, state.time);

  if (SELFTEST) {
    if (selftestStage === 0 && (state.phase === 'fulltime' || state.phase === 'penalty')) {
      selftestStage = 1;
      window.__selftestPhase = state.phase;
      window.__selftestScore = `${state.score.home}-${state.score.away}`;
      window.__selftestGoals = state.goalsSeen;
    }
    if (selftestStage === 1 && state.phase === 'fulltime') {
      // Press Play again and confirm the match restarts.
      state.restartRequested = true;
      selftestStage = 2;
    }
    if (selftestStage === 2 && state.phase === 'kickoff' && state.clock === MATCH_SECONDS) {
      selftestStage = 3;
      const detail = `SELFTEST PASS phase=${window.__selftestPhase} score=${window.__selftestScore} goals=${window.__selftestGoals} restart=ok`;
      window.__selftest = detail;
      document.title = detail;
    }
    if (selftestStage === 0 && state.phase === 'kickoff' && state.time > 2) {
      // Never stuck on the kickoff screen: start the match.
      state.input.passQueued = true;
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
