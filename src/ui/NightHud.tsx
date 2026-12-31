import { useEffect, useState, type FormEvent } from 'react';
import { MAP_LAYOUT_LABELS, ZONE_LABELS } from '../shared/contract.ts';
import type { ClientInput, GameStateSnapshot } from '../shared/types.ts';
import type { SpectatorConfig } from '../game/scenes/SanJaimeScene.ts';
import { getRoleDef } from '../game/roles/index.ts';
import { VirtualJoystick } from './VirtualJoystick.tsx';
import { JailChatOverlay } from './JailChatOverlay.tsx';
import { SpectatorBar } from './SpectatorBar.tsx';

interface NightHudProps {
  state: GameStateSnapshot;
  muted: boolean;
  fullscreenSupported: boolean;
  spectator: SpectatorConfig;
  umbandaGraveModalSignal: number;
  onChangeSpectator: (next: SpectatorConfig) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onVirtualMove: (dx: number, dy: number) => void;
  onSendInput: (input: ClientInput) => void;
}

function compassDirection(fromX: number, fromY: number, toX: number, toY: number): { label: string; tiles: number } {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const tiles = Math.round(Math.hypot(dx, dy) / 32);
  const angle = Math.atan2(dy, dx);
  const octant = Math.round((angle / (Math.PI / 4)) + 8) % 8;
  const dirs = ['Este →', 'Sureste ↘', 'Sur ↓', 'Suroeste ↙', 'Oeste ←', 'Noroeste ↖', 'Norte ↑', 'Noreste ↗'];
  return { label: dirs[octant] ?? 'Cerca', tiles };
}

