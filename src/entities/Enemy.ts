import type { EnemyDefinition } from '../data/enemies';
export class Enemy { active=false;x=0;y=0;radius=14;hp=1;maxHp=1;speed=50;baseSpeed=50;attack=5;definitionId=19;shiny=false;boss=false;age=0;flash=0;statusTimer=0;statusSlow=1;eventTimer=0;teleportTimer=0;
  shotCooldown = 0;
  attackPattern = 0;
  captureTarget = false;
  spawn(definition:EnemyDefinition,x:number,y:number,hp:number,attack:number,shiny:boolean):void{this.active=true;this.x=x;this.y=y;this.radius=definition.radius;this.hp=hp*(shiny?3:1);this.maxHp=this.hp;this.speed=definition.speed;this.baseSpeed=definition.speed;this.attack=attack;this.definitionId=definition.id;this.shiny=shiny;this.boss=definition.boss===true;this.age=0;this.flash=0;this.statusTimer=0;this.statusSlow=1;this.eventTimer=0;this.teleportTimer=0;this.attackPattern=0;this.captureTarget=false;this.shotCooldown=1.2+(Math.abs(x)+Math.abs(y))%1.4;}
  update(px: number, py: number, dt: number, playerSpeed = 110): void {
    this.age += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.statusTimer = Math.max(0, this.statusTimer - dt);
    if (this.statusTimer <= 0) this.statusSlow = 1;
    if (this.definitionId === 150) {
      const ratio = this.hp / this.maxHp;
      this.speed = this.baseSpeed * (ratio < .33 ? 1.55 : ratio < .66 ? 1.25 : 1);
      this.teleportTimer += dt;
      if (ratio < .66 && this.teleportTimer >= 4) {
        this.teleportTimer = 0;
        const angle = this.age * 2.7;
        this.x = px + Math.cos(angle) * 210;
        this.y = py + Math.sin(angle) * 140;
      }
    }
    const dx = px - this.x;
    const dy = py - this.y;
    const distance = Math.hypot(dx, dy) || 1;
    let speed = this.speed * this.statusSlow;
    if (this.boss && this.definitionId !== 130 && this.statusSlow > 0) {
      const pursuit = Math.max(0, Math.min(1, (distance - 120) / 125));
      speed += Math.max(0, playerSpeed + 45 - speed) * pursuit;
    }
    const wave = this.definitionId === 16 || this.definitionId === 41 || this.definitionId === 42
      ? Math.sin(this.age * 5 + this.x * .01) * .45 : 0;
    const boost = (this.definitionId === 66 || this.definitionId === 17 || this.definitionId === 130) && this.age % 3 < .45 ? 2.2 : 1;
    this.x += (dx - wave * dy) / distance * speed * boost * dt;
    this.y += (dy + wave * dx) / distance * speed * boost * dt;
  }
}
