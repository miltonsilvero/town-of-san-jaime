-- build_ui_icons.lua
-- Genera Prioridad 3.5 completa:
--   - 11 Retratos / Emblemas de Roles (32x32 px)
--   - 13 Iconos de Botones de Habilidad (24x24 px)
--   - 19 Iconos HUD, Fases, Chats, Controles, Badges de Aura y Sellos (24x24 px)
-- [ANOTADO — NO APLICAR EN CODIGO AUN] Solo exporta arte en /art-source/ui/static y /public/assets/ui.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local ui = require("lib_ui")
local P = ui.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local staticDir = app.fs.joinPath(rootDir, "art-source", "ui", "static")

local function makeIcon(name, w, h, fn)
  local spr = Sprite(w, h, ColorMode.RGB)
  spr:loadPalette(palettePath)
  local lyr = spr.layers[1]
  lyr.name = "ui"
  local img = Image(spr.spec)
  fn(img, w, h)
  ui.saveStatic(spr, lyr, img, app.fs.joinPath(staticDir, name .. ".aseprite"))
end

-- Helper: marco de retrato 32x32 segun faccion
local function drawPortraitFrame(img, bgTop, bgBot, borderHi, borderMid, outC)
  ui.rect(img, 1, 0, 30, 1, outC); ui.rect(img, 1, 31, 30, 1, outC)
  ui.rect(img, 0, 1, 1, 30, outC); ui.rect(img, 31, 1, 1, 30, outC)
  ui.rect(img, 1, 1, 30, 30, borderMid)
  ui.rect(img, 2, 1, 28, 1, borderHi); ui.rect(img, 1, 2, 1, 28, borderHi)
  ui.frameRect(img, 3, 3, 26, 26, outC)
  ui.verticalDitherGradient(img, 4, 4, 24, 24, {{0, bgTop}, {1, bgBot}})
end

-- Helper: busto humano base 32x32 (cabeza + hombros centrados en el retrato)
local function drawHumanBust(img, skin, shirtHi, shirtMid, outC, eyeCol)
  -- Hombros/pecho (y=20..27)
  ui.rect(img, 7,  20, 18, 8, outC)
  ui.rect(img, 8,  21, 16, 7, shirtMid)
  ui.rect(img, 8,  21, 5,  7, shirtHi)
  -- Cuello
  ui.rect(img, 14, 18, 4, 3, skin.shadow)
  -- Cabeza (x=10..21, y=9..19)
  ui.rect(img, 10, 9,  12, 11, outC)
  ui.rect(img, 11, 10, 10, 9,  skin.base)
  ui.rect(img, 11, 10, 3,  8,  skin.hi)
  ui.rect(img, 19, 11, 2,  7,  skin.tan)
  ui.rect(img, 11, 18, 10, 1,  skin.shadow)
  -- Ojos
  ui.blendPx(img, 13, 14, eyeCol or P.out_plum)
  ui.blendPx(img, 18, 14, eyeCol or P.out_plum)
  ui.blendPx(img, 15, 16, skin.tan); ui.blendPx(img, 16, 16, skin.tan)
end

local SKIN_W = { hi = P.skin_hi, base = P.skin_base, tan = P.skin_tan, shadow = P.skin_shadow }
local SKIN_T = { hi = P.skin_base, base = P.skin_tan, tan = P.skin_shadow, shadow = P.wood }

