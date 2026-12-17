import type { WorldObject } from '../systems/WorldObjects';
import type { SpriteAsset } from '../types';

export function drawWorldObject(ctx: CanvasRenderingContext2D, object: WorldObject, spent: boolean, berry?: SpriteAsset): void {
  const { x, y } = object;
  ctx.fillStyle = '#193e3477';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, object.kind === 'crate' ? 17 : 25, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (object.kind === 'crate') {
    ctx.fillStyle = '#493121';
    ctx.fillRect(x - 17, y - 29, 34, 29);
    ctx.fillStyle = '#bb864f';
    ctx.fillRect(x - 14, y - 25, 28, 21);
    ctx.fillStyle = '#8f5b37';
    ctx.fillRect(x - 14, y - 18, 28, 2);
    ctx.fillRect(x - 14, y - 11, 28, 2);
    ctx.fillStyle = '#e6b979';
    ctx.fillRect(x - 14, y - 25, 28, 3);
    ctx.fillRect(x - 11, y - 25, 4, 21);
    ctx.fillRect(x + 7, y - 25, 4, 21);
    return;
  }

  ctx.fillStyle = '#563b28';
  ctx.fillRect(x - 7, y - 39, 14, 39);
  ctx.fillStyle = '#98734d';
  ctx.fillRect(x - 4, y - 34, 5, 32);
  ctx.fillStyle = '#203f34';
  ctx.fillRect(x - 23, y - 62, 46, 40);
  ctx.fillRect(x - 16, y - 70, 32, 52);
  ctx.fillStyle = '#347353';
  ctx.fillRect(x - 20, y - 59, 40, 32);
  ctx.fillRect(x - 13, y - 67, 26, 44);
  ctx.fillStyle = '#559264';
  ctx.fillRect(x - 11, y - 64, 22, 8);
  ctx.fillRect(x - 17, y - 52, 26, 8);
  if (spent) return;
  if (!berry) {
    ctx.fillStyle = '#8bd5ff';
    ctx.fillRect(x - 12, y - 49, 7, 7);
    ctx.fillRect(x + 5, y - 38, 7, 7);
    return;
  }
  const { crop } = berry;
  for (const [dx, dy] of [[-15, -52], [4, -58], [3, -38]] as const) {
    ctx.drawImage(berry.source, crop.x, crop.y, crop.width, crop.height, x + dx, y + dy, 11, 11);
  }
}
