import type { PokemonType } from '../types';

export const MAX_PASSIVE_LEVEL = 10;

export type PassiveStat = 'typeDamage' | 'cooldownMult' | 'regen' | 'pickupRadius' | 'moveSpeed' | 'armor' | 'areaMult' | 'durationMult' | 'amountBonus' | 'maxHp' | 'projectileSpeedMult' | 'reflect' | 'healing' | 'goldMult' | 'xpMult' | 'lifeSteal' | 'luck' | 'critChance' | 'critDamage';
interface PassiveBase { id: string; name: string; slug: string; perLevel: number; }
export const LEFTOVERS_REGEN_PER_LEVEL = .2;

export function passiveUpgradeValue(base: number, rarityBonus: number): number {
  return base * (1 + rarityBonus);
}
export type PassiveDefinition = PassiveBase & (
  { stat: 'typeDamage'; type: PokemonType } |
  { stat: Exclude<PassiveStat, 'typeDamage'>; description: string }
);

const TYPE_ITEMS: Record<PokemonType, readonly [string, string]> = {
  normal: ['silk-scarf', 'Lenço de Seda'],
  fire: ['charcoal', 'Carvão'],
  water: ['mystic-water', 'Água Mística'],
  electric: ['zap-plate', 'Zap Plate'],
  grass: ['miracle-seed', 'Semente Mágica'],
  ice: ['never-melt-ice', 'Gelo Eterno'],
  fighting: ['black-belt', 'Faixa Preta'],
  poison: ['poison-barb', 'Espinho Venenoso'],
  ground: ['soft-sand', 'Areia Macia'],
  flying: ['sharp-beak', 'Bico Afiado'],
  psychic: ['mind-plate', 'Mind Plate'],
  bug: ['silver-powder', 'Pó Prateado'],
  rock: ['hard-stone', 'Pedra Dura'],
  ghost: ['spell-tag', 'Amuleto Feitiço'],
  dragon: ['dragon-fang', 'Presa de Dragão'],
  dark: ['black-glasses', 'Óculos Escuros'],
  steel: ['metal-coat', 'Revestimento Metálico'],
  fairy: ['pixie-plate', 'Pixie Plate'],
};

export const PASSIVES: readonly PassiveDefinition[] = [
  ...Object.entries(TYPE_ITEMS).map(([type, [slug, name]]): PassiveDefinition => ({
    id: slug, slug, name, stat: 'typeDamage', type: type as PokemonType, perLevel: .08,
  })),
  { id: 'magnet', name: 'Ímã', slug: 'magnet', stat: 'pickupRadius', perLevel: .25, description: '+{valor}% de raio de coleta' },
  { id: 'pretty-wing', name: 'Pluma Veloz', slug: 'pretty-wing', stat: 'moveSpeed', perLevel: .06, description: '+{valor}% de velocidade' },
  { id: 'eviolite', name: 'Eviolite', slug: 'eviolite', stat: 'armor', perLevel: 1, description: '+{valor} de armadura' },
  { id: 'scope-lens', name: 'Lente de Alcance', slug: 'scope-lens', stat: 'areaMult', perLevel: .1, description: '+{valor}% de área' },
  { id: 'grip-claw', name: 'Garra Firme', slug: 'grip-claw', stat: 'durationMult', perLevel: .1, description: '+{valor}% de duração' },
  { id: 'twisted-spoon', name: 'Colher Torta', slug: 'twisted-spoon', stat: 'amountBonus', perLevel: 1, description: '+{valor} em projéteis de golpes múltiplos' },
  { id: 'focus-band', name: 'Faixa Foco', slug: 'focus-band', stat: 'maxHp', perLevel: .1, description: '+{valor}% de HP máximo' },
  { id: 'float-stone', name: 'Pedra Flutuante', slug: 'float-stone', stat: 'projectileSpeedMult', perLevel: .1, description: '+{valor}% de velocidade de projétil' },
  { id: 'rocky-helmet', name: 'Capacete Robusto', slug: 'rocky-helmet', stat: 'reflect', perLevel: .15, description: 'Reflete {valor}% do dano de contato' },
  { id: 'leftovers', name: 'Restos', slug: 'leftovers', stat: 'healing', perLevel: .05, description: '+{regen} HP/s e +{valor}% de cura' },
  { id: 'amulet-coin', name: 'Amuleto Moeda', slug: 'amulet-coin', stat: 'goldMult', perLevel: .1, description: '+{valor}% de Pokédollars' },
  { id: 'lucky-egg', name: 'Ovo da Sorte', slug: 'lucky-egg', stat: 'xpMult', perLevel: .08, description: '+{valor}% de XP' },
  { id: 'quick-claw', name: 'Garra Rápida', slug: 'quick-claw', stat: 'cooldownMult', perLevel: -.06, description: '−{valor}% de recarga' },
  { id: 'shell-bell', name: 'Sino de Concha', slug: 'shell-bell', stat: 'lifeSteal', perLevel: .02, description: 'Recupera {valor}% do dano causado como HP' },
  { id: 'luck-incense', name: 'Incenso da Sorte', slug: 'luck-incense', stat: 'luck', perLevel: .06, description: '+{valor} pontos de Sorte para raridade e críticos' },
  { id: 'razor-claw', name: 'Garra Afiada', slug: 'razor-claw', stat: 'critChance', perLevel: .05, description: '+{valor} pontos percentuais de chance de crítico' },
  { id: 'razor-fang', name: 'Presa Afiada', slug: 'razor-fang', stat: 'critDamage', perLevel: .15, description: '+{valor} pontos percentuais ao multiplicador de dano crítico' },
  { id: 'sitrus-berry', name: 'Fruta Sitrus', slug: 'sitrus-berry', stat: 'regen', perLevel: .3, description: '+{valor} HP/s de regeneração' },
];
