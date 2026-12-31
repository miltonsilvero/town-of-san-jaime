-- build_char_lobizon_alfa.lua
-- Genera /art-source/chars/char_lobizon_alfa.aseprite (Lobizon Alfa - Lider de la Manada)
-- Mas corpulento que char_lobizon, melena erizada oscura con mechon plateado,
-- cicatriz clara diagonal en rostro/pecho, ojos carmesi-dorados intensos, garras enormes.
-- 32x32 RGBA, paleta san_jaime.gpl, sel-out sin #000000, 5 capas, 15 frames, 5 frame tags.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "chars", "char_lobizon_alfa.aseprite")

local spr, layers = lib.createCharSprite(palettePath)

local C = {
  ['O'] = P.out_plum,      -- sel-out oscuro
  ['o'] = P.out_espresso,  -- sel-out cuero/ropa
  ['0'] = P.out_slate,     -- pelaje casi negro azulado (nunca #000000)
  ['1'] = P.fur_dark,      -- pelaje alfa oscuro base
  ['2'] = P.fur_mid,       -- pelaje medio
  ['3'] = P.fur_light,     -- pelaje luz
  ['4'] = P.fur_hi,        -- brillo plateado alfa
  ['S'] = P.bone,          -- cicatriz clara / colmillos base
  ['F'] = P.cream,         -- brillo cicatriz / colmillos / garras
  ['R'] = P.scarlet,       -- ojo alfa ardiente / sangre fresca
  ['G'] = P.gold,          -- brillo pupila dorado intenso
  ['r'] = P.crimson,       -- capa/panuelo carmesi oscuro / oreja interna
  ['d'] = P.crimson_dark,  -- tela carmesi sombreada
  ['T'] = P.timber,        -- cinturon cuero oscuro
  ['t'] = P.wood,          -- hebilla/cuero medio
  ['p'] = P.stone_dark,    -- pantalon oscuro raido
  ['A'] = P.amber,         -- hebilla dorada/ambar
}

-- ============================================================================
-- VISTA FRONTAL (idle + walk_down)
-- Grilla de 26 columnas (ox = 3 => x = 3..28, mas corpulento que char_lobizon)
-- ============================================================================
local function drawFront(imgs, bob, leftLegDy, rightLegDy, leftArmDy, rightArmDy, tailDx)
  -- 1. SHADOW mas ancha por corpulencia alfa
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 9.0, 2.5)

  -- Cola gruesa asomando atras a la derecha
  lib.blitAscii(imgs.body_base, 3 + tailDx, 19 + bob, {
    "..................OO......",
    ".................O12O.....",
    "..................O23O....",
    "..................O34O....",
    "...................O4O....",
    "....................OO....",
  }, C)

  -- Piernas anchas y musculosas (conectadas sin huecos)
  local lFootY = 29 + leftLegDy
  lib.blitAscii(imgs.body_base, 10, lFootY - 7, {
    "O121O.",
    "O221O.",
    "O121O.",
    "O211O.",
    "O121O.",
    "O2211O",
    "O2321O",
    "OOOOOO",
  }, C)
  lib.px(imgs.props_overlay, 11, lFootY - 1, P.cream)
  lib.px(imgs.props_overlay, 13, lFootY - 1, P.bone)
  lib.px(imgs.props_overlay, 15, lFootY - 1, P.bone)

  local rFootY = 29 + rightLegDy
  lib.blitAscii(imgs.body_base, 16, rFootY - 7, {
    ".O121O",
    ".O122O",
    ".O121O",
    ".O112O",
    ".O121O",
    "O1122O",
    "O1232O",
    "OOOOOO",
  }, C)
  lib.px(imgs.props_overlay, 16, rFootY - 1, P.bone)
  lib.px(imgs.props_overlay, 18, rFootY - 1, P.bone)
  lib.px(imgs.props_overlay, 20, rFootY - 1, P.cream)

  -- 2. BODY_BASE: Torso enorme encorvado y hombros masivos
  lib.blitAscii(imgs.body_base, 3, 11 + bob, {
    ".....OOOOO......OOOOO.....",
    "...OO22111OOOOOO11122OO...",
    "..O22111101122101111122O..",
    ".O2211011223322110111122O.",
    ".O2110O1122332211O011122O.",
    ".O1110O1112222111O011112O.",
    ".O1100O1112222111O001111O.",
    "..OOO..O01122110O..OOOO...",
    ".......O01122110O.........",
    ".......O011OO110O.........",
  }, C)

  -- Cicatriz diagonal clara cruzando el pecho (marca distintiva Alfa)
  lib.blitAscii(imgs.body_base, 12, 15 + bob, {
    "F.....",
    ".Sr...",
    "..SF..",
    "...rS.",
  }, C)

  -- Antebrazos masivos con garras largas y sangrientas
  lib.blitAscii(imgs.body_base, 4, 16 + bob + leftArmDy, {
    "O211O",
    "O210O",
    "O110O",
    "O100O",
    ".OOO.",
  }, C)
  lib.blitAscii(imgs.props_overlay, 4, 20 + bob + leftArmDy, {
    "O.O.O",
    "F.F.B",
    "R.B.R",
  }, C)

  lib.blitAscii(imgs.body_base, 23, 16 + bob + rightArmDy, {
    "O112O",
    "O012O",
    "O011O",
    "O001O",
    ".OOO.",
  }, C)
  lib.blitAscii(imgs.props_overlay, 23, 20 + bob + rightArmDy, {
    "O.O.O",
    "B.F.F",
    "R.B.R",
  }, C)

  -- Cabeza Alfa (orejas mas altas/afiladas, hocico feroz, ojos carmesi-oro, cicatriz en ojo izq)
  lib.blitAscii(imgs.body_base, 3, 1 + bob, {
    ".....OO............OO.....",
    "....O21O..........O12O....",
    "....O2r1O...OO...O1r2O....",
    "....O1dr1OOOOOOOO1rd1O....",
    ".....O11223443221111O.....",
    "....O2112223322211112O....",
    "...O210011233211001122O...",
    "...O10RG11233211GR0112O...",
    "....O0011234432110001O....",
    ".....O0112OOOO211100O.....",
    "......O01FOddOF1100O......",
    ".......OO0rrrr00OOO.......",
    ".........OOOOOO...........",
  }, C)
  -- Cicatriz diagonal clara sobre el ojo izquierdo del Alfa
  lib.px(imgs.body_base, 9, 6 + bob, P.cream)
  lib.px(imgs.body_base, 10, 7 + bob, P.bone)
  lib.px(imgs.body_base, 11, 9 + bob, P.bone)

  -- 3. CLOTHING: jirones oscuros carmesi (manto desgarrado) + cinturon de cuero con hebilla dorada
  lib.blitAscii(imgs.clothing, 3, 14 + bob, {
    ".......oooddddooo.........",
    "......odrrRrrRrrdo........",
    "......odrdo..odrdo........",
    "......oddo....oddo........",
    ".......oo......oo.........",
    ".......oTttAAttTo.........",
    ".......opTTppTTpo.........",
    ".......oppp..pppo.........",
    ".......ooo....ooo.........",
  }, C)

  -- 4. HAIR_HAT: melena Alfa erizada, oscura con puntas plateadas que amplian la silueta
  lib.blitAscii(imgs.hair_hat, 3, 3 + bob, {
    "..........O434O...........",
    ".........O32123O..........",
    "..........................",
    "..OO..................OO..",
    ".O431O..............O134O.",
    "..O321O............O123O..",
    "..OO211OO........OO112OO..",
    ".O4321101O......O1011234O.",
    "..O32100O........O00123O..",
    "...O210O..........O012O...",
    "....OOO............OOO....",
  }, C)
