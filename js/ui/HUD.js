import EventBus from '../core/EventBus.js';
import { getItemDef } from '../data/items.js';

export default class HUD {
  constructor(scene) {
    this.scene = scene;
    this.bottomBarH = 72;
    this.hotbarSlots = [];
    this.hotbarItems = [];

    this.bottomBg = scene.add.rectangle(0, scene.scale.height - this.bottomBarH, scene.scale.width, this.bottomBarH, 0x1a1a1a, 0.96)
      .setOrigin(0).setScrollFactor(0).setDepth(980).setStrokeStyle(2, 0x4f4f4f, 0.9);

    this.healthBarBg = scene.add.rectangle(16, 0, 190, 11, 0x2e0a12).setOrigin(0).setScrollFactor(0).setDepth(1000).setStrokeStyle(1,0x000000,.9);
    this.healthBarFill = scene.add.rectangle(16, 0, 190, 11, 0xd93b52).setOrigin(0).setScrollFactor(0).setDepth(1001);
    this.healthLabel = scene.add.text(22, 0, 'HP 100/100', {fontSize:'9px',color:'#fff',fontFamily:'monospace',stroke:'#000',strokeThickness:3}).setScrollFactor(0).setDepth(1002);

    this.manaBarBg = scene.add.rectangle(16, 0, 190, 10, 0x0b1730).setOrigin(0).setScrollFactor(0).setDepth(1000).setStrokeStyle(1,0x000000,.9);
    this.manaBarFill = scene.add.rectangle(16, 0, 190, 10, 0x3f8ee8).setOrigin(0).setScrollFactor(0).setDepth(1001);
    this.manaLabel = scene.add.text(22, 0, 'MP 100/100', {fontSize:'8px',color:'#fff',fontFamily:'monospace',stroke:'#000',strokeThickness:3}).setScrollFactor(0).setDepth(1002);

    this.xpBarBg = scene.add.rectangle(16, 0, 190, 9, 0x16311a).setOrigin(0).setScrollFactor(0).setDepth(1000).setStrokeStyle(1,0x000000,.9);
    this.xpBarFill = scene.add.rectangle(16, 0, 0, 9, 0x55bd6c).setOrigin(0).setScrollFactor(0).setDepth(1001);
    this.levelLabel = scene.add.text(22, 0, 'Lvl 1', {fontSize:'8px',color:'#fff',fontFamily:'monospace',stroke:'#000',strokeThickness:3}).setScrollFactor(0).setDepth(1002);

    this.statsLabel = scene.add.text(215, 0, 'ATK 0  DEX 0  WIS 0  DEF 0  VIT 0  SPD 0', {
      fontSize:'9px',color:'#f4e6a8',fontFamily:'monospace',stroke:'#000',strokeThickness:3,
    }).setScrollFactor(0).setDepth(1002);
    this.hintText = scene.add.text(215, 0, 'WASD Move | Click Attack/Gather | F Fish | I Bag | C Craft | B Build', {
      fontSize:'9px',color:'#cfcfcf',fontFamily:'monospace',stroke:'#000',strokeThickness:3,
    }).setScrollFactor(0).setDepth(1002);

    this.clockText = scene.add.text(scene.scale.width / 2, 16, 'DAY 1  10:00', {
      fontSize:'13px', color:'#fff1a6', fontFamily:'monospace', fontStyle:'bold', backgroundColor:'#151515cc',
      padding:{x:10,y:5}, stroke:'#000', strokeThickness:3,
    }).setOrigin(.5,0).setScrollFactor(0).setDepth(1200);
    this.buildText = scene.add.text(scene.scale.width / 2, 48, 'B: Build Mode', {
      fontSize:'10px', color:'#d7d7d7', fontFamily:'monospace', backgroundColor:'#151515aa', padding:{x:8,y:4}, stroke:'#000', strokeThickness:3,
    }).setOrigin(.5,0).setScrollFactor(0).setDepth(1200);

    this.bossBg = scene.add.rectangle(scene.scale.width/2 - 180, 80, 360, 18, 0x220d0d, .92).setOrigin(0).setScrollFactor(0).setDepth(1200).setVisible(false);
    this.bossFill = scene.add.rectangle(scene.scale.width/2 - 180, 80, 360, 18, 0xc84f3e, 1).setOrigin(0).setScrollFactor(0).setDepth(1201).setVisible(false);
    this.bossLabel = scene.add.text(scene.scale.width/2, 82, '', {fontSize:'10px',color:'#fff1c8',fontFamily:'monospace',fontStyle:'bold',stroke:'#000',strokeThickness:3}).setOrigin(.5,0).setScrollFactor(0).setDepth(1202).setVisible(false);

    this._buildHotbar();
    scene.scale.on('resize', () => this._reposition());

    EventBus.on('player:health-changed', this._onHealthChanged, this);
    EventBus.on('player:mana-changed', this._onManaChanged, this);
    EventBus.on('player:xp-changed', this._onXPChanged, this);
    EventBus.on('inventory:changed', this._onInventoryChanged, this);
    EventBus.on('player:stats-changed', this._onStatsChanged, this);
    EventBus.on('daynight:tick', this._onDayNightTick, this);
    EventBus.on('build:status', this._onBuildStatus, this);
    EventBus.on('boss:health', this._onBossHealth, this);
  }

