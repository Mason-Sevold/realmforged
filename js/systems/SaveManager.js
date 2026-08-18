const SAVE_KEY = 'realmforged_save_v1_0';
const LEGACY_KEYS = ['realmforged_save_v0_7','realmforged_save_v0_3','realmforged_save_v0_1'];

export default class SaveManager {
  constructor(inventorySystem, statSystem, questSystem = null) {
    this.inventory = inventorySystem;
    this.stats = statSystem;
    this.questSystem = questSystem;
  }

  save() {
    const payload = {
      version:'1.0',
      savedAt:Date.now(),
      inventory:this.inventory.serialize(),
      stats:{
        stats:{ ...this.stats.stats },
        progression:{ ...this.stats.progression },
        questBoosts:{ ...this.stats.questBoosts },
      },
      quests:this.questSystem?.serialize?.() || null,
      settings:{},
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch (err) {
      console.error('[SaveManager] Failed to save:', err);
      return false;
    }
  }

  load() {
    try {
      let raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        for (const key of LEGACY_KEYS) {
          raw = localStorage.getItem(key);
          if (raw) break;
        }
      }
      if (!raw) return false;
      const payload = JSON.parse(raw);
      this.inventory.deserialize(payload.inventory);
      if (payload.stats) {
        if (payload.stats.progression) Object.assign(this.stats.progression, payload.stats.progression);
        if (payload.stats.questBoosts) Object.assign(this.stats.questBoosts, payload.stats.questBoosts);
        if (payload.stats.stats) {
          // Keep health/mana state when possible, but computed stats are rebuilt after load.
          if (Number.isFinite(payload.stats.stats.health)) this.stats.stats.health = payload.stats.stats.health;
          if (Number.isFinite(payload.stats.stats.mana)) this.stats.stats.mana = payload.stats.stats.mana;
        }
      }
      if (payload.quests && this.questSystem) this.questSystem.deserialize(payload.quests);
      return true;
    } catch (err) {
      console.error('[SaveManager] Failed to load save:', err);
      return false;
    }
  }

  hasSave() { return !!localStorage.getItem(SAVE_KEY); }
  clear() { localStorage.removeItem(SAVE_KEY); }
}
