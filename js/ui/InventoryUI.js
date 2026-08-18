import EventBus from '../core/EventBus.js';
import { getItemDef } from '../data/items.js';

const RARITY_COLORS = {
  common: 0xb76f44,
  uncommon: 0x6ab76a,
  rare: 0x63a4ff,
  epic: 0xaf79e8,
  legendary: 0xffca57,
  mythic: 0x74f0ff,
  relic: 0xff765d,
};

export default class InventoryUI {
  constructor(scene, inventorySystem) {
    this.scene = scene;
    this.inventory = inventorySystem;
    this.visible = true;
    this.page = 0;
    this.cols = 8;
    this.rows = 5;
    this.perPage = this.cols * this.rows;
    this.cells = [];
    this.tooltip = null;

    this.container = scene.add.container(0, 0).setScrollFactor(0).setDepth(2000);
    this.bg = scene.add.rectangle(0, 0, 398, 294, 0x231911, 0.96).setOrigin(0).setStrokeStyle(3, 0x8d4f2a, 1);
    this.inner = scene.add.rectangle(10, 28, 378, 224, 0x2d2117, 1).setOrigin(0).setStrokeStyle(2, 0xc17942, 1);
    this.bottom = scene.add.rectangle(10, 256, 378, 28, 0x2b2118, 1).setOrigin(0).setStrokeStyle(2, 0x8d4f2a, 1);
    this.title = scene.add.text(16, 8, 'INVENTORY  [I]', {
      fontSize: '12px', color: '#fff2c9', fontFamily: 'monospace', fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
    });
    this.pageLabel = scene.add.text(356, 8, '1 / 1', {
      fontSize: '10px', color: '#ffd58b', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(1, 0);
    this.tip = scene.add.text(16, 264, 'Click equipable items • Hover for details', {
      fontSize: '9px', color: '#e9d8b6', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    });
    this.container.add([this.bg, this.inner, this.bottom, this.title, this.pageLabel, this.tip]);

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const x = 18 + col * 46;
        const y = 36 + row * 42;
        const slot = scene.add.rectangle(x, y, 38, 34, 0x3b2d22, 1).setOrigin(0).setStrokeStyle(2, 0xc17942, 1);
        const shine = scene.add.rectangle(x + 19, y + 6, 30, 5, 0xffffff, 0.08).setOrigin(0.5, 0.5);
        const icon = scene.add.sprite(x + 19, y + 17, 'pq_resource').setDisplaySize(24, 24).setVisible(false);
        const qty = scene.add.text(x + 35, y + 29, '', {
          fontSize: '8px', color: '#ffffff', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 2,
        }).setOrigin(1, 1);
        const badge = scene.add.text(x + 3, y + 2, '', {
          fontSize: '10px', color: '#ffe278', fontFamily: 'monospace', fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
        });
        const eq = scene.add.text(x + 34, y + 2, '', {
          fontSize: '8px', color: '#f3ffb0', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 2,
        }).setOrigin(1, 0);
        this.container.add([slot, shine, icon, qty, badge, eq]);
        this.cells.push({ slot, shine, icon, qty, badge, eq, itemId: null });
      }
    }

    this.prev = scene.add.text(332, 263, '<', {
      fontSize: '12px', color: '#ffd58b', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    }).setInteractive({ useHandCursor: true });
    this.next = scene.add.text(372, 263, '>', {
      fontSize: '12px', color: '#ffd58b', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    }).setInteractive({ useHandCursor: true });
    this.prev.on('pointerdown', () => { if (this.page > 0) { this.page--; this._redraw(); } });
    this.next.on('pointerdown', () => { this.page++; this._redraw(); });
    this.container.add([this.prev, this.next]);

    scene.scale.on('resize', () => this._reposition());
    this._reposition();
    this.container.setVisible(this.visible);
    EventBus.on('inventory:changed', () => this._redraw());
    this._redraw();
  }

  toggle() {
    this.visible = !this.visible;
    this.container.setVisible(this.visible);
    if (!this.visible) this._hideTooltip();
    if (this.visible) this._redraw();
  }

