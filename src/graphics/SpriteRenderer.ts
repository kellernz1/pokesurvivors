import type { SpriteAsset } from '../types';

export interface SpriteAnimation {
  moving?: boolean;
  boss?: boolean;
  shiny?: boolean;
  spawn?: number;
  attack?: number;
  hurt?: boolean;
  silhouette?: number;
}

export class SpriteRenderer {
  private readonly hitMasks = new WeakMap<SpriteAsset, HTMLCanvasElement>();
  private readonly hurtMasks = new WeakMap<SpriteAsset, HTMLCanvasElement>();
  private readonly silhouetteMasks = new WeakMap<SpriteAsset, HTMLCanvasElement>();
  private readonly outlineMasks = new WeakMap<SpriteAsset, HTMLCanvasElement>();

  draw(ctx: CanvasRenderingContext2D, asset: SpriteAsset | undefined, x: number, y: number, size: number, facing = 1, time = 0, flash = 0, animation: SpriteAnimation = {}): void {
    if (!asset) {
      this.drawFallback(ctx, x, y, size * .45, '#64748b', '?', facing, time);
      return;
    }
    const crop = asset.crop;
    const ratio = crop.width / crop.height;
    const stride = animation.moving ? Math.sin(time * 11 + x * .018) : Math.sin(time * 4.5 + x * .013);
    const bob = animation.moving ? Math.min(0, stride * .9) : stride * .22;
    const squash = animation.moving ? 1 + Math.abs(stride) * .055 : 1 + stride * .018;
    const spawnScale = animation.spawn === undefined ? 1 : Math.min(1, .42 + animation.spawn * 2.4);
    const attack = Math.min(1, (animation.attack ?? 0) * 8);
    const height = size * squash * (1 - attack * .05) * spawnScale;
    const width = size * ratio / squash * (1 + attack * .08) * spawnScale;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (animation.boss || animation.shiny) {
      const aura = ctx.createRadialGradient(0, -height * .42, 2, 0, -height * .42, width * .8);
      aura.addColorStop(0, animation.shiny ? 'rgba(255,232,86,.28)' : 'rgba(185,101,255,.24)');
      aura.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, -height * .42, width * .85, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(7,24,17,.32)';
    ctx.beginPath();
    ctx.ellipse(0, 3, width * .36, Math.max(3, height * .09), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(facing * attack * 5, bob);
    ctx.scale(facing, 1);
    this.drawOutline(ctx, asset, width, height);
    if (animation.shiny) ctx.filter = 'saturate(1.25) brightness(1.08)';
    ctx.drawImage(asset.source, crop.x, crop.y, crop.width, crop.height, -width / 2, -height, width, height);
    if (animation.shiny) ctx.filter = 'none';
    const silhouette = animation.silhouette ?? 0;
    if (flash > 0 || silhouette > 0) {
      const mask = silhouette > 0
        ? this.spriteMask(asset, this.silhouetteMasks, '#fffdf0')
        : animation.hurt ? this.spriteMask(asset, this.hurtMasks, '#fa473f') : this.spriteMask(asset, this.hitMasks, '#fff0ce');
      if (mask) {
        ctx.globalAlpha = silhouette || Math.min(.8, flash * 8);
        ctx.drawImage(mask, -width / 2, -height, width, height);
      }
    }
    ctx.restore();
  }

  private spriteMask(asset: SpriteAsset, cache: WeakMap<SpriteAsset, HTMLCanvasElement>, color: string): HTMLCanvasElement | undefined {
    const cached = cache.get(asset);
    if (cached) return cached;
    const { x, y, width, height } = asset.crop;
    const mask = document.createElement('canvas');
    mask.width = width;
    mask.height = height;
    const context = mask.getContext('2d');
    if (!context) return;
    context.drawImage(asset.source, x, y, width, height, 0, 0, width, height);
    context.globalCompositeOperation = 'source-in';
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
    cache.set(asset, mask);
    return mask;
  }

  drawFallback(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, label: string, facing = 1, time = 0): void {
    const bob = Math.sin(time * 6 + x * .01) * 2;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + bob));
    ctx.scale(facing, 1);
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.beginPath(); ctx.ellipse(0, radius * .7, radius * .8, radius * .28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = '#102018';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.scale(facing, 1);
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${radius}px ui-monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.slice(0, 1).toUpperCase(), 0, 1);
    ctx.restore();
  }

  private drawOutline(ctx: CanvasRenderingContext2D, asset: SpriteAsset, width: number, height: number): void {
    const mask = this.spriteMask(asset, this.outlineMasks, '#000');
    if (!mask) return;
    ctx.globalAlpha = .65;
    const x = -width / 2;
    const y = -height;
    ctx.drawImage(mask, x - 2, y, width, height);
    ctx.drawImage(mask, x + 2, y, width, height);
    ctx.drawImage(mask, x, y - 2, width, height);
    ctx.drawImage(mask, x, y + 2, width, height);
    ctx.globalAlpha = 1;
  }
}
