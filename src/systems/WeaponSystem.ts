import { Pool } from '../core/Pool';
import { MAX_MOVE_LEVEL, MOVE_DAMAGE_PER_LEVEL, WEAPONS, type WeaponDefinition } from '../data/weapons';
import { Projectile } from '../entities/Projectile';
import type { Enemy } from '../entities/Enemy';
import type { Player } from '../entities/Player';
import { BASE_WEAPON_SLOTS } from '../types';

export interface WeaponSlot { id: string; level: number; evolved: boolean; cooldown: number; activeTime: number; tierDamage: number }
const COLORS: Record<string, string> = { normal: '#f5f5dc', fire: '#fb572f', water: '#39a9ff', electric: '#fde047', grass: '#67c94b', ice: '#8ee7f5', flying: '#b6a4ef', rock: '#b69e54', ghost: '#8b62a8', psychic: '#f5578e', ground: '#d6b45d' };
const FULL_TURN = Math.PI * 2;
const THUNDER_SHOCK_RANGE = 245;
const MAX_PROJECTILES_PER_CAST = 17;
export const ICE_SHARD_ORBIT_SECONDS = 2.2;

export function psybeamPierce(level: number, evolved: boolean): number {
  return evolved ? 99 : level - 1;
}

export class WeaponSystem {
  readonly projectiles = new Pool<Projectile>(300, () => new Projectile());
  readonly slots: WeaponSlot[] = [];
  private readonly strikeTargets: Enemy[] = [];

  add(id: string, tierDamage = 0, slotLimit = BASE_WEAPON_SLOTS): boolean {
    const current = this.slots.find(slot => slot.id === id);
    if (current) {
      if (current.level >= MAX_MOVE_LEVEL) return false;
      current.level++;
      current.tierDamage += tierDamage;
      return true;
    }
    if (this.slots.length >= slotLimit) return false;
    this.slots.push({ id, level: 1, evolved: false, cooldown: 0, activeTime: 0, tierDamage });
    return true;
  }

  evolveAvailable(passives: readonly { id: string; level: number }[]): WeaponSlot | undefined {
    return this.slots.find(slot => slot.level === MAX_MOVE_LEVEL && !slot.evolved &&
      passives.some(item => item.id === this.definition(slot).passiveId));
  }

  evolve(slot: WeaponSlot): void { slot.evolved = true; }

  update(player: Player, enemies: readonly Enemy[], dt: number): void {
    for (const slot of this.slots) {
      if (slot.activeTime > 0) {
        slot.activeTime = Math.max(0, slot.activeTime - dt);
        continue;
      }
      slot.cooldown -= dt;
      if (slot.cooldown > 1e-9) continue;
      const def = this.definition(slot);
      slot.cooldown = def.cooldown * player.stats.cooldownMult * (1 - Math.min(.35, Math.floor(slot.level / 2) * .05));
      slot.activeTime = this.fire(slot, def, player, enemies);
    }

    for (const shot of this.projectiles.items) {
      if (!shot.active) continue;
      if (shot.homing) this.steerHomingShot(shot, enemies, dt);
      if (shot.orbit) {
        const travel = shot.orbitSpeed * Math.min(dt, shot.life);
        const nextTravel = shot.orbitTravel + travel;
        if (Math.floor(nextTravel / FULL_TURN) > Math.floor(shot.orbitTravel / FULL_TURN)) shot.hitIds.clear();
        shot.orbitTravel = nextTravel;
        shot.angle += travel;
        shot.x = player.x + Math.cos(shot.angle) * shot.orbitRadius;
        shot.y = player.y + Math.sin(shot.angle) * shot.orbitRadius;
      }
      shot.update(dt);
    }
  }

  private steerHomingShot(shot: Projectile, enemies: readonly Enemy[], dt: number): void {
    shot.homingSearchDelay -= dt;
    if (shot.homingSearchDelay <= 0 || shot.homingTarget?.active === false) {
      shot.homingTarget = this.nearest(shot.x, shot.y, enemies);
      shot.homingSearchDelay = .08;
    }
    const target = shot.homingTarget;
    if (!target) return;
    const angle = Math.atan2(target.y - shot.y, target.x - shot.x);
    const speed = Math.hypot(shot.vx, shot.vy);
    shot.vx = shot.vx * .9 + Math.cos(angle) * speed * .1;
    shot.vy = shot.vy * .9 + Math.sin(angle) * speed * .1;
  }

