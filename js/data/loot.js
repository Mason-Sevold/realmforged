export const LOOT_RARITIES = {
  common: { id:'common', label:'COMMON', badge:'', color:0xb9b9b9, chance:0.585 },
  rare: { id:'rare', label:'RARE', badge:'', color:0x6fb6ff, chance:0.275 },
  epic: { id:'epic', label:'EPIC', badge:'', color:0xc18aff, chance:0.128 },
  legendary: { id:'legendary', label:'LEGENDARY', badge:'★', color:0xffd65a, chance:0.0105 },
  mythic: { id:'mythic', label:'MYTHIC', badge:'◆', color:0x8fe9ff, chance:0.00135 },
  relic: { id:'relic', label:'RELIC', badge:'♛', color:0xff7d6b, chance:0.00015 },
};

export const LOOT_POOL = {
  common: [
    'rusted_sabre','iron_throwaxe','oak_wand','steel_daggers','tin_cutlass','tin_dirks',
    'wooden_pickaxe','stone_pickaxe','leaf_hood','bark_jerkin','stone_boots','copper_helm',
  ],
  rare: [
    'verdant_sword','warped_axe','crystal_wand','shadow_daggers','verdant_falchion','verdant_returner','mire_wand','verdant_fangs',
    'copper_spear','iron_greatsword','silver_saber','iron_mail','silver_boots','fishing_rod',
  ],
  epic: [
    'knightfall_blade','frostwheel_axe','ember_wand','emberfang_daggers','gilded_sabre','cobalt_colossus','gilded_wheel','cobalt_comet_axe','auric_wand','cobalt_lance_wand','gilded_stilettos',
    'crystal_blade','obsidian_cleaver','ember_hammer','crystal_crown','obsidian_plate','tidewalker_boots','raft_pack',
  ],
  legendary: [
    'dayglass_sabre','bloomguard','orbit_cleaver','thunderwheel','prism_wand','void_lantern','bloodstep_daggers','echo_fangs','moonveil_blade','starsteel_edge','starfall_rotor','mooncall_staff','starcaller','moonfangs','starshard_knives',
    'starforged_helm','voidstep_boots',
  ],
  mythic: [
    'celestial_rotor','oracle_wand','phantom_knives','riftblade','winged_mantle',
  ],
  relic: [
    'worldsplitter','astral_beam','eclipse_daggers','kings_comet',
  ],
};

export const CHEST_DROP_CHANCE = {
  slime:0.22, forest_boar:0.24, meadow_beetle:0.24, highland_beetle:0.28, crystal_wisp:0.30, ash_skeleton:0.30,
  marsh_crawler:0.32, frost_wolf:0.34, gold_golem:0.40, star_sprite:0.42,
  crypt_slime:0.34, crypt_skeleton:0.38, crystal_slime:0.42, grotto_wisp:0.44, ember_slime:0.50, ember_skeleton:0.52,
  moon_bat:0.28, night_stalker:0.36, grave_knight:0.46, void_eye:0.50, nightmare_hound:0.60,
  moss_colossus:1, prism_warden:1, ember_tyrant:1, moon_revenant:1, mire_matriarch:1, frostbound_titan:1,
};

export function getChestChance(enemyType) {
  return CHEST_DROP_CHANCE[enemyType] ?? 0.24;
}

export function rollLootRarity(luck = 0) {
  // Luck nudges the roll toward the rare end without ever making symbol drops common.
  const boost = Math.max(0, Math.min(0.018, luck * 0.00012));
  const relic = LOOT_RARITIES.relic.chance + boost * 0.02;
  const mythic = LOOT_RARITIES.mythic.chance + boost * 0.10;
  const legendary = LOOT_RARITIES.legendary.chance + boost * 0.55;
  const epic = LOOT_RARITIES.epic.chance + boost * 1.4;
  const rare = LOOT_RARITIES.rare.chance + boost * 2.0;

  const roll = Math.random();
  let cursor = 0;
  cursor += relic; if (roll < cursor) return 'relic';
  cursor += mythic; if (roll < cursor) return 'mythic';
  cursor += legendary; if (roll < cursor) return 'legendary';
  cursor += epic; if (roll < cursor) return 'epic';
  cursor += rare; if (roll < cursor) return 'rare';
  return 'common';
}

export function rollLootItem(luck = 0) {
  const rarity = rollLootRarity(luck);
  const pool = LOOT_POOL[rarity] || LOOT_POOL.common;
  const itemId = pool[Math.floor(Math.random() * pool.length)];
  return { itemId, rarity };
}
