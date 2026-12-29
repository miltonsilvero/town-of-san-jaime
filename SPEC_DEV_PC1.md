# SPEC DE DESARROLLO — TOWN OF SAN JAIME (BETA 1)

## 1. Objetivo
Construir la **Beta 1 jugable en LAN** de *Town of San Jaime* (juego web/mobile multijugador hasta 15 jugadores, mezcla de Werewolf/Mafia y exploración nocturna tipo Among Us). La arquitectura debe ser modular para iterar fácilmente hacia Online (PeerJS), Supabase y Modo Presencial ("Dios").

## 2. Stack Técnico
- **Frontend:** Vite + React + TypeScript + TailwindCSS.
- **Motor 2D:** Phaser 3 (`pixelArt: true`, `roundPixels: true`, `scale: Phaser.Scale.RESIZE`).
- **Red (Beta 1 LAN):** Micro-servidor en `/server/index.ts` usando Node.js + `ws` (WebSockets) que también sirve los archivos estáticos compilados de `/dist` en la IP local (ej. `http://192.168.x.x:3000`).
- **PWA / Mobile:** `manifest.json` (`display: "standalone"`), joystick virtual táctil en pantalla, soporte seguro (con fallbacks) para Wake Lock API y Fullscreen en iOS/Android sobre HTTP local.

## 3. Arquitectura Desacoplada (Crítico)
1. **Capa de Red (`INetworkTransport`):**
   - Métodos: `createRoom()`, `joinRoom(code)`, `sendInput(input)`, `onStateUpdate(cb)`.
   - Topología en estrella: El Host corre la lógica autoritativa (~15-20 ticks/s) y reenvía el estado a los clientes.
   - Beta 1 implementa `LanWebSocketTransport`. Dejar stubs preparados para `PeerJSTransport` (Online) y `SupabaseClient` (persistencia offline-safe).
2. **Sistema de Roles Data-Driven (`/src/game/roles/`):**
   - Cada rol implementa una interfaz común (`id`, `faction`, `aura`, `nightSkinKey`, `visionRadius`, `abilities`).
   - Preparar la máquina de estados (`LOBBY`, `DUSK`, `NIGHT`, `DAWN`, `DAY_MEETING`, `GAME_OVER`) para soportar un flag `gameMode: 'CLASSIC' | 'PRESENCIAL'` a futuro.

## 4. Ciclo de Juego y Mecánicas Core
- **Anochecer (`DUSK`):** Pantalla de transición *"Anochece en San Jaime..."*. Se reproduce el sonido de silbido del Pombero si usó su poder de día (para que la víctima no pueda avisar en el chat).
- **Spawns separados (Anti-grupo 1.1):** Cada jugador aparece en un `night_spawn` aleatorio distinto.
- **Identidad y Skins:**
  - **De noche:** Nombres ocultos. Los roles del Pueblo e Independientes muestran su `nightSkinKey`. Los **Lobizones** (Lobizón, Alfa, Pombero) caminan con skin de aldeano (`char_aldeano_XX`) y se transforman en su skin real durante **8 segundos** cada vez que ejecutan un golpe.
  - **Iluminación:** Filtro oscuro sobre el mapa + máscara de luz (`RenderTexture`) centrada en el jugador. Los Lobizones tienen mayor radio de visión.
- **Recados Nocturnos (Anti-grupo 1.2):**
  - Cada noche los jugadores del Pueblo reciben 1 recado aleatorio en un `task_point` (interacción simple de 2-3 segundos). Si el pueblo no alcanza el cupo de recados, se reduce el radio de luz o se alarga la noche.
- **Amanecer (`DAWN`):** Corte a negro de 1 segundo (*"Amanece en San Jaime..."*). Se resetean las posiciones alrededor de la Plaza, vuelven las skins civiles aleatorias + nombres visibles, y corre una animación automática moviendo a todos a los puntos `plaza_gather`.
- **Día (`DAY_MEETING`):** Sin movimiento libre. UI de chat, habilidades diurnas y votación.
- **Luna Llena:** Ocurre automáticamente cada 3 noches (Noche 3, 6, 9...).

