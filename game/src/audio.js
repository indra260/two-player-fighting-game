// Ember Clash — tiny synthesized sound effects. No audio files: every
// sound is an oscillator burst through WebAudio, created on first input
// (browsers only allow audio after a gesture) and silent when unavailable.
let ctx = null;
let master = null;

function ensureAudio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensureAudio();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function blip(freqFrom, freqTo, dur, type, vol) {
  const c = ensureAudio();
  if (!c || !master) return;
  try {
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

function noiseBurst(dur, vol, lowpass) {
  const c = ensureAudio();
  if (!c || !master) return;
  try {
    const t = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
  } catch {
    // Ignore: sound must never break the game.
  }
}

export const sfx = {
  swing() { blip(320, 140, 0.08, 'triangle', 0.5); },
  hit() { noiseBurst(0.09, 0.9, 1800); blip(180, 60, 0.1, 'square', 0.5); },
  heavyHit() { noiseBurst(0.16, 1.0, 1200); blip(120, 40, 0.18, 'square', 0.7); },
  block() { blip(520, 420, 0.06, 'square', 0.35); noiseBurst(0.05, 0.4, 3200); },
  jump() { blip(260, 520, 0.12, 'sine', 0.35); },
  special() { blip(180, 900, 0.22, 'sawtooth', 0.45); noiseBurst(0.2, 0.5, 2600); },
  ko() { blip(220, 30, 0.7, 'sawtooth', 0.8); noiseBurst(0.5, 0.9, 900); },
  round() { blip(440, 440, 0.09, 'square', 0.5); setTimeout(() => blip(660, 660, 0.14, 'square', 0.5), 110); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, f, 0.22, 'triangle', 0.55), i * 130));
  },
};
