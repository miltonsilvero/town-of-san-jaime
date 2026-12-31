-- build_char_lobizon.lua
-- Genera /art-source/chars/char_lobizon.aseprite (Hombre Lobo / Lobizon de San Jaime)
-- 32x32 RGBA, paleta san_jaime.gpl, sel-out sin #000000, 5 capas, 15 frames, 5 frame tags

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "chars", "char_lobizon.aseprite")

local spr, layers = lib.createCharSprite(palettePath)

-- Mapa de caracteres -> colores de la paleta oficial (sin negro puro #000000)
local C = {
  ['O'] = P.out_plum,      -- sel-out pelaje / sombras frias
  ['o'] = P.out_espresso,  -- sel-out ropa / tonos calidos
  ['1'] = P.fur_dark,      -- pelaje oscuro
  ['2'] = P.fur_mid,       -- pelaje base
  ['3'] = P.fur_light,     -- pelaje luz
  ['4'] = P.fur_hi,        -- brillo plateado / mechon
  ['E'] = P.amber,         -- ojo lobo ambar
  ['G'] = P.gold,          -- brillo pupila dorado
  ['R'] = P.scarlet,       -- detalle rojo vivo / punta garra
  ['r'] = P.crimson,       -- panuelo / oreja interna / boca
  ['d'] = P.crimson_dark,  -- sombra carmesi
  ['F'] = P.cream,         -- colmillos / garras luz
  ['B'] = P.bone,          -- garras / hueso base
  ['W'] = P.cal,           -- camisa rasgada luz
  ['w'] = P.plaza,         -- camisa rasgada medio
  ['s'] = P.sidewalk,      -- camisa rasgada sombra
  ['T'] = P.timber,        -- pantalon / cinturon oscuro
  ['t'] = P.wood,          -- pantalon / cinturon medio
  ['p'] = P.stone_dark,    -- pantalon rasgado gris-oscuro
}

-- ============================================================================
-- VISTA FRONTAL (idle + walk_down)
-- Grilla de 24 columnas (ox = 4 => x = 4..27; centro exacto entre col 12 y 13 => x=15..16)
-- ============================================================================
local function drawFront(imgs, bob, leftLegDy, rightLegDy, leftArmDy, rightArmDy, tailDx)
  -- 1. SHADOW
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 8.0, 2.3)

  -- Cola asomando atras a la derecha (body_base)
  lib.blitAscii(imgs.body_base, 4 + tailDx, 20 + bob, {
    "................OO......",
    "...............O23O.....",
    "................O34O....",
    ".................O4O....",
    "..................OO....",
  }, C)

  -- Piernas y patas traseras (siempre conectadas al torso aunque bob=-1)
  local lFootY = 29 + leftLegDy
  lib.blitAscii(imgs.body_base, 11, lFootY - 7, {
    "O221O",
    "O231O",
    "O221O",
    "O231O",
    ".O21O",
    "O321O",
    "O322O",
    "OOOOO",
  }, C)
  lib.px(imgs.props_overlay, 12, lFootY - 1, P.bone)
  lib.px(imgs.props_overlay, 14, lFootY - 1, P.bone)

  local rFootY = 29 + rightLegDy
  lib.blitAscii(imgs.body_base, 16, rFootY - 7, {
    "O122O",
    "O132O",
    "O122O",
    "O132O",
    "O12O.",
    "O123O",
    "O223O",
    "OOOOO",
  }, C)
  lib.px(imgs.props_overlay, 17, rFootY - 1, P.bone)
  lib.px(imgs.props_overlay, 19, rFootY - 1, P.bone)

  -- 2. BODY_BASE: Torso ancho y hombros unidos naturalmente (sin hueco en axilas)
  lib.blitAscii(imgs.body_base, 4, 12 + bob, {
    ".....OOOO......OOOO.....",
    "...OO3322OOOOOO2233OO...",
    "..O332222122221222233O..",
    "..O322122233332221223O..",
    "..O221O2223333222O122O..",
    "..O211O1222332221O112O..",
    "..O211O1122222211O112O..",
    "...OO..O11222211O..OO...",
    ".......O12222221O.......",
    ".......O11OOOO11O.......",
  }, C)

  -- Antebrazos + manos con garras (pegados a los hombros, x=6..9 y x=22..25)
  lib.blitAscii(imgs.body_base, 6, 17 + bob + leftArmDy, {
    "O321O",
    "O221O",
    "O211O",
    ".OOO.",
  }, C)
  lib.blitAscii(imgs.props_overlay, 6, 20 + bob + leftArmDy, {
    "O.O.O",
    "F.B.B",
  }, C)
  lib.px(imgs.props_overlay, 6, 22 + bob + leftArmDy, P.scarlet)

  lib.blitAscii(imgs.body_base, 21, 17 + bob + rightArmDy, {
    "O123O",
    "O122O",
    "O112O",
    ".OOO.",
  }, C)
  lib.blitAscii(imgs.props_overlay, 21, 20 + bob + rightArmDy, {
    "O.O.O",
    "B.B.F",
  }, C)
  lib.px(imgs.props_overlay, 25, 22 + bob + rightArmDy, P.scarlet)

  -- Cabeza de lobo simetrica (centro exacto en cols 12-13)
  lib.blitAscii(imgs.body_base, 4, 2 + bob, {
    ".....OO..........OO.....",
    "....O31O........O13O....",
    "....O3r1O..OO..O1r3O....",
    "....O2drOOOOOOOOrd2O....",
    ".....O223344332222O.....",
    "....O32233333332223O....",
    "...O3211223333221123O...",
    "...O21EG12344321GE12O...",
    "....O11123444432111O....",
    ".....O1223OOOO3221O.....",
    "......O12FOddOF21O......",
    ".......OO1rrrr1OO.......",
    ".........OOOOOO.........",
  }, C)

  -- 3. CLOTHING: camisa criolla rasgada asimetrica (hombros/pecho roto en V) + panuelo rojo + pantalon roto
  lib.blitAscii(imgs.clothing, 4, 14 + bob, {
    ".......ooorrrrooo.......",
    "......oWWwRrrRwWwo......",
    "......oWWwsr.swWwo......",
    "......oWws....sWwo......",
    "......oWs..oo..wwo......",
    ".......oTttTttTto.......",
    ".......opTTppTTpo.......",
    ".......oppp..pppo.......",
    ".......ooo....ooo.......",
  }, C)

  -- 4. HAIR_HAT: melena/cuello peludo encrespado y mechones de mejilla (simetrico)
  lib.blitAscii(imgs.hair_hat, 4, 4 + bob, {
    ".........OO44OO.........",
    ".........O4334O.........",
    "........................",
    "..OO................OO..",
    ".O43O..............O34O.",
    "..O32O............O23O..",
    "....O43OO......OO34O....",
    "...O43221O....O12234O...",
    "....O321O......O123O....",
    ".....OO..........OO.....",
  }, C)
