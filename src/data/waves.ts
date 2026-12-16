export interface WaveDefinition { startSec: number; endSec: number; enemyIds: readonly number[]; spawnStart: number; spawnEnd: number; maxAlive: number; }
export interface WaveEvent { at: number; kind: 'swarm' | 'siege' | 'boss' | 'warning' | 'final'; enemyId?: number; count?: number; }
export const WAVES: readonly WaveDefinition[] = [
  { startSec:0,endSec:120,enemyIds:[19,16],spawnStart:.8,spawnEnd:1.6,maxAlive:80 }, { startSec:120,endSec:240,enemyIds:[19,16,41,43],spawnStart:1.6,spawnEnd:2.4,maxAlive:120 },
  { startSec:240,endSec:420,enemyIds:[19,16,41,43,74,66],spawnStart:2.4,spawnEnd:3.4,maxAlive:170 }, { startSec:420,endSec:600,enemyIds:[41,43,74,66,92,81],spawnStart:3.4,spawnEnd:4.5,maxAlive:220 },
  { startSec:600,endSec:840,enemyIds:[74,66,92,81,109,17],spawnStart:4.5,spawnEnd:5.5,maxAlive:270 }, { startSec:840,endSec:1080,enemyIds:[42,75,94,109,17],spawnStart:5.5,spawnEnd:6.5,maxAlive:320 },
  { startSec:1080,endSec:1200,enemyIds:[19,16,41,43,74,66,92,81,109,17,42,75,94],spawnStart:6.5,spawnEnd:7,maxAlive:350 },
];
export const WAVE_EVENTS: readonly WaveEvent[] = [{at:180,kind:'swarm',enemyId:41,count:30},{at:297,kind:'warning',enemyId:95},{at:300,kind:'boss',enemyId:95},{at:480,kind:'siege',enemyId:19,count:50},{at:597,kind:'warning',enemyId:143},{at:600,kind:'boss',enemyId:143},{at:720,kind:'siege',enemyId:16,count:50},{at:897,kind:'warning',enemyId:130},{at:900,kind:'boss',enemyId:130},{at:1080,kind:'warning',enemyId:150},{at:1200,kind:'final',enemyId:150}];
export const GLOBAL_ENEMY_CAP = 350;
export function activeWave(time: number): WaveDefinition | undefined { return WAVES.find(wave => time >= wave.startSec && time < wave.endSec); }
export function spawnPosition(cx: number, cy: number, halfWidth: number, halfHeight: number, angle: number, extra = 100): { x: number; y: number } { const dx = Math.cos(angle); const dy = Math.sin(angle); const scale = Math.min(Math.abs((halfWidth + extra) / (dx || .0001)), Math.abs((halfHeight + extra) / (dy || .0001))); return { x: cx + dx * scale, y: cy + dy * scale }; }
