import type { CharSpriteKey, CivilianSpriteKey, MapLayoutId, VfxSpriteKey, ZoneId } from './contract.ts';

export type GamePhase = 'LOBBY' | 'DUSK' | 'NIGHT' | 'DAWN' | 'DAY_MEETING' | 'GAME_OVER';
export type GameMode = 'CLASSIC' | 'PRESENCIAL';
export type Faction = 'LOBIZONES' | 'PUEBLO' | 'INDEPENDIENTES';
export type Aura = 'BUENA' | 'MALA' | 'DESCONOCIDA';
export type WinningFaction = 'PUEBLO' | 'LOBIZONES' | 'PRIMO_JUAN' | 'UMBANDA';

export type RoleId =
  | 'lobizon'
  | 'lobizon_alfa'
  | 'pombero'
  | 'pueblerino'
  | 'comisario'
  | 'curandera'
  | 'baqueano'
  | 'intendente'
  | 'cura'
  | 'primo_juan'
  | 'lider_umbanda';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export type BotBehaviorMode = 'REALISTIC' | 'IGNORE_HOST' | 'PASSIVE';

export interface RoomSettings {
  gameMode: GameMode;
  nightDurationSec: number;
  dayDurationSec: number;
  startWithFullMoon: boolean;
  hostPreferredRole: RoleId | 'RANDOM';
  botCount: number;
  /** Enables live Sandbox / Role Testing tools for the Host. */
  sandboxMode: boolean;
  /** In Sandbox mode, prevents automatic GAME_OVER so tester can keep experimenting. */
  sandboxPauseWin: boolean;
  /** Controls whether bots play realistically, ignore the Host while fighting each other, or stand still. */
  botsActive: boolean;
  botBehavior: BotBehaviorMode;
  /** Map layout selection: 'RANDOM' picks 1 of the 3 dispositions automatically on match start. */
  mapLayout: MapLayoutId | 'RANDOM';
}

