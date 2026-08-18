import Enemy from '../entities/Enemy.js';
import { ENEMIES } from '../data/enemies.js';
import EventBus from '../core/EventBus.js';

export default class Slime extends Enemy {
  constructor(scene, x, y, inventory, statSystem, enemyKey = 'slime', difficultyMultiplier = 1) {
    const base = ENEMIES[enemyKey] || ENEMIES.slime;
    const mult = Math.max(0.75, difficultyMultiplier || 1);
    const def = {
      ...base,
      health: Math.round(base.health * mult),
      damage: Math.max(1, Math.round(base.damage * (0.86 + (mult - 1) * 0.72))),
      xp: Math.max(1, Math.round((base.xp || 1) * Math.sqrt(mult))),
    };
    super(scene, x, y, def, inventory, statSystem);
    if (def.tint) this.setTint(def.tint);
    if (def.scale) this.setScale(def.scale);
    this.body.setSize(Math.max(14, this.width * 0.72), Math.max(14, this.height * 0.72));

    this.wanderTarget = null;
    this.nextWanderChange = 0;
    this.nextSpecial = scene.time.now + Phaser.Math.Between(500, 1300);
    this.state = 'idle';
    this.stateUntil = 0;
    this.lockedAngle = 0;
    this.strafeSign = Math.random() < 0.5 ? -1 : 1;
    this.specialCounter = 0;
    this.slowUntil = 0;
    this.slowMultiplier = 1;
    this.bossEngaged = false;
    this.dungeonLayout = scene._getDungeonLayoutForPosition?.(x, y) || null;
    this.lastSafePosition = new Phaser.Math.Vector2(x, y);
  }

  updateAI(time, player, playerStatSystem) {
    if (!this.active) return;
    this.currentTargetUid = player?.networkUid || null;
    const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    const wasBossEngaged = this.bossEngaged;
    this.bossEngaged = !!this.def.boss && dist <= this.def.aggroRange;
    if (wasBossEngaged && !this.bossEngaged) EventBus.emit('boss:health', { active:false, name:this.def.name, current:this.health, max:this.maxHealth });
    this.updateHealthBar();
    if (this.dungeonLayout && this.scene._isDungeonWalkable) {
      if (this.scene._isDungeonWalkable(this.dungeonLayout, this.x, this.y)) this.lastSafePosition.set(this.x, this.y);
      else { this.setPosition(this.lastSafePosition.x, this.lastSafePosition.y); this.setVelocity(0, 0); }
    }
    if (this.slowUntil && time > this.slowUntil) {
      this.slowMultiplier = 1;
      this.slowUntil = 0;
      if (this.active) this.clearTint();
    }

    if (dist > this.def.aggroRange) {
      if (this.def.boss) { this.setVelocity(0, 0); return; }
      return this._wander(time);
    }

    switch (this.def.ai) {
      case 'charge': return this._chargeAI(time, player, playerStatSystem, dist);
      case 'orbit_lunge': return this._orbitLungeAI(time, player, playerStatSystem, dist);
      case 'burrow': return this._burrowAI(time, player, playerStatSystem, dist);
      case 'blink_shot': return this._blinkShotAI(time, player, playerStatSystem, dist);
      case 'archer': return this._archerAI(time, player, playerStatSystem, dist, 1);
      case 'poison_hop': return this._poisonHopAI(time, player, playerStatSystem, dist);
      case 'bone_volley': return this._archerAI(time, player, playerStatSystem, dist, 3);
      case 'crystal_dash': return this._crystalDashAI(time, player, playerStatSystem, dist);
      case 'blink_burst': return this._blinkBurstAI(time, player, playerStatSystem, dist);
      case 'blast_hop': return this._blastHopAI(time, player, playerStatSystem, dist);
      case 'fire_spread': return this._fireSpreadAI(time, player, playerStatSystem, dist);
      case 'ambush_spit': return this._ambushSpitAI(time, player, playerStatSystem, dist);
      case 'frost_pack': return this._frostPackAI(time, player, playerStatSystem, dist);
      case 'slam_shards': return this._slamShardsAI(time, player, playerStatSystem, dist);
      case 'star_blink': return this._starBlinkAI(time, player, playerStatSystem, dist);
      case 'swoop': return this._swoopAI(time, player, playerStatSystem, dist);
      case 'shadow_step': return this._shadowStepAI(time, player, playerStatSystem, dist);
      case 'guard_charge': return this._guardChargeAI(time, player, playerStatSystem, dist);
      case 'orbital_barrage': return this._orbitalBarrageAI(time, player, playerStatSystem, dist);
      case 'pack_charge': return this._packChargeAI(time, player, playerStatSystem, dist);
      case 'boss_moss': return this._bossMoss(time, player, playerStatSystem, dist);
      case 'boss_prism': return this._bossPrism(time, player, playerStatSystem, dist);
      case 'boss_ember': return this._bossEmber(time, player, playerStatSystem, dist);
      case 'boss_moon': return this._bossMoon(time, player, playerStatSystem, dist);
      case 'boss_mire': return this._bossMire(time, player, playerStatSystem, dist);
      case 'boss_frost': return this._bossFrost(time, player, playerStatSystem, dist);
      case 'hop_chase':
      default: return this._hopChaseAI(time, player, playerStatSystem, dist);
    }
  }

