-- build_chars_c1.lua
-- Sub-tanda C1: 4 Civiles (char_aldeano_01..04) + 2 Independientes (char_primo_juan, char_lider_umbanda)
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

-- Helper: camisa / torso basico con sombreado top-left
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
      lib.px(imgs.clothing, 15, 16 + bob, cDark)
      lib.px(imgs.clothing, 15, 18 + bob, cDark)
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
-- 1. char_aldeano_01: Vecino con camisa clara remangada, pantalon de campo y alpargatas
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_aldeano_01.aseprite"),
  palettePath = palettePath,
  outline = P.out_espresso,
  skin = SKIN_WARM,
  eyes = P.out_plum,
  pants = { dark = P.timber, mid = P.wood, hi = P.tierra },
  shoes = { dark = P.sidewalk, mid = P.cal }, -- alpargatas claras
  sleeveColors = { dark = P.sidewalk, mid = P.plaza, hi = P.cal },
  drawClothing = function(imgs, dir, bob)
    drawShirtTorso(imgs, dir, bob, P.cream, P.cal, P.plaza, P.out_espresso, P.skin_tan, P.timber, P.ochre)
    -- Mangas remangadas (antebrazos descubiertos en piel en vistas front/back)
    if dir == "down" or dir == "up" then
      lib.rect(imgs.clothing, 9,  15 + bob, 2, 2, P.cal)
      lib.rect(imgs.clothing, 21, 15 + bob, 2, 2, P.plaza)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    local C = { ['O']=P.out_espresso, ['1']=P.timber, ['2']=P.wood, ['3']=P.tierra }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 4, 20, {
        ".OOOOO.",
        "O23211O",
        "O211O..",
      }, C)
    elseif dir == "down" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO..",
        ".O23322111O.",
        "O2322221111O",
        "O21O....O11O",
        "O1O......O1O",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO..",
        ".O23222111O.",
        "O2222211111O",
        "O2222111111O",
        "O1121111111O",
        ".O11111111O.",
        "..OOOOOOOO..",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO.",
        ".O23322111O",
        "O22222111OO",
        "O21111O....",
        "O111O......",
        ".OOO.......",
      }, C)
    end
  end,
  drawProps = function(imgs, dir, bob)
    -- Pañuelito de campo celeste/tierra en el bolsillo trasero o cuello sutil
    if dir == "down" then
      lib.px(imgs.props_overlay, 18, 16 + bob, P.tierra)
      lib.px(imgs.props_overlay, 19, 16 + bob, P.ochre)
    end
  end,
})

-- ============================================================================
-- 2. char_aldeano_02: Vecina con vestido/blusa calida del litoral y pelo recogido con pañuelo
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_aldeano_02.aseprite"),
  palettePath = palettePath,
  outline = P.out_espresso,
  skin = SKIN_WARM,
  eyes = P.out_plum,
  pants = { dark = P.brick, mid = P.terracotta, hi = P.ochre },
  shoes = { dark = P.timber, mid = P.wood },
  robeMode = true,
  robeColors = { dark = P.brick, mid = P.terracotta, hi = P.ochre },
  sleeveColors = { dark = P.tierra, mid = P.ochre, hi = P.gold },
  drawClothing = function(imgs, dir, bob)
    drawShirtTorso(imgs, dir, bob, P.gold, P.ochre, P.tierra, P.out_espresso, P.cream, P.brick, P.gold)
    if dir == "down" then
      -- Delantal claro en el frente del vestido litoraleño
      lib.rect(imgs.clothing, 13, 22, 6, 4, P.cal)
      lib.rect(imgs.clothing, 13, 25, 6, 1, P.plaza)
    elseif dir == "up" then
      -- Lazito blanco del delantal atado atras
      lib.rect(imgs.clothing, 14, 21, 4, 1, P.cal)
      lib.px(imgs.clothing, 14, 22, P.plaza)
      lib.px(imgs.clothing, 17, 22, P.plaza)
    elseif dir == "dead" then
      lib.rect(imgs.clothing, 19, 22, 6, 5, P.terracotta)
      lib.rect(imgs.clothing, 19, 22, 6, 1, P.ochre)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    local C = {
      ['O']=P.out_espresso, ['1']=P.fur_dark, ['2']=P.timber, ['3']=P.wood,
      ['R']=P.cal, ['r']=P.crimson, ['G']=P.gold,
    }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 3, 20, {
        "..OOOOO.",
        ".O21rR1O",
        "O121rO..",
      }, C)
    elseif dir == "down" then
      -- Pelo oscuro recogido con pañuelo/vincha carmesi-crema
      lib.blitAscii(imgs.hair_hat, 10, 2 + bob, {
        "....OOOO....",
        "...O1221O...",
        "..OORrrROO..",
        ".O23111121O.",
        "O211O..O111O",
        "O11O....O11O",
        "O1O......O1O",
      }, C)
    elseif dir == "up" then
      -- Rodete recogido con lazo rojo-crema
      lib.blitAscii(imgs.hair_hat, 10, 2 + bob, {
        "....OOOO....",
        "...O1221O...",
        "..OORrrROO..",
        ".O22111111O.",
        "O2111rR1111O",
        "O1111221111O",
        ".O11111111O.",
        "..OOOOOOOO..",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 9, 2 + bob, {
        "...OOOO.....",
        "..O1221O....",
        "..OORrrROO..",
        ".O22111121O.",
        "O121111O....",
        ".O1111O.....",
        "..OOOO......",
      }, C)
    end
  end,
  drawProps = function(imgs, dir, bob)
    -- Aretes dorados / pulsera sutil
    if dir == "down" then
      lib.px(imgs.props_overlay, 11, 9 + bob, P.gold)
      lib.px(imgs.props_overlay, 20, 9 + bob, P.gold)
    end
  end,
})

