-- build_sheet_interiores.lua
-- Prioridad 2.1: /art-source/maps/sheets/sheet_interiores.aseprite -> /public/assets/maps/sheets/sheet_interiores.png
-- Grilla modular 32x32 (fondo 100% transparente): 8 cols x 4 filas (256x128 px, 32 muebles/props interiores)
-- Row 0: Bar y Casas (mesa rect, mesa redonda, silla, barra H, barra botellas, barril, estanteria frascos, hogar leña)
-- Row 1: Iglesia y Municipio (banco iglesia, altar con cirios, atril, escritorio papeles, archivero, mesa intendencia, sillon, biblioteca)
-- Row 2: Comisaria y Salita (barrotes celda, puerta celda, camastro, mostrador guardia, camilla medica, botiquin/vitrina, escritorio enfermeria, banco espera)
-- Row 3: Escuela, Almacen, Casas y Galpon (pizarron verde, pupitre, cama, mesita de luz, balanza almacen, bolsas harina/yerba, fardos pasto, banco herramientas)

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local vfx = require("lib_vfx")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "maps", "sheets", "sheet_interiores.aseprite")

local COLS, ROWS, TS = 8, 4, 32
local spr = Sprite(COLS * TS, ROWS * TS, ColorMode.RGB)
spr:loadPalette(palettePath)
local lyr = spr.layers[1]
lyr.name = "interiores"
local img = Image(spr.spec)

local function origin(col, row) return col * TS, row * TS end
local function tpx(ox, oy, x, y, c)
  if x < 0 or x >= TS or y < 0 or y >= TS then return end
  vfx.blendPx(img, ox + x, oy + y, c)
end
local function trect(ox, oy, x, y, w, h, c)
  for py = y, y + h - 1 do
    for px = x, x + w - 1 do tpx(ox, oy, px, py, c) end
  end
end
local function tdisc(ox, oy, cx, cy, r, c)
  local r2 = r * r
  for py = math.max(0, math.floor(cy - r - 1)), math.min(TS - 1, math.ceil(cy + r + 1)) do
    for px = math.max(0, math.floor(cx - r - 1)), math.min(TS - 1, math.ceil(cx + r + 1)) do
      if (px - cx)^2 + (py - cy)^2 <= r2 then tpx(ox, oy, px, py, c) end
    end
  end
end

-- ============================================================================
-- ROW 0: Bar y Casas (8 tiles)
-- ============================================================================
-- (0,0) Mesa rectangular
do
  local ox, oy = origin(0, 0)
  trect(ox, oy, 4, 24, 24, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 6, 20, 3, 7, P.out_espresso); trect(ox, oy, 23, 20, 3, 7, P.out_espresso)
  trect(ox, oy, 4, 6, 24, 16, P.out_espresso)
  trect(ox, oy, 5, 7, 22, 12, P.tierra); trect(ox, oy, 5, 7, 22, 2, P.ochre)
  trect(ox, oy, 5, 19, 22, 2, P.timber); trect(ox, oy, 5, 12, 22, 1, P.wood)
end
-- (1,0) Mesa redonda (Bar / Club Social)
do
  local ox, oy = origin(1, 0)
  tdisc(ox, oy, 15.5, 22.0, 9.0, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 13, 19, 6, 9, P.out_espresso); trect(ox, oy, 14, 20, 4, 7, P.timber)
  tdisc(ox, oy, 15.5, 14.5, 11.5, P.out_espresso)
  tdisc(ox, oy, 15.5, 14.0, 10.2, P.wood)
  tdisc(ox, oy, 14.8, 13.0, 8.8,  P.tierra)
  tdisc(ox, oy, 13.5, 11.5, 4.5,  P.ochre)
