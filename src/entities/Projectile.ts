import type { PokemonType } from '../types';
import type { WeaponBehavior } from '../data/weapons';
export class Projectile {active=false;x=0;y=0;previousX=0;previousY=0;vx=0;vy=0;radius=7;damage=1;life=0;maxLife=1;pierce=0;type:PokemonType='normal';kind:WeaponBehavior='directional';color='#fff';homing=false;orbit=false;angle=0;ownerX=0;ownerY=0;spin=0;seed=0;hitIds=new Set<Enemy>();
  homingTarget?: Enemy;
  homingSearchDelay = 0;
  orbitTravel = 0;
  orbitSpeed = 0;
  orbitRadius = 0;
  beamEnd = 0;
  beamHalfWidth = 0;
  launch(x:number,y:number,vx:number,vy:number,damage:number,type:PokemonType,color:string,radius:number,life:number,pierce:number):void{this.active=true;this.x=x;this.y=y;this.previousX=x;this.previousY=y;this.vx=vx;this.vy=vy;this.damage=damage;this.type=type;this.color=color;this.radius=radius;this.life=life;this.maxLife=life;this.pierce=pierce;this.homing=false;this.homingTarget=undefined;this.homingSearchDelay=0;this.orbit=false;this.spin=0;this.seed=Math.random()*Math.PI*2;this.hitIds.clear();}
  update(dt:number):void{this.life-=dt;if(this.life<=0){this.active=false;return;}this.previousX=this.x;this.previousY=this.y;this.spin+=dt*6;if(!this.orbit){this.x+=this.vx*dt;this.y+=this.vy*dt;}}
}
import type { Enemy } from './Enemy';
