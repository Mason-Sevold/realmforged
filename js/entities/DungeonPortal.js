import { DEPTHS } from '../core/GameConfig.js';

export default class DungeonPortal extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, texture, label, destination, color = '#ffdd66') {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setImmovable(true);
    this.setPushable(false);
    this.body.moves = false;
    this.setDepth(DEPTHS.RESOURCE);
    this.destination = destination;
    this.portalLabel = scene.add.text(x, y - 34, label, {
      fontSize: '12px', color, fontFamily: 'monospace', backgroundColor: '#111118aa', padding: { x: 4, y: 2 },
    }).setOrigin(.5).setDepth(DEPTHS.UI);
  }
  preDestroy(){ if(this.portalLabel) this.portalLabel.destroy(); super.preDestroy(); }
}
