import EventBus from '../core/EventBus.js';

export default class QuestUI {
  constructor(scene, questSystem) {
    this.scene = scene;
    this.questSystem = questSystem;
    this.rewardContainer = null;

    this.panel = scene.add.container(14, 14).setScrollFactor(0).setDepth(1800);
    this.bg = scene.add.rectangle(0, 0, 250, 82, 0x191919, 0.92).setOrigin(0).setStrokeStyle(2, 0x7b7b7b, 1);
    this.title = scene.add.text(10, 8, 'QUEST', {
      fontSize:'10px', color:'#ffd76d', fontFamily:'monospace', stroke:'#000000', strokeThickness:3,
    });
    this.name = scene.add.text(10, 25, '', {
      fontSize:'12px', color:'#ffffff', fontFamily:'monospace', stroke:'#000000', strokeThickness:3,
    });
    this.desc = scene.add.text(10, 43, '', {
      fontSize:'9px', color:'#d7d7d7', fontFamily:'monospace', stroke:'#000000', strokeThickness:3,
    });
    this.barBg = scene.add.rectangle(10, 66, 220, 7, 0x3a3a3a, 1).setOrigin(0);
    this.bar = scene.add.rectangle(10, 66, 0, 7, 0x55c86b, 1).setOrigin(0);
    this.progress = scene.add.text(234, 60, '', {
      fontSize:'9px', color:'#ffffff', fontFamily:'monospace', stroke:'#000000', strokeThickness:2,
    }).setOrigin(1,0);
    this.panel.add([this.bg,this.title,this.name,this.desc,this.barBg,this.bar,this.progress]);

    EventBus.on('quest:progress', this._render, this);
    EventBus.on('quest:completed', this._render, this);
    EventBus.on('quest:reward-options', this._showRewards, this);
    EventBus.on('quest:reward-chosen', this._onRewardChosen, this);

    this._render(questSystem.getState());
    if (questSystem.rewardPending && questSystem.rewardOptions.length) {
      this._showRewards({ quest:questSystem.currentQuest, options:questSystem.rewardOptions });
    }
  }

  _render(state) {
    if (!state?.quest) return;
    this.name.setText(state.quest.name);
    this.desc.setText(state.quest.description);
    const pct = Phaser.Math.Clamp(state.progress / state.quest.target, 0, 1);
    this.bar.width = 220 * pct;
    this.progress.setText(`${state.progress}/${state.quest.target}`);
  }

  _showRewards({ quest, options }) {
    if (this.rewardContainer) this.rewardContainer.destroy();
    const w = 650, h = 270;
    const container = this.scene.add.container(this.scene.scale.width/2 - w/2, this.scene.scale.height/2 - h/2)
      .setScrollFactor(0).setDepth(6000);
    this.rewardContainer = container;

    const bg = this.scene.add.rectangle(0,0,w,h,0x171717,0.98).setOrigin(0).setStrokeStyle(3,0xcba956,1);
    const header = this.scene.add.text(w/2,18,'QUEST COMPLETE',{
      fontSize:'20px',color:'#ffe28a',fontFamily:'monospace',fontStyle:'bold',stroke:'#000000',strokeThickness:5,
    }).setOrigin(.5,0);
    const sub = this.scene.add.text(w/2,48,`${quest.name} — choose one permanent stat boost`,{
      fontSize:'11px',color:'#ffffff',fontFamily:'monospace',stroke:'#000000',strokeThickness:3,
    }).setOrigin(.5,0);
    container.add([bg,header,sub]);

    options.forEach((option, index) => {
      const x = 18 + index * 210;
      const panel = this.scene.add.rectangle(x,82,194,150,0x303030,1).setOrigin(0).setStrokeStyle(2,0x8b8b8b,1)
        .setInteractive({useHandCursor:true});
      const short = this.scene.add.text(x+97,96,option.short,{
        fontSize:'26px',color:'#8edbff',fontFamily:'monospace',fontStyle:'bold',stroke:'#000000',strokeThickness:5,
      }).setOrigin(.5,0);
      const name = this.scene.add.text(x+97,130,option.name,{
        fontSize:'12px',color:'#ffe28a',fontFamily:'monospace',stroke:'#000000',strokeThickness:3,
      }).setOrigin(.5,0);
      const gain = this.scene.add.text(x+97,151,`+${option.amount} ${option.short}`,{
        fontSize:'11px',color:'#7df094',fontFamily:'monospace',stroke:'#000000',strokeThickness:3,
      }).setOrigin(.5,0);
      const benefit = this.scene.add.text(x+12,177,option.benefit,{
        fontSize:'9px',color:'#dddddd',fontFamily:'monospace',wordWrap:{width:170},stroke:'#000000',strokeThickness:2,
      });
      panel.on('pointerover',()=>panel.setFillStyle(0x47422d,1));
      panel.on('pointerout',()=>panel.setFillStyle(0x303030,1));
      panel.on('pointerdown',()=>this.questSystem.chooseReward(option.key));
      container.add([panel,short,name,gain,benefit]);
    });
  }

  _onRewardChosen() {
    if (this.rewardContainer) {
      this.rewardContainer.destroy();
      this.rewardContainer = null;
    }
  }

  destroy() {
    EventBus.off('quest:progress', this._render, this);
    EventBus.off('quest:completed', this._render, this);
    EventBus.off('quest:reward-options', this._showRewards, this);
    EventBus.off('quest:reward-chosen', this._onRewardChosen, this);
  }
}
