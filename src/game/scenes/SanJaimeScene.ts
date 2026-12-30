import Phaser from 'phaser';
import {
  INDOOR_ROOF_ZONES,
  MAP_LAYERS,
  ZONE_LABELS,
  type CharAnimTag,
  type CharSpriteKey,
  type ZoneId,
} from '../../shared/contract.ts';
import {
  extractMapMetadata,
  getZoneAtPoint,
  type MapMetadata,
  type TiledMapJson,
} from '../../shared/mapData.ts';
import type { GamePhase, GameStateSnapshot, PublicPlayerView } from '../../shared/types.ts';
import { AssetFallbackLoader } from '../assets/AssetFallbackLoader.ts';

interface PlayerRenderEntity {
  sprite: Phaser.GameObjects.Sprite;
  label: Phaser.GameObjects.Text;
  auraBadge: Phaser.GameObjects.Text;
  currentKey: CharSpriteKey;
}

export interface SpectatorConfig {
  mode: 'follow' | 'free';
  targetId: string | null;
}

export class SanJaimeScene extends Phaser.Scene {
  private loader = new AssetFallbackLoader();
  private mapMeta: MapMetadata | null = null;
  private techosLayer: Phaser.Tilemaps.TilemapLayer | null = null;
  private lightOverlay: Phaser.GameObjects.RenderTexture | null = null;
  private lightOverlayW = 0;
  private lightOverlayH = 0;
  private lightBrush: Phaser.GameObjects.Image | null = null;
  private ritualSprite: Phaser.GameObjects.Sprite | null = null;
  private taskBeacon: Phaser.GameObjects.Arc | null = null;
  private taskLabel: Phaser.GameObjects.Text | null = null;
  private targetRing: Phaser.GameObjects.Arc | null = null;

  private playerEntities = new Map<string, PlayerRenderEntity>();
  private vfxEntities = new Map<string, Phaser.GameObjects.Sprite>();
  private latestState: GameStateSnapshot | null = null;
  private lastPhase: GamePhase | null = null;
  private lastIndoorZone: ZoneId | null = null;

