// Ember Clash — shared tuning: stage size, fighter stats and every move's
// frame data. Both fighters share the same move skeleton but differ in
// reach, damage, speed and special, so the match-up has to be learned.
export const VIEW_W = 960;
export const VIEW_H = 540;
export const FLOOR_Y = 472;
export const GRAVITY = 2100;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

// A move is data, not code: startup / active / recovery in seconds, the
// reach of its hit box, damage, knockback and how long the action freezes.
export const MOVES = {
  punch: { startup: 0.07, active: 0.06, recovery: 0.13, reach: 54, damage: 5, knockback: 90, hitStop: 0.055, meter: 8 },
  kick: { startup: 0.15, active: 0.08, recovery: 0.22, reach: 86, damage: 9, knockback: 190, hitStop: 0.075, meter: 12 },
  airKick: { startup: 0.05, active: 0.22, recovery: 0.10, reach: 70, damage: 8, knockback: 160, hitStop: 0.07, meter: 10 },
  // Fox only: a travelling ember bolt. Badger only: an armoured shoulder rush.
  emberBolt: { startup: 0.18, active: 0.05, recovery: 0.30, reach: 40, damage: 4, knockback: 60, hitStop: 0.06, meter: 0 },
  boulderRush: { startup: 0.20, active: 0.34, recovery: 0.30, reach: 96, damage: 16, knockback: 320, hitStop: 0.10, meter: 0 },
};

export const FIGHTERS = {
  fox: {
    id: 'fox',
    name: 'PIP',
    title: 'the Ember Fox',
    colour: '#ff7a1a',
    dark: '#c24e00',
    light: '#ffb347',
    flash: '#ffc46b',
    speed: 268,
    jumpVel: 760,
    width: 58,
    height: 104,
    punchDamage: 5,
    kickDamage: 9,
    special: 'emberBolt',
    specialName: 'EMBER BOLT',
    blurb: 'Fast feet, long tail, throws fire.',
  },
  badger: {
    id: 'badger',
    name: 'BRAM',
    title: 'the Boulder Badger',
    colour: '#8d99ae',
    dark: '#4a5568',
    light: '#e8edf2',
    flash: '#cdd7e4',
    speed: 208,
    jumpVel: 680,
    width: 72,
    height: 112,
    punchDamage: 7,
    kickDamage: 12,
    special: 'boulderRush',
    specialName: 'BOULDER RUSH',
    blurb: 'Slow, heavy, walks through hits.',
  },
};

// Deterministic RNG (mulberry32) so staged screenshots always match.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
