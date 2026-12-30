import type { RoleId } from '../../shared/types.ts';
import { ROLE_DEFINITIONS } from './definitions.ts';
import type { RoleDefinition } from './types.ts';

export type { RoleDefinition, RoleAbilityDef } from './types.ts';
export { ROLE_DEFINITIONS } from './definitions.ts';

export const ALL_ROLE_IDS: RoleId[] = Object.keys(ROLE_DEFINITIONS) as RoleId[];

export function getRoleDef(roleId: RoleId): RoleDefinition {
  return ROLE_DEFINITIONS[roleId];
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a balanced Beta 1 role pool for 4 to 15 players.
 * Ensures representation of Lobizones, Pueblo investigators/protectors, and Independientes at higher counts.
 */
export function buildRolePool(playerCount: number, guaranteedRole?: RoleId | 'RANDOM'): RoleId[] {
  const count = Math.max(4, Math.min(15, playerCount));

  // Core ladder scaling cleanly from 4 up to 15 players
  const baseLadder: RoleId[] = [
    'lobizon_alfa',
    'curandera',
    'baqueano',
    'comisario',
    'pombero',
    'cura',
    'primo_juan',
    'intendente',
    'lider_umbanda',
    'lobizon',
    'pueblerino',
    'lobizon',
    'pueblerino',
    'pueblerino',
    'lobizon',
  ];

  const pool = baseLadder.slice(0, count);

  if (guaranteedRole && guaranteedRole !== 'RANDOM' && !pool.includes(guaranteedRole)) {
    // Replace the last non-alfa slot so the requested test role is guaranteed in the match.
    pool[pool.length - 1] = guaranteedRole;
  }

  return pool;
}

export function assignRoles(
  playerIds: string[],
  hostId: string,
  hostPreferredRole: RoleId | 'RANDOM' = 'RANDOM',
): Record<string, RoleId> {
  const pool = buildRolePool(playerIds.length, hostPreferredRole);
  const result: Record<string, RoleId> = {};

  const remainingPlayers = [...playerIds];
  const remainingRoles = [...pool];

  if (hostPreferredRole !== 'RANDOM') {
    const roleIdx = remainingRoles.indexOf(hostPreferredRole);
    const hostIdx = remainingPlayers.indexOf(hostId);
    if (roleIdx >= 0 && hostIdx >= 0) {
      result[hostId] = remainingRoles.splice(roleIdx, 1)[0];
      remainingPlayers.splice(hostIdx, 1);
    }
  }

  const shuffledRoles = shuffle(remainingRoles);
  for (let i = 0; i < remainingPlayers.length; i++) {
    result[remainingPlayers[i]] = shuffledRoles[i] ?? 'pueblerino';
  }

  return result;
}
