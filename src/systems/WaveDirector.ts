import { Pool } from '../core/Pool'; import { Random } from '../core/Random'; import { ENEMIES,enemyById } from '../data/enemies'; import { activeWave,GLOBAL_ENEMY_CAP,spawnPosition,WAVE_EVENTS } from '../data/waves'; import { Enemy } from '../entities/Enemy'; import { scaledEnemyDamage,scaledEnemyHp } from './CombatSystem';
export class WaveDirector { readonly enemies=new Pool<Enemy>(GLOBAL_ENEMY_CAP,()=>new Enemy()); private budget=0;private eventIndex=0;readonly random=new Random();
  reset():void{this.enemies.clear();this.budget=0;this.eventIndex=0;}
  update(time:number,px:number,py:number,dt:number,onEvent:(bossName:string,boss:Enemy|undefined)=>void,playerSpeed=110):void{const wave=activeWave(time);if(wave&&this.enemies.activeCount<wave.maxAlive){const t=(time-wave.startSec)/(wave.endSec-wave.startSec);this.budget+=((1-t)*wave.spawnStart+t*wave.spawnEnd)*dt;while(this.budget>=1&&this.enemies.activeCount<wave.maxAlive){this.budget--;this.spawn(this.random.pick(wave.enemyIds),px,py,time);}}
    while (this.eventIndex < WAVE_EVENTS.length && time >= WAVE_EVENTS[this.eventIndex]!.at) {
      const event = WAVE_EVENTS[this.eventIndex++]!;
      if (!event.enemyId) continue;
      if (event.kind === 'warning') onEvent(enemyById(event.enemyId).name, undefined);
      else if (event.kind === 'boss' || event.kind === 'final') {
        if (event.kind === 'final') this.clearCommon();
        const boss = this.spawn(event.enemyId, px, py, time);
        if (boss) onEvent(enemyById(event.enemyId).name, boss);
      } else {
        for (let i = 0; i < (event.count ?? 1); i++) this.spawn(event.enemyId, px, py, time);
      }
    }
    const items=this.enemies.items;for(let i=0;i<items.length;i++){const enemy=items[i]!;if(!enemy.active)continue;enemy.update(px,py,dt,playerSpeed);if(enemy.definitionId===150&&enemy.hp/enemy.maxHp<.33&&enemy.age-enemy.eventTimer>=10){enemy.eventTimer=enemy.age;for(let summon=0;summon<8;summon++)this.spawn(92,px,py,time);}if(!enemy.boss&&(Math.abs(enemy.x-px)>1440||Math.abs(enemy.y-py)>810)){const pos=spawnPosition(px,py,480,270,this.random.range(0,Math.PI*2));enemy.x=pos.x;enemy.y=pos.y;}}}
  spawn(id:number,px:number,py:number,time:number):Enemy|undefined{const enemy=this.enemies.acquire();if(!enemy)return undefined;const definition=enemyById(id);const pos=spawnPosition(px,py,480,270,this.random.range(0,Math.PI*2),definition.boss?140:100);const minute=time/60;enemy.spawn(definition,pos.x,pos.y,scaledEnemyHp(definition.hp,minute),scaledEnemyDamage(definition.attack,minute),!definition.boss&&this.random.next()<.015);return enemy;}
  clearCommon():void{for(const enemy of this.enemies.items)if(enemy.active&&!enemy.boss)enemy.active=false;}
  nextBoss(time:number,px:number,py:number):Enemy|undefined{const bosses=[95,143,130,150];const id=time<300?95:time<600?143:time<900?130:150;return this.spawn(bosses.includes(id)?id:150,px,py,time);}
  definition(id:number){return ENEMIES.find(item=>item.id===id)??ENEMIES[0]!;}
}
