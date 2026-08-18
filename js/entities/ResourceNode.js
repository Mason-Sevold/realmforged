import { DEPTHS, RESOURCE_NODE } from '../core/GameConfig.js';
import EventBus from '../core/EventBus.js';

export default class ResourceNode extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, def, inventory) {
    super(scene, x, y, def.texture);
    this.scene = scene;
    this.def = def;
    this.inventory = inventory;
    this.netId = null;
    this.resourceKey = null;
    this.respawnAtEpoch = null;
    this.respawnTimer = null;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setImmovable(true);
    this.setPushable(false);
    this.body.moves = false;
    this.body.setVelocity(0, 0);
    this.setDepth(DEPTHS.RESOURCE);

    this.maxHealth = def.health;
    this.health = def.health;
    this.depleted = false;
  }

  takeDamage(amount, actorUid = null, authoritative = false) {
    if (this.depleted) return;
    const mp = this.scene.multiplayerSystem;
    if (mp?.connected && !mp.isWorldHost && !authoritative && this.netId) {
      mp.requestResourceDamage(this.netId, amount);
      return;
    }
    if (mp?.connected && mp.isWorldHost && !actorUid) actorUid = mp.uid;

    this.health -= amount;
    this.body.setVelocity(0, 0);
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.active && this.clearTint());
    this.scene.tweens.add({ targets:this, scaleX:1.08, scaleY:.94, duration:45, yoyo:true });
    if (this.health <= 0) this._deplete(actorUid);
  }

  _grantDrops(actorUid) {
    const items = [];
    this.def.drops.forEach((drop) => {
      const amount = Phaser.Math.Between(drop.min, drop.max);
      items.push({ itemId:drop.itemId, amount, gathered:true });
    });

    const mp = this.scene.multiplayerSystem;
    if (mp?.connected && mp.isWorldHost && actorUid && actorUid !== mp.uid) {
      mp.sendItems(actorUid, items);
      return;
    }
    for (const item of items) {
      this.inventory.addItem(item.itemId, item.amount);
      EventBus.emit('resource:gathered', { itemId:item.itemId, amount:item.amount });
      this._spawnPopText(`+${item.amount} ${item.itemId}`);
    }
  }

  _deplete(actorUid = null) {
    this.depleted = true;
    this._grantDrops(actorUid);
    this.setVisible(false);
    this.setActive(false);
    this.body.enable = false;

    const delay = this.def.respawnMs || RESOURCE_NODE.RESPAWN_MS;
    this.respawnAtEpoch = Date.now() + delay;
    this._scheduleRespawn(delay);
  }

  _scheduleRespawn(delay) {
    if (this.respawnTimer) this.respawnTimer.remove(false);
    const mp = this.scene.multiplayerSystem;
    if (mp?.connected && !mp.isWorldHost) return;
    this.respawnTimer = this.scene.time.delayedCall(Math.max(0, delay), () => this._respawn());
  }

  _respawn() {
    this.health = this.maxHealth;
    this.depleted = false;
    this.respawnAtEpoch = null;
    this.setVisible(true);
    this.setActive(true);
    this.body.enable = true;
    this.body.moves = false;
    this.body.setVelocity(0, 0);
  }

  applyHostedState(state = {}) {
    if (Number.isFinite(state.health)) this.health = state.health;
    this.respawnAtEpoch = Number(state.respawnAtEpoch) || null;
    const depleted = !!state.depleted;
    this.depleted = depleted;
    this.setVisible(!depleted);
    this.setActive(!depleted);
    this.body.enable = !depleted;
    if (this.scene.multiplayerSystem?.isWorldHost && depleted && this.respawnAtEpoch) {
      const remaining = this.respawnAtEpoch - Date.now();
      if (remaining <= 0) this._respawn(); else this._scheduleRespawn(remaining);
    }
  }

  toHostedState() {
    return {
      type:this.resourceKey,
      x:Math.round(this.x*10)/10,
      y:Math.round(this.y*10)/10,
      health:this.health,
      depleted:this.depleted,
      respawnAtEpoch:this.respawnAtEpoch || null,
    };
  }

  _spawnPopText(text) {
    const label = this.scene.add.text(this.x, this.y - 20, text, { fontSize:'12px', color:'#ffdd66', fontFamily:'monospace' });
    label.setDepth(DEPTHS.UI);
    this.scene.tweens.add({ targets:label, y:label.y-24, alpha:0, duration:700, onComplete:()=>label.destroy() });
  }

  preDestroy() {
    if (this.respawnTimer) this.respawnTimer.remove(false);
    super.preDestroy();
  }
}
