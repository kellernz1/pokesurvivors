export interface GameEvents {
  enemyKilled: { id: number; x: number; y: number }; levelUp: { level: number };
  chestOpened: { tier: number }; bossSpawned: { name: string }; playerDamaged: { damage: number };
}
type Listener<T> = (event: T) => void;
export class EventBus {
  private listeners = new Map<keyof GameEvents, Set<Listener<never>>>();
  on<K extends keyof GameEvents>(name: K, listener: Listener<GameEvents[K]>): () => void {
    let set = this.listeners.get(name); if (!set) { set = new Set(); this.listeners.set(name, set); }
    set.add(listener as Listener<never>); return () => set?.delete(listener as Listener<never>);
  }
  emit<K extends keyof GameEvents>(name: K, event: GameEvents[K]): void { this.listeners.get(name)?.forEach(listener => listener(event as never)); }
}
