-- build_tileset_san_jaime.lua
-- Genera el tileset oficial de San Jaime:
--   /art-source/maps/tileset_san_jaime.aseprite (256x128 = 8 cols x 4 filas de 32x32)
--   exportable directamente a /public/assets/maps/tileset_san_jaime.png
-- Respeta 100% los 32 GIDs exactos de FALLBACK_TILES en src/shared/mapData.ts
-- Paleta san_jaime.gpl (colores de dia del litoral argentino, sel-out sin #000000).

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local vfx = require("lib_vfx")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "maps", "tileset_san_jaime.aseprite")

local COLS, ROWS, TS = 8, 4, 32
local spr = Sprite(COLS * TS, ROWS * TS, ColorMode.RGB)
spr:loadPalette(palettePath)
local lyr = spr.layers[1]
lyr.name = "tileset"
local img = Image(spr.spec)

-- Devuelve esquina (ox, oy) del tile GID (1..32)
local function tileOrigin(gid)
  local idx = gid - 1
  return (idx % COLS) * TS, math.floor(idx / COLS) * TS
end

-- Helpers locales relativos al tile (ox, oy)
local function fillTile(ox, oy, c)
  lib.rect(img, ox, oy, TS, TS, c)
end

local function tpx(ox, oy, x, y, c)
  if x < 0 or x >= TS or y < 0 or y >= TS then return end
  vfx.blendPx(img, ox + x, oy + y, c)
end

local function trect(ox, oy, x, y, w, h, c)
  for py = y, y + h - 1 do
    for px = x, x + w - 1 do
      tpx(ox, oy, px, py, c)
    end
  end
end

local function tdisc(ox, oy, cx, cy, r, c)
  local minX = math.max(0, math.floor(cx - r - 1))
  local maxX = math.min(TS - 1, math.ceil(cx + r + 1))
  local minY = math.max(0, math.floor(cy - r - 1))
  local maxY = math.min(TS - 1, math.ceil(cy + r + 1))
  local r2 = r * r
  for py = minY, maxY do
    for px = minX, maxX do
      local dx, dy = px - cx, py - cy
      if dx * dx + dy * dy <= r2 then
        tpx(ox, oy, px, py, c)
      end
    end
  end
end

-- Ruido deterministico limpio sin banding (hash trigonometrico clasico)
local function hash(x, y, seed)
  local v = math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return v - math.floor(v)
end

-- Helper: brizna de pasto 3x2
local function grassTuft(ox, oy, x, y, cDark, cHi)
  tpx(ox, oy, x,     y + 1, cDark)
  tpx(ox, oy, x + 1, y + 1, cDark)
  tpx(ox, oy, x + 2, y + 1, cDark)
  tpx(ox, oy, x,     y,     cHi)
  tpx(ox, oy, x + 2, y,     cHi)
end

-- ============================================================================
-- GID 1: GRASS (cesped liso calido del litoral con briznas sutiles sin costuras)
-- ============================================================================
do
  local ox, oy = tileOrigin(1)
  fillTile(ox, oy, P.grass_mid)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, 11)
      if h < 0.08 then
        tpx(ox, oy, x, y, P.grass_dark)
      elseif h > 0.94 then
        tpx(ox, oy, x, y, P.grass_hi)
      end
    end
  end
  grassTuft(ox, oy, 5,  7,  P.grass_dark, P.grass_hi)
  grassTuft(ox, oy, 20, 14, P.grass_dark, P.grass_hi)
  grassTuft(ox, oy, 11, 24, P.grass_dark, P.grass_hi)
  grassTuft(ox, oy, 25, 26, P.grass_dark, P.grass_hi)
end

-- ============================================================================
-- GID 2: GRASS_ALT (variante con matas, treboles y florcitas diminutas)
-- ============================================================================
do
  local ox, oy = tileOrigin(2)
  fillTile(ox, oy, P.grass_mid)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, 22)
      if h < 0.14 then
        tpx(ox, oy, x, y, P.grass_dark)
      elseif h > 0.87 then
        tpx(ox, oy, x, y, P.grass_hi)
      end
    end
  end
  grassTuft(ox, oy, 4,  5,  P.foliage, P.grass_hi)
  grassTuft(ox, oy, 17, 9,  P.grass_dark, P.grass_hi)
  grassTuft(ox, oy, 8,  19, P.foliage, P.grass_hi)
  grassTuft(ox, oy, 22, 23, P.grass_dark, P.grass_hi)
  -- Pequeños treboles / florecitas silvestres discretas
  tpx(ox, oy, 13, 6,  P.gold)
  tpx(ox, oy, 26, 15, P.cal)
  tpx(ox, oy, 6,  27, P.gold)
