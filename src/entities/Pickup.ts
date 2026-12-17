export type PickupKind='xp'|'rare-candy'|'berry'|'gold'|'chest'|'magnet'|'capture';
export class Pickup {active=false;x=0;y=0;radius=10;kind:PickupKind='xp';value=1;age=0;magnetized=false;
  fromCrate = false;
  spawn(x:number,y:number,kind:PickupKind,value:number,fromCrate=false):void{this.active=true;this.x=x;this.y=y;this.kind=kind;this.value=value;this.age=0;this.magnetized=false;this.fromCrate=fromCrate;}
  update(px: number, py: number, pickupRadius: number, dt: number): void {
    this.age += dt;
    const dx = px - this.x;
    const dy = py - this.y;
    const distanceSquared = dx * dx + dy * dy;
    if (distanceSquared === 0 || (!this.magnetized && distanceSquared >= pickupRadius * pickupRadius)) return;
    const distance = Math.sqrt(distanceSquared);
    const speed = this.magnetized ? 500 : Math.max(140, 360 - distance);
    const step = Math.min(1, speed * dt / distance);
    this.x += dx * step;
    this.y += dy * step;
  }
}
