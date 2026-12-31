# SPEC DE ARTE Y SPRITES — TOWN OF SAN JAIME (BETA 1+)

## 1. Objetivo y Flujo de Trabajo
Producir todos los assets visuales de **Town of San Jaime** (paleta, template de personaje en Aseprite, sprites de roles y VFX, tilesets/spritesheets reutilizables de entorno y edificios con vista externa e interna, efectos de ambiente/iluminación y sprites de UI/menú) dejando una base modular para iterar hacia el arte definitivo.
- **Herramienta principal:** Aseprite (conectado a Antigravity vía MCP o scripts `.lua` + Aseprite CLI) y Tiled (`san_jaime.json`).
- **Carpeta de editables:** `/art-source` (archivos `.aseprite`, paletas `.gpl`, scripts `.lua`, `.tmx` de Tiled).
- **Carpeta de exportación:** `/public/assets` (SOLO archivos finales `.png` y `.json` que lee Phaser 3).
- **Referencias:** Leer siempre `/art-references` (fotos reales de San Jaime y personajes) antes de diseñar.
- **Regla de coordinación Dev / Arte:** PC 1 NO dibuja nuevos sprites procedurales por código. Todo sprite nuevo se registra primero en este documento (`SPEC_ARTE_PC2.md`) siguiendo el orden de prioridad abajo.

---

## 2. Reglas de Estilo y Paleta
1. **Resolución base:** `32x32 px` (estilo top-down 3/4, similar a Stardew Valley / RPG Maker moderno).
2. **Paleta fija (`/art-source/palettes/san_jaime.gpl`):**
   - Definir una paleta de **32 a 48 colores** con tonos cálidos del litoral/interior argentino (tierra colorada/ocres, verdes de campo/cancha de rugby, ladrillo visto, blanco cal, grises de vereda, madera envejecida, hierro forjado).
   - **Importante:** Dibujar SIEMPRE con colores de **día**. La oscuridad nocturna, el atardecer, el amanecer, el baño de Luna Llena y las linternas se aplican por código en Phaser (combinables con sprites de brillo/ambiente de Prioridad 2).
3. **Outlines:** Usar *sel-out* (contornos coloreados oscuros) en lugar de negro puro `#000000`, para que los personajes y objetos se distingan bien bajo el filtro oscuro de la noche.

---

## 3. ESPECIFICACIONES TÉCNICAS EN ASEPRITE

### A. Template Maestro de Personaje (`/art-source/chars/_template_char.aseprite`)
Todos los personajes parten de este archivo para garantizar consistencia:
- **Canvas:** `32x32 px` (Color Mode: RGBA, fondo 100% transparente).
- **Pivote / Posición del cuerpo:** Pies apoyados en `y = 30` (2px de margen inferior), centrado horizontalmente en `x = 16`. Área ocupada aproximada: `16-20 px` de ancho x `26-28 px` de alto.
- **Estructura de Capas (de abajo hacia arriba):**
  1. `shadow` (sombra ovalada semitransparente `#1a1a2e` al 35% de opacidad en los pies).
  2. `body_base` (silueta base, cabeza, manos).
  3. `clothing` (ropa específica del rol o aldeano).
  4. `hair_hat` (pelo, boina, gorra de policía, sombrero, capucha).
  5. `props_overlay` (accesorios: yuyos, cruz, facón, garras).

### B. Animaciones y Frame Tags Obligatorios (Personajes)
Cada archivo `.aseprite` de personaje debe contener exactamente estos **5 Frame Tags** en orden, con estas duraciones por frame:

| Frame Tag | Frames | Duración / frame | Loop | Descripción |
| :--- | :---: | :---: | :---: | :--- |
| `idle` | 2 frames | `350 ms` | Sí | Respiración sutil (bajar 1px torso/cabeza). |
| `walk_down` | 4 frames | `140 ms` | Sí | Caminata mirando hacia la cámara (contacto, paso, contacto, paso). |
| `walk_up` | 4 frames | `140 ms` | Sí | Caminata de espaldas. |
| `walk_side` | 4 frames | `140 ms` | Sí | Caminata mirando a la **DERECHA** (Phaser hace `flipX` para la izquierda). |
| `dead` | 1 frame | `1000 ms` | No | Personaje caído en el suelo horizontalmente. |

