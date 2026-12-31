-- lib_char.lua
-- Libreria reutilizable para generar sprites 32x32 de personajes de Town of San Jaime
-- Cumple estrictamente SPEC_ARTE_PC2.md (5 capas, 15 frames, 5 frame tags, sel-out)

local M = {}

-- Paleta oficial (coincide 1:1 con art-source/palettes/san_jaime.gpl)
M.PAL = {
  shadow        = Color{ r=26,  g=26,  b=46,  a=255 }, -- #1a1a2e (capa shadow al 35%)
  out_plum      = Color{ r=31,  g=23,  b=29,  a=255 }, -- #1f171d
  out_espresso  = Color{ r=43,  g=29,  b=23,  a=255 }, -- #2b1d17
  out_pine      = Color{ r=28,  g=38,  b=32,  a=255 }, -- #1c2620
  out_slate     = Color{ r=29,  g=36,  b=51,  a=255 }, -- #1d2433

  fur_dark      = Color{ r=50,  g=41,  b=45,  a=255 }, -- #32292d
  fur_mid       = Color{ r=74,  g=61,  b=64,  a=255 }, -- #4a3d40
  fur_light     = Color{ r=105, g=89,  b=90,  a=255 }, -- #69595a
  fur_hi        = Color{ r=143, g=126, b=120, a=255 }, -- #8f7e78
  bone          = Color{ r=216, g=207, b=194, a=255 }, -- #d8cfc2
  cream         = Color{ r=245, g=239, b=226, a=255 }, -- #f5efe2

  crimson_dark  = Color{ r=92,  g=26,  b=31,  a=255 }, -- #5c1a1f
  crimson       = Color{ r=158, g=42,  b=43,  a=255 }, -- #9e2a2b
  scarlet       = Color{ r=217, g=72,  b=59,  a=255 }, -- #d9483b
  amber         = Color{ r=232, g=144, b=42,  a=255 }, -- #e8902a
  gold          = Color{ r=255, g=209, b=102, a=255 }, -- #ffd166

  skin_shadow   = Color{ r=141, g=91,  b=66,  a=255 }, -- #8d5b42
  skin_tan      = Color{ r=184, g=126, b=92,  a=255 }, -- #b87e5c
  skin_base     = Color{ r=219, g=164, b=126, a=255 }, -- #dba47e
  skin_hi       = Color{ r=240, g=198, b=164, a=255 }, -- #f0c6a4

  timber        = Color{ r=82,  g=50,  b=34,  a=255 }, -- #523222
  wood          = Color{ r=120, g=73,  b=48,  a=255 }, -- #784930
  tierra        = Color{ r=166, g=99,  b=65,  a=255 }, -- #a66341
  ochre         = Color{ r=201, g=133, b=89,  a=255 }, -- #c98559
  brick         = Color{ r=150, g=68,  b=50,  a=255 }, -- #964432
  terracotta    = Color{ r=191, g=95,  b=69,  a=255 }, -- #bf5f45

  stone_dark    = Color{ r=87,  g=85,  b=89,  a=255 }, -- #575559
  stone_mid     = Color{ r=127, g=124, b=120, a=255 }, -- #7f7c78
  sidewalk      = Color{ r=168, g=160, b=147, a=255 }, -- #a8a093
  plaza         = Color{ r=207, g=197, b=180, a=255 }, -- #cfc5b4
  cal           = Color{ r=235, g=227, b=211, a=255 }, -- #ebe3d3

  foliage       = Color{ r=39,  g=66,  b=41,  a=255 }, -- #274229
  grass_dark    = Color{ r=62,  g=105, b=57,  a=255 }, -- #3e6939
  grass_mid     = Color{ r=95,  g=140, b=73,  a=255 }, -- #5f8c49
  grass_hi      = Color{ r=137, g=176, b=90,  a=255 }, -- #89b05a
  mystic_green  = Color{ r=58,  g=168, b=107, a=255 }, -- #3aa86b
  aura_mint     = Color{ r=126, g=242, b=166, a=255 }, -- #7ef2a6

  police_dark   = Color{ r=42,  g=63,  b=89,  a=255 }, -- #2a3f59
  police_mid    = Color{ r=70,  g=104, b=140, a=255 }, -- #46688c
  denim         = Color{ r=120, g=162, b=196, a=255 }, -- #78a2c4
  holy_cyan     = Color{ r=142, g=212, b=235, a=255 }, -- #8ed4eb
  holy_sparkle  = Color{ r=208, g=244, b=255, a=255 }, -- #d0f4ff
  violet_dark   = Color{ r=77,  g=56,  b=97,  a=255 }, -- #4d3861
  violet_mid    = Color{ r=140, g=94,  b=168, a=255 }, -- #8c5ea8
}

M.LAYER_NAMES = {
  "shadow",
  "body_base",
  "clothing",
  "hair_hat",
  "props_overlay",
}

M.TAG_SPECS = {
  { name = "idle",      from = 1,  to = 2,  duration = 0.35 },
  { name = "walk_down", from = 3,  to = 6,  duration = 0.14 },
  { name = "walk_up",   from = 7,  to = 10, duration = 0.14 },
  { name = "walk_side", from = 11, to = 14, duration = 0.14 },
  { name = "dead",      from = 15, to = 15, duration = 1.00 },
}

