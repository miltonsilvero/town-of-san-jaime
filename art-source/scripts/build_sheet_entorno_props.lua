-- build_sheet_entorno_props.lua
-- Prioridad 2.1: /art-source/maps/sheets/sheet_entorno_props.aseprite -> /public/assets/maps/sheets/sheet_entorno_props.png
-- Grilla modular 32x32 (fondo 100% transparente): 8 cols x 6 filas (256x192 px, 48 tiles)
-- Incluye: arbol frondoso 64x64, lapacho rosado 64x64, lapacho amarillo 64x64, cipres 32x64,
-- arbustos, fuente colonial 64x64, faroles (dia/noche/pared), bancos, tacho, cartel, mastil + bandera argentina,
-- cantero, leña, cajones, banco suplentes, rejas + porton, 3 lapidas, altar, 4 umbrales de puerta N/S/O/E, placa policial, arco rugby.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local vfx = require("lib_vfx")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "maps", "sheets", "sheet_entorno_props.aseprite")

local COLS, ROWS, TS = 8, 6, 32
local spr = Sprite(COLS * TS, ROWS * TS, ColorMode.RGB)
spr:loadPalette(palettePath)
local lyr = spr.layers[1]
lyr.name = "entorno_props"
local img = Image(spr.spec)

local function origin(col, row) return col * TS, row * TS end

local function ppx(x, y, c)
  if x < 0 or x >= img.width or y < 0 or y >= img.height then return end
  vfx.blendPx(img, x, y, c)
end

local function prect(x, y, w, h, c)
  for py = y, y + h - 1 do
    for px = x, x + w - 1 do ppx(px, py, c) end
  end
end

local function pdisc(cx, cy, r, c)
  vfx.disc(img, cx, cy, r, c)
end

-- Helper: arbol frondoso 64x64 (2x2 tiles) en esquina (ox, oy)
local function drawBigTree(ox, oy, cOut, cDark, cMid, cHi, flowerCol, flowerHi)
  -- Sombra en la base (y=53..61)
  for py = oy + 52, oy + 61 do
    for px = ox + 12, ox + 51 do
      local dx = (px - (ox + 31.5)) / 19.0
      local dy = (py - (oy + 56.5)) / 4.8
      if dx*dx + dy*dy <= 1.0 then ppx(px, py, vfx.alpha(P.shadow, 100)) end
    end
  end
  -- Tronco robusto (colision en la fila inferior)
  prect(ox + 26, oy + 36, 12, 22, P.out_espresso)
  prect(ox + 27, oy + 36, 10, 21, P.timber)
  prect(ox + 28, oy + 37, 4,  19, P.wood)
  prect(ox + 29, oy + 39, 1,  15, P.tierra)
  prect(ox + 23, oy + 54, 4,  4,  P.out_espresso); prect(ox + 24, oy + 55, 3, 2, P.wood)
  prect(ox + 37, oy + 54, 4,  4,  P.out_espresso); prect(ox + 37, oy + 55, 3, 2, P.timber)

  -- Copa frondosa 2x2 en racimos organicos
  local cx, cy = ox + 31.5, oy + 24.5
  pdisc(cx,      cy + 2,  24.0, cOut)
  pdisc(cx - 12, cy + 5,  14.5, cOut)
  pdisc(cx + 12, cy + 5,  14.5, cOut)
  pdisc(cx,      cy - 8,  15.5, cOut)

  pdisc(cx,      cy + 2,  22.5, cDark)
  pdisc(cx - 12, cy + 5,  13.2, cDark)
  pdisc(cx + 12, cy + 5,  13.2, cDark)
  pdisc(cx,      cy - 8,  14.2, cDark)

  pdisc(cx - 6,  cy - 2,  16.5, cMid)
  pdisc(cx + 9,  cy - 1,  13.0, cMid)
  pdisc(cx - 11, cy + 4,  9.5,  cMid)
  pdisc(cx,      cy - 10, 11.5, cMid)

  pdisc(cx - 9,  cy - 8,  9.5,  cHi)
  pdisc(cx + 5,  cy - 9,  7.5,  cHi)
  pdisc(cx - 14, cy + 1,  5.5,  cHi)

  if flowerCol then
    -- Racimos de flores de lapacho (rosado/terracota o dorado!)
    local clusters = {
      {-14,-6},{-6,-13},{6,-11},{14,-3},{-10,4},{2,-2},{10,6},{-2,8},{-16,2},{15,4},
    }
    for _, cl in ipairs(clusters) do
      pdisc(cx + cl[1], cy + cl[2], 3.2, flowerCol)
      pdisc(cx + cl[1] - 0.8, cy + cl[2] - 0.8, 1.5, flowerHi)
    end
  end
