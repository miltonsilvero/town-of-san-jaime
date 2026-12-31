-- build_sheet_terrenos.lua
-- Prioridad 2.1: /art-source/maps/sheets/sheet_terrenos.aseprite -> /public/assets/maps/sheets/sheet_terrenos.png
-- Grilla modular 32x32: 8 columnas x 6 filas (256x192 px, 48 tiles reutilizables para Tiled)
-- Incluye: 5 variantes de pasto, gravilla, empedrado, vereda + 8 bordes de cordon,
-- autotile completo de tierra colorada (centro, 4 bordes, 4 esquinas, 4 esquinas interiores, cruces),
-- plaza, cancha de rugby completa (cesped + lineas H/V/esquina/circulo/in-goal) y 8 pisos interiores.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local vfx = require("lib_vfx")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "maps", "sheets", "sheet_terrenos.aseprite")

local COLS, ROWS, TS = 8, 6, 32
local spr = Sprite(COLS * TS, ROWS * TS, ColorMode.RGB)
spr:loadPalette(palettePath)
local lyr = spr.layers[1]
lyr.name = "terrenos"
local img = Image(spr.spec)

local function hash(x, y, seed)
  local v = math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return v - math.floor(v)
end

local function origin(col, row) return col * TS, row * TS end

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

local function fillTile(ox, oy, c) lib.rect(img, ox, oy, TS, TS, c) end

local function grassTuft(ox, oy, x, y, cD, cH)
  tpx(ox, oy, x, y + 1, cD); tpx(ox, oy, x + 1, y + 1, cD); tpx(ox, oy, x + 2, y + 1, cD)
  tpx(ox, oy, x, y, cH);     tpx(ox, oy, x + 2, y, cH)
end

local function drawGrassBase(ox, oy, seed)
  fillTile(ox, oy, P.grass_mid)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, seed)
      if h < 0.08 then tpx(ox, oy, x, y, P.grass_dark)
      elseif h > 0.93 then tpx(ox, oy, x, y, P.grass_hi) end
    end
  end
end

local function drawDirtBase(ox, oy, seed)
  fillTile(ox, oy, P.tierra)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, seed)
      if h < 0.11 then tpx(ox, oy, x, y, P.wood)
      elseif h > 0.90 then tpx(ox, oy, x, y, P.ochre) end
    end
  end
end

local function drawCobble(ox, oy, seed)
  fillTile(ox, oy, P.stone_dark)
  for r = 0, 3 do
    local y0 = r * 8
    local sh = (r % 2 == 0) and 0 or 4
    for c = 0, 3 do
      local x0 = (c * 8 + sh) % 32
      local h = hash(c, r, seed)
      local col = (h < 0.35) and P.stone_mid or ((h > 0.72) and P.sidewalk or P.stone_dark)
      trect(ox, oy, x0 + 1, y0 + 1, 6, 6, col)
      trect(ox, oy, x0 + 1, y0 + 1, 6, 1, P.plaza)
    end
  end
end

-- ============================================================================
-- ROW 0: 5 variantes de pasto + gravilla + empedrado + vereda base
-- ============================================================================
-- (0,0) Pasto liso base
do
  local ox, oy = origin(0, 0)
  drawGrassBase(ox, oy, 11)
  grassTuft(ox, oy, 6, 8, P.grass_dark, P.grass_hi)
  grassTuft(ox, oy, 21, 21, P.grass_dark, P.grass_hi)
end
-- (1,0) Pasto con matas cortas
do
  local ox, oy = origin(1, 0)
  drawGrassBase(ox, oy, 12)
  for _, pt in ipairs({{4,5},{18,7},{9,15},{24,17},{6,25},{19,26}}) do
    grassTuft(ox, oy, pt[1], pt[2], P.foliage, P.grass_hi)
  end
end
-- (2,0) Pasto con yuyos / trebol
do
  local ox, oy = origin(2, 0)
  drawGrassBase(ox, oy, 13)
  for _, cl in ipairs({{7,9},{21,11},{13,22},{25,24}}) do
    tpx(ox, oy, cl[1], cl[2], P.foliage)
    tpx(ox, oy, cl[1]-1, cl[2], P.grass_hi)
    tpx(ox, oy, cl[1]+1, cl[2], P.grass_hi)
    tpx(ox, oy, cl[1], cl[2]-1, P.aura_mint)
    tpx(ox, oy, cl[1], cl[2]+1, P.grass_dark)
  end