-- ============================================================================
-- 3. char_aldeano_03: Vecino con boina tradicional, chaleco/poncho liviano ocre/terracota
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_aldeano_03.aseprite"),
  palettePath = palettePath,
  outline = P.out_espresso,
  skin = SKIN_TAN,
  eyes = P.out_plum,
  pants = { dark = P.out_slate, mid = P.stone_dark, hi = P.stone_mid },
  shoes = { dark = P.timber, mid = P.wood },
  sleeveColors = { dark = P.plaza, mid = P.cal, hi = P.cream },
  drawClothing = function(imgs, dir, bob)
    -- Camisa clara debajo + chaleco/poncho terracota abierto
    drawShirtTorso(imgs, dir, bob, P.terracotta, P.brick, P.tierra, P.out_espresso, P.cal, P.timber, P.gold)
    if dir == "down" then
      lib.rect(imgs.clothing, 14, 14 + bob, 4, 6, P.cal)
      lib.rect(imgs.clothing, 15, 14 + bob, 2, 2, P.crimson) -- pañuelo criollo chico
    elseif dir == "side" then
      lib.rect(imgs.clothing, 17, 14 + bob, 2, 5, P.cal)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    local C = { ['O']=P.out_plum, ['1']=P.police_dark, ['2']=P.stone_dark, ['3']=P.stone_mid, ['M']=P.fur_dark }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 3, 20, {
        ".OOOOOO.",
        "O232111O",
        ".OOOOOO.",
      }, C)
    elseif dir == "down" then
      -- Boina tradicional inclinada + bigote criollo
      lib.blitAscii(imgs.hair_hat, 9, 2 + bob, {
        "...OOOOOOOO..",
        ".OO23332211O.",
        "O23322211111O",
        ".OOOOOOOOOOO.",
        "..O1......1O.",
      }, C)
      -- Bigote
      lib.rect(imgs.hair_hat, 14, 10 + bob, 4, 1, P.timber)
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 9, 2 + bob, {
        "...OOOOOOOO..",
        ".OO23222111O.",
        "O22221111111O",
        ".OOOOOOOOOOO.",
        "..O11111111O.",
        "...OOOOOOOO..",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 9, 2 + bob, {
        "..OOOOOOOO..",
        "OO23322111O.",
        "O222111111OO",
        ".OOOOOOOOOO.",
        "..O111O.....",
      }, C)
      lib.rect(imgs.hair_hat, 18, 10 + bob, 3, 1, P.timber)
    end
  end,
  drawProps = function(imgs, dir, bob)
    -- Faja criolla roja en cintura
    if dir == "down" or dir == "up" then
      lib.rect(imgs.props_overlay, 12, 20 + bob, 8, 1, P.crimson)
    end
  end,
})