end

-- ============================================================================
-- ROWS 0-1: 3 Arboles 64x64 + Cipres 32x64 + Arbusto + Cerco vivo
-- ============================================================================
-- (0..1, 0..1) Arbol frondoso de plaza
drawBigTree(0, 0, P.out_pine, P.foliage, P.grass_dark, P.grass_mid, nil, nil)
pdisc(22, 16, 4.5, P.grass_hi); pdisc(36, 15, 3.5, P.grass_hi)

-- (2..3, 0..1) Lapacho rosado/terracota en flor
drawBigTree(64, 0, P.out_espresso, P.brick, P.terracotta, P.ochre, P.scarlet, P.skin_hi)

-- (4..5, 0..1) Lapacho amarillo/dorado en flor
drawBigTree(128, 0, P.out_espresso, P.tierra, P.amber, P.gold, P.gold, P.cream)

-- (6, 0..1) Cipres de cementerio (32x64)
do
  local ox, oy = origin(6, 0)
  pdisc(ox + 15.5, oy + 58, 7.5, vfx.alpha(P.shadow, 105))
  prect(ox + 13, oy + 49, 6, 10, P.out_espresso)
  prect(ox + 14, oy + 50, 4, 8,  P.timber)
  -- Silueta conica alta y oscura
  for y = 4, 50 do
    local t = (y - 4) / 46.0
    local halfW = math.max(1.0, math.sin(t * math.pi * 0.88) * 10.5)
    local x0 = math.floor(15.5 - halfW)
    local x1 = math.ceil(15.5 + halfW)
    for x = x0, x1 do
      local col
      if x == x0 or x == x1 or y == 4 or y == 50 then col = P.out_pine
      elseif x < 14 then col = P.grass_dark
      elseif x > 18 then col = P.out_pine
      else col = P.foliage end
      ppx(ox + x, oy + y, col)
    end
  end
  ppx(ox + 13, oy + 14, P.grass_mid); ppx(ox + 12, oy + 24, P.grass_mid); ppx(ox + 13, oy + 36, P.grass_mid)
end

-- (7, 0) Arbusto frondoso
do
  local ox, oy = origin(7, 0)
  pdisc(ox + 15.5, oy + 25.5, 11.0, vfx.alpha(P.shadow, 95))
  pdisc(ox + 15.5, oy + 18.0, 11.5, P.out_pine)
  pdisc(ox + 15.5, oy + 18.0, 10.2, P.foliage)
  pdisc(ox + 12.0, oy + 15.5, 6.8,  P.grass_dark)
  pdisc(ox + 19.5, oy + 16.5, 6.2,  P.grass_dark)
  pdisc(ox + 12.0, oy + 13.5, 4.2,  P.grass_mid)
  ppx(ox + 10, oy + 12, P.grass_hi); ppx(ox + 19, oy + 14, P.grass_hi)
  ppx(ox + 14, oy + 18, P.scarlet);  ppx(ox + 21, oy + 19, P.gold)
end

-- (7, 1) Cerco vivo horizontal
do
  local ox, oy = origin(7, 1)
  prect(ox, oy + 24, 32, 4, vfx.alpha(P.shadow, 95))
  prect(ox, oy + 7,  32, 19, P.out_pine)
  prect(ox, oy + 8,  32, 17, P.foliage)
  prect(ox, oy + 8,  32, 7,  P.grass_dark)
  prect(ox, oy + 8,  32, 3,  P.grass_mid)
  for x = 3, 29, 6 do
    ppx(ox + x, oy + 9, P.grass_hi)
    ppx(ox + x + 2, oy + 15, P.grass_dark)
  end
