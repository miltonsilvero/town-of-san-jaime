# SPEC DE ARTE Y SPRITES — TOWN OF SAN JAIME (ESTADO ACTUALIZADO)

## 1. Objetivo y Flujo de Trabajo
Documento maestro y checklist vivo de todos los assets visuales de **Town of San Jaime**.
- **Herramienta principal:** Aseprite (vía MCP o `.lua` + CLI) y Tiled (`san_jaime_*.json`).
- **Carpeta de editables:** `/art-source` (`.aseprite`, `.gpl`, `.lua`, `.tmx`).
- **Carpeta de exportación:** `/public/assets` (SOLO archivos finales `.png` y `.json`).
- **Regla de coordinación Dev / Arte:** PC 1 NO dibuja sprites nuevos por código. Todo asset nuevo se registra aquí con su estado real.

### Leyenda de Estado
- `[HECHO ✓]`: Ya exportado y presente en `/public/assets` (detectado y cargado automáticamente por el juego).
- `[FALTA]`: Ya estaba pedido en specs previos y aún no fue exportado a `/public/assets`.
- `[NUEVO — AÑADIDO]`: Requerimiento nuevo incorporado ahora para producir por PC 2.

---

## 2. Reglas de Estilo, Perspectiva 3/4 y Paleta
1. **Resolución base:** `32x32 px` en **perspectiva Top-Down 3/4 elevada (~45°–55°, mirando desde un poco más abajo)**, estilo Stardew Valley / Among Us Polus.
   - **Fachadas visibles:** Los edificios siempre muestran su **fachada frontal inferior** (`2 tiles = 64 px` con puerta, ventanas y carteles) incluso desde afuera; la capa `techos` cubre solo la parte superior/trasera y baja a `alpha: 0.15` al entrar.
2. **Paleta fija (`/art-source/palettes/san_jaime.gpl`):** `[HECHO ✓]` — 32 a 48 colores cálidos del litoral, dibujados siempre con iluminación de día y contornos *sel-out*.
3. **3 Disposiciones Aleatorias de Mapa (`72x54` tiles = `2304x1728 px`, estilo Polus):**
   - `/public/assets/maps/san_jaime_clasico.json` `[FALTA]`
   - `/public/assets/maps/san_jaime_costanera.json` `[FALTA]`
   - `/public/assets/maps/san_jaime_estacion.json` `[FALTA]`

---

## 3. Formato Técnico de Exportación Aseprite
- **Personajes (`32x32 px`, 15 frames):** Tags obligatorios `idle` (2f, 350ms), `walk_down` (4f, 140ms), `walk_up` (4f, 140ms), `walk_side` (4f, 140ms, mirando derecha), `dead` (1f, 1000ms).
- **Tareas (`32x32 px`, `prop_task_*`):** Tags obligatorios `task_idle` (2f, 450ms, loop), `task_working` (4f, 140ms, loop), `task_done` (2f, 500ms, sin loop).
- **Export CLI:** `--format json-array --list-tags --sheet-type packed --trim`.

---

## 4. INVENTARIO COMPLETO POR PRIORIDAD Y ESTADO

---

### PRIORIDAD 1: ROLES, VFX DE HABILIDADES Y TAREAS (20 TAREAS ESPECÍFICAS)

#### 1.1 Personajes (`/public/assets/sprites/chars/{key}.png` + `.json`) — **15/15 COMPLETOS**
| Key | Estado | Notas |
| :--- | :--- | :--- |
| `char_aldeano_01`, `char_aldeano_02`, `char_aldeano_03`, `char_aldeano_04` | `[HECHO ✓]` | Skins civiles fijas por partida (ya no cambian al amanecer ni al destransformarse). |
| `char_lobizon`, `char_lobizon_alfa`, `char_pombero` | `[HECHO ✓]` | Lobizones (solo `char_lobizon` y `char_lobizon_alfa` dejan huellas). |
| `char_comisario`, `char_curandera`, `char_baqueano`, `char_intendente`, `char_cura` | `[HECHO ✓]` | Roles nocturnos del Pueblo. |
| `char_primo_juan`, `char_lider_umbanda` | `[HECHO ✓]` | Roles Independientes. |
| `char_fantasma` | `[HECHO ✓]` | Espectador / cámara libre fantasma. |

