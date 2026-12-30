import type { CharSpriteKey } from '../../shared/contract.ts';
import type { Aura, Faction, RoleId } from '../../shared/types.ts';

export interface RoleAbilityDef {
  id: string;
  name: string;
  phase: 'NIGHT' | 'DAY' | 'PASSIVE';
  summary: string;
  cooldownSec?: number;
  usesPerMatch?: number;
}

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortCode: string;
  faction: Faction;
  aura: Aura;
  nightSkinKey: CharSpriteKey;
  visionRadius: number;
  canEnterComisaria: boolean;
  immuneToWolfAttacks: boolean;
  isWolf: boolean;
  placeholderColor: string;
  accentColor: string;
  description: string;
  winCondition: string;
  abilities: RoleAbilityDef[];
}
