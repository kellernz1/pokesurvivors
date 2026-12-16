import { expect, it } from 'vitest';
import { gainExperience, MAX_RUN_LEVEL, xpToNext } from '../src/systems/Progression';

it('aplica XP comum e mantém XP excedente ao subir de nível', () => {
  expect(gainExperience(4, xpToNext(4) - 2, 5)).toEqual({ level: 5, xp: 3 });
});

it('dá exatamente um nível por Rare Candy, preserva o XP e respeita o limite', () => {
  expect(gainExperience(15, 23, 'rare-candy')).toEqual({ level: 16, xp: 23 });
  expect(gainExperience(MAX_RUN_LEVEL - 1, 23, 'rare-candy')).toEqual({ level: MAX_RUN_LEVEL, xp: 0 });
  expect(gainExperience(MAX_RUN_LEVEL, 0, 'rare-candy')).toEqual({ level: MAX_RUN_LEVEL, xp: 0 });
});