end

-- ============================================================================
-- VISTA DE ESPALDAS (walk_up)
-- ============================================================================
local function drawBack(imgs, bob, leftLegDy, rightLegDy, leftArmDy, rightArmDy, tailDx)
  -- 1. SHADOW
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 8.0, 2.3)

  -- Piernas (conectadas sin hueco)
  local lFootY = 29 + leftLegDy
  lib.blitAscii(imgs.body_base, 11, lFootY - 7, {
    "O221O",
    "O221O",
    "O221O",
    "O211O",
    ".O11O",
    "O211O",
    "O221O",
    "OOOOO",
  }, C)

  local rFootY = 29 + rightLegDy
  lib.blitAscii(imgs.body_base, 16, rFootY - 7, {
    "O122O",
    "O122O",
    "O122O",
    "O112O",
    "O11O.",
    "O112O",
    "O122O",
    "OOOOO",
  }, C)

  -- 2. BODY_BASE: Espalda ancha y hombros compactos
  lib.blitAscii(imgs.body_base, 4, 12 + bob, {
    ".....OOOO......OOOO.....",
    "...OO3322OOOOOO2233OO...",
    "..O332222222222222233O..",
    "..O322122222222221223O..",
    "..O221O2222222222O122O..",
    "..O211O1222222221O112O..",
    "..O211O1122222211O112O..",
    "...OO..O11222211O..OO...",
    ".......O12222221O.......",
    ".......O11OOOO11O.......",
  }, C)

  -- Antebrazos laterales
  lib.blitAscii(imgs.body_base, 6, 17 + bob + leftArmDy, {
    "O321O",
    "O221O",
    "O211O",
    ".OOO.",
  }, C)
  lib.blitAscii(imgs.props_overlay, 6, 20 + bob + leftArmDy, {
    "O.O..",
    "B.B..",
  }, C)

  lib.blitAscii(imgs.body_base, 21, 17 + bob + rightArmDy, {
    "O123O",
    "O122O",
    "O112O",
    ".OOO.",
  }, C)
  lib.blitAscii(imgs.props_overlay, 21, 20 + bob + rightArmDy, {
    "..O.O",
    "..B.B",
  }, C)

  -- Cabeza vista posterior
  lib.blitAscii(imgs.body_base, 4, 2 + bob, {
    ".....OO..........OO.....",
    "....O32O........O23O....",
    "....O221O..OO..O122O....",
    "....O222OOOOOOOO222O....",
    ".....O223333333222O.....",
    "....O32223333322223O....",
    "...O3222222222222233O...",
    "...O2212222222222122O...",
    "....O11222222222211O....",
    ".....O112222222211O.....",
    "......OO11222211OO......",
    "........OOOOOOOO........",
  }, C)

  -- 3. CLOTHING: espalda de camisa rasgada (completa y raida, no dos manchas) + nudo panuelo + pantalon
  lib.blitAscii(imgs.clothing, 4, 14 + bob, {
    ".......ooorrrrooo.......",
    "......oWWwsrrswWwo......",
    "......oWwwsddswWwo......",
    "......owwsWWwwsWwo......",
    ".......ows.ww.swo.......",
    ".......oTttTttTto.......",
    ".......oppppppppo.......",
    ".......oppp..pppo.......",
    ".......ooo....ooo.......",
  }, C)

  -- 4. HAIR_HAT: melena dorsal tupida
  lib.blitAscii(imgs.hair_hat, 4, 5 + bob, {
    ".........O4334O.........",
    "........O432234O........",
    "........................",
    "........................",
    "......OO........OO......",
    "....OO43O.O44O.O34OO....",
    "...O43223O4334O32234O...",
    "....O32223322332223O....",
    ".....O212233332212O.....",
    "......OO.O2332O.OO......",
    "..........OOOO..........",
  }, C)

  -- Cola tupida de lobo moviendose sobre la espalda baja
  lib.blitAscii(imgs.hair_hat, 12 + tailDx, 19 + bob, {
    "..OOO...",
    ".O232O..",
    ".O2332O.",
    "O23432O.",
    "O3443O..",
    ".O44O...",
    "..OO....",
  }, C)
