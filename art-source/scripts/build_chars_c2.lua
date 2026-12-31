-- build_chars_c2.lua
-- Sub-tanda C2: 5 Roles del Pueblo:
--   char_comisario, char_curandera, char_baqueano, char_intendente, char_cura
-- Todos 32x32 RGBA, 5 capas, 15 frames, 5 frame tags, paleta san_jaime.gpl, sel-out sin #000000.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local H = require("lib_human")
local lib = H.lib
local P = H.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local charsDir = app.fs.joinPath(rootDir, "art-source", "chars")

local SKIN_WARM = { hi = P.skin_hi, base = P.skin_base, tan = P.skin_tan, shadow = P.skin_shadow }
local SKIN_TAN  = { hi = P.skin_base, base = P.skin_tan, tan = P.skin_shadow, shadow = P.wood }

local function drawShirtTorso(imgs, dir, bob, cHi, cMid, cDark, outC, collarCol, beltCol, buckleCol)
  if dir == "dead" then
    lib.rect(imgs.clothing, 11, 21, 10, 7, outC)
    lib.rect(imgs.clothing, 12, 22, 8, 5, cMid)
    lib.rect(imgs.clothing, 12, 22, 8, 1, cHi)
    if beltCol then lib.rect(imgs.clothing, 19, 22, 1, 5, beltCol) end
    return
  end
  if dir == "down" or dir == "up" then
    lib.rect(imgs.clothing, 10, 13 + bob, 12, 9, outC)
    lib.rect(imgs.clothing, 11, 14 + bob, 10, 7, cMid)
    lib.rect(imgs.clothing, 11, 14 + bob, 3, 6, cHi)
    lib.rect(imgs.clothing, 18, 15 + bob, 3, 6, cDark)
    if dir == "down" and collarCol then
      lib.rect(imgs.clothing, 14, 13 + bob, 4, 2, collarCol)
    end
    if beltCol then
      lib.rect(imgs.clothing, 11, 20 + bob, 10, 2, beltCol)
      if buckleCol and dir == "down" then
        lib.rect(imgs.clothing, 15, 20 + bob, 2, 2, buckleCol)
      end
    end
  elseif dir == "side" then
    lib.rect(imgs.clothing, 12, 13 + bob, 8, 9, outC)
    lib.rect(imgs.clothing, 13, 14 + bob, 6, 7, cMid)
    lib.rect(imgs.clothing, 16, 14 + bob, 3, 6, cHi)
    lib.rect(imgs.clothing, 13, 15 + bob, 2, 6, cDark)
    if beltCol then
      lib.rect(imgs.clothing, 13, 20 + bob, 6, 2, beltCol)
      if buckleCol then lib.px(imgs.clothing, 18, 20 + bob, buckleCol) end
    end
  end
end

