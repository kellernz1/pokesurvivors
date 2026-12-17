# PokéSurvivors

**Version 0.0.24**

PokéSurvivors is a 2D action roguelite for the browser inspired by the pace of *survivors* games. You control a Pokémon, dodge hordes, and build a loadout that starts with three move slots and four held item slots. Attacks are automatic. To win, defeat Mewtwo at the end of the 20-minute run.

## Getting started

Requires Node.js 18 or later.

```bash
npm install
npm run dev
```

Open the address shown by Vite. The other available scripts are listed below.

- `npm run build` checks types and builds the production version in `dist/`.
- `npm run preview` serves the production build.
- `npm run typecheck` runs TypeScript in strict mode.
- `npm run test` runs the game logic tests with Vitest.

## GitHub Pages

1. In the repository, open **Settings → Pages** and select **GitHub Actions** as the source under **Build and deployment**.
2. Open **Actions → Deploy to GitHub Pages**, select **Run workflow** on the `main` branch, and wait for the deployment to finish.
3. Open the URL shown in the deployment summary or in **Settings → Pages**.

Subsequent pushes to `main` run the tests, build the game, and publish `dist/` automatically.

## Controls

- **Keyboard** — Use WASD or the arrow keys to move, `Esc` or `P` to pause, and `M` to mute.
- **Touch** — Touch and drag on the left half of the screen to use the floating joystick. Tap buttons and cards to confirm.
- **Gamepad** — Use the left stick or D-pad to move and navigate menus. Press A or Cross to confirm, B or Circle to go back, Start or Options to pause, and X or Square to mute. In a focused dropdown, press left or right to change the selected option. Press any button with the game tab focused to let the browser detect your controller.
- **Reward cards** — Click or tap the reward you want, or press its number key.

Under **Options → Video**, choose Auto, Standard, or Low render resolution. You can also turn off soft shadows on attacks, particles, and damage numbers. The settings are available from the pause menu and are saved in your browser.

When an interaction prompt appears, press **E**, **A / Cross** on a controller, or tap the prompt.

## How to play

Oddish, Magnemite, Gastly, and Koffing fire slow projectiles you can dodge. Enemies occasionally drop a Magnet that pulls all uncollected Exp. Candy and Pokédollars toward you.

Break crates to look for Pokédollars or a Magnet. Some crates are empty. Each Oran Berry tree restores up to 30 HP once per run.

Bulbasaur, Charmander, and Squirtle are available from the start. Survive for ten minutes to unlock Pikachu. Exp. Candy grants XP, and the player can keep leveling up throughout the run. Each defeated enemy has a 0.4% chance to drop a Rare Candy, which grants one full level and preserves your accumulated XP. Berries restore HP, and you can spend Pokédollars on permanent upgrades at the Poké Mart. The Pokédex tracks encounters and defeats.

Moves can reach level 8. When a move reaches its maximum level and you have its matching held item in your loadout, the next Poké Ball can evolve it. There are 13 moves and 13 evolved moves. Your Pokémon also evolves at levels 16 and 32, or at level 24 for Pikachu.

At the Poké Mart, buy up to three Move Slot and Held Item Slot upgrades each to reach six move slots and seven held item slots per run. The Extra Reward Choice upgrade raises the number of level-up choices from three to four whenever enough upgrades are available.

Each run starts with one **Reroll** and one **Banish**. The Poké Mart adds charges. Use Reroll in the level-up menu to draw new offers, or select Banish and pick a card to remove its upgrade from the current run's reward pool.

Open **Daily Missions** from the main menu to track defeats, levels gained, and survival time. Claim completed missions for Pokédollars. Progress carries across runs during the same day, and missions reset at local midnight.

Each Kanto run has a 10% chance of a single capture encounter. The game chooses a Pokémon you have yet to catch from Pidgey, Oddish, and Gastly and marks it at a random time between 6:00 and 10:00. Defeat it and collect the Great Ball it leaves behind to unlock it for future runs.

Onix appears at 5:00, Snorlax at 10:00, Gyarados at 15:00, and Mewtwo at 20:00. Minibosses and shiny enemies always drop Poké Balls. Defeat Mewtwo to win the run. If you lose all your HP, the run ends in defeat.

Watch the ground for boss attack warnings. Onix marks three rockfall zones, Snorlax sends out a spreading shockwave, and Gyarados aims a jet of water. Mewtwo cycles between intersecting psychic beams, delayed Future Sight strikes, and a Shadow Ball projectile.

Luck increases the chance of better reward tiers for both moves and items. Luck Incense adds Luck during a run. Razor Claw adds 5 percentage points of critical hit chance per level before rarity bonuses. Razor Fang adds 15 percentage points to the critical damage multiplier per level before rarity bonuses.

Held items can be upgraded to level 10 during a run. When you run out of upgrades, choose a Berry to restore HP or a Magnet to collect the Exp. Candy and Pokédollars on the ground.

## Sprites, network, and offline mode

During the loading screen, the game downloads static PNGs from the official PokéAPI sprite repository. It makes up to six requests at a time, uses timeouts and retries, and automatically crops each sprite to its visible area. The game makes no requests during a run. If the network fails or a sprite cannot load, the game draws a procedural placeholder on the canvas and all gameplay mechanics remain available. The game synthesizes sound and music in real time through the Web Audio API without using audio files.

## Debug mode

Add `?debug=1` to the URL to use these shortcuts.

- `F1` toggles FPS and object pool metrics.
- `F2` toggles invincibility.
- `F3` advances the timer by one minute.
- `F4` gains one level.
- `F5` spawns the next boss.
- `F6` spawns a Poké Ball.

In development, you can also access `window.__game` from the console.

## Project structure

- `src/core` contains the game loop, input, camera, audio, events, object pools, spatial grid, and save persistence.
- `src/api` handles sprite loading and fallbacks.
- `src/data` contains starters, moves, items, enemies, waves, types, shop data, and text.
- `src/entities` contains the player, enemies, projectiles, and pickups.
- `src/systems` contains combat, weapons, waves, progression, and particles.
- `src/graphics` handles the procedural world and sprite rendering.
- `src/ui` contains the HUD, menus, dialogs, and debug panel.
- `tests` covers the spatial grid, data, waves, progression, and save system.

## Design decisions

- Moves share behavior by attack family. Evolved variants increase damage, area, and range while reusing collision logic.
- The infinite map serves as scenery. The game prerenders 512-unit chunks and stores them in a least recently used (LRU) cache.
- Beam, whip, and pulse damage uses an approximate circular hit area. This keeps collisions predictable and inexpensive when hundreds of entities are active.
- The shop refunds a conservative amount per purchased level because the original specification left full refunds of past purchases undefined.
- Optional PokéAPI metadata can load without delaying startup. The game stores required data and all Brazilian Portuguese names locally.
- On small screens, compact slots and essential indicators leave more room for gameplay.

## Credits and notice

Game data and sprites come from [PokéAPI](https://pokeapi.co/) and [PokeAPI/sprites](https://github.com/PokeAPI/sprites).

Nonprofit fan project. Pokémon © Nintendo/Game Freak/Creatures.
