import EventBus from '../core/EventBus.js';
import LootChest from '../entities/LootChest.js';
import { getItemDef } from '../data/items.js';
import { getChestChance, rollLootItem, LOOT_RARITIES } from '../data/loot.js';

export default class LootSystem {
  constructor(scene, player, inventory, stats) {
    this.scene = scene;
    this.player = player;
    this.inventory = inventory;
    this.stats = stats;
    this.chests = scene.physics.add.group();

    scene.physics.add.overlap(player, this.chests, (_player, chest) => chest.open());
    EventBus.on('enemy:world-died', this._onEnemyDied, this);
  }

  _onEnemyDied({ enemyType, x, y }) {
    if (this.scene.multiplayerSystem?.connected && !this.scene.multiplayerSystem.isWorldHost) return;
    if (Math.random() > getChestChance(enemyType)) return;
    const chest = new LootChest(this.scene, x, y, this, enemyType);
    chest.netId = this.scene.multiplayerSystem?.createEntityId?.('chest') || `chest_${Date.now()}_${Math.random().toString(36).slice(2,6)}`;
    this.chests.add(chest);
    EventBus.emit('loot:chest-dropped', { enemyType, x, y, netId:chest.netId });
  }

  rollContents() {
    const luck = this.stats.get('lootBonus') || 0;
    const rolls = [rollLootItem(luck)];
    if (Math.random() < 0.16) rolls.push(rollLootItem(luck * 0.5));
    if (Math.random() < 0.025) rolls.push(rollLootItem(luck));

    const items = rolls.map((result) => {
      const def = getItemDef(result.itemId);
      const rarity = LOOT_RARITIES[result.rarity] || LOOT_RARITIES.common;
      return {
        itemId:result.itemId,
        amount:1,
        loot:true,
        rarity:result.rarity,
        badge:def?.badge || rarity.badge,
        label:rarity.label,
        color:rarity.color,
      };
    });

    if (Math.random() < 0.38) {
      const materials = ['wood','stone','tin_ore','copper_ore','iron_ore','silver_ore','slime_gel'];
      const itemId = materials[Math.floor(Math.random() * materials.length)];
      items.push({ itemId, amount:Phaser.Math.Between(1,3), loot:false });
    }
    return items;
  }

  grantContents(items) {
    for (const item of items) {
      this.inventory.addItem(item.itemId, item.amount || 1);
      if (item.loot) {
        const def = getItemDef(item.itemId);
        EventBus.emit('loot:received', {
          itemId:item.itemId,
          item:def,
          rarity:item.rarity,
          badge:item.badge,
          label:item.label,
          color:item.color,
        });
      }
    }
    EventBus.emit('chest:opened', { rolls:items.filter((x)=>x.loot).map((x)=>x.itemId) });
  }

  openChest(chest) {
    const mp = this.scene.multiplayerSystem;
    if (mp?.connected && !mp.isWorldHost && chest.netId) {
      mp.requestChestOpen(chest.netId);
      return false;
    }
    const items = this.rollContents();
    this.grantContents(items);
    return true;
  }

  openHostedChestFor(netId, uid) {
    if (!this.scene.multiplayerSystem?.isWorldHost) return false;
    const chest = this.chests.getChildren().find((c) => c?.active && c.netId === netId);
    if (!chest || chest.opened) return false;
    const mp = this.scene.multiplayerSystem;
    const pos = uid === mp.uid ? {x:this.player.x,y:this.player.y} : mp.getRemoteState(uid);
    if (!pos || Phaser.Math.Distance.Between(chest.x, chest.y, pos.x, pos.y) > 90) return false;
    chest.opened = true;
    chest.body.enable = false;
    const items = this.rollContents();
    if (uid === this.scene.multiplayerSystem.uid) this.grantContents(items);
    else this.scene.multiplayerSystem.sendItems(uid, items, { message:'Shared chest opened.', chestOpened:true });
    if (chest.glow) chest.glow.destroy();
    chest.destroy();
    return true;
  }

  destroy() { EventBus.off('enemy:world-died', this._onEnemyDied, this); }
}
