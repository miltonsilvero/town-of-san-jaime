import { useState, type FormEvent } from 'react';
import type { ClientInput, GameStateSnapshot } from '../shared/types.ts';

interface JailChatOverlayProps {
  state: GameStateSnapshot;
  isPrisoner: boolean;
  onSendInput: (input: ClientInput) => void;
  onClose?: () => void;
}

export function JailChatOverlay({ state, isPrisoner, onSendInput, onClose }: JailChatOverlayProps) {
  const [text, setText] = useState('');
  const [confirmExecute, setConfirmExecute] = useState(false);

  const prisoner = state.players.find((p) => p.id === state.self.jailedPlayerId);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendInput({ type: 'CHAT', channel: 'JAIL', text });
    setText('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Interrogatorio en la Comisaría"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d1016]/92 p-4"
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-lg border border-[#4e6f91] bg-[#171d26] p-4 shadow-xl">
        <header className="flex items-start justify-between gap-3 border-b border-[#2c3a4d] pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8eb4db]">
              Celda de la Comisaría
            </p>
            <h2 className="font-display text-xl font-bold text-[#f3ead8]">
              {isPrisoner
                ? 'Estás encarcelado esta noche'
                : `Interrogando a ${prisoner?.name ?? 'Preso'}`}
            </h2>
            <p className="mt-1 text-xs text-[#b8c6d8]">
              {isPrisoner
                ? 'No puedes moverte ni usar habilidades hasta el amanecer. Responde al Comisario.'
                : 'Chat privado con tu prisionero. Puedes ejecutarlo una sola vez por partida.'}
            </p>
          </div>
          {!isPrisoner && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-md border border-[#3c4e66] px-3 text-xs font-medium text-[#dce6f2] hover:bg-[#232f40]"
            >
              Volver al mapa
            </button>
          )}
        </header>

        <div className="my-3 flex-1 space-y-2 overflow-y-auto rounded-md border border-[#273445] bg-[#11161d] p-3 text-sm">
          {state.chats.jail.length === 0 ? (
            <p className="text-xs text-[#7f92aa]">
              El interrogatorio comenzó. Escribe un mensaje para hablar en privado.
            </p>
          ) : (
            state.chats.jail.map((m) => (
              <div key={m.id} className="leading-snug">
                <span className="font-semibold text-[#8eb4db]">{m.senderName}: </span>
                <span className="text-[#eef3f8]">{m.text}</span>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escribe en la celda..."
            className="min-h-11 flex-1 rounded-md border border-[#3a4b61] bg-[#10151c] px-3 text-sm text-[#eef3f8] placeholder:text-[#6f8096]"
          />
          <button
            type="submit"
            className="min-h-11 rounded-md bg-[#4e6f91] px-4 text-sm font-semibold text-white hover:bg-[#5e83a8]"
          >
            Enviar
          </button>
        </form>

        {!isPrisoner && !state.self.comisarioExecuteUsed && prisoner?.alive && (
          <div className="mt-3 border-t border-[#2c3a4d] pt-3">
            {!confirmExecute ? (
              <button
                type="button"
                onClick={() => setConfirmExecute(true)}
                className="min-h-11 w-full rounded-md border border-[#a63232] bg-[#361818] px-4 text-sm font-semibold text-[#ffd8d8] hover:bg-[#4a2020]"
              >
                Ejecutar preso (1 uso por partida)
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSendInput({ type: 'COMISARIO_EXECUTE' });
                    setConfirmExecute(false);
                    onClose?.();
                  }}
                  className="min-h-11 flex-1 rounded-md bg-[#a63232] px-4 text-sm font-bold text-white hover:bg-[#be3c3c]"
                >
                  Confirmar ejecución de {prisoner.name}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExecute(false)}
                  className="min-h-11 rounded-md border border-[#3c4e66] px-4 text-sm text-[#dce6f2]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
