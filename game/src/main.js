// Ember Clash — entry point: canvas setup, the game loop, keyboard and
// mouse wiring, the ?shot= staging hook for screenshots, and a small
// debug handle (window.__emberClash) the play-test reads.
import { VIEW_W, VIEW_H } from './config.js';
import { createInput } from './input.js';
import { createMatch, startMatch, stepMatch, PHASE } from './match.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { unlockAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);

const match = createMatch();
const input = createInput();
let last = performance.now();
let elapsed = 0;
let staged = false;

const errors = [];
window.addEventListener('error', (event) => {
  errors.push(String(event.message ?? event.error ?? 'error'));
});
window.__emberClash = {
  get phase() { return match.phase; },
  get round() { return match.round; },
  get timer() { return match.timer; },
  get p1hp() { return match.fighters[0].hp; },
  get p2hp() { return match.fighters[1].hp; },
  get p1wins() { return match.fighters[0].roundsWon; },
  get p2wins() { return match.fighters[1].roundsWon; },
  get winner() { return match.winner; },
  get banner() { return match.banner; },
  get errors() { return errors; },
  start(mode) { startMatch(match, mode); },
};

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function draw() {
  render(ctx, match, elapsed);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  input.tick(dt);
  stepMatch(match, dt, input);
  draw();
  requestAnimationFrame(frame);
}

function startVersus() {
  unlockAudio();
  startMatch(match, 'versus');
  announce('Fight! Player 1 Pip versus Player 2 Bram.');
}

function startCpu() {
  unlockAudio();
  startMatch(match, 'cpu');
  announce('Fight! You are Pip against Bram, the CPU.');
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  unlockAudio();
  const code = event.code;
  if (code.startsWith('Arrow') || code === 'Space') event.preventDefault();
  if (match.phase === PHASE.TITLE && (code === 'Enter' || code === 'NumpadEnter')) {
    startVersus();
    return;
  }
  if (match.phase === PHASE.TITLE && code === 'KeyC') {
    startCpu();
    return;
  }
  if ((match.phase === PHASE.MATCH_END || match.phase === PHASE.TITLE) && code === 'KeyR') {
    startVersus();
    return;
  }
  if (match.phase === PHASE.MATCH_END && code === 'Enter') {
    startVersus();
    return;
  }
  input.keyDown(code);
});

window.addEventListener('keyup', (event) => {
  input.keyUp(event.code);
});

// Mouse: click the canvas on the title to start a 2-player fight, or on
// the winner screen for an instant rematch.
canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  if (match.phase === PHASE.TITLE || match.phase === PHASE.MATCH_END) {
    const rect = canvas.getBoundingClientRect();
    const y = ((event.clientY - rect.top) / rect.height) * VIEW_H;
    if (match.phase === PHASE.TITLE && y > 280 && y < 340) startCpu();
    else startVersus();
  }
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) last = performance.now();
});

// Screenshot staging (?shot=cover|fight|ko): play the real simulation
// forward with the seeded autopilot, then draw one frozen frame.
const shot = params.get('shot');
if (shot) {
  try {
    stageShot(shot, match);
    staged = true;
    // Let hit-stop / banner frames settle exactly where staging left them.
    elapsed = 12;
    draw();
  } catch (err) {
    errors.push(`stageShot failed: ${err.message}`);
    draw();
  }
}
if (!staged) requestAnimationFrame(frame);
