export type GamepadDirection = 'up' | 'down' | 'left' | 'right';
export type GamepadAction = GamepadDirection | 'confirm' | 'back' | 'pause' | 'mute';

const ACTION_BUTTONS = [
  [9, 'pause'],
  [1, 'back'],
  [0, 'confirm'],
  [2, 'mute'],
] as const;
const STICK_DEAD_ZONE = .18;
const MENU_THRESHOLD = .5;

export class GamepadInput {
  x = 0;
  y = 0;
  private activeIndex?: number;
  private buttons = 0;
  private direction?: GamepadDirection;
  private repeat = 0;
  private available = true;

  update(dt: number): GamepadAction | undefined {
    this.x = 0;
    this.y = 0;
    const pad = this.readGamepad();
    if (!pad || pad.index !== this.activeIndex) {
      this.activeIndex = pad?.index;
      this.buttons = 0;
      this.direction = undefined;
      this.repeat = 0;
    }
    if (!pad) return;

    const pressed = (index: number): boolean => pad.buttons[index]?.pressed ?? false;
    let buttons = 0;
    let action: GamepadAction | undefined;
    for (const [index, name] of ACTION_BUTTONS) {
      if (!pressed(index)) continue;
      const bit = 1 << index;
      buttons |= bit;
      if (!(this.buttons & bit)) action ??= name;
    }
    this.buttons = buttons;

    const stickX = pad.axes[0] ?? 0;
    const stickY = pad.axes[1] ?? 0;
    const magnitude = Math.hypot(stickX, stickY);
    const dx = Number(pressed(15)) - Number(pressed(14));
    const dy = Number(pressed(13)) - Number(pressed(12));
    if (dx || dy) {
      this.x = dx;
      this.y = dy;
    } else if (magnitude > STICK_DEAD_ZONE) {
      const scale = (Math.min(1, magnitude) - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE) / magnitude;
      this.x = stickX * scale;
      this.y = stickY * scale;
    }

    const direction = this.menuDirection(dx || dy ? dx : stickX, dx || dy ? dy : stickY);
    if (direction !== this.direction) {
      this.direction = direction;
      this.repeat = .32;
      return action ?? direction;
    }
    if (!direction) return action;
    this.repeat -= dt;
    if (this.repeat > 0) return action;
    this.repeat = .13;
    return action ?? direction;
  }

  private readGamepad(): Gamepad | undefined {
    if (!this.available || typeof navigator === 'undefined') return;
    try {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const active = this.activeIndex === undefined ? undefined : pads[this.activeIndex];
      if (active?.connected && active.mapping === 'standard') return active;
      return pads.find(pad => pad?.connected && pad.mapping === 'standard') ?? undefined;
    } catch {
      this.available = false;
      return undefined;
    }
  }

  private menuDirection(x: number, y: number): GamepadDirection | undefined {
    if (Math.max(Math.abs(x), Math.abs(y)) < MENU_THRESHOLD) return;
    if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right';
    return y < 0 ? 'up' : 'down';
  }
}
