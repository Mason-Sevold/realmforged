import { WORLD_WIDTH, WORLD_HEIGHT, OVERWORLD_WIDTH, TILE_SIZE, DEPTHS } from '../core/GameConfig.js';
import EventBus from '../core/EventBus.js';
import Player from '../entities/Player.js';
import ResourceNode from '../entities/ResourceNode.js';
import DungeonPortal from '../entities/DungeonPortal.js';
import LootChest from '../entities/LootChest.js';
import Slime from '../enemies/Slime.js';
import { RESOURCE_NODES } from '../data/resources.js';
import InventorySystem from '../systems/InventorySystem.js';
import StatSystem from '../systems/StatSystem.js';
import CraftingSystem from '../systems/CraftingSystem.js';
import CombatSystem from '../systems/CombatSystem.js';
import MiningSystem from '../systems/MiningSystem.js';
import SaveManager from '../systems/SaveManager.js';
import FishingSystem from '../systems/FishingSystem.js';
import LootSystem from '../systems/LootSystem.js';
import QuestSystem from '../systems/QuestSystem.js';
import BuildSystem from '../systems/BuildSystem.js';
import MultiplayerSystem from '../systems/MultiplayerSystem.js';
import { getItemDef } from '../data/items.js';

const SPAWN = { x: 1600, y: 2000 };

export default class WorldScene extends Phaser.Scene {
  constructor() { super('WorldScene'); }

