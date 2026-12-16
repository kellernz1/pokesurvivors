import type { PokemonType, SpriteAsset } from '../types';

export interface SpriteRequest { key: string; url: string; label: string; color: string }
const TYPE_IDS: Record<PokemonType, number> = {
  normal: 1, fighting: 2, flying: 3, poison: 4, ground: 5, rock: 6,
  bug: 7, ghost: 8, steel: 9, fire: 10, water: 11, grass: 12,
  electric: 13, psychic: 14, ice: 15, dragon: 16, dark: 17, fairy: 18,
};
export class PokeApiService {
  readonly sprites = new Map<string, SpriteAsset>(); failedCount = 0;
  private readonly uiSprites = new Map<string, string>();
  uiSprite(key: string): string {
    const cached = this.uiSprites.get(key);
    if (cached) return cached;
    const asset = this.get(key);
    if (!asset) return '';
    const canvas = document.createElement('canvas');
    const { x, y, width, height } = asset.crop;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return '';
    context.drawImage(asset.source, x, y, width, height, 0, 0, width, height);
    const url = canvas.toDataURL();
    this.uiSprites.set(key, url);
    return url;
  }
  async preload(requests: readonly SpriteRequest[], progress: (done: number, total: number) => void): Promise<void> {
    let cursor = 0; let done = 0; const worker = async (): Promise<void> => { while (cursor < requests.length) { const request = requests[cursor++]; if (!request) return; const asset = await this.loadWithRetry(request); this.sprites.set(request.key, asset); done++; progress(done, requests.length); } };
    await Promise.all(Array.from({ length: Math.min(6, requests.length) }, worker));
  }
  get(key: string): SpriteAsset | undefined { return this.sprites.get(key); }
  static pokemonRequest(id: number, name: string, shiny = false): SpriteRequest { return { key: `${shiny?'shiny-':''}pokemon-${id}`, url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${shiny?'shiny/':''}${id}.png`, label:name, color:shiny?'#f59e0b':'#4f8fcf' }; }
  static itemRequest(slug: string, name: string): SpriteRequest { return { key:`item-${slug}`,url:`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`,label:name,color:'#d97706' }; }
  static typeRequest(type: PokemonType): SpriteRequest {
    return {
      key: `type-${type}`,
      url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/types/generation-vii/lets-go-pikachu-lets-go-eevee/small/${TYPE_IDS[type]}.png`,
      label: type,
      color: '#305770',
    };
  }
  private async loadWithRetry(request: SpriteRequest): Promise<SpriteAsset> { if(typeof navigator!=='undefined'&&!navigator.onLine){this.failedCount++;return this.fallback(request.label,request.color);}for (let attempt=0;attempt<3;attempt++) { try { return await this.loadImage(request.url); } catch { if (attempt<2) await new Promise(resolve=>setTimeout(resolve,250*Math.pow(2,attempt))); } } this.failedCount++; return this.fallback(request.label,request.color); }
  private loadImage(url: string): Promise<SpriteAsset> { return new Promise((resolve,reject)=>{ const image=new Image(); image.crossOrigin='anonymous'; const timeout=setTimeout(()=>{image.src='';reject(new Error('Tempo esgotado'));},8000); image.onload=async()=>{clearTimeout(timeout);try{await image.decode(); const crop=this.crop(image); const source:CanvasImageSource=typeof createImageBitmap==='function'?await createImageBitmap(image):image;resolve({source,crop,footOffset:image.height-(crop.y+crop.height),procedural:false});}catch(error){reject(error);}}; image.onerror=()=>{clearTimeout(timeout);reject(new Error('Falha ao carregar'));};image.src=url; }); }
  private crop(image: HTMLImageElement): DOMRect { const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return new DOMRect(0,0,image.naturalWidth,image.naturalHeight);ctx.drawImage(image,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;let minX=canvas.width,minY=canvas.height,maxX=0,maxY=0;for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if((data[(y*canvas.width+x)*4+3]??0)>8){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}return maxX<minX?new DOMRect(0,0,canvas.width,canvas.height):new DOMRect(minX,minY,maxX-minX+1,maxY-minY+1); }
  private fallback(label: string,color: string): SpriteAsset { const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d');if(ctx){ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.ellipse(32,55,20,6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=color;ctx.strokeStyle='#172033';ctx.lineWidth=4;ctx.beginPath();ctx.arc(32,30,23,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 24px ui-monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label.slice(0,1).toUpperCase(),32,31);}return{source:canvas,crop:new DOMRect(5,5,54,54),footOffset:5,procedural:true}; }
}
