# HANDOFF_AGENTE_PC1.md — Town of San Jaime (Beta 1 LAN)

Documento técnico exhaustivo para agentes de desarrollo que continúen, auditen o extiendan el código de **PC 1 (Dev)** en `Town of San Jaime`.

---

## 1. Reglas de Propiedad de Carpetas (Git)

Respetar estrictamente `SHARED_CONTRACT.md`:
- **PC 1 (Dev) modifica únicamente:** `/src`, `/server`, `/supabase`, `index.html`, `package.json`, `vite.config.ts`, `manifest.json` (plus `tsconfig.json`, `.gitignore`, docs raíz).
- **PC 2 (Arte) modifica únicamente:** `/art-source`, `/art-references`, `/public/assets`.
- **Invariante crítico:** Nunca crear ni commitear archivos dentro de `/public/assets`. Todo el juego carga `/assets/...` dinámicamente y recurre a `AssetFallbackLoader` cuando un archivo no existe. Cuando PC 2 mergee `/public/assets`, los sprites Aseprite y el mapa Tiled real reemplazan a los placeholders automáticamente sin tocar código.
- **Regla de nuevos sprites:** A partir de ahora, **NO crear sprites nuevos por código procedural**. Cada vez que se necesite un sprite, VFX, edificio o elemento de UI nuevo, agregarlo a `SPEC_ARTE_PC2.md` respetando el orden de prioridad (1. Roles y VFX -> 2. Edificios, tilesets reutilizables, luces y ambiente -> 3. Menú, transiciones, chats y botones). Los sprites de **Prioridad 3** quedan únicamente anotados en `SPEC_ARTE_PC2.md` y **NO se aplican en código** hasta que el agente de specs lo pida expresamente. Los VFX/ambiente de Prioridades 1 y 2 marcados `[ACTIVO EN CÓDIGO]` ya están conectados al loader/escena y cobran vida automáticamente en cuanto PC 2 exporte sus archivos a `/public/assets/sprites/vfx/`.

---

## 2. Stack y Scripts (`package.json`)

- **Frontend:** React 19 + TypeScript 5.7 (strict) + Vite 6 + TailwindCSS v4 (`@tailwindcss/vite`).
- **Motor 2D:** Phaser 3.88 (`pixelArt: true`, `roundPixels: true`, `Phaser.Scale.RESIZE`).
- **Servidor LAN:** Node.js + `ws` (`server/index.ts`), ejecutado con `tsx`.
- **PWA:** `manifest.json` en raíz servido en dev/build mediante el plugin `rootManifestPlugin()` en `vite.config.ts` y servido directo por `server/index.ts` en LAN.

### Comandos disponibles
- `npm run dev` — Vite dev server en `:5173` (proxy de `/ws` y `/api` hacia `localhost:3000`).
- `npm run build` — `tsc -b && vite build` (chunk `phaser` separado en `vite.config.ts`).
- `npm run server` — Levanta solo el micro-servidor LAN `server/index.ts` en `:3000`.
- `npm run lan` — Compila `/dist` y levanta el servidor LAN en `0.0.0.0:3000`, imprimiendo todas las URLs IPv4 locales (`http://192.168.x.x:3000`).
- `npm run test:sim` — Corre las 8 suites de verificación en `src/game/engine/__tests__/simulation.verify.ts`.

---

## 3. Árbol Completo de Archivos Implementados

