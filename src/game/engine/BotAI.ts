import { hasLineOfSight, isPointWalkable, type MapMetadata } from '../../shared/mapData.ts';
import type { BotBehaviorMode, RoleId } from '../../shared/types.ts';
import { getRoleDef } from '../roles/index.ts';

export interface BotEntityView {
  id: string;
  isHost: boolean;
  isBot: boolean;
  alive: boolean;
  isJailed: boolean;
  role: RoleId | null;
  x: number;
  y: number;
  inputDx: number;
  inputDy: number;
  abilityCooldownUntil: number;
  curanderaProtectedId: string | null;
  curaPrayedTonight: boolean;
  isRevealedIntendente: boolean;
  convertedByUmbanda: boolean;
  alfaFullMoonUsedTonight: boolean;
  umbandaTargetId: string | null;
  umbandaCompletedTonight: boolean;
  umbandaHolding: boolean;
  taskHolding: boolean;
  nightTask: { x: number; y: number; completed: boolean } | null;
  wolfTransformed: boolean;
  wolfCanAttackAt: number;
  wolfRevertAt: number;
  wolfStrikeUsedTonight: boolean;
}

export interface BotActionsBridge {
  wolfTransform: (botId: string) => void;
  wolfAttack: (botId: string, targetId: string, useFullMoon: boolean) => void;
  primoAttack: (botId: string, targetId: string) => void;
  curanderaProtect: (botId: string, targetId: string) => void;
  curaPray: (botId: string, targetIds: string[]) => void;
  umbandaSelectTarget: (botId: string, targetId: string) => void;
  pomberoWhistle: (botId: string, targetId: string) => void;
  comisarioJail: (botId: string, targetId: string) => void;
  intendenteReveal: (botId: string) => void;
  vote: (botId: string, targetId: string | 'SKIP') => void;
}

interface BotMemory {
  wanderX: number;
  wanderY: number;
  retargetAt: number;
  pauseUntil: number;
  stuckCounter: number;
  lastX: number;
  lastY: number;
  avoidAngleOffset: number;
  /** Target currently being stalked/chased, and timestamp when bot entered melee range (reaction windup). */
  chaseTargetId: string | null;
  meleeLockSince: number;
  /** Extra human-like pacing cooldown between bot attacks so nights aren't instant bloodbaths. */
  nextAiAttackAt: number;
  /** Brief retreat window after striking so transformed wolves behave like players hiding identity. */
  retreatUntil: number;
}