end

-- ============================================================================
-- VISTA DE ESPALDAS (walk_up)
-- ============================================================================
local function drawBack(imgs, bob, leftLegDy, rightLegDy, leftArmDy, rightArmDy, tailDx)
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 9.0, 2.5)

  local lFootY = 29 + leftLegDy
  lib.blitAscii(imgs.body_base, 10, lFootY - 7, {
    "O111O.",
    "O121O.",
    "O111O.",
    "O110O.",
    "O110O.",
    "O1210O",
    "O1211O",
    "OOOOOO",
  }, C)

  local rFootY = 29 + rightLegDy
  lib.blitAscii(imgs.body_base, 16, rFootY - 7, {
    ".O111O",
    ".O121O",
    ".O111O",
    ".O011O",
    ".O011O",
    "O0121O",
    "O1121O",
    "OOOOOO",
  }, C)

  lib.blitAscii(imgs.body_base, 3, 11 + bob, {
    ".....OOOOO......OOOOO.....",
    "...OO22111OOOOOO11122OO...",
    "..O22111111111111111122O..",
    ".O2211011111111110111122O.",
    ".O2110O1111111111O011122O.",
    ".O1110O1111111111O011112O.",
    ".O1100O0111111110O001111O.",
    "..OOO..O01111110O..OOOO...",
    ".......O01111110O.........",
    ".......O011OO110O.........",
  }, C)

  lib.blitAscii(imgs.body_base, 4, 16 + bob + leftArmDy, {
    "O211O",
    "O210O",
    "O110O",
    "O100O",
    ".OOO.",
  }, C)
  lib.blitAscii(imgs.props_overlay, 4, 20 + bob + leftArmDy, {
    "O.O..",
    "F.B..",
  }, C)

  lib.blitAscii(imgs.body_base, 23, 16 + bob + rightArmDy, {
    "O112O",
    "O012O",
    "O011O",
    "O001O",
    ".OOO.",
  }, C)
  lib.blitAscii(imgs.props_overlay, 23, 20 + bob + rightArmDy, {
    "..O.O",
    "..B.F",
  }, C)

  -- Cabeza posterior Alfa
  lib.blitAscii(imgs.body_base, 3, 1 + bob, {
    ".....OO............OO.....",
    "....O21O..........O12O....",
    "....O110O...OO...O011O....",
    "....O111OOOOOOOOOO111O....",
    ".....O11222222221111O.....",
    "....O2111222222211112O....",
    "...O211111111111111122O...",
    "...O110111111111110112O...",
    "....O0011111111111001O....",
    ".....O00111111111000O.....",
    "......OO0011111100OO......",
    "........OOOOOOOOOO........",
  }, C)

  -- Ropa trasera (jiron carmesi oscuro + pantalon)
  lib.blitAscii(imgs.clothing, 3, 14 + bob, {
    ".......oooddddooo.........",
    "......odrrRddRrrdo........",
    "......odddrrddrrdo........",
    ".......oddo..oddo.........",
    ".......oTttTttTto.........",
    ".......oppppppppo.........",
    ".......oppp..pppo.........",
    ".......ooo....ooo.........",
  }, C)

  -- Melena dorsal erizada enorme con cresta plateada
  lib.blitAscii(imgs.hair_hat, 3, 4 + bob, {
    "..........O434O...........",
    ".........O43234O..........",
    "..........................",
    "......OO..........OO......",
    "...OOO32O..O44O..O23OOO...",
    "..O432112O432234O211234O..",
    "...O321112321123211123O...",
    "....O2101123333211012O....",
    ".....O10O.O2332O.O01O.....",
    "......OO...O22O...OO......",
    "............OO............",
  }, C)

  -- Cola gruesa Alfa con punta plateada moviendose atras
  lib.blitAscii(imgs.hair_hat, 12 + tailDx, 19 + bob, {
    "..OOO...",
    ".O121O..",
    "O12321O.",
    "O23432O.",
    "O34443O.",
    ".O444O..",
    "..OOO...",
  }, C)
