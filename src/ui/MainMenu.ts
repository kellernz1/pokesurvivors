import { STRINGS } from '../data/strings';
export function menuFooter():string{return `<p class="fan-notice">${STRINGS.fanNotice}</p>`;}
export function formatCoins(coins:number):string{return `◉ ${Math.max(0,Math.floor(coins))} Pokédollars`;}
