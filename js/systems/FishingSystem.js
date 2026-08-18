import EventBus from '../core/EventBus.js';

export default class FishingSystem {
  constructor(scene, player, inventory, terrainLookup) {
    this.scene = scene;
    this.player = player;
    this.inventory = inventory;
    this.terrainLookup = terrainLookup;
    this.state = 'idle';
    this.castPoint = null;
    this.biteTimer = null;
    this.escapeTimer = null;
    this.float = null;
    this.line = null;
  }

  interact() {
    const tool = this.inventory.getEquippedToolDef();
    if (!tool || tool.toolType !== 'fishingrod') {
      EventBus.emit('fishing:message', 'Equip a Fishing Rod first.');
      return false;
    }

    if (this.state === 'waiting') {
      EventBus.emit('fishing:message', 'No bite yet...');
      return false;
    }

    if (this.state === 'bite') {
      this._reelCatch();
      return true;
    }

    const spot = this._findWaterSpot();
    if (!spot) {
      EventBus.emit('fishing:message', 'Stand near the shoreline or open water to cast.');
      return false;
    }

    this._cast(spot);
    return true;
  }

  cancel() {
    this._clearTimers();
    this._clearVisuals();
    this.state = 'idle';
  }

  _findWaterSpot() {
    const px = this.player.x;
    const py = this.player.y;
    const aim = this.player.aimAngle;
    const samples = [240, 320, 400, 480, 560];
    for (const dist of samples) {
      const x = px + Math.cos(aim) * dist;
      const y = py + Math.sin(aim) * dist;
      const terrain = this.terrainLookup(x, y);
      if (terrain && (terrain.key === 'shallow_water' || terrain.key === 'deep_water')) {
        return { x, y, terrain: terrain.key };
      }
    }
    // fallback: detect any nearby water around player
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const x = px + Math.cos(a) * 460;
      const y = py + Math.sin(a) * 460;
      const terrain = this.terrainLookup(x, y);
      if (terrain && (terrain.key === 'shallow_water' || terrain.key === 'deep_water')) {
        return { x, y, terrain: terrain.key };
      }
    }
    return null;
  }

  _cast(spot) {
    this.state = 'waiting';
    this.castPoint = spot;
    this._clearVisuals();

    this.line = this.scene.add.graphics().setDepth(30);
    this.line.lineStyle(1, 0xf8fafc, 0.8);
    this.line.beginPath();
    this.line.moveTo(this.player.x, this.player.y - 4);
    this.line.lineTo(spot.x, spot.y);
    this.line.strokePath();

    this.float = this.scene.add.circle(spot.x, spot.y, 5, 0xffef8a, 1)
      .setStrokeStyle(2, 0x9f1239, 1)
      .setDepth(31);

    EventBus.emit('fishing:message', 'Line cast... wait for a bite.');
    const wait = Phaser.Math.Between(1700, 4200);
    this.biteTimer = this.scene.time.delayedCall(wait, () => this._bite());
  }

  _bite() {
    if (this.state !== 'waiting') return;
    this.state = 'bite';
    if (this.float) {
      this.scene.tweens.add({ targets: this.float, scaleX: 1.8, scaleY: 0.55, yoyo: true, repeat: 4, duration: 95 });
    }
    EventBus.emit('fishing:message', 'BITE! Press F now!');
    this.escapeTimer = this.scene.time.delayedCall(1250, () => {
      if (this.state !== 'bite') return;
      EventBus.emit('fishing:message', 'The fish got away.');
      this.cancel();
    });
  }

  _reelCatch() {
    const deep = this.castPoint?.terrain === 'deep_water';
    let area = 'shore';
    if (this.castPoint.y > 2850 || this.castPoint.x > 2450) area = 'ash';
    else if (this.castPoint.x < 1200) area = 'forest';
    else if (this.scene.crystalCluster && Phaser.Math.Distance.Between(this.castPoint.x, this.castPoint.y, this.scene.crystalCluster.x, this.scene.crystalCluster.y) < 520) area = 'crystal';
    const roll = Math.random();
    let itemId = 'sunfin';

    if (deep) {
      if (roll < 0.04) itemId = 'abyssal_eel';
      else if (roll < 0.20) itemId = 'stormray';
      else if (roll < 0.50) itemId = 'glassminnow';
      else itemId = 'sunfin';
    } else if (area === 'ash') {
      itemId = roll < 0.16 ? 'emberkoi' : roll < 0.45 ? 'glassminnow' : 'sunfin';
    } else if (area === 'forest') {
      itemId = roll < 0.35 ? 'mossgill' : 'sunfin';
    } else if (area === 'crystal') {
      itemId = roll < 0.28 ? 'glassminnow' : 'sunfin';
    } else {
      itemId = roll < 0.18 ? 'glassminnow' : 'sunfin';
    }

    this.inventory.addItem(itemId, 1);
    EventBus.emit('fishing:caught', { itemId, terrain:this.castPoint?.terrain || 'shallow_water' });
    if (Math.random() < 0.07) {
      const bonus = deep ? 'silver_ore' : 'slime_gel';
      this.inventory.addItem(bonus, 1);
      EventBus.emit('fishing:message', `Caught ${this._pretty(itemId)} + bonus ${this._pretty(bonus)}!`);
    } else {
      EventBus.emit('fishing:message', `Caught ${this._pretty(itemId)}!`);
    }

    this.cancel();
  }

  _pretty(id) {
    return id.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  }

  _clearTimers() {
    if (this.biteTimer) this.biteTimer.remove(false);
    if (this.escapeTimer) this.escapeTimer.remove(false);
    this.biteTimer = null;
    this.escapeTimer = null;
  }

  _clearVisuals() {
    if (this.float) this.float.destroy();
    if (this.line) this.line.destroy();
    this.float = null;
    this.line = null;
  }
}
