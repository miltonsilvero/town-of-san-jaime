# TOWN OF SAN JAIME — CONTRATO COMPARTIDO (BETA 1)

## 1. Propiedad de Carpetas (Git)
- **PC 1 (Dev)** modifica únicamente: `/src`, `/server`, `/supabase`, `index.html`, `package.json`, `vite.config.ts`, `manifest.json`.
- **PC 2 (Arte)** modifica únicamente: `/art-source`, `/art-references`, `/public/assets`.
- **Regla de oro:** PC 1 programa todo con placeholders geométricos respetando las keys, rutas y capas de este contrato. Cuando PC 2 hace merge de `/public/assets`, el juego carga el arte real automáticamente sin modificar código.

## 2. Convenciones de Assets
- **Tile size base:** `32x32 px`.
- **Formato de sprites:** Exportados desde Aseprite CLI como `.png` + `.json` (`json-array` con `frameTags`) para carga nativa en Phaser 3 (`this.load.aseprite`).
- **Rutas exactas en `/public/assets`:**
  - Personajes: `/public/assets/sprites/chars/{key}.png` y `.json`
  - Efectos / Props: `/public/assets/sprites/vfx/{key}.png` y `.json`
  - Mapa Tiled: `/public/assets/maps/san_jaime.json`
  - Tilesets: `/public/assets/maps/tileset_san_jaime.png`
  - UI / Iconos: `/public/assets/ui/{key}.png`

## 3. Keys Oficiales de Sprites (Beta 1)
- **Civiles (Día y camuflaje):** `char_aldeano_01`, `char_aldeano_02`, `char_aldeano_03`, `char_aldeano_04`
- **Roles (Noche):**
  - `char_lobizon`, `char_lobizon_alfa`, `char_pombero`
  - `char_comisario`, `char_curandera`, `char_baqueano`, `char_intendente`, `char_cura`
  - `char_primo_juan`, `char_lider_umbanda`
- **VFX y Props:**
  - `vfx_huellas`, `vfx_aura_curandera`, `vfx_agua_bendita`, `vfx_ritual_umbanda`

## 4. Capas Obligatorias del Mapa Tiled (`san_jaime.json`)
1. `suelo` (Tile Layer): Calles, pasto, pisos interiores, cancha de rugby.
2. `objetos_bajos` (Tile Layer): Muebles, tumbas, bancos de plaza, detalles caminables o con colisión.
3. `colisiones` (Tile Layer): Paredes y obstáculos sólidos (propiedad booleana `collides: true`).
4. `objetos_altos` (Tile Layer): Copas de árboles, faroles (se renderiza encima del jugador).
5. `techos` (Tile Layer): Techos de edificios con interiores jugables (Phaser reduce su alpha a `0.15` cuando el jugador entra a la zona).
6. `zonas` (Object Layer): Polígonos/Rectángulos con propiedad `zone_id`:
   - `plaza`, `iglesia`, `municipio`, `comisaria`, `bar`, `cementerio`, `cancha_rugby`, `casa_1`, `casa_2`, `casa_3`
7. `spawns` (Object Layer): Puntos con propiedad `type`:
   - `night_spawn` (mínimo 15 puntos bien separados por todo el mapa).
   - `plaza_gather` (15 puntos en círculo en el centro de la plaza para la votación).
   - `ritual_altar` (1 punto dentro del `cementerio` para el Líder Umbanda).
   - `task_point` (mínimo 8 puntos con propiedad `task_id` en distintos edificios para recados nocturnos).