end

-- ============================================================================
-- ROWS 2-3: Fuente 64x64 + Faroles + Mobiliario Urbano + Mastil Bandera
-- ============================================================================
-- (0..1, 2..3) Fuente colonial 64x64
do
  local ox, oy = origin(0, 2)
  local cx, cy = ox + 31.5, oy + 31.5
  pdisc(cx, cy + 2, 29.0, vfx.alpha(P.shadow, 95))
  pdisc(cx, cy, 28.0, P.out_slate)
  pdisc(cx, cy, 26.8, P.sidewalk)
  pdisc(cx, cy, 25.0, P.plaza)
  pdisc(cx, cy, 22.0, P.out_slate)
  pdisc(cx, cy, 21.0, P.police_mid)
  pdisc(cx, cy, 19.5, P.denim)
  pdisc(cx, cy, 17.5, P.holy_cyan)
  -- Reflejos en el agua
  prect(ox + 18, oy + 20, 12, 2, P.holy_sparkle)
  prect(ox + 34, oy + 42, 11, 2, P.holy_sparkle)
  -- Pedestal central de piedra tallada
  pdisc(cx, cy, 8.5, P.out_slate)
  pdisc(cx, cy, 7.2, P.stone_mid)
  pdisc(cx, cy - 1, 5.2, P.plaza)
  pdisc(cx, cy - 2, 3.0, P.cal)
  pdisc(cx, cy - 2, 1.5, P.cream)
end

-- (2, 2) Farol colonial apagado (dia)
do
  local ox, oy = origin(2, 2)
  pdisc(ox + 15.5, oy + 29, 5.0, vfx.alpha(P.shadow, 95))
  prect(ox + 13, oy + 12, 6, 18, P.out_slate)
  prect(ox + 14, oy + 13, 4, 16, P.stone_dark)
  prect(ox + 14, oy + 13, 1, 16, P.sidewalk)
  prect(ox + 11, oy + 27, 10, 3, P.out_slate)
  prect(ox + 11, oy + 2, 10, 3, P.out_slate)
  prect(ox + 10, oy + 5, 12, 8, P.out_slate)
  prect(ox + 11, oy + 6, 10, 6, P.denim)
  prect(ox + 12, oy + 6, 4,  5, P.holy_sparkle)
  prect(ox + 15, oy + 5, 2,  8, P.out_slate)
end
-- (3, 2) Farol colonial encendido (noche)
do
  local ox, oy = origin(3, 2)
  pdisc(ox + 15.5, oy + 29, 5.0, vfx.alpha(P.shadow, 95))
  prect(ox + 13, oy + 12, 6, 18, P.out_slate)
  prect(ox + 14, oy + 13, 4, 16, P.stone_dark)
  pdisc(ox + 15.5, oy + 8.5, 9.0, vfx.alpha(P.amber, 65))
  prect(ox + 11, oy + 2, 10, 3, P.out_slate)
  prect(ox + 10, oy + 5, 12, 8, P.out_slate)
  prect(ox + 11, oy + 6, 10, 6, P.amber)
  prect(ox + 12, oy + 6, 8,  5, P.gold)
  prect(ox + 14, oy + 7, 4,  3, P.cream)
end
-- (4, 2) Farolito de pared junto a puertas
do
  local ox, oy = origin(4, 2)
  pdisc(ox + 15.5, oy + 15.5, 8.5, vfx.alpha(P.amber, 65))
  prect(ox + 12, oy + 8,  8, 12, P.out_slate)
  prect(ox + 13, oy + 9,  6, 10, P.amber)
  prect(ox + 14, oy + 10, 4, 7,  P.gold)
  prect(ox + 15, oy + 11, 2, 4,  P.cream)
  prect(ox + 10, oy + 7,  12, 2, P.out_slate)
  prect(ox + 14, oy + 20, 4, 4,  P.out_slate)