  private spectator: SpectatorConfig = { mode: 'follow', targetId: null };
  private freeCamPos = { x: 896, y: 672 };
  private debugDisableFog = false;

  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasd: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  } | null = null;

  private virtualMove = { dx: 0, dy: 0 };
  private lastSentMove = { dx: 0, dy: 0 };
  private onMoveInput: ((dx: number, dy: number) => void) | null = null;
  private blurHandler: (() => void) | null = null;

  constructor() {
    super({ key: 'SanJaimeScene' });
  }

  setMoveCallback(cb: (dx: number, dy: number) => void): void {
    this.onMoveInput = cb;
  }

  setVirtualJoystick(dx: number, dy: number): void {
    this.virtualMove.dx = dx;
    this.virtualMove.dy = dy;
  }

  setSpectatorConfig(config: SpectatorConfig): void {
    const prevMode = this.spectator.mode;
    this.spectator = config;
    if (config.mode === 'free' && prevMode !== 'free') {
      // Seed free ghost camera at current camera midpoint
      const cam = this.cameras?.main;
      if (cam) {
        this.freeCamPos.x = cam.scrollX + cam.width * 0.5;
        this.freeCamPos.y = cam.scrollY + cam.height * 0.5;
      }
    }
  }

  setDebugDisableFog(disabled: boolean): void {
    this.debugDisableFog = disabled;
  }

  applyGameState(state: GameStateSnapshot): void {
    if (this.lastPhase !== state.phase) {
      this.lastPhase = state.phase;
      // Force re-emission of currently held keys on phase transitions (e.g. DUSK -> NIGHT)
      this.lastSentMove = { dx: 999, dy: 999 };
    }
    this.latestState = state;
  }

  preload(): void {
    this.loader.queueOfficialAssets(this);
  }

  create(): void {
    this.loader.ensureFallbacksAndAnimations(this);

    const tilemap = this.make.tilemap({ key: 'san_jaime_map' });
    const tilesetName = tilemap.tilesets[0]?.name ?? 'tileset_san_jaime';
    const tileset = tilemap.addTilesetImage(tilesetName, 'tileset_san_jaime');

    const rawMapData = this.cache.tilemap.get('san_jaime_map')?.data as TiledMapJson | undefined;
    if (rawMapData) {
      this.mapMeta = extractMapMetadata(rawMapData);
    }

    if (tileset) {
      tilemap.createLayer(MAP_LAYERS.SUELO, tileset, 0, 0)?.setDepth(0);
      tilemap.createLayer(MAP_LAYERS.OBJETOS_BAJOS, tileset, 0, 0)?.setDepth(1);
      tilemap.createLayer(MAP_LAYERS.COLISIONES, tileset, 0, 0)?.setDepth(2);
      tilemap.createLayer(MAP_LAYERS.OBJETOS_ALTOS, tileset, 0, 0)?.setDepth(10);
      this.techosLayer = tilemap.createLayer(MAP_LAYERS.TECHOS, tileset, 0, 0)?.setDepth(12) ?? null;
    }

    if (this.mapMeta) {
      for (const z of this.mapMeta.zones) {
        this.add
          .text(z.x + z.width / 2, z.y + 10, ZONE_LABELS[z.zoneId], {
            fontFamily: 'Georgia, serif',
            fontSize: '11px',
            color: '#f5ebd6',
            stroke: '#1a1512',
            strokeThickness: 3,
          })
          .setOrigin(0.5, 0)
          .setDepth(13)
          .setAlpha(0.75);
      }

      const altar = this.mapMeta.ritualAltar;
      this.ritualSprite = this.add
        .sprite(altar.x, altar.y, 'vfx_ritual_umbanda')
        .setDepth(3);
      this.playSafeAnim(this.ritualSprite, 'vfx_ritual_umbanda:ritual_idle');
    }

    // Pueblo night errand marker
    this.taskBeacon = this.add
      .circle(0, 0, 14, 0xf2c14e, 0.28)
      .setStrokeStyle(2, 0xf2c14e, 0.9)
      .setDepth(4)
      .setVisible(false);

    this.taskLabel = this.add
      .text(0, 0, 'RECADO', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fff4cf',
        stroke: '#1a1410',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(14)
      .setVisible(false);

    // Melee / Curandera in-range target ring
    this.targetRing = this.add
      .circle(0, 0, 17, 0x000000, 0)
      .setStrokeStyle(2, 0xe04f5f, 0.95)
      .setDepth(4)
      .setVisible(false);

    // Generously padded camera bounds so the character stays DEAD CENTER even near map edges!
    const worldW = tilemap.widthInPixels;
    const worldH = tilemap.heightInPixels;
    this.cameras.main.setBounds(-600, -600, worldW + 1200, worldH + 1200);
    this.cameras.main.setZoom(this.computeZoom());
    this.cameras.main.centerOn(worldW / 2, worldH / 2);
    this.freeCamPos = { x: worldW / 2, y: worldH / 2 };

    // Reusable soft radial brush + world-space RenderTexture for 100% zoom-accurate lighting
    this.lightBrush = this.make.image({ key: 'light_brush', add: false }).setOrigin(0.5, 0.5);
    this.ensureLightOverlaySize();

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    // Clear stuck movement when window loses focus
    this.blurHandler = () => {
      this.virtualMove = { dx: 0, dy: 0 };
      this.lastSentMove = { dx: 0, dy: 0 };
      this.onMoveInput?.(0, 0);
    };
    window.addEventListener('blur', this.blurHandler);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.blurHandler) {
        window.removeEventListener('blur', this.blurHandler);
        this.blurHandler = null;
      }
    });
  }

  private computeZoom(): number {
    const minDim = Math.min(this.scale.width, this.scale.height);
    if (minDim < 520) return 1.5;
    if (minDim < 760) return 1.75;
    return 2.0;
  }

  /**
   * Allocates the night lighting RenderTexture in WORLD SPACE sized to match the visible
   * zoomed world viewport (+16px margin). Because it sits in world space (scrollFactor = 1),
   * Phaser applies the exact same camera zoom/scroll transform as character sprites -> zero drift!
   */
  private ensureLightOverlaySize(): void {
    const cam = this.cameras.main;
    const neededW = Math.max(64, Math.ceil(cam.width / cam.zoom) + 24);
    const neededH = Math.max(64, Math.ceil(cam.height / cam.zoom) + 24);

    if (this.lightOverlay && this.lightOverlayW === neededW && this.lightOverlayH === neededH) {
      return;
    }

    if (this.lightOverlay) {
      this.lightOverlay.destroy();
    }

    this.lightOverlayW = neededW;
    this.lightOverlayH = neededH;
    this.lightOverlay = this.add
      .renderTexture(0, 0, neededW, neededH)
      .setOrigin(0, 0)
      .setScrollFactor(1)
      .setDepth(20)
      .setVisible(false);
  }

  private handleResize(): void {
    this.cameras.main.setZoom(this.computeZoom());
    this.ensureLightOverlaySize();
  }

  private playSafeAnim(sprite: Phaser.GameObjects.Sprite, animKey: string): void {
    if (!this.anims.exists(animKey)) return;
    if (sprite.anims.currentAnim?.key !== animKey) {
      sprite.play(animKey, true);
    }
  }

  private readInputVector(): { dx: number; dy: number } {
    const activeTag = typeof document !== 'undefined' ? document.activeElement?.tagName : '';
    const typing = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

    let dx = this.virtualMove.dx;
    let dy = this.virtualMove.dy;

    if (!typing && Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
      if (this.cursors?.left.isDown || this.wasd?.A.isDown) dx -= 1;
      if (this.cursors?.right.isDown || this.wasd?.D.isDown) dx += 1;
      if (this.cursors?.up.isDown || this.wasd?.W.isDown) dy -= 1;
      if (this.cursors?.down.isDown || this.wasd?.S.isDown) dy += 1;
    }

    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    return { dx, dy };
  }

  private handleMovementOrGhostPan(state: GameStateSnapshot | null, delta: number): void {
    const { dx, dy } = this.readInputVector();

    const selfPlayer = state?.players.find((p) => p.id === state.self.playerId);
    const isDeadFreeCam = Boolean(
      state &&
        state.phase === 'NIGHT' &&
        selfPlayer &&
        !selfPlayer.alive &&
        this.spectator.mode === 'free',
    );

    if (isDeadFreeCam) {
      const ghostSpeed = 240;
      const dtSec = delta / 1000;
      const maxW = this.mapMeta?.widthPx ?? 1792;
      const maxH = this.mapMeta?.heightPx ?? 1344;
      this.freeCamPos.x = Phaser.Math.Clamp(this.freeCamPos.x + dx * ghostSpeed * dtSec, 32, maxW - 32);
      this.freeCamPos.y = Phaser.Math.Clamp(this.freeCamPos.y + dy * ghostSpeed * dtSec, 32, maxH - 32);
      return;
    }

    if (!this.onMoveInput) return;
    const changed =
      Math.abs(dx - this.lastSentMove.dx) > 0.04 || Math.abs(dy - this.lastSentMove.dy) > 0.04;

    if (changed) {
      this.lastSentMove = { dx, dy };
      this.onMoveInput(dx, dy);
    }
  }

  update(_time: number, delta: number): void {
    const state = this.latestState;
    this.handleMovementOrGhostPan(state, delta);
    if (!state) return;

    this.syncPlayers(state, delta);
    this.syncVfx(state);
    this.syncTargetRing(state);
    this.syncTaskBeacon(state);

    const focus = this.resolveFocusPoint(state);
    this.syncRoofTransparency(state, focus);
    this.syncCamera(state, focus);
    this.renderLighting(state, focus);
  }

  private resolveFocusPoint(state: GameStateSnapshot): {
    x: number;
    y: number;
    visionRadius: number;
    zone: ZoneId | null;
    isJailed: boolean;
  } {
    const selfPlayer = state.players.find((p) => p.id === state.self.playerId);
    const selfEnt = this.playerEntities.get(state.self.playerId);

    // Alive local player -> dead-center on local sprite
    if (selfPlayer?.alive && selfEnt) {
      return {
        x: selfEnt.sprite.x,
        y: selfEnt.sprite.y,
        visionRadius: state.self.visionRadius,
        zone: state.self.currentZone,
        isJailed: selfPlayer.isJailed,
      };
    }

    // Dead spectator: free-roam ghost camera
    if (selfPlayer && !selfPlayer.alive && this.spectator.mode === 'free') {
      const z = this.mapMeta ? getZoneAtPoint(this.mapMeta, this.freeCamPos.x, this.freeCamPos.y) : null;
      return {
        x: this.freeCamPos.x,
        y: this.freeCamPos.y,
        visionRadius: 260,
        zone: z,
        isJailed: false,
      };
    }

    // Dead spectator: follow selected alive player (or first alive non-jailed player)
    const targetCandidate =
      (this.spectator.targetId
        ? state.players.find((p) => p.id === this.spectator.targetId && p.alive && !p.isJailed)
        : null) ??
      state.players.find((p) => p.alive && !p.isJailed);

    if (targetCandidate) {
      const ent = this.playerEntities.get(targetCandidate.id);
      if (ent) {
        const z = this.mapMeta ? getZoneAtPoint(this.mapMeta, ent.sprite.x, ent.sprite.y) : null;
        return {
          x: ent.sprite.x,
          y: ent.sprite.y,
          visionRadius: 220,
          zone: z,
          isJailed: false,
        };
      }
    }

    const fallbackX = selfEnt?.sprite.x ?? (this.mapMeta?.widthPx ?? 1792) / 2;
    const fallbackY = selfEnt?.sprite.y ?? (this.mapMeta?.heightPx ?? 1344) / 2;
    return {
      x: fallbackX,
      y: fallbackY,
      visionRadius: state.self.visionRadius,
      zone: state.self.currentZone,
      isJailed: Boolean(selfPlayer?.isJailed),
    };
  }

  private syncPlayers(state: GameStateSnapshot, delta: number): void {
    const activeIds = new Set<string>();
    const lerpFactor = Math.min(1, delta * 0.02);

    for (const p of state.players) {
      activeIds.add(p.id);
      let entity = this.playerEntities.get(p.id);
      if (!entity) {
        const sprite = this.add.sprite(p.x, p.y, p.spriteKey).setDepth(5);
        const label = this.add
          .text(p.x, p.y - 20, p.name, {
            fontFamily: 'system-ui, sans-serif',
            fontSize: '10px',
            color: '#f8f0df',
            stroke: '#181410',
            strokeThickness: 3,
          })
          .setOrigin(0.5, 1)
          .setDepth(15);

        const auraBadge = this.add
          .text(p.x, p.y - 32, '', {
            fontFamily: 'monospace',
            fontSize: '9px',
            color: '#fff',
            backgroundColor: '#1a1612',
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5, 1)
          .setDepth(16)
          .setVisible(false);

        entity = {
          sprite,
          label,
          auraBadge,
          currentKey: p.spriteKey,
        };
        this.playerEntities.set(p.id, entity);
      }

      const distSq = Phaser.Math.Distance.Squared(entity.sprite.x, entity.sprite.y, p.x, p.y);
      if (distSq > 96 * 96) {
        entity.sprite.setPosition(p.x, p.y);
      } else {
        entity.sprite.x = Phaser.Math.Linear(entity.sprite.x, p.x, lerpFactor);
        entity.sprite.y = Phaser.Math.Linear(entity.sprite.y, p.y, lerpFactor);
      }

      const visible = !p.isJailed;
      entity.sprite.setVisible(visible);
      entity.sprite.setDepth(5 + entity.sprite.y * 0.001);

      if (entity.currentKey !== p.spriteKey) {
        entity.currentKey = p.spriteKey;
        entity.sprite.setTexture(p.spriteKey);
      }

      let tag: CharAnimTag = 'idle';
      if (!p.alive) {
        tag = 'dead';
        entity.sprite.setFlipX(false);
      } else if (p.moving) {
        if (p.facing === 'up') {
          tag = 'walk_up';
          entity.sprite.setFlipX(false);
        } else if (p.facing === 'down') {
          tag = 'walk_down';
          entity.sprite.setFlipX(false);
        } else {
          tag = 'walk_side';
          entity.sprite.setFlipX(p.facing === 'left');
        }
      } else {
        tag = 'idle';
        entity.sprite.setFlipX(p.facing === 'left');
      }

      this.playSafeAnim(entity.sprite, `${p.spriteKey}:${tag}`);

      const isSelf = p.id === state.self.playerId;
      const showLabel = visible && (p.showName || isSelf);
      entity.label.setVisible(showLabel);
      if (showLabel) {
        const suffix = p.isRevealedIntendente
          ? ' [INT x2]'
          : p.allyTag === 'LOBIZON'
            ? ' [LOB]'
            : p.allyTag === 'CONVERTIDO'
              ? ' [UMB]'
              : '';
        entity.label.setText(`${p.name}${suffix}`);
        entity.label.setColor(
          p.allyTag === 'LOBIZON'
            ? '#ff8a80'
            : p.allyTag === 'CONVERTIDO'
              ? '#74f29e'
              : p.isRevealedIntendente
                ? '#f4ca64'
                : '#f8f0df',
        );
        entity.label.setPosition(entity.sprite.x, entity.sprite.y - 20);
      }

      this.updateEntityBadge(entity, p, state, visible);
    }

    for (const [id, ent] of this.playerEntities.entries()) {
      if (!activeIds.has(id)) {
        ent.sprite.destroy();
        ent.label.destroy();
        ent.auraBadge.destroy();
        this.playerEntities.delete(id);
      }
    }
  }

  private updateEntityBadge(
    entity: PlayerRenderEntity,
    p: PublicPlayerView,
    state: GameStateSnapshot,
    visible: boolean,
  ): void {
    if (!visible || !p.alive) {
      entity.auraBadge.setVisible(false);
      return;
    }

    if (p.revealedAura) {
      const color =
        p.revealedAura === 'MALA'
          ? '#ff7b72'
          : p.revealedAura === 'BUENA'
            ? '#7ee787'
            : '#d2a8ff';
      entity.auraBadge.setText(`AURA: ${p.revealedAura}`);
      entity.auraBadge.setColor(color);
      entity.auraBadge.setPosition(entity.sprite.x, entity.sprite.y - 32);
      entity.auraBadge.setVisible(true);
      return;
    }

    if (p.baqueanoProgress && p.baqueanoProgress > 0 && p.baqueanoProgress < 1) {
      const pct = Math.round(p.baqueanoProgress * 100);
      entity.auraBadge.setText(`Rastreando ${pct}%`);
      entity.auraBadge.setColor('#f2cc8f');
      entity.auraBadge.setPosition(entity.sprite.x, entity.sprite.y - 32);
      entity.auraBadge.setVisible(true);
      return;
    }

    if (typeof p.wolfHits === 'number' && p.wolfHits > 0) {
      entity.auraBadge.setText(`Golpes ${p.wolfHits}/${state.self.wolfHitsNeeded}`);
      entity.auraBadge.setColor('#ff8a80');
      entity.auraBadge.setPosition(entity.sprite.x, entity.sprite.y - 32);
      entity.auraBadge.setVisible(true);
      return;
    }

    entity.auraBadge.setVisible(false);
  }

  private syncTargetRing(state: GameStateSnapshot): void {
    if (!this.targetRing) return;
    const tid = state.phase === 'NIGHT' ? state.self.inRangeTargetId : null;
    if (!tid) {
      this.targetRing.setVisible(false);
      return;
    }
    const ent = this.playerEntities.get(tid);
    if (!ent || !ent.sprite.visible) {
      this.targetRing.setVisible(false);
      return;
    }
    const color = state.self.role === 'curandera' ? 0x74c69d : 0xe04f5f;
    this.targetRing.setStrokeStyle(2, color, 0.95);
    this.targetRing.setPosition(ent.sprite.x, ent.sprite.y + 4);
    this.targetRing.setVisible(true);
  }

  private syncVfx(state: GameStateSnapshot): void {
    if (this.ritualSprite) {
      this.playSafeAnim(this.ritualSprite, `vfx_ritual_umbanda:${state.ritualAltar.state}`);
    }

    const activeIds = new Set<string>();
    for (const v of state.vfx) {
      activeIds.add(v.id);
      let sp = this.vfxEntities.get(v.id);
      if (!sp) {
        const depth = v.key === 'vfx_huellas' ? 3 : 8;
        sp = this.add.sprite(v.x, v.y, v.key).setDepth(depth);
        this.playSafeAnim(sp, `${v.key}:${v.anim}`);
        this.vfxEntities.set(v.id, sp);
      }

      if (v.targetPlayerId) {
        const ent = this.playerEntities.get(v.targetPlayerId);
        if (ent) sp.setPosition(ent.sprite.x, ent.sprite.y);
      }
    }

    for (const [id, sp] of this.vfxEntities.entries()) {
      if (!activeIds.has(id)) {
        sp.destroy();
        this.vfxEntities.delete(id);
      }
    }
  }

  private syncRoofTransparency(
    _state: GameStateSnapshot,
    focus: { zone: ZoneId | null },
  ): void {
    if (!this.techosLayer || !this.mapMeta) return;
    const zone = focus.zone;
    const indoorZone: ZoneId | null = zone && INDOOR_ROOF_ZONES.has(zone) ? zone : null;

    if (indoorZone === this.lastIndoorZone) return;
    this.lastIndoorZone = indoorZone;

    this.techosLayer.forEachTile((tile) => {
      if (tile.index > 0) tile.alpha = 1;
    });

    if (indoorZone) {
      const rect = this.mapMeta.zones.find((z) => z.zoneId === indoorZone);
      if (rect) {
        const ts = this.mapMeta.tileSize;
        const x0 = Math.floor(rect.x / ts);
        const y0 = Math.floor(rect.y / ts);
        const x1 = Math.ceil((rect.x + rect.width) / ts);
        const y1 = Math.ceil((rect.y + rect.height) / ts);
        for (let ty = y0; ty < y1; ty++) {
          for (let tx = x0; tx < x1; tx++) {
            const tile = this.techosLayer.getTileAt(tx, ty);
            if (tile) tile.alpha = 0.15;
          }
        }
      }
    }
  }

  private syncTaskBeacon(state: GameStateSnapshot): void {
    const task = state.self.nightTask;
    const selfAlive = state.players.find((p) => p.id === state.self.playerId)?.alive ?? false;
    const show = state.phase === 'NIGHT' && selfAlive && Boolean(task && !task.completed);
    this.taskBeacon?.setVisible(show);
    this.taskLabel?.setVisible(show);
    if (show && task) {
      this.taskBeacon?.setPosition(task.x, task.y);
      this.taskLabel?.setPosition(task.x, task.y - 18);
    }
  }

  private syncCamera(state: GameStateSnapshot, focus: { x: number; y: number }): void {
    const cam = this.cameras.main;
    if (state.phase === 'NIGHT' || state.phase === 'DUSK') {
      cam.centerOn(focus.x, focus.y);
      return;
    }

    const plaza = this.mapMeta?.zones.find((z) => z.zoneId === 'plaza');
    if (plaza) {
      cam.centerOn(plaza.x + plaza.width / 2, plaza.y + plaza.height / 2);
    }
  }

  private renderLighting(
    state: GameStateSnapshot,
    focus: { x: number; y: number; visionRadius: number; isJailed: boolean },
  ): void {
    if (!this.lightOverlay) return;

    if (state.phase !== 'NIGHT' || (this.debugDisableFog && state.settings.sandboxMode)) {
      this.lightOverlay.setVisible(false);
      return;
    }

    this.ensureLightOverlaySize();
    const cam = this.cameras.main;
    const viewW = cam.width / cam.zoom;
    const viewH = cam.height / cam.zoom;
    const viewLeft = cam.scrollX + (cam.width - viewW) * 0.5;
    const viewTop = cam.scrollY + (cam.height - viewH) * 0.5;

    // Anchor RenderTexture in world space directly covering the zoomed camera viewport
    const rtX = viewLeft - 12;
    const rtY = viewTop - 12;
    this.lightOverlay.setPosition(rtX, rtY);
    this.lightOverlay.setVisible(true);
    this.lightOverlay.clear();

    const darknessColor = state.isFullMoon ? 0x0b1224 : 0x06070d;
    const darknessAlpha = state.isFullMoon ? 0.86 : 0.93;
    this.lightOverlay.fill(darknessColor, darknessAlpha);

    if (focus.isJailed) return;

    // Exact world-to-RenderTexture local coordinates (guaranteed centered on character at any zoom!)
    const localX = focus.x - rtX;
    const localY = focus.y - rtY;

    if (this.lightBrush) {
      const brushScale = (focus.visionRadius * 2) / 256;
      this.lightBrush.setScale(brushScale);
      this.lightOverlay.erase(this.lightBrush, localX, localY);
    }
  }
}
