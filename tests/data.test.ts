import { describe,expect,it } from 'vitest'; import { validateGameData } from '../src/data/validate'; import { WEAPONS } from '../src/data/weapons'; import { PASSIVES } from '../src/data/passives'; import { TYPE_CHART } from '../src/data/typeChart'; import { POKEMON_TYPES } from '../src/types'; import { STARTERS,evolutionStageForLevel } from '../src/data/starters';
import { REGIONS } from '../src/data/regions';
import { rollTier } from '../src/data/rarities';
import { rollCaptureEncounter } from '../src/data/starters';
describe('dados', () => {
  it('sorteia no máximo um encontro raro e considera só Pokémon ainda bloqueados', () => {
    expect(rollCaptureEncounter([], () => .1)).toBeUndefined();
    expect(rollCaptureEncounter(['pidgey', 'oddish', 'gastly'], () => 0)).toBeUndefined();
    const rolls = [.03, .99, .5];
    const encounter = rollCaptureEncounter(['pidgey'], () => rolls.shift()!);
    expect(encounter?.starter.id).toBe('gastly');
    expect(encounter?.at).toBe(480);
  });
  it('sorteia encontros entre 6:00 e 10:00, incluindo os extremos', () => {
    expect(rollCaptureEncounter([], () => 0)?.at).toBe(360);
    const rolls = [0, 0, .999];
    expect(rollCaptureEncounter([], () => rolls.shift()!)?.at).toBe(600);
  });
  it('são consistentes', () => expect(validateGameData()).toEqual([]));
  it('contém todo o conteúdo e um sprite distinto por item passivo', () => {
    expect(WEAPONS).toHaveLength(13);
    expect(POKEMON_TYPES.every(type => Object.keys(TYPE_CHART[type]).length === 18)).toBe(true);
    expect(PASSIVES.flatMap(item => item.stat === 'typeDamage' ? [item.type] : []).sort()).toEqual([...POKEMON_TYPES].sort());
    const sprites = PASSIVES.map(item => item.slug);
    expect(sprites).not.toContain('poke-ball');
    expect(new Set(sprites).size).toBe(sprites.length);
  });
  it('mantém apenas Kanto disponível e inclui espécies para as regiões futuras', () => {
    expect(REGIONS).toHaveLength(9);
    expect(REGIONS.filter(region => region.available).map(region => region.id)).toEqual(['kanto']);
    expect(REGIONS.every(region => region.species.length > 0)).toBe(true);
    const ids = REGIONS.flatMap(region => region.species.map(species => species.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('sorteia os cinco tiers nos limites de suas faixas', () => {
    expect([0, .6, .87, .97, .9899, .99].map(roll => rollTier(roll).percent)).toEqual([3, 7, 12, 18, 18, 25]);
  });
  it('melhora a raridade para o mesmo sorteio quando a Sorte sobe', () => {
    expect(rollTier(.55).id).toBe('common');
    expect(rollTier(.55, .11).id).toBe('uncommon');
    expect(rollTier(.98).id).toBe('epic');
    expect(rollTier(.98, .11).id).toBe('legendary');
  });
  it('seleciona a espécie correta antes e depois de cada evolução', () => {
    const expected = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [25, 26], [16, 17, 18], [43, 44, 45], [92, 93, 94]];
    STARTERS.forEach((starter, index) => {
      const levels = starter.id === 'pikachu' ? [23, 24] : [15, 16, 32];
      expect(levels.map(level => starter.line[evolutionStageForLevel(starter, level)]?.id)).toEqual(expected[index]);
    });
  });
});