```text
index.html                              # Shell HTML, viewport mobile, <link rel="manifest">
manifest.json                           # PWA standalone (es-AR)
vite.config.ts                          # React + Tailwind v4 + rootManifestPlugin + proxy /ws + chunk phaser
tsconfig.json                           # TypeScript strict (src, server, supabase, vite.config.ts)
.gitignore                              # node_modules, dist, .env, *.tsbuildinfo

server/
  index.ts                              # HTTP static server (/dist, /public/assets, /manifest.json, /api/health)
                                        # + WebSocket star-relay broker en /ws (salas 4 letras, máx 15 jugadores)

supabase/
  client.ts                             # Stub offline-safe (ISupabaseClient) con fallback a localStorage
  schema.sql                            # Schema SQL futuro (matches, match_participants)

src/
  main.tsx                              # Entrypoint React
  index.css                             # Tailwind v4 + paleta cálida Litoral + focus-visible + reduced-motion
  App.tsx                               # Orquestador React <-> LanWebSocketTransport <-> Phaser <-> UI overlays

  shared/
    contract.ts                         # Keys oficiales (14 chars, VFX de roles/tareas/ambiente), 7 capas, 10 zone_ids, 3 MapLayoutId
    types.ts                            # GamePhase, RoleId, MapLayoutId, ClientInput (incl. SANDBOX_*), GameStateSnapshot, RosterEntry
    mapData.ts                          # 3 disposiciones intrincadas 72x54 estilo Polus (clasico/costanera/estacion) + fachadas 3/4 + interiores ricos

  network/
    INetworkTransport.ts                # Interfaz desacoplada de red (createRoom, joinRoom, sendInput, onStateUpdate)
    LanWebSocketTransport.ts            # Transporte Beta 1: Host corre GameSimulation a 20Hz y envía snapshots filtrados por peer
    PeerJSTransport.ts                  # Stub documentado listo para Online P2P futuro
    SupabaseClient.ts                   # Re-export de supabase/client.ts

  game/
    PhaserGame.ts                       # Factory Phaser.Game + ResizeObserver para viewport dinámico
    assets/
      AssetFallbackLoader.ts            # Carga this.load.aseprite + tilemap/tileset; genera fallbacks geométricos + animaciones
    audio/
      SoundSynth.ts                     # Sintetizador Web Audio offline (silbido Pombero, zarpazo, campana, agua bendita, etc.)
    roles/
      types.ts                          # Interfaz RoleDefinition y RoleAbilityDef
      definitions.ts                    # Definición data-driven de los 11 roles de Beta 1
      index.ts                          # Registry, buildRolePool(4..15) y assignRoles()
    engine/
      GameSimulation.ts                 # Motor autoritativo puro (sin dependencias de DOM/Phaser)
      BotAI.ts                          # IA de bots con steering evasivo, caza, roles y votación diurna
      __tests__/
        simulation.verify.ts            # 8 suites de verificación automatizada (node:assert)
    scenes/
      SanJaimeScene.ts                  # Escena Phaser 3: 7 capas, techos alpha 0.15, luz world-space, espectador, WASD+joystick

  ui/
    LobbyScreen.tsx                     # Crear/unirse LAN, botón 1-clic Entorno de Pruebas, guía de 11 roles, config Host, chat
    NightHud.tsx                        # HUD nocturno: timer, zona, brújula de recado/altar, botones por rol, modales con roster real
    VirtualJoystick.tsx                 # Joystick táctil/pointer (touch-action: none, radio 44px)
    JailChatOverlay.tsx                 # Pantalla de interrogatorio privado (preso bloqueado + botón ejecutar 1x del Comisario)
    DayMeetingOverlay.tsx               # Reunión diurna en la Plaza: bajas, habilidades diurnas, votación (x2 Intendente), chat + fantasmas
    SpectatorBar.tsx                    # Barra de espectador al morir: Seguir jugador (Anterior/Siguiente), Cámara libre y Chat Fantasmas
    SandboxPanel.tsx                    # Panel flotante en vivo para testear los 11 roles (Host en modo Sandbox)
    TransitionOverlays.tsx              # Pantallas DUSK ("Anochece..."), DAWN (corte negro 1s + caminata a Plaza) y GAME_OVER

  utils/
    mobileHelpers.ts                    # Wake Lock API (con re-acquire en visibilitychange) y Fullscreen API con fallbacks seguros
```

---

## 4. Arquitectura de Red y Simulación

