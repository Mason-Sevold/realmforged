// UIScene.js
//
// A separate Phaser Scene running in parallel with WorldScene (see
// `this.scene.launch('UIScene')` in BootScene). Keeping UI in its own
// scene means it isn't affected by camera movement/zoom in the world and
// keeps HUD/menu code out of WorldScene entirely. It reaches the game
// systems through the Phaser registry (set in WorldScene.create) rather
// than a direct reference, so the two scenes stay decoupled.

import EventBus from '../core/EventBus.js';
import HUD from '../ui/HUD.js';
import InventoryUI from '../ui/InventoryUI.js';
import CraftingUI from '../ui/CraftingUI.js';
import Minimap from '../ui/Minimap.js';
import QuestUI from '../ui/QuestUI.js';
import LootBanner from '../ui/LootBanner.js';
import MultiplayerUI from '../ui/MultiplayerUI.js';

export default class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene', active: true });
  }

  create() {
    // WorldScene.create() runs before this because BootScene starts
    // WorldScene first and launches UIScene right after — registry
    // values are already set by the time we get here.
    const worldScene = this.scene.get('WorldScene');

    const waitForSystems = () => {
      const inventory = worldScene.registry.get('inventory');
      const crafting = worldScene.registry.get('crafting');
      const questSystem = worldScene.registry.get('questSystem');
      const multiplayerSystem = worldScene.registry.get('multiplayerSystem');

      if (!inventory || !crafting || !questSystem || !multiplayerSystem) {
        // Systems not ready yet this frame — try again next tick.
        this.time.delayedCall(0, waitForSystems);
        return;
      }

      this.hud = new HUD(this);
      this.inventoryUI = new InventoryUI(this, inventory);
      this.craftingUI = new CraftingUI(this, crafting, inventory);
      this.minimap = new Minimap(this, worldScene);
      this.questUI = new QuestUI(this, questSystem);
      this.lootBanner = new LootBanner(this);
      this.multiplayerUI = new MultiplayerUI(this, multiplayerSystem);

      EventBus.on('ui:toggle-inventory', () => {
        this.inventoryUI.toggle();
        if (this.inventoryUI.visible && this.craftingUI.visible) this.craftingUI.toggle();
      });
      EventBus.on('ui:toggle-multiplayer', () => this.multiplayerUI.toggle());
      EventBus.on('ui:toggle-crafting', () => {
        this.craftingUI.toggle();
        if (this.craftingUI.visible && this.inventoryUI.visible) this.inventoryUI.toggle();
      });
    };

    waitForSystems();
  }

  update() {
    if (this.minimap) this.minimap.redraw();
  }
}
