export const POKEMON_TYPES = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'] as const;
export type PokemonType = typeof POKEMON_TYPES[number];
export type GameState = 'LOADING' | 'MENU' | 'PLAYING' | 'LEVEL_UP' | 'CHEST' | 'PAUSED' | 'GAME_OVER' | 'VICTORY';
export const BASE_WEAPON_SLOTS = 3;
export const BASE_ITEM_SLOTS = 4;
export interface Vector2 { x: number; y: number }
export interface Stats {
  maxHp: number; regen: number; armor: number; moveSpeed: number; damageMult: number;
  cooldownMult: number; areaMult: number; projectileSpeedMult: number; durationMult: number;
  amountBonus: number; pickupRadius: number; xpMult: number; goldMult: number; luck: number;
  typeDamage: Partial<Record<PokemonType, number>>;
  lifeSteal: number; healingBonus: number; reflect: number; critChanceBonus: number; critDamageBonus: number;
}
export interface CircleEntity extends Vector2 { radius: number; active: boolean }
export interface SpriteAsset { source: CanvasImageSource; crop: DOMRect; footOffset: number; procedural: boolean }
export interface RunStats { time: number; kills: number; gold: number; level: number }
