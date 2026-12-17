import { orbDistance, shockwaveRadius, type BossAttack } from '../systems/BossAttackSystem';

export function drawBossAttack(ctx: CanvasRenderingContext2D, attack: BossAttack): void {
  const warning = attack.time < attack.windup;
  ctx.save();
  ctx.translate(attack.x, attack.y);
  ctx.fillStyle = attack.color;
  ctx.strokeStyle = attack.color;
  ctx.lineWidth = 3;
  if (warning) ctx.setLineDash([9, 6]);
  ctx.beginPath();

  switch (attack.kind) {
    case 'circle':
      ctx.arc(0, 0, attack.radius, 0, Math.PI * 2);
      break;
    case 'beam':
      ctx.rotate(attack.angle);
      ctx.rect(-attack.halfLength, -attack.halfWidth, attack.halfLength * 2, attack.halfWidth * 2);
      break;
    case 'orb': {
      ctx.rotate(attack.angle);
      if (warning) {
        ctx.globalAlpha = .55;
        ctx.moveTo(0, 0);
        ctx.lineTo(attack.speed * attack.duration, 0);
        ctx.stroke();
        ctx.beginPath();
      }
      ctx.arc(orbDistance(attack), 0, attack.radius, 0, Math.PI * 2);
      break;
    }
    case 'ring':
      if (warning) {
        ctx.arc(0, 0, attack.startRadius, 0, Math.PI * 2);
        ctx.moveTo(attack.endRadius, 0);
        ctx.arc(0, 0, attack.endRadius, 0, Math.PI * 2);
      } else {
        ctx.arc(0, 0, shockwaveRadius(attack), 0, Math.PI * 2);
        ctx.lineWidth = attack.width;
      }
      break;
  }

  if (attack.kind !== 'ring') {
    ctx.globalAlpha = warning ? .18 + attack.time / attack.windup * .18 : .6;
    ctx.fill();
  }
  ctx.globalAlpha = warning ? .9 : .85;
  ctx.stroke();
  if (attack.kind === 'ring' && !warning) {
    ctx.strokeStyle = '#fff5d8';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}
