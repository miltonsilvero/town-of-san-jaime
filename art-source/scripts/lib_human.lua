-- lib_human.lua
-- Compositor modular de personajes humanos 32x32 (estilo Stardew Valley / RPG Maker 3/4)
-- Garantiza proporciones consistentes, pivote exacto (pies en y=29, x=15..16),
-- 5 capas estrictas (shadow, body_base, clothing, hair_hat, props_overlay),
-- 15 frames y 5 frame tags sin huecos ni negro puro #000000.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local P = lib.PAL

local M = {}
M.PAL = P
M.lib = lib

-- Dibuja un personaje humano completo (los 15 frames) a partir de una tabla de definicion `spec`:
-- spec = {
--   outPath = "...",
--   palettePath = "...",
--   outline = Color,             -- sel-out principal (ej. P.out_espresso)
--   skin = { hi, base, tan, shadow },
--   eyes = Color,                -- color ojos (ej. P.out_plum)
--   drawClothing = function(imgs, dir, bob, framePhase, spec),  -- dir: "down","up","side","dead"
--   drawHairHat  = function(imgs, dir, bob, framePhase, spec),
--   drawProps    = function(imgs, dir, bob, framePhase, spec),
--   pants = { dark, mid, hi },   -- para piernas base en body_base/clothing
--   shoes = { dark, mid },       -- alpargatas / botas / zapatos
--   robeMode = bool,             -- si lleva sotana/vestido/tunica larga (tapa piernas parcialmente)
--   robeColors = { dark, mid, hi },
--   sleeveColors = { dark, mid, hi }, -- mangas o piel de antebrazos
--   handSkin = bool,
-- }

local function drawLegsDown(imgs, leftDy, rightDy, pants, shoes, outC, robeMode, robeC)
  local lY = 29 + leftDy
  local rY = 29 + rightDy

  if robeMode then
    -- Falda / sotana larga con pies asomando abajo
    lib.rect(imgs.clothing, 11, 21, 10, 6, robeC.mid)
    lib.rect(imgs.clothing, 11, 21, 2, 6, robeC.hi)
    lib.rect(imgs.clothing, 19, 21, 2, 6, robeC.dark)
    lib.rect(imgs.clothing, 10, 21, 1, 6, outC)
    lib.rect(imgs.clothing, 21, 21, 1, 6, outC)
    lib.rect(imgs.clothing, 11, 27, 10, 1, outC)

    -- Pies asomando (y=27..29)
    lib.rect(imgs.body_base, 12, lY - 2, 3, 2, shoes.mid)
    lib.rect(imgs.body_base, 12, lY,     3, 1, outC)
    lib.rect(imgs.body_base, 17, rY - 2, 3, 2, shoes.mid)
    lib.rect(imgs.body_base, 17, rY,     3, 1, outC)
    return
  end

  -- Pierna izquierda (x=11..14, arranca en y=21 para cero huecos aunque bob=-1)
  local lTop = math.min(21, lY - 6)
  for y = lTop, lY - 2 do
    lib.px(imgs.body_base, 11, y, outC)
    lib.px(imgs.body_base, 12, y, pants.hi)
    lib.px(imgs.body_base, 13, y, pants.mid)
    lib.px(imgs.body_base, 14, y, pants.dark)
    lib.px(imgs.body_base, 15, y, outC)
  end
  -- Pie izquierdo
  lib.rect(imgs.body_base, 11, lY - 1, 5, 1, outC)
  lib.rect(imgs.body_base, 12, lY - 1, 3, 1, shoes.mid)
  lib.rect(imgs.body_base, 11, lY,     5, 1, outC)

  -- Pierna derecha (x=16..20)
  local rTop = math.min(21, rY - 6)
  for y = rTop, rY - 2 do
    lib.px(imgs.body_base, 16, y, outC)
    lib.px(imgs.body_base, 17, y, pants.mid)
    lib.px(imgs.body_base, 18, y, pants.hi)
    lib.px(imgs.body_base, 19, y, pants.dark)
    lib.px(imgs.body_base, 20, y, outC)
  end
  -- Pie derecho
  lib.rect(imgs.body_base, 16, rY - 1, 5, 1, outC)
  lib.rect(imgs.body_base, 17, rY - 1, 3, 1, shoes.mid)
  lib.rect(imgs.body_base, 16, rY,     5, 1, outC)
