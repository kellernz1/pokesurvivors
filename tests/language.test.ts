import { afterEach, expect, it, vi } from 'vitest';
import { PokeApiService } from '../src/api/PokeApiService';
import { Game } from '../src/core/Game';
import { MAX_PASSIVE_LEVEL, PASSIVES } from '../src/data/passives';
import { MAX_MOVE_LEVEL, WEAPONS } from '../src/data/weapons';
import { BASE_ITEM_SLOTS, BASE_WEAPON_SLOTS } from '../src/types';
import { dailyMissions } from '../src/data/dailyMissions';
import { STARTERS } from '../src/data/starters';
import { rollTier } from '../src/data/rarities';
import type { WorldObject } from '../src/systems/WorldObjects';

afterEach(() => vi.unstubAllGlobals());

it('mantém a escolha de idioma e navega pelos menus da Pokédex e da pausa', () => {
  const documentElement = { lang: 'en' };
  let saved: string | null = null;
  vi.stubGlobal('document', { documentElement });
  vi.stubGlobal('addEventListener', () => undefined);
  vi.stubGlobal('devicePixelRatio', 2);
  vi.stubGlobal('innerWidth', 960);
  vi.stubGlobal('innerHeight', 540);
  vi.stubGlobal('localStorage', {
    getItem: () => saved,
    setItem: (_key: string, value: string) => { saved = value; },
  });
  const canvas = { width: 0, height: 0, style: { width: '', height: '' }, getContext: () => null, addEventListener: () => undefined, setAttribute: vi.fn() };
  class Control extends EventTarget {
    constructor(private readonly id: string) { super(); }
    value = '';
    checked = false;
    textContent = '';
    dataset: { buy?: string } = {};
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
  const shopControls = new Map<string, Control>();
  const rewardControls: Control[] = [];
  let markup = '';
  const ui = {
    get innerHTML() { return markup; },
    set innerHTML(value: string) {
      markup = value;
      controls.clear();
      shopControls.clear();
      rewardControls.length = 0;
      for (const [, id] of value.matchAll(/id="([^"]+)"/g)) {
        if (id) controls.set(id, new Control(id));
      }
      for (const [, id] of value.matchAll(/<button data-buy="([^"]+)"/g)) {
        if (!id) continue;
        const control = new Control(id);
        control.dataset.buy = id;
        shopControls.set(id, control);
      }
      for (const [, index] of value.matchAll(/<button data-choice="([^"]+)"/g)) {
        if (index !== undefined) rewardControls.push(new Control(index));
      }
    },
    insertAdjacentHTML(_position: string, value: string) {
      this.innerHTML += value;
    },
    querySelector: (selector: string) => controls.get(selector.slice(1)) ?? null,
    querySelectorAll: (selector: string) => {
      if (selector === '[data-buy]') return [...shopControls.values()];
      return selector === '[data-choice]' ? rewardControls : [];
    },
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
  expect(markup).toContain('id="video-settings-title">Video</h3>');
  expect([canvas.width, canvas.height]).toEqual([1920, 1080]);
  const initialResolution = controls.get('render-resolution')!;
  initialResolution.value = 'low';
  initialResolution.dispatchEvent(new Event('change'));
  expect([canvas.width, canvas.height]).toEqual([720, 405]);
  expect([canvas.style.width, canvas.style.height]).toEqual(['960px', '540px']);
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
  expect(game.save.data.options.renderResolution).toBe('low');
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
  expect(build.match(/class="empty-slot"/g)).toHaveLength(6);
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
  const pauseResolution = controls.get('render-resolution')!;
  pauseResolution.value = 'standard';
  pauseResolution.dispatchEvent(new Event('change'));
  expect([canvas.width, canvas.height]).toEqual([960, 540]);
  const shadows = controls.get('effect-shadows')!;
  shadows.checked = false;
  shadows.dispatchEvent(new Event('change'));
  expect(game.save.data.options.effectShadows).toBe(false);
  expect(createGame().save.data.options.effectShadows).toBe(false);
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
  expect(game['worldRewardIcon']).toMatchObject({ kind: 'magnet', x: 1500, y: 0 });
  expect(game['banner']).toBe(0);

  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.1).mockReturnValueOnce(.7)
    .mockReturnValueOnce(.05).mockReturnValueOnce(.99);
  try {
    game.debug(4);
    expect(game.state).toBe('LEVEL_UP');
    const fireChoice = markup.split('data-choice="0"')[1]?.split('</button>')[0];
    expect(fireChoice).toContain('<img src="type-fire" alt="">');
    expect(fireChoice).toContain('<span class="move-type">Fogo</span>');
    expect(fireChoice).toContain('class="upgrade-tier">Incomum</b>');
    expect(fireChoice).toContain('10,7 de dano base');
    const itemChoice = markup.split('data-choice="1"')[1]?.split('</button>')[0];
    expect(itemChoice).toContain('<img src="item-charcoal" alt="">');
    expect(itemChoice).toContain('data-tier="legendary" class="card"');
    expect(itemChoice).toContain('class="upgrade-tier">Lendário</b>');
    expect(itemChoice).toContain('+10% de dano do tipo');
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

  game['weapons'].slots.length = 0;
  for (const move of WEAPONS.slice(0, BASE_WEAPON_SLOTS)) game['weapons'].add(move.id);
  for (const slot of game['weapons'].slots) slot.level = MAX_MOVE_LEVEL;
  game['passives'] = [PASSIVES.find(item => item.id === 'magnet')!, ...PASSIVES.slice(0, BASE_ITEM_SLOTS - 1)]
    .map(item => ({ id: item.id, level: MAX_PASSIVE_LEVEL }));
  const choices = game['makeChoices']();
  expect(choices.map(choice => choice.id)).toEqual(['berry', 'magnet']);
  const magnetChoice = choices[1]!;
  expect(game['choiceMarkup'](magnetChoice, 1)).toContain('src="item-magnet"');
  expect(game['choiceMarkup'](magnetChoice, 1)).toContain('>USAR<');
  game['spawnPickup'](1600, 0, 'xp', 5);
  game['selectChoice'](magnetChoice, false);
  expect(game['pickups'].items.find(item => item.active && item.kind === 'xp')?.magnetized).toBe(true);
  expect(game['worldRewardIcon']?.kind).toBe('magnet');
  expect(game['banner']).toBe(0);
  expect(game.state).toBe('PLAYING');

  game.save.data.coins = 10000;
  game['showMart']();
  for (const [id, cap] of [['reward-slot', 1], ['move-slot', 3], ['item-slot', 3]] as const) {
    for (let i = 0; i <= cap; i++) shopControls.get(id)!.dispatchEvent(new Event('click'));
    expect(game.save.data.upgrades[id]).toBe(cap);
  }
  expect(game.save.data.coins).toBe(5530);
  expect(createGame().save.data.upgrades).toMatchObject({ 'reward-slot': 1, 'move-slot': 3, 'item-slot': 3 });
  game.start();
  expect(controls.get('slots')!.innerHTML.match(/class="empty-slot"/g)).toHaveLength(12);
  game.debug(4);
  expect(markup.match(/data-choice="/g)).toHaveLength(4);
  game.start();
  game['openChest']();
  expect(markup.match(/data-choice="/g)).toHaveLength(3);
  expect(markup).not.toContain('reroll-choice');

  game.start();
  expect(game['rerolls']).toBe(1);
  expect(game['banishes']).toBe(1);
  game.debug(4);
  const pending = game['pendingLevels'];
  controls.get('reroll-choice')!.dispatchEvent(new Event('click'));
  expect(game['rerolls']).toBe(0);
  expect(game['pendingLevels']).toBe(pending);
  controls.get('banish-choice')!.dispatchEvent(new Event('click'));
  rewardControls[0]!.dispatchEvent(new Event('click'));
  expect(game['banishes']).toBe(0);
  expect(game['bannedUpgrades'].size).toBe(1);
  expect(game['availableUpgrades']().some(choice => game['bannedUpgrades'].has(choice.id))).toBe(false);
  expect(game['pendingLevels']).toBe(pending);
  rewardControls[0]!.dispatchEvent(new Event('click'));
  expect(game.state).toBe('PLAYING');

  Object.assign(game.save.data.upgrades, { reroll: 2, banish: 3 });
  const captureRoll = vi.spyOn(Math, 'random').mockReturnValueOnce(.01).mockReturnValueOnce(0).mockReturnValueOnce(0);
  try {
    game.start();
  } finally {
    captureRoll.mockRestore();
  }
  expect(game['rerolls']).toBe(3);
  expect(game['banishes']).toBe(4);
  expect(game['bannedUpgrades'].size).toBe(0);
  game['time'] = 359;
  game['spawnCaptureEncounter']();
  expect(game['waves'].enemies.items.some(enemy => enemy.active && enemy.captureTarget)).toBe(false);
  game['time'] = 360;
  game['spawnCaptureEncounter']();
  const target = game['waves'].enemies.items.find(enemy => enemy.active && enemy.captureTarget)!;
  expect(target.definitionId).toBe(16);
  expect(game['noticeSprite']).toBe('pokemon-16');
  expect(game['noticeLabel']).toBe('Alvo de captura');
  expect(game.save.data.unlockedStarters).not.toContain('pidgey');
  game['killEnemy'](target);
  const ball = game['capturePickups'].items.find(item => item.active)!;
  game.player.x = ball.x;
  game.player.y = ball.y;
  game['updatePickups'](1 / 60, game['capturePickups'].items);
  expect(createGame().save.data.unlockedStarters).toContain('pidgey');
  game['time'] = 601;
  game['spawnCaptureEncounter']();
  expect(game['waves'].enemies.items.some(enemy => enemy.active && enemy.captureTarget)).toBe(false);
  game['showPokedex']();
  expect(markup).toContain('class="dex-capture-status">Capturado');
  game['showStarterSelection']('Kanto');
  expect(markup.match(/data-starter="pidgey"[^>]+/u)?.[0]).not.toContain('disabled');

  game.showMenu();
  const mission = dailyMissions(game.save.dailyProgress().day)[0];
  game.save.recordDaily(mission.id, mission.target);
  const beforeClaim = game.save.data.coins;
  controls.get('daily')!.dispatchEvent(new Event('click'));
  controls.get(`daily-${mission.id}-claim`)!.dispatchEvent(new Event('click'));
  controls.get(`daily-${mission.id}-claim`)!.dispatchEvent(new Event('click'));
  expect(game.save.data.coins).toBe(beforeClaim + mission.reward);
  expect(markup).toContain('Resgatado');

  game['selectedStarter'] = STARTERS.find(starter => starter.id === 'pikachu')!;
  game.start();
  const shockTarget = game['waves'].spawn(19, 0, 0, 0)!;
  shockTarget.x = 150;
  shockTarget.y = 0;
  const beforeShock = shockTarget.hp;
  game['weapons'].update(game.player, game['waves'].enemies.items, 1 / 60);
  game['combat'](1 / 60);
  expect(shockTarget.hp).toBeLessThan(beforeShock);

  game.start();
  const startingObjects: WorldObject[] = [];
  game['worldObjects'].visitVisible(0, 0, 511, 511, object => startingObjects.push(object));
  const crate = startingObjects.find(object => object.kind === 'crate')!;
  const tree = startingObjects.find(object => object.kind === 'oran-tree')!;
  game.player.x = crate.x - 40;
  game.player.y = crate.y;
  game['updatePlaying'](0);
  expect(controls.get('world-interact')!.textContent).toBe('Quebrar caixa');
  const crateRoll = vi.spyOn(Math, 'random').mockReturnValue(.3);
  try {
    controls.get('world-interact')!.dispatchEvent(new Event('click'));
    game['updatePlaying'](0);
    game.input.consume();
  } finally {
    crateRoll.mockRestore();
  }
  expect(game['pickups'].items.filter(item => item.active && item.kind === 'gold')).toHaveLength(1);
  expect(game['worldRewardIcon']).toMatchObject({ kind: 'gold', value: 3 });
  expect(game['banner']).toBe(0);
  expect(controls.get('world-interact')!.textContent).toBe('');

  game.player.x = tree.x;
  game.player.y = tree.y;
  game['updatePlaying'](0);
  expect(controls.get('world-interact')!.textContent).toBe('Colher Oran Berry');
  controls.get('world-interact')!.dispatchEvent(new Event('click'));
  game['updatePlaying'](0);
  game.input.consume();
  expect(controls.get('world-interact')!.textContent).toBe('Colher Oran Berry');
  expect(game.player.hp).toBe(game.player.stats.maxHp);
  expect(game['worldRewardIcon']?.kind).toBe('gold');
  expect(game['banner']).toBe(0);
  game.player.hp = 40;
  controls.get('world-interact')!.dispatchEvent(new Event('click'));
  game['updatePlaying'](0);
  game.input.consume();
  expect(game.player.hp).toBe(70);
  expect(game['worldRewardIcon']?.kind).toBe('berry');
  expect(game['banner']).toBe(0);
  expect(controls.get('world-interact')!.textContent).toBe('');

  game.start();
  game['weapons'].slots.length = 0;
  game['weapons'].add('bulldoze');
  const tier = rollTier(.7);
  const bulldoze = game['availableUpgrades']().find(choice => choice.id === 'bulldoze')!;
  expect(game['choiceMarkup']({ ...bulldoze, tier }, 0)).toContain('+27% de dano base · +5% de área base');
  const luckyEgg = game['availableUpgrades']().find(choice => choice.id === 'lucky-egg')!;
  expect(game['choiceMarkup']({ ...luckyEgg, tier }, 0)).toContain('+8,56% de XP');
  expect(game['availableUpgrades']().some(choice => choice.id === 'razor-claw')).toBe(true);
  const fangChoice = game['availableUpgrades']().find(choice => choice.id === 'razor-fang')!;
  expect(fangChoice.name).toBe('Presa Afiada');
  expect(game['choiceMarkup'](fangChoice, 0)).toContain('src="item-razor-fang"');
  const luckBeforeClaw = game.player.stats.luck;
  game['addPassive']('razor-claw', .07);
  game['addPassive']('razor-fang', .07);
  expect(game.player.stats.luck).toBe(luckBeforeClaw);
  expect(game.player.stats.critChanceBonus).toBeCloseTo(.0535);
  expect(game.player.stats.critDamageBonus).toBeCloseTo(.1605);
  const edgeEnemy = game['waves'].spawn(19, 0, 0, 0)!;
  edgeEnemy.x = 71;
  edgeEnemy.y = 0;
  const edgeHp = edgeEnemy.hp;
  game['weapons'].update(game.player, game['waves'].enemies.items, 1 / 60);
  const critRoll = vi.spyOn(Math, 'random').mockReturnValue(luckBeforeClaw + .03);
  try {
    game['combat'](1 / 60);
  } finally {
    critRoll.mockRestore();
  }
  expect(edgeHp - edgeEnemy.hp).toBeCloseTo(16.605);

  game.start();
  startingObjects.length = 0;
  game['worldObjects'].visitVisible(0, 0, 511, 511, object => startingObjects.push(object));
  const magnetCrate = startingObjects.find(object => object.kind === 'crate')!;
  game.player.x = magnetCrate.x - 40;
  game.player.y = magnetCrate.y;
  game['spawnPickup'](magnetCrate.x + 250, magnetCrate.y, 'xp', 1);
  const magnetRoll = vi.spyOn(Math, 'random').mockReturnValue(.01);
  try {
    game.input.interactPressed = true;
    game['updatePlaying'](0);
    game.input.consume();
  } finally {
    magnetRoll.mockRestore();
  }
  expect(game['worldRewardIcon']?.kind).toBe('magnet');
  game.player.x = magnetCrate.x;
  game['updatePlaying'](0);
  expect(game['pickups'].items.find(item => item.active && item.kind === 'xp')?.magnetized).toBe(true);
  expect(game['banner']).toBe(0);

  for (const level of [1, 2]) {
    game.start();
    game['weapons'].slots.length = 0;
    for (let i = 0; i < level; i++) game['weapons'].add('psybeam');
    const enemies = [220, 140, 80].map(x => {
      const enemy = game['waves'].spawn(19, 0, 0, 0)!;
      enemy.x = x;
      enemy.y = 0;
      return enemy;
    }).reverse();
    const before = enemies.map(enemy => enemy.hp);
    game['weapons'].update(game.player, game['waves'].enemies.items, 1 / 60);
    const beam = game['weapons'].projectiles.items.find(shot => shot.active)!;
    game['combat'](1 / 60);
    expect(enemies.map((enemy, i) => enemy.hp < before[i]!)).toEqual([true, level === 2, false]);
    expect(beam.x + beam.beamEnd).toBe(enemies[level - 1]!.x);
    expect(beam.active).toBe(true);
  }

  game.start();
  game['captureEncounter'] = undefined;
  game['time'] = 297;
  game['updatePlaying'](0);
  expect(game['noticeLabel']).toBe('Próximo chefe');
  expect(game['noticeSprite']).toBe('pokemon-95');
  game['time'] = 300;
  game['updatePlaying'](0);
  expect(game['noticeLabel']).toBe('Chefe');

  game.start();
  for (let i = 0; i < 9; i++) game['addPassive']('twisted-spoon');
  const spoon = game['availableUpgrades']().find(choice => choice.id === 'twisted-spoon')!;
  expect(game['choiceMarkup'](spoon, 0)).toContain('9 → 10');
  game['openLevelUp']();
  game['selectChoice'](spoon, false);
  expect(game['passives']).toContainEqual({ id: 'twisted-spoon', level: 10 });
  expect(game['availableUpgrades']().some(choice => choice.id === 'twisted-spoon')).toBe(false);
  game['addPassive']('twisted-spoon');
  expect(game.player.stats.amountBonus).toBe(10);
  game['updateBuildHud']();
  expect(controls.get('slots')!.innerHTML).toContain('alt="Colher Torta"><b>10</b>');

  const projectileTarget = game['waves'].spawn(19, 0, 0, 0)!;
  projectileTarget.x = 100;
  projectileTarget.y = 0;
  game['weapons'].slots.length = 0;
  game['weapons'].add('embers');
  game['weapons'].update(game.player, game['waves'].enemies.items, 1 / 60);
  expect(game['weapons'].projectiles.activeCount).toBe(11);

  for (let i = 0; i < 10; i++) game['addPassive']('quick-claw', .25);
  expect(game.player.stats.cooldownMult).toBeCloseTo(.25);
});