-- ============================================================================
-- 7. char_comisario: Uniforme policial azul/gris con gorra visera, placa dorada y cinturon
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_comisario.aseprite"),
  palettePath = palettePath,
  outline = P.out_slate,
  skin = SKIN_WARM,
  eyes = P.out_plum,
  pants = { dark = P.out_slate, mid = P.police_dark, hi = P.police_mid },
  shoes = { dark = P.out_plum, mid = P.fur_dark }, -- borcegos policiales
  sleeveColors = { dark = P.police_dark, mid = P.police_mid, hi = P.denim },
  drawClothing = function(imgs, dir, bob)
    drawShirtTorso(imgs, dir, bob, P.denim, P.police_mid, P.police_dark, P.out_slate, P.cal, P.out_espresso, P.gold)
    if dir == "down" then
      -- Corbata oscura + charreteras doradas + PLACA DORADA en pecho izquierdo
      lib.rect(imgs.clothing, 15, 14 + bob, 2, 5, P.police_dark)
      lib.rect(imgs.clothing, 11, 14 + bob, 2, 1, P.gold)
      lib.rect(imgs.clothing, 19, 14 + bob, 2, 1, P.gold)
      lib.rect(imgs.clothing, 18, 16 + bob, 2, 2, P.gold)
      lib.px(imgs.clothing, 18, 16 + bob, P.cream)
    elseif dir == "side" then
      lib.rect(imgs.clothing, 15, 14 + bob, 2, 1, P.gold)
      lib.rect(imgs.clothing, 17, 16 + bob, 2, 2, P.gold)
    elseif dir == "dead" then
      lib.rect(imgs.clothing, 14, 23, 2, 2, P.gold)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    -- Gorra policial con visera brillante y escudo dorado + bigote autoritario
    local C = { ['O']=P.out_slate, ['1']=P.police_dark, ['2']=P.police_mid, ['3']=P.denim, ['G']=P.gold, ['C']=P.cream, ['V']=P.out_plum }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 2, 19, {
        ".OOOOOO.",
        "O23G211O",
        "OVVVV11O",
        ".OOOOOO.",
      }, C)
    elseif dir == "down" then
      lib.blitAscii(imgs.hair_hat, 9, 1 + bob, {
        "..OOOOOOOOOO..",
        ".O2332GG2211O.",
        "O2222GCCG2111O",
        ".O1111111111O.",
        ".OVVVVVVVVVVO.",
        "..OOOOOOOOOO..",
      }, C)
      lib.rect(imgs.hair_hat, 14, 10 + bob, 4, 1, P.fur_dark) -- bigote
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 9, 1 + bob, {
        "..OOOOOOOOOO..",
        ".O2322222111O.",
        "O222222111111O",
        ".O1111111111O.",
        "..OOOOOOOOOO..",
        "..OVVVVVVVVO..",
        "..OVVVVVVVVO..",
        "...OOOOOOOO...",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 9, 1 + bob, {
        "..OOOOOOOOO...",
        ".O23322211GO..",
        "O222211111CGO.",
        ".O11111111VVVO",
        "..OOOOOOOOOOO.",
      }, C)
      lib.rect(imgs.hair_hat, 18, 10 + bob, 3, 1, P.fur_dark)
    end
  end,
  drawProps = function(imgs, dir, bob)
    -- Baston policial (tonfa) al costado / en mano
    local C = { ['O']=P.out_slate, ['D']=P.fur_dark, ['S']=P.stone_mid }
    if dir == "down" then
      lib.blitAscii(imgs.props_overlay, 22, 18 + bob, {
        "OS",
        "OD",
        "OD",
        "OD",
        "OO",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.props_overlay, 7, 18 + bob, {
        "SO",
        "DO",
        "DO",
        "DO",
        "OO",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.props_overlay, 19, 19 + bob, {
        "OSDDDO",
        ".OOOO.",
      }, C)
    end
  end,
})

-- ============================================================================
-- 8. char_curandera: Pañuelo/chal verde hierba o tierra, bolso de tela y ramillete de yuyos
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_curandera.aseprite"),
  palettePath = palettePath,
  outline = P.out_pine,
  skin = SKIN_TAN,
  eyes = P.out_plum,
  pants = { dark = P.timber, mid = P.wood, hi = P.tierra },
  shoes = { dark = P.out_espresso, mid = P.timber },
  robeMode = true,
  robeColors = { dark = P.wood, mid = P.tierra, hi = P.ochre },
  sleeveColors = { dark = P.foliage, mid = P.grass_dark, hi = P.mystic_green },
  drawClothing = function(imgs, dir, bob)
    -- Chal verde hierba envolviendo hombros + bolso de tela cruzado
    drawShirtTorso(imgs, dir, bob, P.grass_hi, P.mystic_green, P.grass_dark, P.out_pine, P.ochre, P.timber, nil)
    if dir == "down" then
      -- Punta triangular del chal verde + correa y bolso de tela al costado
      lib.blitAscii(imgs.clothing, 11, 14 + bob, {
        "..........",
        "..........",
        "........OO",
        ".......OPP",
        "......OPpP",
        ".......OOO",
      }, { ['O']=P.out_espresso, ['P']=P.plaza, ['p']=P.tierra })
      lib.rect(imgs.clothing, 14, 19 + bob, 4, 2, P.mystic_green)
      lib.rect(imgs.clothing, 15, 21 + bob, 2, 1, P.grass_hi)
    elseif dir == "side" then
      -- Bolso de tela colgando a la cadera
      lib.rect(imgs.clothing, 12, 18 + bob, 4, 4, P.out_espresso)
      lib.rect(imgs.clothing, 13, 19 + bob, 2, 2, P.plaza)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    -- Pañuelo verde-ocre cubriendo el cabello oscuro con mechones canosos
    local C = {
      ['O']=P.out_pine, ['1']=P.grass_dark, ['2']=P.mystic_green, ['3']=P.grass_hi,
      ['G']=P.ochre, ['H']=P.fur_dark, ['S']=P.sidewalk,
    }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 3, 20, {
        ".OOOOOO.",
        "O23G211O",
        "OH111O..",
      }, C)
    elseif dir == "down" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO..",
        ".O23322111O.",
        "O2GGGGGGGG1O",
        "O21SH..HS11O",
        "O1HO....OH1O",
        ".OO......OO.",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO..",
        ".O23222111O.",
        "O2GGGGGGGG1O",
        "O2222111111O",
        "O1121111111O",
        ".O111GG111O.",
        "..OO1111OO..",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 9, 3 + bob, {
        "...OOOOOOOO.",
        "..O23322111O",
        ".O2GGGGGGGGO",
        "O121111S1O..",
        ".O1111HO....",
        "..OOOO......",
      }, C)
    end
  end,
  drawProps = function(imgs, dir, bob)
    -- RAMILLETE DE YUYOS PROTECTORES EN MANO (verde brillante + florcitas doradas/menta)
    local C = { ['O']=P.out_pine, ['G']=P.mystic_green, ['M']=P.aura_mint, ['Y']=P.gold, ['T']=P.wood }
    if dir == "down" then
      lib.blitAscii(imgs.props_overlay, 21, 16 + bob, {
        ".OMY.",
        "OGMGO",
        "OOGGO",
        "..OT.",
        "..OT.",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.props_overlay, 6, 16 + bob, {
        ".YMO.",
        "OGMGO",
        "OGGOO",
        ".TO..",
        ".TO..",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.props_overlay, 20, 16 + bob, {
        "..MYO",
        ".GMGO",
        "OTGO.",
        "OT...",
      }, C)
    elseif dir == "dead" then
      lib.blitAscii(imgs.props_overlay, 11, 26, {
        "OTOGMGYO",
        "..OOGMO.",
      }, C)
    end
  end,
})

