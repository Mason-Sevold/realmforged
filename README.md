# Realmforged v1.2 — Hosted Worlds

Realmforged is a browser survival + dungeon RPG with gathering, crafting, fishing, loot rarities, bosses, base building, day/night sieges, quests, and multiplayer persistent worlds.

This build is designed so the **game client can live on GitHub Pages** while **Firebase Realtime Database** stores and synchronizes hosted worlds.

---

## What changed in v1.2

The old co-op prototype only synchronized player movement. v1.2 upgrades multiplayer into a shared persistent-world system.

A hosted world now synchronizes:

- Player movement, aim, HP, visible weapon, armor, level, and current area
- World-specific player inventory and progression profiles
- Enemy positions and HP
- Enemy deaths
- Boss positions, HP, attacks, and deaths
- Enemy attack telegraphs and projectile effects
- Loot chest drops and chest claims
- Personal loot rewards from shared combat
- Trees, rocks, ores, resource HP, depletion, and respawn state
- Player-built houses, walls, traps, furniture, campfires, towers, and decor
- Structure HP and destruction
- Trap damage and trap effects
- Day/night timing and Blood Moon progression
- Gear-scaled multiplayer night waves
- Dungeon enemies and bosses
- Multiplayer chat

### Persistent worlds

When everyone leaves a hosted world, the world data remains in Firebase. Enter the same world code later and the world is loaded again.

The active simulation pauses when nobody is connected. The day/night epoch and resource respawn timestamps still use real time, so those systems catch up when the world is reopened.

### Automatic simulation-host migration

Realmforged uses a **host lease**.

One connected player is temporarily the world simulation authority. That player runs enemy AI, boss AI, night spawning, traps, and other high-frequency simulation systems and publishes the canonical state to Firebase.

If that player leaves or loses connection, another connected player automatically claims the simulation lease. The persistent world remains in Firebase throughout the handoff.

This prevents every browser from independently spawning enemies or simulating a boss differently.

### Important architecture note

This is a practical shared-world architecture for a static GitHub Pages game. It is **not a cheat-proof dedicated game server**. Clients submit combat/build intentions to the current simulation host, and the host validates basic distance, weapon, and tool constraints before changing the canonical world.

For a public competitive game with anti-cheat requirements, the next step would be moving authoritative combat to a trusted backend such as Cloud Run or another dedicated WebSocket/game server. For friends playing a cooperative browser RPG, the current hosted-world architecture is much simpler to deploy.

---

# Controls

| Key / Input | Action |
|---|---|
| WASD / Arrow Keys | Move |
| Mouse | Aim |
| Left Click | Attack / gather / place while building |
| F | Fish / reel |
| I | Inventory |
| C | Crafting |
| B | Build mode |
| Q / E | Previous / next build item |
| R | Rotate selected build |
| X | Dismantle nearby build |
| Right Click | Exit build mode |
| M | Hosted multiplayer menu |

---

# Hosted Multiplayer

## Create a world

1. Press **M**.
2. Click **NEW WORLD**.
3. Enter your player name.
4. Realmforged creates a six-character world code.
5. Click **COPY INVITE**.
6. Send the copied link to a friend.

The invite looks approximately like:

```text
https://YOURNAME.github.io/realmforged/?world=AB12CD
```

Opening an invite link automatically offers to join that world.

## Join an existing world

1. Press **M**.
2. Click **JOIN WORLD**.
3. Enter the world code.
4. Enter your player name.

Or simply open the invite link sent by the host.

## Do I have to keep the original host online?

No.

The creator is only the first simulation authority. If they leave while other players remain, another player takes over automatically after the short lease timeout.

## Do worlds stay saved?

Yes. Enemies, resources, structures, chests, and world metadata are persisted in Firebase.

Player profiles are also stored per world and per Firebase anonymous user ID.

---

# GitHub Pages + Firebase Setup

GitHub Pages serves static HTML/CSS/JavaScript. It does not run a permanent game server itself, so Realmforged uses Firebase Realtime Database for hosted-world state.

You need:

1. A GitHub account
2. A Firebase project
3. Anonymous Firebase Authentication enabled
4. Firebase Realtime Database enabled
5. The Firebase web-app configuration pasted into Realmforged
6. The Realtime Database rules below

---

## Part 1 — Create the Firebase project

1. Go to the Firebase Console:
   https://console.firebase.google.com/
2. Click **Create a project**.
3. Give it a name such as `realmforged-game`.
4. Analytics is optional.
5. Finish creating the project.

Official Firebase setup documentation:
https://firebase.google.com/docs/web/setup