*(Total por personaje: 15 frames en una sola fila o grilla empaquetada).*

### C. Comando de Exportación Obligatorio (Aseprite CLI)
PC 2 debe crear un script en `/art-source/scripts/export_all.sh` (o `.lua`) que exporte cada `.aseprite` usando exactamente estos flags para que Phaser 3 los cargue con `this.load.aseprite()`:

```bash
aseprite -b /art-source/chars/char_lobizon.aseprite \
  --sheet /public/assets/sprites/chars/char_lobizon.png \
  --data /public/assets/sprites/chars/char_lobizon.json \
  --format json-array \
  --list-tags \
  --sheet-type packed \
  --trim
```

---

## 4. LISTA MAESTRA DE SPRITES REQUERIDOS (POR ORDEN DE PRIORIDAD)

> **Leyenda de estado:**
> - `[ACTIVO EN CÓDIGO]`: Key ya integrada y escuchada por Phaser 3 / `GameSimulation`; apenas PC 2 exporte el archivo en `/public/assets`, el juego lo carga y reproduce automáticamente sin cambios de código.
> - `[LISTO PARA PRODUCIR]`: Asset necesario en el mapa o escena; se vincula en Tiled o al llegar el export.
> - `[ANOTADO — NO APLICAR EN CÓDIGO AÚN]`: Reservado en spec (Prioridad 3: Menú, HUD, transiciones y chats); **NO aplicar ni cargar en código hasta que el agente de specs lo pida expresamente**.

---

### PRIORIDAD 1: ROLES (VISTAS DE PERSONAJES Y EFECTOS DE HABILIDADES)

#### 1.1 Personajes — Civiles (Día y Camuflaje Nocturno de Lobizones)
Ruta de exportación: `/public/assets/sprites/chars/{key}.png` y `.json` (`32x32 px`, 5 Frame Tags).

| Key | Estado | Descripción visual sugerida |
| :--- | :--- | :--- |
| `char_aldeano_01` | `[ACTIVO EN CÓDIGO]` | Vecino con camisa clara remangada, pantalón de campo y alpargatas. |
| `char_aldeano_02` | `[ACTIVO EN CÓDIGO]` | Vecina con vestido/blusa cálida del litoral y pañuelo o pelo recogido. |
| `char_aldeano_03` | `[ACTIVO EN CÓDIGO]` | Vecino con boina tradicional, chaleco o poncho liviano ocre/terracota. |
| `char_aldeano_04` | `[ACTIVO EN CÓDIGO]` | Vecina/joven con campera liviana verde oliva/jeans, silueta bien diferenciable. |
| `char_fantasma` | `[LISTO PARA PRODUCIR]` | Silueta translúcida/espectral (`idle`, `walk_down`, `walk_up`, `walk_side`) opcional para modo espectador en cámara libre. |

#### 1.2 Personajes — Roles Especiales (Vistas Nocturnas)
Ruta de exportación: `/public/assets/sprites/chars/{key}.png` y `.json` (`32x32 px`, 5 Frame Tags).

