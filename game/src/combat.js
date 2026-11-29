// Ember Clash — hit resolution: attack boxes vs hurt boxes, blocking,
// chip damage, hit-stop, knockback, sparks and the ember-bolt projectile.
import { attackBox, hurtBox, applyHit, applyBlock, isAttacking } from './fighter.js';

export function createCombat() {
  return {
    projectiles: [],
    particles: [],
    hitStop: 0,
    shake: 0,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function spawnSparks(combat, x, y, colour, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 320;
    combat.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.28 + Math.random() * 0.2,
      max: 0.48,
      size: 2 + Math.random() * 3,
      colour,
    });
  }
}

export function spawnDust(combat, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    combat.particles.push({
      x: x + (Math.random() - 0.5) * 30,
      y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 90,
      vy: -20 - Math.random() * 50,
      life: 0.4,
      max: 0.4,
      size: 3 + Math.random() * 3,
      colour: '#9c8a6d',
    });
  }
}

// Resolve one attacker's active hit box against the defender. Returns
// 'hit' | 'block' | null. Armour (Boulder Rush) eats one hit unphased.
export function resolveAttack(combat, attacker, defender, sfx) {
  if (!isAttacking(attacker) || !attacker.move || attacker.move.hasHit) return null;
  const box = attackBox(attacker);
  if (!box) return null;
  if (!boxesOverlap(box, hurtBox(defender))) return null;
  attacker.move.hasHit = true;
  const data = attacker.move.data;
  const facingAttacker = defender.facing === (defender.x < attacker.x ? 1 : -1);
  const blocked = defender.blocking && facingAttacker && defender.onGround;
  const midX = box.x + box.w / 2;
  const midY = box.y + box.h / 2;
  if (blocked) {
    applyBlock(defender, data, attacker.x);
    combat.hitStop = Math.max(combat.hitStop, 0.045);
    combat.shake = Math.max(combat.shake, 3);
    spawnSparks(combat, midX, midY, '#7dd3fc', 8);
    if (sfx) sfx.block();
    return 'block';
  }
  if (defender.armour) {
    spawnSparks(combat, midX, midY, '#e8edf2', 6);
    combat.hitStop = Math.max(combat.hitStop, 0.03);
    return 'armour';
  }
  applyHit(defender, data, attacker.x);
  attacker.meter = Math.min(100, attacker.meter + data.meter);
  defender.meter = Math.min(100, defender.meter + data.meter * 0.5);
  combat.hitStop = Math.max(combat.hitStop, data.hitStop);
  combat.shake = Math.max(combat.shake, data.damage >= 12 ? 8 : 5);
  spawnSparks(combat, midX, midY, '#ffd166', data.damage >= 12 ? 18 : 12);
  if (sfx) {
    if (data.damage >= 12) sfx.heavyHit();
    else sfx.hit();
  }
  return 'hit';
}

export function spawnEmberBolt(combat, fighter) {
  combat.projectiles.push({
    x: fighter.x + fighter.facing * (fighter.def.width / 2 + 12),
    y: fighter.y - fighter.def.height + 44,
    vx: fighter.facing * 540,
    owner: fighter,
    life: 1.4,
  });
}

export function stepProjectiles(combat, fighters, dt, sfx) {
  for (let i = combat.projectiles.length - 1; i >= 0; i -= 1) {
    const p = combat.projectiles[i];
    p.x += p.vx * dt;
    p.life -= dt;
    let dead = p.life <= 0 || p.x < 20 || p.x > 940;
    if (!dead) {
      for (const f of fighters) {
        if (f === p.owner || f.hp <= 0) continue;
        const hb = hurtBox(f);
        if (p.x > hb.x && p.x < hb.x + hb.w && p.y > hb.y && p.y < hb.y + hb.h) {
          const data = { damage: 12, knockback: 200, hitStop: 0.08, meter: 10 };
          const facingAttacker = f.facing === (f.x < p.owner.x ? 1 : -1);
          if (f.blocking && facingAttacker && f.onGround) {
            applyBlock(f, data, p.owner.x);
            if (sfx) sfx.block();
          } else {
            applyHit(f, data, p.owner.x);
            p.owner.meter = Math.min(100, p.owner.meter + 10);
            if (sfx) sfx.heavyHit();
          }
          combat.hitStop = Math.max(combat.hitStop, 0.07);
          combat.shake = Math.max(combat.shake, 6);
          spawnSparks(combat, p.x, p.y, '#ff7a1a', 14);
          dead = true;
          break;
        }
      }
    }
    if (dead) combat.projectiles.splice(i, 1);
  }
}

export function stepParticles(combat, dt) {
  for (let i = combat.particles.length - 1; i >= 0; i -= 1) {
    const p = combat.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      combat.particles.splice(i, 1);
      continue;
    }
    p.vy += 900 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (combat.hitStop > 0) combat.hitStop -= dt;
  if (combat.shake > 0) combat.shake = Math.max(0, combat.shake - dt * 30);
}
