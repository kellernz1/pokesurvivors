export class Input {
  x = 0; y = 0; pausePressed = false; mutePressed = false; confirmPressed = false;
  private readonly keys = new Set<string>(); private touchId: number | null = null; private touchX = 0; private touchY = 0; private originX = 0; private originY = 0;
  private pointerEnabled = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    addEventListener('keydown', event => { this.keys.add(event.code); if (event.code === 'Escape' || event.code === 'KeyP') this.pausePressed = true; if (event.code === 'KeyM') this.mutePressed = true; if ((event.code === 'Enter' || event.code === 'Space') && !(event.target instanceof HTMLButtonElement)) this.confirmPressed = true; });
    addEventListener('keyup', event => this.keys.delete(event.code));
    canvas.addEventListener('pointerdown', event => {
      if (!this.pointerEnabled || this.touchId !== null || event.button !== 0 || event.clientX >= innerWidth * 0.6) return;
      this.touchId = event.pointerId;
      this.originX = this.touchX = event.clientX;
      this.originY = this.touchY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => { if (event.pointerId === this.touchId) { this.touchX = event.clientX; this.touchY = event.clientY; } });
    const end = (event: PointerEvent): void => { if (event.pointerId === this.touchId) this.touchId = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('lostpointercapture', end);
  }

  setPointerEnabled(enabled: boolean): void {
    this.pointerEnabled = enabled;
    if (enabled || this.touchId === null) return;
    const pointerId = this.touchId;
    this.touchId = null;
    if (this.canvas.hasPointerCapture(pointerId)) this.canvas.releasePointerCapture(pointerId);
  }
  update(): void {
    this.x = Number(this.keys.has('KeyD') || this.keys.has('ArrowRight')) - Number(this.keys.has('KeyA') || this.keys.has('ArrowLeft'));
    this.y = Number(this.keys.has('KeyS') || this.keys.has('ArrowDown')) - Number(this.keys.has('KeyW') || this.keys.has('ArrowUp'));
    if (this.touchId !== null) { this.x += Math.max(-1, Math.min(1, (this.touchX - this.originX) / 45)); this.y += Math.max(-1, Math.min(1, (this.touchY - this.originY) / 45)); }
    const pad = navigator.getGamepads?.()[0]; if (pad) { this.x += Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] ?? 0 : 0; this.y += Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] ?? 0 : 0; if (pad.buttons[9]?.pressed) this.pausePressed = true; if (pad.buttons[0]?.pressed) this.confirmPressed = true; }
    const length = Math.hypot(this.x, this.y); if (length > 1) { this.x /= length; this.y /= length; }
  }
  consume(): void { this.pausePressed = false; this.mutePressed = false; this.confirmPressed = false; }
  draw(ctx: CanvasRenderingContext2D): void { if (!this.pointerEnabled || this.touchId === null) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.45; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(this.originX, this.originY, 42, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(this.touchX, this.touchY, 18, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }
}