-- ============================================================================
-- A. 11 RETRATOS DE ROLES (32x32 px)
-- ============================================================================
-- 1. ui_role_lobizon
makeIcon("ui_role_lobizon", 32, 32, function(img)
  drawPortraitFrame(img, P.out_plum, P.crimson_dark, P.scarlet, P.crimson, P.out_plum)
  ui.blitAscii(img, 5, 5, {
    "..OO..........OO..",
    ".O31O........O13O.",
    ".O3r1O..OO..O1r3O.",
    ".O2drOOOOOOOOrd2O.",
    "..O223344332222O..",
    ".O32233333332223O.",
    "O3211223333221123O",
    "O21EG12344321GE12O",
    ".O11123444432111O.",
    "..O1223OOOO3221O..",
    "...O12FOddOF21O...",
    "....OO1rrrr1OO....",
    "..OO22OOOOOO22OO..",
    ".O22WWwRrrRwWW22O.",
    "O22WWwsr..srwWW22O",
    "O12Wws......swW21O",
  }, {
    ['O']=P.out_plum, ['1']=P.fur_dark, ['2']=P.fur_mid, ['3']=P.fur_light, ['4']=P.fur_hi,
    ['r']=P.crimson, ['d']=P.crimson_dark, ['R']=P.scarlet, ['E']=P.amber, ['G']=P.gold,
    ['F']=P.cream, ['W']=P.cal, ['w']=P.plaza, ['s']=P.sidewalk,
  })
end)

-- 2. ui_role_lobizon_alfa
makeIcon("ui_role_lobizon_alfa", 32, 32, function(img)
  drawPortraitFrame(img, P.out_slate, P.crimson_dark, P.gold, P.crimson, P.out_plum)
  ui.blitAscii(img, 4, 4, {
    "...OO............OO...",
    "..O21O...O44O...O12O..",
    "..O2r1O.O3223O.O1r2O..",
    "..O1dr1OOOOOOOO1rd1O..",
    "...O11223443221111O...",
    ".OO2112223322211112OO.",
    "O43100112332110011234O",
    "O320RG11233211GR01123O",
    ".O2001S2344321100012O.",
    "..O0112OOOO2111001O...",
    "...O01FOddOF1100O.....",
    "....OO0rrrr00OOO......",
    "..OO11OOOOOO11OO......",
    ".O11drrRrrRrrd11O.....",
    "O11d11F..S1111d11O....",
    "O01111.SF.1111110O....",
  }, {
    ['O']=P.out_plum, ['0']=P.out_slate, ['1']=P.fur_dark, ['2']=P.fur_mid, ['3']=P.fur_light, ['4']=P.fur_hi,
    ['r']=P.crimson, ['d']=P.crimson_dark, ['R']=P.scarlet, ['G']=P.gold, ['F']=P.cream, ['S']=P.bone,
  })
  ui.blendPx(img, 10, 9, P.cream); ui.blendPx(img, 11, 10, P.bone)
end)

-- 3. ui_role_pombero
makeIcon("ui_role_pombero", 32, 32, function(img)
  drawPortraitFrame(img, P.out_plum, P.timber, P.amber, P.crimson, P.out_espresso)
  ui.blitAscii(img, 4, 6, {
    "......OOOOOOOO......",
    ".....OHHhhhhppO.....",
    "....OHHhhhhppppO....",
    "....ObbbBBBBbbbO....",
    ".OOOOHHhhhhhppppOOO.",
    "OHhhppbbbbBBBBbbppBO",
    ".OOOOXXXXXXXXXXOOOO.",
    ".....X11111111X.....",
    ".....X1EG11GE1X.....",
    "......X122221X......",
    "...OOOMmPPffPmMOO...",
    "..OMmPPPffffPPPmMO..",
    ".OmPPPPmPffPmPPPPmO.",
    ".OrrcrrcrrcrrcrrcrO.",
    "..OPPPmPPPPPPmPPPO..",
  }, {
    ['O']=P.out_espresso, ['X']=P.out_plum, ['H']=P.gold, ['h']=P.ochre, ['p']=P.tierra, ['b']=P.wood, ['B']=P.timber,
    ['1']=P.fur_dark, ['2']=P.fur_mid, ['E']=P.amber, ['G']=P.gold, ['P']=P.fur_dark, ['m']=P.timber, ['M']=P.wood,
    ['f']=P.foliage, ['r']=P.crimson, ['c']=P.terracotta,
  })
end)

-- 4. ui_role_pueblerino
makeIcon("ui_role_pueblerino", 32, 32, function(img)
  drawPortraitFrame(img, P.police_mid, P.grass_dark, P.gold, P.wood, P.out_espresso)
  drawHumanBust(img, SKIN_W, P.cream, P.cal, P.out_espresso)
  ui.rect(img, 10, 7, 12, 4, P.wood); ui.rect(img, 11, 7, 8, 2, P.tierra)
  ui.frameRect(img, 10, 7, 12, 4, P.out_espresso)
  ui.rect(img, 14, 21, 4, 2, P.tierra)
end)