  _reposition() {
    this.container.setPosition(this.scene.scale.width - 410, this.scene.scale.height - 375);
  }

  _textureForItem(def) {
    if (!def) return 'pq_resource';
    const rarity = def.lootRarity || def.rarity;
    const resourceTextures = {
      wood:'tree', stone:'rock', copper_ore:'ore_copper', iron_ore:'ore_iron', silver_ore:'ore_silver',
      crystal_shard:'ore_crystal', obsidian:'ore_obsidian', emberstone:'ore_emberstone', tin_ore:'ore_tin',
      verdantite:'ore_verdantite', gold_ore:'ore_gold', cobalt_ore:'ore_cobalt', moonstone:'ore_moonstone', starsteel:'ore_starsteel',
    };
    if (def.type === 'resource' && resourceTextures[def.id]) return resourceTextures[def.id];
    if (def.type === 'weapon' && ['legendary', 'mythic', 'relic'].includes(rarity)) return 'pq_starweapon';
    if (def.type === 'weapon') {
      const cls = def.weaponClass || (/axe|hammer/i.test(def.id) ? 'axe' : /wand|staff/i.test(def.id) ? 'wand' : /dagger|knife|fang|dirk/i.test(def.id) ? 'dagger' : 'sword');
      return cls === 'axe' ? 'pq_axe' : cls === 'wand' ? 'pq_wand' : cls === 'dagger' ? 'pq_dagger' : 'pq_sword';
    }
    if (def.type === 'tool') return def.toolType === 'fishingrod' ? 'pq_tool' : 'pq_pickaxe';
    if (def.type === 'utility') return 'pq_pack';
    if (def.type === 'armor') return def.armorSlot === 'head' ? 'pq_helm' : def.armorSlot === 'boots' ? 'pq_boots' : 'pq_chest';
    if (['decor','structure','trap'].includes(def.type)) return 'pq_decor';
    return 'pq_resource';
  }

  _isEquipped(id) {
    return this.inventory.equippedWeapon === id || this.inventory.equippedTool === id || this.inventory.equippedUtility === id || Object.values(this.inventory.equippedArmor).includes(id);
  }

  _sortEntries() {
    return Object.entries(this.inventory.stacks).sort((a, b) => {
      const da = getItemDef(a[0]), db = getItemDef(b[0]);
      const rank = { relic: 6, mythic: 5, legendary: 4, epic: 3, rare: 2, uncommon: 1, common: 0 };
      return (rank[db?.lootRarity || db?.rarity] || 0) - (rank[da?.lootRarity || da?.rarity] || 0) ||
        (db?.tier || 0) - (da?.tier || 0) || a[0].localeCompare(b[0]);
    });
  }

  _redraw() {
    const entries = this._sortEntries();
    const pages = Math.max(1, Math.ceil(entries.length / this.perPage));
    this.page = Math.min(this.page, pages - 1);
    this.pageLabel.setText(`${this.page + 1} / ${pages}`);
    this.prev.setVisible(this.page > 0);
    this.next.setVisible(this.page < pages - 1);
    const shown = entries.slice(this.page * this.perPage, (this.page + 1) * this.perPage);

    this.cells.forEach((cell, idx) => {
      cell.slot.removeAllListeners?.();
      const entry = shown[idx];
      if (!entry) {
        cell.itemId = null;
        cell.icon.setVisible(false);
        cell.qty.setText('');
        cell.badge.setText('');
        cell.eq.setText('');
        cell.slot.removeInteractive();
        cell.slot.setStrokeStyle(2, 0xc17942, 1);
        return;
      }

      const [id, qty] = entry;
      const def = getItemDef(id);
      const rarity = def?.lootRarity || def?.rarity || 'common';
      cell.itemId = id;
      cell.icon.setVisible(true).setTexture(this._textureForItem(def)).setPosition(cell.slot.x + 19, cell.slot.y + 17).setDisplaySize(24, 24).clearTint();
      cell.qty.setText(qty > 1 ? String(qty) : '');
      cell.badge.setText(def?.badge || '');
      cell.badge.setColor(rarity === 'relic' ? '#ff7a70' : rarity === 'mythic' ? '#8eeeff' : '#ffe278');
      cell.eq.setText(this._isEquipped(id) ? 'E' : '');
      const border = this._isEquipped(id) ? 0xfff0a0 : (RARITY_COLORS[rarity] || 0xc17942);
      cell.slot.setStrokeStyle(2, border, 1);
      cell.slot.setInteractive({ useHandCursor: true });
      cell.slot.on('pointerover', () => this._showTooltip(id));
      cell.slot.on('pointerout', () => this._hideTooltip());
      cell.slot.on('pointerdown', () => {
        if (['weapon', 'tool', 'armor', 'utility'].includes(def?.type)) this.inventory.equip(id);
      });
    });
  }

