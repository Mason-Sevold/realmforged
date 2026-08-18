// Enemy.js
//
// Base class for ALL enemies. Reads its stat block from enemies.js so a
// new enemy type (Wolf, Spider, Skeleton Archer...) in a later version
// is just a new data entry + a thin subclass (see enemies/Slime.js) that
// only overrides behavior that's actually unique — not stats, not the
// damage/death/loot plumbing, which lives here once.

import { DEPTHS } from '../core/GameConfig.js';
import EventBus from '../core/EventBus.js';

export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, def, inventory, statSystem) {
    super(scene, x, y, def.texture);
    this.scene = scene;
    this.def = def;
    this.inventory = inventory;
    this.statSystem = statSystem;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTHS.ENEMY);
    this.setCollideWorldBounds(true);

    this.netId = null;
    this.difficultyMultiplier = 1;
    this.maxHealth = def.health;
    this.health = def.health;
    this.isBoss = !!def.boss;
    this.lastAttackTime = 0;

    this._makeHealthBar();
  }

  _makeHealthBar() {
    const width = this.def.boss ? 76 : 26;
    const yOffset = this.def.boss ? -42 : -20;
    this.healthBarWidth = width;
    this.healthBarYOffset = yOffset;
    this.healthBarBg = this.scene.add.rectangle(this.x, this.y + yOffset, width, this.def.boss ? 7 : 4, 0x220000);
    this.healthBar = this.scene.add.rectangle(this.x, this.y + yOffset, width, this.def.boss ? 7 : 4, this.def.boss ? 0xff7a35 : 0xff3333);
    this.healthBarBg.setDepth(DEPTHS.UI);
    this.healthBar.setDepth(DEPTHS.UI);
    if (this.def.boss) {
      this.nameLabel = this.scene.add.text(this.x, this.y + yOffset - 15, this.def.name, { fontSize:'10px', color:'#ffe7ae', fontFamily:'monospace', stroke:'#000', strokeThickness:3 }).setOrigin(.5).setDepth(DEPTHS.UI);
    }
  }

  updateHealthBar() {
    if (!this.active) return;
    const width = this.healthBarWidth || 26;
    const yOffset = this.healthBarYOffset || -20;
    this.healthBarBg.setPosition(this.x, this.y + yOffset);
    this.healthBar.setPosition(this.x, this.y + yOffset);
    if (this.nameLabel) this.nameLabel.setPosition(this.x, this.y + yOffset - 15);
    if (this.def.boss && this.bossEngaged && (!this._lastBossHudEmit || this.scene.time.now - this._lastBossHudEmit > 100)) {
      this._lastBossHudEmit = this.scene.time.now;
      EventBus.emit('boss:health', { active:true, name:this.def.name, current:this.health, max:this.maxHealth });
    }
    const pct = Math.max(0, this.health / this.maxHealth);
    this.healthBar.width = width * pct;
    this.healthBar.x = this.x - (width - width * pct) / 2;
  }

  takeDamage(amount, sourceX, sourceY, isCrit = false, actorUid = null, authoritative = false) {
    if (!this.active) return;
    const mp = this.scene.multiplayerSystem;
    if (mp?.connected && !mp.isWorldHost && !authoritative && this.netId) {
      mp.requestEnemyDamage(this.netId, amount, sourceX, sourceY, isCrit);
      return;
    }
    if (mp?.connected && mp.isWorldHost && !actorUid) actorUid = mp.uid;
    this.health -= amount;

    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => {
      if (this.active) this.clearTint();
    });

    this._spawnDamageNumber(amount, isCrit);

    // Bosses barely move from knockback; smaller mobs can be displaced.
    const angle = Phaser.Math.Angle.Between(sourceX, sourceY, this.x, this.y);
    const kb = this.def.boss ? 18 : 160;
    this.setVelocity(Math.cos(angle) * kb, Math.sin(angle) * kb);

    if (this.health <= 0) {
      this._die(actorUid);
    }
  }

  _spawnDamageNumber(amount, isCrit) {
    const label = this.scene.add.text(
      this.x + Phaser.Math.Between(-6, 6),
      this.y - 10,
      isCrit ? `${amount}!` : `${amount}`,
      {
        fontSize: isCrit ? '16px' : '13px',
        color: isCrit ? '#ffcc33' : '#ffffff',
        fontFamily: 'monospace',
        fontStyle: isCrit ? 'bold' : 'normal',
      }
    );
    label.setDepth(DEPTHS.UI);
    this.scene.tweens.add({
      targets: label,
      y: label.y - 26,
      alpha: 0,
      duration: 600,
      onComplete: () => label.destroy(),
    });
  }

  _die(actorUid = null) {
    const mp = this.scene.multiplayerSystem;
    const items = [];
    (this.def.lootTable || []).forEach((drop) => {
      if (Math.random() <= drop.chance) {
        items.push({ itemId:drop.itemId, amount:Phaser.Math.Between(drop.min, drop.max) });
      }
    });

    const reward = {
      type:'grant',
      items,
      xp:this.def.xp || 0,
      enemyKilled:this.def.id,
      boss:!!this.def.boss,
      bossName:this.def.name,
    };

    if (mp?.connected && mp.isWorldHost && actorUid && actorUid !== mp.uid) {
      mp.sendReward(actorUid, reward);
    } else {
      items.forEach((item) => this.inventory.addItem(item.itemId, item.amount));
      if (this.statSystem) this.statSystem.addXP(this.def.xp || 0);
    }

    const deathPayload = { enemyType:this.def.id, x:this.x, y:this.y, boss:!!this.def.boss, actorUid };
    EventBus.emit('enemy:world-died', deathPayload);
    const localActor = !mp?.connected || !actorUid || actorUid === mp.uid;
    if (localActor) EventBus.emit('enemy:died', deathPayload);
    if (this.def.boss) {
      EventBus.emit('boss:world-defeated', { enemyType:this.def.id, name:this.def.name, x:this.x, y:this.y, actorUid });
      if (mp?.connected && mp.isWorldHost) mp.broadcastFx({ type:'banner', title:`${this.def.name} DEFEATED`, subtitle:'The shared world grows quieter... for now.', color:0xffd36e });
      if (localActor) EventBus.emit('boss:defeated', { enemyType:this.def.id, name:this.def.name, x:this.x, y:this.y });
      EventBus.emit('boss:health', { active:false, name:this.def.name, current:0, max:this.maxHealth });
    }

    this.healthBarBg.destroy();
    this.healthBar.destroy();
    if (this.nameLabel) this.nameLabel.destroy();
    this.destroy();
  }

  preDestroy() {
    if (this.healthBarBg) this.healthBarBg.destroy();
    if (this.healthBar) this.healthBar.destroy();
    if (this.nameLabel) this.nameLabel.destroy();
  }
}
