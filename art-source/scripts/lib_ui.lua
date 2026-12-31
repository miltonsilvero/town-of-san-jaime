-- lib_ui.lua
-- Libreria reutilizable para generar sprites de UI pixel-art de Town of San Jaime
-- Paleta oficial san_jaime.gpl, sel-out sin #000000, soporte para 9-slice, estados y fuente pixel 5x7.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local charLib = require("lib_char")
local vfxLib = require("lib_vfx")

local M = {}
M.PAL = charLib.PAL
M.alpha = vfxLib.alpha
M.blendPx = vfxLib.blendPx
M.disc = vfxLib.disc
M.ring = vfxLib.ring
M.strokeLine = vfxLib.strokeLine
M.blitAscii = vfxLib.blitAscii

local BAYER4 = {
  {  0,  8,  2, 10 },
  { 12,  4, 14,  6 },
  {  3, 11,  1,  9 },
  { 15,  7, 13,  5 },
}

function M.bayer(x, y)
  return (BAYER4[(y % 4) + 1][(x % 4) + 1] + 0.5) / 16.0
end

function M.hash(x, y, seed)
  local v = math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return v - math.floor(v)
end

function M.rect(img, x, y, w, h, c)
  for py = y, y + h - 1 do
    if py >= 0 and py < img.height then
      for px = x, x + w - 1 do
        if px >= 0 and px < img.width then
          M.blendPx(img, px, py, c)
        end
      end
    end
  end
end

function M.frameRect(img, x, y, w, h, c)
  M.rect(img, x, y, w, 1, c)
  M.rect(img, x, y + h - 1, w, 1, c)
  M.rect(img, x, y, 1, h, c)
  M.rect(img, x + w - 1, y, 1, h, c)
end

-- Dibuja un panel 9-slice elegante con esquinas redondeadas (1px), borde exterior sel-out,
-- marco con bisel luz/sombra, remaches en esquinas y relleno con textura sutil
function M.draw9Slice(img, w, h, style)
  local outC    = style.outline
  local rimHi   = style.rimHi
  local rimMid  = style.rimMid
  local rimDark = style.rimDark
  local fillC   = style.fill
  local fillAlt = style.fillAlt
  local rivetC  = style.rivet
  local inset   = style.inset or 4

  -- Borde exterior con esquinas recortadas 1px
  M.rect(img, 1, 0, w - 2, 1, outC)
  M.rect(img, 1, h - 1, w - 2, 1, outC)
  M.rect(img, 0, 1, 1, h - 2, outC)
  M.rect(img, w - 1, 1, 1, h - 2, outC)

  -- Marco principal (grosor inset-1)
  M.rect(img, 1, 1, w - 2, h - 2, rimMid)
  -- Bisel iluminado arriba e izquierda
  M.rect(img, 2, 1, w - 4, 1, rimHi)
  M.rect(img, 1, 2, 1, h - 4, rimHi)
  -- Bisel sombreado abajo y derecha
  M.rect(img, 2, h - 2, w - 4, 1, rimDark)
  M.rect(img, w - 2, 2, 1, h - 4, rimDark)

  -- Borde interior de separacion
  M.frameRect(img, inset - 1, inset - 1, w - (inset - 1) * 2, h - (inset - 1) * 2, outC)

  -- Relleno interior
  M.rect(img, inset, inset, w - inset * 2, h - inset * 2, fillC)
  if fillAlt then
    for y = inset, h - inset - 1 do
      for x = inset, w - inset - 1 do
        if M.hash(x, y, style.seed or 7) < 0.08 then
          M.blendPx(img, x, y, fillAlt)
        end
      end
    end
  end
  -- Sombra interior superior (efecto profundidad)
  if style.innerShadow then
    M.rect(img, inset, inset, w - inset * 2, 1, style.innerShadow)
    M.rect(img, inset, inset, 1, h - inset * 2, style.innerShadow)
  end

  -- Remaches / esquineros decorativos en las 4 esquinas
  if rivetC then
    local pts = {
      {2, 2}, {w - 3, 2}, {2, h - 3}, {w - 3, h - 3}
    }
    for _, pt in ipairs(pts) do
      M.blendPx(img, pt[1], pt[2], rivetC)
    end
  end
end