end

local function drawLegsSide(imgs, bob, farStride, nearStride, pants, shoes, outC, robeMode, robeC)
  local topY = 20 + bob

  -- Pierna lejana (oscura)
  local fx = 14 + farStride
  for y = topY, 27 + bob do
    lib.px(imgs.body_base, fx,     y, outC)
    lib.px(imgs.body_base, fx + 1, y, pants.dark)
    lib.px(imgs.body_base, fx + 2, y, pants.dark)
    lib.px(imgs.body_base, fx + 3, y, outC)
  end
  lib.rect(imgs.body_base, fx,     28 + bob, 4, 1, shoes.dark)
  lib.rect(imgs.body_base, fx,     29 + bob, 5, 1, outC)
  lib.px(imgs.body_base,   fx + 4, 28 + bob, outC)

  -- Pierna cercana (iluminada)
  local nx = 14 + nearStride
  for y = topY, 27 + bob do
    lib.px(imgs.body_base, nx,     y, outC)
    lib.px(imgs.body_base, nx + 1, y, pants.hi)
    lib.px(imgs.body_base, nx + 2, y, pants.mid)
    lib.px(imgs.body_base, nx + 3, y, outC)
  end
  lib.rect(imgs.body_base, nx,     28 + bob, 5, 1, shoes.mid)
  lib.px(imgs.body_base,   nx,     28 + bob, outC)
  lib.px(imgs.body_base,   nx + 4, 28 + bob, outC)
  lib.rect(imgs.body_base, nx,     29 + bob, 5, 1, outC)

  if robeMode then
    -- Falda/tunica de perfil tapando muslos
    lib.rect(imgs.clothing, 12, 20 + bob, 8, 6, robeC.mid)
    lib.rect(imgs.clothing, 12, 20 + bob, 2, 6, robeC.dark)
    lib.rect(imgs.clothing, 18, 20 + bob, 2, 6, robeC.hi)
    lib.rect(imgs.clothing, 11, 20 + bob, 1, 6, outC)
    lib.rect(imgs.clothing, 20, 20 + bob, 1, 6, outC)
    lib.rect(imgs.clothing, 12, 26 + bob, 8, 1, outC)
  end
end

local function drawHeadBase(imgs, dir, bob, skin, eyes, outC)
  local C = {
    ['O'] = outC,
    ['H'] = skin.hi,
    ['S'] = skin.base,
    ['T'] = skin.tan,
    ['D'] = skin.shadow,
    ['E'] = eyes,
  }
  if dir == "down" then
    lib.blitAscii(imgs.body_base, 10, 4 + bob, {
      "..OOOOOOOO..",
      ".OHHSSSSSTO.",
      "OHHSSSSSSTTO",
      "OHSSSSSSSSO.",
      "OSSEESSSEEO.",
      "OSSSSSSSSSO.",
      ".OTSSSSSTO..",
      "..ODDDDDDO..",
      "...OOOOOO...",
    }, C)
    -- Ajustar ojos bien centrados y limpios (x=13 y x=18)
    lib.rect(imgs.body_base, 11, 8 + bob, 10, 1, skin.base)
    lib.px(imgs.body_base, 11, 8 + bob, skin.hi)
    lib.px(imgs.body_base, 20, 8 + bob, skin.tan)
    lib.px(imgs.body_base, 13, 8 + bob, eyes)
    lib.px(imgs.body_base, 18, 8 + bob, eyes)
    -- Sombra sutil nariz/boca
    lib.px(imgs.body_base, 15, 10 + bob, skin.tan)
    lib.px(imgs.body_base, 16, 10 + bob, skin.tan)
    -- Cuello
    lib.rect(imgs.body_base, 14, 12 + bob, 4, 2, skin.shadow)
  elseif dir == "up" then
    lib.blitAscii(imgs.body_base, 10, 4 + bob, {
      "..OOOOOOOO..",
      ".OSSSSSSSSO.",
      "OSSSSSSSSSSO",
      "OSSSSSSSSSSO",
      "OSSSSSSSSSSO",
      "OSSSSSSSSSSO",
      ".OTSSSSSTO..",
      "..ODDDDDDO..",
      "...OOOOOO...",
    }, C)
    lib.rect(imgs.body_base, 14, 12 + bob, 4, 2, skin.shadow)
  elseif dir == "side" then
    -- Mirando a la DERECHA
    lib.blitAscii(imgs.body_base, 11, 4 + bob, {
      ".OOOOOOOO.",
      "OSSSSSSSH.",
      "OSSSSSSSSO",
      "OSSSSSSSSO",
      "OSSSSSSEHO",
      "OSSSSSSSSO",
      "OTTTTTSSSO",
      ".ODDDDDDO.",
      "..OOOOOO..",
    }, C)
    -- Ojo derecho limpio en perfil (x=18, y=8+bob)
    lib.px(imgs.body_base, 18, 8 + bob, eyes)
    lib.px(imgs.body_base, 19, 8 + bob, skin.hi)
    -- Nariz sutil a la derecha
    lib.px(imgs.body_base, 20, 9 + bob, skin.base)
    lib.px(imgs.body_base, 21, 9 + bob, outC)
    lib.rect(imgs.body_base, 14, 12 + bob, 4, 2, skin.shadow)
  end
