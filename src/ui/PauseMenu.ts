import { STRINGS } from '../data/strings';
export function pauseMarkup():string{return `<section class="panel modal"><h2>${STRINGS.paused}</h2><div class="actions"><button data-action="resume">${STRINGS.resume}</button><button data-action="abandon">${STRINGS.abandon}</button></div></section>`;}