### Topología en estrella (Host autoritativo)
1. `server/index.ts` actúa como **broker WebSocket liviano** (`/ws`) + servidor HTTP estático. No ejecuta lógica de juego.
2. El **Host** instancia `GameSimulation` en el navegador dentro de `LanWebSocketTransport` y ejecuta `simulation.step(dt, now)` a **20 ticks/s (50 ms)**.
3. Los clientes remotos envían `{ type: 'CLIENT_INPUT', input }` al servidor, que lo reenvía al Host con `fromPlayerId`.
4. Tras cada tick (y de forma inmediata ante inputs discretos no-`MOVE` del Host), el Host genera un `GameStateSnapshot` **filtrado individualmente** por destinatario mediante `simulation.getSnapshotFor(viewerId)` y lo envía vía `{ type: 'HOST_STATE', targetId, snapshot }`.
5. **Privacidad garantizada por diseño:**
   - Los clientes nunca reciben roles secretos ajenos, mensajes del chat de Lobizones (`chats.wolf`), chat de celda (`chats.jail`), chat de fantasmas (`chats.ghost`) ni hallazgos del Baqueano si no tienen permiso.
   - `snapshot.roster` expone los **nombres reales sin coordenadas** para que los modales de selección nocturna (**Cura**, **Líder Umbanda**, **Comisario**) y el selector de espectador muestren nombres reales mientras los sprites en el mapa mantienen `showName: false` durante la noche.

### Protocolo WebSocket (`server/index.ts` <-> `LanWebSocketTransport.ts`)
- Cliente -> Servidor: `CREATE_ROOM`, `JOIN_ROOM`, `CLIENT_INPUT`, `HOST_STATE`, `HOST_REJECT_PEER`.
- Servidor -> Cliente: `ROOM_CREATED`, `ROOM_JOINED`, `PEER_JOINED`, `PEER_LEFT`, `CLIENT_INPUT`, `STATE_SNAPSHOT`, `HOST_DISCONNECTED`, `ERROR`.
- Endpoints HTTP: `GET /api/health`, `GET /manifest.json`, `GET /assets/*` (prioriza `/public/assets` en caliente), `GET /*` (sirve `/dist` con SPA fallback).

---

## 5. Máquina de Estados y Ciclo de Juego (`GameSimulation.ts`)

Fases: `LOBBY` -> `DUSK` (4.5s) -> `NIGHT` (`nightDurationSec`, +15s si falló cupo de recados) -> `DAWN` (1.0s negro + 2.8s caminata automática a `plaza_gather`) -> `DAY_MEETING` (`dayDurationSec`) -> vuelve a `DUSK` (o termina en `GAME_OVER`).

- **`gameMode`:** Soporta `'CLASSIC' | 'PRESENCIAL'` en `RoomSettings` (preparado para futura lógica de Modo Presencial "Dios").
- **Luna Llena:** `isFullMoon = (nightNumber % 3 === 0)` (Noches 3, 6, 9...). Configurable en Lobby (`startWithFullMoon`) y alternable en vivo en Sandbox (`SANDBOX_TOGGLE_FULL_MOON`).
- **Spawns separados (Anti-grupo 1.1):** En `enterDusk()`, cada jugador vivo no encarcelado recibe un `night_spawn` distinto mezclado aleatoriamente.
- **Recados Nocturnos (Anti-grupo 1.2):** Cada jugador de facción `PUEBLO` vivo no encarcelado recibe 1 `task_point` aleatorio (`durationMs: 2500`). Cupo = `Math.max(1, Math.ceil(puebloCount * 0.6))`. Si no se alcanza al terminar la noche, `townTasksPenaltyActive = true` (próxima noche: `-32px` de `visionRadius` para Pueblo y `+15s` de duración).
- **Condiciones de victoria (`checkWinCondition`):**
  - `PUEBLO`: 0 Lobizones no convertidos, 0 Primo Juan no convertido, 0 Umbanda (Líder + convertidos).
  - `PRIMO_JUAN`: Primo Juan vivo con `<= 2` sobrevivientes totales y 0 Umbanda.
  - `UMBANDA`: Todos los vivos son Umbanda, o mayoría estricta Umbanda sin Lobizones ni Primo Juan vivos.
  - `LOBIZONES`: `aliveWolves >= aliveNonWolves` y Primo Juan muerto.
  - En Sandbox con `sandboxPauseWin: true`, `checkWinCondition()` retorna `false` para no interrumpir pruebas.

