import type { Enemy } from '../entities/Enemy';
import type { Player } from '../entities/Player';

type AttackShape =
  | { kind: 'circle'; radius: number }
  | { kind: 'beam'; angle: number; halfLength: number; halfWidth: number }
  | { kind: 'orb'; angle: number; radius: number; speed: number }
  | { kind: 'ring'; startRadius: number; endRadius: number; width: number };

export type BossAttack = AttackShape & {
  owner: Enemy;
  x: number;
  y: number;
  color: string;
  damage: number;
  time: number;
  windup: number;
  duration: number;
  hit: boolean;
};

const BOSS_ATTACKS: Partial<Record<number, { range: number; cooldown: number }>> = {
  95: { range: 325, cooldown: 5.5 },
  143: { range: 240, cooldown: 6.3 },
  130: { range: 430, cooldown: 5.3 },
  150: { range: 360, cooldown: 4.8 },
};

export function shockwaveRadius(attack: Extract<BossAttack, { kind: 'ring' }>): number {
  const progress = Math.max(0, Math.min(1, (attack.time - attack.windup) / attack.duration));
  return attack.startRadius + (attack.endRadius - attack.startRadius) * progress;
}

export function orbDistance(attack: Extract<BossAttack, { kind: 'orb' }>): number {
  return Math.max(0, attack.time - attack.windup) * attack.speed;
}

export class BossAttackSystem {
  readonly attacks: BossAttack[] = [];

  clear(): void { this.attacks.length = 0; }

  cancel(boss: Enemy): void {
    for (let i = this.attacks.length - 1; i >= 0; i--) {
      if (this.attacks[i]!.owner === boss) this.attacks.splice(i, 1);
    }
  }

  update(enemies: readonly Enemy[], player: Player, dt: number, onHit: (damage: number) => boolean): void {
    for (let i = this.attacks.length - 1; i >= 0; i--) {
      const attack = this.attacks[i]!;
      attack.time += dt;
      if (!attack.owner.active || attack.time >= attack.windup + attack.duration) {
        this.attacks.splice(i, 1);
        continue;
      }
      if (attack.hit || attack.time < attack.windup || !this.contains(attack, player)) continue;
      attack.hit = true;
      if (!onHit(attack.damage)) return;
    }

    for (const boss of enemies) {
      if (!boss.active || !boss.boss) continue;
      const attack = BOSS_ATTACKS[boss.definitionId];
      if (!attack) continue;
      boss.shotCooldown = Math.max(0, boss.shotCooldown - dt);
      if (boss.shotCooldown > 0 || boss.statusSlow === 0 ||
          (player.x - boss.x) ** 2 + (player.y - boss.y) ** 2 > attack.range ** 2) continue;
      boss.shotCooldown = attack.cooldown;
      this.cast(boss, player);
    }
  }

  private cast(boss: Enemy, player: Player): void {
    const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
    const add = (shape: AttackShape, x: number, y: number, color: string, windup: number, duration: number): void => {
      this.attacks.push({ ...shape, owner: boss, x, y, color, windup, duration, damage: boss.attack * .85, hit: false, time: 0 });
    };
    switch (boss.definitionId) {
      case 95: // Rock Slide
        for (const offset of [0, -70, 70]) {
          add({ kind: 'circle', radius: 38 }, player.x - Math.sin(angle) * offset,
            player.y + Math.cos(angle) * offset, '#ffcb7d', .82 + Math.abs(offset) * .0025, .26);
        }
        break;
      case 143: // Body Slam
        add({ kind: 'ring', startRadius: 27, endRadius: 270, width: 24 }, boss.x, boss.y, '#ffdfab', 1.05, 1.42);
        break;
      case 130: // Hydro Pump
        add({ kind: 'beam', angle, halfLength: 230, halfWidth: 24 }, boss.x + Math.cos(angle) * 230,
          boss.y + Math.sin(angle) * 230, '#78dcff', .95, .38);
        break;
      case 150: {
        const pattern = boss.attackPattern++ % 3;
        if (pattern === 0) { // Psychic
          const axis = angle + Math.PI / 4;
          for (const direction of [axis, axis + Math.PI / 2]) {
            add({ kind: 'beam', angle: direction, halfLength: 170, halfWidth: 19 },
              player.x, player.y, '#e2a8ff', .85, .35);
          }
        } else if (pattern === 1) { // Future Sight
          add({ kind: 'circle', radius: 54 }, player.x, player.y, '#fba6dd', 1.25, .24);
          for (let i = 0; i < 4; i++) {
            const direction = angle + i * Math.PI / 2;
            add({ kind: 'circle', radius: 32 }, player.x + Math.cos(direction) * 91,
              player.y + Math.sin(direction) * 91, '#fba6dd', 1.4, .24);
          }
        } else { // Shadow Ball
          const start = boss.radius + 12;
          add({ kind: 'orb', angle, radius: 17, speed: 155 }, boss.x + Math.cos(angle) * start,
            boss.y + Math.sin(angle) * start, '#c7a4ff', .95, 2.45);
        }
        break;
      }
    }
  }

  private contains(attack: BossAttack, player: Player): boolean {
    const dx = player.x - attack.x;
    const dy = player.y - attack.y;
    switch (attack.kind) {
      case 'circle':
        return dx * dx + dy * dy <= (attack.radius + player.radius) ** 2;
      case 'ring':
        return Math.abs(Math.hypot(dx, dy) - shockwaveRadius(attack)) <= attack.width / 2 + player.radius;
      case 'orb': {
        const distance = orbDistance(attack);
        return (dx - Math.cos(attack.angle) * distance) ** 2 + (dy - Math.sin(attack.angle) * distance) ** 2
          <= (attack.radius + player.radius) ** 2;
      }
      case 'beam': {
        const cos = Math.cos(attack.angle);
        const sin = Math.sin(attack.angle);
        const excessX = Math.max(0, Math.abs(dx * cos + dy * sin) - attack.halfLength);
        const excessY = Math.max(0, Math.abs(dy * cos - dx * sin) - attack.halfWidth);
        return excessX * excessX + excessY * excessY <= player.radius ** 2;
      }
    }
  }
}