end

-- ============================================================================
-- GID 3: DIRT_ROAD (tierra colorada / ripio del litoral)
-- ============================================================================
do
  local ox, oy = tileOrigin(3)
  fillTile(ox, oy, P.tierra)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, 33)
      if h < 0.11 then
        tpx(ox, oy, x, y, P.wood)
      elseif h > 0.90 then
        tpx(ox, oy, x, y, P.ochre)
      end
    end
  end
  -- Piedritas de ripio y surcos suaves
  trect(ox, oy, 4,  8,  3, 2, P.wood)
  tpx(ox, oy,   4,  8,  P.ochre)
  trect(ox, oy, 18, 19, 4, 2, P.wood)
  tpx(ox, oy,   19, 19, P.plaza)
  trect(ox, oy, 9,  26, 3, 2, P.wood)
  tpx(ox, oy,   24, 6,  P.plaza)
  tpx(ox, oy,   25, 7,  P.wood)
end

-- ============================================================================
-- GID 4: SIDEWALK (vereda de baldosas gastadas gris-beige con bisel)
-- ============================================================================
do
  local ox, oy = tileOrigin(4)
  fillTile(ox, oy, P.sidewalk)
  -- 2x2 baldosas de 16x16 con junta oscura y borde iluminado top-left
  for by = 0, 1 do
    for bx = 0, 1 do
      local x0, y0 = bx * 16, by * 16
      trect(ox, oy, x0 + 1, y0 + 1, 14, 1, P.plaza)
      trect(ox, oy, x0 + 1, y0 + 1, 1, 14, P.plaza)
      trect(ox, oy, x0, y0 + 15, 16, 1, P.stone_mid)
      trect(ox, oy, x0 + 15, y0, 1, 16, P.stone_mid)
    end
  end
  -- Desgaste sutil
  tpx(ox, oy, 6,  7,  P.stone_mid)
  tpx(ox, oy, 22, 11, P.plaza)
  tpx(ox, oy, 10, 24, P.stone_mid)
  tpx(ox, oy, 25, 25, P.stone_dark)
end

-- ============================================================================
-- GID 5: PLAZA_TILE (baldosas damero calido de la Plaza Central)
-- ============================================================================
do
  local ox, oy = tileOrigin(5)
  for by = 0, 1 do
    for bx = 0, 1 do
      local x0, y0 = bx * 16, by * 16
      local light = ((bx + by) % 2 == 0)
      local baseC = light and P.plaza or P.sidewalk
      local hiC   = light and P.cal   or P.plaza
      local shC   = light and P.sidewalk or P.stone_mid
      trect(ox, oy, x0, y0, 16, 16, baseC)
      trect(ox, oy, x0 + 1, y0 + 1, 14, 1, hiC)
      trect(ox, oy, x0 + 1, y0 + 1, 1, 14, hiC)
      trect(ox, oy, x0, y0 + 15, 16, 1, shC)
      trect(ox, oy, x0 + 15, y0, 1, 16, shC)
      -- Rombillo decorativo sutil en el centro de cada baldosa
      tpx(ox, oy, x0 + 8, y0 + 7, shC)
      tpx(ox, oy, x0 + 7, y0 + 8, shC)
      tpx(ox, oy, x0 + 8, y0 + 8, hiC)
    end
  end
end

-- ============================================================================
-- GID 6: WOOD_FLOOR (tablones de madera calida envejecida con clavos)
-- ============================================================================
do
  local ox, oy = tileOrigin(6)
  fillTile(ox, oy, P.wood)
  for row = 0, 3 do
    local y0 = row * 8
    local base = (row % 2 == 0) and P.wood or P.tierra
    local hi   = (row % 2 == 0) and P.tierra or P.ochre
    trect(ox, oy, 0, y0, 32, 7, base)
    trect(ox, oy, 0, y0, 32, 1, hi)
    trect(ox, oy, 0, y0 + 7, 32, 1, P.timber)
    -- Junta vertical alternada + clavos
    local jx = (row % 2 == 0) and 12 or 24
    trect(ox, oy, jx, y0, 1, 8, P.timber)
    tpx(ox, oy, (jx + 2) % 32, y0 + 2, P.out_espresso)
    tpx(ox, oy, (jx + 2) % 32, y0 + 5, P.out_espresso)
    tpx(ox, oy, (jx - 2 + 32) % 32, y0 + 2, P.out_espresso)
    tpx(ox, oy, (jx - 2 + 32) % 32, y0 + 5, P.out_espresso)
  end