end
-- (5, 2) Banco de plaza
do
  local ox, oy = origin(5, 2)
  prect(ox + 4, oy + 24, 24, 4, vfx.alpha(P.shadow, 95))
  prect(ox + 5, oy + 19, 3, 8, P.out_slate); prect(ox + 24, oy + 19, 3, 8, P.out_slate)
  prect(ox + 3, oy + 8,  26, 5, P.out_espresso); prect(ox + 4, oy + 9, 24, 3, P.tierra); prect(ox + 4, oy + 9, 24, 1, P.ochre)
  prect(ox + 3, oy + 14, 26, 6, P.out_espresso); prect(ox + 4, oy + 15, 24, 4, P.wood);  prect(ox + 4, oy + 15, 24, 2, P.ochre)
end
-- (6, 2) Tacho de basura urbano
do
  local ox, oy = origin(6, 2)
  pdisc(ox + 15.5, oy + 27, 6.0, vfx.alpha(P.shadow, 95))
  prect(ox + 10, oy + 10, 12, 18, P.out_slate)
  prect(ox + 11, oy + 11, 10, 16, P.stone_dark)
  prect(ox + 11, oy + 11, 3,  16, P.stone_mid)
  prect(ox + 9,  oy + 9,  14, 3,  P.out_slate)
  prect(ox + 10, oy + 10, 12, 1,  P.sidewalk)
  prect(ox + 13, oy + 14, 1,  10, P.out_slate)
  prect(ox + 18, oy + 14, 1,  10, P.out_slate)
end
-- (7, 2) Cartel de calle (San Jaime)
do
  local ox, oy = origin(7, 2)
  pdisc(ox + 15.5, oy + 28, 4.5, vfx.alpha(P.shadow, 95))
  prect(ox + 14, oy + 6, 4, 23, P.out_espresso)
  prect(ox + 15, oy + 7, 2, 21, P.wood)
  prect(ox + 5,  oy + 7, 22, 8, P.out_slate)
  prect(ox + 6,  oy + 8, 20, 6, P.police_dark)
  prect(ox + 7,  oy + 9, 18, 4, P.cal)
  prect(ox + 9,  oy + 10, 14, 2, P.police_dark)
end

-- (2, 3) Mastil base + (3, 3) Mastil con bandera argentina
do
  local ox, oy = origin(2, 3)
  pdisc(ox + 15.5, oy + 27, 8.0, vfx.alpha(P.shadow, 95))
  prect(ox + 9,  oy + 22, 14, 7, P.out_slate)
  prect(ox + 10, oy + 23, 12, 5, P.plaza)
  prect(ox + 14, oy + 0,  4, 24, P.out_slate)
  prect(ox + 15, oy + 0,  2, 24, P.cal)
end
do
  local ox, oy = origin(3, 3)
  prect(ox + 6,  oy + 3, 4, 29, P.out_slate)
  prect(ox + 7,  oy + 4, 2, 28, P.cal)
  pdisc(ox + 7.5, oy + 3, 2.0, P.gold)
  -- Bandera argentina flameando
  prect(ox + 10, oy + 5,  19, 13, P.out_slate)
  prect(ox + 11, oy + 6,  17, 4,  P.holy_cyan)
  prect(ox + 11, oy + 10, 17, 3,  P.cream)
  prect(ox + 11, oy + 13, 17, 4,  P.holy_cyan)
  prect(ox + 18, oy + 10, 3,  3,  P.gold) -- Sol de Mayo