end

-- ============================================================================
-- VISTA DE PERFIL MIRANDO A LA DERECHA (walk_side)
-- ============================================================================
local function drawSide(imgs, bob, farStride, nearStride, armSwing, tailDy)
  -- 1. SHADOW
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 8.0, 2.3)

  -- Cola tupida apuntando hacia la IZQUIERDA
  lib.blitAscii(imgs.body_base, 3, 18 + bob + tailDy, {
    "..OO.....",
    ".O44OO...",
    "O43322OO.",
    "O3222112O",
    ".O21112O.",
    "..OOOOO..",
  }, C)

  -- Pierna lejana (siempre arranca en y = 20 + bob para NO dejar huecos con la cadera)
  local farX = 13 + farStride
  lib.blitAscii(imgs.body_base, farX, 20 + bob, {
    ".O11O.",
    ".O11O.",
    ".O11O.",
    "O111O.",
    "O121O.",
    ".O11O.",
    ".O121O",
    ".O111O",
    ".OOOOO",
  }, C)

  -- Brazo lejano conectado desde el pecho (sin flotar)
  local farArmX = 16 - armSwing
  lib.blitAscii(imgs.body_base, farArmX, 15 + bob, {
    "O111O",
    ".O11O",
    ".O11O",
    "..OOO",
  }, C)
  lib.blitAscii(imgs.props_overlay, farArmX + 2, 18 + bob, {
    "O.O",
    "B.F",
  }, C)

  -- Torso encorvado de perfil mirando a la DERECHA (llega hasta y=21+bob)
  lib.blitAscii(imgs.body_base, 4, 11 + bob, {
    ".....OOOOOO.............",
    "....O332222OO...........",
    "...O322222222O..........",
    "...O2222333222O.........",
    "...O2122333221O.........",
    "....O11222221O..........",
    ".....O112221O...........",
    ".....O122221O...........",
    ".....O122221O...........",
    "......O1221O............",
    ".......OOOO.............",
  }, C)

  -- Cabeza de lobo de perfil (orejas echadas atras, hocico largo a la DERECHA, ojo brillante y colmillo)
  lib.blitAscii(imgs.body_base, 4, 2 + bob, {
    "......OO..OO............",
    ".....O32OO31O...........",
    ".....O2r222r1O..........",
    "......O2233322OO........",
    ".....O3223433222OO......",
    "....O32223321EG233OO....",
    "....O22122221123443OO...",
    ".....O11222222233321O...",
    "......O11222332211OO....",
    ".......OO1222OrFOF1O....",
    ".........OOOOO1rr1O.....",
    "..............OOOO......",
  }, C)

  -- Pierna cercana (arranca en y = 20 + bob => pies en y=28..29, cero huecos!)
  local nearX = 13 + nearStride
  lib.blitAscii(imgs.body_base, nearX, 20 + bob, {
    ".O221O",
    ".O231O",
    ".O221O",
    "O321O.",
    "O221O.",
    ".O231O",
    ".O232O",
    ".O223O",
    ".OOOOO",
  }, C)
  lib.px(imgs.props_overlay, nearX + 5, 27 + bob, P.bone)

  -- 3. CLOTHING: camisa rasgada + panuelo rojo + pantalon de perfil
  lib.blitAscii(imgs.clothing, 4, 13 + bob, {
    ".......ooorrroo.........",
    "......oWWwRrwWwo........",
    "......oWWwsrswWo........",
    "......oWws.wswWo........",
    ".......ow..oow..........",
    "......oTtttTtTo.........",
    "......oppTTpppo.........",
    "......oppp.pppo.........",
    ".......ooo..oo..........",
  }, C)

  -- 4. HAIR_HAT: melena encrespada en nuca y lomo
  lib.blitAscii(imgs.hair_hat, 4, 6 + bob, {
    "...OO...................",
    "..O43OO.................",
    "..O3223O................",
    "...O4322O...............",
    "..O43221O..OO...........",
    "...O321O..O43O..........",
    "....O21O...O3O..........",
    ".....OO.....O...........",
  }, C)

  -- Brazo cercano con garras largas
  local nearArmX = 12 + armSwing
  lib.blitAscii(imgs.body_base, nearArmX, 15 + bob, {
    "O32O..",
    "O321O.",
    ".O221O",
    "..O22O",
    "...OOO",
  }, C)
  lib.blitAscii(imgs.props_overlay, nearArmX + 3, 18 + bob, {
    ".OO.",
    "BFBO",
    ".R.F",
  }, C)
