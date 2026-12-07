// The two teams of the Kampung Cup final: Garuda Senja (gold, attacks right) and
// Elang Pantai (sea blue, attacks left). Each team is six players — one keeper and
// five outfielders in a 2-2-1 shape — with home-grown names, shirt numbers and
// starting spots on the pitch. Nothing here is copied from a real club.
import { range } from './rng.js';

export const TEAMS = {
  home: {
    key: 'home',
    name: 'GARUDA SENJA',
    short: 'GARUDA',
    color: '#f5b301',
    trim: '#7a4d00',
    text: '#3a2a00',
    attackDir: 1, // attacks the right-hand goal
    players: [
      { name: 'Budi Santoso', number: 1, role: 'keeper', x: 0.06, y: 0.5 },
      { name: 'Agus Prasetyo', number: 4, role: 'defender', x: 0.24, y: 0.28 },
      { name: 'Rizky Ramadhan', number: 5, role: 'defender', x: 0.24, y: 0.72 },
      { name: 'Dedi Kurniawan', number: 8, role: 'midfield', x: 0.42, y: 0.5 },
      { name: 'Fajar Nugroho', number: 10, role: 'forward', x: 0.46, y: 0.22 },
      { name: 'Andi Wijaya', number: 9, role: 'forward', x: 0.46, y: 0.78 },
    ],
  },
  away: {
    key: 'away',
    name: 'ELANG PANTAI',
    short: 'ELANG',
    color: '#1e6fd9',
    trim: '#0b2f66',
    text: '#ffffff',
    attackDir: -1, // attacks the left-hand goal
    players: [
      { name: 'Slamet Riyadi', number: 1, role: 'keeper', x: 0.94, y: 0.5 },
      { name: 'Joko Susilo', number: 3, role: 'defender', x: 0.76, y: 0.28 },
      { name: 'Hendra Gunawan', number: 2, role: 'defender', x: 0.76, y: 0.72 },
      { name: 'Yusuf Maulana', number: 7, role: 'midfield', x: 0.58, y: 0.5 },
      { name: 'Eko Saputra', number: 11, role: 'forward', x: 0.54, y: 0.22 },
      { name: 'Tono Hidayat', number: 10, role: 'forward', x: 0.54, y: 0.78 },
    ],
  },
};

// Build the live player objects for a match. Positions are fractions of the pitch
// rectangle, so the same formation works at any pitch size. A tiny seeded jitter
// keeps the two kickoff lines from looking stamped out by a machine.
export function makePlayers(pitch, rng) {
  const players = [];
  for (const side of ['home', 'away']) {
    const team = TEAMS[side];
    for (const spec of team.players) {
      players.push({
        team: side,
        name: spec.name,
        number: spec.number,
        role: spec.role,
        x: pitch.x + spec.x * pitch.w + range(rng, -6, 6),
        y: pitch.y + spec.y * pitch.h + range(rng, -6, 6),
        vx: 0,
        vy: 0,
        speed: spec.role === 'keeper' ? 150 : spec.role === 'forward' ? 205 : 190,
        stamina: 100,
        hasBall: false,
        homeX: pitch.x + spec.x * pitch.w,
        homeY: pitch.y + spec.y * pitch.h,
        kickCooldown: 0,
      });
    }
  }
  return players;
}

// The captain the human controls at kickoff: Garuda Senja's number 10.
export function captain(players) {
  return players.find((p) => p.team === 'home' && p.number === 10);
}
