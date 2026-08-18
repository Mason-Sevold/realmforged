# Realmforged v0.8 — Pixel Quest Style Sync

## Visual sync pass
- Reworked the player sprite to better match the supplied Pixel Quest reference style.
- Added imported item-icon crops based on the reference screenshots for inventory and hotbar use.
- Rebuilt the inventory panel with darker framing, orange slot borders, and stronger tooltip styling inspired by the reference UI.

## Combat animation pass
- Added distinct attack presentation for blade, greatblade, spear, wand, dagger, and axe classes.
- Sword-family gear now visibly swings around the player instead of only relying on a generic slash arc.
- Greatblades feel heavier, spears thrust forward, daggers snap quickly, and other weapon classes now have more class-specific motion.

## Dungeon polish and bug fixes
- Added castle-like dungeon trim, torch/statue dressing, and carpeted special rooms.
- Added a dungeon safe-position fail-safe to stop the player from freezing inside invalid room positions.
- Portals now reset the internal dungeon fallback position correctly on entry.
