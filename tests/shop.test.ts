import { expect, it } from 'vitest';
import { getRunCapacity, SHOP_UPGRADES, shopCost, shopLevel } from '../src/data/shop';

it('uses the base capacities for old saves and adds one slot per purchased level', () => {
  expect(getRunCapacity({ vigor: 5 })).toEqual({ moves: 3, items: 4, rewards: 3 });
  expect(getRunCapacity({ 'move-slot': 2, 'item-slot': 1, 'reward-slot': 1 })).toEqual({ moves: 5, items: 5, rewards: 4 });
  expect(getRunCapacity({ 'move-slot': 5, 'item-slot': 9, 'reward-slot': 4 })).toEqual({ moves: 6, items: 7, rewards: 4 });
});

it('keeps the new shop prices and level caps consistent', () => {
  const upgrade = SHOP_UPGRADES.find(item => item.id === 'item-slot')!;
  expect([0, 1, 2].map(level => shopCost(upgrade.baseCost, level))).toEqual([350, 560, 896]);
  expect(shopLevel(upgrade, 3)).toBe(upgrade.maxLevel);
  expect(shopLevel(upgrade, Infinity)).toBe(0);
});
