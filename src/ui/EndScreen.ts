import { STRINGS } from '../data/strings';
export interface EndStats {victory:boolean;time:string;kills:number;level:number;earned:number}
export function endSummary(stats:EndStats):string{return `<h1>${stats.victory?STRINGS.victory:STRINGS.defeat}</h1><p>${STRINGS.time}: ${stats.time}</p><p>${STRINGS.kills}: ${stats.kills}</p><p>${STRINGS.level}: ${stats.level}</p><p>${STRINGS.coins}: ${stats.earned}</p>`;}