| Key | Facción | Estado | Rasgos clave (silueta reconocible de noche) |
| :--- | :--- | :--- | :--- |
| `char_lobizon` | Lobizones | `[ACTIVO EN CÓDIGO]` | Criatura lupina encorvada, pelaje pardo-oscuro/grisáceo, ojos ámbar/rojos y garras visibles. |
| `char_lobizon_alfa` | Lobizones | `[ACTIVO EN CÓDIGO]` | Más corpulento que el Lobizón común, melena erizada oscura, cicatriz o marca clara, ojos intensos. |
| `char_pombero` | Lobizones | `[ACTIVO EN CÓDIGO]` | Sombrero de paja grande (muy reconocible en silueta), poncho/ropa oscura gastada, aspecto enigmático. |
| `char_comisario` | Pueblo | `[ACTIVO EN CÓDIGO]` | Uniforme policial azul/gris con gorra visera, placa dorada en pecho y cinturón. |
| `char_curandera` | Pueblo | `[ACTIVO EN CÓDIGO]` | Pañuelo/chal verde hierba o tierra, bolso de tela y ramillete de yuyos en mano (`props_overlay`). |
| `char_baqueano` | Pueblo | `[ACTIVO EN CÓDIGO]` | Sombrero de ala ancha de cuero/campo, poncho al hombro, linterna o facón al cinto. |
| `char_intendente` | Pueblo | `[ACTIVO EN CÓDIGO]` | Saco/traje formal claro u oscuro con banda municipal celeste y blanca / detalle dorado. |
| `char_cura` | Pueblo | `[ACTIVO EN CÓDIGO]` | Sotana negra/violácea oscura, cuello clerical blanco y cruz visible en pecho o mano. |
| `char_primo_juan` | Independientes | `[ACTIVO EN CÓDIGO]` | Figura solitaria intimidante, campera/capa oscura o ropa gauchesca raída y facón brillante en mano. |
| `char_lider_umbanda` | Independientes | `[ACTIVO EN CÓDIGO]` | Túnica/vestimenta ceremonial blanca con cintas rojas y verdes, collares (guías) y báculo o vela ritual. |

#### 1.3 Efectos de Habilidades y VFX de Roles
Ruta de exportación: `/public/assets/sprites/vfx/{key}.png` y `.json`.

| Key | Tamaño | Estado | Frame Tags y especificación |
| :--- | :---: | :--- | :--- |
| `vfx_huellas` | `32x32` | `[ACTIVO EN CÓDIGO]` | `step` (1f, 1000ms): par de huellas de garra de lobizón con contraste sutil para verse de noche. |
| `vfx_aura_curandera` | `32x32` | `[ACTIVO EN CÓDIGO]` | `protect` (4f, 150ms, loop): aro y hojitas/partículas de luz verde/dorada suave alrededor del protegido. |
| `vfx_agua_bendita` | `32x32` | `[ACTIVO EN CÓDIGO]` | `splash` (5f, 90ms, sin loop): salpicadura de agua celeste brillante con destellos. |
| `vfx_ritual_umbanda` | `48x48` | `[ACTIVO EN CÓDIGO]` | `ritual_idle` (2f, 400ms: cabeza de cerdo + velas rojas apagadas), `ritual_progress` (4f, 180ms: velas parpadeando), `ritual_complete` (4f, 160ms, loop: velas encendidas + aura verde pulsante). |
| `vfx_zarpazo` | `32x32` | `[ACTIVO EN CÓDIGO]` | `slash` (4f, 70ms, sin loop): corte de 3 garras rojo/blanco al golpear un Lobizón. |
| `vfx_furia_luna_llena` | `48x48` | `[ACTIVO EN CÓDIGO]` | `burst` (5f, 90ms, sin loop): estallido plateado/carmesí para el golpe mortal de Luna Llena del Lobizón Alfa. |
| `vfx_transformacion_lobizon` | `32x32` | `[ACTIVO EN CÓDIGO]` | `morph` (4f, 80ms, sin loop): nube de sombra y destello rojizo al transformarse 8 segundos. |
| `vfx_punalada_primo` | `32x32` | `[ACTIVO EN CÓDIGO]` | `stab` (4f, 70ms, sin loop): arco metálico rápido del facón de Primo Juan. |
| `vfx_rezo_cura` | `32x32` | `[ACTIVO EN CÓDIGO]` | `pray` (4f, 150ms, sin loop): destello dorado/celeste de plegaria al desconvertir a un jugador. |
| `vfx_cadena_umbanda` | `32x32` | `[ACTIVO EN CÓDIGO]` | `break` (5f, 100ms, sin loop): humo verde/carmesí al morir convertidos en cadena cuando cae el Líder Umbanda. |
| `vfx_sello_intendente` | `32x32` | `[ACTIVO EN CÓDIGO]` | `reveal` (4f, 120ms, sin loop): destello/emblema dorado sobre el Intendente al revelar su cargo x2 en la Plaza. |
| `vfx_silbido_pombero` | `32x32` | `[LISTO PARA PRODUCIR]` | `wave` (4f, 140ms, loop): ondas tenues o destello sombrío asociado al silbido del Pombero. |
| `vfx_escaneo_baqueano` | `32x32` | `[LISTO PARA PRODUCIR]` | `track` (4f, 180ms, loop): marcas sutiles de enfoque/huella visual mientras el Baqueano acumula 5s. |
| `vfx_herida_lobizon` | `32x32` | `[LISTO PARA PRODUCIR]` | `wound` (2f, 400ms, loop): marca de rasguño visible a los Lobizones sobre víctimas heridas que requieren más golpes. |
| `vfx_recado_punto` | `32x32` | `[ACTIVO EN CÓDIGO]` | `beacon` (4f, 220ms, loop): marcador cálido/dorado sobre cada `task_point` activo del Pueblo. |
| `vfx_rango_objetivo` | `32x32` | `[LISTO PARA PRODUCIR]` | `hostile` (2f, 300ms: anillo rojo bajo pies del objetivo en rango de ataque), `ally` (2f, 300ms: anillo verde para Curandera). |
| `vfx_celda_candado` | `32x32` | `[LISTO PARA PRODUCIR]` | `locked` (2f, 500ms, loop): candado/indicador visual en la celda de la Comisaría cuando hay un preso adentro. |
| `vfx_polvo_pasos` | `16x16` | `[LISTO PARA PRODUCIR]` | `puff` (3f, 80ms, sin loop): nubecita sutil de tierra colorada al correr por calles de tierra. |

