export const RECIPES = [
  {id:'craft_wooden_pickaxe',result:{itemId:'wooden_pickaxe',amount:1},requires:[{itemId:'wood',amount:5}],station:'inventory'},
  {id:'craft_basic_sword',result:{itemId:'basic_sword',amount:1},requires:[{itemId:'wood',amount:3},{itemId:'stone',amount:2}],station:'inventory'},
  {id:'craft_stone_sword',result:{itemId:'stone_sword',amount:1},requires:[{itemId:'wood',amount:2},{itemId:'stone',amount:6}],station:'inventory'},

  {id:'craft_stone_pickaxe',result:{itemId:'stone_pickaxe',amount:1},requires:[{itemId:'wood',amount:4},{itemId:'stone',amount:8}],station:'inventory'},
  {id:'craft_copper_pickaxe',result:{itemId:'copper_pickaxe',amount:1},requires:[{itemId:'wood',amount:4},{itemId:'copper_ore',amount:9}],station:'inventory'},
  {id:'craft_iron_pickaxe',result:{itemId:'iron_pickaxe',amount:1},requires:[{itemId:'wood',amount:4},{itemId:'copper_ore',amount:4},{itemId:'iron_ore',amount:10}],station:'inventory'},
  {id:'craft_crystal_pickaxe',result:{itemId:'crystal_pickaxe',amount:1},requires:[{itemId:'wood',amount:3},{itemId:'iron_ore',amount:6},{itemId:'crystal_shard',amount:10}],station:'inventory'},
  {id:'craft_obsidian_pickaxe',result:{itemId:'obsidian_pickaxe',amount:1},requires:[{itemId:'iron_ore',amount:6},{itemId:'crystal_shard',amount:6},{itemId:'obsidian',amount:12}],station:'inventory'},

  {id:'craft_copper_spear',result:{itemId:'copper_spear',amount:1},requires:[{itemId:'wood',amount:5},{itemId:'copper_ore',amount:7}],station:'inventory'},
  {id:'craft_iron_greatsword',result:{itemId:'iron_greatsword',amount:1},requires:[{itemId:'wood',amount:3},{itemId:'iron_ore',amount:12}],station:'inventory'},
  {id:'craft_silver_saber',result:{itemId:'silver_saber',amount:1},requires:[{itemId:'wood',amount:2},{itemId:'silver_ore',amount:11}],station:'inventory'},
  {id:'craft_crystal_blade',result:{itemId:'crystal_blade',amount:1},requires:[{itemId:'iron_ore',amount:6},{itemId:'crystal_shard',amount:12}],station:'inventory'},
  {id:'craft_obsidian_cleaver',result:{itemId:'obsidian_cleaver',amount:1},requires:[{itemId:'wood',amount:2},{itemId:'obsidian',amount:12},{itemId:'silver_ore',amount:4}],station:'inventory'},
  {id:'craft_ember_hammer',result:{itemId:'ember_hammer',amount:1},requires:[{itemId:'emberstone',amount:12},{itemId:'iron_ore',amount:6},{itemId:'ember_core',amount:2}],station:'inventory'},
  {id:'craft_runic_relicblade',result:{itemId:'runic_relicblade',amount:1},requires:[{itemId:'silver_ore',amount:8},{itemId:'mossy_relic',amount:3},{itemId:'wood',amount:2}],station:'inventory'},
  {id:'craft_voidglass_sword',result:{itemId:'voidglass_sword',amount:1},requires:[{itemId:'obsidian',amount:10},{itemId:'crystal_shard',amount:10},{itemId:'void_essence',amount:3}],station:'inventory'},
  {id:'craft_dungeonbreaker',result:{itemId:'dungeonbreaker',amount:1},requires:[{itemId:'mossy_relic',amount:4},{itemId:'void_essence',amount:4},{itemId:'ember_core',amount:4},{itemId:'emberstone',amount:8}],station:'inventory'},

  {id:'craft_fishing_rod',result:{itemId:'fishing_rod',amount:1},requires:[{itemId:'wood',amount:8},{itemId:'slime_gel',amount:3}],station:'inventory'},

    {id:'craft_leaf_hood',result:{itemId:'leaf_hood',amount:1},requires:[{itemId:'wood',amount:4},{itemId:'slime_gel',amount:2}],station:'inventory'},
  {id:'craft_bark_jerkin',result:{itemId:'bark_jerkin',amount:1},requires:[{itemId:'wood',amount:10},{itemId:'slime_gel',amount:3}],station:'inventory'},
  {id:'craft_stone_boots',result:{itemId:'stone_boots',amount:1},requires:[{itemId:'stone',amount:9},{itemId:'wood',amount:2}],station:'inventory'},
  {id:'craft_copper_helm',result:{itemId:'copper_helm',amount:1},requires:[{itemId:'copper_ore',amount:9},{itemId:'wood',amount:2}],station:'inventory'},
  {id:'craft_iron_mail',result:{itemId:'iron_mail',amount:1},requires:[{itemId:'iron_ore',amount:15},{itemId:'slime_gel',amount:4}],station:'inventory'},
  {id:'craft_silver_boots',result:{itemId:'silver_boots',amount:1},requires:[{itemId:'silver_ore',amount:10},{itemId:'stone',amount:4}],station:'inventory'},
  {id:'craft_crystal_crown',result:{itemId:'crystal_crown',amount:1},requires:[{itemId:'crystal_shard',amount:14},{itemId:'silver_ore',amount:5}],station:'inventory'},
  {id:'craft_obsidian_plate',result:{itemId:'obsidian_plate',amount:1},requires:[{itemId:'obsidian',amount:16},{itemId:'iron_ore',amount:10}],station:'inventory'},
  {id:'craft_tidewalker_boots',result:{itemId:'tidewalker_boots',amount:1},requires:[{itemId:'void_essence',amount:2},{itemId:'silver_ore',amount:8},{itemId:'crystal_shard',amount:6}],station:'inventory'},
  {id:'craft_raft_pack',result:{itemId:'raft_pack',amount:1},requires:[{itemId:'wood',amount:18},{itemId:'slime_gel',amount:8},{itemId:'copper_ore',amount:4}],station:'inventory'},

  // Home decor
  {id:'craft_wooden_chair',result:{itemId:'wooden_chair',amount:1},requires:[{itemId:'wood',amount:10}],station:'inventory'},
  {id:'craft_stone_table',result:{itemId:'stone_table',amount:1},requires:[{itemId:'stone',amount:14},{itemId:'wood',amount:4}],station:'inventory'},
  {id:'craft_wall_torch',result:{itemId:'wall_torch',amount:1},requires:[{itemId:'wood',amount:4},{itemId:'emberstone',amount:2}],station:'inventory'},
  {id:'craft_potted_flower',result:{itemId:'potted_flower',amount:1},requires:[{itemId:'wood',amount:2},{itemId:'slime_gel',amount:1}],station:'inventory'},
  {id:'craft_woven_rug',result:{itemId:'woven_rug',amount:1},requires:[{itemId:'wood',amount:6},{itemId:'slime_gel',amount:4}],station:'inventory'},
  {id:'craft_green_banner',result:{itemId:'green_banner',amount:1},requires:[{itemId:'wood',amount:5},{itemId:'mossy_relic',amount:1}],station:'inventory'},
  {id:'craft_bookshelf',result:{itemId:'bookshelf',amount:1},requires:[{itemId:'wood',amount:16},{itemId:'stone',amount:4}],station:'inventory'},
  {id:'craft_garden_lantern',result:{itemId:'garden_lantern',amount:1},requires:[{itemId:'copper_ore',amount:6},{itemId:'crystal_shard',amount:2}],station:'inventory'},

  {id:'craft_bedroll',result:{itemId:'bedroll',amount:1},requires:[{itemId:'wood',amount:4},{itemId:'slime_gel',amount:3}],station:'inventory'},
  {id:'craft_storage_crate',result:{itemId:'storage_crate',amount:1},requires:[{itemId:'wood',amount:8}],station:'inventory'},
  {id:'craft_garden_fence',result:{itemId:'garden_fence',amount:1},requires:[{itemId:'wood',amount:6}],station:'inventory'},
  {id:'craft_wood_wall',result:{itemId:'wood_wall',amount:1},requires:[{itemId:'wood',amount:12},{itemId:'stone',amount:2}],station:'inventory'},
  {id:'craft_stone_wall',result:{itemId:'stone_wall',amount:1},requires:[{itemId:'stone',amount:14},{itemId:'iron_ore',amount:2}],station:'inventory'},
  {id:'craft_barricade',result:{itemId:'barricade',amount:1},requires:[{itemId:'wood',amount:10},{itemId:'iron_ore',amount:3}],station:'inventory'},
  {id:'craft_spike_trap',result:{itemId:'spike_trap',amount:1},requires:[{itemId:'wood',amount:6},{itemId:'stone',amount:4},{itemId:'iron_ore',amount:2}],station:'inventory'},
  {id:'craft_frost_trap',result:{itemId:'frost_trap',amount:1},requires:[{itemId:'silver_ore',amount:5},{itemId:'crystal_shard',amount:4},{itemId:'slime_gel',amount:2}],station:'inventory'},
  {id:'craft_ember_trap',result:{itemId:'ember_trap',amount:1},requires:[{itemId:'emberstone',amount:6},{itemId:'iron_ore',amount:4},{itemId:'ember_core',amount:1}],station:'inventory'},
  {id:'craft_campfire',result:{itemId:'campfire',amount:1},requires:[{itemId:'wood',amount:10},{itemId:'stone',amount:5}],station:'inventory'},
  {id:'craft_cabin_kit',result:{itemId:'cabin_kit',amount:1},requires:[{itemId:'wood',amount:35},{itemId:'stone',amount:18},{itemId:'iron_ore',amount:5}],station:'inventory'},
  {id:'craft_watchtower',result:{itemId:'watchtower',amount:1},requires:[{itemId:'wood',amount:28},{itemId:'stone',amount:10},{itemId:'copper_ore',amount:5}],station:'inventory'},
  {id:'craft_scarecrow',result:{itemId:'scarecrow',amount:1},requires:[{itemId:'wood',amount:8},{itemId:'slime_gel',amount:2}],station:'inventory'},

  // Frontier ore progression
  {id:'craft_starsteel_pickaxe',result:{itemId:'starsteel_pickaxe',amount:1},requires:[{itemId:'starsteel',amount:10},{itemId:'cobalt_ore',amount:8},{itemId:'moonstone',amount:5}],station:'inventory'},

  {id:'craft_tin_cutlass',result:{itemId:'tin_cutlass',amount:1},requires:[{itemId:'tin_ore',amount:9},{itemId:'wood',amount:3}],station:'inventory'},
  {id:'craft_verdant_falchion',result:{itemId:'verdant_falchion',amount:1},requires:[{itemId:'verdantite',amount:10},{itemId:'iron_ore',amount:4}],station:'inventory'},
  {id:'craft_gilded_sabre',result:{itemId:'gilded_sabre',amount:1},requires:[{itemId:'gold_ore',amount:11},{itemId:'silver_ore',amount:4}],station:'inventory'},
  {id:'craft_cobalt_colossus',result:{itemId:'cobalt_colossus',amount:1},requires:[{itemId:'cobalt_ore',amount:14},{itemId:'iron_ore',amount:7}],station:'inventory'},
  {id:'craft_moonveil_blade',result:{itemId:'moonveil_blade',amount:1},requires:[{itemId:'moonstone',amount:12},{itemId:'cobalt_ore',amount:6},{itemId:'void_essence',amount:2}],station:'inventory'},
  {id:'craft_starsteel_edge',result:{itemId:'starsteel_edge',amount:1},requires:[{itemId:'starsteel',amount:14},{itemId:'moonstone',amount:6},{itemId:'gold_ore',amount:5}],station:'inventory'},

  {id:'craft_verdant_returner',result:{itemId:'verdant_returner',amount:1},requires:[{itemId:'verdantite',amount:9},{itemId:'iron_ore',amount:5}],station:'inventory'},
  {id:'craft_gilded_wheel',result:{itemId:'gilded_wheel',amount:1},requires:[{itemId:'gold_ore',amount:12},{itemId:'copper_ore',amount:4}],station:'inventory'},
  {id:'craft_cobalt_comet_axe',result:{itemId:'cobalt_comet_axe',amount:1},requires:[{itemId:'cobalt_ore',amount:13},{itemId:'obsidian',amount:5}],station:'inventory'},
  {id:'craft_starfall_rotor',result:{itemId:'starfall_rotor',amount:1},requires:[{itemId:'starsteel',amount:15},{itemId:'cobalt_ore',amount:6},{itemId:'ember_core',amount:2}],station:'inventory'},

  {id:'craft_mire_wand',result:{itemId:'mire_wand',amount:1},requires:[{itemId:'verdantite',amount:9},{itemId:'crystal_shard',amount:5}],station:'inventory'},
  {id:'craft_auric_wand',result:{itemId:'auric_wand',amount:1},requires:[{itemId:'gold_ore',amount:10},{itemId:'crystal_shard',amount:7}],station:'inventory'},
  {id:'craft_cobalt_lance_wand',result:{itemId:'cobalt_lance_wand',amount:1},requires:[{itemId:'cobalt_ore',amount:11},{itemId:'crystal_shard',amount:8}],station:'inventory'},
  {id:'craft_mooncall_staff',result:{itemId:'mooncall_staff',amount:1},requires:[{itemId:'moonstone',amount:11},{itemId:'void_essence',amount:3},{itemId:'silver_ore',amount:5}],station:'inventory'},
  {id:'craft_starcaller',result:{itemId:'starcaller',amount:1},requires:[{itemId:'starsteel',amount:12},{itemId:'moonstone',amount:7},{itemId:'void_essence',amount:3}],station:'inventory'},

  {id:'craft_tin_dirks',result:{itemId:'tin_dirks',amount:1},requires:[{itemId:'tin_ore',amount:8},{itemId:'wood',amount:2}],station:'inventory'},
  {id:'craft_verdant_fangs',result:{itemId:'verdant_fangs',amount:1},requires:[{itemId:'verdantite',amount:10},{itemId:'silver_ore',amount:3}],station:'inventory'},
  {id:'craft_gilded_stilettos',result:{itemId:'gilded_stilettos',amount:1},requires:[{itemId:'gold_ore',amount:10},{itemId:'silver_ore',amount:6}],station:'inventory'},
  {id:'craft_moonfangs',result:{itemId:'moonfangs',amount:1},requires:[{itemId:'moonstone',amount:10},{itemId:'obsidian',amount:5}],station:'inventory'},
  {id:'craft_starshard_knives',result:{itemId:'starshard_knives',amount:1},requires:[{itemId:'starsteel',amount:11},{itemId:'moonstone',amount:5},{itemId:'crystal_shard',amount:8}],station:'inventory'},

  // Frontier building/decor
  {id:'craft_dining_bench',result:{itemId:'dining_bench',amount:1},requires:[{itemId:'wood',amount:12},{itemId:'tin_ore',amount:2}],station:'inventory'},
  {id:'craft_weapon_rack',result:{itemId:'weapon_rack',amount:1},requires:[{itemId:'wood',amount:12},{itemId:'iron_ore',amount:4}],station:'inventory'},
  {id:'craft_moon_lamp',result:{itemId:'moon_lamp',amount:1},requires:[{itemId:'moonstone',amount:5},{itemId:'gold_ore',amount:4}],station:'inventory'},
  {id:'craft_star_obelisk',result:{itemId:'star_obelisk',amount:1},requires:[{itemId:'starsteel',amount:8},{itemId:'stone',amount:20},{itemId:'crystal_shard',amount:6}],station:'inventory'},
  {id:'craft_cobalt_gate',result:{itemId:'cobalt_gate',amount:1},requires:[{itemId:'cobalt_ore',amount:10},{itemId:'stone',amount:16}],station:'inventory'},
  {id:'craft_moon_trap',result:{itemId:'moon_trap',amount:1},requires:[{itemId:'moonstone',amount:5},{itemId:'silver_ore',amount:5},{itemId:'slime_gel',amount:3}],station:'inventory'},
  {id:'craft_star_mine',result:{itemId:'star_mine',amount:1},requires:[{itemId:'starsteel',amount:6},{itemId:'ember_core',amount:2},{itemId:'obsidian',amount:5}],station:'inventory'},
];

export function getRecipeById(id){return RECIPES.find(r=>r.id===id)||null;}
