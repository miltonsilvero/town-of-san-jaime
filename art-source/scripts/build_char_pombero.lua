-- build_char_pombero.lua
-- Genera /art-source/chars/char_pombero.aseprite (El Pombero - Mito del Litoral)
-- Sombrero de paja enorme (silueta inconfundible), rostro en sombras con ojos brillantes,
-- poncho oscuro gastado con guarda litoraleña, aspecto enigmatico y sigiloso.
-- 32x32 RGBA, paleta san_jaime.gpl, sel-out sin #000000, 5 capas, 15 frames, 5 frame tags.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "chars", "char_pombero.aseprite")

local spr, layers = lib.createCharSprite(palettePath)

local C = {
  ['O'] = P.out_espresso,  -- sel-out calido (sombrero/poncho)
  ['X'] = P.out_plum,      -- sombra profunda bajo el ala del sombrero
  ['N'] = P.out_pine,      -- sel-out oscuro verdoso
  -- Sombrero de paja
  ['H'] = P.gold,          -- brillo paja soleada
  ['h'] = P.ochre,         -- paja base dorada-ocre
  ['p'] = P.tierra,        -- sombra tejido de paja
  ['b'] = P.wood,          -- cinta/sombra oscura del sombrero
  ['B'] = P.timber,        -- sombra profunda ala
  -- Rostro enigmatico / piel oscura / barba salvaje
  ['1'] = P.fur_dark,      -- sombra cara / cabello enmaranado
  ['2'] = P.fur_mid,       -- barba / cabello
  ['k'] = P.skin_shadow,   -- manos/pies curtidos
  ['K'] = P.skin_tan,      -- luz dedos/pies
  ['E'] = P.amber,         -- ojo brillante ambar
  ['G'] = P.gold,          -- destello ojo
  -- Poncho oscuro gastado + guarda criolla
  ['P'] = P.fur_dark,      -- poncho base oscuro gastado
  ['m'] = P.timber,        -- pliegue calido poncho
  ['M'] = P.wood,          -- luz tela poncho
  ['f'] = P.foliage,       -- matiz monte oscuro en poncho
  ['r'] = P.crimson,       -- guarda roja gastada del poncho
  ['c'] = P.terracotta,    -- guarda ocre/terracota
  ['s'] = P.stone_dark,    -- pantalon raido
  ['S'] = P.stone_mid,     -- luz pantalon
  -- Props (caña / bolsa de tabaco)
  ['w'] = P.plaza,         -- caña / silbato / detalle claro
  ['W'] = P.cal,           -- destello silbido / puntera
}

