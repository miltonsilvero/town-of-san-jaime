-- build_sheet_arquitectura.lua
-- Prioridad 2.1: /art-source/maps/sheets/sheet_arquitectura.aseprite -> /public/assets/maps/sheets/sheet_arquitectura.png
-- Grilla modular 32x32: 8 cols x 6 filas (256x192 px, 48 tiles reutilizables)
-- Row 0: Paredes ladrillo visto (base, vent dia, vent noche, puerta, esq I/D, cartel BAR, cartel ALMACEN)
-- Row 1: Paredes blanco cal (base, vent dia, vent noche, puerta, esq I/D, cruz Salita, arco Iglesia)
-- Row 2: Paredes Comisaria azul (base, vent dia/noche, puerta) + Madera (base, vent, porton Galpon) + Muro piedra Cementerio
-- Row 3: Techos terracota (centro, cumbrera, alero, borde) + Chapa zinc (centro, cumbrera, alero, borde)
-- Row 4: Techo Iglesia (izq, centro, der, campanario con cruz!) + Pizarra (centro, cumbrera, alero) + Techo Comisaria
-- Row 5: Toldos (rojo I/C/D, verde), Reloj Estacion, Cartel Municipio, Cartel Escuela, Macetero ventana

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local vfx = require("lib_vfx")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "maps", "sheets", "sheet_arquitectura.aseprite")

local COLS, ROWS, TS = 8, 6, 32
local spr = Sprite(COLS * TS, ROWS * TS, ColorMode.RGB)
spr:loadPalette(palettePath)
local lyr = spr.layers[1]
lyr.name = "arquitectura"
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
local function fillTile(ox, oy, c) lib.rect(img, ox, oy, TS, TS, c) end

local function drawBrickBase(ox, oy)
  fillTile(ox, oy, P.brick)
  trect(ox, oy, 0, 0, 32, 2, P.terracotta)
  trect(ox, oy, 0, 2, 32, 1, P.out_espresso)
  for r = 0, 3 do
    local y0 = 3 + r * 7
    local sh = (r % 2 == 0) and 0 or 8
    trect(ox, oy, 0, y0 + 6, 32, 1, P.timber)
    for b = 0, 1 do
      local bx = (b * 16 + sh) % 32
      trect(ox, oy, bx, y0, 15, 6, ((r + b) % 2 == 0) and P.brick or P.terracotta)
      trect(ox, oy, bx, y0, 15, 1, P.terracotta)
      trect(ox, oy, (bx + 15) % 32, y0, 1, 6, P.timber)
    end
  end
  trect(ox, oy, 0, 28, 32, 3, P.timber)
  trect(ox, oy, 0, 31, 32, 1, P.out_espresso)
end

local function drawWhiteBase(ox, oy)
  fillTile(ox, oy, P.cal)
  trect(ox, oy, 0, 0,  32, 2, P.cream)
  trect(ox, oy, 0, 2,  32, 1, P.sidewalk)
  trect(ox, oy, 0, 22, 32, 1, P.stone_mid)
  trect(ox, oy, 0, 23, 32, 1, P.plaza)
  trect(ox, oy, 0, 24, 32, 7, P.sidewalk)
  trect(ox, oy, 0, 31, 32, 1, P.out_espresso)
end

local function drawPoliceBase(ox, oy)
  fillTile(ox, oy, P.police_mid)
  trect(ox, oy, 0, 0,  32, 2, P.denim)
  trect(ox, oy, 0, 2,  32, 1, P.police_dark)
  trect(ox, oy, 0, 12, 32, 1, P.out_slate)
  trect(ox, oy, 0, 13, 32, 2, P.gold)
  trect(ox, oy, 0, 15, 32, 1, P.amber)
  trect(ox, oy, 0, 16, 32, 1, P.out_slate)
  trect(ox, oy, 0, 22, 32, 9, P.police_dark)
  trect(ox, oy, 0, 31, 32, 1, P.out_slate)
end