-- 5. ui_role_comisario
makeIcon("ui_role_comisario", 32, 32, function(img)
  drawPortraitFrame(img, P.police_dark, P.out_slate, P.gold, P.police_mid, P.out_slate)
  drawHumanBust(img, SKIN_W, P.denim, P.police_mid, P.out_slate)
  -- Gorra policial con escudo dorado + bigote + placa
  ui.rect(img, 9,  6, 14, 5, P.out_slate)
  ui.rect(img, 10, 7, 12, 3, P.police_mid)
  ui.rect(img, 15, 7, 2,  2, P.gold)
  ui.rect(img, 10, 10, 12, 1, P.out_plum)
  ui.rect(img, 14, 16, 4, 1, P.fur_dark)
  ui.rect(img, 18, 23, 3, 3, P.gold); ui.blendPx(img, 19, 24, P.cream)
end)

-- 6. ui_role_curandera
makeIcon("ui_role_curandera", 32, 32, function(img)
  drawPortraitFrame(img, P.foliage, P.out_pine, P.aura_mint, P.mystic_green, P.out_pine)
  drawHumanBust(img, SKIN_T, P.grass_hi, P.mystic_green, P.out_pine)
  -- Pañuelo verde y ocre + ramillete de yuyos al costado
  ui.rect(img, 9,  7, 14, 4, P.out_pine)
  ui.rect(img, 10, 8, 12, 2, P.mystic_green)
  ui.rect(img, 10, 10, 12, 1, P.ochre)
  ui.disc(img, 23, 21, 3.0, P.mystic_green); ui.disc(img, 23, 20, 1.5, P.aura_mint); ui.blendPx(img, 24, 19, P.gold)
end)

-- 7. ui_role_baqueano
makeIcon("ui_role_baqueano", 32, 32, function(img)
  drawPortraitFrame(img, P.timber, P.out_espresso, P.ochre, P.tierra, P.out_espresso)
  drawHumanBust(img, SKIN_T, P.ochre, P.tierra, P.out_espresso)
  -- Sombrero de cuero ala ancha + poncho diagonal
  ui.rect(img, 10, 6, 12, 4, P.out_espresso); ui.rect(img, 11, 7, 10, 2, P.wood); ui.rect(img, 11, 9, 10, 1, P.ochre)
  ui.rect(img, 6,  9, 20, 3, P.out_espresso); ui.rect(img, 7, 10, 18, 1, P.tierra)
  ui.strokeLine(img, 9, 21, 18, 27, 1.5, P.crimson)
  ui.disc(img, 23, 23, 2.5, P.gold); ui.blendPx(img, 23, 23, P.cream)
end)

-- 8. ui_role_intendente
makeIcon("ui_role_intendente", 32, 32, function(img)
  drawPortraitFrame(img, P.police_mid, P.out_slate, P.gold, P.holy_cyan, P.out_slate)
  drawHumanBust(img, SKIN_W, P.stone_mid, P.stone_dark, P.out_slate)
  ui.rect(img, 10, 7, 12, 4, P.fur_mid); ui.rect(img, 10, 9, 2, 2, P.sidewalk); ui.rect(img, 20, 9, 2, 2, P.sidewalk)
  -- Banda celeste-blanca-celeste + escarapela dorada
  ui.strokeLine(img, 9,  21, 20, 27, 1.5, P.holy_cyan)
  ui.strokeLine(img, 11, 21, 21, 26, 0.7, P.cream)
  ui.disc(img, 16, 24, 1.8, P.gold)
end)