-- ============================================================================
-- VISTA FRONTAL (idle + walk_down)
-- Grilla de 24 columnas (ox = 4 => x = 4..27; centro entre col 12 y 13)
-- ============================================================================
local function drawFront(imgs, bob, leftLegDy, rightLegDy, sway)
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 7.6, 2.3)

  -- Piernas delgadas y agiles + pies descalzos/alpargatas gastadas (sin hueco al subir bob)
  local lFootY = 29 + leftLegDy
  lib.blitAscii(imgs.body_base, 11, lFootY - 6, {
    "OsSO",
    "OsSO",
    "OssO",
    "OkKO",
    "OkkO",
    "OkKO",
    "OOOO",
  }, C)

  local rFootY = 29 + rightLegDy
  lib.blitAscii(imgs.body_base, 17, rFootY - 6, {
    "OSsO",
    "OSsO",
    "OssO",
    "OKkO",
    "OkkO",
    "OKkO",
    "OOOO",
  }, C)

  -- 2. BODY_BASE: Rostro oculto en penumbra bajo el sombrero + manos nudosas asomando del poncho
  lib.blitAscii(imgs.body_base, 4, 8 + bob, {
    ".......XXXXXXXXXX.......",
    "......XX11111111XX......",
    "......X1EG1111GE1X......",
    "......X1122112211X......",
    ".......X12211221X.......",
    "........XX2222XX........",
  }, C)

  -- Manos curtidas y largas asomando a los costados del poncho
  lib.blitAscii(imgs.body_base, 6 + sway, 19 + bob, {
    "OkKO",
    "OkkO",
    ".OO.",
  }, C)
  lib.blitAscii(imgs.body_base, 22 + sway, 19 + bob, {
    "OKkO",
    "OkkO",
    ".OO.",
  }, C)

  -- 3. CLOTHING: Poncho oscuro gastado y raido con guarda roja/terracota
  lib.blitAscii(imgs.clothing, 4, 13 + bob, {
    ".......OOOOOOOOOO.......",
    ".....OOMmPPffPPmMOO.....",
    "....OMmPPPffffPPPmMO....",
    "...OMmPPPPffffPPPPmMO...",
    "...OmPPPmPPffPPmPPPmO...",
    "...OPPPmPPfPPfPPmPPPO...",
    "....OPPmPPmPPmPPmPPO....",
    "....OrrcrrcrrcrrcrrO....",
    ".....OPPPmPPPPmPPPO.....",
    "......O.OPPPPPPO.O......",
    ".........O.OO.O.........",
  }, C)

  -- 4. HAIR_HAT: ENORME sombrero de paja litoraleño (22 px de ancho!) + mechones oscuros
  lib.blitAscii(imgs.hair_hat, 4, 2 + bob, {
    "........OOOOOOOO........",
    ".......OHHhhhhppO.......",
    "......OHHhhhhppppO......",
    "......ObbbBBBBbbbO......",
    "..OOOOOHHhhhhhppppOOOO..",
    ".OHHhhhhhppppppbbbbBBpO.",
    "OHhhppbbbbBBBBBBBBbbppBO",
    ".OOOOOXXXXXXXXXXXXOOOOO.",
    "......X21......12X......",
    "......X2........2X......",
  }, C)

  -- 5. PROPS_OVERLAY: caña rustica / palo de monte en mano derecha + bolsita de tabaco al costado
  lib.blitAscii(imgs.props_overlay, 24 + sway, 14 + bob, {
    ".O.",
    "OwO",
    "ObO",
    "OwO",
    "ObO",
    "OwO",
    "ObO",
    "ObO",
    "OwO",
    "ObO",
    ".O.",
  }, C)
end

-- ============================================================================
-- VISTA DE ESPALDAS (walk_up)
-- ============================================================================
local function drawBack(imgs, bob, leftLegDy, rightLegDy, sway)
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 7.6, 2.3)

  local lFootY = 29 + leftLegDy
  lib.blitAscii(imgs.body_base, 11, lFootY - 6, {
    "OssO",
    "OssO",
    "OsSO",
    "OkkO",
    "OkkO",
    "OkkO",
    "OOOO",
  }, C)

  local rFootY = 29 + rightLegDy
  lib.blitAscii(imgs.body_base, 17, rFootY - 6, {
    "OssO",
    "OssO",
    "OSsO",
    "OkkO",
    "OkkO",
    "OkkO",
    "OOOO",
  }, C)

  -- Cabello oscuro enmaranado saliendo bajo el sombrero por detras
  lib.blitAscii(imgs.body_base, 4, 9 + bob, {
    ".......XXXXXXXXXX.......",
    "......X1211111121X......",
    "......X1221221221X......",
    ".......X11211211X.......",
    "........XX1111XX........",
  }, C)

  -- Manos asomando levemente
  lib.blitAscii(imgs.body_base, 6 + sway, 19 + bob, {
    "OkkO",
    ".OO.",
  }, C)
  lib.blitAscii(imgs.body_base, 22 + sway, 19 + bob, {
    "OkkO",
    ".OO.",
  }, C)

  -- Poncho por detras (mismo perfil triangular raido con guarda)
  lib.blitAscii(imgs.clothing, 4, 13 + bob, {
    ".......OOOOOOOOOO.......",
    ".....OOmPPPffPPPmOO.....",
    "....OmPPPPffffPPPPmO....",
    "...OmPPPPffffffPPPPmO...",
    "...OPPPmPPffffPPmPPPO...",
    "...OPPmPPPffffPPPmPPO...",
    "....OPmPPPffffPPPmPO....",
    "....OrrcrrcrrcrrcrrO....",
    ".....OPPPmPPPPmPPPO.....",
    "......O.OPPPPPPO.O......",
    ".........O.OO.O.........",
  }, C)

  -- Sombrero de paja enorme visto de atras (tapa gran parte de la nuca)
  lib.blitAscii(imgs.hair_hat, 4, 2 + bob, {
    "........OOOOOOOO........",
    ".......OHhhhhpppO.......",
    "......OHhhhhppppbO......",
    "......ObbbBBBBbbbO......",
    "..OOOOOHhhhhhppppbOOOO..",
    ".OHhhhhhppppppbbbbbbppO.",
    "OHhhppppbbbbBBBBbbbbppBO",
    ".OOOOOOppppbbbbbbOOOOOO.",
    ".......OOOOOOOOOO.......",
  }, C)

  -- Caña en la misma mano anatomica (vista trasera = lado izquierdo x=5)
  lib.blitAscii(imgs.props_overlay, 5 + sway, 14 + bob, {
    ".O.",
    "OwO",
    "ObO",
    "OwO",
    "ObO",
    "OwO",
    "ObO",
    "ObO",
    "OwO",
    "ObO",
    ".O.",
  }, C)
