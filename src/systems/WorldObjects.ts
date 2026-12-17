import { Random } from '../core/Random';

const CELL_SIZE = 512;
const INTERACTION_RADIUS = 54;
const CACHE_SIZE = 36;
export const ORAN_TREE_HEAL = 30;

export interface WorldObject {
  id: string;
  kind: 'crate' | 'oran-tree';
  x: number;
  y: number;
}

export type CrateLoot = { kind: 'gold'; value: number } | { kind: 'magnet'; value: 1 };

export function rollCrateLoot(random = Math.random): CrateLoot | undefined {
  const roll = random();
  if (roll < .05) return { kind: 'magnet', value: 1 };
  if (roll < .5) return { kind: 'gold', value: 2 + Math.floor(random() * 4) };
  return undefined;
}

export class WorldObjects {
  private readonly cells = new Map<string, WorldObject[]>();
  private readonly spent = new Set<string>();

  reset(): void { this.spent.clear(); }

  isSpent(object: WorldObject): boolean { return this.spent.has(object.id); }

  use(object: WorldObject): boolean {
    if (this.isSpent(object)) return false;
    this.spent.add(object.id);
    return true;
  }

  nearest(x: number, y: number): WorldObject | undefined {
    let nearest: WorldObject | undefined;
    let bestDistance = INTERACTION_RADIUS ** 2;
    for (let cy = Math.floor((y - INTERACTION_RADIUS) / CELL_SIZE); cy <= Math.floor((y + INTERACTION_RADIUS) / CELL_SIZE); cy++) {
      for (let cx = Math.floor((x - INTERACTION_RADIUS) / CELL_SIZE); cx <= Math.floor((x + INTERACTION_RADIUS) / CELL_SIZE); cx++) {
        for (const object of this.getCell(cx, cy)) {
          if (this.isSpent(object)) continue;
          const distance = (object.x - x) ** 2 + (object.y - y) ** 2;
          if (distance >= bestDistance) continue;
          bestDistance = distance;
          nearest = object;
        }
      }
    }
    return nearest;
  }

  visitVisible(left: number, top: number, right: number, bottom: number, visit: (object: WorldObject, spent: boolean) => void): void {
    for (let cy = Math.floor(top / CELL_SIZE); cy <= Math.floor(bottom / CELL_SIZE); cy++) {
      for (let cx = Math.floor(left / CELL_SIZE); cx <= Math.floor(right / CELL_SIZE); cx++) {
        for (const object of this.getCell(cx, cy)) {
          if (object.x < left || object.x > right || object.y < top || object.y > bottom) continue;
          const spent = this.isSpent(object);
          if (object.kind === 'crate' && spent) continue;
          visit(object, spent);
        }
      }
    }
  }

  private getCell(x: number, y: number): WorldObject[] {
    const key = `${x},${y}`;
    const cached = this.cells.get(key);
    if (cached) {
      this.cells.delete(key);
      this.cells.set(key, cached);
      return cached;
    }
    const objects: WorldObject[] = [];
    if (x === 0 && y === 0) {
      objects.push({ id: '0,0:crate', kind: 'crate', x: 150, y: 105 });
      objects.push({ id: '0,0:oran-tree', kind: 'oran-tree', x: 285, y: 192 });
    } else {
      const rng = new Random((x * 73856093) ^ (y * 19349663) ^ 0x72ba);
      if (rng.next() < .68) {
        objects.push({ id: `${key}:crate`, kind: 'crate', x: x * CELL_SIZE + rng.int(66, 220), y: y * CELL_SIZE + rng.int(64, 448) });
      }
      if (rng.next() < .12) {
        objects.push({ id: `${key}:oran-tree`, kind: 'oran-tree', x: x * CELL_SIZE + rng.int(300, 444), y: y * CELL_SIZE + rng.int(76, 432) });
      }
    }
    this.cells.set(key, objects);
    if (this.cells.size > CACHE_SIZE) this.cells.delete(this.cells.keys().next().value!);
    return objects;
  }
}
