import { afterEach, expect, it, vi } from 'vitest';
import { Input } from '../src/core/Input';

afterEach(() => vi.unstubAllGlobals());

it('aceita o ponteiro só durante a partida e cancela o arraste ao pausar', () => {
  vi.stubGlobal('addEventListener', vi.fn());
  vi.stubGlobal('innerWidth', 960);
  vi.stubGlobal('navigator', { getGamepads: () => [] });

  const canvas = Object.assign(new EventTarget(), {
    setPointerCapture: vi.fn(),
    hasPointerCapture: () => true,
    releasePointerCapture: vi.fn(),
  });
  const input = new Input(canvas as unknown as HTMLCanvasElement);
  const pointer = (type: string, clientX: number) => canvas.dispatchEvent(Object.assign(
    new Event(type), { pointerId: 1, button: 0, clientX, clientY: 90 },
  ));

  pointer('pointerdown', 50);
  expect(canvas.setPointerCapture).not.toHaveBeenCalled();

  input.setPointerEnabled(true);
  pointer('pointerdown', 50);
  pointer('pointermove', 100);
  input.update();
  expect(input.x).toBe(1);

  input.setPointerEnabled(false);
  expect(canvas.releasePointerCapture).toHaveBeenCalledWith(1);
  input.setPointerEnabled(true);
  pointer('pointermove', 105);
  input.update();
  expect(input.x).toBe(0);
});
