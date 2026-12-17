import type { PokemonType } from '../types';

export type WeaponBehavior = 'directional' | 'homing' | 'melee' | 'whip' | 'beam' | 'area' | 'pulse' | 'orbit' | 'random';
export const MAX_MOVE_LEVEL = 8;
export const MOVE_DAMAGE_PER_LEVEL = .2;
export interface WeaponDefinition { id: string; name: string; type: PokemonType; behavior: WeaponBehavior; damage: number; cooldown: number; speed: number; passiveId: string; evolvedName: string; evolvedId: string; pulse?: { radius: number; areaPerLevel: number }; }
export const WEAPONS: readonly WeaponDefinition[] = [
  ['tackle','Investida','normal','melee',8,1.2,0,'rocky-helmet','Pancada de Corpo'], ['embers','Brasas','fire','directional',10,1.1,260,'charcoal','Lança-Chamas'],
  ['water-gun',"Pistola d'Água",'water','directional',9,1.3,300,'mystic-water','Hidrobomba'], ['razor-leaf','Folha Navalha','grass','directional',8,1.4,240,'miracle-seed','Tempestade de Folhas'],
  ['vine-whip','Chicote de Vinha','grass','whip',12,1.5,0,'leftovers','Chicote Poderoso'], ['thundershock','Choque do Trovão','electric','random',11,1.6,0,'magnet','Trovão'],
  ['gust','Ventania','flying','directional',7,1.4,340,'pretty-wing','Furacão'], ['rock-throw','Lançar Pedra','rock','area',16,2,180,'hard-stone','Deslize de Pedras'],
  ['swift','Estrela Cadente','normal','homing',6,1.8,280,'scope-lens','Meteoro'], ['shadow-ball','Bola Sombria','ghost','directional',14,2.2,170,'spell-tag','Pesadelo Sombrio'],
  ['psybeam','Psicorraio','psychic','beam',9,1.5,0,'twisted-spoon','Psíquico'], ['bulldoze','Tremor','ground','pulse',10,2.4,0,'focus-band','Terremoto'],
  ['ice-shard','Estilhaços de Gelo','ice','orbit',5,.55,0,'never-melt-ice','Nevasca'],
].map(row => {
  const [id,name,type,behavior,damage,cooldown,speed,passiveId,evolvedName] = row as [string,string,PokemonType,WeaponBehavior,number,number,number,string,string];
  const pulse = id === 'bulldoze' ? { radius: 62, areaPerLevel: .05 } : undefined;
  return { id, name, type, behavior, damage, cooldown, speed, passiveId, evolvedName, evolvedId: `${id}-evolved`, pulse };
});
