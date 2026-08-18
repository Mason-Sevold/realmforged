import EventBus from '../core/EventBus.js';
import { QUESTS, STAT_CHOICES } from '../data/quests.js';

export default class QuestSystem {
  constructor(stats) {
    this.stats = stats;
    this.questIndex = 0;
    this.cycle = 0;
    this.progress = 0;
    this.rewardPending = false;
    this.rewardOptions = [];
    this._subscriptions = [];

    const events = [...new Set(QUESTS.map((q) => q.event))];
    events.forEach((eventName) => {
      const handler = (payload) => this._onEvent(eventName, payload);
      EventBus.on(eventName, handler);
      this._subscriptions.push({ eventName, handler });
    });
  }

  get currentQuest() {
    const base = QUESTS[this.questIndex % QUESTS.length];
    const multiplier = 1 + Math.floor(this.cycle / 2) * 0.25;
    return { ...base, target: Math.max(1, Math.round(base.target * multiplier)) };
  }

  _onEvent(eventName, payload) {
    if (this.rewardPending) return;
    const quest = this.currentQuest;
    if (quest.event !== eventName) return;
    if (quest.filter && !quest.filter(payload || {})) return;

    this.progress += 1;
    EventBus.emit('quest:progress', this.getState());
    if (this.progress >= quest.target) this._completeQuest();
  }

  _completeQuest() {
    this.progress = this.currentQuest.target;
    this.rewardPending = true;
    this.rewardOptions = this._rollOptions(3);
    EventBus.emit('quest:completed', this.getState());
    EventBus.emit('quest:reward-options', { quest:this.currentQuest, options:this.rewardOptions });
  }

  _rollOptions(count) {
    const keys = Object.keys(STAT_CHOICES);
    const picked = [];
    while (picked.length < count && keys.length) {
      const idx = Math.floor(Math.random() * keys.length);
      const key = keys.splice(idx, 1)[0];
      picked.push({ ...STAT_CHOICES[key] });
    }
    return picked;
  }

  chooseReward(key) {
    if (!this.rewardPending) return false;
    const choice = this.rewardOptions.find((o) => o.key === key);
    if (!choice) return false;
    this.stats.boostStat(choice.key, choice.amount);
    EventBus.emit('quest:reward-chosen', { choice, quest:this.currentQuest });

    this.rewardPending = false;
    this.rewardOptions = [];
    this.progress = 0;
    this.questIndex += 1;
    if (this.questIndex >= QUESTS.length) {
      this.questIndex = 0;
      this.cycle += 1;
    }
    EventBus.emit('quest:progress', this.getState());
    return true;
  }

  getState() {
    return {
      quest:{ ...this.currentQuest },
      progress:this.progress,
      rewardPending:this.rewardPending,
      rewardOptions:this.rewardOptions.map((o) => ({ ...o })),
      questIndex:this.questIndex,
      cycle:this.cycle,
    };
  }

  serialize() {
    return {
      questIndex:this.questIndex,
      cycle:this.cycle,
      progress:this.progress,
      rewardPending:this.rewardPending,
      rewardOptions:this.rewardOptions.map((o) => ({ ...o })),
    };
  }

  deserialize(data) {
    if (!data) return;
    this.questIndex = Number.isFinite(data.questIndex) ? data.questIndex : 0;
    this.cycle = Number.isFinite(data.cycle) ? data.cycle : 0;
    this.progress = Number.isFinite(data.progress) ? data.progress : 0;
    this.rewardPending = !!data.rewardPending;
    this.rewardOptions = Array.isArray(data.rewardOptions) ? data.rewardOptions : [];
    EventBus.emit('quest:progress', this.getState());
    if (this.rewardPending && this.rewardOptions.length) {
      EventBus.emit('quest:reward-options', { quest:this.currentQuest, options:this.rewardOptions });
    }
  }

  destroy() {
    for (const sub of this._subscriptions) EventBus.off(sub.eventName, sub.handler);
    this._subscriptions = [];
  }
}
