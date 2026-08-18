import EventBus from '../core/EventBus.js';

export default class MultiplayerUI {
  constructor(scene, multiplayer) {
    this.scene = scene;
    this.multiplayer = multiplayer;
    this.visible = false;
    this.container = scene.add.container(18, 178).setScrollFactor(0).setDepth(2200).setVisible(false);

    this.bg = scene.add.rectangle(0, 0, 360, 254, 0x10151e, .97).setOrigin(0).setStrokeStyle(2, 0x6ca4c9, 1);
    this.title = scene.add.text(14, 10, 'HOSTED MULTIPLAYER WORLDS  [M]', {
      fontSize:'12px', color:'#dff7ff', fontFamily:'monospace', fontStyle:'bold', stroke:'#000', strokeThickness:3,
    });
    this.status = scene.add.text(14, 36, multiplayer.isConfigured() ? 'Offline' : 'Firebase setup required — see README', {
      fontSize:'10px', color:multiplayer.isConfigured() ? '#cbd5e1' : '#ffd18a', fontFamily:'monospace', stroke:'#000', strokeThickness:2,
      wordWrap:{width:330},
    });
    this.room = scene.add.text(14, 63, 'World: —', {
      fontSize:'11px', color:'#ffe29b', fontFamily:'monospace', stroke:'#000', strokeThickness:3,
    });
    this.host = scene.add.text(14, 82, 'Simulation host: —', {
      fontSize:'9px', color:'#aee8ff', fontFamily:'monospace', stroke:'#000', strokeThickness:2,
    });
    this.roster = scene.add.text(14, 101, 'Players: 1', {
      fontSize:'9px', color:'#d5e8ef', fontFamily:'monospace', stroke:'#000', strokeThickness:2, wordWrap:{width:330},
    });
    this.chat = scene.add.text(14, 132, '', {
      fontSize:'8px', color:'#d6deea', fontFamily:'monospace', stroke:'#000', strokeThickness:2, wordWrap:{width:330}, lineSpacing:2,
    });

    this.hostBtn = this._button(14, 198, 100, 'NEW WORLD', () => this._host());
    this.joinBtn = this._button(122, 198, 100, 'JOIN WORLD', () => this._join());
    this.copyBtn = this._button(230, 198, 112, 'COPY INVITE', () => this._copy());
    this.chatBtn = this._button(14, 226, 100, 'CHAT', () => this._chat());
    this.resumeBtn = this._button(122, 226, 100, 'RESUME', () => this._resume());
    this.leaveBtn = this._button(230, 226, 112, 'LEAVE', () => multiplayer.leave());

    this.container.add([this.bg, this.title, this.status, this.room, this.host, this.roster, this.chat]);
    EventBus.on('multiplayer:status', this._onStatus, this);
    EventBus.on('multiplayer:connected', this._onConnected, this);
    EventBus.on('multiplayer:roster', this._onRoster, this);
    EventBus.on('multiplayer:authority', this._onAuthority, this);
    EventBus.on('multiplayer:chat', this._onChat, this);
    EventBus.on('multiplayer:disconnected', this._onDisconnected, this);
    scene.scale.on('resize', () => this._reposition());
    this._reposition();
    this.scene.time.delayedCall(250, () => this._tryInviteUrl());
  }

  _button(x, y, w, label, handler) {
    const bg = this.scene.add.rectangle(x, y, w, 22, 0x24394a, 1).setOrigin(0).setStrokeStyle(1, 0x79bde7, 1).setInteractive({useHandCursor:true});
    const text = this.scene.add.text(x + w / 2, y + 11, label, { fontSize:'9px', color:'#ffffff', fontFamily:'monospace', stroke:'#000', strokeThickness:2 })
      .setOrigin(.5).setInteractive({useHandCursor:true});
    bg.on('pointerdown', handler); text.on('pointerdown', handler);
    this.container.add([bg, text]);
    return { bg, text };
  }

  _reposition() {
    const y = Math.min(178, Math.max(72, this.scene.scale.height - 530));
    this.container.setPosition(18, y);
  }

  toggle() { this.visible = !this.visible; this.container.setVisible(this.visible); }