#### 1.2 VFX de Habilidades (`/public/assets/sprites/vfx/{key}.png` + `.json`) — **18/18 COMPLETOS**
| Keys | Estado | Notas |
| :--- | :--- | :--- |
| `vfx_huellas`, `vfx_aura_curandera`, `vfx_agua_bendita`, `vfx_ritual_umbanda` | `[HECHO ✓]` | Core Beta 1 (huellas exclusivas de Lobizón y Lobizón Alfa). |
| `vfx_zarpazo`, `vfx_furia_luna_llena`, `vfx_transformacion_lobizon`, `vfx_silbido_pombero`, `vfx_punalada_primo`, `vfx_rezo_cura`, `vfx_escaneo_baqueano`, `vfx_herida_lobizon`, `vfx_recado_punto`, `vfx_rango_objetivo`, `vfx_celda_candado`, `vfx_polvo_pasos`, `vfx_cadena_umbanda`, `vfx_sello_intendente` | `[HECHO ✓]` | Todos exportados y conectados al motor. |
| `prop_tumba_umbanda` (`32x32`, tags: `idle`, `hover`) | `[NUEVO — AÑADIDO]` | Tumba especial/destacada interactiva en el Cementerio donde el Líder Umbanda hace clic para abrir el menú de conversión. |

#### 1.3 Sprites Animados de las 20 Tareas Específicas (`/public/assets/sprites/vfx/{key}.png` + `.json`)
Todas conectadas por `task_id` en código; cada una ubicada sobre un **objeto concreto** de su edificio/zona (con 3 edificios sin tareas por noche):

| # | Key | Estado | Ubicación / Objeto específico | Animación (`task_idle` -> `task_working` -> `task_done`) |
| :-: | :--- | :--- | :--- | :--- |
| 0 | `vfx_task_progreso` | `[FALTA]` | Genérico reutilizable | Aro/herramienta con chispitas girando -> check verde. |
| 1 | `prop_task_cirios` | `[FALTA]` | Iglesia — Altar mayor | Cirios apagados -> encendiendo llamas -> velas brillando. |
| 2 | `prop_task_campana` | `[NUEVO — AÑADIDO]` | Iglesia — Cuerda del campanario | Cuerda quieta -> tirando/oscilando -> asegurada. |
| 3 | `prop_task_confesionario` | `[NUEVO — AÑADIDO]` | Iglesia — Confesionario lateral | Puerta entreabierta -> acomodando cortina/cruz -> cerrado. |
| 4 | `prop_task_actas` | `[FALTA]` | Municipio — Mesa de entradas | Hojas sueltas -> hojeando y sellando -> expediente cerrado. |
| 5 | `prop_task_archivero` | `[NUEVO — AÑADIDO]` | Municipio — Archivero oficina | Cajón abierto con carpetas -> ordenando archivos -> cerrado con llave. |
| 6 | `prop_task_bandera` | `[NUEVO — AÑADIDO]` | Municipio — Pedestal de bandera | Bandera caída/torcida -> izando y acomodando -> erguida. |
| 7 | `prop_task_barriles` | `[FALTA]` | Bar — Depósito de barriles | Barriles flojos -> martillando tapa -> asegurados. |
| 8 | `prop_task_cafetera` | `[NUEVO — AÑADIDO]` | Bar — Barra principal | Chopp/cafetera sucia -> limpiando barra con espuma -> reluciente. |
| 9 | `prop_task_truco` | `[NUEVO — AÑADIDO]` | Bar — Mesa de truco | Cartas y vasos tirados -> juntando mazo -> mesa ordenada. |
| 10 | `prop_task_postigos` | `[FALTA]` | Casa Oeste — Ventana frontal | Postigo abierto golpeando -> cerrando pasador -> trabado. |
| 11 | `prop_task_pava` | `[NUEVO — AÑADIDO]` | Casa Oeste — Cocina / mesa | Brasas bajas con pava -> avivando fuego/vapor -> agua lista. |
| 12 | `prop_task_farol` | `[FALTA]` | Casa Sur — Mesa de farol | Farol a kerosene apagado -> subiendo mecha -> llama estable. |
| 13 | `prop_task_biblioteca` | `[NUEVO — AÑADIDO]` | Casa Sur — Estantería/escritorio | Libros caídos -> acomodando lomos -> estante ordenado. |
| 14 | `prop_task_lena` | `[FALTA]` | Casa del Este — Rincón de hogar | Troncos sueltos -> apilando leña -> pila atada. |
| 15 | `prop_task_alacena` | `[NUEVO — AÑADIDO]` | Casa del Este — Alacena/despensa | Frascos desordenados -> cerrando puertas -> despensa cerrada. |
| 16 | `prop_task_rugby` | `[FALTA]` | Cancha de Rugby — Banco de suplentes | Pelotas sueltas -> metiendo en bolsa -> bolsa atada. |
| 17 | `prop_task_marcador` | `[NUEVO — AÑADIDO]` | Cancha de Rugby — Poste/marcador | Tablero torcido -> poniendo números en 0 -> marcador listo. |
| 18 | `prop_task_fuente` | `[NUEVO — AÑADIDO]` | Plaza Central — Válvula de fuente | Rejilla con hojas -> destapando chorro -> agua limpia. |
| 19 | `prop_task_flores` | `[FALTA]` | Cementerio — Panteón / lápida oeste | Florero vacío -> poniendo ramo -> flores frescas. |
| 20 | `prop_task_bomba` | `[FALTA]` | Avenida — Bomba de agua en esquina | Manivela quieta -> bombeando con gotas -> balde lleno. |