end

-- ============================================================================
-- GID 7: CHURCH_FLOOR (mosaico claro damero de iglesia/municipio)
-- ============================================================================
do
  local ox, oy = tileOrigin(7)
  for by = 0, 1 do
    for bx = 0, 1 do
      local x0, y0 = bx * 16, by * 16
      local light = ((bx + by) % 2 == 0)
      local base = light and P.cal or P.plaza
      local hi   = light and P.cream or P.cal
      local sh   = P.sidewalk
      trect(ox, oy, x0, y0, 16, 16, base)
      trect(ox, oy, x0 + 1, y0 + 1, 14, 1, hi)
      trect(ox, oy, x0 + 1, y0 + 1, 1, 14, hi)
      trect(ox, oy, x0, y0 + 15, 16, 1, sh)
      trect(ox, oy, x0 + 15, y0, 1, 16, sh)
    end
  end
end

-- ============================================================================
-- GID 8: RUGBY_GRASS (cesped cuidado de cancha de rugby con franjas)
-- ============================================================================
do
  local ox, oy = tileOrigin(8)
  trect(ox, oy, 0, 0, 16, 32, P.grass_dark)
  trect(ox, oy, 16, 0, 16, 32, P.grass_mid)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, 88)
      if h < 0.05 then
        tpx(ox, oy, x, y, P.foliage)
      elseif h > 0.96 then
        tpx(ox, oy, x, y, P.grass_hi)
      end
    end
  end
end

-- ============================================================================
-- GID 9: RUGBY_LINE (cesped de rugby con lineas blancas de cal)
-- ============================================================================
do
  local ox, oy = tileOrigin(9)
  fillTile(ox, oy, P.grass_dark)
  -- Cruz de cal blanca con bordes ligeramente desgastados
  trect(ox, oy, 14, 0, 4, 32, P.cal)
  trect(ox, oy, 15, 0, 2, 32, P.cream)
  trect(ox, oy, 0, 14, 32, 4, P.cal)
  trect(ox, oy, 0, 15, 32, 2, P.cream)
  tpx(ox, oy, 14, 6,  P.grass_mid)
  tpx(ox, oy, 17, 23, P.grass_mid)
  tpx(ox, oy, 5,  17, P.grass_mid)
  tpx(ox, oy, 26, 14, P.grass_mid)
end

-- ============================================================================
-- GID 10: GRAVEL (gravilla oscura del cementerio)
-- ============================================================================
do
  local ox, oy = tileOrigin(10)
  fillTile(ox, oy, P.stone_mid)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, 101)
      if h < 0.20 then
        tpx(ox, oy, x, y, P.stone_dark)
      elseif h > 0.85 then
        tpx(ox, oy, x, y, P.sidewalk)
      elseif h > 0.82 then
        tpx(ox, oy, x, y, P.fur_dark)
      end
    end
  end
end

-- ============================================================================
-- GID 11: WALL_BRICK (muro de ladrillo visto del litoral — top-down 3/4)
-- ============================================================================
do
  local ox, oy = tileOrigin(11)
  fillTile(ox, oy, P.brick)
  -- Corona superior iluminada + sombra inferior de zocalo
  trect(ox, oy, 0, 0, 32, 2, P.terracotta)
  trect(ox, oy, 0, 2, 32, 1, P.out_espresso)
  -- 4 hiladas de ladrillos con mortero
  local mortar = P.plaza
  for r = 0, 3 do
    local y0 = 3 + r * 7
    local shift = (r % 2 == 0) and 0 or 8
    trect(ox, oy, 0, y0 + 6, 32, 1, P.timber)
    for b = 0, 1 do
      local bx = (b * 16 + shift) % 32
      local c = ((r + b) % 2 == 0) and P.brick or P.terracotta
      trect(ox, oy, bx, y0, 15, 6, c)
      trect(ox, oy, bx, y0, 15, 1, P.terracotta)
      trect(ox, oy, (bx + 15) % 32, y0, 1, 6, P.timber)
      tpx(ox, oy, (bx + 15) % 32, y0 + 2, mortar)
    end
  end
  -- Zocalo oscuro inferior (apoya en el piso)
  trect(ox, oy, 0, 28, 32, 3, P.timber)
  trect(ox, oy, 0, 31, 32, 1, P.out_espresso)
