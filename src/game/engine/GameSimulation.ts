import {
  CIVILIAN_SPRITE_KEYS,
  MAP_LAYOUT_LABELS,
  type CharSpriteKey,
  type CivilianSpriteKey,
  type MapLayoutId,
  type ZoneId,
} from '../../shared/contract.ts';
import {
  extractMapMetadata,
  getFallbackTiledMap,
  getZoneAtPoint,
  isPointWalkable,
  pickRandomMapLayout,
  type MapMetadata,
  type TiledMapJson,
} from '../../shared/mapData.ts';
import type {
  ActiveVfx,
  Aura,
  ChatMessage,
  ClientInput,
  FacingDir,
  GamePhase,
  GameStateSnapshot,
  NightCasualty,
  PublicPlayerView,
  RoleId,
  RoomSettings,
  RosterEntry,
  SoundCue,
  TaskAssignment,
  WinningFaction,
} from '../../shared/types.ts';
import { assignRoles, getRoleDef } from '../roles/index.ts';
import { BotAIController } from './BotAI.ts';

interface SimPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isBot: boolean;
  alive: boolean;
  role: RoleId | null;
  civilianSkin: CivilianSpriteKey;
  x: number;
  y: number;
  dawnStartX: number;
  dawnStartY: number;
  dawnTargetX: number;
  dawnTargetY: number;
  inputDx: number;
  inputDy: number;
  facing: FacingDir;
  moving: boolean;
  isJailed: boolean;
  isRevealedIntendente: boolean;
  convertedByUmbanda: boolean;
  nightWolfHits: number;
  wolfTransformed: boolean;
  wolfCanAttackAt: number;
  wolfRevertAt: number;
  wolfStrikeUsedTonight: boolean;
  lastFootprintAt: number;
  abilityCooldownUntil: number;
  alfaFullMoonUsedTonight: boolean;
  comisarioExecuteUsed: boolean;
  curaHolyWaterUsed: boolean;
  curaPrayedTonight: boolean;
  curaPrayTargets: string[];
  curanderaProtectedId: string | null;
  baqueanoTrackMs: Record<string, number>;
  baqueanoFindings: Array<{
    targetId: string;
    spriteKey: CharSpriteKey;
    aura: Aura;
    nightNumber: number;
  }>;
  umbandaTargetId: string | null;
  umbandaProgressMs: number;
  umbandaHolding: boolean;
  umbandaCompletedTonight: boolean;
  nightTask: TaskAssignment | null;
  taskHolding: boolean;
  notices: Array<{ id: string; text: string; tone: 'info' | 'warn' | 'danger' | 'success'; timestamp: number }>;
}

const DEFAULT_SETTINGS: RoomSettings = {
  gameMode: 'CLASSIC',
  nightDurationSec: 75,
  dayDurationSec: 90,
  startWithFullMoon: false,
  hostPreferredRole: 'RANDOM',
  botCount: 0,
  sandboxMode: false,
  sandboxPauseWin: false,
  botsActive: true,
  botBehavior: 'REALISTIC',
  mapLayout: 'RANDOM',
};

const DUSK_DURATION_MS = 4500;
const DAWN_BLACK_MS = 1000;
const DAWN_WALK_MS = 2800;
const DAWN_TOTAL_MS = DAWN_BLACK_MS + DAWN_WALK_MS;
const BASE_SPEED_PX_PER_SEC = 150;
const WOLF_TRANSFORMED_SPEED = 166;
const WOLF_ATTACK_WARMUP_MS = 10000;
const WOLF_POST_STRIKE_REVERT_MS = 5000;
const UMBANDA_RITUAL_MS = 10000;
const TASK_DURATION_MS = 2500;
const BAQUEANO_REQUIRED_MS = 5000;
const COMISARIO_NIGHT_PICK_WINDOW_MS = 20000;
const COLLISION_RADIUS = 9;
const PUEBLO_TASK_BUILDINGS: ZoneId[] = ['iglesia', 'municipio', 'bar', 'casa_1', 'casa_2', 'casa_3'];

