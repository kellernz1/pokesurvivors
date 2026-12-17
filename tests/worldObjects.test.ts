import { expect, it } from 'vitest';
import { rollCrateLoot, WorldObjects, type WorldObject } from '../src/systems/WorldObjects';

it('offers empty crates, money, and a rare Magnet', () => {
  expect(rollCrateLoot(() => .8)).toBeUndefined();
  expect(rollCrateLoot(() => .04)).toEqual({ kind: 'magnet', value: 1 });
  const rolls = [.25, .99];
  expect(rollCrateLoot(() => rolls.shift()!)).toEqual({ kind: 'gold', value: 5 });
});

it('keeps used props spent when revisiting a cell and restores them in a new run', () => {
  const world = new WorldObjects();
  const crate = world.nearest(150, 105)!;
  const tree = world.nearest(285, 192)!;
  expect(crate.kind).toBe('crate');
  expect(tree.kind).toBe('oran-tree');
  expect(world.nearest(0, 0)).toBeUndefined();
  expect(world.use(crate)).toBe(true);
  expect(world.use(crate)).toBe(false);
  expect(world.use(tree)).toBe(true);
  for (let x = 1; x < 50; x++) world.nearest(x * 512, 0);
  const visible: { kind: WorldObject['kind']; spent: boolean }[] = [];
  world.visitVisible(0, 0, 400, 250, (object, spent) => visible.push({ kind: object.kind, spent }));
  expect(visible).toEqual([{ kind: 'oran-tree', spent: true }]);
  expect(world.nearest(150, 105)).toBeUndefined();
  world.reset();
  expect(world.nearest(150, 105)?.id).toBe(crate.id);
  expect(world.nearest(285, 192)?.id).toBe(tree.id);
});
