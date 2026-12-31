import Phaser from 'phaser';
import {
  ALL_CHAR_SPRITE_KEYS,
  ASSET_PATHS,
  CORE_VFX_SPRITE_KEYS,
  MAP_LAYOUT_IDS,
  TILE_SIZE,
  VFX_SPRITE_KEYS,
  type CharAnimTag,
  type CharSpriteKey,
  type VfxSpriteKey,
} from '../../shared/contract.ts';
import { FALLBACK_TILES, getFallbackTiledMap } from '../../shared/mapData.ts';
import { ROLE_DEFINITIONS } from '../roles/definitions.ts';

interface CharVisualSpec {
  color: string;
  accent: string;
  code: string;
}

const CHAR_VISUALS: Record<CharSpriteKey, CharVisualSpec> = {
  char_aldeano_01: { color: '#9c7858', accent: '#e7d6be', code: 'A1' },
  char_aldeano_02: { color: '#7e6c56', accent: '#d9c4a3', code: 'A2' },
  char_aldeano_03: { color: '#8f5f4c', accent: '#e8d0b8', code: 'A3' },
  char_aldeano_04: { color: '#6b7556', accent: '#dce2c8', code: 'A4' },
  char_lobizon: {
    color: ROLE_DEFINITIONS.lobizon.placeholderColor,
    accent: ROLE_DEFINITIONS.lobizon.accentColor,
    code: ROLE_DEFINITIONS.lobizon.shortCode,
  },
  char_lobizon_alfa: {
    color: ROLE_DEFINITIONS.lobizon_alfa.placeholderColor,
    accent: ROLE_DEFINITIONS.lobizon_alfa.accentColor,
    code: ROLE_DEFINITIONS.lobizon_alfa.shortCode,
  },
  char_pombero: {
    color: ROLE_DEFINITIONS.pombero.placeholderColor,
    accent: ROLE_DEFINITIONS.pombero.accentColor,
    code: ROLE_DEFINITIONS.pombero.shortCode,
  },
  char_comisario: {
    color: ROLE_DEFINITIONS.comisario.placeholderColor,
    accent: ROLE_DEFINITIONS.comisario.accentColor,
    code: ROLE_DEFINITIONS.comisario.shortCode,
  },
  char_curandera: {
    color: ROLE_DEFINITIONS.curandera.placeholderColor,
    accent: ROLE_DEFINITIONS.curandera.accentColor,
    code: ROLE_DEFINITIONS.curandera.shortCode,
  },
  char_baqueano: {
    color: ROLE_DEFINITIONS.baqueano.placeholderColor,
    accent: ROLE_DEFINITIONS.baqueano.accentColor,
    code: ROLE_DEFINITIONS.baqueano.shortCode,
  },
  char_intendente: {
    color: ROLE_DEFINITIONS.intendente.placeholderColor,
    accent: ROLE_DEFINITIONS.intendente.accentColor,
    code: ROLE_DEFINITIONS.intendente.shortCode,
  },
  char_cura: {
    color: ROLE_DEFINITIONS.cura.placeholderColor,
    accent: ROLE_DEFINITIONS.cura.accentColor,
    code: ROLE_DEFINITIONS.cura.shortCode,
  },
  char_primo_juan: {
    color: ROLE_DEFINITIONS.primo_juan.placeholderColor,
    accent: ROLE_DEFINITIONS.primo_juan.accentColor,
    code: ROLE_DEFINITIONS.primo_juan.shortCode,
  },
  char_lider_umbanda: {
    color: ROLE_DEFINITIONS.lider_umbanda.placeholderColor,
    accent: ROLE_DEFINITIONS.lider_umbanda.accentColor,
    code: ROLE_DEFINITIONS.lider_umbanda.shortCode,
  },
};

interface AsepriteJsonData {
  frames?: Array<{ filename: string; duration?: number }>;
  meta?: {
    frameTags?: Array<{ name: string; from: number; to: number; direction?: string }>;
  };
}

