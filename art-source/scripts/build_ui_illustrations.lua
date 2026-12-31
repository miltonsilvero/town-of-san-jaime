-- build_ui_illustrations.lua
-- Genera Prioridad 3.1 (logo 320x120, fondo menu plaza 480x270)
-- y 3.2 (3 escenas de transicion 480x270, marco de texto 320x96 y 4 banners de victoria 320x96).
-- [ANOTADO — NO APLICAR EN CODIGO AUN] Solo exporta arte en /art-source/ui/static y /public/assets/ui.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local ui = require("lib_ui")
local P = ui.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local staticDir = app.fs.joinPath(rootDir, "art-source", "ui", "static")

local function makeIllust(name, w, h, fn)
  local spr = Sprite(w, h, ColorMode.RGB)
  spr:loadPalette(palettePath)
  local lyr = spr.layers[1]
  lyr.name = "ui"
  local img = Image(spr.spec)
  fn(img, w, h)
  ui.saveStatic(spr, lyr, img, app.fs.joinPath(staticDir, name .. ".aseprite"))
end

-- Helper: dibuja horizonte/silueta del pueblo de San Jaime (Iglesia, casas, arboles, faroles)
local function drawSanJaimeSkyline(img, horizonY, colFar, colMid, colFront, litWindows, lampGlow)
  -- Arboleda de fondo
  for x = 0, 479, 28 do
    local r = 16 + ((x * 13) % 12)
    ui.disc(img, x, horizonY - 4, r, colFar)
  end
  -- Suelo base
  ui.rect(img, 0, horizonY, 480, 270 - horizonY, colMid)

  -- Casas izquierda y derecha
  local houses = {
    { x = 18,  w = 68, h = 42, roofH = 18 },
    { x = 94,  w = 56, h = 34, roofH = 14 },
    { x = 326, w = 64, h = 38, roofH = 16 },
    { x = 400, w = 66, h = 44, roofH = 18 },
  }
  for _, h in ipairs(houses) do
    local topY = horizonY - h.h
    ui.rect(img, h.x, topY, h.w, h.h, colFront)
    -- Techo triangular/trapezoidal
    for ry = 0, h.roofH do
      local inset = math.floor((1 - ry / h.roofH) * 14)
      ui.rect(img, h.x - 3 + inset, topY - h.roofH + ry, h.w + 6 - inset * 2, 1, colFront)
    end
    -- Ventanas iluminadas
    if litWindows then
      ui.rect(img, h.x + 12, topY + 12, 10, 12, P.amber)
      ui.rect(img, h.x + 14, topY + 14, 6,  8,  P.gold)
      ui.rect(img, h.x + h.w - 22, topY + 12, 10, 12, P.amber)
      ui.rect(img, h.x + h.w - 20, topY + 14, 6,  8,  P.gold)
    end
  end

  -- IGLESIA CENTRAL con campanario y cruz (x=196..284)
  local ix, iw, ih = 196, 88, 56
  local itop = horizonY - ih
  ui.rect(img, ix, itop, iw, ih, colFront)
  -- Fronton triangular
  for ry = 0, 26 do
    local inset = math.floor((1 - ry / 26) * 44)
    ui.rect(img, ix + inset, itop - 26 + ry, iw - inset * 2, 1, colFront)
  end
  -- Campanario central alto
  ui.rect(img, 224, itop - 52, 32, 34, colFront)
  ui.rect(img, 232, itop - 44, 16, 18, colFar) -- arco campana
  ui.rect(img, 237, itop - 36, 6,  8,  P.amber)
  -- Techo campanario + cruz
  for ry = 0, 16 do
    local inset = math.floor((1 - ry / 16) * 16)
    ui.rect(img, 224 + inset, itop - 68 + ry, 32 - inset * 2, 1, colFront)
  end
  ui.rect(img, 239, itop - 84, 3, 18, colFront)
  ui.rect(img, 233, itop - 79, 15, 3, colFront)
  if litWindows then
    -- Roseton/puerta iluminada de la iglesia
    ui.disc(img, 240, itop + 16, 7.5, P.amber)
    ui.disc(img, 240, itop + 16, 4.5, P.gold)
    ui.rect(img, 230, horizonY - 22, 20, 22, P.timber)
    ui.rect(img, 234, horizonY - 18, 12, 18, P.amber)
  end

  -- Arboles/lapachos silueteados en primer plano lateral
  for _, tr in ipairs({{162, horizonY - 26, 22}, {308, horizonY - 28, 24}, {12, horizonY - 30, 26}, {468, horizonY - 30, 26}}) do
    ui.rect(img, tr[1] - 4, tr[2], 8, horizonY - tr[2] + 4, colFront)
    ui.disc(img, tr[1], tr[2] - 8, tr[3], colFront)
    ui.disc(img, tr[1] - 10, tr[2] - 2, tr[3] * 0.65, colFront)
    ui.disc(img, tr[1] + 10, tr[2] - 2, tr[3] * 0.65, colFront)
  end

  -- Faroles encendidos en la avenida de la Plaza
  if lampGlow then
    for _, lx in ipairs({ 118, 184, 296, 362 }) do
      local ly = horizonY + 12
      ui.disc(img, lx, ly - 18, 26, ui.alpha(P.amber, 55))
      ui.disc(img, lx, ly - 18, 14, ui.alpha(P.gold, 85))
      ui.rect(img, lx - 1, ly - 16, 3, 28, P.out_slate)
      ui.rect(img, lx - 4, ly - 22, 9, 7,  P.out_slate)
      ui.rect(img, lx - 3, ly - 21, 7, 5,  P.gold)
      ui.rect(img, lx - 1, ly - 20, 3, 3,  P.cream)
    end
  end
