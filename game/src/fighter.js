// Ember Clash — one fighter: physics, state machine and move execution.
// A fighter is always in exactly one state; attacks run their startup /
// active / recovery timers, and only the active window can land a hit.
import { FLOOR_Y, GRAVITY, MOVES } from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  BLOCK: 'block',
  PUNCH: 'punch',
  KICK: 'kick',
  SPECIAL: 'special',
  AIR_KICK: 'airKick',
  HURT: 'hurt',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

const ATTACK_STATE = { punch: STATE.PUNCH, kick: STATE.KICK, airKick: STATE.AIR_KICK };

export function createFighter(def, side, startX) {
  return {
    def,
    side, // 0 = left (P1), 1 = right (P2)
    x: startX,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1,
    state: STATE.IDLE,
    stateT: 0,
    hp: 100,
    meter: 0,
    roundsWon: 0,
    move: null, // { key, data, t, hasHit }
    onGround: true,
    blocking: false,
    armour: false,
    walkPhase: 0,
    flashT: 0,
    specialUsed: 0,
  };
}

export function fighterWidth(f) {
  return f.def.width;
}

export function fighterHeight(f) {
  return f.def.height;
}

function startMove(f, key) {
  const data = { ...MOVES[key] };
  if (key === 'punch') data.damage = f.def.punchDamage;
  if (key === 'kick') data.damage = f.def.kickDamage;
  f.move = { key, data, t: 0, hasHit: false };
  f.state = ATTACK_STATE[key] ?? STATE.SPECIAL;
  f.stateT = 0;
  f.vx = 0;
}

export function tryAttack(f, key, sfx) {
  if (f.state === STATE.KO || f.state === STATE.WIN) return false;
  if (f.state === STATE.HURT || f.state === STATE.BLOCKSTUN) return false;
  if (f.move) return false;
  if (key === 'airKick' && f.onGround) return false;
  if ((key === 'punch' || key === 'kick') && !f.onGround) return false;
  startMove(f, key);
  if (sfx) sfx.swing();
  return true;
}

export function trySpecial(f, sfx) {
  if (f.state === STATE.KO || f.state === STATE.WIN) return false;
  if (f.move || f.state === STATE.HURT || f.state === STATE.BLOCKSTUN) return false;
  if (f.meter < 50) return false;
  f.meter -= 50;
  f.specialUsed += 1;
  startMove(f, f.def.special);
  if (sfx) sfx.special();
  return true;
}

// The hit box of the attack while it is in its active window, else null.
export function attackBox(f) {
  if (!f.move) return null;
  const { data, t } = f.move;
  if (t < data.startup || t >= data.startup + data.active) return null;
  const w = f.def.width;
  const front = f.facing === 1 ? f.x + w / 2 : f.x - w / 2;
  const reach = data.reach;
  const x0 = f.facing === 1 ? front : front - reach;
  const y0 = f.y - f.def.height + (f.move.key === 'airKick' ? 26 : 18);
  return { x: x0, y: y0, w: reach, h: 52 };
}

export function hurtBox(f) {
  return {
    x: f.x - f.def.width / 2,
    y: f.y - f.def.height,
    w: f.def.width,
    h: f.def.height,
  };
}

export function isAttacking(f) {
  return f.move !== null;
}

export function isBusy(f) {
  return f.move !== null || f.state === STATE.HURT || f.state === STATE.BLOCKSTUN;
}

export function applyHit(f, data, fromX) {
  f.hp = Math.max(0, f.hp - data.damage);
  f.move = null;
  f.state = STATE.HURT;
  f.stateT = 0;
  f.flashT = 0.12;
  const dir = f.x < fromX ? -1 : 1;
  f.vx = dir * data.knockback;
  if (!f.onGround) f.vy = -260;
}

