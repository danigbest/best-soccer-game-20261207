// Everything the eye sees, drawn in order: dusk sky and pitch, the players and
// the ball with its shadow and trail, the scoreboard and clock up top, then the
// goal banner, the penalty shootout and the full-time screen on top.
import { drawPitch } from './pitch.js';
import { TEAMS } from './teams.js';
import { teamColor, teamTrim } from './players.js';

export function drawGame(ctx, state, time) {
  ctx.save();
  if (state.shake > 0.5) {
    const s = state.shake;
    ctx.translate((Math.sin(time * 61) * s) | 0, (Math.cos(time * 53) * s) | 0);
  }
  drawPitch(ctx, state, time);
  drawBall(ctx, state);
  for (const p of state.players) drawPlayer(ctx, state, p, time);
  ctx.restore();
  drawScoreboard(ctx, state);
  if (state.phase === 'goal' && state.banner) drawBanner(ctx, state);
  if (state.phase === 'penalty') drawPenalties(ctx, state, time);
  if (state.phase === 'fulltime') drawFullTime(ctx, state);
  if (state.phase === 'kickoff') drawKickoffHint(ctx, state);
}

function drawPlayer(ctx, state, p, time) {
  const team = TEAMS[p.team];
  const isControlled = p === state.controlled && state.phase === 'play';
  // Ring and arrow for the player under control.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30 + bob);
    ctx.lineTo(p.x - 7, p.y - 40 + bob);
    ctx.lineTo(p.x + 7, p.y - 40 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 12, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shirt.
  ctx.fillStyle = teamColor(p.team);
  ctx.strokeStyle = teamTrim(p.team);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Number.
  ctx.fillStyle = TEAMS[p.team].text;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // A tired player shows a small puff when their stamina is gone.
  if (p.stamina <= 0 && isControlled) {
    ctx.fillStyle = '#ffdf3e';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('!', p.x + 20, p.y - 16);
  }
}

function drawBall(ctx, state) {
  const b = state.ball;
  // Trail: fading white ghosts of where the ball has been.
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    const alpha = (i / b.trail.length) * 0.25;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const lift = b.z;
  const scale = 1 + lift / 90;
  // Shadow shrinks as the ball climbs.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 8, 8 - Math.min(4, lift / 12), 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball: white with black panels.
  const r = b.radius * scale;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, b.y - lift, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(b.x, b.y - lift, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x - r * 0.55, b.y - lift - r * 0.45, r * 0.2, 0, Math.PI * 2);
  ctx.arc(b.x + r * 0.55, b.y - lift + r * 0.4, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function drawScoreboard(ctx, state) {
  const W = ctx.canvas.width;
  ctx.fillStyle = 'rgba(12, 14, 40, 0.88)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#f5b301';
  ctx.fillRect(0, 64, W, 3);
  // Competition label.
  ctx.fillStyle = '#ffb37a';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KAMPUNG CUP  •  FINAL', 24, 18);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  const scoreText = `GARUDA SENJA  ${state.score.home}  –  ${state.score.away}  ELANG PANTAI`;
  ctx.fillText(scoreText, 24, 44);
  // Clock, big and centred.
  ctx.textAlign = 'center';
  ctx.fillStyle = state.clock <= 15 && state.phase === 'play' ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(formatClock(state.clock), W / 2, 34);
  // Half label under the clock.
  ctx.fillStyle = '#c9c9e0';
  ctx.font = 'bold 12px sans-serif';
  const half = state.phase === 'fulltime' ? 'FULL-TIME' : state.phase === 'penalty' ? 'PENALTIES' : state.clock > 60 ? '1ST HALF' : '2ND HALF';
  ctx.fillText(half, W / 2, 54);
  // Stamina of the controlled player, right side.
  const c = state.controlled;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c9c9e0';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(c ? `STAMINA  ${c.name.toUpperCase()}` : '', W - 24, 18);
  const barX = W - 224;
  const barW = 200;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(barX, 30, barW, 12);
  const staminaFrac = c ? c.stamina / 100 : 0;
  ctx.fillStyle = staminaFrac > 0.35 ? '#37d67a' : staminaFrac > 0 ? '#ffb13e' : '#ff5a3c';
  ctx.fillRect(barX, 30, barW * staminaFrac, 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, 30, barW, 12);
  // Flow bonus: chained passes steady the next shot.
  if (state.flowChain >= 2) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`FLOW x${state.flowChain} — SHOT STEADIED`, W - 24, 56);
  }
}

function drawBanner(ctx, state) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const pop = Math.min(1, state.phaseT * 4);
  ctx.save();
  ctx.translate(W / 2, H / 2 - 40);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(12, 14, 40, 0.82)';
  ctx.fillRect(-260, -52, 520, 104);
  ctx.strokeStyle = '#f5b301';
  ctx.lineWidth = 4;
  ctx.strokeRect(-260, -52, 520, 104);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.banner, 0, -4);
  const scorer = state.scorers[state.scorers.length - 1];
  if (scorer) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`${scorer.name}  •  ${scorer.number}  •  ${scorer.minute}'`, 0, 34);
  }
  ctx.restore();
}