end

local function drawStars(img, maxY, seed, count)
  for i = 1, count do
    local sx = math.floor(ui.hash(i, 1, seed) * 476) + 2
    local sy = math.floor(ui.hash(i, 2, seed) * maxY) + 2
    local bright = (i % 4 == 0)
    ui.blendPx(img, sx, sy, bright and P.cream or ui.alpha(P.holy_sparkle, 175))
    if bright and i % 8 == 0 then
      ui.blendPx(img, sx - 1, sy, ui.alpha(P.holy_cyan, 130))
      ui.blendPx(img, sx + 1, sy, ui.alpha(P.holy_cyan, 130))
      ui.blendPx(img, sx, sy - 1, ui.alpha(P.holy_cyan, 130))
      ui.blendPx(img, sx, sy + 1, ui.alpha(P.holy_cyan, 130))
    end
  end
end

-- ============================================================================
-- 3.1.1 ui_logo_san_jaime.png (320x120 px)
-- ============================================================================
makeIllust("ui_logo_san_jaime", 320, 120, function(img, w, h)
  -- Placa de madera tallada + luna creciente atras + titulo pixel "TOWN OF / SAN JAIME"
  -- Halo lunar suave detras del cartel
  ui.disc(img, 160, 52, 54, ui.alpha(P.gold, 45))
  ui.disc(img, 160, 46, 36, ui.alpha(P.cream, 70))

  -- Cartel principal de madera litoraleña
  ui.draw9Slice(img, 296, 86, {
    outline = P.out_espresso, rimHi = P.ochre, rimMid = P.wood, rimDark = P.timber,
    fill = P.out_plum, fillAlt = P.timber, rivet = P.gold, inset = 6,
    innerShadow = P.out_espresso, seed = 99,
  })
  -- Centrar el cartel desplazando o dibujando directamente centrado: mejor dibujar centrado!
  img:clear()
  -- Halo lunar detras del escudo
  ui.disc(img, 160, 42, 40, ui.alpha(P.amber, 55))
  ui.disc(img, 160, 38, 28, ui.alpha(P.gold, 85))
  -- Luna creciente en esquina superior izquierda
  ui.disc(img, 42, 26, 18, P.gold)
  ui.disc(img, 48, 22, 15, P.out_plum)

  -- Marco principal centrado (x=14..306, y=18..104)
  ui.rect(img, 14, 18, 292, 86, P.out_espresso)
  ui.rect(img, 16, 20, 288, 82, P.wood)
  ui.rect(img, 18, 20, 284, 3,  P.ochre)
  ui.rect(img, 18, 99, 284, 3,  P.timber)
  ui.rect(img, 21, 25, 278, 72, P.out_espresso)
  ui.rect(img, 23, 27, 274, 68, P.out_plum)
  ui.frameRect(img, 26, 30, 268, 62, P.amber)

  -- Remaches dorados en esquinas
  for _, pt in ipairs({{19,23},{299,23},{19,97},{299,97}}) do
    ui.disc(img, pt[1], pt[2], 2.2, P.gold)
  end

  -- Linea superior: "TOWN OF" (escala 2)
  local w1 = ui.measureText("TOWN OF", 2, 4)
  ui.drawText(img, "TOWN OF", math.floor((w - w1) / 2), 34, 2, 4, P.cal, P.plaza, P.out_espresso, P.out_espresso)

  -- Linea principal grande: "SAN JAIME" (escala 4)
  local w2 = ui.measureText("SAN JAIME", 4, 4)
  ui.drawText(img, "SAN JAIME", math.floor((w - w2) / 2), 56, 4, 4, P.cream, P.gold, P.crimson_dark, P.out_espresso)

  -- Pequeños rasguños carmesi decorativos a la derecha
  ui.strokeLine(img, 276, 34, 288, 48, 0.8, P.scarlet)
  ui.strokeLine(img, 282, 33, 292, 45, 0.8, P.crimson)
end)

