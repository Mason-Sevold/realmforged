// CraftingSystem.js
//
// Generic, data-driven crafting. Nothing in here knows what a
// "wooden pickaxe" is — it just reads recipes.js and checks/consumes
// inventory quantities. This is what lets later versions add dozens of
// new recipes (furnace smelting, Arcane Forge combos, etc.) with zero
// changes to this file — you'd only add a "station" filter in the UI.

import EventBus from '../core/EventBus.js';
import { RECIPES } from '../data/recipes.js';

export default class CraftingSystem {
  constructor(inventorySystem) {
    this.inventory = inventorySystem;
  }

  getAvailableRecipes() {
    return RECIPES.map((recipe) => ({
      ...recipe,
      canCraft: this.canCraft(recipe.id),
    }));
  }

  canCraft(recipeId) {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    return recipe.requires.every((req) =>
      this.inventory.hasItem(req.itemId, req.amount)
    );
  }

  craft(recipeId) {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) {
      console.warn(`[CraftingSystem] Unknown recipe: ${recipeId}`);
      return false;
    }
    if (!this.canCraft(recipeId)) return false;

    recipe.requires.forEach((req) => {
      this.inventory.removeItem(req.itemId, req.amount);
    });
    this.inventory.addItem(recipe.result.itemId, recipe.result.amount);

    EventBus.emit('crafting:crafted', { itemId: recipe.result.itemId });
    return true;
  }
}