-- Crea el sprite 32x32 con paleta, 5 capas, 15 frames y 5 frame tags obligatorios
function M.createCharSprite(palettePath)
  local spr = Sprite(32, 32, ColorMode.RGB)
  if palettePath then
    spr:loadPalette(palettePath)
  end

  -- Configurar las 5 capas de abajo hacia arriba
  local layers = {}
  local baseLayer = spr.layers[1]
  baseLayer.name = M.LAYER_NAMES[1]
  baseLayer.opacity = 90 -- ~35% opacidad para sombra (#1a1a2e)
  layers[M.LAYER_NAMES[1]] = baseLayer

  for i = 2, #M.LAYER_NAMES do
    local lyr = spr:newLayer()
    lyr.name = M.LAYER_NAMES[i]
    layers[M.LAYER_NAMES[i]] = lyr
  end

  -- Crear 15 frames totales (ya existe el frame 1)
  for f = 2, 15 do
    spr:newEmptyFrame(f)
  end

  -- Configurar duraciones y Frame Tags
  for _, spec in ipairs(M.TAG_SPECS) do
    for f = spec.from, spec.to do
      spr.frames[f].duration = spec.duration
    end
    local tag = spr:newTag(spec.from, spec.to)
    tag.name = spec.name
    tag.aniDir = AniDir.FORWARD
  end

  return spr, layers
end

-- Helper: convierte Color a pixel RGBA uint32
function M.rgba(c)
  return app.pixelColor.rgba(c.red, c.green, c.blue, c.alpha)
end

-- Helper: dibujar un pixel seguro dentro de 32x32
function M.px(img, x, y, c)
  if x < 0 or x >= img.width or y < 0 or y >= img.height then return end
  img:drawPixel(x, y, M.rgba(c))
end

-- Helper: rectangulo relleno
function M.rect(img, x, y, w, h, c)
  local col = M.rgba(c)
  for py = y, y + h - 1 do
    if py >= 0 and py < img.height then
      for px = x, x + w - 1 do
        if px >= 0 and px < img.width then
          img:drawPixel(px, py, col)
        end
      end
    end
  end
end

-- Helper: elipse rellena (ideal para sombra ovalada y volumenes organicos)
function M.ellipse(img, cx, cy, rx, ry, c)
  local col = M.rgba(c)
  local minX = math.max(0, math.floor(cx - rx - 1))
  local maxX = math.min(img.width - 1, math.ceil(cx + rx + 1))
  local minY = math.max(0, math.floor(cy - ry - 1))
  local maxY = math.min(img.height - 1, math.ceil(cy + ry + 1))
  for py = minY, maxY do
    for px = minX, maxX do
      local dx = (px - cx) / rx
      local dy = (py - cy) / ry
      if (dx * dx + dy * dy) <= 1.0 then
        img:drawPixel(px, py, col)
      end
    end
  end
end

-- Helper: pintar desde grilla ASCII (filas de strings + mapa char -> Color)
-- ox, oy es la esquina superior izquierda donde se dibuja el bloque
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
            img:drawPixel(px, py, M.rgba(c))
          end
        end
      end
    end
  end
end

-- Helper: aplica sel-out automatico opcional solo en pixeles vacios adyacentes (4-vecinos)
function M.applyOutline(img, outlineColor)
  local w, h = img.width, img.height
  local outPx = M.rgba(outlineColor)
  local toDraw = {}

  local function isOpaque(x, y)
    if x < 0 or x >= w or y < 0 or y >= h then return false end
    return app.pixelColor.rgbaA(img:getPixel(x, y)) > 0
  end

  for y = 0, h - 1 do
    for x = 0, w - 1 do
      if not isOpaque(x, y) then
        if isOpaque(x - 1, y) or isOpaque(x + 1, y) or isOpaque(x, y - 1) or isOpaque(x, y + 1) then
          toDraw[#toDraw + 1] = { x, y }
        end
      end
    end
  end

  for i = 1, #toDraw do
    img:drawPixel(toDraw[i][1], toDraw[i][2], outPx)
  end
end

-- Helper: prepara y asigna cel limpio en (layer, frameIndex)
function M.newLayerImages(spr, layers, frameIndex)
  local imgs = {}
  for _, name in ipairs(M.LAYER_NAMES) do
    local img = Image(spr.spec)
    imgs[name] = img
  end
  return imgs
end

function M.commitLayerImages(spr, layers, frameIndex, imgs)
  for _, name in ipairs(M.LAYER_NAMES) do
    local img = imgs[name]
    -- Solo crear cel si tiene contenido o siempre crear cel para consistencia
    spr:newCel(layers[name], frameIndex, img, Point(0, 0))
  end
end

-- Helper: sombra ovalada estandar de personaje
function M.drawShadow(img, cx, cy, rx, ry)
  M.ellipse(img, cx or 15.5, cy or 29.0, rx or 7.5, ry or 2.4, M.PAL.shadow)
end

return M
