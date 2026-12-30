/**
 * Offline-safe Supabase persistence stub for Town of San Jaime.
 * Beta 1 runs entirely on local LAN without requiring network credentials.
 * When VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured in future releases,
 * this module can swap in `@supabase/supabase-js` without changing call sites.
 */

export interface MatchSummaryRecord {
  roomCode: string;
  gameMode: 'CLASSIC' | 'PRESENCIAL';
  winningFaction: string;
  nightsPlayed: number;
  playerCount: number;
  finishedAt: string;
}

export interface PlayerProfileRecord {
  id: string;
  displayName: string;
  matchesPlayed: number;
  matchesWon: number;
}

export interface ISupabaseClient {
  readonly isConfigured: boolean;
  saveMatchSummary(record: MatchSummaryRecord): Promise<{ saved: boolean; offlineFallback: boolean }>;
  getRecentMatches(limit?: number): Promise<MatchSummaryRecord[]>;
}

const LOCAL_STORAGE_KEY = 'san_jaime_offline_matches_v1';

class OfflineSafeSupabaseClient implements ISupabaseClient {
  private readonly url: string | undefined;
  private readonly anonKey: string | undefined;

  constructor() {
    const env = typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      : undefined;
    this.url = env?.VITE_SUPABASE_URL;
    this.anonKey = env?.VITE_SUPABASE_ANON_KEY;
  }

  get isConfigured(): boolean {
    return Boolean(this.url && this.anonKey);
  }

  async saveMatchSummary(record: MatchSummaryRecord): Promise<{ saved: boolean; offlineFallback: boolean }> {
    // Offline-safe fallback: persist locally in browser storage if available.
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const existing = await this.getRecentMatches(25);
        const next = [record, ...existing].slice(0, 25);
        window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
        return { saved: true, offlineFallback: !this.isConfigured };
      }
    } catch {
      // Ignore storage quota or SSR/Node environment issues.
    }
    return { saved: false, offlineFallback: true };
  }

  async getRecentMatches(limit = 10): Promise<MatchSummaryRecord[]> {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw) as MatchSummaryRecord[];
        return Array.isArray(parsed) ? parsed.slice(0, limit) : [];
      }
    } catch {
      // Ignore malformed local data.
    }
    return [];
  }
}

export const supabaseClient: ISupabaseClient = new OfflineSafeSupabaseClient();