end
-- (3,0) Pasto con florcitas silvestres
do
  local ox, oy = origin(3, 0)
  drawGrassBase(ox, oy, 14)
  grassTuft(ox, oy, 14, 15, P.grass_dark, P.grass_hi)
  local fl = {{6,7,P.gold,P.cream},{22,8,P.terracotta,P.gold},{9,23,P.cal,P.gold},{24,22,P.holy_cyan,P.cream}}
  for _, f in ipairs(fl) do
    tpx(ox, oy, f[1], f[2]+1, P.foliage)
    tpx(ox, oy, f[1]-1, f[2], f[3]); tpx(ox, oy, f[1]+1, f[2], f[3])
    tpx(ox, oy, f[1], f[2]-1, f[3]); tpx(ox, oy, f[1], f[2], f[4])
  end
end
-- (4,0) Pasto seco / pisado (transicion a tierra)
do
  local ox, oy = origin(4, 0)
  fillTile(ox, oy, P.grass_mid)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, 15)
      if h < 0.28 then tpx(ox, oy, x, y, P.ochre)
      elseif h < 0.44 then tpx(ox, oy, x, y, P.tierra)
      elseif h > 0.88 then tpx(ox, oy, x, y, P.grass_dark) end
    end
  end
end
-- (5,0) Gravilla cementerio
do
  local ox, oy = origin(5, 0)
  fillTile(ox, oy, P.stone_mid)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, 16)
      if h < 0.22 then tpx(ox, oy, x, y, P.stone_dark)
      elseif h > 0.84 then tpx(ox, oy, x, y, P.sidewalk)
      elseif h > 0.80 then tpx(ox, oy, x, y, P.fur_dark) end
    end
  end
end
-- (6,0) Calle empedrada / asfalto gastado
do
  local ox, oy = origin(6, 0)
  drawCobble(ox, oy, 17)
end
-- (7,0) Vereda baldosas base
do
  local ox, oy = origin(7, 0)
  fillTile(ox, oy, P.sidewalk)
  for by = 0, 1 do
    for bx = 0, 1 do
      local x0, y0 = bx * 16, by * 16
      trect(ox, oy, x0 + 1, y0 + 1, 14, 1, P.plaza)
      trect(ox, oy, x0 + 1, y0 + 1, 1, 14, P.plaza)
      trect(ox, oy, x0, y0 + 15, 16, 1, P.stone_mid)
      trect(ox, oy, x0 + 15, y0, 1, 16, P.stone_mid)
    end
  end
end

-- ============================================================================
-- ROW 1 & ROW 2: Tierra colorada autotile (centro, 4 bordes, 4 esquinas, 4 int, empedrados)
-- ============================================================================
-- Helper para borde organico pasto->tierra
local function dirtWithGrassBorders(ox, oy, seed, n, s, w, e)
  drawDirtBase(ox, oy, seed)
  for y = 0, 31 do
    for x = 0, 31 do
      local jitter = math.floor(hash(x, y, seed + 50) * 3)
      local isGrass = false
      local isEdge = false
      if n and y < 5 + jitter then isGrass = true; isEdge = (y == 4 + jitter) end
      if s and y > 26 - jitter then isGrass = true; isEdge = (y == 27 - jitter) end
      if w and x < 5 + jitter then isGrass = true; isEdge = (x == 4 + jitter) end
      if e and x > 26 - jitter then isGrass = true; isEdge = (x == 27 - jitter) end
      if isGrass then
        if isEdge then tpx(ox, oy, x, y, P.grass_dark)
        else
          local h = hash(x, y, seed + 9)
          tpx(ox, oy, x, y, (h < 0.12) and P.grass_dark or ((h > 0.90) and P.grass_hi or P.grass_mid))
        end
      end
    end
  end
end

local function dirtInnerCorner(ox, oy, seed, cornerX, cornerY)
  drawDirtBase(ox, oy, seed)
  for y = 0, 31 do
    for x = 0, 31 do
      local dx = x - cornerX
      local dy = y - cornerY
      local d = math.sqrt(dx * dx + dy * dy)
      local jit = hash(x, y, seed + 70) * 1.8
      if d < 8.5 + jit then
        if d > 7.2 + jit then tpx(ox, oy, x, y, P.grass_dark)
        else tpx(ox, oy, x, y, (hash(x, y, seed + 3) < 0.15) and P.grass_dark or P.grass_mid) end
      end
    end
  end
end