end

local function drawArmsBase(imgs, dir, bob, leftArmDy, rightArmDy, sleeveC, skin, outC, armSwing)
  if dir == "down" or dir == "up" then
    -- Brazo izquierdo (x=8..10)
    local ly = 14 + bob + leftArmDy
    lib.rect(imgs.body_base, 8,  ly,     3, 5, outC)
    lib.rect(imgs.body_base, 9,  ly + 1, 2, 4, sleeveC.hi)
    lib.rect(imgs.body_base, 8,  ly + 5, 3, 3, outC)
    lib.rect(imgs.body_base, 9,  ly + 5, 2, 2, skin.base)

    -- Brazo derecho (x=21..23)
    local ry = 14 + bob + rightArmDy
    lib.rect(imgs.body_base, 21, ry,     3, 5, outC)
    lib.rect(imgs.body_base, 21, ry + 1, 2, 4, sleeveC.mid)
    lib.rect(imgs.body_base, 21, ry + 5, 3, 3, outC)
    lib.rect(imgs.body_base, 21, ry + 5, 2, 2, skin.tan)
  elseif dir == "side" then
    -- Brazo lejano (asoma adelante si armSwing < 0)
    local fx = 17 - armSwing
    lib.rect(imgs.body_base, fx,     15 + bob, 3, 5, outC)
    lib.rect(imgs.body_base, fx + 1, 16 + bob, 1, 3, sleeveC.dark)
    lib.px(imgs.body_base,   fx + 1, 19 + bob, skin.shadow)

    -- Brazo cercano (encima de torso -> se dibuja en clothing o body_base luego)
    local nx = 14 + armSwing
    lib.rect(imgs.clothing, nx,     15 + bob, 4, 5, outC)
    lib.rect(imgs.clothing, nx + 1, 16 + bob, 2, 3, sleeveC.hi)
    lib.rect(imgs.clothing, nx + 1, 19 + bob, 2, 2, skin.base)
    lib.rect(imgs.clothing, nx,     21 + bob, 4, 1, outC)
  end
end

local function drawDeadBase(imgs, spec)
  local outC = spec.outline
  local skin = spec.skin
  local pants = spec.pants
  local shoes = spec.shoes

  lib.drawShadow(imgs.shadow, 15.5, 27.2, 11.8, 2.9)

  -- Cabeza caida a la izquierda (x=4..11, y=21..27)
  lib.rect(imgs.body_base, 4, 21, 8, 7, outC)
  lib.rect(imgs.body_base, 5, 22, 6, 5, skin.base)
  lib.rect(imgs.body_base, 5, 22, 6, 1, skin.hi)
  lib.px(imgs.body_base, 7, 24, outC) -- ojo cerrado
  lib.px(imgs.body_base, 8, 24, outC)

  -- Torso caido centro (x=11..20, y=21..27)
  lib.rect(imgs.body_base, 11, 21, 10, 7, outC)
  lib.rect(imgs.body_base, 12, 22, 8, 5, spec.sleeveColors.mid)

  -- Piernas y zapatos caidos a la derecha (x=20..28, y=22..27)
  lib.rect(imgs.body_base, 20, 22, 8, 6, outC)
  lib.rect(imgs.body_base, 20, 23, 5, 4, pants.mid)
  lib.rect(imgs.body_base, 25, 23, 2, 4, shoes.mid)
end

