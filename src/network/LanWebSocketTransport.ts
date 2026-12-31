import { ASSET_PATHS, MAP_LAYOUT_IDS, type MapLayoutId } from '../shared/contract.ts';
import type { TiledMapJson } from '../shared/mapData.ts';
import type { ClientInput, GameStateSnapshot, RoomJoinPayload } from '../shared/types.ts';
import { GameSimulation } from '../game/engine/GameSimulation.ts';
import type { INetworkTransport, TransportConnectionStatus } from './INetworkTransport.ts';

interface WsControlMessage {
  type:
    | 'ROOM_CREATED'
    | 'ROOM_JOINED'
    | 'ERROR'
    | 'PEER_JOINED'
    | 'PEER_LEFT'
    | 'CLIENT_INPUT'
    | 'STATE_SNAPSHOT'
    | 'HOST_DISCONNECTED';
  roomCode?: string;
  playerId?: string;
  playerName?: string;
  isHost?: boolean;
  lanUrls?: string[];
  message?: string;
  fromPlayerId?: string;
  input?: ClientInput;
  snapshot?: GameStateSnapshot;
}

const TICK_INTERVAL_MS = 50; // 20 ticks/s authoritative Host loop

/**
 * Beta 1 LAN Transport using WebSockets (/server/index.ts).
 * The Host client owns the authoritative GameSimulation at 20 ticks/s and sends
 * per-player filtered snapshots through the lightweight WS star-relay broker.
 */
export class LanWebSocketTransport implements INetworkTransport {
  readonly transportName = 'LAN WebSocket';

  private ws: WebSocket | null = null;
  private localPlayerId: string | null = null;
  private roomCode: string | null = null;
  private hostMode = false;
  private simulation: GameSimulation | null = null;
  private tickTimer: number | null = null;
  private lastTickTime = 0;

  private stateListeners = new Set<(state: GameStateSnapshot) => void>();
  private statusListeners = new Set<(status: TransportConnectionStatus, detail?: string) => void>();

  private setStatus(status: TransportConnectionStatus, detail?: string): void {
    for (const cb of this.statusListeners) {
      cb(status, detail);
    }
  }

  private emitState(snapshot: GameStateSnapshot): void {
    for (const cb of this.stateListeners) {
      cb(snapshot);
    }
  }

  private resolveWsUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  private async tryFetchCustomMaps(): Promise<{
    generic?: TiledMapJson;
    byLayout: Partial<Record<MapLayoutId, TiledMapJson>>;
  }> {
    const fetchOne = async (url: string): Promise<TiledMapJson | undefined> => {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        const ct = res.headers.get('content-type') ?? '';
        if (!res.ok || ct.includes('text/html')) return undefined;
        const json = (await res.json()) as TiledMapJson;
        if (json && Array.isArray(json.layers)) return json;
      } catch {
        // Fallback map is used automatically.
      }
      return undefined;
    };