---

## 6. Implementación Exacta de los 11 Roles (`src/game/roles/` + `GameSimulation.ts`)

| RoleId | Facción | Aura | Skin Noche | Visión | Mecánicas implementadas |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `lobizon` | `LOBIZONES` | `MALA` | `char_lobizon` | 245 | Camuflado como `char_aldeano_XX`. Zarpazo melee (`72px`, CD 12s) = 1 golpe hacia `ceil(lobizonesVivos/2)`. Transforma 8s y deja `vfx_huellas` al atacar y cada 420ms al moverse transformado. Chat `WOLF`. |
| `lobizon_alfa` | `LOBIZONES` | `MALA` | `char_lobizon_alfa` | 260 | Igual a Lobizón pero su golpe cuenta **x2** (CD 13s). En **Luna Llena**, botón extra `useFullMoonKill` que mata solo de 1 golpe (1 vez esa noche). |
| `pombero` | `LOBIZONES` | `MALA` | `char_pombero` | 245 | Igual a Lobizón de noche. En `DAY_MEETING`, elige víctima para `POMBERO_WHISTLE`. En `DUSK` dispara `SoundCue('pombero_whistle')` y marca aura efectiva `MALA` esa noche. Pierde el poder si `aliveWolves().length <= 1`. |
| `pueblerino` | `PUEBLO` | `BUENA` | `char_aldeano_01..04` | 155 | Sin habilidad activa; realiza recados nocturnos y vota. |
| `comisario` | `PUEBLO` | `DESCONOCIDA` | `char_comisario` | 170 | Único con `canEnterComisaria: true` (el resto choca al entrar a `comisaria`). Elige preso en `DAY_MEETING` o primeros 20s de `NIGHT` (sin límite en Sandbox). Preso desaparece del mapa (`isJailed: true`) y abre `chats.jail`. Ejecución `COMISARIO_EXECUTE` (1x por partida). |
| `curandera` | `PUEBLO` | `BUENA` | `char_curandera` | 165 | De noche aplica yuyos a 1 vecino cercano (`76px`). Si un Lobizón lo ataca esa noche, sobrevive (0 daño), el Lobizón pierde el ataque y se emite `vfx_aura_curandera` (`protect`) + `curandera_save`. |
| `baqueano` | `PUEBLO` | `BUENA` | `char_baqueano` | 190 | Pasivo de noche: acumula `dtMs` para cada jugador dentro de su `visionRadius`. Al llegar a `5000ms` revela aura efectiva (`BUENA`/`MALA`/`DESCONOCIDA`, respetando silbido del Pombero) sobre el sprite y en su cuaderno HUD. |
| `intendente` | `PUEBLO` | `BUENA` | `char_intendente` | 155 | En `DAY_MEETING`, `INTENDENTE_REVEAL` anuncia su cargo públicamente y fija `voteWeight = 2` permanentemente. |
| `cura` | `PUEBLO` | `BUENA` | `char_cura` | 165 | **Día (1x):** `CURA_HOLY_WATER` emite `vfx_agua_bendita` (`splash`); si objetivo es `LOBIZONES`, muere el objetivo; si es inocente, muere el Cura. **Noche:** `CURA_PRAY` por 1 objetivo (o **2** si `currentZone === 'iglesia'`); desconvierte víctimas Umbanda, sin efecto sobre `lider_umbanda`. |
| `primo_juan` | `INDEPENDIENTES` | `DESCONOCIDA` | `char_primo_juan` | 195 | `immuneToWolfAttacks: true` (los ataques de Lobizón no le hacen daño). `PRIMO_ATTACK` melee rápido (`64px`, CD 10s) mata de 1 golpe. |
| `lider_umbanda` | `INDEPENDIENTES` | `DESCONOCIDA` | `char_lider_umbanda` | 185 | En `ritual_altar` (`cementerio`, `<=72px`), elige objetivo y mantiene `UMBANDA_HOLD` por `10000ms` acumulados. **Soltar o alejarse NO reinicia el progreso a 0** esa noche. `ritualAltar.state` transiciona `ritual_idle` -> `ritual_progress` -> `ritual_complete`. El convertido no conoce al líder. Si `lider_umbanda` muere, `killPlayer()` mata en cadena a todos los convertidos. |

