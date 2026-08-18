import EventBus from '../core/EventBus.js';
import { getItemDef } from '../data/items.js';
import { DEPTHS, OVERWORLD_WIDTH } from '../core/GameConfig.js';

const BUILD_SAVE_KEY = 'realmforged_builds_v1';

export default class BuildSystem {
  constructor(scene, player, inventory, getEnemies) {
    this.scene = scene;
    this.player = player;
    this.inventory = inventory;
    this.getEnemies = getEnemies;
    this.active = false;
    this.selectedIndex = 0;
    this.rotation = 0;
    this.placements = [];
    this.solidGroup = scene.physics.add.staticGroup();
    this.registeredEnemies = new WeakSet();
    this.lastHealTick = 0;
    this.hostedMode = false;
    this.hostedHydrated = false;

    scene.physics.add.collider(player, this.solidGroup);
    this.load();
    this._emitStatus();
  }

  setHostedMode(enabled) {
    this.hostedMode = !!enabled;
    if (enabled && !this.hostedHydrated) {
      this._clearPlacements();
      this.hostedHydrated = true;
    }
    if (!enabled) {
      this.hostedHydrated = false;
      this._clearPlacements();
      this.load();
    }
  }

  getBuildableIds() {
    return Object.entries(this.inventory.stacks)
      .filter(([id, qty]) => qty > 0 && getItemDef(id)?.build)
      .map(([id]) => id)
      .sort((a, b) => (getItemDef(a)?.tier || 0) - (getItemDef(b)?.tier || 0) || a.localeCompare(b));
  }

  toggle() {
    this.active = !this.active;
    this._normalizeSelection();
    this._emitStatus();
    return this.active;
  }

  cancel() { this.active = false; this._emitStatus(); }

  cycle(direction = 1) {
    const ids = this.getBuildableIds();
    if (!ids.length) return this._emitStatus('No buildable items. Craft structures or decor first.');
    this.selectedIndex = (this.selectedIndex + direction + ids.length) % ids.length;
    this._emitStatus();
  }

  rotate() {
    this.rotation = (this.rotation + Math.PI / 2) % (Math.PI * 2);
    this._emitStatus();
  }

  getSelectedId() {
    const ids = this.getBuildableIds();
    if (!ids.length) return null;
    this.selectedIndex = Math.min(this.selectedIndex, ids.length - 1);
    return ids[this.selectedIndex];
  }

  handlePointer(pointer, camera) {
    if (!this.active || !pointer.leftButtonDown()) return false;
    const itemId = this.getSelectedId();
    if (!itemId) { this._emitStatus('Nothing buildable is in your inventory.'); return true; }
    const point = pointer.positionToCamera(camera);
    this.place(itemId, point.x, point.y, this.rotation, true);
    return true;
  }

  _canPlace(itemId, x, y, consume = true) {
    const def = getItemDef(itemId);
    if (!def?.build) return { ok:false, message:'That item cannot be placed.' };
    if (consume && !this.inventory.hasItem(itemId, 1)) return { ok:false, message:'You do not have that build item.' };
    if (Phaser.Math.Distance.Between(this.player.x, this.player.y, x, y) > 380) return { ok:false, message:'Build closer to your character.' };
    if (x > OVERWORLD_WIDTH) return { ok:false, message:'Permanent structures cannot be built inside dungeons.' };
    const terrain = this.scene._getTerrainAt?.(x, y)?.key;
    if (terrain === 'deep_water' || terrain === 'shallow_water') return { ok:false, message:'You need solid ground to build that.' };
    if (def.build.solid && Phaser.Math.Distance.Between(this.player.x, this.player.y, x, y) < 58) return { ok:false, message:'Move a little farther away before placing a solid structure.' };
    return { ok:true, def };
  }