-- 9. ui_role_cura
makeIcon("ui_role_cura", 32, 32, function(img)
  drawPortraitFrame(img, P.violet_dark, P.out_plum, P.holy_cyan, P.violet_mid, P.out_plum)
  drawHumanBust(img, SKIN_W, P.violet_dark, P.fur_dark, P.out_plum)
  ui.rect(img, 10, 7, 12, 3, P.fur_dark); ui.rect(img, 14, 7, 4, 2, P.sidewalk)
  -- Cuello clerical blanco + cruz dorada
  ui.rect(img, 13, 20, 6, 2, P.cream)
  ui.rect(img, 15, 22, 2, 5, P.gold); ui.rect(img, 13, 24, 6, 2, P.gold)
end)

-- 10. ui_role_primo_juan
makeIcon("ui_role_primo_juan", 32, 32, function(img)
  drawPortraitFrame(img, P.out_plum, P.violet_dark, P.violet_mid, P.violet_dark, P.out_plum)
  drawHumanBust(img, SKIN_T, P.violet_mid, P.violet_dark, P.out_plum, P.scarlet)
  -- Sombrero oscuro calado + bufanda + facon brillante
  ui.rect(img, 10, 6, 12, 4, P.out_plum); ui.rect(img, 11, 7, 10, 2, P.violet_dark)
  ui.rect(img, 7,  9, 18, 3, P.out_plum)
  ui.rect(img, 11, 18, 10, 3, P.violet_dark)
  ui.strokeLine(img, 20, 27, 26, 16, 1.2, P.holy_sparkle); ui.blendPx(img, 26, 16, P.cream)
end)

-- 11. ui_role_lider_umbanda
makeIcon("ui_role_lider_umbanda", 32, 32, function(img)
  drawPortraitFrame(img, P.out_pine, P.foliage, P.aura_mint, P.mystic_green, P.out_pine)
  drawHumanBust(img, SKIN_T, P.cream, P.cal, P.out_pine)
  -- Turbante blanco con banda verde/roja + collares guias + vela ritual
  ui.rect(img, 10, 6, 12, 5, P.cal); ui.rect(img, 11, 6, 10, 2, P.cream)
  ui.rect(img, 10, 9, 12, 2, P.mystic_green); ui.rect(img, 14, 9, 4, 2, P.crimson)
  ui.rect(img, 12, 21, 8, 1, P.mystic_green); ui.rect(img, 13, 22, 6, 1, P.crimson)
  ui.rect(img, 22, 21, 3, 6, P.crimson); ui.disc(img, 23, 19, 2.0, P.aura_mint); ui.blendPx(img, 23, 19, P.cream)
end)

-- ============================================================================
-- B. 13 ICONOS DE HABILIDADES (24x24 px)
-- ============================================================================
makeIcon("ui_ico_zarpazo", 24, 24, function(img)
  for _, off in ipairs({ -4, 0, 4 }) do
    ui.strokeLine(img, 19 + off, 4 + off * 0.4, 5 + off, 19 + off * 0.4, 1.3, P.crimson_dark)
    ui.strokeLine(img, 19 + off, 4 + off * 0.4, 5 + off, 19 + off * 0.4, 0.8, P.scarlet)
    ui.strokeLine(img, 18 + off, 5 + off * 0.4, 6 + off, 18 + off * 0.4, 0.4, P.cream)
  end
end)

makeIcon("ui_ico_luna_llena", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 10.0, ui.alpha(P.scarlet, 160))
  ui.disc(img, 11.5, 11.5, 8.0, P.cal)
  ui.disc(img, 10.5, 10.5, 6.5, P.cream)
  ui.disc(img, 14, 13, 2.0, P.sidewalk)
  ui.strokeLine(img, 5, 18, 18, 5, 0.8, P.scarlet)
end)

makeIcon("ui_ico_silbido", 24, 24, function(img)
  -- Ondas sonoras hacia la derecha (solo arcos x >= 11) + nota/silbido dorado a la izquierda
  for y = 2, 21 do
    for x = 11, 22 do
      local d = math.sqrt((x - 8.5)^2 + (y - 12.0)^2)
      if d >= 3.5 and d <= 5.2 then
        ui.blendPx(img, x, y, P.amber)
      elseif d >= 7.2 and d <= 8.8 then
        ui.blendPx(img, x, y, P.gold)
      elseif d >= 10.8 and d <= 12.4 then
        ui.blendPx(img, x, y, ui.alpha(P.violet_mid, 225))
      end
    end
  end
  -- Nota musical / silbido
  ui.disc(img, 6, 15, 2.8, P.out_espresso)
  ui.disc(img, 6, 15, 2.0, P.gold)
  ui.rect(img, 7, 5, 3, 10, P.out_espresso)
  ui.rect(img, 8, 6, 1, 9,  P.gold)
  ui.rect(img, 8, 5, 5, 3,  P.cream)
end)