---

## 7. Motor 2D Phaser, Iluminación, Techos y Contrato de Arte

### `AssetFallbackLoader.ts` y carga Aseprite sin colisiones
- Llama a `this.load.aseprite(key, '/assets/sprites/chars/{key}.png', '/assets/sprites/chars/{key}.json')` y lo mismo para VFX.
- **Detalle importante de Phaser 3:** En lugar de usar `anims.createFromAseprite(key)` globalmente (que colisionaría tags `idle`/`walk_down` entre distintos personajes), `registerAsepriteAnimsSafe()` lee `meta.frameTags` del JSON cargado y registra animaciones prefijadas `${key}:${tag.name}` (`char_lobizon:walk_down`, `vfx_ritual_umbanda:ritual_complete`, etc.).
- Para cualquier asset faltante (404), genera canvas procedimental con los mismos nombres de animación y tamaño (`32x32`, 15 frames por personaje; `48x48` para `vfx_ritual_umbanda`).
- Para el mapa, si falta `/assets/maps/san_jaime.json`, inyecta `getFallbackTiledMap()` en `scene.cache.tilemap` y corre exactamente el mismo código `make.tilemap`.

### Profundidades (Z-order) e Iluminación World-Space (`SanJaimeScene.ts`)
- `0`: `suelo` | `1`: `objetos_bajos` | `2`: `colisiones` | `3`: `vfx_huellas` y `vfx_ritual_umbanda` | `4`: `taskBeacon` y `targetRing` | `5..6`: sprites de jugadores ordenados por `y` | `8`: VFX sobre personajes (`vfx_aura_curandera`, `vfx_agua_bendita`) | `10`: `objetos_altos` | `12`: `techos` | `13`: nombres de zonas | `14..16`: etiquetas de jugadores/auras | `20`: `lightOverlay` (`RenderTexture`).
- **Iluminación sin desfase (fix crítico):** `lightOverlay` vive en **espacio de mundo (`setScrollFactor(1)`)**, dimensionado a `(ceil(cam.width / cam.zoom) + 24, ceil(cam.height / cam.zoom) + 24)` y posicionado cada frame en `(viewLeft - 12, viewTop - 12)`. El pincel radial reutilizable (`lightBrush`, cero GC por frame) se borra en `(focus.x - rtX, focus.y - rtY)` con escala `(visionRadius * 2) / 256`.
- **Cámara centrada:** `cam.setBounds(-600, -600, worldW + 1200, worldH + 1200)` asegura que el personaje (o espectado) quede siempre en el centro exacto incluso en bordes del mapa.
- **Techos dinámicos:** Al entrar a cualquier `INDOOR_ROOF_ZONES`, las tiles de `techos` dentro del rectángulo de esa zona pasan a `alpha = 0.15` (las demás vuelven a `1.0`).
- **Reset de inputs:** `lastSentMove` se invalida al cambiar `state.phase` (evita teclas ignoradas al pasar de `DUSK` a `NIGHT`) y al dispararse `window.blur`.

---

## 8. IA de Bots (`BotAI.ts`), Modo Espectador y Sandbox

- **IA de Bots (`BotAIController`):**
  - Steering con 8 rayos de evasión (`steerToward`) + contador anti-atasco para rodear paredes y cruzar puertas con `COLLISION_RADIUS = 9`.
  - Lobizones patrullan y cazan presas a `<= 420px` (Alfa usa Luna Llena); Primo Juan acecha a `<= 380px` y mata de 1 golpe; Curandera protege; Cura intenta ir a la Iglesia y reza; Líder Umbanda va al altar del Cementerio y mantiene 10s; Pueblo hace recados y huye de Lobizones transformados (`< 140px`).
  - De día: Intendente se revela, Pombero silba, Comisario encarcela y los bots votan (65% sospechoso / 35% Skip).