local function drawWindow(ox, oy, lit, frameC)
  trect(ox, oy, 7,  6, 18, 15, P.out_espresso)
  trect(ox, oy, 8,  7, 16, 13, frameC or P.wood)
  if lit then
    trect(ox, oy, 10, 9, 12, 9, P.amber)
    trect(ox, oy, 11, 9, 10, 7, P.gold)
    trect(ox, oy, 12, 10, 6, 4, P.cream)
  else
    trect(ox, oy, 10, 9, 12, 9, P.police_dark)
    trect(ox, oy, 11, 10, 4, 4, P.denim)
    tpx(ox, oy, 12, 11, P.holy_sparkle)
  end
  -- Cruz del marco + alfeizar
  trect(ox, oy, 15, 8, 2, 11, frameC or P.wood)
  trect(ox, oy, 9,  13, 14, 2, frameC or P.wood)
  trect(ox, oy, 6,  20, 20, 2, P.out_espresso)
  trect(ox, oy, 7,  20, 18, 1, P.plaza)
end

local function drawOpenDoor(ox, oy, frameC)
  trect(ox, oy, 5,  4, 22, 28, P.out_espresso)
  trect(ox, oy, 6,  5, 20, 27, frameC or P.wood)
  trect(ox, oy, 9,  8, 14, 24, P.out_plum)
  -- Luz calida acogedora desde el interior
  trect(ox, oy, 10, 9, 12, 20, P.timber)
  trect(ox, oy, 11, 24, 10, 8, P.ochre)
  trect(ox, oy, 12, 27, 8,  5, P.gold)
end

-- ============================================================================
-- ROW 0: Ladrillo Visto
-- ============================================================================
do local ox, oy = origin(0, 0); drawBrickBase(ox, oy) end
do local ox, oy = origin(1, 0); drawBrickBase(ox, oy); drawWindow(ox, oy, false, P.timber) end
do local ox, oy = origin(2, 0); drawBrickBase(ox, oy); drawWindow(ox, oy, true,  P.timber) end
do local ox, oy = origin(3, 0); drawBrickBase(ox, oy); drawOpenDoor(ox, oy, P.wood) end
do local ox, oy = origin(4, 0); drawBrickBase(ox, oy); trect(ox, oy, 0, 0, 3, 32, P.out_espresso); trect(ox, oy, 3, 0, 2, 31, P.plaza) end
do local ox, oy = origin(5, 0); drawBrickBase(ox, oy); trect(ox, oy, 29, 0, 3, 32, P.out_espresso); trect(ox, oy, 27, 0, 2, 31, P.plaza) end
-- (6,0) Cartel BAR sobre ladrillo
do
  local ox, oy = origin(6, 0); drawBrickBase(ox, oy)
  trect(ox, oy, 3, 7, 26, 13, P.out_espresso)
  trect(ox, oy, 4, 8, 24, 11, P.timber)
  trect(ox, oy, 5, 9, 22, 9,  P.crimson_dark)
  -- Letras pixel "BAR" en dorado
  trect(ox, oy, 7,  11, 4, 5, P.gold); tpx(ox, oy, 8, 12, P.crimson_dark); tpx(ox, oy, 8, 14, P.crimson_dark)
  trect(ox, oy, 13, 11, 4, 5, P.gold); trect(ox, oy, 14, 12, 2, 1, P.crimson_dark); trect(ox, oy, 14, 14, 2, 2, P.crimson_dark)
  trect(ox, oy, 19, 11, 4, 5, P.gold); tpx(ox, oy, 20, 12, P.crimson_dark); tpx(ox, oy, 20, 14, P.crimson_dark); tpx(ox, oy, 20, 15, P.crimson_dark)
end
-- (7,0) Cartel ALMACEN sobre ladrillo
do
  local ox, oy = origin(7, 0); drawBrickBase(ox, oy)
  trect(ox, oy, 2, 7, 28, 13, P.out_espresso)
  trect(ox, oy, 3, 8, 26, 11, P.cal)
  trect(ox, oy, 4, 9, 24, 9,  P.grass_dark)
  trect(ox, oy, 6, 12, 20, 3, P.gold)
  trect(ox, oy, 8, 13, 16, 1, P.cream)