end

-- ============================================================================
-- VISTA DE PERFIL MIRANDO A LA DERECHA (walk_side)
-- ============================================================================
local function drawSide(imgs, bob, farStride, nearStride, armSwing, tailDy)
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 8.8, 2.5)

  -- Cola Alfa mas tupida hacia la izquierda
  lib.blitAscii(imgs.body_base, 2, 17 + bob + tailDy, {
    "..OOO.....",
    ".O443OO...",
    "O433211OO.",
    "O32110012O",
    ".O210011O.",
    "..OOOOOO..",
  }, C)

  -- Pierna lejana (arranca en y=20+bob, cero huecos)
  local farX = 13 + farStride
  lib.blitAscii(imgs.body_base, farX, 20 + bob, {
    ".O01O.",
    ".O01O.",
    ".O01O.",
    "O011O.",
    "O011O.",
    ".O01O.",
    ".O011O",
    ".O010O",
    ".OOOOO",
  }, C)

  -- Brazo lejano conectado
  local farArmX = 16 - armSwing
  lib.blitAscii(imgs.body_base, farArmX, 15 + bob, {
    "O011O",
    ".O01O",
    ".O01O",
    "..OOO",
  }, C)
  lib.blitAscii(imgs.props_overlay, farArmX + 2, 18 + bob, {
    "O.O",
    "F.F",
    ".R.",
  }, C)

  -- Torso encorvado muy corpulento mirando a la derecha
  lib.blitAscii(imgs.body_base, 3, 10 + bob, {
    ".....OOOOOOO..............",
    "...OO2211111OO............",
    "..O22111111111O...........",
    "..O111122322111O..........",
    "..O101122322110O..........",
    "...O0011222110O...........",
    "....O00112211O............",
    ".....O0112211O............",
    ".....O011221O.............",
    "......O0111O..............",
    ".......OOOO...............",
  }, C)

  -- Cabeza Alfa de perfil mirando a la DERECHA (orejas grandes atras, hocico feroz, ojo rojo-oro, cicatriz)
  lib.blitAscii(imgs.body_base, 3, 1 + bob, {
    "......OO..OO..............",
    ".....O21OO21O.............",
    ".....O1r111r1O............",
    "......O1122211OO..........",
    ".....O2112432111OO........",
    "....O21112210RG122OO......",
    "....O1101111S012343OO.....",
    ".....O00111111122210O.....",
    "......O00111221100OO......",
    ".......OO0111OrFOF0O......",
    ".........OOOOO0rr0O.......",
    "..............OOOO........",
  }, C)

  -- Pierna cercana musculosa
  local nearX = 13 + nearStride
  lib.blitAscii(imgs.body_base, nearX, 20 + bob, {
    ".O121O",
    ".O121O",
    ".O121O",
    "O211O.",
    "O111O.",
    ".O121O",
    ".O122O",
    ".O123O",
    ".OOOOO",
  }, C)
  lib.px(imgs.props_overlay, nearX + 5, 27 + bob, P.cream)

  -- Ropa perfil (jiron carmesi oscuro + cinturon con hebilla ambar + pantalon)
  lib.blitAscii(imgs.clothing, 3, 13 + bob, {
    "........ooodddoo..........",
    ".......odrrRrrdo..........",
    ".......oddr.rrdo..........",
    "........odo..od...........",
    ".......oTttAAtTo..........",
    ".......oppTTpppo..........",
    ".......oppp.pppo..........",
    "........ooo..oo...........",
  }, C)

  -- Melena erizada enorme en nuca y espalda con brillo plateado
  lib.blitAscii(imgs.hair_hat, 3, 5 + bob, {
    "...OO.....................",
    "..O431OO..................",
    ".O432112O.................",
    "..O32110O.................",
    ".O432100O...OO............",
    "..O32100O..O43O...........",
    "...O210O....O2O...........",
    "....OOO......O............",
  }, C)

  -- Brazo cercano con garras largas ensangrentadas
  local nearArmX = 12 + armSwing
  lib.blitAscii(imgs.body_base, nearArmX, 14 + bob, {
    "O21O..",
    "O210O.",
    ".O110O",
    "..O11O",
    "...OOO",
  }, C)
  lib.blitAscii(imgs.props_overlay, nearArmX + 3, 17 + bob, {
    ".OO.",
    "FFBO",
    "R.RF",
  }, C)