end

-- ============================================================================
-- VISTA DE PERFIL MIRANDO A LA DERECHA (walk_side)
-- ============================================================================
local function drawSide(imgs, bob, farStride, nearStride, capeLag)
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 7.4, 2.3)

  -- Pierna lejana (siempre conectada desde y=21+bob)
  local farX = 14 + farStride
  lib.blitAscii(imgs.body_base, farX, 21 + bob, {
    "OssO",
    "OssO",
    "OssO",
    "OkkO",
    "OkkO",
    "OkkO",
    "OkkO",
    "OOOO",
  }, C)

  -- Rostro en sombra mirando a la DERECHA (ojo brillante bajo el ala)
  lib.blitAscii(imgs.body_base, 4, 8 + bob, {
    "........XXXXXXXXX.......",
    ".......X11111111XX......",
    ".......X121111EG1X......",
    "........X1221111X.......",
    ".........XX222XX........",
  }, C)

  -- Pierna cercana (y=21+bob)
  local nearX = 14 + nearStride
  lib.blitAscii(imgs.body_base, nearX, 21 + bob, {
    "OsSO",
    "OsSO",
    "OssO",
    "OkKO",
    "OkkO",
    "OkKO",
    "OkKO",
    "OOOO",
  }, C)

  -- Poncho de perfil (encorvado hacia adelante, cola del poncho flameando atras a la izq)
  lib.blitAscii(imgs.clothing, 4 + capeLag, 13 + bob, {
    "........OOOOOOOO........",
    "......OOMmPPffPmOO......",
    ".....OMmPPPffffPPmO.....",
    "....OMmPPPmffffPPPmO....",
    "...OmPPPPmPPffPPPmPO....",
    "...OPPPPmPPffffPPPO.....",
    "...OPPPmPPPfffPPPO......",
    "...OrrcrrcrrcrrcrO......",
    "....OPPPmPPPPmPPO.......",
    ".....O.OOPPPPOO.........",
    ".........O..O...........",
  }, C)

  -- Mano curtida sosteniendo la caña hacia adelante
  lib.blitAscii(imgs.body_base, 19, 18 + bob, {
    "OkKO",
    "OkkO",
    ".OO.",
  }, C)

  -- Enorme sombrero de paja inclinado levemente hacia adelante (DERECHA)
  lib.blitAscii(imgs.hair_hat, 4, 2 + bob, {
    "........OOOOOOOO........",
    ".......OHHhhhhppO.......",
    "......OHHhhhhppppO......",
    "......ObbbBBBBbbbO......",
    "..OOOOOHHhhhhhppppOOOO..",
    ".OHhhhhhppppppbbbbhhHpO.",
    "OBppbbbbBBBBBBBBbbppphHO",
    "..OOOOOXXXXXXXXXXOOOOOO.",
    ".......X21..............",
  }, C)

  -- Caña/baston inclinado ligeramente adelante
  lib.blitAscii(imgs.props_overlay, 21, 14 + bob, {
    "..O.",
    ".OwO",
    ".ObO",
    ".OwO",
    "ObO.",
    "OwO.",
    "ObO.",
    "ObO.",
    "OwO.",
    "ObO.",
    ".O..",
  }, C)
