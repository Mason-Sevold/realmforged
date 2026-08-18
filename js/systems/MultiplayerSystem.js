import EventBus from '../core/EventBus.js';
import { getItemDef } from '../data/items.js';
import { FIREBASE_CONFIG, MULTIPLAYER_OPTIONS, hasFirebaseConfig } from '../config/firebaseConfig.js';

const FIREBASE_VERSION = '12.17.1';
const FIREBASE_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
const HOST_LEASE_MS = 9000;
const HOST_REFRESH_MS = 3000;
const WORLD_VERSION = '1.2-hosted';

export default class MultiplayerSystem {
  constructor(scene, player, inventory) {
    this.scene = scene;
    this.player = player;
    this.inventory = inventory;
    this.connected = false;
    this.connecting = false;
    this.roomCode = null;
    this.playerName = 'Adventurer';
    this.uid = null;
    this.db = null;
    this.auth = null;
    this.refs = null;
    this.modules = null;

    this.remotePlayers = new Map();
    this.lastPlayerCount = 1;
    this.isWorldHost = false;
    this.hostUid = null;
    this.hostName = null;
    this.serverTimeOffset = 0;
    this.worldHydrated = false;
    this.worldReady = false;
    this.nextSendAt = 0;
    this.nextHostRefreshAt = 0;
    this.nextHostClaimAt = 0;
    this.nextEnemySyncAt = 0;
    this.nextBuildSyncAt = 0;
    this.nextResourceSyncAt = 0;
    this.nextChestSyncAt = 0;
    this.nextMetaSyncAt = 0;
    this.nextProfileSyncAt = 0;
    this.unsubscribers = [];
    this.processedFx = new Set();
    this.processedRewards = new Set();
    this.processedIntents = new Set();
    this.entityCounter = 0;
    this.chatLines = [];
  }

  isConfigured() { return hasFirebaseConfig(); }
  serverNow() { return Date.now() + (this.serverTimeOffset || 0); }
  isAuthority() { return !this.connected || this.isWorldHost; }

  createRoomCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
    return out;
  }

  createEntityId(prefix = 'entity') {
    this.entityCounter += 1;
    const stamp = Math.floor(this.serverNow()).toString(36);
    const uidPart = (this.uid || 'local').slice(0, 5);
    return `${prefix}_${stamp}_${uidPart}_${this.entityCounter.toString(36)}`;
  }

  async host(name = 'Host') {
    return this.join(this.createRoomCode(), name);
  }

  async join(roomCode, name = 'Adventurer') {
    if (this.connecting) return false;
    if (!this.isConfigured()) {
      this._status('Hosted worlds need Firebase setup. See README → Hosted Multiplayer Setup.');
      return false;
    }

    const cleanRoom = String(roomCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (cleanRoom.length < 4) {
      this._status('World code must be at least 4 characters.');
      return false;
    }

    this.connecting = true;
    this._status('Connecting to hosted world...');
    try {
      await this.leave(false);
      await this._loadFirebase();
      const { initializeApp, getApps } = this.modules.app;
      const { getAuth, signInAnonymously } = this.modules.auth;
      const { getDatabase, ref, set, get, onValue, onChildAdded, onDisconnect, runTransaction, serverTimestamp } = this.modules.db;

      const existing = getApps().find((app) => app.name === 'realmforged-multiplayer');
      const app = existing || initializeApp(FIREBASE_CONFIG, 'realmforged-multiplayer');
      this.auth = getAuth(app);
      if (!this.auth.currentUser) await signInAnonymously(this.auth);
      this.uid = this.auth.currentUser.uid;
      this.db = getDatabase(app);
      this.roomCode = cleanRoom;
      try { localStorage.setItem('realmforged_last_world', cleanRoom); } catch {}
      this.playerName = String(name || 'Adventurer').trim().slice(0, 18) || 'Adventurer';

      const root = `rooms/${cleanRoom}`;
      this.refs = {
        roomRoot: ref(this.db, root),
        meta: ref(this.db, `${root}/meta`),
        host: ref(this.db, `${root}/host`),
        players: ref(this.db, `${root}/players`),
        player: ref(this.db, `${root}/players/${this.uid}`),
        profile: ref(this.db, `${root}/profiles/${this.uid}`),
        enemies: ref(this.db, `${root}/world/enemies`),
        resources: ref(this.db, `${root}/world/resources`),
        builds: ref(this.db, `${root}/world/builds`),
        chests: ref(this.db, `${root}/world/chests`),
        worldMeta: ref(this.db, `${root}/world/meta`),
        intents: ref(this.db, `${root}/intents`),
        rewards: ref(this.db, `${root}/rewards/${this.uid}`),
        fx: ref(this.db, `${root}/fx`),
        chat: ref(this.db, `${root}/chat`),
        serverOffset: ref(this.db, '.info/serverTimeOffset'),
      };

      const metaTx = await runTransaction(this.refs.meta, (current) => {
        if (current) return current;
        const now = Date.now();
        return {
          createdAt: now,
          cycleEpoch: now,
          worldVersion: WORLD_VERSION,
          persistent: true,
          title: `Realm ${cleanRoom}`,
          lastActiveAt: now,
        };
      });
      const meta = metaTx.snapshot.val() || {};
      this.scene.syncDayNightToEpoch?.(Number(meta.cycleEpoch || meta.createdAt || Date.now()));

      const profileSnap = await get(this.refs.profile);
      if (profileSnap.exists()) this._applyProfile(profileSnap.val() || {});
      else await set(this.refs.profile, this._captureProfile());

      await set(this.refs.player, this._localState(serverTimestamp()));
      await onDisconnect(this.refs.player).remove();

      this.unsubscribers.push(onValue(this.refs.serverOffset, (snapshot) => {
        this.serverTimeOffset = Number(snapshot.val()) || 0;
      }));

      // Claim an expired/empty authority lease before hydrating the world.
      await this._claimHost(true);
      this.connected = true;
      this.scene.buildSystem?.setHostedMode?.(true);

      const [enemySnap, resourceSnap, buildSnap, chestSnap] = await Promise.all([
        get(this.refs.enemies), get(this.refs.resources), get(this.refs.builds), get(this.refs.chests),
      ]);
      const hasStoredWorld = enemySnap.exists() || resourceSnap.exists() || buildSnap.exists() || chestSnap.exists();
      if (hasStoredWorld) {
        this.scene.applyHostedEnemies?.(enemySnap.val() || {});
        this.scene.applyHostedResources?.(resourceSnap.val() || {});
        this.scene.buildSystem?.applyHostedState?.(buildSnap.val() || {});
        this.scene.applyHostedChests?.(chestSnap.val() || {});
        this.worldHydrated = true;
        this.worldReady = true;
      } else if (this.isWorldHost) {
        await this._publishFullWorld();
        this.worldHydrated = true;
        this.worldReady = true;
      }

      this._attachListeners(onValue, onChildAdded);
      this.nextSendAt = 0;
      this.nextHostRefreshAt = 0;
      this.nextHostClaimAt = 0;
      this._status(`ONLINE WORLD ${cleanRoom} • ${this.isWorldHost ? 'SIMULATION HOST' : 'CLIENT'}`);
      EventBus.emit('multiplayer:connected', {
        roomCode: cleanRoom,
        uid: this.uid,
        name: this.playerName,
        hosted: true,
        isHost: this.isWorldHost,
      });
      return true;
    } catch (error) {
      console.error('[Multiplayer] hosted world connect failed', error);
      this.connected = false;
      this.scene.buildSystem?.setHostedMode?.(false);
      this._status(`Connection failed: ${error.code || error.message}`);
      return false;
    } finally {
      this.connecting = false;
    }
  }

  async _loadFirebase() {
    if (this.modules) return;
    const [app, auth, db] = await Promise.all([
      import(`${FIREBASE_BASE}/firebase-app.js`),
      import(`${FIREBASE_BASE}/firebase-auth.js`),
      import(`${FIREBASE_BASE}/firebase-database.js`),
    ]);
    this.modules = { app, auth, db };
  }

  _attachListeners(onValue, onChildAdded) {
    this.unsubscribers.push(onValue(this.refs.players, (snapshot) => {
      this._applyRoster(snapshot.val() || {});
    }, (error) => this._status(`Roster read failed: ${error.code || error.message}`)));

    this.unsubscribers.push(onValue(this.refs.host, (snapshot) => {
      const host = snapshot.val() || null;
      const wasHost = this.isWorldHost;
      this.hostUid = host?.uid || null;
      this.hostName = host?.name || null;
      this._currentHostLeaseUntil = Number(host?.leaseUntil || 0);
      this.isWorldHost = !!host && host.uid === this.uid && Number(host.leaseUntil || 0) > this.serverNow();
      if (wasHost !== this.isWorldHost) {
        EventBus.emit('multiplayer:authority', { isHost:this.isWorldHost, hostUid:this.hostUid, hostName:this.hostName });
        this._status(this.isWorldHost ? `ONLINE WORLD ${this.roomCode} • YOU ARE SIMULATION HOST` : `ONLINE WORLD ${this.roomCode} • HOST: ${this.hostName || 'electing...'}`);
      }
      if (!host || Number(host.leaseUntil || 0) <= this.serverNow()) this.nextHostClaimAt = 0;
    }));

    this.unsubscribers.push(onValue(this.refs.enemies, (snapshot) => {
      if (!this.isWorldHost) this.scene.applyHostedEnemies?.(snapshot.val() || {});
    }));
    this.unsubscribers.push(onValue(this.refs.resources, (snapshot) => {
      if (!this.isWorldHost) this.scene.applyHostedResources?.(snapshot.val() || {});
    }));
    this.unsubscribers.push(onValue(this.refs.builds, (snapshot) => {
      if (!this.isWorldHost) this.scene.buildSystem?.applyHostedState?.(snapshot.val() || {});
    }));
    this.unsubscribers.push(onValue(this.refs.chests, (snapshot) => {
      if (!this.isWorldHost) this.scene.applyHostedChests?.(snapshot.val() || {});
    }));

    this.unsubscribers.push(onChildAdded(this.refs.intents, (snapshot) => {
      if (!this.isWorldHost || this.processedIntents.has(snapshot.key)) return;
      this.processedIntents.add(snapshot.key);
      this._handleIntent(snapshot.key, snapshot.val() || {});
    }));

    this.unsubscribers.push(onChildAdded(this.refs.rewards, (snapshot) => {
      if (this.processedRewards.has(snapshot.key)) return;
      this.processedRewards.add(snapshot.key);
      this._applyReward(snapshot.val() || {});
      this.modules.db.remove(snapshot.ref).catch(() => {});
    }));

    this.unsubscribers.push(onChildAdded(this.refs.fx, (snapshot) => {
      if (this.processedFx.has(snapshot.key)) return;
      this.processedFx.add(snapshot.key);
      const fx = snapshot.val() || {};
      if (fx.senderUid !== this.uid) this._playNetworkFx(fx);
      if (this.isWorldHost) this.scene.time.delayedCall(7000, () => this.modules.db.remove(snapshot.ref).catch(() => {}));
    }));

    this.unsubscribers.push(onChildAdded(this.refs.chat, (snapshot) => {
      const msg = snapshot.val() || {};
      const line = `${msg.name || 'Player'}: ${String(msg.text || '').slice(0, 90)}`;
      this.chatLines.push(line);
      this.chatLines = this.chatLines.slice(-6);
      EventBus.emit('multiplayer:chat', { line, lines:[...this.chatLines] });
      if (this.isWorldHost) this.scene.time.delayedCall(120000, () => this.modules.db.remove(snapshot.ref).catch(() => {}));
    }));
  }

  async _claimHost(force = false) {
    if (!this.refs?.host || !this.modules?.db?.runTransaction || !this.uid) return false;
    if (!force && this.serverNow() < this.nextHostClaimAt) return this.isWorldHost;
    this.nextHostClaimAt = this.serverNow() + 1200;
    const now = this.serverNow();
    const result = await this.modules.db.runTransaction(this.refs.host, (current) => {
      const leaseUntil = Number(current?.leaseUntil || 0);
      if (!current || leaseUntil <= now || current.uid === this.uid) {
        return { uid:this.uid, name:this.playerName, leaseUntil:now + HOST_LEASE_MS, updatedAt:now };
      }
      return current;
    });
    const host = result.snapshot.val() || {};
    this.hostUid = host.uid || null;
    this.hostName = host.name || null;
    this.isWorldHost = host.uid === this.uid && Number(host.leaseUntil || 0) > now;
    return this.isWorldHost;
  }

  async _refreshHostLease() {
    if (!this.isWorldHost || !this.refs?.host) return;
    const now = this.serverNow();
    await this.modules.db.runTransaction(this.refs.host, (current) => {
      if (!current || current.uid !== this.uid) return current;
      return { ...current, name:this.playerName, leaseUntil:now + HOST_LEASE_MS, updatedAt:now };
    }).catch((error) => console.warn('[Multiplayer] host lease refresh failed', error));
  }

  _captureProfile() {
    return {
      inventory:this.inventory.serialize?.() || {},
      stats:{
        progression:{ ...(this.scene.stats?.progression || {}) },
        questBoosts:{ ...(this.scene.stats?.questBoosts || {}) },
        health:this.scene.stats?.stats?.health || 0,
        mana:this.scene.stats?.stats?.mana || 0,
      },
      quests:this.scene.questSystem?.serialize?.() || null,
      position:{ x:Math.round(this.player.x*10)/10, y:Math.round(this.player.y*10)/10, area:this.scene.currentAreaKey || 'meadow' },
      savedAt:this.serverNow(),
    };
  }

  _applyProfile(profile = {}) {
    if (profile.inventory) this.inventory.deserialize?.(profile.inventory);
    if (profile.stats?.progression) Object.assign(this.scene.stats.progression, profile.stats.progression);
    if (profile.stats?.questBoosts) Object.assign(this.scene.stats.questBoosts, profile.stats.questBoosts);
    if (profile.quests && this.scene.questSystem?.deserialize) this.scene.questSystem.deserialize(profile.quests);
    if (Number.isFinite(profile.position?.x) && Number.isFinite(profile.position?.y)) this.player.setPosition(profile.position.x, profile.position.y);
    this.scene.stats?.syncFromInventory?.(this.inventory, false);
    if (Number.isFinite(profile.stats?.health)) this.scene.stats.stats.health = Math.min(this.scene.stats.stats.maxHealth, profile.stats.health);
    if (Number.isFinite(profile.stats?.mana)) this.scene.stats.stats.mana = Math.min(this.scene.stats.stats.maxMana, profile.stats.mana);
    this.scene.stats?._emitAll?.();
  }

  _localState(timestamp) {
    const weapon = this.inventory.getEquippedWeaponDef();
    const tool = this.inventory.getEquippedToolDef();
    const utility = this.inventory.getEquippedUtilityDef();
    const armor = this.inventory.getEquippedArmorDefs();
    return {
      name: this.playerName,
      x: Math.round(this.player.x * 10) / 10,
      y: Math.round(this.player.y * 10) / 10,
      aim: Math.round(this.player.aimAngle * 1000) / 1000,
      flip: !!this.player.flipX,
      weapon: weapon?.id || null,
      tool: tool?.id || null,
      utility: utility?.id || null,
      head: armor.head?.id || null,
      chest: armor.chest?.id || null,
      boots: armor.boots?.id || null,
      hp: Math.round(this.scene.stats?.get?.('health') || 0),
      maxHp: Math.round(this.scene.stats?.get?.('maxHealth') || 0),
      level: Math.round(this.scene.stats?.get?.('level') || 1),
      area: this.scene.currentAreaKey || 'meadow',
      updatedAt: timestamp,
    };
  }

  update(time, delta = 16.67) {
    this._updateRemoteVisuals(delta);
    if (!this.connected) return;

    if (time >= this.nextSendAt && this.refs?.player) {
      this.nextSendAt = time + MULTIPLAYER_OPTIONS.sendIntervalMs;
      const { update, serverTimestamp } = this.modules.db;
      update(this.refs.player, this._localState(serverTimestamp())).catch(() => {});
    }

    if (time >= this.nextProfileSyncAt && this.refs?.profile) {
      this.nextProfileSyncAt = time + 5000;
      this.modules.db.set(this.refs.profile, this._captureProfile()).catch(() => {});
    }

    if (this.isWorldHost) {
      if (time >= this.nextHostRefreshAt) {
        this.nextHostRefreshAt = time + HOST_REFRESH_MS;
        this._refreshHostLease();
      }
      this._syncWorldAsHost(time);
    } else if (this.serverNow() >= Number(this._currentHostLeaseUntil || 0) || !this.hostUid) {
      this._claimHost(false);
    }
  }

  _syncWorldAsHost(time) {
    const { set, update, serverTimestamp } = this.modules.db;
    if (time >= this.nextEnemySyncAt) {
      this.nextEnemySyncAt = time + 250;
      set(this.refs.enemies, this.scene.exportHostedEnemies?.() || {}).catch(() => {});
    }
    if (time >= this.nextChestSyncAt) {
      this.nextChestSyncAt = time + 550;
      set(this.refs.chests, this.scene.exportHostedChests?.() || {}).catch(() => {});
    }
    if (time >= this.nextBuildSyncAt) {
      this.nextBuildSyncAt = time + 1000;
      set(this.refs.builds, this.scene.buildSystem?.toHostedState?.() || {}).catch(() => {});
    }
    if (time >= this.nextResourceSyncAt) {
      this.nextResourceSyncAt = time + 1500;
      set(this.refs.resources, this.scene.exportHostedResources?.() || {}).catch(() => {});
    }
    if (time >= this.nextMetaSyncAt) {
      this.nextMetaSyncAt = time + 3000;
      update(this.refs.worldMeta, {
        worldVersion: WORLD_VERSION,
        updatedAt: serverTimestamp(),
        day: this.scene.dayNight?.day || 1,
        night: this.scene.dayNight?.night || 0,
        phase: this.scene.dayNight?.phase || 'day',
        variant: this.scene.dayNight?.variant || 'normal',
      }).catch(() => {});
      update(this.refs.meta, { lastActiveAt:serverTimestamp(), playerCount:this.lastPlayerCount }).catch(() => {});
    }
  }

  async _publishFullWorld() {
    const { set, serverTimestamp } = this.modules.db;
    await Promise.all([
      set(this.refs.enemies, this.scene.exportHostedEnemies?.() || {}),
      set(this.refs.resources, this.scene.exportHostedResources?.() || {}),
      set(this.refs.builds, this.scene.buildSystem?.toHostedState?.() || {}),
      set(this.refs.chests, this.scene.exportHostedChests?.() || {}),
      set(this.refs.worldMeta, { worldVersion:WORLD_VERSION, updatedAt:serverTimestamp() }),
    ]);
  }

  async sendIntent(type, payload = {}) {
    if (!this.connected || !this.refs?.intents) return false;
    if (this.isWorldHost) {
      await this._handleIntent(`local_${this.createEntityId('intent')}`, { type, payload, uid:this.uid, name:this.playerName, createdAt:this.serverNow() }, false);
      return true;
    }
    const child = this.modules.db.push(this.refs.intents);
    await this.modules.db.set(child, { type, payload, uid:this.uid, name:this.playerName, createdAt:this.serverNow() });
    return true;
  }

  requestEnemyDamage(netId, amount, sourceX, sourceY, isCrit = false) {
    return this.sendIntent('enemyDamage', { netId, amount, sourceX, sourceY, isCrit });
  }
  requestResourceDamage(netId, amount) { return this.sendIntent('resourceDamage', { netId, amount }); }
  requestBuildPlace(itemId, x, y, rotation) { return this.sendIntent('buildPlace', { itemId, x, y, rotation }); }
  requestBuildRemove(buildId) { return this.sendIntent('buildRemove', { buildId }); }
  requestChestOpen(netId) { return this.sendIntent('chestOpen', { netId }); }

  async _handleIntent(key, intent, removeAfter = true) {
    if (intent.createdAt && this.serverNow() - Number(intent.createdAt) > 15000) {
      if (removeAfter && this.refs?.intents) {
        const staleRef = this.modules.db.ref(this.db, `rooms/${this.roomCode}/intents/${key}`);
        this.modules.db.remove(staleRef).catch(() => {});
      }
      return;
    }
    const uid = intent.uid;
    const p = intent.payload || {};
    try {
      if (intent.type === 'enemyDamage') this.scene.applyHostedEnemyDamage?.(uid, p);
      else if (intent.type === 'resourceDamage') this.scene.applyHostedResourceDamage?.(uid, p);
      else if (intent.type === 'buildPlace') this.scene.buildSystem?.applyHostedBuildRequest?.(uid, p);
      else if (intent.type === 'buildRemove') this.scene.buildSystem?.applyHostedDismantleRequest?.(uid, p);
      else if (intent.type === 'chestOpen') this.scene.lootSystem?.openHostedChestFor?.(p.netId, uid);
    } catch (error) {
      console.warn('[Multiplayer] intent failed', intent.type, error);
    }
    if (removeAfter && this.refs?.intents) {
      const intentRef = this.modules.db.ref(this.db, `rooms/${this.roomCode}/intents/${key}`);
      this.modules.db.remove(intentRef).catch(() => {});
    }
  }

  async sendReward(uid, reward) {
    if (!uid) return;
    if (uid === this.uid) {
      this._applyReward(reward);
      return;
    }
    const base = this.modules.db.ref(this.db, `rooms/${this.roomCode}/rewards/${uid}`);
    const child = this.modules.db.push(base);
    await this.modules.db.set(child, { ...reward, createdAt:this.serverNow() });
  }

  sendItems(uid, items = [], extra = {}) {
    return this.sendReward(uid, { type:'grant', items, ...extra });
  }

  damagePlayer(uid, amount, source = 'enemy') {
    if (!uid || amount <= 0) return;
    if (uid === this.uid) {
      const now = this.scene.time.now;
      if (!this.player.isInvulnerable(now)) {
        this.scene.stats.takeDamage(amount);
        this.player.markHit(now);
      }
      return;
    }
    this.sendReward(uid, { type:'damage', amount:Math.round(amount), source });
  }

  _applyReward(reward) {
    if (reward.type === 'damage' && reward.createdAt && this.serverNow() - Number(reward.createdAt) > 12000) return;
    if (reward.type === 'damage') {
      const now = this.scene.time.now;
      if (!this.player.isInvulnerable(now)) {
        this.scene.stats.takeDamage(Math.max(1, Number(reward.amount) || 1));
        this.player.markHit(now);
      }
      return;
    }
    for (const item of reward.items || []) {
      if (!item?.itemId) continue;
      this.inventory.addItem(item.itemId, Math.max(1, Number(item.amount) || 1));
      if (item.loot) {
        const def = getItemDef(item.itemId);
        EventBus.emit('loot:received', {
          itemId:item.itemId,
          item:def,
          rarity:item.rarity || def?.lootRarity || def?.rarity || 'common',
          badge:item.badge || def?.badge || '',
          label:item.label || (item.rarity || 'loot').toUpperCase(),
          color:item.color || 0xffffff,
        });
      }
      if (item.gathered) EventBus.emit('resource:gathered', { itemId:item.itemId, amount:item.amount || 1 });
    }
    if (reward.xp) this.scene.stats?.addXP?.(Number(reward.xp) || 0);
    if (reward.enemyKilled) EventBus.emit('enemy:died', { enemyType:reward.enemyKilled, remoteReward:true, boss:!!reward.boss });
    if (reward.chestOpened) EventBus.emit('chest:opened', { remoteReward:true, rolls:(reward.items || []).filter((x)=>x.loot).map((x)=>x.itemId) });
    if (reward.buildPlaced) EventBus.emit('build:placed', { ...reward.buildPlaced, remoteReward:true });
    if (reward.boss) {
      EventBus.emit('boss:defeated', { enemyType:reward.enemyKilled, name:reward.bossName || 'Boss' });
    }
    if (reward.message) EventBus.emit('fishing:message', reward.message);
  }

  async broadcastFx(payload = {}) {
    if (!this.connected || !this.refs?.fx) return;
    const child = this.modules.db.push(this.refs.fx);
    await this.modules.db.set(child, { ...payload, senderUid:this.uid, createdAt:this.serverNow() }).catch(() => {});
  }

  _playNetworkFx(fx) {
    if (!fx?.type) return;
    const color = Number(fx.color) || 0xffffff;
    if (fx.type === 'banner') {
      this.scene._showAreaBanner?.(fx.title || 'WORLD EVENT', fx.subtitle || '', typeof fx.color === 'number' ? `#${fx.color.toString(16).padStart(6,'0')}` : (fx.color || '#ffffff'));
    } else if (fx.type === 'playerAttack') {
      const g = this.scene.add.graphics().setDepth(60);
      const range = Number(fx.range) || 180;
      const arc = Number(fx.arc) || Math.PI / 4;
      const angle = Number(fx.angle) || 0;
      g.lineStyle(4, color, .8);
      g.beginPath(); g.arc(Number(fx.x)||0, Number(fx.y)||0, range*.88, angle-arc/2, angle+arc/2, false); g.strokePath();
      this.scene.tweens.add({ targets:g, alpha:0, duration:150, onComplete:()=>g.destroy() });
    } else if (fx.type === 'telegraphLine') {
      const g = this.scene.add.graphics().setDepth(10);
      g.lineStyle(fx.width || 4, color, .55);
      g.lineBetween(fx.x, fx.y, fx.x + Math.cos(fx.angle||0)*(fx.length||250), fx.y + Math.sin(fx.angle||0)*(fx.length||250));
      this.scene.tweens.add({ targets:g, alpha:0, duration:fx.duration||350, onComplete:()=>g.destroy() });
    } else if (fx.type === 'telegraphCircle') {
      const g = this.scene.add.graphics().setDepth(10);
      g.lineStyle(3, color, .65); g.strokeCircle(fx.x, fx.y, fx.radius || 60);
      this.scene.tweens.add({ targets:g, alpha:0, duration:fx.duration||350, onComplete:()=>g.destroy() });
    } else if (fx.type === 'projectile') {
      const p = this.scene.physics.add.sprite(fx.x, fx.y, 'enemy_projectile').setDepth(12).setTint(color).setDisplaySize((fx.size||8)*2,(fx.size||8)*2);
      p.setVelocity(Math.cos(fx.angle||0)*(fx.speed||180), Math.sin(fx.angle||0)*(fx.speed||180));
      this.scene.time.delayedCall(Math.min(5000, fx.life || 2500), () => p.active && p.destroy());
    } else if (fx.type === 'blast') {
      const tele = this.scene.add.circle(fx.x, fx.y, fx.radius || 70, color, .12).setStrokeStyle(3,color,.7).setDepth(11);
      this.scene.time.delayedCall(fx.delay || 300, () => {
        tele.destroy();
        const blast = this.scene.add.circle(fx.x, fx.y, fx.radius || 70, color, .36).setDepth(13);
        this.scene.tweens.add({ targets:blast, scale:1.25, alpha:0, duration:260, onComplete:()=>blast.destroy() });
      });
    } else if (fx.type === 'beam') {
      const g = this.scene.add.graphics().setDepth(13);
      const x2 = fx.x + Math.cos(fx.angle||0)*(fx.length||300);
      const y2 = fx.y + Math.sin(fx.angle||0)*(fx.length||300);
      if (fx.delay) {
        this.scene.time.delayedCall(fx.delay, () => {
          if (!g.active) return;
          g.lineStyle(fx.width||12,color,.85); g.lineBetween(fx.x,fx.y,x2,y2);
          this.scene.tweens.add({ targets:g, alpha:0, duration:220, onComplete:()=>g.destroy() });
        });
      } else {
        g.lineStyle(fx.width||5,color,.85); g.lineBetween(fx.x,fx.y,x2,y2);
        this.scene.tweens.add({ targets:g, alpha:0, duration:160, onComplete:()=>g.destroy() });
      }
    }
  }

  async sendChat(text) {
    const clean = String(text || '').trim().slice(0, 90);
    if (!clean || !this.connected) return false;
    const child = this.modules.db.push(this.refs.chat);
    await this.modules.db.set(child, { uid:this.uid, name:this.playerName, text:clean, createdAt:this.serverNow() });
    return true;
  }

  getTargetForEnemy(enemy) {
    if (!this.connected || !this.isWorldHost) return { player:this.player, stats:this.scene.stats, uid:this.uid, local:true };
    let best = { player:this.player, stats:this.scene.stats, uid:this.uid, local:true };
    let bestDist = Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y);
    for (const [uid, remote] of this.remotePlayers) {
      if (!remote?.sprite?.active || Number(remote.state?.hp) <= 0) continue;
      const d = Phaser.Math.Distance.Between(enemy.x, enemy.y, remote.sprite.x, remote.sprite.y);
      if (d >= bestDist) continue;
      const proxy = {
        x: remote.sprite.x,
        y: remote.sprite.y,
        aimAngle: Number(remote.state?.aim) || 0,
        networkUid: uid,
        isInvulnerable: () => false,
        markHit: () => {},
      };
      const statsProxy = { takeDamage: (amount) => this.damagePlayer(uid, amount, enemy.def?.id || 'enemy') };
      best = { player:proxy, stats:statsProxy, uid, local:false };
      bestDist = d;
    }
    return best;
  }

  getWorldPlayerPositions() {
    const out = [{ uid:this.uid, x:this.player.x, y:this.player.y, local:true, state:this._localState(null) }];
    for (const [uid, remote] of this.remotePlayers) {
      if (!remote?.sprite?.active || Number(remote.state?.hp) <= 0) continue;
      out.push({ uid, x:remote.sprite.x, y:remote.sprite.y, local:false, state:remote.state || {} });
    }
    return out;
  }

  getRemoteState(uid) {
    const remote = this.remotePlayers.get(uid);
    if (!remote) return null;
    return { x:remote.sprite.x, y:remote.sprite.y, state:remote.state };
  }

  _applyRoster(roster) {
    if (!this.connected && !this.connecting) return;
    const activeIds = new Set();
    const entries = Object.entries(roster).filter(([uid]) => uid !== this.uid).slice(0, MULTIPLAYER_OPTIONS.maxVisiblePlayers);
    for (const [uid, state] of entries) {
      activeIds.add(uid);
      this._upsertRemote(uid, state || {});
    }
    for (const [uid, remote] of this.remotePlayers) {
      if (activeIds.has(uid)) continue;
      remote.sprite?.destroy(); remote.weapon?.destroy(); remote.head?.destroy(); remote.chest?.destroy(); remote.boots?.destroy(); remote.label?.destroy(); remote.hpBg?.destroy(); remote.hp?.destroy();
      this.remotePlayers.delete(uid);
    }
    this.lastPlayerCount = entries.length + 1;
    EventBus.emit('multiplayer:roster', {
      count:this.lastPlayerCount,
      players:[this.playerName, ...entries.map(([, state]) => state?.name || 'Adventurer')],
      hostName:this.hostName,
    });
  }

  _upsertRemote(uid, state) {
    let remote = this.remotePlayers.get(uid);
    if (!remote) {
      const sprite = this.scene.add.sprite(state.x || this.player.x, state.y || this.player.y, 'player').setDepth(9).setAlpha(.96);
      sprite.setTint(this._uidTint(uid));
      const weapon = this.scene.add.sprite(sprite.x, sprite.y, 'equip_blade').setDepth(10).setVisible(false).setScale(.9);
      const head = this.scene.add.sprite(sprite.x, sprite.y, 'equip_helm').setDepth(10).setVisible(false).setScale(.9);
      const chest = this.scene.add.sprite(sprite.x, sprite.y, 'equip_chest_light').setDepth(9.5).setVisible(false).setScale(.9);
      const boots = this.scene.add.sprite(sprite.x, sprite.y, 'equip_boots').setDepth(9.5).setVisible(false).setScale(.9);
      const label = this.scene.add.text(sprite.x, sprite.y - 30, state.name || 'Adventurer', {
        fontSize:'10px', color:'#dff7ff', fontFamily:'monospace', stroke:'#000000', strokeThickness:3,
      }).setOrigin(.5).setDepth(20);
      const hpBg = this.scene.add.rectangle(sprite.x, sprite.y - 20, 30, 3, 0x320d12).setDepth(19);
      const hp = this.scene.add.rectangle(sprite.x, sprite.y - 20, 30, 3, 0x61d57b).setDepth(20);
      remote = { sprite, weapon, head, chest, boots, label, hpBg, hp, targetX:sprite.x, targetY:sprite.y, state:{} };
      this.remotePlayers.set(uid, remote);
    }
    remote.state = state;
    remote.targetX = Number(state.x) || remote.sprite.x;
    remote.targetY = Number(state.y) || remote.sprite.y;
    remote.label.setText(state.name || 'Adventurer');
    this._updateRemoteEquipment(remote, state);
  }

  _updateRemoteEquipment(remote, state = {}) {
    const weaponId = state.weapon;
    const def = weaponId ? getItemDef(weaponId) : null;
    if (!def) remote.weapon.setVisible(false);
    else {
      const cls = def.weaponClass || def.displayClass || 'sword';
      const textureMap = { sword:'equip_blade', blade:'equip_blade', greatblade:'equip_greatblade', spear:'equip_spear', axe:'pq_axe', wand:'pq_wand', dagger:'pq_dagger', hammer:'equip_hammer' };
      remote.weapon.setTexture(textureMap[cls] || 'equip_blade').setVisible(true);
      if (def.visualTint) remote.weapon.setTint(def.visualTint); else remote.weapon.clearTint();
    }

    const headDef = state.head ? getItemDef(state.head) : null;
    const chestDef = state.chest ? getItemDef(state.chest) : null;
    const bootsDef = state.boots ? getItemDef(state.boots) : null;
    remote.head.setVisible(!!headDef); remote.chest.setVisible(!!chestDef); remote.boots.setVisible(!!bootsDef);
    if (headDef) { remote.head.setTexture(headDef.displayClass === 'crown' ? 'equip_crown' : headDef.displayClass === 'hood' ? 'equip_hood' : 'equip_helm'); if (headDef.visualTint) remote.head.setTint(headDef.visualTint); else remote.head.clearTint(); }
    if (chestDef) { remote.chest.setTexture(chestDef.displayClass === 'chest_heavy' ? 'equip_chest_heavy' : 'equip_chest_light'); if (chestDef.visualTint) remote.chest.setTint(chestDef.visualTint); else remote.chest.clearTint(); }
    if (bootsDef) { remote.boots.setTexture('equip_boots'); if (bootsDef.visualTint) remote.boots.setTint(bootsDef.visualTint); else remote.boots.clearTint(); }
  }

  _updateRemoteVisuals(delta) {
    const lerp = Phaser.Math.Clamp(delta / 90, 0.05, 0.6);
    for (const remote of this.remotePlayers.values()) {
      remote.sprite.x = Phaser.Math.Linear(remote.sprite.x, remote.targetX, lerp);
      remote.sprite.y = Phaser.Math.Linear(remote.sprite.y, remote.targetY, lerp);
      remote.sprite.setFlipX(!!remote.state.flip);
      remote.label.setPosition(remote.sprite.x, remote.sprite.y - 31);
      remote.head.setPosition(remote.sprite.x, remote.sprite.y - 5).setFlipX(!!remote.state.flip);
      remote.chest.setPosition(remote.sprite.x, remote.sprite.y + 2).setFlipX(!!remote.state.flip);
      remote.boots.setPosition(remote.sprite.x, remote.sprite.y + 9).setFlipX(!!remote.state.flip);
      remote.hpBg.setPosition(remote.sprite.x, remote.sprite.y - 21);
      const pct = Phaser.Math.Clamp((Number(remote.state.hp)||0) / Math.max(1, Number(remote.state.maxHp)||1), 0, 1);
      remote.hp.width = 30 * pct;
      remote.hp.setPosition(remote.sprite.x - (30 - 30*pct)/2, remote.sprite.y - 21);
      if (remote.weapon.visible) {
        const aim = Number(remote.state.aim) || 0;
        remote.weapon.setPosition(remote.sprite.x + Math.cos(aim) * 9, remote.sprite.y + Math.sin(aim) * 7 + 2);
        remote.weapon.setRotation(aim + Math.PI / 2);
      }
    }
  }

  _uidTint(uid) {
    let hash = 0;
    for (let i = 0; i < uid.length; i++) hash = ((hash << 5) - hash + uid.charCodeAt(i)) | 0;
    const palette = [0xffffff,0xd8f2ff,0xffe3a3,0xc8ffc2,0xf2c8ff,0xffc7c7,0xcbd4ff];
    return palette[Math.abs(hash) % palette.length];
  }

  async leave(emit = true) {
    try {
      if (this.connected && this.isWorldHost && this.refs?.enemies) await this._publishFullWorld().catch(() => {});
      this.unsubscribers.forEach((fn) => { try { fn?.(); } catch {} });
      this.unsubscribers = [];
      if (this.refs?.profile && this.modules?.db?.set) await this.modules.db.set(this.refs.profile, this._captureProfile()).catch(() => {});
      if (this.refs?.player && this.modules?.db?.remove) await this.modules.db.remove(this.refs.player);
      if (this.isWorldHost && this.refs?.host && this.modules?.db?.runTransaction) {
        await this.modules.db.runTransaction(this.refs.host, (current) => current?.uid === this.uid ? null : current);
      }
    } catch (error) {
      console.warn('[Multiplayer] leave cleanup failed', error);
    }
    for (const remote of this.remotePlayers.values()) {
      remote.sprite?.destroy(); remote.weapon?.destroy(); remote.head?.destroy(); remote.chest?.destroy(); remote.boots?.destroy(); remote.label?.destroy(); remote.hpBg?.destroy(); remote.hp?.destroy();
    }
    this.remotePlayers.clear();
    this.scene?.buildSystem?.setHostedMode?.(false);
    this.connected = false;
    this.roomCode = null;
    this.refs = null;
    this.isWorldHost = false;
    this.hostUid = null;
    this.hostName = null;
    this.worldReady = false;
    this.worldHydrated = false;
    if (emit) {
      this._status('Offline');
      EventBus.emit('multiplayer:disconnected');
    }
  }

  _status(text) {
    EventBus.emit('multiplayer:status', {
      text,
      connected:this.connected,
      roomCode:this.roomCode,
      isHost:this.isWorldHost,
      hostName:this.hostName,
      persistent:true,
    });
  }
}
