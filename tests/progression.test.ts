import { describe,expect,it } from 'vitest'; import { calculateDamage,contactDamage,scaledEnemyDamage,scaledEnemyHp } from '../src/systems/CombatSystem'; import { validChoices,xpToNext } from '../src/systems/Progression';
import { Player } from '../src/entities/Player';
it('aplica o bônus de dano crítico apenas aos acertos críticos', () => {
  expect(calculateDamage(20, 0, 'normal', ['normal'], true, .15)).toBeCloseTo(33);
  expect(calculateDamage(20, 0, 'normal', ['normal'], false, .15)).toBe(20);
});
it('mantém a vida exibida dentro do máximo mesmo com HP fracionário', () => {
  const player = new Player(4, 99.2);
  expect([player.displayedHp, player.displayedMaxHp]).toEqual([99, 99]);
  player.hp = 98.5;
  player.heal(10);
  expect(player.hp).toBe(player.stats.maxHp);
  expect(player.displayedHp).toBe(99);
});
describe('progressão',()=>{it('XP é monotônico',()=>{for(let n=1;n<60;n++)expect(xpToNext(n+1)).toBeGreaterThan(xpToNext(n));});it('fórmulas escalam corretamente',()=>{expect(calculateDamage(10,.2,'fire',['grass'],true)).toBeCloseTo(27);expect(contactDamage(3,8)).toBe(1);expect(scaledEnemyHp(100,10)).toBe(200);expect(scaledEnemyDamage(100,10)).toBe(140);});it('respeita slots e níveis',()=>{expect(validChoices(['a','b'],[{id:'a',level:2,maxLevel:2}],1)).toEqual([]);expect(validChoices(['a','b'],[{id:'a',level:1,maxLevel:2}],1)).toEqual(['a']);});it('orienta o sprite para a direção do movimento',()=>{const player=new Player();player.update(-1,0,.1);expect(player.facing).toBe(1);player.update(1,0,.1);expect(player.facing).toBe(-1);});});
