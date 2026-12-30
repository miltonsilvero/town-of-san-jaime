import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const MANIFEST_PATH = path.join(ROOT_DIR, 'manifest.json');

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '0.0.0.0';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

interface ConnectedClient {
  id: string;
  name: string;
  ws: WebSocket;
  roomCode: string | null;
  isHost: boolean;
}

interface RoomRecord {
  code: string;
  hostId: string;
  clients: Map<string, ConnectedClient>;
}

const rooms = new Map<string, RoomRecord>();
let nextPlayerSeq = 1;

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `SJ${Math.floor(10 + Math.random() * 89)}`;
}

function getLanUrls(port: number): string[] {
  const urls: string[] = [];
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const iface of entries ?? []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        urls.push(`http://${iface.address}:${port}`);
      }
    }
  }
  return urls;
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serveFile(res: http.ServerResponse, filePath: string): boolean {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return false;
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

const server = http.createServer((req, res) => {
  const rawUrl = req.url ?? '/';
  const pathname = decodeURIComponent(rawUrl.split('?')[0]);

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        ok: true,
        rooms: rooms.size,
        lanUrls: getLanUrls(PORT),
      }),
    );
    return;
  }

  if (pathname === '/manifest.json' && fs.existsSync(MANIFEST_PATH)) {
    res.writeHead(200, { 'Content-Type': 'application/manifest+json; charset=utf-8' });
    fs.createReadStream(MANIFEST_PATH).pipe(res);
    return;
  }

  // Prevent directory traversal
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');

  // Serve /assets directly from /public/assets if PC 2 dropped new art without rebuilding
  if (safePath.startsWith(`${path.sep}assets`) || safePath.startsWith('assets')) {
    const publicAsset = path.join(PUBLIC_DIR, safePath);
    if (serveFile(res, publicAsset)) return;
  }

  // Serve compiled Vite static files from /dist
  const distCandidate = path.join(DIST_DIR, safePath === path.sep ? 'index.html' : safePath);
  if (serveFile(res, distCandidate)) return;

  // SPA fallback to /dist/index.html for non-asset routes
  if (!pathname.startsWith('/assets/') && !pathname.startsWith('/api/')) {
    const indexHtml = path.join(DIST_DIR, 'index.html');
    if (serveFile(res, indexHtml)) return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Archivo no encontrado. Ejecuta `npm run build` o `npm run lan`.');
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  const client: ConnectedClient = {
    id: `p_${nextPlayerSeq++}`,
    name: 'Vecino',
    ws,
    roomCode: null,
    isHost: false,
  };

  ws.on('message', (raw) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(String(raw)) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = String(msg.type ?? '');

    if (type === 'CREATE_ROOM') {
      const code = generateRoomCode();
      client.name = String(msg.playerName ?? 'Anfitrión').trim().slice(0, 18) || 'Anfitrión';
      client.roomCode = code;
      client.isHost = true;

      const room: RoomRecord = {
        code,
        hostId: client.id,
        clients: new Map([[client.id, client]]),
      };
      rooms.set(code, room);

      sendJson(ws, {
        type: 'ROOM_CREATED',
        roomCode: code,
        playerId: client.id,
        isHost: true,
        lanUrls: getLanUrls(PORT),
      });
      return;
    }

    if (type === 'JOIN_ROOM') {
      const code = String(msg.roomCode ?? '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        sendJson(ws, { type: 'ERROR', message: `No existe la sala "${code}".` });
        return;
      }
      if (room.clients.size >= 15) {
        sendJson(ws, { type: 'ERROR', message: 'La sala alcanzó el máximo de 15 jugadores.' });
        return;
      }

      client.name = String(msg.playerName ?? 'Vecino').trim().slice(0, 18) || 'Vecino';
      client.roomCode = code;
      client.isHost = false;
      room.clients.set(client.id, client);

      sendJson(ws, {
        type: 'ROOM_JOINED',
        roomCode: code,
        playerId: client.id,
        isHost: false,
      });

      const host = room.clients.get(room.hostId);
      if (host) {
        sendJson(host.ws, {
          type: 'PEER_JOINED',
          playerId: client.id,
          playerName: client.name,
        });
      }
      return;
    }

    if (!client.roomCode) return;
    const room = rooms.get(client.roomCode);
    if (!room) return;

    if (type === 'CLIENT_INPUT' && !client.isHost) {
      const host = room.clients.get(room.hostId);
      if (host) {
        sendJson(host.ws, {
          type: 'CLIENT_INPUT',
          fromPlayerId: client.id,
          input: msg.input,
        });
      }
      return;
    }

    if (type === 'HOST_STATE' && client.isHost) {
      const targetId = String(msg.targetId ?? '');
      const target = room.clients.get(targetId);
      if (target) {
        sendJson(target.ws, {
          type: 'STATE_SNAPSHOT',
          snapshot: msg.snapshot,
        });
      }
      return;
    }

    if (type === 'HOST_REJECT_PEER' && client.isHost) {
      const targetId = String(msg.targetId ?? '');
      const target = room.clients.get(targetId);
      if (target) {
        sendJson(target.ws, {
          type: 'ERROR',
          message: String(msg.message ?? 'No se pudo ingresar a la sala.'),
        });
        target.ws.close();
      }
    }
  });

  ws.on('close', () => {
    if (!client.roomCode) return;
    const room = rooms.get(client.roomCode);
    if (!room) return;

    room.clients.delete(client.id);

    if (client.isHost) {
      for (const peer of room.clients.values()) {
        sendJson(peer.ws, { type: 'HOST_DISCONNECTED' });
      }
      rooms.delete(client.roomCode);
    } else {
      const host = room.clients.get(room.hostId);
      if (host) {
        sendJson(host.ws, {
          type: 'PEER_LEFT',
          playerId: client.id,
        });
      }
    }
  });
});

server.listen(PORT, HOST, () => {
  const lanUrls = getLanUrls(PORT);
  console.log('\n=== TOWN OF SAN JAIME — SERVIDOR LAN (BETA 1) ===');
  console.log(`Local:   http://localhost:${PORT}`);
  if (lanUrls.length > 0) {
    for (const url of lanUrls) {
      console.log(`Red LAN: ${url}`);
    }
  } else {
    console.log('Red LAN: no se detectó interfaz IPv4 externa.');
  }
  console.log(`WebSocket relay: ws://localhost:${PORT}/ws`);
  console.log(`Static dist:     ${DIST_DIR}\n`);
});
