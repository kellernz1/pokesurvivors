import { DEFAULT_LANGUAGE, normalizeLanguage, type Language } from '../data/language';
import { dailyMissions, localDay, migrateDailyProgress, newDailyProgress, type DailyMetric, type DailyProgress } from '../data/dailyMissions';

export type RenderResolution = 'auto' | 'standard' | 'low';

export function normalizeRenderResolution(value: unknown): RenderResolution {
  return value === 'standard' || value === 'low' ? value : 'auto';
}

export interface SaveData { schemaVersion: 1; coins: number; upgrades: Record<string, number>; unlockedStarters: string[]; stats: { runs: number; wins: number; kills: number; totalTime: number; bestByStarter: Record<string, number> }; daily: DailyProgress; pokedex: Record<string, { seen: boolean; kills: number; bestTime: number }>; options: { language: Language; musicVolume: number; effectsVolume: number; muted: boolean; reducedShake: boolean; touchVibration: boolean; renderResolution: RenderResolution; effectShadows: boolean }; }
export const SAVE_KEY = 'pokesurvivors:save:v1';
export function defaultSave(): SaveData { return { schemaVersion:1,coins:0,upgrades:{},unlockedStarters:['bulbasaur','charmander','squirtle'],stats:{runs:0,wins:0,kills:0,totalTime:0,bestByStarter:{}},pokedex:{},daily:newDailyProgress(""),options:{language:DEFAULT_LANGUAGE,musicVolume:.5,effectsVolume:.7,muted:false,reducedShake:false,touchVibration:true,renderResolution:"auto",effectShadows:true} }; }
function finite(value: unknown, fallback: number): number { return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback; }
export function migrateSave(value: unknown): SaveData { const base = defaultSave(); if (!value || typeof value !== 'object') return base; const raw = value as Partial<SaveData>; const stats = raw.stats; const options = raw.options; return { ...base, daily:migrateDailyProgress(raw.daily), coins:finite(raw.coins,0), upgrades:raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {}, unlockedStarters:Array.isArray(raw.unlockedStarters) ? raw.unlockedStarters.filter(item=>typeof item === 'string') : base.unlockedStarters, stats:{ runs:finite(stats?.runs,0),wins:finite(stats?.wins,0),kills:finite(stats?.kills,0),totalTime:finite(stats?.totalTime,0),bestByStarter:stats?.bestByStarter && typeof stats.bestByStarter === 'object' ? stats.bestByStarter : {} }, pokedex:raw.pokedex && typeof raw.pokedex === 'object' ? raw.pokedex : {}, options:{ language: normalizeLanguage(options?.language), musicVolume:Math.min(1,finite(options?.musicVolume,.5)),effectsVolume:Math.min(1,finite(options?.effectsVolume,.7)),muted:typeof options?.muted === 'boolean' ? options.muted:false,reducedShake:typeof options?.reducedShake === 'boolean' ? options.reducedShake:false,touchVibration:typeof options?.touchVibration === 'boolean' ? options.touchVibration:true,renderResolution:normalizeRenderResolution(options?.renderResolution),effectShadows:typeof options?.effectShadows === "boolean" ? options.effectShadows : true } }; }
export class SaveManager { data: SaveData; failed = false; private memory: string | null = null; constructor(private readonly storage?: Pick<Storage,'getItem'|'setItem'>) { this.data = this.load(); }
  private dailyDirty = false;
  load(): SaveData { try { const text = this.storage?.getItem(SAVE_KEY) ?? this.memory; return text ? migrateSave(JSON.parse(text) as unknown) : defaultSave(); } catch { this.failed = true; return defaultSave(); } }
  save(): boolean { const text = JSON.stringify(this.data); this.memory = text; this.dailyDirty = false; try { this.storage?.setItem(SAVE_KEY,text); return true; } catch { this.failed = true; return false; } }
  dailyProgress(now = new Date()): DailyProgress {
    const day = localDay(now);
    if (day > this.data.daily.day) {
      this.data.daily = newDailyProgress(day);
      this.dailyDirty = true;
    }
    return this.data.daily;
  }
  recordDaily(metric: DailyMetric, amount: number, now = new Date()): void {
    const daily = this.dailyProgress(now);
    const mission = dailyMissions(daily.day).find(item => item.id === metric)!;
    if (daily.progress[metric] >= mission.target) return;
    daily.progress[metric] = Math.min(mission.target, daily.progress[metric] + amount);
    this.dailyDirty = true;
  }
  claimDaily(metric: DailyMetric, day: string, now = new Date()): boolean {
    const daily = this.dailyProgress(now);
    const mission = dailyMissions(daily.day).find(item => item.id === metric);
    if (daily.day !== day || !mission || daily.claimed.includes(metric) || daily.progress[metric] < mission.target) return false;
    daily.claimed.push(metric);
    this.data.coins += mission.reward;
    this.save();
    return true;
  }
  flushDaily(): void {
    if (this.dailyDirty) this.save();
  }
  resetUpgrades(): void { let refund=0; for (const level of Object.values(this.data.upgrades)) refund += level * 50; this.data.coins += refund; this.data.upgrades={}; this.save(); }
}