-- ============================================================================
-- 4. char_aldeano_04: Vecina/joven con campera liviana verde oliva y jeans
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_aldeano_04.aseprite"),
  palettePath = palettePath,
  outline = P.out_pine,
  skin = SKIN_WARM,
  eyes = P.out_plum,
  pants = { dark = P.police_dark, mid = P.police_mid, hi = P.denim }, -- jeans clasicos
  shoes = { dark = P.stone_dark, mid = P.cal }, -- zapatillas
  sleeveColors = { dark = P.foliage, mid = P.grass_dark, hi = P.grass_mid },
  drawClothing = function(imgs, dir, bob)
    drawShirtTorso(imgs, dir, bob, P.grass_mid, P.grass_dark, P.foliage, P.out_pine, P.cal, P.timber, P.sidewalk)
    if dir == "down" then
      -- Remera clara visible por la campera abierta
      lib.rect(imgs.clothing, 14, 14 + bob, 4, 6, P.cal)
      lib.rect(imgs.clothing, 15, 14 + bob, 2, 6, P.cream)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    local C = { ['O']=P.out_plum, ['1']=P.fur_dark, ['2']=P.fur_mid, ['3']=P.fur_light }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 3, 20, {
        ".OOOOOO.",
        "O232111O",
        "O1211O..",
        ".OOOO...",
      }, C)
    elseif dir == "down" then
      -- Media melena suelta hasta los hombros con flequillo
      lib.blitAscii(imgs.hair_hat, 9, 3 + bob, {
        "...OOOOOOOO...",
        "..O23322111O..",
        ".O2322211111O.",
        ".O211O..O111O.",
        ".O21O....O11O.",
        ".O21O....O11O.",
        ".O11O....O11O.",
        "..OO......OO..",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 9, 3 + bob, {
        "...OOOOOOOO...",
        "..O23222111O..",
        ".O2222111111O.",
        ".O2221111111O.",
        ".O2111111111O.",
        ".O1111111111O.",
        ".O1111111111O.",
        "..OOOOOOOOOO..",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 10, 3 + bob, {
        "..OOOOOOOO.",
        ".O23322111O",
        "O22221111OO",
        "O21111O....",
        "O2111O.....",
        "O1111O.....",
        ".OOOO......",
      }, C)
    end
  end,
  drawProps = function() end,
})

