import type { PokemonType } from '../types';
import { typeMultiplier } from '../data/typeChart';
export function calculateDamage(base: number, damageBonus: number, attackType: PokemonType, defenses: readonly PokemonType[], critical: boolean, critDamageBonus = 0): number {
  const critMultiplier = critical ? 1.5 + critDamageBonus : 1;
  return base * (1 + damageBonus) * typeMultiplier(attackType, defenses) * critMultiplier;
}
export function contactDamage(attack: number, armor: number): number { return Math.max(1, attack - armor); }
export function scaledEnemyHp(base: number, minute: number): number { return base * (1 + .1 * minute); }
export function scaledEnemyDamage(base: number, minute: number): number { return base * (1 + .04 * minute); }
