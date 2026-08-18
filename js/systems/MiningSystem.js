// MiningSystem.js
//
// Handles the player striking resource nodes (trees/rocks/future ore
// veins). Kept separate from CombatSystem even though the *input* is the
// same (the player's attack action) because gathering has different
// rules that will grow a lot in v0.2+: tool tiers gating which resources
// can even be damaged, mining speed/power modifiers, "chance to double
// drops" item effects, etc. For v0.1, any tool (or bare hands) can break
// a tree or rock — the tier-gating hook is already wired in so v0.2 only
// needs to fill in `requiresTool` values in resources.js.

import { PLAYER } from '../core/GameConfig.js';

export default class MiningSystem {
  constructor(scene, player, inventory) {
    this.scene = scene;
    this.player = player;
    this.inventory = inventory;
    this.lastGatherTime = 0;
  }

  canGather(time) {
    return time - this.lastGatherTime >= PLAYER.ATTACK_COOLDOWN_MS;
  }

  /**
   * Strikes resource nodes within range + facing arc, same shape as
   * CombatSystem.performAttack but with mining-specific gating.
   */
  performGather(time, aimAngle, nodes) {
    if (!this.canGather(time)) return false;
    this.lastGatherTime = time;

    const toolDef = this.inventory.getEquippedToolDef();
    const miningPower = toolDef ? toolDef.miningPower : 1; // bare hands = power 1

    const px = this.player.x;
    const py = this.player.y;
    const range = PLAYER.ATTACK_RANGE;
    const halfArc = Phaser.Math.DegToRad(PLAYER.ATTACK_ARC_DEGREES / 2);

    let hitSomething = false;

    nodes.forEach((node) => {
      if (!node.active) return;
      const dist = Phaser.Math.Distance.Between(px, py, node.x, node.y);
      if (dist > range) return;

      const angleToNode = Phaser.Math.Angle.Between(px, py, node.x, node.y);
      const diff = Phaser.Math.Angle.Wrap(angleToNode - aimAngle);
      if (Math.abs(diff) > halfArc) return;

      // Ore gates make each mineral feel mechanically distinct instead of
      // being the same rock with a different color.
      if (node.def.requiresNight && this.scene.dayNight?.phase !== 'night') {
        this.scene.cameras.main.shake(70, 0.0015);
        this.scene._showWorldMessage?.(`${node.def.name} only resonates at night.`);
        return;
      }
      if (node.def.requiresTool && miningPower < node.def.requiresTool.minPower) {
        this.scene.cameras.main.shake(80, 0.002);
        this.scene._showWorldMessage?.(`${node.def.name} needs mining power ${node.def.requiresTool.minPower}.`);
        return;
      }

      node.takeDamage(miningPower);
      hitSomething = true;
    });

    return hitSomething;
  }
}
