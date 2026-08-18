import EventBus from '../core/EventBus.js';
import { getItemDef } from '../data/items.js';

export default class CraftingUI {
  constructor(scene, craftingSystem, inventorySystem) {
    this.scene = scene;
    this.crafting = craftingSystem;
    this.inventory = inventorySystem;
    this.visible = false;
    this.page = 0;
    this.perPage = 6;

    this.container = scene.add.container(scene.scale.width / 2 - 240, 44).setScrollFactor(0).setDepth(2000);
    this.bg = scene.add.rectangle(0, 0, 480, 320, 0x595959, 0.96).setOrigin(0).setStrokeStyle(2, 0x252525, 1);
    this.inner = scene.add.rectangle(10, 28, 460, 282, 0x6a6a6a, 1).setOrigin(0).setStrokeStyle(2, 0xb7b7b7, 1);
    this.title = scene.add.text(16, 8, 'CRAFTING  [C]', {
      fontSize: '12px', color: '#ffffff', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    });
    this.pageLabel = scene.add.text(432, 8, '1/1', {
      fontSize: '10px', color: '#ffd671', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(1, 0);
    this.container.add([this.bg, this.inner, this.title, this.pageLabel]);

    this.rows = [];
    this.prev = scene.add.text(14, 292, '< PREV', {
      fontSize: '10px', color: '#ffd671', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    }).setInteractive({ useHandCursor: true });
    this.next = scene.add.text(462, 292, 'NEXT >', {
      fontSize: '10px', color: '#ffd671', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.prev.on('pointerdown', () => { if (this.page > 0) { this.page--; this._redraw(); } });
    this.next.on('pointerdown', () => { this.page++; this._redraw(); });
    this.container.add([this.prev, this.next]);

    this.container.setVisible(false);
    EventBus.on('inventory:changed', () => this._redraw());
    scene.scale.on('resize', () => this._reposition());
    this._reposition();
    this._redraw();
  }

  toggle() {
    this.visible = !this.visible;
    this.container.setVisible(this.visible);
    if (this.visible) this._redraw();
  }

  _reposition() {
    this.container.setPosition(this.scene.scale.width / 2 - 240, 44);
  }

  _clearRows() {
    this.rows.forEach((r) => r.destroy());
    this.rows = [];
  }

  _redraw() {
    this._clearRows();
    const recipes = this.crafting.getAvailableRecipes();
    const pages = Math.max(1, Math.ceil(recipes.length / this.perPage));
    this.page = Math.min(this.page, pages - 1);
    this.pageLabel.setText(`${this.page + 1}/${pages}`);
    this.prev.setVisible(this.page > 0);
    this.next.setVisible(this.page < pages - 1);

    const shown = recipes.slice(this.page * this.perPage, (this.page + 1) * this.perPage);
    let y = 40;
    shown.forEach((recipe) => {
      const panel = this.scene.add.rectangle(18, y, 444, 40, recipe.canCraft ? 0x55633d : 0x584646, 1).setOrigin(0)
        .setStrokeStyle(2, recipe.canCraft ? 0xc9ba7f : 0x998484, 1);
      const result = getItemDef(recipe.result.itemId);
      const title = this.scene.add.text(28, y + 6, result.name, {
        fontSize: '11px', color: '#ffffff', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
      });
      const req = this.scene.add.text(28, y + 20,
        recipe.requires.map((r) => `${getItemDef(r.itemId)?.name || r.itemId} ${this.inventory.getQuantity(r.itemId)}/${r.amount}`).join('  |  '), {
          fontSize: '9px', color: recipe.canCraft ? '#eef6d2' : '#ffd1d1', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
          wordWrap: { width: 330 },
        });
      const button = this.scene.add.text(415, y + 12, recipe.canCraft ? 'MAKE' : 'LOCK', {
        fontSize: '10px', color: recipe.canCraft ? '#fff4ad' : '#c9a0a0', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
      }).setOrigin(1, 0);

      if (recipe.canCraft) {
        panel.setInteractive({ useHandCursor: true });
        title.setInteractive({ useHandCursor: true });
        panel.on('pointerdown', () => this.crafting.craft(recipe.id));
        title.on('pointerdown', () => this.crafting.craft(recipe.id));
      }
      this.container.add([panel, title, req, button]);
      this.rows.push(panel, title, req, button);
      y += 42;
    });
  }
}