const NIGHT_START_GRACE_MS = 8000;
const MELEE_WINDUP_MS = 750;
const BOT_WOLF_PACING_CD_MS = 19000;
const BOT_PRIMO_PACING_CD_MS = 17000;
const PATROL_SPEED_MULT = 0.72;
const CHASE_SPEED_MULT = 0.86;
const FLEE_SPEED_MULT = 0.88;

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Realistic human-paced Bot AI:
 * - 8s night-start grace period (bots patrol naturally before hunting).
 * - True line-of-sight + realistic vision range (no wall-hack chasing across buildings).
 * - Slightly slower chase speed (0.86x) + 750ms melee reaction windup so players can react and escape.
 * - Wolves retreat briefly after transforming to mimic hiding identity.
 * - Supports REALISTIC, IGNORE_HOST (alive town that doesn't harass Sandbox tester), and PASSIVE modes.
 */
export class BotAIController {
  private memories = new Map<string, BotMemory>();

  reset(): void {
    this.memories.clear();
  }

  private getMem(bot: BotEntityView, meta: MapMetadata, now: number): BotMemory {
    let mem = this.memories.get(bot.id);
    if (!mem) {
      const sp = meta.nightSpawns[Math.floor(Math.random() * meta.nightSpawns.length)] ?? {
        x: meta.widthPx / 2,
        y: meta.heightPx / 2,
      };
      mem = {
        wanderX: sp.x,
        wanderY: sp.y,
        retargetAt: now + 3500 + Math.random() * 4500,
        pauseUntil: 0,
        stuckCounter: 0,
        lastX: bot.x,
        lastY: bot.y,
        avoidAngleOffset: Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2,
        chaseTargetId: null,
        meleeLockSince: 0,
        nextAiAttackAt: 0,
        retreatUntil: 0,
      };
      this.memories.set(bot.id, mem);
    }
    return mem;
  }

  private steerToward(
    bot: BotEntityView,
    tx: number,
    ty: number,
    meta: MapMetadata,
    mem: BotMemory,
    canEnterComisaria: boolean,
  ): { dx: number; dy: number } {
    const baseAngle = Math.atan2(ty - bot.y, tx - bot.x);
    const probeDist = 22;

    if (dist(bot.x, bot.y, mem.lastX, mem.lastY) < 1.1) {
      mem.stuckCounter++;
      if (mem.stuckCounter > 14) {
        mem.avoidAngleOffset = -mem.avoidAngleOffset;
        mem.stuckCounter = 0;
      }
    } else {
      mem.stuckCounter = 0;
    }
    mem.lastX = bot.x;
    mem.lastY = bot.y;

    const offsets = [
      0,
      0.45 * Math.sign(mem.avoidAngleOffset),
      -0.45 * Math.sign(mem.avoidAngleOffset),
      0.95 * Math.sign(mem.avoidAngleOffset),
      -0.95 * Math.sign(mem.avoidAngleOffset),
      1.5 * Math.sign(mem.avoidAngleOffset),
      -1.5 * Math.sign(mem.avoidAngleOffset),
      Math.PI,
    ];

    for (const off of offsets) {
      const angle = baseAngle + off;
      const px = bot.x + Math.cos(angle) * probeDist;
      const py = bot.y + Math.sin(angle) * probeDist;
      if (isPointWalkable(meta, px, py, canEnterComisaria, 9)) {
        return { dx: Math.cos(angle), dy: Math.sin(angle) };
      }
    }

    return {
      dx: Math.cos(baseAngle + mem.avoidAngleOffset),
      dy: Math.sin(baseAngle + mem.avoidAngleOffset),
    };
  }

  private patrol(
    bot: BotEntityView,
    meta: MapMetadata,
    mem: BotMemory,
    now: number,
    canEnterComisaria: boolean,
  ): void {
    if (now < mem.pauseUntil) {
      bot.inputDx = 0;
      bot.inputDy = 0;
      return;
    }
    if (now >= mem.retargetAt || dist(bot.x, bot.y, mem.wanderX, mem.wanderY) < 38) {
      const sp = meta.nightSpawns[Math.floor(Math.random() * meta.nightSpawns.length)];
      if (sp) {
        mem.wanderX = sp.x;
        mem.wanderY = sp.y;
      }
      mem.retargetAt = now + 5000 + Math.random() * 5000;
      // Occasional realistic 1-2s stop while looking around
      if (Math.random() < 0.35) {
        mem.pauseUntil = now + 900 + Math.random() * 1100;
        bot.inputDx = 0;
        bot.inputDy = 0;
        return;
      }
    }
    const move = this.steerToward(bot, mem.wanderX, mem.wanderY, meta, mem, canEnterComisaria);
    bot.inputDx = move.dx * PATROL_SPEED_MULT;
    bot.inputDy = move.dy * PATROL_SPEED_MULT;
  }

  stepNight(
    bots: BotEntityView[],
    allPlayers: BotEntityView[],
    meta: MapMetadata,
    now: number,
    nightElapsedMs: number,
    isFullMoon: boolean,
    behavior: BotBehaviorMode,
    actions: BotActionsBridge,
  ): void {
    if (behavior === 'PASSIVE') {
      for (const b of bots) {
        b.inputDx = 0;
        b.inputDy = 0;
        b.taskHolding = false;
        b.umbandaHolding = false;
      }
      return;
    }

    const aliveNonJailed = allPlayers.filter((p) => p.alive && !p.isJailed);
    const pastGrace = nightElapsedMs >= NIGHT_START_GRACE_MS;

    for (const bot of bots) {
      if (!bot.isBot || !bot.alive || bot.isJailed || !bot.role) continue;
      const roleDef = getRoleDef(bot.role);
      const mem = this.getMem(bot, meta, now);
      bot.taskHolding = false;
      bot.umbandaHolding = false;

      // 1. LOBIZONES: Transform anywhere (10s warmup), stalk visible prey, 1 strike per night, then 5s retreat
      if (roleDef.isWolf && !bot.convertedByUmbanda) {
        // Post-strike 5s retreat before reverting to permanent human skin
        if (bot.wolfStrikeUsedTonight) {
          if (bot.wolfTransformed && now < mem.retreatUntil) {
            const nearest = aliveNonJailed.find(
              (o) => o.id !== bot.id && dist(bot.x, bot.y, o.x, o.y) < 200,
            );
            if (nearest) {
              const move = this.steerToward(
                bot,
                bot.x + (bot.x - nearest.x) * 2,
                bot.y + (bot.y - nearest.y) * 2,
                meta,
                mem,
                false,
              );
              bot.inputDx = move.dx * FLEE_SPEED_MULT;
              bot.inputDy = move.dy * FLEE_SPEED_MULT;
              continue;
            }
          }
          this.patrol(bot, meta, mem, now, false);
          continue;
        }

        if (pastGrace) {
          // Voluntarily transform after grace so 10s warmup ticks down realistically
          if (!bot.wolfTransformed && nightElapsedMs >= 11000) {
            actions.wolfTransform(bot.id);
          }

          let prey: BotEntityView | null = null;
          let bestDist = 250;
          for (const other of aliveNonJailed) {
            if (other.id === bot.id || !other.role) continue;
            if (behavior === 'IGNORE_HOST' && other.isHost) continue;
            if (getRoleDef(other.role).isWolf && !other.convertedByUmbanda) continue;
            const d = dist(bot.x, bot.y, other.x, other.y);
            if (d < bestDist && hasLineOfSight(meta, bot.x, bot.y, other.x, other.y)) {
              bestDist = d;
              prey = other;
            }
          }

          if (prey) {
            if (!bot.wolfTransformed) {
              actions.wolfTransform(bot.id);
            }
            if (mem.chaseTargetId !== prey.id) {
              mem.chaseTargetId = prey.id;
              mem.meleeLockSince = 0;
            }
            if (bestDist <= 66 && bot.wolfTransformed && now >= bot.wolfCanAttackAt) {
              if (mem.meleeLockSince === 0) mem.meleeLockSince = now;
              if (now - mem.meleeLockSince >= MELEE_WINDUP_MS) {
                const useFullMoon =
                  bot.role === 'lobizon_alfa' && isFullMoon && !bot.alfaFullMoonUsedTonight;
                actions.wolfAttack(bot.id, prey.id, useFullMoon);
                mem.meleeLockSince = 0;
                mem.chaseTargetId = null;
                mem.nextAiAttackAt = now + BOT_WOLF_PACING_CD_MS;
                mem.retreatUntil = now + 5000;
              }
              bot.inputDx = 0;
              bot.inputDy = 0;
            } else {
              mem.meleeLockSince = 0;
              const move = this.steerToward(bot, prey.x, prey.y, meta, mem, false);
              bot.inputDx = move.dx * CHASE_SPEED_MULT;
              bot.inputDy = move.dy * CHASE_SPEED_MULT;
            }
            continue;
          }
        }

        mem.chaseTargetId = null;
        mem.meleeLockSince = 0;
        this.patrol(bot, meta, mem, now, false);
        continue;
      }

      // 2. PRIMO JUAN: Patrols during grace; then hunts any visible target within realistic LOS range
      if (bot.role === 'primo_juan' && !bot.convertedByUmbanda) {
        if (pastGrace && now >= bot.abilityCooldownUntil && now >= mem.nextAiAttackAt) {
          let prey: BotEntityView | null = null;
          let bestDist = 210;
          for (const other of aliveNonJailed) {
            if (other.id === bot.id) continue;
            if (behavior === 'IGNORE_HOST' && other.isHost) continue;
            const d = dist(bot.x, bot.y, other.x, other.y);
            if (d < bestDist && hasLineOfSight(meta, bot.x, bot.y, other.x, other.y)) {
              bestDist = d;
              prey = other;
            }
          }

          if (prey) {
            if (mem.chaseTargetId !== prey.id) {
              mem.chaseTargetId = prey.id;
              mem.meleeLockSince = 0;
            }
            if (bestDist <= 60) {
              if (mem.meleeLockSince === 0) mem.meleeLockSince = now;
              if (now - mem.meleeLockSince >= MELEE_WINDUP_MS) {
                actions.primoAttack(bot.id, prey.id);
                mem.meleeLockSince = 0;
                mem.chaseTargetId = null;
                mem.nextAiAttackAt = now + BOT_PRIMO_PACING_CD_MS + Math.random() * 5000;
              }
              bot.inputDx = 0;
              bot.inputDy = 0;
            } else {
              mem.meleeLockSince = 0;
              const move = this.steerToward(bot, prey.x, prey.y, meta, mem, false);
              bot.inputDx = move.dx * CHASE_SPEED_MULT;
              bot.inputDy = move.dy * CHASE_SPEED_MULT;
            }
            continue;
          }
        }

        mem.chaseTargetId = null;
        mem.meleeLockSince = 0;
        this.patrol(bot, meta, mem, now, false);
        continue;
      }

      // 3. LIDER UMBANDA: Waits past grace period, acts discreet if witnesses are nearby, max 1 ritual per night
      if (bot.role === 'lider_umbanda' && !bot.umbandaCompletedTonight) {
        if (nightElapsedMs < 15000) {
          this.patrol(bot, meta, mem, now, false);
          continue;
        }
        const currentTarget = bot.umbandaTargetId
          ? aliveNonJailed.find((p) => p.id === bot.umbandaTargetId && !p.convertedByUmbanda)
          : null;
        if (!currentTarget) {
          const candidates = aliveNonJailed.filter(
            (p) =>
              p.id !== bot.id &&
              p.role !== 'lider_umbanda' &&
              !p.convertedByUmbanda &&
              !(behavior === 'IGNORE_HOST' && p.isHost),
          );
          if (candidates.length > 0) {
            const chosen = candidates[Math.floor(Math.random() * candidates.length)];
            actions.umbandaSelectTarget(bot.id, chosen.id);
          }
        }
        const altar = meta.ritualAltar;
        const dAltar = dist(bot.x, bot.y, altar.x, altar.y);
        const witnessNearby = aliveNonJailed.some(
          (o) =>
            o.id !== bot.id &&
            dist(bot.x, bot.y, o.x, o.y) < 145 &&
            hasLineOfSight(meta, bot.x, bot.y, o.x, o.y),
        );
        if (dAltar > 46) {
          const move = this.steerToward(bot, altar.x, altar.y, meta, mem, false);
          bot.inputDx = move.dx * PATROL_SPEED_MULT;
          bot.inputDy = move.dy * PATROL_SPEED_MULT;
        } else if (witnessNearby) {
          // Pause channeling if someone walks into the cemetery (progress stays preserved!)
          bot.inputDx = 0;
          bot.inputDy = 0;
          bot.umbandaHolding = false;
        } else {
          bot.inputDx = 0;
          bot.inputDy = 0;
          bot.umbandaHolding = true;
        }
        continue;
      }

      // 4. CURANDERA: Protects a visible nearby player once per night
      if (bot.role === 'curandera' && !bot.curanderaProtectedId) {
        let patient: BotEntityView | null = null;
        let bestDist = 200;
        for (const other of aliveNonJailed) {
          if (other.id === bot.id) continue;
          const d = dist(bot.x, bot.y, other.x, other.y);
          if (d < bestDist && hasLineOfSight(meta, bot.x, bot.y, other.x, other.y)) {
            bestDist = d;
            patient = other;
          }
        }
        if (patient) {
          if (bestDist <= 68) {
            actions.curanderaProtect(bot.id, patient.id);
          } else {
            const move = this.steerToward(bot, patient.x, patient.y, meta, mem, false);
            bot.inputDx = move.dx * PATROL_SPEED_MULT;
            bot.inputDy = move.dy * PATROL_SPEED_MULT;
            continue;
          }
        }
      }

      // 5. EL CURA: Walks toward Iglesia and prays
      if (bot.role === 'cura' && !bot.curaPrayedTonight) {
        const iglesia = meta.zones.find((z) => z.zoneId === 'iglesia');
        if (iglesia) {
          const cx = iglesia.x + iglesia.width / 2;
          const cy = iglesia.y + iglesia.height / 2;
          if (dist(bot.x, bot.y, cx, cy) > 64) {
            const move = this.steerToward(bot, cx, cy, meta, mem, false);
            bot.inputDx = move.dx * PATROL_SPEED_MULT;
            bot.inputDy = move.dy * PATROL_SPEED_MULT;
            continue;
          }
        }
        const candidates = aliveNonJailed.filter((p) => p.id !== bot.id);
        if (candidates.length > 0) {
          actions.curaPray(bot.id, candidates.slice(0, 2).map((c) => c.id));
        }
      }

      // 6. PUEBLO flees transformed wolves seen in line of sight
      const nearbyWolf = aliveNonJailed.find(
        (other) =>
          other.id !== bot.id &&
          other.wolfTransformed &&
          dist(bot.x, bot.y, other.x, other.y) < 160 &&
          hasLineOfSight(meta, bot.x, bot.y, other.x, other.y),
      );
      if (nearbyWolf) {
        const fleeX = bot.x + (bot.x - nearbyWolf.x) * 2;
        const fleeY = bot.y + (bot.y - nearbyWolf.y) * 2;
        const move = this.steerToward(bot, fleeX, fleeY, meta, mem, roleDef.canEnterComisaria);
        bot.inputDx = move.dx * FLEE_SPEED_MULT;
        bot.inputDy = move.dy * FLEE_SPEED_MULT;
        continue;
      }

      // 7. PUEBLO nocturnal errand
      if (bot.nightTask && !bot.nightTask.completed) {
        const dTask = dist(bot.x, bot.y, bot.nightTask.x, bot.nightTask.y);
        if (dTask > 42) {
          const move = this.steerToward(
            bot,
            bot.nightTask.x,
            bot.nightTask.y,
            meta,
            mem,
            roleDef.canEnterComisaria,
          );
          bot.inputDx = move.dx * PATROL_SPEED_MULT;
          bot.inputDy = move.dy * PATROL_SPEED_MULT;
        } else {
          bot.inputDx = 0;
          bot.inputDy = 0;
          bot.taskHolding = true;
        }
        continue;
      }

      // 8. Default realistic patrol
      this.patrol(bot, meta, mem, now, roleDef.canEnterComisaria);
    }
  }

  stepDay(
    bots: BotEntityView[],
    allPlayers: BotEntityView[],
    dayVotes: Record<string, string>,
    elapsedDayMs: number,
    behavior: BotBehaviorMode,
    actions: BotActionsBridge,
  ): void {
    if (behavior === 'PASSIVE' || elapsedDayMs < 4000) return;

    const alive = allPlayers.filter((p) => p.alive);
    for (const bot of bots) {
      if (!bot.isBot || !bot.alive || !bot.role) continue;

      const others = alive.filter((p) => p.id !== bot.id);
      if (others.length === 0) continue;

      if (bot.role === 'intendente' && !bot.isRevealedIntendente && elapsedDayMs > 4500) {
        actions.intendenteReveal(bot.id);
      }

      if (bot.role === 'pombero' && elapsedDayMs > 4500 && elapsedDayMs < 5500) {
        const nonWolves = others.filter(
          (p) => p.role && !getRoleDef(p.role).isWolf && !(behavior === 'IGNORE_HOST' && p.isHost),
        );
        if (nonWolves.length > 0) {
          const target = nonWolves[Math.floor(Math.random() * nonWolves.length)];
          actions.pomberoWhistle(bot.id, target.id);
        }
      }

      if (bot.role === 'comisario' && elapsedDayMs > 4500 && elapsedDayMs < 5500) {
        const candidates = others.filter((p) => !(behavior === 'IGNORE_HOST' && p.isHost));
        if (candidates.length > 0) {
          const suspect = candidates[Math.floor(Math.random() * candidates.length)];
          actions.comisarioJail(bot.id, suspect.id);
        }
      }

      if (!dayVotes[bot.id] && elapsedDayMs > 7000) {
        if (Math.random() < 0.6) {
          const roleDef = getRoleDef(bot.role);
          const pool = others.filter((p) => {
            if (behavior === 'IGNORE_HOST' && p.isHost) return false;
            if (roleDef.isWolf && p.role && getRoleDef(p.role).isWolf) return false;
            return true;
          });
          const pickFrom = pool.length > 0 ? pool : others;
          const target = pickFrom[Math.floor(Math.random() * pickFrom.length)];
          actions.vote(bot.id, target.id);
        } else {
          actions.vote(bot.id, 'SKIP');
        }
      }
    }
  }
}