end

-- ============================================================================
-- ESTADO MUERTO (dead, frame 15)
-- ============================================================================
local function drawDead(imgs)
  lib.drawShadow(imgs.shadow, 15.5, 27.5, 13.0, 3.1)

  lib.blitAscii(imgs.body_base, 2, 16, {
    ".....OO...................",
    "....O21O..OOOOOOOO........",
    "...O1r11OO22111111OO......",
    "..O11222112111111111OO....",
    ".O22111111112221111111OO..",
    "O24210O01111222111001244OO",
    "O121S00011111111100112443O",
    "O011OrFO0110011100111222O.",
    ".OO0rrrO00O.O00O.OO011OO..",
    "...OOOOO.OO..OO....OOO....",
  }, C)

  lib.blitAscii(imgs.clothing, 2, 19, {
    ".........ooddo............",
    "........odrrRdoooo........",
    "........odddoTttApo.......",
    ".........oddooppTTpo......",
    "..........ooooppppo.......",
    ".............ooooo........",
  }, C)

  lib.blitAscii(imgs.hair_hat, 2, 17, {
    ".......O431O..............",
    "......O43210O.............",
    "......O32100O.............",
    ".......O210O..............",
    "........OOO...............",
  }, C)

  lib.blitAscii(imgs.props_overlay, 2, 25, {
    "......F.F.....B.F.........",
    "......R.R.....O.R.........",
  }, C)
