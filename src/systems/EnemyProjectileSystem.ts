import { Pool } from '../core/Pool';
import type { Enemy } from '../entities/Enemy';
import type { Player } from '../entities/Player';
import { Projectile } from '../entities/Projectile';
import type { PokemonType } from '../types';

interface RangedAttack { type: PokemonType; color: string; speed: number; cooldown: number }
const ATTACKS: Partial<Record<number, RangedAttack>> = {
  43: { type: 'grass', color: '#a9e868', speed: 105, cooldown: 3.7 },
  81: { type: 'electric', color: '#ffdf76', speed: 125, cooldown: 3.1 },
  92: { type: 'ghost', color: '#cd9bff', speed: 110, cooldown: 3.5 },
  109: { type: 'poison', color: '#f4a9dd', speed: 100, cooldown: 4.1 },
};
const MIN_RANGE = 100;
const MAX_RANGE = 290;

export class EnemyProjectileSystem {
  readonly projectiles = new Pool<Projectile>(96, () => new Projectile());

  update(enemies: readonly Enemy[], player: Player, dt: number, onHit: (attack: number) => boolean): void {
    for (const shot of this.projectiles.items) {
      if (!shot.active) continue;
      shot.update(dt);
      if (!shot.active || (shot.x - player.x) ** 2 + (shot.y - player.y) ** 2 > (shot.radius + player.radius) ** 2) continue;
      shot.active = false;
      if (!onHit(shot.damage)) return;
    }

    for (const enemy of enemies) {
      if (!enemy.active) continue;
      const attack = ATTACKS[enemy.definitionId];
      if (!attack) continue;
      enemy.shotCooldown = Math.max(0, enemy.shotCooldown - dt);
      if (enemy.shotCooldown > 0 || enemy.statusSlow === 0) continue;
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared < MIN_RANGE ** 2 || distanceSquared > MAX_RANGE ** 2) continue;
      enemy.shotCooldown = attack.cooldown;
      const shot = this.projectiles.acquire();
      if (!shot) continue;
      const distance = Math.sqrt(distanceSquared);
      const directionX = dx / distance;
      const directionY = dy / distance;
      shot.launch(enemy.x + directionX * enemy.radius, enemy.y + directionY * enemy.radius,
        directionX * attack.speed, directionY * attack.speed, enemy.attack * .75, attack.type, attack.color, 7, 3.5, 0);
    }
  }
}