---

### PRIORIDAD 2: EDIFICIOS, ENTORNO, ILUMINACIÓN Y AMBIENTE (DÍA, NOCHE Y LUNA LLENA)

> **Regla de modularidad:** Todo lo que se repita en el mapa (suelos, césped, caminos, veredas, paredes, techos, árboles, faroles, muebles) DEBE diseñarse como **tilesets / spritesheets reutilizables en grilla de `32x32 px`** para ensamblar en Tiled sin duplicar texturas.

#### 2.1 Spritesheets / Tilesets Reutilizables del Entorno
Ruta base: `/public/assets/maps/tileset_san_jaime.png` (principal) o sheets modulares adicionales en `/public/assets/maps/sheets/{key}.png`.

1. **Terrenos y Suelos (`suelo` — `sheet_terrenos.png`, tiles `32x32`):**
   - **Césped / Pasto (variantes reutilizables):** pasto liso base, pasto con matas cortas, pasto con yuyos/trébol, pasto con florcitas silvestres, pasto seco/pisado (bordes de transición a tierra).
   - **Calles y Caminos:** tierra colorada/ripio del litoral (centro + 4 bordes + 4 esquinas + intersecciones), calle empedrada/asfalto gastado, vereda de baldosas con cordón.
   - **Zonas Especiales:** baldosas de la Plaza Central (patrón damero cálido), gravilla gris/oscura del Cementerio, césped rayado de Cancha de Rugby + líneas blancas (recta H, recta V, esquina, círculo central, área de in-goal).
   - **Pisos Interiores reutilizables:** tablones de madera (casas/bar/escuela), mosaico claro/ajedrezado (iglesia/municipio), baldosa gris-azulada (comisaría/salita), piso de cemento alisado (galpón/estación), piso rústico de almacén.
2. **Vegetación y Props Exteriores (`objetos_bajos`, `colisiones`, `objetos_altos` — `sheet_entorno_props.png`, grilla `32x32`):**
   - **Árboles reutilizables (tronco sólido en `colisiones` + copa en `objetos_altos`):** lapacho rosado/amarillo, árbol frondoso de plaza (`64x64` = 2x2 tiles), ciprés de cementerio, arbustos, canteros con flores y cercos vivos.
   - **Iluminación y Mobiliario Urbano:** farol colonial de plaza/calle (base en `colisiones` + cabeza en `objetos_altos`, versión apagada de día y encendida de noche), farolito de pared junto a puertas, banco de plaza, fuente/monumento central de plaza (`64x64`), tacho de basura, cartel de calle, mástil con bandera argentina.
   - **Cementerio y Cancha de Rugby:** reja perimetral de hierro forjado (H, V, esquinas y portón abierto), lápidas/tumbas (3 variantes: cruz, monolito, panteón chico), pedestal del altar Umbanda, arcos en H de rugby (`32x64`), banco de suplentes.
   - **Entradas evidentes (CRÍTICO para jugabilidad):** felpudo/umbral luminoso de puerta (`32x32` en 4 orientaciones N/S/E/O), marco de puerta abierto con escalón de entrada, cartelito/flecha de entrada y placa policial en la entrada de Comisaría.
