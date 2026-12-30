import { useState, type FormEvent } from 'react';
import type { ClientInput, GameStateSnapshot } from '../shared/types.ts';
import { getRoleDef } from '../game/roles/index.ts';

interface DayMeetingOverlayProps {
  state: GameStateSnapshot;
  onSendInput: (input: ClientInput) => void;
}

export function DayMeetingOverlay({ state, onSendInput }: DayMeetingOverlayProps) {
  const [chatText, setChatText] = useState('');
  const [minimized, setMinimized] = useState(false);
  const [selectedAbilityTarget, setSelectedAbilityTarget] = useState('');

  const selfPlayer = state.players.find((p) => p.id === state.self.playerId);
  const roleDef = state.self.role ? getRoleDef(state.self.role) : null;
  const secondsLeft = Math.max(0, Math.ceil((state.phaseEndsAt - state.serverTime) / 1000));

  const alivePlayers = state.players.filter((p) => p.alive);
  const otherAlivePlayers = alivePlayers.filter((p) => p.id !== state.self.playerId);
  const myVote = state.dayVotes[state.self.playerId] ?? null;

  // Tally votes respecting revealed Intendente x2 weight
  const voteCounts = new Map<string, number>();
  let skipCount = 0;
  for (const [voterId, targetId] of Object.entries(state.dayVotes)) {
    const voter = state.players.find((p) => p.id === voterId);
    const weight = voter?.voteWeight ?? 1;
    if (targetId === 'SKIP') {
      skipCount += weight;
    } else {
      voteCounts.set(targetId, (voteCounts.get(targetId) ?? 0) + weight);
    }
  }

  const handleChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendInput({
      type: 'CHAT',
      channel: selfPlayer?.alive ? 'DAY' : 'GHOST',
      text: chatText,
    });
    setChatText('');
  };

  if (minimized) {
    return (
      <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="min-h-12 rounded-md border border-[#e6b85c] bg-[#231e19]/95 px-5 text-sm font-bold text-[#f3ead8] shadow-lg"
        >
          Volver a la reunión de la Plaza ({secondsLeft}s)
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#14110e]/82 p-3 sm:p-5">
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#544538] bg-[#211c17]">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a3027] bg-[#1a1612] px-4 py-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#d4976a]">
              Reunión en la Plaza · Día {state.nightNumber}
            </p>
            <h1 className="font-display text-lg font-bold text-[#f7efe0] sm:text-xl">
              Debate y votación ({secondsLeft}s)
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {roleDef && (
              <span className="rounded border border-[#4a3d32] bg-[#26201b] px-2.5 py-1 text-xs text-[#e5d8c3]">
                Tu rol: <strong>{roleDef.name}</strong>
              </span>
            )}
            <button
              type="button"
              onClick={() => setMinimized(true)}
              className="min-h-11 rounded border border-[#4a3d32] px-3 text-xs text-[#cbbca6] hover:bg-[#2d2620]"
            >
              Ver Plaza
            </button>
            {selfPlayer?.isHost && (
              <button
                type="button"
                onClick={() => onSendInput({ type: 'FORCE_NEXT_PHASE' })}
                className="min-h-11 rounded border border-[#5d4b3a] bg-[#2d241c] px-3 text-xs text-[#e6b85c]"
              >
                Cerrar votación
              </button>
            )}
          </div>
        </header>

        {/* Night Summary Strip */}
        <div className="border-b border-[#362d25] bg-[#29221c] px-4 py-2 text-xs text-[#e5d8c3]">
          {state.nightSummary.casualties.length === 0 ? (
            <span>Amaneció sin víctimas tras la Noche {state.nightNumber}.</span>
          ) : (
            <span className="text-[#ffb8b8]">
              Víctimas de la noche:{' '}
              {state.nightSummary.casualties.map((c) => `${c.playerName} (${c.reason})`).join(' · ')}
            </span>
          )}
        </div>

        {/* Daytime Role Abilities Strip */}
        {selfPlayer?.alive && (
          <DayAbilitiesBar
            state={state}
            otherAlivePlayers={otherAlivePlayers}
            selectedTarget={selectedAbilityTarget}
            onSelectTarget={setSelectedAbilityTarget}
            onSendInput={onSendInput}
          />
        )}

        {/* Main 2-column grid: Voting + Town Chat */}
        <div className="grid min-h-0 flex-1 gap-0 md:grid-cols-12">
          {/* Voting column */}
          <section className="flex min-h-0 flex-col border-b border-[#3a3027] p-4 md:col-span-6 md:border-b-0 md:border-r">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#cbbca6]">
                Votación ({Object.keys(state.dayVotes).length}/{alivePlayers.length})
              </h2>
              {selfPlayer?.alive && (
                <button
                  type="button"
                  onClick={() => onSendInput({ type: 'VOTE', targetId: 'SKIP' })}
                  className={`min-h-11 rounded border px-3 text-xs font-semibold ${
                    myVote === 'SKIP'
                      ? 'border-[#e6b85c] bg-[#423522] text-[#fff4d4]'
                      : 'border-[#4a3d32] bg-[#181512] text-[#cbbca6] hover:bg-[#2a231d]'
                  }`}
                >
                  Omitir voto ({skipCount})
                </button>
              )}
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {state.players.map((p) => {
                const count = voteCounts.get(p.id) ?? 0;
                const isSelected = myVote === p.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 ${
                      !p.alive
                        ? 'border-[#2f2721] bg-[#191512] opacity-55'
                        : isSelected
                          ? 'border-[#b85a32] bg-[#362219]'
                          : 'border-[#3d3228] bg-[#1b1713]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#f3ead8]">
                        {p.name}
                        {p.isRevealedIntendente && (
                          <span className="ml-2 rounded bg-[#4a3b1f] px-1.5 py-0.5 text-[10px] font-bold text-[#f4ca64]">
                            INTENDENTE x2
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#a89882]">
                        {!p.alive ? 'Fallecido' : p.votedFor ? 'Ya votó' : 'Pensando voto'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {count > 0 && (
                        <span className="rounded bg-[#3b2922] px-2 py-1 font-mono text-xs font-bold text-[#f3ead8]">
                          {count}
                        </span>
                      )}
                      {p.alive && selfPlayer?.alive && p.id !== state.self.playerId && (
                        <button
                          type="button"
                          onClick={() => onSendInput({ type: 'VOTE', targetId: p.id })}
                          className={`min-h-11 rounded px-3 text-xs font-semibold ${
                            isSelected
                              ? 'bg-[#b85a32] text-white'
                              : 'border border-[#544538] bg-[#26201b] text-[#f3ead8] hover:bg-[#352c24]'
                          }`}
                        >
                          {isSelected ? 'Votado' : 'Votar'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Town Chat column */}
          <section className="flex min-h-0 flex-col p-4 md:col-span-6">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#cbbca6]">
              Chat del pueblo
            </h2>
            <div className="mb-3 flex-1 space-y-2 overflow-y-auto rounded-md border border-[#362d25] bg-[#161310] p-3 text-xs">
              {state.chats.system.slice(-6).map((m) => (
                <p key={m.id} className="text-[#d4976a]">
                  {m.text}
                </p>
              ))}
              {state.chats.day.map((m) => (
                <p key={m.id} className="text-sm leading-snug text-[#f3ead8]">
                  <span className="font-semibold text-[#e6b85c]">{m.senderName}: </span>
                  {m.text}
                </p>
              ))}
              {!selfPlayer?.alive &&
                state.chats.ghost.map((m) => (
                  <p key={m.id} className="text-sm leading-snug text-[#d9c4f7]">
                    <span className="font-semibold text-[#c5a3f5]">[Fantasma] {m.senderName}: </span>
                    {m.text}
                  </p>
                ))}
              {state.chats.day.length === 0 && (
                <p className="text-[#8d7d69]">Comienza el debate. Comparte sospechas y coartadas.</p>
              )}
            </div>

            <form onSubmit={handleChat} className="flex gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder={
                  selfPlayer?.alive ? 'Hablar en la Plaza...' : 'Chat privado entre fantasmas...'
                }
                className="min-h-11 flex-1 rounded-md border border-[#544538] bg-[#161310] px-3 text-sm text-[#f3ead8] placeholder:text-[#7c6e5e]"
              />
              <button
                type="submit"
                className={`min-h-11 rounded-md px-4 text-sm font-semibold text-white ${
                  selfPlayer?.alive
                    ? 'bg-[#b85a32] hover:bg-[#cc693e]'
                    : 'bg-[#6b4d8f] hover:bg-[#7d5ba6]'
                }`}
              >
                Enviar
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}

function DayAbilitiesBar({
  state,
  otherAlivePlayers,
  selectedTarget,
  onSelectTarget,
  onSendInput,
}: {
  state: GameStateSnapshot;
  otherAlivePlayers: GameStateSnapshot['players'];
  selectedTarget: string;
  onSelectTarget: (id: string) => void;
  onSendInput: (input: ClientInput) => void;
}) {
  const role = state.self.role;
  const selfPlayer = state.players.find((p) => p.id === state.self.playerId);

  if (role !== 'pombero' && role !== 'intendente' && role !== 'cura' && role !== 'comisario') {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[#3a3027] bg-[#1e1a16] px-4 py-2.5 text-xs">
      {role === 'intendente' && (
        <button
          type="button"
          disabled={Boolean(selfPlayer?.isRevealedIntendente)}
          onClick={() => onSendInput({ type: 'INTENDENTE_REVEAL' })}
          className="min-h-11 rounded bg-[#a87c2d] px-4 font-bold text-[#181512] hover:bg-[#c4943b] disabled:opacity-50"
        >
          {selfPlayer?.isRevealedIntendente
            ? 'Cargo revelado: tu voto vale x2'
            : 'Revelar cargo de Intendente (Voto x2)'}
        </button>
      )}

      {(role === 'pombero' || role === 'cura' || role === 'comisario') && (
        <>
          <label htmlFor="day-ability-target" className="text-[#cbbca6]">
            Objetivo de habilidad:
          </label>
          <select
            id="day-ability-target"
            value={selectedTarget}
            onChange={(e) => onSelectTarget(e.target.value)}
            className="min-h-11 rounded border border-[#544538] bg-[#14110f] px-3 text-xs text-[#f3ead8]"
          >
            <option value="">Seleccionar vecino...</option>
            {otherAlivePlayers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </>
      )}

      {role === 'pombero' && (
        <button
          type="button"
          disabled={!selectedTarget || !state.self.pomberoCanWhistle}
          onClick={() => onSendInput({ type: 'POMBERO_WHISTLE', targetId: selectedTarget })}
          className="min-h-11 rounded bg-[#8a5724] px-4 font-semibold text-white hover:bg-[#a3682c] disabled:opacity-45"
        >
          {!state.self.pomberoCanWhistle
            ? 'Silbido desactivado (último Lobizón)'
            : state.self.pomberoWhistleTargetId
              ? 'Cambiar víctima del silbido'
              : 'Silbar al anochecer'}
        </button>
      )}

      {role === 'cura' && (
        <button
          type="button"
          disabled={!selectedTarget || state.self.curaHolyWaterUsed}
          onClick={() => onSendInput({ type: 'CURA_HOLY_WATER', targetId: selectedTarget })}
          className="min-h-11 rounded bg-[#2d6d8c] px-4 font-semibold text-white hover:bg-[#3883a6] disabled:opacity-45"
        >
          {state.self.curaHolyWaterUsed
            ? 'Agua bendita ya utilizada'
            : 'Arrojar agua bendita (1 vez)'}
        </button>
      )}

      {role === 'comisario' && (
        <button
          type="button"
          disabled={!selectedTarget}
          onClick={() => onSendInput({ type: 'COMISARIO_JAIL', targetId: selectedTarget })}
          className="min-h-11 rounded bg-[#4e6f91] px-4 font-semibold text-white hover:bg-[#5e83a8] disabled:opacity-45"
        >
          {state.self.jailedPlayerId
            ? 'Cambiar preso de esta noche'
            : 'Encarcelar esta noche'}
        </button>
      )}
    </div>
  );
}
