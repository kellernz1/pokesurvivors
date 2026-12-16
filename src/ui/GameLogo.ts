import { STRINGS } from '../data/strings';

export function gameLogoMarkup(): string {
  return `<h1 class="game-logo" aria-label="${STRINGS.title}">
    <span class="game-logo__name" aria-hidden="true"><span>P</span><span>o</span><span>k</span><span>é</span></span>
    <span class="game-logo__subtitle" aria-hidden="true">Survivors</span>
  </h1>`;
}