- **Modo Espectador:**
  - Al morir (`!selfPlayer.alive`), `SpectatorBar.tsx` habilita:
    1. `mode: 'follow'`: cicla por jugadores vivos no encarcelados (`Anterior`/`Siguiente`), auto-cambia si el objetivo muere/es encarcelado, y adapta luz + techos al espectado.
    2. `mode: 'free'`: cámara fantasma libre controlada con WASD/flechas/joystick atravesando paredes (`visionRadius: 260`).
  - `chats.ghost`: canal privado de fantasmas en noche y reunión diurna, filtrado para no llegar nunca a jugadores vivos.
- **Entorno de Pruebas (`SandboxPanel.tsx`):**
  - `START_SANDBOX` crea 11 actores (Host + bots hasta 11), activa `sandboxMode: true`, `sandboxPauseWin: true` y salta directo a `NIGHT`.
  - Comandos exclusivos del Host con `sandboxMode === true`: `SANDBOX_SET_ROLE`, `SANDBOX_TELEPORT_ZONE`, `SANDBOX_BRING_PLAYER`, `SANDBOX_TOGGLE_ALIVE`, `SANDBOX_TOGGLE_FULL_MOON`, `SANDBOX_RESET_COOLDOWNS`, `SANDBOX_TOGGLE_CONVERT`, `SANDBOX_TRIGGER_WOLF_ATTACK_ON`.

---

## 9. Verificación Automatizada (`simulation.verify.ts`)

Ejecutar `npm run test:sim` valida 8 suites completas:
1. Contrato de mapa: 7 capas, 10 `zone_id`, >=15 `night_spawn`, 15 `plaza_gather`, >=8 `task_point` con `task_id`, `ritual_altar` en `cementerio`, **caminabilidad de todos los spawns** y acceso exclusivo del Comisario a `comisaria`.
2. Lobizón (transformación 8s + `vfx_huellas`), Curandera (bloqueo + `vfx_aura_curandera`), Primo Juan (inmunidad a lobos + 1-hit kill).
3. Daño coordinado (`ceil(3/2) = 2`) y Furia de Luna Llena del Alfa.
4. Ritual Umbanda de 10s acumulativos sin reinicio al soltar, anonimato del líder, rezo x2 del Cura en Iglesia y muerte en cadena al caer el Líder.
5. Comisario (cárcel + chat privado aislado), Intendente (`voteWeight = 2`), Cura agua bendita (`vfx_agua_bendita`), Pombero silbido en `DUSK` + Baqueano detectando `MALA` a los 5s.
6. Recados nocturnos y progreso del cupo del Pueblo.
7. Combate autónomo de bots (verifica muertes reales entre bots en 45s simulados).
8. Controles Sandbox, Modo Espectador, aislamiento de `chats.ghost` y nombres reales en `roster` nocturno.

---

## 10. Puntos de Extensión Preparados (Post-Beta 1)

1. **Online P2P (`src/network/PeerJSTransport.ts`):** Implementar `INetworkTransport` sobre PeerJS DataChannels reutilizando `GameSimulation` en el Host sin modificar escenas ni UI.
2. **Persistencia (`supabase/client.ts` + `supabase/schema.sql`):** Instalar `@supabase/supabase-js` y reemplazar el fallback `localStorage` cuando existan `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. `App.tsx` ya invoca `saveMatchSummary()` al entrar a `GAME_OVER`.
3. **Modo Presencial ("Dios"):** El flag `settings.gameMode === 'PRESENCIAL'` ya viaja en todo el estado y la UI del Lobby; falta conectar vistas dedicadas del narrador/Dios cuando se defina su spec.
4. **Arte definitivo de PC 2:** Al agregar `/public/assets/maps/san_jaime.json`, `tileset_san_jaime.png` y `/public/assets/sprites/{chars,vfx}/*.{png,json}`, tanto el cliente (`LanWebSocketTransport.tryFetchCustomMap()` + `AssetFallbackLoader`) como el servidor estático (`server/index.ts`) los detectan y usan automáticamente.
