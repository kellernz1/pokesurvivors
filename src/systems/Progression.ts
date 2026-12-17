export interface InventoryLevel { id: string; level: number; maxLevel: number }
export function xpToNext(level: number): number { const n = level - 1; return 5 + 6 * n + Math.floor(.35 * n * n); }
export const RARE_CANDY_DROP_CHANCE = .004;

export function gainExperience(level: number, xp: number, reward: number | 'rare-candy'): { level: number; xp: number } {
  if (reward === 'rare-candy') return { level: level + 1, xp };
  xp += reward;
  while (xp >= xpToNext(level)) {
    xp -= xpToNext(level);
    level++;
  }
  return { level, xp };
}
export function validChoices(all: readonly string[], owned: readonly InventoryLevel[], slots: number): string[] { const result: string[] = []; for (let i = 0; i < all.length; i++) { const id = all[i]!; const item = owned.find(entry => entry.id === id); if (item ? item.level < item.maxLevel : owned.length < slots) result.push(id); } return result; }
