import EventBus from '../core/EventBus.js';
import { PLAYER } from '../core/GameConfig.js';

const STAT_KEYS = ['vit','dex','wis','atk','def','spd'];

export default class StatSystem {
  constructor() {
    this.base = {
      maxHealth: PLAYER.MAX_HEALTH,
      maxMana: 100,
      attackDamage: PLAYER.BASE_DAMAGE,
      moveSpeed: PLAYER.SPEED,
      critChance: 0.05,
    };

    this.progression = {
      level: 1,
      xp: 0,
      xpToNext: 50,
      bonusHealth: 0,
      bonusDamage: 0,
    };

    // Permanent choices earned from quests.
    this.questBoosts = {
      vit: 0, dex: 0, wis: 0, atk: 0, def: 0, spd: 0,
      health: 0,
      mana: 0,
    };

    this.equipment = {
      vit:0, dex:0, wis:0, atk:0, def:0, spd:0,
      health:0, mana:0,
      defense:0,
      speedFlat:0,
      critChance:0,
      lootBonus:0,
    };

    this.lastInventory = null;
    this._regenAccumulator = 0;

    this.stats = {
      health: PLAYER.MAX_HEALTH,
      maxHealth: PLAYER.MAX_HEALTH,
      mana: 100,
      maxMana: 100,
      attackDamage: PLAYER.BASE_DAMAGE,
      moveSpeed: PLAYER.SPEED,
      critChance: 0.05,
      defense: 0,
      vitality:0,
      dexterity:0,
      wisdom:0,
      attack:0,
      speed:0,
      attackSpeedMultiplier:1,
      healthRegen:0,
      manaRegen:2,
      lootBonus:0,
      level:1,
      xp:0,
      xpToNext:50,
    };
  }

  get(stat) { return this.stats[stat]; }

  _equipmentDefs(inventory) {
    if (!inventory) return [];
    const armor = inventory.getEquippedArmorDefs?.() || {};
    return [
      inventory.getEquippedWeaponDef?.(),
      inventory.getEquippedToolDef?.(),
      inventory.getEquippedUtilityDef?.(),
      armor.head, armor.chest, armor.boots,
    ].filter(Boolean);
  }

  recalculateFromEquipment(inventory, preserveRatios = true) {
    this.lastInventory = inventory;
    const oldMaxHealth = this.stats.maxHealth || this.base.maxHealth;
    const oldMaxMana = this.stats.maxMana || this.base.maxMana;
    const healthRatio = oldMaxHealth > 0 ? this.stats.health / oldMaxHealth : 1;
    const manaRatio = oldMaxMana > 0 ? this.stats.mana / oldMaxMana : 1;

    const eq = {
      vit:0, dex:0, wis:0, atk:0, def:0, spd:0,
      health:0, mana:0,
      defense:0,
      speedFlat:0,
      critChance:0,
      lootBonus:0,
    };

    for (const def of this._equipmentDefs(inventory)) {
      eq.defense += def.defense || 0;
      eq.health += def.healthBonus || 0;
      eq.speedFlat += def.speedBonus || 0;
      eq.critChance += def.critBonus || 0;
      eq.lootBonus += def.lootBonus || 0;
      const bonuses = def.statBonuses || {};
      for (const key of STAT_KEYS) eq[key] += bonuses[key] || 0;
      eq.health += bonuses.health || 0;
      eq.mana += bonuses.mana || 0;
    }
    this.equipment = eq;

    const vit = this.questBoosts.vit + eq.vit;
    const dex = this.questBoosts.dex + eq.dex;
    const wis = this.questBoosts.wis + eq.wis;
    const atk = this.questBoosts.atk + eq.atk;
    const def = this.questBoosts.def + eq.def + eq.defense;
    const spd = this.questBoosts.spd + eq.spd;

    this.stats.vitality = vit;
    this.stats.dexterity = dex;
    this.stats.wisdom = wis;
    this.stats.attack = atk;
    this.stats.defense = def;
    this.stats.speed = spd;
    this.stats.maxHealth = this.base.maxHealth + this.progression.bonusHealth + this.questBoosts.health + eq.health;
    this.stats.maxMana = this.base.maxMana + this.questBoosts.mana + eq.mana;
    this.stats.attackDamage = this.base.attackDamage + this.progression.bonusDamage + atk * 1.6;
    this.stats.moveSpeed = this.base.moveSpeed + spd * 2 + eq.speedFlat;
    this.stats.critChance = this.base.critChance + eq.critChance;
    this.stats.attackSpeedMultiplier = 1 + dex * 0.018;
    this.stats.healthRegen = vit * 0.18;
    this.stats.manaRegen = 2 + wis * 0.28;
    this.stats.lootBonus = eq.lootBonus;
    this.stats.level = this.progression.level;
    this.stats.xp = this.progression.xp;
    this.stats.xpToNext = this.progression.xpToNext;

    this.stats.health = preserveRatios
      ? Phaser.Math.Clamp(Math.round(this.stats.maxHealth * healthRatio), 1, this.stats.maxHealth)
      : this.stats.maxHealth;
    this.stats.mana = preserveRatios
      ? Phaser.Math.Clamp(Math.round(this.stats.maxMana * manaRatio), 0, this.stats.maxMana)
      : this.stats.maxMana;

    this._emitAll();
  }

