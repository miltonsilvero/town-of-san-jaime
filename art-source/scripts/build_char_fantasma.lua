-- build_char_fantasma.lua
-- Genera /art-source/chars/char_fantasma.aseprite (Modo Espectador / Fantasma)
-- Silueta translucida/espectral flotante con cola brumosa y ojos luminosos.
-- 32x32 RGBA, paleta san_jaime.gpl, sel-out sin #000000, 5 capas, 15 frames, 5 frame tags.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local vfx = require("lib_vfx")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "chars", "char_fantasma.aseprite")

local spr, layers = lib.createCharSprite(palettePath)
-- Hacer el cuerpo espectral sutilmente translucido para efecto fantasma autentico
layers["body_base"].opacity = 215
layers["clothing"].opacity = 185
layers["hair_hat"].opacity = 195
layers["props_overlay"].opacity = 230

local C = {
  ['O'] = P.out_slate,     -- sel-out azulado espectral
  ['V'] = P.violet_dark,   -- sombra espectral
  ['M'] = P.violet_mid,    -- bruma violacea
  ['D'] = P.denim,         -- tono medio celeste fantasma
  ['C'] = P.holy_cyan,     -- cuerpo etereo celeste
  ['H'] = P.holy_sparkle,  -- brillo espectral
  ['W'] = P.cream,         -- luz/ojos brillantes
  ['E'] = P.out_plum,      -- cuenca oscura del ojo
  ['G'] = P.aura_mint,     -- destello etereo
}

local function drawGhost(imgs, dir, bob, tailWave)
  -- Sombra eterea muy suave flotando debajo
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 5.5, 1.8)

  if dir == "dead" then
    -- Voluta espectral disipada horizontalmente
    lib.blitAscii(imgs.body_base, 5, 20, {
      "....OOOOOO............",
      "..OOHHCCCCOOO.........",
      ".OHWCCEECCDDDOOO......",
      "OHCCCECCCDDDDMVVOO....",
      ".OODDDDDMMMVVVMMVVO...",
      "...OOOOO..OOOO..OOO...",
    }, C)
    lib.px(imgs.props_overlay, 12, 18, P.holy_sparkle)
    lib.px(imgs.props_overlay, 21, 19, P.aura_mint)
    return
  end

  if dir == "down" then
    -- Capucha/cabeza y sabana espectral flotante
    lib.blitAscii(imgs.body_base, 8, 4 + bob, {
      ".....OOOOOO.....",
      "...OOHHCCCCOO...",
      "..OHHHCCCCCCDO..",
      ".OHHCCCCCCCCDDO.",
      ".OHCCEWCCWECCDO.",
      ".OHCCEECCEECCDO.",
      ".OCCCCCCCCCCDDO.",
      "..OCCCCCCCCDDO..",
      "..OCCCCCCCCDDO..",
      ".OOHCCCCCCCCDDO.",
      ".OHCCCCCCCCCDDO.",
      "..OCCCCCCCCCDDO.",
      "..OCCCCCCCCDDDO.",
      "..OCDDCCCCDDDDO.",
      "...ODDDCDDDDDDO.",
      "...ODD.ODD..DDO.",
    }, C)
    -- Jirones de cola ondeando abajo (clothing)
    if tailWave == 0 then
      lib.blitAscii(imgs.clothing, 9, 19 + bob, {
        "..OM.OVM.OV..",
        "..OV..OV..O..",
        "...O...O.....",
      }, C)
    elseif tailWave == 1 then
      lib.blitAscii(imgs.clothing, 9, 19 + bob, {
        ".OM..OVM..OV.",
        ".OV..OV....O.",
        "..O...O......",
      }, C)
    else
      lib.blitAscii(imgs.clothing, 9, 19 + bob, {
        "...OM.OVM.OV.",
        "....O..OV..O.",
        "........O....",
      }, C)
    end
    -- Brillo de velo/halo espectral en hair_hat
    lib.blitAscii(imgs.hair_hat, 10, 4 + bob, {
      "...HHHH...",
      "..HH..HH..",
    }, C)
    -- Motas espectrales flotantes (props_overlay)
    lib.px(imgs.props_overlay, 8,  10 + bob + (tailWave == 1 and -1 or 0), P.holy_sparkle)
    lib.px(imgs.props_overlay, 23, 14 + bob + (tailWave == 2 and -1 or 0), P.aura_mint)
    lib.px(imgs.props_overlay, 10, 23 + bob, P.cream)

  elseif dir == "up" then
    lib.blitAscii(imgs.body_base, 8, 4 + bob, {
      ".....OOOOOO.....",
      "...OOHCCCCCOO...",
      "..OHCCCCCCCCDO..",
      ".OHCCCCCCCCCDDO.",
      ".OCCCCCCCCCCDDO.",
      ".OCCCCCCCCCCDDO.",
      ".OCCCCCCCCCCDDO.",
      "..OCCCCCCCCDDO..",
      "..OCCCCCCCCDDO..",
      ".OOHCCCCCCCCDDO.",
      ".OHCCCCCCCCCDDO.",
      "..OCCCCCCCCCDDO.",
      "..OCCCCCCCCDDDO.",
      "..OCDDCCCCDDDDO.",
      "...ODDDCDDDDDDO.",
      "...ODD.ODD..DDO.",
    }, C)
    local tx = (tailWave == 1) and -1 or ((tailWave == 2) and 1 or 0)
    lib.blitAscii(imgs.clothing, 10 + tx, 19 + bob, {
      ".OM.OVM.OV.",
      ".OV..OV..O.",
      "..O...O....",
    }, C)
    lib.px(imgs.props_overlay, 9,  12 + bob, P.holy_sparkle)
    lib.px(imgs.props_overlay, 22, 16 + bob, P.aura_mint)

  elseif dir == "side" then
    -- Flotando e inclinado ligeramente hacia la DERECHA
    lib.blitAscii(imgs.body_base, 8, 4 + bob, {
      "......OOOOOO....",
      "....OOHHCCCCO...",
      "...OHHHCCCCCHO..",
      "..OHCCCCCCCCCHO.",
      "..OCCCCCCCCEWCO.",
      "..OCCCCCCCCEECO.",
      "..OCCCCCCCCCCCO.",
      "...OCCCCCCCCCO..",
      "..OOHCCCCCCCO...",
      ".OHCCCCCCCCCO...",
      ".OCCCCCCCCCO....",
      "OCCCCCCCCDDO....",
      "OCCCCDDDDDO.....",
      ".ODDDDMDDDO.....",
      ".ODD.OMD.OO.....",
    }, C)
    local tx = (tailWave == 1) and -1 or ((tailWave == 2) and 1 or 0)
    lib.blitAscii(imgs.clothing, 7 + tx, 18 + bob, {
      ".OM.OVM.O..",
      "OV..OV..O..",
      "O....O.....",
    }, C)
    lib.px(imgs.props_overlay, 8,  11 + bob, P.aura_mint)
    lib.px(imgs.props_overlay, 23, 13 + bob, P.holy_sparkle)
  end