3. **Paredes y Techos Modulares (`colisiones` y `techos` — `sheet_arquitectura.png`, grilla `32x32`):**
   - **Paredes (`collides: true`) con ventanas (versión día apagada y versión noche con luz interior cálida opcional), puertas y esquinas:** ladrillo visto, revoque blanco cal con zócalo, fachada azul institucional (Comisaría), madera rústica (Galpón/Estación), piedra/hierro (Cementerio).
   - **Techos modulares para capa `techos` (se transparentan a `alpha: 0.15` al entrar, siempre recortados sobre la abertura de puerta):** chapa acanalada gris/zinc, teja colonial terracota, techo a dos aguas de iglesia (con cruz/campanario), techo pizarra institucional, toldo rayado (Bar/Almacén).
4. **Mobiliario Interior Reutilizable (`objetos_bajos` / `colisiones` — `sheet_interiores.png`, grilla `32x32`):**
   - Mesas (redondas y rectangulares), sillas, mostrador/barra de bar, barriles, estanterías con frascos/mercadería, escritorios con papeles, bancos de iglesia, altar de iglesia con cirios, barrotes de celda + camastro de comisaría, camilla y botiquín médico, pizarra y pupitres escolares, camas y mesitas de luz, cajas/fardos de campo.

#### 2.2 Efectos de Ambiente, Luces y Escenario de Día / Noche / Luna Llena
Ruta de exportación: `/public/assets/sprites/vfx/{key}.png` y `.json`.

| Key | Tamaño | Estado | Frame Tags y propósito en escena |
| :--- | :---: | :--- | :--- |
| `vfx_luz_farol` | `64x64` | `[ACTIVO EN CÓDIGO]` | `glow` (3f, 220ms, loop): halo cálido amarillento con leve titileo alrededor de cada farol encendido de noche y en entradas de edificios. |
| `vfx_bichos_luz` | `32x32` | `[ACTIVO EN CÓDIGO]` | `swarm` (4f, 160ms, loop): píxeles/bichitos y polillas diminutas orbitando los faroles encendidos durante la noche. |
| `vfx_luciernagas` | `32x32` | `[ACTIVO EN CÓDIGO]` | `float` (4f, 260ms, loop): luciérnagas cálidas parpadeando suavemente en zonas de pasto, plaza y cancha de rugby de noche. |
| `vfx_niebla_cementerio` | `64x32` | `[ACTIVO EN CÓDIGO]` | `drift` (4f, 340ms, loop): bruma rasante semitransparente flotando dentro del Cementerio de noche. |
| `vfx_fuente_agua` | `64x64` | `[ACTIVO EN CÓDIGO]` | `flow` (4f, 180ms, loop): agua animada con reflejos cayendo en la fuente central de la Plaza (visible de día en `DAY_MEETING` y con reflejo lunar de noche). |
| `vfx_hojas_dia` | `32x32` | `[ACTIVO EN CÓDIGO]` | `drift` (4f, 240ms, loop): pétalos de lapacho / hojitas cayendo con el viento durante el escenario de **Día** (`DAWN` / `DAY_MEETING`). |
| `vfx_luna_llena_polvo` | `32x32` | `[ACTIVO EN CÓDIGO]` | `shimmer` (4f, 260ms, loop): motas plateadas/azuladas tenues flotando en el aire exclusivamente en noches de **Luna Llena** (Noche 3, 6, 9...). |
| `vfx_mascara_luz` | `256x256` | `[LISTO PARA PRODUCIR]` | PNG simple opcional (sin animación): máscara radial pixelada/dithered para reemplazar el gradiente suave del círculo de linterna/visión en `RenderTexture`. |
| `vfx_nubes_sombra_dia` | `128x64` | `[LISTO PARA PRODUCIR]` | PNG semitransparente opcional: sombra suave de nubes cruzando lentamente la Plaza durante el escenario de **Día**. |
| `vfx_ventanas_luz` | `32x32` | `[LISTO PARA PRODUCIR]` | `warm` (2f, 600ms, loop): reflejo cálido proyectado al suelo desde ventanas de casas/bar de noche. |

