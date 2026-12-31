-- lib_vfx.lua
-- Libreria reutilizable para generar sprites de VFX en Aseprite
-- Compatible con SPEC_ARTE_PC2.md y export_all.sh (--format json-array --list-tags --sheet-type packed --trim)

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local charLib = require("lib_char")

local M = {}
M.PAL = charLib.PAL

-- Devuelve un Color nuevo copiando RGB con alpha personalizado (0..255)
function M.alpha(c, a)
  return Color{ r = c.red, g = c.green, b = c.blue, a = a }
end

function M.rgba(c)
  return app.pixelColor.rgba(c.red, c.green, c.blue, c.alpha)
end

-- Crea un sprite VFX con tamano (w x h), paleta oficial y tags definidos
-- tagSpecs = { { name="slash", frames=4, duration=0.07 }, ... }
function M.createVfxSprite(w, h, palettePath, tagSpecs)
  local spr = Sprite(w, h, ColorMode.RGB)
  if palettePath then
    spr:loadPalette(palettePath)
  end

  local lyr = spr.layers[1]
  lyr.name = "vfx"

  local totalFrames = 0
  for _, spec in ipairs(tagSpecs) do
    totalFrames = totalFrames + spec.frames
  end

  for f = 2, totalFrames do
    spr:newEmptyFrame(f)
  end

  local cursor = 1
  for _, spec in ipairs(tagSpecs) do
    local fromF = cursor
    local toF = cursor + spec.frames - 1
    for f = fromF, toF do
      spr.frames[f].duration = spec.duration
    end
    local tag = spr:newTag(fromF, toF)
    tag.name = spec.name
    tag.aniDir = AniDir.FORWARD
    cursor = toF + 1
  end

  return spr, lyr
end

-- Mezcla alfa simple sobre pixel existente (permite superponer brillos y capas sin borrar)
function M.blendPx(img, x, y, c)
  local ix = math.floor(x + 0.5)
  local iy = math.floor(y + 0.5)
  if ix < 0 or ix >= img.width or iy < 0 or iy >= img.height then return end
  local sa = c.alpha
  if sa <= 0 then return end
  if sa >= 255 then
    img:drawPixel(ix, iy, M.rgba(c))
    return
  end

  local dst = img:getPixel(ix, iy)
  local da = app.pixelColor.rgbaA(dst)
  if da == 0 then
    img:drawPixel(ix, iy, M.rgba(c))
    return
  end

  local dr = app.pixelColor.rgbaR(dst)
  local dg = app.pixelColor.rgbaG(dst)
  local db = app.pixelColor.rgbaB(dst)

  local aS = sa / 255.0
  local aD = da / 255.0
  local outA = aS + aD * (1.0 - aS)
  if outA <= 0 then return end

  local outR = math.floor((c.red * aS + dr * aD * (1.0 - aS)) / outA + 0.5)
  local outG = math.floor((c.green * aS + dg * aD * (1.0 - aS)) / outA + 0.5)
  local outB = math.floor((c.blue * aS + db * aD * (1.0 - aS)) / outA + 0.5)
  local outAi = math.min(255, math.floor(outA * 255 + 0.5))

  img:drawPixel(ix, iy, app.pixelColor.rgba(outR, outG, outB, outAi))
end

-- Disco/circulo relleno con blend alfa
function M.disc(img, cx, cy, r, c)
  local minX = math.max(0, math.floor(cx - r - 1))
  local maxX = math.min(img.width - 1, math.ceil(cx + r + 1))
  local minY = math.max(0, math.floor(cy - r - 1))
  local maxY = math.min(img.height - 1, math.ceil(cy + r + 1))
  local r2 = r * r
  for py = minY, maxY do
    for px = minX, maxX do
      local dx = px - cx
      local dy = py - cy
      if dx * dx + dy * dy <= r2 then
        M.blendPx(img, px, py, c)
      end
    end
  end
end

-- Anillo (circulo hueco) con grosor
function M.ring(img, cx, cy, rInner, rOuter, c)
  local minX = math.max(0, math.floor(cx - rOuter - 1))
  local maxX = math.min(img.width - 1, math.ceil(cx + rOuter + 1))
  local minY = math.max(0, math.floor(cy - rOuter - 1))
  local maxY = math.min(img.height - 1, math.ceil(cy + rOuter + 1))
  local rIn2 = rInner * rInner
  local rOut2 = rOuter * rOuter
  for py = minY, maxY do
    for px = minX, maxX do
      local dx = px - cx
      local dy = py - cy
      local d2 = dx * dx + dy * dy
      if d2 >= rIn2 and d2 <= rOut2 then
        M.blendPx(img, px, py, c)
      end
    end
  end
end

-- Linea gruesa (pincel circular de radio brushR)
function M.strokeLine(img, x0, y0, x1, y1, brushR, c)
  local steps = math.max(1, math.ceil(math.max(math.abs(x1 - x0), math.abs(y1 - y0)) * 2))
  for i = 0, steps do
    local t = i / steps
    local x = x0 + (x1 - x0) * t
    local y = y0 + (y1 - y0) * t
    if brushR <= 0.6 then
      M.blendPx(img, x, y, c)
    else
      M.disc(img, x, y, brushR, c)
    end
  end
end

-- Curva cuadratica de Bezier (ideal para arcos de zarpazo y puñalada!)
function M.strokeQuadBezier(img, x0, y0, cx, cy, x1, y1, rStart, rMid, rEnd, c)
  local steps = 40
  for i = 0, steps do
    local t = i / steps
    local omt = 1 - t
    local x = omt * omt * x0 + 2 * omt * t * cx + t * t * x1
    local y = omt * omt * y0 + 2 * omt * t * cy + t * t * y1
    local r
    if t < 0.5 then
      local u = t * 2
      r = rStart + (rMid - rStart) * u
    else
      local u = (t - 0.5) * 2
      r = rMid + (rEnd - rMid) * u
    end
    if r <= 0.55 then
      M.blendPx(img, x, y, c)
    else
      M.disc(img, x, y, r, c)
    end
  end
end

function M.blitAscii(img, ox, oy, rows, cmap)
  for r = 1, #rows do
    local line = rows[r]
    local py = oy + (r - 1)
    if py >= 0 and py < img.height then
      for col = 1, #line do
        local ch = line:sub(col, col)
        local c = cmap[ch]
        if c then
          local px = ox + (col - 1)
          if px >= 0 and px < img.width then
            M.blendPx(img, px, py, c)
          end
        end
      end
    end
  end
end

function M.commitFrame(spr, lyr, frameIndex, img)
  spr:newCel(lyr, frameIndex, img, Point(0, 0))
end

return M
