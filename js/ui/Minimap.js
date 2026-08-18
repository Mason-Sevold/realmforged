import { OVERWORLD_WIDTH, WORLD_HEIGHT } from '../core/GameConfig.js';

export default class Minimap {
  constructor(scene, worldScene) {
    this.scene = scene;
    this.world = worldScene;
    this.x = scene.scale.width - 188;
    this.y = 14;
    this.w = 176;
    this.h = 178;
    this.modeKey = null;

    this.bg = scene.add.rectangle(this.x, this.y, this.w, this.h, 0x202020, 0.92)
      .setOrigin(0).setScrollFactor(0).setDepth(1100).setStrokeStyle(2, 0x8c8c8c, 0.95);
    this.title = scene.add.text(this.x + 8, this.y + 6, 'MINIMAP', {
      fontSize: '10px', color: '#f4f4f4', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(1103);
    this.staticGraphics = scene.add.graphics().setScrollFactor(0).setDepth(1101);
    this.markerGraphics = scene.add.graphics().setScrollFactor(0).setDepth(1102);
    this.label = scene.add.text(this.x + 8, this.y + this.h - 18, '', {
      fontSize: '9px', color: '#e4dfc3', fontFamily: 'monospace', stroke: '#000000', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(1103);
  }

  redraw() {
    this.bg.setPosition(this.scene.scale.width - 188, 14);
    this.title.setPosition(this.scene.scale.width - 180, 20);
    this.label.setPosition(this.scene.scale.width - 180, 14 + this.h - 18);
    this.x = this.scene.scale.width - 188;
    this.y = 14;
    const player = this.world.player;
    if (!player) return;

    const layout = player.x > OVERWORLD_WIDTH ? this.world._getDungeonLayoutForPosition?.(player.x, player.y) : null;
    const modeKey = layout ? `dungeon:${layout.key}` : 'overworld';
    if (this.modeKey !== modeKey) {
      this.modeKey = modeKey;
      this.staticGraphics.clear();
      if (layout) this._drawDungeonStatic(this.staticGraphics, layout);
      else this._drawOverworldStatic(this.staticGraphics);
    }

    this.markerGraphics.clear();
    if (layout) this._drawDungeonMarker(this.markerGraphics, player, layout);
    else this._drawOverworldMarker(this.markerGraphics, player);
  }

  _overworldRect() {
    const mapH = 136;
    const mapW = mapH * (OVERWORLD_WIDTH / WORLD_HEIGHT);
    return {
      x: this.x + (this.w - mapW) / 2,
      y: this.y + 24,
      w: mapW,
      h: mapH,
    };
  }

  _terrainColor(key) {
    const colors = {
      deep_water: 0x173d61,
      shallow_water: 0x3d8eb4,
      shore: 0xdac97f,
      meadow: 0x72ba50,
      forest: 0x3f8747,
      highlands: 0x9ba867,
      crystal: 0x5aaca1,
      ash: 0x867349,
      marsh: 0x5d805c,
      frost: 0x8fb8ad,
    };
    return colors[key] || 0x4d9250;
  }

  _drawOverworldStatic(g) {
    const rect = this._overworldRect();
    const cols = 28;
    const rows = 35;
    const cellW = rect.w / cols;
    const cellH = rect.h / rows;

    g.fillStyle(0x173d61, 1);
    g.fillRect(rect.x, rect.y, rect.w, rect.h);

    // Sample the actual terrain generator, so the minimap silhouette and biome
    // shapes exactly follow the new coves, peninsulas, necks, and blended zones.
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const wx = (col + 0.5) / cols * OVERWORLD_WIDTH;
        const wy = (row + 0.5) / rows * WORLD_HEIGHT;
        const terrain = this.world._getTerrainAt(wx, wy).key;
        g.fillStyle(this._terrainColor(terrain), 1);
        g.fillRect(rect.x + col * cellW, rect.y + row * cellH, Math.ceil(cellW) + 0.5, Math.ceil(cellH) + 0.5);
      }
    }

    for (const portal of this.world.portals?.getChildren?.() || []) {
      if (portal.x > OVERWORLD_WIDTH) continue;
      g.fillStyle(0xffd166, 1);
      g.fillCircle(rect.x + (portal.x / OVERWORLD_WIDTH) * rect.w, rect.y + (portal.y / WORLD_HEIGHT) * rect.h, 2.4);
    }
  }

  _drawOverworldMarker(g, player) {
    const rect = this._overworldRect();
    const px = rect.x + (player.x / OVERWORLD_WIDTH) * rect.w;
    const py = rect.y + (player.y / WORLD_HEIGHT) * rect.h;
    g.fillStyle(0xffffff, 1);
    g.fillCircle(px, py, 3.2);
    g.lineStyle(1, 0x08111f, 1);
    g.strokeCircle(px, py, 4.2);
    this.label.setText(this.world._getAreaAt(player.x, player.y)?.name || 'Realmforged Isle');
  }

  _dungeonRect() {
    return { x: this.x + 8, y: this.y + 26, w: this.w - 16, h: this.h - 52 };
  }

  _dungeonTransform(layout) {
    const rect = this._dungeonRect();
    const bounds = layout.bounds;
    const scale = Math.min(rect.w / bounds.w, rect.h / bounds.h);
    return {
      rect,
      bounds,
      scale,
      offX: rect.x + (rect.w - bounds.w * scale) / 2,
      offY: rect.y + (rect.h - bounds.h * scale) / 2,
    };
  }

  _drawDungeonStatic(g, layout) {
    const { rect, bounds, scale, offX, offY } = this._dungeonTransform(layout);
    g.fillStyle(0x111118, 1);
    g.fillRect(rect.x, rect.y, rect.w, rect.h);

    g.lineStyle(3, 0x46536b, 1);
    for (const corridor of layout.corridors) {
      g.lineBetween(
        offX + (corridor.x1 - bounds.x) * scale,
        offY + (corridor.y1 - bounds.y) * scale,
        offX + (corridor.x2 - bounds.x) * scale,
        offY + (corridor.y2 - bounds.y) * scale
      );
    }

    for (const room of layout.rooms) {
      const rx = offX + (room.x - room.w / 2 - bounds.x) * scale;
      const ry = offY + (room.y - room.h / 2 - bounds.y) * scale;
      g.fillStyle(room.kind === 'treasure' ? 0x705c2b : room.kind === 'boss' ? 0x733b3b : 0x314158, 1);
      g.fillRect(rx, ry, room.w * scale, room.h * scale);
    }
    this.label.setText(layout.name);
  }

  _drawDungeonMarker(g, player, layout) {
    const { bounds, scale, offX, offY } = this._dungeonTransform(layout);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(offX + (player.x - bounds.x) * scale, offY + (player.y - bounds.y) * scale, 3.2);
    this.label.setText(layout.name);
  }
}
