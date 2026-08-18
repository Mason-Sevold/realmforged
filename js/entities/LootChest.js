import { DEPTHS } from '../core/GameConfig.js';

export default class LootChest extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, lootSystem, sourceType = 'slime') {
    super(scene, x, y, 'loot_chest');
    this.scene = scene;
    this.lootSystem = lootSystem;
    this.sourceType = sourceType;
    this.opened = false;
    this.readyAt = scene.time.now + 500;
    this.netId = null;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTHS.RESOURCE + 2);
    this.setImmovable(true);
    this.setPushable(false);
    this.body.moves = false;
    this.body.setSize(26, 20);
    this.setScale(0.85);

    const tint = sourceType.includes('ember') ? 0xff9c5b : sourceType.includes('crystal') || sourceType.includes('wisp') ? 0x8eeeff : sourceType.includes('crypt') ? 0xa5d98c : 0xffffff;
    this.setTint(tint);
    this.glow = scene.add.ellipse(x, y + 8, 34, 14, tint, 0.18).setDepth(DEPTHS.RESOURCE + 1);
    scene.tweens.add({ targets:this, y:y-3, duration:550, yoyo:true, repeat:-1, ease:'Sine.inOut' });
  }

  open() {
    if (this.opened || !this.active || this.scene.time.now < this.readyAt) return;
    const mp = this.scene.multiplayerSystem;
    if (mp?.connected && !mp.isWorldHost && this.netId) {
      this.readyAt = this.scene.time.now + 900;
      this.lootSystem.openChest(this);
      return;
    }
    this.opened = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.setTintFill(0xffffff);
    this.scene.tweens.add({
      targets:this, scaleX:1.25, scaleY:.55, alpha:0, duration:180,
      onComplete:()=>{
        this.lootSystem.openChest(this);
        if (this.glow) this.glow.destroy();
        this.destroy();
      },
    });
  }

  preDestroy() {
    if (this.glow) this.glow.destroy();
    super.preDestroy();
  }
}