-- Row 1: centro, N, S, W, E, NW, NE, SW
do local ox, oy = origin(0, 1); drawDirtBase(ox, oy, 20); trect(ox, oy, 6, 9, 3, 2, P.wood); trect(ox, oy, 20, 22, 4, 2, P.wood) end
do local ox, oy = origin(1, 1); dirtWithGrassBorders(ox, oy, 21, true,  false, false, false) end
do local ox, oy = origin(2, 1); dirtWithGrassBorders(ox, oy, 22, false, true,  false, false) end
do local ox, oy = origin(3, 1); dirtWithGrassBorders(ox, oy, 23, false, false, true,  false) end
do local ox, oy = origin(4, 1); dirtWithGrassBorders(ox, oy, 24, false, false, false, true)  end
do local ox, oy = origin(5, 1); dirtWithGrassBorders(ox, oy, 25, true,  false, true,  false) end
do local ox, oy = origin(6, 1); dirtWithGrassBorders(ox, oy, 26, true,  false, false, true)  end
do local ox, oy = origin(7, 1); dirtWithGrassBorders(ox, oy, 27, false, true,  true,  false) end

-- Row 2: SE, inner NW/NE/SW/SE, empedrado V, empedrado H, cruce
do local ox, oy = origin(0, 2); dirtWithGrassBorders(ox, oy, 28, false, true,  false, true)  end
do local ox, oy = origin(1, 2); dirtInnerCorner(ox, oy, 29, 0,  0)  end
do local ox, oy = origin(2, 2); dirtInnerCorner(ox, oy, 30, 31, 0)  end
do local ox, oy = origin(3, 2); dirtInnerCorner(ox, oy, 31, 0,  31) end
do local ox, oy = origin(4, 2); dirtInnerCorner(ox, oy, 32, 31, 31) end
do
  local ox, oy = origin(5, 2)
  drawCobble(ox, oy, 33)
  trect(ox, oy, 0, 0, 3, 32, P.sidewalk); trect(ox, oy, 29, 0, 3, 32, P.sidewalk)
  trect(ox, oy, 3, 0, 1, 32, P.out_slate); trect(ox, oy, 28, 0, 1, 32, P.out_slate)
end
do
  local ox, oy = origin(6, 2)
  drawCobble(ox, oy, 34)
  trect(ox, oy, 0, 0, 32, 3, P.sidewalk); trect(ox, oy, 0, 29, 32, 3, P.sidewalk)
  trect(ox, oy, 0, 3, 32, 1, P.out_slate); trect(ox, oy, 0, 28, 32, 1, P.out_slate)
end
do
  local ox, oy = origin(7, 2)
  drawDirtBase(ox, oy, 35)
  -- Huellas de rueda de carro en interseccion de tierra colorada
  trect(ox, oy, 8,  0, 2, 32, P.wood); trect(ox, oy, 22, 0, 2, 32, P.wood)
  trect(ox, oy, 0,  8, 32, 2, P.wood); trect(ox, oy, 0, 22, 32, 2, P.wood)
end

-- ============================================================================
-- ROW 3: Plaza Central + Cancha de Rugby completa (8 tiles)
-- ============================================================================
-- (0,3) Plaza damero calido
do
  local ox, oy = origin(0, 3)
  for by = 0, 1 do
    for bx = 0, 1 do
      local x0, y0 = bx * 16, by * 16
      local light = ((bx + by) % 2 == 0)
      trect(ox, oy, x0, y0, 16, 16, light and P.plaza or P.sidewalk)
      trect(ox, oy, x0 + 1, y0 + 1, 14, 1, light and P.cal or P.plaza)
      trect(ox, oy, x0 + 1, y0 + 1, 1, 14, light and P.cal or P.plaza)
      trect(ox, oy, x0, y0 + 15, 16, 1, light and P.sidewalk or P.stone_mid)
      trect(ox, oy, x0 + 15, y0, 1, 16, light and P.sidewalk or P.stone_mid)
    end
  end
end
-- (1,3) Plaza borde decorativo con guarda terracota
do
  local ox, oy = origin(1, 3)
  fillTile(ox, oy, P.plaza)
  trect(ox, oy, 2, 2, 28, 28, P.terracotta)
  trect(ox, oy, 5, 5, 22, 22, P.cal)
  trect(ox, oy, 7, 7, 18, 18, P.plaza)
  trect(ox, oy, 0, 31, 32, 1, P.stone_mid)
  trect(ox, oy, 31, 0, 1, 32, P.stone_mid)
end
-- (2,3) Cesped rayado Cancha de Rugby
do
  local ox, oy = origin(2, 3)
  trect(ox, oy, 0, 0, 16, 32, P.grass_dark)
  trect(ox, oy, 16, 0, 16, 32, P.grass_mid)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, 40)
      if h < 0.05 then tpx(ox, oy, x, y, P.foliage)
      elseif h > 0.96 then tpx(ox, oy, x, y, P.grass_hi) end
    end
  end