---

### PRIORIDAD 2: EDIFICIOS (FACHADAS 3/4 + INTERIORES), ÁRBOLES, RUGBY Y AMBIENTE

#### 2.1 Tilesets, Ambiente y Luces
| Asset | Estado | Notas |
| :--- | :--- | :--- |
| `/public/assets/maps/tileset_san_jaime.png` (`256x128`) | `[HECHO ✓]` | Tileset base 8x4 tiles. |
| `vfx_mascara_luz.png`, `vfx_nubes_sombra_dia.png` | `[HECHO ✓]` | Máscara de linterna y sombra de nubes. |
| `vfx_luz_farol`, `vfx_bichos_luz`, `vfx_luciernagas`, `vfx_niebla_cementerio`, `vfx_fuente_agua`, `vfx_hojas_dia`, `vfx_luna_llena_polvo`, `vfx_ventanas_luz` | `[HECHO ✓]` | Todos los VFX de ambiente y luces exportados y activos. |
| `sheet_arboles_litoral.png` (6 árboles: `tree_lapacho_rosa`, `tree_lapacho_amarillo`, `tree_ceibo`, `tree_sauce`, `tree_jacaranda`, `tree_cipres` + arbustos densos) | `[FALTA]` | Spritesheet modular `32x32`/`64x64` tronco + copa. |
| `sheet_rugby_lines.png` (líneas finas 2px, esquinas, 22m, 10m, in-goal, arcos H `32x64`) | `[FALTA]` | Reemplazará las líneas dibujadas por motor al llegar Tiled. |
| `sheet_arquitectura_34.png` (fachadas frontales 3/4 de `2 tiles` de alto + techos modulares) | `[FALTA]` | Vista desde un poco más abajo mostrando paredes/ventanas/carteles. |
| `sheet_interiores.png` (mobiliario rico para los 7 edificios base + 6 nuevos) | `[FALTA]` | Alfombras, mostradores, celdas, bibliotecas, camas, estanterías, etc. |

