export const EVOLUTION_SECONDS = 1.85;
export const EVOLUTION_REVEAL = .58;

export function drawEvolutionEnergy(ctx: CanvasRenderingContext2D, x: number, y: number, progress: number): void {
  ctx.save();
  ctx.translate(x, y);
  if (progress < EVOLUTION_REVEAL) {
    const charge = progress / EVOLUTION_REVEAL;
    ctx.fillStyle = '#fff7c7';
    ctx.globalAlpha = Math.min(.9, charge * 2);
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8 + charge * 5;
      const radius = 20 + (1 - charge) * (70 + (i % 3) * 12);
      const size = 2 + i % 3;
      ctx.fillRect(Math.cos(angle) * radius, Math.sin(angle) * radius * .5 - charge * 32, size, size);
    }
    ctx.beginPath();
    ctx.strokeStyle = '#fff3a8';
    ctx.lineWidth = 2;
    ctx.ellipse(0, 0, 25 + (1 - charge) * 54, 10 + (1 - charge) * 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const release = (progress - EVOLUTION_REVEAL) / (1 - EVOLUTION_REVEAL);
    ctx.globalAlpha = 1 - release;
    ctx.strokeStyle = '#fff9cf';
    ctx.lineWidth = 4 - release * 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27 + release * 126, 12 + release * 50, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff6b5';
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const spread = 14 + release * 90;
      ctx.fillRect(Math.cos(angle) * spread, Math.sin(angle) * spread * .6 - 30, 4, 4);
    }
  }
  ctx.restore();
}