end
-- (4, 3) Cantero con flores
do
  local ox, oy = origin(4, 3)
  prect(ox + 2, oy + 6,  28, 22, P.out_espresso)
  prect(ox + 3, oy + 7,  26, 20, P.brick)
  prect(ox + 5, oy + 9,  22, 16, P.timber)
  prect(ox + 6, oy + 10, 20, 14, P.grass_dark)
  local fls = {{9,13,P.terracotta},{16,12,P.gold},{22,14,P.holy_cyan},{12,20,P.scarlet},{20,20,P.cal}}
  for _, f in ipairs(fls) do
    ppx(ox+f[1]-1, oy+f[2], f[3]); ppx(ox+f[1]+1, oy+f[2], f[3])
    ppx(ox+f[1], oy+f[2]-1, f[3]); ppx(ox+f[1], oy+f[2]+1, f[3])
    ppx(ox+f[1], oy+f[2], P.cream)
  end
end
-- (5, 3) Pila de leña
do
  local ox, oy = origin(5, 3)
  prect(ox + 4, oy + 23, 24, 5, vfx.alpha(P.shadow, 95))
  local logs = {{5,17},{12,17},{19,17},{8,12},{15,12},{12,7}}
  for _, lg in ipairs(logs) do
    prect(ox + lg[1], oy + lg[2], 8, 6, P.out_espresso)
    prect(ox + lg[1]+1, oy + lg[2]+1, 6, 4, P.wood)
    prect(ox + lg[1]+1, oy + lg[2]+1, 2, 4, P.ochre)
  end
end
-- (6, 3) Cajones de almacen/vereda
do
  local ox, oy = origin(6, 3)
  prect(ox + 4, oy + 24, 24, 4, vfx.alpha(P.shadow, 95))
  prect(ox + 3, oy + 11, 13, 15, P.out_espresso)
  prect(ox + 4, oy + 12, 11, 13, P.ochre)
  prect(ox + 5, oy + 13, 9,  5,  P.terracotta) -- fruta/verdura
  prect(ox + 16, oy + 14, 13, 12, P.out_espresso)
  prect(ox + 17, oy + 15, 11, 10, P.tierra)
  prect(ox + 18, oy + 16, 9,  4,  P.grass_hi)
end
-- (7, 3) Banco de suplentes rugby
do
  local ox, oy = origin(7, 3)
  prect(ox + 2, oy + 22, 28, 4, vfx.alpha(P.shadow, 95))
  prect(ox + 2, oy + 13, 28, 7, P.out_slate)
  prect(ox + 3, oy + 14, 26, 5, P.cal)
  prect(ox + 3, oy + 14, 26, 2, P.cream)
  prect(ox + 5, oy + 20, 3, 5, P.out_slate); prect(ox + 24, oy + 20, 3, 5, P.out_slate)
end

-- ============================================================================
-- ROW 4: Cementerio (rejas H/V/esquina/porton, 3 lapidas, pedestal altar)
-- ============================================================================
-- (0,4) Reja H
do
  local ox, oy = origin(0, 4)
  prect(ox, oy + 10, 32, 3, P.out_slate); prect(ox, oy + 11, 32, 1, P.stone_mid)
  prect(ox, oy + 23, 32, 3, P.out_slate); prect(ox, oy + 24, 32, 1, P.stone_mid)
  for _, bx in ipairs({3,11,19,27}) do
    prect(ox+bx, oy+4, 3, 26, P.out_slate); prect(ox+bx+1, oy+5, 1, 24, P.sidewalk)
    ppx(ox+bx+1, oy+2, P.out_slate); ppx(ox+bx+1, oy+3, P.cal)
  end
end
-- (1,4) Reja V
do
  local ox, oy = origin(1, 4)
  prect(ox + 13, oy, 6, 32, P.out_slate)
  prect(ox + 14, oy, 4, 32, P.stone_dark)
  prect(ox + 15, oy, 1, 32, P.sidewalk)
  for y = 4, 28, 8 do prect(ox + 12, oy + y, 8, 2, P.out_slate) end
end
-- (2,4) Reja esquina con pilar de piedra
do
  local ox, oy = origin(2, 4)
  prect(ox + 10, oy + 8, 12, 22, P.out_slate)
  prect(ox + 11, oy + 9, 10, 20, P.stone_mid)
  prect(ox + 9,  oy + 6, 14, 4,  P.out_slate)
  prect(ox + 10, oy + 7, 12, 2,  P.plaza)
  prect(ox + 22, oy + 12, 10, 3, P.out_slate)
  prect(ox + 22, oy + 23, 10, 3, P.out_slate)
