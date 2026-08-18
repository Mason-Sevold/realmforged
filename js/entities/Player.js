import { PLAYER, DEPTHS } from '../core/GameConfig.js';
import EventBus from '../core/EventBus.js';
import { getItemDef } from '../data/items.js';

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, inventory) {
    super(scene, x, y, 'player');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.inventory = inventory;
    this.setDepth(DEPTHS.PLAYER);
    this.setCollideWorldBounds(true);
    this.body.setSize(18, 18);
    this.body.setOffset(11, 10);

    this.aimAngle = 0;
    this.invulnerableUntil = 0;
    this.moveSpeedMultiplier = 1;
    this.prevPosition = new Phaser.Math.Vector2(x, y);
    this.walkAnimTime = 0;
    this.walkFrame = 0;
    this.walkBob = 0;
    this.attackPose = null;

    this.shadow = scene.add.ellipse(x, y + 10, 18, 8, 0x000000, 0.22).setDepth(DEPTHS.PLAYER - 2);
    this.aimIndicator = scene.add.rectangle(x, y, 16, 2, 0xfff2b2).setDepth(DEPTHS.PLAYER + 2);

    this.gearSprites = {
      back: scene.add.sprite(x, y, 'equip_pack').setDepth(DEPTHS.PLAYER - 1),
      chest: scene.add.sprite(x, y, 'equip_chest_light').setDepth(DEPTHS.PLAYER + 1),
      boots: scene.add.sprite(x, y, 'equip_boots').setDepth(DEPTHS.PLAYER + 1),
      head: scene.add.sprite(x, y, 'equip_helm').setDepth(DEPTHS.PLAYER + 2),
      weapon: scene.add.sprite(x, y, 'equip_blade').setDepth(DEPTHS.PLAYER + 3),
      tool: scene.add.sprite(x, y, 'equip_pickaxe').setDepth(DEPTHS.PLAYER),
    };

    Object.values(this.gearSprites).forEach((sprite) => {
      sprite.setVisible(false);
      sprite.setOrigin(0.3, 0.8);
    });
    this.gearSprites.head.setOrigin(0.5, 1);
    this.gearSprites.chest.setOrigin(0.5, 0.5);
    this.gearSprites.boots.setOrigin(0.5, 0.5);
    this.gearSprites.back.setOrigin(0.5, 0.5);

    EventBus.on('inventory:changed', this.refreshEquipmentVisuals, this);
    this.refreshEquipmentVisuals();
  }

  update(cursors, wasd, pointer, camera, delta = 16.67) {
    this.prevPosition.set(this.x, this.y);

    const speed = PLAYER.SPEED + (this.scene.stats ? this.scene.stats.get('moveSpeed') - PLAYER.SPEED : 0);
    let vx = 0;
    let vy = 0;

    if (wasd.left.isDown || cursors.left.isDown) vx -= 1;
    if (wasd.right.isDown || cursors.right.isDown) vx += 1;
    if (wasd.up.isDown || cursors.up.isDown) vy -= 1;
    if (wasd.down.isDown || cursors.down.isDown) vy += 1;

    const len = Math.hypot(vx, vy) || 1;
    this.setVelocity((vx / len) * speed, (vy / len) * speed);

    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      this.walkAnimTime += delta;
      this.walkFrame = Math.floor(this.walkAnimTime / 135) % 2;
      this.setTexture(this.walkFrame === 0 ? 'player_walk1' : 'player_walk2');
      this.walkBob = this.walkFrame === 0 ? -1 : 1;
      this.shadow.setScale(this.walkFrame === 0 ? 0.94 : 1.03, 1);
    } else {
      this.walkAnimTime = 0;
      this.walkFrame = 0;
      this.walkBob = 0;
      this.setTexture('player');
      this.shadow.setScale(1, 1);
    }

    const worldPoint = pointer.positionToCamera(camera);
    this.aimAngle = Phaser.Math.Angle.Between(this.x, this.y, worldPoint.x, worldPoint.y);

    this.aimIndicator.setPosition(
      this.x + Math.cos(this.aimAngle) * 20,
      this.y + Math.sin(this.aimAngle) * 20
    );
    this.aimIndicator.setRotation(this.aimAngle);

    if (Math.abs(Phaser.Math.Angle.Wrap(this.aimAngle)) > Math.PI / 2) {
      this.setFlipX(true);
    } else {
      this.setFlipX(false);
    }

    this._positionEquipment();
  }

  refreshEquipmentVisuals() {
    const weaponDef = this.inventory.getEquippedWeaponDef();
    const toolDef = this.inventory.getEquippedToolDef();
    const utilityDef = this.inventory.getEquippedUtilityDef();
    const armorDefs = this.inventory.getEquippedArmorDefs();

    this._applyDefToSprite(this.gearSprites.weapon, weaponDef, 'equip_blade');
    this._applyDefToSprite(this.gearSprites.tool, toolDef, 'equip_pickaxe');
    this._applyDefToSprite(this.gearSprites.back, utilityDef, 'equip_pack');
    this._applyDefToSprite(this.gearSprites.head, armorDefs.head, 'equip_helm');
    this._applyDefToSprite(this.gearSprites.chest, armorDefs.chest, 'equip_chest_light');
    this._applyDefToSprite(this.gearSprites.boots, armorDefs.boots, 'equip_boots');
  }

  _applyDefToSprite(sprite, def, fallbackTexture) {
    if (!def) {
      sprite.setVisible(false);
      return;
    }
    sprite.setVisible(true);
    sprite.setTexture(this._textureForClass(def.displayClass || def.weaponClass) || fallbackTexture);
    if (def.visualTint) sprite.setTint(def.visualTint); else sprite.clearTint();
  }

  _textureForClass(displayClass) {
    const map = {
      blade: 'equip_blade',
      greatblade: 'equip_greatblade',
      spear: 'equip_spear',
      hammer: 'equip_hammer',
      pickaxe: 'equip_pickaxe',
      fishing_rod: 'equip_fishing_rod',
      hood: 'equip_hood',
      helm: 'equip_helm',
      crown: 'equip_crown',
      chest_light: 'equip_chest_light',
      chest_heavy: 'equip_chest_heavy',
      boots: 'equip_boots',
      pack: 'equip_pack',
      sword: 'equip_blade',
      axe: 'inv_axe',
      wand: 'inv_wand',
      dagger: 'inv_dagger',
    };
    return map[displayClass] || null;
  }

  _positionEquipment() {
    const bob = this.walkBob;
    this.shadow.setPosition(this.x, this.y + 10);

    const facingLeft = this.flipX;
    const dir = facingLeft ? -1 : 1;

    // armor / pack
    this.gearSprites.back.setPosition(this.x - dir * 4, this.y + 1 + bob).setFlipX(facingLeft);
    this.gearSprites.chest.setPosition(this.x, this.y + 2 + bob).setFlipX(facingLeft);
    this.gearSprites.boots.setPosition(this.x, this.y + 9 + Math.max(0, bob)).setFlipX(facingLeft);
    this.gearSprites.head.setPosition(this.x, this.y - 5 + bob).setFlipX(facingLeft);

    // Hand-held equipment follows the same aim direction as the cursor.
    // This fixes the old behavior where pickaxes stayed pinned to the player's back.
    const aimX = Math.cos(this.aimAngle);
    const aimY = Math.sin(this.aimAngle);
    const sideX = -aimY;
    const sideY = aimX;

    const weaponVisible = this.gearSprites.weapon.visible;
    const toolVisible = this.gearSprites.tool.visible;
    const weaponOffset = toolVisible ? 3 : 0;
    const toolOffset = weaponVisible ? -4 : 0;

    const attackTransform = this._getAttackTransform();
    if (weaponVisible) {
      if (attackTransform) {
        const a = attackTransform.angle;
        const ax = Math.cos(a);
        const ay = Math.sin(a);
        this.gearSprites.weapon.setPosition(
          this.x + ax * attackTransform.radius + (-ay) * attackTransform.sideOffset,
          this.y + ay * attackTransform.radius + (ax) * attackTransform.sideOffset + bob
        );
        this.gearSprites.weapon.setRotation(a + Math.PI / 2);
      } else {
        this.gearSprites.weapon.setPosition(
          this.x + aimX * 8 + sideX * weaponOffset,
          this.y + aimY * 5 + sideY * weaponOffset + 2 + bob
        );
        this.gearSprites.weapon.setRotation(this.aimAngle + Math.PI / 2);
      }
      this.gearSprites.weapon.setFlipX(false).setFlipY(false);
    }

    this.gearSprites.tool.setPosition(
      this.x + aimX * 7 + sideX * toolOffset,
      this.y + aimY * 5 + sideY * toolOffset + 3 + bob
    );
    this.gearSprites.tool.setRotation(this.aimAngle + Math.PI / 2);
    this.gearSprites.tool.setFlipX(false).setFlipY(false);

    // The old white aim stick is only needed when the player has no held gear.
    this.aimIndicator.setVisible(!weaponVisible && !toolVisible);
  }


  playAttackVisual(def, aimAngle = this.aimAngle) {
    const kind = def?.displayClass || def?.weaponClass || 'blade';
    const durations = { blade: 140, sword: 140, greatblade: 210, spear: 150, hammer: 220, axe: 130, dagger: 100, wand: 90 };
    this.attackPose = {
      kind,
      aimAngle,
      start: this.scene.time.now,
      duration: durations[kind] || durations[def?.weaponClass] || 140,
    };
  }

  _getAttackTransform() {
    if (!this.attackPose) return null;
    const elapsed = this.scene.time.now - this.attackPose.start;
    if (elapsed > this.attackPose.duration) { this.attackPose = null; return null; }
    const t = Phaser.Math.Clamp(elapsed / this.attackPose.duration, 0, 1);
    const ease = Phaser.Math.Easing.Cubic.Out(t);
    const pulse = Math.sin(Math.PI * t);
    const kind = this.attackPose.kind;
    let angle = this.attackPose.aimAngle;
    let radius = 10;
    let sideOffset = 0;

    if (kind === 'greatblade' || kind === 'hammer') {
      angle += Phaser.Math.Linear(-1.18, 0.64, ease);
      radius = 10 + pulse * 18;
      sideOffset = -5;
    } else if (kind === 'spear') {
      angle += Phaser.Math.Linear(-0.12, 0.12, ease);
      radius = 14 + pulse * 22;
    } else if (kind === 'dagger') {
      angle += Phaser.Math.Linear(-0.52, 0.28, ease);
      radius = 9 + pulse * 10;
      sideOffset = 3;
    } else if (kind === 'wand') {
      radius = 11 + pulse * 4;
      sideOffset = -2;
    } else if (kind === 'axe') {
      angle += Phaser.Math.Linear(-0.65, 0.25, ease);
      radius = 11 + pulse * 11;
    } else {
      angle += Phaser.Math.Linear(-0.9, 0.38, ease);
      radius = 11 + pulse * 15;
    }
    return { angle, radius, sideOffset };
  }

  isInvulnerable(time) {
    return time < this.invulnerableUntil;
  }

  markHit(time) {
    this.invulnerableUntil = time + PLAYER.INVULNERABLE_MS;
    this.setTintFill(0xff5555);
    this.scene.time.delayedCall(120, () => this.clearTint());
  }

  preDestroy() {
    EventBus.off('inventory:changed', this.refreshEquipmentVisuals, this);
    if (this.shadow) this.shadow.destroy();
    if (this.aimIndicator) this.aimIndicator.destroy();
    Object.values(this.gearSprites || {}).forEach((sprite) => sprite && sprite.destroy());
    super.preDestroy();
  }
}