## 5. Implementación de los 11 Roles (Beta 1)
### FAcción: Lobizones (Oscuridad)
- **Regla de daño coordinado:** El daño de los Lobizones se acumula durante toda la noche sobre la víctima. Para matar a un jugador se requiere `Math.ceil(totalLobizonesVivos / 2)` golpes (ej. 5 lobizones = 3 golpes; 4 lobizones = 2 golpes). Cada golpe activa la transformación de 8s del atacante. Chat privado entre lobizones.
- **Lobizón** (aura: `MALA`): Ataque cuerpo a cuerpo (1 golpe). Al atacar o moverse transformado deja `vfx_huellas`.
- **Lobizón Alfa** (aura: `MALA`): Su ataque cuenta como **2 golpes**. En **Luna Llena**, tiene un botón/carga extra para matar a 1 jugador por sí solo de un golpe.
- **El Pombero** (aura: `MALA`): Durante `DAY_MEETING` tiene un botón para silbarle a un jugador (seleccionado de la lista). Esa noche el objetivo figura con aura `MALA` para investigadores. El silbido suena en `DUSK`. Si es el último lobizón vivo, pierde este poder.

### Facción: Pueblo
- **Pueblerino** (aura: `BUENA`): Sin habilidades; realiza recados nocturnos y vota.
- **Comisario** (aura: `DESCONOCIDA`): Único jugador al que las colisiones le permiten entrar a la zona `comisaria`. Antes o al inicio de la noche elige a un jugador para encarcelar: el preso desaparece del mapa y ve una **pantalla de chat privado** con el Comisario (no puede moverse ni usar habilidades). El Comisario puede ejecutarlo (1 vez por partida).
- **Curandera** (aura: `BUENA`): De noche se acerca a un jugador y le aplica yuyos. Si es atacado esa noche, sobrevive, el Lobizón pierde su ataque y aparece `vfx_aura_curandera` sobre el protegido.
- **Baqueano** (aura: `BUENA`): De noche, si mantiene a otro jugador dentro de su rango de visión durante **5 segundos acumulados**, el HUD le revela el aura (`BUENA`, `MALA` o `DESCONOCIDA`).
- **Intendente** (aura: `BUENA`): En `DAY_MEETING` puede revelar su rol públicamente; desde entonces su voto vale x2.
- **El Cura** (aura: `BUENA`):
  - *Día (1 vez por partida):* Arroja agua bendita (`vfx_agua_bendita`) a un jugador de la lista. Si es de Oscuridad, muere; si es inocente, muere el Cura.
  - *Noche:* Abre lista de jugadores para rezar (elige 1; si está físicamente dentro de la zona `iglesia`, puede elegir 2). Si reza por un convertido Umbanda, lo desconvierte. Sin efecto en el Líder Umbanda.

### Facción: Independientes
- **Primo Juan** (aura: `DESCONOCIDA`): Inmune a ataques de Lobizones. Caza solo de noche con un ataque físico rápido a corta distancia (mata de 1 golpe).
- **Líder Umbanda** (aura: `DESCONOCIDA`): Debe ir al `ritual_altar` en el `cementerio`, seleccionar un jugador objetivo de una lista y **mantener presionado un botón durante 10 segundos**. Si suelta el botón, el progreso **no se reinicia a 0** (puede volver más tarde esa misma noche a terminarlo). Durante el ritual se muestra `vfx_ritual_umbanda` (cabeza de cerdo + velas rojas); al llegar a 10s las velas se encienden y aparece el aura verde, convirtiendo al objetivo. El convertido no sabe quién es el líder. Si el líder muere, mueren todos los convertidos.

## 6. Placeholders y Entregables de PC 1
- Crear un `AssetFallbackLoader` que, si falta un `.png`/`.json` en `/public/assets`, genere texturas de color sólido con la inicial del rol para poder jugar la Beta 1 de inmediato.
- Entregar: proyecto Vite funcionando, servidor LAN (`npm run lan`), mapa de prueba jugable y los 11 roles testeables.