end
-- (3,4) Porton abierto cementerio (arcos hierro laterales)
do
  local ox, oy = origin(3, 4)
  prect(ox + 0,  oy + 4, 7, 26, P.out_slate); prect(ox + 1,  oy + 5, 5, 24, P.stone_dark)
  prect(ox + 25, oy + 4, 7, 26, P.out_slate); prect(ox + 26, oy + 5, 5, 24, P.stone_dark)
  prect(ox + 2,  oy + 2, 28, 4, P.out_slate); prect(ox + 4,  oy + 3, 24, 2, P.stone_mid)
end
-- (4,4) Lapida 1: cruz clasica
do
  local ox, oy = origin(4, 4)
  pdisc(ox + 15.5, oy + 26, 8.0, vfx.alpha(P.shadow, 95))
  prect(ox + 8,  oy + 23, 16, 4, P.out_slate); prect(ox + 9, oy + 24, 14, 2, P.stone_mid)
  prect(ox + 13, oy + 4,  6, 20, P.out_slate); prect(ox + 14, oy + 5, 4, 18, P.sidewalk)
  prect(ox + 7,  oy + 9,  18, 6, P.out_slate); prect(ox + 8,  oy + 10, 16, 4, P.sidewalk)
  prect(ox + 8,  oy + 10, 16, 1, P.cal)
end
-- (5,4) Lapida 2: monolito redondeado
do
  local ox, oy = origin(5, 4)
  pdisc(ox + 15.5, oy + 26, 8.0, vfx.alpha(P.shadow, 95))
  prect(ox + 9,  oy + 7, 14, 19, P.out_slate); prect(ox + 11, oy + 5, 10, 3, P.out_slate)
  prect(ox + 10, oy + 8, 12, 17, P.stone_mid); prect(ox + 12, oy + 6, 8, 2, P.plaza)
  prect(ox + 15, oy + 10, 2, 9, P.stone_dark); prect(ox + 12, oy + 13, 8, 2, P.stone_dark)
end
-- (6,4) Lapida 3: panteon chico familiar
do
  local ox, oy = origin(6, 4)
  prect(ox + 3, oy + 25, 26, 4, vfx.alpha(P.shadow, 95))
  prect(ox + 4, oy + 8,  24, 19, P.out_slate)
  prect(ox + 5, oy + 9,  22, 17, P.plaza)
  prect(ox + 3, oy + 5,  26, 4,  P.out_slate); prect(ox + 5, oy + 6, 22, 2, P.cal)
  prect(ox + 11, oy + 14, 10, 12, P.out_slate); prect(ox + 12, oy + 15, 8, 11, P.stone_dark)
  prect(ox + 15, oy + 9, 2, 4, P.stone_dark)
end
-- (7,4) Pedestal altar Umbanda
do
  local ox, oy = origin(7, 4)
  prect(ox + 3, oy + 5,  26, 22, P.out_slate)
  prect(ox + 4, oy + 6,  24, 20, P.stone_dark)
  prect(ox + 5, oy + 7,  22, 16, P.stone_mid)
  prect(ox + 8, oy + 9,  16, 12, P.crimson_dark)
  prect(ox + 9, oy + 10, 14, 10, P.crimson)
end

