import { useState, type FormEvent } from 'react';
import { MAP_LAYOUT_IDS, MAP_LAYOUT_LABELS, type MapLayoutId } from '../shared/contract.ts';
import type { ClientInput, GameStateSnapshot, RoleId } from '../shared/types.ts';
import { ALL_ROLE_IDS, ROLE_DEFINITIONS } from '../game/roles/index.ts';

interface LobbyScreenProps {
  state: GameStateSnapshot | null;
  lanUrls: string[];
  connectionStatus: 'disconnected' | 'connecting' | 'connected' | 'error';
  connectionError: string | null;
  onCreateRoom: (playerName: string) => Promise<void>;
  onStartQuickSandbox: (playerName: string) => Promise<void>;
  onOpenRoleInspector: () => void;
  onJoinRoom: (roomCode: string, playerName: string) => Promise<void>;
  onSendInput: (input: ClientInput) => void;
  onLeaveRoom: () => void;
}

export function LobbyScreen({
  state,
  lanUrls,
  connectionStatus,
  connectionError,
  onCreateRoom,
  onStartQuickSandbox,
  onOpenRoleInspector,
  onJoinRoom,
  onSendInput,
  onLeaveRoom,
}: LobbyScreenProps) {
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showRoleGuide, setShowRoleGuide] = useState(false);
  const [chatText, setChatText] = useState('');

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const clean = playerName.trim() || 'Anfitrión';
    setLocalError(null);
    setSubmitting(true);
    try {
      await onCreateRoom(clean);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Error al crear la sala.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSandbox = async () => {
    const clean = playerName.trim() || 'Tester';
    setLocalError(null);
    setSubmitting(true);
    try {
      await onStartQuickSandbox(clean);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudo iniciar el entorno de pruebas.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = playerName.trim() || 'Vecino';
    const cleanCode = joinCode.trim().toUpperCase();
    if (cleanCode.length < 3) {
      setLocalError('Ingresa el código de sala de 4 letras.');
      return;
    }
    setLocalError(null);
    setSubmitting(true);
    try {
      await onJoinRoom(cleanCode, cleanName);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudo unir a la sala.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendInput({ type: 'CHAT', channel: 'DAY', text: chatText });
    setChatText('');
  };

  // Pre-room landing view
  if (!state) {
    return (
      <main className="flex h-dvh w-full items-center justify-center overflow-y-auto bg-[#181512] p-4 sm:p-6">
        <div className="w-full max-w-2xl space-y-6">
          <header className="space-y-2 border-b border-[#3a3027] pb-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#d4976a]">
              Red local (LAN) · Hasta 15 jugadores
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#f7efe0] sm:text-4xl">
              Town of San Jaime
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#cbbca6]">
              Deducción social y exploración nocturna en el pueblo. Crea una sala desde la PC anfitriona o únete desde cualquier celular en la misma red Wi-Fi.
            </p>
          </header>

          {(localError || connectionError) && (
            <div
              role="alert"
              className="rounded-md border border-[#a63232] bg-[#361818] px-4 py-3 text-sm text-[#ffd8d8]"
            >
              {localError ?? connectionError}
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            <form
              onSubmit={handleCreate}
              className="flex flex-col justify-between space-y-4 rounded-lg border border-[#45392e] bg-[#231e19] p-5"
            >
              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#f3ead8]">
                  Crear sala anfitriona
                </h2>
                <p className="text-xs leading-relaxed text-[#c2b29b]">
                  Tu dispositivo ejecuta la simulación de la partida y coordina a los demás jugadores conectados por LAN.
                </p>
                <div className="space-y-1.5">
                  <label htmlFor="host-name" className="block text-xs font-medium text-[#e5d8c3]">
                    Tu nombre en el pueblo
                  </label>
                  <input
                    id="host-name"
                    type="text"
                    maxLength={18}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Tu nombre"
                    className="min-h-11 w-full rounded-md border border-[#544538] bg-[#181512] px-3 py-2 text-sm text-[#f3ead8] placeholder:text-[#7c6e5e]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || connectionStatus === 'connecting'}
                className="min-h-11 w-full rounded-md bg-[#b85a32] px-4 py-2.5 text-sm font-semibold text-[#fff9f2] transition-colors hover:bg-[#cc693e] active:bg-[#9c4926] disabled:opacity-50"
              >
                {submitting ? 'Conectando...' : 'Crear sala LAN'}
              </button>
            </form>

            <form
              onSubmit={handleJoin}
              className="flex flex-col justify-between space-y-4 rounded-lg border border-[#45392e] bg-[#231e19] p-5"
            >
              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#f3ead8]">
                  Unirse a una sala
                </h2>
                <div className="space-y-1.5">
                  <label htmlFor="join-name" className="block text-xs font-medium text-[#e5d8c3]">
                    Tu nombre
                  </label>
                  <input
                    id="join-name"
                    type="text"
                    maxLength={18}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Tu nombre"
                    className="min-h-11 w-full rounded-md border border-[#544538] bg-[#181512] px-3 py-2 text-sm text-[#f3ead8] placeholder:text-[#7c6e5e]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="join-code" className="block text-xs font-medium text-[#e5d8c3]">
                    Código de sala
                  </label>
                  <input
                    id="join-code"
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Ej. A7K2"
                    className="min-h-11 w-full rounded-md border border-[#544538] bg-[#181512] px-3 py-2 font-mono text-sm uppercase tracking-widest text-[#f3ead8] placeholder:text-[#7c6e5e]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || connectionStatus === 'connecting'}
                className="min-h-11 w-full rounded-md border border-[#6e5a47] bg-[#2d2620] px-4 py-2.5 text-sm font-semibold text-[#f3ead8] transition-colors hover:bg-[#3a3129] active:bg-[#241e19] disabled:opacity-50"
              >
                Unirse con código
              </button>
            </form>
          </div>

          <div className="rounded-lg border border-[#785e32] bg-[#241e16] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display text-base font-semibold text-[#f7d98c]">
                  Entorno de Pruebas de Roles (Sandbox)
                </h2>
                <p className="text-xs text-[#cbbca6]">
                  Inicia al instante con los 11 roles y 10 bots activos. Incluye panel en vivo para cambiar de rol, teletransportarte, probar Luna Llena, niebla y modo espectador.
                </p>
              </div>
              <button
                type="button"
                disabled={submitting || connectionStatus === 'connecting'}
                onClick={handleQuickSandbox}
                className="min-h-11 shrink-0 rounded-md border border-[#e6b85c] bg-[#3b2e1a] px-4 py-2 text-sm font-bold text-[#fff1cc] hover:bg-[#4d3c22] disabled:opacity-50"
              >
                Abrir entorno de pruebas
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#342b23] pt-4 text-xs text-[#a89882]">
            <span>Modo Online (PeerJS): Próximamente</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenRoleInspector}
                className="min-h-11 rounded-md border border-[#b85a32] bg-[#2f1f17] px-3.5 py-2 text-xs font-semibold text-[#ffe8d6] hover:bg-[#3f291e]"
              >
                Inspector de Roles y Sprites
              </button>
              <button
                type="button"
                onClick={() => setShowRoleGuide((v) => !v)}
                className="min-h-11 rounded-md border border-[#4a3d32] px-3 py-2 text-xs font-medium text-[#e5d8c3] hover:bg-[#2a231d]"
              >
                {showRoleGuide ? 'Ocultar lista rápida' : 'Lista rápida'}
              </button>
            </div>
          </div>

          {showRoleGuide && <RoleGuidePanel />}
        </div>
      </main>
    );
  }

  // Waiting room inside a created/joined room
  const selfPlayer = state.players.find((p) => p.id === state.self.playerId);
  const isHost = Boolean(selfPlayer?.isHost);
  const canStart = state.players.length >= 4;

  return (
    <main className="flex h-dvh w-full flex-col overflow-y-auto bg-[#181512]/92 p-4 sm:p-6">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3a3027] pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#d4976a]">
              Sala de espera
            </p>
            <h1 className="font-display text-2xl font-bold text-[#f7efe0] sm:text-3xl">
              Código: <span className="font-mono tracking-widest text-[#e6b85c]">{state.roomCode}</span>
            </h1>
            {isHost && lanUrls.length > 0 && (
              <p className="mt-1 text-xs text-[#cbbca6]">
                Dirección LAN para celulares:{' '}
                <span className="font-mono text-[#f3ead8]">{lanUrls[0]}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenRoleInspector}
              className="min-h-11 rounded-md border border-[#b85a32] bg-[#2f1f17] px-3.5 py-2 text-xs font-semibold text-[#ffe8d6] hover:bg-[#3f291e]"
            >
              Inspector de Roles y Sprites
            </button>
            <button
              type="button"
              onClick={() => setShowRoleGuide((v) => !v)}
              className="min-h-11 rounded-md border border-[#4a3d32] bg-[#231e19] px-3.5 py-2 text-xs font-medium text-[#f3ead8] hover:bg-[#2f2822]"
            >
              {showRoleGuide ? 'Cerrar lista' : 'Lista rápida'}
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-11 rounded-md border border-[#6b3434] bg-[#2d1a1a] px-3.5 py-2 text-xs font-medium text-[#ffd8d8] hover:bg-[#3d2121]"
            >
              Salir
            </button>
          </div>
        </header>

        {showRoleGuide && <RoleGuidePanel />}

        <div className="grid flex-1 gap-5 lg:grid-cols-12">
          {/* Roster */}
          <section className="flex flex-col gap-3 rounded-lg border border-[#45392e] bg-[#231e19] p-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#f3ead8]">
                Vecinos conectados ({state.players.length}/15)
              </h2>
              <span className="text-xs text-[#b5a48d]">Mínimo 4</span>
            </div>

            <ul className="divide-y divide-[#332a22] overflow-y-auto">
              {state.players.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="font-medium text-[#f3ead8]">
                    {p.name}
                    {p.id === state.self.playerId && (
                      <span className="ml-2 text-xs text-[#e6b85c]">(Tú)</span>
                    )}
                  </span>
                  <span className="text-xs text-[#b5a48d]">
                    {p.isHost ? 'Anfitrión' : p.isBot ? 'Bot prueba' : 'Jugador'}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Host config + Lobby chat */}
          <section className="flex flex-col gap-4 lg:col-span-7">
            {isHost ? (
              <div className="space-y-4 rounded-lg border border-[#45392e] bg-[#231e19] p-4">
                <h2 className="font-display text-base font-semibold text-[#f3ead8]">
                  Configuración de la partida
                </h2>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="cfg-mode" className="block text-xs text-[#cbbca6]">
                      Modo de juego
                    </label>
                    <select
                      id="cfg-mode"
                      value={state.settings.gameMode}
                      onChange={(e) =>
                        onSendInput({
                          type: 'UPDATE_SETTINGS',
                          settings: { gameMode: e.target.value as 'CLASSIC' | 'PRESENCIAL' },
                        })
                      }
                      className="min-h-11 w-full rounded-md border border-[#544538] bg-[#181512] px-3 text-sm text-[#f3ead8]"
                    >
                      <option value="CLASSIC">Clásico (Beta 1 LAN)</option>
                      <option value="PRESENCIAL">Presencial (Flag preparado)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cfg-night" className="block text-xs text-[#cbbca6]">
                      Duración de la noche
                    </label>
                    <select
                      id="cfg-night"
                      value={state.settings.nightDurationSec}
                      onChange={(e) =>
                        onSendInput({
                          type: 'UPDATE_SETTINGS',
                          settings: { nightDurationSec: Number(e.target.value) },
                        })
                      }
                      className="min-h-11 w-full rounded-md border border-[#544538] bg-[#181512] px-3 text-sm text-[#f3ead8]"
                    >
                      <option value={45}>45 segundos (rápida)</option>
                      <option value={75}>75 segundos (estándar)</option>
                      <option value={105}>105 segundos (extensa)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cfg-bots" className="block text-xs text-[#cbbca6]">
                      Bots de prueba (para testear roles)
                    </label>
                    <select
                      id="cfg-bots"
                      value={state.settings.botCount}
                      onChange={(e) =>
                        onSendInput({
                          type: 'UPDATE_SETTINGS',
                          settings: { botCount: Number(e.target.value) },
                        })
                      }
                      className="min-h-11 w-full rounded-md border border-[#544538] bg-[#181512] px-3 text-sm text-[#f3ead8]"
                    >
                      {[0, 3, 5, 8, 10, 14].map((n) => (
                        <option key={n} value={n}>
                          {n === 0 ? 'Sin bots' : `+${n} bots`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cfg-role" className="block text-xs text-[#cbbca6]">
                      Rol del anfitrión (prueba de roles)
                    </label>
                    <select
                      id="cfg-role"
                      value={state.settings.hostPreferredRole}
                      onChange={(e) =>
                        onSendInput({
                          type: 'UPDATE_SETTINGS',
                          settings: { hostPreferredRole: e.target.value as RoleId | 'RANDOM' },
                        })
                      }
                      className="min-h-11 w-full rounded-md border border-[#544538] bg-[#181512] px-3 text-sm text-[#f3ead8]"
                    >
                      <option value="RANDOM">Aleatorio (partida normal)</option>
                      {ALL_ROLE_IDS.map((rid) => (
                        <option key={rid} value={rid}>
                          {ROLE_DEFINITIONS[rid].name} ({ROLE_DEFINITIONS[rid].faction})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label htmlFor="cfg-map" className="block text-xs text-[#cbbca6]">
                      Disposición del mapa (3 diseños estilo Polus)
                    </label>
                    <select
                      id="cfg-map"
                      value={state.settings.mapLayout}
                      onChange={(e) =>
                        onSendInput({
                          type: 'UPDATE_SETTINGS',
                          settings: { mapLayout: e.target.value as MapLayoutId | 'RANDOM' },
                        })
                      }
                      className="min-h-11 w-full rounded-md border border-[#544538] bg-[#181512] px-3 text-sm text-[#f3ead8]"
                    >
                      <option value="RANDOM">Aleatorio (sortea 1 de las 3 disposiciones al iniciar)</option>
                      {MAP_LAYOUT_IDS.map((lid) => (
                        <option key={lid} value={lid}>
                          {MAP_LAYOUT_LABELS[lid].name} · {MAP_LAYOUT_LABELS[lid].subtitle}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="flex min-h-11 items-center gap-2.5 text-xs text-[#e5d8c3]">
                  <input
                    type="checkbox"
                    checked={state.settings.startWithFullMoon}
                    onChange={(e) =>
                      onSendInput({
                        type: 'UPDATE_SETTINGS',
                        settings: { startWithFullMoon: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-[#b85a32]"
                  />
                  Iniciar directamente en Noche 3 (Luna Llena) para probar al Lobizón Alfa
                </label>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={() => onSendInput({ type: 'START_GAME' })}
                    className="min-h-12 flex-1 rounded-md bg-[#b85a32] px-4 py-3 text-sm font-bold text-[#fff9f2] transition-colors hover:bg-[#cc693e] disabled:opacity-45"
                  >
                    {canStart
                      ? `Iniciar partida (${state.players.length} jugadores)`
                      : 'Faltan jugadores (mínimo 4 o agrega bots)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendInput({ type: 'START_SANDBOX' })}
                    className="min-h-12 rounded-md border border-[#e6b85c] bg-[#362a18] px-4 py-3 text-sm font-bold text-[#f7d98c] hover:bg-[#47371f]"
                  >
                    Entorno de pruebas (11 roles)
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-[#45392e] bg-[#231e19] p-4 text-sm text-[#cbbca6]">
                Esperando a que el anfitrión inicie la partida en San Jaime...
              </div>
            )}

            {/* Lobby Chat */}
            <div className="flex min-h-48 flex-1 flex-col rounded-lg border border-[#45392e] bg-[#231e19] p-4">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#b5a48d]">
                Chat de sala
              </h2>
              <div className="mb-3 flex-1 space-y-1.5 overflow-y-auto text-xs">
                {state.chats.system.slice(-6).map((m) => (
                  <p key={m.id} className="text-[#c2b29b]">
                    {m.text}
                  </p>
                ))}
                {state.chats.day.map((m) => (
                  <p key={m.id} className="text-[#f3ead8]">
                    <span className="font-semibold text-[#e6b85c]">{m.senderName}: </span>
                    {m.text}
                  </p>
                ))}
                {state.chats.day.length === 0 && (
                  <p className="text-[#8d7d69]">Todavía no hay mensajes. Saluda a la sala.</p>
                )}
              </div>
              <form onSubmit={handleChatSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Escribir mensaje..."
                  className="min-h-11 flex-1 rounded-md border border-[#544538] bg-[#181512] px-3 text-sm text-[#f3ead8] placeholder:text-[#7c6e5e]"
                />
                <button
                  type="submit"
                  className="min-h-11 rounded-md border border-[#6e5a47] bg-[#2d2620] px-4 text-sm font-medium text-[#f3ead8] hover:bg-[#3a3129]"
                >
                  Enviar
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function RoleGuidePanel() {
  const groups = [
    { label: 'Lobizones (Oscuridad)', faction: 'LOBIZONES' as const },
    { label: 'Pueblo', faction: 'PUEBLO' as const },
    { label: 'Independientes', faction: 'INDEPENDIENTES' as const },
  ];

  return (
    <section className="space-y-4 rounded-lg border border-[#4a3d32] bg-[#1f1a16] p-4">
      <h2 className="font-display text-lg font-semibold text-[#f3ead8]">
        Los 11 roles de San Jaime (Beta 1)
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {groups.map((g) => (
          <div key={g.faction} className="space-y-2">
            <h3 className="border-b border-[#3a3027] pb-1 text-xs font-bold uppercase tracking-wider text-[#d4976a]">
              {g.label}
            </h3>
            <ul className="space-y-2.5 text-xs">
              {ALL_ROLE_IDS.filter((id) => ROLE_DEFINITIONS[id].faction === g.faction).map((id) => {
                const role = ROLE_DEFINITIONS[id];
                return (
                  <li key={id} className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#f3ead8]">{role.name}</span>
                      <span className="font-mono text-[10px] text-[#b5a48d]">
                        Aura: {role.aura}
                      </span>
                    </div>
                    <p className="leading-relaxed text-[#cbbca6]">{role.description}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
