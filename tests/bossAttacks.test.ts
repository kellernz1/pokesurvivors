import { expect, it, vi } from 'vitest';
import { enemyById } from '../src/data/enemies';
import { Enemy } from '../src/entities/Enemy';
import { Player } from '../src/entities/Player';
import { BossAttackSystem } from '../src/systems/BossAttackSystem';

function spawnBoss(id: number): Enemy {
  const boss = new Enemy();
  boss.spawn(enemyById(id), -140, 0, 500, 40, false);
  boss.shotCooldown = 0;
  return boss;
}

it.each([
  [95, ['circle', 'circle', 'circle']],
  [143, ['ring']],
  [130, ['beam']],
  [150, ['beam', 'beam']],
])('gives boss %s a distinct attack pattern', (id, shapes) => {
  const system = new BossAttackSystem();
  const onHit = vi.fn(() => true);
  system.update([spawnBoss(id)], new Player(), 1 / 60, onHit);
  expect(system.attacks.map(attack => attack.kind)).toEqual(shapes);
  expect(onHit).not.toHaveBeenCalled();
  if (id === 150) {
    const [first, second] = system.attacks;
    if (first?.kind !== 'beam' || second?.kind !== 'beam') throw new Error('Expected intersecting beams');
    expect(second.angle - first.angle).toBeCloseTo(Math.PI / 2);
  }
});

it('lets the player dodge a fixed beam and cancels warnings when a boss dies', () => {
  const system = new BossAttackSystem();
  const boss = spawnBoss(130);
  const player = new Player();
  const onHit = vi.fn(() => true);
  system.update([boss], player, 1 / 60, onHit);
  system.update([boss], player, .8, onHit);
  expect(onHit).not.toHaveBeenCalled();
  player.y = 100;
  system.update([boss], player, .2, onHit);
  expect(onHit).not.toHaveBeenCalled();
  player.y = 0;
  system.update([boss], player, .1, onHit);
  system.update([boss], player, .1, onHit);
  expect(onHit).toHaveBeenCalledTimes(1);
  boss.active = false;
  system.update([boss], player, 1 / 60, onHit);
  expect(system.attacks).toHaveLength(0);
});

it.each([95, 143, 150])('boss %s catches up to a fast player and leaves room to attack', id => {
  const boss = spawnBoss(id);
  const playerSpeed = 190;
  const step = 1 / 60;
  let playerX = 500;
  for (let i = 0; i < 20 * 60; i++) {
    playerX += playerSpeed * step;
    boss.update(playerX, 0, step, playerSpeed);
  }
  expect(playerX - boss.x).toBeGreaterThan(boss.radius + 18);
  expect(playerX - boss.x).toBeLessThan(240);
});

it('cycles Mewtwo through crossed beams, delayed strikes, and a moving Shadow Ball', () => {
  const system = new BossAttackSystem();
  const boss = spawnBoss(150);
  const player = new Player();
  const hit = vi.fn(() => true);
  const patterns = [['beam', 'beam'], Array.from({ length: 5 }, () => 'circle'), ['orb'], ['beam', 'beam']];
  for (const pattern of patterns) {
    system.clear();
    boss.shotCooldown = 0;
    system.update([boss], player, 1 / 60, hit);
    expect(system.attacks.map(attack => attack.kind)).toEqual(pattern);
    if (pattern[0] === 'orb') {
      system.update([], player, .9, hit);
      expect(hit).not.toHaveBeenCalled();
      for (let i = 0; i < 40; i++) system.update([], player, 1 / 60, hit);
      expect(hit).toHaveBeenCalledTimes(1);
    }
  }
});
