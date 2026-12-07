// Seeded random numbers for Derby Senja. Every random choice in the game goes
// through one of these generators so a fixed seed always replays the same match:
// screenshots stay reproducible and the game never needs Math.random().
export function makeRng(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an element from an array with a seeded generator.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// A number in [min, max) from a seeded generator.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}
