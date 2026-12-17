import { expect, it } from 'vitest';
import { gainExperience, xpToNext } from '../src/systems/Progression';

it('aplica XP comum e mantém XP excedente ao subir de nível', () => {
  expect(gainExperience(4, xpToNext(4) - 2, 5)).toEqual({ level: 5, xp: 3 });
});

it('dá exatamente um nível por Rare Candy e preserva o XP acima do antigo limite', () => {
  expect(gainExperience(15, 23, 'rare-candy')).toEqual({ level: 16, xp: 23 });
  expect(gainExperience(60, 23, 'rare-candy')).toEqual({ level: 61, xp: 23 });
});

it('permite ganhar múltiplos níveis acima de 60 com XP comum', () => {
  expect(gainExperience(59, 0, xpToNext(59) + xpToNext(60) + xpToNext(61) + 7)).toEqual({ level: 62, xp: 7 });
});