export function NightHud({
  state,
  muted,
  fullscreenSupported,
  spectator,
  umbandaGraveModalSignal,
  onChangeSpectator,
  onToggleMute,
  onToggleFullscreen,
  onVirtualMove,
  onSendInput,
}: NightHudProps) {
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showWolfChat, setShowWolfChat] = useState(false);
  const [showJailModal, setShowJailModal] = useState(false);
  const [showCuraModal, setShowCuraModal] = useState(false);
  const [showComisarioPick, setShowComisarioPick] = useState(false);
  const [showUmbandaPick, setShowUmbandaPick] = useState(false);
  const [showBaqueanoLog, setShowBaqueanoLog] = useState(false);

  const [wolfMsg, setWolfMsg] = useState('');
  const [curaSelection, setCuraSelection] = useState<string[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowRoleModal(false);
        setShowWolfChat(false);
        setShowJailModal(false);
        setShowCuraModal(false);
        setShowComisarioPick(false);
        setShowUmbandaPick(false);
        setShowBaqueanoLog(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (umbandaGraveModalSignal > 0 && state.self.role === 'lider_umbanda' && !state.self.umbandaCompletedTonight) {
      setShowUmbandaPick(true);
    }
  }, [umbandaGraveModalSignal, state.self.role, state.self.umbandaCompletedTonight]);

  const selfPlayer = state.players.find((p) => p.id === state.self.playerId);
  const roleDef = state.self.role ? getRoleDef(state.self.role) : null;
  const secondsLeft = Math.max(0, Math.ceil((state.phaseEndsAt - state.serverTime) / 1000));
  const cooldownSec = Math.max(0, Math.ceil((state.self.abilityCooldownUntil - state.serverTime) / 1000));
  const wolfWarmupSec = Math.max(0, Math.ceil((state.self.wolfCanAttackAt - state.serverTime) / 1000));
  const wolfRevertSec = Math.max(0, Math.ceil((state.self.wolfRevertAt - state.serverTime) / 1000));
  const zoneLabel = state.self.currentZone ? ZONE_LABELS[state.self.currentZone] : 'Calles de San Jaime';

  const isJailedPrisoner = Boolean(selfPlayer?.isJailed);
  const isComisarioWithPrisoner =
    state.self.role === 'comisario' &&
    Boolean(state.self.jailedPlayerId) &&
    state.players.some((p) => p.id === state.self.jailedPlayerId && p.isJailed);

  const task = state.self.nightTask;
  const nearTask = Boolean(
    task && !task.completed && selfPlayer && Math.hypot(selfPlayer.x - task.x, selfPlayer.y - task.y) <= 64,
  );
  const taskCompass =
    task && !task.completed && selfPlayer
      ? compassDirection(selfPlayer.x, selfPlayer.y, task.x, task.y)
      : null;

  const altarCompass =
    state.self.role === 'lider_umbanda' && !state.self.umbandaCompletedTonight && selfPlayer
      ? compassDirection(selfPlayer.x, selfPlayer.y, state.ritualAltar.x, state.ritualAltar.y)
      : null;

  // Use state.roster for real player names in selection modals (sprites on map remain anonymous!)
  const otherAliveRoster = state.roster.filter((r) => r.alive && r.id !== state.self.playerId);
  const umbandaTarget = state.roster.find((r) => r.id === state.self.umbandaTargetId);
  const umbandaSec = (state.self.umbandaProgressMs / 1000).toFixed(1);
  const hasTargetInRange = Boolean(state.self.inRangeTargetId);

  const handleWolfChat = (e: FormEvent) => {
    e.preventDefault();
    if (!wolfMsg.trim()) return;
    onSendInput({ type: 'CHAT', channel: 'WOLF', text: wolfMsg });
    setWolfMsg('');
  };

  const toggleCuraTarget = (id: string) => {
    setCuraSelection((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= state.self.curaMaxPrayTargets) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  return (
    <>
      {isJailedPrisoner && (
        <JailChatOverlay state={state} isPrisoner={true} onSendInput={onSendInput} />
      )}

      {!isJailedPrisoner && isComisarioWithPrisoner && showJailModal && (
        <JailChatOverlay
          state={state}
          isPrisoner={false}
          onSendInput={onSendInput}
          onClose={() => setShowJailModal(false)}
        />
      )}

      {/* Top HUD Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-md border border-[#45392e] bg-[#181512]/90 px-3 py-2 text-xs">
          <span className="font-mono text-sm font-bold text-[#f3ead8]">{secondsLeft}s</span>
          <span className="text-[#b5a48d]">Noche {state.nightNumber}</span>
          {state.isFullMoon && (
            <span className="rounded bg-[#293d54] px-2 py-0.5 font-semibold text-[#c5def8]">
              Luna Llena
            </span>
          )}
          <span className="hidden text-[#cbbca6] sm:inline">· {zoneLabel}</span>
          <span className="hidden text-[#9c8c78] md:inline">
            ({MAP_LAYOUT_LABELS[state.mapLayoutId]?.name ?? state.mapLayoutId})
          </span>
          <span className="rounded border border-[#5c4a32] bg-[#292116] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#f4ca64]">
            Tareas: {state.townTasks.completed}/{state.townTasks.totalAssigned} (meta {state.townTasks.quota})
          </span>
          {selfPlayer && !selfPlayer.alive && (
            <span className="rounded bg-[#4a1c1c] px-2 py-0.5 font-semibold text-[#ffd8d8]">
              Fallecido (Espectador)
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {roleDef && (
            <button
              type="button"
              onClick={() => setShowRoleModal(true)}
              className="min-h-11 rounded-md border border-[#6e5a47] bg-[#231e19]/95 px-3 text-xs font-semibold text-[#f3ead8] hover:bg-[#312922]"
            >
              {roleDef.name}
              {state.self.convertedByUmbanda && ' (Umbanda)'}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="min-h-11 rounded-md border border-[#45392e] bg-[#181512]/90 px-3 text-xs text-[#cbbca6] hover:bg-[#2a231d]"
          >
            {muted ? 'Sonido OFF' : 'Sonido ON'}
          </button>
          {fullscreenSupported && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="hidden min-h-11 rounded-md border border-[#45392e] bg-[#181512]/90 px-3 text-xs text-[#cbbca6] hover:bg-[#2a231d] sm:inline-flex sm:items-center"
            >
              Pantalla completa
            </button>
          )}
          {selfPlayer?.isHost && !state.settings.sandboxMode && (
            <button
              type="button"
              onClick={() => onSendInput({ type: 'FORCE_NEXT_PHASE' })}
              className="min-h-11 rounded-md border border-[#5d4b3a] bg-[#2d241c]/90 px-3 text-xs text-[#e6b85c] hover:bg-[#3c3026]"
            >
              Saltar noche
            </button>
          )}
        </div>
      </header>

      {/* Pueblo Errand / Umbanda Altar Compass + Recent Notices */}
      <aside className="pointer-events-none fixed left-3 top-20 z-20 flex max-w-xs flex-col gap-2">
        {task && selfPlayer?.alive && !isJailedPrisoner && (
          <div className="pointer-events-auto rounded-md border border-[#544538] bg-[#1e1915]/92 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#e6b85c]">Recado nocturno</span>
              <span className="font-mono text-[#cbbca6]">
                Pueblo {state.townTasks.completed}/{state.townTasks.quota}
              </span>
            </div>
            <p className="mt-1 text-[#f3ead8]">{task.label}</p>
            {task.completed ? (
              <p className="mt-1 font-semibold text-[#7ee787]">Completado</p>
            ) : (
              <>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-[#362d25]">
                  <div
                    className="h-full bg-[#e6b85c] transition-all"
                    style={{ width: `${Math.round((task.progressMs / task.durationMs) * 100)}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#cbbca6]">
                  {nearTask
                    ? 'Estás en el punto: mantén el botón de recado.'
                    : taskCompass
                      ? `Brújula: ${taskCompass.label} (${taskCompass.tiles} pasos) · ${task.zoneId ? ZONE_LABELS[task.zoneId] : 'Pueblo'}`
                      : 'Dirígete al punto dorado.'}
                </p>
              </>
            )}
          </div>
        )}

        {altarCompass && selfPlayer?.alive && !isJailedPrisoner && (
          <div className="pointer-events-auto rounded-md border border-[#387a57] bg-[#16261d]/92 p-2.5 text-xs text-[#cff5df]">
            <p className="font-semibold text-[#7ee787]">Altar del Cementerio</p>
            <p className="mt-0.5 text-[11px]">
              {state.self.umbandaAtAltar
                ? `En el altar (${umbandaSec}s / 10.0s acumulados)`
                : `Brújula: ${altarCompass.label} (${altarCompass.tiles} pasos)`}
            </p>
          </div>
        )}

        {state.self.notices.slice(-2).map((n) => (
          <div
            key={n.id}
            className={`rounded-md border px-3 py-2 text-xs ${
              n.tone === 'danger'
                ? 'border-[#a63232] bg-[#361616]/95 text-[#ffd8d8]'
                : n.tone === 'success'
                  ? 'border-[#387a57] bg-[#162e22]/95 text-[#cff5df]'
                  : n.tone === 'warn'
                    ? 'border-[#9c6f2f] bg-[#332512]/95 text-[#fce7c1]'
                    : 'border-[#4a3d32] bg-[#1e1915]/95 text-[#f3ead8]'
            }`}
          >
            {n.text}
          </div>
        ))}
      </aside>

      {/* Dead Player Spectator Controls */}
      {selfPlayer && !selfPlayer.alive && (
        <SpectatorBar
          state={state}
          spectator={spectator}
          onChangeSpectator={onChangeSpectator}
          onVirtualMove={onVirtualMove}
          onSendInput={onSendInput}
        />
      )}

      {/* Alive Player Bottom Controls */}
      {selfPlayer?.alive && !isJailedPrisoner && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto">
            <VirtualJoystick onMove={onVirtualMove} />
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-2">
            {task && !task.completed && nearTask && (
              <button
                type="button"
                onPointerDown={() => onSendInput({ type: 'TASK_INTERACT', holding: true })}
                onPointerUp={() => onSendInput({ type: 'TASK_INTERACT', holding: false })}
                onPointerLeave={() => onSendInput({ type: 'TASK_INTERACT', holding: false })}
                onPointerCancel={() => onSendInput({ type: 'TASK_INTERACT', holding: false })}
                className="min-h-12 touch-none select-none rounded-md bg-[#c98f32] px-4 py-3 text-sm font-bold text-[#181512] active:bg-[#e6b85c]"
              >
                Mantener: Hacer recado
              </button>
            )}

            {/* LOBIZONES: Transform from anywhere -> 10s warmup -> 1 strike/night -> 5s revert to fixed human skin */}
            {roleDef?.isWolf && (
              <div className="flex flex-col items-end gap-2">
                {state.self.alfaFullMoonReady &&
                  state.self.wolfTransformed &&
                  !state.self.wolfStrikeUsedTonight && (
                    <button
                      type="button"
                      disabled={wolfWarmupSec > 0 || !hasTargetInRange}
                      onClick={() => onSendInput({ type: 'WOLF_ATTACK', useFullMoonKill: true })}
                      className="min-h-12 rounded-md border border-[#9ec5f0] bg-[#213a59] px-4 py-2.5 text-sm font-bold text-[#eaf4ff] hover:bg-[#2c4e78] disabled:opacity-45"
                    >
                      {wolfWarmupSec > 0
                        ? `Furia lista en ${wolfWarmupSec}s`
                        : hasTargetInRange
                          ? 'Furia Luna Llena (1 golpe)'
                          : 'Acércate para Furia Luna Llena'}
                    </button>
                  )}
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowWolfChat(true)}
                    className="min-h-12 rounded-md border border-[#6e3a3a] bg-[#2a1818]/95 px-3.5 text-xs font-semibold text-[#f3dada] hover:bg-[#3a2020]"
                  >
                    Chat Manada ({state.chats.wolf.length})
                  </button>

                  {state.self.wolfStrikeUsedTonight ? (
                    <span className="inline-flex min-h-12 items-center rounded-md border border-[#5e3434] bg-[#261616]/95 px-4 text-xs font-semibold text-[#e6b3b3]">
                      {state.self.wolfTransformed && wolfRevertSec > 0
                        ? `Volviendo a forma humana (${wolfRevertSec}s)`
                        : 'Zarpazo nocturno utilizado (1/1)'}
                    </span>
                  ) : !state.self.wolfTransformed ? (
                    <button
                      type="button"
                      onClick={() => onSendInput({ type: 'WOLF_TRANSFORM' })}
                      className="min-h-12 rounded-md bg-[#8f2929] px-5 text-sm font-bold text-white hover:bg-[#a83232]"
                    >
                      Transformarse (10 s para atacar)
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={wolfWarmupSec > 0 || !hasTargetInRange}
                      onClick={() => onSendInput({ type: 'WOLF_ATTACK' })}
                      className="min-h-12 rounded-md bg-[#a63232] px-5 text-sm font-bold text-white hover:bg-[#be3c3c] disabled:opacity-50"
                    >
                      {wolfWarmupSec > 0
                        ? `Preparando zarpazo (${wolfWarmupSec}s)`
                        : !hasTargetInRange
                          ? `Acércate (meta ${state.self.wolfHitsNeeded})`
                          : state.self.role === 'lobizon_alfa'
                            ? `Zarpazo Alfa x2 (meta ${state.self.wolfHitsNeeded})`
                            : `Zarpazo (meta ${state.self.wolfHitsNeeded})`}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* CURANDERA */}
            {state.self.role === 'curandera' && (
              <button
                type="button"
                disabled={Boolean(state.self.curanderaProtectedId) || !hasTargetInRange}
                onClick={() => onSendInput({ type: 'CURANDERA_PROTECT' })}
                className="min-h-12 rounded-md bg-[#387a57] px-5 text-sm font-bold text-[#f4fff8] hover:bg-[#439168] disabled:opacity-50"
              >
                {state.self.curanderaProtectedId
                  ? 'Yuyos aplicados esta noche'
                  : hasTargetInRange
                    ? 'Aplicar yuyos ahora'
                    : 'Acércate a un vecino para proteger'}
              </button>
            )}

            {/* BAQUEANO */}
            {state.self.role === 'baqueano' && (
              <button
                type="button"
                onClick={() => setShowBaqueanoLog(true)}
                className="min-h-12 rounded-md border border-[#8f7458] bg-[#2b221a]/95 px-4 text-sm font-semibold text-[#f3ead8] hover:bg-[#3a2e23]"
              >
                Auras detectadas ({state.self.baqueanoFindings.length})
              </button>
            )}

            {/* COMISARIO */}
            {state.self.role === 'comisario' && (
              <div className="flex gap-2">
                {state.self.comisarioCanPickJailNow && (
                  <button
                    type="button"
                    onClick={() => setShowComisarioPick(true)}
                    className="min-h-12 rounded-md bg-[#4e6f91] px-4 text-sm font-bold text-white hover:bg-[#5e83a8]"
                  >
                    Encarcelar ahora
                  </button>
                )}
                {isComisarioWithPrisoner && (
                  <button
                    type="button"
                    onClick={() => setShowJailModal(true)}
                    className="min-h-12 rounded-md bg-[#4e6f91] px-4 text-sm font-bold text-white hover:bg-[#5e83a8]"
                  >
                    Abrir celda ({state.chats.jail.length})
                  </button>
                )}
              </div>
            )}

            {/* EL CURA */}
            {state.self.role === 'cura' && (
              <button
                type="button"
                disabled={state.self.curaPrayTargets.length > 0}
                onClick={() => {
                  setCuraSelection([]);
                  setShowCuraModal(true);
                }}
                className="min-h-12 rounded-md bg-[#464066] px-5 text-sm font-bold text-[#f3f0ff] hover:bg-[#564f7d] disabled:opacity-50"
              >
                {state.self.curaPrayTargets.length > 0
                  ? 'Ya rezaste esta noche'
                  : state.self.curaMaxPrayTargets === 2
                    ? 'Rezar desde la Iglesia (2)'
                    : 'Rezar (1)'}
              </button>
            )}

            {/* PRIMO JUAN */}
            {state.self.role === 'primo_juan' && (
              <button
                type="button"
                disabled={cooldownSec > 0 || !hasTargetInRange}
                onClick={() => onSendInput({ type: 'PRIMO_ATTACK' })}
                className="min-h-12 rounded-md bg-[#6b2fa0] px-5 text-sm font-bold text-white hover:bg-[#7d3ab8] disabled:opacity-50"
              >
                {cooldownSec > 0
                  ? `Recargando (${cooldownSec}s)`
                  : hasTargetInRange
                    ? 'Puñalada rápida'
                    : 'Acércate para apuñalar'}
              </button>
            )}

            {/* LIDER UMBANDA: No target-picker button in HUD — clicks any grave in Cemetery to open conversion menu! */}
            {state.self.role === 'lider_umbanda' && (
              <div className="flex flex-col items-end gap-2">
                {!state.self.umbandaCompletedTonight && (
                  <span className="rounded-md border border-[#387a57] bg-[#16261d]/95 px-3 py-1.5 text-xs text-[#cff5df]">
                    {umbandaTarget
                      ? `Objetivo: ${umbandaTarget.name} (clic en otra tumba para cambiar)`
                      : 'Haz clic en una tumba del Cementerio para elegir víctima'}
                  </span>
                )}
                {state.self.umbandaCompletedTonight ? (
                  <span className="rounded-md border border-[#387a57] bg-[#162e22] px-4 py-2.5 text-xs font-semibold text-[#7ee787]">
                    Ritual completado esta noche
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!state.self.umbandaAtAltar || !umbandaTarget}
                    onPointerDown={() => onSendInput({ type: 'UMBANDA_HOLD', holding: true })}
                    onPointerUp={() => onSendInput({ type: 'UMBANDA_HOLD', holding: false })}
                    onPointerLeave={() => onSendInput({ type: 'UMBANDA_HOLD', holding: false })}
                    onPointerCancel={() => onSendInput({ type: 'UMBANDA_HOLD', holding: false })}
                    className="min-h-12 touch-none select-none rounded-md bg-[#2a6b48] px-4 py-2.5 text-sm font-bold text-white active:bg-[#388a5e] disabled:opacity-45"
                  >
                    {!state.self.umbandaAtAltar
                      ? `Ve al altar del Cementerio (${umbandaSec}s/10s)`
                      : !umbandaTarget
                        ? 'Haz clic en una tumba primero'
                        : `Mantener ritual (${umbandaSec}s / 10.0s)`}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Role Detail Modal */}
      {showRoleModal && roleDef && (
        <ModalShell title={roleDef.name} onClose={() => setShowRoleModal(false)}>
          <p className="text-xs uppercase tracking-wider text-[#d4976a]">
            {roleDef.faction} · Aura {roleDef.aura}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#f3ead8]">{roleDef.description}</p>
          <p className="mt-3 text-xs text-[#cbbca6]">
            <strong className="text-[#f3ead8]">Victoria:</strong> {roleDef.winCondition}
          </p>
          {state.self.convertedByUmbanda && (
            <p className="mt-3 rounded border border-[#387a57] bg-[#162e22] p-2.5 text-xs text-[#cff5df]">
              Fuiste convertido a la secta Umbanda. Ahora ganas junto al Líder Umbanda.
            </p>
          )}
        </ModalShell>
      )}

      {/* Wolf Private Chat Modal */}
      {showWolfChat && roleDef?.isWolf && (
        <ModalShell title="Chat privado de Lobizones" onClose={() => setShowWolfChat(false)}>
          <div className="mb-3 max-h-56 space-y-1.5 overflow-y-auto rounded bg-[#14110f] p-3 text-xs">
            {state.chats.wolf.length === 0 ? (
              <p className="text-[#8e7f6d]">Coordina ataques con la manada.</p>
            ) : (
              state.chats.wolf.map((m) => (
                <p key={m.id} className="text-[#f3dada]">
                  <span className="font-semibold text-[#ff8a80]">{m.senderName}: </span>
                  {m.text}
                </p>
              ))
            )}
          </div>
          <form onSubmit={handleWolfChat} className="flex gap-2">
            <input
              type="text"
              value={wolfMsg}
              onChange={(e) => setWolfMsg(e.target.value)}
              placeholder="Mensaje a la manada..."
              className="min-h-11 flex-1 rounded border border-[#5a3b3b] bg-[#181212] px-3 text-sm text-[#f3ead8]"
            />
            <button
              type="submit"
              className="min-h-11 rounded bg-[#a63232] px-4 text-sm font-semibold text-white"
            >
              Enviar
            </button>
          </form>
        </ModalShell>
      )}

      {/* Comisario Night-Start Jail Picker (uses real roster names!) */}
      {showComisarioPick && (
        <ModalShell title="Encarcelar vecino" onClose={() => setShowComisarioPick(false)}>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {otherAliveRoster.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSendInput({ type: 'COMISARIO_JAIL', targetId: r.id });
                  setShowComisarioPick(false);
                  setShowJailModal(true);
                }}
                className="flex min-h-11 w-full items-center justify-between rounded border border-[#3c4e66] bg-[#1c2531] px-3 text-sm text-[#eef3f8] hover:bg-[#273445]"
              >
                <span>{r.name}</span>
                <span className="text-xs text-[#8eb4db]">Llevar a celda</span>
              </button>
            ))}
          </div>
        </ModalShell>
      )}

      {/* Cura Night Prayer Modal (uses real roster names!) */}
      {showCuraModal && (
        <ModalShell
          title={`Rezar (elige hasta ${state.self.curaMaxPrayTargets})`}
          onClose={() => setShowCuraModal(false)}
        >
          <p className="mb-3 text-xs text-[#cbbca6]">
            {state.self.curaMaxPrayTargets === 2
              ? 'Estás dentro de la Iglesia: puedes rezar por 2 vecinos.'
              : 'Fuera de la Iglesia puedes rezar por 1 vecino. Entra a la Iglesia para elegir 2.'}
          </p>
          <div className="max-h-60 space-y-1.5 overflow-y-auto">
            {otherAliveRoster.map((r) => {
              const selected = curaSelection.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => toggleCuraTarget(r.id)}
                  className={`flex min-h-11 w-full items-center justify-between rounded border px-3 text-sm ${
                    selected
                      ? 'border-[#8ecae6] bg-[#2a394a] text-white'
                      : 'border-[#45392e] bg-[#181512] text-[#e5d8c3]'
                  }`}
                >
                  <span>{r.name}</span>
                  <span className="text-xs">{selected ? 'Seleccionado' : 'Elegir'}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={curaSelection.length === 0}
            onClick={() => {
              onSendInput({ type: 'CURA_PRAY', targetIds: curaSelection });
              setShowCuraModal(false);
            }}
            className="mt-3 min-h-11 w-full rounded bg-[#464066] text-sm font-bold text-white disabled:opacity-45"
          >
            Confirmar plegaria ({curaSelection.length}/{state.self.curaMaxPrayTargets})
          </button>
        </ModalShell>
      )}

      {/* Umbanda Ritual Target Picker (uses real roster names!) */}
      {showUmbandaPick && (
        <ModalShell title="Elegir objetivo del ritual" onClose={() => setShowUmbandaPick(false)}>
          <div className="max-h-64 space-y-1.5 overflow-y-auto">
            {otherAliveRoster
              .filter((r) => !r.convertedByUmbanda)
              .map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onSendInput({ type: 'UMBANDA_SELECT_TARGET', targetId: r.id });
                    setShowUmbandaPick(false);
                  }}
                  className="flex min-h-11 w-full items-center justify-between rounded border border-[#387a57] bg-[#16261d] px-3 text-sm text-[#e8fff0] hover:bg-[#1f3629]"
                >
                  <span>{r.name}</span>
                  <span className="text-xs text-[#7ee787]">Fijar objetivo</span>
                </button>
              ))}
          </div>
        </ModalShell>
      )}

      {/* Baqueano Findings Log */}
      {showBaqueanoLog && (
        <ModalShell title="Cuaderno de rastreo (Baqueano)" onClose={() => setShowBaqueanoLog(false)}>
          {state.self.baqueanoFindings.length === 0 ? (
            <p className="text-xs text-[#cbbca6]">
              Mantén a otro jugador dentro de tu círculo de visión durante 5 segundos acumulados para revelar su aura.
            </p>
          ) : (
            <ul className="space-y-2 text-xs">
              {state.self.baqueanoFindings.map((f, i) => (
                <li
                  key={`${f.targetId}_${i}`}
                  className="flex items-center justify-between rounded border border-[#45392e] bg-[#181512] px-3 py-2"
                >
                  <span className="text-[#e5d8c3]">
                    Noche {f.nightNumber} ({f.spriteKey.replace('char_', '')})
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      f.aura === 'MALA'
                        ? 'text-[#ff7b72]'
                        : f.aura === 'BUENA'
                          ? 'text-[#7ee787]'
                          : 'text-[#d2a8ff]'
                    }`}
                  >
                    {f.aura}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ModalShell>
      )}
    </>
  );
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-[#544538] bg-[#231e19] p-4 shadow-xl">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#3a3027] pb-2">
          <h2 className="font-display text-lg font-bold text-[#f3ead8]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded border border-[#4a3d32] px-3 text-xs text-[#cbbca6] hover:bg-[#2f2822]"
          >
            Cerrar
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
