import { expect, it } from 'vitest';
import { Player } from '../src/entities/Player';
import { Enemy } from '../src/entities/Enemy';
import { ICE_SHARD_ORBIT_SECONDS, WeaponSystem } from '../src/systems/WeaponSystem';
import { WEAPONS } from '../src/data/weapons';

const step = 1 / 60;
const target = new Enemy();
target.active = true;
target.x = 110;

it('allows upgrades to equipped moves at capacity and respects the expanded loadout', () => {
  const weapons = new WeaponSystem();
  for (const move of WEAPONS.slice(0, 3)) expect(weapons.add(move.id)).toBe(true);
  expect(weapons.add(WEAPONS[3]!.id)).toBe(false);
  expect(weapons.add(WEAPONS[0]!.id)).toBe(true);
  for (const move of WEAPONS.slice(3, 6)) expect(weapons.add(move.id, 0, 6)).toBe(true);
  expect(weapons.add(WEAPONS[6]!.id, 0, 6)).toBe(false);
});

it('faz duas órbitas completas antes de descontar a recarga de Ice Shard', () => {
  const weapons = new WeaponSystem();
  const player = new Player();
  weapons.add('ice-shard');
  weapons.update(player, [], step);
  const shard = weapons.projectiles.items.find(shot => shot.active)!;
  const slot = weapons.slots[0]!;
  shard.hitIds.add(target);
  for (let elapsed = step; elapsed < ICE_SHARD_ORBIT_SECONDS / 2 + step; elapsed += step) {
    weapons.update(player, [], step);
  }
  expect(shard.active).toBe(true);
  expect(shard.hitIds.has(target)).toBe(false);
  expect(slot.cooldown).toBe(.55);
  for (let i = 0; i < 66; i++) weapons.update(player, [], step);
  expect(shard.active).toBe(false);
  expect(shard.orbitTravel).toBeCloseTo(Math.PI * 4);
  for (let i = 0; i < 29; i++) weapons.update(player, [], step);
  expect(weapons.projectiles.activeCount).toBe(0);
  for (let i = 0; i < 5; i++) weapons.update(player, [], step);
  expect(weapons.projectiles.activeCount).toBe(1);
});

it('aumenta o alcance de Vine Whip e aplica carvão só ao tipo Fogo', () => {
  const weapons = new WeaponSystem();
  const player = new Player();
  player.stats.typeDamage.fire = .08;
  weapons.add('vine-whip');
  weapons.add('embers', .07);
  weapons.update(player, [target], step);
  const whip = weapons.projectiles.items.find(shot => shot.active && shot.kind === 'whip')!;
  const ember = weapons.projectiles.items.find(shot => shot.active && shot.type === 'fire')!;
  expect(whip.radius).toBe(62);
  expect(whip.damage).toBe(12);
  expect(ember.damage).toBeCloseTo(10 * 1.07 * 1.08);
});

it('aumenta em um a perfuração de Psybeam por nível e dá 99 na evolução', () => {
  const weapons = new WeaponSystem();
  const player = new Player();
  for (let level = 1; level <= 8; level++) {
    weapons.add('psybeam');
    weapons.slots[0]!.cooldown = 0;
    weapons.projectiles.clear();
    weapons.update(player, [target], step);
    expect(weapons.projectiles.items[0]!.pierce).toBe(level - 1);
    expect(weapons.projectiles.items[0]!.damage).toBeCloseTo(9 * (1 + (level - 1) * .2));
  }
  weapons.evolve(weapons.slots[0]!);
  weapons.slots[0]!.cooldown = 0;
  weapons.projectiles.clear();
  weapons.update(player, [target], step);
  expect(weapons.projectiles.items[0]!.pierce).toBe(99);
});
