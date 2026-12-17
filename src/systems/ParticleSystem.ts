import { Pool } from '../core/Pool';
interface Particle {active:boolean;x:number;y:number;vx:number;vy:number;life:number;color:string;size:number;text:string;ring:boolean}
export class ParticleSystem { readonly pool=new Pool<Particle>(600,()=>({active:false,x:0,y:0,vx:0,vy:0,life:0,color:'#fff',size:3,text:'',ring:false}));
  impact(x: number, y: number, color: string, radius: number): void {
    const ring = this.pool.acquire();
    if (!ring) return;
    Object.assign(ring, { x, y, color, size: radius, life: .18, vx: 0, vy: 0, text: '', ring: true });
  }
  burst(x:number,y:number,color:string,count:number):void{for(let i=0;i<count;i++){const p=this.pool.acquire();if(!p)return;const angle=Math.random()*Math.PI*2;const speed=30+Math.random()*80;p.ring=false;p.x=x;p.y=y;p.vx=Math.cos(angle)*speed;p.vy=Math.sin(angle)*speed;p.life=.3+Math.random()*.45;p.color=color;p.size=2+Math.random()*3;p.text='';}}
  number(x:number,y:number,value:number,color:string,critical:boolean):void{const p=this.pool.acquire();if(!p)return;p.ring=false;p.x=x;p.y=y;p.vx=(Math.random()-.5)*15;p.vy=-32;p.life=.7;p.color=color;p.size=critical?16:12;p.text=`${Math.round(value)}${critical?'!':''}`;}
  update(dt:number):void{const items=this.pool.items;for(let i=0;i<items.length;i++){const p=items[i]!;if(!p.active)continue;p.life-=dt;if(p.life<=0){p.active=false;continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=20*dt;}}
  draw(ctx: CanvasRenderingContext2D, minX: number, minY: number, maxX: number, maxY: number, effectShadows = true): void {
    ctx.save();
    for (const p of this.pool.items) {
      if (!p.active || p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      ctx.globalAlpha = Math.min(1, p.life * 3);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = effectShadows ? (p.text ? 8 : 5) : 0;
      if (p.ring) {
        const progress = 1 - p.life / .18;
        ctx.globalAlpha = (1 - progress) * .85;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (.35 + progress * .85), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.text) {
        ctx.font = `900 ${p.size}px ui-monospace`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(4,15,20,.82)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.size * .7);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * .45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
