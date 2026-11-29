// Ember Clash — the match: title, round intros, the 60-second timer,
// best-of rounds, K.O. / time-up endings and a simple autopilot AI that
// plays either fighter (attract mode, VS CPU, and staged screenshots).
import { FIGHTERS, FLOOR_Y, MAX_HP, ROUND_TIME, ROUNDS_TO_WIN } from './config.js';
import { createFighter, stepFighter, setKo, setWin, STATE } from './fighter.js';
import { createCombat, resolveAttack, stepProjectiles, stepParticles, spawnEmberBolt, spawnDust } from './combat.js';
import { sfx } from './audio.js';

export const PHASE = {
  TITLE: 'title',
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

const START_X = [300, 660];

export function createMatch() {
  const combat = createCombat();
  const match = {
    phase: PHASE.TITLE,
    phaseT: 0,
    round: 1,
    timer: ROUND_TIME,
    fighters: [createFighter(FIGHTERS.fox, 0, START_X[0]), createFighter(FIGHTERS.badger, 1, START_X[1])],
    combat,
    winner: null,
    roundWinner: null,
    endReason: '',
    banner: '',
    mode: 'versus', // 'versus' | 'cpu' | 'demo'
    cpuSide: 1,
    ai: [null, null],
    rng: null,
    slowmo: 0,
    koAnnounced: false,
  };
  return match;
}

export function resetRound(match, hpOverride) {
  const [f1, f2] = match.fighters;
  const fresh = [createFighter(f1.def, 0, START_X[0]), createFighter(f2.def, 1, START_X[1])];
  fresh[0].roundsWon = f1.roundsWon;
  fresh[1].roundsWon = f2.roundsWon;
  match.fighters = fresh;
  match.combat.projectiles.length = 0;
  match.combat.particles.length = 0;
  match.combat.hitStop = 0;
  match.combat.shake = 0;
  match.timer = ROUND_TIME;
  match.winner = null;
  match.roundWinner = null;
  match.endReason = '';
  match.banner = '';
  match.slowmo = 0;
  match.koAnnounced = false;
  if (hpOverride) {
    fresh[0].hp = hpOverride[0];
    fresh[1].hp = hpOverride[1];
  }
  match.phase = PHASE.INTRO;
  match.phaseT = 0;
}

export function startMatch(match, mode) {
  match.mode = mode;
  match.round = 1;
  match.fighters[0].roundsWon = 0;
  match.fighters[1].roundsWon = 0;
  resetRound(match, null);
}

function endRound(match, winnerIndex, reason) {
  const loser = match.fighters[1 - winnerIndex];
  const winner = match.fighters[winnerIndex];
  match.roundWinner = winnerIndex;
  match.endReason = reason;
  match.phase = PHASE.ROUND_END;
  match.phaseT = 0;
  match.banner = reason === 'ko' ? 'K.O.!' : 'TIME UP!';
  winner.roundsWon += 1;
  setKo(loser);
  setWin(winner);
  match.slowmo = 0.45;
  if (!match.koAnnounced) {
    match.koAnnounced = true;
    sfx.ko();
  }
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    match.phase = PHASE.MATCH_END;
    match.winner = winnerIndex;
    match.banner = `${winner.def.name} WINS!`;
    sfx.win();
  }
}

// The autopilot: approaches when far, attacks in range, blocks sometimes
// when the opponent winds up, jumps now and then. `rng` is seeded for shots.
export function aiControl(match, side, dt) {
  const me = match.fighters[side];
  const foe = match.fighters[1 - side];
  const ai = match.ai[side] ?? (match.ai[side] = { thinkT: 0, plan: 'approach', planT: 0 });
  const rng = match.rng ?? Math.random;
  ai.thinkT -= dt;
  if (ai.thinkT <= 0) {
    ai.thinkT = 0.18 + rng() * 0.25;
    const dist = Math.abs(foe.x - me.x);
    const foeAttacking = foe.move !== null;
    if (me.hp < 30 && rng() < 0.3) ai.plan = 'retreat';
    else if (foeAttacking && rng() < 0.45) ai.plan = 'block';
    else if (dist < 95 && rng() < 0.75) ai.plan = rng() < 0.55 ? 'punch' : 'kick';
    else if (dist < 130 && me.meter >= 50 && rng() < 0.4) ai.plan = 'special';
    else if (dist < 420 && rng() < 0.12) ai.plan = 'jumpIn';
    else if (dist > 110) ai.plan = 'approach';
    else ai.plan = 'punch';
    ai.planT = 0;
  }
  ai.planT += dt;
  const dir = foe.x > me.x ? 1 : -1;
  const dist = Math.abs(foe.x - me.x);
  const ctl = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
  if (ai.plan === 'approach') ctl.move = dir;
  else if (ai.plan === 'retreat') ctl.move = -dir;
  else if (ai.plan === 'block') ctl.block = true;
  else if (ai.plan === 'jumpIn') {
    ctl.move = dir;
    if (me.onGround && ai.planT < 0.1) ctl.jump = true;
    if (!me.onGround && dist < 110) ctl.kick = true;
  } else if (ai.plan === 'punch' && dist < 120) ctl.punch = true;
  else if (ai.plan === 'kick' && dist < 150) ctl.kick = true;
  else if (ai.plan === 'special') ctl.special = true;
  return ctl;
}

