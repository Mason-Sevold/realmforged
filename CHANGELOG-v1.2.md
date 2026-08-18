# Realmforged v1.2 — Hosted Worlds

## Persistent multiplayer worlds
- Upgraded player-only co-op into persistent hosted world synchronization.
- Shared enemy and boss state.
- Shared resources, depletion, and respawn state.
- Shared player-built structures, traps, and structure HP.
- Shared dropped loot chests with single-claim rewards.
- Per-world persistent player profiles: inventory, gear, stats, quests, and last position.
- Hosted worlds remain stored when every player disconnects.

## Host migration
- Added a short simulation-host lease stored in Firebase.
- One peer runs high-frequency enemy AI, boss AI, night waves, and traps.
- If the simulation host disconnects, another connected player automatically claims authority.
- Canonical state remains in Firebase during migration.

## Shared combat
- Non-host attacks are sent as intents to the simulation host.
- Enemy and resource damage receives basic range/tool/weapon validation.
- Enemies can target remote connected players rather than only the simulation host.
- Remote player damage is delivered through private reward/inbox messages.
- Boss HP is shared across the party.
- Enemy projectiles, telegraphs, beams, explosions, and player swing FX are broadcast to other clients.

## Shared survival
- Night threat now accounts for party size and party equipment.
- Night spawns can occur around different connected players.
- Houses/traps remain canonical shared defenses.

## Multiplayer quality-of-life
- Added persistent world terminology to the multiplayer menu.
- Added invite links using `?world=WORLDCODE`.
- Added small multiplayer chat.
- Added remote HP bars and visible remote armor.
- Added deterministic dungeon entrance anchors so every client uses the same dungeon entrances.

## Deployment docs
- Rewrote README with GitHub Pages + Firebase setup.
- Added recommended Realtime Database security rules for the hosted-world architecture.