  boostStat(key, amount = 1) {
    if (!(key in this.questBoosts)) return false;
    this.questBoosts[key] += amount;
    this.recalculateFromEquipment(this.lastInventory, true);
    EventBus.emit('player:stat-boosted', { key, amount, totals: { ...this.questBoosts } });
    return true;
  }

  tick(deltaMs) {
    this._regenAccumulator += deltaMs;
    if (this._regenAccumulator < 250) return;
    const seconds = this._regenAccumulator / 1000;
    this._regenAccumulator = 0;

    if (this.stats.health > 0 && this.stats.health < this.stats.maxHealth && this.stats.healthRegen > 0) {
      this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + this.stats.healthRegen * seconds);
      EventBus.emit('player:health-changed', { current:this.stats.health, max:this.stats.maxHealth });
    }
    if (this.stats.mana < this.stats.maxMana) {
      this.stats.mana = Math.min(this.stats.maxMana, this.stats.mana + this.stats.manaRegen * seconds);
      EventBus.emit('player:mana-changed', { current:this.stats.mana, max:this.stats.maxMana });
    }
  }

  spendMana(amount) {
    if (amount <= 0) return true;
    if (this.stats.mana < amount) return false;
    this.stats.mana -= amount;
    EventBus.emit('player:mana-changed', { current:this.stats.mana, max:this.stats.maxMana });
    return true;
  }

  takeDamage(amount) {
    // Defense is a smooth percentage reduction rather than flat subtraction.
    const mitigation = 100 / (100 + Math.max(0, this.stats.defense) * 5.5);
    const reduced = Math.max(1, Math.round(amount * mitigation));
    this.stats.health = Math.max(0, this.stats.health - reduced);
    EventBus.emit('player:health-changed', { current:this.stats.health, max:this.stats.maxHealth });
    if (this.stats.health <= 0) EventBus.emit('player:died');
    return this.stats.health;
  }

  heal(amount) {
    this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + amount);
    EventBus.emit('player:health-changed', { current:this.stats.health, max:this.stats.maxHealth });
  }

  addXP(amount) {
    this.progression.xp += amount;
    let leveled = false;
    while (this.progression.xp >= this.progression.xpToNext) {
      this.progression.xp -= this.progression.xpToNext;
      this.progression.level += 1;
      this.progression.xpToNext = Math.round(this.progression.xpToNext * 1.35);
      this.progression.bonusHealth += 6;
      this.progression.bonusDamage += 1;
      leveled = true;
      EventBus.emit('player:leveled-up', { level:this.progression.level });
    }
    this.recalculateFromEquipment(this.lastInventory, !leveled);
  }

  syncFromInventory(inventory, preserveRatios = true) {
    this.recalculateFromEquipment(inventory, preserveRatios);
  }

  reset() {
    this.stats.health = this.stats.maxHealth;
    this.stats.mana = this.stats.maxMana;
    this._emitAll();
  }

  _emitAll() {
    EventBus.emit('player:health-changed', { current:this.stats.health, max:this.stats.maxHealth });
    EventBus.emit('player:mana-changed', { current:this.stats.mana, max:this.stats.maxMana });
    EventBus.emit('player:xp-changed', { xp:this.stats.xp, xpToNext:this.stats.xpToNext, level:this.stats.level });
    EventBus.emit('player:stats-changed', { ...this.stats, questBoosts:{...this.questBoosts} });
  }
}