#### 2.3 Catálogo de Edificios (Vista Externa + Techo + Vista Interna)
Todos los edificios jugables requieren **3 vistas coordinadas en Tiled**:
- **Vista Externa:** fachada (`colisiones` con puertas abiertas bien visibles) + techo removible en `techos` (recortado sobre la entrada para que la puerta siempre se vea).
- **Vista Interna:** suelo interior (`suelo`) + mobiliario y decoración característica (`objetos_bajos` y colisiones internas).

##### A. Edificios y Zonas Base (Beta 1 — `[ACTIVO EN CÓDIGO]`)
| `zone_id` | Tipo | Vista Externa | Vista Interna |
| :--- | :--- | :--- | :--- |
| `plaza` | Exterior | Damero central, fuente animada (`vfx_fuente_agua`), canteros, faroles y bancos. | Espacio abierto (15 puntos `plaza_gather` en círculo para `DAY_MEETING`). |
| `iglesia` | Edificio | Fachada blanco cal, techo a dos aguas con cruz, puerta sur amplia con faroles y escalinata. | Piso damero claro, filas de bancos de madera, altar al norte con cirios (`task_point`). |
| `municipio` | Edificio | Fachada institucional colonial, techo pizarra, bandera/cartel, puerta sur. | Piso madera/mosaico, escritorios de actas, archiveros y mesa de intendencia (`task_point`). |
| `comisaria` | Edificio (exclusivo Comisario) | Fachada azul/gris con franja dorada, techo azul oscuro, placa/cartel policial en puerta sur. | Mostrador de guardia, escritorio y **celda con barrotes** + camastro en el fondo. |
| `bar` | Edificio | Fachada de ladrillo visto, techo terracota, toldo/cartel de bar/pulpería, puerta este. | Piso de madera, barra larga con botellas, mesas con sillas y barriles (`task_point`). |
| `cementerio` | Exterior cercado | Muro/reja de hierro forjado, portón abierto al oeste con faroles, cipreses y niebla. | Gravilla, tumbas variadas y **altar central (`ritual_altar`)** para el Líder Umbanda. |
| `cancha_rugby` | Exterior | Césped verde con líneas blancas reglamentarias y arcos en H. | Campo abierto con zona de pelotas/suplentes (`task_point`). |
| `casa_1` | Edificio | Casa de ladrillo visto con techo terracota, postigos de madera, puerta norte. | Living/comedor con mesa, sillas, cama y ventana (`task_point`). |
| `casa_2` | Edificio | Casa blanca revocada con techo terracota y macetas en la entrada norte. | Cocina/comedor rústico, farol de mesa y mobiliario hogareño (`task_point`). |
| `casa_3` | Edificio | Casa de ladrillo con techo de chapa/pizarra y pila de leña afuera, puerta norte. | Interior hogareño sencillo con hogar/leña y mesa (`task_point`). |

