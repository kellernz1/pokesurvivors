import type { CircleEntity } from '../types';

export class SpatialGrid<T extends CircleEntity> {
  private readonly rows = new Map<number, Map<number, T[]>>();
  private readonly spareRows: Map<number, T[]>[] = [];
  private readonly spareBuckets: T[][] = [];
  constructor(readonly cellSize = 64) {}
  clear(): void {
    for (const row of this.rows.values()) {
      for (const bucket of row.values()) {
        bucket.length = 0;
        this.spareBuckets.push(bucket);
      }
      row.clear();
      this.spareRows.push(row);
    }
    this.rows.clear();
  }
  insert(entity: T): void {
    const x = Math.floor(entity.x / this.cellSize);
    const y = Math.floor(entity.y / this.cellSize);
    let row = this.rows.get(y);
    if (!row) {
      row = this.spareRows.pop() ?? new Map();
      this.rows.set(y, row);
    }
    let bucket = row.get(x);
    if (!bucket) {
      bucket = this.spareBuckets.pop() ?? [];
      row.set(x, bucket);
    }
    bucket.push(entity);
  }
  queryAabb(minX: number, minY: number, maxX: number, maxY: number, output: T[], limit = Infinity): T[] {
    output.length = 0;
    if (limit <= 0) return output;
    const fromX = Math.floor(minX / this.cellSize);
    const toX = Math.floor(maxX / this.cellSize);
    const fromY = Math.floor(minY / this.cellSize);
    const toY = Math.floor(maxY / this.cellSize);
    for (let y = fromY; y <= toY; y++) {
      const row = this.rows.get(y);
      if (!row) continue;
      for (let x = fromX; x <= toX; x++) {
        const bucket = row.get(x);
        if (!bucket) continue;
        for (const entity of bucket) {
          if (!entity.active || entity.x + entity.radius < minX || entity.x - entity.radius > maxX ||
              entity.y + entity.radius < minY || entity.y - entity.radius > maxY) continue;
          output.push(entity);
          if (output.length >= limit) return output;
        }
      }
    }
    return output;
  }
}
