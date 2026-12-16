import { expect, it } from 'vitest';
import { Camera } from '../src/core/Camera';

it('encerra o tremor temporário sem atualizar a posição da câmera', () => {
  const camera = new Camera();
  camera.x = 40;
  camera.y = 80;
  camera.startTimedShake(12, .32);
  camera.updateShake(.16);
  expect(camera.shake).toBeGreaterThan(0);
  expect(camera.shake).toBeLessThan(12);
  camera.updateShake(.16);
  expect(camera.shake).toBe(0);
  expect([camera.x, camera.y]).toEqual([40, 80]);

  camera.addShake(8);
  camera.updateShake(1 / 60);
  expect(camera.shake).toBeGreaterThan(0);
});