function M.buildHumanCharacter(spec)
  local spr, layers = lib.createCharSprite(spec.palettePath)
  local outC = spec.outline or P.out_espresso

  local function renderFrame(f, dir, bob, lLeg, rLeg, lArm, rArm, farS, nearS, armS, phase)
    local imgs = lib.newLayerImages(spr, layers, f)

    if dir == "dead" then
      drawDeadBase(imgs, spec)
      if spec.drawClothing then spec.drawClothing(imgs, "dead", 0, phase, spec) end
      if spec.drawHairHat  then spec.drawHairHat(imgs, "dead", 0, phase, spec)  end
      if spec.drawProps    then spec.drawProps(imgs, "dead", 0, phase, spec)    end
      lib.commitLayerImages(spr, layers, f, imgs)
      return
    end

    lib.drawShadow(imgs.shadow, 15.5, 29.0, 7.2, 2.3)

    if dir == "down" or dir == "up" then
      drawLegsDown(imgs, lLeg, rLeg, spec.pants, spec.shoes, outC, spec.robeMode, spec.robeColors)
      -- Torso base neutro debajo de la ropa
      lib.rect(imgs.body_base, 10, 13 + bob, 12, 9, outC)
      lib.rect(imgs.body_base, 11, 14 + bob, 10, 7, spec.sleeveColors.mid)
      drawArmsBase(imgs, dir, bob, lArm, rArm, spec.sleeveColors, spec.skin, outC, 0)
      drawHeadBase(imgs, dir, bob, spec.skin, spec.eyes or P.out_plum, outC)
    elseif dir == "side" then
      drawLegsSide(imgs, bob, farS, nearS, spec.pants, spec.shoes, outC, spec.robeMode, spec.robeColors)
      lib.rect(imgs.body_base, 12, 13 + bob, 8, 9, outC)
      lib.rect(imgs.body_base, 13, 14 + bob, 6, 7, spec.sleeveColors.mid)
      drawHeadBase(imgs, dir, bob, spec.skin, spec.eyes or P.out_plum, outC)
    end

    -- Capas personalizadas por rol
    if spec.drawClothing then spec.drawClothing(imgs, dir, bob, phase, spec) end
    if dir == "side" then
      -- Brazo cercano encima del torso/ropa
      drawArmsBase(imgs, "side", bob, 0, 0, spec.sleeveColors, spec.skin, outC, armS)
    end
    if spec.drawHairHat then spec.drawHairHat(imgs, dir, bob, phase, spec) end
    if spec.drawProps   then spec.drawProps(imgs, dir, bob, phase, spec)   end

    lib.commitLayerImages(spr, layers, f, imgs)
  end

  -- 1-2: idle
  renderFrame(1, "down", 0, 0, 0, 0, 0, 0, 0, 0, 1)
  renderFrame(2, "down", 1, 0, 0, 0, 0, 0, 0, 0, 2)

  -- 3-6: walk_down
  local wd = {
    {  0,  0, -2, -1,  1 },
    { -1, -1, -1,  0,  0 },
    {  0, -2,  0,  1, -1 },
    { -1, -1, -1,  0,  0 },
  }
  for i = 1, 4 do
    local p = wd[i]
    renderFrame(2 + i, "down", p[1], p[2], p[3], p[4], p[5], 0, 0, 0, i)
  end

  -- 7-10: walk_up
  local wu = {
    {  0,  0, -2,  1, -1 },
    { -1, -1, -1,  0,  0 },
    {  0, -2,  0, -1,  1 },
    { -1, -1, -1,  0,  0 },
  }
  for i = 1, 4 do
    local p = wu[i]
    renderFrame(6 + i, "up", p[1], p[2], p[3], p[4], p[5], 0, 0, 0, i)
  end

  -- 11-14: walk_side (mirando a la DERECHA)
  local ws = {
    {  0, -2,  2, -2 },
    { -1,  1, -1,  0 },
    {  0,  2, -2,  2 },
    { -1, -1,  1,  0 },
  }
  for i = 1, 4 do
    local p = ws[i]
    renderFrame(10 + i, "side", p[1], 0, 0, 0, 0, p[2], p[3], p[4], i)
  end

  -- 15: dead
  renderFrame(15, "dead", 0, 0, 0, 0, 0, 0, 0, 0, 1)

  spr:saveAs(spec.outPath)
  print("OK human sprite: " .. spec.outPath)
end

return M