-- ============================================================================
-- 9. char_baqueano: Sombrero de ala ancha de cuero, poncho al hombro y linterna calida
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_baqueano.aseprite"),
  palettePath = palettePath,
  outline = P.out_espresso,
  skin = SKIN_TAN,
  eyes = P.out_plum,
  pants = { dark = P.timber, mid = P.fur_mid, hi = P.fur_light },
  shoes = { dark = P.out_espresso, mid = P.timber }, -- botas de cuero de campo
  sleeveColors = { dark = P.timber, mid = P.wood, hi = P.tierra },
  drawClothing = function(imgs, dir, bob)
    drawShirtTorso(imgs, dir, bob, P.ochre, P.tierra, P.wood, P.out_espresso, P.cal, P.timber, P.gold)
    -- Poncho doblado cruzado sobre el hombro izquierdo con rayas criollas
    if dir == "down" or dir == "up" then
      lib.blitAscii(imgs.clothing, 10, 13 + bob, {
        "OOOOOO......",
        "O32132O.....",
        ".O3r232O....",
        "..O32132O...",
        "...O3r232O..",
        "....OOOOOO..",
      }, { ['O']=P.out_espresso, ['1']=P.timber, ['2']=P.tierra, ['3']=P.ochre, ['r']=P.crimson })
    elseif dir == "side" then
      lib.rect(imgs.clothing, 12, 13 + bob, 5, 6, P.tierra)
      lib.rect(imgs.clothing, 13, 14 + bob, 3, 1, P.crimson)
      lib.rect(imgs.clothing, 13, 16 + bob, 3, 1, P.ochre)
    elseif dir == "dead" then
      lib.rect(imgs.clothing, 12, 22, 6, 2, P.tierra)
      lib.rect(imgs.clothing, 13, 23, 4, 1, P.crimson)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    -- Sombrero de ala ancha de cuero marron oscuro (bien distinto al de paja amarillo del Pombero!)
    local C = { ['O']=P.out_espresso, ['1']=P.timber, ['2']=P.wood, ['3']=P.tierra, ['G']=P.ochre }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 2, 19, {
        "..OOOOOO..",
        ".O232111O.",
        "O12G11111O",
        ".OOOOOOOO.",
      }, C)
    elseif dir == "down" then
      lib.blitAscii(imgs.hair_hat, 7, 2 + bob, {
        ".....OOOOOOOO.....",
        "....O23322111O....",
        "....O1GGGGGG1O....",
        ".OOOO22211111OOOO.",
        "O2322111111111111O",
        ".OOOOOOOOOOOOOOOO.",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 7, 2 + bob, {
        ".....OOOOOOOO.....",
        "....O23222111O....",
        "....O1GGGGGG1O....",
        ".OOOO22111111OOOO.",
        "O2211111111111111O",
        ".OOOOOOOOOOOOOOOO.",
        "....O11111111O....",
        "....O11111111O....",
        ".....OOOOOOOO.....",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 7, 2 + bob, {
        ".....OOOOOOOO.....",
        "....O23322111O....",
        "....O1GGGGGG1O....",
        ".OOOO22211112OOOO.",
        "O1111111111223321O",
        ".OOOOOOOOOOOOOOOO.",
      }, C)
    end
  end,
  drawProps = function(imgs, dir, bob, phase)
    -- LINTERNA DE CAMPO ENCENDIDA en mano (brillo calido dorado/crema!)
    local glow = (phase % 2 == 1) and P.cream or P.gold
    local C = { ['O']=P.out_espresso, ['M']=P.stone_dark, ['A']=P.amber, ['G']=P.gold, ['C']=glow }
    if dir == "down" then
      lib.blitAscii(imgs.props_overlay, 22, 18 + bob, {
        ".OO.",
        "OAAO",
        "OCGO",
        "OGAO",
        "OMMO",
        ".OO.",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.props_overlay, 6, 18 + bob, {
        ".OO.",
        "OAAO",
        "OGCO",
        "OAGO",
        "OMMO",
        ".OO.",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.props_overlay, 20, 18 + bob, {
        ".OO.",
        "OAAO",
        "OCGO",
        "OGAO",
        "OMMO",
        ".OO.",
      }, C)
    elseif dir == "dead" then
      lib.blitAscii(imgs.props_overlay, 12, 26, {
        "OMGAO",
        "OACGO",
      }, C)
    end
  end,
})

-- ============================================================================
-- 10. char_intendente: Traje formal oscuro con BANDA MUNICIPAL celeste/blanca y detalle dorado
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_intendente.aseprite"),
  palettePath = palettePath,
  outline = P.out_slate,
  skin = SKIN_WARM,
  eyes = P.out_plum,
  pants = { dark = P.out_slate, mid = P.stone_dark, hi = P.stone_mid },
  shoes = { dark = P.out_plum, mid = P.fur_dark },
  sleeveColors = { dark = P.out_slate, mid = P.stone_dark, hi = P.stone_mid },
  drawClothing = function(imgs, dir, bob)
    drawShirtTorso(imgs, dir, bob, P.stone_mid, P.stone_dark, P.out_slate, P.out_slate, P.cream, P.out_espresso, P.gold)
    if dir == "down" then
      -- Camisa blanca + BANDA MUNICIPAL CELESTE-BLANCA-CELESTE diagonal + escarapela dorada!
      lib.rect(imgs.clothing, 14, 14 + bob, 4, 3, P.cream)
      lib.blitAscii(imgs.clothing, 11, 14 + bob, {
        "BB........",
        ".CBB......",
        "..BCBB....",
        "...CBCB...",
        "....BCGG..",
        ".....BGG..",
      }, { ['B']=P.holy_cyan, ['C']=P.cream, ['G']=P.gold })
    elseif dir == "up" then
      -- Banda cruzando la espalda del saco
      lib.blitAscii(imgs.clothing, 11, 14 + bob, {
        "........BB",
        "......BBC.",
        "....BBCB..",
        "...BCBC...",
        "..BBCB....",
        ".BBC......",
      }, { ['B']=P.holy_cyan, ['C']=P.cream })
    elseif dir == "side" then
      -- Banda visible de perfil
      lib.rect(imgs.clothing, 16, 14 + bob, 2, 2, P.holy_cyan)
      lib.rect(imgs.clothing, 15, 16 + bob, 2, 2, P.cream)
      lib.rect(imgs.clothing, 14, 18 + bob, 2, 2, P.holy_cyan)
      lib.px(imgs.clothing, 17, 19 + bob, P.gold)
    elseif dir == "dead" then
      lib.rect(imgs.clothing, 13, 22, 2, 5, P.holy_cyan)
      lib.rect(imgs.clothing, 15, 22, 1, 5, P.cream)
      lib.rect(imgs.clothing, 16, 22, 2, 5, P.holy_cyan)
      lib.px(imgs.clothing, 15, 24, P.gold)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    -- Cabello peinado prolijo con sienes canosas (aspecto autoridad municipal)
    local C = { ['O']=P.out_slate, ['1']=P.fur_dark, ['2']=P.fur_mid, ['S']=P.sidewalk, ['C']=P.plaza }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 4, 20, {
        ".OOOOO.",
        "OS2211O",
        "O11O...",
      }, C)
    elseif dir == "down" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO..",
        ".O2222C211O.",
        "OS22222211SO",
        "OSO......OSO",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO..",
        ".O22222111O.",
        "OS22221111SO",
        "OS11111111SO",
        ".O11111111O.",
        "..OOOOOOOO..",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO.",
        ".O2222C211O",
        "OS2221111OO",
        "OS111O.....",
        ".OOO.......",
      }, C)
    end
  end,
  drawProps = function(imgs, dir, bob)
    -- Acta / pergamino municipal enrollado con cinta celeste en mano
    local C = { ['O']=P.out_espresso, ['W']=P.cream, ['P']=P.plaza, ['B']=P.holy_cyan }
    if dir == "down" then
      lib.blitAscii(imgs.props_overlay, 22, 18 + bob, {
        "OWO",
        "OBO",
        "OPO",
        "OWO",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.props_overlay, 7, 18 + bob, {
        "OWO",
        "OBO",
        "OPO",
        "OWO",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.props_overlay, 20, 19 + bob, {
        "OWBPO",
        ".OOO.",
      }, C)
    end
  end,
})

