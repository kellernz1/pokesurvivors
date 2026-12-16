import type { PokemonType } from '../types';

export interface StarterDefinition { id: string; name: string; line: readonly { id: number; name: string; level: number }[]; types: readonly PokemonType[]; weaponId: string; hp: number; speed: number; ability: string; unlock: 'default' | 'survive10'; }
export const STARTERS: readonly StarterDefinition[] = [
  { id: 'bulbasaur', name: 'Bulbasaur', line: [{ id: 1, name: 'Bulbasaur', level: 1 }, { id: 2, name: 'Ivysaur', level: 16 }, { id: 3, name: 'Venusaur', level: 32 }], types: ['grass', 'poison'], weaponId: 'razor-leaf', hp: 110, speed: 105, ability: 'Fotossíntese: +0,4 HP/s', unlock: 'default' },
  { id: 'charmander', name: 'Charmander', line: [{ id: 4, name: 'Charmander', level: 1 }, { id: 5, name: 'Charmeleon', level: 16 }, { id: 6, name: 'Charizard', level: 32 }], types: ['fire'], weaponId: 'embers', hp: 90, speed: 110, ability: 'Chama Interior: +15% de dano com HP baixo', unlock: 'default' },
  { id: 'squirtle', name: 'Squirtle', line: [{ id: 7, name: 'Squirtle', level: 1 }, { id: 8, name: 'Wartortle', level: 16 }, { id: 9, name: 'Blastoise', level: 32 }], types: ['water'], weaponId: 'water-gun', hp: 120, speed: 100, ability: 'Casco: +1 de armadura', unlock: 'default' },
  { id: 'pikachu', name: 'Pikachu', line: [{ id: 25, name: 'Pikachu', level: 1 }, { id: 26, name: 'Raichu', level: 24 }], types: ['electric'], weaponId: 'thundershock', hp: 80, speed: 120, ability: 'Estático: pode paralisar ao contato', unlock: 'survive10' },
];

export function evolutionStageForLevel(starter: StarterDefinition, level: number): number {
  let stage = 0;
  for (let i = 1; i < starter.line.length; i++) if (level >= starter.line[i]!.level) stage = i;
  return stage;
}
