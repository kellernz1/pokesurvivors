import { describe, expect, it } from 'vitest'; import { SpatialGrid } from '../src/core/SpatialGrid';
interface Dot { x:number;y:number;radius:number;active:boolean;id:number }
describe('SpatialGrid',()=>{ it('insere, consulta bordas e limpa',()=>{ const grid=new SpatialGrid<Dot>(64); const a={x:63,y:0,radius:4,active:true,id:1}; const b={x:130,y:0,radius:4,active:true,id:2}; grid.insert(a);grid.insert(b); const out:Dot[]=[]; expect(grid.queryAabb(60,-10,70,10,out).map(e=>e.id)).toEqual([1]); grid.clear(); expect(grid.queryAabb(-100,-100,200,200,out)).toHaveLength(0); }); });

it('limita a separação da horda sem limitar consultas de colisão', () => {
  const grid = new SpatialGrid<Dot>();
  const output: Dot[] = [];
  const horde = Array.from({ length: 350 }, (_, id) => ({ id, x: 0, y: 0, radius: 10, active: true }));
  for (const enemy of horde) grid.insert(enemy);
  expect(grid.queryAabb(-20, -20, 20, 20, output, 16)).toHaveLength(16);
  expect(grid.queryAabb(-20, -20, 20, 20, output)).toHaveLength(350);

  grid.clear();
  horde[0]!.x = -150;
  grid.insert(horde[0]!);
  expect(grid.queryAabb(-20, -20, 20, 20, output)).toHaveLength(0);
  expect(grid.queryAabb(-160, -20, -140, 20, output)).toEqual([horde[0]]);
});
