// The pitch at dusk: mown stripes, chalk lines, two goals with nets, corner
// flags, and a ring of supporters around the ground who jump in a wave when a
// goal goes in. Everything is drawn in code — no image assets.
import { goalMouth } from './actions.js';

export function drawPitch(ctx, state, time) {
  const { pitch } = state;
  // Dusk sky behind the ground.
  const sky = ctx.createLinearGradient(0, 0, 0, 90);
  sky.addColorStop(0, '#2b1a4d');
  sky.addColorStop(0.6, '#7a2d5e');
  sky.addColorStop(1, '#e8734a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ctx.canvas.width, 96);
  // Floodlight glow.
  ctx.fillStyle = 'rgba(255, 244, 200, 0.16)';
  ctx.beginPath();
  ctx.ellipse(180, 40, 260, 60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1100, 40, 260, 60, 0, 0, Math.PI * 2);
  ctx.fill();

  drawCrowd(ctx, state, time);

  // Grass with alternating mow stripes.
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d9b4f' : '#358a45';
    ctx.fillRect(pitch.x + (i * pitch.w) / stripes, pitch.y, pitch.w / stripes + 1, pitch.h);
  }
  // A warm sunset tint on the far half of the grass.
  const tint = ctx.createLinearGradient(pitch.x, pitch.y, pitch.x, pitch.y + pitch.h);
  tint.addColorStop(0, 'rgba(232, 115, 74, 0.10)');
  tint.addColorStop(1, 'rgba(232, 115, 74, 0.0)');
  ctx.fillStyle = tint;
  ctx.fillRect(pitch.x, pitch.y, pitch.w, pitch.h);

  // Chalk lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(pitch.x, pitch.y, pitch.w, pitch.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(pitch.x + pitch.w / 2, pitch.y);
  ctx.lineTo(pitch.x + pitch.w / 2, pitch.y + pitch.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pitch.x + pitch.w / 2, pitch.y + pitch.h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(pitch.x + pitch.w / 2, pitch.y + pitch.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const dir of [1, -1]) {
    const edgeX = dir === 1 ? pitch.x : pitch.x + pitch.w;
    const sx = dir === 1 ? 1 : -1;
    ctx.strokeRect(Math.min(edgeX, edgeX + sx * 150), pitch.y + pitch.h / 2 - 170, 150, 340);
    ctx.strokeRect(Math.min(edgeX, edgeX + sx * 62), pitch.y + pitch.h / 2 - 96, 62, 192);
    ctx.beginPath();
    ctx.arc(edgeX + sx * 108, pitch.y + pitch.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(edgeX + sx * 108, pitch.y + pitch.h / 2, 62, dir === 1 ? -0.9 : Math.PI - 0.9, dir === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs and flags.
  for (const cx of [pitch.x, pitch.x + pitch.w]) {
    for (const cy of [pitch.y, pitch.y + pitch.h]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - 26);
      ctx.stroke();
      ctx.fillStyle = '#ff5a3c';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 26);
      ctx.lineTo(cx + 13, cy - 21);
      ctx.lineTo(cx, cy - 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 3;
    }
  }
  drawGoals(ctx, state);
}

function drawGoals(ctx, state) {
  const { pitch } = state;
  const mouth = goalMouth(pitch);
  const depth = 26;
  for (const dir of [1, -1]) {
    const lineX = dir === 1 ? pitch.x : pitch.x + pitch.w;
    const backX = lineX - dir * depth;
    // Net: a pale mesh behind the goal line.
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.fillRect(Math.min(lineX, backX), mouth.top, depth, mouth.bottom - mouth.top);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let y = mouth.top + 12; y < mouth.bottom; y += 12) {
      ctx.beginPath();
      ctx.moveTo(Math.min(lineX, backX), y);
      ctx.lineTo(Math.max(lineX, backX), y);
      ctx.stroke();
    }
    for (let x = Math.min(lineX, backX) + 8; x < Math.max(lineX, backX); x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, mouth.top);
      ctx.lineTo(x, mouth.bottom);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, mouth.top);
    ctx.lineTo(backX, mouth.top);
    ctx.lineTo(backX, mouth.bottom);
    ctx.lineTo(lineX, mouth.bottom);
    ctx.stroke();
  }
}

// The crowd: coloured dots in the stands around the pitch. A goal sets off a
// wave — each supporter's jump is offset by their distance along the stands.
function drawCrowd(ctx, state, time) {
  const { pitch } = state;
  const palette = ['#ff5a3c', '#ffd23e', '#ffffff', '#37c6e0', '#ff8fb3', '#9dff6e'];
  const wave = state.crowdWave;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  let i = 0;
  const dot = (x, y, phase) => {
    const jump = wave > 0 ? Math.max(0, Math.sin(time * 6 - phase)) * 14 * wave : Math.sin(time * 2 + phase) * 1.5;
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.arc(x, y - jump, 4.5, 0, Math.PI * 2);
    ctx.fill();
    i++;
  };
  // Top and bottom stands.
  for (let x = pitch.x - 20; x <= pitch.x + pitch.w + 20; x += 17) {
    dot(x, pitch.y - 14, (x - pitch.x) / 60);
    dot(x, pitch.y - 30, (x - pitch.x) / 60 + 1);
    dot(x, H - 14, (x - pitch.x) / 60 + 2);
    dot(x, H - 30, (x - pitch.x) / 60 + 3);
  }
  // Side stands (behind the goals).
  for (let y = pitch.y + 10; y <= pitch.y + pitch.h - 10; y += 17) {
    dot(pitch.x - 44, y, (y - pitch.y) / 60 + 4);
    dot(pitch.x - 60, y, (y - pitch.y) / 60 + 5);
    dot(pitch.x + pitch.w + 44, y, (y - pitch.y) / 60 + 6);
    dot(pitch.x + pitch.w + 60, y, (y - pitch.y) / 60 + 7);
  }
  void W;
}