    const byLayout: Partial<Record<MapLayoutId, TiledMapJson>> = {};
    await Promise.all(
      MAP_LAYOUT_IDS.map(async (lid) => {
        const m = await fetchOne(ASSET_PATHS.mapLayoutJson(lid));
        if (m) byLayout[lid] = m;
      }),
    );
    const generic = await fetchOne(ASSET_PATHS.mapJson);
    return { generic, byLayout };
  }

  private openSocket(): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      this.disconnect();
      this.setStatus('connecting', 'Conectando al servidor LAN...');

      const ws = new WebSocket(this.resolveWsUrl());
      let settled = false;

      const timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          ws.close();
          this.setStatus('error', 'No se pudo conectar al servidor LAN.');
          reject(new Error('Tiempo de espera agotado al conectar con el servidor LAN.'));
        }
      }, 6000);

      ws.onopen = () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeout);
          this.ws = ws;
          this.setStatus('connected');
          resolve(ws);
        }
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeout);
          this.setStatus('error', 'Error de conexión WebSocket. Verifica que `npm run lan` esté activo.');
          reject(new Error('No se encontró el servidor LAN en esta dirección.'));
        }
      };

      ws.onclose = () => {
        if (this.ws === ws) {
          this.stopHostLoop();
          this.ws = null;
          this.setStatus('disconnected', 'Conexión cerrada.');
        }
      };
    });
  }

  async createRoom(playerName: string): Promise<RoomJoinPayload> {
    const customMaps = await this.tryFetchCustomMaps();
    const ws = await this.openSocket();

    return new Promise((resolve, reject) => {
      const handleFirst = (event: MessageEvent) => {
        const msg = JSON.parse(String(event.data)) as WsControlMessage;
        if (msg.type === 'ROOM_CREATED' && msg.roomCode && msg.playerId) {
          ws.removeEventListener('message', handleFirst);
          this.roomCode = msg.roomCode;
          this.localPlayerId = msg.playerId;
          this.hostMode = true;

          // Initialize authoritative Host simulation with random layout among the 3 dispositions
          this.simulation = new GameSimulation(
            msg.roomCode,
            customMaps.generic,
            undefined,
            customMaps.byLayout,
          );
          this.simulation.addPlayer(msg.playerId, playerName, true, false);

          ws.addEventListener('message', this.handleSocketMessage);
          this.startHostLoop();

          resolve({
            roomCode: msg.roomCode,
            playerId: msg.playerId,
            isHost: true,
            lanUrls: msg.lanUrls,
          });
        } else if (msg.type === 'ERROR') {
          ws.removeEventListener('message', handleFirst);
          reject(new Error(msg.message ?? 'No se pudo crear la sala.'));
        }
      };

      ws.addEventListener('message', handleFirst);
      ws.send(JSON.stringify({ type: 'CREATE_ROOM', playerName }));
    });
  }

  async joinRoom(code: string, playerName: string): Promise<RoomJoinPayload> {
    const normalized = code.trim().toUpperCase();
    const ws = await this.openSocket();

    return new Promise((resolve, reject) => {
      const handleFirst = (event: MessageEvent) => {
        const msg = JSON.parse(String(event.data)) as WsControlMessage;
        if (msg.type === 'ROOM_JOINED' && msg.roomCode && msg.playerId) {
          ws.removeEventListener('message', handleFirst);
          this.roomCode = msg.roomCode;
          this.localPlayerId = msg.playerId;
          this.hostMode = false;

          ws.addEventListener('message', this.handleSocketMessage);
          resolve({
            roomCode: msg.roomCode,
            playerId: msg.playerId,
            isHost: false,
          });
        } else if (msg.type === 'ERROR') {
          ws.removeEventListener('message', handleFirst);
          reject(new Error(msg.message ?? 'No se pudo unir a la sala.'));
        }
      };

      ws.addEventListener('message', handleFirst);
      ws.send(JSON.stringify({ type: 'JOIN_ROOM', roomCode: normalized, playerName }));
    });
  }

  private handleSocketMessage = (event: MessageEvent): void => {
    let msg: WsControlMessage;
    try {
      msg = JSON.parse(String(event.data)) as WsControlMessage;
    } catch {
      return;
    }

    if (this.hostMode && this.simulation) {
      if (msg.type === 'PEER_JOINED' && msg.playerId) {
        const ok = this.simulation.addPlayer(msg.playerId, msg.playerName ?? 'Vecino', false, false);
        if (!ok && this.ws?.readyState === WebSocket.OPEN) {
          this.ws.send(
            JSON.stringify({
              type: 'HOST_REJECT_PEER',
              targetId: msg.playerId,
              message: 'La partida ya comenzó o la sala está llena (máx. 15).',
            }),
          );
        }
        this.broadcastHostSnapshots();
      } else if (msg.type === 'PEER_LEFT' && msg.playerId) {
        this.simulation.removePlayer(msg.playerId);
        this.broadcastHostSnapshots();
      } else if (msg.type === 'CLIENT_INPUT' && msg.fromPlayerId && msg.input) {
        this.simulation.handleInput(msg.fromPlayerId, msg.input);
      }
      return;
    }

    if (msg.type === 'STATE_SNAPSHOT' && msg.snapshot) {
      this.emitState(msg.snapshot);
    } else if (msg.type === 'HOST_DISCONNECTED') {
      this.setStatus('error', 'El Host desconectó la sala.');
    } else if (msg.type === 'ERROR' && msg.message) {
      this.setStatus('error', msg.message);
    }
  };

  private startHostLoop(): void {
    this.stopHostLoop();
    this.lastTickTime = Date.now();
    this.broadcastHostSnapshots();

    this.tickTimer = window.setInterval(() => {
      if (!this.simulation) return;
      const now = Date.now();
      const dt = Math.min(200, Math.max(10, now - this.lastTickTime));
      this.lastTickTime = now;
      this.simulation.step(dt, now);
      this.broadcastHostSnapshots();
    }, TICK_INTERVAL_MS);
  }

  private stopHostLoop(): void {
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  private broadcastHostSnapshots(): void {
    if (!this.simulation || !this.localPlayerId) return;

    // Emit directly to Host UI
    const hostSnapshot = this.simulation.getSnapshotFor(this.localPlayerId);
    this.emitState(hostSnapshot);

    // Relay filtered snapshots to each connected remote human peer
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      for (const pid of this.simulation.getHumanPlayerIds()) {
        if (pid === this.localPlayerId) continue;
        const snapshot = this.simulation.getSnapshotFor(pid);
        this.ws.send(
          JSON.stringify({
            type: 'HOST_STATE',
            targetId: pid,
            snapshot,
          }),
        );
      }
    }
  }

  sendInput(input: ClientInput): void {
    if (!this.localPlayerId) return;

    if (this.hostMode && this.simulation) {
      this.simulation.handleInput(this.localPlayerId, input);
      if (input.type !== 'MOVE') {
        this.broadcastHostSnapshots();
      }
      return;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'CLIENT_INPUT',
          input,
        }),
      );
    }
  }

  onStateUpdate(cb: (state: GameStateSnapshot) => void): () => void {
    this.stateListeners.add(cb);
    return () => this.stateListeners.delete(cb);
  }

  onStatusChange(cb: (status: TransportConnectionStatus, detail?: string) => void): () => void {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }

  disconnect(): void {
    this.stopHostLoop();
    if (this.ws) {
      this.ws.removeEventListener('message', this.handleSocketMessage);
      try {
        this.ws.close();
      } catch {
        // Ignore close errors.
      }
      this.ws = null;
    }
    this.simulation = null;
    this.localPlayerId = null;
    this.roomCode = null;
    this.hostMode = false;
  }

  getLocalPlayerId(): string | null {
    return this.localPlayerId;
  }

  getRoomCode(): string | null {
    return this.roomCode;
  }

  isHost(): boolean {
    return this.hostMode;
  }
}
