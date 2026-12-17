import type { PokemonType } from '../types';

export type PassiveStat = 'typeDamage' | 'cooldownMult' | 'regen' | 'pickupRadius' | 'moveSpeed' | 'armor' | 'areaMult' | 'durationMult' | 'amountBonus' | 'maxHp' | 'projectileSpeedMult' | 'reflect' | 'healing' | 'goldMult' | 'xpMult' | 'lifeSteal' | 'luck' | 'critChance' | 'critDamage';
interface PassiveBase { id: string; name: string; slug: string; perLevel: number; maxLevel: number; }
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
    id: slug, slug, name, stat: 'typeDamage', type: type as PokemonType, perLevel: .08, maxLevel: 5,
  })),
  { id: 'magnet', name: 'Ímã', slug: 'magnet', stat: 'pickupRadius', perLevel: .25, maxLevel: 5, description: '+25% de raio de coleta' },
  { id: 'pretty-wing', name: 'Pluma Veloz', slug: 'pretty-wing', stat: 'moveSpeed', perLevel: .06, maxLevel: 5, description: '+6% de velocidade' },
  { id: 'eviolite', name: 'Eviolite', slug: 'eviolite', stat: 'armor', perLevel: 1, maxLevel: 5, description: '+1 de armadura' },
  { id: 'scope-lens', name: 'Lente de Alcance', slug: 'scope-lens', stat: 'areaMult', perLevel: .1, maxLevel: 5, description: '+10% de área' },
  { id: 'grip-claw', name: 'Garra Firme', slug: 'grip-claw', stat: 'durationMult', perLevel: .1, maxLevel: 5, description: '+10% de duração' },
  { id: 'twisted-spoon', name: 'Colher Torta', slug: 'twisted-spoon', stat: 'amountBonus', perLevel: 1, maxLevel: 2, description: '+1 projétil em golpes múltiplos' },
  { id: 'focus-band', name: 'Faixa Foco', slug: 'focus-band', stat: 'maxHp', perLevel: .1, maxLevel: 5, description: '+10% de HP máximo' },
  { id: 'float-stone', name: 'Pedra Flutuante', slug: 'float-stone', stat: 'projectileSpeedMult', perLevel: .1, maxLevel: 5, description: '+10% de velocidade de projétil' },
  { id: 'rocky-helmet', name: 'Capacete Robusto', slug: 'rocky-helmet', stat: 'reflect', perLevel: .15, maxLevel: 5, description: 'Reflete 15% do dano de contato' },
  { id: 'leftovers', name: 'Restos', slug: 'leftovers', stat: 'healing', perLevel: .05, maxLevel: 5, description: '+0,2 HP/s e +5% de cura' },
  { id: 'amulet-coin', name: 'Amuleto Moeda', slug: 'amulet-coin', stat: 'goldMult', perLevel: .1, maxLevel: 5, description: '+10% de Pokédollars' },
  { id: 'lucky-egg', name: 'Ovo da Sorte', slug: 'lucky-egg', stat: 'xpMult', perLevel: .08, maxLevel: 5, description: '+8% de XP' },
  { id: 'quick-claw', name: 'Garra Rápida', slug: 'quick-claw', stat: 'cooldownMult', perLevel: -.06, maxLevel: 5, description: '−6% de recarga' },
  { id: 'shell-bell', name: 'Sino de Concha', slug: 'shell-bell', stat: 'lifeSteal', perLevel: .02, maxLevel: 5, description: 'Recupera 2% do dano causado como HP' },
  { id: 'luck-incense', name: 'Incenso da Sorte', slug: 'luck-incense', stat: 'luck', perLevel: .06, maxLevel: 5, description: '+6 pontos de Sorte para raridade e críticos' },
  { id: 'razor-claw', name: 'Garra Afiada', slug: 'razor-claw', stat: 'critChance', perLevel: .05, maxLevel: 5, description: '+5 pontos percentuais de chance de crítico' },
  { id: 'razor-fang', name: 'Presa Afiada', slug: 'razor-fang', stat: 'critDamage', perLevel: .15, maxLevel: 5, description: '+15 pontos percentuais ao multiplicador de dano crítico' },
  { id: 'sitrus-berry', name: 'Fruta Sitrus', slug: 'sitrus-berry', stat: 'regen', perLevel: .3, maxLevel: 5, description: '+0,3 HP/s de regeneração' },
];
