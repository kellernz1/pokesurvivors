export interface UpgradeTier {
  id: string;
  label: string;
  percent: number;
  weight: number;
}

const TIERS: readonly UpgradeTier[] = [
  { id: 'common', label: 'Comum', percent: 3, weight: 60 },
  { id: 'uncommon', label: 'Incomum', percent: 7, weight: 27 },
  { id: 'rare', label: 'Raro', percent: 12, weight: 10 },
  { id: 'epic', label: 'Épico', percent: 18, weight: 2 },
  { id: 'legendary', label: 'Lendário', percent: 25, weight: 1 },
];

export const BASE_LUCK = .05;

export function rollTier(random = Math.random(), luck = BASE_LUCK): UpgradeTier {
  const bonus = Math.max(0, luck - BASE_LUCK);
  let roll = (bonus === 0 ? random : 1 - (1 - random) ** (1 + 3 * bonus)) * 100;
  for (const tier of TIERS) {
    if (roll < tier.weight) return tier;
    roll -= tier.weight;
  }
  return TIERS[TIERS.length - 1]!;
}