const BOT_NAMES = [
  'Don Raúl', 'Doña Marta', 'El Gaucho', 'Sonia', 'Carlitos',
  'Chiche', 'Estela', 'Pacho', 'Nilda', 'Tito',
  'Graciela', 'Cacho', 'Mirta', 'Beto',
];

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class GameSimulation {
  readonly roomCode: string;
  private mapLayoutId: MapLayoutId;
  private customMaps = new Map<MapLayoutId, TiledMapJson>();
  private mapMeta: MapMetadata;
  private botAI = new BotAIController();
  private players = new Map<string, SimPlayer>();
  private settings: RoomSettings = { ...DEFAULT_SETTINGS };
  private phase: GamePhase = 'LOBBY';
  private phaseStartedAt = 0;
  private phaseEndsAt = 0;
  private nightNumber = 0;
  private isFullMoon = false;
  private tick = 0;
  private now = Date.now();
  private seq = 1;

  private vfx: ActiveVfx[] = [];
  private soundCues: SoundCue[] = [];
  private chats: {
    day: ChatMessage[];
    wolf: ChatMessage[];
    jail: ChatMessage[];
    ghost: ChatMessage[];
    system: ChatMessage[];
  } = { day: [], wolf: [], jail: [], ghost: [], system: [] };

  private dayVotes: Record<string, string> = {};
  private pendingPomberoWhistleTargetId: string | null = null;
  private activePomberoWhistleTargetId: string | null = null;
  private pendingComisarioJailTargetId: string | null = null;
  private activeJailedPlayerId: string | null = null;

  private townTasksCompleted = 0;
  private townTasksTotalAssigned = 0;
  private townTasksQuota = 1;
  private townTasksPenaltyActive = false;
  private excludedTaskBuildings: ZoneId[] = [];

  private nightCasualties: NightCasualty[] = [];
  private ritualState: 'ritual_idle' | 'ritual_progress' | 'ritual_complete' = 'ritual_idle';
  private winner: GameStateSnapshot['winner'] = null;

  constructor(
    roomCode: string,
    customMapJson?: TiledMapJson,
    initialLayoutId?: MapLayoutId,
    customMapsByLayout?: Partial<Record<MapLayoutId, TiledMapJson>>,
  ) {
    this.roomCode = roomCode;
    this.mapLayoutId = initialLayoutId ?? pickRandomMapLayout();
    if (customMapsByLayout) {
      for (const [k, v] of Object.entries(customMapsByLayout)) {
        if (v) this.customMaps.set(k as MapLayoutId, v);
      }
    }
    if (customMapJson) {
      this.customMaps.set(this.mapLayoutId, customMapJson);
    }
    this.mapMeta = extractMapMetadata(
      this.customMaps.get(this.mapLayoutId) ?? getFallbackTiledMap(this.mapLayoutId),
    );
  }

  getMapLayoutId(): MapLayoutId {
    return this.mapLayoutId;
  }

  setMapLayout(layoutId: MapLayoutId): void {
    this.mapLayoutId = layoutId;
    this.mapMeta = extractMapMetadata(
      this.customMaps.get(layoutId) ?? getFallbackTiledMap(layoutId),
    );
  }

  setMapJson(mapJson: TiledMapJson): void {
    this.customMaps.set(this.mapLayoutId, mapJson);
    this.mapMeta = extractMapMetadata(mapJson);
  }

  getMapMetadata(): MapMetadata {
    return this.mapMeta;
  }

  getPhase(): GamePhase {
    return this.phase;
  }

  getPlayerIds(): string[] {
    return Array.from(this.players.keys());
  }

  getHumanPlayerIds(): string[] {
    return Array.from(this.players.values())
      .filter((p) => !p.isBot)
      .map((p) => p.id);
  }

  private nextId(prefix: string): string {
    return `${prefix}_${this.seq++}`;
  }

  addPlayer(id: string, name: string, isHost: boolean, isBot = false): boolean {
    if (this.players.size >= 15) return false;
    if (this.phase !== 'LOBBY' && !this.players.has(id)) return false;

    const skinIndex = this.players.size % CIVILIAN_SPRITE_KEYS.length;
    const gather = this.mapMeta.plazaGathers[this.players.size % this.mapMeta.plazaGathers.length] ?? {
      x: this.mapMeta.widthPx / 2,
      y: this.mapMeta.heightPx / 2,
    };

    this.players.set(id, {
      id,
      name: name.trim().slice(0, 18) || 'Vecino',
      isHost,
      isBot,
      alive: true,
      role: null,
      civilianSkin: CIVILIAN_SPRITE_KEYS[skinIndex],
      x: gather.x,
      y: gather.y,
      dawnStartX: gather.x,
      dawnStartY: gather.y,
      dawnTargetX: gather.x,
      dawnTargetY: gather.y,
      inputDx: 0,
      inputDy: 0,
      facing: 'down',
      moving: false,
      isJailed: false,
      isRevealedIntendente: false,
      convertedByUmbanda: false,
      nightWolfHits: 0,
      wolfTransformed: false,
      wolfCanAttackAt: 0,
      wolfRevertAt: 0,
      wolfStrikeUsedTonight: false,
      lastFootprintAt: 0,
      abilityCooldownUntil: 0,
      alfaFullMoonUsedTonight: false,
      comisarioExecuteUsed: false,
      curaHolyWaterUsed: false,
      curaPrayedTonight: false,
      curaPrayTargets: [],
      curanderaProtectedId: null,
      baqueanoTrackMs: {},
      baqueanoFindings: [],
      umbandaTargetId: null,
      umbandaProgressMs: 0,
      umbandaHolding: false,
      umbandaCompletedTonight: false,
      nightTask: null,
      taskHolding: false,
      notices: [],
    });

    if (!isBot) {
      this.pushSystemChat(`${name.trim() || 'Vecino'} entró a San Jaime.`);
    }
    return true;
  }

  removePlayer(id: string): void {
    const player = this.players.get(id);
    if (!player) return;
    if (this.phase === 'LOBBY') {
      this.players.delete(id);
      this.pushSystemChat(`${player.name} salió de la sala.`);
      if (player.isHost) {
        const nextHuman = Array.from(this.players.values()).find((p) => !p.isBot);
        if (nextHuman) nextHuman.isHost = true;
      }
      return;
    }
    if (player.alive) {
      this.killPlayer(player, 'Abandonó el pueblo');
      this.checkWinCondition();
    }
  }

  private syncBots(desiredBotCount: number): void {
    if (this.phase !== 'LOBBY') return;
    const humans = Array.from(this.players.values()).filter((p) => !p.isBot);
    const maxBots = Math.max(0, 15 - humans.length);
    const target = Math.max(0, Math.min(maxBots, desiredBotCount));
    this.settings.botCount = target;

    const currentBots = Array.from(this.players.values()).filter((p) => p.isBot);
    if (currentBots.length < target) {
      for (let i = currentBots.length; i < target; i++) {
        const botId = `bot_${i + 1}`;
        const botName = `${BOT_NAMES[i % BOT_NAMES.length]} (Bot)`;
        this.addPlayer(botId, botName, false, true);
      }
    } else if (currentBots.length > target) {
      for (let i = currentBots.length - 1; i >= target; i--) {
        this.players.delete(currentBots[i].id);
      }
    }
  }

  private pushSystemChat(text: string): void {
    this.chats.system.push({
      id: this.nextId('sys'),
      channel: 'SYSTEM',
      senderId: 'system',
      senderName: 'San Jaime',
      text,
      timestamp: this.now,
    });
    if (this.chats.system.length > 60) {
      this.chats.system.splice(0, this.chats.system.length - 60);
    }
  }

  private pushNotice(player: SimPlayer, text: string, tone: 'info' | 'warn' | 'danger' | 'success'): void {
    player.notices.push({ id: this.nextId('ntc'), text, tone, timestamp: this.now });
    if (player.notices.length > 10) {
      player.notices.splice(0, player.notices.length - 10);
    }
  }

  private emitVfx(vfx: Omit<ActiveVfx, 'id' | 'createdAt'>): void {
    this.vfx.push({
      ...vfx,
      id: this.nextId('vfx'),
      createdAt: this.now,
    });
  }

  private emitSound(sound: SoundCue['sound'], targetPlayerIds?: string[]): void {
    this.soundCues.push({
      id: this.nextId('snd'),
      sound,
      timestamp: this.now,
      targetPlayerIds,
    });
    if (this.soundCues.length > 25) {
      this.soundCues.splice(0, this.soundCues.length - 25);
    }
  }

  private alivePlayers(): SimPlayer[] {
    return Array.from(this.players.values()).filter((p) => p.alive);
  }

  private aliveWolves(): SimPlayer[] {
    return this.alivePlayers().filter((p) => p.role && getRoleDef(p.role).isWolf && !p.convertedByUmbanda);
  }

  private wolfHitsNeeded(): number {
    const wolves = this.aliveWolves().length;
    return Math.max(1, Math.ceil(wolves / 2));
  }

  private findSafeSpotInZone(zoneId: ZoneId | 'ritual_altar', canEnterComisaria: boolean): { x: number; y: number } {
    if (zoneId === 'ritual_altar') {
      return { x: this.mapMeta.ritualAltar.x, y: this.mapMeta.ritualAltar.y + 24 };
    }
    const zone = this.mapMeta.zones.find((z) => z.zoneId === zoneId);
    if (!zone) return { x: this.mapMeta.widthPx / 2, y: this.mapMeta.heightPx / 2 };

    // Probe interior grid points for a guaranteed walkable tile inside the zone
    const cx = zone.x + zone.width / 2;
    const cy = zone.y + zone.height / 2;
    const allowComisaria = canEnterComisaria || zoneId === 'comisaria';
    for (let radius = 0; radius <= Math.max(zone.width, zone.height) / 2; radius += 16) {
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
        const px = Math.round(cx + Math.cos(angle) * radius);
        const py = Math.round(cy + Math.sin(angle) * radius);
        if (isPointWalkable(this.mapMeta, px, py, allowComisaria, COLLISION_RADIUS)) {
          return { x: px, y: py };
        }
      }
    }
    return { x: cx, y: cy };
  }

  handleInput(playerId: string, input: ClientInput): void {
    const player = this.players.get(playerId);
    if (!player) return;

    switch (input.type) {
      case 'UPDATE_SETTINGS': {
        if (!player.isHost) return;
        const { botCount, ...rest } = input.settings;
        if (this.phase === 'LOBBY') {
          this.settings = { ...this.settings, ...rest };
          if (typeof botCount === 'number') {
            this.syncBots(botCount);
          }
        } else if (this.settings.sandboxMode) {
          // Allow live toggling of botBehavior, botsActive and sandboxPauseWin while testing
          if (rest.botBehavior) {
            this.settings.botBehavior = rest.botBehavior;
            this.settings.botsActive = rest.botBehavior !== 'PASSIVE';
          }
          if (typeof rest.botsActive === 'boolean') {
            this.settings.botsActive = rest.botsActive;
            if (!rest.botBehavior) {
              this.settings.botBehavior = rest.botsActive ? 'REALISTIC' : 'PASSIVE';
            }
          }
          if (typeof rest.sandboxPauseWin === 'boolean') this.settings.sandboxPauseWin = rest.sandboxPauseWin;
        }
        return;
      }

      case 'START_GAME': {
        if (!player.isHost || this.phase !== 'LOBBY') return;
        if (this.players.size < 4) {
          this.pushNotice(player, 'Se necesitan al menos 4 jugadores (puedes agregar bots de prueba).', 'warn');
          return;
        }
        this.settings.sandboxMode = false;
        this.settings.sandboxPauseWin = false;
        this.settings.botBehavior = 'REALISTIC';
        this.settings.botsActive = true;
        this.startMatch(player.id);
        return;
      }

      case 'START_SANDBOX': {
        if (!player.isHost || this.phase !== 'LOBBY') return;
        const humans = Array.from(this.players.values()).filter((p) => !p.isBot).length;
        const neededBots = Math.max(0, 11 - humans);
        this.syncBots(neededBots);
        this.settings.sandboxMode = true;
        this.settings.sandboxPauseWin = true;
        this.settings.botsActive = true;
        // Default in Sandbox: realistic town where bots roam & fight each other without instakilling the tester
        this.settings.botBehavior = 'IGNORE_HOST';
        this.settings.nightDurationSec = 180;
        this.settings.dayDurationSec = 180;
        this.startMatch(player.id);
        this.enterNight();
        this.pushSystemChat(
          'Entorno de Pruebas activo: bots en modo realista (se pelean entre sí sin molestarte). Cambia a "Realistas" en el Panel de Pruebas si quieres que también te persigan.',
        );
        return;
      }

      case 'RETURN_TO_LOBBY': {
        if (!player.isHost) return;
        this.resetToLobby();
        return;
      }

      case 'FORCE_NEXT_PHASE': {
        if (!player.isHost) return;
        if (this.phase === 'DUSK') this.enterNight();
        else if (this.phase === 'NIGHT') this.finishNight();
        else if (this.phase === 'DAWN') this.enterDayMeeting();
        else if (this.phase === 'DAY_MEETING') this.resolveVotesAndAdvance();
        return;
      }

      // --- HOST SANDBOX TESTING COMMANDS ---
      case 'SANDBOX_SET_ROLE': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        const target = this.players.get(input.targetId);
        if (!target) return;
        // Avoid duplicating unique roles like lider_umbanda onto a bot when Host switches to it
        if (input.role === 'lider_umbanda') {
          for (const other of this.players.values()) {
            if (other.id !== target.id && other.isBot && other.role === 'lider_umbanda') {
              other.role = 'pueblerino';
              other.umbandaHolding = false;
              other.umbandaTargetId = null;
              other.umbandaProgressMs = 0;
            }
          }
        }
        target.role = input.role;
        target.abilityCooldownUntil = 0;
        target.curanderaProtectedId = null;
        target.curaPrayedTonight = false;
        target.curaPrayTargets = [];
        target.curaHolyWaterUsed = false;
        target.comisarioExecuteUsed = false;
        target.alfaFullMoonUsedTonight = false;
        target.umbandaCompletedTonight = false;
        target.umbandaProgressMs = 0;
        target.umbandaTargetId = null;
        target.umbandaHolding = false;
        target.wolfTransformed = false;
        target.wolfCanAttackAt = 0;
        target.wolfRevertAt = 0;
        target.wolfStrikeUsedTonight = false;
        // Assign a fresh night task if switching to a Pueblo role during night
        if (getRoleDef(input.role).faction === 'PUEBLO' && !target.nightTask && this.mapMeta.taskPoints.length > 0) {
          const tp = this.mapMeta.taskPoints[Math.floor(Math.random() * this.mapMeta.taskPoints.length)];
          target.nightTask = {
            taskId: tp.taskId ?? 'sandbox_task',
            label: tp.name ?? 'Recado de prueba',
            zoneId: getZoneAtPoint(this.mapMeta, tp.x, tp.y),
            x: tp.x,
            y: tp.y,
            progressMs: 0,
            durationMs: TASK_DURATION_MS,
            completed: false,
          };
        }
        this.pushNotice(player, `Rol cambiado: ${target.name} ahora es ${getRoleDef(input.role).name}.`, 'info');
        return;
      }

      case 'SANDBOX_TELEPORT_ZONE': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        const target = this.players.get(input.targetId);
        if (!target) return;
        const canCom = Boolean(target.role && getRoleDef(target.role).canEnterComisaria);
        const spot = this.findSafeSpotInZone(input.zoneId, canCom);
        target.x = spot.x;
        target.y = spot.y;
        target.isJailed = false;
        if (this.activeJailedPlayerId === target.id) this.activeJailedPlayerId = null;
        return;
      }

      case 'SANDBOX_SWITCH_MAP': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        this.setMapLayout(input.layoutId);
        const spawns = shuffle(this.mapMeta.nightSpawns);
        const tasks = shuffle(this.mapMeta.taskPoints);
        let sIdx = 0;
        let tIdx = 0;
        for (const p of this.players.values()) {
          if (p.alive && !p.isJailed && spawns.length > 0) {
            const sp = spawns[sIdx++ % spawns.length];
            p.x = sp.x;
            p.y = sp.y;
          }
          if (p.nightTask && !p.nightTask.completed && tasks.length > 0) {
            const tp = tasks[tIdx++ % tasks.length];
            p.nightTask = {
              taskId: tp.taskId ?? `task_${tIdx}`,
              label: tp.name ?? 'Completar recado nocturno',
              zoneId: getZoneAtPoint(this.mapMeta, tp.x, tp.y),
              x: tp.x,
              y: tp.y,
              progressMs: 0,
              durationMs: TASK_DURATION_MS,
              completed: false,
            };
          }
        }
        this.pushNotice(
          player,
          `Mapa cambiado a: ${MAP_LAYOUT_LABELS[input.layoutId].name}.`,
          'info',
        );
        return;
      }

      case 'SANDBOX_BRING_PLAYER': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        const target = this.players.get(input.targetId);
        if (!target || target.id === player.id) return;
        const offsets = [
          [42, 0], [-42, 0], [0, 42], [0, -42], [32, 32], [-32, 32],
        ];
        const canCom = Boolean(target.role && getRoleDef(target.role).canEnterComisaria);
        let placed = false;
        for (const [ox, oy] of offsets) {
          if (isPointWalkable(this.mapMeta, player.x + ox, player.y + oy, canCom, COLLISION_RADIUS)) {
            target.x = player.x + ox;
            target.y = player.y + oy;
            placed = true;
            break;
          }
        }
        if (!placed) {
          target.x = player.x;
          target.y = player.y;
        }
        target.isJailed = false;
        if (this.activeJailedPlayerId === target.id) this.activeJailedPlayerId = null;
        this.pushNotice(player, `Trajiste a ${target.name} frente a tu posición.`, 'info');
        return;
      }

      case 'SANDBOX_TOGGLE_ALIVE': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        const target = this.players.get(input.targetId);
        if (!target) return;
        if (target.alive) {
          this.killPlayer(target, 'Eliminado desde Panel de Pruebas');
        } else {
          target.alive = true;
          target.nightWolfHits = 0;
          target.isJailed = false;
          this.pushNotice(target, 'Reviviste desde el Panel de Pruebas.', 'success');
        }
        this.checkWinCondition();
        return;
      }

      case 'SANDBOX_REVIVE_ALL': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        let revived = 0;
        for (const p of this.players.values()) {
          if (!p.alive) {
            p.alive = true;
            revived++;
          }
          p.nightWolfHits = 0;
          p.isJailed = false;
        }
        this.activeJailedPlayerId = null;
        this.pushNotice(
          player,
          revived > 0 ? `Revivieron ${revived} jugador(es). Todos están vivos.` : 'Todos los jugadores ya estaban vivos.',
          'success',
        );
        return;
      }

      case 'SANDBOX_CLEAR_UMBANDA': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        let cleared = 0;
        for (const p of this.players.values()) {
          if (p.convertedByUmbanda) {
            p.convertedByUmbanda = false;
            cleared++;
          }
          p.umbandaProgressMs = 0;
          p.umbandaTargetId = null;
          p.umbandaHolding = false;
          p.umbandaCompletedTonight = false;
        }
        this.ritualState = 'ritual_idle';
        this.pushNotice(player, `Conversiones Umbanda limpiadas (${cleared} liberados).`, 'info');
        return;
      }

      case 'SANDBOX_TOGGLE_FULL_MOON': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        this.isFullMoon = !this.isFullMoon;
        if (this.isFullMoon) {
          for (const p of this.players.values()) p.alfaFullMoonUsedTonight = false;
        }
        this.pushNotice(player, this.isFullMoon ? 'Luna Llena ACTIVADA.' : 'Luna Llena desactivada.', 'info');
        return;
      }

      case 'SANDBOX_RESET_COOLDOWNS': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        for (const p of this.players.values()) {
          p.abilityCooldownUntil = 0;
          p.curanderaProtectedId = null;
          p.curaPrayedTonight = false;
          p.curaPrayTargets = [];
          p.curaHolyWaterUsed = false;
          p.comisarioExecuteUsed = false;
          p.alfaFullMoonUsedTonight = false;
          p.umbandaCompletedTonight = false;
          p.umbandaProgressMs = 0;
          p.umbandaTargetId = null;
          p.umbandaHolding = false;
          p.wolfTransformed = false;
          p.wolfCanAttackAt = 0;
          p.wolfRevertAt = 0;
          p.wolfStrikeUsedTonight = false;
        }
        this.ritualState = 'ritual_idle';
        this.pushNotice(player, 'Cooldowns y usos por noche/partida reiniciados.', 'success');
        return;
      }

      case 'SANDBOX_TOGGLE_CONVERT': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        const target = this.players.get(input.targetId);
        if (!target || target.role === 'lider_umbanda') return;
        target.convertedByUmbanda = !target.convertedByUmbanda;
        this.pushNotice(
          player,
          `${target.name}: ${target.convertedByUmbanda ? 'Convertido a Umbanda' : 'Liberado de Umbanda'}.`,
          'info',
        );
        return;
      }

      case 'SANDBOX_TRIGGER_WOLF_ATTACK_ON': {
        if (!player.isHost || !this.settings.sandboxMode) return;
        const victim = this.players.get(input.targetId);
        if (!victim || !victim.alive) return;
        const wolf = Array.from(this.players.values()).find(
          (p) => p.alive && p.id !== victim.id && p.role && getRoleDef(p.role).isWolf,
        );
        if (!wolf) {
          this.pushNotice(player, 'No hay ningún Lobizón vivo para simular un ataque.', 'warn');
          return;
        }
        wolf.x = victim.x + 28;
        wolf.y = victim.y;
        wolf.abilityCooldownUntil = 0;
        wolf.wolfTransformed = true;
        wolf.wolfCanAttackAt = 0;
        wolf.wolfStrikeUsedTonight = false;
        this.handleWolfAttack(wolf, victim.id, false);
        return;
      }

      case 'MOVE': {
        if (this.phase !== 'NIGHT' || !player.alive || player.isJailed) {
          player.inputDx = 0;
          player.inputDy = 0;
          return;
        }
        const len = Math.hypot(input.dx, input.dy);
        if (len > 0.05) {
          player.inputDx = input.dx / Math.max(1, len);
          player.inputDy = input.dy / Math.max(1, len);
        } else {
          player.inputDx = 0;
          player.inputDy = 0;
        }
        return;
      }

      case 'CHAT': {
        const clean = input.text.trim().slice(0, 220);
        if (!clean) return;
        if (input.channel === 'GHOST') {
          if (player.alive && !this.settings.sandboxMode) return;
          this.chats.ghost.push({
            id: this.nextId('gmsg'),
            channel: 'GHOST',
            senderId: player.id,
            senderName: player.name,
            text: clean,
            timestamp: this.now,
          });
        } else if (input.channel === 'DAY') {
          if (this.phase !== 'DAY_MEETING' && this.phase !== 'LOBBY') return;
          if (!player.alive && this.phase === 'DAY_MEETING') return;
          this.chats.day.push({
            id: this.nextId('msg'),
            channel: 'DAY',
            senderId: player.id,
            senderName: player.name,
            text: clean,
            timestamp: this.now,
          });
        } else if (input.channel === 'WOLF') {
          if (!player.alive || !player.role || !getRoleDef(player.role).isWolf) return;
          if (this.phase !== 'NIGHT' && this.phase !== 'DUSK') return;
          this.chats.wolf.push({
            id: this.nextId('wmsg'),
            channel: 'WOLF',
            senderId: player.id,
            senderName: player.name,
            text: clean,
            timestamp: this.now,
          });
        } else if (input.channel === 'JAIL') {
          if (this.phase !== 'NIGHT' || !player.alive || !this.activeJailedPlayerId) return;
          const isComisario = player.role === 'comisario';
          const isPrisoner = player.id === this.activeJailedPlayerId;
          if (!isComisario && !isPrisoner) return;
          this.chats.jail.push({
            id: this.nextId('jmsg'),
            channel: 'JAIL',
            senderId: player.id,
            senderName: isComisario ? 'Comisario' : player.name,
            text: clean,
            timestamp: this.now,
          });
        }
        return;
      }

      case 'VOTE': {
        if (this.phase !== 'DAY_MEETING' || !player.alive) return;
        if (input.targetId !== 'SKIP') {
          const target = this.players.get(input.targetId);
          if (!target || !target.alive) return;
        }
        this.dayVotes[player.id] = input.targetId;
        const aliveHumansAndBots = this.alivePlayers();
        if (aliveHumansAndBots.every((p) => Boolean(this.dayVotes[p.id]))) {
          this.resolveVotesAndAdvance();
        }
        return;
      }

      case 'TASK_INTERACT': {
        if (this.phase !== 'NIGHT' || !player.alive || player.isJailed) {
          player.taskHolding = false;
          return;
        }
        player.taskHolding = input.holding;
        return;
      }

      case 'WOLF_TRANSFORM': {
        this.handleWolfTransform(player);
        return;
      }

      case 'WOLF_ATTACK': {
        this.handleWolfAttack(player, input.targetId, Boolean(input.useFullMoonKill));
        return;
      }

      case 'POMBERO_WHISTLE': {
        if (this.phase !== 'DAY_MEETING' || !player.alive || player.role !== 'pombero') return;
        if (this.aliveWolves().length <= 1) {
          this.pushNotice(player, 'Eres el último Lobizón vivo: perdiste el poder del silbido.', 'warn');
          return;
        }
        const target = this.players.get(input.targetId);
        if (!target || !target.alive || target.id === player.id) return;
        this.pendingPomberoWhistleTargetId = target.id;
        this.pushNotice(player, `Silbarás a ${target.name} al anochecer.`, 'info');
        return;
      }

      case 'COMISARIO_JAIL': {
        if (!player.alive || player.role !== 'comisario') return;
        const target = this.players.get(input.targetId);
        if (!target || !target.alive || target.id === player.id) return;

        if (this.phase === 'DAY_MEETING') {
          this.pendingComisarioJailTargetId = target.id;
          this.pushNotice(player, `${target.name} será encarcelado al caer la noche.`, 'info');
        } else if (
          this.phase === 'NIGHT' &&
          !this.activeJailedPlayerId &&
          (this.settings.sandboxMode || this.now - this.phaseStartedAt <= COMISARIO_NIGHT_PICK_WINDOW_MS)
        ) {
          this.jailPlayerNow(player, target);
        }
        return;
      }

      case 'COMISARIO_EXECUTE': {
        if (this.phase !== 'NIGHT' || !player.alive || player.role !== 'comisario') return;
        if (player.comisarioExecuteUsed || !this.activeJailedPlayerId) return;
        const prisoner = this.players.get(this.activeJailedPlayerId);
        if (!prisoner || !prisoner.alive) return;

        player.comisarioExecuteUsed = true;
        prisoner.isJailed = false;
        this.activeJailedPlayerId = null;
        this.killPlayer(prisoner, 'Ejecutado en la Comisaría');
        this.pushNotice(player, `Ejecutaste a ${prisoner.name} en la celda.`, 'danger');
        this.pushNotice(prisoner, 'El Comisario decidió ejecutarte esta noche.', 'danger');
        this.checkWinCondition();
        return;
      }

      case 'CURANDERA_PROTECT': {
        if (this.phase !== 'NIGHT' || !player.alive || player.isJailed || player.role !== 'curandera') return;
        if (player.curanderaProtectedId) {
          this.pushNotice(player, 'Ya aplicaste yuyos protectores esta noche.', 'warn');
          return;
        }
        const target = this.resolveNearbyTarget(player, input.targetId, 76);
        if (!target) {
          this.pushNotice(player, 'Acércate más a un vecino para aplicar los yuyos.', 'warn');
          return;
        }
        player.curanderaProtectedId = target.id;
        player.abilityCooldownUntil = this.now + 4000;
        this.pushNotice(player, 'Aplicaste yuyos protectores sobre esa persona.', 'success');
        this.pushNotice(target, 'Sientes el aroma a yuyos protectores de la Curandera.', 'success');
        return;
      }

      case 'INTENDENTE_REVEAL': {
        if (this.phase !== 'DAY_MEETING' || !player.alive || player.role !== 'intendente') return;
        if (player.isRevealedIntendente) return;
        player.isRevealedIntendente = true;
        this.emitVfx({
          key: 'vfx_sello_intendente',
          anim: 'reveal',
          x: player.x,
          y: player.y - 12,
          expiresAt: this.now + 1600,
          targetPlayerId: player.id,
        });
        this.pushSystemChat(`${player.name} se reveló como el INTENDENTE de San Jaime. Su voto ahora vale x2.`);
        return;
      }

      case 'CURA_HOLY_WATER': {
        if (this.phase !== 'DAY_MEETING' || !player.alive || player.role !== 'cura') return;
        if (player.curaHolyWaterUsed) return;
        const target = this.players.get(input.targetId);
        if (!target || !target.alive || target.id === player.id) return;

        player.curaHolyWaterUsed = true;
        this.emitVfx({
          key: 'vfx_agua_bendita',
          anim: 'splash',
          x: target.x,
          y: target.y,
          expiresAt: this.now + 1800,
          targetPlayerId: target.id,
        });
        this.emitSound('holy_water');

        const isDarkness = Boolean(target.role && getRoleDef(target.role).faction === 'LOBIZONES');
        if (isDarkness) {
          this.killPlayer(target, 'Alcanzado por agua bendita del Cura');
          this.pushSystemChat(`El Cura arrojó agua bendita sobre ${target.name}. La criatura de la oscuridad ardió al instante.`);
        } else {
          this.killPlayer(player, 'Falleció tras arrojar agua bendita a un inocente');
          this.pushSystemChat(`El Cura arrojó agua bendita sobre ${target.name}, pero era inocente. El Cura cayó desplomado.`);
        }
        this.checkWinCondition();
        return;
      }

      case 'CURA_PRAY': {
        if (this.phase !== 'NIGHT' || !player.alive || player.isJailed || player.role !== 'cura') return;
        if (player.curaPrayedTonight) return;
        const inChurch = getZoneAtPoint(this.mapMeta, player.x, player.y) === 'iglesia';
        const maxTargets = inChurch ? 2 : 1;
        const uniqueTargets = Array.from(new Set(input.targetIds)).slice(0, maxTargets);
        if (uniqueTargets.length === 0) return;

        player.curaPrayedTonight = true;
        player.curaPrayTargets = uniqueTargets;
        let freedCount = 0;

        for (const tid of uniqueTargets) {
          const target = this.players.get(tid);
          if (!target || !target.alive) continue;
          if (target.role === 'lider_umbanda') continue;
          if (target.convertedByUmbanda) {
            target.convertedByUmbanda = false;
            freedCount++;
            this.emitVfx({
              key: 'vfx_rezo_cura',
              anim: 'pray',
              x: target.x,
              y: target.y,
              expiresAt: this.now + 1400,
              targetPlayerId: target.id,
            });
            this.pushNotice(target, 'Las plegarias del Cura te liberaron de la influencia Umbanda.', 'success');
          }
        }

        if (freedCount > 0) {
          this.pushNotice(player, `Tus plegarias desconvirtieron a ${freedCount} alma(s) atada(s) al ritual.`, 'success');
        } else {
          this.pushNotice(
            player,
            inChurch
              ? 'Rezaste desde la Iglesia por 2 vecinos.'
              : 'Rezaste por 1 vecino durante la noche.',
            'info',
          );
        }
        return;
      }

      case 'PRIMO_ATTACK': {
        if (this.phase !== 'NIGHT' || !player.alive || player.isJailed || player.role !== 'primo_juan') return;
        if (this.now < player.abilityCooldownUntil) return;
        const target = this.resolveNearbyTarget(player, input.targetId, 64);
        if (!target) {
          this.pushNotice(player, 'No hay nadie a distancia de puñalada.', 'warn');
          return;
        }
        player.abilityCooldownUntil = this.now + 10000;
        this.emitVfx({
          key: 'vfx_punalada_primo',
          anim: 'stab',
          x: target.x,
          y: target.y,
          expiresAt: this.now + 550,
        });
        this.emitSound('primo_strike', [player.id, target.id]);
        this.killPlayer(target, 'Emboscado en la oscuridad');
        this.pushNotice(player, 'Eliminaste a tu presa en silencio.', 'success');
        this.checkWinCondition();
        return;
      }

      case 'UMBANDA_SELECT_TARGET': {
        if (this.phase !== 'NIGHT' || !player.alive || player.isJailed || player.role !== 'lider_umbanda') return;
        if (player.umbandaCompletedTonight) return;
        const target = this.players.get(input.targetId);
        if (!target || !target.alive || target.id === player.id || target.convertedByUmbanda) return;
        if (player.umbandaTargetId !== target.id) {
          player.umbandaTargetId = target.id;
          player.umbandaProgressMs = 0;
        }
        this.pushNotice(player, `Objetivo del ritual fijado: ${target.name}. Mantén el botón en el altar (10 s).`, 'info');
        return;
      }

      case 'UMBANDA_HOLD': {
        if (this.phase !== 'NIGHT' || !player.alive || player.isJailed || player.role !== 'lider_umbanda') {
          player.umbandaHolding = false;
          return;
        }
        player.umbandaHolding = input.holding;
        return;
      }
    }
  }

  private resolveNearbyTarget(
    actor: SimPlayer,
    preferredId: string | undefined,
    maxRange: number,
    excludeWolves = false,
  ): SimPlayer | null {
    const isValid = (other: SimPlayer) => {
      if (!other.alive || other.isJailed || other.id === actor.id) return false;
      if (excludeWolves && other.role && getRoleDef(other.role).isWolf && !other.convertedByUmbanda) return false;
      return dist(actor.x, actor.y, other.x, other.y) <= maxRange;
    };

    if (preferredId) {
      const target = this.players.get(preferredId);
      return target && isValid(target) ? target : null;
    }

    let closest: SimPlayer | null = null;
    let closestDist = maxRange;
    for (const other of this.players.values()) {
      if (!isValid(other)) continue;
      const d = dist(actor.x, actor.y, other.x, other.y);
      if (d <= closestDist) {
        closestDist = d;
        closest = other;
      }
    }
    return closest;
  }

  private computeInRangeTarget(player: SimPlayer): string | null {
    if (this.phase !== 'NIGHT' || !player.alive || player.isJailed || !player.role) return null;
    const roleDef = getRoleDef(player.role);
    if (roleDef.isWolf) {
      return this.resolveNearbyTarget(player, undefined, 72, true)?.id ?? null;
    }
    if (player.role === 'curandera' && !player.curanderaProtectedId) {
      return this.resolveNearbyTarget(player, undefined, 76, false)?.id ?? null;
    }
    if (player.role === 'primo_juan') {
      return this.resolveNearbyTarget(player, undefined, 64, false)?.id ?? null;
    }
    return null;
  }

  private leavesFootprints(role: RoleId | null): boolean {
    return role === 'lobizon' || role === 'lobizon_alfa';
  }

  private handleWolfTransform(wolf: SimPlayer): void {
    if (this.phase !== 'NIGHT' || !wolf.alive || wolf.isJailed || !wolf.role) return;
    const roleDef = getRoleDef(wolf.role);
    if (!roleDef.isWolf) return;
    if (wolf.wolfStrikeUsedTonight) {
      this.pushNotice(wolf, 'Ya usaste tu zarpazo de esta noche.', 'warn');
      return;
    }
    if (wolf.wolfTransformed) return;

    // Can transform from ANYWHERE on the map; 10s warmup before being able to strike!
    wolf.wolfTransformed = true;
    wolf.wolfCanAttackAt = this.now + WOLF_ATTACK_WARMUP_MS;
    wolf.wolfRevertAt = 0;
    this.emitVfx({
      key: 'vfx_transformacion_lobizon',
      anim: 'morph',
      x: wolf.x,
      y: wolf.y,
      expiresAt: this.now + 650,
      targetPlayerId: wolf.id,
    });
    if (this.leavesFootprints(wolf.role)) {
      this.spawnFootprint(wolf.x, wolf.y);
    }
    this.pushNotice(wolf, 'Te transformaste. Espera 10 s para habilitar tu zarpazo.', 'info');
  }

  private handleWolfAttack(attacker: SimPlayer, targetId: string | undefined, useFullMoonKill: boolean): void {
    if (this.phase !== 'NIGHT' || !attacker.alive || attacker.isJailed || !attacker.role) return;
    const roleDef = getRoleDef(attacker.role);
    if (!roleDef.isWolf) return;

    if (attacker.wolfStrikeUsedTonight) {
      this.pushNotice(attacker, 'Solo puedes dar 1 zarpazo por noche.', 'warn');
      return;
    }
    if (!attacker.wolfTransformed) {
      this.pushNotice(attacker, 'Primero debes transformarte (desde cualquier lugar) y esperar 10 s.', 'warn');
      return;
    }
    if (this.now < attacker.wolfCanAttackAt) {
      const waitSec = Math.ceil((attacker.wolfCanAttackAt - this.now) / 1000);
      this.pushNotice(attacker, `Aún preparándote para atacar (${waitSec}s).`, 'warn');
      return;
    }

    const target = this.resolveNearbyTarget(attacker, targetId, 72, true);
    if (!target) {
      this.pushNotice(attacker, 'No hay víctimas cerca para atacar.', 'warn');
      return;
    }

    const canUseFullMoon =
      useFullMoonKill &&
      attacker.role === 'lobizon_alfa' &&
      this.isFullMoon &&
      !attacker.alfaFullMoonUsedTonight;

    // Consume the 1 strike of the night and stay transformed for 5 more seconds before reverting to fixed human skin
    attacker.wolfStrikeUsedTonight = true;
    attacker.wolfRevertAt = this.now + WOLF_POST_STRIKE_REVERT_MS;
    if (this.leavesFootprints(attacker.role)) {
      this.spawnFootprint(attacker.x, attacker.y);
    }
    this.emitSound('wolf_strike');

    // Primo Juan immunity
    if (target.role && getRoleDef(target.role).immuneToWolfAttacks) {
      this.pushNotice(attacker, 'Tu ataque no le hizo ni un rasguño a esa figura.', 'warn');
      this.pushNotice(target, 'Un Lobizón intentó atacarte, pero eres inmune.', 'info');
      return;
    }

    // Curandera protection
    const protector = Array.from(this.players.values()).find(
      (p) => p.alive && p.role === 'curandera' && p.curanderaProtectedId === target.id,
    );
    if (protector) {
      this.emitVfx({
        key: 'vfx_aura_curandera',
        anim: 'protect',
        x: target.x,
        y: target.y,
        expiresAt: this.now + 3500,
        targetPlayerId: target.id,
      });
      this.emitSound('curandera_save');
      this.pushNotice(attacker, 'Un aura de yuyos repelió tu ataque. Perdiste el golpe.', 'warn');
      this.pushNotice(target, 'Los yuyos de la Curandera te salvaron de un ataque de Lobizón.', 'success');
      this.pushNotice(protector, 'Tus yuyos protegieron con éxito a un vecino esta noche.', 'success');
      return;
    }

    const needed = this.wolfHitsNeeded();
    if (canUseFullMoon) {
      attacker.alfaFullMoonUsedTonight = true;
      target.nightWolfHits = needed;
      this.emitVfx({
        key: 'vfx_furia_luna_llena',
        anim: 'burst',
        x: target.x,
        y: target.y,
        expiresAt: this.now + 900,
      });
      this.killPlayer(target, 'Desgarrado en noche de Luna Llena');
      this.pushNotice(attacker, 'Furia de Luna Llena: acabaste con la presa de un golpe.', 'success');
    } else {
      this.emitVfx({
        key: 'vfx_zarpazo',
        anim: 'slash',
        x: target.x,
        y: target.y,
        expiresAt: this.now + 550,
      });
      const dmg = attacker.role === 'lobizon_alfa' ? 2 : 1;
      target.nightWolfHits += dmg;
      if (target.nightWolfHits >= needed) {
        this.killPlayer(target, 'Atacado por Lobizones durante la noche');
        this.pushNotice(attacker, 'Golpe fatal: la presa cayó.', 'success');
      } else {
        this.pushNotice(
          attacker,
          `Heriste a la presa (${target.nightWolfHits}/${needed} golpes coordinados).`,
          'info',
        );
        this.pushNotice(target, 'Sentiste un zarpazo en la oscuridad. Huye antes del siguiente golpe.', 'danger');
      }
    }

    this.checkWinCondition();
  }

  private spawnFootprint(x: number, y: number): void {
    this.emitVfx({
      key: 'vfx_huellas',
      anim: 'step',
      x,
      y,
      expiresAt: this.now + 14000,
    });
  }

  private killPlayer(player: SimPlayer, reason: string): void {
    if (!player.alive) return;
    player.alive = false;
    player.moving = false;
    player.inputDx = 0;
    player.inputDy = 0;
    player.isJailed = false;
    player.taskHolding = false;
    player.umbandaHolding = false;

    if (this.activeJailedPlayerId === player.id) {
      this.activeJailedPlayerId = null;
    }

    if (this.phase === 'NIGHT' || this.phase === 'DUSK') {
      this.nightCasualties.push({
        playerId: player.id,
        playerName: player.name,
        reason,
      });
    }

    if (player.role === 'lider_umbanda') {
      const convertedFollowers = Array.from(this.players.values()).filter(
        (p) => p.alive && p.convertedByUmbanda && p.id !== player.id,
      );
      for (const follower of convertedFollowers) {
        this.emitVfx({
          key: 'vfx_cadena_umbanda',
          anim: 'break',
          x: follower.x,
          y: follower.y,
          expiresAt: this.now + 1100,
        });
        this.pushNotice(follower, 'El Líder Umbanda murió y su vínculo te arrastró con él.', 'danger');
        this.killPlayer(follower, 'Cayó al morir el Líder Umbanda');
      }
    }
  }

  private jailPlayerNow(comisario: SimPlayer, target: SimPlayer): void {
    target.isJailed = true;
    target.moving = false;
    target.inputDx = 0;
    target.inputDy = 0;
    target.taskHolding = false;
    target.umbandaHolding = false;
    this.activeJailedPlayerId = target.id;
    this.chats.jail = [];
    this.emitSound('jail_lock', [comisario.id, target.id]);
    this.pushNotice(comisario, `Encarcelaste a ${target.name}. Chat privado habilitado.`, 'info');
    this.pushNotice(target, 'El Comisario te encarceló esta noche. No puedes moverte ni usar habilidades.', 'warn');
  }

  private startMatch(hostId: string): void {
    this.botAI.reset();
    // Pick 1 of the 3 map dispositions randomly (or use Host's explicit choice) on every match start
    const chosenLayout: MapLayoutId =
      this.settings.mapLayout === 'RANDOM' ? pickRandomMapLayout() : this.settings.mapLayout;
    this.setMapLayout(chosenLayout);

    const ids = Array.from(this.players.keys());
    const rolesMap = assignRoles(ids, hostId, this.settings.hostPreferredRole);

    for (const p of this.players.values()) {
      p.alive = true;
      p.role = rolesMap[p.id];
      p.isJailed = false;
      p.isRevealedIntendente = false;
      p.convertedByUmbanda = false;
      p.nightWolfHits = 0;
      p.wolfTransformed = false;
      p.wolfCanAttackAt = 0;
      p.wolfRevertAt = 0;
      p.wolfStrikeUsedTonight = false;
      p.abilityCooldownUntil = 0;
      p.alfaFullMoonUsedTonight = false;
      p.comisarioExecuteUsed = false;
      p.curaHolyWaterUsed = false;
      p.curaPrayedTonight = false;
      p.curaPrayTargets = [];
      p.curanderaProtectedId = null;
      p.baqueanoTrackMs = {};
      p.baqueanoFindings = [];
      p.umbandaTargetId = null;
      p.umbandaProgressMs = 0;
      p.umbandaHolding = false;
      p.umbandaCompletedTonight = false;
      p.nightTask = null;
      p.taskHolding = false;
      p.notices = [];
    }

    this.chats = { day: [], wolf: [], jail: [], ghost: [], system: [] };
    this.vfx = [];
    this.soundCues = [];
    this.dayVotes = {};
    this.pendingPomberoWhistleTargetId = null;
    this.activePomberoWhistleTargetId = null;
    this.pendingComisarioJailTargetId = null;
    this.activeJailedPlayerId = null;
    this.townTasksPenaltyActive = false;
    this.winner = null;

    this.nightNumber = this.settings.startWithFullMoon ? 3 : 1;
    this.isFullMoon = this.nightNumber % 3 === 0;

    this.pushSystemChat(
      `Mapa sorteado: ${MAP_LAYOUT_LABELS[this.mapLayoutId].name}. Comienza la partida en modo ${this.settings.gameMode === 'CLASSIC' ? 'Clásico' : 'Presencial'}.`,
    );
    this.enterDusk();
  }

  private resetToLobby(): void {
    this.phase = 'LOBBY';
    this.nightNumber = 0;
    this.isFullMoon = false;
    this.winner = null;
    this.vfx = [];
    this.dayVotes = {};
    this.activeJailedPlayerId = null;
    this.pendingComisarioJailTargetId = null;
    this.pendingPomberoWhistleTargetId = null;
    this.activePomberoWhistleTargetId = null;
    this.townTasksPenaltyActive = false;
    this.ritualState = 'ritual_idle';
    this.settings.sandboxMode = false;
    this.settings.sandboxPauseWin = false;

    let i = 0;
    for (const p of this.players.values()) {
      p.alive = true;
      p.role = null;
      p.isJailed = false;
      p.isRevealedIntendente = false;
      p.convertedByUmbanda = false;
      p.nightTask = null;
      p.notices = [];
      const gather = this.mapMeta.plazaGathers[i % this.mapMeta.plazaGathers.length];
      if (gather) {
        p.x = gather.x;
        p.y = gather.y;
      }
      i++;
    }
  }

  private enterDusk(): void {
    this.phase = 'DUSK';
    this.phaseStartedAt = this.now;
    this.phaseEndsAt = this.now + DUSK_DURATION_MS;
    this.nightCasualties = [];
    this.vfx = [];
    this.chats.wolf = [];
    this.chats.jail = [];
    this.ritualState = 'ritual_idle';

    const pombero = Array.from(this.players.values()).find(
      (p) => p.alive && p.role === 'pombero',
    );
    if (pombero && this.aliveWolves().length > 1 && this.pendingPomberoWhistleTargetId) {
      const target = this.players.get(this.pendingPomberoWhistleTargetId);
      if (target && target.alive) {
        this.activePomberoWhistleTargetId = target.id;
        this.emitSound('pombero_whistle');
        this.pushNotice(target, 'Escuchaste un silbido helado al caer la tarde...', 'warn');
      } else {
        this.activePomberoWhistleTargetId = null;
      }
    } else {
      this.activePomberoWhistleTargetId = null;
    }
    this.pendingPomberoWhistleTargetId = null;

    this.activeJailedPlayerId = null;
    const comisario = Array.from(this.players.values()).find(
      (p) => p.alive && p.role === 'comisario',
    );
    if (comisario && this.pendingComisarioJailTargetId) {
      const target = this.players.get(this.pendingComisarioJailTargetId);
      if (target && target.alive) {
        this.jailPlayerNow(comisario, target);
      }
    }
    this.pendingComisarioJailTargetId = null;

    const shuffledSpawns = shuffle(this.mapMeta.nightSpawns);
    // Rule: ALWAYS exclude 3 buildings from having tasks each night so players don't blindly sweep every building
    this.excludedTaskBuildings = shuffle(PUEBLO_TASK_BUILDINGS).slice(0, 3);
    const excludedSet = new Set<ZoneId>(this.excludedTaskBuildings);
    const eligibleTaskPoints = this.mapMeta.taskPoints.filter((tp) => {
      const z = getZoneAtPoint(this.mapMeta, tp.x, tp.y);
      return !(z && excludedSet.has(z));
    });
    const shuffledTasks = shuffle(eligibleTaskPoints.length > 0 ? eligibleTaskPoints : this.mapMeta.taskPoints);
    let spawnIdx = 0;
    let taskIdx = 0;
    let puebloCount = 0;

    for (const p of this.players.values()) {
      p.inputDx = 0;
      p.inputDy = 0;
      p.moving = false;
      p.nightWolfHits = 0;
      p.wolfTransformed = false;
      p.wolfCanAttackAt = 0;
      p.wolfRevertAt = 0;
      p.wolfStrikeUsedTonight = false;
      p.abilityCooldownUntil = 0;
      p.alfaFullMoonUsedTonight = false;
      p.curaPrayedTonight = false;
      p.curaPrayTargets = [];
      p.curanderaProtectedId = null;
      p.baqueanoTrackMs = {};
      p.umbandaTargetId = null;
      p.umbandaProgressMs = 0;
      p.umbandaHolding = false;
      p.umbandaCompletedTonight = false;
      p.taskHolding = false;
      p.nightTask = null;

      if (!p.alive) continue;

      if (!p.isJailed && shuffledSpawns.length > 0) {
        const sp = shuffledSpawns[spawnIdx % shuffledSpawns.length];
        spawnIdx++;
        p.x = sp.x;
        p.y = sp.y;
      }

      if (p.role && getRoleDef(p.role).faction === 'PUEBLO' && !p.isJailed && shuffledTasks.length > 0) {
        puebloCount++;
        const tp = shuffledTasks[taskIdx % shuffledTasks.length];
        taskIdx++;
        p.nightTask = {
          taskId: tp.taskId ?? `task_${taskIdx}`,
          label: tp.name ?? 'Completar recado nocturno',
          zoneId: getZoneAtPoint(this.mapMeta, tp.x, tp.y),
          x: tp.x,
          y: tp.y,
          progressMs: 0,
          durationMs: TASK_DURATION_MS,
          completed: false,
        };
      }
    }

    this.townTasksCompleted = 0;
    this.townTasksTotalAssigned = puebloCount;
    this.townTasksQuota = Math.max(1, Math.ceil(puebloCount * 0.6));
  }

  private enterNight(): void {
    this.phase = 'NIGHT';
    this.phaseStartedAt = this.now;
    const extraPenaltyMs = this.townTasksPenaltyActive ? 15000 : 0;
    this.phaseEndsAt = this.now + this.settings.nightDurationSec * 1000 + extraPenaltyMs;
  }

  private finishNight(): void {
    this.townTasksPenaltyActive = this.townTasksCompleted < this.townTasksQuota;

    if (this.activeJailedPlayerId) {
      const prisoner = this.players.get(this.activeJailedPlayerId);
      if (prisoner) prisoner.isJailed = false;
      this.activeJailedPlayerId = null;
    }

    for (const p of this.players.values()) {
      p.inputDx = 0;
      p.inputDy = 0;
      p.moving = false;
      p.taskHolding = false;
      p.umbandaHolding = false;
      p.wolfTransformed = false;
      p.wolfCanAttackAt = 0;
      p.wolfRevertAt = 0;
      p.wolfStrikeUsedTonight = false;
    }

    if (this.checkWinCondition()) return;
    this.enterDawn();
  }

  private enterDawn(): void {
    this.phase = 'DAWN';
    this.phaseStartedAt = this.now;
    this.phaseEndsAt = this.now + DAWN_TOTAL_MS;
    this.emitSound('dawn_bell');

    const gathers = this.mapMeta.plazaGathers;
    const plazaZone = this.mapMeta.zones.find((z) => z.zoneId === 'plaza');
    const plazaCenterX = plazaZone ? plazaZone.x + plazaZone.width / 2 : this.mapMeta.widthPx / 2;
    const plazaCenterY = plazaZone ? plazaZone.y + plazaZone.height / 2 : this.mapMeta.heightPx / 2;

    let idx = 0;
    for (const p of this.players.values()) {
      // Keep p.civilianSkin FIXED for the entire match (never re-roll human appearance!)
      const target = gathers[idx % gathers.length] ?? { x: plazaCenterX, y: plazaCenterY };
      idx++;

      const angle = Math.atan2(target.y - plazaCenterY, target.x - plazaCenterX);
      const startDist = 175;
      p.dawnStartX = Math.round(plazaCenterX + Math.cos(angle) * startDist);
      p.dawnStartY = Math.round(plazaCenterY + Math.sin(angle) * startDist);
      p.dawnTargetX = target.x;
      p.dawnTargetY = target.y;

      if (p.alive) {
        p.x = p.dawnStartX;
        p.y = p.dawnStartY;
      } else {
        p.x = target.x;
        p.y = target.y;
      }
    }
  }

  private enterDayMeeting(): void {
    this.phase = 'DAY_MEETING';
    this.phaseStartedAt = this.now;
    this.phaseEndsAt = this.now + this.settings.dayDurationSec * 1000;
    this.dayVotes = {};
    this.chats.day = [];

    for (const p of this.players.values()) {
      p.moving = false;
      if (p.alive) {
        p.x = p.dawnTargetX;
        p.y = p.dawnTargetY;
        p.facing = 'down';
      }
    }

    if (this.nightCasualties.length === 0) {
      this.pushSystemChat(`Amanece tras la Noche ${this.nightNumber}. Nadie murió esta noche.`);
    } else {
      const names = this.nightCasualties.map((c) => c.playerName).join(', ');
      this.pushSystemChat(`Amanece tras la Noche ${this.nightNumber}. Hallaron sin vida a: ${names}.`);
    }

    if (this.townTasksPenaltyActive) {
      this.pushSystemChat('El Pueblo no alcanzó el cupo de recados nocturnos: la próxima noche será más oscura y extensa.');
    }
  }

  private resolveVotesAndAdvance(): void {
    const tally = new Map<string, number>();
    let skipVotes = 0;

    for (const [voterId, targetId] of Object.entries(this.dayVotes)) {
      const voter = this.players.get(voterId);
      if (!voter || !voter.alive) continue;
      const weight = voter.role === 'intendente' && voter.isRevealedIntendente ? 2 : 1;
      if (targetId === 'SKIP') {
        skipVotes += weight;
      } else {
        tally.set(targetId, (tally.get(targetId) ?? 0) + weight);
      }
    }

    let topId: string | null = null;
    let topVotes = skipVotes;
    let tie = false;

    for (const [candidateId, votes] of tally.entries()) {
      if (votes > topVotes) {
        topVotes = votes;
        topId = candidateId;
        tie = false;
      } else if (votes === topVotes) {
        tie = true;
      }
    }

    if (topId && !tie) {
      const condemned = this.players.get(topId);
      if (condemned && condemned.alive) {
        this.killPlayer(condemned, 'Linchado por votación en la Plaza');
        this.pushSystemChat(`El pueblo decidió linchar a ${condemned.name} (${topVotes} votos).`);
      }
    } else {
      this.pushSystemChat('No hubo mayoría en la votación. Nadie fue linchado hoy.');
    }

    if (this.checkWinCondition()) return;

    this.nightNumber += 1;
    this.isFullMoon = this.nightNumber % 3 === 0;
    this.enterDusk();
  }

  private checkWinCondition(): boolean {
    if (this.phase === 'LOBBY' || this.phase === 'GAME_OVER') return false;
    if (this.settings.sandboxMode && this.settings.sandboxPauseWin) return false;

    const alive = this.alivePlayers();
    const aliveWolves = alive.filter((p) => p.role && getRoleDef(p.role).isWolf && !p.convertedByUmbanda);
    const alivePrimo = alive.filter((p) => p.role === 'primo_juan' && !p.convertedByUmbanda);
    const aliveUmbanda = alive.filter((p) => p.role === 'lider_umbanda' || p.convertedByUmbanda);

    const finish = (faction: WinningFaction, reason: string) => {
      this.phase = 'GAME_OVER';
      this.phaseStartedAt = this.now;
      this.phaseEndsAt = this.now;
      this.winner = {
        faction,
        reason,
        survivors: alive.map((p) => p.name),
      };
      this.pushSystemChat(`FIN DE LA PARTIDA: ${reason}`);
      return true;
    };

    if (alive.length === 0) {
      return finish('PUEBLO', 'No quedó nadie en pie en San Jaime.');
    }

    if (aliveWolves.length === 0 && alivePrimo.length === 0 && aliveUmbanda.length === 0) {
      return finish('PUEBLO', 'El Pueblo eliminó todas las amenazas de San Jaime.');
    }

    if (alivePrimo.length > 0 && alive.length <= 2 && aliveUmbanda.length === 0) {
      return finish('PRIMO_JUAN', 'Primo Juan dominó la noche como último cazador en pie.');
    }

    const aliveCura = alive.filter((p) => p.role === 'cura' && !p.convertedByUmbanda);

    if (
      aliveUmbanda.length > 0 &&
      (aliveUmbanda.length === alive.length ||
        (aliveUmbanda.length > alive.length - aliveUmbanda.length &&
          aliveWolves.length === 0 &&
          alivePrimo.length === 0 &&
          aliveCura.length === 0))
    ) {
      return finish('UMBANDA', 'La secta del Líder Umbanda tomó el control de San Jaime.');
    }

    if (aliveWolves.length > 0 && aliveWolves.length >= alive.length - aliveWolves.length && alivePrimo.length === 0) {
      return finish('LOBIZONES', 'Los Lobizones superaron al pueblo y dominan San Jaime.');
    }

    return false;
  }

  private makeBotBridge() {
    return {
      wolfTransform: (botId: string) =>
        this.handleInput(botId, { type: 'WOLF_TRANSFORM' }),
      wolfAttack: (botId: string, targetId: string, useFullMoon: boolean) =>
        this.handleInput(botId, { type: 'WOLF_ATTACK', targetId, useFullMoonKill: useFullMoon }),
      primoAttack: (botId: string, targetId: string) =>
        this.handleInput(botId, { type: 'PRIMO_ATTACK', targetId }),
      curanderaProtect: (botId: string, targetId: string) =>
        this.handleInput(botId, { type: 'CURANDERA_PROTECT', targetId }),
      curaPray: (botId: string, targetIds: string[]) =>
        this.handleInput(botId, { type: 'CURA_PRAY', targetIds }),
      umbandaSelectTarget: (botId: string, targetId: string) =>
        this.handleInput(botId, { type: 'UMBANDA_SELECT_TARGET', targetId }),
      pomberoWhistle: (botId: string, targetId: string) =>
        this.handleInput(botId, { type: 'POMBERO_WHISTLE', targetId }),
      comisarioJail: (botId: string, targetId: string) =>
        this.handleInput(botId, { type: 'COMISARIO_JAIL', targetId }),
      intendenteReveal: (botId: string) =>
        this.handleInput(botId, { type: 'INTENDENTE_REVEAL' }),
      vote: (botId: string, targetId: string | 'SKIP') =>
        this.handleInput(botId, { type: 'VOTE', targetId }),
    };
  }

  step(dtMs: number, nowOverride?: number): void {
    this.now = nowOverride ?? Date.now();
    this.tick++;

    this.vfx = this.vfx.filter((v) => v.expiresAt > this.now);

    if (this.phase === 'DUSK') {
      if (this.now >= this.phaseEndsAt) {
        this.enterNight();
      }
      return;
    }

    if (this.phase === 'NIGHT') {
      const all = Array.from(this.players.values());
      const bots = all.filter((p) => p.isBot);
      const effectiveBehavior = this.settings.botsActive ? this.settings.botBehavior : 'PASSIVE';
      this.botAI.stepNight(
        bots,
        all,
        this.mapMeta,
        this.now,
        this.now - this.phaseStartedAt,
        this.isFullMoon,
        effectiveBehavior,
        this.makeBotBridge(),
      );
      this.stepMovementAndAbilities(dtMs);
      if (this.now >= this.phaseEndsAt) {
        this.finishNight();
      }
      return;
    }

    if (this.phase === 'DAWN') {
      const elapsed = this.now - this.phaseStartedAt;
      if (elapsed >= DAWN_BLACK_MS) {
        const t = Math.min(1, (elapsed - DAWN_BLACK_MS) / DAWN_WALK_MS);
        for (const p of this.players.values()) {
          if (!p.alive) continue;
          const prevX = p.x;
          const prevY = p.y;
          p.x = p.dawnStartX + (p.dawnTargetX - p.dawnStartX) * t;
          p.y = p.dawnStartY + (p.dawnTargetY - p.dawnStartY) * t;
          p.moving = t < 1;
          this.updateFacing(p, p.x - prevX, p.y - prevY);
        }
      }
      if (this.now >= this.phaseEndsAt) {
        this.enterDayMeeting();
      }
      return;
    }

    if (this.phase === 'DAY_MEETING') {
      const all = Array.from(this.players.values());
      const bots = all.filter((p) => p.isBot);
      const effectiveBehavior = this.settings.botsActive ? this.settings.botBehavior : 'PASSIVE';
      this.botAI.stepDay(
        bots,
        all,
        this.dayVotes,
        this.now - this.phaseStartedAt,
        effectiveBehavior,
        this.makeBotBridge(),
      );
      if (this.now >= this.phaseEndsAt) {
        this.resolveVotesAndAdvance();
      }
    }
  }

  private updateFacing(p: SimPlayer, dx: number, dy: number): void {
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      p.facing = dx > 0 ? 'right' : 'left';
    } else {
      p.facing = dy > 0 ? 'down' : 'up';
    }
  }

  private stepMovementAndAbilities(dtMs: number): void {
    const dtSec = dtMs / 1000;
    let ritualHoldingActive = false;
    let ritualCompletedAny = false;

    for (const p of this.players.values()) {
      if (!p.alive || p.isJailed || !p.role) continue;
      const roleDef = getRoleDef(p.role);
      // Auto-revert wolf back to their permanent human civilian skin 5 seconds after landing their strike
      if (roleDef.isWolf && p.wolfTransformed && p.wolfRevertAt > 0 && this.now >= p.wolfRevertAt) {
        p.wolfTransformed = false;
        p.wolfRevertAt = 0;
      }
      const isTransformed = roleDef.isWolf && p.wolfTransformed;
      const speed = isTransformed ? WOLF_TRANSFORMED_SPEED : BASE_SPEED_PX_PER_SEC;

      // Smooth X/Y sliding collision + anti-stuck escape if already overlapping
      if (Math.abs(p.inputDx) > 0.01 || Math.abs(p.inputDy) > 0.01) {
        const currentlyStuck = !isPointWalkable(this.mapMeta, p.x, p.y, roleDef.canEnterComisaria, COLLISION_RADIUS);
        const nextX = p.x + p.inputDx * speed * dtSec;
        const nextY = p.y + p.inputDy * speed * dtSec;
        let moved = false;

        if (currentlyStuck || isPointWalkable(this.mapMeta, nextX, p.y, roleDef.canEnterComisaria, COLLISION_RADIUS)) {
          p.x = Math.max(24, Math.min(this.mapMeta.widthPx - 24, nextX));
          moved = true;
        }
        if (currentlyStuck || isPointWalkable(this.mapMeta, p.x, nextY, roleDef.canEnterComisaria, COLLISION_RADIUS)) {
          p.y = Math.max(24, Math.min(this.mapMeta.heightPx - 24, nextY));
          moved = true;
        }
        p.moving = moved;
        this.updateFacing(p, p.inputDx, p.inputDy);

        // ONLY Lobizon and Lobizon Alfa leave footprints (NOT Pombero!)
        if (isTransformed && this.leavesFootprints(p.role) && moved && this.now - p.lastFootprintAt >= 420) {
          p.lastFootprintAt = this.now;
          this.spawnFootprint(p.x, p.y);
        }
      } else {
        p.moving = false;
      }

      // Nocturnal Errand (Pueblo)
      if (p.nightTask && !p.nightTask.completed) {
        const nearTask = dist(p.x, p.y, p.nightTask.x, p.nightTask.y) <= 64;
        if (!nearTask) {
          p.taskHolding = false;
          p.nightTask.working = false;
        } else if (p.taskHolding) {
          p.nightTask.working = true;
          p.nightTask.progressMs += dtMs;
          if (p.nightTask.progressMs >= p.nightTask.durationMs) {
            p.nightTask.progressMs = p.nightTask.durationMs;
            p.nightTask.completed = true;
            p.nightTask.working = false;
            p.taskHolding = false;
            this.townTasksCompleted++;
            this.emitSound('task_done', [p.id]);
            this.pushNotice(p, `Recado completado: ${p.nightTask.label}.`, 'success');
          }
        } else {
          p.nightTask.working = false;
        }
      }

      // Baqueano passive aura tracking (5s accumulated within visionRadius)
      if (p.role === 'baqueano') {
        const vision = this.getEffectiveVisionRadius(p);
        for (const other of this.players.values()) {
          if (!other.alive || other.isJailed || other.id === p.id || !other.role) continue;
          if (dist(p.x, p.y, other.x, other.y) <= vision) {
            const prev = p.baqueanoTrackMs[other.id] ?? 0;
            const next = Math.min(BAQUEANO_REQUIRED_MS, prev + dtMs);
            p.baqueanoTrackMs[other.id] = next;

            if (prev < BAQUEANO_REQUIRED_MS && next >= BAQUEANO_REQUIRED_MS) {
              const effectiveAura: Aura =
                other.id === this.activePomberoWhistleTargetId
                  ? 'MALA'
                  : getRoleDef(other.role).aura;
              const alreadyLogged = p.baqueanoFindings.some(
                (f) => f.targetId === other.id && f.nightNumber === this.nightNumber,
              );
              if (!alreadyLogged) {
                p.baqueanoFindings.push({
                  targetId: other.id,
                  spriteKey: this.getVisibleNightSprite(other),
                  aura: effectiveAura,
                  nightNumber: this.nightNumber,
                });
                this.pushNotice(p, `Rastreo completado: aura detectada ${effectiveAura}.`, 'info');
              }
            }
          }
        }
      }

      // Lider Umbanda ritual hold (10s accumulated, NEVER resets on release; max 1 conversion per night)
      if (p.role === 'lider_umbanda') {
        if (p.umbandaCompletedTonight) {
          p.umbandaHolding = false;
          ritualCompletedAny = true;
        } else {
          const atAltar = dist(p.x, p.y, this.mapMeta.ritualAltar.x, this.mapMeta.ritualAltar.y) <= 72;
          if (!atAltar || p.moving) {
            p.umbandaHolding = false;
          }
          const target = p.umbandaTargetId ? this.players.get(p.umbandaTargetId) : null;
          if (
            p.umbandaHolding &&
            atAltar &&
            !p.moving &&
            target &&
            target.alive &&
            !target.isJailed &&
            target.role !== 'lider_umbanda' &&
            !target.convertedByUmbanda
          ) {
            ritualHoldingActive = true;
            p.umbandaProgressMs = Math.min(UMBANDA_RITUAL_MS, p.umbandaProgressMs + dtMs);
            if (p.umbandaProgressMs >= UMBANDA_RITUAL_MS) {
              p.umbandaCompletedTonight = true;
              p.umbandaHolding = false;
              p.umbandaTargetId = null;
              target.convertedByUmbanda = true;
              ritualCompletedAny = true;
              this.emitSound('ritual_complete');
              this.pushNotice(p, `Ritual completado: ${target.name} ahora pertenece a la secta Umbanda.`, 'success');
              this.pushNotice(
                target,
                'Fuiste convertido a la secta Umbanda. Ganas junto al Líder, pero desconoces su identidad.',
                'warn',
              );
              this.checkWinCondition();
            }
          }
        }
      }
    }

    this.ritualState = ritualCompletedAny
      ? 'ritual_complete'
      : ritualHoldingActive
        ? 'ritual_progress'
        : 'ritual_idle';
  }

  private getEffectiveVisionRadius(player: SimPlayer): number {
    if (!player.role) return 165;
    const base = getRoleDef(player.role).visionRadius;
    if (this.townTasksPenaltyActive && getRoleDef(player.role).faction === 'PUEBLO') {
      return Math.max(105, base - 32);
    }
    return base;
  }

  private getVisibleNightSprite(player: SimPlayer): CharSpriteKey {
    if (!player.role) return player.civilianSkin;
    const roleDef = getRoleDef(player.role);
    if (roleDef.isWolf) {
      return player.wolfTransformed ? roleDef.nightSkinKey : player.civilianSkin;
    }
    if (player.role === 'pueblerino') {
      return player.civilianSkin;
    }
    return roleDef.nightSkinKey;
  }

  getSnapshotFor(viewerId: string): GameStateSnapshot {
    const viewer = this.players.get(viewerId);
    const viewerRole = viewer?.role ?? null;
    const viewerAlive = viewer?.alive ?? true;
    const viewerIsSandboxHost = Boolean(viewer?.isHost && this.settings.sandboxMode);
    const viewerIsWolf = Boolean(viewerRole && getRoleDef(viewerRole).isWolf);
    const viewerIsComisario = viewerRole === 'comisario';
    const viewerIsBaqueano = viewerRole === 'baqueano';
    const viewerIsLiderUmbanda = viewerRole === 'lider_umbanda';
    const viewerIsPrisoner = viewerId === this.activeJailedPlayerId;
    const revealAllRoles = this.phase === 'GAME_OVER' || viewerIsSandboxHost;

    // Who is currently protected by Curandera (only surfaced in Sandbox roster)
    const curandera = Array.from(this.players.values()).find((p) => p.alive && p.role === 'curandera');
    const protectedId = curandera?.curanderaProtectedId ?? null;

    const roster: RosterEntry[] = Array.from(this.players.values()).map((p) => {
      const isSelf = p.id === viewerId;
      const pIsWolf = Boolean(p.role && getRoleDef(p.role).isWolf);
      const canKnowRole = revealAllRoles || isSelf || (viewerIsWolf && pIsWolf);
      return {
        id: p.id,
        name: p.name,
        alive: p.alive,
        isHost: p.isHost,
        isBot: p.isBot,
        isJailed: p.isJailed,
        isRevealedIntendente: p.isRevealedIntendente,
        knownRole: canKnowRole ? (p.role ?? undefined) : undefined,
        convertedByUmbanda:
          viewerIsSandboxHost || (viewerIsLiderUmbanda && p.convertedByUmbanda) || (isSelf && p.convertedByUmbanda)
            ? p.convertedByUmbanda
            : undefined,
        protectedByCurandera: viewerIsSandboxHost ? p.id === protectedId : undefined,
        wolfHits: viewerIsSandboxHost || viewerIsWolf ? p.nightWolfHits : undefined,
      };
    });

    const playersView: PublicPlayerView[] = Array.from(this.players.values()).map((p) => {
      const isSelf = p.id === viewerId;
      const pIsWolf = Boolean(p.role && getRoleDef(p.role).isWolf);
      const isNightLike = this.phase === 'NIGHT' || this.phase === 'DUSK';
      const spriteKey: CharSpriteKey = isNightLike
        ? this.getVisibleNightSprite(p)
        : p.civilianSkin;

      const knownRole: RoleId | undefined =
        revealAllRoles || isSelf || (viewerIsWolf && pIsWolf)
          ? (p.role ?? undefined)
          : undefined;

      const allyTag: PublicPlayerView['allyTag'] =
        !isSelf && viewerIsWolf && pIsWolf
          ? 'LOBIZON'
          : !isSelf && viewerIsLiderUmbanda && p.convertedByUmbanda
            ? 'CONVERTIDO'
            : undefined;

      let revealedAura: Aura | undefined;
      let baqueanoProgress: number | undefined;
      if (viewer && viewerIsBaqueano && isNightLike && !isSelf) {
        const finding = viewer.baqueanoFindings.find(
          (f) => f.targetId === p.id && f.nightNumber === this.nightNumber,
        );
        if (finding) {
          revealedAura = finding.aura;
        }
        const trackedMs = viewer.baqueanoTrackMs[p.id] ?? 0;
        if (trackedMs > 0) {
          baqueanoProgress = Math.min(1, trackedMs / BAQUEANO_REQUIRED_MS);
        }
      }

      const showSpectatorOrSandboxLabel = !viewerAlive || viewerIsSandboxHost;

      return {
        id: p.id,
        name: isNightLike && !isSelf && !viewerIsWolf && !showSpectatorOrSandboxLabel ? '???' : p.name,
        isHost: p.isHost,
        isBot: p.isBot,
        alive: p.alive,
        x: p.x,
        y: p.y,
        facing: p.facing,
        moving: p.moving,
        spriteKey,
        civilianSkin: p.civilianSkin,
        showName: !isNightLike || (viewerIsWolf && pIsWolf) || showSpectatorOrSandboxLabel,
        isJailed: p.isJailed,
        isRevealedIntendente: p.isRevealedIntendente,
        isTransformedWolf: pIsWolf && p.wolfTransformed,
        knownRole,
        allyTag,
        revealedAura,
        baqueanoProgress,
        wolfHits: (viewerIsWolf || viewerIsSandboxHost) && this.phase === 'NIGHT' ? p.nightWolfHits : undefined,
        votedFor: this.phase === 'DAY_MEETING' ? (this.dayVotes[p.id] ?? null) : undefined,
        voteWeight: p.role === 'intendente' && p.isRevealedIntendente ? 2 : 1,
        zoneId: isSelf || !isNightLike || showSpectatorOrSandboxLabel ? getZoneAtPoint(this.mapMeta, p.x, p.y) : undefined,
      };
    });

    const viewerZone = viewer ? getZoneAtPoint(this.mapMeta, viewer.x, viewer.y) : null;
    const atAltar = Boolean(
      viewer && dist(viewer.x, viewer.y, this.mapMeta.ritualAltar.x, this.mapMeta.ritualAltar.y) <= 72,
    );

    const visibleSounds = this.soundCues.filter(
      (s) => !s.targetPlayerIds || s.targetPlayerIds.includes(viewerId),
    );

    return {
      tick: this.tick,
      serverTime: this.now,
      roomCode: this.roomCode,
      mapLayoutId: this.mapLayoutId,
      phase: this.phase,
      phaseEndsAt: this.phaseEndsAt,
      nightNumber: this.nightNumber,
      isFullMoon: this.isFullMoon,
      settings: { ...this.settings },
      roster,
      players: playersView,
      self: {
        playerId: viewerId,
        role: viewerRole,
        convertedByUmbanda: viewer?.convertedByUmbanda ?? false,
        currentZone: viewerZone,
        visionRadius: viewer ? this.getEffectiveVisionRadius(viewer) : 165,
        abilityCooldownUntil: viewer?.abilityCooldownUntil ?? 0,
        wolfHitsNeeded: this.wolfHitsNeeded(),
        wolfTransformed: Boolean(viewer?.wolfTransformed),
        wolfCanAttackAt: viewer?.wolfCanAttackAt ?? 0,
        wolfRevertAt: viewer?.wolfRevertAt ?? 0,
        wolfStrikeUsedTonight: Boolean(viewer?.wolfStrikeUsedTonight),
        alfaFullMoonReady: Boolean(
          viewerRole === 'lobizon_alfa' && this.isFullMoon && !viewer?.alfaFullMoonUsedTonight,
        ),
        pomberoWhistleTargetId:
          viewerRole === 'pombero' ? this.pendingPomberoWhistleTargetId : null,
        pomberoCanWhistle: viewerRole === 'pombero' && this.aliveWolves().length > 1,
        jailedPlayerId:
          viewerIsComisario || viewerIsPrisoner
            ? (this.activeJailedPlayerId ?? this.pendingComisarioJailTargetId)
            : null,
        comisarioExecuteUsed: viewer?.comisarioExecuteUsed ?? false,
        comisarioCanPickJailNow: Boolean(
          viewerIsComisario &&
            this.phase === 'NIGHT' &&
            !this.activeJailedPlayerId &&
            (this.settings.sandboxMode || this.now - this.phaseStartedAt <= COMISARIO_NIGHT_PICK_WINDOW_MS),
        ),
        curanderaProtectedId: viewer?.curanderaProtectedId ?? null,
        curaHolyWaterUsed: viewer?.curaHolyWaterUsed ?? false,
        curaPrayTargets: viewer?.curaPrayTargets ?? [],
        curaMaxPrayTargets: viewerZone === 'iglesia' ? 2 : 1,
        baqueanoFindings: viewer?.baqueanoFindings ?? [],
        umbandaTargetId: viewer?.umbandaTargetId ?? null,
        umbandaProgressMs: viewer?.umbandaProgressMs ?? 0,
        umbandaDurationMs: UMBANDA_RITUAL_MS,
        umbandaCompletedTonight: viewer?.umbandaCompletedTonight ?? false,
        umbandaAtAltar: atAltar,
        umbandaHolding: viewer?.umbandaHolding ?? false,
        inRangeTargetId: viewer ? this.computeInRangeTarget(viewer) : null,
        nightTask: viewer?.nightTask ?? null,
        notices: viewer?.notices ?? [],
      },
      vfx: this.vfx,
      soundCues: visibleSounds,
      chats: {
        day: this.chats.day,
        wolf: viewerIsWolf || viewerIsSandboxHost ? this.chats.wolf : [],
        jail: viewerIsComisario || viewerIsPrisoner || viewerIsSandboxHost ? this.chats.jail : [],
        ghost: !viewerAlive || viewerIsSandboxHost ? this.chats.ghost : [],
        system: this.chats.system,
      },
      townTasks: {
        completed: this.townTasksCompleted,
        totalAssigned: this.townTasksTotalAssigned,
        quota: this.townTasksQuota,
        penaltyActive: this.townTasksPenaltyActive,
        excludedBuildings: [...this.excludedTaskBuildings],
      },
      nightSummary: {
        casualties: this.phase === 'DAY_MEETING' || this.phase === 'DAWN' ? this.nightCasualties : [],
        announcedAtDawn: this.phase === 'DAY_MEETING',
      },
      ritualAltar: {
        x: this.mapMeta.ritualAltar.x,
        y: this.mapMeta.ritualAltar.y,
        state: this.ritualState,
      },
      dayVotes: this.phase === 'DAY_MEETING' ? { ...this.dayVotes } : {},
      winner: this.winner,
    };
  }
}