  _speed(mult = 1) {
    return this.def.speed * mult * (this.slowUntil ? this.slowMultiplier : 1);
  }

  _toward(player, mult = 1, angleOffset = 0) {
    const a = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y) + angleOffset;
    this.setVelocity(Math.cos(a) * this._speed(mult), Math.sin(a) * this._speed(mult));
    return a;
  }

  _wander(time) {
    if (time > this.nextWanderChange) {
      this.nextWanderChange = time + Phaser.Math.Between(1400, 3000);
      const a = Math.random() * Math.PI * 2;
      this.setVelocity(Math.cos(a) * this._speed(0.28), Math.sin(a) * this._speed(0.28));
    }
  }

  _tryContact(player, stats, time, range = this.def.attackRange, mult = 1) {
    if (Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y) > range) return false;
    if (time - this.lastAttackTime < this.def.attackCooldownMs) return false;
    this.lastAttackTime = time;
    if (!player.isInvulnerable(time)) {
      stats.takeDamage(Math.max(1, Math.round(this.def.damage * mult)));
      player.markHit(time);
      EventBus.emit('camera:shake', { duration:100, intensity:.004 });
    }
    return true;
  }

  _hopChaseAI(time, player, stats, dist) {
    const pulse = 0.72 + Math.max(0, Math.sin(time * 0.008)) * 0.95;
    this._toward(player, pulse);
    this._tryContact(player, stats, time);
  }

  _chargeAI(time, player, stats, dist) {
    if (this.state === 'windup') {
      this.setVelocity(0, 0);
      if (time >= this.stateUntil) { this.state = 'charge'; this.stateUntil = time + 540; }
      return;
    }
    if (this.state === 'charge') {
      this.setVelocity(Math.cos(this.lockedAngle) * this._speed(3.2), Math.sin(this.lockedAngle) * this._speed(3.2));
      this._tryContact(player, stats, time, this.def.attackRange + 9, 1.5);
      if (time >= this.stateUntil) { this.state = 'recover'; this.stateUntil = time + 520; this.nextSpecial = time + 1000; }
      return;
    }
    if (this.state === 'recover' && time < this.stateUntil) return this.setVelocity(0, 0);
    this.state = 'idle';
    if (time >= this.nextSpecial && dist < 230) {
      this.lockedAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      this.state = 'windup'; this.stateUntil = time + 420;
      this._telegraphLine(this.lockedAngle, 210, 0xffcf78, 420);
      return;
    }
    this._toward(player, 0.82);
    this._tryContact(player, stats, time);
  }

  _orbitLungeAI(time, player, stats, dist) {
    if (this.state === 'lunge' && time < this.stateUntil) {
      this.setVelocity(Math.cos(this.lockedAngle) * this._speed(2.5), Math.sin(this.lockedAngle) * this._speed(2.5));
      this._tryContact(player, stats, time, 34, 1.25);
      return;
    }
    this.state = 'idle';
    if (time >= this.nextSpecial) {
      this.lockedAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      this.state = 'lunge'; this.stateUntil = time + 320; this.nextSpecial = time + 1200;
      return;
    }
    const toward = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const offset = dist > 130 ? 0.45 * this.strafeSign : 1.35 * this.strafeSign;
    this.setVelocity(Math.cos(toward + offset) * this._speed(1.05), Math.sin(toward + offset) * this._speed(1.05));
  }

  _burrowAI(time, player, stats, dist) {
    if (this.state === 'burrowed') {
      this.setVelocity(0, 0); this.setAlpha(.2);
      if (time >= this.stateUntil) {
        const a = Math.random() * Math.PI * 2;
        this.setPosition(player.x + Math.cos(a) * 58, player.y + Math.sin(a) * 58);
        this.setAlpha(1); this.state = 'emerge'; this.stateUntil = time + 260;
        this._telegraphCircle(this.x, this.y, 48, 0xe8cf88, 260);
      }
      return;
    }
    if (this.state === 'emerge') {
      this._tryContact(player, stats, time, 55, 1.35);
      if (time >= this.stateUntil) { this.state = 'idle'; this.nextSpecial = time + 1500; }
      return;
    }
    if (time >= this.nextSpecial && dist < 270) { this.state = 'burrowed'; this.stateUntil = time + 780; return; }
    this._toward(player, .72);
  }

  _blinkShotAI(time, player, stats, dist) {
    if (time >= this.nextSpecial) {
      const a = Math.random() * Math.PI * 2;
      this.setPosition(player.x + Math.cos(a) * Phaser.Math.Between(115, 175), player.y + Math.sin(a) * Phaser.Math.Between(115, 175));
      const shot = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      this._fireProjectile(shot, 215, this.def.damage, this.def.projectileColor);
      this.nextSpecial = time + 1250;
    }
    this._orbitPlayer(player, dist, 155, .75);
  }

  _archerAI(time, player, stats, dist, count = 1) {
    const desired = this.def.attackRange * .75;
    if (dist < desired * .6) this._toward(player, -.75);
    else if (dist > desired) this._toward(player, .55);
    else this._orbitPlayer(player, dist, desired, .55);
    if (time >= this.nextSpecial) {
      const base = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      for (let i = 0; i < count; i++) this._fireProjectile(base + (i - (count - 1) / 2) * .13, 245, this.def.damage, this.def.projectileColor);
      this.nextSpecial = time + this.def.attackCooldownMs;
    }
  }

  _poisonHopAI(time, player, stats, dist) {
    this._hopChaseAI(time, player, stats, dist);
    if (time >= this.nextSpecial) {
      const a = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      this._fireProjectile(a, 170, Math.round(this.def.damage * .65), this.def.projectileColor, 2400, 6);
      this.nextSpecial = time + 1800;
    }
  }

  _crystalDashAI(time, player, stats, dist) {
    if (this.state === 'dash' && time < this.stateUntil) {
      this.setVelocity(Math.cos(this.lockedAngle) * this._speed(3.0), Math.sin(this.lockedAngle) * this._speed(3.0));
      this._tryContact(player, stats, time, 42, 1.3); return;
    }
    this.state = 'idle';
    if (time >= this.nextSpecial) {
      this.lockedAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      this._telegraphLine(this.lockedAngle, 190, 0x8cf5ff, 280);
      this.scene.time.delayedCall(280, () => { if (this.active) { this.state = 'dash'; this.stateUntil = this.scene.time.now + 360; } });
      this.nextSpecial = time + 1500;
    } else this._toward(player, .65);
  }

  _blinkBurstAI(time, player, stats, dist) {
    if (time >= this.nextSpecial) {
      const a = Math.random() * Math.PI * 2;
      this.setPosition(player.x + Math.cos(a) * 140, player.y + Math.sin(a) * 140);
      for (let i = 0; i < 6; i++) this._fireProjectile(i / 6 * Math.PI * 2, 185, Math.round(this.def.damage * .7), this.def.projectileColor);
      this.nextSpecial = time + 1650;
    }
    this._orbitPlayer(player, dist, 145, .8);
  }

  _blastHopAI(time, player, stats, dist) {
    this._hopChaseAI(time, player, stats, dist);
    if (time >= this.nextSpecial && dist < 115) {
      this._delayedBlast(this.x, this.y, 88, Math.round(this.def.damage * .9), 0xff7a3d, 520, player, stats);
      this.nextSpecial = time + 1900;
    }
  }

  _fireSpreadAI(time, player, stats, dist) {
    const desired = this.def.attackRange * .72;
    if (dist < desired * .55) this._toward(player, -.8);
    else if (dist > desired) this._toward(player, .5);
    else this._orbitPlayer(player, dist, desired, .5);
    if (time >= this.nextSpecial) {
      const base = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      [-.28, 0, .28].forEach((off) => this._fireProjectile(base + off, 225, Math.round(this.def.damage * .8), this.def.projectileColor));
      this.nextSpecial = time + this.def.attackCooldownMs;
    }
  }

  _ambushSpitAI(time, player, stats, dist) {
    // Marsh crawler alternates between hiding, sidestepping, and toxic spit.
    if (this.state === 'mire_hide') {
      this.setVelocity(0, 0);
      this.setAlpha(0.28);
      if (time >= this.stateUntil) {
        const a = Math.random() * Math.PI * 2;
        this.setPosition(player.x + Math.cos(a) * Phaser.Math.Between(90, 150), player.y + Math.sin(a) * Phaser.Math.Between(90, 150));
        this.setAlpha(1);
        this.state = 'idle';
        const shot = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
        [-0.16, 0, 0.16].forEach((off) => this._fireProjectile(shot + off, 185, Math.round(this.def.damage * 0.72), this.def.projectileColor, 2300, 7));
        this.nextSpecial = time + 1500;
      }
      return;
    }
    if (time >= this.nextSpecial && dist < 280) {
      this.state = 'mire_hide';
      this.stateUntil = time + 620;
      this._telegraphCircle(this.x, this.y, 38, 0x75cc6e, 420);
      return;
    }
    this._orbitPlayer(player, dist, 135, .72);
    this._tryContact(player, stats, time, 34, 1.05);
  }

  _frostPackAI(time, player, stats, dist) {
    // Frost wolves strafe, howl, then dash and leave a slowing ice burst.
    if (this.state === 'frost_dash' && time < this.stateUntil) {
      this.setVelocity(Math.cos(this.lockedAngle) * this._speed(3.0), Math.sin(this.lockedAngle) * this._speed(3.0));
      if (this._tryContact(player, stats, time, 44, 1.35)) {
        this._delayedBlast(this.x, this.y, 52, Math.round(this.def.damage * .45), 0xbfeaff, 40, player, stats);
      }
      return;
    }
    this.state = 'idle';
    if (time >= this.nextSpecial && dist < 310) {
      this.lockedAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      this._telegraphLine(this.lockedAngle, 260, 0xcdefff, 300, 5);
      this.scene.time.delayedCall(300, () => {
        if (this.active) { this.state = 'frost_dash'; this.stateUntil = this.scene.time.now + 420; }
      });
      this.nextSpecial = time + 1350;
      return;
    }
    this._orbitPlayer(player, dist, 145, 1.0);
  }

  _slamShardsAI(time, player, stats, dist) {
    // Auric golems advance slowly, then slam and throw radial gold shards.
    this._toward(player, .48);
    this._tryContact(player, stats, time, 52, 1.25);
    if (time < this.nextSpecial) return;
    this.setVelocity(0, 0);
    this._telegraphCircle(this.x, this.y, 88, 0xffd65b, 520);
    this.scene.time.delayedCall(520, () => {
      if (!this.active) return;
      this._delayedBlast(this.x, this.y, 88, Math.round(this.def.damage * .85), 0xffd65b, 20, player, stats);
      for (let i = 0; i < 8; i++) this._fireProjectile(i / 8 * Math.PI * 2, 210, Math.round(this.def.damage * .46), 0xffdc73, 2400, 6);
    });
    this.nextSpecial = time + 1900;
  }

  _starBlinkAI(time, player, stats, dist) {
    // Star sprites blink around the target and draw a rotating constellation burst.
    this._orbitPlayer(player, dist, 175, .9);
    if (time < this.nextSpecial) return;
    const a = Math.random() * Math.PI * 2;
    this.setPosition(player.x + Math.cos(a) * Phaser.Math.Between(130, 210), player.y + Math.sin(a) * Phaser.Math.Between(130, 210));
    const base = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    for (let i = -2; i <= 2; i++) this._fireProjectile(base + i * .13, 270, Math.round(this.def.damage * .55), this.def.projectileColor, 2600, 6);
    this._telegraphCircle(this.x, this.y, 44, 0xffef8b, 220);
    this.nextSpecial = time + 1150;
  }

  _swoopAI(time, player, stats, dist) {
    if (this.state === 'swoop' && time < this.stateUntil) {
      this.setVelocity(Math.cos(this.lockedAngle) * this._speed(2.8), Math.sin(this.lockedAngle) * this._speed(2.8));
      this._tryContact(player, stats, time, 34, 1.15);
      return;
    }
    this.state = 'idle';
    const phase = Math.sin(time * .006 + this.x * .01);
    const base = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    this.setVelocity(Math.cos(base + phase * .8) * this._speed(1.2), Math.sin(base + phase * .8) * this._speed(1.2));
    if (time >= this.nextSpecial) {
      this.lockedAngle = base;
      this.state = 'swoop';
      this.stateUntil = time + 420;
      this.nextSpecial = time + 1200;
    }
  }

  _shadowStepAI(time, player, stats, dist) {
    if (time >= this.nextSpecial) {
      const behind = player.aimAngle + Math.PI;
      this.setPosition(player.x + Math.cos(behind) * 72, player.y + Math.sin(behind) * 72);
      this._telegraphCircle(this.x, this.y, 42, 0x9c77dd, 180);
      this.scene.time.delayedCall(180, () => { if (this.active) this._tryContact(player, stats, this.scene.time.now, 80, 1.45); });
      this.nextSpecial = time + 1450;
    } else this._toward(player, .8);
  }

  _guardChargeAI(time, player, stats, dist) {
    if (this.state === 'guard' && time < this.stateUntil) { this.setVelocity(0, 0); this.setTint(0xa8b2bf); return; }
    if (this.state === 'charge' && time < this.stateUntil) { this.clearTint(); this.setVelocity(Math.cos(this.lockedAngle) * this._speed(2.4), Math.sin(this.lockedAngle) * this._speed(2.4)); this._tryContact(player, stats, time, 46, 1.5); return; }
    this.state = 'idle'; this.clearTint();
    if (time >= this.nextSpecial) {
      this.state = 'guard'; this.stateUntil = time + 480; this.lockedAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      this.scene.time.delayedCall(480, () => { if (this.active) { this.state = 'charge'; this.stateUntil = this.scene.time.now + 520; } });
      this.nextSpecial = time + 1850;
    } else this._toward(player, .55);
  }

  _orbitalBarrageAI(time, player, stats, dist) {
    this._orbitPlayer(player, dist, 205, .78);
    if (time >= this.nextSpecial) {
      for (let i = 0; i < 8; i++) this._fireProjectile(i / 8 * Math.PI * 2 + time * .0005, 180, Math.round(this.def.damage * .65), this.def.projectileColor);
      this.nextSpecial = time + 1500;
    }
  }

  _packChargeAI(time, player, stats, dist) {
    if (time >= this.nextSpecial) {
      this.lockedAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      this._telegraphLine(this.lockedAngle, 260, 0xd1798f, 250);
      this.scene.time.delayedCall(250, () => { if (this.active) { this.state='hound_charge'; this.stateUntil=this.scene.time.now+480; } });
      this.nextSpecial = time + 1100;
    }
    if (this.state === 'hound_charge' && time < this.stateUntil) {
      this.setVelocity(Math.cos(this.lockedAngle)*this._speed(3.2),Math.sin(this.lockedAngle)*this._speed(3.2));
      this._tryContact(player,stats,time,44,1.55);
    } else this._toward(player,.85);
  }

  _bossMoss(time, player, stats, dist) {
    if (this.state==='boss_charge' && time < this.stateUntil) {
      this.setVelocity(Math.cos(this.lockedAngle)*this._speed(2.8),Math.sin(this.lockedAngle)*this._speed(2.8));
      this._tryContact(player,stats,time,70,1.45);
      return;
    }
    this.state='idle';
    this._toward(player, .45);
    this._tryContact(player, stats, time, 64, 1.1);
    if (time < this.nextSpecial) return;
    this.specialCounter++;
    if (this.specialCounter % 3 === 1) {
      this._delayedBlast(this.x, this.y, 145, Math.round(this.def.damage * 1.15), 0x7fc768, 650, player, stats);
      for (let i=0;i<12;i++) this.scene.time.delayedCall(620,()=>this.active&&this._fireProjectile(i/12*Math.PI*2,170,Math.round(this.def.damage*.48),0x7fc768));
    } else if (this.specialCounter % 3 === 2) {
      this.lockedAngle=Phaser.Math.Angle.Between(this.x,this.y,player.x,player.y); this._telegraphLine(this.lockedAngle,330,0xb8e89f,500);
      this.scene.time.delayedCall(500,()=>{if(this.active){this.state='boss_charge';this.stateUntil=this.scene.time.now+650;}});
    } else {
      this._summon('crypt_slime', 2, 1.2);
    }
    this.nextSpecial=time+2100;
  }

  _bossPrism(time, player, stats, dist) {
    this._orbitPlayer(player, dist, 210, .7);
    if (time < this.nextSpecial) return;
    this.specialCounter++;
    if (this.specialCounter % 3 === 1) {
      for(let i=0;i<12;i++) this._fireProjectile(i/12*Math.PI*2,220,Math.round(this.def.damage*.58),this.def.projectileColor);
    } else if (this.specialCounter % 3 === 2) {
      const a=Math.random()*Math.PI*2; this.setPosition(player.x+Math.cos(a)*190,player.y+Math.sin(a)*190);
      const aim=Phaser.Math.Angle.Between(this.x,this.y,player.x,player.y); this._delayedBeam(aim,430,26,Math.round(this.def.damage*1.25),0x9af5ff,650,player,stats);
    } else {
      for(let i=-2;i<=2;i++) this._fireProjectile(Phaser.Math.Angle.Between(this.x,this.y,player.x,player.y)+i*.11,250,Math.round(this.def.damage*.72),0xd1b8ff);
    }
    this.nextSpecial=time+1750;
  }

  _bossEmber(time, player, stats, dist) {
    if(this.state==='ember_charge' && time<this.stateUntil){
      this.setVelocity(Math.cos(this.lockedAngle)*this._speed(3.1),Math.sin(this.lockedAngle)*this._speed(3.1));
      this._tryContact(player,stats,time,78,1.55);
      return;
    }
    this.state='idle';
    this._toward(player, .55);
    this._tryContact(player, stats, time, 72, 1.2);
    if (time < this.nextSpecial) return;
    this.specialCounter++;
    if (this.specialCounter % 3 === 1) {
      for(let i=0;i<16;i++) this._fireProjectile(i/16*Math.PI*2,230,Math.round(this.def.damage*.6),0xff7340);
    } else if (this.specialCounter % 3 === 2) {
      for(let i=0;i<3;i++) {
        const a=Math.random()*Math.PI*2, r=Phaser.Math.Between(30,150);
        this._delayedBlast(player.x+Math.cos(a)*r, player.y+Math.sin(a)*r, 76, Math.round(this.def.damage*1.05),0xff6a32,700,player,stats);
      }
    } else {
      this.lockedAngle=Phaser.Math.Angle.Between(this.x,this.y,player.x,player.y); this._telegraphLine(this.lockedAngle,360,0xff9b57,360);
      this.scene.time.delayedCall(360,()=>{if(this.active){this.state='ember_charge';this.stateUntil=this.scene.time.now+620;}});
    }
    this.nextSpecial=time+1550;
  }

  _bossMire(time, player, stats, dist) {
    // Mire Matriarch floods the arena with poison rings, ambushes, and summons.
    this._orbitPlayer(player, dist, 155, .62);
    this._tryContact(player, stats, time, 72, 1.25);
    if (time < this.nextSpecial) return;
    this.specialCounter++;
    if (this.specialCounter % 3 === 1) {
      for (let i = 0; i < 12; i++) this._fireProjectile(i / 12 * Math.PI * 2 + time * .0005, 200, Math.round(this.def.damage * .52), 0x76d46e, 3000, 8);
    } else if (this.specialCounter % 3 === 2) {
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2, r = Phaser.Math.Between(50, 180);
        this._delayedBlast(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, 68, Math.round(this.def.damage * .78), 0x5cae59, 620 + i * 80, player, stats);
      }
    } else {
      this._summon('marsh_crawler', 3, 1.25);
      const a = Math.random() * Math.PI * 2;
      this.setPosition(player.x + Math.cos(a) * 110, player.y + Math.sin(a) * 110);
      this._delayedBlast(this.x, this.y, 110, Math.round(this.def.damage * 1.1), 0x8bdc72, 360, player, stats);
    }
    this.nextSpecial = time + 1450;
  }

  _bossFrost(time, player, stats, dist) {
    // Frostbound Titan alternates sweeping ice beams, shard novas and charge storms.
    if (this.state === 'frost_titan_charge') {
      if (time < this.stateUntil) {
        this.setVelocity(Math.cos(this.lockedAngle) * this._speed(3.4), Math.sin(this.lockedAngle) * this._speed(3.4));
        this._tryContact(player, stats, time, 88, 1.55);
        return;
      }
      this.state = 'idle';
    }
    this._toward(player, .42);
    this._tryContact(player, stats, time, 80, 1.35);
    if (time < this.nextSpecial) return;
    this.specialCounter++;
    if (this.specialCounter % 3 === 1) {
      const base = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      [-.32, 0, .32].forEach((off, idx) => this._delayedBeam(base + off, 440, 22, Math.round(this.def.damage * (.62 + idx * .05)), 0xc9efff, 420 + idx * 100, player, stats));
    } else if (this.specialCounter % 3 === 2) {
      for (let i = 0; i < 18; i++) this._fireProjectile(i / 18 * Math.PI * 2, 245, Math.round(this.def.damage * .48), 0xb9e9ff, 3200, 8);
    } else {
      this.lockedAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      this._telegraphLine(this.lockedAngle, 500, 0xe0f7ff, 430, 8);
      this.scene.time.delayedCall(430, () => {
        if (!this.active) return;
        this.state = 'frost_titan_charge';
        this.stateUntil = this.scene.time.now + 720;
      });
    }
    this.nextSpecial = time + 1500;
  }

  _bossMoon(time, player, stats, dist) {
    this._orbitPlayer(player, dist, 170, .95);
    if (time < this.nextSpecial) return;
    this.specialCounter++;
    if(this.specialCounter%3===1){
      for(let i=0;i<10;i++)this._fireProjectile(i/10*Math.PI*2+time*.0008,245,Math.round(this.def.damage*.62),0xb8a4ff);
    }else if(this.specialCounter%3===2){
      const a=Math.random()*Math.PI*2;this.setPosition(player.x+Math.cos(a)*80,player.y+Math.sin(a)*80);this._delayedBlast(this.x,this.y,95,Math.round(this.def.damage*1.2),0x8460c0,360,player,stats);
    }else this._summon('night_stalker',2,1.3);
    this.nextSpecial=time+1600;
  }

  _orbitPlayer(player, dist, desired, mult) {
    const base = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    let offset = 1.25 * this.strafeSign;
    if (dist > desired + 35) offset *= .45;
    if (dist < desired - 35) offset = Math.PI + offset * .25;
    this.setVelocity(Math.cos(base + offset) * this._speed(mult), Math.sin(base + offset) * this._speed(mult));
  }

  _fireProjectile(angle, speed, damage, color = 0x8feeff, life = 2800, size = 8) {
    if (!this.active) return;
    const mp = this.scene.multiplayerSystem;
    if (mp?.connected && mp.isWorldHost) {
      mp.broadcastFx({ type:'projectile', x:this.x, y:this.y, angle, speed, damage, color, life, size, targetUid:this.currentTargetUid || null });
    }

    const p = this.scene.physics.add.sprite(this.x, this.y, 'enemy_projectile').setDepth(12).setTint(color).setDisplaySize(size * 2, size * 2);
    p.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    p.setRotation(angle);
    const wallCollider = this.scene.buildSystem?.solidGroup ? this.scene.physics.add.collider(p, this.scene.buildSystem.solidGroup, () => {
      if (p.active) p.destroy();
      wallCollider?.destroy?.();
    }) : null;

    let overlap = null;
    let remoteTimer = null;
    if (mp?.connected && mp.isWorldHost && this.currentTargetUid && this.currentTargetUid !== mp.uid) {
      remoteTimer = this.scene.time.addEvent({ delay:45, loop:true, callback:() => {
        if (!p.active) { remoteTimer?.remove(false); return; }
        const remote = mp.getRemoteState(this.currentTargetUid);
        if (!remote) return;
        if (Phaser.Math.Distance.Between(p.x, p.y, remote.x, remote.y) <= Math.max(18, size + 10)) {
          mp.damagePlayer(this.currentTargetUid, damage, this.def.id);
          p.destroy();
          remoteTimer?.remove(false);
          wallCollider?.destroy?.();
        }
      }});
    } else {
      overlap = this.scene.physics.add.overlap(p, this.scene.player, () => {
        if (!p.active) return;
        const now = this.scene.time.now;
        if (!this.scene.player.isInvulnerable(now)) {
          this.scene.stats.takeDamage(damage);
          this.scene.player.markHit(now);
        }
        p.destroy();
        overlap?.destroy?.();
        wallCollider?.destroy?.();
      });
    }

    this.scene.time.delayedCall(life, () => {
      if (p.active) p.destroy();
      overlap?.destroy?.();
      remoteTimer?.remove(false);
      wallCollider?.destroy?.();
    });
  }

  _delayedBlast(x, y, radius, damage, color, delay, player, stats) {
    if (this.scene.multiplayerSystem?.connected && this.scene.multiplayerSystem.isWorldHost) this.scene.multiplayerSystem.broadcastFx({type:'blast',x,y,radius,color,delay});
    const tele = this.scene.add.circle(x, y, radius, color, .10).setStrokeStyle(3, color, .8).setDepth(11);
    this.scene.tweens.add({ targets:tele, alpha:.32, yoyo:true, repeat:2, duration:Math.max(80,delay/6) });
    this.scene.time.delayedCall(delay, () => {
      tele.destroy(); if (!this.active) return;
      const blast=this.scene.add.circle(x,y,radius,color,.38).setDepth(13);
      this.scene.tweens.add({targets:blast,scale:1.25,alpha:0,duration:260,onComplete:()=>blast.destroy()});
      if(Phaser.Math.Distance.Between(x,y,player.x,player.y)<=radius&&!player.isInvulnerable(this.scene.time.now)){
        stats.takeDamage(damage); player.markHit(this.scene.time.now);
      }
    });
  }

  _delayedBeam(angle, length, width, damage, color, delay, player, stats) {
    if (this.scene.multiplayerSystem?.connected && this.scene.multiplayerSystem.isWorldHost) this.scene.multiplayerSystem.broadcastFx({type:'beam',x:this.x,y:this.y,angle,length,width,color,delay});
    this._telegraphLine(angle,length,color,delay,width);
    this.scene.time.delayedCall(delay,()=>{
      if(!this.active)return;
      const x2=this.x+Math.cos(angle)*length,y2=this.y+Math.sin(angle)*length;
      const g=this.scene.add.graphics().setDepth(13);g.lineStyle(width,color,.85);g.lineBetween(this.x,this.y,x2,y2);
      this.scene.tweens.add({targets:g,alpha:0,duration:220,onComplete:()=>g.destroy()});
      const d=this._distancePointToSegment(player.x,player.y,this.x,this.y,x2,y2);
      if(d<=width*.7&&!player.isInvulnerable(this.scene.time.now)){stats.takeDamage(damage);player.markHit(this.scene.time.now);}
    });
  }

  _distancePointToSegment(px,py,x1,y1,x2,y2){
    const dx=x2-x1,dy=y2-y1,len=dx*dx+dy*dy||1;
    const t=Phaser.Math.Clamp(((px-x1)*dx+(py-y1)*dy)/len,0,1);
    return Phaser.Math.Distance.Between(px,py,x1+dx*t,y1+dy*t);
  }

  _telegraphLine(angle, length, color, duration, width = 4) {
    if (this.scene.multiplayerSystem?.connected && this.scene.multiplayerSystem.isWorldHost) this.scene.multiplayerSystem.broadcastFx({type:'telegraphLine',x:this.x,y:this.y,angle,length,color,duration,width});
    const g=this.scene.add.graphics().setDepth(10);g.lineStyle(width,color,.55);g.lineBetween(this.x,this.y,this.x+Math.cos(angle)*length,this.y+Math.sin(angle)*length);
    this.scene.tweens.add({targets:g,alpha:0,duration,onComplete:()=>g.destroy()});
  }

  _telegraphCircle(x,y,radius,color,duration){
    if (this.scene.multiplayerSystem?.connected && this.scene.multiplayerSystem.isWorldHost) this.scene.multiplayerSystem.broadcastFx({type:'telegraphCircle',x,y,radius,color,duration});
    const g=this.scene.add.graphics().setDepth(10);g.lineStyle(3,color,.65);g.strokeCircle(x,y,radius);
    this.scene.tweens.add({targets:g,alpha:0,duration,onComplete:()=>g.destroy()});
  }

  _summon(enemyKey,count,mult=1){
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2;
      if (this.scene._spawnSingleEnemy) this.scene._spawnSingleEnemy(this.x+Math.cos(a)*70,this.y+Math.sin(a)*70,enemyKey,mult);
      else {
        const mob=new Slime(this.scene,this.x+Math.cos(a)*70,this.y+Math.sin(a)*70,this.inventory,this.statSystem,enemyKey,mult);
        this.scene.enemies.push(mob);
        this.scene.buildSystem?.registerEnemy?.(mob);
      }
    }
  }
}