  _buildHotbar() {
    for (let i=0;i<8;i++) {
      const bg=this.scene.add.rectangle(0,0,36,36,0x2e2218,1).setScrollFactor(0).setDepth(1000).setStrokeStyle(2,0xc17942,1);
      const icon=this.scene.add.sprite(0,0,'pq_resource').setDisplaySize(22,22).setScrollFactor(0).setDepth(1001).setVisible(false);
      const badge=this.scene.add.text(0,0,'',{fontSize:'10px',color:'#ffe278',fontFamily:'monospace',fontStyle:'bold',stroke:'#000',strokeThickness:3}).setScrollFactor(0).setDepth(1002);
      const qty=this.scene.add.text(0,0,'',{fontSize:'9px',color:'#fff',fontFamily:'monospace',stroke:'#000',strokeThickness:2}).setOrigin(1,1).setScrollFactor(0).setDepth(1002);
      this.hotbarSlots.push({bg,icon,badge,qty});
    }
    this._reposition();
  }

  _reposition() {
    const h=this.scene.scale.height;
    this.bottomBg.setSize(this.scene.scale.width,this.bottomBarH).setPosition(0,h-this.bottomBarH);
    this.healthBarBg.setPosition(16,h-61); this.healthBarFill.setPosition(16,h-61); this.healthLabel.setPosition(22,h-63);
    this.manaBarBg.setPosition(16,h-44); this.manaBarFill.setPosition(16,h-44); this.manaLabel.setPosition(22,h-46);
    this.xpBarBg.setPosition(16,h-28); this.xpBarFill.setPosition(16,h-28); this.levelLabel.setPosition(22,h-30);
    this.statsLabel.setPosition(215,h-54);
    this.hintText.setPosition(215,h-29);
    this.clockText.setPosition(this.scene.scale.width/2, 16);
    this.buildText.setPosition(this.scene.scale.width/2, 48);
    this.bossBg.setPosition(this.scene.scale.width/2 - 180, 80);
    this.bossFill.setPosition(this.scene.scale.width/2 - 180, 80);
    this.bossLabel.setPosition(this.scene.scale.width/2, 82);

    const startX=this.scene.scale.width-330;
    const y=h-35;
    this.hotbarSlots.forEach((slot,i)=>{
      const x=startX+i*39;
      slot.bg.setPosition(x,y); slot.icon.setPosition(x,y); slot.badge.setPosition(x-16,y-17); slot.qty.setPosition(x+14,y+14);
    });
  }

  _hotbarList(payload) {
    const equipped=[payload.equippedWeapon,payload.equippedTool,payload.equippedUtility,payload.equippedArmor?.head,payload.equippedArmor?.chest,payload.equippedArmor?.boots];
    const topResources=Object.entries(payload.items).sort((a,b)=>b[1]-a[1]).map(([id])=>id).filter((id)=>!equipped.includes(id)).slice(0,2);
    return [...equipped,...topResources];
  }