end

-- 1-2: idle (flotacion suave)
for i, bob in ipairs({ 0, -1 }) do
  local imgs = lib.newLayerImages(spr, layers, i)
  drawGhost(imgs, "down", bob, i - 1)
  lib.commitLayerImages(spr, layers, i, imgs)
end

-- 3-6: walk_down
local wParams = { {0, 0}, {-1, 1}, {0, 2}, {1, 1} }
for i = 1, 4 do
  local imgs = lib.newLayerImages(spr, layers, 2 + i)
  drawGhost(imgs, "down", wParams[i][1], wParams[i][2])
  lib.commitLayerImages(spr, layers, 2 + i, imgs)
end

-- 7-10: walk_up
for i = 1, 4 do
  local imgs = lib.newLayerImages(spr, layers, 6 + i)
  drawGhost(imgs, "up", wParams[i][1], wParams[i][2])
  lib.commitLayerImages(spr, layers, 6 + i, imgs)
end

-- 11-14: walk_side (DERECHA)
for i = 1, 4 do
  local imgs = lib.newLayerImages(spr, layers, 10 + i)
  drawGhost(imgs, "side", wParams[i][1], wParams[i][2])
  lib.commitLayerImages(spr, layers, 10 + i, imgs)
end

-- 15: dead
do
  local imgs = lib.newLayerImages(spr, layers, 15)
  drawGhost(imgs, "dead", 0, 0)
  lib.commitLayerImages(spr, layers, 15, imgs)
end

spr:saveAs(outPath)
print("OK sprite: " .. outPath)
