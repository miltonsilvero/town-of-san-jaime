-- build_ui_panels_buttons.lua
-- Genera Prioridad 3.1 (paneles 9-slice), 3.3 (recuadros de chat 9-slice),
-- 3.4 (5 botones spritesheet de 4 estados: normal, hover, pressed, disabled)
-- y controles tactiles de joystick (ui_joystick_base 96x96, ui_joystick_knob 48x48).
-- [ANOTADO — NO APLICAR EN CODIGO AUN] Solo exporta arte en /art-source/ui y /public/assets/ui.

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local ui = require("lib_ui")
local vfx = require("lib_vfx")
local P = ui.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local staticDir = app.fs.joinPath(rootDir, "art-source", "ui", "static")
local sheetsDir = app.fs.joinPath(rootDir, "art-source", "ui", "sheets")

local function makeStaticPanel(name, w, h, fn)
  local spr = Sprite(w, h, ColorMode.RGB)
  spr:loadPalette(palettePath)
  local lyr = spr.layers[1]
  lyr.name = "ui"
  local img = Image(spr.spec)
  fn(img, w, h)
  ui.saveStatic(spr, lyr, img, app.fs.joinPath(staticDir, name .. ".aseprite"))
end

-- ============================================================================
-- 3.1 PANELES 9-SLICE (48x48)
-- ============================================================================
makeStaticPanel("ui_panel_9slice_wood", 48, 48, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_espresso, rimHi = P.ochre, rimMid = P.wood, rimDark = P.timber,
    fill = P.timber, fillAlt = P.out_espresso, rivet = P.gold, inset = 5,
    innerShadow = P.out_espresso, seed = 11,
  })
end)

makeStaticPanel("ui_panel_9slice_parchment", 48, 48, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_espresso, rimHi = P.cream, rimMid = P.plaza, rimDark = P.tierra,
    fill = P.cal, fillAlt = P.plaza, rivet = P.brick, inset = 5,
    innerShadow = P.sidewalk, seed = 12,
  })
  -- Filete dorado interior sutil
  ui.frameRect(img, 6, 6, w - 12, h - 12, P.ochre)
end)

makeStaticPanel("ui_panel_9slice_jail", 48, 48, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_slate, rimHi = P.sidewalk, rimMid = P.stone_dark, rimDark = P.out_slate,
    fill = P.police_dark, fillAlt = P.out_slate, rivet = P.cal, inset = 5,
    innerShadow = P.out_slate, seed = 13,
  })
  -- Detalle de barrotes metalicos tenues en el borde superior e inferior
  for x = 10, 38, 7 do
    ui.rect(img, x, 5, 2, 4, ui.alpha(P.stone_mid, 140))
    ui.rect(img, x, h - 9, 2, 4, ui.alpha(P.stone_mid, 140))
  end
end)

-- ============================================================================
-- 3.3 RECUADROS Y FONDOS DE CHAT (9-slice)
-- ============================================================================
makeStaticPanel("ui_chat_bg_dia", 48, 48, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_espresso, rimHi = P.ochre, rimMid = P.tierra, rimDark = P.timber,
    fill = ui.alpha(P.out_espresso, 232), fillAlt = ui.alpha(P.timber, 225), rivet = P.gold, inset = 4,
    innerShadow = P.out_plum, seed = 21,
  })
end)

makeStaticPanel("ui_chat_bg_lobizones", 48, 48, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_plum, rimHi = P.scarlet, rimMid = P.crimson, rimDark = P.crimson_dark,
    fill = ui.alpha(P.out_plum, 238), fillAlt = ui.alpha(P.crimson_dark, 180), rivet = P.gold, inset = 4,
    innerShadow = P.crimson_dark, seed = 22,
  })
  -- 3 rasguños sutiles en la esquina superior derecha
  ui.strokeLine(img, 36, 7, 41, 12, 0.5, ui.alpha(P.scarlet, 175))
  ui.strokeLine(img, 38, 6, 42, 10, 0.5, ui.alpha(P.crimson, 175))
end)

makeStaticPanel("ui_chat_bg_celda", 48, 48, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_slate, rimHi = P.denim, rimMid = P.police_mid, rimDark = P.police_dark,
    fill = ui.alpha(P.out_slate, 238), fillAlt = ui.alpha(P.police_dark, 215), rivet = P.gold, inset = 4,
    innerShadow = P.out_plum, seed = 23,
  })
end)