end
-- (3,3) Linea Rugby recta H
do
  local ox, oy = origin(3, 3)
  fillTile(ox, oy, P.grass_dark)
  trect(ox, oy, 0, 14, 32, 4, P.cal)
  trect(ox, oy, 0, 15, 32, 2, P.cream)
end
-- (4,3) Linea Rugby recta V
do
  local ox, oy = origin(4, 3)
  fillTile(ox, oy, P.grass_dark)
  trect(ox, oy, 14, 0, 4, 32, P.cal)
  trect(ox, oy, 15, 0, 2, 32, P.cream)
end
-- (5,3) Linea Rugby esquina (L)
do
  local ox, oy = origin(5, 3)
  fillTile(ox, oy, P.grass_dark)
  trect(ox, oy, 14, 14, 18, 4, P.cal); trect(ox, oy, 15, 15, 17, 2, P.cream)
  trect(ox, oy, 14, 14, 4, 18, P.cal); trect(ox, oy, 15, 15, 2, 17, P.cream)
end
-- (6,3) Circulo central Rugby
do
  local ox, oy = origin(6, 3)
  fillTile(ox, oy, P.grass_dark)
  trect(ox, oy, 14, 0, 4, 32, P.cal); trect(ox, oy, 15, 0, 2, 32, P.cream)
  for y = 0, 31 do
    for x = 0, 31 do
      local d = math.sqrt((x - 15.5)^2 + (y - 15.5)^2)
      if d >= 9.2 and d <= 11.8 then
        tpx(ox, oy, x, y, (d >= 9.8 and d <= 11.0) and P.cream or P.cal)
      elseif d <= 2.2 then
        tpx(ox, oy, x, y, P.cream)
      end
    end
  end
end
-- (7,3) Area de in-goal Rugby (punteado reglamentario)
do
  local ox, oy = origin(7, 3)
  trect(ox, oy, 0, 0, 16, 32, P.grass_mid)
  trect(ox, oy, 16, 0, 16, 32, P.grass_dark)
  for y = 2, 28, 8 do
    trect(ox, oy, 14, y, 4, 4, P.cal)
    trect(ox, oy, 15, y + 1, 2, 2, P.cream)
  end
end

-- ============================================================================
-- ROW 4: 8 Pisos Interiores Reutilizables
-- ============================================================================
-- (0,4) Tablones de madera calida (casas/bar/escuela)
do
  local ox, oy = origin(0, 4)
  for row = 0, 3 do
    local y0 = row * 8
    trect(ox, oy, 0, y0, 32, 7, (row % 2 == 0) and P.wood or P.tierra)
    trect(ox, oy, 0, y0, 32, 1, (row % 2 == 0) and P.tierra or P.ochre)
    trect(ox, oy, 0, y0 + 7, 32, 1, P.timber)
    local jx = (row % 2 == 0) and 10 or 22
    trect(ox, oy, jx, y0, 1, 8, P.timber)
    tpx(ox, oy, jx + 2, y0 + 3, P.out_espresso)
  end
end
-- (1,4) Tablones de madera oscura (bar/pulperia)
do
  local ox, oy = origin(1, 4)
  for row = 0, 3 do
    local y0 = row * 8
    trect(ox, oy, 0, y0, 32, 7, (row % 2 == 0) and P.timber or P.wood)
    trect(ox, oy, 0, y0, 32, 1, P.wood)
    trect(ox, oy, 0, y0 + 7, 32, 1, P.out_espresso)
    trect(ox, oy, (row % 2 == 0) and 14 or 26, y0, 1, 8, P.out_espresso)
  end
end
-- (2,4) Mosaico claro ajedrezado (iglesia/municipio)
do
  local ox, oy = origin(2, 4)
  for by = 0, 1 do
    for bx = 0, 1 do
      local light = ((bx + by) % 2 == 0)
      trect(ox, oy, bx*16, by*16, 16, 16, light and P.cal or P.plaza)
      trect(ox, oy, bx*16+1, by*16+1, 14, 1, light and P.cream or P.cal)
      trect(ox, oy, bx*16, by*16+15, 16, 1, P.sidewalk)
      trect(ox, oy, bx*16+15, by*16, 1, 16, P.sidewalk)
    end
  end
end
-- (3,4) Alfombra roja pasillo de iglesia (vertical)
do
  local ox, oy = origin(3, 4)
  fillTile(ox, oy, P.plaza)
  trect(ox, oy, 4,  0, 24, 32, P.crimson_dark)
  trect(ox, oy, 6,  0, 20, 32, P.crimson)
  trect(ox, oy, 7,  0, 2,  32, P.gold)
  trect(ox, oy, 23, 0, 2,  32, P.gold)
  trect(ox, oy, 11, 0, 10, 32, P.crimson)
