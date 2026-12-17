import { expect, it } from 'vitest';
import { rollCrateLoot, WorldObjects, type WorldObject } from '../src/systems/WorldObjects';

it('offers empty crates, money, and a rare Magnet', () => {
  expect(rollCrateLoot(() => .8)).toBeUndefined();
  expect(rollCrateLoot(() => .04)).toEqual({ kind: 'magnet', value: 1 });
  const rolls = [.25, .99];
  expect(rollCrateLoot(() => rolls.shift()!)).toEqual({ kind: 'gold', value: 5 });
});

it('keeps positions and spent props stable within a run and changes positions in a new run', () => {
  const world = new WorldObjects();
  world.reset(1);
  const props: WorldObject[] = [];
  world.visitVisible(0, 0, 511, 511, object => props.push(object));
  const crate = props.find(object => object.kind === 'crate')!;
  const tree = props.find(object => object.kind === 'oran-tree')!;
  expect(world.nearest(crate.x, crate.y)).toEqual(crate);
  expect(world.nearest(tree.x, tree.y)).toEqual(tree);
  expect(world.nearest(0, 0)).toBeUndefined();
  expect(world.use(crate)).toBe(true);
  expect(world.use(crate)).toBe(false);
  expect(world.use(tree)).toBe(true);
  for (let x = 1; x < 50; x++) world.nearest(x * 512, 0);
  const visible: { object: WorldObject; spent: boolean }[] = [];
  world.visitVisible(0, 0, 511, 511, (object, spent) => visible.push({ object, spent }));
  expect(visible).toEqual([{ object: tree, spent: true }]);
  expect(world.nearest(crate.x, crate.y)).toBeUndefined();

  world.reset(2);
  visible.length = 0;
  world.visitVisible(0, 0, 511, 511, (object, spent) => visible.push({ object, spent }));
  expect(visible).toHaveLength(2);
  for (const { object, spent } of visible) {
    const previous = object.kind === 'crate' ? crate : tree;
    expect([object.x, object.y]).not.toEqual([previous.x, previous.y]);
    expect(spent).toBe(false);
  }
});

it('keeps crates and berry trees at least 128 units apart across cell borders', () => {
  const world = new WorldObjects();
  for (const seed of [1, 2, 3]) {
    world.reset(seed);
    const props: WorldObject[] = [];
    world.visitVisible(-4096, -4096, 4096, 4096, object => props.push(object));
    let shortestDistance = Infinity;
    for (const [index, object] of props.entries()) {
      for (const neighbor of props.slice(index + 1)) {
        shortestDistance = Math.min(shortestDistance, Math.hypot(object.x - neighbor.x, object.y - neighbor.y));
      }
    }
    expect(shortestDistance).toBeGreaterThanOrEqual(128);
  }
});