makeIcon("ui_ico_yuyos", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 9.5, ui.alpha(P.mystic_green, 75))
  ui.strokeLine(img, 12, 20, 12, 7, 1.0, P.out_pine)
  ui.strokeLine(img, 12, 17, 6, 10, 1.0, P.mystic_green)
  ui.strokeLine(img, 12, 17, 18, 10, 1.0, P.mystic_green)
  ui.disc(img, 12, 7, 3.2, P.aura_mint); ui.disc(img, 6, 10, 2.8, P.grass_hi); ui.disc(img, 18, 10, 2.8, P.grass_hi)
  ui.blendPx(img, 12, 6, P.gold); ui.blendPx(img, 6, 9, P.cream); ui.blendPx(img, 18, 9, P.gold)
end)

makeIcon("ui_ico_rastreo", 24, 24, function(img)
  -- Ojo/lupa de rastreo dorado
  ui.disc(img, 10, 10, 7.2, P.out_espresso)
  ui.disc(img, 10, 10, 5.8, P.gold)
  ui.disc(img, 10, 10, 4.2, P.holy_sparkle)
  ui.disc(img, 10, 10, 2.0, P.out_plum)
  ui.blendPx(img, 8, 8, P.cream)
  ui.strokeLine(img, 15, 15, 21, 21, 1.8, P.out_espresso)
  ui.strokeLine(img, 15, 15, 20, 20, 1.0, P.wood)
end)

makeIcon("ui_ico_carcel", 24, 24, function(img)
  ui.rect(img, 2, 2, 20, 20, P.out_slate)
  ui.rect(img, 3, 3, 18, 18, P.police_dark)
  for x = 5, 18, 4 do ui.rect(img, x, 3, 2, 18, P.sidewalk); ui.rect(img, x, 3, 1, 18, P.cal) end
  ui.rect(img, 3, 6, 18, 2, P.stone_dark); ui.rect(img, 3, 16, 18, 2, P.stone_dark)
end)

makeIcon("ui_ico_ejecutar", 24, 24, function(img)
  ui.ring(img, 11.5, 11.5, 7.5, 9.5, P.crimson)
  ui.ring(img, 11.5, 11.5, 8.2, 9.0, P.scarlet)
  ui.strokeLine(img, 11.5, 2, 11.5, 21, 0.8, P.scarlet)
  ui.strokeLine(img, 2, 11.5, 21, 11.5, 0.8, P.scarlet)
  ui.disc(img, 11.5, 11.5, 2.5, P.cream)
end)

makeIcon("ui_ico_voto_x2", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 10.5, P.out_espresso)
  ui.disc(img, 11.5, 11.5, 9.2, P.gold)
  ui.disc(img, 11.5, 11.5, 7.5, P.police_mid)
  ui.drawText(img, "X2", 6, 8, 1, 1, P.cream, P.gold, P.out_slate, nil)
end)

makeIcon("ui_ico_agua_bendita", 24, 24, function(img)
  -- Frasco / gota celeste brillante con cruz
  ui.disc(img, 11.5, 14.5, 7.2, P.out_slate)
  ui.disc(img, 11.5, 14.5, 5.8, P.holy_cyan)
  ui.disc(img, 10.5, 13.5, 3.8, P.holy_sparkle)
  ui.rect(img, 9, 4, 6, 5, P.out_slate); ui.rect(img, 10, 5, 4, 3, P.gold)
  ui.rect(img, 11, 11, 2, 7, P.cream); ui.rect(img, 9, 13, 6, 2, P.cream)
end)

