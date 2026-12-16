import { ENEMIES } from './enemies';

interface Region {
  id: string;
  name: string;
  generation: string;
  available: boolean;
  species: readonly { id: number; name: string }[];
}

const upcoming = (id: string, name: string, generation: string, roster: readonly [number, string][]): Region => ({
  id, name, generation, available: false, species: roster.map(([id, name]) => ({ id, name })),
});

export const REGIONS: readonly Region[] = [
  { id: 'kanto', name: 'Kanto', generation: 'I', available: true, species: ENEMIES },
  upcoming('johto', 'Johto', 'II', [[161, 'Sentret'], [163, 'Hoothoot'], [167, 'Spinarak'], [248, 'Tyranitar']]),
  upcoming('hoenn', 'Hoenn', 'III', [[261, 'Poochyena'], [263, 'Zigzagoon'], [285, 'Shroomish'], [376, 'Metagross']]),
  upcoming('sinnoh', 'Sinnoh', 'IV', [[396, 'Starly'], [399, 'Bidoof'], [403, 'Shinx'], [445, 'Garchomp']]),
  upcoming('unova', 'Unova', 'V', [[504, 'Patrat'], [506, 'Lillipup'], [509, 'Purrloin'], [635, 'Hydreigon']]),
  upcoming('kalos', 'Kalos', 'VI', [[659, 'Bunnelby'], [661, 'Fletchling'], [664, 'Scatterbug'], [706, 'Goodra']]),
  upcoming('alola', 'Alola', 'VII', [[731, 'Pikipek'], [734, 'Yungoos'], [744, 'Rockruff'], [784, 'Kommo-o']]),
  upcoming('galar', 'Galar', 'VIII', [[819, 'Skwovet'], [821, 'Rookidee'], [827, 'Nickit'], [887, 'Dragapult']]),
  upcoming('paldea', 'Paldea', 'IX', [[915, 'Lechonk'], [917, 'Tarountula'], [921, 'Pawmi'], [998, 'Baxcalibur']]),
];
