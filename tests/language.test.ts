import { afterEach, expect, it, vi } from 'vitest';
import { PokeApiService } from '../src/api/PokeApiService';
import { Game } from '../src/core/Game';

afterEach(() => vi.unstubAllGlobals());

it('mantém a escolha de idioma e navega pelos menus da Pokédex e da pausa', () => {
  const documentElement = { lang: 'en' };
  let saved: string | null = null;
  vi.stubGlobal('document', { documentElement });
  vi.stubGlobal('addEventListener', () => undefined);
  vi.stubGlobal('devicePixelRatio', 1);
  vi.stubGlobal('innerWidth', 960);
  vi.stubGlobal('innerHeight', 540);
  vi.stubGlobal('localStorage', {
    getItem: () => saved,
    setItem: (_key: string, value: string) => { saved = value; },
  });
  const canvas = { style: {}, getContext: () => null, addEventListener: () => undefined, setAttribute: vi.fn() };
  class Control extends EventTarget {
    constructor(private readonly id: string) { super(); }
    value = '';
    innerHTML = '';
    style = {};
    focus(): void { /* Focus does not require a browser in this test. */ }
    remove(): void {
      const start = markup.indexOf(`<section id="${this.id}"`);
      if (start === -1) return;
      const end = markup.indexOf('</section>', start) + '</section>'.length;
      ui.innerHTML = markup.slice(0, start) + markup.slice(end);
    }
  }
  const controls = new Map<string, Control>();
  let markup = '';
  const ui = {
    get innerHTML() { return markup; },
    set innerHTML(value: string) {
      markup = value;
      controls.clear();
      for (const [, id] of value.matchAll(/id="([^"]+)"/g)) {
        if (id) controls.set(id, new Control(id));
      }
    },
    insertAdjacentHTML(_position: string, value: string) {
      this.innerHTML += value;
    },
    querySelector: (selector: string) => controls.get(selector.slice(1)) ?? null,
    querySelectorAll: () => [],
  };
  const createGame = () => {
    const api = new PokeApiService();
    vi.spyOn(api, 'uiSprite').mockImplementation(key => key);
    return new Game(canvas as unknown as HTMLCanvasElement, ui as unknown as HTMLElement, api);
  };
  const switchLanguage = (value: string) => {
    const selector = controls.get('language')!;
    selector.value = value;
    selector.dispatchEvent(new Event('change'));
  };

  createGame().showMenu();
  expect(markup).toContain('<strong>Play</strong>');
  controls.get('options')!.dispatchEvent(new Event('click'));
  expect(markup).toContain('Language for menus and gameplay');
  expect(markup.match(/class="pixel-menu-icon"/g)).toHaveLength(4);
  switchLanguage('pt-BR');
  expect(documentElement.lang).toBe('pt-BR');
  expect(markup).toContain('Idioma dos menus e da partida');
  controls.get('back')!.dispatchEvent(new Event('click'));
  expect(markup).toContain('<strong>Jogar</strong>');
  controls.get('play')!.dispatchEvent(new Event('click'));
  expect(markup).toContain('Escolha a região');
  expect(markup).toContain('id="region-johto" class="region-card" disabled');
  controls.get('region-kanto')!.dispatchEvent(new Event('click'));
  expect(markup).toContain('<strong>Escolha seu Pokémon</strong>');
  expect(markup).toContain('data-starter="pikachu"');
  expect(markup).toContain('Bloqueado: sobreviva por 10:00');
  expect(markup).toContain('class="game-logo"');

  createGame().showMenu();
  expect(markup).toContain('<strong>Jogar</strong>');
  controls.get('options')!.dispatchEvent(new Event('click'));
  switchLanguage('en');
  expect(documentElement.lang).toBe('en');
  expect(markup).toContain('Language for menus and gameplay');

  const game = createGame();
  game.save.data.stats.kills = 68;
  game.showMenu();
  controls.get('dex')!.dispatchEvent(new Event('click'));
  expect(markup).toContain('class="dex-records"');
  expect(markup).toContain('<dt>DEFEATS</dt><dd>68</dd>');
  const dexRegion = controls.get('dex-region')!;
  dexRegion.value = 'johto';
  dexRegion.dispatchEvent(new Event('change'));
  expect(markup).toContain('/pokemon/161.png');
  expect(markup).toContain('Undiscovered');

  game.audio.muted = true;
  game.start();
  const build = controls.get('slots')!.innerHTML;
  expect(build.match(/class="empty-slot"/g)).toHaveLength(11);
  expect(build).not.toContain('CURRENT BUILD');
  expect(build).toContain('title="Razor Leaf"');
  expect(build).toContain('src="type-grass"');
  controls.get('pauseButton')!.dispatchEvent(new Event('click'));
  expect(game.state).toBe('PAUSED');
  expect(markup).toContain('<progress value="100" max="100" aria-label="HP">');
  const pauseControls = markup.split('class="pause-controls">')[1]?.split('</div>')[0];
  expect(pauseControls).toContain('id="resume"');
  expect(pauseControls).toContain('id="pause-options-button"');
  expect(pauseControls).toContain('id="abandon"');
  game.player.hp = 83;
  game.player.gold = 9;
  controls.get('pause-options-button')!.dispatchEvent(new Event('click'));
  expect(game.state).toBe('PAUSED');
  expect(markup).toContain('id="pause-options"');
  expect(markup).not.toContain('id="pause"');
  switchLanguage('pt-BR');
  expect(markup).toContain('id="pause-options"');
  controls.get('back')!.dispatchEvent(new Event('click'));
  expect(game.state).toBe('PAUSED');
  expect(markup).toContain('Jogo pausado');
  expect(markup).toContain('83 / 110');
  expect(game.player.gold).toBe(9);
  controls.get('resume')!.dispatchEvent(new Event('click'));
  expect(game.state).toBe('PLAYING');
  expect(markup).toContain('NV. 1');

  for (const kind of ['xp', 'gold', 'rare-candy', 'chest', 'magnet'] as const) {
    game['spawnPickup'](1500, 0, kind, 1);
  }
  const pickups = game['pickups'].items.filter(item => item.active);
  game['collect'](pickups.find(item => item.kind === 'magnet')!);
  expect(pickups.filter(item => item.magnetized).map(item => item.kind)).toEqual(['xp', 'gold']);

  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.1).mockReturnValueOnce(.7)
    .mockReturnValueOnce(.05).mockReturnValueOnce(.99);
  try {
    game.debug(4);
    expect(game.state).toBe('LEVEL_UP');
    const fireChoice = markup.split('data-choice="0"')[1]?.split('</button>')[0];
    expect(fireChoice).toContain('<img src="type-fire" alt="">');
    expect(fireChoice).toContain('<span class="move-type">Fogo</span>');
    expect(fireChoice).toContain('Incomum · +7% de dano base');
    const itemChoice = markup.split('data-choice="1"')[1]?.split('</button>')[0];
    expect(itemChoice).toContain('<img src="item-charcoal" alt="">');
    expect(itemChoice).toContain('data-tier="legendary" class="card"');
    expect(itemChoice).toContain('Lendário · +25% de potência');
  } finally {
    random.mockRestore();
  }

  game.start();
  game['addPassive']('luck-incense');
  expect(game.player.stats.luck).toBeCloseTo(.11);
  game.player.level = 15;
  game.debug(4);
  expect(game.state).toBe('PLAYING');
  expect(game['evolution']).toBeDefined();
  expect(game['banner']).toBe(0);
  for (let i = 0; i < 70; i++) game['updatePlaying'](1 / 60);
  expect(game.player.pokemonId).toBe(2);
  expect(game.state).toBe('PLAYING');
  for (let i = 0; i < 50 && game.state === 'PLAYING'; i++) game['updatePlaying'](1 / 60);
  expect(game.state).toBe('LEVEL_UP');
});