##### B. Nuevos Tipos de Edificios Propuestos (Expansión del Pueblo — `[LISTO PARA PRODUCIR]`)
| `zone_id` futuro | Nombre | Vista Externa | Vista Interna |
| :--- | :--- | :--- | :--- |
| `almacen` | Almacén de Ramos Generales | Fachada ladrillo/ocre, toldo rayado, cartel "ALMACÉN", cajones en la vereda y entrada ancha. | Mostrador de madera, balanza antigua, estanterías con yerba/conservas, bolsas de harina. |
| `salita_medica` | Salita / Dispensario | Fachada blanca limpia con cruz sanitaria junto a la puerta y techo de chapa clara. | Sala de espera con bancos, escritorio de enfermería, camilla, vitrina/botiquín de remedios. |
| `escuela` | Escuela Primaria Rural | Fachada blanca con galería frontal, mástil con bandera en patio y techo a dos aguas. | Aula con pizarrón verde, escritorio docente, 4-6 pupitres de madera y biblioteca chica. |
| `estacion_tren` | Vieja Estación de Tren | Edificio ferroviario de ladrillo visto con techo a dos aguas, alero de andén, reloj y cartel "SAN JAIME". | Boletería con ventanilla, bancos largos de madera de espera, valijas/bultos viejos. |
| `club_social` | Club Social / Sede Rugby | Fachada cálida con cartel de club junto a la cancha de rugby y galería con mesas afuera. | Mesas de truco/cartas, vitrina de trofeos de rugby, cantina chica y banderines. |
| `galpon_campo` | Galpón / Taller Rural | Estructura de chapa y madera, portón corredizo ancho siempre bien visible, herramientas afuera. | Piso de cemento, fardos de pasto, banco de herramientas, estantes y bidones/faroles. |

---

### PRIORIDAD 3: SPRITES PARA MENÚ, TRANSICIONES, CHATS, HUD Y BOTONES

> **ESTADO: `[ANOTADO — NO APLICAR EN CÓDIGO AÚN]`**
> Esta sección queda documentada como inventario completo para PC 2 y referencia futura. **NO implementar ni cargar estos sprites en código hasta que el agente de specs lo pida expresamente.**

Ruta futura de exportación: `/public/assets/ui/{key}.png` (y `.json` cuando sean spritesheets de estados).

#### 3.1 Pantalla Principal y Menús (`[ANOTADO — NO APLICAR EN CÓDIGO AÚN]`)
- `ui_logo_san_jaime.png` (`320x120 px`): Logotipo pixel-art del título *Town of San Jaime* con estética litoral nocturna (tierra/madera/luna).
- `ui_bg_menu_plaza.png` (`480x270 px`, escalable con `pixelArt`): Ilustración pixel-art de fondo de la Plaza de San Jaime al anochecer con faroles encendidos y silueta lejana.
- `ui_panel_9slice_wood.png` (`48x48 px`, 9-slice): Panel base de madera/adobe oscuro con borde cálido para tarjetas de lobby y modales.
- `ui_panel_9slice_parchment.png` (`48x48 px`, 9-slice): Panel pergamino/cal para actas de votación en la Plaza y cartas de rol.
- `ui_panel_9slice_jail.png` (`48x48 px`, 9-slice): Marco metálico/azulado con detalle de barrotes para la pantalla de celda del Comisario.

#### 3.2 Escenas de Transición (Anochecer, Luna Llena, Amanecer y Victoria — `[ANOTADO — NO APLICAR EN CÓDIGO AÚN]`)
- `ui_transicion_anochecer.png` (`480x270 px`): Viñeta/ilustración del sol cayendo detrás de San Jaime para el texto *"Anochece en San Jaime..."*.
- `ui_transicion_luna_llena.png` (`480x270 px`): Variante especial para Noches 3, 6, 9... con una luna llena plateada gigante sobre la silueta de la Iglesia y árboles.
- `ui_transicion_amanecer.png` (`480x270 px`): Ilustración cálida del sol saliendo sobre la Plaza Central para *"Amanece en San Jaime..."*.
- `ui_marco_texto_transicion.png` (`320x96 px`, 9-slice): Placa/ornamento sutil que enmarca el texto de transición y la tarjeta secreta del rol en `DUSK`.
- `ui_banner_victoria_pueblo.png`, `ui_banner_victoria_lobizones.png`, `ui_banner_victoria_primo.png`, `ui_banner_victoria_umbanda.png` (`320x96 px`): Cabeceras ilustradas para la pantalla de `GAME_OVER` según la facción ganadora.