end

-- ============================================================================
-- ROW 1: Blanco Cal
-- ============================================================================
do local ox, oy = origin(0, 1); drawWhiteBase(ox, oy) end
do local ox, oy = origin(1, 1); drawWhiteBase(ox, oy); drawWindow(ox, oy, false, P.wood) end
do local ox, oy = origin(2, 1); drawWhiteBase(ox, oy); drawWindow(ox, oy, true,  P.wood) end
do local ox, oy = origin(3, 1); drawWhiteBase(ox, oy); drawOpenDoor(ox, oy, P.wood) end
do local ox, oy = origin(4, 1); drawWhiteBase(ox, oy); trect(ox, oy, 0, 0, 3, 32, P.out_espresso); trect(ox, oy, 3, 0, 2, 31, P.cream) end
do local ox, oy = origin(5, 1); drawWhiteBase(ox, oy); trect(ox, oy, 29, 0, 3, 32, P.out_espresso); trect(ox, oy, 27, 0, 2, 31, P.sidewalk) end
-- (6,1) Cruz sanitaria Salita Medica
do
  local ox, oy = origin(6, 1); drawWhiteBase(ox, oy)
  trect(ox, oy, 8,  6,  16, 16, P.out_slate)
  trect(ox, oy, 9,  7,  14, 14, P.cream)
  trect(ox, oy, 14, 9,  4,  10, P.scarlet)
  trect(ox, oy, 11, 12, 10, 4,  P.scarlet)
end
-- (7,1) Puerta arco Iglesia con cruz
do
  local ox, oy = origin(7, 1); drawWhiteBase(ox, oy)
  trect(ox, oy, 4,  6, 24, 26, P.out_espresso)
  trect(ox, oy, 6,  3, 20, 4,  P.out_espresso)
  trect(ox, oy, 6,  7, 20, 25, P.timber)
  trect(ox, oy, 8,  5, 16, 3,  P.timber)
  trect(ox, oy, 9,  10, 14, 22, P.wood)
  trect(ox, oy, 15, 10, 2, 22, P.out_espresso)
  trect(ox, oy, 15, 4,  2, 6,  P.gold)
  trect(ox, oy, 13, 6,  6, 2,  P.gold)
end

-- ============================================================================
-- ROW 2: Comisaria + Madera Galpon/Estacion + Muro Piedra Cementerio
-- ============================================================================
do local ox, oy = origin(0, 2); drawPoliceBase(ox, oy) end
do local ox, oy = origin(1, 2); drawPoliceBase(ox, oy); drawWindow(ox, oy, false, P.out_slate) end
do local ox, oy = origin(2, 2); drawPoliceBase(ox, oy); drawWindow(ox, oy, true,  P.out_slate) end
do
  local ox, oy = origin(3, 2); drawPoliceBase(ox, oy); drawOpenDoor(ox, oy, P.police_dark)
  trect(ox, oy, 14, 2, 4, 4, P.gold); trect(ox, oy, 15, 3, 2, 2, P.cream)
end
-- (4,2) Pared madera rustica (galpon/estacion)
local function drawWoodWall(ox, oy)
  fillTile(ox, oy, P.wood)
  for x = 0, 31, 8 do
    trect(ox, oy, x, 0, 7, 30, (x % 16 == 0) and P.wood or P.tierra)
    trect(ox, oy, x, 0, 1, 30, P.ochre)
    trect(ox, oy, x + 7, 0, 1, 30, P.timber)
  end
  trect(ox, oy, 0, 0,  32, 2, P.timber)
  trect(ox, oy, 0, 29, 32, 3, P.out_espresso)