end

-- ============================================================================
-- ESTADO MUERTO (dead, frame 15) — caido horizontalmente con volumen completo
-- ============================================================================
local function drawDead(imgs)
  -- 1. SHADOW ancha horizontal
  lib.drawShadow(imgs.shadow, 15.5, 27.5, 12.5, 3.0)

  -- 2. BODY_BASE: lobo desplomado horizontalmente (cabeza a la izq, torso centro, patas/cola der)
  lib.blitAscii(imgs.body_base, 2, 17, {
    ".....OO...................",
    "....O32O..OOOOOOO.........",
    "...O2r22OO3322222OO.......",
    "..O2233322322222222OO.....",
    ".O3322222222333222222OO...",
    "O34321O1222233322211234OO.",
    "O232111122222222211223443O",
    "O122OrFO1221122211222333O.",
    ".OO1rrrO11O.O11O.OO122OO..",
    "...OOOOO.OO..OO....OOO....",
  }, C)

  -- 3. CLOTHING: camisa rasgada y pantalon caido
  lib.blitAscii(imgs.clothing, 2, 19, {
    ".........oorro............",
    "........oWWwRroooo........",
    "........oWWwsTttTpo.......",
    "........oWwwsoppTTpo......",
    ".........owwsoppppo.......",
    "..........oooooooo........",
  }, C)

  -- 4. HAIR_HAT: melena desordenada en el cuello
  lib.blitAscii(imgs.hair_hat, 2, 18, {
    ".......O43O...............",
    "......O4322O..............",
    "......O3321O..............",
    ".......O21O...............",
    "........OO................",
  }, C)

  -- 5. PROPS_OVERLAY: garras extendidas en el suelo
  lib.blitAscii(imgs.props_overlay, 2, 26, {
    "......B.F.....B.B.........",
    "......R.......O.O.........",
  }, C)