-- Degradado vertical dithered entre una lista de colores { {yNorm, Color}, ... }
function M.verticalDitherGradient(img, x0, y0, w, h, stops)
  for py = 0, h - 1 do
    local t = py / math.max(1, h - 1)
    local idx = 1
    while idx < #stops - 1 and t > stops[idx + 1][1] do
      idx = idx + 1
    end
    local s0, s1 = stops[idx], stops[idx + 1]
    local span = math.max(0.0001, s1[1] - s0[1])
    local u = math.max(0, math.min(1, (t - s0[1]) / span))
    for px = 0, w - 1 do
      local col = (u > M.bayer(px, py)) and s1[2] or s0[2]
      M.blendPx(img, x0 + px, y0 + py, col)
    end
  end
end

-- Fuente pixel bitmap 5x7 limpia para titulos y carteles
M.FONT5X7 = {
  ['A'] = { ".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#" },
  ['B'] = { "####.", "#...#", "#...#", "####.", "#...#", "#...#", "####." },
  ['C'] = { ".####", "#....", "#....", "#....", "#....", "#....", ".####" },
  ['D'] = { "####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####." },
  ['E'] = { "#####", "#....", "#....", "####.", "#....", "#....", "#####" },
  ['F'] = { "#####", "#....", "#....", "####.", "#....", "#....", "#...." },
  ['G'] = { ".####", "#....", "#....", "#..##", "#...#", "#...#", ".###." },
  ['H'] = { "#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#" },
  ['I'] = { "#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####" },
  ['J'] = { "..###", "...#.", "...#.", "...#.", "#..#.", "#..#.", ".##.." },
  ['L'] = { "#....", "#....", "#....", "#....", "#....", "#....", "#####" },
  ['M'] = { "#...#", "##.##", "#.#.#", "#...#", "#...#", "#...#", "#...#" },
  ['N'] = { "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#" },
  ['O'] = { ".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###." },
  ['P'] = { "####.", "#...#", "#...#", "####.", "#....", "#....", "#...." },
  ['R'] = { "####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#" },
  ['S'] = { ".####", "#....", "#....", ".###.", "....#", "....#", "####." },
  ['T'] = { "#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.." },
  ['U'] = { "#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###." },
  ['V'] = { "#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.." },
  ['W'] = { "#...#", "#...#", "#...#", "#...#", "#.#.#", "##.##", "#...#" },
  ['X'] = { "#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#" },
  ['Y'] = { "#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.." },
  ['Z'] = { "#####", "....#", "...#.", "..#..", ".#...", "#....", "#####" },
  ['2'] = { ".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####" },
  [' '] = { ".....", ".....", ".....", ".....", ".....", ".....", "....." },
}

function M.measureText(str, scale, spacing)
  scale = scale or 1
  spacing = spacing or 1
  return #str * (5 * scale + spacing) - spacing
end

function M.drawText(img, text, x0, y0, scale, spacing, colTop, colBot, shadowCol, outlineCol)
  scale = scale or 1
  spacing = spacing or 1
  local cx = x0
  for i = 1, #text do
    local ch = text:sub(i, i):upper()
    local glyph = M.FONT5X7[ch] or M.FONT5X7[' ']
    -- 1) Outline / shadow pass
    if outlineCol or shadowCol then
      for gy = 1, 7 do
        local row = glyph[gy]
        for gx = 1, 5 do
          if row:sub(gx, gx) == '#' then
            local px = cx + (gx - 1) * scale
            local py = y0 + (gy - 1) * scale
            if shadowCol then
              M.rect(img, px + scale, py + scale, scale, scale, shadowCol)
            end
            if outlineCol then
              M.rect(img, px - 1, py, scale + 2, scale, outlineCol)
              M.rect(img, px, py - 1, scale, scale + 2, outlineCol)
            end
          end
        end
      end
    end
    -- 2) Fill pass (vertical two-tone gradient)
    for gy = 1, 7 do
      local row = glyph[gy]
      local col = (gy <= 3) and colTop or (colBot or colTop)
      for gx = 1, 5 do
        if row:sub(gx, gx) == '#' then
          M.rect(img, cx + (gx - 1) * scale, y0 + (gy - 1) * scale, scale, scale, col)
        end
      end
    end
    cx = cx + 5 * scale + spacing
  end
end

function M.saveStatic(spr, lyr, img, outPath)
  spr:newCel(lyr, 1, img, Point(0, 0))
  spr:saveAs(outPath)
  print("OK ui static: " .. outPath)
end

return M
