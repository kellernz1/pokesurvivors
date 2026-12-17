import { expect, it, vi } from 'vitest';
import { enemyById } from '../src/data/enemies';
import { Enemy } from '../src/entities/Enemy';
import { Player } from '../src/entities/Player';
import { EnemyProjectileSystem } from '../src/systems/EnemyProjectileSystem';

it('fires a slow, dodgeable shot only from a ranged enemy in range', () => {
  const system = new EnemyProjectileSystem();
  const player = new Player();
  const enemy = new Enemy();
  const melee = new Enemy();
  melee.spawn(enemyById(19), 160, 0, 18, 7, false);
  enemy.spawn(enemyById(81), 360, 0, 48, 10, false);
  enemy.shotCooldown = 0;
  const onHit = vi.fn(() => true);
  system.update([enemy, melee], player, .1, onHit);
  expect(system.projectiles.activeCount).toBe(0);
  enemy.x = 200;
  system.update([enemy, melee], player, .1, onHit);
  expect(system.projectiles.activeCount).toBe(1);
  const shot = system.projectiles.items.find(projectile => projectile.active)!;
  expect(shot.vx).toBe(-125);
  expect(onHit).not.toHaveBeenCalled();

  player.y = 60;
  for (let i = 0; i < 120; i++) system.update([], player, 1 / 60, onHit);
  expect(onHit).not.toHaveBeenCalled();
  expect(system.projectiles.activeCount).toBe(1);
});

it('hurts the player only when the projectile reaches them', () => {
  const system = new EnemyProjectileSystem();
  const player = new Player();
  const enemy = new Enemy();
  enemy.spawn(enemyById(43), 130, 0, 30, 8, false);
  enemy.shotCooldown = 0;
  const onHit = vi.fn(() => true);
  system.update([enemy], player, 1 / 60, onHit);
  expect(onHit).not.toHaveBeenCalled();
  for (let i = 0; i < 80; i++) system.update([], player, 1 / 60, onHit);
  expect(onHit).toHaveBeenCalledTimes(1);
  expect(onHit).toHaveBeenCalledWith(6);
  expect(system.projectiles.activeCount).toBe(0);
});
