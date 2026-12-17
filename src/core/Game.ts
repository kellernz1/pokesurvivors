import { Camera } from './Camera'; import { Input } from './Input'; import { AudioSynthesizer } from './AudioSynthesizer'; import { normalizeRenderResolution, SaveManager } from './SaveManager'; import { SpatialGrid } from './SpatialGrid'; import { Pool } from './Pool';
import { LANGUAGES, normalizeLanguage, translate } from '../data/language';
import { Player } from '../entities/Player'; import { Pickup,type PickupKind } from '../entities/Pickup'; import { WorldRenderer } from '../graphics/WorldRenderer'; import { SpriteRenderer } from '../graphics/SpriteRenderer'; import { SkillRenderer } from '../graphics/SkillRenderer'; import { STRINGS } from '../data/strings';
import { CAPTURE_STARTERS,STARTERS,evolutionStageForLevel,rollCaptureEncounter,type CaptureEncounter,type StarterDefinition } from '../data/starters'; import { MAX_MOVE_LEVEL, MOVE_DAMAGE_PER_LEVEL, WEAPONS, type WeaponDefinition } from '../data/weapons'; import { LEFTOVERS_REGEN_PER_LEVEL, MAX_PASSIVE_LEVEL, PASSIVES, passiveUpgradeValue, type PassiveDefinition } from '../data/passives'; import { BASE_REWARD_CHOICES, getRunCapacity, SHOP_UPGRADES, shopCost, shopLevel } from '../data/shop'; import { enemyById,ENEMIES } from '../data/enemies';
import { dailyMissions } from '../data/dailyMissions';
import { WeaponSystem } from '../systems/WeaponSystem'; import { WaveDirector } from '../systems/WaveDirector'; import { ParticleSystem } from '../systems/ParticleSystem'; import { calculateDamage,contactDamage } from '../systems/CombatSystem'; import { gainExperience, RARE_CANDY_DROP_CHANCE, xpToNext } from '../systems/Progression'; import { PokeApiService } from '../api/PokeApiService'; import type { Enemy } from '../entities/Enemy'; import { type GameState } from '../types';
import { gameLogoMarkup } from '../ui/GameLogo';
import { menuIcon } from '../ui/MenuIcons';
import { focusGamepadMenu, stepGamepadSelect } from '../ui/GamepadNavigation';
import type { GamepadAction } from './GamepadInput';
import { version } from '../../package.json';
import { REGIONS } from '../data/regions';
import { rollTier, type UpgradeTier } from '../data/rarities';
import { EnemyProjectileSystem } from '../systems/EnemyProjectileSystem';
import { BossAttackSystem } from '../systems/BossAttackSystem';
import { drawBossAttack } from '../graphics/BossAttackRenderer';
import { drawEvolutionEnergy, EVOLUTION_REVEAL, EVOLUTION_SECONDS } from '../graphics/EvolutionRenderer';
import { WorldObjects, rollCrateLoot, ORAN_TREE_HEAL, type CrateLoot, type WorldObject } from '../systems/WorldObjects';
import { drawWorldObject } from '../graphics/WorldObjectRenderer';

interface PassiveSlot {id:string;level:number}
interface Choice {id:string;name:string;description?:string;kind:'weapon'|'passive'|'evolve'|'consumable';tier?:UpgradeTier}
type WorldRewardIcon = { x: number; y: number; remaining: number } & (CrateLoot | { kind: 'berry' });
const GOLD_DROP_CHANCE = .09;
const MAGNET_DROP_CHANCE = .004;
const WORLD_REWARD_ICON_SECONDS = .85;
const PICKUP_SPRITES: Record<PickupKind, string> = {
  xp: 'exp-candy', 'rare-candy': 'rare-candy', berry: 'oran-berry', gold: 'big-nugget',
  chest: 'poke-ball', magnet: 'magnet', capture: 'great-ball',
};
const HURT_SECONDS = .28;
const MAX_ENEMY_RADIUS = Math.max(...ENEMIES.map(enemy => enemy.radius));
const STARTER_ROLES:Record<string,{role:string;accent:string;sprite:string}>={bulbasaur:{role:'Guardião da Floresta',accent:'#64d96b',sprite:'miracle-seed'},charmander:{role:'Ataque Incandescente',accent:'#ff7459',sprite:'charcoal'},squirtle:{role:'Defensor da Maré',accent:'#59b9ff',sprite:'mystic-water'},pikachu:{role:'Velocidade Elétrica',accent:'#ffd84a',sprite:'magnet'},pidgey:{role:'Vento Favorável',accent:'#d2a85f',sprite:'pretty-wing'},oddish:{role:'Raízes',accent:'#7bb781',sprite:'miracle-seed'},gastly:{role:'Dreno',accent:'#a78cdb',sprite:'spell-tag'}};
const TYPE_UI:Record<string,{color:string;icon:string}>={normal:{color:'#b8b6aa',icon:'✦'},fire:{color:'#ff6b45',icon:'♨'},water:{color:'#55b7ff',icon:'◉'},electric:{color:'#ffd84a',icon:'ϟ'},grass:{color:'#69d36f',icon:'❧'},ice:{color:'#80e3e8',icon:'❄'},flying:{color:'#b6a8ff',icon:'〰'},rock:{color:'#c6ac65',icon:'◆'},ground:{color:'#d9b768',icon:'⬟'},ghost:{color:'#9c79d8',icon:'◈'},psychic:{color:'#ff719d',icon:'◎'}};
const MOVE_TYPE_LABELS: Readonly<Record<string, string>> = {
  normal: 'Normal', fire: 'Fogo', water: 'Água', electric: 'Elétrico', grass: 'Planta',
  ice: 'Gelo', flying: 'Voador', rock: 'Pedra', ground: 'Terra', ghost: 'Fantasma', psychic: 'Psíquico',
  fighting: 'Lutador', poison: 'Veneno', bug: 'Inseto', dragon: 'Dragão', dark: 'Sombrio',
  steel: 'Aço', fairy: 'Fada',
};
export class Game {
  private currentState: GameState = 'LOADING';
  readonly input:Input;readonly camera=new Camera();player=new Player();readonly save:SaveManager;readonly audio=new AudioSynthesizer();
  get state(): GameState { return this.currentState; }
  private set state(state: GameState) {
    this.currentState = state;
    this.input.setPointerEnabled(state === 'PLAYING');
  }
  private readonly world=new WorldRenderer();private readonly sprites=new SpriteRenderer();private readonly skillRenderer=new SkillRenderer();private readonly weapons=new WeaponSystem();private readonly waves=new WaveDirector();private readonly pickups=new Pool<Pickup>(400,()=>new Pickup());private readonly particles=new ParticleSystem();private readonly grid=new SpatialGrid<Enemy>();private readonly nearby:Enemy[]=[];
  private passives:PassiveSlot[]=[];private time=0;private visualTime=0;private pendingLevels=0;private selectedStarter:StarterDefinition=STARTERS[0]!;private currentStage=0;private boss?:Enemy;private banner=0;private bannerText='';private reviveUsed=false;private invincible=false;private debugVisible=false;
  private crowdPhase = 0;
  private readonly enemyShots = new EnemyProjectileSystem();
  private readonly bossAttacks = new BossAttackSystem();
  private lastFps = 0;
  private frameCount = 0;
  private fpsStart = 0;
  private evolution?: { previousId: number; previousStage: number; remaining: number };
  private pendingRareCandy = false;
  private gamepadNavigation = false;
  private runCapacity = getRunCapacity({});
  private rerolls = 1;
  private banishes = 1;
  private readonly bannedUpgrades = new Set<string>();
  private readonly capturePickups = new Pool<Pickup>(1, () => new Pickup());
  private captureEncounter?: CaptureEncounter;
  private noticeSprite = '';
  private noticeLabel = '';
  private dailySeconds = 0;
  private dailySaveSeconds = 0;
  private readonly worldObjects = new WorldObjects();
  private worldRewardIcon?: WorldRewardIcon;
  private interactionLabel = '';
  constructor(readonly canvas:HTMLCanvasElement,readonly ui:HTMLElement,readonly api:PokeApiService){this.input=new Input(canvas);this.save=new SaveManager(typeof localStorage==='undefined'?undefined:localStorage);this.applyLanguage();this.audio.muted=this.save.data.options.muted;this.resize();addEventListener('resize',()=>this.resize());addEventListener('pagehide',()=>this.save.flushDaily());addEventListener('keydown',event=>{if(!event.repeat&&/^Digit[1-4]$/.test(event.code)){const index=Number(event.code.slice(-1))-1;this.ui.querySelectorAll<HTMLButtonElement>('[data-choice]')[index]?.click();}});}

  t(value: string): string {
    return translate(this.save.data.options.language, value);
  }

  private applyLanguage(): void {
    document.documentElement.lang = this.save.data.options.language;
    this.canvas.setAttribute('aria-label', this.t('Campo de batalha do PokéSurvivors'));
  }
  showMenu(): void {
    this.save.flushDaily();
    this.camera.clearShake();
    this.bossAttacks.clear();
    this.banner = 0;
    this.state = 'MENU';
    const shortcuts = [
      { id: 'mart', label: STRINGS.mart, hint: 'Melhorias permanentes', sprite: 'coin-case', open: () => this.showMart() },
      { id: 'dex', label: STRINGS.pokedex, hint: 'Registro de espécies', sprite: 'poke-radar', open: () => this.showPokedex() },
      { id: 'daily', label: 'Missões diárias', hint: 'Ganhe Pokédollars', sprite: 'star-piece', open: () => this.showDailyMissions() },
      { id: 'options', label: STRINGS.options, hint: 'Áudio e acessibilidade', sprite: 'dowsing-machine', open: () => this.showOptions() },
    ];
    this.ui.innerHTML = `<main class="panel home-menu">
      <header class="brand">${gameLogoMarkup()}</header>
      <div class="home-content">
        <div class="home-showcase">
          <span class="showcase-hills" aria-hidden="true"></span>
          <span class="showcase-path" aria-hidden="true"></span>
          <img class="hero hero-one" src="${this.api.uiSprite('pokemon-1')}" alt="Bulbasaur">
          <img class="hero hero-two" src="${this.api.uiSprite('pokemon-4')}" alt="Charmander">
          <img class="hero hero-three" src="${this.api.uiSprite('pokemon-7')}" alt="Squirtle">
          <span class="route-sign">${this.t('Rota de Kanto')}</span>
        </div>
        <nav class="home-actions" aria-label="${this.t(STRINGS.menu)}">
          <button id="play" class="home-play">
            <img src="${this.api.uiSprite('item-poke-ball')}" alt="">
            <span><strong>${this.t(STRINGS.play)}</strong><small>${this.t('Escolha seu parceiro e comece a expedição')}</small></span>
            <i class="menu-arrow" aria-hidden="true"></i>
          </button>
          <div class="home-secondary">${shortcuts.map(({ id, label, hint, sprite }) => `<button id="${id}">
            <img src="${this.api.uiSprite(`item-${sprite}`)}" alt="">
            <span><strong>${this.t(label)}</strong><small>${this.t(hint)}</small></span>
            <i class="menu-arrow" aria-hidden="true"></i>
          </button>`).join('')}</div>
        </nav>
      </div>
      <footer class="home-footer">
        <p class="fan-notice">${this.t(STRINGS.fanNotice)}</p>
        <p class="home-version">${this.t('Versão')} ${version}</p>
      </footer>
    </main>`;
    this.ui.querySelector('#play')?.addEventListener('click', () => this.showRegionSelection());
    for (const { id, open } of shortcuts) this.ui.querySelector(`#${id}`)?.addEventListener('click', open);
  }

