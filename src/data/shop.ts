import { BASE_ITEM_SLOTS, BASE_WEAPON_SLOTS } from '../types';

export interface ShopUpgrade {
  id: string;
  name: string;
  description: string;
  sprite: string;
  baseCost: number;
  maxLevel: number;
}

const SLOT_UPGRADES = {
  rewards: { id: 'reward-slot', name: 'Opção extra de recompensa', description: '+1 opção ao subir de nível', sprite: 'star-piece', baseCost: 600, maxLevel: 1 },
  moves: { id: 'move-slot', name: 'Slot de golpe', description: '+1 slot de golpe por partida', sprite: 'grip-claw', baseCost: 400, maxLevel: 3 },
  items: { id: 'item-slot', name: 'Slot de item', description: '+1 slot de item por partida', sprite: 'focus-band', baseCost: 350, maxLevel: 3 },
} satisfies Record<string, ShopUpgrade>;

export const BASE_REWARD_CHOICES = 3;

export const SHOP_UPGRADES: readonly ShopUpgrade[] = [
  { id: 'vigor', name: 'Vigor', description: '+5% de HP máximo', sprite: 'oran-berry', baseCost: 80, maxLevel: 5 },
  { id: 'power', name: 'Poder', description: '+4% de dano', sprite: 'muscle-band', baseCost: 90, maxLevel: 5 },
  { id: 'agility', name: 'Agilidade', description: '+3% de velocidade', sprite: 'pretty-wing', baseCost: 75, maxLevel: 5 },
  { id: 'pocket-magnet', name: 'Ímã de Bolso', description: '+10% de coleta', sprite: 'magnet', baseCost: 70, maxLevel: 5 },
  { id: 'growth', name: 'Crescimento', description: '+4% de XP', sprite: 'lucky-egg', baseCost: 100, maxLevel: 5 },
  { id: 'luck', name: 'Sorte', description: '+3% de crítico e raridade', sprite: 'scope-lens', baseCost: 120, maxLevel: 5 },
  { id: 'wallet', name: 'Carteira', description: '+5% de Pokédollars', sprite: 'amulet-coin', baseCost: 100, maxLevel: 5 },
  { id: 'reroll', name: 'Reroll', description: '+1 carga por partida', sprite: 'poke-ball', baseCost: 250, maxLevel: 3 },
  { id: 'banish', name: 'Banir', description: '+1 carga por partida', sprite: 'spell-tag', baseCost: 250, maxLevel: 3 },
  { id: 'revive', name: 'Reviver', description: 'Ressurreição com 50% do HP', sprite: 'revive', baseCost: 1000, maxLevel: 1 },
  ...Object.values(SLOT_UPGRADES),
];

export function shopCost(base: number, level: number): number {
  return Math.floor(base * Math.pow(1.6, level));
}

export function shopLevel(upgrade: ShopUpgrade, value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(upgrade.maxLevel, Math.max(0, Math.floor(value)))
    : 0;
}

export function getRunCapacity(upgrades: Readonly<Record<string, number>>) {
  return {
    moves: BASE_WEAPON_SLOTS + shopLevel(SLOT_UPGRADES.moves, upgrades[SLOT_UPGRADES.moves.id]),
    items: BASE_ITEM_SLOTS + shopLevel(SLOT_UPGRADES.items, upgrades[SLOT_UPGRADES.items.id]),
    rewards: BASE_REWARD_CHOICES + shopLevel(SLOT_UPGRADES.rewards, upgrades[SLOT_UPGRADES.rewards.id]),
  };
}