  _textureForItem(def) {
    if(!def)return'pq_resource';
    const rarity=def.lootRarity||def.rarity;
    const resourceTextures={wood:'tree',stone:'rock',copper_ore:'ore_copper',iron_ore:'ore_iron',silver_ore:'ore_silver',crystal_shard:'ore_crystal',obsidian:'ore_obsidian',emberstone:'ore_emberstone',tin_ore:'ore_tin',verdantite:'ore_verdantite',gold_ore:'ore_gold',cobalt_ore:'ore_cobalt',moonstone:'ore_moonstone',starsteel:'ore_starsteel'};
    if(def.type==='resource'&&resourceTextures[def.id])return resourceTextures[def.id];
    if(def.type==='weapon'&&['legendary','mythic','relic'].includes(rarity))return'pq_starweapon';
    if(def.type==='weapon'){
      const cls=def.weaponClass||(/axe|hammer/i.test(def.id)?'axe':/wand|staff/i.test(def.id)?'wand':/dagger|knife|fang|dirk/i.test(def.id)?'dagger':'sword');
      return cls==='axe'?'pq_axe':cls==='wand'?'pq_wand':cls==='dagger'?'pq_dagger':'pq_sword';
    }
    if(def.type==='tool')return def.toolType==='fishingrod'?'pq_tool':'pq_pickaxe';
    if(def.type==='utility')return'pq_pack';
    if(def.type==='armor')return def.armorSlot==='head'?'pq_helm':def.armorSlot==='boots'?'pq_boots':'pq_chest';
    return'pq_resource';
  }

  _onHealthChanged({current,max}) {
    this.healthBarFill.width=190*Math.max(0,current/max);
    this.healthLabel.setText(`HP ${Math.max(0,Math.round(current))}/${Math.round(max)}`);
  }
  _onManaChanged({current,max}) {
    this.manaBarFill.width=190*Math.max(0,current/max);
    this.manaLabel.setText(`MP ${Math.max(0,Math.round(current))}/${Math.round(max)}`);
  }
  _onXPChanged({xp,xpToNext,level}) {
    this.levelLabel.setText(`Lvl ${level}  XP ${xp}/${xpToNext}`);
    this.xpBarFill.width=190*(xp/xpToNext);
  }
  _onStatsChanged(stats) {
    this.statsLabel.setText(`ATK ${Math.round(stats.attack)}  DEX ${Math.round(stats.dexterity)}  WIS ${Math.round(stats.wisdom)}  DEF ${Math.round(stats.defense)}  VIT ${Math.round(stats.vitality)}  SPD ${Math.round(stats.speed)}`);
  }
  _onInventoryChanged(payload) {
    const list=this._hotbarList(payload);
    this.hotbarSlots.forEach((slot,i)=>{
      const itemId=list[i];
      const def=itemId?getItemDef(itemId):null;
      slot.icon.setVisible(!!itemId);
      if(itemId){
        slot.icon.setTexture(this._textureForItem(def));
        slot.icon.clearTint();
      }
      slot.badge.setText(def?.badge||'');
      slot.badge.setColor(def?.lootRarity==='relic'?'#ff7a70':def?.lootRarity==='mythic'?'#8eeeff':'#ffe278');
      slot.qty.setText(itemId&&payload.items[itemId]>1?String(payload.items[itemId]):'');
      slot.bg.setStrokeStyle(2,i<6&&itemId?0xffd57a:0xc17942,1);
    });
  }

  _onDayNightTick({phase,day,night,variant,remainingMs}) {
    const total = Math.max(0, Math.ceil(remainingMs / 1000));
    const min = Math.floor(total / 60);
    const sec = String(total % 60).padStart(2, '0');
    const label = phase === 'night' ? `${variant === 'blood' ? 'BLOOD MOON' : 'NIGHT'} ${night}  ${min}:${sec}` : `DAY ${day}  ${min}:${sec}`;
    this.clockText.setText(label);
    this.clockText.setColor(phase === 'night' ? (variant === 'blood' ? '#ff8b8b' : '#c9c1ff') : '#fff1a6');
  }

  _onBuildStatus({active,text}) {
    this.buildText.setText(text || 'B: Build Mode');
    this.buildText.setColor(active ? '#9ff5a7' : '#d7d7d7');
  }

  _onBossHealth({active,name,current,max}) {
    this.bossBg.setVisible(!!active);
    this.bossFill.setVisible(!!active);
    this.bossLabel.setVisible(!!active);
    if (!active) return;
    const pct = Math.max(0, current / Math.max(1, max));
    this.bossFill.width = 360 * pct;
    this.bossLabel.setText(`${name}  ${Math.ceil(current)} / ${Math.ceil(max)}`);
  }

  destroy() {
    EventBus.off('player:health-changed',this._onHealthChanged,this);
    EventBus.off('player:mana-changed',this._onManaChanged,this);
    EventBus.off('player:xp-changed',this._onXPChanged,this);
    EventBus.off('inventory:changed',this._onInventoryChanged,this);
    EventBus.off('player:stats-changed',this._onStatsChanged,this);
    EventBus.off('daynight:tick',this._onDayNightTick,this);
    EventBus.off('build:status',this._onBuildStatus,this);
    EventBus.off('boss:health',this._onBossHealth,this);
  }
}