  private currencyMarkup(value: number): string {
    return `<span class="currency" aria-label="${value} ${this.t(STRINGS.coins)}"><img src="${this.api.uiSprite('item-big-nugget')}" alt="">${value}</span>`;
  }
  private showRegionSelection(focusKanto = false): void {
    this.state = 'MENU';
    this.ui.innerHTML = `<main class="panel collection-screen region-screen">
      <header class="screen-header"><button id="back" class="back-button">‹ ${this.t(STRINGS.back)}</button>
        <h2>${this.t('Escolha a região')}</h2>
      </header>
      <div class="region-grid">${REGIONS.map(region => `<button id="region-${region.id}" class="region-card" ${region.available ? '' : 'disabled'}>
        <span class="region-generation">${this.t('Geração')} ${region.generation}</span>
        <strong>${region.name}</strong>
        <small>${this.t(region.available ? 'Rota de Kanto' : 'Em breve')}</small>
        ${region.available ? '<i class="menu-arrow" aria-hidden="true"></i>' : ''}
      </button>`).join('')}</div>
    </main>`;
    this.ui.querySelector('#back')?.addEventListener('click', () => {
      this.showMenu();
      this.ui.querySelector<HTMLButtonElement>('#play')?.focus();
    });
    for (const region of REGIONS) {
      if (!region.available) continue;
      const button = this.ui.querySelector<HTMLButtonElement>(`#region-${region.id}`);
      button?.addEventListener('click', () => this.showStarterSelection(region.name));
      if (focusKanto) button?.focus();
    }
  }

  private showStarterSelection(regionName: string): void {
    this.state = 'MENU';
    const cards = STARTERS.map((starter, index) => {
      const unlocked = this.save.data.unlockedStarters.includes(starter.id);
      const visual = STARTER_ROLES[starter.id]!;
      const evolutionLevels = starter.line.slice(1).map(stage => stage.level).join(this.t(' e '));
      return `<button class="starter" data-starter="${starter.id}" style="--accent:${visual.accent}" ${unlocked ? '' : 'disabled'}>
        <span class="starter-index">0${index + 1}</span>
        <span class="starter-art"><i></i><img src="${this.api.uiSprite(`pokemon-${starter.line[0]!.id}`)}" alt="${starter.name}"></span>
        <span class="starter-copy">
          <small class="starter-role"><img src="${this.api.uiSprite(`item-${visual.sprite}`)}" alt="">${this.t(visual.role)}</small>
          <strong>${starter.name}</strong>
          <em>${unlocked ? this.t(starter.ability) : this.t(starter.unlock === 'capture' ? 'Capture este Pokémon na Rota de Kanto' : STRINGS.locked)}</em>
          ${unlocked ? `<span class="evolution-level">${this.t('Evolui no nível')} ${evolutionLevels}</span>` : ''}
        </span>
        <span class="starter-play">${unlocked ? this.t(STRINGS.play).toUpperCase() : this.t('BLOQUEADO')}</span>
      </button>`;
    }).join('');
    this.ui.innerHTML = `<main class="panel menu-shell selection-shell">
      <header class="selection-brand">
        <button id="back" class="back-button selection-back">‹ ${this.t(STRINGS.back)}</button>
        ${gameLogoMarkup()}
        <b class="selection-wallet">${this.currencyMarkup(this.save.data.coins)}</b>
      </header>
      <div class="menu-section-title"><strong>${this.t(STRINGS.chooseStarter)}</strong><span class="starter-region">${regionName}</span></div>
      <div class="starter-grid">${cards}</div>
      <p class="fan-notice">${this.t(STRINGS.fanNotice)}</p>
    </main>`;
    this.ui.querySelector('#back')?.addEventListener('click', () => this.showRegionSelection(true));
    this.ui.querySelectorAll<HTMLButtonElement>('[data-starter]').forEach(button => {
      button.addEventListener('click', () => {
        const starter = STARTERS.find(item => item.id === button.dataset.starter);
        if (!starter) return;
        this.selectedStarter = starter;
        button.classList.add('selected');
        this.start();
      });
    });
  }
  start(): void {
    this.camera.clearShake();
    const starter = this.selectedStarter;
    this.player = new Player(starter.line[0]!.id, starter.hp, starter.speed);
    if (starter.id === 'squirtle') this.player.stats.armor = 1;
    if (starter.id === 'pidgey') this.player.stats.xpMult += .08;
    if (starter.id === 'oddish') this.player.stats.pickupRadius *= 1.2;
    if (starter.id === 'gastly') this.player.stats.lifeSteal += .02;
    this.player.hasBlaze = starter.id === 'charmander';
    if (this.player.hasBlaze) this.player.stats.regen = 0;
    this.applyShop();
    this.runCapacity = getRunCapacity(this.save.data.upgrades);
    this.rerolls = 1 + this.rewardChargeUpgrade('reroll');
    this.banishes = 1 + this.rewardChargeUpgrade('banish');
    this.bannedUpgrades.clear();
    this.weapons.slots.length = 0;
    this.weapons.projectiles.clear();
    this.enemyShots.projectiles.clear();
    this.bossAttacks.clear();
    this.weapons.add(starter.weaponId, 0, this.runCapacity.moves);
    this.passives = [];
    this.waves.reset();
    this.pickups.clear();
    this.worldObjects.reset();
    this.worldRewardIcon = undefined;
    this.capturePickups.clear();
    this.captureEncounter = rollCaptureEncounter(this.save.data.unlockedStarters);
    this.dailySeconds = 0;
    this.dailySaveSeconds = 0;
    this.particles.pool.clear();
    this.time = 0;
    this.banner = 0;
    this.pendingLevels = 0;
    this.pendingRareCandy = false;
    this.currentStage = 0;
    this.evolution = undefined;
    this.boss = undefined;
    this.reviveUsed = false;
    this.state = 'PLAYING';
    this.renderHud();
    this.audio.play('click');
  }
  update(dt: number): void {
    if (this.state !== 'PAUSED' && this.state !== 'LEVEL_UP' && this.state !== 'CHEST') this.visualTime += dt;
    const gamepadAction = this.input.update(dt);
    if (gamepadAction) this.handleGamepadAction(gamepadAction);
    if (this.input.pausePressed) this.togglePause();
    if (this.input.mutePressed) this.toggleMute();
    if (this.input.confirmPressed && (this.state === 'LEVEL_UP' || this.state === 'CHEST')) {
      this.ui.querySelector<HTMLButtonElement>('[data-choice]')?.click();
    }
    if (this.state === 'PLAYING') this.updatePlaying(dt);
    else if (this.state === 'MENU') {
      this.camera.x = Math.sin(this.visualTime * .09) * 70;
      this.camera.y = Math.cos(this.visualTime * .07) * 40;
    } else if (this.state === 'GAME_OVER') {
      this.camera.updateShake(dt);
      this.player.hurtTime = Math.max(0, this.player.hurtTime - dt);
    }
    this.input.consume();
  }

  private gamepadMenu(): HTMLElement {
    return this.ui.querySelector<HTMLElement>('[role="dialog"]') ?? this.ui;
  }

  private focusCurrentGamepadMenu(): void {
    if (this.state !== 'PLAYING' && this.state !== 'LOADING') focusGamepadMenu(this.gamepadMenu());
  }

  private handleGamepadAction(action: GamepadAction): void {
    this.gamepadNavigation = true;
    if (action === 'mute') {
      this.toggleMute();
      return;
    }
    if (action === 'pause' || (action === 'back' && this.state === 'PLAYING')) {
      this.togglePause();
      if (this.state === 'PAUSED') focusGamepadMenu(this.gamepadMenu());
      return;
    }
    if (this.state === 'PLAYING') {
      if (action === 'confirm') this.input.interactPressed = true;
      return;
    }
    if (this.state === 'LOADING') return;

    const menu = this.gamepadMenu();
    if (action === 'back') {
      const back = menu.querySelector<HTMLButtonElement>('#back, #menu, #banish-choice[aria-pressed="true"]');
      if (back) back.click();
      else if (this.state === 'PAUSED') this.togglePause();
    } else if (action === 'confirm') {
      const control = focusGamepadMenu(menu);
      if (control instanceof HTMLSelectElement) stepGamepadSelect(control);
      else control?.click();
    } else {
      focusGamepadMenu(menu, action);
      return;
    }
    this.focusCurrentGamepadMenu();
  }
  recordFrame(now: number, stateChanged: boolean): void {
    if (this.state !== 'PLAYING') return;
    if (stateChanged || this.fpsStart === 0) {
      this.fpsStart = now;
      this.frameCount = 0;
      this.lastFps = 0;
      return;
    }
    this.frameCount++;
    const elapsed = now - this.fpsStart;
    if (elapsed < 500) return;
    this.lastFps = Math.round(this.frameCount * 1000 / elapsed);
    this.frameCount = 0;
    this.fpsStart = now;
  }
  private updatePlaying(dt: number): void {
    this.banner = Math.max(0, this.banner - dt);
    if (this.worldRewardIcon) {
      this.worldRewardIcon.remaining -= dt;
      if (this.worldRewardIcon.remaining <= 0) this.worldRewardIcon = undefined;
    }
    if (this.evolution) {
      this.setInteractionPrompt('');
      const revealAt = EVOLUTION_SECONDS * (1 - EVOLUTION_REVEAL);
      const previous = this.evolution.remaining;
      this.evolution.remaining -= dt;
      this.camera.update(this.player.x, this.player.y, 0, 0, dt);
      if (previous > revealAt && this.evolution.remaining <= revealAt) this.revealEvolution();
      this.particles.update(dt);
      if (this.evolution.remaining <= 0) {
        this.evolution = undefined;
        if (this.pendingLevels > 0) this.openLevelUp();
      }
      return;
    }
    this.time += dt;
    this.dailySeconds += dt;
    if (this.dailySeconds >= 1) {
      this.dailySeconds -= 1;
      this.save.recordDaily('survival', 1);
      if (++this.dailySaveSeconds >= 10) {
        this.dailySaveSeconds = 0;
        this.save.flushDaily();
      }
    }
    if (this.time >= 600 && !this.save.data.unlockedStarters.includes('pikachu')) {
      this.save.data.unlockedStarters.push('pikachu');
      this.save.save();
      this.showNotice(this.t('Pikachu foi desbloqueado!'), 'pokemon-25');
    }
    this.player.update(this.input.x, this.input.y, dt);
    const object = this.worldObjects.nearest(this.player.x, this.player.y);
    if (object && this.input.interactPressed) this.interactWithObject(object);
    this.setInteractionPrompt(object && !this.worldObjects.isSpent(object)
      ? object.kind === 'crate' ? 'Quebrar caixa' : 'Colher Oran Berry'
      : '');
    this.camera.update(this.player.x, this.player.y, this.input.x, this.input.y, dt);
    this.waves.update(this.time, this.player.x, this.player.y, dt, (id, boss) => {
      this.showNotice(enemyById(id).name, `pokemon-${id}`, this.t(boss ? 'Chefe' : 'Próximo chefe'));
      this.audio.play('boss');
      if (boss) this.boss = boss;
    }, this.player.stats.moveSpeed);
    this.spawnCaptureEncounter();
    this.weapons.update(this.player, this.waves.enemies.items, dt);
    this.combat(dt);
    if (this.state !== 'PLAYING') return;
    const hitPlayer = (attack: number): boolean => {
      if (this.player.invulnerability <= 0 && !this.invincible) this.hurtPlayer(attack);
      return this.state === 'PLAYING';
    };
    this.enemyShots.update(this.waves.enemies.items, this.player, dt, hitPlayer);
    if (this.state !== 'PLAYING') return;
    this.bossAttacks.update(this.waves.enemies.items, this.player, dt, hitPlayer);
    if (this.state !== 'PLAYING') return;
    this.updatePickups(dt, this.capturePickups.items);
    if (!this.evolution && this.state === 'PLAYING') this.updatePickups(dt, this.pickups.items);
    this.particles.update(dt);
    this.updateHud();
  }
  private rewardChargeUpgrade(id: 'reroll' | 'banish'): number {
    const upgrade = SHOP_UPGRADES.find(item => item.id === id)!;
    return shopLevel(upgrade, this.save.data.upgrades[id]);
  }