end

-- Componer los 15 frames
do
  local imgs1 = lib.newLayerImages(spr, layers, 1)
  drawFront(imgs1, 0, 0, 0, 0, 0, 0)
  lib.commitLayerImages(spr, layers, 1, imgs1)

  local imgs2 = lib.newLayerImages(spr, layers, 2)
  drawFront(imgs2, 1, 0, 0, 0, 0, 1)
  lib.commitLayerImages(spr, layers, 2, imgs2)
end

local walkDownParams = {
  {  0,  0, -2, -1,  1, -1 },
  { -1, -1, -1,  0,  0,  0 },
  {  0, -2,  0,  1, -1,  1 },
  { -1, -1, -1,  0,  0,  0 },
}
for i = 1, 4 do
  local f = 2 + i
  local p = walkDownParams[i]
  local imgs = lib.newLayerImages(spr, layers, f)
  drawFront(imgs, p[1], p[2], p[3], p[4], p[5], p[6])
  lib.commitLayerImages(spr, layers, f, imgs)
end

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

local walkSideParams = {
  {  0, -2,  2, -2,  0 },
  { -1,  1, -1,  0, -1 },
  {  0,  2, -2,  2,  0 },
  { -1, -1,  1,  0,  1 },
}
for i = 1, 4 do
  local f = 10 + i
  local p = walkSideParams[i]
  local imgs = lib.newLayerImages(spr, layers, f)
  drawSide(imgs, p[1], p[2], p[3], p[4], p[5])
  lib.commitLayerImages(spr, layers, f, imgs)
end

do
  local imgs = lib.newLayerImages(spr, layers, 15)
  drawDead(imgs)
  lib.commitLayerImages(spr, layers, 15, imgs)
end

spr:saveAs(outPath)
print("OK sprite: " .. outPath)
