import { Random } from '../core/Random';

const CELL_SIZE = 512;
const MIN_OBJECT_SPACING = 128;
const CELL_INSET = MIN_OBJECT_SPACING / 2;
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
  private readonly runSeeds = new Random();
  private seed = 0;

  reset(seed = this.runSeeds.int(0, 0xffffffff)): void {
    this.seed = seed;
    this.cells.clear();
    this.spent.clear();
  }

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
    const rng = new Random(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ this.seed);
    const startingCell = x === 0 && y === 0;
    const kinds: WorldObject['kind'][] = [];
    if (startingCell || rng.next() < .68) kinds.push('crate');
    if (startingCell || rng.next() < .12) kinds.push('oran-tree');
    const splitAlongX = rng.next() < .5;
    if (rng.next() < .5) kinds.reverse();

    // The cell inset separates neighbors. Two props in one cell get the same gap.
    const objects = kinds.map((kind, index) => {
      const paired = kinds.length === 2;
      const min = paired && index === 1 ? CELL_SIZE / 2 + CELL_INSET : CELL_INSET;
      const max = paired && index === 0 ? CELL_SIZE / 2 - CELL_INSET : CELL_SIZE - CELL_INSET;
      const across = rng.int(CELL_INSET, CELL_SIZE - CELL_INSET);
      const along = rng.int(min, max);
      return {
        id: `${key}:${kind}`,
        kind,
        x: x * CELL_SIZE + (splitAlongX ? along : across),
        y: y * CELL_SIZE + (splitAlongX ? across : along),
      };
    });
    this.cells.set(key, objects);
    if (this.cells.size > CACHE_SIZE) this.cells.delete(this.cells.keys().next().value!);
    return objects;
  }
}
