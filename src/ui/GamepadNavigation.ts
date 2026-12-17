import type { GamepadDirection } from '../core/GamepadInput';

type MenuControl = HTMLButtonElement | HTMLInputElement | HTMLSelectElement;

export function focusGamepadMenu(root: HTMLElement, direction?: GamepadDirection): MenuControl | undefined {
  const controls = Array.from(root.querySelectorAll<MenuControl>('button, select, input[type="checkbox"]'))
    .filter(control => !control.matches(':disabled') && !control.closest('[inert], [hidden]') && control.getClientRects().length > 0);
  const focus = root.ownerDocument.activeElement;
  const active = controls.find(control => control === focus);
  if (active instanceof HTMLSelectElement && (direction === 'left' || direction === 'right')) {
    stepGamepadSelect(active, direction === 'left' ? -1 : 1);
    return active;
  }
  const next = active && direction ? directionalControl(controls, active, direction)
    : active ?? controls.find(control => control.matches('#play, #region-kanto, .starter, [data-choice], #resume, #retry')) ?? controls[0];
  if (!next) return;

  root.querySelector('[data-gamepad-focus]')?.removeAttribute('data-gamepad-focus');
  next.setAttribute('data-gamepad-focus', '');
  next.focus();
  return next;
}

export function stepGamepadSelect(select: HTMLSelectElement, step = 1): void {
  const options = Array.from(select.options);
  for (let i = 1; i <= options.length; i++) {
    const index = (select.selectedIndex + step * i + options.length) % options.length;
    const option = options[index];
    if (!option || option.disabled || option.hidden || option.selected) continue;
    select.selectedIndex = index;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
}

function directionalControl(controls: MenuControl[], active: MenuControl, direction: GamepadDirection): MenuControl {
  const from = active.getBoundingClientRect();
  const horizontal = direction === 'left' || direction === 'right';
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  let best = active;
  let bestScore = Infinity;
  for (const control of controls) {
    if (control === active) continue;
    const to = control.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const along = (horizontal ? dx : dy) * sign;
    if (along < 2) continue;
    const across = Math.abs(horizontal ? dy : dx);
    const score = along + across * 2.5;
    if (score < bestScore) {
      best = control;
      bestScore = score;
    }
  }
  return best;
}