  private spawnCaptureEncounter(): void {
    const encounter = this.captureEncounter;
    if (!encounter || this.time < encounter.at) return;
    const target = encounter.starter;
    const enemy = this.waves.spawn(target.line[0]!.id, this.player.x, this.player.y, this.time);
    if (!enemy) return;
    const angle = this.waves.random.range(0, 2 * Math.PI);
    enemy.x = this.player.x + Math.cos(angle) * 200;
    enemy.y = this.player.y + Math.sin(angle) * 200;
    enemy.hp *= 2;
    enemy.maxHp = enemy.hp;
    enemy.captureTarget = true;
    this.captureEncounter = undefined;
    this.showNotice(target.name, `pokemon-${enemy.definitionId}`, this.t('Alvo de captura'));
  }
  private combat(dt: number): void {
    const enemies = this.waves.enemies.items;
    this.grid.clear();
    for (const enemy of enemies) if (enemy.active) this.grid.insert(enemy);

    for (const shot of this.weapons.projectiles.items) {
      if (!shot.active || (shot.kind === 'beam' && shot.pierce < 0)) continue;
      const { x, y, radius } = shot;
      const beam = shot.kind === 'beam';
      const whip = shot.kind === 'whip';
      const reach = beam || whip || shot.orbit || shot.kind === 'pulse'
        ? radius + MAX_ENEMY_RADIUS + (beam ? shot.beamHalfWidth : 0)
        : radius;
      const axisX = beam || whip ? Math.cos(shot.angle) : 0;
      const axisY = beam || whip ? Math.sin(shot.angle) : 0;
      this.grid.queryAabb(x - reach, y - reach, x + reach, y + reach, this.nearby);
      if (beam && this.nearby.length > 1) {
        this.nearby.sort((a, b) => (a.x - b.x) * axisX + (a.y - b.y) * axisY);
      }
      for (const enemy of this.nearby) {
        if (shot.hitIds.has(enemy)) continue;
        const dx = enemy.x - x;
        const dy = enemy.y - y;
        const distanceSquared = dx * dx + dy * dy;
        const along = beam ? dx * axisX + dy * axisY : 0;
        if (beam) {
          if (along < -radius) continue;
          const nearest = Math.max(-radius, Math.min(shot.beamEnd, along));
          if ((dx - nearest * axisX) ** 2 + (dy - nearest * axisY) ** 2 > (enemy.radius + shot.beamHalfWidth) ** 2) continue;
        } else {
          if (distanceSquared > (radius + enemy.radius) ** 2) continue;
          if (whip && dx * axisX + dy * axisY < Math.sqrt(distanceSquared) * Math.cos(.95) - enemy.radius) continue;
        }
        shot.hitIds.add(enemy);
        const critical = Math.random() < this.player.stats.luck + this.player.stats.critChanceBonus;
        const definition = enemyById(enemy.definitionId);
        const damage = calculateDamage(shot.damage, 0, shot.type, definition.types, critical, this.player.stats.critDamageBonus);
        const damageDone = damage * (shot.type === 'fire' ? 1 + .08 * dt : 1);
        if (this.player.stats.lifeSteal > 0) this.player.heal(Math.min(enemy.hp, damageDone) * this.player.stats.lifeSteal);
        enemy.hp -= damageDone;
        enemy.flash = .09;
        this.particles.number(enemy.x, enemy.y - enemy.radius, damage, shot.color, critical);
        this.particles.burst(enemy.x, enemy.y - enemy.radius * .7, shot.color, critical ? 5 : 2);
        this.particles.impact(enemy.x, enemy.y - enemy.radius * .7, shot.color, Math.min(enemy.radius, 22));
        if (shot.type === 'ice') {
          enemy.statusSlow = .6;
          enemy.statusTimer = 2;
        }
        if (shot.type === 'electric' && Math.random() < .1) {
          enemy.statusSlow = 0;
          enemy.statusTimer = .5;
        }
        if (!shot.orbit) {
          shot.pierce--;
          if (shot.pierce < 0) {
            if (beam) shot.beamEnd = Math.max(-radius, Math.min(shot.beamEnd, along));
            else shot.active = false;
          }
        }
        if (enemy.hp <= 0) {
          this.killEnemy(enemy);
          if (this.state !== 'PLAYING') return;
        }
        if (!shot.active || (beam && shot.pierce < 0)) break;
      }
    }

    this.crowdPhase ^= 1;
    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i]!;
      if (!enemy.active) continue;
      if (this.player.invulnerability <= 0 && !this.invincible &&
          (enemy.x - this.player.x) ** 2 + (enemy.y - this.player.y) ** 2 < (enemy.radius + this.player.radius) ** 2) {
        const damage = this.hurtPlayer(enemy.attack);
        if (this.state !== 'PLAYING') return;
        if (this.player.stats.reflect > 0) {
          enemy.hp -= damage * this.player.stats.reflect;
          if (enemy.hp <= 0) {
            this.killEnemy(enemy);
            if (this.state !== 'PLAYING') return;
            continue;
          }
        }
      }
      if ((i & 1) !== this.crowdPhase || enemy.boss) continue;
      const reach = enemy.radius * 2;
      this.grid.queryAabb(enemy.x - reach, enemy.y - reach, enemy.x + reach, enemy.y + reach, this.nearby, 16);
      for (const other of this.nearby) {
        if (other === enemy || other.boss) continue;
        const dx = enemy.x - other.x;
        const dy = enemy.y - other.y;
        const distanceSquared = dx * dx + dy * dy;
        const radiusSum = enemy.radius + other.radius;
        if (distanceSquared === 0 || distanceSquared >= radiusSum * radiusSum) continue;
        const distance = Math.sqrt(distanceSquared);
        const push = (radiusSum - distance) * .08 / distance;
        enemy.x += dx * push;
        enemy.y += dy * push;
      }
    }
  }
  private hurtPlayer(attack: number): number {
    const { player } = this;
    const damage = contactDamage(attack, player.stats.armor);
    player.hp = Math.max(0, player.hp - damage);
    player.invulnerability = .5;
    player.hurtTime = HURT_SECONDS;
    this.particles.number(player.x, player.y - 50, -damage, '#ff765c', false);
    this.particles.impact(player.x, player.y - 16, '#ff765c', 23);
    this.particles.burst(player.x, player.y - 16, '#ff765c', 7);
    this.camera.addShake(this.save.data.options.reducedShake ? 3 : 8);
    this.audio.play('hurt');
    if (player.hp <= 0) this.handleDeath();
    return damage;
  }
  private killEnemy(enemy: Enemy): void {
    enemy.active = false;
    if (enemy.boss) this.bossAttacks.cancel(enemy);
    this.player.kills++;
    this.save.recordDaily('defeats', 1);
    const def = enemyById(enemy.definitionId);
    this.particles.burst(enemy.x, enemy.y, enemy.shiny ? '#fde047' : '#fff', 8);
    this.spawnPickup(enemy.x, enemy.y, 'xp', def.xp);
    if (enemy.captureTarget) this.capturePickups.acquire()?.spawn(enemy.x, enemy.y - 12, 'capture', def.id);
    if (Math.random() < RARE_CANDY_DROP_CHANCE) this.spawnPickup(enemy.x - 12, enemy.y, 'rare-candy', 1);
    if (Math.random() < GOLD_DROP_CHANCE) this.spawnPickup(enemy.x + 8, enemy.y, 'gold', 1);
    if (enemy.shiny || enemy.boss) this.spawnPickup(enemy.x, enemy.y - 8, 'chest', enemy.boss ? 3 : 1);
    if (Math.random() < MAGNET_DROP_CHANCE) this.spawnPickup(enemy.x + 13, enemy.y - 10, 'magnet', 1);
    if (Math.random() < .006) this.spawnPickup(enemy.x, enemy.y, 'berry', 20);
    const dex = this.save.data.pokedex[String(def.id)] ?? { seen: true, kills: 0, bestTime: 0 };
    dex.seen = true;
    dex.kills++;
    dex.bestTime = Math.max(dex.bestTime, this.time);
    this.save.data.pokedex[String(def.id)] = dex;
    if (enemy === this.boss) {
      this.boss = undefined;
      if (enemy.definitionId === 150) this.finish(true);
    }
  }
  private spawnPickup(x: number, y: number, kind: PickupKind, value: number): boolean {
    let pickup = this.pickups.acquire();
    if (!pickup && kind === 'magnet') {
      const xp = this.pickups.items.find(item => item.active && item.kind === 'xp' && !item.magnetized);
      if (xp) {
        pickup = this.pickups.items.find(item => item !== xp && item.active && item.kind === 'xp' && !item.magnetized);
        if (pickup) xp.value += pickup.value;
      }
    }
    if (pickup) {
      pickup.spawn(x, y, kind, value);
      return true;
    }
    if (kind === 'xp') {
      const xp = this.pickups.items.find(item => item.active && item.kind === 'xp');
      if (xp) {
        xp.value += value;
        return true;
      }
    }
    return false;
  }

  private interactWithObject(object: WorldObject): void {
    if (object.kind === 'oran-tree' && this.player.hp >= this.player.stats.maxHp) return;
    if (!this.worldObjects.use(object)) return;
    if (object.kind === 'oran-tree') {
      const healed = Math.min(ORAN_TREE_HEAL, this.player.stats.maxHp - this.player.hp);
      this.player.hp += healed;
      this.particles.burst(object.x, object.y - 22, '#93e67f', 7);
      this.audio.play('pickup');
      this.worldRewardIcon = { x: object.x, y: object.y - 48, kind: 'berry', remaining: WORLD_REWARD_ICON_SECONDS };
      return;
    }

    this.particles.burst(object.x, object.y - 12, '#dcaa70', 6);
    this.audio.play('hit');
    const loot = rollCrateLoot();
    if (!loot) return;
    this.worldRewardIcon = { x: object.x, y: object.y, ...loot, remaining: WORLD_REWARD_ICON_SECONDS };
    if (!this.spawnPickup(object.x, object.y, loot.kind, loot.value)) {
      if (loot.kind === 'magnet') this.activateMagnet(object.x, object.y);
      else this.collectGold(loot.value);
    }
  }

  private setInteractionPrompt(label: string): void {
    if (this.interactionLabel === label) return;
    this.interactionLabel = label;
    const button = this.ui.querySelector<HTMLButtonElement>('#world-interact');
    if (!button) return;
    button.hidden = !label;
    button.textContent = label ? this.t(label) : '';
  }

  private collectGold(amount: number): void {
    const value = amount * this.player.stats.goldMult;
    const whole = Math.floor(value);
    const fraction = value - whole;
    this.player.gold += whole + (fraction > 0 && Math.random() < fraction ? 1 : 0);
  }
  private updatePickups(dt:number,items:readonly Pickup[]):void{for(let i=0;i<items.length;i++){const pickup=items[i]!;if(!pickup.active)continue;pickup.update(this.player.x,this.player.y,this.player.stats.pickupRadius,dt);if((pickup.x-this.player.x)**2+(pickup.y-this.player.y)**2<(pickup.radius+this.player.radius)**2){pickup.active=false;this.collect(pickup);if(this.state!=='PLAYING'||this.evolution)break;}}}
  private collect(pickup: Pickup): void {
    this.audio.play('pickup');
    if (pickup.kind === 'xp' || pickup.kind === 'rare-candy') {
      const reward = pickup.kind === 'rare-candy' ? 'rare-candy' : pickup.value * this.player.stats.xpMult;
      const progress = gainExperience(this.player.level, this.player.xp, reward);
      const levelsGained = progress.level - this.player.level;
      this.player.level = progress.level;
      this.player.xp = progress.xp;
      if (levelsGained > 0) {
        this.save.recordDaily('levels', levelsGained);
        this.pendingLevels += levelsGained;
        this.pendingRareCandy = reward === 'rare-candy';
        this.checkEvolution();
        this.openLevelUp();
      }
    } else if (pickup.kind === 'gold') {
      this.collectGold(pickup.value);
    } else if (pickup.kind === 'berry') {
      this.player.heal(pickup.value);
    } else if (pickup.kind === 'magnet') {
      this.activateMagnet(pickup.x, pickup.y);
    } else if (pickup.kind === 'capture') {
      const target = CAPTURE_STARTERS.find(starter => starter.line[0]!.id === pickup.value);
      if (!target || this.save.data.unlockedStarters.includes(target.id)) return;
      this.save.data.unlockedStarters.push(target.id);
      this.save.save();
      this.showNotice(target.name, `pokemon-${pickup.value}`, this.t('Capturado!'));
    } else {
      this.openChest();
    }
  }
  private activateMagnet(x = this.player.x, y = this.player.y): void {
    for (const item of this.pickups.items) {
      if (item.active && (item.kind === 'xp' || item.kind === 'gold')) item.magnetized = true;
    }
    this.worldRewardIcon = { x, y, kind: 'magnet', value: 1, remaining: WORLD_REWARD_ICON_SECONDS };
  }
  private openLevelUp(): void {
    if (this.state !== 'PLAYING' || this.evolution) return;
    const rareCandy = this.pendingRareCandy;
    this.pendingRareCandy = false;
    this.state = 'LEVEL_UP';
    this.audio.play('level');
    this.showChoices(this.t(STRINGS.levelUp), this.makeChoices(this.runCapacity.rewards), false, rareCandy);
  }
  private openChest(): void {
    if (this.state !== 'PLAYING') return;
    this.state = 'CHEST';
    const evolution = this.weapons.evolveAvailable(this.passives);
    if (!evolution) {
      this.showChoices('Poké Ball!', this.makeChoices(), true);
      return;
    }
    const def = WEAPONS.find(item => item.id === evolution.id)!;
    const base = `${this.t('Evolui')} ${this.t(def.name)}`;
    const description = def.id === 'psybeam'
      ? `${base} · ${this.t('Perfuração')} +99 · ${this.t('Maior alcance e largura')}`
      : base;
    this.showChoices('Poké Ball!', [{ id: `evolve:${evolution.id}`, name: this.t(def.evolvedName), description, kind: 'evolve' }], true);
  }
  private availableUpgrades(): Choice[] {
    const choices: Choice[] = [];
    const hasWeaponSlot = this.weapons.slots.length < this.runCapacity.moves;
    const hasItemSlot = this.passives.length < this.runCapacity.items;
    const usableTypes = new Set(hasWeaponSlot
      ? WEAPONS.map(move => move.type)
      : WEAPONS.filter(move => this.weapons.slots.some(slot => slot.id === move.id)).map(move => move.type));
    for (const def of WEAPONS) {
      if (this.bannedUpgrades.has(def.id)) continue;
      const slot = this.weapons.slots.find(item => item.id === def.id);
      if (slot ? slot.level >= MAX_MOVE_LEVEL : !hasWeaponSlot) continue;
      choices.push({ id: def.id, name: this.t(def.name), kind: 'weapon' });
    }
    for (const def of PASSIVES) {
      if (this.bannedUpgrades.has(def.id)) continue;
      const slot = this.passives.find(item => item.id === def.id);
      if (slot ? slot.level >= MAX_PASSIVE_LEVEL : !hasItemSlot) continue;
      if (def.stat === 'typeDamage' && !usableTypes.has(def.type)) continue;
      choices.push({ id: def.id, name: this.t(def.name), kind: 'passive' });
    }
    return choices;
  }

  private rollChoices(pool: readonly Choice[], limit: number): Choice[] {
    const moves = pool.filter(choice => choice.kind === 'weapon');
    const items = pool.filter(choice => choice.kind === 'passive');
    const result: Choice[] = [];
    const take = (options: Choice[]): void => {
      const [choice] = options.splice(Math.floor(Math.random() * options.length), 1);
      if (choice) result.push({ ...choice, tier: rollTier(Math.random(), this.player.stats.luck) });
    };
    if (moves.length && result.length < limit) take(moves);
    if (items.length && result.length < limit) take(items);
    const remaining = [...moves, ...items];
    while (remaining.length && result.length < limit) take(remaining);
    return result;
  }

  private makeChoices(limit = BASE_REWARD_CHOICES): Choice[] {
    const choices = this.rollChoices(this.availableUpgrades(), limit);
    return choices.length ? choices : [
      { id: 'berry', name: this.t(STRINGS.berry), description: this.t('Recupera HP'), kind: 'consumable' },
      { id: 'magnet', name: this.t('Ímã'), description: this.t('Atrai todo o XP e dinheiro no chão'), kind: 'consumable' },
    ];
  }

  private showChoices(title: string, choices: Choice[], chest: boolean, rareCandy = false, banishing = false): void {
    const tools = !chest && choices.some(choice => choice.kind !== 'consumable');
    const alternatives = tools ? this.availableUpgrades().filter(choice => !choices.some(current => current.id === choice.id)) : [];
    const prompt = banishing ? 'Escolha um golpe ou item para banir'
      : rareCandy ? 'Rare Candy coletado • Escolha uma recompensa' : STRINGS.choose;
    this.ui.querySelector('#choice')?.remove();
    this.ui.insertAdjacentHTML('beforeend', `<section id="choice" class="panel modal choice-modal" role="dialog" aria-modal="true" aria-labelledby="choice-title">
      <header class="reward-heading">
        <div><h2 id="choice-title">${title}</h2><p>${this.t(prompt)}</p></div>
        <span class="reward-level">${this.t(STRINGS.level)} <b>${this.player.level}</b></span>
      </header>
      <div class="cards">${choices.map((choice, index) => this.choiceMarkup(choice, index)).join('')}</div>
      ${tools ? `<footer class="reward-tools">
        <button id="reroll-choice" type="button" ${banishing || this.rerolls === 0 || !alternatives.length ? 'disabled' : ''}>${this.t('Reroll')} <b>${this.rerolls}</b></button>
        <button id="banish-choice" type="button" aria-pressed="${banishing}" ${this.banishes === 0 ? 'disabled' : ''}>
          ${this.t(banishing ? 'Cancelar banimento' : 'Banir')} <b>${this.banishes}</b>
        </button>
      </footer>` : ''}
    </section>`);
    const buttons = this.ui.querySelectorAll<HTMLButtonElement>('[data-choice]');
    buttons.forEach((button, index) => button.addEventListener('click', () => {
      const choice = choices[index]!;
      if (!banishing) {
        this.selectChoice(choice, chest);
        return;
      }
      if (this.state !== 'LEVEL_UP' || this.banishes <= 0 || !tools) return;
      this.banishes--;
      this.bannedUpgrades.add(choice.id);
      const next = choices.filter(other => other !== choice);
      const [replacement] = this.rollChoices(alternatives, 1);
      if (replacement) next.splice(index, 0, replacement);
      this.showChoices(title, next.length ? next : this.makeChoices(this.runCapacity.rewards), chest, rareCandy);
    }));
    this.ui.querySelector('#reroll-choice')?.addEventListener('click', () => {
      if (this.state !== 'LEVEL_UP' || banishing || this.rerolls <= 0 || !alternatives.length) return;
      this.rerolls--;
      const limit = this.runCapacity.rewards;
      const next = this.rollChoices(alternatives, limit);
      if (next.length < limit) next.push(...this.rollChoices(choices, limit - next.length));
      this.showChoices(title, next, chest, rareCandy);
    });
    this.ui.querySelector('#banish-choice')?.addEventListener('click', () => {
      if (this.state === 'LEVEL_UP' && this.banishes > 0) this.showChoices(title, choices, chest, rareCandy, !banishing);
    });
    buttons[0]?.focus({ preventScroll: true });
    if (this.gamepadNavigation) focusGamepadMenu(this.gamepadMenu());
  }
  private rewardNumber(value: number): string {
    return value.toLocaleString(this.save.data.options.language, { maximumFractionDigits: 3 });
  }

  private weaponRewardDescription(weapon: WeaponDefinition, level: number | undefined, bonus: number): string {
    if (!level) {
      const damage = this.rewardNumber(weapon.damage * (1 + bonus));
      return `${this.t('Novo golpe')} · ${this.t('{valor} de dano base').replace('{valor}', damage)}`;
    }
    const damage = this.rewardNumber((MOVE_DAMAGE_PER_LEVEL + bonus) * 100);
    const effects = [`+${damage}% ${this.t('de dano base')}`];
    if (weapon.id === 'psybeam') effects.push(`${this.t('Perfuração')} +1`);
    if (weapon.pulse) effects.push(`+${this.rewardNumber(weapon.pulse.areaPerLevel * 100)}% ${this.t('de área base')}`);
    return effects.join(' · ');
  }

  private passiveRewardDescription(passive: PassiveDefinition, bonus: number): string {
    const { stat, perLevel } = passive;
    const multiplier = stat === 'regen' || stat === 'armor' || stat === 'amountBonus' ? 1 : 100;
    const value = this.rewardNumber(Math.abs(passiveUpgradeValue(perLevel, bonus)) * multiplier);
    const template = stat === 'typeDamage' ? '+{valor}% de dano do tipo' : passive.description;
    const description = this.t(template).replace('{valor}', value);
    if (stat !== 'healing') return description;
    return description.replace('{regen}', this.rewardNumber(passiveUpgradeValue(LEFTOVERS_REGEN_PER_LEVEL, bonus)));
  }

  private choiceMarkup(choice: Choice, index: number): string {
    const evolved = choice.kind === 'evolve';
    const weapon = WEAPONS.find(item => item.id === choice.id.replace(/^evolve:/, ''));
    const passive = choice.kind === 'passive' ? PASSIVES.find(item => item.id === choice.id) : undefined;
    const type = weapon?.type ?? (passive?.stat === 'typeDamage' ? passive.type : 'normal');
    const visual = TYPE_UI[type] ?? TYPE_UI.normal!;
    const level = weapon
      ? this.weapons.slots.find(item => item.id === weapon.id)?.level
      : this.passives.find(item => item.id === passive?.id)?.level;
    const spriteKey = weapon ? `type-${weapon.type}` : `item-${passive?.slug ?? (choice.id === 'magnet' ? 'magnet' : 'oran-berry')}`;
    const title = evolved ? this.t("EVOLUÇÃO") : weapon ? this.t("GOLPE") : this.t("ITEM");
    const progress = evolved ? this.t("GOLPE EVOLUÍDO") : choice.kind === 'consumable' ? this.t('USAR')
      : level ? `${this.t("NÍVEL")} ${level} → ${level + 1}` : this.t("NOVO");
    const tier = choice.tier;
    const bonus = (tier?.percent ?? 0) / 100;
    const description = choice.description ?? (weapon ? this.weaponRewardDescription(weapon, level, bonus)
      : passive ? this.passiveRewardDescription(passive, bonus) : '');
    return `<button data-choice="${index}"${tier ? ` data-tier="${tier.id}"` : ''} class="card" style="--card-accent:${visual.color}">
      <span class="card-top"><kbd class="card-key">${index + 1}</kbd></span>
      <span class="card-art"><img src="${this.api.uiSprite(spriteKey)}" alt=""></span>
      <span class="card-copy"><span class="card-rarity">${title}${tier ? ` <b class="upgrade-tier">${this.t(tier.label)}</b>` : ''}</span><strong>${choice.name}</strong>
        <span class="card-detail"><small>${description}</small>
          ${weapon || passive?.stat === 'typeDamage' ? `<span class="move-type">${this.t(MOVE_TYPE_LABELS[type] ?? type)}</span>` : ''}
        </span>
      </span>
      <span class="card-level">${progress}<i class="menu-arrow" aria-hidden="true"></i></span>
    </button>`;
  }
  private selectChoice(choice: Choice, chest: boolean): void {
    if (this.state !== (chest ? 'CHEST' : 'LEVEL_UP')) return;
    const bonus = (choice.tier?.percent ?? 0) / 100;
    if (choice.kind === 'consumable') {
      if (choice.id === 'magnet') this.activateMagnet();
      else this.player.heal(30);
    }
    else if (choice.kind === 'weapon') this.weapons.add(choice.id, bonus, this.runCapacity.moves);
    else if (choice.kind === 'passive') this.addPassive(choice.id, bonus);
    else {
      const slot = this.weapons.slots.find(item => item.id === choice.id.replace('evolve:', ''));
      if (slot) this.weapons.evolve(slot);
    }
    this.updateBuildHud();
    this.updateHud();
    this.ui.querySelector('#choice')?.remove();
    this.state = 'PLAYING';
    if (!chest && --this.pendingLevels > 0) this.openLevelUp();
  }
  private addPassive(id: string, bonus = 0): void {
    const def = PASSIVES.find(item => item.id === id);
    if (!def) return;
    const slot = this.passives.find(item => item.id === id);
    if (slot ? slot.level >= MAX_PASSIVE_LEVEL : this.passives.length >= this.runCapacity.items) return;
    if (slot) slot.level++;
    else this.passives.push({ id, level: 1 });
    this.applyPassive(def, bonus);
  }

  private applyPassive(def: PassiveDefinition, bonus: number): void {
    const stats = this.player.stats;
    const value = passiveUpgradeValue(def.perLevel, bonus);
    switch (def.stat) {
      case 'typeDamage': stats.typeDamage[def.type] = (stats.typeDamage[def.type] ?? 0) + value; break;
      case 'cooldownMult': stats.cooldownMult = Math.max(.25, stats.cooldownMult + value); break;
      case 'regen': stats.regen += value; break;
      case 'pickupRadius': stats.pickupRadius *= 1 + value; break;
      case 'moveSpeed': stats.moveSpeed *= 1 + value; break;
      case 'armor': stats.armor += value; break;
      case 'areaMult': stats.areaMult += value; break;
      case 'durationMult': stats.durationMult += value; break;
      case 'amountBonus': stats.amountBonus += value; break;
      case 'maxHp': {
        const before = stats.maxHp;
        stats.maxHp *= 1 + value;
        this.player.hp = Math.min(stats.maxHp, this.player.hp + (stats.maxHp - before));
        break;
      }
      case 'projectileSpeedMult': stats.projectileSpeedMult += value; break;
      case 'goldMult': stats.goldMult += value; break;
      case 'xpMult': stats.xpMult += value; break;
      case 'healing': stats.regen += passiveUpgradeValue(LEFTOVERS_REGEN_PER_LEVEL, bonus); stats.healingBonus += value; break;
      case 'reflect': stats.reflect += value; break;
      case 'lifeSteal': stats.lifeSteal += value; break;
      case 'luck': stats.luck += value; break;
      case 'critChance': stats.critChanceBonus += value; break;
      case 'critDamage': stats.critDamageBonus += value; break;
    }
  }
  private checkEvolution(): void {
    const targetStage = evolutionStageForLevel(this.selectedStarter, this.player.level);
    if (targetStage <= this.currentStage) return;

    const before = this.selectedStarter.line[this.currentStage]!;
    const next = this.selectedStarter.line[targetStage]!;
    const stagesGained = targetStage - this.currentStage;
    this.evolution = { previousId: before.id, previousStage: this.currentStage, remaining: EVOLUTION_SECONDS };
    this.currentStage = targetStage;
    this.player.pokemonId = next.id;
    this.player.stats.maxHp *= 1.2 ** stagesGained;
    this.player.hp = this.player.stats.maxHp;
    this.player.hurtTime = 0;
    this.player.stats.moveSpeed *= 1.08 ** stagesGained;
    this.updateHud();
  }

  private revealEvolution(): void {
    const next = this.selectedStarter.line[this.currentStage]!;
    const portrait = this.ui.querySelector<HTMLImageElement>('#playerportrait');
    if (portrait) portrait.src = this.api.uiSprite(`pokemon-${next.id}`);
    const name = this.ui.querySelector('#playername');
    if (name) name.textContent = next.name;
    this.particles.burst(this.player.x, this.player.y - 28, '#fff2a5', 24);
    this.audio.play('level');
  }
  private handleDeath():void{if(!this.reviveUsed&&(this.save.data.upgrades.revive??0)>0){this.reviveUsed=true;this.player.hp=this.player.stats.maxHp*.5;this.player.invulnerability=2;this.showNotice(this.t("Revive!"),'item-revive');}else this.finish(false);}
  private finish(victory: boolean): void {
    if (this.state !== 'PLAYING') return;
    this.state = victory ? 'VICTORY' : 'GAME_OVER';
    this.bossAttacks.clear();
    this.banner = 0;
    const reducedShake = this.save.data.options.reducedShake;
    this.camera.clearShake();
    if (!victory) this.camera.startTimedShake(reducedShake ? 3 : 12, reducedShake ? .16 : .32);

    this.audio.play(victory ? 'win' : 'lose');
    const earned = this.player.gold + Math.floor(this.player.kills / 10) + (victory ? 500 : 0);
    const data = this.save.data;
    data.coins += earned;
    data.stats.runs++;
    if (victory) data.stats.wins++;
    data.stats.kills += this.player.kills;
    data.stats.totalTime += this.time;
    const starterId = this.selectedStarter.id;
    data.stats.bestByStarter[starterId] = Math.max(this.time, data.stats.bestByStarter[starterId] ?? 0);
    this.save.save();

    const partner = this.selectedStarter.line[this.currentStage]!;
    const accent = STARTER_ROLES[starterId]?.accent ?? '#7bb683';
    const stats = [
      [STRINGS.time, this.formatTime(this.time)],
      [STRINGS.kills, this.player.kills.toLocaleString(data.options.language)],
      [STRINGS.level, this.player.level],
    ] as const;
    const moves = this.weapons.slots.flatMap(slot => {
      const move = WEAPONS.find(weapon => weapon.id === slot.id);
      if (!move) return [];
      const name = this.t(slot.evolved ? move.evolvedName : move.name);
      const sprite = this.api.uiSprite(`type-${move.type}`);
      return [`<li><img src="${sprite}" alt=""><span>${name}</span><b aria-label="${this.t(STRINGS.level)} ${slot.level}">${slot.evolved ? '★' : slot.level}</b></li>`];
    }).join('');
    const title = victory ? this.t(STRINGS.victory) : `${partner.name} ${this.t('desmaiou!')}`;
    this.ui.innerHTML = `<main class="panel end-screen ${victory ? 'victory' : 'defeat'}">
      <header class="results-partner" style="--partner-color:${accent}">
        <div class="results-portrait"><img src="${this.api.uiSprite(`pokemon-${partner.id}`)}" alt=""></div>
        <div class="results-heading">
          <span class="eyebrow">${this.t("RELATÓRIO DA EXPEDIÇÃO")}</span><h1>${title}</h1>
          ${victory ? `<p>${this.t("A presença psíquica foi derrotada. A floresta está segura.")}</p>` : ''}
        </div>
      </header>
      <dl class="results-metrics">
        ${stats.map(([label, value]) => `<div><dt>${this.t(label)}</dt><dd>${value}</dd></div>`).join('')}
        <div class="results-earned"><dt>${this.t("RECOMPENSA")}</dt><dd>${this.currencyMarkup(earned)}</dd></div>
      </dl>
      ${moves ? `<section class="results-build"><h2>${this.t('Golpes da partida')}</h2><ul>${moves}</ul></section>` : ''}
      <div class="results-actions">
        <button id="retry" class="results-retry"><img src="${this.api.uiSprite('item-poke-ball')}" alt="">${this.t(STRINGS.retry)}</button>
        <button id="menu">${this.t(STRINGS.menu)}</button>
      </div>
    </main>`;
    const retry = this.ui.querySelector<HTMLButtonElement>('#retry');
    retry?.addEventListener('click', () => this.start());
    retry?.focus({ preventScroll: true });
    this.ui.querySelector('#menu')?.addEventListener('click', () => this.showMenu());
  }
  render(ctx:CanvasRenderingContext2D):void{
    ctx.setTransform(1,0,0,1,0,0);
    const { width, height, backdrop, shade } = this.getViewportPaint(ctx);
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    this.camera.begin(ctx,this.canvas.width,this.canvas.height);
    this.world.draw(ctx,this.camera.x,this.camera.y);
    this.world.drawAtmosphere(ctx,this.camera.x,this.camera.y,this.visualTime);
    const scale = Math.min(width / this.camera.width, height / this.camera.height);
    const halfWidth = width / (2 * scale);
    const halfHeight = height / (2 * scale);
    if (this.state !== 'MENU') {
      const { x, y } = this.camera;
      const margin = 80 + this.camera.shake;
      const berry = this.api.get('item-oran-berry');
      this.worldObjects.visitVisible(x - halfWidth - margin, y - halfHeight - margin,
        x + halfWidth + margin, y + halfHeight + margin,
        (object, spent) => drawWorldObject(ctx, object, spent, berry));
    }
    for (const attack of this.bossAttacks.attacks) drawBossAttack(ctx, attack);
    this.drawPickups(ctx, this.pickups.items);
    this.drawPickups(ctx, this.capturePickups.items);
    for (const shot of this.weapons.projectiles.items) {
      if (!shot.active) continue;
      const margin = shot.radius * 2 + 65 + this.camera.shake;
      if (Math.abs(shot.x - this.camera.x) <= halfWidth + margin &&
          Math.abs(shot.y - this.camera.y) <= halfHeight + margin) {
        this.skillRenderer.draw(ctx, shot, this.visualTime, this.save.data.options.effectShadows);
      }
    }
    for(const enemy of this.waves.enemies.items){
      if(!enemy.active||!this.camera.visible(enemy.x,enemy.y))continue;
      if (enemy.boss || enemy.shiny || enemy.statusTimer > 0) this.drawEnemyEffects(ctx, enemy);
      this.sprites.draw(ctx,this.api.get(`${enemy.shiny?'shiny-':''}pokemon-${enemy.definitionId}`),enemy.x,enemy.y,enemy.radius*(enemy.boss?2.8:2.5),enemy.x<this.player.x?-1:1,this.visualTime,enemy.flash,{moving:true,boss:enemy.boss,shiny:enemy.shiny,spawn:enemy.age});
      if (enemy.captureTarget) {
        const marker = this.api.get('item-great-ball');
        this.sprites.draw(ctx, marker, enemy.x, enemy.y - enemy.radius * 2.8, 14);
      }
    }
    for (const shot of this.enemyShots.projectiles.items) {
      if (!shot.active || !this.camera.visible(shot.x, shot.y)) continue;
      ctx.fillStyle = shot.color;
      ctx.strokeStyle = '#271b3c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(shot.x, shot.y, shot.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5db';
      ctx.fillRect(shot.x - 2, shot.y - 2, 4, 4);
    }
    if (this.evolution) {
      const progress = 1 - this.evolution.remaining / EVOLUTION_SECONDS;
      ctx.fillStyle = `rgba(13, 22, 39, ${Math.sin(progress * Math.PI) * .45})`;
      ctx.fillRect(this.camera.x - halfWidth - 16, this.camera.y - halfHeight - 16, 2 * halfWidth + 32, 2 * halfHeight + 32);
      drawEvolutionEnergy(ctx, this.player.x, this.player.y, progress);
    }
    this.drawPlayer(ctx);
    if (this.state === 'PLAYING' && this.worldRewardIcon && this.camera.visible(this.worldRewardIcon.x, this.worldRewardIcon.y)) {
      this.drawWorldRewardIcon(ctx, this.worldRewardIcon);
    }
    const particleMargin = 96 + 16 / scale + this.camera.shake;
    this.particles.draw(ctx, this.camera.x - halfWidth - particleMargin, this.camera.y - halfHeight - particleMargin,
      this.camera.x + halfWidth + particleMargin, this.camera.y + halfHeight + particleMargin, this.save.data.options.effectShadows);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    if (this.player.hurtTime > 0 && this.state !== 'MENU' && this.state !== 'VICTORY') {
      ctx.strokeStyle = `rgba(227,61,53,${this.player.hurtTime / HURT_SECONDS * .73})`;
      ctx.lineWidth = Math.max(8, Math.min(width, height) * .035);
      ctx.strokeRect(0, 0, width, height);
    }
    if (this.state === 'PLAYING' && this.banner > 0 && !this.evolution) {
      this.drawNotice(ctx, width, height, Math.max(scale, width / 960));
    }
    this.input.draw(ctx);
  }
  private drawWorldRewardIcon(ctx: CanvasRenderingContext2D, reward: WorldRewardIcon): void {
    const { x, y, kind, remaining } = reward;
    const icon = this.api.get(`item-${PICKUP_SPRITES[kind]}`);
    const label = kind === 'gold' ? `+${reward.value}` : '';
    const size = kind === 'gold' ? 15 : 24;
    const lift = (1 - remaining / WORLD_REWARD_ICON_SECONDS) * 24;
    const centerY = y - 34 - lift;

    ctx.save();
    ctx.globalAlpha = Math.min(1, remaining * 4);
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    const iconWidth = icon ? size + (label ? 4 : 0) : 0;
    const labelWidth = label ? ctx.measureText(label).width : 0;
    const left = x - (iconWidth + labelWidth) / 2;
    if (icon) {
      const { crop } = icon;
      ctx.drawImage(icon.source, crop.x, crop.y, crop.width, crop.height, left, centerY - size / 2, size, size);
    }
    if (label) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#203d30';
      ctx.fillStyle = '#ffe477';
      ctx.strokeText(label, left + iconWidth, centerY);
      ctx.fillText(label, left + iconWidth, centerY);
    }
    ctx.restore();
  }

  private drawPickups(ctx: CanvasRenderingContext2D, items: readonly Pickup[]): void {
    for (const p of items) {
      if (!p.active || !this.camera.visible(p.x, p.y)) continue;
      const key = PICKUP_SPRITES[p.kind];
      const pulse = 1 + Math.sin(this.visualTime * 5 + p.x) * .08;
      const size = p.kind === 'xp' || p.kind === 'gold' || p.kind === 'berry' ? 15 : 25;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = p.kind === 'capture' ? .34 : .18;
      ctx.fillStyle = p.kind === 'capture' ? '#75a7ff' : p.kind === 'rare-candy' ? '#f7a1f1' : p.kind === 'xp' ? '#8dd7ff' : '#ffe477';
      ctx.beginPath();
      ctx.arc(p.x, p.y - size * .36, size * .72 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.sprites.draw(ctx, this.api.get(`item-${key}`), p.x, p.y, size * pulse, 1, this.visualTime, 0, { spawn: p.age });
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const { player, evolution } = this;
    const progress = evolution ? 1 - evolution.remaining / EVOLUTION_SECONDS : 0;
    const previous = evolution && progress < EVOLUTION_REVEAL ? evolution : undefined;
    const stage = previous?.previousStage ?? this.currentStage;
    const id = previous?.previousId ?? player.pokemonId;
    const silhouette = evolution ? Math.max(0, 1 - Math.abs(progress - EVOLUTION_REVEAL) * (previous ? 2.4 : 5)) : 0;
    const lift = evolution ? Math.sin(progress * Math.PI) * 12 : 0;
    const moving = !evolution && Math.abs(this.input.x) + Math.abs(this.input.y) > .12;
    this.sprites.draw(ctx, this.api.get(`pokemon-${id}`), player.x, player.y - lift, 58 + stage * 7, player.facing,
      this.visualTime, player.hurtTime * .7, { moving, attack: evolution ? 0 : player.attackPulse,
        hurt: player.hurtTime > 0, silhouette });
  }

  private drawNotice(ctx: CanvasRenderingContext2D, width: number, height: number, scale: number): void {
    ctx.save();
    const visibility = Math.min(1, this.banner * 4, (3 - this.banner) * 8);
    ctx.globalAlpha = visibility;
    ctx.translate(width / 2, height * .22 + (1 - visibility) * 8 * scale);
    ctx.scale(scale, scale);
    const nameFont = 'bold 24px Trebuchet MS, sans-serif';
    const labelFont = 'bold 14px Trebuchet MS, sans-serif';
    ctx.font = labelFont;
    const labelWidth = ctx.measureText(this.noticeLabel).width;
    ctx.font = nameFont;
    const left = -(64 + Math.max(labelWidth, ctx.measureText(this.bannerText).width)) / 2;
    this.sprites.draw(ctx, this.api.get(this.noticeSprite), left + 26, 19, 36);
    ctx.strokeStyle = '#172d25';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const textX = left + 64;
    const nameY = this.noticeLabel ? 9 : 0;
    ctx.fillStyle = '#fff8e3';
    ctx.strokeText(this.bannerText, textX, nameY);
    ctx.fillText(this.bannerText, textX, nameY);
    if (this.noticeLabel) {
      ctx.font = labelFont;
      ctx.fillStyle = '#ffe17a';
      ctx.strokeText(this.noticeLabel, textX, -13);
      ctx.fillText(this.noticeLabel, textX, -13);
    }
    ctx.restore();
  }
  private drawEnemyEffects(ctx:CanvasRenderingContext2D,enemy:Enemy):void{ctx.save();ctx.translate(enemy.x,enemy.y-enemy.radius*.55);if(enemy.boss){ctx.globalAlpha=.18+Math.sin(this.visualTime*3)*.06;ctx.strokeStyle=enemy.definitionId===150?'#d98cff':'#ff665f';ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(0,0,enemy.radius*1.75+Math.sin(this.visualTime*2)*4,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}if(enemy.shiny){ctx.fillStyle='#ffe86b';for(let i=0;i<3;i++){const angle=this.visualTime*1.8+i*Math.PI*2/3;const x=Math.cos(angle)*enemy.radius*1.35;const y=Math.sin(angle)*enemy.radius*.75;ctx.globalAlpha=.7;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillRect(-2,-2,4,4);ctx.restore();}}if(enemy.statusTimer>0){const electric=enemy.statusSlow===0;ctx.globalAlpha=Math.min(1,enemy.statusTimer*2)*.75;ctx.strokeStyle=electric?'#ffe34d':'#8ceaff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,enemy.radius*.5,enemy.radius*1.05,enemy.radius*.32,0,0,Math.PI*2);ctx.stroke();for(let i=0;i<3;i++){const angle=this.visualTime*5+i*2.1;ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(Math.cos(angle)*enemy.radius-1,Math.sin(angle)*enemy.radius*.55-1,3,3);}}ctx.restore();}
  private viewportPaint?: { width: number; height: number; backdrop: CanvasGradient; shade: CanvasGradient };

  private getViewportPaint(ctx: CanvasRenderingContext2D) {
    const { width, height } = this.canvas;
    const cached = this.viewportPaint;
    if (cached?.width === width && cached.height === height) return cached;
    const backdrop = ctx.createLinearGradient(0, 0, 0, height);
    backdrop.addColorStop(0, '#132b31');
    backdrop.addColorStop(1, '#07171a');
    const shade = ctx.createRadialGradient(width * .5, height * .46, height * .24, width * .5, height * .5, width * .72);
    shade.addColorStop(0, 'rgba(4,12,18,0)');
    shade.addColorStop(1, 'rgba(2,10,16,.38)');
    this.viewportPaint = { width, height, backdrop, shade };
    return this.viewportPaint;
  }
  pauseFromBlur():void{if(this.state==='PLAYING')this.togglePause();}
  debug(action:number):void{if(action===1)this.debugVisible=!this.debugVisible;if(action===2)this.invincible=!this.invincible;if(action===3)this.time=Math.min(1199,this.time+60);if(action===4&&this.state==='PLAYING'&&!this.evolution){this.player.level++;this.pendingLevels++;this.checkEvolution();this.updateHud();this.openLevelUp();}if(action===5)this.boss=this.waves.nextBoss(this.time,this.player.x,this.player.y);if(action===6)this.spawnPickup(this.player.x+30,this.player.y,'chest',3);}
  private togglePause(): void {
    if (this.state === 'PAUSED') {
      if (this.ui.querySelector('#pause-options')) {
        this.showPause('pause-options-button');
        return;
      }
      this.state = 'PLAYING';
      this.renderHud();
      this.ui.querySelector<HTMLButtonElement>('#pauseButton')?.focus({ preventScroll: true });
      return;
    }
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.ui.querySelector('.hud')?.setAttribute('inert', '');
    this.showPause();
  }

  private showPause(focus = 'resume'): void {
    this.ui.querySelector('#pause-options')?.remove();
    const form = this.selectedStarter.line[this.currentStage]!;
    const stats = [
      [this.t(STRINGS.level), this.player.level],
      [this.t(STRINGS.kills), this.player.kills],
    ] as const;
    const hp = Math.max(0, this.player.hp);
    const maxHp = this.player.stats.maxHp;
    const hpPercent = Math.min(100, Math.round(hp / maxHp * 100));
    this.ui.insertAdjacentHTML('beforeend', `<section id="pause" class="panel modal pause-screen" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <header class="pause-top">
        <h2 id="pause-title">${this.t(STRINGS.paused)}</h2>
        <span class="pause-clock"><small>${this.t(STRINGS.time)}</small><strong>${this.formatTime(this.time)}</strong></span>
      </header>
      <div class="pause-body">
        <div class="pause-profile" style="--partner-color:${STARTER_ROLES[this.selectedStarter.id]?.accent ?? '#7bb683'}">
          <div class="pause-portrait"><img src="${this.api.uiSprite(`pokemon-${form.id}`)}" alt=""></div>
          <div class="pause-profile-info">
            <strong class="pause-name">${form.name}</strong>
            <div class="pause-health" data-hp="${hpPercent > 50 ? 'high' : hpPercent > 20 ? 'medium' : 'low'}">
              <b>HP</b>
              <progress value="${hpPercent}" max="100" aria-label="HP"></progress>
              <span>${this.player.displayedHp} / ${this.player.displayedMaxHp}</span>
            </div>
            <dl class="pause-metrics">
              ${stats.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
              <div><dt>${this.t(STRINGS.coins)}</dt><dd>${this.currencyMarkup(this.player.gold)}</dd></div>
            </dl>
          </div>
        </div>
        <div class="pause-controls">
          <button id="resume" class="pause-command pause-command--resume"><span class="pause-command-icon"><i aria-hidden="true"></i></span>${this.t(STRINGS.resume)}</button>
          <button id="pause-options-button" class="pause-command"><span class="pause-command-icon"><img src="${this.api.uiSprite('item-dowsing-machine')}" alt=""></span>${this.t(STRINGS.options)}</button>
          <button id="abandon" class="pause-command pause-command--abandon"><span class="pause-command-icon">${menuIcon('exit')}</span>${this.t(STRINGS.abandon)}</button>
        </div>
      </div>
      <small class="pause-help">${this.t('ESC ou P para continuar')}</small>
    </section>`);
    this.ui.querySelector('#resume')?.addEventListener('click', () => this.togglePause());
    this.ui.querySelector('#pause-options-button')?.addEventListener('click', () => this.showOptions(false, true));
    this.ui.querySelector('#abandon')?.addEventListener('click', () => this.showMenu());
    this.ui.querySelector<HTMLButtonElement>(`#${focus}`)?.focus({ preventScroll: true });
  }
  private toggleMute(): void {
    this.save.data.options.muted = this.audio.toggle();
    this.save.save();
    this.ui.querySelector('#muteButton')?.setAttribute('aria-pressed', String(this.audio.muted));
    const muted = this.ui.querySelector<HTMLInputElement>('#muted');
    if (muted) muted.checked = this.audio.muted;
  }
  private showMart(focusId?: string): void {
    const { data } = this.save;
    this.ui.innerHTML = `<main class="panel collection-screen mart-screen">
      <header class="screen-header">
        <button id="back" class="back-button">‹ ${this.t(STRINGS.back)}</button>
        <div class="mart-heading"><img src="${this.api.uiSprite('item-coin-case')}" alt=""><div>
          <h2>${this.t(STRINGS.mart)}</h2><p>${this.t('Melhorias permanentes')}</p>
        </div></div>
        <strong class="wallet"><small>${this.t(STRINGS.coins)}</small>${this.currencyMarkup(data.coins)}</strong>
      </header>
      <div class="shop-list">${SHOP_UPGRADES.map((item, index) => {
        const level = shopLevel(item, data.upgrades[item.id]);
        const cost = shopCost(item.baseCost, level);
        const maxed = level >= item.maxLevel;
        return `<button data-buy="${item.id}" style="--delay:${index * 25}ms" ${maxed ? 'disabled' : ''}>
          <span class="shop-icon"><img src="${this.api.uiSprite(`item-${item.sprite}`)}" alt=""></span>
          <span class="shop-copy"><strong>${this.t(item.name)}</strong><small>${this.t(item.description)}</small>
            <i>${Array.from({ length: item.maxLevel }, (_, dot) => `<b class="${dot < level ? 'filled' : ''}"></b>`).join('')}</i>
          </span>
          <span class="shop-price">${maxed ? this.t('MÁXIMO') : this.currencyMarkup(cost)}</span>
        </button>`;
      }).join('')}</div>
      <div class="actions"><button id="refund">↺ ${this.t('Reembolsar tudo')}</button></div>
    </main>`;
    this.ui.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach(button => {
      button.addEventListener('click', () => {
        const item = SHOP_UPGRADES.find(candidate => candidate.id === button.dataset.buy);
        if (!item) return;
        const level = shopLevel(item, data.upgrades[item.id]);
        const cost = shopCost(item.baseCost, level);
        if (level >= item.maxLevel || data.coins < cost) return;
        data.coins -= cost;
        data.upgrades[item.id] = level + 1;
        this.save.save();
        this.showMart(item.id);
      });
    });
    if (focusId) this.ui.querySelector<HTMLButtonElement>(`[data-buy="${focusId}"]:enabled`)?.focus();
    this.ui.querySelector('#refund')?.addEventListener('click', () => {
      this.save.resetUpgrades();
      this.showMart();
    });
    this.ui.querySelector('#back')?.addEventListener('click', () => this.showMenu());
  }
  private showPokedex(regionId = 'kanto', focusRegion = false): void {
    const data = this.save.data;
    const region = REGIONS.find(item => item.id === regionId) ?? REGIONS[0]!;
    const entries = region.species.map(enemy => ({
      enemy,
      record: region.available ? data.pokedex[String(enemy.id)] : undefined,
    }));
    const found = entries.filter(({ record }) => record?.seen).length;
    const stats = [
      { label: this.t('PARTIDAS'), value: data.stats.runs, sprite: 'poke-ball', accent: 'blue' },
      { label: this.t('VITÓRIAS'), value: data.stats.wins, sprite: 'star-piece', accent: 'gold' },
      { label: this.t('ABATES'), value: data.stats.kills, sprite: 'muscle-band', accent: 'red' },
    ] as const;
    this.ui.innerHTML = `<main class="panel collection-screen dex-screen">
      <header class="screen-header">
        <button id="back" class="back-button">‹ ${this.t(STRINGS.back)}</button>
        <div class="dex-heading"><img src="${this.api.uiSprite('item-poke-radar')}" alt=""><h2>${this.t(STRINGS.pokedex)}</h2></div>
        <div class="dex-discovery">
          <strong>${found} / ${entries.length}</strong>
          <progress value="${found}" max="${entries.length}" aria-label="${this.t('espécies catalogadas')}"></progress>
          <small>${this.t('espécies catalogadas')}</small>
        </div>
      </header>
      <dl class="dex-records">${stats.map(({ label, value, sprite, accent }) => `<div data-accent="${accent}">
        <img src="${this.api.uiSprite(`item-${sprite}`)}" alt="">
        <dt>${label}</dt><dd>${value.toLocaleString(data.options.language)}</dd>
      </div>`).join('')}</dl>
      <div class="dex-region">
        <label for="dex-region">${this.t('Região')}</label>
        <select id="dex-region">${REGIONS.map(item => `<option value="${item.id}" ${item.id === region.id ? 'selected' : ''}>${item.name}</option>`).join('')}</select>
        ${region.available ? '' : `<small>${this.t('Em breve')}</small>`}
      </div>
      <div class="dex-grid">${entries.map(({ enemy, record }) => `<article class="dex-entry ${record?.seen ? 'known' : 'unknown'}">
        <span class="dex-number">#${String(enemy.id).padStart(3, '0')}</span>
        <span class="dex-art"><img src="${region.available
          ? this.api.uiSprite(`pokemon-${enemy.id}`)
          : PokeApiService.pokemonRequest(enemy.id, enemy.name).url}" loading="lazy" alt=""></span>
        <strong>${record?.seen ? enemy.name : '???'}</strong>
        <small>${record?.seen ? `${record.kills} ${this.t('abates')}` : this.t('Não descoberto')}</small>
        ${record?.seen ? this.captureStatusMarkup(enemy.id) : ''}
      </article>`).join('')}</div>
    </main>`;
    this.ui.querySelector('#back')?.addEventListener('click', () => this.showMenu());
    const select = this.ui.querySelector<HTMLSelectElement>('#dex-region');
    select?.addEventListener('change', () => this.showPokedex(select.value, true));
    if (focusRegion) select?.focus({ preventScroll: true });
    if (!region.available) {
      this.ui.querySelectorAll<HTMLImageElement>('.dex-art img').forEach(img => {
        img.addEventListener('error', () => {
          const fallback = this.api.uiSprite('item-poke-ball');
          if (fallback) img.src = fallback;
        }, { once: true });
      });
    }
  }
  private captureStatusMarkup(id: number): string {
    const target = CAPTURE_STARTERS.find(starter => starter.line[0]!.id === id);
    if (!target) return '';
    const caught = this.save.data.unlockedStarters.includes(target.id);
    return `<small class="dex-capture-status">${this.t(caught ? 'Capturado' : 'Capturável')}</small>`;
  }

  private showDailyMissions(): void {
    const daily = this.save.dailyProgress();
    this.save.flushDaily();
    const missions = dailyMissions(daily.day);
    this.ui.innerHTML = `<main class="panel collection-screen daily-screen">
      <header class="screen-header">
        <button id="back" class="back-button">‹ ${this.t(STRINGS.back)}</button>
        <div class="mart-heading"><img src="${this.api.uiSprite('item-star-piece')}" alt="">
          <div><h2>${this.t('Missões diárias')}</h2><p>${this.t('As missões renovam à meia-noite, no horário local.')}</p></div>
        </div>
        <div class="wallet">${this.currencyMarkup(this.save.data.coins)}</div>
      </header>
      <div class="daily-list">${missions.map(mission => {
        const progress = daily.progress[mission.id];
        const claimed = daily.claimed.includes(mission.id);
        const ready = progress >= mission.target;
        const format = (value: number): string => mission.id === 'survival' ? this.formatTime(value) : String(value);
        return `<article class="daily-mission">
          <div class="daily-objective">
            <strong id="daily-${mission.id}-title">${this.t(mission.label)}</strong>
            <small>${format(progress)} / ${format(mission.target)}</small>
            <progress aria-labelledby="daily-${mission.id}-title" value="${progress}" max="${mission.target}"></progress>
          </div>
          <div class="daily-payment">${this.currencyMarkup(mission.reward)}
            <button id="daily-${mission.id}-claim" ${claimed || !ready ? 'disabled' : ''}>${this.t(claimed ? 'Resgatado' : 'Resgatar')}</button>
          </div>
        </article>`;
      }).join('')}</div>
    </main>`;
    for (const mission of missions) {
      this.ui.querySelector(`#daily-${mission.id}-claim`)?.addEventListener('click', () => {
        this.save.claimDaily(mission.id, daily.day);
        this.showDailyMissions();
      });
    }
    this.ui.querySelector('#back')?.addEventListener('click', () => this.showMenu());
  }
  private showOptions(focusLanguage = false, fromPause = false): void {
    const options = this.save.data.options;
    const settings = [
      { key: 'muted', icon: 'sound', label: 'Silenciar áudio', hint: 'Desativa música e efeitos sonoros' },
      { key: 'reducedShake', icon: 'shake', label: 'Reduzir tremor de tela', hint: 'Suaviza impactos e golpes poderosos' },
      { key: 'touchVibration', icon: 'vibration', label: 'Vibração no toque', hint: 'Feedback tátil em dispositivos compatíveis' },
    ] as const;
    const languages = Object.entries(LANGUAGES).map(([code, label]) =>
      `<option value="${code}" ${options.language === code ? 'selected' : ''}>${label}</option>`).join('');
    const resolutions = ([
      ['auto', 'Automática (até 2×)'],
      ['standard', 'Padrão (1×)'],
      ['low', 'Baixa (0,75×)'],
    ] as const).map(([value, label]) => `<option value="${value}" ${options.renderResolution === value ? 'selected' : ''}>${this.t(label)}</option>`).join('');
    const contents = `
      <header class="screen-header">
        <img class="settings-emblem" src="${this.api.uiSprite('item-dowsing-machine')}" alt="">
        <div><span class="eyebrow">${this.t('CENTRAL DO TREINADOR')}</span><h2 id="options-title">${this.t(STRINGS.options)}</h2>
        <p>${this.t('Ajuste a experiência ao seu estilo.')}</p></div>
        <button id="back" class="back-button">‹ ${this.t(STRINGS.back)}</button>
      </header>
      <div class="settings-list">
        <label><span>${menuIcon('language')}<strong>${this.t('Idioma')}</strong>
        <small id="language-hint">${this.t('Idioma dos menus e da partida')}</small></span>
        <select id="language" aria-label="${this.t('Idioma')}" aria-describedby="language-hint">${languages}</select></label>
        ${settings.map(({ key, icon, label, hint }) => `<label>
          <span>${menuIcon(icon)}<strong>${this.t(label)}</strong><small>${this.t(hint)}</small></span>
          <input id="${key}" type="checkbox" ${options[key] ? 'checked' : ''}>
          <i aria-hidden="true" data-on="${this.t('SIM')}" data-off="${this.t('NÃO')}"></i>
        </label>`).join('')}
      </div>
      <div class="video-settings" role="region" aria-labelledby="video-settings-title">
        <h3 id="video-settings-title">${this.t('Vídeo')}</h3>
        <div class="settings-list">
          <label><span><strong id="resolution-label">${this.t('Resolução interna')}</strong>
            <small id="resolution-hint">${this.t('Reduz o número de pixels desenhados no campo de batalha.')}</small></span>
            <select id="render-resolution" aria-labelledby="resolution-label" aria-describedby="resolution-hint">${resolutions}</select>
          </label>
          <label><span><strong id="effect-shadows-label">${this.t('Sombras suaves dos efeitos')}</strong>
            <small id="effect-shadows-hint">${this.t('Desative para melhorar o FPS em combates cheios.')}</small></span>
            <input id="effect-shadows" type="checkbox" aria-labelledby="effect-shadows-label" aria-describedby="effect-shadows-hint" ${options.effectShadows ? 'checked' : ''}>
            <i aria-hidden="true" data-on="${this.t('SIM')}" data-off="${this.t('NÃO')}"></i>
          </label>
        </div>
      </div>`;
    if (fromPause) {
      this.ui.querySelector('#pause')?.remove();
      this.ui.querySelector('#pause-options')?.remove();
      this.ui.insertAdjacentHTML('beforeend', `<section id="pause-options" class="panel modal settings-screen" role="dialog" aria-modal="true" aria-labelledby="options-title">${contents}</section>`);
    } else {
      this.ui.innerHTML = `<main class="panel settings-screen">${contents}</main>`;
    }
    for (const { key } of settings) {
      const input = this.ui.querySelector<HTMLInputElement>(`#${key}`);
      input?.addEventListener('change', () => {
        options[key] = input.checked;
        this.audio.muted = options.muted;
        this.save.save();
      });
    }
    const applyVideoSettings = (): void => {
      this.save.save();
      if (fromPause) {
        const context = this.canvas.getContext('2d');
        if (context) this.render(context);
      }
    };
    const resolution = this.ui.querySelector<HTMLSelectElement>('#render-resolution');
    resolution?.addEventListener('change', () => {
      options.renderResolution = normalizeRenderResolution(resolution.value);
      this.resize();
      applyVideoSettings();
    });
    const shadows = this.ui.querySelector<HTMLInputElement>('#effect-shadows');
    shadows?.addEventListener('change', () => {
      options.effectShadows = shadows.checked;
      applyVideoSettings();
    });
    const select = this.ui.querySelector<HTMLSelectElement>('#language');
    select?.addEventListener('change', () => {
      options.language = normalizeLanguage(select.value);
      this.applyLanguage();
      this.save.save();
      this.showOptions(true, fromPause);
    });
    if (focusLanguage) select?.focus();
    const back = this.ui.querySelector<HTMLButtonElement>('#back');
    back?.addEventListener('click', () => fromPause ? this.showPause('pause-options-button') : this.showMenu());
    if (fromPause && !focusLanguage) back?.focus({ preventScroll: true });
  }
  private applyShop():void{const u=this.save.data.upgrades;this.player.stats.maxHp*=1+(u.vigor??0)*.05;this.player.hp=this.player.stats.maxHp;this.player.stats.damageMult+=(u.power??0)*.04;this.player.stats.moveSpeed*=1+(u.agility??0)*.03;this.player.stats.pickupRadius*=1+(u['pocket-magnet']??0)*.1;this.player.stats.xpMult+=(u.growth??0)*.04;this.player.stats.luck+=(u.luck??0)*.03;this.player.stats.goldMult+=(u.wallet??0)*.05;}
  private showNotice(text: string, sprite: string, label = ''): void {
    this.bannerText = text;
    this.noticeSprite = sprite;
    this.noticeLabel = label;
    this.banner = 3;
  }
  private renderHud(): void {
    this.ui.innerHTML = this.hud();
    this.interactionLabel = '';
    this.ui.querySelector('#world-interact')?.addEventListener('click', () => {
      if (this.state === 'PLAYING') this.input.interactPressed = true;
    });
    this.updateHud();
    this.updateBuildHud();
    this.ui.querySelector('#pauseButton')?.addEventListener('click', () => this.togglePause());
    this.ui.querySelector('#muteButton')?.addEventListener('click', () => this.toggleMute());
  }
  private hud():string{return `<div class="hud"><div class="xp"><span>XP</span><div><i id="xpfill"></i></div><b id="level">${this.t("NV.")} 1</b></div><div class="hud-top"><span id="kills"><small>${this.t("ABATES")}</small>0</span><strong id="timer">00:00</strong><span id="coins"><small>POKÉDOLLARS</small><img src="${this.api.uiSprite('item-big-nugget')}" alt=""><b id="coinvalue">0</b></span></div><div id="bossbar" class="bossbar" hidden><span>⚠ ${this.t("Chefe")}</span><strong id="bossname"></strong><div><i id="bossfill"></i></div></div><button id="world-interact" class="world-interaction" type="button" aria-keyshortcuts="E" hidden></button><div id="slots" class="slots"></div><div class="hud-actions"><button id="muteButton" class="mute" aria-label="${this.t("Silenciar áudio")}" aria-pressed="${this.audio.muted}" title="${this.t("Silenciar áudio")} (M)">${menuIcon("sound")}</button><button id="pauseButton" aria-label="${this.t(STRINGS.paused)}" title="${this.t(STRINGS.paused)} (Esc)"><i class="hud-pause-icon" aria-hidden="true"></i></button></div><div class="player-status"><span class="portrait"><img id="playerportrait" src="${this.api.uiSprite(`pokemon-${this.player.pokemonId}`)}" alt=""></span><div><strong id="playername">${this.selectedStarter.line[this.currentStage]!.name}</strong><span class="hp"><i id="hpfill"></i></span><small><b id="hptext">${this.player.displayedHp}</b> / <span id="hpmax">${this.player.displayedMaxHp}</span> HP</small></div></div><div id="debug" class="debug"></div></div>`;}
  private updateHud(): void {
    const setText = (selector: string, value: string): void => {
      const element = this.ui.querySelector(selector);
      if (element && element.textContent !== value) element.textContent = value;
    };
    const setWidth = (selector: string, fraction: number): void => {
      const element = this.ui.querySelector<HTMLElement>(selector);
      if (!element) return;
      const width = `${Math.max(0, fraction * 100)}%`;
      if (element.style.width !== width) element.style.width = width;
    };
    setText('#timer', this.formatTime(this.time));
    setText('#level', `${this.t('NV.')} ${this.player.level}`);
    setText('#kills', `${this.t('ABATES')} ${this.player.kills}`);
    setText('#coinvalue', String(this.player.gold));
    setText('#hpmax', String(this.player.displayedMaxHp));
    setText('#hptext', String(this.player.displayedHp));
    setWidth('#hpfill', this.player.hp / this.player.stats.maxHp);
    setWidth('#xpfill', this.player.xp / xpToNext(this.player.level));

    const bossbar = this.ui.querySelector<HTMLElement>('#bossbar');
    const boss = this.boss?.active ? this.boss : undefined;
    if (bossbar && bossbar.hidden === !!boss) bossbar.hidden = !boss;
    if (boss) {
      setText('#bossname', enemyById(boss.definitionId).name);
      setWidth('#bossfill', boss.hp / boss.maxHp);
    }

    const debug = this.ui.querySelector<HTMLElement>('#debug');
    if (!debug) return;
    if (debug.hidden === this.debugVisible) debug.hidden = !this.debugVisible;
    if (!this.debugVisible) return;
    const status = `FPS ${this.lastFps} | ${this.t('inimigos')} ${this.waves.enemies.activeCount} | ${this.t('projéteis')} ${this.weapons.projectiles.activeCount} | pickups ${this.pickups.activeCount} | ${this.t('partículas')} ${this.particles.pool.activeCount}${this.invincible ? ` | ${this.t('INVENCÍVEL')}` : ''}`;
    if (debug.textContent !== status) debug.textContent = status;
  }
  private updateBuildHud(): void {
    const slots = this.ui.querySelector('#slots');
    if (!slots) return;
    const empty = `<span class="empty-slot" aria-label="${this.t('Espaço vazio')}"></span>`;
    const weapons = Array.from({ length: this.runCapacity.moves }, (_, index) => {
      const slot = this.weapons.slots[index];
      if (!slot) return empty;
      const weapon = WEAPONS.find(item => item.id === slot.id);
      if (!weapon) return empty;
      const name = this.t(slot.evolved ? weapon.evolvedName : weapon.name);
      const color = TYPE_UI[weapon.type]?.color ?? TYPE_UI.normal!.color;
      return `<span style="--slot:${color}" title="${name}"><img src="${this.api.uiSprite(`type-${weapon.type}`)}" alt="${name}"><b>${slot.evolved ? '★' : slot.level}</b></span>`;
    }).join('');
    const items = Array.from({ length: this.runCapacity.items }, (_, index) => {
      const slot = this.passives[index];
      if (!slot) return empty;
      const item = PASSIVES.find(candidate => candidate.id === slot.id);
      if (!item) return empty;
      return `<span title="${this.t(item.name)}"><img src="${this.api.uiSprite(`item-${item.slug}`)}" alt="${this.t(item.name)}"><b>${slot.level}</b></span>`;
    }).join('');
    slots.innerHTML = `<div class="weapon-slots" role="group" aria-label="${this.t('Golpes')}">${weapons}</div>
      <div class="passive-slots" role="group" aria-label="${this.t('Itens')}">${items}</div>`;
  }
  private formatTime(seconds:number):string{return `${Math.floor(seconds/60).toString().padStart(2,'0')}:${Math.floor(seconds%60).toString().padStart(2,'0')}`;}
  private resize(): void {
    const resolution = this.save.data.options.renderResolution;
    const scale = resolution === 'low' ? .75 : resolution === 'standard' ? 1 : Math.min(devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(innerWidth * scale));
    const height = Math.max(1, Math.round(innerHeight * scale));
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
    this.canvas.style.width = `${innerWidth}px`;
    this.canvas.style.height = `${innerHeight}px`;
    const ctx = this.canvas.getContext('2d');
    if (ctx) ctx.imageSmoothingEnabled = false;
  }
}