makeStaticPanel("ui_chat_bg_fantasmas", 48, 48, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = ui.alpha(P.out_slate, 220), rimHi = ui.alpha(P.holy_cyan, 210),
    rimMid = ui.alpha(P.violet_mid, 200), rimDark = ui.alpha(P.violet_dark, 210),
    fill = ui.alpha(P.violet_dark, 185), fillAlt = ui.alpha(P.out_plum, 175),
    rivet = ui.alpha(P.holy_sparkle, 220), inset = 4, seed = 24,
  })
end)

makeStaticPanel("ui_chat_input_9slice", 32, 32, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_espresso, rimHi = P.timber, rimMid = P.wood, rimDark = P.ochre,
    fill = P.out_plum, fillAlt = nil, rivet = nil, inset = 3,
    innerShadow = P.out_espresso, seed = 25,
  })
end)

makeStaticPanel("ui_pizarra_bajas", 48, 48, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_espresso, rimHi = P.tierra, rimMid = P.wood, rimDark = P.timber,
    fill = P.plaza, fillAlt = P.cal, rivet = P.gold, inset = 5,
    innerShadow = P.sidewalk, seed = 26,
  })
  -- Tachuelas doradas superiores estilo boletin de plaza
  ui.disc(img, 8.5, 8.5, 1.5, P.gold)
  ui.disc(img, w - 9.5, 8.5, 1.5, P.gold)
end)

makeStaticPanel("ui_barra_espectador_9slice", 48, 48, function(img, w, h)
  ui.draw9Slice(img, w, h, {
    outline = P.out_plum, rimHi = P.violet_mid, rimMid = P.violet_dark, rimDark = P.out_slate,
    fill = ui.alpha(P.out_slate, 232), fillAlt = ui.alpha(P.violet_dark, 170),
    rivet = P.holy_cyan, inset = 4, innerShadow = P.out_plum, seed = 27,
  })
end)

-- ============================================================================
-- 3.4 BOTONES 4 ESTADOS (spritesheet con tags: normal, hover, pressed, disabled)
-- ============================================================================
local function make9SliceButton(name, palette)
  local spr, lyr = vfx.createVfxSprite(48, 48, palettePath, {
    { name = "normal",   frames = 1, duration = 0.25 },
    { name = "hover",    frames = 1, duration = 0.25 },
    { name = "pressed",  frames = 1, duration = 0.25 },
    { name = "disabled", frames = 1, duration = 0.25 },
  })

  local states = {
    -- 1: normal
    { out = palette.out, hi = palette.hi, mid = palette.mid, dark = palette.dark, fill = palette.mid, rivet = P.gold, press = false },
    -- 2: hover (mas brillante + borde dorado)
    { out = palette.out, hi = P.cream, mid = palette.hi, dark = palette.mid, fill = palette.hi, rivet = P.cream, press = false },
    -- 3: pressed (invertido, hundido 1px)
    { out = palette.out, hi = palette.dark, mid = palette.dark, dark = palette.hi, fill = palette.dark, rivet = P.amber, press = true },
    -- 4: disabled (desaturado gris piedra)
    { out = P.out_slate, hi = P.sidewalk, mid = P.stone_mid, dark = P.stone_dark, fill = P.stone_dark, rivet = P.stone_mid, press = false },
  }

  for f, st in ipairs(states) do
    local img = Image(spr.spec)
    local oy = st.press and 1 or 0
    -- Sombra inferior cuando no esta presionado
    if not st.press then
      ui.rect(img, 2, 46, 44, 2, ui.alpha(P.shadow, 150))
    end
    local subH = st.press and 46 or 46
    -- Dibujar boton 48x46 desplazado oy
    ui.rect(img, 1, oy, 46, 1, st.out)
    ui.rect(img, 1, oy + subH - 1, 46, 1, st.out)
    ui.rect(img, 0, oy + 1, 1, subH - 2, st.out)
    ui.rect(img, 47, oy + 1, 1, subH - 2, st.out)
    ui.rect(img, 1, oy + 1, 46, subH - 2, st.fill)
    ui.rect(img, 2, oy + 1, 44, 2, st.hi)
    ui.rect(img, 1, oy + 2, 2, subH - 4, st.hi)
    ui.rect(img, 2, oy + subH - 3, 44, 2, st.dark)
    ui.rect(img, 45, oy + 2, 2, subH - 4, st.dark)
    ui.frameRect(img, 4, oy + 4, 40, subH - 8, ui.alpha(st.out, 110))
    if st.rivet then
      ui.blendPx(img, 3, oy + 3, st.rivet)
      ui.blendPx(img, 44, oy + 3, st.rivet)
      ui.blendPx(img, 3, oy + subH - 4, st.rivet)
      ui.blendPx(img, 44, oy + subH - 4, st.rivet)
    end
    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(sheetsDir, name .. ".aseprite")
  spr:saveAs(out)
  print("OK ui button: " .. out)
