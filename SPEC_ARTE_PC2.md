# SPEC DE ARTE Y SPRITES — TOWN OF SAN JAIME (BETA 1)

## 1. Objetivo y Flujo de Trabajo
Producir los assets de prueba funcionales para la **Beta 1** (paleta, template de personaje en Aseprite, sprites de personajes, VFX y mapa de San Jaime en Tiled) dejando una base modular para iterar hacia el arte definitivo.
- **Herramienta principal:** Aseprite (conectado a Antigravity vía MCP o scripts `.lua` + Aseprite CLI).
- **Carpeta de editables:** `/art-source` (archivos `.aseprite`, paletas `.gpl`, scripts `.lua`, `.tmx` de Tiled).
- **Carpeta de exportación:** `/public/assets` (SOLO archivos finales `.png` y `.json` que lee Phaser 3).
- **Referencias:** Leer siempre `/art-references` (fotos reales de San Jaime y personajes) antes de diseñar.

## 2. Reglas de Estilo y Paleta
1. **Resolución base:** `32x32 px` (estilo top-down 3/4, similar a Stardew Valley / RPG Maker moderno).
2. **Paleta fija (`/art-source/palettes/san_jaime.gpl`):**
   - Definir una paleta de **32 a 48 colores** con tonos cálidos del litoral/interior argentino (tierra colorada/ocres, verdes de campo/cancha de rugby, ladrillo visto, blanco cal, grises de vereda).
   - **Importante:** Dibujar SIEMPRE con colores de **día**. La oscuridad nocturna y las linternas se aplican por código en Phaser.
3. **Outlines:** Usar *sel-out* (contornos coloreados oscuros) en lugar de negro puro `#000000`, para que los personajes se distingan bien bajo el filtro oscuro de la noche.

---

## 3. ESPECIFICACIONES ESTRICTAS PARA SPRITES EN ASEPRITE

### A. Template Maestro de Personaje (`/art-source/chars/_template_char.aseprite`)
Todos los personajes deben partir de este mismo archivo para garantizar consistencia y acelerar iteraciones futuras:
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

### C. Sprites de VFX y Props (`/art-source/vfx/*.aseprite`)
1. **`vfx_huellas.aseprite`** (`32x32 px`):
   - Tag `step` (1 frame, `1000 ms`): Par de huellas de garra/lobizón oscuras con leve contraste para verse de noche.
2. **`vfx_aura_curandera.aseprite`** (`32x32 px`):
   - Tag `protect` (4 frames, `150 ms`, loop): Aro/partículas de luz verde/dorada suave alrededor del personaje protegido.
3. **`vfx_agua_bendita.aseprite`** (`32x32 px`):
   - Tag `splash` (5 frames, `90 ms`, sin loop): Salpicadura de agua celeste brillante.
4. **`vfx_ritual_umbanda.aseprite`** (`48x48 px` — más grande para destacar en el altar del cementerio):
   - Tag `ritual_idle` (2 frames, `400 ms`): Cabeza de cerdo en el centro rodeada de velas rojas **apagadas**.
   - Tag `ritual_progress` (4 frames, `180 ms`): Velas parpadeando mientras el Líder mantiene presionado el botón.
   - Tag `ritual_complete` (4 frames, `160 ms`, loop): Velas rojas **encendidas** + **aura verde** pulsante rodeando la cabeza de cerdo.

### D. Comando de Exportación Obligatorio (Aseprite CLI)
PC 2 debe crear un script en `/art-source/scripts/export_all.sh` (o `.lua`) que exporte cada `.aseprite` usando exactamente estos flags para que Phaser 3 los cargue con `this.load.aseprite()`:

```bash
aseprite -b /art-source/chars/char_lobizon.aseprite \
  --sheet /public/assets/sprites/chars/char_lobizon.png \
  --data /public/assets/sprites/chars/char_lobizon.json \
  --format json-array \
  --list-tags \
  --sheet-type packed \
  --trim
