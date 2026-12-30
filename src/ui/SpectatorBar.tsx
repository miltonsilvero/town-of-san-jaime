import { useState, type FormEvent } from 'react';
import { ZONE_LABELS } from '../shared/contract.ts';
import type { ClientInput, GameStateSnapshot } from '../shared/types.ts';
import type { SpectatorConfig } from '../game/scenes/SanJaimeScene.ts';
import { ROLE_DEFINITIONS } from '../game/roles/index.ts';
import { VirtualJoystick } from './VirtualJoystick.tsx';

interface SpectatorBarProps {
  state: GameStateSnapshot;
  spectator: SpectatorConfig;
  onChangeSpectator: (next: SpectatorConfig) => void;
  onVirtualMove: (dx: number, dy: number) => void;
  onSendInput: (input: ClientInput) => void;
}

export function SpectatorBar({
  state,
  spectator,
  onChangeSpectator,
  onVirtualMove,
  onSendInput,
}: SpectatorBarProps) {
  const [showGhostChat, setShowGhostChat] = useState(false);
  const [ghostMsg, setGhostMsg] = useState('');

  const spectatable = state.players.filter((p) => p.alive && !p.isJailed);
  const currentIdx = Math.max(
    0,
    spectatable.findIndex((p) => p.id === spectator.targetId),
  );
  const currentTarget = spectatable[currentIdx] ?? null;

  const cycle = (delta: number) => {
    if (spectatable.length === 0) return;
    const nextIdx = (currentIdx + delta + spectatable.length) % spectatable.length;
    onChangeSpectator({ mode: 'follow', targetId: spectatable[nextIdx].id });
  };

  const handleGhostSend = (e: FormEvent) => {
    e.preventDefault();
    if (!ghostMsg.trim()) return;
    onSendInput({ type: 'CHAT', channel: 'GHOST', text: ghostMsg });
    setGhostMsg('');
  };

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {/* Virtual joystick in free-roam ghost camera mode */}
        <div className="pointer-events-auto">
          {spectator.mode === 'free' && <VirtualJoystick onMove={onVirtualMove} />}
        </div>

        {/* Center Spectator Control Bar */}
        <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-2 rounded-lg border border-[#544538] bg-[#181512]/94 px-3 py-2.5 text-xs shadow-xl">
          <span className="rounded bg-[#3d1c24] px-2 py-1 font-bold uppercase tracking-wider text-[#f5c2d0]">
            Modo Espectador
          </span>

          <button
            type="button"
            onClick={() =>
              onChangeSpectator({
                mode: spectator.mode === 'follow' ? 'free' : 'follow',
                targetId: currentTarget?.id ?? null,
              })
            }
            className="min-h-11 rounded border border-[#6e5a47] bg-[#2a231c] px-3 font-semibold text-[#f3ead8] hover:bg-[#382f26]"
          >
            {spectator.mode === 'follow' ? 'Cambiar a cámara libre' : 'Seguir jugador'}
          </button>

          {spectator.mode === 'follow' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={spectatable.length <= 1}
                onClick={() => cycle(-1)}
                className="min-h-11 rounded border border-[#4a3d32] bg-[#231e19] px-3 font-semibold text-[#f3ead8] hover:bg-[#302822] disabled:opacity-40"
              >
                Anterior
              </button>
              <div className="min-w-36 px-2 text-center">
                <p className="truncate font-semibold text-[#f3ead8]">
                  {currentTarget ? currentTarget.name : 'Sin jugadores visibles'}
                </p>
                {currentTarget && (
                  <p className="text-[11px] text-[#cbbca6]">
                    {currentTarget.zoneId ? ZONE_LABELS[currentTarget.zoneId] : 'Calles'}
                    {currentTarget.knownRole ? ` · ${ROLE_DEFINITIONS[currentTarget.knownRole].name}` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={spectatable.length <= 1}
                onClick={() => cycle(1)}
                className="min-h-11 rounded border border-[#4a3d32] bg-[#231e19] px-3 font-semibold text-[#f3ead8] hover:bg-[#302822] disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          )}

          {spectator.mode === 'free' && (
            <span className="px-1 text-[#cbbca6]">Usa WASD / Flechas / Joystick para volar por San Jaime</span>
          )}

          <button
            type="button"
            onClick={() => setShowGhostChat(true)}
            className="min-h-11 rounded border border-[#5d4d6e] bg-[#241d2c] px-3 font-semibold text-[#e6d6fa] hover:bg-[#31273d]"
          >
            Chat Fantasmas ({state.chats.ghost.length})
          </button>
        </div>

        <div className="hidden w-28 sm:block" />
      </div>

      {showGhostChat && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chat de fantasmas"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-[#5d4d6e] bg-[#1c1822] p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-[#342b40] pb-2">
              <h2 className="font-display text-lg font-bold text-[#efe6fa]">Chat de Fantasmas</h2>
              <button
                type="button"
                onClick={() => setShowGhostChat(false)}
                className="min-h-10 rounded border border-[#4f4161] px-3 text-xs text-[#d6c8eb]"
              >
                Cerrar
              </button>
            </div>
            <div className="mb-3 max-h-56 space-y-1.5 overflow-y-auto rounded bg-[#131018] p-3 text-xs">
              {state.chats.ghost.length === 0 ? (
                <p className="text-[#9486a8]">Solo los jugadores fallecidos pueden leer este chat.</p>
              ) : (
                state.chats.ghost.map((m) => (
                  <p key={m.id} className="text-[#e6daf7]">
                    <span className="font-semibold text-[#c5a3f5]">{m.senderName}: </span>
                    {m.text}
                  </p>
                ))
              )}
            </div>
            <form onSubmit={handleGhostSend} className="flex gap-2">
              <input
                type="text"
                value={ghostMsg}
                onChange={(e) => setGhostMsg(e.target.value)}
                placeholder="Mensaje entre fantasmas..."
                className="min-h-11 flex-1 rounded border border-[#4f4161] bg-[#131018] px-3 text-sm text-[#efe6fa]"
              />
              <button
                type="submit"
                className="min-h-11 rounded bg-[#6b4d8f] px-4 text-sm font-semibold text-white"
              >
                Enviar
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