#### 2.2 Catálogo de Edificios (Exteriores 3/4 + Interiores Ricos)
- **Base en las 3 disposiciones (`72x54`)**: `plaza`, `iglesia`, `municipio`, `comisaria`, `bar`, `cementerio`, `cancha_rugby`, `casa_1`, `casa_2`, `casa_3` — `[FALTA]` arte Tiled definitivo en `/public/assets/maps/san_jaime_*.json` (hoy funcionan con el mapa modular 72x54 + `tileset_san_jaime.png`).
- **Expansión futura de edificios**: `almacen`, `salita_medica`, `escuela`, `estacion_tren`, `club_social`, `galpon_campo` — `[FALTA]` (para sumar cuando PC 2 arme los `.tmx`/`.json`).

---

### PRIORIDAD 3: BOTONES DE HABILIDADES, INTERFACES DE JUEGO Y MENÚ

Ruta de exportación: `/public/assets/ui/{key}.png` (y `.json` cuando tenga estados `normal`, `hover`, `pressed`, `disabled`).

#### 3.1 Botones de Habilidad (Círculos / Placas Táctiles `64x64 px` con 4 estados) — `[NUEVO — AÑADIDO]`
| Key | Rol / Uso | Diseño visual requerido |
| :--- | :--- | :--- |
| `ui_btn_transformar_lobizon` | Lobizón / Alfa / Pombero | Botón circular oscuro/carmesí con silueta de cabeza de lobo transformándose (habilitado desde cualquier lugar). |
| `ui_btn_zarpazo` | Lobizón / Alfa / Pombero | Botón carmesí con 3 marcas de garra (estado bloqueado durante el warmup de 10 s y usado tras el 1 golpe nocturno). |
| `ui_btn_furia_luna_llena` | Lobizón Alfa (Luna Llena) | Botón azul-plateado/rojo brillante con luna llena y garras. |
| `ui_btn_silbido_pombero` | El Pombero (Día) | Botón ocre oscuro con sombrero de paja y ondas de silbido. |
| `ui_btn_aplicar_yuyos` | Curandera (Noche) | Botón verde hierba con ramillete de yuyos y brillo dorado. |
| `ui_btn_cuaderno_baqueano` | Baqueano (Noche) | Botón cuero/madera con libreta y lupa/huella. |
| `ui_btn_encarcelar` | Comisario (Día / Inicio Noche) | Botón azul policial con esposas/reja. |
| `ui_btn_abrir_celda` | Comisario (Noche) | Botón azul con llaves de celda e indicador de mensajes. |
| `ui_btn_ejecutar_preso` | Comisario (Dentro de celda, 1x) | Botón peligro rojo oscuro con revólver/calavera y marco de advertencia. |
| `ui_btn_revelar_intendente` | Intendente (Día) | Botón dorado con banda municipal y sello `x2`. |
| `ui_btn_agua_bendita` | El Cura (Día, 1x) | Botón celeste con frasco/gota brillante y cruz. |
| `ui_btn_rezar` | El Cura (Noche) | Botón violáceo con manos rezando/cruz (variante con halo `x2` en Iglesia). |
| `ui_btn_punalada_primo` | Primo Juan (Noche) | Botón violeta oscuro con facón brillante. |
| `ui_btn_ritual_umbanda` | Líder Umbanda (Altar, mantener 10 s) | Botón verde oscuro con velas rojas y anillo de progreso circular (la selección se abre haciendo clic en una tumba). |
| `ui_btn_hacer_recado` | Pueblo (Noche, mantener 2.5 s) | Botón ámbar/dorado con mano/herramienta y anillo de progreso. |

