import { expect, it, vi } from 'vitest';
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

it('aims Thunder Shock at an active enemy in range even when the enemy pool is mostly empty', () => {
  const weapons = new WeaponSystem();
  const player = new Player(25);
  const enemies = Array.from({ length: 350 }, () => new Enemy());
  const nearby = enemies[349]!;
  nearby.active = true;
  nearby.x = 145;
  const distant = enemies[0]!;
  distant.active = true;
  distant.x = 400;
  weapons.add('thundershock');
  const random = vi.spyOn(Math, 'random').mockReturnValue(0);
  try {
    weapons.update(player, enemies, step);
  } finally {
    random.mockRestore();
  }
  expect(weapons.projectiles.activeCount).toBe(1);
  expect(weapons.projectiles.items[0]).toMatchObject({ x: 145, type: 'electric', kind: 'random' });
  expect(player.attackPulse).toBeGreaterThan(0);
});

it('does not animate Thunder Shock as an attack while every active enemy is out of range', () => {
  const weapons = new WeaponSystem();
  const player = new Player(25);
  const enemy = new Enemy();
  enemy.active = true;
  enemy.x = 400;
  weapons.add('thundershock');
  weapons.update(player, [enemy], step);
  expect(weapons.projectiles.activeCount).toBe(0);
  expect(player.attackPulse).toBe(0);
  enemy.x = 150;
  for (let i = 0; i < 12; i++) weapons.update(player, [enemy], step);
  expect(weapons.projectiles.activeCount).toBe(1);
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

it('starts Bulldoze at radius 62 and adds 5% of its base area per level', () => {
  const weapons = new WeaponSystem();
  const player = new Player();
  for (let level = 1; level <= 8; level++) {
    weapons.add('bulldoze');
    weapons.slots[0]!.cooldown = 0;
    weapons.projectiles.clear();
    weapons.update(player, [target], step);
    const pulse = weapons.projectiles.items.find(shot => shot.active)!;
    expect((pulse.radius / 62) ** 2).toBeCloseTo(1 + (level - 1) * .05);
    expect(pulse.damage).toBeCloseTo(10 * (1 + (level - 1) * .2));
  }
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
  const regular = weapons.projectiles.items[0]!;
  const regularLength = regular.radius + regular.beamEnd;
  const regularHalfWidth = regular.beamHalfWidth;
  weapons.evolve(weapons.slots[0]!);
  weapons.slots[0]!.cooldown = 0;
  weapons.projectiles.clear();
  weapons.update(player, [target], step);
  const evolved = weapons.projectiles.items[0]!;
  expect(evolved.pierce).toBe(99);
  expect(evolved.radius + evolved.beamEnd).toBeGreaterThan(regularLength);
  expect(evolved.beamHalfWidth).toBeGreaterThan(regularHalfWidth);
});