-- ============================================================================
-- 3.1.2 ui_bg_menu_plaza.png (480x270 px)
-- ============================================================================
makeIllust("ui_bg_menu_plaza", 480, 270, function(img)
  ui.verticalDitherGradient(img, 0, 0, 480, 178, {
    { 0.00, P.out_slate },
    { 0.35, P.violet_dark },
    { 0.72, P.crimson_dark },
    { 1.00, P.brick },
  })
  drawStars(img, 95, 101, 65)
  -- Luna plateada alta a la derecha
  ui.disc(img, 388, 54, 28, ui.alpha(P.holy_sparkle, 55))
  ui.disc(img, 388, 54, 20, P.cal)
  ui.disc(img, 384, 50, 16, P.cream)
  ui.disc(img, 393, 57, 4,  P.sidewalk)
  ui.disc(img, 381, 61, 3,  P.plaza)

  drawSanJaimeSkyline(img, 168, P.out_plum, P.out_slate, P.fur_dark, true, true)

  -- Perspectiva de baldosas de la Plaza en primer plano (y=184..269)
  ui.rect(img, 0, 184, 480, 86, P.out_slate)
  for row = 0, 5 do
    local y0 = 186 + row * 14
    local step = 28 + row * 6
    for x = 0, 479, step do
      local alt = ((math.floor(x / step) + row) % 2 == 0)
      ui.rect(img, x + 1, y0 + 1, step - 2, 12, alt and P.stone_dark or P.out_plum)
    end
  end
  -- Fuente central silueteada con agua reflejando la luna
  ui.disc(img, 240, 224, 34, P.out_plum)
  ui.disc(img, 240, 220, 28, P.police_dark)
  ui.disc(img, 240, 219, 22, P.denim)
  ui.rect(img, 232, 214, 16, 2, P.holy_sparkle)
  ui.rect(img, 236, 202, 8,  18, P.stone_mid)
  -- Ojos ambar acechando entre las sombras de los arboles a la izquierda!
  ui.rect(img, 42, 162, 3, 2, P.amber); ui.blendPx(img, 43, 162, P.gold)
  ui.rect(img, 50, 162, 3, 2, P.amber); ui.blendPx(img, 51, 162, P.gold)
end)

-- ============================================================================
-- 3.2.1 ui_transicion_anochecer.png (480x270 px)
-- ============================================================================
makeIllust("ui_transicion_anochecer", 480, 270, function(img)
  ui.verticalDitherGradient(img, 0, 0, 480, 185, {
    { 0.00, P.out_plum },
    { 0.30, P.violet_dark },
    { 0.60, P.crimson },
    { 0.85, P.terracotta },
    { 1.00, P.amber },
  })
  drawStars(img, 65, 202, 35)
  -- Sol cayendo detras de la Iglesia
  ui.disc(img, 240, 168, 44, ui.alpha(P.amber, 130))
  ui.disc(img, 240, 170, 32, P.gold)
  ui.disc(img, 240, 172, 22, P.cream)
  drawSanJaimeSkyline(img, 176, P.crimson_dark, P.out_plum, P.out_espresso, true, true)
end)

