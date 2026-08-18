# Realmforged v1.1 — Frontier Co-op Update

## Experimental GitHub-friendly multiplayer
- Added optional Firebase Realtime Database co-op that works with a GitHub Pages-hosted client.
- Press `M` for the multiplayer room panel.
- Host/join with short room codes.
- Synchronizes player position, name, aim direction, visible weapon class, and day/night timing.
- Uses anonymous Firebase Authentication and disconnect cleanup.
- Single-player works normally when Firebase is not configured.

## World expansion
- Increased overworld size from 3,200 × 4,000 to 4,800 × 5,200 world units.
- Shifted the dungeon instances east so the added land is usable overworld space.
- Added large eastern/southern frontier landmasses, coves, bridges, and three new offshore islets.
- Added two new biomes: Mirefen and Frostcap Reach.
- Added five discoverable landmarks with XP/material rewards.
- Added optional Mire Matriarch and Frostbound Titan overworld bosses.

## Ore overhaul
Added six new visually/mechanically distinct materials:
- Tin
- Verdantite
- Gold
- Cobalt
- Moonstone — can only be harvested at night
- Starsteel — extremely rare meteorite ore

Added Starsteel Pickaxe (mining power 7).
Inventory icons now show actual ore silhouettes instead of one generic resource icon for every mineral.

## Weapons
Added more than twenty frontier-crafted weapons across swords, axes, wands, and daggers, including Moonveil Blade, Starsteel Edge, Starfall Rotor, Starcaller, Moonfangs, and Starshard Knives.

## Enemies
Added distinct frontier enemies:
- Marsh Crawler — hide/ambush/toxic spread
- Frost Wolf — strafe/telegraphed ice charge
- Auric Golem — slam + radial gold shards
- Star Sprite — teleporting constellation volleys

Added two frontier boss patterns:
- Mire Matriarch — poison rings, ambush blasts, summons
- Frostbound Titan — sweeping beams, ice nova, charge storm

## Building
Added additional craftable/placeable decor and defenses:
- Dining Bench
- Weapon Rack
- Moon Lamp
- Star Obelisk
- Cobalt Gate
- Moon Snare
- Star Mine
- Two new boss trophies

## Fixes
- Removed a stale slow-effect code path in enemy AI that could reference invalid variables at runtime.
- Minimap recognizes the new Mirefen and Frostcap biome colors.