function drawKickoffHint(ctx, state) {
  const W = ctx.canvas.width;
  // Low on the pitch so the centre circle and the ball stay visible.
  const boxY = 596;
  ctx.fillStyle = 'rgba(12, 14, 40, 0.78)';
  ctx.fillRect(W / 2 - 330, boxY, 660, 92);
  ctx.strokeStyle = '#f5b301';
  ctx.lineWidth = 2;
  ctx.strokeRect(W / 2 - 330, boxY, 660, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KICK OFF — DERBY SENJA', W / 2, boxY + 26);
  ctx.fillStyle = '#c9c9e0';
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD move  •  SHIFT sprint  •  SPACE / click pass  •  J / right-click shoot  •  TAB switch', W / 2, boxY + 58);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Press SPACE to kick off', W / 2, boxY + 78);
}

function drawPenalties(ctx, state, time) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const pen = state.penalty;
  ctx.fillStyle = 'rgba(12, 14, 40, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PENALTY SHOOTOUT', W / 2, 130);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`ROUND ${Math.min(pen.round, 3)}  —  ${pen.turn === 'home' ? 'GARUDA SENJA' : 'ELANG PANTAI'} TO KICK`, W / 2, 170);
  // The three aim zones, drawn as a goal seen from the spot.
  const gx = W / 2 - 210;
  const gy = 230;
  const gw = 420;
  const gh = 190;
  ctx.fillStyle = '#3d9b4f';
  ctx.fillRect(gx - 20, gy - 20, gw + 40, gh + 40);
  for (let z = 0; z < 3; z++) {
    const zx = gx + (z * gw) / 3;
    const hover = state.input.mouseX >= zx && state.input.mouseX < zx + gw / 3 && state.input.mouseY >= gy && state.input.mouseY < gy + gh;
    ctx.fillStyle = hover ? 'rgba(255, 210, 62, 0.55)' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(zx + 3, gy + 3, gw / 3 - 6, gh - 6);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(zx, gy, gw / 3, gh);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(['LEFT', 'CENTRE', 'RIGHT'][z], zx + gw / 6, gy + gh / 2);
  }
  if (pen.result) {
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = pen.result.scored ? '#37d67a' : '#ff5a3c';
    ctx.fillText(pen.result.scored ? 'SCORED!' : 'SAVED!', W / 2, 480);
  } else if (!pen.aiming) {
    ctx.fillStyle = '#c9c9e0';
    ctx.font = '16px sans-serif';
    const blink = Math.sin(time * 4) > 0 ? 1 : 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('Click a corner of the goal to take the kick', W / 2, 480);
    ctx.globalAlpha = 1;
  }
  // Tally of kicks so far.
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#f5b301';
  const tally = (arr) => arr.map((s) => (s ? '●' : '○')).join('  ') || '—';
  ctx.fillText(`GARUDA  ${tally(pen.kicks.home)}`, W / 2 - 220, 540);
  ctx.fillStyle = '#6ea8ff';
  ctx.fillText(`ELANG  ${tally(pen.kicks.away)}`, W / 2 + 220, 540);
}

function drawFullTime(ctx, state) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = 'rgba(10, 10, 32, 0.86)';
  ctx.fillRect(0, 0, W, H);
  const homeWon = state.score.home > state.score.away;
  const drawn = state.score.home === state.score.away;
  const title = state.penaltyWinner
    ? state.penaltyWinner === 'home'
      ? 'GARUDA SENJA WIN ON PENALTIES!'
      : 'ELANG PANTAI WIN ON PENALTIES!'
    : homeWon
      ? 'GARUDA SENJA WIN THE KAMPUNG CUP!'
      : drawn
        ? 'FULL-TIME — DEAD LEVEL'
        : 'ELANG PANTAI TAKE THE CUP';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL-TIME', W / 2, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(title, W / 2, 178);
  // Final score, huge.
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, W / 2, 280);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#c9c9e0';
  ctx.fillText('GARUDA SENJA   vs   ELANG PANTAI', W / 2, 322);
  // Scorers.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('GOALSCORERS', W / 2, 372);
  ctx.font = '16px sans-serif';
  if (state.scorers.length === 0) {
    ctx.fillStyle = '#c9c9e0';
    ctx.fillText('No goals — a goalless final under the sunset.', W / 2, 400);
  } else {
    state.scorers.forEach((s, i) => {
      ctx.fillStyle = s.team === 'home' ? '#f5b301' : '#6ea8ff';
      ctx.fillText(`${s.name}  (${s.team === 'home' ? 'GARUDA' : 'ELANG'})  ${s.minute}'`, W / 2, 400 + i * 26);
    });
  }
  // Play again button.
  const bx = W / 2 - 130;
  const by = 560;
  const bw = 260;
  const bh = 58;
  state.playAgainRect = { x: bx, y: by, w: bw, h: bh };
  const hover = state.input.mouseX >= bx && state.input.mouseX <= bx + bw && state.input.mouseY >= by && state.input.mouseY <= by + bh;
  ctx.fillStyle = hover ? '#ffcf3d' : '#f5b301';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#7a4d00';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.fillStyle = '#3a2a00';
  ctx.font = 'bold 24px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('PLAY AGAIN', W / 2, by + bh / 2 + 1);
  ctx.fillStyle = '#c9c9e0';
  ctx.font = '15px sans-serif';
  ctx.fillText('or press ENTER', W / 2, by + bh + 30);
}
