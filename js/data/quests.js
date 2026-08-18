export const STAT_CHOICES = {
  atk: { key:'atk', short:'ATK', name:'Attack', amount:2, benefit:'Raises base weapon damage.' },
  dex: { key:'dex', short:'DEX', name:'Dexterity', amount:2, benefit:'Increases attack speed for every weapon family.' },
  wis: { key:'wis', short:'WIS', name:'Wisdom', amount:2, benefit:'Improves mana regeneration and powers Wisdom-scaling relics.' },
  def: { key:'def', short:'DEF', name:'Defense', amount:2, benefit:'Reduces incoming damage.' },
  vit: { key:'vit', short:'VIT', name:'Vitality', amount:2, benefit:'Improves passive health regeneration.' },
  spd: { key:'spd', short:'SPD', name:'Speed', amount:2, benefit:'Raises movement speed and powers some legendary scaling.' },
  health: { key:'health', short:'HP', name:'Health', amount:12, benefit:'Permanently increases maximum health.' },
  mana: { key:'mana', short:'MP', name:'Mana', amount:12, benefit:'Permanently increases maximum mana.' },
};

export const QUESTS = [
  { id:'first_blood', name:'First Blood', description:'Defeat 5 enemies.', event:'enemy:died', target:5 },
  { id:'island_harvest', name:'Island Harvest', description:'Gather from 10 resource nodes.', event:'resource:gathered', target:10 },
  { id:'treasure_hunter', name:'Treasure Hunter', description:'Open 3 dropped chests.', event:'chest:opened', target:3 },
  { id:'shoreline_angler', name:'Shoreline Angler', description:'Catch 3 fish.', event:'fishing:caught', target:3 },
  { id:'dungeon_scout', name:'Dungeon Scout', description:'Enter 2 dungeons.', event:'dungeon:entered', target:2 },
  { id:'dungeon_clear', name:'Dungeon Clear', description:'Defeat 10 dungeon enemies.', event:'enemy:died', target:10, filter:(payload)=>payload.enemyType && !['slime','forest_boar','meadow_beetle','highland_beetle','crystal_wisp','ash_skeleton'].includes(payload.enemyType) },
  { id:'home_builder', name:'Home Builder', description:'Place 6 structures, traps, or decorations.', event:'build:placed', target:6 },
  { id:'night_watch', name:'Night Watch', description:'Survive a full night cycle.', event:'night:survived', target:1 },
  { id:'boss_hunter', name:'Boss Hunter', description:'Defeat a boss.', event:'boss:defeated', target:1 },
];
