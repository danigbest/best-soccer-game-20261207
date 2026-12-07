// The ball: position, velocity, height (for lofted shots) and a short trail so it
// stays readable at full speed. Friction rolls it to a stop; the posts and the
// goal frame bounce it back; the goal line itself is checked by actions.js.
export function makeBall(pitch) {
  return {
    x: pitch.x + pitch.w / 2,
    y: pitch.y + pitch.h / 2,
    vx: 0,
    vy: 0,
    z: 0, // height above the grass, in pixels
    vz: 0,
    radius: 7,
    trail: [],
    owner: null, // the player currently dribbling it, if any
    lastTouch: null,
  };
}

export function resetBall(ball, pitch) {
  ball.x = pitch.x + pitch.w / 2;
  ball.y = pitch.y + pitch.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.trail.length = 0;
  ball.owner = null;
  ball.lastTouch = null;
}

const FRICTION = 0.985; // per-frame roll decay at 60 fps
const GRAVITY = 900; // px/s^2 pulling a lofted ball back to the grass

export function updateBall(ball, dt, pitch) {
  const step = dt * 60;
  if (ball.owner) {
    // Dribbling: the ball rides just ahead of its owner's feet.
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.facing ?? 0) * 16;
    ball.y = o.y + Math.sin(o.facing ?? 0) * 16;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vx *= Math.pow(FRICTION, step);
    ball.vy *= Math.pow(FRICTION, step);
    if (Math.abs(ball.vx) < 4) ball.vx = 0;
    if (Math.abs(ball.vy) < 4) ball.vy = 0;
    // Loft: rise, then gravity pulls the ball down; it lands flat.
    if (ball.z > 0 || ball.vz !== 0) {
      ball.z += ball.vz * dt;
      ball.vz -= GRAVITY * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        ball.vz = 0;
      }
    }
  }
  // Keep the trail short: the last few spots the ball occupied.
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 7) ball.trail.shift();
  // The outer walls bounce the ball back, except inside a goal mouth where the
  // goal line is open (actions.js decides a goal there first).
  const top = pitch.y;
  const bottom = pitch.y + pitch.h;
  if (ball.y - ball.radius < top) {
    ball.y = top + ball.radius;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y + ball.radius > bottom) {
    ball.y = bottom - ball.radius;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
}

// A shot's loft: how high the ball flies, in pixels, from its speed.
export function loftFor(speed) {
  return Math.min(46, 14 + speed * 0.045);
}
