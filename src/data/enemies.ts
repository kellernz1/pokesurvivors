import type { PokemonType } from '../types';
export type EnemyBehavior = 'chase' | 'wave' | 'spore' | 'tank' | 'charge' | 'ghost' | 'ranged' | 'explode' | 'boss';
export interface EnemyDefinition { id: number; name: string; types: readonly PokemonType[]; hp: number; attack: number; speed: number; radius: number; xp: number; behavior: EnemyBehavior; weight: number; boss?: boolean; }
export const ENEMIES: readonly EnemyDefinition[] = [
  [19,'Rattata',['normal'],18,7,68,14,1,'chase',5], [16,'Pidgey',['normal','flying'],16,6,72,14,1,'wave',5], [41,'Zubat',['poison','flying'],20,7,92,14,1,'wave',4],
  [43,'Oddish',['grass','poison'],30,8,44,15,2,'spore',3], [74,'Geodude',['rock','ground'],70,12,35,18,4,'tank',2], [66,'Machop',['fighting'],45,12,58,16,3,'charge',3],
  [92,'Gastly',['ghost','poison'],38,12,62,17,4,'ghost',2], [81,'Magnemite',['electric','steel'],48,10,50,16,4,'ranged',2], [109,'Koffing',['poison'],55,14,46,18,5,'explode',2],
  [17,'Pidgeotto',['normal','flying'],85,16,90,19,7,'charge',1], [42,'Golbat',['poison','flying'],115,18,100,21,9,'wave',1], [75,'Graveler',['rock','ground'],170,22,40,23,10,'tank',1], [94,'Gengar',['ghost','poison'],150,24,78,22,12,'ghost',1],
  [95,'Onix',['rock','ground'],1800,28,38,48,100,'boss',0,true], [143,'Snorlax',['normal'],3200,35,32,52,180,'boss',0,true], [130,'Gyarados',['water','flying'],4800,42,70,48,250,'boss',0,true], [150,'Mewtwo',['psychic'],12000,48,56,48,1000,'boss',0,true],
].map(row => { const [id,name,types,hp,attack,speed,radius,xp,behavior,weight,boss] = row as [number,string,PokemonType[],number,number,number,number,number,EnemyBehavior,number,boolean?]; return { id,name,types,hp,attack,speed,radius,xp,behavior,weight,boss }; });
export function enemyById(id: number): EnemyDefinition { const enemy = ENEMIES.find(item => item.id === id); if (!enemy) throw new Error(`Inimigo desconhecido: ${id}`); return enemy; }