  place(itemId, x, y, rotation = 0, consume = true, options = {}) {
    const check = this._canPlace(itemId, x, y, consume);
    if (!check.ok) { this._emitStatus(check.message); return false; }
    const mp = this.scene.multiplayerSystem;

    // In a hosted world the simulation host owns the shared build list.
    if (mp?.connected && !mp.isWorldHost && !options.fromNetwork) {
      if (consume) this.inventory.removeItem(itemId, 1);
      mp.requestBuildPlace(itemId, x, y, rotation);
      this._emitStatus(`${check.def.name} sent to world host...`);
      return true;
    }

    const buildId = options.id || mp?.createEntityId?.('build') || `build_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const placement = this._createPlacement(buildId, itemId, x, y, rotation, options.hp, options.ownerUid || mp?.uid || null);
    if (!placement) return false;
    this.placements.push(placement);
    if (consume) this.inventory.removeItem(itemId, 1);
    this.save();
    EventBus.emit('build:placed', { itemId, kind:check.def.build.kind, x, y, buildId });
    this._emitStatus(`${check.def.name} placed.`);
    return true;
  }

  _createPlacement(id, itemId, x, y, rotation = 0, hpOverride = undefined, ownerUid = null) {
    const def = getItemDef(itemId);
    if (!def?.build) return null;
    const build = def.build;
    const size = this._sizeFor(build.kind);
    let sprite;
    if (build.solid) {
      sprite = this.scene.physics.add.staticImage(x, y, build.texture).setDepth(DEPTHS.RESOURCE);
      sprite.setDisplaySize(size.w, size.h).setRotation(rotation);
      sprite.refreshBody();
      this.solidGroup.add(sprite);
    } else {
      sprite = this.scene.add.sprite(x, y, build.texture).setDepth(build.kind === 'floor' ? DEPTHS.GROUND + 1 : DEPTHS.RESOURCE).setRotation(rotation);
      sprite.setDisplaySize(size.w, size.h);
    }
    const hp = Number.isFinite(hpOverride) ? hpOverride : (build.hp || null);
    return { id, itemId, x, y, rotation, sprite, hp, maxHp:build.hp || null, ownerUid, nextTrigger:0, nextDamage:0 };
  }

  dismantleNearest() {
    let best = null;
    let bestDist = 95;
    for (const p of this.placements) {
      if (!p.sprite?.active) continue;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y);
      if (dist < bestDist) { best = p; bestDist = dist; }
    }
    if (!best) { this._emitStatus('No placed object close enough to dismantle.'); return false; }
    const mp = this.scene.multiplayerSystem;
    const id = best.itemId;
    if (mp?.connected && best.ownerUid && best.ownerUid !== mp.uid) { this._emitStatus('That structure belongs to another player.'); return false; }
    if (mp?.connected && !mp.isWorldHost) {
      mp.requestBuildRemove(best.id);
      this._emitStatus(`${getItemDef(id)?.name || 'Object'} dismantle requested.`);
      return true;
    }
    this._destroyPlacement(best, false);
    this.inventory.addItem(id, 1);
    this._emitStatus(`${getItemDef(id)?.name || 'Object'} dismantled and returned.`);
    return true;
  }

  applyHostedBuildRequest(uid, payload) {
    if (!this.scene.multiplayerSystem?.isWorldHost) return false;
    const itemId = payload.itemId;
    const def = getItemDef(itemId);
    if (!def?.build) return false;
    const mp = this.scene.multiplayerSystem;
    const actorPos = uid === mp.uid ? {x:this.player.x,y:this.player.y} : mp.getRemoteState(uid);
    if (!actorPos || Phaser.Math.Distance.Between(actorPos.x, actorPos.y, payload.x, payload.y) > 410) {
      this.scene.multiplayerSystem.sendItems(uid, [{ itemId, amount:1 }], { message:`${def.name} placement was too far away and was refunded.` });
      return false;
    }
    const id = mp.createEntityId('build');
    // The simulation host owns the canonical shared build list.
    const terrain = this.scene._getTerrainAt?.(payload.x, payload.y)?.key;
    if (payload.x > OVERWORLD_WIDTH || terrain === 'deep_water' || terrain === 'shallow_water') {
      this.scene.multiplayerSystem.sendItems(uid, [{ itemId, amount:1 }], { message:`${def.name} could not be placed and was refunded.` });
      return false;
    }
    const placement = this._createPlacement(id, itemId, payload.x, payload.y, payload.rotation || 0, undefined, uid);
    if (!placement) return false;
    this.placements.push(placement);
    EventBus.emit('build:world-placed', { itemId, kind:def.build.kind, x:payload.x, y:payload.y, buildId:id, actorUid:uid });
    if (uid !== mp.uid) mp.sendReward(uid, { type:'event', buildPlaced:{ itemId, kind:def.build.kind, x:payload.x, y:payload.y } });
    return true;
  }

  applyHostedDismantleRequest(uid, payload) {
    if (!this.scene.multiplayerSystem?.isWorldHost) return false;
    const p = this.placements.find((x) => x.id === payload.buildId);
    if (!p) return false;
    const mp = this.scene.multiplayerSystem;
    if (p.ownerUid && p.ownerUid !== uid) return false;
    const actorPos = uid === mp.uid ? {x:this.player.x,y:this.player.y} : mp.getRemoteState(uid);
    if (!actorPos || Phaser.Math.Distance.Between(actorPos.x, actorPos.y, p.x, p.y) > 110) return false;
    const itemId = p.itemId;
    this._destroyPlacement(p, false);
    if (uid !== mp.uid) mp.sendItems(uid, [{ itemId, amount:1 }], { message:`${getItemDef(itemId)?.name || 'Object'} returned.` });
    return true;
  }

  registerEnemy(enemy) {
    if (!enemy || this.registeredEnemies.has(enemy)) return;
    this.registeredEnemies.add(enemy);
    this.scene.physics.add.collider(enemy, this.solidGroup);
  }

  getSafetyAt(x, y) {
    let safety = 0;
    for (const p of this.placements) {
      if (!p.sprite?.active) continue;
      const radius = getItemDef(p.itemId)?.build?.safeRadius || 0;
      if (!radius) continue;
      const dist = Phaser.Math.Distance.Between(x, y, p.x, p.y);
      if (dist <= radius) safety = Math.max(safety, 1 - dist / Math.max(radius, 1));
    }
    return Phaser.Math.Clamp(safety, 0, 1);
  }

  isNearShelter(x, y) { return this.getSafetyAt(x, y) > 0.08; }

  update(time, _delta) {
    if (this.scene.multiplayerSystem?.connected && !this.scene.multiplayerSystem.isWorldHost) return;
    const enemies = this.getEnemies?.() || [];
    enemies.forEach((enemy) => this.registerEnemy(enemy));

    for (const p of [...this.placements]) {
      if (!p.sprite?.active) continue;
      const build = getItemDef(p.itemId)?.build;
      if (!build) continue;

      if (build.trapType && time >= p.nextTrigger) {
        const radius = build.radius || 42;
        const nearby = enemies.filter((e) => e?.active && Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y) <= radius);
        if (nearby.length) {
          if (build.trapType === 'burst') {
            nearby.forEach((e) => e.takeDamage(build.damage || 20, p.x, p.y, false, p.ownerUid || null));
            const blast = this.scene.add.circle(p.x, p.y, radius, 0xff7a35, 0.28).setDepth(DEPTHS.PROJECTILE);
            this.scene.tweens.add({ targets:blast, scale:1.5, alpha:0, duration:260, onComplete:()=>blast.destroy() });
          } else {
            const target = nearby[0];
            target.takeDamage(build.damage || 12, p.x, p.y, false, p.ownerUid || null);
            if (build.trapType === 'slow') {
              target.slowUntil = time + (build.duration || 1400);
              target.slowMultiplier = build.slow || 0.45;
              target.setTint(0x92efff);
            }
          }
          p.nextTrigger = time + (build.cooldown || 1000);
        }
      }

      if (build.contactDamage && time >= p.nextTrigger) {
        const target = enemies.find((e) => e?.active && Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y) <= 38);
        if (target) { target.takeDamage(build.contactDamage, p.x, p.y, false); p.nextTrigger = time + 850; }
      }

      if (build.solid && p.hp && time >= p.nextDamage) {
        const attacker = enemies.find((e) => e?.active && Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y) <= 46);
        if (attacker) {
          p.hp -= Math.max(2, (attacker.def?.damage || 8) * 0.28);
          p.nextDamage = time + 600;
          if (p.hp <= 0) this._destroyPlacement(p, true);
          else if (p.hp < p.maxHp * 0.35) p.sprite.setTint(0xb36b62);
        }
      }
    }

    if (time >= this.lastHealTick + 1000) {
      this.lastHealTick = time;
      let heal = 0;
      for (const p of this.placements) {
        const build = getItemDef(p.itemId)?.build;
        if (!build?.healRadius || !p.sprite?.active) continue;
        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y) <= build.healRadius) heal = Math.max(heal, build.kind === 'shelter' ? 5 : 2);
      }
      if (heal > 0) this.scene.stats?.heal?.(heal);
    }
  }

  _destroyPlacement(p, broken = false) {
    p.sprite?.destroy();
    this.placements = this.placements.filter((x) => x !== p);
    if (broken) EventBus.emit('build:status', { active:this.active, text:`${getItemDef(p.itemId)?.name || 'Structure'} was destroyed!` });
    this.save();
  }

  toHostedState() {
    const out = {};
    for (const p of this.placements) {
      if (!p.sprite?.active) continue;
      out[p.id || this.scene.multiplayerSystem?.createEntityId?.('build') || `build_${Date.now()}`] = {
        itemId:p.itemId, x:Math.round(p.x*10)/10, y:Math.round(p.y*10)/10,
        rotation:p.rotation || 0, hp:p.hp, ownerUid:p.ownerUid || null,
      };
    }
    return out;
  }

  applyHostedState(state = {}) {
    if (!this.hostedMode) this.setHostedMode(true);
    const incoming = state || {};
    const existing = new Map(this.placements.map((p) => [p.id, p]));
    const activeIds = new Set(Object.keys(incoming));

    for (const [id, data] of Object.entries(incoming)) {
      let p = existing.get(id);
      if (!p) {
        p = this._createPlacement(id, data.itemId, Number(data.x)||0, Number(data.y)||0, Number(data.rotation)||0, Number.isFinite(data.hp) ? data.hp : undefined, data.ownerUid || null);
        if (p) this.placements.push(p);
        continue;
      }
      p.x = Number(data.x) || p.x; p.y = Number(data.y) || p.y; p.rotation = Number(data.rotation) || 0;
      if (Number.isFinite(data.hp)) p.hp = data.hp;
      p.ownerUid = data.ownerUid || p.ownerUid || null;
      p.sprite?.setPosition(p.x, p.y)?.setRotation(p.rotation);
      if (p.sprite?.body?.isCircle !== undefined && p.sprite.refreshBody) p.sprite.refreshBody();
      if (p.hp && p.maxHp && p.hp < p.maxHp * .35) p.sprite?.setTint?.(0xb36b62); else p.sprite?.clearTint?.();
    }

    for (const p of [...this.placements]) {
      if (!activeIds.has(p.id)) this._destroyPlacement(p, false);
    }
    this.hostedHydrated = true;
  }

  _clearPlacements() {
    this.solidGroup.clear(true, true);
    for (const p of this.placements) { if (p.sprite?.active) p.sprite.destroy(); }
    this.placements = [];
    this.registeredEnemies = new WeakSet();
  }

  _sizeFor(kind) {
    if (kind === 'shelter') return { w:110, h:82 };
    if (kind === 'tower') return { w:58, h:82 };
    if (kind === 'wall') return { w:58, h:36 };
    if (kind === 'floor') return { w:68, h:46 };
    if (kind === 'trap') return { w:48, h:36 };
    return { w:42, h:42 };
  }

  _normalizeSelection() {
    const ids = this.getBuildableIds();
    this.selectedIndex = ids.length ? Math.min(this.selectedIndex, ids.length - 1) : 0;
  }

  _emitStatus(custom = null) {
    const id = this.getSelectedId();
    const name = id ? getItemDef(id)?.name : 'None';
    const text = custom || (this.active ? `BUILD: ${name} | Click place | Q/E select | R rotate | X dismantle | B exit` : 'B: Build Mode');
    EventBus.emit('build:status', { active:this.active, selectedId:id, text });
  }

  save() {
    if (this.hostedMode) return;
    try {
      const data = this.placements.filter((p) => p.sprite?.active).map((p) => ({ id:p.id, itemId:p.itemId, x:p.x, y:p.y, rotation:p.rotation, hp:p.hp, ownerUid:p.ownerUid || null }));
      localStorage.setItem(BUILD_SAVE_KEY, JSON.stringify(data));
    } catch (err) { console.warn('[BuildSystem] save failed', err); }
  }

  load() {
    if (this.hostedMode) return;
    try {
      const raw = localStorage.getItem(BUILD_SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      for (const p of data) {
        const id = p.id || `local_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
        const placement = this._createPlacement(id, p.itemId, p.x, p.y, p.rotation || 0, Number.isFinite(p.hp) ? p.hp : undefined, p.ownerUid || null);
        if (placement) this.placements.push(placement);
      }
    } catch (err) { console.warn('[BuildSystem] load failed', err); }
  }
}