  async _host() {
    const name = window.prompt('Player name?', localStorage.getItem('realmforged_mp_name') || 'Host') || 'Host';
    localStorage.setItem('realmforged_mp_name', name);
    const code = this.multiplayer.createRoomCode();
    this.status.setText('Creating persistent world...');
    await this.multiplayer.join(code, name);
  }

  async _join() {
    const code = window.prompt('Enter the hosted world code:');
    if (!code) return;
    const name = window.prompt('Player name?', localStorage.getItem('realmforged_mp_name') || 'Adventurer') || 'Adventurer';
    localStorage.setItem('realmforged_mp_name', name);
    this.status.setText('Loading persistent world...');
    await this.multiplayer.join(code, name);
  }

  async _copy() {
    if (!this.multiplayer.roomCode) { this.status.setText('Join or create a world first.'); return; }
    const url = new URL(window.location.href);
    url.searchParams.set('world', this.multiplayer.roomCode);
    try {
      await navigator.clipboard.writeText(url.toString());
      this.status.setText(`Copied invite link for ${this.multiplayer.roomCode}`);
    } catch { window.prompt('Copy this invite link:', url.toString()); }
  }

  async _tryInviteUrl() {
    if (!this.multiplayer.isConfigured() || this.multiplayer.connected || this.multiplayer.connecting) return;
    const code = new URLSearchParams(window.location.search).get('world');
    if (!code) return;
    this.visible = true;
    this.container.setVisible(true);
    const name = window.prompt(`Join hosted world ${code.toUpperCase()}? Player name:`, localStorage.getItem('realmforged_mp_name') || 'Adventurer');
    if (!name) return;
    localStorage.setItem('realmforged_mp_name', name);
    await this.multiplayer.join(code, name);
  }

  async _resume() {
    const code = localStorage.getItem('realmforged_last_world');
    if (!code) { this.status.setText('No recently joined world is saved in this browser.'); return; }
    const name = window.prompt(`Resume hosted world ${code}? Player name:`, localStorage.getItem('realmforged_mp_name') || 'Adventurer');
    if (!name) return;
    localStorage.setItem('realmforged_mp_name', name);
    await this.multiplayer.join(code, name);
  }

  async _chat() {
    if (!this.multiplayer.connected) { this.status.setText('Join a hosted world first.'); return; }
    const text = window.prompt('Message:');
    if (text) await this.multiplayer.sendChat(text);
  }

  _onStatus({text, roomCode, isHost, hostName}) {
    this.status.setText(text || '');
    if (roomCode) this.room.setText(`World: ${roomCode}  • persistent`);
    if (hostName || isHost) this.host.setText(`Simulation host: ${isHost ? 'YOU' : (hostName || 'electing...')}`);
  }

  _onConnected({roomCode, isHost}) {
    this.room.setText(`World: ${roomCode}  • persistent`);
    this.status.setText('Connected. Enemies, bosses, chests, resources and builds are shared.');
    this.host.setText(`Simulation host: ${isHost ? 'YOU' : (this.multiplayer.hostName || 'electing...')}`);
  }

  _onAuthority({isHost, hostName}) { this.host.setText(`Simulation host: ${isHost ? 'YOU' : (hostName || 'electing...')}`); }

  _onRoster({count, players, hostName}) {
    this.roster.setText(`Players: ${count}\n${(players || []).join(', ')}`);
    if (!this.multiplayer.isWorldHost && hostName) this.host.setText(`Simulation host: ${hostName}`);
  }

  _onChat({lines}) { this.chat.setText((lines || []).slice(-5).join('\n')); }

  _onDisconnected() {
    this.room.setText('World: —');
    this.host.setText('Simulation host: —');
    this.roster.setText('Players: 1');
    this.chat.setText('');
  }

  destroy() {
    EventBus.off('multiplayer:status', this._onStatus, this);
    EventBus.off('multiplayer:connected', this._onConnected, this);
    EventBus.off('multiplayer:roster', this._onRoster, this);
    EventBus.off('multiplayer:authority', this._onAuthority, this);
    EventBus.off('multiplayer:chat', this._onChat, this);
    EventBus.off('multiplayer:disconnected', this._onDisconnected, this);
  }
}
