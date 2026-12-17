import type { Stats } from '../types';
import { BASE_LUCK } from '../data/rarities';

export class Player {
  x = 0; y = 0; radius = 18; hp: number; level = 1; xp = 0; gold = 0; kills = 0; facing = 1; invulnerability = 0; attackPulse = 0;
  readonly stats: Stats;
  hurtTime = 0;
  hasBlaze = false;
  pokemonId: number;
  constructor(pokemonId = 1, maxHp = 110, speed = 105) {
    this.pokemonId = pokemonId;
    this.hp = maxHp; this.stats = { maxHp, regen: 0.4, armor: 0, moveSpeed: speed, damageMult: 1, cooldownMult: 1, areaMult: 1, projectileSpeedMult: 1, durationMult: 1, amountBonus: 0, pickupRadius: 70, xpMult: 1, goldMult: 1, luck: BASE_LUCK, critChanceBonus: 0, critDamageBonus: 0, typeDamage: {}, lifeSteal: 0, healingBonus: 0, reflect: 0 };
  }
  get displayedMaxHp(): number { return Math.max(1, Math.round(this.stats.maxHp)); }
  get displayedHp(): number { return Math.min(this.displayedMaxHp, Math.ceil(Math.max(0, this.hp))); }
  heal(amount: number): void {
    this.hp = Math.min(this.stats.maxHp, this.hp + amount * (1 + this.stats.healingBonus));
  }
  update(dx: number, dy: number, dt: number): void { this.x += dx * this.stats.moveSpeed * dt; this.y += dy * this.stats.moveSpeed * dt; if (Math.abs(dx) > 0.1) this.facing = -Math.sign(dx); this.heal(this.stats.regen * dt); this.invulnerability = Math.max(0, this.invulnerability - dt); this.hurtTime = Math.max(0, this.hurtTime - dt); this.attackPulse = Math.max(0, this.attackPulse - dt); }
}
