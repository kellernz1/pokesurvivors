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