function controlsFor(match, side, input, dt) {
  const isCpu = match.mode === 'demo' || (match.mode === 'cpu' && side === match.cpuSide);
  if (isCpu) return aiControl(match, side, dt);
  const ctl = {
    move: 0,
    jump: false,
    block: input.held(side, 'block'),
    punch: false,
    kick: false,
    special: false,
  };
  if (input.held(side, 'left')) ctl.move -= 1;
  if (input.held(side, 'right')) ctl.move += 1;
  const press = input.takePress(side);
  if (press) {
    if (press.action === 'jump') ctl.jump = true;
    if (press.action === 'punch') ctl.punch = true;
    if (press.action === 'kick') ctl.kick = true;
    if (press.action === 'special') ctl.special = true;
  }
  return ctl;
}

export function stepMatch(match, dt, input) {
  match.phaseT += dt;
  const combat = match.combat;
  if (match.phase === PHASE.TITLE) {
    // Attract mode: the two fighters spar behind the title.
    if (match.mode !== 'demo') {
      match.mode = 'demo';
      match.fighters[0].roundsWon = 0;
      match.fighters[1].roundsWon = 0;
      resetRound(match, null);
      match.phase = PHASE.TITLE;
      match.phaseT = 0;
    }
    stepFight(match, dt, input, true);
    return;
  }
  if (match.phase === PHASE.INTRO) {
    if (match.phaseT > 1.15) {
      match.phase = PHASE.FIGHT;
      match.phaseT = 0;
      sfx.round();
    }
    stepParticles(combat, dt);
    return;
  }
  if (match.phase === PHASE.FIGHT) {
    stepFight(match, dt, input, false);
    return;
  }
  if (match.phase === PHASE.ROUND_END) {
    stepParticles(combat, dt);
    for (const f of match.fighters) stepFighter(f, dt, { move: 0, jump: false, block: false, punch: false, kick: false, special: false }, match.fighters[1 - match.fighters.indexOf(f)], null);
    if (match.phaseT > 2.2) {
      match.round += 1;
      resetRound(match, null);
    }
    return;
  }
  if (match.phase === PHASE.MATCH_END) {
    stepParticles(combat, dt);
    for (const f of match.fighters) stepFighter(f, dt, { move: 0, jump: false, block: false, punch: false, kick: false, special: false }, match.fighters[1 - match.fighters.indexOf(f)], null);
  }
}

function stepFight(match, dt, input, attract) {
  const combat = match.combat;
  const [f1, f2] = match.fighters;

  // Hit-stop freezes the fighters but particles still drift.
  if (combat.hitStop > 0) {
    stepParticles(combat, dt);
    return;
  }
  let scaled = dt;
  if (match.slowmo > 0) {
    match.slowmo -= dt;
    scaled = dt * 0.35;
  }

  const c1 = controlsFor(match, 0, input, scaled);
  const c2 = controlsFor(match, 1, input, scaled);
  stepFighter(f1, scaled, c1, f2, sfx);
  stepFighter(f2, scaled, c2, f1, sfx);

  // Keep the fighters from passing through each other.
  const minGap = (f1.def.width + f2.def.width) / 2 - 6;
  const gap = f2.x - f1.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    f1.x -= dir * push;
    f2.x += dir * push;
  }

  // Specials that spawn projectiles fire once, at the end of startup.
  for (const f of [f1, f2]) {
    if (f.move && f.move.key === 'emberBolt' && !f.move.hasHit && f.move.t >= f.move.data.startup) {
      f.move.hasHit = true;
      spawnEmberBolt(combat, f);
    }
  }

  resolveAttack(combat, f1, f2, sfx);
  resolveAttack(combat, f2, f1, sfx);
  stepProjectiles(combat, match.fighters, scaled, sfx);
  stepParticles(combat, scaled);

  // Landing dust.
  for (const f of [f1, f2]) {
    if (f.landed) {
      f.landed = false;
      spawnDust(combat, f.x, FLOOR_Y, 5);
    }
  }

  if (attract) {
    // Attract mode never ends: top the loser back up and keep sparring.
    for (const f of match.fighters) {
      if (f.hp <= 0) {
        f.hp = MAX_HP;
        f.state = STATE.IDLE;
        f.stateT = 0;
        f.move = null;
      }
    }
    match.timer = ROUND_TIME;
    return;
  }

  match.timer -= scaled;
  if (f1.hp <= 0 && f2.hp <= 0) endRound(match, f1.hp >= f2.hp ? 0 : 1, 'ko');
  else if (f1.hp <= 0) endRound(match, 1, 'ko');
  else if (f2.hp <= 0) endRound(match, 0, 'ko');
  else if (match.timer <= 0) {
    match.timer = 0;
    endRound(match, f1.hp === f2.hp ? 0 : f1.hp > f2.hp ? 0 : 1, 'time');
  }
}
