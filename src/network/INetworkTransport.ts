import type { ClientInput, GameStateSnapshot, RoomJoinPayload } from '../shared/types.ts';

export type TransportConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

/**
 * Decoupled network transport contract (SPEC_DEV_PC1 §3.1).
 * Star topology: the Host runs GameSimulation (~20 ticks/s) and relays per-player state snapshots
 * to connected clients. Swapping LAN WebSockets for PeerJS requires only implementing this interface.
 */
export interface INetworkTransport {
  readonly transportName: string;
  createRoom(playerName: string): Promise<RoomJoinPayload>;
  joinRoom(code: string, playerName: string): Promise<RoomJoinPayload>;
  sendInput(input: ClientInput): void;
  onStateUpdate(cb: (state: GameStateSnapshot) => void): () => void;
  onStatusChange(cb: (status: TransportConnectionStatus, detail?: string) => void): () => void;
  disconnect(): void;
  getLocalPlayerId(): string | null;
  getRoomCode(): string | null;
  isHost(): boolean;
}