end
do local ox, oy = origin(4, 2); drawWoodWall(ox, oy) end
do local ox, oy = origin(5, 2); drawWoodWall(ox, oy); drawWindow(ox, oy, false, P.out_espresso) end
-- (6,2) Porton corredizo galpon
do
  local ox, oy = origin(6, 2); drawWoodWall(ox, oy)
  trect(ox, oy, 2, 3, 28, 29, P.out_espresso)
  trect(ox, oy, 3, 4, 26, 28, P.stone_dark)
  for x = 5, 27, 4 do trect(ox, oy, x, 5, 2, 26, P.stone_mid) end
  trect(ox, oy, 2, 3, 28, 3, P.out_slate) -- riel superior
  trect(ox, oy, 14, 16, 4, 6, P.gold)     -- manija
end
-- (7,2) Muro piedra cementerio
do
  local ox, oy = origin(7, 2)
  fillTile(ox, oy, P.stone_dark)
  trect(ox, oy, 0, 0, 32, 3, P.plaza)
  trect(ox, oy, 0, 3, 32, 1, P.out_slate)
  for r = 0, 2 do
    local y0 = 4 + r * 9
    local sh = (r % 2 == 0) and 0 or 7
    for c = 0, 2 do
      local bx = (c * 11 + sh) % 32
      trect(ox, oy, bx, y0, 10, 8, ((r + c) % 2 == 0) and P.stone_mid or P.sidewalk)
      trect(ox, oy, bx, y0, 10, 1, P.plaza)
      trect(ox, oy, bx, y0 + 7, 10, 1, P.out_slate)
    end
  end
  trect(ox, oy, 0, 30, 32, 2, P.out_slate)
end

-- ============================================================================
-- ROW 3: Techos Terracota (4 tiles) + Techos Chapa Zinc (4 tiles)
-- ============================================================================
local function drawTerraRoof(ox, oy)
  fillTile(ox, oy, P.brick)
  for row = 0, 3 do
    local y0 = row * 8
    local sh = (row % 2 == 0) and 0 or 4
    trect(ox, oy, 0, y0,     32, 2, P.terracotta)
    trect(ox, oy, 0, y0 + 2, 32, 4, P.brick)
    trect(ox, oy, 0, y0 + 6, 32, 1, P.timber)
    trect(ox, oy, 0, y0 + 7, 32, 1, P.out_espresso)
    for x = 0, 31, 8 do
      local sx = (x + sh) % 32
      trect(ox, oy, sx, y0, 1, 7, P.timber)
      tpx(ox, oy, (sx + 2) % 32, y0 + 1, P.ochre)
    end
  end
end
do local ox, oy = origin(0, 3); drawTerraRoof(ox, oy) end
do local ox, oy = origin(1, 3); drawTerraRoof(ox, oy); trect(ox, oy, 0, 0, 32, 5, P.terracotta); trect(ox, oy, 0, 1, 32, 2, P.ochre); trect(ox, oy, 0, 5, 32, 2, P.out_espresso) end
do local ox, oy = origin(2, 3); drawTerraRoof(ox, oy); trect(ox, oy, 0, 27, 32, 4, P.timber); trect(ox, oy, 0, 31, 32, 1, P.out_espresso) end
do local ox, oy = origin(3, 3); drawTerraRoof(ox, oy); trect(ox, oy, 0, 0, 3, 32, P.ochre); trect(ox, oy, 29, 0, 3, 32, P.out_espresso) end

local function drawZincRoof(ox, oy)
  fillTile(ox, oy, P.stone_dark)
  for x = 0, 31, 4 do
    trect(ox, oy, x,     0, 1, 32, P.sidewalk)
    trect(ox, oy, x + 1, 0, 1, 32, P.stone_mid)
    trect(ox, oy, x + 2, 0, 1, 32, P.stone_dark)
    trect(ox, oy, x + 3, 0, 1, 32, P.out_slate)
  end
  trect(ox, oy, 0, 15, 32, 1, P.out_slate)
