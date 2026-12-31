import { useState } from 'react';
import {
  MAP_LAYOUT_IDS,
  MAP_LAYOUT_LABELS,
  ZONE_IDS,
  ZONE_LABELS,
  type MapLayoutId,
  type ZoneId,
} from '../shared/contract.ts';
import type { BotBehaviorMode, ClientInput, GameStateSnapshot, RoleId } from '../shared/types.ts';
import { ALL_ROLE_IDS, ROLE_DEFINITIONS } from '../game/roles/index.ts';

interface SandboxPanelProps {
  state: GameStateSnapshot;
  debugDisableFog: boolean;
  onToggleFog: () => void;
  onSendInput: (input: ClientInput) => void;
  onLeaveToHome: () => void;
  onOpenRoleInspector: () => void;
}

export function SandboxPanel({
  state,
  debugDisableFog,
  onToggleFog,
  onSendInput,
  onLeaveToHome,
  onOpenRoleInspector,
}: SandboxPanelProps) {
  const [open, setOpen] = useState(false);

  const selfRoster = state.roster.find((r) => r.id === state.self.playerId);

  if (!open) {
    return (
      <div className="fixed right-3 top-16 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={onLeaveToHome}
          className="min-h-11 rounded-md border border-[#6b3434] bg-[#2a1717]/95 px-3 text-xs font-semibold text-[#ffd8d8] shadow-lg hover:bg-[#3d2020]"
        >
          Volver al Inicio
        </button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-11 rounded-md border border-[#e6b85c] bg-[#292015]/95 px-3.5 text-xs font-bold text-[#f7d98c] shadow-lg hover:bg-[#3a2d1d]"
        >
          Panel de Pruebas
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Panel de pruebas de roles"
      className="fixed right-3 top-16 z-40 flex max-h-[82dvh] w-[min(92vw,390px)] flex-col overflow-hidden rounded-lg border border-[#b88b3b] bg-[#1b1713]/96 text-xs text-[#f3ead8] shadow-2xl"
    >
      <header className="flex items-center justify-between border-b border-[#3f3428] bg-[#261f17] px-3.5 py-2.5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#e6b85c]">
            Entorno de Pruebas (11 Roles)
          </p>
          <p className="text-[11px] text-[#cbbca6]">
            Fase: {state.phase} · Noche {state.nightNumber} {state.isFullMoon ? '(Luna Llena)' : ''}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onLeaveToHome}
            className="min-h-10 rounded border border-[#6b3434] bg-[#2a1717] px-2.5 text-xs font-semibold text-[#ffd8d8] hover:bg-[#3d2020]"
          >
            Inicio
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-10 rounded border border-[#544538] px-2.5 text-xs text-[#cbbca6] hover:bg-[#332a21]"
          >
            Ocultar
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        {/* Switch own role */}
        <div className="space-y-1">
          <label htmlFor="sb-role" className="block font-semibold text-[#e6b85c]">
            Cambiar tu rol en vivo
          </label>
          <select
            id="sb-role"
            value={state.self.role ?? 'pueblerino'}
            onChange={(e) =>
              onSendInput({
                type: 'SANDBOX_SET_ROLE',
                targetId: state.self.playerId,
                role: e.target.value as RoleId,
              })
            }
            className="min-h-10 w-full rounded border border-[#544538] bg-[#14110e] px-2.5 text-xs text-[#f3ead8]"
          >
            {ALL_ROLE_IDS.map((rid) => (
              <option key={rid} value={rid}>
                {ROLE_DEFINITIONS[rid].name} ({ROLE_DEFINITIONS[rid].faction} · Aura {ROLE_DEFINITIONS[rid].aura})
              </option>
            ))}
          </select>
        </div>

        {/* Teleport self to any zone */}
        <div className="space-y-1">
          <label htmlFor="sb-zone" className="block font-semibold text-[#e6b85c]">
            Teletransportarte a una zona
          </label>
          <select
            id="sb-zone"
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) return;
              onSendInput({
                type: 'SANDBOX_TELEPORT_ZONE',
                targetId: state.self.playerId,
                zoneId: e.target.value as ZoneId | 'ritual_altar',
              });
              e.target.value = '';
            }}
            className="min-h-10 w-full rounded border border-[#544538] bg-[#14110e] px-2.5 text-xs text-[#f3ead8]"
          >
            <option value="">Elegir destino...</option>
            <option value="ritual_altar">Altar Umbanda (Cementerio)</option>
            {ZONE_IDS.map((z) => (
              <option key={z} value={z}>
                {ZONE_LABELS[z]}
              </option>
            ))}
          </select>
        </div>

        {/* Switch map layout live among the 3 Polus-style dispositions */}
        <div className="space-y-1">
          <label htmlFor="sb-map" className="block font-semibold text-[#e6b85c]">
            Cambiar disposición del mapa (3 diseños)
          </label>
          <select
            id="sb-map"
            value={state.mapLayoutId}
            onChange={(e) =>
              onSendInput({
                type: 'SANDBOX_SWITCH_MAP',
                layoutId: e.target.value as MapLayoutId,
              })
            }
            className="min-h-10 w-full rounded border border-[#544538] bg-[#14110e] px-2.5 text-xs text-[#f3ead8]"
          >
            {MAP_LAYOUT_IDS.map((lid) => (
              <option key={lid} value={lid}>
                {MAP_LAYOUT_LABELS[lid].name}
              </option>
            ))}
          </select>
        </div>

        {/* Bot AI behavior mode */}
        <div className="space-y-1">
          <label htmlFor="sb-bots" className="block font-semibold text-[#e6b85c]">
            Comportamiento de los bots
          </label>
          <select
            id="sb-bots"
            value={state.settings.botBehavior}
            onChange={(e) =>
              onSendInput({
                type: 'UPDATE_SETTINGS',
                settings: { botBehavior: e.target.value as BotBehaviorMode },
              })
            }
            className="min-h-10 w-full rounded border border-[#544538] bg-[#14110e] px-2.5 text-xs text-[#f3ead8]"
          >
            <option value="IGNORE_HOST">Realistas entre ellos (no me atacan)</option>
            <option value="REALISTIC">Realistas (pueden perseguirme con visión real)</option>
            <option value="PASSIVE">Quietos (para probar rangos y poderes)</option>
          </select>
        </div>

        {/* Quick simulation controls */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onSendInput({ type: 'FORCE_NEXT_PHASE' })}
            className="min-h-10 rounded border border-[#5d4b3a] bg-[#2d241c] px-2 font-semibold text-[#f3ead8] hover:bg-[#3c3026]"
          >
            Siguiente fase
          </button>
          <button
            type="button"
            onClick={() => onSendInput({ type: 'SANDBOX_TOGGLE_FULL_MOON' })}
            className={`min-h-10 rounded border px-2 font-semibold ${
              state.isFullMoon
                ? 'border-[#8eb4db] bg-[#213a59] text-white'
                : 'border-[#4a3d32] bg-[#231e19] text-[#cbbca6]'
            }`}
          >
            Luna Llena: {state.isFullMoon ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => onSendInput({ type: 'SANDBOX_RESET_COOLDOWNS' })}
            className="min-h-10 rounded border border-[#387a57] bg-[#162e22] px-2 font-semibold text-[#cff5df] hover:bg-[#1e3d2d]"
          >
            Reset cooldowns
          </button>
          <button
            type="button"
            onClick={onToggleFog}
            className={`min-h-10 rounded border px-2 font-semibold ${
              debugDisableFog
                ? 'border-[#e6b85c] bg-[#423522] text-[#fff4d4]'
                : 'border-[#4a3d32] bg-[#231e19] text-[#cbbca6]'
            }`}
          >
            Niebla: {debugDisableFog ? 'OFF' : 'ON'}
          </button>
          <button
            type="button"
            onClick={() =>
              onSendInput({
                type: 'UPDATE_SETTINGS',
                settings: { sandboxPauseWin: !state.settings.sandboxPauseWin },
              })
            }
            className="min-h-10 rounded border border-[#4a3d32] bg-[#231e19] px-2 font-semibold text-[#cbbca6]"
          >
            Fin partida: {state.settings.sandboxPauseWin ? 'Pausado' : 'Activo'}
          </button>
          <button
            type="button"
            onClick={() =>
              onSendInput({ type: 'SANDBOX_TRIGGER_WOLF_ATTACK_ON', targetId: state.self.playerId })
            }
            className="min-h-10 rounded border border-[#a63232] bg-[#361818] px-2 font-semibold text-[#ffd8d8] hover:bg-[#4a2020]"
          >
            Recibir zarpazo
          </button>
          <button
            type="button"
            onClick={() => onSendInput({ type: 'SANDBOX_REVIVE_ALL' })}
            className="min-h-10 rounded border border-[#387a57] bg-[#193626] px-2 font-bold text-[#b8f7d0] hover:bg-[#224a34]"
          >
            Revivir a todos
          </button>
          <button
            type="button"
            onClick={() => onSendInput({ type: 'SANDBOX_CLEAR_UMBANDA' })}
            className="min-h-10 rounded border border-[#3c6e55] bg-[#182920] px-2 font-semibold text-[#c5f0d8] hover:bg-[#213b2d]"
          >
            Limpiar Umbanda
          </button>
          <button
            type="button"
            onClick={() =>
              onSendInput({ type: 'SANDBOX_TOGGLE_ALIVE', targetId: state.self.playerId })
            }
            className="min-h-10 rounded border border-[#6b3434] bg-[#2a1a24] px-2 font-semibold text-[#f2d4ff] hover:bg-[#3b2333]"
          >
            {selfRoster?.alive ? 'Morir (Espectar)' : 'Revivirme'}
          </button>
          <button
            type="button"
            onClick={() => onSendInput({ type: 'RETURN_TO_LOBBY' })}
            className="min-h-10 rounded border border-[#544538] bg-[#241e18] px-2 font-semibold text-[#e5d8c3] hover:bg-[#332a22]"
          >
            Ir al Lobby
          </button>
          <button
            type="button"
            onClick={onOpenRoleInspector}
            className="col-span-2 min-h-10 rounded border border-[#b85a32] bg-[#362016] px-2 font-bold text-[#ffe6d4] hover:bg-[#4a2b1d]"
          >
            Inspector de Roles y Sprites
          </button>
        </div>

        {/* Live actors list */}
        <div className="space-y-1.5">
          <p className="font-semibold text-[#e6b85c]">
            Actores en partida ({state.roster.filter((r) => r.alive).length}/{state.roster.length} vivos)
          </p>
          <div className="space-y-1.5">
            {state.roster.map((r) => {
              const roleName = r.knownRole ? ROLE_DEFINITIONS[r.knownRole].name : 'Sin rol';
              const isSelf = r.id === state.self.playerId;
              return (
                <div
                  key={r.id}
                  className={`rounded border p-2 ${
                    !r.alive
                      ? 'border-[#332727] bg-[#1a1414] opacity-65'
                      : 'border-[#3f3428] bg-[#231d18]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-[#f3ead8]">
                      {r.name} {isSelf ? '(Tú)' : ''}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[#d4976a]">{roleName}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-[#cbbca6]">
                    {!r.alive && <span className="rounded bg-[#4a1c1c] px-1.5 text-[#ffd8d8]">Muerto</span>}
                    {r.isJailed && <span className="rounded bg-[#22354a] px-1.5 text-[#c5def8]">Preso</span>}
                    {r.convertedByUmbanda && (
                      <span className="rounded bg-[#1b4332] px-1.5 text-[#95f2b6]">Umbanda</span>
                    )}
                    {r.protectedByCurandera && (
                      <span className="rounded bg-[#2d5a42] px-1.5 text-[#d1fae5]">Yuyos</span>
                    )}
                    {(r.wolfHits ?? 0) > 0 && (
                      <span className="rounded bg-[#522020] px-1.5 text-[#ffb8b8]">
                        Golpes {r.wolfHits}/{state.self.wolfHitsNeeded}
                      </span>
                    )}
                  </div>
                  {!isSelf && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => onSendInput({ type: 'SANDBOX_BRING_PLAYER', targetId: r.id })}
                        className="rounded border border-[#544538] bg-[#181512] px-2 py-1 text-[11px] text-[#e5d8c3] hover:bg-[#2c251f]"
                      >
                        Traer aquí
                      </button>
                      <button
                        type="button"
                        onClick={() => onSendInput({ type: 'SANDBOX_TOGGLE_ALIVE', targetId: r.id })}
                        className="rounded border border-[#544538] bg-[#181512] px-2 py-1 text-[11px] text-[#e5d8c3] hover:bg-[#2c251f]"
                      >
                        {r.alive ? 'Matar' : 'Revivir'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSendInput({ type: 'SANDBOX_TOGGLE_CONVERT', targetId: r.id })}
                        className="rounded border border-[#387a57] bg-[#14241b] px-2 py-1 text-[11px] text-[#a9f0c5] hover:bg-[#1d3628]"
                      >
                        Umbanda
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
