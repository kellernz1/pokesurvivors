export const DAILY_METRICS = ['defeats', 'levels', 'survival'] as const;
export type DailyMetric = typeof DAILY_METRICS[number];
export interface DailyProgress {
  day: string;
  progress: Record<DailyMetric, number>;
  claimed: DailyMetric[];
}

export function localDay(now = new Date()): string {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((value, index) => String(value).padStart(index === 0 ? 4 : 2, '0')).join('-');
}

export function newDailyProgress(day: string): DailyProgress {
  return { day, progress: { defeats: 0, levels: 0, survival: 0 }, claimed: [] };
}

export function dailyMissions(day: string) {
  const variant = (Number(day.slice(5, 7)) + Number(day.slice(8))) % 3;
  return [
    { id: 'defeats', label: 'Derrote Pokémon', target: 60 + 20 * variant, reward: 60 + 15 * variant },
    { id: 'levels', label: 'Suba de nível', target: 6 + 2 * variant, reward: 55 + 15 * variant },
    { id: 'survival', label: 'Sobreviva em partidas', target: 180 + 60 * variant, reward: 60 + 15 * variant },
  ] as const;
}

export function migrateDailyProgress(value: unknown): DailyProgress {
  if (typeof value !== 'object' || !value) return newDailyProgress('');
  const raw = value as Partial<DailyProgress>;
  if (typeof raw.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.day)) return newDailyProgress('');
  const result = newDailyProgress(raw.day);
  for (const metric of DAILY_METRICS) {
    const amount = raw.progress?.[metric];
    if (typeof amount === 'number' && Number.isSafeInteger(amount) && amount >= 0) result.progress[metric] = amount;
    if (Array.isArray(raw.claimed) && raw.claimed.includes(metric)) result.claimed.push(metric);
  }
  return result;
}