end
-- (2,0) Silla de madera
do
  local ox, oy = origin(2, 0)
  trect(ox, oy, 9, 24, 14, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 10, 6,  12, 10, P.out_espresso); trect(ox, oy, 11, 7, 10, 8, P.wood); trect(ox, oy, 13, 9, 6, 4, P.timber)
  trect(ox, oy, 9,  15, 14, 7,  P.out_espresso); trect(ox, oy, 10, 16, 12, 5, P.tierra); trect(ox, oy, 10, 16, 12, 1, P.ochre)
  trect(ox, oy, 10, 22, 3,  5,  P.out_espresso); trect(ox, oy, 19, 22, 3,  5,  P.out_espresso)
end
-- (3,0) Mostrador / Barra de Bar horizontal
do
  local ox, oy = origin(3, 0)
  trect(ox, oy, 0, 25, 32, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 0, 6,  32, 20, P.out_espresso)
  trect(ox, oy, 0, 7,  32, 7,  P.tierra); trect(ox, oy, 0, 7, 32, 2, P.ochre)
  trect(ox, oy, 0, 14, 32, 11, P.timber)
  trect(ox, oy, 3, 16, 11, 7,  P.wood); trect(ox, oy, 18, 16, 11, 7, P.wood)
  trect(ox, oy, 0, 24, 32, 1,  P.gold) -- barra apoyapies de bronce
end
-- (4,0) Barra con botellas y vasos
do
  local ox, oy = origin(4, 0)
  trect(ox, oy, 0, 6,  32, 20, P.out_espresso)
  trect(ox, oy, 0, 7,  32, 7,  P.tierra); trect(ox, oy, 0, 7, 32, 2, P.ochre)
  trect(ox, oy, 0, 14, 32, 11, P.timber)
  -- Botellas verdes/ambar + vaso
  trect(ox, oy, 5,  4, 3, 7, P.grass_dark); tpx(ox, oy, 6, 3, P.gold)
  trect(ox, oy, 10, 5, 3, 6, P.crimson);    tpx(ox, oy, 11, 4, P.cal)
  trect(ox, oy, 22, 6, 4, 5, P.holy_sparkle); trect(ox, oy, 23, 8, 2, 2, P.amber)
end
-- (5,0) Barril de madera
do
  local ox, oy = origin(5, 0)
  tdisc(ox, oy, 15.5, 25.0, 6.2, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 7,  6,  18, 21, P.out_espresso)
  trect(ox, oy, 8,  7,  16, 19, P.wood)
  trect(ox, oy, 9,  7,  4,  19, P.tierra)
  trect(ox, oy, 7,  11, 18, 2,  P.stone_dark); trect(ox, oy, 7, 21, 18, 2, P.stone_dark)
  trect(ox, oy, 9,  5,  14, 4,  P.ochre)
end
-- (6,0) Estanteria con frascos/botellas/mercaderia
do
  local ox, oy = origin(6, 0)
  trect(ox, oy, 3, 2, 26, 27, P.out_espresso)
  trect(ox, oy, 4, 3, 24, 25, P.timber)
  for _, sy in ipairs({9, 17, 25}) do
    trect(ox, oy, 4, sy, 24, 2, P.ochre)
  end
  -- Frascos coloridos en los estantes
  local jars = {{6,5,P.mystic_green},{11,5,P.crimson},{16,6,P.gold},{22,5,P.holy_cyan},
                {7,13,P.terracotta},{13,13,P.cal},{19,13,P.grass_mid},{23,14,P.amber},
                {6,21,P.plaza},{12,21,P.violet_mid},{18,21,P.ochre},{23,21,P.crimson}}
  for _, j in ipairs(jars) do trect(ox, oy, j[1], j[2], 3, 4, j[3]); tpx(ox, oy, j[1]+1, j[2]-1, P.cream) end
