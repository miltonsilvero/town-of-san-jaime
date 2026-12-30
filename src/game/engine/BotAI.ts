import { isPointWalkable, type MapMetadata } from '../../shared/mapData.ts';
import type { RoleId } from '../../shared/types.ts';
import { getRoleDef } from '../roles/index.ts';

export interface BotEntityView {
  id: string;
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
  transformUntil: number;
}

export interface BotActionsBridge {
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
  stuckCounter: number;
  lastX: number;
  lastY: number;
  avoidAngleOffset: number;
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Steering-based Bot AI that navigates around walls/buildings and actively plays
 * all 11 roles: wolves hunt & coordinate kills, Primo Juan stalks and kills,
 * Curandera protects, Umbanda walks to the cemetery altar, Pueblo completes errands
 * and flees transformed wolves, and everyone participates in day abilities & voting.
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
        retargetAt: now + 3000 + Math.random() * 4000,
        stuckCounter: 0,
        lastX: bot.x,
        lastY: bot.y,
        avoidAngleOffset: Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2,
      };
      this.memories.set(bot.id, mem);
    }
    return mem;
  }

  /**
   * Computes a walkable steering vector toward (tx, ty) with obstacle avoidance probes
   * so bots smoothly round building corners and enter doors instead of getting stuck.
   */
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

    // Detect if stuck against a wall and bias turn angle
    if (dist(bot.x, bot.y, mem.lastX, mem.lastY) < 1.2) {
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

    return { dx: Math.cos(baseAngle + mem.avoidAngleOffset), dy: Math.sin(baseAngle + mem.avoidAngleOffset) };
  }

  stepNight(
    bots: BotEntityView[],
    allPlayers: BotEntityView[],
    meta: MapMetadata,
    now: number,
    isFullMoon: boolean,
    botsActive: boolean,
    actions: BotActionsBridge,
  ): void {
    if (!botsActive) {
      for (const b of bots) {
        b.inputDx = 0;
        b.inputDy = 0;
        b.taskHolding = false;
        b.umbandaHolding = false;
      }
      return;
    }

    const aliveNonJailed = allPlayers.filter((p) => p.alive && !p.isJailed);

    for (const bot of bots) {
      if (!bot.isBot || !bot.alive || bot.isJailed || !bot.role) continue;
      const roleDef = getRoleDef(bot.role);
      const mem = this.getMem(bot, meta, now);
      bot.taskHolding = false;
      bot.umbandaHolding = false;

      // 1. LOBIZONES: Hunt nearby alive non-wolf players within perception range (patrol otherwise)
      if (roleDef.isWolf && !bot.convertedByUmbanda) {
        let prey: BotEntityView | null = null;
        let bestDist = 420;
        for (const other of aliveNonJailed) {
          if (other.id === bot.id || !other.role) continue;
          if (getRoleDef(other.role).isWolf && !other.convertedByUmbanda) continue;
          const d = dist(bot.x, bot.y, other.x, other.y);
          if (d < bestDist) {
            bestDist = d;
            prey = other;
          }
        }

        if (prey) {
          if (bestDist <= 64 && now >= bot.abilityCooldownUntil) {
            const useFullMoon = bot.role === 'lobizon_alfa' && isFullMoon && !bot.alfaFullMoonUsedTonight;
            actions.wolfAttack(bot.id, prey.id, useFullMoon);
          }
          if (bestDist > 36) {
            const move = this.steerToward(bot, prey.x, prey.y, meta, mem, false);
            bot.inputDx = move.dx;
            bot.inputDy = move.dy;
          } else {
            bot.inputDx = 0;
            bot.inputDy = 0;
          }
          continue;
        }
      }

      // 2. PRIMO JUAN: Stalks and kills any nearby living player within perception range
      if (bot.role === 'primo_juan' && !bot.convertedByUmbanda) {
        let prey: BotEntityView | null = null;
        let bestDist = 380;
        for (const other of aliveNonJailed) {
          if (other.id === bot.id) continue;
          const d = dist(bot.x, bot.y, other.x, other.y);
          if (d < bestDist) {
            bestDist = d;
            prey = other;
          }
        }

        if (prey) {
          if (bestDist <= 58 && now >= bot.abilityCooldownUntil) {
            actions.primoAttack(bot.id, prey.id);
          }
          if (bestDist > 32) {
            const move = this.steerToward(bot, prey.x, prey.y, meta, mem, false);
            bot.inputDx = move.dx;
            bot.inputDy = move.dy;
          } else {
            bot.inputDx = 0;
            bot.inputDy = 0;
          }
          continue;
        }
      }

      // 3. LIDER UMBANDA: Walk to ritual_altar in cementerio, pick target, hold ritual for 10s!
      if (bot.role === 'lider_umbanda' && !bot.umbandaCompletedTonight) {
        if (!bot.umbandaTargetId) {
          const candidates = aliveNonJailed.filter(
            (p) => p.id !== bot.id && !p.convertedByUmbanda,
          );
          if (candidates.length > 0) {
            const chosen = candidates[Math.floor(Math.random() * candidates.length)];
            actions.umbandaSelectTarget(bot.id, chosen.id);
          }
        }
        const altar = meta.ritualAltar;
        const dAltar = dist(bot.x, bot.y, altar.x, altar.y);
        if (dAltar > 46) {
          const move = this.steerToward(bot, altar.x, altar.y, meta, mem, false);
          bot.inputDx = move.dx;
          bot.inputDy = move.dy;
        } else {
          bot.inputDx = 0;
          bot.inputDy = 0;
          bot.umbandaHolding = true;
        }
        continue;
      }

      // 4. CURANDERA: Protect nearest living player once per night before doing task
      if (bot.role === 'curandera' && !bot.curanderaProtectedId) {
        let patient: BotEntityView | null = null;
        let bestDist = Infinity;
        for (const other of aliveNonJailed) {
          if (other.id === bot.id) continue;
          const d = dist(bot.x, bot.y, other.x, other.y);
          if (d < bestDist) {
            bestDist = d;
            patient = other;
          }
        }
        if (patient) {
          if (bestDist <= 68) {
            actions.curanderaProtect(bot.id, patient.id);
          } else {
            const move = this.steerToward(bot, patient.x, patient.y, meta, mem, false);
            bot.inputDx = move.dx;
            bot.inputDy = move.dy;
            continue;
          }
        }
      }

      // 5. EL CURA: Pray at night (preferably inside iglesia)
      if (bot.role === 'cura' && !bot.curaPrayedTonight) {
        const iglesia = meta.zones.find((z) => z.zoneId === 'iglesia');
        if (iglesia) {
          const cx = iglesia.x + iglesia.width / 2;
          const cy = iglesia.y + iglesia.height / 2;
          if (dist(bot.x, bot.y, cx, cy) > 64) {
            const move = this.steerToward(bot, cx, cy, meta, mem, false);
            bot.inputDx = move.dx;
            bot.inputDy = move.dy;
            continue;
          }
        }
        const candidates = aliveNonJailed.filter((p) => p.id !== bot.id);
        if (candidates.length > 0) {
          const picks = candidates.slice(0, 2).map((c) => c.id);
          actions.curaPray(bot.id, picks);
        }
      }

      // 6. PUEBLO Fleeing transformed wolves nearby
      const nearbyWolf = aliveNonJailed.find(
        (other) =>
          other.id !== bot.id &&
          other.transformUntil > now &&
          dist(bot.x, bot.y, other.x, other.y) < 140,
      );
      if (nearbyWolf) {
        const fleeX = bot.x + (bot.x - nearbyWolf.x) * 2;
        const fleeY = bot.y + (bot.y - nearbyWolf.y) * 2;
        const move = this.steerToward(bot, fleeX, fleeY, meta, mem, roleDef.canEnterComisaria);
        bot.inputDx = move.dx;
        bot.inputDy = move.dy;
        continue;
      }

      // 7. PUEBLO Nocturnal Errand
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
          bot.inputDx = move.dx;
          bot.inputDy = move.dy;
        } else {
          bot.inputDx = 0;
          bot.inputDy = 0;
          bot.taskHolding = true;
        }
        continue;
      }

      // 8. Default patrol / wander between road spawn waypoints
      if (now >= mem.retargetAt || dist(bot.x, bot.y, mem.wanderX, mem.wanderY) < 36) {
        const sp = meta.nightSpawns[Math.floor(Math.random() * meta.nightSpawns.length)];
        if (sp) {
          mem.wanderX = sp.x;
          mem.wanderY = sp.y;
        }
        mem.retargetAt = now + 4500 + Math.random() * 4000;
      }
      const move = this.steerToward(bot, mem.wanderX, mem.wanderY, meta, mem, roleDef.canEnterComisaria);
      bot.inputDx = move.dx * 0.85;
      bot.inputDy = move.dy * 0.85;
    }
  }

  stepDay(
    bots: BotEntityView[],
    allPlayers: BotEntityView[],
    dayVotes: Record<string, string>,
    elapsedDayMs: number,
    botsActive: boolean,
    actions: BotActionsBridge,
  ): void {
    if (!botsActive || elapsedDayMs < 3500) return;

    const alive = allPlayers.filter((p) => p.alive);
    for (const bot of bots) {
      if (!bot.isBot || !bot.alive || !bot.role) continue;

      const others = alive.filter((p) => p.id !== bot.id);
      if (others.length === 0) continue;

      // Daytime role actions for bots
      if (bot.role === 'intendente' && !bot.isRevealedIntendente && elapsedDayMs > 4500) {
        actions.intendenteReveal(bot.id);
      }

      if (bot.role === 'pombero' && elapsedDayMs > 4000 && elapsedDayMs < 5000) {
        const nonWolves = others.filter((p) => p.role && !getRoleDef(p.role).isWolf);
        if (nonWolves.length > 0) {
          const target = nonWolves[Math.floor(Math.random() * nonWolves.length)];
          actions.pomberoWhistle(bot.id, target.id);
        }
      }

      if (bot.role === 'comisario' && elapsedDayMs > 4000 && elapsedDayMs < 5000) {
        const suspect = others[Math.floor(Math.random() * others.length)];
        actions.comisarioJail(bot.id, suspect.id);
      }

      // Voting
      if (!dayVotes[bot.id] && elapsedDayMs > 6000) {
        // 65% vote for a suspect (non-ally), 35% Skip so meetings feel lively
        if (Math.random() < 0.65) {
          const roleDef = getRoleDef(bot.role);
          const pool = roleDef.isWolf
            ? others.filter((p) => !(p.role && getRoleDef(p.role).isWolf))
            : others;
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