end
do local ox, oy = origin(4, 3); drawZincRoof(ox, oy) end
do local ox, oy = origin(5, 3); drawZincRoof(ox, oy); trect(ox, oy, 0, 0, 32, 4, P.plaza); trect(ox, oy, 0, 4, 32, 2, P.out_slate) end
do local ox, oy = origin(6, 3); drawZincRoof(ox, oy); trect(ox, oy, 0, 28, 32, 4, P.out_slate) end
do local ox, oy = origin(7, 3); drawZincRoof(ox, oy); trect(ox, oy, 0, 0, 3, 32, P.cal); trect(ox, oy, 29, 0, 3, 32, P.out_slate) end

-- ============================================================================
-- ROW 4: Techo Iglesia (izq, centro, der, campanario+cruz) + Pizarra (3) + Comisaria
-- ============================================================================
local function drawChurchRoof(ox, oy)
  fillTile(ox, oy, P.fur_mid)
  for row = 0, 3 do
    local y0 = row * 8
    trect(ox, oy, 0, y0, 32, 2, P.fur_light)
    trect(ox, oy, 0, y0 + 2, 32, 4, P.fur_mid)
    trect(ox, oy, 0, y0 + 6, 32, 2, P.out_plum)
    for x = (row % 2) * 4, 31, 8 do trect(ox, oy, x, y0, 1, 7, P.fur_dark) end
  end
end
do local ox, oy = origin(0, 4); drawChurchRoof(ox, oy); trect(ox, oy, 0, 0, 4, 32, P.fur_hi) end
do local ox, oy = origin(1, 4); drawChurchRoof(ox, oy) end
do local ox, oy = origin(2, 4); drawChurchRoof(ox, oy); trect(ox, oy, 28, 0, 4, 32, P.out_plum) end
-- (3,4) Campanario de Iglesia con cruz dorada!
do
  local ox, oy = origin(3, 4); drawChurchRoof(ox, oy)
  trect(ox, oy, 8,  8, 16, 22, P.out_espresso)
  trect(ox, oy, 9,  9, 14, 20, P.cal)
  trect(ox, oy, 12, 13, 8, 12, P.out_plum)
  trect(ox, oy, 14, 16, 4, 6,  P.gold) -- campana dorada!
  trect(ox, oy, 15, 1,  2, 8,  P.gold) -- cruz superior
  trect(ox, oy, 12, 3,  8, 2,  P.gold)
end
-- (4..6, 4) Techo pizarra institucional (centro, cumbrera, alero)
local function drawSlateRoof(ox, oy)
  fillTile(ox, oy, P.stone_dark)
  for row = 0, 3 do
    local y0 = row * 8
    trect(ox, oy, 0, y0, 32, 2, P.stone_mid)
    trect(ox, oy, 0, y0 + 2, 32, 4, P.stone_dark)
    trect(ox, oy, 0, y0 + 6, 32, 2, P.out_slate)
    for x = (row % 2) * 4, 31, 8 do trect(ox, oy, x, y0, 1, 7, P.out_slate) end
  end
end
do local ox, oy = origin(4, 4); drawSlateRoof(ox, oy) end
do local ox, oy = origin(5, 4); drawSlateRoof(ox, oy); trect(ox, oy, 0, 0, 32, 4, P.sidewalk); trect(ox, oy, 0, 4, 32, 2, P.out_slate) end
do local ox, oy = origin(6, 4); drawSlateRoof(ox, oy); trect(ox, oy, 0, 28, 32, 4, P.out_slate) end
-- (7,4) Techo Comisaria azul
do
  local ox, oy = origin(7, 4)
  fillTile(ox, oy, P.police_dark)
  for row = 0, 3 do
    local y0 = row * 8
    trect(ox, oy, 0, y0, 32, 2, P.police_mid)
    trect(ox, oy, 0, y0 + 2, 32, 4, P.police_dark)
    trect(ox, oy, 0, y0 + 6, 32, 2, P.out_slate)
  end
end