end
-- (4,4) Baldosa gris-azulada (comisaria/salita medica)
do
  local ox, oy = origin(4, 4)
  for by = 0, 1 do
    for bx = 0, 1 do
      local x0, y0 = bx * 16, by * 16
      local light = ((bx + by) % 2 == 0)
      trect(ox, oy, x0, y0, 16, 16, light and P.denim or P.sidewalk)
      trect(ox, oy, x0 + 1, y0 + 1, 14, 1, P.holy_sparkle)
      trect(ox, oy, x0, y0 + 15, 16, 1, P.police_dark)
      trect(ox, oy, x0 + 15, y0, 1, 16, P.police_dark)
    end
  end
end
-- (5,4) Piso cemento alisado (galpon/estacion)
do
  local ox, oy = origin(5, 4)
  fillTile(ox, oy, P.stone_mid)
  for y = 0, 31 do
    for x = 0, 31 do
      local h = hash(x, y, 55)
      if h < 0.08 then tpx(ox, oy, x, y, P.stone_dark)
      elseif h > 0.92 then tpx(ox, oy, x, y, P.sidewalk) end
    end
  end
  trect(ox, oy, 0, 31, 32, 1, P.stone_dark)
  trect(ox, oy, 31, 0, 1, 32, P.stone_dark)
end
-- (6,4) Piso rustico de almacen (ladrillo/baldoson terracota)
do
  local ox, oy = origin(6, 4)
  fillTile(ox, oy, P.brick)
  for by = 0, 1 do
    for bx = 0, 1 do
      local x0, y0 = bx * 16, by * 16
      trect(ox, oy, x0 + 1, y0 + 1, 14, 14, ((bx + by) % 2 == 0) and P.terracotta or P.brick)
      trect(ox, oy, x0 + 1, y0 + 1, 14, 1, P.ochre)
      trect(ox, oy, x0, y0 + 15, 16, 1, P.timber)
      trect(ox, oy, x0 + 15, y0, 1, 16, P.timber)
    end
  end
end
-- (7,4) Piso galeria / club social (mosaico crema y ocre)
do
  local ox, oy = origin(7, 4)
  for by = 0, 1 do
    for bx = 0, 1 do
      local x0, y0 = bx * 16, by * 16
      local light = ((bx + by) % 2 == 0)
      trect(ox, oy, x0, y0, 16, 16, light and P.cal or P.ochre)
      trect(ox, oy, x0 + 1, y0 + 1, 14, 1, light and P.cream or P.gold)
      trect(ox, oy, x0, y0 + 15, 16, 1, P.tierra)
      trect(ox, oy, x0 + 15, y0, 1, 16, P.tierra)
    end
  end
end

-- ============================================================================
-- ROW 5: Vereda con cordones (N, S, O, E, NO, NE, SO, SE)
-- ============================================================================
local curbConfigs = {
  {true,  false, false, false}, -- N
  {false, true,  false, false}, -- S
  {false, false, true,  false}, -- W
  {false, false, false, true},  -- E
  {true,  false, true,  false}, -- NW
  {true,  false, false, true},  -- NE
  {false, true,  true,  false}, -- SW
  {false, true,  false, true},  -- SE
}
for i, cfg in ipairs(curbConfigs) do
  local ox, oy = origin(i - 1, 5)
  fillTile(ox, oy, P.sidewalk)
  trect(ox, oy, 1, 1, 30, 1, P.plaza)
  trect(ox, oy, 0, 15, 32, 1, P.stone_mid)
  trect(ox, oy, 15, 0, 1, 32, P.stone_mid)
  if cfg[1] then trect(ox, oy, 0, 0,  32, 3, P.cal); trect(ox, oy, 0, 3,  32, 1, P.stone_dark) end
  if cfg[2] then trect(ox, oy, 0, 29, 32, 3, P.stone_dark); trect(ox, oy, 0, 28, 32, 1, P.cal) end
  if cfg[3] then trect(ox, oy, 0, 0,  3, 32, P.cal); trect(ox, oy, 3, 0,  1, 32, P.stone_dark) end
  if cfg[4] then trect(ox, oy, 29, 0, 3, 32, P.stone_dark); trect(ox, oy, 28, 0, 1, 32, P.cal) end
end

spr:newCel(lyr, 1, img, Point(0, 0))
spr:saveAs(outPath)
print("OK sheet: " .. outPath)
