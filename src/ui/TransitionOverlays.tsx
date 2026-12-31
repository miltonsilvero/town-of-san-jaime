import type { ClientInput, GameStateSnapshot } from '../shared/types.ts';
import { getRoleDef } from '../game/roles/index.ts';

interface TransitionOverlaysProps {
  state: GameStateSnapshot;
  onSendInput: (input: ClientInput) => void;
}

export function DuskOverlay({ state }: { state: GameStateSnapshot }) {
  const roleDef = state.self.role ? getRoleDef(state.self.role) : null;

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center p-6 text-center ${
        state.isFullMoon ? 'bg-[#09101f]/95' : 'bg-[#120d0c]/95'
      }`}
    >
      <div className="max-w-md space-y-4">
        <p
          className={`text-xs font-semibold uppercase tracking-widest ${
            state.isFullMoon ? 'text-[#9ec5f0]' : 'text-[#d4976a]'
          }`}
        >
          Noche {state.nightNumber} {state.isFullMoon ? '· Luna Llena' : '· Cae la tarde'}
        </p>
        <h1 className="font-display text-3xl font-bold text-[#f7efe0] sm:text-4xl">
          Anochece en San Jaime...
        </h1>
        {state.isFullMoon && (
          <p className="rounded border border-[#4e6f91] bg-[#172536] px-3 py-2 text-xs text-[#cfe4fb]">
            Luna Llena sobre el pueblo: el Lobizón Alfa despierta su furia mortal.
          </p>
        )}
        {roleDef && (
          <div className="rounded-lg border border-[#45392e] bg-[#1e1915] p-4 text-left">
            <p className="text-xs uppercase tracking-wider text-[#b5a48d]">Tu rol secreto</p>
            <p className="font-display mt-1 text-xl font-bold text-[#f3ead8]">{roleDef.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#cbbca6]">{roleDef.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function DawnOverlay({ state }: { state: GameStateSnapshot }) {
  // First 1 second: crisp cut to black ("Amanece en San Jaime..."), then reveal Plaza walk animation
  const remainingMs = state.phaseEndsAt - state.serverTime;
  const inBlackCut = remainingMs > 2800;

  if (!inBlackCut) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-6 z-30 flex justify-center">
        <div className="rounded-md border border-[#785e32] bg-[#211a12]/92 px-4 py-2 text-xs font-semibold text-[#f7e7c4]">
          Día {state.nightNumber}: los vecinos se reúnen en la Plaza Central...
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f0b08] p-6 text-center">
      <div className="space-y-2 border-y border-[#5c4529] px-6 py-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#e6b85c]">
          Día {state.nightNumber}
        </p>
        <h1 className="font-display text-3xl font-bold text-[#f7efe0] sm:text-4xl">
          Amanece en San Jaime...
        </h1>
        <p className="text-xs text-[#cbbca6]">Regresando a la Plaza Central</p>
      </div>
    </div>
  );
}

export function GameOverOverlay({ state, onSendInput }: TransitionOverlaysProps) {
  const selfPlayer = state.players.find((p) => p.id === state.self.playerId);
  const winner = state.winner;

  const factionTitle: Record<string, string> = {
    PUEBLO: 'Victoria del Pueblo',
    LOBIZONES: 'Victoria de los Lobizones',
    PRIMO_JUAN: 'Victoria de Primo Juan',
    UMBANDA: 'Victoria de la Secta Umbanda',
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#120f0d]/95 p-4">
      <div className="w-full max-w-2xl space-y-5 rounded-lg border border-[#544538] bg-[#211c17] p-6">
        <header className="space-y-1 border-b border-[#3a3027] pb-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#d4976a]">
            Partida finalizada · {state.nightNumber} noches jugadas
          </p>
          <h1 className="font-display text-3xl font-bold text-[#f7efe0]">
            {winner ? factionTitle[winner.faction] ?? winner.faction : 'Fin de la partida'}
          </h1>
          {winner && <p className="text-sm text-[#cbbca6]">{winner.reason}</p>}
        </header>

        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#3a3027] text-[#b5a48d]">
              <tr>
                <th className="py-2 pr-2">Jugador</th>
                <th className="py-2 pr-2">Rol</th>
                <th className="py-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2e261f]">
              {state.players.map((p) => {
                const role = p.knownRole ? getRoleDef(p.knownRole) : null;
                return (
                  <tr key={p.id}>
                    <td className="py-2 pr-2 font-medium text-[#f3ead8]">{p.name}</td>
                    <td className="py-2 pr-2 text-[#e5d8c3]">
                      {role ? `${role.name} (${role.faction})` : 'Desconocido'}
                    </td>
                    <td className="py-2">
                      <span className={p.alive ? 'text-[#7ee787]' : 'text-[#ff8a80]'}>
                        {p.alive ? 'Sobrevivió' : 'Falleció'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {selfPlayer?.isHost ? (
          <button
            type="button"
            onClick={() => onSendInput({ type: 'RETURN_TO_LOBBY' })}
            className="min-h-12 w-full rounded-md bg-[#b85a32] px-4 text-sm font-bold text-white hover:bg-[#cc693e]"
          >
            Volver a la sala de espera
          </button>
        ) : (
          <p className="text-center text-xs text-[#b5a48d]">
            Esperando a que el anfitrión reinicie la sala...
          </p>
        )}
      </div>
    </div>
  );
}
