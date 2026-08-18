import EventBus from '../core/EventBus.js';

export default class LootBanner {
  constructor(scene) {
    this.scene = scene;
    this.active = [];
    EventBus.on('loot:received', this._onLoot, this);
  }

  _onLoot(payload) {
    if (!payload?.item) return;
    if (payload.badge) this._showLegendary(payload);
    else this._showSmall(payload);
  }

  _showSmall(payload) {
    const text = this.scene.add.text(this.scene.scale.width / 2, 34, `${payload.label}: ${payload.item.name}`, {
      fontSize:'11px', color:'#f3f3f3', fontFamily:'monospace', backgroundColor:'#151515dd',
      padding:{x:8,y:5}, stroke:'#000000', strokeThickness:3,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(4000);
    this.scene.tweens.add({ targets:text, y:48, alpha:0, delay:900, duration:450, onComplete:()=>text.destroy() });
  }

  _showLegendary(payload) {
    const container = this.scene.add.container(this.scene.scale.width / 2, 92).setScrollFactor(0).setDepth(5000).setAlpha(0);
    const color = payload.color || 0xffd65a;

    const bg = this.scene.add.rectangle(0, 0, 500, 92, 0x151515, 0.94).setStrokeStyle(3, color, 1);
    const inner = this.scene.add.rectangle(0, 0, 480, 72, 0x252525, 0.95).setStrokeStyle(1, 0xffffff, 0.22);
    const title = this.scene.add.text(0, -18, 'LEGENDARY', {
      fontSize:'28px', color:'#fff1a6', fontFamily:'Georgia, serif', fontStyle:'bold',
      stroke:'#7a4f00', strokeThickness:5,
    }).setOrigin(0.5);
    const item = this.scene.add.text(0, 22, `${payload.badge}  ${payload.item.name}  ${payload.badge}`, {
      fontSize:'15px', color:'#ffffff', fontFamily:'monospace', stroke:'#000000', strokeThickness:4,
    }).setOrigin(0.5);

    const wings = this.scene.add.graphics();
    wings.lineStyle(5, color, 1);
    wings.beginPath();
    wings.moveTo(-150, -15); wings.lineTo(-202, -34); wings.lineTo(-238, -24); wings.lineTo(-205, -10); wings.lineTo(-244, 2); wings.lineTo(-202, 10); wings.lineTo(-160, 4); wings.strokePath();
    wings.beginPath();
    wings.moveTo(150, -15); wings.lineTo(202, -34); wings.lineTo(238, -24); wings.lineTo(205, -10); wings.lineTo(244, 2); wings.lineTo(202, 10); wings.lineTo(160, 4); wings.strokePath();

    container.add([bg, inner, wings, title, item]);
    this.scene.tweens.add({ targets:container, alpha:1, y:110, duration:260, ease:'Back.out' });
    this.scene.tweens.add({
      targets:container,
      alpha:0,
      y:96,
      delay:2400,
      duration:520,
      onComplete:()=>container.destroy(),
    });
  }

  destroy() {
    EventBus.off('loot:received', this._onLoot, this);
  }
}
