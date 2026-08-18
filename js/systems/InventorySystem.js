import EventBus from '../core/EventBus.js';
import { getItemDef } from '../data/items.js';

const MAX_SLOTS = 120;

export default class InventorySystem {
  constructor() {
    this.stacks = {};
    this.equippedWeapon = null;
    this.equippedTool = null;
    this.equippedUtility = null;
    this.equippedArmor = {
      head: null,
      chest: null,
      boots: null,
    };
  }

  get slotCount() {
    return Object.keys(this.stacks).length;
  }

  addItem(itemId, amount = 1) {
    const def = getItemDef(itemId);
    if (!def) return false;

    if (!this.stacks[itemId] && this.slotCount >= MAX_SLOTS) {
      console.warn('Inventory full — cannot add new item type', itemId);
      return false;
    }

    this.stacks[itemId] = (this.stacks[itemId] || 0) + amount;
    this._emitChanged();
    return true;
  }

  removeItem(itemId, amount = 1) {
    if (!this.hasItem(itemId, amount)) return false;
    this.stacks[itemId] -= amount;
    if (this.stacks[itemId] <= 0) delete this.stacks[itemId];

    if (!this.hasItem(itemId, 1)) {
      if (this.equippedWeapon === itemId) this.equippedWeapon = null;
      if (this.equippedTool === itemId) this.equippedTool = null;
      if (this.equippedUtility === itemId) this.equippedUtility = null;
      Object.keys(this.equippedArmor).forEach((slot) => {
        if (this.equippedArmor[slot] === itemId) this.equippedArmor[slot] = null;
      });
    }

    this._emitChanged();
    return true;
  }

  hasItem(itemId, amount = 1) {
    return (this.stacks[itemId] || 0) >= amount;
  }

  getQuantity(itemId) {
    return this.stacks[itemId] || 0;
  }

  equip(itemId) {
    const def = getItemDef(itemId);
    if (!def || !this.hasItem(itemId, 1)) return false;

    if (def.type === 'weapon') {
      this.equippedWeapon = itemId;
    } else if (def.type === 'tool') {
      this.equippedTool = itemId;
    } else if (def.type === 'utility') {
      this.equippedUtility = itemId;
    } else if (def.type === 'armor') {
      this.equippedArmor[def.armorSlot] = itemId;
    } else {
      return false;
    }

    this._emitChanged();
    return true;
  }

  getEquippedWeaponDef() { return this.equippedWeapon ? getItemDef(this.equippedWeapon) : null; }
  getEquippedToolDef() { return this.equippedTool ? getItemDef(this.equippedTool) : null; }
  getEquippedUtilityDef() { return this.equippedUtility ? getItemDef(this.equippedUtility) : null; }
  getEquippedArmorDefs() {
    return {
      head: this.equippedArmor.head ? getItemDef(this.equippedArmor.head) : null,
      chest: this.equippedArmor.chest ? getItemDef(this.equippedArmor.chest) : null,
      boots: this.equippedArmor.boots ? getItemDef(this.equippedArmor.boots) : null,
    };
  }

  _emitChanged() {
    EventBus.emit('inventory:changed', {
      items: { ...this.stacks },
      equippedWeapon: this.equippedWeapon,
      equippedTool: this.equippedTool,
      equippedUtility: this.equippedUtility,
      equippedArmor: { ...this.equippedArmor },
    });
  }

  serialize() {
    return {
      stacks: { ...this.stacks },
      equippedWeapon: this.equippedWeapon,
      equippedTool: this.equippedTool,
      equippedUtility: this.equippedUtility,
      equippedArmor: { ...this.equippedArmor },
    };
  }

  deserialize(data) {
    if (!data) return;
    this.stacks = { ...(data.stacks || {}) };
    this.equippedWeapon = data.equippedWeapon || null;
    this.equippedTool = data.equippedTool || null;
    this.equippedUtility = data.equippedUtility || null;
    this.equippedArmor = {
      head: data.equippedArmor?.head || null,
      chest: data.equippedArmor?.chest || null,
      boots: data.equippedArmor?.boots || null,
    };
    this._emitChanged();
  }
}
