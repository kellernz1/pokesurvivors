import type { Projectile } from '../entities/Projectile';

export class SkillRenderer {
  draw(ctx: CanvasRenderingContext2D, shot: Projectile, time: number, effectShadows = true): void {
    const speed = Math.hypot(shot.vx, shot.vy);
    const angle = speed > 1 ? Math.atan2(shot.vy, shot.vx) : shot.spin;
    const progress = 1 - shot.life / shot.maxLife;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (speed > 20) this.drawTrail(ctx, shot);
    ctx.translate(shot.x, shot.y);
    const lightning = shot.kind === 'random' && shot.type === 'electric';
    if (!lightning) ctx.rotate(angle);
    ctx.shadowColor = shot.color;
    ctx.shadowBlur = effectShadows ? Math.min(24, 7 + shot.radius * .45) : 0;
    if (lightning) this.drawLightning(ctx, shot, progress);
    else if (shot.kind === 'beam') this.drawBeam(ctx, shot, progress);
    else if (shot.kind === 'melee' || shot.kind === 'whip') this.drawSlash(ctx, shot, progress);
    else if (speed < 1 && shot.radius > 20) this.drawArea(ctx, shot, progress, time);
    else this.drawTypedShape(ctx, shot, time);
    ctx.restore();
  }

  private drawLightning(ctx: CanvasRenderingContext2D, shot: Projectile, progress: number): void {
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = shot.color;
    ctx.lineJoin = 'bevel';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-12, -56);
    ctx.lineTo(5, -38);
    ctx.lineTo(-5, -32);
    ctx.lineTo(10, -18);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.strokeStyle = '#fff8d8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, shot.radius * (.55 + progress * .45), 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawTrail(ctx: CanvasRenderingContext2D, shot: Projectile): void {
    const length = Math.min(38, Math.hypot(shot.vx, shot.vy) * .1);
    const magnitude = Math.hypot(shot.vx, shot.vy) || 1;
    const tx = shot.x - shot.vx / magnitude * length;
    const ty = shot.y - shot.vy / magnitude * length;
    const gradient = ctx.createLinearGradient(tx, ty, shot.x, shot.y);
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(1, shot.color);
    ctx.strokeStyle = gradient;
    ctx.globalAlpha = .55;
    ctx.lineWidth = Math.max(2, shot.radius * .8);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(shot.x, shot.y); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  private drawArea(ctx: CanvasRenderingContext2D, shot: Projectile, progress: number, time: number): void {
    const alpha = Math.sin(Math.min(1, progress) * Math.PI);
    ctx.globalAlpha = alpha * .55;
    ctx.fillStyle = shot.color;
    ctx.beginPath(); ctx.arc(0, 0, shot.radius * (.65 + progress * .35), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, shot.radius * (.5 + progress * .5), 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(-time * 1.8);
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = shot.color;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, shot.radius * .78, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  private drawBeam(ctx: CanvasRenderingContext2D, shot: Projectile, progress: number): void {
    ctx.rotate(shot.angle - shot.spin);
    const alpha = Math.sin(progress * Math.PI);
    const start = -shot.radius;
    const length = shot.beamEnd - start;
    if (length <= 0) return;
    const width = shot.beamHalfWidth;
    ctx.globalAlpha = alpha * .32;
    ctx.fillStyle = shot.color;
    ctx.fillRect(start, -width, length, width * 2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff';
    ctx.fillRect(start, -width * .22, length, width * .44);
    ctx.strokeStyle = shot.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(start, -width * .67, length, width * 1.34);
    const cap = Math.min(width * .89, length / 2);
    ctx.beginPath();
    ctx.arc(shot.beamEnd - cap, 0, cap, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawSlash(ctx: CanvasRenderingContext2D, shot: Projectile, progress: number): void {
    ctx.rotate(shot.angle - shot.spin);
    const sweep = Math.min(1, progress * 2.4);
    ctx.globalAlpha = Math.sin(Math.min(1, progress) * Math.PI);
    ctx.strokeStyle = shot.color;
    ctx.lineCap = 'round';
    ctx.lineWidth = shot.kind === 'whip' ? 6 : 11;
    ctx.beginPath();
    ctx.arc(0, 0, shot.radius, -.95, -.95 + sweep * 1.9);
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, shot.radius + 3, -.95, -.95 + sweep * 1.9);
    ctx.stroke();
  }

  private drawTypedShape(ctx: CanvasRenderingContext2D, shot: Projectile, time: number): void {
    const r = Math.max(5, shot.radius);
    ctx.fillStyle = shot.color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    switch (shot.type) {
      case 'fire':
        ctx.beginPath(); ctx.moveTo(r * 1.6, 0); ctx.quadraticCurveTo(-r * .2, -r * 1.15, -r, 0); ctx.quadraticCurveTo(-r * .1, r * 1.2, r * 1.6, 0); ctx.fill();
        ctx.fillStyle = '#fff2a4'; ctx.beginPath(); ctx.ellipse(r * .3, 0, r * .55, r * .32, 0, 0, Math.PI * 2); ctx.fill(); break;
      case 'water':
        ctx.beginPath(); ctx.moveTo(r * 1.5, 0); ctx.quadraticCurveTo(0, -r, -r, 0); ctx.quadraticCurveTo(0, r, r * 1.5, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.beginPath(); ctx.ellipse(r * .35, -r * .28, r * .48, r * .18, 0, 0, Math.PI * 2); ctx.fill(); break;
      case 'grass':
        ctx.rotate(Math.sin(time * 9 + shot.seed) * .25); ctx.beginPath(); ctx.moveTo(r * 1.6, 0); ctx.quadraticCurveTo(0, -r, -r * 1.2, 0); ctx.quadraticCurveTo(0, r, r * 1.6, 0); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r * 1.2, 0); ctx.stroke(); break;
      case 'electric':
        ctx.lineJoin = 'bevel'; ctx.beginPath(); ctx.moveTo(-r * .9, -r); ctx.lineTo(r * .15, -r * .22); ctx.lineTo(-r * .15, -r * .14); ctx.lineTo(r, r); ctx.lineTo(-r * .12, r * .2); ctx.lineTo(r * .18, r * .12); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
      case 'ice':
        ctx.rotate(time * 2 + shot.seed); ctx.beginPath(); ctx.moveTo(r * 1.35, 0); ctx.lineTo(0, -r * .7); ctx.lineTo(-r * 1.35, 0); ctx.lineTo(0, r * .7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e9fcff'; ctx.fillRect(-r * .45, -1, r * .9, 2); break;
      case 'rock': case 'ground':
        ctx.rotate(shot.spin); ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const scale = i % 2 ? .78 : 1; const x = Math.cos(a) * r * scale; const y = Math.sin(a) * r * scale; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.closePath(); ctx.fill(); ctx.stroke(); break;
      case 'ghost': case 'psychic':
        ctx.rotate(-shot.spin * .4); ctx.globalAlpha = .45; ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r * .2, -r * .2, r * .3, 0, Math.PI * 2); ctx.fill(); break;
      case 'flying':
        ctx.globalAlpha = .75; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r * 1.2, -1.2, 1.2); ctx.stroke(); ctx.beginPath(); ctx.arc(-r * .5, 0, r * .75, -1.15, 1.15); ctx.stroke(); break;
      default:
        this.drawStar(ctx, r);
    }
  }

  private drawStar(ctx: CanvasRenderingContext2D, radius: number): void {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? radius * 1.25 : radius * .52;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