makeIcon("ui_ico_rezo", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 9.5, ui.alpha(P.holy_cyan, 90))
  ui.rect(img, 9,  2, 6, 20, P.out_espresso)
  ui.rect(img, 4,  6, 16, 6, P.out_espresso)
  ui.rect(img, 10, 3, 4, 18, P.gold)
  ui.rect(img, 5,  7, 14, 4, P.gold)
  ui.rect(img, 11, 4, 2, 16, P.cream)
  ui.rect(img, 6,  8, 12, 2, P.cream)
end)

makeIcon("ui_ico_facon", 24, 24, function(img)
  ui.strokeLine(img, 4, 20, 9, 15, 2.0, P.out_espresso)
  ui.strokeLine(img, 5, 19, 9, 15, 1.1, P.wood)
  ui.strokeLine(img, 7, 13, 11, 17, 1.2, P.gold)
  ui.strokeLine(img, 10, 14, 20, 4, 2.0, P.out_slate)
  ui.strokeLine(img, 10, 14, 20, 4, 1.2, P.holy_sparkle)
  ui.strokeLine(img, 11, 13, 20, 4, 0.5, P.cream)
end)

makeIcon("ui_ico_ritual", 24, 24, function(img)
  ui.disc(img, 11.5, 12.5, 9.5, ui.alpha(P.mystic_green, 110))
  ui.ring(img, 11.5, 12.5, 7.5, 9.2, P.aura_mint)
  -- Vela roja encendida al centro
  ui.rect(img, 8,  10, 8, 11, P.out_plum)
  ui.rect(img, 9,  11, 6, 9,  P.crimson)
  ui.rect(img, 10, 11, 2, 8,  P.scarlet)
  ui.disc(img, 11.5, 7, 3.0, P.amber)
  ui.disc(img, 11.5, 6.5, 1.8, P.gold)
  ui.blendPx(img, 11, 6, P.cream)
end)

makeIcon("ui_ico_recado", 24, 24, function(img)
  -- Pergamino / estrella de recado dorado
  ui.rect(img, 4, 3, 16, 18, P.out_espresso)
  ui.rect(img, 5, 4, 14, 16, P.cal)
  ui.rect(img, 7, 7,  10, 2, P.timber)
  ui.rect(img, 7, 11, 8,  2, P.wood)
  ui.rect(img, 7, 15, 6,  2, P.wood)
  ui.disc(img, 17, 16, 3.5, P.gold); ui.blendPx(img, 17, 16, P.cream)
end)

-- ============================================================================
-- C. 19 ICONOS DE HUD, FASES, CHATS, CONTROLES, AURAS Y SELLOS (24x24 px)
-- ============================================================================
-- Fases (4)
makeIcon("ui_ico_luna_normal", 24, 24, function(img)
  ui.disc(img, 12, 12, 8.5, P.out_slate)
  ui.disc(img, 12, 12, 7.2, P.gold)
  ui.disc(img, 15.5, 9.5, 6.0, P.out_slate)
  ui.blendPx(img, 6, 6, P.cream)
end)

makeIcon("ui_ico_luna_llena", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 10.5, ui.alpha(P.holy_cyan, 95))
  ui.disc(img, 11.5, 11.5, 8.5, P.out_slate)
  ui.disc(img, 11.5, 11.5, 7.5, P.cal)
  ui.disc(img, 10.5, 10.5, 6.0, P.cream)
  ui.disc(img, 14, 13, 1.8, P.sidewalk)
end)

makeIcon("ui_ico_sol_amanecer", 24, 24, function(img)
  for k = 0, 7 do
    local ang = k * (math.pi / 4)
    ui.strokeLine(img, 11.5 + math.cos(ang)*6, 11.5 + math.sin(ang)*6, 11.5 + math.cos(ang)*10.5, 11.5 + math.sin(ang)*10.5, 0.9, P.gold)
  end
  ui.disc(img, 11.5, 11.5, 6.5, P.out_espresso)
  ui.disc(img, 11.5, 11.5, 5.5, P.amber)
  ui.disc(img, 11.0, 11.0, 4.0, P.gold)
  ui.disc(img, 10.5, 10.5, 2.2, P.cream)
end)