end

-- ============================================================================
-- ESTADO MUERTO (dead, frame 15) — caido horizontalmente con sombrero al lado
-- ============================================================================
local function drawDead(imgs)
  lib.drawShadow(imgs.shadow, 15.5, 27.5, 11.8, 2.9)

  -- Cuerpo caido (cabeza/hombros centro-izq, piernas der)
  lib.blitAscii(imgs.body_base, 4, 22, {
    "......XXXXX............",
    ".....X12111X......OOOO.",
    ".....X11111X.....OsSkkO",
    "......XXXXX......OsskkO",
    "..................OOOO.",
  }, C)

  -- Poncho tendido en el suelo
  lib.blitAscii(imgs.clothing, 4, 20, {
    ".........OOOOOOOOOO....",
    "........OMmPPPffPPmO...",
    ".......OMmPPffffPPrmO..",
    ".......OPPPmffffPPrcO..",
    "........OPPPmPPPmPrrO..",
    ".........OOOOOOOOOOO...",
  }, C)

  -- Sombrero de paja enorme volcado sobre/junto a la cabeza (inconfundible incluso muerto!)
  lib.blitAscii(imgs.hair_hat, 1, 19, {
    "....OOOOO...",
    "..OOHHhhhO..",
    ".OHHhhhpppO.",
    "OHhhpbbBpppO",
    "OBppbbBBppBO",
    ".OObBBBBbOO.",
    "..OOOOOOOO..",
  }, C)

  -- Caña caida frente al poncho
  lib.blitAscii(imgs.props_overlay, 10, 26, {
    "OOOOOOOOOO",
    "OwObOwObOw",
  }, C)
end

-- Componer los 15 frames
do
  local imgs1 = lib.newLayerImages(spr, layers, 1)
  drawFront(imgs1, 0, 0, 0, 0)
  lib.commitLayerImages(spr, layers, 1, imgs1)

  local imgs2 = lib.newLayerImages(spr, layers, 2)
  drawFront(imgs2, 1, 0, 0, 0)
  lib.commitLayerImages(spr, layers, 2, imgs2)
end

local walkDownParams = {
  {  0,  0, -2, -1 },
  { -1, -1, -1,  0 },
  {  0, -2,  0,  1 },
  { -1, -1, -1,  0 },
}
for i = 1, 4 do
  local f = 2 + i
  local p = walkDownParams[i]
  local imgs = lib.newLayerImages(spr, layers, f)
  drawFront(imgs, p[1], p[2], p[3], p[4])
  lib.commitLayerImages(spr, layers, f, imgs)
end

for i = 1, 4 do
  local f = 6 + i
  local p = walkDownParams[i]
  local imgs = lib.newLayerImages(spr, layers, f)
  drawBack(imgs, p[1], p[2], p[3], p[4])
  lib.commitLayerImages(spr, layers, f, imgs)
end

local walkSideParams = {
  {  0, -2,  2, -1 },
  { -1,  1, -1,  0 },
  {  0,  2, -2,  0 },
  { -1, -1,  1, -1 },
}
for i = 1, 4 do
  local f = 10 + i
  local p = walkSideParams[i]
  local imgs = lib.newLayerImages(spr, layers, f)
  drawSide(imgs, p[1], p[2], p[3], p[4])
  lib.commitLayerImages(spr, layers, f, imgs)
end

do
  local imgs = lib.newLayerImages(spr, layers, 15)
  drawDead(imgs)
  lib.commitLayerImages(spr, layers, 15, imgs)
end

spr:saveAs(outPath)
print("OK sprite: " .. outPath)
