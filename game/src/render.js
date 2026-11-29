// Ember Clash — everything drawn: the lantern-grove stage, two fighters
// drawn from code (no image assets), health and meter bars, round pips,
// the timer, hit sparks, dust and the title / round / winner banners.
import { VIEW_W, VIEW_H, FLOOR_Y } from './config.js';
import { hurtBox, attackBox, STATE } from './fighter.js';
import { PHASE } from './match.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t) {
  // Twilight sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#241b3a');
  sky.addColorStop(0.55, '#4b2a52');
  sky.addColorStop(1, '#8a4a3c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y + 4);
  // Moon.
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath();
  ctx.arc(800, 92, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 233, 184, 0.18)';
  ctx.beginPath();
  ctx.arc(800, 92, 62, 0, Math.PI * 2);
  ctx.fill();
  // Distant pines.
  ctx.fillStyle = '#1d1530';
  for (const [x, h, w] of [[60, 190, 90], [150, 150, 70], [880, 210, 100], [790, 160, 76], [420, 130, 60], [520, 145, 66]]) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, FLOOR_Y);
    ctx.lineTo(x, FLOOR_Y - h);
    ctx.lineTo(x + w / 2, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
  }
  // Paper lanterns swaying gently.
  for (let i = 0; i < 5; i += 1) {
    const x = 120 + i * 180;
    const sway = Math.sin(t * 0.9 + i * 1.3) * 6;
    const y = 108 + (i % 2) * 26;
    ctx.strokeStyle = '#2a1f3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + sway, 58);
    ctx.lineTo(x + sway, y - 18);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? '#ff9d45' : '#ff5d5d';
    ctx.beginPath();
    ctx.ellipse(x + sway, y, 17, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
    ctx.fillRect(x + sway - 12, y - 6, 24, 3);
    ctx.fillRect(x + sway - 12, y + 4, 24, 3);
    ctx.fillStyle = 'rgba(255, 220, 130, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + sway, y + 26, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wooden platform.
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = '#54382a';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 10);
  ctx.fillStyle = '#6b4a35';
  for (let x = 0; x < VIEW_W; x += 64) ctx.fillRect(x, FLOOR_Y + 10, 2, VIEW_H - FLOOR_Y - 10);
  ctx.fillStyle = 'rgba(255, 157, 69, 0.12)';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 4);
}

// One fighter, drawn from paths: silhouette, ears or stripe, limbs posed
// by state, a flash frame on hit and a fallen pose on K.O.
function drawFighter(ctx, f, t) {
  const d = f.def;
  const w = d.width;
  const h = d.height;
  const dir = f.facing;
  const bob = f.state === STATE.IDLE ? Math.sin(t * 3 + f.side * 2) * 2 : 0;
  const x = f.x;
  const y = f.y + bob;
  // A hit flashes the fighter in its own bright tint, never plain white,
  // so a fighter that just got hit still reads in its own colours.
  const flash = f.flashT > 0 ? f.def.flash : null;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (f.state === STATE.KO) {
    // Lying flat on the platform.
    ctx.translate(0, -14);
    ctx.rotate(0.06);
    drawBody(ctx, f, 0, true);
    ctx.restore();
    return;
  }
  // Shadow.
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, FLOOR_Y + 8, w * 0.55, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const lean = f.state === STATE.HURT ? -0.18 : f.state === STATE.WALK ? 0.06 : 0;
  ctx.rotate(lean);
  drawBody(ctx, f, flash);
  // Pose overlays per state.
  if (f.state === STATE.PUNCH || f.state === STATE.SPECIAL) drawArmPunch(ctx, f, flash);
  else if (f.state === STATE.KICK || f.state === STATE.AIR_KICK) drawLegKick(ctx, f, flash);
  else if (f.state === STATE.BLOCK || f.state === STATE.BLOCKSTUN) drawBlockArms(ctx, f);
  else if (f.state === STATE.WIN) drawWinArm(ctx, f);
  else drawIdleArms(ctx, f, t);
  ctx.restore();
}

