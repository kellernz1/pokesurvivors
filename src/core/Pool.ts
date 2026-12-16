export class Pool<T extends { active: boolean }> {
  readonly items: T[];
  constructor(size: number, factory: () => T) { this.items = Array.from({ length: size }, factory); }
  acquire(): T | undefined { for (let i = 0; i < this.items.length; i++) if (!this.items[i]!.active) { this.items[i]!.active = true; return this.items[i]; } return undefined; }
  release(item: T): void { item.active = false; }
  clear(): void { for (let i = 0; i < this.items.length; i++) this.items[i]!.active = false; }
  get activeCount(): number { let count = 0; for (let i = 0; i < this.items.length; i++) if (this.items[i]!.active) count++; return count; }
}
