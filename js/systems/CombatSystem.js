import { PLAYER } from '../core/GameConfig.js';

export default class CombatSystem {
  constructor(scene, player, inventory, statSystem) {
    this.scene = scene;
    this.player = player;
    this.inventory = inventory;
    this.stats = statSystem;
    this.lastAttackTime = 0;
    this.activeAxes = [];
    this.weaponCounters = new Map();
  }

  update(time, delta, targets) {
    this._updateAxes(time, delta, targets || []);
  }

  _weaponClass(def) {
    if (def?.weaponClass) return def.weaponClass;
    const id = def?.id || '';
    if (/axe|hammer/i.test(id)) return 'axe';
    if (/wand|staff/i.test(id)) return 'wand';
    if (/dagger|knife|fang|dirk/i.test(id)) return 'dagger';
    return 'sword';
  }

  _cooldownMs(def) {
    const rate = Math.max(0.25, def?.attackSpeed || 1.6);
    const dexMult = Math.max(0.4, this.stats.get('attackSpeedMultiplier') || 1);
    return 1000 / (rate * dexMult);
  }

  canAttack(time, def) {
    return time - this.lastAttackTime >= this._cooldownMs(def);
  }

  performAttack(time, aimAngle, targets) {
    const weapon = this.inventory.getEquippedWeaponDef();
    if (!this.canAttack(time, weapon)) return false;
    this.lastAttackTime = time;
    if (this.scene.multiplayerSystem?.connected) {
      const cls = this._weaponClass(weapon);
      this.scene.multiplayerSystem.broadcastFx({
        type:'playerAttack', x:this.player.x, y:this.player.y, angle:aimAngle,
        range:weapon?.range || 370, arc:Phaser.Math.DegToRad(weapon?.arcDegrees || (cls === 'dagger' ? 20 : 45)),
        color:weapon?.visualTint || 0xffffff, weaponClass:cls, weaponId:weapon?.id || null,
      });
    }

    if (!weapon) { this.player.playAttackVisual?.({ displayClass:'blade', weaponClass:'sword' }, aimAngle); return this._swordAttack(aimAngle, targets, null); }
    this.player.playAttackVisual?.(weapon, aimAngle);
    const weaponClass = this._weaponClass(weapon);
    if (weaponClass === 'axe') return this._axeAttack(aimAngle, targets, weapon);
    if (weaponClass === 'wand') return this._wandAttack(aimAngle, targets, weapon);
    if (weaponClass === 'dagger') return this._daggerAttack(aimAngle, targets, weapon);
    return this._swordAttack(aimAngle, targets, weapon);
  }

  _counter(def) {
    if (!def) return 1;
    const next = (this.weaponCounters.get(def.id) || 0) + 1;
    this.weaponCounters.set(def.id, next);
    return next;
  }

  _scaledDamage(def) {
    if (!def) return Math.max(4, Math.round(this.stats.get('attackDamage') * 0.6));
    const atkBonus = Math.max(0, (this.stats.get('attackDamage') || PLAYER.BASE_DAMAGE) - PLAYER.BASE_DAMAGE);
    let damage = (def.damage || PLAYER.BASE_DAMAGE) + atkBonus;
    if (def.scaling) {
      const map = {
        spd:'speed', dex:'dexterity', wis:'wisdom', atk:'attack', def:'defense',
        health:'maxHealth', mana:'maxMana', vit:'vitality',
      };
      const statValue = this.stats.get(map[def.scaling.stat] || def.scaling.stat) || 0;
      damage += statValue * (def.scaling.factor || 0);
    }
    return damage;
  }

  _rollDamage(def, multiplier = 1) {
    const base = this._scaledDamage(def) * multiplier;
    const weaponCrit = def?.critChance || 0.02;
    const bonusCrit = Math.max(0, (this.stats.get('critChance') || .05) - .05);
    let critChance = weaponCrit + bonusCrit;
    if (def?.ability === 'sun_crit') critChance += 0.25;
    const crit = Math.random() < critChance;
    return { damage:Math.max(1, Math.round(base * (crit ? 1.75 : 1))), crit };
  }