end

make9SliceButton("ui_btn_primary_9slice",   { out = P.out_espresso, hi = P.ochre,       mid = P.terracotta,   dark = P.brick })
make9SliceButton("ui_btn_secondary_9slice", { out = P.out_espresso, hi = P.tierra,      mid = P.wood,         dark = P.timber })
make9SliceButton("ui_btn_danger_9slice",    { out = P.out_plum,     hi = P.scarlet,     mid = P.crimson,      dark = P.crimson_dark })
make9SliceButton("ui_btn_success_9slice",   { out = P.out_pine,     hi = P.aura_mint,   mid = P.mystic_green, dark = P.grass_dark })

-- Boton circular grande tactil (64x64, 4 estados)
do
  local spr, lyr = vfx.createVfxSprite(64, 64, palettePath, {
    { name = "normal",   frames = 1, duration = 0.25 },
    { name = "hover",    frames = 1, duration = 0.25 },
    { name = "pressed",  frames = 1, duration = 0.25 },
    { name = "disabled", frames = 1, duration = 0.25 },
  })
  local cx, cy = 31.5, 31.5
  local specs = {
    { rim = P.gold,     inner = P.timber,     hi = P.ochre,    ringC = P.amber,      press = false },
    { rim = P.cream,    inner = P.wood,       hi = P.gold,     ringC = P.cream,      press = false },
    { rim = P.amber,    inner = P.out_espresso, hi = P.timber, ringC = P.tierra,     press = true  },
    { rim = P.stone_mid, inner = P.stone_dark, hi = P.stone_mid, ringC = P.out_slate, press = false },
  }
  for f, s in ipairs(specs) do
    local img = Image(spr.spec)
    local dy = s.press and 1.5 or 0.0
    if not s.press then
      ui.disc(img, cx, cy + 2.5, 29.0, ui.alpha(P.shadow, 130))
    end
    ui.disc(img, cx, cy + dy, 29.0, P.out_espresso)
    ui.disc(img, cx, cy + dy, 27.5, s.rim)
    ui.disc(img, cx, cy + dy, 24.5, P.out_espresso)
    ui.disc(img, cx, cy + dy, 23.0, s.inner)
    -- Anillo interior de cooldown
    ui.ring(img, cx, cy + dy, 20.5, 22.5, ui.alpha(s.ringC, 165))
    -- Brillo curvo superior
    ui.ring(img, cx, cy + dy - 1, 24.8, 26.8, ui.alpha(P.cream, s.press and 40 or 110))
    vfx.commitFrame(spr, lyr, f, img)
  end
  local out = app.fs.joinPath(sheetsDir, "ui_btn_action_circle.aseprite")
  spr:saveAs(out)
  print("OK ui button: " .. out)
end

-- ============================================================================
-- 3.5 CONTROLES JOYSTICK TACTIL (96x96 base + 48x48 knob)
-- ============================================================================
makeStaticPanel("ui_joystick_base", 96, 96, function(img)
  local cx, cy = 47.5, 47.5
  ui.disc(img, cx, cy, 45.0, ui.alpha(P.out_espresso, 165))
  ui.ring(img, cx, cy, 41.0, 44.5, ui.alpha(P.ochre, 200))
  ui.disc(img, cx, cy, 40.5, ui.alpha(P.out_plum, 130))
  ui.ring(img, cx, cy, 26.0, 27.5, ui.alpha(P.plaza, 85))
  -- 4 flechitas direccionales cardinales sutiles
  for _, pt in ipairs({{47,12},{47,83},{12,47},{83,47}}) do
    ui.disc(img, pt[1], pt[2], 3.0, ui.alpha(P.gold, 195))
  end
end)

makeStaticPanel("ui_joystick_knob", 48, 48, function(img)
  local cx, cy = 23.5, 23.5
  ui.disc(img, cx, cy + 1.5, 21.0, ui.alpha(P.shadow, 135))
  ui.disc(img, cx, cy, 20.5, P.out_espresso)
  ui.disc(img, cx, cy, 19.0, P.tierra)
  ui.disc(img, cx - 1, cy - 1, 16.0, P.ochre)
  ui.ring(img, cx, cy, 12.5, 14.5, P.gold)
  ui.disc(img, cx - 4, cy - 5, 5.0, ui.alpha(P.cream, 135))
end)
