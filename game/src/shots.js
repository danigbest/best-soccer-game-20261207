// Reproducible screenshot scenes: `?shot=<name>&seed=<n>` freezes the game in a
// chosen moment so a screenshot is the same render every time. The scenes reuse
// the real match state — kickoff lines, a live attack, a goal, the full-time
// screen — never a picture drawn only for the screenshot.

export function applyShot(state, name) {
  if (name === 'kickoff') {
    state.phase = 'kickoff';
    state.phaseT = 0;
    state.clock = 120;
    state.score = { home: 0, away: 0 };
    state.scorers = [];
    return true;
  }
  if (name === 'buildup') {
    // Mid-attack: Garuda Senja have worked the ball up the right wing, a pass
    // is in flight, the nearest defender is pressing, stamina is half spent.
    state.phase = 'play';
    state.clock = 74;
    state.score = { home: 0, away: 0 };
    const ball = state.ball;
    const passer = state.players.find((p) => p.team === 'home' && p.number === 8);
    const winger = state.players.find((p) => p.team === 'home' && p.number === 10);
    const presser = state.players.find((p) => p.team === 'away' && p.number === 7);
    passer.x = state.pitch.x + state.pitch.w * 0.58;
    passer.y = state.pitch.y + state.pitch.h * 0.3;
    winger.x = state.pitch.x + state.pitch.w * 0.78;
    winger.y = state.pitch.y + state.pitch.h * 0.22;
    presser.x = passer.x + 46;
    presser.y = passer.y + 30;
    ball.owner = null;
    ball.x = passer.x + 70;
    ball.y = passer.y - 26;
    ball.vx = 320;
    ball.vy = -120;
    ball.trail = [
      { x: passer.x + 10, y: passer.y - 4 },
      { x: passer.x + 30, y: passer.y - 11 },
      { x: passer.x + 50, y: passer.y - 18 },
    ];
    ball.lastTouch = passer;
    state.pendingReceiver = winger;
    state.flowChain = 2;
    state.flowBonus = 0.5;
    state.controlled = winger;
    winger.stamina = 52;
    return true;
  }
  if (name === 'goal') {
    // The moment the ball crosses the line: banner up, crowd waving, 1–0.
    state.phase = 'goal';
    state.phaseT = 0.4;
    state.clock = 41;
    state.score = { home: 1, away: 0 };
    const striker = state.players.find((p) => p.team === 'home' && p.number === 9);
    striker.x = state.pitch.x + state.pitch.w - 130;
    striker.y = state.pitch.y + state.pitch.h / 2 + 24;
    state.ball.owner = null;
    state.ball.x = state.pitch.x + state.pitch.w - 4;
    state.ball.y = state.pitch.y + state.pitch.h / 2 - 12;
    state.ball.vx = 260;
    state.ball.vy = -30;
    state.ball.trail = [
      { x: state.ball.x - 90, y: state.ball.y + 18 },
      { x: state.ball.x - 60, y: state.ball.y + 10 },
      { x: state.ball.x - 30, y: state.ball.y + 2 },
    ];
    state.ball.lastTouch = striker;
    state.scorers = [{ team: 'home', name: striker.name, number: striker.number, minute: 1 }];
    state.banner = 'GOOOL!';
    state.crowdWave = 1;
    state.shake = 6;
    return true;
  }
  if (name === 'fulltime') {
    // A finished final: 2–1, scorers listed, clock at zero, Play again showing.
    state.phase = 'fulltime';
    state.phaseT = 0;
    state.clock = 0;
    state.score = { home: 2, away: 1 };
    state.scorers = [
      { team: 'home', name: 'Fajar Nugroho', number: 10, minute: 1 },
      { team: 'away', name: 'Eko Saputra', number: 11, minute: 2 },
      { team: 'home', name: 'Andi Wijaya', number: 9, minute: 2 },
    ];
    state.banner = null;
    return true;
  }
  return false;
}