export interface ChatMessage {
  id: string;
  channel: 'DAY' | 'WOLF' | 'JAIL' | 'SYSTEM' | 'GHOST';
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface ActiveVfx {
  id: string;
  key: VfxSpriteKey;
  anim: string;
  x: number;
  y: number;
  createdAt: number;
  expiresAt: number;
  targetPlayerId?: string;
}

export interface SoundCue {
  id: string;
  sound:
    | 'pombero_whistle'
    | 'wolf_strike'
    | 'curandera_save'
    | 'holy_water'
    | 'ritual_complete'
    | 'dawn_bell'
    | 'task_done'
    | 'jail_lock'
    | 'primo_strike';
  timestamp: number;
  targetPlayerIds?: string[];
}

export interface TaskAssignment {
  taskId: string;
  label: string;
  zoneId: ZoneId | null;
  x: number;
  y: number;
  progressMs: number;
  durationMs: number;
  completed: boolean;
  /** True while the player is actively holding interaction on this task (drives map sprite animation). */
  working?: boolean;
}

export interface NightCasualty {
  playerId: string;
  playerName: string;
  reason: string;
}

/**
 * Real player identity entry (no coordinates) used for role target selection modals,
 * voting lists, and spectator selection without leaking map positions at night.
 */
export interface RosterEntry {
  id: string;
  name: string;
  alive: boolean;
  isHost: boolean;
  isBot: boolean;
  isJailed: boolean;
  isRevealedIntendente: boolean;
  /** Populated in Sandbox mode, Game Over, or when viewer is allowed to know. */
  knownRole?: RoleId;
  convertedByUmbanda?: boolean;
  protectedByCurandera?: boolean;
  wolfHits?: number;
}

export interface PublicPlayerView {
  id: string;
  name: string;
  isHost: boolean;
  isBot: boolean;
  alive: boolean;
  x: number;
  y: number;
  facing: FacingDir;
  moving: boolean;
  spriteKey: CharSpriteKey;
  civilianSkin: CivilianSpriteKey;
  showName: boolean;
  isJailed: boolean;
  isRevealedIntendente: boolean;
  isTransformedWolf: boolean;
  /** Only populated when viewer is allowed to know (self, fellow wolf, game over, dead spectator, sandbox). */
  knownRole?: RoleId;
  /** Only populated for fellow Lobizones or Umbanda leader. */
  allyTag?: 'LOBIZON' | 'CONVERTIDO';
  /** Only populated for Baqueano after 5s accumulated sight. */
  revealedAura?: Aura;
  /** Baqueano live tracking progress 0..1 when looking at this player. */
  baqueanoProgress?: number;
  /** Only visible to Lobizones (or Sandbox/Spectator) during night. */
  wolfHits?: number;
  /** Visible during DAY_MEETING voting. */
  votedFor?: string | null;
  voteWeight?: number;
  /** Current map zone (only for self, day, or spectator). */
  zoneId?: ZoneId | null;
}

export interface SelfPrivateState {
  playerId: string;
  role: RoleId | null;
  convertedByUmbanda: boolean;
  currentZone: ZoneId | null;
  visionRadius: number;
  abilityCooldownUntil: number;
  wolfHitsNeeded: number;
  /** Wolf voluntary transformation state: can transform anywhere -> 10s warmup -> 1 strike/night -> 5s post-strike. */
  wolfTransformed: boolean;
  wolfCanAttackAt: number;
  wolfRevertAt: number;
  wolfStrikeUsedTonight: boolean;
  alfaFullMoonReady: boolean;
  pomberoWhistleTargetId: string | null;
  pomberoCanWhistle: boolean;
  jailedPlayerId: string | null;
  comisarioExecuteUsed: boolean;
  comisarioCanPickJailNow: boolean;
  curanderaProtectedId: string | null;
  curaHolyWaterUsed: boolean;
  curaPrayTargets: string[];
  curaMaxPrayTargets: number;
  baqueanoFindings: Array<{
    targetId: string;
    spriteKey: CharSpriteKey;
    aura: Aura;
    nightNumber: number;
  }>;
  umbandaTargetId: string | null;
  umbandaProgressMs: number;
  umbandaDurationMs: number;
  umbandaCompletedTonight: boolean;
  umbandaAtAltar: boolean;
  umbandaHolding: boolean;
  /** Closest valid melee/ability target currently in range (for HUD feedback & ring). */
  inRangeTargetId: string | null;
  nightTask: TaskAssignment | null;
  notices: Array<{ id: string; text: string; tone: 'info' | 'warn' | 'danger' | 'success'; timestamp: number }>;
}

export interface GameStateSnapshot {
  tick: number;
  serverTime: number;
  roomCode: string;
  mapLayoutId: MapLayoutId;
  phase: GamePhase;
  phaseEndsAt: number;
  nightNumber: number;
  isFullMoon: boolean;
  settings: RoomSettings;
  roster: RosterEntry[];
  players: PublicPlayerView[];
  self: SelfPrivateState;
  vfx: ActiveVfx[];
  soundCues: SoundCue[];
  chats: {
    day: ChatMessage[];
    wolf: ChatMessage[];
    jail: ChatMessage[];
    ghost: ChatMessage[];
    system: ChatMessage[];
  };
  townTasks: {
    completed: number;
    totalAssigned: number;
    quota: number;
    penaltyActive: boolean;
    excludedBuildings: ZoneId[];
  };
  nightSummary: {
    casualties: NightCasualty[];
    announcedAtDawn: boolean;
  };
  ritualAltar: {
    x: number;
    y: number;
    state: 'ritual_idle' | 'ritual_progress' | 'ritual_complete';
  };
  dayVotes: Record<string, string>;
  winner: {
    faction: WinningFaction;
    reason: string;
    survivors: string[];
  } | null;
}

export type ClientInput =
  | { type: 'MOVE'; dx: number; dy: number }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<RoomSettings> }
  | { type: 'START_GAME' }
  | { type: 'START_SANDBOX' }
  | { type: 'RETURN_TO_LOBBY' }
  | { type: 'CHAT'; channel: 'DAY' | 'WOLF' | 'JAIL' | 'GHOST'; text: string }
  | { type: 'VOTE'; targetId: string | 'SKIP' }
  | { type: 'TASK_INTERACT'; holding: boolean }
  | { type: 'WOLF_TRANSFORM' }
  | { type: 'WOLF_ATTACK'; targetId?: string; useFullMoonKill?: boolean }
  | { type: 'POMBERO_WHISTLE'; targetId: string }
  | { type: 'COMISARIO_JAIL'; targetId: string }
  | { type: 'COMISARIO_EXECUTE' }
  | { type: 'CURANDERA_PROTECT'; targetId?: string }
  | { type: 'INTENDENTE_REVEAL' }
  | { type: 'CURA_HOLY_WATER'; targetId: string }
  | { type: 'CURA_PRAY'; targetIds: string[] }
  | { type: 'PRIMO_ATTACK'; targetId?: string }
  | { type: 'UMBANDA_SELECT_TARGET'; targetId: string }
  | { type: 'UMBANDA_HOLD'; holding: boolean }
  | { type: 'FORCE_NEXT_PHASE' }
  // Host-only Sandbox Testing Commands (ignored unless settings.sandboxMode === true)
  | { type: 'SANDBOX_SET_ROLE'; targetId: string; role: RoleId }
  | { type: 'SANDBOX_TELEPORT_ZONE'; targetId: string; zoneId: ZoneId | 'ritual_altar' }
  | { type: 'SANDBOX_SWITCH_MAP'; layoutId: MapLayoutId }
  | { type: 'SANDBOX_BRING_PLAYER'; targetId: string }
  | { type: 'SANDBOX_TOGGLE_ALIVE'; targetId: string }
  | { type: 'SANDBOX_REVIVE_ALL' }
  | { type: 'SANDBOX_CLEAR_UMBANDA' }
  | { type: 'SANDBOX_TOGGLE_FULL_MOON' }
  | { type: 'SANDBOX_RESET_COOLDOWNS' }
  | { type: 'SANDBOX_TOGGLE_CONVERT'; targetId: string }
  | { type: 'SANDBOX_TRIGGER_WOLF_ATTACK_ON'; targetId: string };

export interface RoomJoinPayload {
  roomCode: string;
  playerId: string;
  isHost: boolean;
  lanUrls?: string[];
}
