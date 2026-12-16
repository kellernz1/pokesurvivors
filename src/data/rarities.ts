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

export function rollTier(random = Math.random()): UpgradeTier {
  let roll = random * 100;
  for (const tier of TIERS) {
    if (roll < tier.weight) return tier;
    roll -= tier.weight;
  }
  return TIERS[TIERS.length - 1]!;
}