---

## Part 2 — Add a Firebase Web App

Inside the Firebase project:

1. Open **Project settings**.
2. Under **Your apps**, click the Web `</>` icon.
3. Give the app a name such as `Realmforged Web`.
4. Register the app.
5. Firebase displays a config object containing values such as:

```js
const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  databaseURL: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

Open:

```text
js/config/firebaseConfig.js
```

Replace the placeholder values with the values from your Firebase Web App.

Do **not** change the property names.

---

## Part 3 — Enable Anonymous Authentication

Realmforged uses anonymous Firebase accounts so players can join without creating a username/password account.

In Firebase:

1. Open **Authentication**.
2. Click **Get started** if necessary.
3. Open **Sign-in method**.
4. Enable **Anonymous** authentication.
5. Save.

Official documentation:
https://firebase.google.com/docs/auth/web/anonymous-auth

---

## Part 4 — Create Realtime Database

1. Open **Realtime Database** in Firebase.
2. Click **Create Database**.
3. Pick a database region.
4. Finish creating the database.

Copy the database URL into `databaseURL` in `firebaseConfig.js` if Firebase did not already provide it.

Official documentation:
https://firebase.google.com/docs/database/web/start

---

## Part 5 — Install these Realtime Database Security Rules

Open:

**Firebase Console → Realtime Database → Rules**

Replace the rules with:

```json
{
  "rules": {
    "rooms": {
      "$room": {
        "meta": {
          ".read": "auth != null",
          ".write": "auth != null"
        },
        "host": {
          ".read": "auth != null",
          ".write": "auth != null"
        },
        "players": {
          ".read": "auth != null",
          "$uid": {
            ".write": "auth != null && auth.uid === $uid"
          }
        },
        "profiles": {
          "$uid": {
            ".read": "auth != null && auth.uid === $uid",
            ".write": "auth != null && auth.uid === $uid"
          }
        },
        "world": {
          ".read": "auth != null",
          ".write": "auth != null && root.child('rooms').child($room).child('host').child('uid').val() === auth.uid"
        },
        "intents": {
          ".read": "auth != null",
          "$intent": {
            ".write": "auth != null"
          }
        },
        "rewards": {
          "$uid": {
            ".read": "auth != null && auth.uid === $uid",
            ".write": "auth != null && (auth.uid === $uid || root.child('rooms').child($room).child('host').child('uid').val() === auth.uid)"
          }
        },
        "fx": {
          ".read": "auth != null",
          ".write": "auth != null"
        },
        "chat": {
          ".read": "auth != null",
          ".write": "auth != null"
        }
      }
    }
  }
}
```

Click **Publish**.

These rules are intentionally suitable for a friends-and-family prototype. The simulation host is the only client allowed to write canonical `/world` state, players may only write their own presence/profile records, and rewards are private to the recipient.

For a large public launch, use a trusted server and stronger validation.

Official Firebase security documentation:
https://firebase.google.com/docs/database/security

---

# Hosting Realmforged on GitHub Pages

The project has no build step. `index.html` is already at the project root.

## Method A — GitHub website

### 1. Unzip Realmforged

Extract the downloaded ZIP. You should see files such as:

```text
realmforged/
  index.html
  README.md
  css/
  js/
```

Before uploading, make sure you edited:

```text
js/config/firebaseConfig.js
```

with your Firebase values.

### 2. Create a repository

1. Go to https://github.com/
2. Click **New repository**.
3. Name it something such as `realmforged`.
4. Create the repository.

### 3. Upload the game

Upload the **contents inside the `realmforged` folder**, not another unnecessary wrapper folder.

Your GitHub repository root should contain:

```text
index.html
README.md
css/
js/
```

Commit the files.

### 4. Enable Pages

1. Open the repository.
2. Click **Settings**.
3. Click **Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch **main**.
6. Select folder **/(root)**.
7. Click **Save**.

GitHub will deploy the site.

It will normally appear at a URL resembling:

```text
https://YOUR-GITHUB-NAME.github.io/realmforged/
```

Official GitHub Pages documentation:
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

---

# How hosted-world synchronization works

Firebase stores rooms approximately like this:

```text
rooms/
  AB12CD/
    meta/
    host/
    players/
    profiles/
    world/
      enemies/
      resources/
      builds/
      chests/
      meta/
    intents/
    rewards/
    fx/
    chat/
