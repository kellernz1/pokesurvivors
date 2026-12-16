export class Camera {
  x = 0; y = 0; shake = 0; readonly width = 960; readonly height = 540;
  private shakeRemaining = Infinity;
  update(targetX: number, targetY: number, lookX: number, lookY: number, dt: number): void {
    const blend = 1 - Math.exp(-7 * dt); this.x += (targetX + lookX * 34 - this.x) * blend; this.y += (targetY + lookY * 24 - this.y) * blend;
    this.updateShake(dt);
  }
  addShake(amount: number): void {
    this.shake = Math.max(this.shake, amount);
    this.shakeRemaining = Infinity;
  }
  startTimedShake(amount: number, duration: number): void {
    this.shake = amount;
    this.shakeRemaining = duration;
  }
  clearShake(): void {
    this.shake = 0;
    this.shakeRemaining = Infinity;
  }
  updateShake(dt: number): void {
    this.shakeRemaining -= dt;
    this.shake *= Math.exp(-9 * dt);
    if (this.shakeRemaining <= 0 || this.shake <= .1) this.clearShake();
  }
  begin(ctx: CanvasRenderingContext2D, viewWidth: number, viewHeight: number): void {
    const scale = Math.min(viewWidth / this.width, viewHeight / this.height);
    const ox = (viewWidth - this.width * scale) * 0.5; const oy = (viewHeight - this.height * scale) * 0.5;
    const sx = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake : 0; const sy = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake : 0;
    ctx.setTransform(scale, 0, 0, scale, ox + this.width * scale * 0.5 - (this.x + sx) * scale, oy + this.height * scale * 0.5 - (this.y + sy) * scale);
  }
  visible(x: number, y: number, margin = 80): boolean { return Math.abs(x - this.x) < this.width * 0.5 + margin && Math.abs(y - this.y) < this.height * 0.5 + margin; }
}
