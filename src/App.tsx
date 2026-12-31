import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientInput, GameStateSnapshot } from './shared/types.ts';
import { LanWebSocketTransport } from './network/LanWebSocketTransport.ts';
import type { TransportConnectionStatus } from './network/INetworkTransport.ts';
import { supabaseClient } from './network/SupabaseClient.ts';
import { createSanJaimePhaserGame, type PhaserGameHandle } from './game/PhaserGame.ts';
import type { SpectatorConfig } from './game/scenes/SanJaimeScene.ts';
import { soundSynth } from './game/audio/SoundSynth.ts';
import {
  attachWakeLockVisibilityHandler,
  isFullscreenSupported,
  requestSafeWakeLock,
  toggleSafeFullscreen,
} from './utils/mobileHelpers.ts';
import { LobbyScreen } from './ui/LobbyScreen.tsx';
import { NightHud } from './ui/NightHud.tsx';
import { DayMeetingOverlay } from './ui/DayMeetingOverlay.tsx';
import { DawnOverlay, DuskOverlay, GameOverOverlay } from './ui/TransitionOverlays.tsx';
import { SandboxPanel } from './ui/SandboxPanel.tsx';
import { RoleInspectorModal } from './ui/RoleInspectorModal.tsx';

export function App() {
  const transportRef = useRef<LanWebSocketTransport | null>(null);
  const phaserContainerRef = useRef<HTMLDivElement | null>(null);
  const phaserHandleRef = useRef<PhaserGameHandle | null>(null);
  const savedMatchKeyRef = useRef<string | null>(null);

  const [gameState, setGameState] = useState<GameStateSnapshot | null>(null);
  const [lanUrls, setLanUrls] = useState<string[]>([]);
  const [connStatus, setConnStatus] = useState<TransportConnectionStatus>('disconnected');
  const [connError, setConnError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [debugDisableFog, setDebugDisableFog] = useState(false);
  const [spectator, setSpectator] = useState<SpectatorConfig>({ mode: 'follow', targetId: null });
  const [showRoleInspector, setShowRoleInspector] = useState(false);
  const [umbandaGraveModalSignal, setUmbandaGraveModalSignal] = useState(0);

  const sendInput = useCallback((input: ClientInput) => {
    transportRef.current?.sendInput(input);
  }, []);

  useEffect(() => {
    const transport = new LanWebSocketTransport();
    transportRef.current = transport;

    const unsubState = transport.onStateUpdate((snapshot) => {
      setGameState(snapshot);
      phaserHandleRef.current?.scene.applyGameState(snapshot);
      soundSynth.processCues(snapshot.soundCues);
    });

    const unsubStatus = transport.onStatusChange((status, detail) => {
      setConnStatus(status);
      if (status === 'error' && detail) {
        setConnError(detail);
      } else if (status === 'connected') {
        setConnError(null);
      }
    });

    const detachWakeLock = attachWakeLockVisibilityHandler();

    return () => {
      unsubState();
      unsubStatus();
      detachWakeLock();
      transport.disconnect();
    };
  }, []);

  // Mount Phaser canvas once a room is joined/created
  const inRoom = Boolean(gameState);
  useEffect(() => {
    if (!inRoom || !phaserContainerRef.current) return;
    if (phaserHandleRef.current) return;

    const handle = createSanJaimePhaserGame(
      phaserContainerRef.current,
      (dx, dy) => {
        transportRef.current?.sendInput({ type: 'MOVE', dx, dy });
      },
      () => {
        setUmbandaGraveModalSignal((n) => n + 1);
      },
    );
    phaserHandleRef.current = handle;

    if (gameState) {
      handle.scene.applyGameState(gameState);
    }
    handle.scene.setSpectatorConfig(spectator);
    handle.scene.setDebugDisableFog(debugDisableFog);

    return () => {
      handle.destroy();
      phaserHandleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inRoom]);

  // Sync spectator target & auto-pick next alive player if current target dies/jailed
  useEffect(() => {
    if (!gameState) return;
    const selfPlayer = gameState.players.find((p) => p.id === gameState.self.playerId);
    if (selfPlayer && !selfPlayer.alive && spectator.mode === 'follow') {
      const stillValid = spectator.targetId
        ? gameState.players.some((p) => p.id === spectator.targetId && p.alive && !p.isJailed)
        : false;
      if (!stillValid) {
        const nextAlive = gameState.players.find((p) => p.alive && !p.isJailed);
        if (nextAlive && nextAlive.id !== spectator.targetId) {
          const updated: SpectatorConfig = { mode: 'follow', targetId: nextAlive.id };
          setSpectator(updated);
          phaserHandleRef.current?.scene.setSpectatorConfig(updated);
          return;
        }
      }
    }
    phaserHandleRef.current?.scene.setSpectatorConfig(spectator);
  }, [gameState, spectator]);

  // Sync debug fog flag into Phaser scene
  useEffect(() => {
    phaserHandleRef.current?.scene.setDebugDisableFog(debugDisableFog);
  }, [debugDisableFog]);

  // Persist match summary once per finished match
  useEffect(() => {
    if (gameState?.phase !== 'GAME_OVER' || !gameState.winner) return;
    const key = `${gameState.roomCode}_${gameState.nightNumber}_${gameState.winner.faction}`;
    if (savedMatchKeyRef.current === key) return;
    savedMatchKeyRef.current = key;

    void supabaseClient.saveMatchSummary({
      roomCode: gameState.roomCode,
      gameMode: gameState.settings.gameMode,
      winningFaction: gameState.winner.faction,
      nightsPlayed: gameState.nightNumber,
      playerCount: gameState.players.length,
      finishedAt: new Date().toISOString(),
    });
  }, [gameState]);

  const handleCreateRoom = async (playerName: string) => {
    soundSynth.unlock();
    void requestSafeWakeLock();
    const res = await transportRef.current!.createRoom(playerName);
    setLanUrls(res.lanUrls ?? []);
  };

  const handleStartQuickSandbox = async (playerName: string) => {
    soundSynth.unlock();
    void requestSafeWakeLock();
    const res = await transportRef.current!.createRoom(playerName);
    setLanUrls(res.lanUrls ?? []);
    transportRef.current!.sendInput({ type: 'START_SANDBOX' });
  };

  const handleJoinRoom = async (roomCode: string, playerName: string) => {
    soundSynth.unlock();
    void requestSafeWakeLock();
    await transportRef.current!.joinRoom(roomCode, playerName);
  };

  const handleLeaveRoom = () => {
    transportRef.current?.disconnect();
    setGameState(null);
    setLanUrls([]);
    setDebugDisableFog(false);
    setSpectator({ mode: 'follow', targetId: null });
    savedMatchKeyRef.current = null;
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundSynth.setMuted(next);
  };

  const handleVirtualMove = useCallback((dx: number, dy: number) => {
    phaserHandleRef.current?.scene.setVirtualJoystick(dx, dy);
  }, []);

  const selfPlayer = gameState?.players.find((p) => p.id === gameState.self.playerId);
  const showSandboxPanel = Boolean(
    gameState && gameState.phase !== 'LOBBY' && gameState.settings.sandboxMode && selfPlayer?.isHost,
  );

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#181512]">
      {/* Persistent Phaser 3 Game Canvas */}
      <div
        ref={phaserContainerRef}
        className={`h-full w-full ${!gameState || gameState.phase === 'LOBBY' ? 'opacity-25' : 'opacity-100'}`}
      />

      {(!gameState || gameState.phase === 'LOBBY') && (
        <div className="fixed inset-0 z-30">
          <LobbyScreen
            state={gameState}
            lanUrls={lanUrls}
            connectionStatus={connStatus}
            connectionError={connError}
            onCreateRoom={handleCreateRoom}
            onStartQuickSandbox={handleStartQuickSandbox}
            onOpenRoleInspector={() => setShowRoleInspector(true)}
            onJoinRoom={handleJoinRoom}
            onSendInput={sendInput}
            onLeaveRoom={handleLeaveRoom}
          />
        </div>
      )}

      {gameState?.phase === 'DUSK' && <DuskOverlay state={gameState} />}

      {gameState?.phase === 'NIGHT' && (
        <NightHud
          state={gameState}
          muted={muted}
          fullscreenSupported={isFullscreenSupported()}
          spectator={spectator}
          umbandaGraveModalSignal={umbandaGraveModalSignal}
          onChangeSpectator={setSpectator}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={() => {
            void toggleSafeFullscreen();
          }}
          onVirtualMove={handleVirtualMove}
          onSendInput={sendInput}
        />
      )}

      {gameState?.phase === 'DAWN' && <DawnOverlay state={gameState} />}

      {gameState?.phase === 'DAY_MEETING' && (
        <DayMeetingOverlay state={gameState} onSendInput={sendInput} />
      )}

      {gameState?.phase === 'GAME_OVER' && (
        <GameOverOverlay state={gameState} onSendInput={sendInput} />
      )}

      {showSandboxPanel && gameState && (
        <SandboxPanel
          state={gameState}
          debugDisableFog={debugDisableFog}
          onToggleFog={() => setDebugDisableFog((v) => !v)}
          onSendInput={sendInput}
          onLeaveToHome={handleLeaveRoom}
          onOpenRoleInspector={() => setShowRoleInspector(true)}
        />
      )}

      {showRoleInspector && (
        <RoleInspectorModal
          initialRole={gameState?.self.role ?? undefined}
          onClose={() => setShowRoleInspector(false)}
        />
      )}
    </div>
  );
}