makeIcon("ui_ico_atardecer", 24, 24, function(img)
  ui.disc(img, 11.5, 14, 7.5, P.terracotta)
  ui.disc(img, 11.5, 14, 5.5, P.amber)
  ui.disc(img, 11.5, 14, 3.5, P.gold)
  ui.rect(img, 2, 15, 20, 7, P.out_plum)
  ui.rect(img, 2, 15, 20, 2, P.crimson)
end)

-- Chats (4)
local function makeChatIcon(name, fillC, hiC, outC, detailFn)
  makeIcon(name, 24, 24, function(img)
    ui.rect(img, 2, 3, 20, 14, outC)
    ui.rect(img, 3, 4, 18, 12, fillC)
    ui.rect(img, 4, 4, 16, 2, hiC)
    -- Colita globo de dialogo
    ui.rect(img, 5, 17, 5, 3, outC); ui.rect(img, 6, 16, 3, 3, fillC); ui.blendPx(img, 5, 20, outC)
    if detailFn then detailFn(img) end
  end)
end
makeChatIcon("ui_ico_chat_pueblo", P.cal, P.cream, P.out_espresso, function(img)
  ui.rect(img, 6, 8, 12, 2, P.wood); ui.rect(img, 6, 12, 8, 2, P.tierra)
end)
makeChatIcon("ui_ico_chat_manada", P.crimson_dark, P.scarlet, P.out_plum, function(img)
  ui.rect(img, 7, 9, 3, 2, P.amber); ui.rect(img, 14, 9, 3, 2, P.amber)
  ui.blendPx(img, 8, 9, P.gold); ui.blendPx(img, 15, 9, P.gold)
end)
makeChatIcon("ui_ico_chat_celda", P.police_dark, P.denim, P.out_slate, function(img)
  for x = 6, 17, 3 do ui.rect(img, x, 5, 1, 10, P.sidewalk) end
end)
makeChatIcon("ui_ico_chat_fantasma", P.violet_dark, P.holy_cyan, P.out_slate, function(img)
  ui.disc(img, 9, 10, 1.5, P.holy_sparkle); ui.disc(img, 15, 10, 1.5, P.holy_sparkle)
end)

-- Controles HUD (5)
makeIcon("ui_ico_sonido_on", 24, 24, function(img)
  ui.rect(img, 3, 9, 5, 6, P.out_espresso); ui.rect(img, 4, 10, 3, 4, P.cal)
  ui.strokeLine(img, 8, 9, 13, 4, 1.5, P.cal); ui.strokeLine(img, 8, 14, 13, 19, 1.5, P.cal)
  ui.rect(img, 8, 7, 5, 10, P.plaza)
  ui.strokeLine(img, 16, 9, 16, 15, 0.9, P.gold)
  ui.strokeLine(img, 19, 6, 19, 18, 0.9, P.cream)
end)

makeIcon("ui_ico_sonido_off", 24, 24, function(img)
  ui.rect(img, 3, 9, 5, 6, P.out_slate); ui.rect(img, 4, 10, 3, 4, P.stone_mid)
  ui.rect(img, 8, 7, 5, 10, P.sidewalk)
  ui.strokeLine(img, 15, 8, 21, 16, 1.2, P.scarlet)
  ui.strokeLine(img, 21, 8, 15, 16, 1.2, P.scarlet)
end)

makeIcon("ui_ico_fullscreen", 24, 24, function(img)
  local c = P.cal
  ui.rect(img, 3, 3, 6, 2, c); ui.rect(img, 3, 3, 2, 6, c)
  ui.rect(img, 15, 3, 6, 2, c); ui.rect(img, 19, 3, 2, 6, c)
  ui.rect(img, 3, 19, 6, 2, c); ui.rect(img, 3, 15, 2, 6, c)
  ui.rect(img, 15, 19, 6, 2, c); ui.rect(img, 19, 15, 2, 6, c)
end)

