export interface DebugMetrics {fps:number;enemies:number;projectiles:number;pickups:number;particles:number}
export function debugText(metrics:DebugMetrics):string{return `FPS ${metrics.fps} | inimigos ${metrics.enemies} | projéteis ${metrics.projectiles} | pickups ${metrics.pickups} | partículas ${metrics.particles}`;}