function drawBody(ctx, f, flash, lying = false) {
  const d = f.def;
  const w = d.width;
  const h = d.height;
  const main = flash || d.colour;
  const dark = flash || d.dark;
  const light = flash ? '#ffffff' : d.light;
  if (lying) {
    ctx.fillStyle = main;
    roundRect(ctx, -w / 2, -26, w + 10, 26, 10);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(w / 2 + 6, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Tail (fox) or none (badger has a short stub).
  if (d.id === 'fox') {
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, -52);
    ctx.quadraticCurveTo(-w / 2 - 34, -66, -w / 2 - 26, -30);
    ctx.quadraticCurveTo(-w / 2 - 12, -38, -w / 2 + 2, -34);
    ctx.closePath();
    ctx.fill();
  }
  // Legs.
  const step = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 10 : 0;
  ctx.fillStyle = dark;
  roundRect(ctx, -14, -34, 12, 34 + step * 0.3, 5);
  ctx.fill();
  roundRect(ctx, 2, -34, 12, 34 - step * 0.3, 5);
  ctx.fill();
  // Torso.
  ctx.fillStyle = main;
  roundRect(ctx, -w / 2 + 2, -h + 26, w - 4, 52, 12);
  ctx.fill();
  // Belly patch.
  ctx.fillStyle = light;
  roundRect(ctx, -w / 2 + 10, -h + 40, w - 20, 30, 9);
  ctx.fill();
  // Head.
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.arc(2, -h + 14, 21, 0, Math.PI * 2);
  ctx.fill();
  if (d.id === 'fox') {
    // Pointy ears.
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(-12, -h + 2);
    ctx.lineTo(-16, -h - 18);
    ctx.lineTo(-2, -h - 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -h - 4);
    ctx.lineTo(16, -h - 20);
    ctx.lineTo(20, -h + 2);
    ctx.closePath();
    ctx.fill();
    // Snout.
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(14, -h + 10);
    ctx.lineTo(30, -h + 16);
    ctx.lineTo(14, -h + 22);
    ctx.closePath();
    ctx.fill();
  } else {
    // Badger: white head stripe and round ears.
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(-10, -h + 2, 7, 0, Math.PI * 2);
    ctx.arc(14, -h + 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -h - 6, 9, 36);
    ctx.fillStyle = '#20242e';
    ctx.beginPath();
    ctx.arc(24, -h + 14, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1b1420';
  ctx.beginPath();
  ctx.arc(10, -h + 10, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawIdleArms(ctx, f, t) {
  const d = f.def;
  const main = f.flashT > 0 ? f.def.flash : d.colour;
  const swing = Math.sin(t * 3 + f.side * 2) * 3;
  ctx.strokeStyle = main;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -66);
  ctx.lineTo(20, -46 + swing);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-6, -66);
  ctx.lineTo(-16, -48 - swing);
  ctx.stroke();
}

function drawArmPunch(ctx, f) {
  const d = f.def;
  const main = f.flashT > 0 ? f.def.flash : d.colour;
  const ext = f.move ? Math.min(1, Math.max(0, (f.move.t - f.move.data.startup) / 0.05)) : 1;
  const reach = 26 + ext * (f.move ? f.move.data.reach * 0.62 : 20);
  ctx.strokeStyle = main;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -66);
  ctx.lineTo(reach, -62);
  ctx.stroke();
  ctx.fillStyle = f.flashT > 0 ? '#ffffff' : d.light;
  ctx.beginPath();
  ctx.arc(reach + 4, -62, 8, 0, Math.PI * 2);
  ctx.fill();
  // Rear arm stays guarding.
  ctx.strokeStyle = main;
  ctx.beginPath();
  ctx.moveTo(-4, -64);
  ctx.lineTo(-14, -50);
  ctx.stroke();
}

function drawLegKick(ctx, f) {
  const d = f.def;
  const main = f.flashT > 0 ? f.def.flash : d.dark;
  const ext = f.move ? Math.min(1, Math.max(0, (f.move.t - f.move.data.startup) / 0.06)) : 1;
  const reach = 20 + ext * (f.move ? f.move.data.reach * 0.7 : 30);
  ctx.strokeStyle = main;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -34);
  ctx.lineTo(reach, -52);
  ctx.stroke();
}

function drawBlockArms(ctx, f) {
  const d = f.def;
  const main = f.flashT > 0 ? f.def.flash : d.light;
  ctx.strokeStyle = main;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -66);
  ctx.lineTo(18, -78);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, -62);
  ctx.lineTo(16, -66);
  ctx.stroke();
  // Block shimmer.
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(24, -64, 26, -1.2, 1.2);
  ctx.stroke();
}

