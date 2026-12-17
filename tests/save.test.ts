import { describe,expect,it } from 'vitest'; import { SaveManager,migrateSave } from '../src/core/SaveManager';
import { translate } from '../src/data/language';
import { STRINGS } from '../src/data/strings';
import { dailyMissions, localDay } from '../src/data/dailyMissions';

it('restaura o idioma escolhido sem alterar as outras opções', () => {
  let stored: string | null = null;
  const storage = { getItem: () => stored, setItem: (_key: string, value: string) => { stored = value; } };
  const manager = new SaveManager(storage);
  expect(manager.data.options.language).toBe('en');
  manager.data.options.language = 'pt-BR';
  manager.data.options.muted = true;
  manager.save();
  const restored = new SaveManager(storage).data.options;
  expect(restored.language).toBe('pt-BR');
  expect(restored.muted).toBe(true);
  expect(translate(restored.language, STRINGS.play)).toBe('Jogar');
  expect(migrateSave({ options: {} }).options.language).toBe('en');
  expect(migrateSave({ options: { language: 'invalid' } }).options.language).toBe('en');
});

it('migra as opções de vídeo de saves antigos e repara valores inválidos', () => {
  expect(migrateSave({ options: { muted: true } }).options).toMatchObject({
    renderResolution: 'auto', effectShadows: true, muted: true,
  });
  expect(migrateSave({ options: { renderResolution: 'low', effectShadows: false } }).options).toMatchObject({
    renderResolution: 'low', effectShadows: false,
  });
  expect(migrateSave({ options: { renderResolution: -1, effectShadows: 'off' } }).options).toMatchObject({
    renderResolution: 'auto', effectShadows: true,
  });
});

it('saves mission progress across reloads, pays each mission once, and resets on the next local day', () => {
  let stored: string | null = null;
  const storage = { getItem: () => stored, setItem: (_key: string, value: string) => { stored = value; } };
  const today = new Date(2026, 0, 15, 23, 59);
  const tomorrow = new Date(2026, 0, 16, 0, 1);
  const day = localDay(today);
  const mission = dailyMissions(day)[0];
  const manager = new SaveManager(storage);
  expect(manager.claimDaily(mission.id, day, today)).toBe(false);
  manager.recordDaily(mission.id, mission.target + 5, today);
  manager.flushDaily();
  const restored = new SaveManager(storage);
  expect(restored.dailyProgress(today).progress[mission.id]).toBe(mission.target);
  expect(restored.claimDaily(mission.id, day, today)).toBe(true);
  expect(restored.claimDaily(mission.id, day, today)).toBe(false);
  expect(restored.data.coins).toBe(mission.reward);
  expect(restored.dailyProgress(tomorrow)).toMatchObject({ day: localDay(tomorrow), progress: { defeats: 0 }, claimed: [] });
  expect(restored.claimDaily(mission.id, day, tomorrow)).toBe(false);
  expect(restored.data.coins).toBe(mission.reward);
});
describe('save',()=>{it('migra e repara dados',()=>{const save=migrateSave({coins:-2,stats:{runs:3},options:{muted:true}});expect(save.coins).toBe(0);expect(save.stats.runs).toBe(3);expect(save.options.muted).toBe(true);expect(save.schemaVersion).toBe(1);});it('tolera armazenamento indisponível',()=>{const storage={getItem(){throw new Error('bloqueado');},setItem(){throw new Error('bloqueado');}};const manager=new SaveManager(storage);expect(manager.data.coins).toBe(0);expect(manager.failed).toBe(true);expect(manager.save()).toBe(false);});});
