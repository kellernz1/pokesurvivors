import './style.css'; import { Game } from './core/Game'; import { STRINGS } from './data/strings'; import { PokeApiService,type SpriteRequest } from './api/PokeApiService'; import { STARTERS } from './data/starters'; import { ENEMIES } from './data/enemies'; import { PASSIVES } from './data/passives'; import { validateGameData } from './data/validate'; import { WEAPONS } from './data/weapons';
import { gameLogoMarkup } from './ui/GameLogo';
import './menus.css';

async function boot():Promise<void>{

const canvas=document.querySelector<HTMLCanvasElement>('#game');const ui=document.querySelector<HTMLElement>('#ui');if(!canvas||!ui)throw new Error('Elementos principais não encontrados');const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D indisponível');
const api=new PokeApiService();const game=new Game(canvas,ui,api);ui.innerHTML=`<main class="panel">${gameLogoMarkup()}<p id="loadingText">${game.t(STRINGS.loading)} 0/0</p><div class="loading-bar"><div id="loadingFill" style="width:0"></div></div></main>`;
const byKey=new Map<string,SpriteRequest>();for(const starter of STARTERS)for(const stage of starter.line){const request=PokeApiService.pokemonRequest(stage.id,stage.name);byKey.set(request.key,request);}for(const enemy of ENEMIES){let request=PokeApiService.pokemonRequest(enemy.id,enemy.name);byKey.set(request.key,request);if(!enemy.boss){request=PokeApiService.pokemonRequest(enemy.id,enemy.name,true);byKey.set(request.key,request);}}for(const item of PASSIVES){const request=PokeApiService.itemRequest(item.slug,item.name);byKey.set(request.key,request);}for(const [slug,name] of [['rare-candy','Rare Candy'],['oran-berry','Berry'],['poke-ball','Poké Ball'],['nugget','Pokédollar'],['magnet','Ímã']] as const){const request=PokeApiService.itemRequest(slug,name);byKey.set(request.key,request);}for (const weapon of WEAPONS) {
  const typeIcon = PokeApiService.typeRequest(weapon.type);
  byKey.set(typeIcon.key, typeIcon);
}
byKey.set('item-exp-candy', {
  ...PokeApiService.itemRequest('exp-candy', 'Exp. Candy'),
  url: 'https://raw.githubusercontent.com/msikma/pokesprite/master/items/exp-candy/xs.png',
});
for (const [slug, label] of [['big-nugget', STRINGS.coins], ['coin-case', STRINGS.mart], ['poke-radar', STRINGS.pokedex], ['dowsing-machine', STRINGS.options], ['muscle-band', 'Muscle Band'], ['star-piece', 'Star Piece'], ['revive', 'Revive'], ['great-ball', 'Great Ball']] as const) {
  const request = PokeApiService.itemRequest(slug, label);
  byKey.set(request.key, request);
}
const requests = [...byKey.values()];
await api.preload(requests,(done,total)=>{const text=document.querySelector('#loadingText');if(text)text.textContent=`${game.t(STRINGS.loading)} ${done}/${total}`;const fill=document.querySelector<HTMLElement>('#loadingFill');if(fill)fill.style.width=`${done/total*100}%`;});if(api.failedCount>0){const notice=document.createElement('div');notice.className='toast';notice.textContent=game.t(STRINGS.offline);document.body.append(notice);setTimeout(()=>notice.remove(),6000);}if(import.meta.env.DEV){const errors=validateGameData();if(errors.length)throw new Error(errors.join('\n'));}game.showMenu();const autoplay=new URLSearchParams(location.search).get('autoplay');if(import.meta.env.DEV&&autoplay){game.start();if(autoplay==='boss')game.debug(5);if(autoplay==='level')game.debug(4);}
let last = performance.now();
let accumulator = 0;
const step = 1 / 60;
const maxUpdates = 5;
let paintedState: Game['state'] | undefined;
let paintedWidth = 0;
let paintedHeight = 0;

function frame(now: number): void {
  accumulator = Math.min(accumulator + (now - last) / 1000, maxUpdates * step);
  last = now;
  const updates = Math.min(maxUpdates, Math.floor(accumulator / step));
  accumulator -= updates * step;
  for (let i = 0; i < updates; i++) game.update(step);

  const state = game.state;
  const frozen = state === 'PAUSED' || state === 'LEVEL_UP' || state === 'CHEST';
  const resized = canvas!.width !== paintedWidth || canvas!.height !== paintedHeight;
  if (state !== paintedState || resized || (!frozen && updates > 0)) {
    game.render(ctx!);
    game.recordFrame(now, paintedState !== state);
    paintedState = state;
    paintedWidth = canvas!.width;
    paintedHeight = canvas!.height;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener('blur',()=>game.pauseFromBlur());document.addEventListener('visibilitychange',()=>{if(document.hidden)game.pauseFromBlur();});addEventListener('keydown',event=>{if(event.code.startsWith('F')){const action=Number(event.code.slice(1));if(action>=1&&action<=6){event.preventDefault();game.debug(action);}}});if(import.meta.env.DEV||new URLSearchParams(location.search).has('debug'))window.__game=game;
}
void boot();