function drawWinArm(ctx, f) {
  const d = f.def;
  ctx.strokeStyle = d.colour;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -66);
  ctx.lineTo(16, -96);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(16, -100, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawProjectiles(ctx, combat) {
  for (const p of combat.projectiles) {
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 20);
    grad.addColorStop(0, '#fff3c4');
    grad.addColorStop(0.4, '#ff9d45');
    grad.addColorStop(1, 'rgba(255, 90, 26, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, combat) {
  for (const p of combat.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, frac, colour, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#3d3348';
  ctx.fillRect(x, y, w, 18);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = frac < 0.25 ? '#ff3b30' : colour;
  if (flip) ctx.fillRect(x + w - fw, y, fw, 18);
  else ctx.fillRect(x, y, fw, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(x, y, w, 5);
}

function drawHud(ctx, match) {
  const [f1, f2] = match.fighters;
  const y = 18;
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = f1.def.light;
  ctx.fillText(`${f1.def.name} · ${f1.def.title}`, 24, y + 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = f2.def.light;
  ctx.fillText(`${f2.def.title} · ${f2.def.name}`, VIEW_W - 24, y + 44);
  // Health bars drain toward the centre.
  healthBar(ctx, 24, y, 380, f1.hp / 100, '#ffcf3f', false);
  healthBar(ctx, VIEW_W - 24 - 380, y, 380, f2.hp / 100, '#ffcf3f', true);
  // Timer.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, VIEW_W / 2 - 34, y - 2, 68, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timer))), VIEW_W / 2, y + 30);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < f1.roundsWon ? '#ffd166' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(36 + i * 22, y + 62, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < f2.roundsWon ? '#ffd166' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W - 36 - i * 22, y + 62, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Meters + special names.
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbbcf5';
  ctx.fillText(f1.def.specialName, 24, y + 92);
  ctx.textAlign = 'right';
  ctx.fillText(f2.def.specialName, VIEW_W - 24, y + 92);
  meterBar(ctx, 24, y + 98, 220, f1.meter / 100, f1.def.colour, false);
  meterBar(ctx, VIEW_W - 24 - 220, y + 98, 220, f2.meter / 100, f2.def.colour, true);
  if (f1.meter >= 50) {
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'left';
    ctx.fillText('READY — press H', 24, y + 124);
  }
  if (f2.meter >= 50) {
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'right';
    ctx.fillText('READY — press /', VIEW_W - 24, y + 124);
  }
}

function meterBar(ctx, x, y, w, frac, colour, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, 10);
  ctx.fillStyle = '#2c2340';
  ctx.fillRect(x, y, w, 8);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = colour;
  if (flip) ctx.fillRect(x + w - fw, y, fw, 8);
  else ctx.fillRect(x, y, fw, 8);
}

function banner(ctx, text, sub, colour) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = colour;
  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(text, VIEW_W / 2, 250);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(sub, VIEW_W / 2, 296);
  }
  ctx.restore();
}

function drawTitle(ctx, match, t) {
  ctx.fillStyle = 'rgba(12, 8, 24, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 168);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PIP the Ember Fox  vs  BRAM the Boulder Badger', VIEW_W / 2, 208);
  ctx.fillStyle = '#cbbcf5';
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Best of 3 rounds · first to 2 · 60 seconds a round', VIEW_W / 2, 240);
  const pulse = 0.65 + Math.sin(t * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('ENTER — 2 players      ·      C — fight the CPU', VIEW_W / 2, 320);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#cbbcf5';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special', VIEW_W / 2, 362);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', VIEW_W / 2, 388);
  ctx.fillStyle = '#8f86ad';
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('An original game: no borrowed characters, art or music.', VIEW_W / 2, 428);
}

export function render(ctx, match, t) {
  ctx.save();
  if (match.combat.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.combat.shake, (Math.random() - 0.5) * match.combat.shake);
  }
  drawStage(ctx, t);
  const [f1, f2] = match.fighters;
  // Draw the farther fighter first so overlaps read correctly.
  drawFighter(ctx, f2, t);
  drawFighter(ctx, f1, t);
  drawProjectiles(ctx, match.combat);
  drawParticles(ctx, match.combat);
  ctx.restore();

  drawHud(ctx, match);

  if (match.phase === PHASE.TITLE) drawTitle(ctx, match, t);
  else if (match.phase === PHASE.INTRO) {
    banner(ctx, `ROUND ${match.round}`, match.round === 1 ? 'First to 2 rounds takes the match' : '', '#ffd166');
  } else if (match.phase === PHASE.ROUND_END) {
    banner(ctx, match.banner, `${match.fighters[match.roundWinner].def.name} takes round ${match.round}`, '#ff5d5d');
  } else if (match.phase === PHASE.MATCH_END) {
    const w = match.fighters[match.winner];
    banner(ctx, `${w.def.name} WINS!`, `${w.def.title} takes the match ${w.roundsWon}–${match.fighters[1 - match.winner].roundsWon} · press R for a rematch`, '#ffd166');
  } else if (match.phase === PHASE.FIGHT && match.phaseT < 0.6) {
    banner(ctx, 'FIGHT!', '', '#ffffff');
  }
}
