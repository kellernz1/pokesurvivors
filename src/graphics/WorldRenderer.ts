import { Random } from '../core/Random';

const CHUNK_SIZE = 512;
const TILE_SIZE = 32;

export class WorldRenderer {
  private readonly chunks = new Map<string, HTMLCanvasElement>();

  draw(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
    const minX = Math.floor((cx - 600) / CHUNK_SIZE);
    const maxX = Math.floor((cx + 600) / CHUNK_SIZE);
    const minY = Math.floor((cy - 400) / CHUNK_SIZE);
    const maxY = Math.floor((cy + 400) / CHUNK_SIZE);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) ctx.drawImage(this.getChunk(x, y), x * CHUNK_SIZE, y * CHUNK_SIZE);
    }
    while (this.chunks.size > 25) {
      const key = this.chunks.keys().next().value as string | undefined;
      if (key) this.chunks.delete(key); else break;
    }
  }

  drawAtmosphere(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number): void {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 22; i++) {
      const phase = i * 2.399;
      const x = cx + Math.sin(phase * 1.7 + time * .08) * 520;
      const y = cy + Math.cos(phase + time * .11) * 310;
      const pulse = .25 + Math.sin(time * 1.6 + phase) * .12;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = i % 3 === 0 ? '#fef3a7' : '#b7f7b1';
      ctx.beginPath();
      ctx.arc(x, y, i % 4 === 0 ? 2.2 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private getChunk(x: number, y: number): HTMLCanvasElement {
    const key = `${x},${y}`;
    const cached = this.chunks.get(key);
    if (cached) {
      this.chunks.delete(key);
      this.chunks.set(key, cached);
      return cached;
    }
    const canvas = document.createElement('canvas');
    canvas.width = CHUNK_SIZE;
    canvas.height = CHUNK_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas indisponível');
    const rng = new Random((x * 73856093) ^ (y * 19349663) ^ 0x51ab);
    this.paintGround(ctx, x, y, rng);
    this.paintDecorations(ctx, rng);
    this.chunks.set(key, canvas);
    return canvas;
  }

  private paintGround(ctx: CanvasRenderingContext2D, chunkX: number, chunkY: number, rng: Random): void {
    ctx.fillStyle = '#397548';
    ctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);
    for (let ty = 0; ty < CHUNK_SIZE; ty += TILE_SIZE) {
      for (let tx = 0; tx < CHUNK_SIZE; tx += TILE_SIZE) {
        const worldX = chunkX * CHUNK_SIZE + tx;
        const worldY = chunkY * CHUNK_SIZE + ty;
        const pathCenter = Math.sin(worldX * .0028) * 105 + Math.sin(worldX * .008) * 24;
        const onPath = Math.abs(worldY - pathCenter) < 52;
        const shade = rng.next();
        ctx.fillStyle = onPath ? (shade < .5 ? '#98754b' : '#a98252') : (shade < .34 ? '#397548' : shade < .68 ? '#3f7d4b' : '#447f4b');
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = onPath ? 'rgba(72,46,29,.14)' : 'rgba(16,53,33,.13)';
        ctx.fillRect(tx, ty + TILE_SIZE - 2, TILE_SIZE, 2);
      }
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let localX = -32; localX <= CHUNK_SIZE + 32; localX += 16) {
      const worldX = chunkX * CHUNK_SIZE + localX;
      const worldY = Math.sin(worldX * .0028) * 105 + Math.sin(worldX * .008) * 24;
      const localY = worldY - chunkY * CHUNK_SIZE;
      if (localX === -32) ctx.moveTo(localX, localY); else ctx.lineTo(localX, localY);
    }
    ctx.strokeStyle = '#927047';
    ctx.lineWidth = 126;
    ctx.stroke();
    ctx.strokeStyle = '#a78050';
    ctx.lineWidth = 112;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,222,156,.08)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 19]);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(252,217,145,.12)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      const px = rng.int(0, CHUNK_SIZE);
      const py = rng.int(0, CHUNK_SIZE);
      ctx.beginPath();
      ctx.moveTo(px - 4, py + 4);
      ctx.lineTo(px, py - 3);
      ctx.lineTo(px + 4, py + 4);
      ctx.stroke();
    }
  }

  private paintDecorations(ctx: CanvasRenderingContext2D, rng: Random): void {
    for (let i = 0; i < 68; i++) {
      const px = rng.int(8, CHUNK_SIZE - 8);
      const py = rng.int(8, CHUNK_SIZE - 8);
      const kind = rng.next();
      if (kind < .58) this.paintGrass(ctx, px, py, rng.next());
      else if (kind < .76) this.paintFlower(ctx, px, py, rng.next());
      else if (kind < .88) this.paintRock(ctx, px, py, rng.next());
      else this.paintBush(ctx, px, py, rng.next());
    }
  }

  private paintGrass(ctx: CanvasRenderingContext2D, x: number, y: number, variation: number): void {
    ctx.strokeStyle = variation > .5 ? '#68a85d' : '#2d653d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 4); ctx.lineTo(x - 3, y - 3);
    ctx.moveTo(x, y + 4); ctx.lineTo(x + 1, y - 5);
    ctx.moveTo(x + 1, y + 4); ctx.lineTo(x + 5, y - 2);
    ctx.stroke();
  }

  private paintFlower(ctx: CanvasRenderingContext2D, x: number, y: number, variation: number): void {
    const color = variation < .33 ? '#f8d96d' : variation < .66 ? '#f2a8d2' : '#d4d7ff';
    ctx.fillStyle = '#28623a';
    ctx.fillRect(x, y, 2, 5);
    ctx.fillStyle = color;
    ctx.fillRect(x - 2, y - 2, 3, 3);
    ctx.fillRect(x + 1, y - 2, 3, 3);
    ctx.fillStyle = '#fff3a0';
    ctx.fillRect(x, y - 1, 2, 2);
  }

  private paintRock(ctx: CanvasRenderingContext2D, x: number, y: number, variation: number): void {
    const size = variation > .7 ? 7 : 5;
    ctx.fillStyle = 'rgba(16,32,24,.24)';
    ctx.beginPath(); ctx.ellipse(x + 1, y + 4, size, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#718071';
    ctx.beginPath();
    ctx.moveTo(x - size, y + 2); ctx.lineTo(x - size / 2, y - 4); ctx.lineTo(x + size / 2, y - 5); ctx.lineTo(x + size, y + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9aa493';
    ctx.fillRect(x - 2, y - 4, 4, 2);
  }

  private paintBush(ctx: CanvasRenderingContext2D, x: number, y: number, variation: number): void {
    const size = 8 + variation * 5;
    ctx.fillStyle = 'rgba(12,40,24,.25)';
    ctx.beginPath(); ctx.ellipse(x, y + 5, size, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#245d3c';
    ctx.beginPath(); ctx.arc(x - 5, y, size * .58, 0, Math.PI * 2); ctx.arc(x + 5, y, size * .58, 0, Math.PI * 2); ctx.arc(x, y - 5, size * .65, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4b8c52';
    ctx.fillRect(x - 5, y - 7, 6, 4);
  }
}
