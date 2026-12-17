import { afterEach, expect, it, vi } from 'vitest';
import { Input } from '../src/core/Input';
import { GamepadInput } from '../src/core/GamepadInput';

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

it('detects a standard controller outside slot zero and confirms once per press', () => {
  const pad = {
    connected: true, mapping: 'standard', index: 2,
    buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    axes: [.08, 0],
  };
  vi.stubGlobal('navigator', { getGamepads: () => [null, null, pad] });
  const input = new GamepadInput();
  expect(input.update(1 / 60)).toBeUndefined();
  expect(input.x).toBe(0);
  pad.buttons[0]!.pressed = true;
  expect(input.update(1 / 60)).toBe('confirm');
  expect(input.update(.5)).toBeUndefined();
  pad.buttons[0]!.pressed = false;
  input.update(1 / 60);
  pad.buttons[0]!.pressed = true;
  expect(input.update(1 / 60)).toBe('confirm');

  pad.buttons[0]!.pressed = false;
  pad.buttons[9]!.pressed = true;
  expect(input.update(1 / 60)).toBe('pause');
  expect(input.update(.5)).toBeUndefined();
});

it('moves with the D-pad and repeats directions only after a delay', () => {
  const pad = {
    connected: true, mapping: 'standard', index: 0,
    buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    axes: [0, -.8],
  };
  vi.stubGlobal('navigator', { getGamepads: () => [pad] });
  const input = new GamepadInput();
  expect(input.update(1 / 60)).toBe('up');
  expect(input.y).toBeLessThan(0);
  pad.buttons[15]!.pressed = true;
  expect(input.update(1 / 60)).toBe('right');
  expect(input.x).toBe(1);
  expect(input.y).toBe(0);
  expect(input.update(.25)).toBeUndefined();
  expect(input.update(.1)).toBe('right');
  expect(input.update(.1)).toBeUndefined();
  pad.connected = false;
  expect(input.update(1 / 60)).toBeUndefined();
  expect(input.x).toBe(0);
});