makeIcon("ui_ico_brujula", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 10.0, P.out_espresso)
  ui.disc(img, 11.5, 11.5, 8.8, P.gold)
  ui.disc(img, 11.5, 11.5, 7.0, P.cal)
  ui.strokeLine(img, 11.5, 11.5, 16, 7, 1.2, P.scarlet)
  ui.strokeLine(img, 11.5, 11.5, 7, 16, 1.2, P.police_dark)
  ui.disc(img, 11.5, 11.5, 1.6, P.out_espresso)
end)

makeIcon("ui_ico_espectador", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 8.5, P.out_slate)
  ui.disc(img, 11.5, 11.5, 7.0, P.holy_cyan)
  ui.disc(img, 11.5, 11.5, 4.2, P.violet_dark)
  ui.disc(img, 11.5, 11.5, 2.2, P.cream)
end)

-- Badges Aura (3)
makeIcon("ui_badge_aura_buena", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 10.0, P.out_pine)
  ui.disc(img, 11.5, 11.5, 8.5, P.mystic_green)
  ui.disc(img, 11.5, 11.5, 6.2, P.aura_mint)
  ui.strokeLine(img, 7, 12, 10, 15, 1.3, P.out_pine)
  ui.strokeLine(img, 10, 15, 17, 8, 1.3, P.out_pine)
end)

makeIcon("ui_badge_aura_mala", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 10.0, P.out_plum)
  ui.disc(img, 11.5, 11.5, 8.5, P.crimson)
  ui.disc(img, 11.5, 11.5, 6.2, P.scarlet)
  ui.strokeLine(img, 8, 8, 15, 15, 1.4, P.cream)
  ui.strokeLine(img, 15, 8, 8, 15, 1.4, P.cream)
end)

makeIcon("ui_badge_aura_desconocida", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 10.0, P.out_plum)
  ui.disc(img, 11.5, 11.5, 8.5, P.violet_dark)
  ui.disc(img, 11.5, 11.5, 6.5, P.violet_mid)
  -- Signo "?"
  ui.rect(img, 9,  6, 6, 2, P.cream); ui.rect(img, 13, 8, 2, 3, P.cream)
  ui.rect(img, 11, 11, 3, 2, P.cream); ui.rect(img, 11, 15, 2, 2, P.cream)
end)

-- Sellos (3)
makeIcon("ui_sello_votado", 24, 24, function(img)
  ui.disc(img, 11.5, 11.5, 10.0, P.out_espresso)
  ui.disc(img, 11.5, 11.5, 8.5, P.crimson)
  ui.ring(img, 11.5, 11.5, 6.0, 7.2, P.gold)
  ui.strokeLine(img, 7, 12, 10, 15, 1.3, P.cream)
  ui.strokeLine(img, 10, 15, 16, 8, 1.3, P.cream)
end)

makeIcon("ui_sello_intendente_x2", 24, 24, function(img)
  ui.disc(img, 11.5, 10.5, 9.5, P.out_espresso)
  ui.disc(img, 11.5, 10.5, 8.0, P.gold)
  ui.disc(img, 11.5, 10.5, 6.2, P.holy_cyan)
  ui.rect(img, 7, 18, 3, 5, P.holy_cyan); ui.rect(img, 14, 18, 3, 5, P.holy_cyan)
  ui.drawText(img, "X2", 6, 7, 1, 1, P.cream, P.gold, P.out_slate, nil)
end)

makeIcon("ui_sello_muerto", 24, 24, function(img)
  -- Calavera pixel-art limpia
  ui.disc(img, 11.5, 10.5, 8.0, P.out_plum)
  ui.disc(img, 11.5, 10.0, 6.8, P.bone)
  ui.disc(img, 11.0, 9.0,  5.0, P.cream)
  ui.rect(img, 7,  15, 10, 5, P.out_plum); ui.rect(img, 8, 16, 8, 3, P.bone)
  ui.rect(img, 8,  9,  3, 3, P.out_plum);  ui.rect(img, 13, 9, 3, 3, P.out_plum)
  ui.blendPx(img, 11, 13, P.out_plum); ui.blendPx(img, 12, 13, P.out_plum)
  ui.blendPx(img, 10, 17, P.out_plum); ui.blendPx(img, 13, 17, P.out_plum)
end)