```

## `host/`

Stores a short-lived simulation lease.

The current simulation authority refreshes the lease every few seconds. If it expires, another connected browser can claim it with a Realtime Database transaction.

## `players/`

High-frequency player presence:

- position
- aim
- HP
- equipment
- level
- current area

Player records are removed automatically when Firebase detects a disconnect.

## `profiles/`

Persistent per-world character progression:

- inventory
- equipped gear
- quest stat boosts
- XP / level
- HP / mana
- quest progress
- last position

## `world/enemies/`

Canonical shared enemies and bosses.

The simulation host updates these frequently. Other players render the synchronized copies and submit damage intentions when they attack.

## `world/resources/`

Stores resource node positions, HP, depleted state, and respawn timestamp.

Two players therefore cannot independently mine the same ore vein and each get a separate copy of it.

## `world/builds/`

Stores player houses, decor, walls, traps, structure HP, and placement rotation.

## `world/chests/`

Dropped enemy chests are shared. When a player claims one, the simulation host removes the canonical chest and sends its rolled contents only to that player.

## `intents/`

Non-host players send small gameplay requests such as:

- damage enemy
- mine resource
- place build
- dismantle build
- open chest

The current simulation host consumes these and updates canonical state.

## `rewards/`

Private short-lived messages for the recipient:

- item rewards
- XP
- damage
- quest events
- chest loot

## `fx/`

Short-lived visual events used to show other players enemy projectiles, boss telegraphs, beam attacks, explosions, and weapon swings.

---

# Multiplayer gameplay notes

## Shared combat

Enemy and boss HP is canonical. If two players attack the same boss, both attacks are submitted to the simulation host and reduce the same boss health pool.

Enemies can select the nearest connected living player as their target, so bosses do not exclusively chase whichever browser happens to be simulation host.

## Shared night difficulty

Night threat uses the whole connected party rather than only one player's equipment.

High-tier equipment and additional players increase the threat budget. Safe structures and defenses reduce spawning pressure around protected areas.

## Shared base defense

The simulation host executes trap damage, enemy collision with walls, structure damage, and night spawning. Everyone receives the resulting canonical structure/enemy state.

## No PvP

v1.2 is cooperative. Player weapons do not damage other players.

---

# Testing multiplayer locally

Do not double-click `index.html` and use a `file:///` URL for Firebase testing.

Run a local HTTP server instead.

If Python is installed:

```bash
cd realmforged
python -m http.server 8000
```

Then open:

```text
http://localhost:8000/
```

Open a second browser/incognito window to simulate another player.

Create a world in one window and join it from the other.

---

# Multiplayer troubleshooting

## Multiplayer says Firebase setup is required

Check `js/config/firebaseConfig.js` and make sure no `PASTE_...` placeholders remain.

## `auth/operation-not-allowed`

Enable Anonymous Authentication in Firebase.

## `PERMISSION_DENIED`

Check the Realtime Database rules and make sure you clicked **Publish** after editing them.

## Players connect but enemies don't synchronize

Make sure the `/world` write rule is present and the multiplayer panel shows a **Simulation host**.

If the host disappears, wait roughly 10 seconds for the authority lease to expire and migrate.

## A world code works after everyone leaves

That is intentional. Hosted worlds persist in Firebase.

If you want to permanently delete a test world, remove its node manually from the Firebase Realtime Database console:

```text
rooms / WORLD_CODE
```

## Invite link opens the wrong page

Make sure GitHub Pages is configured from the repository root and that `index.html` is at that root.

---

# Cost / scaling note

Realtime games write much more frequently than ordinary websites. This implementation batches high-frequency world state and uses slower sync rates for resources/builds than for enemies.

For a small game with friends this is a practical prototype architecture. If Realmforged grows to many simultaneous public worlds, move the high-frequency authoritative simulation to a dedicated realtime server and use Firebase primarily for authentication, profiles, discovery, and durable saves.

---

# v1.2 checklist

Before publishing multiplayer:

- [ ] Firebase project created
- [ ] Web App created
- [ ] `firebaseConfig.js` filled in
- [ ] Anonymous Authentication enabled
- [ ] Realtime Database created
- [ ] Security rules pasted and published
- [ ] Project uploaded to GitHub
- [ ] GitHub Pages enabled from `main` / `root`
- [ ] Game opens through `https://...`, not `file:///...`
- [ ] Create a test world
- [ ] Join from a second browser window
- [ ] Confirm both players appear
- [ ] Confirm the panel identifies one simulation host
- [ ] Damage the same enemy from both windows
- [ ] Mine the same ore vein from both windows
- [ ] Place a wall and confirm it appears in both windows
- [ ] Leave and rejoin the same world code to confirm persistence

Have fun building it.
