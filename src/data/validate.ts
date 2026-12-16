import { POKEMON_TYPES } from '../types'; import { STARTERS } from './starters'; import { PASSIVES } from './passives'; import { WEAPONS } from './weapons'; import { ENEMIES } from './enemies'; import { TYPE_CHART } from './typeChart'; import { WAVES } from './waves';
export function validateGameData(): string[] { const errors: string[] = []; const passives = new Set(PASSIVES.map(item => item.id)); const weaponIds = new Set(WEAPONS.map(item => item.id));
  for (const weapon of WEAPONS) { if (!passives.has(weapon.passiveId)) errors.push(`${weapon.name} referencia item ausente`); }
  for (const starter of STARTERS) if (!weaponIds.has(starter.weaponId)) errors.push(`${starter.name} sem golpe inicial`);
  for (const type of POKEMON_TYPES) if (Object.keys(TYPE_CHART[type]).length !== 18) errors.push(`Tabela incompleta: ${type}`);
  const ids = new Set<number>(); for (const enemy of ENEMIES) { if (enemy.id <= 0 || ids.has(enemy.id)) errors.push(`ID inválido/duplicado: ${enemy.id}`); ids.add(enemy.id); }
  if (WAVES[0]?.startSec !== 0 || WAVES[WAVES.length - 1]?.endSec !== 1200) errors.push('Ondas não cobrem a partida'); for (let i=1;i<WAVES.length;i++) if (WAVES[i-1]!.endSec !== WAVES[i]!.startSec) errors.push('Buraco nas ondas'); return errors; }
