import type { ClientInput, GameStateSnapshot, RoomJoinPayload } from '../shared/types.ts';
import type { INetworkTransport, TransportConnectionStatus } from './INetworkTransport.ts';

/**
 * Online P2P Transport stub prepared for post-Beta 1 iteration (PeerJS DataChannels).
 * Reuses the exact same Host-authoritative GameSimulation star topology as LanWebSocketTransport.
 */
export class PeerJSTransport implements INetworkTransport {
  readonly transportName = 'PeerJS Online (Próximamente)';

  async createRoom(_playerName: string): Promise<RoomJoinPayload> {
    // TODO: Initialize PeerJS instance with room code ID and start authoritative GameSimulation on Host.
    throw new Error('Modo Online (PeerJS) estará disponible después de Beta 1 LAN.');
  }

  async joinRoom(_code: string, _playerName: string): Promise<RoomJoinPayload> {
    // TODO: Connect DataChannel to Host peer ID and forward ClientInput messages.
    throw new Error('Modo Online (PeerJS) estará disponible después de Beta 1 LAN.');
  }

  sendInput(_input: ClientInput): void {
    // TODO: Send serialized ClientInput over PeerJS DataChannel.
  }

  onStateUpdate(_cb: (state: GameStateSnapshot) => void): () => void {
    return () => {};
  }

  onStatusChange(_cb: (status: TransportConnectionStatus, detail?: string) => void): () => void {
    return () => {};
  }

  disconnect(): void {
    // TODO: Destroy PeerJS connection and clear timers.
  }

  getLocalPlayerId(): string | null {
    return null;
  }

  getRoomCode(): string | null {
    return null;
  }

  isHost(): boolean {
    return false;
  }
}