-- ============================================================================
-- 5. char_primo_juan: Figura solitaria intimidante, capa/ropa oscura gauchesca y facon brillante
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_primo_juan.aseprite"),
  palettePath = palettePath,
  outline = P.out_plum,
  skin = SKIN_TAN,
  eyes = P.scarlet, -- mirada intensa intimidante
  pants = { dark = P.out_plum, mid = P.fur_dark, hi = P.fur_mid },
  shoes = { dark = P.out_espresso, mid = P.timber }, -- botas altas oscuras
  sleeveColors = { dark = P.out_plum, mid = P.violet_dark, hi = P.violet_mid },
  drawClothing = function(imgs, dir, bob)
    -- Capa/campera oscura violacea-negruzca con cuello alto y pañuelo morado
    drawShirtTorso(imgs, dir, bob, P.violet_mid, P.violet_dark, P.fur_dark, P.out_plum, P.fur_dark, P.timber, P.bone)
    if dir == "down" or dir == "up" then
      -- Jirones de capa oscura a los costados
      lib.rect(imgs.clothing, 9,  15 + bob, 2, 7, P.violet_dark)
      lib.rect(imgs.clothing, 21, 15 + bob, 2, 7, P.fur_dark)
      lib.px(imgs.clothing, 9, 22 + bob, P.out_plum)
      lib.px(imgs.clothing, 22, 22 + bob, P.out_plum)
      if dir == "down" then
        -- Cuello bufanda tapando menton
        lib.rect(imgs.clothing, 12, 12 + bob, 8, 2, P.violet_dark)
        lib.rect(imgs.clothing, 13, 12 + bob, 6, 1, P.violet_mid)
      end
    elseif dir == "side" then
      -- Capa flotando levemente hacia atras
      lib.rect(imgs.clothing, 10, 15 + bob, 3, 7, P.violet_dark)
      lib.px(imgs.clothing, 9, 20 + bob, P.out_plum)
      lib.rect(imgs.clothing, 14, 12 + bob, 6, 2, P.violet_dark)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    local C = { ['O']=P.out_plum, ['1']=P.fur_dark, ['2']=P.violet_dark, ['3']=P.violet_mid, ['A']=P.stone_mid }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 2, 19, {
        "..OOOOOO.",
        ".O232111O",
        "O1112111O",
        ".OOOOOOO.",
      }, C)
    elseif dir == "down" then
      -- Sombrero oscuro calado de ala media-angosta que sombrea la mirada
      lib.blitAscii(imgs.hair_hat, 8, 2 + bob, {
        "....OOOOOOOO....",
        "...O23221111O...",
        "...O11333311O...",
        ".OOO22111111OOO.",
        "O21111111111111O",
        ".OOOOOOOOOOOOOO.",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 8, 2 + bob, {
        "....OOOOOOOO....",
        "...O22111111O...",
        "...O11333311O...",
        ".OOO11111111OOO.",
        "O11111111111111O",
        ".OOOOOOOOOOOOOO.",
        "...O11111111O...",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 8, 2 + bob, {
        "....OOOOOOOO....",
        "...O23221111O...",
        "...O11333311O...",
        ".OOO22111112OOO.",
        "O11111111111232O",
        ".OOOOOOOOOOOOOO.",
      }, C)
    end
  end,
  drawProps = function(imgs, dir, bob)
    -- FACON BRILLANTE EN MANO (acero + brillo blanco + empuñadura de madera)
    local C = { ['O']=P.out_slate, ['S']=P.sidewalk, ['H']=P.holy_sparkle, ['W']=P.cream, ['T']=P.wood, ['G']=P.gold }
    if dir == "down" then
      lib.blitAscii(imgs.props_overlay, 22, 16 + bob, {
        "...O.",
        "..OWO",
        ".OHWO",
        ".OSHO",
        "OGTO.",
        "OT...",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.props_overlay, 5, 16 + bob, {
        ".O...",
        "OWO..",
        "OWHO.",
        "OHSO.",
        ".OTGO",
        "...TO",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.props_overlay, 19, 17 + bob, {
        "......OO",
        "....OOWO",
        "..OOHWSO",
        "OTGOOSO.",
        ".OO.OO..",
      }, C)
    elseif dir == "dead" then
      lib.blitAscii(imgs.props_overlay, 11, 26, {
        "OTGOOHWWOO",
        ".OO.OSSOO.",
      }, C)
    end
  end,
})

-- ============================================================================
-- 6. char_lider_umbanda: Tunica ceremonial blanca con cintas rojas y verdes, guias y baculo/vela
-- ============================================================================
H.buildHumanCharacter({
  outPath = app.fs.joinPath(charsDir, "char_lider_umbanda.aseprite"),
  palettePath = palettePath,
  outline = P.out_pine,
  skin = SKIN_TAN,
  eyes = P.out_plum,
  pants = { dark = P.sidewalk, mid = P.plaza, hi = P.cal },
  shoes = { dark = P.timber, mid = P.wood },
  robeMode = true,
  robeColors = { dark = P.sidewalk, mid = P.cal, hi = P.cream },
  sleeveColors = { dark = P.sidewalk, mid = P.cal, hi = P.cream },
  drawClothing = function(imgs, dir, bob)
    drawShirtTorso(imgs, dir, bob, P.cream, P.cal, P.plaza, P.out_pine, P.cal, P.crimson, P.mystic_green)
    if dir == "down" then
      -- Cintas ceremoniales roja y verde cayendo sobre la tunica blanca + collares (guias)
      lib.rect(imgs.clothing, 13, 14 + bob, 6, 1, P.mystic_green)
      lib.rect(imgs.clothing, 14, 15 + bob, 4, 1, P.crimson)
      lib.px(imgs.clothing, 15, 16 + bob, P.gold)
      lib.px(imgs.clothing, 16, 16 + bob, P.aura_mint)
      -- Franjas verticales roja/verde en la falda de la tunica
      lib.rect(imgs.clothing, 14, 21, 1, 6, P.crimson)
      lib.rect(imgs.clothing, 17, 21, 1, 6, P.mystic_green)
      lib.rect(imgs.clothing, 11, 25, 10, 1, P.mystic_green)
    elseif dir == "up" then
      lib.rect(imgs.clothing, 14, 21, 1, 6, P.crimson)
      lib.rect(imgs.clothing, 17, 21, 1, 6, P.mystic_green)
      lib.rect(imgs.clothing, 11, 25, 10, 1, P.mystic_green)
    elseif dir == "side" then
      lib.rect(imgs.clothing, 15, 20 + bob, 1, 6, P.crimson)
      lib.rect(imgs.clothing, 16, 20 + bob, 1, 6, P.mystic_green)
      lib.rect(imgs.clothing, 12, 24 + bob, 8, 1, P.mystic_green)
    elseif dir == "dead" then
      lib.rect(imgs.clothing, 12, 23, 8, 1, P.crimson)
      lib.rect(imgs.clothing, 12, 25, 8, 1, P.mystic_green)
    end
  end,
  drawHairHat = function(imgs, dir, bob)
    -- Turbante / pañuelo ceremonial blanco con banda verde y carmesi
    local C = { ['O']=P.out_pine, ['W']=P.cream, ['C']=P.cal, ['S']=P.plaza, ['G']=P.mystic_green, ['R']=P.crimson }
    if dir == "dead" then
      lib.blitAscii(imgs.hair_hat, 3, 20, {
        ".OOOOOO.",
        "OWWCCSSO",
        "OGGRRGGO",
      }, C)
    elseif dir == "down" then
      lib.blitAscii(imgs.hair_hat, 10, 2 + bob, {
        "..OOOOOOOO..",
        ".OWWCCCCCSO.",
        "OWWCCCCCCSSO",
        "OGGGRRRRGGGO",
        ".OOOOOOOOOO.",
      }, C)
    elseif dir == "up" then
      lib.blitAscii(imgs.hair_hat, 10, 2 + bob, {
        "..OOOOOOOO..",
        ".OWCCCCCCSO.",
        "OWCCCCCCSSSO",
        "OGGGRRRRGGGO",
        ".OOSSSSSSOO.",
        "...OOOOOO...",
      }, C)
    elseif dir == "side" then
      lib.blitAscii(imgs.hair_hat, 10, 2 + bob, {
        "..OOOOOOOO.",
        ".OWWCCCCSSO",
        "OWWCCCCSSSO",
        "OGGGRRRGGGO",
        ".OOOOOOOOO.",
      }, C)
    end
  end,
  drawProps = function(imgs, dir, bob, phase)
    -- Baculo ceremonial con vela roja encendida + destello verde mistico!
    local C = {
      ['O']=P.out_espresso, ['T']=P.timber, ['W']=P.wood,
      ['R']=P.crimson, ['r']=P.scarlet, ['G']=P.aura_mint, ['M']=P.mystic_green, ['C']=P.cream,
    }
    local flameTop = (phase % 2 == 1) and P.aura_mint or P.cream
    if dir == "down" then
      lib.blitAscii(imgs.props_overlay, 23, 10 + bob, {
        ".M.",
        "GCG",
        "OrO",
        "ORO",
        ".O.",
        "OTO",
        "OWO",
        "OTO",
        "OWO",
        "OTO",
        "OTO",
        "OTO",
        ".O.",
      }, C)
      lib.px(imgs.props_overlay, 24, 10 + bob, flameTop)
    elseif dir == "up" then
      lib.blitAscii(imgs.props_overlay, 6, 10 + bob, {
        ".M.",
        "GCG",
        "OrO",
        "ORO",
        ".O.",
        "OTO",
        "OWO",
        "OTO",
        "OWO",
        "OTO",
        "OTO",
        "OTO",
        ".O.",
      }, C)
      lib.px(imgs.props_overlay, 7, 10 + bob, flameTop)
    elseif dir == "side" then
      lib.blitAscii(imgs.props_overlay, 21, 10 + bob, {
        ".M.",
        "GCG",
        "OrO",
        "ORO",
        ".O.",
        "OTO",
        "OWO",
        "OTO",
        "OWO",
        "OTO",
        "OTO",
        "OTO",
        ".O.",
      }, C)
      lib.px(imgs.props_overlay, 22, 10 + bob, flameTop)
    elseif dir == "dead" then
      lib.blitAscii(imgs.props_overlay, 12, 27, {
        "OTOWOTOWOTORr",
      }, C)
    end
  end,
})