-- ============================================================================
-- 11. char_cura: Sotana negra/violacea oscura, cuello clerical blanco y cruz dorada visible
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_cura.aseprite"),
  palettePath = palettePath,
  outline = P.out_plum,
  skin = SKIN_WARM,
  eyes = P.out_plum,
  pants = { dark = P.out_plum, mid = P.fur_dark, hi = P.violet_dark },
  shoes = { dark = P.out_plum, mid = P.fur_dark },
  robeMode = true,
  robeColors = { dark = P.out_plum, mid = P.fur_dark, hi = P.violet_dark },
  sleeveColors = { dark = P.out_plum, mid = P.fur_dark, hi = P.violet_dark },
  drawClothing = function(imgs, dir, bob)
    drawShirtTorso(imgs, dir, bob, P.violet_dark, P.fur_dark, P.out_plum, P.out_plum, nil, P.violet_dark, nil)
    if dir == "down" then
      -- CUELLO CLERICAL BLANCO INCONFUNDIBLE + cordon/cruz dorada en el pecho
      lib.rect(imgs.clothing, 13, 13 + bob, 6, 2, P.out_plum)
      lib.rect(imgs.clothing, 14, 13 + bob, 4, 2, P.cream)
      lib.px(imgs.clothing, 15, 16 + bob, P.gold)
      lib.px(imgs.clothing, 16, 16 + bob, P.gold)
      lib.rect(imgs.clothing, 15, 17 + bob, 2, 3, P.amber)
      -- Ribete violaceo sutil en la sotana
      lib.rect(imgs.clothing, 15, 21, 2, 6, P.violet_dark)
    elseif dir == "side" then
      lib.rect(imgs.clothing, 15, 13 + bob, 4, 2, P.cream)
    elseif dir == "dead" then
      lib.rect(imgs.clothing, 11, 22, 2, 5, P.cream)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    -- Cabello corto prolijo oscuro con leve tonsura/claro arriba
    local C = { ['O']=P.out_plum, ['1']=P.fur_dark, ['2']=P.fur_mid, ['S']=P.sidewalk }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 4, 20, {
        ".OOOOO.",
        "O22111O",
        "O11O...",
      }, C)
    elseif dir == "down" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO..",
        ".O122SS221O.",
        "O1211111121O",
        "O1O......O1O",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO..",
        ".O122SS221O.",
        "O1122222211O",
        "O1111111111O",
        ".O11111111O.",
        "..OOOOOOOO..",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO.",
        ".O122SS211O",
        "O11211111OO",
        "O111O......",
        ".OOO.......",
      }, C)
    end
  end,
  drawProps = function(imgs, dir, bob)
    -- CRUZ DORADA BRILLANTE EN MANO (muy reconocible de noche!)
    local C = { ['O']=P.out_espresso, ['A']=P.amber, ['G']=P.gold, ['C']=P.cream }
    if dir == "down" then
      lib.blitAscii(imgs.props_overlay, 21, 14 + bob, {
        "..O..",
        ".OCO.",
        "OCGGO",
        ".OGO.",
        ".OAO.",
        ".OAO.",
        "..O..",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.props_overlay, 6, 14 + bob, {
        "..O..",
        ".OCO.",
        "OGGCO",
        ".OGO.",
        ".OAO.",
        ".OAO.",
        "..O..",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.props_overlay, 20, 14 + bob, {
        "..O..",
        ".OCO.",
        "OCGGO",
        ".OGO.",
        ".OAO.",
        ".OAO.",
        "..O..",
      }, C)
    elseif dir == "dead" then
      lib.blitAscii(imgs.props_overlay, 11, 25, {
        "..O..",
        "OCGAO",
        "..O..",
      }, C)
    end
  end,
})
