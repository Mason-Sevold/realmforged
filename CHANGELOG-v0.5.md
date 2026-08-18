# Realmforged v0.5 — Wildshore Update

## Deep-water movement fix
- Deep water is now blocked before the player can move into it unless a Raft Pack is equipped.
- Coastline collision checks test the player's next movement step and allow sliding along the water boundary.
- Added a last-known-safe-position fallback so an old save or physics edge case can never leave the player trapped in deep water.

## Handcrafted-style island generation
- Replaced the old ellipse-based island with a multi-lobed landmass inspired by the supplied reference map.
- Large regions are connected by narrow land necks and surrounded by irregular coves, bays, peninsulas, and offshore islets.
- Coastline noise is layered across the land shape so the shore no longer reads as a simple oval.
- The minimap now samples the real terrain generator, so it matches the actual coastline and biome layout.

## Organic biome blending
- Replaced circular biome stamps with elongated ridges, curved influence paths, and overlapping biome fields.
- Added deterministic transition dithering between close biome scores for more gradual borders.
- Forest, highland, crystal, and ash regions now spread in irregular shapes across the island.

## Walking animation
- Added two dedicated walking frames to the player.
- Walking alternates leg poses and adds a subtle equipment bob / shadow pulse.
- Equipped armor, weapons, tools, and fishing gear continue to track the animated player.

## World density
- More than doubled common tree density and substantially increased rock density.
- Added hundreds of biome-aware scenery props, including bushes, ferns, stumps, pebbles, reeds, shells, flowers, grass, and dead shrubs.
- Shorelines now receive denser foam/reed decoration around coves and inlets.

## Existing v0.4 systems retained
- Multi-room dungeons
- Dungeon minimaps
- Armor and visible equipment
- Fishing system
- Raft Pack ocean exploration
