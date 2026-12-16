import { afterEach, expect, it, vi } from 'vitest';
import { SpriteRenderer } from '../src/graphics/SpriteRenderer';
import type { SpriteAsset } from '../src/types';

afterEach(() => vi.unstubAllGlobals());

it('recorta e reutiliza o flash de dano fora do canvas do cenário', () => {
  const maskContext = { drawImage: vi.fn(), fillRect: vi.fn(), globalCompositeOperation: '' };
  const outline = { getContext: () => maskContext };
  const flash = { getContext: () => maskContext };
  const createElement = vi.fn().mockReturnValueOnce(outline).mockReturnValueOnce(flash);
  vi.stubGlobal('document', { createElement });
  const scene = {
    save: vi.fn(), restore: vi.fn(), translate: vi.fn(), scale: vi.fn(),
    beginPath: vi.fn(), ellipse: vi.fn(), fill: vi.fn(), drawImage: vi.fn(), fillRect: vi.fn(),
  };
  const context = scene as unknown as CanvasRenderingContext2D;
  const asset = { source: {}, crop: { x: 2, y: 3, width: 16, height: 18 } } as SpriteAsset;
  const renderer = new SpriteRenderer();

  renderer.draw(context, asset, 10, 10, 40, 1, 0, .09);
  renderer.draw(context, asset, 11, 10, 40, -1, .01, .08);
  expect(createElement).toHaveBeenCalledTimes(2);
  expect(maskContext.globalCompositeOperation).toBe('source-in');
  expect(maskContext.fillRect).toHaveBeenCalledWith(0, 0, 16, 18);
  expect(scene.fillRect).not.toHaveBeenCalled();
  expect(scene.drawImage.mock.calls.filter(([image]) => image === outline)).toHaveLength(8);
  expect(scene.drawImage.mock.calls.filter(([image]) => image === flash)).toHaveLength(2);
});