/**
 * Loads official assets from /public/assets (PC 2) and seamlessly generates
 * geometric placeholder textures, animations, tilesets, and map data for any
 * missing asset so Beta 1 is immediately playable without code changes on art merge.
 */
export class AssetFallbackLoader {
  private failedKeys = new Set<string>();

  queueOfficialAssets(scene: Phaser.Scene): void {
    this.failedKeys.clear();

    scene.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.failedKeys.add(file.key);
    });

    for (const key of ALL_CHAR_SPRITE_KEYS) {
      scene.load.aseprite(key, ASSET_PATHS.charImage(key), ASSET_PATHS.charData(key));
    }

    for (const key of VFX_SPRITE_KEYS) {
      scene.load.aseprite(key, ASSET_PATHS.vfxImage(key), ASSET_PATHS.vfxData(key));
    }

    scene.load.tilemapTiledJSON('san_jaime_map', ASSET_PATHS.mapJson);
    for (const lid of MAP_LAYOUT_IDS) {
      scene.load.tilemapTiledJSON(`san_jaime_map_${lid}`, ASSET_PATHS.mapLayoutJson(lid));
    }
    scene.load.image('tileset_san_jaime', ASSET_PATHS.tilesetImage);
    scene.load.image('light_brush', '/assets/sprites/vfx/vfx_mascara_luz.png');
  }

  ensureFallbacksAndAnimations(scene: Phaser.Scene): { usingFallbackMap: boolean } {
    // 1. Characters
    for (const key of ALL_CHAR_SPRITE_KEYS) {
      const loadedReal = !this.failedKeys.has(key) && scene.textures.exists(key);
      if (loadedReal) {
        this.registerAsepriteAnimsSafe(scene, key);
      } else {
        this.generateCharFallback(scene, key, CHAR_VISUALS[key]);
      }
    }

    // 2. VFX (only generate fallback placeholders for the 4 core Beta 1 keys; optional VFX load automatically from PC 2)
    const coreVfxSet = new Set<string>(CORE_VFX_SPRITE_KEYS);
    for (const key of VFX_SPRITE_KEYS) {
      const loadedReal = !this.failedKeys.has(key) && scene.textures.exists(key);
      if (loadedReal) {
        this.registerAsepriteAnimsSafe(scene, key);
      } else if (coreVfxSet.has(key)) {
        this.generateVfxFallback(scene, key);
      }
    }

    // 3. Tileset
    if (this.failedKeys.has('tileset_san_jaime') || !scene.textures.exists('tileset_san_jaime')) {
      this.generateFallbackTileset(scene);
    }

    // 4. Tiled maps (register fallback for all 3 Polus-style dispositions when PC 2 JSON isn't present yet)
    let usingFallbackMap = false;
    const hasGenericCustom = !this.failedKeys.has('san_jaime_map') && scene.cache.tilemap.exists('san_jaime_map');
    if (!hasGenericCustom) {
      usingFallbackMap = true;
      scene.cache.tilemap.add('san_jaime_map', {
        format: Phaser.Tilemaps.Formats.TILED_JSON,
        data: getFallbackTiledMap('san_jaime_clasico'),
      });
    }
    for (const lid of MAP_LAYOUT_IDS) {
      const cacheKey = `san_jaime_map_${lid}`;
      if (this.failedKeys.has(cacheKey) || !scene.cache.tilemap.exists(cacheKey)) {
        scene.cache.tilemap.add(cacheKey, {
          format: Phaser.Tilemaps.Formats.TILED_JSON,
          data: hasGenericCustom
            ? scene.cache.tilemap.get('san_jaime_map').data
            : getFallbackTiledMap(lid),
        });
      }
    }

    // 5. Soft light radial brush for night RenderTexture mask (uses vfx_mascara_luz.png from PC 2 if present)
    if (this.failedKeys.has('light_brush') || !scene.textures.exists('light_brush')) {
      this.generateLightBrush(scene);
    }

    return { usingFallbackMap };
  }

  /**
   * Registers per-key animations `${key}:${tag}` from real Aseprite JSON frameTags
   * so multiple characters sharing `idle` / `walk_down` never collide globally.
   */
  private registerAsepriteAnimsSafe(scene: Phaser.Scene, key: string): void {
    const json = scene.cache.json.get(key) as AsepriteJsonData | undefined;
    const texture = scene.textures.get(key);
    const frameNames = texture.getFrameNames().filter((n) => n !== '__BASE');
    const oneShotTags = new Set([
      'dead',
      'splash',
      'step',
      'slash',
      'burst',
      'morph',
      'stab',
      'pray',
      'break',
      'reveal',
      'puff',
      'task_done',
    ]);

    if (json?.meta?.frameTags && json.meta.frameTags.length > 0 && frameNames.length > 0) {
      for (const tag of json.meta.frameTags) {
        const animKey = `${key}:${tag.name}`;
        if (scene.anims.exists(animKey)) continue;

        const frames: Phaser.Types.Animations.AnimationFrame[] = [];
        for (let i = tag.from; i <= tag.to; i++) {
          // Phaser's this.load.aseprite() indexes json-array frames by String(i) ("0", "1", ...)
          const idxKey = String(i);
          const fnKey = json.frames?.[i]?.filename;
          const resolvedFrame = texture.has(idxKey)
            ? idxKey
            : fnKey && texture.has(fnKey)
              ? fnKey
              : frameNames[i];

          if (resolvedFrame && texture.has(resolvedFrame)) {
            frames.push({
              key,
              frame: resolvedFrame,
              duration: json.frames?.[i]?.duration ?? 150,
            });
          }
        }
        if (frames.length > 0) {
          scene.anims.create({
            key: animKey,
            frames,
            repeat: oneShotTags.has(tag.name) ? 0 : -1,
          });
        }
      }
      return;
    }

    // Fallback single-frame animation if Aseprite JSON lacked frameTags
    if (frameNames.length > 0 && !scene.anims.exists(`${key}:idle`)) {
      scene.anims.create({
        key: `${key}:idle`,
        frames: [{ key, frame: frameNames[0], duration: 350 }],
        repeat: -1,
      });
    }
  }

  private generateCharFallback(scene: Phaser.Scene, key: CharSpriteKey, spec: CharVisualSpec): void {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }

    // 15 frames horizontally (32x32 each) matching SPEC_ARTE_PC2.md layout
    const frameCount = 15;
    const canvasTex = scene.textures.createCanvas(key, TILE_SIZE * frameCount, TILE_SIZE);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    ctx.imageSmoothingEnabled = false;

    for (let f = 0; f < frameCount; f++) {
      const ox = f * TILE_SIZE;
      const isDead = f === 14;
      const isIdle = f < 2;
      const bob = isIdle ? (f === 1 ? 1 : 0) : f % 2 === 1 ? -1 : 0;

      // Ground shadow (y=29, #1a1a2e at 35%)
      ctx.fillStyle = 'rgba(26, 26, 46, 0.38)';
      ctx.beginPath();
      ctx.ellipse(ox + 16, 29, isDead ? 11 : 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isDead) {
        // Horizontal fallen body
        ctx.fillStyle = '#241b18';
        ctx.fillRect(ox + 4, 21, 24, 9);
        ctx.fillStyle = spec.color;
        ctx.fillRect(ox + 5, 22, 22, 7);
        ctx.fillStyle = spec.accent;
        ctx.fillRect(ox + 6, 23, 6, 5);
        continue;
      }

      // Feet step offset
      const leftFootY = f >= 2 && f < 14 && f % 4 === 1 ? 26 : 27;
      const rightFootY = f >= 2 && f < 14 && f % 4 === 3 ? 26 : 27;
      ctx.fillStyle = '#231b17';
      ctx.fillRect(ox + 11, leftFootY, 4, 3);
      ctx.fillRect(ox + 17, rightFootY, 4, 3);

      // Torso (sel-out dark border + role color)
      ctx.fillStyle = '#221a16';
      ctx.fillRect(ox + 8, 12 + bob, 16, 15);
      ctx.fillStyle = spec.color;
      ctx.fillRect(ox + 9, 13 + bob, 14, 13);

      // Accent sash/collar
      ctx.fillStyle = spec.accent;
      ctx.fillRect(ox + 9, 13 + bob, 14, 3);

      // Head
      ctx.fillStyle = '#221a16';
      ctx.fillRect(ox + 10, 3 + bob, 12, 10);
      ctx.fillStyle = '#e7c5a1';
      ctx.fillRect(ox + 11, 4 + bob, 10, 8);

      // Direction cue (eyes / hat)
      const isUp = f >= 6 && f <= 9;
      const isSide = f >= 10 && f <= 13;
      ctx.fillStyle = '#2a1f1c';
      if (isUp) {
        // Back of head hair/hat
        ctx.fillRect(ox + 11, 4 + bob, 10, 6);
      } else if (isSide) {
        ctx.fillRect(ox + 17, 7 + bob, 2, 2);
      } else {
        ctx.fillRect(ox + 13, 7 + bob, 2, 2);
        ctx.fillRect(ox + 17, 7 + bob, 2, 2);
      }

      // Crisp role initial badge on torso
      ctx.fillStyle = '#fff9ef';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.code, ox + 16, 21 + bob);
    }

    canvasTex.refresh();
    for (let f = 0; f < frameCount; f++) {
      canvasTex.add(String(f), 0, f * TILE_SIZE, 0, TILE_SIZE, TILE_SIZE);
    }

    const createTag = (tag: CharAnimTag, from: number, to: number, duration: number, repeat: number) => {
      const animKey = `${key}:${tag}`;
      if (scene.anims.exists(animKey)) return;
      const frames: Phaser.Types.Animations.AnimationFrame[] = [];
      for (let i = from; i <= to; i++) {
        frames.push({ key, frame: String(i), duration });
      }
      scene.anims.create({ key: animKey, frames, repeat });
    };

    createTag('idle', 0, 1, 350, -1);
    createTag('walk_down', 2, 5, 140, -1);
    createTag('walk_up', 6, 9, 140, -1);
    createTag('walk_side', 10, 13, 140, -1);
    createTag('dead', 14, 14, 1000, 0);
  }

  private generateVfxFallback(scene: Phaser.Scene, key: VfxSpriteKey): void {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }

    if (key === 'vfx_huellas') {
      const tex = scene.textures.createCanvas(key, 32, 32);
      if (!tex) return;
      const ctx = tex.getContext();
      ctx.fillStyle = 'rgba(130, 32, 32, 0.85)';
      ctx.fillRect(8, 12, 5, 7);
      ctx.fillRect(19, 16, 5, 7);
      ctx.fillStyle = 'rgba(235, 195, 160, 0.55)';
      ctx.fillRect(9, 10, 1, 2);
      ctx.fillRect(12, 10, 1, 2);
      ctx.fillRect(20, 14, 1, 2);
      ctx.fillRect(23, 14, 1, 2);
      tex.refresh();
      tex.add('0', 0, 0, 0, 32, 32);
      if (!scene.anims.exists(`${key}:step`)) {
        scene.anims.create({ key: `${key}:step`, frames: [{ key, frame: '0', duration: 1000 }], repeat: 0 });
      }
      return;
    }

    if (key === 'vfx_aura_curandera') {
      const tex = scene.textures.createCanvas(key, 32 * 4, 32);
      if (!tex) return;
      const ctx = tex.getContext();
      for (let f = 0; f < 4; f++) {
        const ox = f * 32;
        ctx.strokeStyle = f % 2 === 0 ? '#80ed99' : '#e9c46a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox + 16, 16, 10 + (f % 2) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#c7f9cc';
        ctx.fillRect(ox + 6 + f * 5, 6, 3, 3);
        ctx.fillRect(ox + 23 - f * 4, 23, 3, 3);
      }
      tex.refresh();
      for (let f = 0; f < 4; f++) tex.add(String(f), 0, f * 32, 0, 32, 32);
      if (!scene.anims.exists(`${key}:protect`)) {
        scene.anims.create({
          key: `${key}:protect`,
          frames: [0, 1, 2, 3].map((i) => ({ key, frame: String(i), duration: 150 })),
          repeat: -1,
        });
      }
      return;
    }

    if (key === 'vfx_agua_bendita') {
      const tex = scene.textures.createCanvas(key, 32 * 5, 32);
      if (!tex) return;
      const ctx = tex.getContext();
      for (let f = 0; f < 5; f++) {
        const ox = f * 32;
        const r = 4 + f * 3;
        ctx.strokeStyle = `rgba(142, 202, 230, ${1 - f * 0.16})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ox + 16, 16, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#caf0f8';
        ctx.fillRect(ox + 15, 16 - r, 2, 4);
        ctx.fillRect(ox + 15, 16 + r - 4, 2, 4);
      }
      tex.refresh();
      for (let f = 0; f < 5; f++) tex.add(String(f), 0, f * 32, 0, 32, 32);
      if (!scene.anims.exists(`${key}:splash`)) {
        scene.anims.create({
          key: `${key}:splash`,
          frames: [0, 1, 2, 3, 4].map((i) => ({ key, frame: String(i), duration: 90 })),
          repeat: 0,
        });
      }
      return;
    }

    if (key === 'vfx_ritual_umbanda') {
      // 48x48 x 10 frames: 0-1 ritual_idle, 2-5 ritual_progress, 6-9 ritual_complete
      const size = 48;
      const total = 10;
      const tex = scene.textures.createCanvas(key, size * total, size);
      if (!tex) return;
      const ctx = tex.getContext();

      const candleCoords = [
        [10, 12],
        [38, 12],
        [8, 34],
        [40, 34],
        [24, 41],
      ];

      for (let f = 0; f < total; f++) {
        const ox = f * size;
        const isProgress = f >= 2 && f <= 5;
        const isComplete = f >= 6;

        // Green pulsing aura when complete
        if (isComplete) {
          ctx.fillStyle = f % 2 === 0 ? 'rgba(64, 196, 115, 0.34)' : 'rgba(82, 224, 138, 0.48)';
          ctx.beginPath();
          ctx.arc(ox + 24, 24, 21, 0, Math.PI * 2);
          ctx.fill();
        }

        // Stone ritual ring
        ctx.strokeStyle = isComplete ? '#52b788' : '#786259';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox + 24, 24, 16, 0, Math.PI * 2);
        ctx.stroke();

        // Pig head centerpiece silhouette
        ctx.fillStyle = '#c88d83';
        ctx.fillRect(ox + 17, 17, 14, 12);
        ctx.fillStyle = '#a86960';
        ctx.fillRect(ox + 15, 15, 4, 4);
        ctx.fillRect(ox + 29, 15, 4, 4);
        ctx.fillStyle = '#e5b2a8';
        ctx.fillRect(ox + 20, 23, 8, 5);
        ctx.fillStyle = '#3b1f1c';
        ctx.fillRect(ox + 22, 25, 1, 2);
        ctx.fillRect(ox + 25, 25, 1, 2);

        // Red candles around head
        for (let ci = 0; ci < candleCoords.length; ci++) {
          const [cx, cy] = candleCoords[ci];
          ctx.fillStyle = '#a4161a';
          ctx.fillRect(ox + cx - 2, cy - 3, 4, 7);

          const lit = isComplete || (isProgress && (f + ci) % 2 === 0);
          if (lit) {
            ctx.fillStyle = isComplete ? '#74f29e' : '#ffba08';
            ctx.fillRect(ox + cx - 1, cy - 6, 2, 3);
          }
        }
      }

      tex.refresh();
      for (let f = 0; f < total; f++) tex.add(String(f), 0, f * size, 0, size, size);

      const addTag = (name: string, from: number, to: number, duration: number) => {
        const animKey = `${key}:${name}`;
        if (scene.anims.exists(animKey)) return;
        const frames: Phaser.Types.Animations.AnimationFrame[] = [];
        for (let i = from; i <= to; i++) frames.push({ key, frame: String(i), duration });
        scene.anims.create({ key: animKey, frames, repeat: -1 });
      };

      addTag('ritual_idle', 0, 1, 400);
      addTag('ritual_progress', 2, 5, 180);
      addTag('ritual_complete', 6, 9, 160);
    }
  }

  private generateFallbackTileset(scene: Phaser.Scene): void {
    if (scene.textures.exists('tileset_san_jaime')) {
      scene.textures.remove('tileset_san_jaime');
    }
    const cols = 8;
    const rows = 4;
    const tex = scene.textures.createCanvas('tileset_san_jaime', cols * TILE_SIZE, rows * TILE_SIZE);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;

    const tileRect = (gid: number) => {
      const idx = gid - 1;
      return { x: (idx % cols) * TILE_SIZE, y: Math.floor(idx / cols) * TILE_SIZE };
    };

    const fillTile = (gid: number, color: string) => {
      const { x, y } = tileRect(gid);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      return { x, y };
    };

    // Warm Litoral / interior Argentine palette matching SPEC_ARTE_PC2.md
    let p = fillTile(FALLBACK_TILES.GRASS, '#5d7c47');
    ctx.fillStyle = '#526f3e';
    ctx.fillRect(p.x + 4, p.y + 8, 3, 2);
    ctx.fillRect(p.x + 21, p.y + 20, 4, 2);

    p = fillTile(FALLBACK_TILES.GRASS_ALT, '#66874e');
    ctx.fillStyle = '#73955a';
    ctx.fillRect(p.x + 12, p.y + 6, 3, 3);
    ctx.fillRect(p.x + 23, p.y + 22, 3, 2);

    p = fillTile(FALLBACK_TILES.DIRT_ROAD, '#a66a46');
    ctx.fillStyle = '#8f5838';
    ctx.fillRect(p.x + 5, p.y + 11, 5, 2);
    ctx.fillRect(p.x + 19, p.y + 24, 6, 2);

    p = fillTile(FALLBACK_TILES.SIDEWALK, '#b6aa98');
    ctx.strokeStyle = '#9c907f';
    ctx.strokeRect(p.x + 0.5, p.y + 0.5, 31, 31);

    p = fillTile(FALLBACK_TILES.PLAZA_TILE, '#c8bba4');
    ctx.fillStyle = '#b4a58d';
    ctx.fillRect(p.x, p.y, 16, 16);
    ctx.fillRect(p.x + 16, p.y + 16, 16, 16);

    p = fillTile(FALLBACK_TILES.WOOD_FLOOR, '#8d6241');
    ctx.fillStyle = '#775135';
    for (let y = 6; y < 32; y += 8) ctx.fillRect(p.x, p.y + y, 32, 1);

    p = fillTile(FALLBACK_TILES.CHURCH_FLOOR, '#d5cab9');
    ctx.fillStyle = '#b7ab98';
    ctx.fillRect(p.x + 2, p.y + 2, 12, 12);
    ctx.fillRect(p.x + 18, p.y + 18, 12, 12);

    fillTile(FALLBACK_TILES.RUGBY_GRASS, '#44823d');
    p = fillTile(FALLBACK_TILES.RUGBY_LINE, '#44823d');
    ctx.fillStyle = '#ecebe1';
    ctx.fillRect(p.x + 14, p.y, 4, 32);
    ctx.fillRect(p.x, p.y + 14, 32, 4);

    p = fillTile(FALLBACK_TILES.GRAVEL, '#7a756f');
    ctx.fillStyle = '#635e58';
    ctx.fillRect(p.x + 6, p.y + 7, 3, 3);
    ctx.fillRect(p.x + 21, p.y + 19, 4, 3);

    // Walls (collides: true)
    p = fillTile(FALLBACK_TILES.WALL_BRICK, '#9a4c36');
    ctx.fillStyle = '#763624';
    ctx.fillRect(p.x, p.y + 10, 32, 2);
    ctx.fillRect(p.x, p.y + 22, 32, 2);
    ctx.fillRect(p.x + 14, p.y, 2, 10);
    ctx.fillRect(p.x + 6, p.y + 12, 2, 10);

    p = fillTile(FALLBACK_TILES.WALL_WHITE, '#dfd8c8');
    ctx.fillStyle = '#b9b09e';
    ctx.fillRect(p.x, p.y + 24, 32, 8);
    ctx.fillStyle = '#8b8374';
    ctx.fillRect(p.x, p.y + 23, 32, 1);

    p = fillTile(FALLBACK_TILES.WALL_POLICE, '#4a607a');
    ctx.fillStyle = '#36485d';
    ctx.fillRect(p.x, p.y + 22, 32, 10);
    ctx.fillStyle = '#d9c589';
    ctx.fillRect(p.x, p.y + 13, 32, 3);

    p = tileRect(FALLBACK_TILES.FENCE_IRON);
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(p.x, p.y + 10, 32, 4);
    ctx.fillRect(p.x, p.y + 22, 32, 4);
    for (let x = 4; x < 32; x += 8) ctx.fillRect(p.x + x, p.y + 4, 3, 26);

    p = tileRect(FALLBACK_TILES.TREE_TRUNK);
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(p.x + 11, p.y + 12, 10, 18);
    ctx.fillStyle = '#422a18';
    ctx.fillRect(p.x + 18, p.y + 12, 3, 18);

    p = fillTile(FALLBACK_TILES.WATER_FOUNTAIN, '#8d8b84');
    ctx.fillStyle = '#4d92b5';
    ctx.fillRect(p.x + 4, p.y + 4, 24, 24);
    ctx.fillStyle = '#87cbe6';
    ctx.fillRect(p.x + 8, p.y + 8, 12, 6);

    // Low objects
    p = tileRect(FALLBACK_TILES.BENCH);
    ctx.fillStyle = '#6f472b';
    ctx.fillRect(p.x + 4, p.y + 11, 24, 10);
    ctx.fillStyle = '#3c2516';
    ctx.fillRect(p.x + 6, p.y + 21, 3, 5);
    ctx.fillRect(p.x + 23, p.y + 21, 3, 5);

    p = tileRect(FALLBACK_TILES.GRAVE);
    ctx.fillStyle = '#9b968e';
    ctx.fillRect(p.x + 9, p.y + 8, 14, 18);
    ctx.fillStyle = '#6e6963';
    ctx.fillRect(p.x + 14, p.y + 11, 4, 10);
    ctx.fillRect(p.x + 11, p.y + 14, 10, 3);

    p = tileRect(FALLBACK_TILES.PEW);
    ctx.fillStyle = '#6e4226';
    ctx.fillRect(p.x + 2, p.y + 12, 28, 9);

    p = tileRect(FALLBACK_TILES.TABLE);
    ctx.fillStyle = '#7f4f24';
    ctx.fillRect(p.x + 5, p.y + 7, 22, 18);
    ctx.fillStyle = '#9c6644';
    ctx.fillRect(p.x + 7, p.y + 9, 18, 14);

    p = tileRect(FALLBACK_TILES.DESK);
    ctx.fillStyle = '#58311b';
    ctx.fillRect(p.x + 3, p.y + 9, 26, 14);
    ctx.fillStyle = '#e7dec8';
    ctx.fillRect(p.x + 10, p.y + 12, 7, 6);

    p = tileRect(FALLBACK_TILES.ALTAR_BASE);
    ctx.fillStyle = '#5a5350';
    ctx.fillRect(p.x + 4, p.y + 6, 24, 20);
    ctx.fillStyle = '#8b2635';
    ctx.fillRect(p.x + 8, p.y + 10, 16, 12);

    p = tileRect(FALLBACK_TILES.RUGBY_POST);
    ctx.fillStyle = '#f2f1eb';
    ctx.fillRect(p.x + 14, p.y + 2, 4, 28);
    ctx.fillRect(p.x + 6, p.y + 14, 20, 4);

    // High objects
    p = tileRect(FALLBACK_TILES.TREE_CANOPY);
    ctx.fillStyle = '#2d4f28';
    ctx.beginPath();
    ctx.arc(p.x + 16, p.y + 16, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f6e36';
    ctx.beginPath();
    ctx.arc(p.x + 13, p.y + 13, 9, 0, Math.PI * 2);
    ctx.fill();

    p = tileRect(FALLBACK_TILES.LAMP_TOP);
    ctx.fillStyle = '#2b2d30';
    ctx.fillRect(p.x + 14, p.y + 10, 4, 20);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(p.x + 11, p.y + 4, 10, 8);

    // Roofs (techos)
    p = fillTile(FALLBACK_TILES.ROOF_TERRACOTTA, '#a44a32');
    ctx.fillStyle = '#863925';
    for (let y = 7; y < 32; y += 8) ctx.fillRect(p.x, p.y + y, 32, 2);

    p = fillTile(FALLBACK_TILES.ROOF_SLATE, '#4a525a');
    ctx.fillStyle = '#383f46';
    for (let y = 7; y < 32; y += 8) ctx.fillRect(p.x, p.y + y, 32, 2);

    p = fillTile(FALLBACK_TILES.ROOF_CHURCH, '#6c584c');
    ctx.fillStyle = '#53433a';
    for (let y = 7; y < 32; y += 8) ctx.fillRect(p.x, p.y + y, 32, 2);

    p = fillTile(FALLBACK_TILES.ROOF_POLICE, '#2b3d52');
    ctx.fillStyle = '#1f2d3d';
    for (let y = 7; y < 32; y += 8) ctx.fillRect(p.x, p.y + y, 32, 2);

    p = tileRect(FALLBACK_TILES.CELL_BARS);
    ctx.fillStyle = '#3c434d';
    ctx.fillRect(p.x, p.y + 4, 32, 3);
    ctx.fillRect(p.x, p.y + 25, 32, 3);
    for (let x = 4; x < 32; x += 6) ctx.fillRect(p.x + x, p.y + 4, 2, 24);

    // Bright unmistakable doorway threshold (warm wood planks + gold brass frame + welcoming light)
    p = fillTile(FALLBACK_TILES.DOOR_MAT, '#c89b5a');
    ctx.fillStyle = '#e8c47a';
    ctx.fillRect(p.x + 2, p.y + 2, 28, 28);
    ctx.fillStyle = '#8b572a';
    ctx.fillRect(p.x + 4, p.y + 5, 24, 22);
    ctx.fillStyle = '#f5dc99';
    ctx.fillRect(p.x + 6, p.y + 8, 20, 4);
    ctx.fillRect(p.x + 6, p.y + 15, 20, 4);
    ctx.fillRect(p.x + 6, p.y + 22, 20, 3);
    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x + 1, p.y + 1, 30, 30);

    p = tileRect(FALLBACK_TILES.FLOWERS);
    ctx.fillStyle = '#e07a5f';
    ctx.fillRect(p.x + 6, p.y + 10, 4, 4);
    ctx.fillRect(p.x + 19, p.y + 18, 4, 4);
    ctx.fillStyle = '#f2cc8f';
    ctx.fillRect(p.x + 14, p.y + 7, 4, 4);
    ctx.fillRect(p.x + 10, p.y + 21, 4, 4);

    tex.refresh();
  }

  private generateLightBrush(scene: Phaser.Scene): void {
    const size = 256;
    const tex = scene.textures.createCanvas('light_brush', size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.85, 'rgba(255, 255, 255, 0.3)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }
}
