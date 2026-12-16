import { STRINGS } from '../data/strings';
export interface HudSnapshot { time:string;level:number;kills:number;gold:number;hp:number;maxHp:number;xp:number;xpNext:number }
export function hudText(snapshot:HudSnapshot):string{return `${snapshot.time} • ${STRINGS.level} ${snapshot.level} • ${STRINGS.kills}: ${snapshot.kills} • ${STRINGS.coins}: ${snapshot.gold}`;}
export function healthPercent(snapshot:HudSnapshot):number{return Math.max(0,Math.min(100,snapshot.hp/snapshot.maxHp*100));}
export function experiencePercent(snapshot:HudSnapshot):number{return Math.max(0,Math.min(100,snapshot.xp/snapshot.xpNext*100));}
