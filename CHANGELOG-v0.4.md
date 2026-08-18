# Realmforged v0.4 — Deepwild Update

## Fixes
- Rebuilt the crafting menu around fixed-height recipe cards so recipe names, requirements, and descriptions no longer overlap.
- Equipped pickaxes and other tools now rotate and point toward the mouse aim direction instead of staying pinned to the player's back.
- The white aim stick is hidden whenever a weapon or tool is visibly equipped.

## Pixel-art polish
- Increased detail on the player, trees, rocks, and slimes with extra highlight/shadow colors.
- Added pixel grass tufts, flowers, and shoreline shells to reduce flat-looking terrain.
- Added a visible fishing-rod sprite.

## Multi-room dungeons
- Moss Crypt, Crystal Grotto, and Ember Vault are now connected dungeon layouts rather than single rectangular rooms.
- Each dungeon contains:
  - Entry chamber
  - Central combat hall
  - Two branching combat rooms
  - Guardian room
  - Final reliquary room
- Dungeon corridors are visible and traversable.
- Dark space outside the rooms/corridors is non-walkable, so the layouts behave like actual dungeons.
- Enemy groups are distributed across rooms and dungeon caches are placed in the final reliquary.

## Minimap
- Added a bottom-left minimap.
- Overworld map shows the main island, offshore islets, approximate biome regions, dungeon entrances, and player position.
- Inside dungeons, the minimap automatically switches to a room-and-corridor floor plan.

## Fishing
- Added a simple timing-based fishing loop inspired by collection-focused fishing games.
- Craft the Driftwood Fishing Rod, equip it, stand near water, and press F to cast.
- Wait for the `BITE!` message, then press F again before the fish escapes.
- Fish pools vary by coast and water depth.
- New catches:
  - Sunfin
  - Mossgill
  - Glass Minnow
  - Storm Ray
  - Ember Koi
  - Abyssal Eel
- Deep water has better rare-fish odds.
- Fishing can occasionally pull up bonus materials.