  private fire(slot: WeaponSlot, def: WeaponDefinition, player: Player, enemies: readonly Enemy[]): number {
    const targetedStrike = def.behavior === 'random';
    const target = targetedStrike ? undefined : this.nearest(player.x, player.y, enemies);
    if (!target && def.behavior !== 'orbit' && !targetedStrike) return 0;
    if (!targetedStrike) player.attackPulse = .13;
    const angle = target ? Math.atan2(target.y - player.y, target.x - player.x) : player.facing > 0 ? Math.PI : 0;
    const { stats } = player;
    const extraShots = stats.amountBonus;
    const extraChance = extraShots % 1;
    const amount = Math.min(MAX_PROJECTILES_PER_CAST, 1 + Math.floor((slot.level - 1) / 2) + Math.floor(extraShots) +
      (extraChance > 0 && Math.random() < extraChance ? 1 : 0));
    const evolvedDamage = slot.evolved ? 2.5 : 1;
    const blaze = player.hasBlaze && player.hp < stats.maxHp * .5 ? 1.15 : 1;
    const typedDamage = 1 + (stats.typeDamage[def.type] ?? 0);
    const damage = def.damage * (1 + (slot.level - 1) * MOVE_DAMAGE_PER_LEVEL + slot.tierDamage) *
      stats.damageMult * typedDamage * blaze * evolvedDamage;
    const area = stats.areaMult * (slot.evolved ? 1.45 : 1);
    const color = COLORS[def.type] ?? '#fff';

    switch (def.behavior) {
      case 'orbit': {
        const life = ICE_SHARD_ORBIT_SECONDS * stats.durationMult;
        const orbitRadius = 55 * Math.sqrt(area);
        const turns = slot.evolved ? 3 : 2;
        let spawned = false;
        for (let i = 0; i < amount; i++) {
          const phase = angle + i * FULL_TURN / amount;
          const shot = this.spawn(player.x + Math.cos(phase) * orbitRadius, player.y + Math.sin(phase) * orbitRadius,
            0, 0, damage, def, color, 9 * area, life, 0);
          if (!shot) break;
          shot.orbit = true;
          shot.angle = phase;
          shot.orbitTravel = 0;
          shot.orbitSpeed = turns * FULL_TURN / life;
          shot.orbitRadius = orbitRadius;
          spawned = true;
        }
        return spawned ? life : 0;
      }
      case 'random': {
        const targets = this.strikeTargets;
        targets.length = 0;
        for (const enemy of enemies) {
          if (enemy.active && (enemy.x - player.x) ** 2 + (enemy.y - player.y) ** 2 <= THUNDER_SHOCK_RANGE ** 2) {
            targets.push(enemy);
          }
        }
        if (!targets.length) {
          slot.cooldown = .15;
          return 0;
        }
        for (let i = 0; i < amount && targets.length; i++) {
          const index = Math.floor(Math.random() * targets.length);
          const enemy = targets[index]!;
          targets[index] = targets[targets.length - 1]!;
          targets.pop();
          const shot = this.spawn(enemy.x, enemy.y, 0, 0, damage, def, color, 18, .18 * stats.durationMult, 20);
          if (!shot) break;
          player.attackPulse = .13;
        }
        return 0;
      }
      case 'beam': {
        const length = (slot.evolved ? 312 : 260) * area;
        const half = length / 2;
        const shot = this.spawn(player.x + Math.cos(angle) * half, player.y + Math.sin(angle) * half,
          0, 0, damage, def, color, half, .22 * stats.durationMult, psybeamPierce(slot.level, slot.evolved));
        if (shot) {
          shot.angle = angle;
          shot.beamEnd = half;
          shot.beamHalfWidth = slot.evolved ? 16 : 9;
        }
        return 0;
      }
      case 'pulse':
      case 'melee':
      case 'whip': {
        const reach = def.pulse
          ? def.pulse.radius * Math.sqrt(1 + (slot.level - 1) * def.pulse.areaPerLevel)
          : def.behavior === 'whip' ? 62 : def.behavior === 'pulse' ? 60 : 45;
        const shot = this.spawn(player.x, player.y, 0, 0, damage, def, color, reach * area, .16 * stats.durationMult, 50);
        if (shot) shot.angle = angle;
        return 0;
      }
      default:
        for (let i = 0; i < amount; i++) {
          const spread = (i - (amount - 1) / 2) * .17;
          const a = angle + spread;
          const speed = def.speed * stats.projectileSpeedMult;
          const shot = this.spawn(player.x, player.y, Math.cos(a) * speed, Math.sin(a) * speed, damage, def, color,
            7 * area, (def.behavior === 'area' ? .8 : 2.2) * stats.durationMult,
            Math.floor(slot.level / 4) + (def.type === 'grass' ? 1 : 0));
          if (shot) shot.homing = def.behavior === 'homing';
        }
        return 0;
    }
  }

  private spawn(x: number, y: number, vx: number, vy: number, damage: number, def: WeaponDefinition, color: string,
    radius: number, life: number, pierce: number): Projectile | undefined {
    const shot = this.projectiles.acquire();
    if (shot) {
      shot.launch(x, y, vx, vy, damage, def.type, color, radius, life, pierce);
      shot.kind = def.behavior;
    }
    return shot;
  }

  private nearest(x: number, y: number, enemies: readonly Enemy[]): Enemy | undefined {
    let result: Enemy | undefined;
    let best = Infinity;
    for (const enemy of enemies) {
      if (!enemy.active) continue;
      const distance = (enemy.x - x) ** 2 + (enemy.y - y) ** 2;
      if (distance < best) {
        best = distance;
        result = enemy;
      }
    }
    return result;
  }

  private definition(slot: WeaponSlot): WeaponDefinition {
    return WEAPONS.find(item => item.id === slot.id) ?? WEAPONS[0]!;
  }
}