-- ============================================================================
-- 3.2.2 ui_transicion_luna_llena.png (480x270 px)
-- ============================================================================
makeIllust("ui_transicion_luna_llena", 480, 270, function(img)
  ui.verticalDitherGradient(img, 0, 0, 480, 190, {
    { 0.00, P.out_slate },
    { 0.45, P.police_dark },
    { 0.80, P.violet_dark },
    { 1.00, P.out_plum },
  })
  drawStars(img, 130, 303, 95)
  -- LUNA LLENA GIGANTE PLATEADA detras del campanario de la Iglesia!
  ui.disc(img, 240, 96, 68, ui.alpha(P.holy_cyan, 45))
  ui.disc(img, 240, 96, 54, ui.alpha(P.holy_sparkle, 85))
  ui.disc(img, 240, 96, 44, P.cal)
  ui.disc(img, 236, 92, 38, P.cream)
  -- Crateres lunares sutiles
  ui.disc(img, 255, 86, 9, P.plaza)
  ui.disc(img, 222, 108, 7, P.plaza)
  ui.disc(img, 248, 114, 5, P.sidewalk)
  -- Nubes rasgadas cruzando la luna
  ui.rect(img, 160, 106, 90, 5, ui.alpha(P.out_slate, 175))
  ui.rect(img, 255, 82,  80, 4, ui.alpha(P.out_slate, 165))

  drawSanJaimeSkyline(img, 182, P.out_slate, P.out_plum, P.out_plum, false, false)
  -- Silueta de Lobizon aullando en la colina derecha con ojos carmesi!
  ui.disc(img, 362, 178, 14, P.out_plum)
  ui.rect(img, 355, 158, 14, 22, P.out_plum)
  ui.disc(img, 362, 154, 8,  P.out_plum)
  ui.blendPx(img, 359, 153, P.scarlet); ui.blendPx(img, 364, 153, P.scarlet)
  -- Motas plateadas flotando
  for i = 1, 28 do
    local mx = math.floor(ui.hash(i, 7, 309) * 470) + 5
    local my = math.floor(ui.hash(i, 8, 309) * 240) + 15
    ui.blendPx(img, mx, my, ui.alpha(P.holy_sparkle, 190))
  end
end)

-- ============================================================================
-- 3.2.3 ui_transicion_amanecer.png (480x270 px)
-- ============================================================================
makeIllust("ui_transicion_amanecer", 480, 270, function(img)
  ui.verticalDitherGradient(img, 0, 0, 480, 185, {
    { 0.00, P.police_mid },
    { 0.30, P.denim },
    { 0.58, P.holy_cyan },
    { 0.80, P.gold },
    { 1.00, P.cream },
  })
  -- Sol naciente radiante sobre la Plaza
  ui.disc(img, 240, 172, 52, ui.alpha(P.gold, 110))
  ui.disc(img, 240, 172, 34, P.gold)
  ui.disc(img, 240, 172, 24, P.cream)
  -- Pajaritos en V volando al amanecer
  for _, b in ipairs({{110,64},{126,56},{140,68},{340,72},{358,64}}) do
    ui.blendPx(img, b[1]-2, b[2]-1, P.out_slate); ui.blendPx(img, b[1]-1, b[2], P.out_slate)
    ui.blendPx(img, b[1], b[2]+1, P.out_slate);   ui.blendPx(img, b[1]+1, b[2], P.out_slate)
    ui.blendPx(img, b[1]+2, b[2]-1, P.out_slate)
  end
  drawSanJaimeSkyline(img, 178, P.grass_dark, P.grass_mid, P.timber, false, false)
end)

-- ============================================================================
-- 3.2.4 ui_marco_texto_transicion.png (320x96 px, placa ornamental 9-slice)
-- ============================================================================
makeIllust("ui_marco_texto_transicion", 320, 96, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_espresso, rimHi = P.gold, rimMid = P.amber, rimDark = P.timber,
    fill = ui.alpha(P.out_plum, 232), fillAlt = ui.alpha(P.out_slate, 220),
    rivet = P.cream, inset = 6, innerShadow = P.out_espresso, seed = 404,
  })
  ui.frameRect(img, 9, 9, w - 18, h - 18, ui.alpha(P.gold, 155))
  -- Ornamentos centrales arriba y abajo
  ui.disc(img, 160, 4, 4.0, P.gold); ui.disc(img, 160, 4, 2.0, P.cream)
  ui.disc(img, 160, h - 5, 4.0, P.gold); ui.disc(img, 160, h - 5, 2.0, P.cream)