end

-- ============================================================================
-- GID 12: WALL_WHITE (revoque blanco cal colonial con zocalo)
-- ============================================================================
do
  local ox, oy = tileOrigin(12)
  fillTile(ox, oy, P.cal)
  trect(ox, oy, 0, 0,  32, 2, P.cream)
  trect(ox, oy, 0, 2,  32, 1, P.sidewalk)
  -- Textura sutil de revoque cal
  for y = 4, 21 do
    for x = 0, 31 do
      local h = hash(x, y, 121)
      if h < 0.06 then
        tpx(ox, oy, x, y, P.plaza)
      elseif h > 0.96 then
        tpx(ox, oy, x, y, P.cream)
      end
    end
  end
  -- Moldura + zocalo inferior gris calido
  trect(ox, oy, 0, 22, 32, 1, P.stone_mid)
  trect(ox, oy, 0, 23, 32, 1, P.plaza)
  trect(ox, oy, 0, 24, 32, 7, P.sidewalk)
  trect(ox, oy, 0, 30, 32, 1, P.stone_mid)
  trect(ox, oy, 0, 31, 32, 1, P.out_espresso)
end

-- ============================================================================
-- GID 13: WALL_POLICE (fachada institucional Comisaria azul + franja dorada)
-- ============================================================================
do
  local ox, oy = tileOrigin(13)
  fillTile(ox, oy, P.police_mid)
  trect(ox, oy, 0, 0,  32, 2, P.denim)
  trect(ox, oy, 0, 2,  32, 1, P.police_dark)
  -- Franja institucional dorada/crema
  trect(ox, oy, 0, 12, 32, 1, P.out_slate)
  trect(ox, oy, 0, 13, 32, 2, P.gold)
  trect(ox, oy, 0, 15, 32, 1, P.amber)
  trect(ox, oy, 0, 16, 32, 1, P.out_slate)
  -- Zocalo institucional azul oscuro
  trect(ox, oy, 0, 22, 32, 9, P.police_dark)
  trect(ox, oy, 0, 31, 32, 1, P.out_slate)
end

