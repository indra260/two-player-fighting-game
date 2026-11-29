// Ember Clash — staged screenshots. Each scene plays the real rules
// forward from a fresh match with the seeded autopilot driving both
// fighters, and freezes the frame the moment it shows what it should:
// a hit landing (cover), a mid-fight exchange (fight), a round that
// really ended (ko). The same seed always gives the same frame.
import { makeRng } from './config.js';
import { PHASE, createMatch, resetRound } from './match.js';

const STEP = 1 / 60;
const NO_INPUT = {
  held: () => false,
  takePress: () => null,
  tick: () => {},
};

function runSteps(match, seconds, stopWhen) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    match.stepFn(match, STEP, NO_INPUT);
    if (stopWhen && stopWhen(match)) return true;
  }
  return false;
}

export function stageShot(name, match) {
  // A fresh match with a seeded autopilot, so every shot is reproducible.
  const staged = createMatch();
  staged.rng = makeRng(name === 'ko' ? 77 : name === 'fight' ? 41 : 7);
  staged.mode = 'demo';
  staged.stepFn = stagedStep;
  match.mode = 'demo';

  if (name === 'ko') {
    // A round that really ends: start both fighters hurt, let the
    // autopilot finish it, freeze on the K.O. banner.
    staged.phase = PHASE.TITLE;
    resetRound(staged, [14, 18]);
    staged.phase = PHASE.FIGHT;
    staged.phaseT = 0;
    runSteps(staged, 90, (m) => m.phase === PHASE.ROUND_END || m.phase === PHASE.MATCH_END);
    copyInto(match, staged);
    return;
  }
  if (name === 'fight') {
    // A mid-fight exchange at full health: short enough that the round
    // cannot end mid-scene (a finished round would reset to round 2's
    // "FIGHT!" opening instead of the exchange we want to show).
    staged.phase = PHASE.TITLE;
    resetRound(staged, null);
    staged.phase = PHASE.FIGHT;
    staged.phaseT = 0;
    runSteps(staged, 4.5, null);
    if (staged.phase !== PHASE.FIGHT) {
      resetRound(staged, null);
      staged.phase = PHASE.FIGHT;
      staged.phaseT = 0;
      runSteps(staged, 2.5, null);
    }
    copyInto(match, staged);
    return;
  }
  // Cover: freeze the instant a hit lands, sparks flying — then step a
  // little further so the white hit-flash has expired and both fighters
  // read in their own colours while the sparks are still in the air.
  staged.phase = PHASE.TITLE;
  resetRound(staged, null);
  staged.phase = PHASE.FIGHT;
  staged.phaseT = 0;
  const landed = runSteps(staged, 12, (m) => m.combat.hitStop > 0.03 && m.combat.particles.length > 4);
  if (!landed) runSteps(staged, 4, null);
  // Hit-stop freezes the fighters, so the flash does not decay while it
  // lasts: step well past it (0.30 s) so the flash is gone and the
  // fighters read in their own colours, while sparks still hang.
  else runSteps(staged, 0.3, null);
  copyInto(match, staged);
}

// stepMatch is imported by main.js; staged matches step through the same
// function via this indirection so shots.js never duplicates the rules.
import { stepMatch } from './match.js';
function stagedStep(m, dt, input) {
  stepMatch(m, dt, input);
}

function copyInto(dst, src) {
  dst.mode = src.mode;
  dst.phase = src.phase;
  dst.phaseT = src.phaseT;
  dst.round = src.round;
  dst.timer = src.timer;
  dst.fighters = src.fighters;
  dst.combat = src.combat;
  dst.winner = src.winner;
  dst.roundWinner = src.roundWinner;
  dst.endReason = src.endReason;
  dst.banner = src.banner;
  dst.ai = src.ai;
  dst.rng = src.rng;
}