end)

-- ============================================================================
-- 3.2.5 BANNERS DE VICTORIA (320x96 px x 4 facciones)
-- ============================================================================
local function makeVictoryBanner(name, gradStops, borderCol, titleText, titleTop, titleBot, decoFn)
  makeIllust(name, 320, 96, function(img, w, h)
    ui.rect(img, 2, 2, w - 4, h - 4, P.out_espresso)
    ui.verticalDitherGradient(img, 6, 6, w - 12, h - 12, gradStops)
    ui.frameRect(img, 0, 0, w, h, P.out_espresso)
    ui.frameRect(img, 1, 1, w - 2, h - 2, borderCol)
    ui.frameRect(img, 2, 2, w - 4, h - 4, borderCol)
    ui.frameRect(img, 5, 5, w - 10, h - 10, P.out_espresso)
    ui.frameRect(img, 7, 7, w - 14, h - 14, ui.alpha(P.cream, 140))
    if decoFn then decoFn(img, w, h) end
    local tw = ui.measureText(titleText, 3, 3)
    ui.drawText(img, titleText, math.floor((w - tw) / 2), 36, 3, 3, titleTop, titleBot, P.out_plum, P.out_espresso)
  end)
end

makeVictoryBanner("ui_banner_victoria_pueblo",
  {{0, P.police_mid}, {0.45, P.holy_cyan}, {0.75, P.gold}, {1, P.amber}},
  P.gold, "VICTORIA PUEBLO", P.cream, P.gold,
  function(img)
    -- Sol de Mayo y cintas celestes en los extremos
    ui.disc(img, 28, 48, 12, P.gold); ui.disc(img, 28, 48, 7, P.cream)
    ui.disc(img, 292, 48, 12, P.gold); ui.disc(img, 292, 48, 7, P.cream)
  end)

makeVictoryBanner("ui_banner_victoria_lobizones",
  {{0, P.out_plum}, {0.45, P.crimson_dark}, {0.85, P.crimson}, {1, P.out_plum}},
  P.scarlet, "LOBIZONES GANAN", P.cream, P.scarlet,
  function(img)
    -- Rasguños laterales + ojos ambar
    for _, sx in ipairs({ 18, 286 }) do
      ui.strokeLine(img, sx, 22, sx + 14, 72, 1.4, P.scarlet)
      ui.strokeLine(img, sx + 6, 20, sx + 20, 70, 1.0, P.cream)
    end
  end)

makeVictoryBanner("ui_banner_victoria_primo",
  {{0, P.out_plum}, {0.45, P.violet_dark}, {0.85, P.violet_mid}, {1, P.out_slate}},
  P.violet_mid, "PRIMO JUAN GANA", P.cream, P.holy_sparkle,
  function(img)
    -- Facones brillantes en los costados
    ui.strokeLine(img, 18, 72, 36, 24, 1.6, P.holy_sparkle)
    ui.strokeLine(img, 302, 72, 284, 24, 1.6, P.holy_sparkle)
    ui.disc(img, 36, 24, 3, P.cream); ui.disc(img, 284, 24, 3, P.cream)
  end)

makeVictoryBanner("ui_banner_victoria_umbanda",
  {{0, P.out_pine}, {0.45, P.foliage}, {0.80, P.mystic_green}, {1, P.out_pine}},
  P.aura_mint, "SECTARIOS GANAN", P.cream, P.aura_mint,
  function(img)
    -- Velas rojas encendidas con aura verde a cada lado
    for _, cx in ipairs({ 26, 294 }) do
      ui.disc(img, cx, 42, 14, ui.alpha(P.aura_mint, 85))
      ui.rect(img, cx - 3, 44, 6, 22, P.crimson)
      ui.disc(img, cx, 39, 3.5, P.gold); ui.blendPx(img, cx, 38, P.cream)
    end
  end)