-- ============================================================================
-- GID 14: FENCE_IRON (reja de hierro forjado de cementerio — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(14)
  -- Dos travesaños horizontales
  trect(ox, oy, 0, 10, 32, 3, P.out_slate)
  trect(ox, oy, 0, 11, 32, 1, P.stone_dark)
  trect(ox, oy, 0, 23, 32, 3, P.out_slate)
  trect(ox, oy, 0, 24, 32, 1, P.stone_dark)
  -- 4 barrotes verticales con puntas de lanza
  for _, bx in ipairs({ 3, 11, 19, 27 }) do
    trect(ox, oy, bx,     4, 3, 26, P.out_slate)
    trect(ox, oy, bx + 1, 5, 1, 24, P.stone_mid)
    tpx(ox, oy,   bx + 1, 2, P.out_slate)
    tpx(ox, oy,   bx + 1, 3, P.sidewalk)
    tpx(ox, oy,   bx,     4, P.stone_dark)
    tpx(ox, oy,   bx + 2, 4, P.stone_dark)
  end
end

-- ============================================================================
-- GID 15: TREE_TRUNK (tronco de arbol con raices y sombra — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(15)
  -- Sombra de base
  for py = 25, 30 do
    for px = 6, 25 do
      local dx, dy = (px - 15.5) / 9.5, (py - 28.0) / 2.8
      if dx * dx + dy * dy <= 1.0 then
        tpx(ox, oy, px, py, vfx.alpha(P.shadow, 105))
      end
    end
  end
  -- Tronco robusto con corteza y raices
  trect(ox, oy, 10, 8,  12, 20, P.out_espresso)
  trect(ox, oy, 11, 8,  10, 19, P.timber)
  trect(ox, oy, 11, 9,  4,  17, P.wood)
  trect(ox, oy, 12, 11, 1,  13, P.tierra)
  trect(ox, oy, 18, 9,  2,  17, P.out_espresso)
  -- Raices laterales
  trect(ox, oy, 8,  25, 4, 3, P.out_espresso)
  trect(ox, oy, 9,  26, 3, 1, P.wood)
  trect(ox, oy, 20, 25, 4, 3, P.out_espresso)
  trect(ox, oy, 20, 26, 3, 1, P.timber)
end

-- ============================================================================
-- GID 16: WATER_FOUNTAIN (fuente colonial de piedra con agua celeste brillante)
-- ============================================================================
do
  local ox, oy = tileOrigin(16)
  -- Base de piedra biselada
  fillTile(ox, oy, P.sidewalk)
  trect(ox, oy, 0,  0,  32, 2, P.cal)
  trect(ox, oy, 0,  0,  2, 32, P.cal)
  trect(ox, oy, 0,  30, 32, 2, P.stone_dark)
  trect(ox, oy, 30, 0,  2, 32, P.stone_dark)
  -- Pileta interior de agua
  trect(ox, oy, 3, 3, 26, 26, P.out_slate)
  trect(ox, oy, 4, 4, 24, 24, P.police_mid)
  trect(ox, oy, 5, 5, 22, 22, P.denim)
  trect(ox, oy, 6, 6, 20, 20, P.holy_cyan)
  -- Ondas y reflejos de luz
  trect(ox, oy, 8,  8,  10, 2, P.holy_sparkle)
  trect(ox, oy, 10, 11, 6,  1, P.cream)
  trect(ox, oy, 15, 20, 8,  2, P.holy_sparkle)
  -- Surtidor central de piedra
  tdisc(ox, oy, 15.5, 15.5, 4.2, P.stone_dark)
  tdisc(ox, oy, 15.5, 15.0, 3.0, P.plaza)
  tdisc(ox, oy, 15.5, 14.5, 1.6, P.cream)
end

-- ============================================================================
-- GID 17: BENCH (banco de plaza de madera y hierro — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(17)
  trect(ox, oy, 4, 24, 24, 4, vfx.alpha(P.shadow, 95))
  -- Patas de hierro forjado
  trect(ox, oy, 5,  19, 3, 8, P.out_slate)
  trect(ox, oy, 6,  20, 1, 6, P.stone_mid)
  trect(ox, oy, 24, 19, 3, 8, P.out_slate)
  trect(ox, oy, 25, 20, 1, 6, P.stone_mid)
  -- Respaldo (2 listones)
  trect(ox, oy, 3, 8,  26, 5, P.out_espresso)
  trect(ox, oy, 4, 9,  24, 1, P.ochre)
  trect(ox, oy, 4, 10, 24, 2, P.tierra)
  -- Asiento (listones de madera)
  trect(ox, oy, 3, 14, 26, 6, P.out_espresso)
  trect(ox, oy, 4, 15, 24, 2, P.ochre)
  trect(ox, oy, 4, 17, 24, 2, P.wood)
end

-- ============================================================================
-- GID 18: GRAVE (lapida antigua de cementerio con cruz tallada — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(18)
  -- Monticulo de tierra/sombra
  tdisc(ox, oy, 15.5, 26.5, 8.5, vfx.alpha(P.shadow, 100))
  trect(ox, oy, 7, 24, 18, 4, P.out_espresso)
  trect(ox, oy, 8, 25, 16, 2, P.timber)
  -- Lapida de piedra redondeada arriba
  trect(ox, oy, 9,  7,  14, 18, P.out_slate)
  trect(ox, oy, 11, 5,  10, 3,  P.out_slate)
  trect(ox, oy, 10, 8,  12, 16, P.stone_mid)
  trect(ox, oy, 12, 6,  8,  2,  P.sidewalk)
  trect(ox, oy, 10, 8,  2,  15, P.sidewalk)
  trect(ox, oy, 20, 8,  2,  16, P.stone_dark)
  -- Cruz grabada
  trect(ox, oy, 15, 10, 2, 10, P.stone_dark)
  trect(ox, oy, 12, 13, 8, 2,  P.stone_dark)
  -- Musgo sutil en la base
  tpx(ox, oy, 10, 23, P.grass_dark)
  tpx(ox, oy, 11, 22, P.foliage)
  tpx(ox, oy, 20, 23, P.grass_dark)
end

-- ============================================================================
-- GID 19: PEW (banco largo de madera de la Iglesia — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(19)
  trect(ox, oy, 2, 22, 28, 4, vfx.alpha(P.shadow, 90))
  trect(ox, oy, 1, 9,  30, 14, P.out_espresso)
  trect(ox, oy, 2, 10, 28, 3,  P.tierra)
  trect(ox, oy, 2, 13, 28, 1,  P.timber)
  trect(ox, oy, 2, 14, 28, 4,  P.wood)
  trect(ox, oy, 2, 18, 28, 4,  P.timber)
  -- Extremos tallados
  trect(ox, oy, 2,  10, 2, 12, P.ochre)
  trect(ox, oy, 28, 10, 2, 12, P.timber)
end

-- ============================================================================
-- GID 20: TABLE (mesa rustica de madera de bar/casa — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(20)
  trect(ox, oy, 4, 23, 24, 5, vfx.alpha(P.shadow, 95))
  -- Patas
  trect(ox, oy, 6,  20, 3, 7, P.out_espresso)
  trect(ox, oy, 7,  21, 1, 5, P.timber)
  trect(ox, oy, 23, 20, 3, 7, P.out_espresso)
  trect(ox, oy, 24, 21, 1, 5, P.timber)
  -- Tapa superior 3/4
  trect(ox, oy, 4, 6,  24, 16, P.out_espresso)
  trect(ox, oy, 5, 7,  22, 12, P.tierra)
  trect(ox, oy, 5, 7,  22, 2,  P.ochre)
  trect(ox, oy, 5, 19, 22, 2,  P.timber)
  -- Vetas de tablones
  trect(ox, oy, 5, 11, 22, 1, P.wood)
  trect(ox, oy, 5, 15, 22, 1, P.wood)
end

-- ============================================================================
-- GID 21: DESK (escritorio municipal/policial con papeles y tintero — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(21)
  trect(ox, oy, 3, 23, 26, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 3, 7,  26, 17, P.out_espresso)
  trect(ox, oy, 4, 8,  24, 10, P.wood)
  trect(ox, oy, 4, 8,  24, 2,  P.tierra)
  trect(ox, oy, 4, 18, 24, 5,  P.timber)
  -- Cajones frontales con tiradores dorados
  trect(ox, oy, 5,  19, 8, 3, P.wood)
  tpx(ox, oy,   9,  20, P.gold)
  trect(ox, oy, 19, 19, 8, 3, P.wood)
  tpx(ox, oy,   23, 20, P.gold)
  -- Acta/hoja blanca + pluma sobre el escritorio
  trect(ox, oy, 9,  10, 7, 6, P.cal)
  trect(ox, oy, 10, 11, 5, 1, P.sidewalk)
  trect(ox, oy, 10, 13, 4, 1, P.sidewalk)
  trect(ox, oy, 19, 11, 3, 3, P.out_slate)
  tpx(ox, oy,   20, 10, P.gold)
end

-- ============================================================================
-- GID 22: ALTAR_BASE (pedestal de piedra + paño carmesi del cementerio)
-- ============================================================================
do
  local ox, oy = tileOrigin(22)
  trect(ox, oy, 3, 24, 26, 4, vfx.alpha(P.shadow, 105))
  trect(ox, oy, 3, 5,  26, 20, P.out_slate)
  trect(ox, oy, 4, 6,  24, 18, P.stone_dark)
  trect(ox, oy, 5, 7,  22, 14, P.stone_mid)
  trect(ox, oy, 5, 7,  22, 2,  P.sidewalk)
  -- Paño ritual carmesi
  trect(ox, oy, 8, 9,  16, 12, P.crimson_dark)
  trect(ox, oy, 9, 10, 14, 10, P.crimson)
  trect(ox, oy, 9, 10, 14, 1,  P.scarlet)
end

-- ============================================================================
-- GID 23: RUGBY_POST (arco en H de rugby blanco — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(23)
  trect(ox, oy, 11, 27, 10, 3, vfx.alpha(P.shadow, 95))
  -- Poste central + travesaño en H
  trect(ox, oy, 13, 1,  6, 28, P.out_slate)
  trect(ox, oy, 14, 2,  4, 26, P.cal)
  trect(ox, oy, 14, 2,  2, 26, P.cream)
  trect(ox, oy, 4,  12, 24, 6, P.out_slate)
  trect(ox, oy, 5,  13, 22, 4, P.cal)
  trect(ox, oy, 5,  13, 22, 2, P.cream)
end

-- ============================================================================
-- GID 24: TREE_CANOPY (copa frondosa en capas — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(24)
  -- Silueta organica en racimos de hojas (top-left iluminado)
  tdisc(ox, oy, 15.5, 16.5, 14.5, P.out_pine)
  tdisc(ox, oy, 15.5, 16.0, 13.4, P.foliage)
  tdisc(ox, oy, 12.0, 13.5, 9.5,  P.grass_dark)
  tdisc(ox, oy, 19.5, 15.0, 8.5,  P.grass_dark)
  tdisc(ox, oy, 15.5, 20.5, 8.0,  P.foliage)
  tdisc(ox, oy, 12.5, 11.0, 7.2,  P.grass_mid)
  tdisc(ox, oy, 19.0, 11.5, 5.5,  P.grass_mid)
  tdisc(ox, oy, 11.0, 9.0,  4.2,  P.grass_hi)
  tdisc(ox, oy, 16.5, 9.5,  3.0,  P.grass_hi)
  -- Textura de hojitas pixeladas
  tpx(ox, oy, 8,  14, P.grass_hi)
  tpx(ox, oy, 14, 15, P.grass_hi)
  tpx(ox, oy, 22, 13, P.grass_hi)
  tpx(ox, oy, 18, 22, P.grass_dark)
  tpx(ox, oy, 10, 21, P.grass_dark)
end

-- ============================================================================
-- GID 25: LAMP_TOP (farol colonial de hierro con luz calida — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(25)
  -- Poste de hierro forjado
  trect(ox, oy, 13, 12, 6, 19, P.out_slate)
  trect(ox, oy, 14, 13, 4, 17, P.stone_dark)
  trect(ox, oy, 14, 13, 1, 17, P.sidewalk)
  -- Halo calido suave alrededor de la linterna
  tdisc(ox, oy, 15.5, 8.5, 8.5, vfx.alpha(P.amber, 55))
  -- Cabeza del farol colonial
  trect(ox, oy, 11, 2,  10, 3, P.out_slate)
  trect(ox, oy, 14, 1,  4,  2, P.out_slate)
  trect(ox, oy, 10, 5,  12, 8, P.out_slate)
  trect(ox, oy, 11, 6,  10, 6, P.amber)
  trect(ox, oy, 12, 6,  8,  5, P.gold)
  trect(ox, oy, 14, 7,  4,  3, P.cream)
  -- Barrote central del vidrio
  trect(ox, oy, 15, 5,  2,  8, vfx.alpha(P.out_slate, 140))
end

-- ============================================================================
-- GID 26: ROOF_TERRACOTTA (tejas coloniales curvas terracota)
-- ============================================================================
do
  local ox, oy = tileOrigin(26)
  fillTile(ox, oy, P.brick)
  for row = 0, 3 do
    local y0 = row * 8
    local shift = (row % 2 == 0) and 0 or 4
    trect(ox, oy, 0, y0,     32, 2, P.terracotta)
    trect(ox, oy, 0, y0 + 2, 32, 4, P.brick)
    trect(ox, oy, 0, y0 + 6, 32, 1, P.timber)
    trect(ox, oy, 0, y0 + 7, 32, 1, P.out_espresso)
    for x = 0, 31, 8 do
      local sx = (x + shift) % 32
      trect(ox, oy, sx, y0, 1, 7, P.timber)
      tpx(ox, oy, (sx + 2) % 32, y0 + 1, P.ochre)
      tpx(ox, oy, (sx + 3) % 32, y0 + 1, P.ochre)
    end
  end
end

-- ============================================================================
-- GID 27: ROOF_SLATE (techo de chapa acanalada / pizarra gris)
-- ============================================================================
do
  local ox, oy = tileOrigin(27)
  fillTile(ox, oy, P.stone_dark)
  for x = 0, 31, 4 do
    trect(ox, oy, x,     0, 1, 32, P.sidewalk)
    trect(ox, oy, x + 1, 0, 1, 32, P.stone_mid)
    trect(ox, oy, x + 2, 0, 1, 32, P.stone_dark)
    trect(ox, oy, x + 3, 0, 1, 32, P.out_slate)
  end
  -- Juntas horizontales de chapas
  trect(ox, oy, 0, 15, 32, 1, P.out_slate)
  trect(ox, oy, 0, 31, 32, 1, P.out_slate)
end

-- ============================================================================
-- GID 28: ROOF_CHURCH (techo oscuro tradicional de la Iglesia)
-- ============================================================================
do
  local ox, oy = tileOrigin(28)
  fillTile(ox, oy, P.fur_mid)
  for row = 0, 3 do
    local y0 = row * 8
    trect(ox, oy, 0, y0,     32, 2, P.fur_light)
    trect(ox, oy, 0, y0 + 2, 32, 4, P.fur_mid)
    trect(ox, oy, 0, y0 + 6, 32, 1, P.fur_dark)
    trect(ox, oy, 0, y0 + 7, 32, 1, P.out_plum)
    for x = (row % 2) * 4, 31, 8 do
      trect(ox, oy, x, y0, 1, 7, P.fur_dark)
    end
  end
end

-- ============================================================================
-- GID 29: ROOF_POLICE (techo pizarra azul institucional Comisaria)
-- ============================================================================
do
  local ox, oy = tileOrigin(29)
  fillTile(ox, oy, P.police_dark)
  for row = 0, 3 do
    local y0 = row * 8
    trect(ox, oy, 0, y0,     32, 2, P.police_mid)
    trect(ox, oy, 0, y0 + 2, 32, 4, P.police_dark)
    trect(ox, oy, 0, y0 + 6, 32, 2, P.out_slate)
    for x = (row % 2) * 4, 31, 8 do
      trect(ox, oy, x, y0, 1, 7, P.out_slate)
    end
  end
end

-- ============================================================================
-- GID 30: CELL_BARS (barrotes de celda policial — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(30)
  trect(ox, oy, 0, 3,  32, 4, P.out_slate)
  trect(ox, oy, 0, 4,  32, 2, P.stone_mid)
  trect(ox, oy, 0, 25, 32, 4, P.out_slate)
  trect(ox, oy, 0, 26, 32, 2, P.stone_mid)
  for x = 3, 28, 6 do
    trect(ox, oy, x,     3, 3, 26, P.out_slate)
    trect(ox, oy, x + 1, 4, 1, 24, P.sidewalk)
  end
end

-- ============================================================================
-- GID 31: DOOR_MAT (umbral luminoso e inconfundible de entrada de edificio)
-- ============================================================================
do
  local ox, oy = tileOrigin(31)
  -- Marco de bronce/madera + felpudo acogedor iluminado (critico para jugabilidad!)
  fillTile(ox, oy, P.timber)
  trect(ox, oy, 1, 1,  30, 30, P.gold)
  trect(ox, oy, 2, 2,  28, 28, P.ochre)
  trect(ox, oy, 4, 4,  24, 24, P.wood)
  -- Listones claros de bienvenida + flechita/chevron sutil dorado
  trect(ox, oy, 6, 6,  20, 4, P.cream)
  trect(ox, oy, 6, 10, 20, 1, P.amber)
  trect(ox, oy, 6, 14, 20, 4, P.gold)
  trect(ox, oy, 6, 18, 20, 1, P.tierra)
  trect(ox, oy, 6, 22, 20, 4, P.cal)
  -- Borde sel-out nitido
  trect(ox, oy, 0, 0,  32, 1, P.out_espresso)
  trect(ox, oy, 0, 31, 32, 1, P.out_espresso)
  trect(ox, oy, 0, 0,  1, 32, P.out_espresso)
  trect(ox, oy, 31, 0, 1, 32, P.out_espresso)
end

-- ============================================================================
-- GID 32: FLOWERS (cantero/florcitas silvestres del litoral — transparente)
-- ============================================================================
do
  local ox, oy = tileOrigin(32)
  local function drawFlower(fx, fy, petalC, centerC)
    tpx(ox, oy, fx,     fy + 2, P.foliage)
    tpx(ox, oy, fx - 1, fy + 2, P.grass_dark)
    tpx(ox, oy, fx + 1, fy + 2, P.grass_dark)
    tpx(ox, oy, fx - 1, fy,     petalC)
    tpx(ox, oy, fx + 1, fy,     petalC)
    tpx(ox, oy, fx,     fy - 1, petalC)
    tpx(ox, oy, fx,     fy + 1, petalC)
    tpx(ox, oy, fx,     fy,     centerC)
  end
  -- Hojitas base
  tdisc(ox, oy, 8,  11, 3.5, P.grass_dark)
  tdisc(ox, oy, 22, 10, 3.5, P.grass_dark)
  tdisc(ox, oy, 15, 22, 4.0, P.foliage)
  tdisc(ox, oy, 24, 23, 3.0, P.grass_dark)
  -- Flores coloridas
  drawFlower(8,  9,  P.terracotta, P.gold)
  drawFlower(22, 8,  P.gold,       P.cream)
  drawFlower(14, 20, P.holy_cyan,  P.cream)
  drawFlower(24, 21, P.scarlet,    P.gold)
  drawFlower(7,  23, P.cal,        P.amber)
end

spr:newCel(lyr, 1, img, Point(0, 0))
spr:saveAs(outPath)
print("OK tileset: " .. outPath)