#### 3.3 Recuadros y Fondos de Chat (`[ANOTADO — NO APLICAR EN CÓDIGO AÚN]`)
- `ui_chat_bg_dia.png` (`48x48 px`, 9-slice): Fondo y borde cálido madera/pergamino oscuro para el **Chat del Pueblo** (Lobby y `DAY_MEETING`).
- `ui_chat_bg_lobizones.png` (`48x48 px`, 9-slice): Recuadro oscuro con acento carmesí y detalle de garras para el **Chat Privado de Lobizones**.
- `ui_chat_bg_celda.png` (`48x48 px`, 9-slice): Recuadro gris-azulado con barrotes/remaches para el **Chat de Celda (Comisario y Preso)**.
- `ui_chat_bg_fantasmas.png` (`48x48 px`, 9-slice): Recuadro violáceo brumoso semitransparente para el **Chat de Fantasmas (Espectadores)**.
- `ui_chat_input_9slice.png` (`32x32 px`, 9-slice): Caja de entrada de texto para todos los chats.
- `ui_pizarra_bajas.png` (`48x48 px`, 9-slice): Recuadro tipo aviso parroquial/boletín de plaza para el reporte de víctimas al amanecer.
- `ui_barra_espectador_9slice.png` (`48x48 px`, 9-slice): Marco dedicado para la barra inferior del Modo Espectador.

#### 3.4 Botones (Spritesheet 4 Estados: `normal`, `hover`, `pressed`, `disabled` — `[ANOTADO — NO APLICAR EN CÓDIGO AÚN]`)
- `ui_btn_primary_9slice.png` (`48x48 px` por estado): Botón principal terracota (Crear sala, Iniciar partida, Votar).
- `ui_btn_secondary_9slice.png` (`48x48 px` por estado): Botón secundario madera oscura (Unirse, Cerrar, Opciones).
- `ui_btn_danger_9slice.png` (`48x48 px` por estado): Botón peligro carmesí (Zarpazo, Ejecutar preso, Salir).
- `ui_btn_success_9slice.png` (`48x48 px` por estado): Botón verde hierba (Yuyos, Ritual Umbanda, Confirmar).
- `ui_btn_action_circle.png` (`64x64 px` por estado): Botón circular grande para habilidades táctiles en celular (con anillo de cooldown).

#### 3.5 Iconos de Roles, Habilidades, Votación y HUD (`[ANOTADO — NO APLICAR EN CÓDIGO AÚN]`)
- **Retratos / Emblemas de los 11 Roles (`32x32 px`):** `ui_role_lobizon`, `ui_role_lobizon_alfa`, `ui_role_pombero`, `ui_role_pueblerino`, `ui_role_comisario`, `ui_role_curandera`, `ui_role_baqueano`, `ui_role_intendente`, `ui_role_cura`, `ui_role_primo_juan`, `ui_role_lider_umbanda`.
- **Iconos de Botones de Habilidad (`24x24 px`):** `ui_ico_zarpazo`, `ui_ico_luna_llena`, `ui_ico_silbido`, `ui_ico_yuyos`, `ui_ico_rastreo`, `ui_ico_carcel`, `ui_ico_ejecutar`, `ui_ico_voto_x2`, `ui_ico_agua_bendita`, `ui_ico_rezo`, `ui_ico_facon`, `ui_ico_ritual`, `ui_ico_recado`.
- **Sellos y Controles HUD (`24x24 px` salvo joystick):**
  - `ui_joystick_base.png` (`96x96 px`) y `ui_joystick_knob.png` (`48x48 px`) para el joystick táctil móvil.
  - `ui_ico_luna_normal.png`, `ui_ico_luna_llena.png`, `ui_ico_sol_amanecer.png`, `ui_ico_atardecer.png`.
  - `ui_ico_chat_pueblo.png`, `ui_ico_chat_manada.png`, `ui_ico_chat_celda.png`, `ui_ico_chat_fantasma.png`.
  - `ui_ico_sonido_on.png`, `ui_ico_sonido_off.png`, `ui_ico_fullscreen.png`, `ui_ico_brujula.png`, `ui_ico_espectador.png`.
  - `ui_badge_aura_buena.png`, `ui_badge_aura_mala.png`, `ui_badge_aura_desconocida.png`.
  - `ui_sello_votado.png`, `ui_sello_intendente_x2.png`, `ui_sello_muerto.png`.