end
-- (7,0) Hogar / Chimenea rustica con leña encendida
do
  local ox, oy = origin(7, 0)
  trect(ox, oy, 2, 4, 28, 25, P.out_espresso)
  trect(ox, oy, 3, 5, 26, 23, P.brick)
  trect(ox, oy, 2, 4, 28, 3,  P.timber) -- repisa madera
  trect(ox, oy, 8, 13, 16, 15, P.out_plum)
  -- Fuego calido sobre leños
  trect(ox, oy, 10, 23, 12, 3, P.timber)
  vfx.disc(img, ox + 15.5, oy + 20, 5.0, P.scarlet)
  vfx.disc(img, ox + 15.5, oy + 20.5, 3.5, P.amber)
  vfx.disc(img, ox + 15.5, oy + 21, 2.0, P.gold)
  tpx(ox, oy, 15, 19, P.cream)
end

-- ============================================================================
-- ROW 1: Iglesia y Municipio (8 tiles)
-- ============================================================================
-- (0,1) Banco de Iglesia
do
  local ox, oy = origin(0, 1)
  trect(ox, oy, 2, 22, 28, 4, vfx.alpha(P.shadow, 90))
  trect(ox, oy, 1, 9,  30, 14, P.out_espresso)
  trect(ox, oy, 2, 10, 28, 3,  P.tierra); trect(ox, oy, 2, 14, 28, 4, P.wood); trect(ox, oy, 2, 18, 28, 4, P.timber)
end
-- (1,1) Altar de Iglesia con mantel blanco y cirios
do
  local ox, oy = origin(1, 1)
  trect(ox, oy, 2, 6,  28, 22, P.out_espresso)
  trect(ox, oy, 3, 7,  26, 20, P.wood)
  trect(ox, oy, 3, 7,  26, 12, P.cal)
  trect(ox, oy, 3, 7,  26, 3,  P.cream)
  trect(ox, oy, 13, 11, 6, 11, P.crimson) -- paño liturgico
  trect(ox, oy, 15, 13, 2, 6,  P.gold); trect(ox, oy, 14, 15, 4, 2, P.gold)
  -- 2 cirios encendidos
  trect(ox, oy, 6,  4, 2, 5, P.cream); tpx(ox, oy, 6, 3, P.gold)
  trect(ox, oy, 24, 4, 2, 5, P.cream); tpx(ox, oy, 24, 3, P.gold)
end
-- (2,1) Atril con Biblia
do
  local ox, oy = origin(2, 1)
  trect(ox, oy, 9, 25, 14, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 13, 15, 6, 12, P.out_espresso); trect(ox, oy, 14, 16, 4, 10, P.wood)
  trect(ox, oy, 7,  6,  18, 11, P.out_espresso); trect(ox, oy, 8, 7, 16, 9, P.timber)
  trect(ox, oy, 9,  8,  6,  7,  P.cream); trect(ox, oy, 17, 8, 6, 7, P.cal)
  tpx(ox, oy, 15, 15, P.gold)
end
-- (3,1) Escritorio municipal con actas y tintero
do
  local ox, oy = origin(3, 1)
  trect(ox, oy, 3, 23, 26, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 3, 7,  26, 17, P.out_espresso)
  trect(ox, oy, 4, 8,  24, 10, P.wood); trect(ox, oy, 4, 18, 24, 5, P.timber)
  trect(ox, oy, 9, 10, 7,  6,  P.cal);  trect(ox, oy, 19, 11, 3, 3, P.out_slate); tpx(ox, oy, 20, 10, P.gold)
  tpx(ox, oy, 8, 20, P.gold); tpx(ox, oy, 23, 20, P.gold)
end
-- (4,1) Archivero municipal
do
  local ox, oy = origin(4, 1)
  trect(ox, oy, 7, 4, 18, 25, P.out_espresso)
  trect(ox, oy, 8, 5, 16, 23, P.wood)
  for _, dy in ipairs({7, 14, 21}) do
    trect(ox, oy, 9, dy, 14, 5, P.tierra)
    trect(ox, oy, 14, dy + 2, 4, 1, P.gold)
  end