#### 3.2 Interfaces de Juego In-Game (Comisaría, Umbanda, Baqueano, Cura, Chats y Plaza) — `[NUEVO — AÑADIDO]`
| Key | Tamaño | Estado | Descripción |
| :--- | :---: | :--- | :--- |
| `ui_comisaria_frame_9slice.png` | `64x64` | `[NUEVO — AÑADIDO]` | Marco principal metálico azulado/remachado para la interfaz de celda del Comisario y del preso. |
| `ui_comisaria_barrotes_overlay.png` | `256x144` | `[NUEVO — AÑADIDO]` | Reja/barrotes semitransparentes en los bordes de la pantalla cuando estás encarcelado. |
| `ui_comisaria_placa.png` | `48x48` | `[NUEVO — AÑADIDO]` | Placa dorada policial de San Jaime para el encabezado de la Comisaría. |
| `ui_comisaria_chat_bg.png` | `48x48` (9-slice) | `[NUEVO — AÑADIDO]` | Fondo oscuro frío del chat privado de interrogatorio. |
| `ui_umbanda_modal_bg.png` | `64x64` (9-slice) | `[NUEVO — AÑADIDO]` | Marco de piedra/tierra con velas rojas en esquinas para el menú que se abre al clickear una tumba. |
| `ui_umbanda_barra_progreso.png` | `128x20` | `[NUEVO — AÑADIDO]` | Barra ritual de 0 a 10 s que pasa de rojo a verde brillante. |
| `ui_baqueano_cuaderno_bg.png` | `64x64` (9-slice) | `[NUEVO — AÑADIDO]` | Cuaderno de campo de cuero/papel ajado para el registro de auras detectadas. |
| `ui_cura_rezo_bg.png` | `64x64` (9-slice) | `[NUEVO — AÑADIDO]` | Panel de madera tallada/vitral para la lista de rezos nocturnos del Cura. |
| `ui_chat_bg_dia.png` | `48x48` (9-slice) | `[FALTA]` | Fondo cálido del Chat del Pueblo (Lobby y Plaza). |
| `ui_chat_bg_lobizones.png` | `48x48` (9-slice) | `[FALTA]` | Fondo oscuro carmesí con rasguños del Chat de Manada. |
| `ui_chat_bg_fantasmas.png` | `48x48` (9-slice) | `[FALTA]` | Fondo brumoso violáceo del Chat de Fantasmas. |
| `ui_pizarra_bajas.png` | `48x48` (9-slice) | `[FALTA]` | Cartelera parroquial/boletín de víctimas del amanecer. |
| `ui_barra_espectador_9slice.png` | `48x48` (9-slice) | `[FALTA]` | Marco inferior del Modo Espectador. |
| `ui_contador_tareas_bg.png` | `96x32` (9-slice) | `[NUEVO — AÑADIDO]` | Recuadro compacto de contador de tareas nocturnas del Pueblo (`X / Y`). |

#### 3.3 Menú Principal, Transiciones, Retratos e Iconos HUD — `[FALTA]` *(sin aplicar en código hasta que el agente de specs lo pida)*
- **Menú y paneles base:** `ui_logo_san_jaime.png` (`320x120`), `ui_bg_menu_plaza.png` (`480x270`), `ui_panel_9slice_wood.png`, `ui_panel_9slice_parchment.png`, `ui_btn_primary_9slice.png`, `ui_btn_secondary_9slice.png`, `ui_btn_danger_9slice.png`, `ui_btn_success_9slice.png`, `ui_chat_input_9slice.png`.
- **Transiciones y Victoria:** `ui_transicion_anochecer.png`, `ui_transicion_luna_llena.png`, `ui_transicion_amanecer.png`, `ui_marco_texto_transicion.png`, `ui_banner_victoria_pueblo.png`, `ui_banner_victoria_lobizones.png`, `ui_banner_victoria_primo.png`, `ui_banner_victoria_umbanda.png`.
- **Retratos de los 11 Roles (`32x32`):** `ui_role_lobizon` .. `ui_role_lider_umbanda`.
- **Controles e indicadores HUD:** `ui_joystick_base.png` (`96x96`), `ui_joystick_knob.png` (`48x48`), `ui_ico_luna_normal`, `ui_ico_luna_llena`, `ui_ico_sol_amanecer`, `ui_ico_atardecer`, `ui_ico_chat_*`, `ui_ico_sonido_on/off`, `ui_ico_fullscreen`, `ui_ico_brujula`, `ui_ico_espectador`, `ui_badge_aura_buena/mala/desconocida`, `ui_sello_votado`, `ui_sello_intendente_x2`, `ui_sello_muerto`.
