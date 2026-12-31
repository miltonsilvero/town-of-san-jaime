-- build_template.lua
-- Genera el Template Maestro /art-source/chars/_template_char.aseprite
-- segun SPEC_ARTE_PC2.md (32x32, RGBA, 5 capas, 15 frames, 5 frame tags)

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local lib = require("lib_char")
local P = lib.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local outPath = app.fs.joinPath(rootDir, "art-source", "chars", "_template_char.aseprite")

local spr, layers = lib.createCharSprite(palettePath)

-- Silueta base limpia (maniqui neutro de referencia) para guiar proporciones y pivote (pies en y=29, x=15..16)
local cmap = {
  ['O'] = P.out_espresso,
  ['S'] = P.skin_base,
  ['H'] = P.skin_hi,
  ['D'] = P.skin_shadow,
  ['C'] = P.plaza,
  ['c'] = P.sidewalk,
  ['P'] = P.stone_dark,
}

local function drawMannequinDown(imgs, bob, leftStep, rightStep)
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 7.2, 2.3)

  -- Cabeza base (centrada en x=15.5, y=4..12)
  lib.blitAscii(imgs.body_base, 11, 4 + bob, {
    "..OOOOOO..",
    ".OHHSSSSD.",
    "OHHSSSSSSD",
    "OHSSSSSSSD",
    "OSSSSSSSSO",
    "OSSDSSSDDO",
    ".ODDDDDDO.",
    "..OOOOOO..",
  }, cmap)

  -- Torso base
  lib.blitAscii(imgs.body_base, 10, 12 + bob, {
    "..OOOOOOOO..",
    ".OCCCCCCCCO.",
    "OCCCCCCCCCcO",
    "OCCCCCCCCCcO",
    "OCCCCCCCCCcO",
    ".OCCCCCCCcO.",
    "..OCCCCCCcO.",
    "..OOOOOOOO..",
  }, cmap)

  -- Piernas/pies apoyados en y=29 (2px margen inferior: y=30, 31)
  local ly = 21 + leftStep
  local ry = 21 + rightStep
  lib.rect(imgs.body_base, 12, ly, 3, 29 - ly + 1, P.stone_dark)
  lib.rect(imgs.body_base, 17, ry, 3, 29 - ry + 1, P.stone_dark)
  -- Sel-out pies
  lib.rect(imgs.body_base, 12, 29 - math.max(0, -leftStep), 3, 1, P.out_espresso)
  lib.rect(imgs.body_base, 17, 29 - math.max(0, -rightStep), 3, 1, P.out_espresso)
end

local function drawMannequinUp(imgs, bob, leftStep, rightStep)
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 7.2, 2.3)
  lib.blitAscii(imgs.body_base, 11, 4 + bob, {
    "..OOOOOO..",
    ".OSSSSSSO.",
    "OSSSSSSSSO",
    "OSSSSSSSSO",
    "OSSSSSSSSD",
    "OSSSSSSSSO",
    ".ODDDDDDO.",
    "..OOOOOO..",
  }, cmap)
  lib.blitAscii(imgs.body_base, 10, 12 + bob, {
    "..OOOOOOOO..",
    ".OCCCCCCCCO.",
    "OCCCCCCCCCcO",
    "OCCCCCCCCCcO",
    "OCCCCCCCCCcO",
    ".OCCCCCCCcO.",
    "..OCCCCCCcO.",
    "..OOOOOOOO..",
  }, cmap)
  local ly = 21 + leftStep
  local ry = 21 + rightStep
  lib.rect(imgs.body_base, 12, ly, 3, 29 - ly + 1, P.stone_dark)
  lib.rect(imgs.body_base, 17, ry, 3, 29 - ry + 1, P.stone_dark)
end

local function drawMannequinSide(imgs, bob, stride)
  lib.drawShadow(imgs.shadow, 15.5, 29.0, 6.8, 2.3)
  lib.blitAscii(imgs.body_base, 11, 4 + bob, {
    "..OOOOOO..",
    ".OSSSSSSH.",
    "OSSSSSSSSHO",
    "OSSSSSSSSHO",
    "OSSSSSSSSO",
    "ODDDDDSSSO",
    ".ODDDDDDO.",
    "..OOOOOO..",
  }, cmap)
  lib.blitAscii(imgs.body_base, 11, 12 + bob, {
    ".OOOOOOOO.",
    "OCCCCCCCCO",
    "OCCCCCCCCO",
    "OCCCCCCCCO",
    "OCCCCCCCCO",
    ".OCCCCCCcO",
    ".OCCCCCCcO",
    "..OOOOOO..",
  }, cmap)
  -- Piernas en perfil
  lib.rect(imgs.body_base, 14 - stride, 21, 3, 9, P.stone_dark)
  lib.rect(imgs.body_base, 15 + stride, 21, 3, 9, P.out_espresso)
end

local function drawMannequinDead(imgs)
  lib.drawShadow(imgs.shadow, 16.0, 27.5, 11.5, 3.0)
  lib.rect(imgs.body_base, 5, 22, 22, 6, P.out_espresso)
  lib.rect(imgs.body_base, 6, 23, 6, 4, P.skin_base)
  lib.rect(imgs.body_base, 12, 23, 9, 4, P.plaza)
  lib.rect(imgs.body_base, 21, 23, 5, 4, P.stone_dark)
end

-- 1-2: idle
for i, bob in ipairs({ 0, 1 }) do
  local imgs = lib.newLayerImages(spr, layers, i)
  drawMannequinDown(imgs, bob, 0, 0)
  lib.commitLayerImages(spr, layers, i, imgs)
end
-- 3-6: walk_down
local wd = { {0, -1, 0}, {-1, 0, 0}, {0, 0, -1}, {-1, 0, 0} }
for i = 1, 4 do
  local f = 2 + i
  local imgs = lib.newLayerImages(spr, layers, f)
  drawMannequinDown(imgs, wd[i][1], wd[i][2], wd[i][3])
  lib.commitLayerImages(spr, layers, f, imgs)
end
-- 7-10: walk_up
for i = 1, 4 do
  local f = 6 + i
  local imgs = lib.newLayerImages(spr, layers, f)
  drawMannequinUp(imgs, wd[i][1], wd[i][2], wd[i][3])
  lib.commitLayerImages(spr, layers, f, imgs)
end
-- 11-14: walk_side
local ws = { {0, 2}, {-1, 0}, {0, -2}, {-1, 0} }
for i = 1, 4 do
  local f = 10 + i
  local imgs = lib.newLayerImages(spr, layers, f)
  drawMannequinSide(imgs, ws[i][1], ws[i][2])
  lib.commitLayerImages(spr, layers, f, imgs)
end
-- 15: dead
do
  local imgs = lib.newLayerImages(spr, layers, 15)
  drawMannequinDead(imgs)
  lib.commitLayerImages(spr, layers, 15, imgs)
end

spr:saveAs(outPath)
print("OK template: " .. outPath)