  _targetsInArc(targets, angle, range, arcDegrees, ignoreWalls = false) {
    const px = this.player.x, py = this.player.y;
    const halfArc = Phaser.Math.DegToRad(arcDegrees / 2);
    return targets.filter((target) => {
      if (!target?.active) return false;
      const dist = Phaser.Math.Distance.Between(px, py, target.x, target.y);
      if (dist > range) return false;
      const to = Phaser.Math.Angle.Between(px, py, target.x, target.y);
      if (Math.abs(Phaser.Math.Angle.Wrap(to - angle)) > halfArc) return false;
      return ignoreWalls || this._lineClear(px, py, target.x, target.y);
    });
  }

  _swordAttack(aimAngle, targets, def) {
    const range = def?.range || 370;
    const arc = def?.arcDegrees || 45;
    const hits = this._targetsInArc(targets, aimAngle, range, arc, true);
    const count = this._counter(def);

    hits.forEach((target) => {
      let multiplier = 1;
      if (def?.ability === 'eclipse_execute' && target.health / target.maxHealth <= .30) multiplier = 2;
      const hit = this._rollDamage(def, multiplier);
      target.takeDamage(hit.damage, this.player.x, this.player.y, hit.crit);
    });

    const swingClass = def?.displayClass || def?.weaponClass || 'blade';
    if (swingClass === 'spear') this._drawThrust(this.player.x, this.player.y, aimAngle, range, def?.visualTint || 0xffffff, 4);
    else if (swingClass === 'greatblade' || swingClass === 'hammer') {
      this._drawArc(this.player.x, this.player.y, aimAngle, range, Phaser.Math.DegToRad(Math.max(arc, 55)), def?.visualTint || 0xffffff, 6);
      this._drawSwingLines(this.player.x, this.player.y, aimAngle, range, Phaser.Math.DegToRad(Math.max(arc, 55)), def?.visualTint || 0xffffff, 4);
      this._drawArc(this.player.x, this.player.y, aimAngle - 0.08, range * 0.86, Phaser.Math.DegToRad(Math.max(arc - 10, 35)), 0xffffff, 3);
    } else {
      this._drawArc(this.player.x, this.player.y, aimAngle, range, Phaser.Math.DegToRad(arc), def?.visualTint || 0xffffff, 4);
      this._drawSwingLines(this.player.x, this.player.y, aimAngle, range, Phaser.Math.DegToRad(arc), def?.visualTint || 0xffffff, 3);
    }

    if (def?.ability === 'petal_burst' && count % 4 === 0 && hits.length) {
      this._areaBurst(hits[0].x, hits[0].y, 72, targets, this._scaledDamage(def) * .45, 0x8bf09b);
    }
    if (def?.ability === 'rift_slash') {
      if (this.stats.spendMana(8)) {
        this.player.x += Math.cos(aimAngle) * 34;
        this.player.y += Math.sin(aimAngle) * 34;
        this.scene.cameras.main.flash(70, 110, 80, 180);
      }
    }
    if (def?.ability === 'comet_ring' && count % 3 === 0 && this.stats.spendMana(12)) {
      this._areaBurst(this.player.x, this.player.y, 135, targets, this._scaledDamage(def) * .7, 0xffdc67);
      const g = this.scene.add.graphics().setDepth(60);
      g.lineStyle(5, 0xffdc67, .9); g.strokeCircle(this.player.x, this.player.y, 120);
      this.scene.tweens.add({targets:g,alpha:0,duration:260,onComplete:()=>g.destroy()});
    }
    return hits.length > 0;
  }

  _daggerAttack(aimAngle, targets, def) {
    let angle = aimAngle;
    if (['auto_aim','phantom_auto','eclipse_execute'].includes(def?.ability)) {
      const nearest = this._nearestTarget(targets, this.player.x, this.player.y, Math.max(120, def.range * 2.4));
      if (nearest) angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, nearest.x, nearest.y);
    }

