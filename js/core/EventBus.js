// EventBus.js
//
// A single, shared event emitter that every system, scene, and UI element
// can import. This is how "Player", "Combat", "Gathering", "Inventory",
// "Crafting", and "Enemies" talk to each other WITHOUT needing direct
// references to one another.
//
// Example: when the player chops a tree, MiningSystem doesn't need to know
// the HUD exists — it just does:
//     EventBus.emit('inventory:changed', inventoryState)
// and the HUD (which is listening for that event) updates itself.
//
// Events used in v0.1 (more will be added in later versions):
//   'player:health-changed'      -> { current, max }
//   'player:died'
//   'player:leveled-up'          -> { level }
//   'player:xp-changed'          -> { xp, xpToNext, level }
//   'inventory:changed'          -> { items, equippedWeapon, equippedTool }
//   'crafting:crafted'           -> { itemId }
//   'enemy:died'                 -> { enemyType, x, y }
//   'resource:gathered'          -> { itemId, amount }
//   'ui:toggle-inventory'
//   'ui:toggle-crafting'

class EventBus extends Phaser.Events.EventEmitter {}

export default new EventBus();