  create() {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // The island is built from overlapping irregular land lobes and narrow
    // land bridges rather than one giant ellipse. The result is intentionally
    // closer to a handcrafted adventure-map silhouette: peninsulas, coves,
    // necks, bays, and several large connected regions.
    this.landBlobs = [
      { x: 820, y: 1020, rx: 760, ry: 700 },
      { x: 1320, y: 1880, rx: 940, ry: 900 },
      { x: 2350, y: 700, rx: 650, ry: 520 },
      { x: 2520, y: 1770, rx: 650, ry: 760 },
      { x: 500, y: 2500, rx: 470, ry: 540 },
      { x: 1480, y: 3140, rx: 820, ry: 620 },
      { x: 2660, y: 3160, rx: 500, ry: 650 },
      // Frontier expansion: larger eastern and southern regions.
      { x: 3540, y: 980, rx: 720, ry: 650 },
      { x: 3980, y: 2050, rx: 690, ry: 820 },
      { x: 3610, y: 3480, rx: 760, ry: 760 },
      { x: 2450, y: 4300, rx: 900, ry: 610 },
      { x: 4100, y: 4400, rx: 540, ry: 520 },
    ];
    this.landBridges = [
      { x1: 1420, y1: 1260, x2: 1950, y2: 900, width: 300 },
      { x1: 1850, y1: 1680, x2: 2200, y2: 1600, width: 330 },
      { x1: 880, y1: 2200, x2: 660, y2: 2350, width: 220 },
      { x1: 1370, y1: 2420, x2: 1470, y2: 2710, width: 360 },
      { x1: 2130, y1: 2260, x2: 2450, y2: 2740, width: 250 },
      { x1: 2070, y1: 3160, x2: 2370, y2: 3160, width: 230 },
      { x1: 2950, y1: 1450, x2: 3350, y2: 1150, width: 310 },
      { x1: 3030, y1: 2150, x2: 3650, y2: 2050, width: 330 },
      { x1: 3000, y1: 3300, x2: 3500, y2: 3400, width: 310 },
      { x1: 2200, y1: 3580, x2: 2500, y2: 4020, width: 300 },
      { x1: 3200, y1: 4180, x2: 3720, y2: 4350, width: 260 },
    ];
    this.bayCuts = [
      { x: 1880, y: 590, rx: 310, ry: 390, strength: 1.10 },
      { x: 2320, y: 2200, rx: 390, ry: 560, strength: 1.08 },
      { x: 390, y: 1780, rx: 290, ry: 370, strength: 0.90 },
      { x: 2240, y: 2760, rx: 280, ry: 430, strength: 0.92 },
      { x: 3060, y: 2350, rx: 250, ry: 330, strength: 0.90 },
      { x: 3490, y: 540, rx: 370, ry: 360, strength: 1.02 },
      { x: 4230, y: 1450, rx: 350, ry: 520, strength: 0.98 },
      { x: 3280, y: 2860, rx: 300, ry: 430, strength: 0.94 },
      { x: 3740, y: 3970, rx: 330, ry: 340, strength: 0.90 },
      { x: 2050, y: 4720, rx: 420, ry: 260, strength: 0.88 },
    ];
    this.islets = [
      { x: 300, y: 620, rx: 150, ry: 105, biome: 'highlands', name: 'Northwatch Islet' },
      { x: 3010, y: 1040, rx: 130, ry: 90, biome: 'crystal', name: 'Glassreef Islet' },
      { x: 320, y: 3600, rx: 155, ry: 110, biome: 'ash', name: 'Cinder Islet' },
      { x: 4520, y: 720, rx: 170, ry: 120, biome: 'frost', name: 'Frostcap Isle' },
      { x: 4490, y: 3860, rx: 165, ry: 130, biome: 'marsh', name: 'Mirewatch Isle' },
      { x: 4210, y: 4940, rx: 145, ry: 100, biome: 'frost', name: 'Starfall Isle' },
    ];
    this.crystalCluster = { x: 2530, y: 1550 };
    this.starfallCluster = { x: 4210, y: 4520 };
    this.moonstoneCluster = { x: 3920, y: 920 };

    this._createBiomeCatalog();
    this._renderWorld();
    this._createLandmarks();

    this.inventory = new InventorySystem();
    this.stats = new StatSystem();
    this.crafting = new CraftingSystem(this.inventory);
    this.questSystem = new QuestSystem(this.stats);
    this.saveManager = new SaveManager(this.inventory, this.stats, this.questSystem);
    this.registry.set('inventory', this.inventory);
    this.registry.set('stats', this.stats);
    this.registry.set('crafting', this.crafting);
    this.registry.set('questSystem', this.questSystem);
    this.registry.set('saveManager', this.saveManager);

    EventBus.on('inventory:changed', () => this.stats.syncFromInventory(this.inventory), this);

    this.player = new Player(this, SPAWN.x, SPAWN.y, this.inventory);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.combatSystem = new CombatSystem(this, this.player, this.inventory, this.stats);
    this.miningSystem = new MiningSystem(this, this.player, this.inventory);
    this.fishingSystem = new FishingSystem(this, this.player, this.inventory, (x, y) => this._getTerrainAt(x, y));
    this.lootSystem = new LootSystem(this, this.player, this.inventory, this.stats);
    this.buildSystem = new BuildSystem(this, this.player, this.inventory, () => this.enemies);
    this.registry.set('buildSystem', this.buildSystem);
    this.multiplayerSystem = new MultiplayerSystem(this, this.player, this.inventory);
    this.registry.set('multiplayerSystem', this.multiplayerSystem);

    this.resourceNodes = this.physics.add.group();
    this.enemies = [];
    this.portals = this.physics.add.group();
    this.portalCooldownUntil = 0;

    this._spawnResourceNodes();
    this._buildDungeons();
    this._spawnOverworldEnemies();

    // 10-minute day / 10-minute night survival clock.
    this.dayNight = {
      phase: 'day',
      day: 1,
      night: 0,
      phaseDurationMs: 10 * 60 * 1000,
      phaseStartedAt: this.time.now,
      nextSpawnAt: this.time.now + 4000,
      nightBossSpawned: false,
      variant: 'normal',
    };
    this.nightOverlay = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x06142f, 0)
      .setOrigin(0).setScrollFactor(0).setDepth(88);
    this.scale.on('resize', (gameSize) => this.nightOverlay.setSize(gameSize.width, gameSize.height));
    this._emitDayNightTick(this.time.now, true);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });
    this.input.mouse?.disableContextMenu?.();
    this.input.on('pointerdown', (pointer) => {
      if (pointer.rightButtonDown()) { this.buildSystem.cancel(); return; }
      if (this.buildSystem.handlePointer(pointer, this.cameras.main)) return;
      if (pointer.leftButtonDown()) this._onLeftClick();
    });
    this.input.keyboard.on('keydown-I', () => EventBus.emit('ui:toggle-inventory'));
    this.input.keyboard.on('keydown-M', () => EventBus.emit('ui:toggle-multiplayer'));
    this.input.keyboard.on('keydown-C', () => EventBus.emit('ui:toggle-crafting'));
    this.input.keyboard.on('keydown-F', () => this.fishingSystem.interact());
    this.input.keyboard.on('keydown-B', () => this.buildSystem.toggle());
    this.input.keyboard.on('keydown-Q', () => { if (this.buildSystem.active) this.buildSystem.cycle(-1); });
    this.input.keyboard.on('keydown-E', () => { if (this.buildSystem.active) this.buildSystem.cycle(1); });
    this.input.keyboard.on('keydown-R', () => { if (this.buildSystem.active) this.buildSystem.rotate(); });
    this.input.keyboard.on('keydown-X', () => { if (this.buildSystem.active) this.buildSystem.dismantleNearest(); });

    this.physics.add.collider(this.player, this.resourceNodes);
    this.physics.add.overlap(this.player, this.portals, (_player, portal) => this._usePortal(portal));

    this.isDead = false;
    this.currentAreaKey = null;
    this.deepWaterWarningUntil = 0;
    this.lastNavigablePosition = new Phaser.Math.Vector2(SPAWN.x, SPAWN.y);
    this.lastDungeonSafePosition = new Phaser.Math.Vector2(5300, 650);

    EventBus.on('player:died', this._onPlayerDied, this);
    EventBus.on('fishing:message', (text) => this._showWorldMessage(text), this);
    EventBus.on('boss:world-defeated', ({ name }) => this._showAreaBanner(`${name} DEFEATED`, 'The island grows quieter... for now.', '#ffd36e'), this);
    this.saveManager.load();
    this.stats.syncFromInventory(this.inventory, false);
    this.time.addEvent({ delay: 15000, loop: true, callback: () => this.saveManager.save() });
    this.inventory._emitChanged();
    this.stats.reset();
    EventBus.emit('player:xp-changed', { xp: this.stats.get('xp'), xpToNext: this.stats.get('xpToNext'), level: this.stats.get('level') });

    this._showWorldMessage('Survive the island. B builds defenses. Day and night each last 10 minutes.');
    this._checkAreaTransition(true);
  }

  update(time, delta) {
    if (this.isDead) return;
    this.player.update(this.cursors, this.wasd, this.input.activePointer, this.cameras.main, delta);
    this.stats.tick(delta);
    this.multiplayerSystem.update(time, delta);
    this._updateDayNight(time);
    this.buildSystem.update(time, delta);
    this._applyDungeonBounds();
    this._constrainDeepWater(delta);
    this._applyTerrainEffects();
    this._checkAreaTransition();
    this._checkLandmarks();

    this.enemies = this.enemies.filter((e) => e.active);
    this.combatSystem.update(time, delta, this.enemies);
    const authority = this.multiplayerSystem?.isAuthority?.() ?? true;
    if (authority) {
      this.enemies.forEach((enemy) => {
        const target = this.multiplayerSystem?.connected ? this.multiplayerSystem.getTargetForEnemy(enemy) : { player:this.player, stats:this.stats };
        enemy.updateAI(time, target.player, target.stats);
      });
    } else {
      this.enemies.forEach((enemy) => { enemy.setVelocity(0, 0); enemy.updateHealthBar?.(); });
    }
  }

  _createLandmarks() {
    this.landmarks = [
      { id:'old_quarry', name:'Old Auric Quarry', x:3350, y:1420, radius:92, reward:'gold_ore', amount:2, xp:35, texture:'build_watchtower', tint:0xd0b36b },
      { id:'mire_shrine', name:'Mirefen Shrine', x:4080, y:2740, radius:92, reward:'verdantite', amount:3, xp:45, texture:'dungeon_statue', tint:0x72c96d },
      { id:'frost_observatory', name:'Frostcap Observatory', x:3850, y:980, radius:104, reward:'cobalt_ore', amount:3, xp:55, texture:'build_star_obelisk', tint:0xbfeaff },
      { id:'starfall_crater', name:'Starfall Crater', x:this.starfallCluster.x, y:this.starfallCluster.y, radius:118, reward:'starsteel', amount:1, xp:80, texture:'build_star_obelisk', tint:0xffe982 },
      { id:'southern_camp', name:'Wayfarer Camp', x:2450, y:4140, radius:90, reward:'wood', amount:12, xp:30, texture:'build_campfire', tint:null },
    ];
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem('realmforged_landmarks_v1') || '[]'); } catch { saved = []; }
    this.discoveredLandmarks = new Set(saved);

    for (const landmark of this.landmarks) {
      const icon = this.add.sprite(landmark.x, landmark.y, landmark.texture).setDepth(DEPTHS.RESOURCE).setScale(1.15);
      if (landmark.tint) icon.setTint(landmark.tint);
      this.add.text(landmark.x, landmark.y - 44, landmark.name, {
        fontSize:'10px', color:'#fff2bc', fontFamily:'monospace', stroke:'#000000', strokeThickness:4,
      }).setOrigin(.5).setDepth(DEPTHS.RESOURCE + 1);
      landmark.icon = icon;
    }
  }

  _checkLandmarks() {
    if (!this.landmarks || !this.player || this.player.x > OVERWORLD_WIDTH) return;
    for (const landmark of this.landmarks) {
      if (this.discoveredLandmarks?.has(landmark.id)) continue;
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, landmark.x, landmark.y) > landmark.radius) continue;
      this.discoveredLandmarks.add(landmark.id);
      this.inventory?.addItem?.(landmark.reward, landmark.amount || 1);
      this.stats?.addXP?.(landmark.xp || 25);
      this._showAreaBanner('LANDMARK DISCOVERED', landmark.name, '#ffe49a');
      this._showWorldMessage(`Found ${landmark.amount || 1}× ${getItemDef(landmark.reward)?.name || landmark.reward}.`);
      try { localStorage.setItem('realmforged_landmarks_v1', JSON.stringify([...this.discoveredLandmarks])); } catch {}
    }
  }

  _createBiomeCatalog() {
    this.biomes = {
      shore: { key: 'shore', tile: 'sand_tile', name: 'Sunshore', color: '#ffe39a', subtitle: 'The warm edge of the island.' },
      meadow: { key: 'meadow', tile: 'grass_meadow', name: 'Goldgrass Meadow', color: '#d6ff96', subtitle: 'Calm grasslands ideal for starting out.' },
      forest: { key: 'forest', tile: 'grass_forest', name: 'Pinewilds', color: '#8cf29a', subtitle: 'Dense green woods full of timber.' },
      highlands: { key: 'highlands', tile: 'grass_highlands', name: 'Stoneback Highlands', color: '#edf39f', subtitle: 'Rocky uplands rich in stone and silver.' },
      crystal: { key: 'crystal', tile: 'grass_crystal', name: 'Crystal Verge', color: '#84f2ff', subtitle: 'A sparkling biome where arcane ore blooms.' },
      ash: { key: 'ash', tile: 'grass_ash', name: 'Ashen Rim', color: '#ffb183', subtitle: 'A harsh edge biome with volcanic traces.' },
      marsh: { key: 'marsh', tile: 'grass_marsh', name: 'Mirefen', color: '#b8e08a', subtitle: 'Wet lowlands with reeds, bog ore, and lurking creatures.' },
      frost: { key: 'frost', tile: 'grass_frost', name: 'Frostcap Reach', color: '#d8f3ff', subtitle: 'Cold highlands where moonstone and cobalt surface.' },
      shallow_water: { key: 'shallow_water', tile: 'water_shallow', name: 'Tidal Flats', color: '#83d7ff', subtitle: 'Slow-going surf and slick shallows.' },
      deep_water: { key: 'deep_water', tile: 'water_deep', name: 'Open Sea', color: '#59aee6', subtitle: 'You need a Raft Pack for deep ocean travel.' },
      moss_crypt: { key: 'moss_crypt', tile: 'dungeon_moss', name: 'Moss Crypt', color: '#9be28f', subtitle: 'An ancient green-lit tomb.' },
      crystal_grotto: { key: 'crystal_grotto', tile: 'dungeon_crystal', name: 'Crystal Grotto', color: '#84f2ff', subtitle: 'Crystalline caverns pulsing with void energy.' },
      ember_vault: { key: 'ember_vault', tile: 'dungeon_ember', name: 'Ember Vault', color: '#ff9e67', subtitle: 'A furnace chamber deep in the east.' },
    };
  }

  _renderWorld() {
    this.add.rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0x081629, 1).setOrigin(0).setDepth(DEPTHS.BACKDROP);

    for (let y = 0; y < WORLD_HEIGHT; y += TILE_SIZE) {
      for (let x = 0; x < OVERWORLD_WIDTH; x += TILE_SIZE) {
        const info = this._getTerrainAt(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        const tile = this.add.image(x, y, this.biomes[info.key].tile)
          .setOrigin(0)
          .setDepth(info.key.includes('water') ? DEPTHS.WATER : DEPTHS.GROUND);
        tile.setAlpha(info.key === 'deep_water' ? 0.96 : 1);
      }
    }

    // Dense, biome-aware scenery keeps open stretches from feeling empty while
    // leaving the actual harvestable trees/rocks visually distinct.
    for (let i = 0; i < 520; i++) {
      const x = Phaser.Math.Between(70, OVERWORLD_WIDTH - 70);
      const y = Phaser.Math.Between(70, WORLD_HEIGHT - 70);
      const terrain = this._getTerrainAt(x, y).key;
      let texture = null;
      let alpha = Phaser.Math.FloatBetween(0.58, 0.95);
      let scale = Phaser.Math.FloatBetween(0.8, 1.2);

      if (terrain === 'forest') {
        const roll = Math.random();
        texture = roll < 0.35 ? 'decor_bush' : roll < 0.60 ? 'decor_fern' : roll < 0.72 ? 'decor_stump' : 'decor_grass';
      } else if (terrain === 'meadow') {
        const roll = Math.random();
        texture = roll < 0.22 ? 'decor_bush' : roll < 0.42 ? 'decor_flower' : 'decor_grass';
      } else if (terrain === 'highlands') {
        texture = Math.random() < 0.58 ? 'decor_pebbles' : 'decor_grass';
      } else if (terrain === 'crystal') {
        texture = Math.random() < 0.55 ? 'decor_pebbles' : 'decor_fern';
      } else if (terrain === 'ash') {
        texture = Math.random() < 0.58 ? 'decor_dead_shrub' : 'decor_pebbles';
      } else if (terrain === 'marsh') {
        const roll = Math.random();
        texture = roll < 0.38 ? 'decor_reeds' : roll < 0.68 ? 'decor_fern' : 'decor_bush';
        alpha = 0.84;
      } else if (terrain === 'frost') {
        texture = Math.random() < 0.62 ? 'decor_pebbles' : 'decor_grass';
        alpha = 0.72;
      } else if (terrain === 'shore') {
        texture = Math.random() < 0.45 ? 'decor_shell' : 'decor_reeds';
        alpha = 0.82;
      } else if (terrain === 'shallow_water' && Math.random() < 0.34) {
        texture = 'decor_reeds';
        alpha = 0.50;
        scale = 0.85;
      }

      if (texture) this.add.image(x, y, texture).setDepth(DEPTHS.DECOR).setAlpha(alpha).setScale(scale);
    }

    // Extra shoreline foam follows the new coves and peninsulas.
    for (let i = 0; i < 100; i++) {
      const x = Phaser.Math.Between(40, OVERWORLD_WIDTH - 40);
      const y = Phaser.Math.Between(40, WORLD_HEIGHT - 40);
      if (this._getTerrainAt(x, y).key !== 'shallow_water') continue;
      this.add.ellipse(x, y, Phaser.Math.Between(10, 28), Phaser.Math.Between(3, 7), 0xeaf8ff, 0.16).setDepth(DEPTHS.DECOR);
    }

    this.add.rectangle(OVERWORLD_WIDTH, 0, WORLD_WIDTH - OVERWORLD_WIDTH, WORLD_HEIGHT, 0x0f0f16, 1)
      .setOrigin(0).setDepth(DEPTHS.BACKDROP + 1);
  }

  _hash01(x, y) {
    const v = Math.sin(x * 12.9898 + y * 78.233 + 17.71) * 43758.5453123;
    return v - Math.floor(v);
  }

  _terrainNoise(x, y) {
    return (
      Math.sin(x * 0.0047) * 0.055 +
      Math.sin(y * 0.0061) * 0.045 +
      Math.sin((x + y) * 0.0031) * 0.04 +
      Math.sin((x * 0.0093) - (y * 0.0071)) * 0.025
    );
  }

  _ellipseScore(x, y, blob) {
    const dx = (x - blob.x) / blob.rx;
    const dy = (y - blob.y) / blob.ry;
    return 1 - Math.sqrt(dx * dx + dy * dy);
  }

  _bridgeScore(x, y, bridge) {
    const vx = bridge.x2 - bridge.x1;
    const vy = bridge.y2 - bridge.y1;
    const wx = x - bridge.x1;
    const wy = y - bridge.y1;
    const lenSq = vx * vx + vy * vy || 1;
    const t = Phaser.Math.Clamp((wx * vx + wy * vy) / lenSq, 0, 1);
    const px = bridge.x1 + vx * t;
    const py = bridge.y1 + vy * t;
    const d = Phaser.Math.Distance.Between(x, y, px, py);
    return 1 - d / bridge.width;
  }

  _landScore(x, y) {
    let score = -2;
    for (const blob of this.landBlobs) score = Math.max(score, this._ellipseScore(x, y, blob));
    for (const bridge of this.landBridges) score = Math.max(score, this._bridgeScore(x, y, bridge));
    for (const islet of this.islets) score = Math.max(score, this._ellipseScore(x, y, islet));

    score += this._terrainNoise(x, y);

    // Carve long inlets/bays into the connected landmass. Subtraction instead
    // of hard circles creates irregular coastlines once the terrain noise is added.
    for (const cut of this.bayCuts) {
      const inside = Math.max(0, this._ellipseScore(x, y, cut));
      score -= inside * cut.strength;
    }
    return score;
  }

  _influenceEllipse(x, y, cx, cy, rx, ry) {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return Math.exp(-(dx * dx + dy * dy) * 1.65);
  }

  _influenceSegment(x, y, x1, y1, x2, y2, width) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const wx = x - x1;
    const wy = y - y1;
    const lenSq = vx * vx + vy * vy || 1;
    const t = Phaser.Math.Clamp((wx * vx + wy * vy) / lenSq, 0, 1);
    const px = x1 + vx * t;
    const py = y1 + vy * t;
    const d = Phaser.Math.Distance.Between(x, y, px, py);
    return Math.exp(-(d * d) / (width * width));
  }

  _getBiomeKeyAt(x, y) {
    const n = this._terrainNoise(x + 811, y - 427) * 1.9;
    const scores = [
      { key: 'meadow', score: 0.49 + n * 0.35 },
      { key: 'forest', score:
        0.13 +
        this._influenceSegment(x, y, 480, 850, 1120, 2350, 560) * 0.67 +
        this._influenceSegment(x, y, 720, 1250, 1540, 2050, 430) * 0.39 +
        this._influenceEllipse(x, y, 620, 1900, 520, 720) * 0.28 + n * 0.34 },
      { key: 'highlands', score:
        0.08 +
        this._influenceSegment(x, y, 430, 890, 1320, 650, 300) * 0.75 +
        this._influenceSegment(x, y, 720, 680, 1420, 1120, 270) * 0.48 +
        this._influenceSegment(x, y, 930, 2920, 1830, 3300, 300) * 0.61 +
        this._influenceEllipse(x, y, 1150, 850, 480, 300) * 0.20 + n * 0.31 },
      { key: 'crystal', score:
        0.07 +
        this._influenceSegment(x, y, 2290, 980, 2700, 2020, 320) * 0.73 +
        this._influenceSegment(x, y, 2480, 1220, 2930, 1690, 230) * 0.38 +
        this._influenceEllipse(x, y, 2590, 1540, 300, 480) * 0.31 + n * 0.29 },
      { key: 'ash', score:
        0.07 +
        this._influenceSegment(x, y, 1980, 3000, 2980, 3440, 390) * 0.67 +
        this._influenceSegment(x, y, 2470, 2460, 2860, 3560, 360) * 0.48 +
        this._influenceSegment(x, y, 1320, 3380, 2340, 3250, 330) * 0.30 + n * 0.32 },
      { key: 'marsh', score:
        0.05 +
        this._influenceSegment(x, y, 3300, 2250, 4300, 3300, 520) * 0.76 +
        this._influenceEllipse(x, y, 3980, 2580, 700, 900) * 0.35 +
        this._influenceSegment(x, y, 3560, 3420, 4380, 3980, 420) * 0.32 + n * 0.28 },
      { key: 'frost', score:
        0.05 +
        this._influenceSegment(x, y, 3220, 900, 4440, 760, 460) * 0.82 +
        this._influenceEllipse(x, y, 3820, 1080, 880, 600) * 0.34 +
        this._influenceSegment(x, y, 2460, 4260, 4230, 4560, 400) * 0.52 + n * 0.26 },
    ];

    scores.sort((a, b) => b.score - a.score);
    const first = scores[0];
    const second = scores[1];
    const diff = first.score - second.score;

    // Dither only in the transition band. This gives a gradual, organic blend
    // instead of a perfect circle or a hard straight biome boundary.
    if (diff < 0.17) {
      const blendChance = Phaser.Math.Clamp((0.17 - diff) / 0.17, 0, 1) * 0.48;
      const tileHash = this._hash01(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));
      if (tileHash < blendChance) return second.key;
    }
    return first.key;
  }

  _getTerrainAt(x, y) {
    if (x < 0 || y < 0 || x >= OVERWORLD_WIDTH || y >= WORLD_HEIGHT) return { key: 'deep_water' };

    const islandValue = this._landScore(x, y);
    if (islandValue < -0.12) return { key: 'deep_water' };
    if (islandValue < -0.015) return { key: 'shallow_water' };
    if (islandValue < 0.075) return { key: 'shore' };

    for (const islet of this.islets) {
      if (this._ellipseScore(x, y, islet) > 0.25) return { key: islet.biome };
    }

    return { key: this._getBiomeKeyAt(x, y) };
  }

  _getAreaAt(x, y) {
    const dungeon = this._getDungeonLayoutForPosition(x, y);
    if (dungeon) return this.biomes[dungeon.biomeKey];
    return this.biomes[this._getTerrainAt(x, y).key] || this.biomes.meadow;
  }

  _getDungeonLayoutForPosition(x, y) {
    if (!this.dungeonLayouts) return null;
    return this.dungeonLayouts.find((layout) =>
      x >= layout.bounds.x && x <= layout.bounds.x + layout.bounds.w &&
      y >= layout.bounds.y && y <= layout.bounds.y + layout.bounds.h
    ) || null;
  }

  _applyDungeonBounds() {
    if (this.player.x <= OVERWORLD_WIDTH) return;
    const layout = this._getDungeonLayoutForPosition(this.player.x, this.player.y) || this._getDungeonLayoutForPosition(this.player.prevPosition.x, this.player.prevPosition.y);
    if (!layout) return;
    if (this._isDungeonWalkable(layout, this.player.x, this.player.y)) {
      this.lastDungeonSafePosition.set(this.player.x, this.player.y);
      return;
    }

    let safeX = this.lastDungeonSafePosition.x;
    let safeY = this.lastDungeonSafePosition.y;
    if (!this._isDungeonWalkable(layout, safeX, safeY)) {
      const room = layout.rooms[0];
      safeX = room.x;
      safeY = room.y;
    }
    this.player.setPosition(safeX, safeY);
    this.player.setVelocity(0, 0);
  }

  _isDungeonWalkable(layout, x, y) {
    const inRoom = layout.rooms.some((room) =>
      x >= room.x - room.w / 2 && x <= room.x + room.w / 2 &&
      y >= room.y - room.h / 2 && y <= room.y + room.h / 2
    );
    if (inRoom) return true;

    return layout.corridors.some((corridor) => {
      const vx = corridor.x2 - corridor.x1;
      const vy = corridor.y2 - corridor.y1;
      const wx = x - corridor.x1;
      const wy = y - corridor.y1;
      const lenSq = vx * vx + vy * vy || 1;
      const t = Phaser.Math.Clamp((wx * vx + wy * vy) / lenSq, 0, 1);
      const px = corridor.x1 + vx * t;
      const py = corridor.y1 + vy * t;
      return Phaser.Math.Distance.Between(x, y, px, py) <= corridor.width * 0.62;
    });
  }

  _constrainDeepWater(delta = 16.67) {
    if (this.player.x > OVERWORLD_WIDTH) return;

    const utility = this.inventory.getEquippedUtilityDef();
    const hasRaft = !!utility?.allowsDeepWater;
    const currentTerrain = this._getTerrainAt(this.player.x, this.player.y).key;

    if (hasRaft) {
      if (currentTerrain !== 'deep_water') this.lastNavigablePosition.set(this.player.x, this.player.y);
      return;
    }

    // Fail-safe for old saves or any unusual physics edge case: never leave the
    // player inside forbidden deep water. Snap to a known shallow/land position.
    if (currentTerrain === 'deep_water') {
      this.player.setPosition(this.lastNavigablePosition.x, this.lastNavigablePosition.y);
      this.player.setVelocity(0, 0);
      this._warnDeepWater();
      return;
    }

    this.lastNavigablePosition.set(this.player.x, this.player.y);

    // Block the movement BEFORE Arcade Physics advances into the next frame.
    // Axis tests also let the player slide naturally along the coastline.
    const dt = Math.min(Math.max(delta, 1), 50) / 1000;
    const vx = this.player.body.velocity.x;
    const vy = this.player.body.velocity.y;
    if (vx === 0 && vy === 0) return;

    const nextX = this.player.x + vx * dt;
    const nextY = this.player.y + vy * dt;
    if (this._getTerrainAt(nextX, nextY).key !== 'deep_water') return;

    const xSafe = this._getTerrainAt(nextX, this.player.y).key !== 'deep_water';
    const ySafe = this._getTerrainAt(this.player.x, nextY).key !== 'deep_water';

    if (xSafe && !ySafe) {
      this.player.setVelocity(vx, 0);
    } else if (!xSafe && ySafe) {
      this.player.setVelocity(0, vy);
    } else if (xSafe && ySafe) {
      // At diagonal corners choose the stronger axis so movement hugs the coast
      // instead of jittering between two allowed directions.
      if (Math.abs(vx) >= Math.abs(vy)) this.player.setVelocity(vx, 0);
      else this.player.setVelocity(0, vy);
    } else {
      this.player.setVelocity(0, 0);
    }
    this._warnDeepWater();
  }

  _warnDeepWater() {
    if (this.time.now <= this.deepWaterWarningUntil) return;
    this.deepWaterWarningUntil = this.time.now + 2600;
    this._showWorldMessage('Deep water blocked — craft and equip the Raft Pack before entering the open sea.');
  }

  _applyTerrainEffects() {
    if (this.player.x > OVERWORLD_WIDTH) return;
    const terrain = this._getTerrainAt(this.player.x, this.player.y);
    const utility = this.inventory.getEquippedUtilityDef();
    const boots = this.inventory.getEquippedArmorDefs().boots;
    const hasRaft = !!utility?.allowsDeepWater;
    const tidewalker = boots?.id === 'tidewalker_boots';

    let multiplier = 1;
    if (terrain.key === 'shallow_water') multiplier = (hasRaft || tidewalker) ? 0.95 : 0.62;
    if (terrain.key === 'deep_water' && hasRaft) multiplier = 0.88;

    this.player.moveSpeedMultiplier = multiplier;
    this.player.setVelocity(this.player.body.velocity.x * multiplier, this.player.body.velocity.y * multiplier);
  }

  _checkAreaTransition(force = false) {
    const area = this._getAreaAt(this.player.x, this.player.y);
    if (!force && this.currentAreaKey === area.key) return;
    this.currentAreaKey = area.key;
    this._showAreaBanner(area.name, area.subtitle, area.color);
  }

  _onLeftClick() {
    if (this.isDead) return;
    const time = this.time.now, angle = this.player.aimAngle;
    this.combatSystem.performAttack(time, angle, this.enemies);
    this.miningSystem.performGather(time, angle, this.resourceNodes.getChildren());
  }

  _addNode(x, y, def, options = {}) {
    const node = new ResourceNode(this, x, y, def, this.inventory);
    const pair = Object.entries(RESOURCE_NODES).find(([, value]) => value === def || value.id === def.id);
    node.resourceKey = options.resourceKey || pair?.[0] || def.id;
    node.netId = options.netId || this.multiplayerSystem?.createEntityId?.('res') || `res_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
    this.resourceNodes.add(node);
    return node;
  }

  _findBiomeAnchor(biomes, preferredX, preferredY) {
    for (let radius = 0; radius <= 1400; radius += 64) {
      const steps = Math.max(1, Math.ceil((Math.PI * 2 * Math.max(radius, 64)) / 96));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x = Phaser.Math.Clamp(preferredX + Math.cos(a) * radius, 100, OVERWORLD_WIDTH - 100);
        const y = Phaser.Math.Clamp(preferredY + Math.sin(a) * radius, 100, WORLD_HEIGHT - 100);
        if (biomes.includes(this._getAreaAt(x, y).key)) return { x, y, biome:this._getAreaAt(x, y).key };
      }
    }
    return { x:preferredX, y:preferredY, biome:this._getAreaAt(preferredX, preferredY).key };
  }

  _pickPointInBiomes(biomes, minDistanceFromSpawn = 0, maxTries = 800) {
    for (let i = 0; i < maxTries; i++) {
      const x = Phaser.Math.Between(120, OVERWORLD_WIDTH - 120);
      const y = Phaser.Math.Between(120, WORLD_HEIGHT - 120);
      const area = this._getAreaAt(x, y);
      if (!biomes.includes(area.key)) continue;
      if (Phaser.Math.Distance.Between(x, y, SPAWN.x, SPAWN.y) < minDistanceFromSpawn) continue;
      return { x, y, biome: area.key };
    }
    return { x: SPAWN.x + 200, y: SPAWN.y + 200, biome: 'meadow' };
  }

  _spawnNodesByBiome(count, def, biomes, minDistance = 140) {
    for (let i = 0; i < count; i++) {
      const p = this._pickPointInBiomes(biomes, minDistance);
      let x = p.x + Phaser.Math.Between(-26, 26);
      let y = p.y + Phaser.Math.Between(-26, 26);
      if (!biomes.includes(this._getTerrainAt(x, y).key)) {
        x = p.x;
        y = p.y;
      }
      this._addNode(x, y, def);
    }
  }

  _spawnResourceNodes() {
    // Expanded map gets denser gathering so travel never feels like empty padding.
    this._spawnNodesByBiome(135, RESOURCE_NODES.tree, ['forest', 'meadow', 'marsh']);
    this._spawnNodesByBiome(42, RESOURCE_NODES.tree, ['highlands', 'frost']);
    this._spawnNodesByBiome(82, RESOURCE_NODES.rock, ['highlands', 'ash', 'frost']);
    this._spawnNodesByBiome(46, RESOURCE_NODES.rock, ['meadow', 'forest', 'marsh']);

    // Early metals.
    this._spawnNodesByBiome(30, RESOURCE_NODES.tin, ['shore', 'meadow']);
    this._spawnNodesByBiome(26, RESOURCE_NODES.copper, ['meadow', 'forest']);
    this._spawnNodesByBiome(24, RESOURCE_NODES.iron, ['highlands', 'ash']);
    this._spawnNodesByBiome(22, RESOURCE_NODES.silver, ['highlands', 'frost']);

    // Biome-specific materials.
    this._spawnNodesByBiome(22, RESOURCE_NODES.verdantite, ['forest', 'marsh']);
    this._spawnNodesByBiome(15, RESOURCE_NODES.gold, ['highlands', 'ash']);
    this._spawnNodesByBiome(18, RESOURCE_NODES.cobalt, ['frost', 'crystal']);

    for (let i = 0; i < 18; i++) {
      this._addNode(this.crystalCluster.x + Phaser.Math.Between(-220, 220), this.crystalCluster.y + Phaser.Math.Between(-220, 220), RESOURCE_NODES.crystal);
    }
    this._spawnNodesByBiome(13, RESOURCE_NODES.obsidian, ['ash']);

    // Moonstone is physically visible all day but only breaks at night.
    for (let i = 0; i < 14; i++) {
      this._addNode(this.moonstoneCluster.x + Phaser.Math.Between(-260, 260), this.moonstoneCluster.y + Phaser.Math.Between(-180, 180), RESOURCE_NODES.moonstone);
    }

    // Starsteel exists in only a few meteorite pockets on the far frontier.
    for (let i = 0; i < 7; i++) {
      this._addNode(this.starfallCluster.x + Phaser.Math.Between(-190, 190), this.starfallCluster.y + Phaser.Math.Between(-150, 150), RESOURCE_NODES.starsteel);
    }

    // Islet rewards for sea exploration.
    for (let i = 0; i < 6; i++) this._addNode(this.islets[0].x + Phaser.Math.Between(-90, 90), this.islets[0].y + Phaser.Math.Between(-60, 60), RESOURCE_NODES.silver);
    for (let i = 0; i < 5; i++) this._addNode(this.islets[1].x + Phaser.Math.Between(-80, 80), this.islets[1].y + Phaser.Math.Between(-50, 50), RESOURCE_NODES.crystal);
    for (let i = 0; i < 6; i++) this._addNode(this.islets[2].x + Phaser.Math.Between(-95, 95), this.islets[2].y + Phaser.Math.Between(-60, 60), RESOURCE_NODES.obsidian);
    for (let i = 0; i < 5; i++) this._addNode(this.islets[3].x + Phaser.Math.Between(-85, 85), this.islets[3].y + Phaser.Math.Between(-55, 55), RESOURCE_NODES.cobalt);
    for (let i = 0; i < 5; i++) this._addNode(this.islets[4].x + Phaser.Math.Between(-85, 85), this.islets[4].y + Phaser.Math.Between(-55, 55), RESOURCE_NODES.verdantite);
    for (let i = 0; i < 3; i++) this._addNode(this.islets[5].x + Phaser.Math.Between(-70, 70), this.islets[5].y + Phaser.Math.Between(-45, 45), RESOURCE_NODES.starsteel);
  }

  _buildDungeons() {
    const makeRooms = (cy) => [
      { x: 5300, y: cy, w: 250, h: 220, kind: 'entry', label: 'ENTRY' },
      { x: 5630, y: cy, w: 260, h: 250, kind: 'combat', label: 'HALL' },
      { x: 6000, y: cy - 170, w: 260, h: 220, kind: 'combat', label: 'UPPER ROOM' },
      { x: 6000, y: cy + 170, w: 260, h: 220, kind: 'combat', label: 'LOWER ROOM' },
      { x: 6380, y: cy, w: 300, h: 300, kind: 'boss', label: 'GUARDIAN ROOM' },
      { x: 6770, y: cy, w: 240, h: 220, kind: 'treasure', label: 'RELIQUARY' },
    ];

    const makeCorridors = (cy) => [
      { x1: 5425, y1: cy, x2: 5500, y2: cy, width: 82 },
      { x1: 5760, y1: cy, x2: 5870, y2: cy - 130, width: 74 },
      { x1: 5760, y1: cy, x2: 5870, y2: cy + 130, width: 74 },
      { x1: 6130, y1: cy - 170, x2: 6230, y2: cy - 70, width: 74 },
      { x1: 6130, y1: cy + 170, x2: 6230, y2: cy + 70, width: 74 },
      { x1: 6530, y1: cy, x2: 6650, y2: cy, width: 82 },
    ];

    this.dungeonLayouts = [
      { key: 'moss', name: 'Moss Crypt', biomeKey: 'moss_crypt', texture: 'dungeon_moss', cy: 650, bounds: { x: 5140, y: 260, w: 1800, h: 780 }, rooms: makeRooms(650), corridors: makeCorridors(650), enemy: 'crypt_slime', enemyPool: ['crypt_slime','crypt_skeleton'], boss:'moss_colossus', color: '#9be28f' },
      { key: 'crystal', name: 'Crystal Grotto', biomeKey: 'crystal_grotto', texture: 'dungeon_crystal', cy: 2000, bounds: { x: 5140, y: 1610, w: 1800, h: 780 }, rooms: makeRooms(2000), corridors: makeCorridors(2000), enemy: 'crystal_slime', enemyPool: ['crystal_slime','grotto_wisp'], boss:'prism_warden', color: '#7dd3fc' },
      { key: 'ember', name: 'Ember Vault', biomeKey: 'ember_vault', texture: 'dungeon_ember', cy: 3350, bounds: { x: 5140, y: 2960, w: 1800, h: 780 }, rooms: makeRooms(3350), corridors: makeCorridors(3350), enemy: 'ember_slime', enemyPool: ['ember_slime','ember_skeleton'], boss:'ember_tyrant', color: '#ff8a47' },
    ];

    this.dungeonLayouts.forEach((layout) => this._drawDungeonLayout(layout));

    // Entrance rules stay distinct, but each portal now leads into a multi-room dungeon.
    const cryptEntry = this._findBiomeAnchor(['forest'], 820, 1550);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      this._addNode(cryptEntry.x + Math.cos(a) * 90, cryptEntry.y + Math.sin(a) * 90, RESOURCE_NODES.tree);
    }
    this._wireDungeon(this.dungeonLayouts[0], cryptEntry, 'portal_crypt', 'Moss Crypt', 'Return to the forest', RESOURCE_NODES.crypt_cache);

    const grottoEntry = { x: this.crystalCluster.x + 240, y: this.crystalCluster.y };
    this._wireDungeon(this.dungeonLayouts[1], grottoEntry, 'portal_grotto', 'Crystal Grotto', 'Return to Crystal Verge', RESOURCE_NODES.grotto_cache);
    for (let i = 0; i < 7; i++) this._addNode(6000 + Phaser.Math.Between(-100, 100), 2000 + Phaser.Math.Between(-90, 90), RESOURCE_NODES.crystal);

    const emberEntry = this._findBiomeAnchor(['ash', 'highlands'], 2860, 3300);
    this._wireDungeon(this.dungeonLayouts[2], emberEntry, 'portal_ember', 'Ember Vault', 'Return to the island', RESOURCE_NODES.ember_cache);
    for (let i = 0; i < 9; i++) this._addNode(6380 + Phaser.Math.Between(-110, 110), 3350 + Phaser.Math.Between(-110, 110), RESOURCE_NODES.emberstone);
  }

  _wireDungeon(layout, overworldEntry, portalTexture, enterLabel, returnLabel, cacheDef) {
    const entryRoom = layout.rooms[0];
    const treasureRoom = layout.rooms.find((r) => r.kind === 'treasure');
    const bossRoom = layout.rooms.find((r) => r.kind === 'boss');

    this._addPortal(overworldEntry.x, overworldEntry.y, portalTexture, enterLabel, { x: entryRoom.x, y: entryRoom.y }, layout.color);
    this._addPortal(entryRoom.x - 70, entryRoom.y + 55, portalTexture, returnLabel, { x: overworldEntry.x, y: overworldEntry.y + 80 }, layout.color);

    this._addNode(treasureRoom.x - 45, treasureRoom.y, cacheDef);
    this._addNode(treasureRoom.x + 45, treasureRoom.y, cacheDef);

    layout.rooms.filter((r) => r.kind === 'combat').forEach((room) => this._spawnDungeonEnemies(room.x, room.y, 3, 85, layout.enemyPool || [layout.enemy]));
    this._spawnDungeonEnemies(bossRoom.x, bossRoom.y, layout.key === 'ember' ? 3 : 2, 105, layout.enemyPool || [layout.enemy]);
    this._spawnSingleEnemy(bossRoom.x, bossRoom.y, layout.boss || layout.enemy, 1);
  }

  _drawDungeonLayout(layout) {
    // Corridors are thick tiled bridges between rooms.
    for (const corridor of layout.corridors) {
      const dx = corridor.x2 - corridor.x1;
      const dy = corridor.y2 - corridor.y1;
      const len = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(len / 48));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = corridor.x1 + (corridor.x2 - corridor.x1) * t;
        const cy = corridor.y1 + (corridor.y2 - corridor.y1) * t;
        this.add.image(cx, cy, layout.texture).setDepth(DEPTHS.GROUND);
      }
    }

    layout.rooms.forEach((room) => this._drawDungeonRoom(room, layout));
  }

  _drawDungeonRoom(room, layout) {
    for (let y = room.y - room.h / 2; y < room.y + room.h / 2; y += TILE_SIZE) {
      for (let x = room.x - room.w / 2; x < room.x + room.w / 2; x += TILE_SIZE) {
        this.add.image(x, y, layout.texture).setOrigin(0).setDepth(DEPTHS.GROUND);
      }
    }

    const borderColor = room.kind === 'boss' ? 0x8f4c4c : room.kind === 'treasure' ? 0xb79b45 : 0x3e4657;
    this.add.rectangle(room.x, room.y, room.w + 6, room.h + 6, 0x000000, 0)
      .setStrokeStyle(room.kind === 'boss' ? 7 : 5, borderColor, 1).setDepth(DEPTHS.DECOR);

    // Decorative wall trim, closer to the castle-like reference style.
    for (let x = room.x - room.w / 2 + 8; x <= room.x + room.w / 2 - 8; x += 32) {
      this.add.image(x, room.y - room.h / 2 + 8, 'dungeon_wall').setDisplaySize(24, 24).setDepth(DEPTHS.DECOR);
      this.add.image(x, room.y + room.h / 2 - 8, 'dungeon_wall').setDisplaySize(24, 24).setDepth(DEPTHS.DECOR);
    }
    for (let y = room.y - room.h / 2 + 32; y <= room.y + room.h / 2 - 32; y += 32) {
      this.add.image(room.x - room.w / 2 + 8, y, 'dungeon_wall').setDisplaySize(24, 24).setDepth(DEPTHS.DECOR);
      this.add.image(room.x + room.w / 2 - 8, y, 'dungeon_wall').setDisplaySize(24, 24).setDepth(DEPTHS.DECOR);
    }

    if (['entry', 'boss', 'treasure'].includes(room.kind)) {
      const carpetH = room.kind === 'boss' ? Math.min(96, room.h - 40) : Math.min(74, room.h - 34);
      this.add.image(room.x, room.y, 'dungeon_carpet').setDisplaySize(Math.max(72, room.w - 84), carpetH).setDepth(DEPTHS.GROUND + 0.1);
    }

    this.add.text(room.x, room.y - room.h / 2 + 14, room.label, {
      fontSize: '10px', fontFamily: 'monospace', color: layout.color, stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(DEPTHS.RESOURCE);

    const cornerPoints = [
      [room.x - room.w / 2 + 26, room.y - room.h / 2 + 24],
      [room.x + room.w / 2 - 26, room.y - room.h / 2 + 24],
      [room.x - room.w / 2 + 26, room.y + room.h / 2 - 24],
      [room.x + room.w / 2 - 26, room.y + room.h / 2 - 24],
    ];
    cornerPoints.forEach(([px, py], idx) => {
      const key = (room.kind === 'boss' || room.kind === 'treasure' || idx % 2 === 0) ? 'dungeon_torch' : 'dungeon_statue';
      this.add.image(px, py, key).setDepth(DEPTHS.RESOURCE).setDisplaySize(20, 20);
    });

    if (room.kind === 'treasure') {
      this.add.rectangle(room.x, room.y, 44, 24, 0x5a3a16, 1).setDepth(DEPTHS.RESOURCE);
      this.add.rectangle(room.x, room.y - 10, 26, 10, 0xd5b25d, 1).setDepth(DEPTHS.RESOURCE + 1);
    } else if (room.kind === 'boss') {
      this.add.rectangle(room.x, room.y, 62, 62, 0x2a1216, 0.75).setDepth(DEPTHS.GROUND + 0.2).setStrokeStyle(2, 0x8f4c4c, 1);
      this.add.image(room.x, room.y, 'dungeon_statue').setDisplaySize(28, 28).setDepth(DEPTHS.RESOURCE);
    } else if (room.kind === 'entry') {
      this.add.image(room.x, room.y, 'dungeon_statue').setDisplaySize(22, 22).setDepth(DEPTHS.RESOURCE);
    }
  }

  _addPortal(x, y, texture, label, destination, color) {
    const portal = new DungeonPortal(this, x, y, texture, label, destination, color);
    this.portals.add(portal);
    return portal;
  }

  _usePortal(portal) {
    if (this.time.now < this.portalCooldownUntil) return;
    this.portalCooldownUntil = this.time.now + 1200;
    this.player.setVelocity(0, 0);
    this.player.setPosition(portal.destination.x, portal.destination.y);
    if (portal.destination.x > OVERWORLD_WIDTH) this.lastDungeonSafePosition.set(portal.destination.x, portal.destination.y);
    if (portal.destination.x > OVERWORLD_WIDTH) EventBus.emit('dungeon:entered', { label:portal.portalLabel.text, x:portal.destination.x, y:portal.destination.y });
    this.cameras.main.flash(220, 255, 255, 255);
    this._showWorldMessage(portal.portalLabel.text);
    this.time.delayedCall(20, () => this._checkAreaTransition(true));
  }

  _spawnSingleEnemy(x, y, enemyKey = 'slime', difficulty = 1, options = {}) {
    const mob = new Slime(this, x, y, this.inventory, this.stats, enemyKey, difficulty);
    mob.difficultyMultiplier = difficulty;
    mob.netId = options.netId || this.multiplayerSystem?.createEntityId?.('enemy') || `enemy_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
    this.enemies.push(mob);
    this.buildSystem?.registerEnemy?.(mob);
    return mob;
  }

  _spawnDungeonEnemies(cx, cy, count, radius, enemyKeys = ['slime']) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = Phaser.Math.Between(70, radius);
      const key = enemyKeys[Phaser.Math.Between(0, enemyKeys.length - 1)] || enemyKeys[0] || 'slime';
      this._spawnSingleEnemy(cx + Math.cos(a) * r, cy + Math.sin(a) * r, key, 1);
    }
  }

  _spawnOverworldEnemies() {
    const packs = [
      { count: 14, biomes: ['forest', 'meadow'], key: 'slime', minDistance: 250 },
      { count: 11, biomes: ['forest', 'highlands'], key: 'forest_boar', minDistance: 320 },
      { count: 10, biomes: ['meadow', 'highlands'], key: 'meadow_beetle', minDistance: 300 },
      { count: 8, biomes: ['highlands'], key: 'highland_beetle', minDistance: 420 },
      { count: 8, biomes: ['crystal', 'shore'], key: 'crystal_wisp', minDistance: 520 },
      { count: 8, biomes: ['ash', 'highlands'], key: 'ash_skeleton', minDistance: 520 },
      { count: 10, biomes: ['marsh'], key: 'marsh_crawler', minDistance: 700 },
      { count: 10, biomes: ['frost'], key: 'frost_wolf', minDistance: 760 },
      { count: 5, biomes: ['highlands', 'frost'], key: 'gold_golem', minDistance: 850 },
      { count: 7, biomes: ['frost', 'crystal'], key: 'star_sprite', minDistance: 900 },
    ];

    packs.forEach((pack) => {
      for (let i = 0; i < pack.count; i++) {
        const p = this._pickPointInBiomes(pack.biomes, pack.minDistance || 250);
        this._spawnSingleEnemy(p.x, p.y, pack.key, 1);
      }
    });

    // Two optional frontier world bosses guard the expansion regions.
    this._spawnSingleEnemy(4020, 2920, 'mire_matriarch', 1);
    this._spawnSingleEnemy(3900, 1020, 'frostbound_titan', 1);
  }

  syncDayNightToEpoch(epochMs) {
    if (!this.dayNight || !Number.isFinite(epochMs)) return;
    const nowEpoch = Date.now();
    const phaseDuration = this.dayNight.phaseDurationMs;
    const phaseIndex = Math.max(0, Math.floor((nowEpoch - epochMs) / phaseDuration));
    const offset = Math.max(0, (nowEpoch - epochMs) % phaseDuration);
    const isNight = phaseIndex % 2 === 1;
    this.dayNight.phase = isNight ? 'night' : 'day';
    this.dayNight.day = Math.floor(phaseIndex / 2) + 1;
    this.dayNight.night = Math.floor((phaseIndex + 1) / 2);
    this.dayNight.phaseStartedAt = this.time.now - offset;
    this.dayNight.variant = isNight && this.dayNight.night > 0 && this.dayNight.night % 5 === 0 ? 'blood' : 'normal';
    this.dayNight.nextSpawnAt = this.time.now + 5000;
    const alpha = isNight ? (this.dayNight.variant === 'blood' ? .46 : .38) : 0;
    this.nightOverlay?.setAlpha(alpha);
    this._emitDayNightTick(this.time.now, true);
    EventBus.emit('daynight:changed', { phase:this.dayNight.phase, day:this.dayNight.day, night:this.dayNight.night, variant:this.dayNight.variant });
  }

  _updateDayNight(time) {
    const cycle = this.dayNight;
    if (!cycle) return;
    while (time - cycle.phaseStartedAt >= cycle.phaseDurationMs) {
      cycle.phaseStartedAt += cycle.phaseDurationMs;
      if (cycle.phase === 'day') this._startNight(time);
      else this._startDay(time);
    }

    if ((this.multiplayerSystem?.isAuthority?.() ?? true) && cycle.phase === 'night' && time >= cycle.nextSpawnAt && this.player.x <= OVERWORLD_WIDTH) {
      this._spawnNightWave(time);
      cycle.nextSpawnAt = time + 18000;
    }
    this._emitDayNightTick(time);
  }

  _startNight(time) {
    this.dayNight.phase = 'night';
    this.dayNight.night += 1;
    this.dayNight.phaseStartedAt = time;
    this.dayNight.nextSpawnAt = time + 4500;
    this.dayNight.nightBossSpawned = false;
    this.dayNight.variant = this.dayNight.night % 5 === 0 ? 'blood' : 'normal';
    const blood = this.dayNight.variant === 'blood';
    this.nightOverlay.setFillStyle(blood ? 0x35070d : 0x06142f, 1);
    this.tweens.add({ targets:this.nightOverlay, alpha:blood ? .46 : .38, duration:1800 });
    this._showAreaBanner(blood ? `BLOOD MOON ${this.dayNight.night}` : `NIGHT ${this.dayNight.night}`, blood ? 'Enemies surge in greater numbers, but loot chests improve.' : 'Hostile creatures now scale to your equipped gear. Build defenses.', blood ? '#ff7a7a' : '#b9b4ff');
    EventBus.emit('daynight:changed', { phase:'night', day:this.dayNight.day, night:this.dayNight.night, variant:this.dayNight.variant });
  }

  _startDay(time) {
    this.dayNight.phase = 'day';
    this.dayNight.day += 1;
    this.dayNight.phaseStartedAt = time;
    this.dayNight.nextSpawnAt = time + 4000;
    this.dayNight.variant = 'normal';
    this.tweens.add({ targets:this.nightOverlay, alpha:0, duration:1800 });
    this._showAreaBanner(`DAY ${this.dayNight.day}`, 'Night creatures stop spawning. Repair, gather, fish, and fortify.', '#fff0a8');
    EventBus.emit('daynight:changed', { phase:'day', day:this.dayNight.day, night:this.dayNight.night });
    EventBus.emit('night:survived', { night:this.dayNight.night, day:this.dayNight.day });
  }

  _emitDayNightTick(time, force = false) {
    if (!force && this._lastClockEmit && time - this._lastClockEmit < 500) return;
    this._lastClockEmit = time;
    const remaining = Math.max(0, this.dayNight.phaseDurationMs - (time - this.dayNight.phaseStartedAt));
    EventBus.emit('daynight:tick', {
      phase:this.dayNight.phase,
      day:this.dayNight.day,
      night:this.dayNight.night,
      variant:this.dayNight.variant || 'normal',
      remainingMs:remaining,
    });
  }

  _gearThreatScore() {
    const rarity = { common:0, uncommon:1, rare:2, epic:3, legendary:5, mythic:7, relic:10 };
    const scoreIds = (ids) => ids.filter(Boolean).reduce((score, id) => {
      const def = getItemDef(id);
      return score + (def?.tier || 0) * .7 + (rarity[def?.lootRarity || def?.rarity] || 0);
    }, 0);

    const localScore = scoreIds([
      this.inventory.equippedWeapon, this.inventory.equippedTool, this.inventory.equippedUtility,
      this.inventory.equippedArmor?.head, this.inventory.equippedArmor?.chest, this.inventory.equippedArmor?.boots,
    ]);
    if (!this.multiplayerSystem?.connected || !this.multiplayerSystem.isWorldHost) return localScore;

    const scores = [localScore];
    for (const remote of this.multiplayerSystem.remotePlayers.values()) {
      const st = remote.state || {};
      scores.push(scoreIds([st.weapon, st.tool, st.utility, st.head, st.chest, st.boots]));
    }
    const max = Math.max(...scores, 0);
    const extra = Math.max(0, scores.reduce((a,b)=>a+b,0) - max);
    return max + extra * .22;
  }

  _spawnNightWave(time) {
    const gear = this._gearThreatScore();
    const party = this.multiplayerSystem?.connected ? this.multiplayerSystem.getWorldPlayerPositions() : [{x:this.player.x,y:this.player.y,local:true}];
    const partySize = Math.max(1, party.length);
    const averageSafety = party.reduce((sum,p)=>sum+(this.buildSystem?.getSafetyAt(p.x,p.y)||0),0)/partySize;
    const blood = this.dayNight.variant === 'blood';
    const difficulty = (1 + gear * .055 + this.dayNight.night * .06 + (partySize-1)*.08) * (blood ? 1.25 : 1);
    const baseCount = Phaser.Math.Clamp(2 + Math.floor(gear / 5) + Math.floor(this.dayNight.night / 2) + (partySize-1) + (blood ? 2 : 0), 2, 16);
    const count = Math.max(0, Math.round(baseCount * (1 - averageSafety * .72)));

    const pool = ['moon_bat', 'night_stalker'];
    if (gear >= 7 || this.dayNight.night >= 2) pool.push('grave_knight');
    if (gear >= 14 || this.dayNight.night >= 3) pool.push('void_eye');
    if (gear >= 22 || this.dayNight.night >= 4) pool.push('nightmare_hound');

    for (let i = 0; i < count; i++) {
      const anchor = party[Phaser.Math.Between(0, party.length - 1)] || party[0];
      const pos = this._findNightSpawnPosition(360, 610, anchor);
      if (!pos) continue;
      const key = pool[Phaser.Math.Between(0, pool.length - 1)];
      const mob = this._spawnSingleEnemy(pos.x, pos.y, key, difficulty);
      mob.spawnedAtNight = true;
    }

    // Every third night, sufficiently geared players can be hunted by a roaming night boss.
    if (!this.dayNight.nightBossSpawned && this.dayNight.night % 3 === 0 && gear >= 10 && time - this.dayNight.phaseStartedAt > 45000 && averageSafety < .9) {
      const anchor = party[Phaser.Math.Between(0, party.length - 1)] || party[0];
      const pos = this._findNightSpawnPosition(560, 720, anchor);
      if (pos) {
        const boss = this._spawnSingleEnemy(pos.x, pos.y, 'moon_revenant', 1 + gear * .035);
        boss.spawnedAtNight = true;
        this.dayNight.nightBossSpawned = true;
        this._showAreaBanner('MOON REVENANT', 'A night boss has found your trail.', '#cbbdff');
      }
    }
  }

  _findNightSpawnPosition(minRadius = 360, maxRadius = 610, anchor = null) {
    const origin = anchor || { x:this.player.x, y:this.player.y };
    for (let tries = 0; tries < 40; tries++) {
      const a = Math.random() * Math.PI * 2;
      const r = Phaser.Math.Between(minRadius, maxRadius);
      const x = Phaser.Math.Clamp(origin.x + Math.cos(a) * r, 80, OVERWORLD_WIDTH - 80);
      const y = Phaser.Math.Clamp(origin.y + Math.sin(a) * r, 80, WORLD_HEIGHT - 80);
      const terrain = this._getTerrainAt(x, y).key;
      if (terrain === 'deep_water' || terrain === 'shallow_water') continue;
      if ((this.buildSystem?.getSafetyAt(x, y) || 0) > .55) continue;
      return { x, y };
    }
    return null;
  }

  exportHostedEnemies() {
    const out = {};
    for (const enemy of this.enemies || []) {
      if (!enemy?.active) continue;
      if (!enemy.netId) enemy.netId = this.multiplayerSystem?.createEntityId?.('enemy') || `enemy_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
      out[enemy.netId] = {
        type:enemy.def?.id || 'slime', x:Math.round(enemy.x*10)/10, y:Math.round(enemy.y*10)/10,
        vx:Math.round((enemy.body?.velocity?.x || 0)*10)/10, vy:Math.round((enemy.body?.velocity?.y || 0)*10)/10,
        health:Math.max(0, Math.round(enemy.health*10)/10), maxHealth:enemy.maxHealth,
        difficulty:enemy.difficultyMultiplier || 1, state:enemy.state || 'idle', boss:!!enemy.def?.boss,
      };
    }
    return out;
  }

  applyHostedEnemies(state = {}) {
    const incoming = state || {};
    if (!this._hostedEnemiesHydrated) {
      for (const enemy of this.enemies || []) enemy?.destroy?.();
      this.enemies = [];
      this._hostedEnemiesHydrated = true;
    }
    const map = new Map((this.enemies || []).filter((e)=>e?.active).map((e)=>[e.netId,e]));
    const ids = new Set(Object.keys(incoming));
    for (const [id, data] of Object.entries(incoming)) {
      let enemy = map.get(id);
      if (!enemy) enemy = this._spawnSingleEnemy(Number(data.x)||0, Number(data.y)||0, data.type || 'slime', Number(data.difficulty)||1, { netId:id });
      enemy.netId = id;
      enemy.difficultyMultiplier = Number(data.difficulty) || enemy.difficultyMultiplier || 1;
      enemy.setPosition(Number(data.x)||enemy.x, Number(data.y)||enemy.y);
      enemy.setVelocity(Number(data.vx)||0, Number(data.vy)||0);
      if (Number.isFinite(data.maxHealth)) enemy.maxHealth = data.maxHealth;
      if (Number.isFinite(data.health)) enemy.health = data.health;
      enemy.state = data.state || enemy.state;
      if (data.boss && Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y) <= (enemy.def?.aggroRange || 500)) {
        enemy.bossEngaged = true;
        EventBus.emit('boss:health', { active:true, name:enemy.def?.name || data.type, current:enemy.health, max:enemy.maxHealth });
      }
      enemy.updateHealthBar?.();
    }
    for (const enemy of [...this.enemies]) {
      if (!enemy?.active) continue;
      if (!ids.has(enemy.netId)) enemy.destroy();
    }
    this.enemies = this.enemies.filter((e)=>e?.active);
  }

  applyHostedEnemyDamage(uid, payload = {}) {
    const enemy = this.enemies.find((e)=>e?.active && e.netId === payload.netId);
    if (!enemy) return false;
    const mp = this.multiplayerSystem;
    const remoteState = uid === mp?.uid ? null : mp?.remotePlayers?.get(uid)?.state;
    const remoteWeaponId = uid === mp?.uid ? this.inventory.equippedWeapon : remoteState?.weapon;
    const weapon = getItemDef(remoteWeaponId);
    const actorPos = uid === mp?.uid ? {x:this.player.x,y:this.player.y} : mp?.getRemoteState(uid);
    const allowedRange = Math.max(380, (weapon?.range || 370) * 1.18);
    if (!actorPos || Phaser.Math.Distance.Between(actorPos.x, actorPos.y, enemy.x, enemy.y) > allowedRange) return false;
    const claimed = Math.max(1, Number(payload.amount) || 1);
    const maxReasonable = Math.max(20, (weapon?.damage || 20) * 3.25 + 100);
    const amount = Math.min(claimed, maxReasonable);
    enemy.takeDamage(amount, Number(payload.sourceX)||enemy.x, Number(payload.sourceY)||enemy.y, !!payload.isCrit, uid, true);
    return true;
  }

  exportHostedResources() {
    const out = {};
    for (const node of this.resourceNodes?.getChildren?.() || []) {
      if (!node?.netId) continue;
      out[node.netId] = node.toHostedState?.() || { type:node.resourceKey, x:node.x, y:node.y, health:node.health, depleted:node.depleted };
    }
    return out;
  }

  applyHostedResources(state = {}) {
    const incoming = state || {};
    if (!this._hostedResourcesHydrated) {
      this.resourceNodes?.clear?.(true, true);
      this._hostedResourcesHydrated = true;
    }
    const current = new Map((this.resourceNodes?.getChildren?.() || []).map((n)=>[n.netId,n]));
    const ids = new Set(Object.keys(incoming));
    for (const [id, data] of Object.entries(incoming)) {
      let node = current.get(id);
      const def = RESOURCE_NODES[data.type];
      if (!def) continue;
      if (!node) node = this._addNode(Number(data.x)||0, Number(data.y)||0, def, { netId:id, resourceKey:data.type });
      node.netId = id; node.resourceKey = data.type;
      node.setPosition(Number(data.x)||node.x, Number(data.y)||node.y);
      node.applyHostedState?.(data);
    }
    for (const node of this.resourceNodes?.getChildren?.() || []) {
      if (node?.netId && !ids.has(node.netId)) node.destroy();
    }
  }

  applyHostedResourceDamage(uid, payload = {}) {
    const node = (this.resourceNodes?.getChildren?.() || []).find((n)=>n?.netId === payload.netId);
    if (!node || node.depleted) return false;
    const mp = this.multiplayerSystem;
    const remoteToolId = uid === mp?.uid ? this.inventory.equippedTool : mp?.remotePlayers?.get(uid)?.state?.tool;
    const actorPos = uid === mp?.uid ? {x:this.player.x,y:this.player.y} : mp?.getRemoteState(uid);
    if (!actorPos || Phaser.Math.Distance.Between(actorPos.x, actorPos.y, node.x, node.y) > 310) return false;
    const tool = getItemDef(remoteToolId);
    const power = Math.max(1, Math.min(Number(payload.amount)||1, (tool?.miningPower || 1) * 1.25));
    if (node.def.requiresTool && (tool?.miningPower || 1) < node.def.requiresTool.minPower) return false;
    node.takeDamage(power, uid, true);
    return true;
  }

  exportHostedChests() {
    const out = {};
    for (const chest of this.lootSystem?.chests?.getChildren?.() || []) {
      if (!chest?.active || chest.opened) continue;
      if (!chest.netId) chest.netId = this.multiplayerSystem?.createEntityId?.('chest') || `chest_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
      out[chest.netId] = { x:Math.round(chest.x*10)/10, y:Math.round(chest.y*10)/10, sourceType:chest.sourceType || 'slime' };
    }
    return out;
  }

  applyHostedChests(state = {}) {
    const incoming = state || {};
    if (!this._hostedChestsHydrated) {
      this.lootSystem?.chests?.clear?.(true, true);
      this._hostedChestsHydrated = true;
    }
    const current = new Map((this.lootSystem?.chests?.getChildren?.() || []).filter((c)=>c?.active).map((c)=>[c.netId,c]));
    const ids = new Set(Object.keys(incoming));
    for (const [id, data] of Object.entries(incoming)) {
      let chest = current.get(id);
      if (!chest) {
        chest = new LootChest(this, Number(data.x)||0, Number(data.y)||0, this.lootSystem, data.sourceType || 'slime');
        chest.netId = id;
        this.lootSystem.chests.add(chest);
      } else chest.setPosition(Number(data.x)||chest.x, Number(data.y)||chest.y);
    }
    for (const chest of this.lootSystem?.chests?.getChildren?.() || []) {
      if (chest?.netId && !ids.has(chest.netId)) chest.destroy();
    }
  }

  _showWorldMessage(text) {
    if (this.worldMessage) this.worldMessage.destroy();
    this.worldMessage = this.add.text(this.scale.width / 2, 92, text, {
      fontSize: '13px',
      fontFamily: 'monospace',
      color: '#ffe39a',
      backgroundColor: '#111827dd',
      padding: { x: 12, y: 7 },
      stroke: '#020617',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(3000);
    this.tweens.add({
      targets: this.worldMessage,
      alpha: 0,
      delay: 2400,
      duration: 550,
      onComplete: () => { if (this.worldMessage) { this.worldMessage.destroy(); this.worldMessage = null; } },
    });
  }

  _showAreaBanner(title, subtitle, color = '#ffffff') {
    if (this.areaBanner) this.areaBanner.destroy();
    if (this.areaSubtitle) this.areaSubtitle.destroy();

    this.areaBanner = this.add.text(this.scale.width / 2, 80, title, {
      fontSize: '28px',
      fontFamily: 'monospace',
      color,
      stroke: '#020617',
      strokeThickness: 8,
      shadow: { offsetX: 0, offsetY: 2, color: '#000000', blur: 0, fill: true },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(3005).setAlpha(0);

    this.areaSubtitle = this.add.text(this.scale.width / 2, 112, subtitle, {
      fontSize: '13px',
      fontFamily: 'monospace',
      color: '#f8fbff',
      stroke: '#020617',
      strokeThickness: 5,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(3005).setAlpha(0);

    this.tweens.add({ targets: [this.areaBanner, this.areaSubtitle], alpha: 1, y: '+=8', duration: 280, ease: 'Quad.out' });
    this.tweens.add({
      targets: [this.areaBanner, this.areaSubtitle],
      alpha: 0,
      delay: 2100,
      duration: 550,
      onComplete: () => {
        if (this.areaBanner) { this.areaBanner.destroy(); this.areaBanner = null; }
        if (this.areaSubtitle) { this.areaSubtitle.destroy(); this.areaSubtitle = null; }
      },
    });
  }

  _onPlayerDied() {
    this.isDead = true;
    this.player.setVelocity(0, 0);
    this.player.setTintFill(0x555555);
    const cam = this.cameras.main;
    const text = this.add.text(cam.width / 2, cam.height / 2, 'YOU DIED\n\nClick to restart', {
      fontSize: '28px', color: '#ff7a7a', fontFamily: 'monospace', align: 'center', stroke: '#000000', strokeThickness: 6,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(3000);
    this.input.once('pointerdown', () => { text.destroy(); this._respawn(); });
  }

  _respawn() {
    this.isDead = false;
    this.player.clearTint();
    this.player.setPosition(SPAWN.x, SPAWN.y);
    this.stats.reset();
    this._checkAreaTransition(true);
  }
}