-- ============================================================================
-- ROW 5: Toldos rayados (Bar/Almacen/Club) + Reloj Estacion + Carteles + Macetero
-- ============================================================================
local function drawAwning(ox, oy, c1, c2, edgeL, edgeR)
  trect(ox, oy, 0, 4, 32, 22, P.out_espresso)
  for x = 0, 31, 8 do
    trect(ox, oy, x,     5, 4, 18, c1)
    trect(ox, oy, x + 4, 5, 4, 18, c2)
    -- Borde festoneado abajo
    trect(ox, oy, x + 1, 23, 2, 3, c1)
    trect(ox, oy, x + 5, 23, 2, 3, c2)
  end
  trect(ox, oy, 0, 5, 32, 2, P.cream)
  if edgeL then trect(ox, oy, 0, 4, 2, 22, P.out_espresso) end
  if edgeR then trect(ox, oy, 30, 4, 2, 22, P.out_espresso) end
end
drawAwning(0,  160, P.crimson, P.cal, true,  false)
drawAwning(32, 160, P.crimson, P.cal, false, false)
drawAwning(64, 160, P.crimson, P.cal, false, true)
drawAwning(96, 160, P.grass_dark, P.cal, false, false)

-- (4,5) Reloj Estacion de Tren
do
  local ox, oy = origin(4, 5)
  vfx.disc(img, ox + 15.5, oy + 15.5, 12.5, P.out_espresso)
  vfx.disc(img, ox + 15.5, oy + 15.5, 11.0, P.gold)
  vfx.disc(img, ox + 15.5, oy + 15.5, 9.0,  P.cream)
  trect(ox, oy, 15, 9,  2, 7, P.out_plum)
  trect(ox, oy, 15, 15, 6, 2, P.out_plum)
  tpx(ox, oy, 15, 7, P.crimson); tpx(ox, oy, 15, 23, P.crimson)
  tpx(ox, oy, 7, 15, P.crimson); tpx(ox, oy, 23, 15, P.crimson)
end
-- (5,5) Letrero MUNICIPIO (celeste/blanco/dorado)
do
  local ox, oy = origin(5, 5)
  trect(ox, oy, 2, 8,  28, 16, P.out_slate)
  trect(ox, oy, 3, 9,  26, 14, P.cal)
  trect(ox, oy, 4, 10, 24, 3,  P.holy_cyan)
  trect(ox, oy, 4, 19, 24, 3,  P.holy_cyan)
  trect(ox, oy, 13, 13, 6, 6,  P.gold)
  trect(ox, oy, 6,  15, 5, 2,  P.police_dark)
  trect(ox, oy, 21, 15, 5, 2,  P.police_dark)
end
-- (6,5) Letrero ESCUELA
do
  local ox, oy = origin(6, 5)
  trect(ox, oy, 2, 8,  28, 16, P.out_espresso)
  trect(ox, oy, 3, 9,  26, 14, P.wood)
  trect(ox, oy, 5, 11, 22, 10, P.cal)
  trect(ox, oy, 7, 13, 18, 2,  P.police_dark)
  trect(ox, oy, 9, 17, 14, 2,  P.holy_cyan)
end
-- (7,5) Macetero de ventana con flores
do
  local ox, oy = origin(7, 5)
  trect(ox, oy, 4, 16, 24, 11, P.out_espresso)
  trect(ox, oy, 5, 17, 22, 9,  P.brick)
  trect(ox, oy, 5, 17, 22, 2,  P.terracotta)
  trect(ox, oy, 5, 11, 22, 6,  P.grass_dark)
  trect(ox, oy, 7, 10, 18, 4,  P.grass_mid)
  for _, fx in ipairs({8, 13, 18, 23}) do
    trect(ox, oy, fx, 9, 3, 3, (fx % 2 == 0) and P.scarlet or P.gold)
    tpx(ox, oy, fx + 1, 10, P.cream)
  end
end

spr:newCel(lyr, 1, img, Point(0, 0))
spr:saveAs(outPath)
print("OK sheet: " .. outPath)