export function applyBlock(f, data, fromX) {
  f.hp = Math.max(0, f.hp - 1); // chip damage only
  f.move = null;
  f.state = STATE.BLOCKSTUN;
  f.stateT = 0;
  f.flashT = 0.08;
  const dir = f.x < fromX ? -1 : 1;
  f.vx = dir * data.knockback * 0.35;
}

export function setKo(f) {
  f.move = null;
  f.state = STATE.KO;
  f.stateT = 0;
  f.vx = 0;
}

export function setWin(f) {
  f.move = null;
  f.state = STATE.WIN;
  f.stateT = 0;
  f.vx = 0;
}

// One simulation step for a fighter. `ctl` is { move, jump, block, punch,
// kick, special } for this tick; `opponent` is only used for facing.
export function stepFighter(f, dt, ctl, opponent, sfx) {
  f.stateT += dt;
  if (f.flashT > 0) f.flashT -= dt;

  // Facing always tracks the opponent while free to act.
  if (!isBusy(f) && f.state !== STATE.KO && f.state !== STATE.WIN) {
    f.facing = opponent.x >= f.x ? 1 : -1;
  }

  if (f.state === STATE.KO || f.state === STATE.WIN) {
    f.vx *= 0.8;
    f.x += f.vx * dt;
    return;
  }

  // Stun states just decay.
  if (f.state === STATE.HURT) {
    if (f.stateT > 0.32) { f.state = STATE.IDLE; f.stateT = 0; }
  } else if (f.state === STATE.BLOCKSTUN) {
    if (f.stateT > 0.22) { f.state = STATE.IDLE; f.stateT = 0; }
  }

  // An attack runs its own timers; the fighter is locked until it ends.
  if (f.move) {
    const m = f.move;
    m.t += dt;
    const total = m.data.startup + m.data.active + m.data.recovery;
    if (f.move.key === 'boulderRush' && m.t >= m.data.startup && m.t < m.data.startup + m.data.active) {
      f.armour = true;
      f.vx = f.facing * 430;
    } else {
      f.armour = false;
    }
    if (m.t >= total) {
      f.move = null;
      f.armour = false;
      f.vx = 0;
      f.state = f.onGround ? STATE.IDLE : STATE.JUMP;
      f.stateT = 0;
    }
    // Attacks still fall and slide with knockback velocity.
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.y >= FLOOR_Y) { f.y = FLOOR_Y; f.vy = 0; f.onGround = true; }
    return;
  }

  // Ground / air movement.
  const wantBlock = ctl.block && f.onGround;
  f.blocking = wantBlock && f.state !== STATE.HURT && f.state !== STATE.BLOCKSTUN;
  if (f.blocking) {
    f.state = STATE.BLOCK;
    f.vx = 0;
  } else if (!f.onGround) {
    f.state = STATE.JUMP;
  } else if (ctl.move !== 0) {
    f.state = STATE.WALK;
    f.walkPhase += dt * 11;
    f.vx = ctl.move * f.def.speed;
  } else {
    f.state = STATE.IDLE;
    f.vx = 0;
  }

  if (ctl.jump && f.onGround && !f.blocking) {
    f.vy = -f.def.jumpVel;
    f.onGround = false;
    f.state = STATE.JUMP;
    if (sfx) sfx.jump();
  }

  // Attacks are taken from the buffered control, never held keys.
  if (ctl.punch) tryAttack(f, 'punch', sfx);
  else if (ctl.kick && !f.onGround) tryAttack(f, 'airKick', sfx);
  else if (ctl.kick) tryAttack(f, 'kick', sfx);
  else if (ctl.special) trySpecial(f, sfx);

  f.vy += GRAVITY * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= FLOOR_Y) {
    if (!f.onGround && f.vy > 300) f.landed = true;
    f.y = FLOOR_Y;
    f.vy = 0;
    f.onGround = true;
  }
  const half = f.def.width / 2;
  if (f.x < 40 + half) f.x = 40 + half;
  if (f.x > 920 - half) f.x = 920 - half;
}
