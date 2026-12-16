export interface CardView {name:string;description:string;accent:string}
export function renderCards(cards:readonly CardView[]):string{return cards.map((card,index)=>`<button class="card" data-choice="${index}" style="border-color:${card.accent}"><strong>${index+1}. ${card.name}</strong><small>${card.description}</small></button>`).join('');}