    const hits = this._targetsInArc(targets, angle, def?.range || 250, def?.arcDegrees || 20, false);
    hits.forEach((target) => {
      let mult = 1;
      if (def?.ability === 'eclipse_execute' && target.health / target.maxHealth <= .30) mult = 2;
      const hit = this._rollDamage(def, mult);
      target.takeDamage(hit.damage, this.player.x, this.player.y, hit.crit);

      if (def?.ability === 'echo_strike') {
        this.scene.time.delayedCall(160, () => {
          if (!target.active) return;
          const echo = this._rollDamage(def, .60);
          target.takeDamage(echo.damage, this.player.x, this.player.y, echo.crit);
        });
      }
      if (def?.ability === 'phantom_auto' && this.stats.spendMana(7)) {
        [130, 250].forEach((delay, idx) => this.scene.time.delayedCall(delay, () => {
          if (!target.active) return;
          const echo = this._rollDamage(def, .48);
          target.takeDamage(echo.damage, this.player.x, this.player.y, false);
          this._drawKnifeTrace(this.player.x, this.player.y, target.x, target.y, idx ? 0xc6b7ff : 0x8e7dff);
        }));
      }
    });

    const tint = def?.visualTint || 0xffffff;
    this._drawKnifeTrace(this.player.x, this.player.y,
      this.player.x + Math.cos(angle) * (def?.range || 250),
      this.player.y + Math.sin(angle) * (def?.range || 250), tint);
    return hits.length > 0;
  }

  _axeAttack(aimAngle, targets, def) {
    const ability = def?.ability || 'boomerang';
    if (ability === 'double_orbit') {
      this._spawnAxe(def, aimAngle, 'orbit', 0);
      this._spawnAxe(def, aimAngle + Math.PI, 'orbit_reverse', 0);
    } else if (ability === 'orbit_axe') {
      this._spawnAxe(def, aimAngle, 'orbit', 0);
    } else if (ability === 'world_orbit') {
      this._spawnAxe(def, aimAngle, 'world_orbit', 0);
    } else {
      this._spawnAxe(def, aimAngle, 'boomerang', 0);
    }
    return true;
  }

  _spawnAxe(def, angle, mode, delay = 0) {
    const sprite = this.scene.add.sprite(this.player.x, this.player.y, 'inv_axe').setDepth(55).setScale(1.05);
    if (def.visualTint) sprite.setTint(def.visualTint);
    this.activeAxes.push({
      sprite, def, angle, mode,
      startTime:this.scene.time.now + delay,
      duration: mode === 'world_orbit' ? 1050 : mode.startsWith('orbit') ? 800 : 620,
      hitKeys:new Set(),
      chainDone:false,
    });
  }

  _updateAxes(time, _delta, targets) {
    this.activeAxes = this.activeAxes.filter((attack) => {
      if (!attack.sprite?.active) return false;
      if (time < attack.startTime) return true;
      const t = Phaser.Math.Clamp((time - attack.startTime) / attack.duration, 0, 1);
      const range = attack.def.range || 165;
      let x = this.player.x, y = this.player.y;

      if (attack.mode === 'boomerang') {
        const dist = Math.sin(Math.PI * t) * range;
        x += Math.cos(attack.angle) * dist;
        y += Math.sin(attack.angle) * dist;
      } else if (attack.mode === 'orbit' || attack.mode === 'orbit_reverse') {
        const sign = attack.mode === 'orbit_reverse' ? -1 : 1;
        const a = attack.angle + sign * Math.PI * 2 * t * (attack.def.ability === 'double_orbit' ? 1.35 : 1);
        const radius = Math.min(range * .62, 105);
        x += Math.cos(a) * radius;
        y += Math.sin(a) * radius;
      } else if (attack.mode === 'world_orbit') {
        const a = attack.angle + Math.PI * 4 * t;
        const radius = 58 + range * .60 * t;
        x += Math.cos(a) * radius;
        y += Math.sin(a) * radius;
      }

      const dungeonLayout = this.scene._getDungeonLayoutForPosition?.(this.player.x, this.player.y);
      if (dungeonLayout && !this.scene._isDungeonWalkable?.(dungeonLayout, x, y)) {
        attack.sprite.destroy();
        return false;
      }
      attack.sprite.setPosition(x, y).setRotation(attack.sprite.rotation + .32);
      for (const target of targets) {
        if (!target?.active) continue;
        const key = target;
        if (attack.hitKeys.has(key)) continue;
        if (Phaser.Math.Distance.Between(x, y, target.x, target.y) > 28) continue;
        const hit = this._rollDamage(attack.def, attack.mode === 'world_orbit' ? 1.0 : 1);
        target.takeDamage(hit.damage, this.player.x, this.player.y, hit.crit);
        attack.hitKeys.add(key);
      }

      if (t >= 1) {
        if (attack.def.ability === 'chain_return' && !attack.chainDone) {
          attack.chainDone = true;
          const target = this._nearestTarget(targets, this.player.x, this.player.y, 220);
          if (target) {
            const hit = this._rollDamage(attack.def, .55);
            target.takeDamage(hit.damage, this.player.x, this.player.y, false);
            this._drawBeam(this.player.x, this.player.y, target.x, target.y, 0xffe36b, 4);
          }
        }
        attack.sprite.destroy();
        return false;
      }
      return true;
    });
  }

  _wandAttack(aimAngle, targets, def) {
    const count = this._counter(def);
    const baseDamage = this._scaledDamage(def);
    const beams = [{ angle:aimAngle, mult:1 }];
    if (def.ability === 'split_beam' && count % 3 === 0 && this.stats.spendMana(10)) {
      beams.push({angle:aimAngle - .11,mult:.72},{angle:aimAngle + .11,mult:.72});
    }

    let hitSomething = false;
    for (const beam of beams) {
      const beamRange = this._clampRangeToWalls(beam.angle, def.range || 390);
      const hits = this._targetsOnBeam(targets, beam.angle, beamRange, def.beamWidth || 10);
      const piercing = ['piercing_beam','astral_pierce'].includes(def.ability);
      const chosen = piercing ? hits : hits.slice(0,1);
      const endX = this.player.x + Math.cos(beam.angle) * beamRange;
      const endY = this.player.y + Math.sin(beam.angle) * beamRange;
      this._drawBeam(this.player.x, this.player.y, endX, endY, def.visualTint || 0x8edcff, def.ability === 'astral_pierce' ? 8 : 4);

      chosen.forEach(({target}) => {
        const hit = this._rollDamage(def, beam.mult);
        target.takeDamage(hit.damage, this.player.x, this.player.y, hit.crit);
        hitSomething = true;
      });

      if (def.ability === 'chain_beam' && chosen.length && this.stats.spendMana(12)) {
        let source = chosen[0].target;
        const used = new Set([source]);
        for (let i = 0; i < 2; i++) {
          const next = this._nearestTarget(targets.filter((t)=>!used.has(t)), source.x, source.y, 140);
          if (!next) break;
          const hit = this._rollDamage(def, .70 - i*.12);
          next.takeDamage(hit.damage, source.x, source.y, false);
          this._drawBeam(source.x, source.y, next.x, next.y, 0xd2b6ff, 3);
          used.add(next); source = next; hitSomething = true;
        }
      }
    }
    return hitSomething;
  }

  _targetsOnBeam(targets, angle, range, width) {
    const x1 = this.player.x, y1 = this.player.y;
    const dx = Math.cos(angle) * range, dy = Math.sin(angle) * range;
    const lenSq = range * range;
    const result = [];
    for (const target of targets) {
      if (!target?.active) continue;
      const wx = target.x - x1, wy = target.y - y1;
      const t = (wx * dx + wy * dy) / lenSq;
      if (t < 0 || t > 1) continue;
      const px = x1 + dx * t, py = y1 + dy * t;
      const dist = Phaser.Math.Distance.Between(px, py, target.x, target.y);
      if (dist <= width + 15) result.push({target,t});
    }
    result.sort((a,b)=>a.t-b.t);
    return result;
  }

  _lineClear(x1, y1, x2, y2) {
    const layout = this.scene._getDungeonLayoutForPosition?.(x1, y1);
    if (!layout || !this.scene._isDungeonWalkable) return true;
    const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    const steps = Math.max(1, Math.ceil(dist / 14));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = Phaser.Math.Linear(x1, x2, t);
      const y = Phaser.Math.Linear(y1, y2, t);
      if (!this.scene._isDungeonWalkable(layout, x, y)) return false;
    }
    return true;
  }

  _clampRangeToWalls(angle, range) {
    const layout = this.scene._getDungeonLayoutForPosition?.(this.player.x, this.player.y);
    if (!layout || !this.scene._isDungeonWalkable) return range;
    let last = 0;
    for (let dist = 12; dist <= range; dist += 12) {
      const x = this.player.x + Math.cos(angle) * dist;
      const y = this.player.y + Math.sin(angle) * dist;
      if (!this.scene._isDungeonWalkable(layout, x, y)) return Math.max(8, last);
      last = dist;
    }
    return range;
  }

  _nearestTarget(targets, x, y, range) {
    let best = null, bestDist = range;
    for (const target of targets) {
      if (!target?.active) continue;
      const dist = Phaser.Math.Distance.Between(x,y,target.x,target.y);
      if (dist < bestDist) { best = target; bestDist = dist; }
    }
    return best;
  }

  _areaBurst(x, y, radius, targets, rawDamage, color) {
    for (const target of targets) {
      if (!target?.active) continue;
      if (Phaser.Math.Distance.Between(x,y,target.x,target.y) > radius) continue;
      target.takeDamage(Math.max(1,Math.round(rawDamage)), x, y, false);
    }
    const g = this.scene.add.graphics().setDepth(58);
    g.lineStyle(4,color,.9); g.strokeCircle(x,y,radius);
    this.scene.tweens.add({targets:g,alpha:0,scaleX:1.25,scaleY:1.25,duration:260,onComplete:()=>g.destroy()});
  }


  _drawSwingLines(x, y, angle, range, arcRad, color, width) {
    const g = this.scene.add.graphics().setDepth(59);
    g.lineStyle(width, color, 0.85);
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const p = i / (steps - 1);
      const a = angle - arcRad / 2 + arcRad * p;
      const inner = Math.max(12, range * (0.20 + i * 0.03));
      const outer = Math.max(inner + 6, range * (0.92 - i * 0.05));
      g.beginPath();
      g.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
      g.lineTo(x + Math.cos(a) * outer, y + Math.sin(a) * outer);
      g.strokePath();
    }
    this.scene.tweens.add({ targets:g, alpha:0, duration:140, onComplete:()=>g.destroy() });
  }

  _drawArc(x, y, angle, range, arcRad, color, width) {
    const g = this.scene.add.graphics().setDepth(58);
    g.lineStyle(width, color, .95);
    g.beginPath(); g.arc(x,y,range*.88,angle-arcRad/2,angle+arcRad/2,false); g.strokePath();
    this.scene.tweens.add({targets:g,alpha:0,duration:130,onComplete:()=>g.destroy()});
  }

  _drawThrust(x,y,angle,range,color,width) {
    const g = this.scene.add.graphics().setDepth(58);
    const x2 = x + Math.cos(angle) * range;
    const y2 = y + Math.sin(angle) * range;
    g.lineStyle(width + 2, 0xffffff, .22);
    g.lineBetween(x, y, x2, y2);
    g.lineStyle(width, color, .95);
    g.lineBetween(x, y, x2, y2);
    g.fillStyle(color, .92);
    g.fillTriangle(x2, y2, x2 - Math.cos(angle - .35) * 12, y2 - Math.sin(angle - .35) * 12, x2 - Math.cos(angle + .35) * 12, y2 - Math.sin(angle + .35) * 12);
    this.scene.tweens.add({targets:g,alpha:0,duration:130,onComplete:()=>g.destroy()});
  }

  _drawBeam(x1,y1,x2,y2,color,width) {
    const g = this.scene.add.graphics().setDepth(58);
    g.lineStyle(width+3,0xffffff,.18); g.lineBetween(x1,y1,x2,y2);
    g.lineStyle(width,color,.95); g.lineBetween(x1,y1,x2,y2);
    this.scene.tweens.add({targets:g,alpha:0,duration:120,onComplete:()=>g.destroy()});
  }

  _drawKnifeTrace(x1,y1,x2,y2,color) {
    const g = this.scene.add.graphics().setDepth(58);
    g.lineStyle(3,color,.95); g.lineBetween(x1,y1,x2,y2);
    g.lineStyle(2,0xffffff,.7); g.lineBetween(x1+4,y1-2,x2+4,y2-2);
    this.scene.tweens.add({targets:g,alpha:0,duration:90,onComplete:()=>g.destroy()});
  }
}