end
-- (5,1) Mesa de Intendencia con paño celeste/dorado
do
  local ox, oy = origin(5, 1)
  trect(ox, oy, 2, 7,  28, 19, P.out_espresso)
  trect(ox, oy, 3, 8,  26, 17, P.timber)
  trect(ox, oy, 4, 9,  24, 10, P.wood)
  trect(ox, oy, 10, 9, 12, 14, P.holy_cyan)
  trect(ox, oy, 13, 9, 6,  14, P.cream)
  trect(ox, oy, 14, 14, 4, 4,  P.gold)
end
-- (6,1) Sillon de oficina/intendencia
do
  local ox, oy = origin(6, 1)
  trect(ox, oy, 7, 24, 18, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 7, 6,  18, 19, P.out_espresso)
  trect(ox, oy, 8, 7,  16, 10, P.crimson_dark)
  trect(ox, oy, 9, 8,  14, 7,  P.crimson)
  trect(ox, oy, 8, 16, 16, 8,  P.timber)
  trect(ox, oy, 10, 17, 12, 6, P.crimson)
end
-- (7,1) Biblioteca / Estanteria de actas y libros
do
  local ox, oy = origin(7, 1)
  trect(ox, oy, 3, 2, 26, 27, P.out_espresso)
  trect(ox, oy, 4, 3, 24, 25, P.timber)
  local cols = {P.crimson, P.police_mid, P.grass_dark, P.ochre, P.violet_dark, P.cal}
  for r = 0, 2 do
    local y0 = 4 + r * 8
    trect(ox, oy, 4, y0 + 6, 24, 2, P.wood)
    for b = 0, 6 do
      trect(ox, oy, 5 + b * 3, y0 + 1, 2, 5, cols[((b + r * 2) % #cols) + 1])
    end
  end
end

-- ============================================================================
-- ROW 2: Comisaria y Salita Medica (8 tiles)
-- ============================================================================
-- (0,2) Barrotes de celda
do
  local ox, oy = origin(0, 2)
  trect(ox, oy, 0, 3, 32, 4, P.out_slate); trect(ox, oy, 0, 4, 32, 2, P.stone_mid)
  trect(ox, oy, 0, 25, 32, 4, P.out_slate); trect(ox, oy, 0, 26, 32, 2, P.stone_mid)
  for x = 3, 28, 6 do trect(ox, oy, x, 3, 3, 26, P.out_slate); trect(ox, oy, x + 1, 4, 1, 24, P.sidewalk) end
end
-- (1,2) Puerta de celda con cerradura dorada (transparente entre barrotes)
do
  local ox, oy = origin(1, 2)
  trect(ox, oy, 2,  2,  28, 3, P.out_slate); trect(ox, oy, 3, 3, 26, 1, P.stone_mid)
  trect(ox, oy, 2,  27, 28, 3, P.out_slate); trect(ox, oy, 3, 28, 26, 1, P.stone_mid)
  trect(ox, oy, 2,  2,  3, 28, P.out_slate); trect(ox, oy, 27, 2, 3, 28, P.out_slate)
  for x = 8, 23, 5 do trect(ox, oy, x, 4, 3, 24, P.out_slate); trect(ox, oy, x + 1, 4, 1, 24, P.sidewalk) end
  trect(ox, oy, 20, 12, 8, 8, P.out_slate); trect(ox, oy, 21, 13, 6, 6, P.stone_dark); trect(ox, oy, 23, 15, 3, 3, P.gold)
end
-- (2,2) Camastro de celda
do
  local ox, oy = origin(2, 2)
  trect(ox, oy, 3, 10, 26, 16, P.out_slate)
  trect(ox, oy, 4, 11, 24, 14, P.stone_dark)
  trect(ox, oy, 5, 12, 22, 12, P.sidewalk)
  trect(ox, oy, 6, 13, 6,  10, P.cal) -- almohada
  trect(ox, oy, 13, 12, 14, 12, P.police_dark) -- manta gris-azul
end
-- (3,2) Mostrador de guardia policial
do
  local ox, oy = origin(3, 2)
  trect(ox, oy, 0, 6,  32, 20, P.out_slate)
  trect(ox, oy, 0, 7,  32, 7,  P.wood)
  trect(ox, oy, 0, 14, 32, 11, P.police_dark)
  trect(ox, oy, 12, 16, 8, 6,  P.police_mid)
  trect(ox, oy, 15, 18, 2, 2,  P.gold)
end
-- (4,2) Camilla medica blanca
do
  local ox, oy = origin(4, 2)
  trect(ox, oy, 3, 24, 26, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 3, 9,  26, 15, P.out_slate)
  trect(ox, oy, 4, 10, 24, 13, P.cal)
  trect(ox, oy, 5, 11, 6,  11, P.cream)
  trect(ox, oy, 12, 10, 16, 13, P.holy_sparkle)
  trect(ox, oy, 5,  24, 3, 4, P.stone_dark); trect(ox, oy, 24, 24, 3, 4, P.stone_dark)
end
-- (5,2) Botiquin / Vitrina medica con cruz roja
do
  local ox, oy = origin(5, 2)
  trect(ox, oy, 5, 3,  22, 26, P.out_slate)
  trect(ox, oy, 6, 4,  20, 24, P.cal)
  trect(ox, oy, 8, 6,  16, 10, P.holy_sparkle) -- vidrio vitrina
  trect(ox, oy, 10, 9, 3, 6, P.mystic_green); trect(ox, oy, 15, 8, 3, 7, P.scarlet)
  trect(ox, oy, 14, 19, 4, 8, P.scarlet); trect(ox, oy, 12, 21, 8, 4, P.scarlet)
end
-- (6,2) Escritorio de enfermeria
do
  local ox, oy = origin(6, 2)
  trect(ox, oy, 3, 7, 26, 18, P.out_slate)
  trect(ox, oy, 4, 8, 24, 16, P.cal)
  trect(ox, oy, 4, 8, 24, 9,  P.holy_sparkle)
  trect(ox, oy, 8, 10, 6, 5,  P.cream); trect(ox, oy, 18, 10, 5, 4, P.scarlet)
end
-- (7,2) Banco de sala de espera
do
  local ox, oy = origin(7, 2)
  trect(ox, oy, 3, 10, 26, 14, P.out_slate)
  trect(ox, oy, 4, 11, 24, 5,  P.denim)
  trect(ox, oy, 4, 16, 24, 7,  P.police_mid)
  trect(ox, oy, 5, 24, 3,  4,  P.out_slate); trect(ox, oy, 24, 24, 3, 4, P.out_slate)
end

-- ============================================================================
-- ROW 3: Escuela, Almacen, Casas y Galpon (8 tiles)
-- ============================================================================
-- (0,3) Pizarron verde escolar con tizas
do
  local ox, oy = origin(0, 3)
  trect(ox, oy, 2, 5,  28, 20, P.out_espresso)
  trect(ox, oy, 3, 6,  26, 18, P.wood)
  trect(ox, oy, 5, 8,  22, 13, P.foliage)
  trect(ox, oy, 7, 10, 10, 1,  P.cal); trect(ox, oy, 7, 13, 14, 1, P.cal); trect(ox, oy, 7, 16, 8, 1, P.gold)
  trect(ox, oy, 18, 21, 5, 2,  P.cream) -- borrador/tizas
end
-- (1,3) Pupitre escolar
do
  local ox, oy = origin(1, 3)
  trect(ox, oy, 6, 8,  20, 16, P.out_espresso)
  trect(ox, oy, 7, 9,  18, 9,  P.ochre); trect(ox, oy, 7, 18, 18, 5, P.wood)
  trect(ox, oy, 10, 11, 6, 5,  P.cream) -- cuaderno abierto
  trect(ox, oy, 8,  24, 3, 4,  P.out_espresso); trect(ox, oy, 21, 24, 3, 4, P.out_espresso)
end
-- (2,3) Cama hogareña calida
do
  local ox, oy = origin(2, 3)
  trect(ox, oy, 4, 3,  24, 26, P.out_espresso)
  trect(ox, oy, 5, 4,  22, 4,  P.wood) -- cabecera
  trect(ox, oy, 5, 8,  22, 20, P.cal)
  trect(ox, oy, 7, 9,  18, 5,  P.cream) -- almohada
  trect(ox, oy, 5, 15, 22, 13, P.terracotta) -- colcha calida
  trect(ox, oy, 5, 15, 22, 3,  P.ochre)
end
-- (3,3) Mesita de luz con velador encendido
do
  local ox, oy = origin(3, 3)
  trect(ox, oy, 7,  12, 18, 16, P.out_espresso)
  trect(ox, oy, 8,  13, 16, 14, P.wood)
  trect(ox, oy, 10, 18, 12, 7,  P.tierra); tpx(ox, oy, 15, 21, P.gold)
  -- Velador encima
  trect(ox, oy, 12, 5,  8,  7,  P.out_espresso)
  trect(ox, oy, 13, 6,  6,  5,  P.gold); trect(ox, oy, 14, 7, 4, 3, P.cream)
  trect(ox, oy, 15, 12, 2,  3,  P.amber)
end
-- (4,3) Balanza antigua de almacen sobre mostrador
do
  local ox, oy = origin(4, 3)
  trect(ox, oy, 3,  16, 26, 12, P.out_espresso)
  trect(ox, oy, 4,  17, 24, 10, P.tierra)
  -- Balanza de bronce
  trect(ox, oy, 11, 13, 10, 4,  P.out_slate); trect(ox, oy, 14, 7, 4, 7, P.gold)
  trect(ox, oy, 7,  8,  18, 2,  P.gold)
  trect(ox, oy, 6,  10, 6,  3,  P.amber); trect(ox, oy, 20, 10, 6, 3, P.amber)
end
-- (5,3) Bolsas de harina / yerba (Almacen)
do
  local ox, oy = origin(5, 3)
  trect(ox, oy, 3, 24, 26, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 4,  10, 13, 16, P.out_espresso); trect(ox, oy, 5, 11, 11, 14, P.plaza); trect(ox, oy, 7, 8, 7, 3, P.cal)
  trect(ox, oy, 15, 13, 13, 14, P.out_espresso); trect(ox, oy, 16, 14, 11, 12, P.ochre); trect(ox, oy, 18, 11, 7, 3, P.tierra)
  trect(ox, oy, 8,  16, 5,  4,  P.grass_dark) -- etiqueta yerba
end
-- (6,3) Fardos de pasto dorado (Galpon)
do
  local ox, oy = origin(6, 3)
  trect(ox, oy, 3, 24, 26, 4, vfx.alpha(P.shadow, 95))
  trect(ox, oy, 4, 9,  24, 17, P.out_espresso)
  trect(ox, oy, 5, 10, 22, 15, P.amber)
  trect(ox, oy, 5, 10, 22, 5,  P.gold)
  trect(ox, oy, 11, 9, 2,  17, P.timber) -- ataduras
  trect(ox, oy, 20, 9, 2,  17, P.timber)
end
-- (7,3) Banco de herramientas y bidon (Galpon / Taller)
do
  local ox, oy = origin(7, 3)
  trect(ox, oy, 2,  8,  28, 19, P.out_espresso)
  trect(ox, oy, 3,  9,  26, 10, P.wood)
  trect(ox, oy, 3,  19, 26, 7,  P.timber)
  -- Martillo / llave + bidon rojo
  trect(ox, oy, 6,  11, 9,  2,  P.sidewalk); trect(ox, oy, 13, 10, 3, 4, P.stone_dark)
  trect(ox, oy, 20, 10, 7,  8,  P.crimson);  trect(ox, oy, 22, 9, 3, 2, P.gold)
end

spr:newCel(lyr, 1, img, Point(0, 0))
spr:saveAs(outPath)
print("OK sheet: " .. outPath)