-- ============================================================================
-- ROW 5: 4 Umbrales luminosos de puerta (S/N/O/E) + Marco + Placa Policial + Arco Rugby (2 tiles)
-- ============================================================================
local function drawDoorMat(ox, oy, arrowDir)
  prect(ox,     oy,     32, 32, P.out_espresso)
  prect(ox + 1, oy + 1, 30, 30, P.gold)
  prect(ox + 3, oy + 3, 26, 26, P.wood)
  prect(ox + 5, oy + 5, 22, 22, P.tierra)
  -- Flecha luminosa clara indicando entrada
  if arrowDir == "up" then
    prect(ox + 14, oy + 8, 4, 14, P.cream)
    prect(ox + 10, oy + 11, 12, 3, P.gold); prect(ox + 12, oy + 9, 8, 3, P.cream)
  elseif arrowDir == "down" then
    prect(ox + 14, oy + 10, 4, 14, P.cream)
    prect(ox + 10, oy + 18, 12, 3, P.gold); prect(ox + 12, oy + 20, 8, 3, P.cream)
  elseif arrowDir == "right" then
    prect(ox + 8,  oy + 14, 14, 4, P.cream)
    prect(ox + 18, oy + 10, 3, 12, P.gold); prect(ox + 20, oy + 12, 3, 8, P.cream)
  elseif arrowDir == "left" then
    prect(ox + 10, oy + 14, 14, 4, P.cream)
    prect(ox + 11, oy + 10, 3, 12, P.gold); prect(ox + 9,  oy + 12, 3, 8, P.cream)
  end
end
drawDoorMat(0,  160, "up")    -- (0,5) entrada sur (entra hacia arriba)
drawDoorMat(32, 160, "down")  -- (1,5) entrada norte
drawDoorMat(64, 160, "right") -- (2,5) entrada oeste
drawDoorMat(96, 160, "left")  -- (3,5) entrada este

-- (4,5) Marco de puerta abierto con escalon
do
  local ox, oy = origin(4, 5)
  prect(ox + 2,  oy + 0,  5, 28, P.out_espresso); prect(ox + 3,  oy + 1, 3, 26, P.wood)
  prect(ox + 25, oy + 0,  5, 28, P.out_espresso); prect(ox + 26, oy + 1, 3, 26, P.wood)
  prect(ox + 2,  oy + 0,  28, 5, P.out_espresso); prect(ox + 3,  oy + 1, 26, 3, P.ochre)
  prect(ox + 3,  oy + 26, 26, 5, P.out_slate);    prect(ox + 4,  oy + 27, 24, 3, P.plaza)
end
-- (5,5) Placa policial azul/dorada de Comisaria
do
  local ox, oy = origin(5, 5)
  prect(ox + 6,  oy + 6,  20, 20, P.out_slate)
  prect(ox + 7,  oy + 7,  18, 18, P.police_dark)
  prect(ox + 9,  oy + 9,  14, 14, P.police_mid)
  -- Estrella dorada policial
  prect(ox + 14, oy + 10, 4, 12, P.gold)
  prect(ox + 10, oy + 14, 12, 4, P.gold)
  prect(ox + 14, oy + 14, 4, 4,  P.cream)
end
-- (6,5) Arco en H de rugby (parte superior)
do
  local ox, oy = origin(6, 5)
  prect(ox + 6,  oy + 2,  5, 30, P.out_slate); prect(ox + 7,  oy + 3, 3, 29, P.cream)
  prect(ox + 21, oy + 2,  5, 30, P.out_slate); prect(ox + 22, oy + 3, 3, 29, P.cream)
  prect(ox + 6,  oy + 22, 20, 5, P.out_slate); prect(ox + 7,  oy + 23, 18, 3, P.cream)
end
-- (7,5) Arco en H de rugby (base con sombra)
do
  local ox, oy = origin(7, 5)
  prect(ox + 4,  oy + 26, 24, 4, vfx.alpha(P.shadow, 95))
  prect(ox + 6,  oy + 0,  5, 28, P.out_slate); prect(ox + 7,  oy + 0, 3, 27, P.cal)
  prect(ox + 21, oy + 0,  5, 28, P.out_slate); prect(ox + 22, oy + 0, 3, 27, P.cal)
  -- Protectores azules/rojos de base de postes
  prect(ox + 6,  oy + 18, 5, 9, P.police_mid)
  prect(ox + 21, oy + 18, 5, 9, P.police_mid)
end

spr:newCel(lyr, 1, img, Point(0, 0))
spr:saveAs(outPath)
print("OK sheet: " .. outPath)
