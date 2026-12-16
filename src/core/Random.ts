export class Random {
  private state: number;
  constructor(seed = Date.now()) { this.state = seed >>> 0; }
  next(): number {
    this.state |= 0; this.state = (this.state + 0x6d2b79f5) | 0;
    let value = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }
  range(min: number, max: number): number { return min + (max - min) * this.next(); }
  int(min: number, max: number): number { return Math.floor(this.range(min, max + 1)); }
  pick<T>(items: readonly T[]): T { const value = items[Math.floor(this.next() * items.length)]; if (value === undefined) throw new Error('Lista vazia'); return value; }
  weighted<T>(items: readonly T[], weight: (item: T) => number): T {
    let total = 0; for (let i = 0; i < items.length; i++) total += weight(items[i] as T);
    let roll = this.next() * total;
    for (let i = 0; i < items.length; i++) { const item = items[i] as T; roll -= weight(item); if (roll <= 0) return item; }
    return this.pick(items);
  }
}
