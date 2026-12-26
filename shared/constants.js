export const VERSION = 1;
export const TICK_RATE = 30;       // simulation steps per second
export const SNAPSHOT_RATE = 15;   // network snapshots per second
export const INTERP_DELAY = 0.14;  // seconds remote actors are rendered in the past
export const MAX_PLAYERS = 4;
export const INVENTORY_SLOTS = 8;

export const PLAYER = {
  radius: 0.3, eye: 1.64, eyeCrouch: 0.92,
  walk: 2.7, sprint: 4.7, crouch: 1.35, accel: 14,
  jump: 3.4, gravity: 11,
  staminaDrain: 17, staminaRegen: 12,
  reach: 2.5, bleedOut: 40, reviveTime: 3.5,
};

export const BTN = { SPRINT: 1, CROUCH: 2, JUMP: 4, HOLD: 8 };

// Difficulty changes how the entities behave as well as how hard they hit.
export const DIFFICULTY = {
  matinee:  { name: 'Matinee',          desc: 'Slow to notice you. Batteries last.', damage: 24, sense: 0.65, speed: 0.9,  cooldown: 1.6, drain: 0.6, sanity: 0.6, search: 6 },
  standard: { name: 'Evening Showing',  desc: 'The intended experience.',            damage: 36, sense: 1.0,  speed: 1.0,  cooldown: 1.0, drain: 1.0, sanity: 1.0, search: 10 },
  midnight: { name: 'Midnight Showing', desc: 'It searches longer and checks lockers.', damage: 48, sense: 1.3,  speed: 1.06, cooldown: 0.7, drain: 1.3, sanity: 1.3, search: 16 },
};

// Seconds between jumpscares, picked at random each time. Every player chooses their own.
export const SCARES = { off: null, rare: [150, 380], normal: [55, 210], often: [22, 90] };

export const OUTFITS = {
  patron:        { name: 'The Patron',         level: 1, coat: 0x3a3f4a, trim: 0x1d1f26, hat: null,    desc: 'You came to see a film.' },
  usher:         { name: 'The Usher',          level: 2, coat: 0x6e1a20, trim: 0xc09a4a, hat: 'pillbox', desc: 'Eclipse staff uniform, 1987.' },
  projectionist: { name: 'The Projectionist',  level: 3, coat: 0x4d4636, trim: 0x26221a, hat: 'cap',   desc: 'Smells of hot celluloid.' },
  investigator:  { name: 'The Investigator',   level: 5, coat: 0x8a7552, trim: 0x3b3123, hat: 'fedora', desc: 'Blackwood PD never closed the file.' },
  critic:        { name: 'The Critic',         level: 7, coat: 0x20242c, trim: 0x7d1f2b, hat: 'beret', desc: 'Two stars. Would not leave.' },
  starlet:       { name: 'The Leading Role',   level: 10, coat: 0xb9b2a0, trim: 0x8d8674, hat: null,   desc: 'You were cast before you arrived.' },
};

export const XP_PER_LEVEL = (lvl) => 200 + (lvl - 1) * 120;
export function levelFromXp(xp) {
  let lvl = 1, left = xp;
  while (left >= XP_PER_LEVEL(lvl)) { left -= XP_PER_LEVEL(lvl); lvl++; }
  return { level: lvl, into: left, need: XP_PER_LEVEL(lvl) };
}
