import type { PokemonType } from '../types';

interface StarterProfile { id: string; name: string; line: readonly { id: number; name: string; level: number }[]; types: readonly PokemonType[]; weaponId: string; hp: number; speed: number; ability: string }
type CaptureStarter = StarterProfile & { unlock: 'capture' };
export type StarterDefinition = (StarterProfile & { unlock: 'default' | 'survive10' }) | CaptureStarter;
export const STARTERS: readonly StarterDefinition[] = [
  { id: 'bulbasaur', name: 'Bulbasaur', line: [{ id: 1, name: 'Bulbasaur', level: 1 }, { id: 2, name: 'Ivysaur', level: 16 }, { id: 3, name: 'Venusaur', level: 32 }], types: ['grass', 'poison'], weaponId: 'razor-leaf', hp: 110, speed: 105, ability: 'Fotossíntese: +0,4 HP/s', unlock: 'default' },
  { id: 'charmander', name: 'Charmander', line: [{ id: 4, name: 'Charmander', level: 1 }, { id: 5, name: 'Charmeleon', level: 16 }, { id: 6, name: 'Charizard', level: 32 }], types: ['fire'], weaponId: 'embers', hp: 90, speed: 110, ability: 'Chama Interior: +15% de dano com HP baixo', unlock: 'default' },
  { id: 'squirtle', name: 'Squirtle', line: [{ id: 7, name: 'Squirtle', level: 1 }, { id: 8, name: 'Wartortle', level: 16 }, { id: 9, name: 'Blastoise', level: 32 }], types: ['water'], weaponId: 'water-gun', hp: 120, speed: 100, ability: 'Casco: +1 de armadura', unlock: 'default' },
  { id: 'pikachu', name: 'Pikachu', line: [{ id: 25, name: 'Pikachu', level: 1 }, { id: 26, name: 'Raichu', level: 24 }], types: ['electric'], weaponId: 'thundershock', hp: 80, speed: 120, ability: 'Estático: pode paralisar ao contato', unlock: 'survive10' },
  { id: 'pidgey', name: 'Pidgey', line: [{ id: 16, name: 'Pidgey', level: 1 }, { id: 17, name: 'Pidgeotto', level: 16 }, { id: 18, name: 'Pidgeot', level: 32 }], types: ['normal', 'flying'], weaponId: 'gust', hp: 85, speed: 113, ability: 'Vento Favorável: +8% de XP', unlock: 'capture' },
  { id: 'oddish', name: 'Oddish', line: [{ id: 43, name: 'Oddish', level: 1 }, { id: 44, name: 'Gloom', level: 16 }, { id: 45, name: 'Vileplume', level: 32 }], types: ['grass', 'poison'], weaponId: 'vine-whip', hp: 105, speed: 101, ability: 'Raízes: +20% de raio de coleta', unlock: 'capture' },
  { id: 'gastly', name: 'Gastly', line: [{ id: 92, name: 'Gastly', level: 1 }, { id: 93, name: 'Haunter', level: 16 }, { id: 94, name: 'Gengar', level: 32 }], types: ['ghost', 'poison'], weaponId: 'shadow-ball', hp: 78, speed: 111, ability: 'Dreno: recupera 2% do dano como HP', unlock: 'capture' },
];

export const CAPTURE_STARTERS = STARTERS.filter((starter): starter is CaptureStarter => starter.unlock === 'capture');

export interface CaptureEncounter { starter: CaptureStarter; at: number }
const CAPTURE_CHANCE_PER_RUN = .10;
const CAPTURE_WINDOW_START = 360;
const CAPTURE_WINDOW_END = 600;

export function rollCaptureEncounter(unlocked: readonly string[], random = Math.random): CaptureEncounter | undefined {
  const candidates = CAPTURE_STARTERS.filter(starter => !unlocked.includes(starter.id));
  if (!candidates.length || random() >= CAPTURE_CHANCE_PER_RUN) return;
  const starter = candidates[Math.floor(random() * candidates.length)]!;
  const at = CAPTURE_WINDOW_START + Math.floor(random() * (CAPTURE_WINDOW_END - CAPTURE_WINDOW_START + 1));
  return { starter, at };
}

export function evolutionStageForLevel(starter: StarterDefinition, level: number): number {
  let stage = 0;
  for (let i = 1; i < starter.line.length; i++) if (level >= starter.line[i]!.level) stage = i;
  return stage;
}