end

-- ============================================================================
-- COMPONER LOS 15 FRAMES EXACTOS SEGUN SPEC_ARTE_PC2.md
-- ============================================================================

-- Frames 1-2: idle (350 ms)
do
  local imgs1 = lib.newLayerImages(spr, layers, 1)
  drawFront(imgs1, 0, 0, 0, 0, 0, 0)
  lib.commitLayerImages(spr, layers, 1, imgs1)

  local imgs2 = lib.newLayerImages(spr, layers, 2)
  drawFront(imgs2, 1, 0, 0, 0, 0, 1) -- respiracion sutil (baja 1px torso/cabeza)
  lib.commitLayerImages(spr, layers, 2, imgs2)
end

-- Frames 3-6: walk_down (140 ms)
local walkDownParams = {
  -- { bob, leftLegDy, rightLegDy, leftArmDy, rightArmDy, tailDx }
  {  0,  0, -2, -1,  1, -1 }, -- contacto pie izq adelante
  { -1, -1, -1,  0,  0,  0 }, -- paso intermedio
  {  0, -2,  0,  1, -1,  1 }, -- contacto pie der adelante
  { -1, -1, -1,  0,  0,  0 }, -- paso intermedio
}
for i = 1, 4 do
  local f = 2 + i
  local p = walkDownParams[i]
  local imgs = lib.newLayerImages(spr, layers, f)
  drawFront(imgs, p[1], p[2], p[3], p[4], p[5], p[6])
  lib.commitLayerImages(spr, layers, f, imgs)
end

-- Frames 7-10: walk_up (140 ms)
local walkUpParams = {
  {  0,  0, -2,  1, -1, -1 },
  { -1, -1, -1,  0,  0,  0 },
  {  0, -2,  0, -1,  1,  1 },
  { -1, -1, -1,  0,  0,  0 },
}
for i = 1, 4 do
  local f = 6 + i
  local p = walkUpParams[i]
  local imgs = lib.newLayerImages(spr, layers, f)
  drawBack(imgs, p[1], p[2], p[3], p[4], p[5], p[6])
  lib.commitLayerImages(spr, layers, f, imgs)
end

-- Frames 11-14: walk_side mirando a la DERECHA (140 ms)
local walkSideParams = {
  -- { bob, farStride, nearStride, armSwing, tailDy }
  {  0, -2,  2, -2,  0 }, -- zancada A: pierna cercana adelante, lejana atras
  { -1,  1, -1,  0, -1 }, -- paso intermedio cruzando piernas
  {  0,  2, -2,  2,  0 }, -- zancada B: pierna lejana adelante, cercana atras
  { -1, -1,  1,  0,  1 }, -- paso intermedio cruzando piernas
}
for i = 1, 4 do
  local f = 10 + i
  local p = walkSideParams[i]
  local imgs = lib.newLayerImages(spr, layers, f)
  drawSide(imgs, p[1], p[2], p[3], p[4], p[5])
  lib.commitLayerImages(spr, layers, f, imgs)
end

-- Frame 15: dead (1000 ms)
do
  local imgs = lib.newLayerImages(spr, layers, 15)
  drawDead(imgs)
  lib.commitLayerImages(spr, layers, 15, imgs)
end

spr:saveAs(outPath)
print("OK sprite: " .. outPath)