  _showTooltip(itemId) {
    this._hideTooltip();
    const def = getItemDef(itemId);
    if (!def) return;
    const rarity = def.lootRarity || def.rarity || 'common';
    const border = RARITY_COLORS[rarity] || 0xffffff;
    const x = Math.max(16, this.scene.scale.width - 760);
    const y = Math.max(18, this.scene.scale.height - 390);
    const c = this.scene.add.container(x, y).setScrollFactor(0).setDepth(5000);
    const bg = this.scene.add.rectangle(0, 0, 335, 205, 0x111111, 0.97).setOrigin(0).setStrokeStyle(3, border, 1);
    const titleBand = this.scene.add.rectangle(0, 0, 335, 28, 0x24190f, 1).setOrigin(0).setStrokeStyle(0, 0, 0);
    const rarityText = this.scene.add.text(12, 6, `${def.badge || ''} ${(rarity).toUpperCase()}`.trim(), {
      fontSize: '10px', color: Phaser.Display.Color.IntegerToColor(border).rgba, fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    });
    const icon = this.scene.add.sprite(28, 54, this._textureForItem(def)).setOrigin(0.5).setDisplaySize(32, 32);
    const name = this.scene.add.text(50, 38, def.name, {
      fontSize: '14px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
    });

    const lines = [];
    if (def.type === 'weapon') {
      const cls = def.weaponClass || 'sword';
      lines.push(`${cls.toUpperCase()}  DMG ${def.damage || 0}  RNG ${def.range || 0}`);
      lines.push(`Rate ${def.attackSpeed || 1}/s  Crit ${Math.round((def.critChance || 0) * 100)}%`);
    } else if (def.type === 'armor') {
      lines.push(`${(def.armorSlot || 'armor').toUpperCase()}  DEF +${def.defense || 0}  HP +${def.healthBonus || 0}`);
    } else if (def.type === 'tool') {
      lines.push(`${(def.toolType || 'tool').toUpperCase()}  Tier ${def.tier || 1}`);
    } else {
      lines.push(`Tier ${def.tier || 1}`);
      if (def.oreFamily) lines.push(`Ore family: ${def.oreFamily.replace(/_/g, ' ')}`);
    }
    const bonuses = def.statBonuses || {};
    const bonusLine = Object.entries(bonuses).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join('  ');
    if (bonusLine) lines.push(bonusLine);
    if (def.scaling) lines.push(`Scaling: +${def.scaling.factor} / ${def.scaling.stat.toUpperCase()}`);

    const stats = this.scene.add.text(12, 78, lines.join('\n'), {
      fontSize: '10px', color: '#d9d9d9', fontFamily: 'monospace', lineSpacing: 4, stroke: '#000000', strokeThickness: 2,
    });
    const passiveTitle = this.scene.add.text(12, 140, def.passiveName || 'Description', {
      fontSize: '10px', color: '#8eeeff', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    });
    const description = this.scene.add.text(12, 158, def.passiveDescription || def.description || '', {
      fontSize: '9px', color: '#e7e0d4', fontFamily: 'monospace', wordWrap: { width: 310 }, lineSpacing: 3, stroke: '#000000', strokeThickness: 2,
    });

    c.add([bg, titleBand, rarityText, icon, name, stats, passiveTitle, description]);
    this.tooltip = c;
  }

  _hideTooltip() {
    if (this.tooltip) {
      this.tooltip.destroy();
      this.tooltip = null;
    }
  }
}
