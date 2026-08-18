// Projectile.js
//
// TODO (v0.3+): Not used yet. v0.1 only has the Slime, which is melee/
// contact-damage only, so there's nothing to fire. This stub exists now
// so the folder structure matches the architecture and so ranged enemies
// (Skeleton Archer) and bullet-hell bosses in later versions have a
// ready-made base class to extend — straight-line shots, spreads, radial
// bursts, homing, etc. will all be simple subclasses/configs of this.

import { DEPTHS } from '../core/GameConfig.js';

export default class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, texture, angle, speed, damage) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTHS.PROJECTILE);
    this.damage = damage;
    this.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    this.setRotation(angle);
  }
}
