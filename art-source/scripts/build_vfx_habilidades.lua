-- build_vfx_habilidades.lua
-- Genera los 8 VFX activos restantes de Prioridad 1 (SPEC_ARTE_PC2.md):
--   1) vfx_aura_curandera.aseprite (32x32, tag 'protect' 4f @ 150ms, loop)
--   2) vfx_agua_bendita.aseprite   (32x32, tag 'splash' 5f @ 90ms)
--   3) vfx_ritual_umbanda.aseprite (48x48, tags 'ritual_idle' 2f@400ms, 'ritual_progress' 4f@180ms, 'ritual_complete' 4f@160ms)
--   4) vfx_punalada_primo.aseprite (32x32, tag 'stab' 4f @ 70ms)
--   5) vfx_rezo_cura.aseprite      (32x32, tag 'pray' 4f @ 150ms)
--   6) vfx_cadena_umbanda.aseprite (32x32, tag 'break' 5f @ 100ms)
--   7) vfx_sello_intendente.aseprite (32x32, tag 'reveal' 4f @ 120ms)
--   8) vfx_recado_punto.aseprite   (32x32, tag 'beacon' 4f @ 220ms, loop)

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local vfx = require("lib_vfx")
local P = vfx.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local vfxDir = app.fs.joinPath(rootDir, "art-source", "vfx")

-- Helper para dibujar una hojita de yuyo 3x3
local function drawLeaf(img, cx, cy, flip)
  local ix, iy = math.floor(cx + 0.5), math.floor(cy + 0.5)
  local d = flip and -1 or 1
  vfx.blendPx(img, ix - d, iy + 1, vfx.alpha(P.out_pine, 220))
  vfx.blendPx(img, ix,     iy,     vfx.alpha(P.mystic_green, 245))
  vfx.blendPx(img, ix + d, iy,     vfx.alpha(P.grass_hi, 245))
  vfx.blendPx(img, ix,     iy - 1, vfx.alpha(P.aura_mint, 250))
  vfx.blendPx(img, ix + d, iy - 1, vfx.alpha(P.cream, 220))
end

-- Helper para dibujar un destello en cruz (+)
local function drawStar(img, cx, cy, armLen, colCore, colGlow)
  local ix, iy = math.floor(cx + 0.5), math.floor(cy + 0.5)
  vfx.blendPx(img, ix, iy, colCore)
  for k = 1, armLen do
    local c = (k == 1) and colCore or colGlow
    vfx.blendPx(img, ix - k, iy, c)
    vfx.blendPx(img, ix + k, iy, c)
    vfx.blendPx(img, ix, iy - k, c)
    vfx.blendPx(img, ix, iy + k, c)
  end
end

-- ============================================================================
-- 1. vfx_aura_curandera (32x32, protect 4f @ 150ms, loop)
-- Aro y hojitas/particulas de luz verde/dorada suave alrededor del protegido
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "protect", frames = 4, duration = 0.15 },
  })
  local cx, cy = 15.5, 16.0

  for f = 1, 4 do
    local img = Image(spr.spec)
    local phase = (f - 1) * (math.pi / 2)
    local pulse = (f % 2 == 1) and 0.0 or 0.8

    -- Halo suave verde-dorado exterior e interior
    vfx.ring(img, cx, cy, 10.2 + pulse, 13.4 + pulse, vfx.alpha(P.mystic_green, 105))
    vfx.ring(img, cx, cy, 11.2 + pulse, 12.6 + pulse, vfx.alpha(P.aura_mint, 195))
    -- Destello dorado sutil en arcos opuestos del aro
    for k = 0, 1 do
      local ang = phase + k * math.pi
      local gx = cx + math.cos(ang) * (11.8 + pulse)
      local gy = cy + math.sin(ang) * (11.8 + pulse)
      vfx.disc(img, gx, gy, 1.5, vfx.alpha(P.gold, 210))
      vfx.blendPx(img, gx, gy, vfx.alpha(P.cream, 250))
    end

    -- 3 hojitas de yuyos orbitando suavemente
    for i = 0, 2 do
      local ang = phase * 0.5 + i * (2 * math.pi / 3) + (f - 1) * (math.pi / 6)
      local lx = cx + math.cos(ang) * 12.0
      local ly = cy + math.sin(ang) * 11.5
      drawLeaf(img, lx, ly, (i % 2 == 1))
    end

    -- Particulas doradas y menta flotando arriba/abajo
    local m1x = cx + math.cos(phase + 0.8) * 9.5
    local m1y = cy + math.sin(phase + 0.8) * 9.5 - 1.5
    local m2x = cx + math.cos(phase + 3.9) * 13.5
    local m2y = cy + math.sin(phase + 3.9) * 12.5
    drawStar(img, m1x, m1y, 1, vfx.alpha(P.cream, 235), vfx.alpha(P.gold, 175))
    vfx.blendPx(img, m2x, m2y, vfx.alpha(P.aura_mint, 220))

    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_aura_curandera.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 2. vfx_agua_bendita (32x32, splash 5f @ 90ms, sin loop)
-- Salpicadura de agua celeste brillante con destellos sagrados
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "splash", frames = 5, duration = 0.09 },
  })
  local cx, cy = 15.5, 15.5

  -- Frame 1: impacto inicial de agua luminosa
  do
    local img = Image(spr.spec)
    vfx.disc(img, cx, cy, 5.5, vfx.alpha(P.denim, 190))
    vfx.disc(img, cx, cy, 4.2, vfx.alpha(P.holy_cyan, 235))
    vfx.disc(img, cx, cy, 2.2, vfx.alpha(P.holy_sparkle, 255))
    drawStar(img, cx, cy, 3, P.cream, vfx.alpha(P.holy_sparkle, 210))
    -- 4 gotitas saliendo
    vfx.disc(img, 10, 11, 1.1, vfx.alpha(P.holy_cyan, 220))
    vfx.disc(img, 21, 11, 1.1, vfx.alpha(P.holy_cyan, 220))
    vfx.disc(img, 11, 21, 1.1, vfx.alpha(P.holy_sparkle, 220))
    vfx.disc(img, 21, 20, 1.1, vfx.alpha(P.holy_cyan, 220))
    vfx.commitFrame(spr, lyr, 1, img)
  end

  -- Frame 2: corona de salpicadura en expansion + destello en cruz bendita
  do
    local img = Image(spr.spec)
    vfx.ring(img, cx, cy, 5.8, 9.5, vfx.alpha(P.denim, 200))
    vfx.ring(img, cx, cy, 6.6, 8.8, vfx.alpha(P.holy_cyan, 245))
    vfx.ring(img, cx, cy, 7.2, 8.2, vfx.alpha(P.holy_sparkle, 240))
    drawStar(img, cx, cy, 4, P.cream, vfx.alpha(P.gold, 210))
    for k = 0, 7 do
      local ang = k * (math.pi / 4) + 0.2
      local dx = cx + math.cos(ang) * 10.5
      local dy = cy + math.sin(ang) * 10.5
      vfx.disc(img, dx, dy, (k % 2 == 0) and 1.4 or 1.0, vfx.alpha(P.holy_sparkle, 235))
    end
    vfx.commitFrame(spr, lyr, 2, img)
  end

  -- Frame 3: salpicadura amplia con gotas arqueadas y espuma brillante
  do
    local img = Image(spr.spec)
    vfx.ring(img, cx, cy, 9.5, 12.6, vfx.alpha(P.denim, 160))
    vfx.ring(img, cx, cy, 10.4, 12.0, vfx.alpha(P.holy_cyan, 225))
    -- 8 chorros/gotas disparados hacia afuera
    for k = 0, 7 do
      local ang = k * (math.pi / 4) + 0.35
      local x0 = cx + math.cos(ang) * 9.5
      local y0 = cy + math.sin(ang) * 9.5
      local x1 = cx + math.cos(ang) * 13.8
      local y1 = cy + math.sin(ang) * 13.8
      vfx.strokeLine(img, x0, y0, x1, y1, 0.8, vfx.alpha(P.holy_cyan, 225))
      vfx.blendPx(img, x1, y1, P.cream)
    end
    drawStar(img, 10, 9, 1, P.cream, vfx.alpha(P.holy_sparkle, 200))
    drawStar(img, 22, 21, 1, P.cream, vfx.alpha(P.gold, 200))
    vfx.commitFrame(spr, lyr, 3, img)
  end

  -- Frame 4: gotitas dispersandose y rocío celeste
  do
    local img = Image(spr.spec)
    for k = 0, 9 do
      local ang = k * (2 * math.pi / 10) + 0.1
      local r = (k % 2 == 0) and 13.2 or 11.0
      local px = cx + math.cos(ang) * r
      local py = cy + math.sin(ang) * r + 0.8
      vfx.disc(img, px, py, (k % 2 == 0) and 1.1 or 0.7,
        vfx.alpha((k % 3 == 0) and P.holy_sparkle or P.holy_cyan, 195))
    end
    drawStar(img, 16, 14, 1, vfx.alpha(P.cream, 185), vfx.alpha(P.holy_sparkle, 140))
    vfx.commitFrame(spr, lyr, 4, img)
  end

  -- Frame 5: bruma y chispitas de agua evaporandose
  do
    local img = Image(spr.spec)
    local drops = {
      {6, 10, P.holy_sparkle}, {25, 9, P.holy_cyan}, {26, 22, P.holy_sparkle},
      {7, 23, P.holy_cyan}, {15, 5, P.cream}, {16, 26, P.holy_cyan},
      {12, 16, P.holy_sparkle}, {20, 14, P.cream},
    }
    for _, d in ipairs(drops) do
      vfx.blendPx(img, d[1], d[2], vfx.alpha(d[3], 165))
    end
    vfx.commitFrame(spr, lyr, 5, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_agua_bendita.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 3. vfx_ritual_umbanda (48x48, 10 frames totales)
--   ritual_idle     (2f, 400ms): cabeza de cerdo + velas rojas apagadas
--   ritual_progress (4f, 180ms): velas parpadeando durante el ritual
--   ritual_complete (4f, 160ms, loop): velas encendidas + aura verde pulsante
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(48, 48, palettePath, {
    { name = "ritual_idle",     frames = 2, duration = 0.40 },
    { name = "ritual_progress", frames = 4, duration = 0.18 },
    { name = "ritual_complete", frames = 4, duration = 0.16 },
  })
  local cx, cy = 23.5, 24.5

  -- Coordenadas de las 5 velas rojas alrededor de la cabeza de cerdo
  local candles = {
    { x = 11, y = 13 },
    { x = 36, y = 13 },
    { x = 7,  y = 31 },
    { x = 40, y = 31 },
    { x = 23, y = 41 },
  }

  local pigCmap = {
    ['O'] = P.out_espresso,
    ['D'] = P.skin_shadow,
    ['T'] = P.terracotta,
    ['S'] = P.skin_tan,
    ['P'] = P.skin_base,
    ['H'] = P.skin_hi,
    ['C'] = P.cream,
    ['R'] = P.crimson_dark,
    ['r'] = P.crimson,
    ['E'] = P.out_plum,      -- ojos cerrados/oscuros
    ['G'] = P.aura_mint,     -- ojos verdes encendidos al completar
  }

  local function drawPigHead(img, glowingEyes)
    local cm = {}
    for k, v in pairs(pigCmap) do cm[k] = v end
    if glowingEyes then
      cm['E'] = P.aura_mint
    end
    -- Manto ritual rojo oscuro debajo de la cabeza
    vfx.disc(img, cx, cy + 1, 10.2, vfx.alpha(P.crimson_dark, 220))
    vfx.ring(img, cx, cy + 1, 8.8, 10.2, vfx.alpha(P.crimson, 200))

    -- Cabeza de cerdo detallada (18x16 centrada en x=15..32, y=15..30)
    vfx.blitAscii(img, 15, 15, {
      ".OO............OO.",
      "OTPO..OOOOOO..OPTO",
      "OTRPOOHHHPPPOOPRTO",
      ".OOTOHHPPPPPPOOTOO",
      "..OOPPHPPPPPPPOO..",
      "..OPPPPPPSSPPPSO..",
      "..OPPEPPPPPPEPSO..",
      "..OPPSOOOOOOSPSO..",
      "..ODSOHHPPPHOSDO..",
      "...OOHPEPPPEHOO...",
      "...ODOPPPPPPPDO...",
      "....OODSSSSDOO....",
      ".....OORRRROO.....",
      ".......OOOO.......",
    }, cm)
  end

  local function drawCandle(img, x, y, flameState, greenTint)
    -- Sombra base de vela
    vfx.disc(img, x + 0.5, y + 3.5, 2.8, vfx.alpha(P.shadow, 130))
    -- Cuerpo de vela roja con cera derretida
    vfx.blitAscii(img, x - 2, y - 2, {
      "..O..",
      ".OCO.",
      ".OrO.",
      ".ORr.",
      ".ORd.",
      ".Odd.",
      "..OO.",
    }, {
      ['O'] = P.out_plum,
      ['C'] = P.bone,
      ['r'] = P.scarlet,
      ['R'] = P.crimson,
      ['d'] = P.crimson_dark,
    })
    -- Mecha
    vfx.blendPx(img, x, y - 3, P.out_plum)

    if flameState == 0 then
      return
    end

    -- Halo de llama
    local haloCol = greenTint and P.aura_mint or P.amber
    vfx.disc(img, x, y - 5, (flameState == 2) and 3.8 or 2.8, vfx.alpha(haloCol, (flameState == 2) and 95 or 65))

    -- Llama parpadeante (altura 1 o 2)
    local sway = (flameState == 2) and 0 or 1
    if greenTint then
      vfx.blendPx(img, x, y - 4, P.mystic_green)
      vfx.blendPx(img, x + sway - 1, y - 5, P.aura_mint)
      vfx.blendPx(img, x, y - 5, P.cream)
      if flameState == 2 then
        vfx.blendPx(img, x, y - 6, P.aura_mint)
        vfx.blendPx(img, x, y - 7, vfx.alpha(P.mystic_green, 190))
      end
    else
      vfx.blendPx(img, x, y - 4, P.scarlet)
      vfx.blendPx(img, x + sway - 1, y - 5, P.amber)
      vfx.blendPx(img, x, y - 5, P.gold)
      if flameState == 2 then
        vfx.blendPx(img, x, y - 6, P.cream)
        vfx.blendPx(img, x, y - 7, vfx.alpha(P.amber, 190))
      end
    end
  end

  local function drawAltarBase(img, ringGlowAlpha, ringGlowCol)
    -- Circulo de piedra/tiza del altar
    vfx.disc(img, cx, cy, 19.5, vfx.alpha(P.shadow, 95))
    vfx.ring(img, cx, cy, 15.8, 18.8, vfx.alpha(P.stone_dark, 225))
    vfx.ring(img, cx, cy, 16.5, 17.8, vfx.alpha(P.sidewalk, 190))
    -- 8 marcas rituales de tiza en el aro
    for k = 0, 7 do
      local ang = k * (math.pi / 4)
      local rx = cx + math.cos(ang) * 17.2
      local ry = cy + math.sin(ang) * 17.2
      vfx.blendPx(img, rx, ry, vfx.alpha(P.bone, 210))
    end
    if ringGlowAlpha > 0 then
      vfx.ring(img, cx, cy, 14.5, 19.8, vfx.alpha(ringGlowCol, ringGlowAlpha))
    end
  end

  -- Frames 1-2: ritual_idle (velas apagadas)
  for f = 1, 2 do
    local img = Image(spr.spec)
    drawAltarBase(img, 0, P.mystic_green)
    drawPigHead(img, false)
    for _, c in ipairs(candles) do
      drawCandle(img, c.x, c.y, 0, false)
    end
    -- Leve bruma sutil en frame 2 para dar vida al idle
    if f == 2 then
      vfx.blendPx(img, 11, 9, vfx.alpha(P.sidewalk, 110))
      vfx.blendPx(img, 36, 9, vfx.alpha(P.sidewalk, 110))
    end
    vfx.commitFrame(spr, lyr, f, img)
  end

  -- Frames 3-6: ritual_progress (velas parpadeando + energia verde naciente)
  for i = 1, 4 do
    local f = 2 + i
    local img = Image(spr.spec)
    local progAlpha = 50 + i * 18
    drawAltarBase(img, progAlpha, P.mystic_green)
    drawPigHead(img, (i % 2 == 0))
    for ci, c in ipairs(candles) do
      -- Alternar encendido/parpadeo entre las 5 velas
      local lit = ((i + ci) % 2 == 0) and 2 or 1
      drawCandle(img, c.x, c.y, lit, false)
    end
    -- Chispas verdes subiendo desde el aro de tiza
    for k = 0, 2 do
      local ang = (i - 1) * 0.8 + k * (2 * math.pi / 3)
      local sx = cx + math.cos(ang) * 14.0
      local sy = cy + math.sin(ang) * 14.0 - (i % 2)
      vfx.blendPx(img, sx, sy, vfx.alpha(P.aura_mint, 210))
    end
    vfx.commitFrame(spr, lyr, f, img)
  end

  -- Frames 7-10: ritual_complete (velas rojas encendidas + AURA VERDE PULSANTE)
  for i = 1, 4 do
    local f = 6 + i
    local img = Image(spr.spec)
    local pulse = (i == 1 or i == 3) and 0.0 or 1.4
    local auraAlpha = (i == 2 or i == 4) and 135 or 95

    -- Gran aura verde pulsante cubriendo todo el altar
    vfx.disc(img, cx, cy, 21.5 + pulse * 0.6, vfx.alpha(P.mystic_green, auraAlpha - 35))
    vfx.ring(img, cx, cy, 17.5 + pulse, 22.0 + pulse, vfx.alpha(P.aura_mint, auraAlpha + 45))
    drawAltarBase(img, auraAlpha + 30, P.aura_mint)
    -- Aro interno pulsante rodeando la cabeza de cerdo
    vfx.ring(img, cx, cy, 10.5 + pulse * 0.6, 12.8 + pulse * 0.6, vfx.alpha(P.aura_mint, 200))

    drawPigHead(img, true)

    -- Las 5 velas encendidas con llamas vivas y resplandor
    for ci, c in ipairs(candles) do
      local st = ((i + ci) % 2 == 0) and 2 or 1
      drawCandle(img, c.x, c.y, st, false)
      -- Aureola verde mística extra en la base de cada vela
      vfx.ring(img, c.x, c.y + 1, 2.2, 3.6, vfx.alpha(P.aura_mint, 110))
    end

    -- 4 orbes/particulas espirituales verdes orbitando en loop perfecto
    for k = 0, 3 do
      local ang = (i - 1) * (math.pi / 4) + k * (math.pi / 2)
      local ox = cx + math.cos(ang) * 15.5
      local oy = cy + math.sin(ang) * 15.0
      drawStar(img, ox, oy, 1, P.cream, vfx.alpha(P.aura_mint, 225))
    end

    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_ritual_umbanda.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 4. vfx_punalada_primo (32x32, stab 4f @ 70ms, sin loop)
-- Arco metalico rapido del facon de Primo Juan
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "stab", frames = 4, duration = 0.07 },
  })

  -- Frame 1: destello inicial de la hoja entrando desde abajo-izquierda
  do
    local img = Image(spr.spec)
    vfx.strokeQuadBezier(img, 4, 24, 9, 18, 16, 12, 0.5, 1.5, 0.8, vfx.alpha(P.violet_mid, 210))
    vfx.strokeQuadBezier(img, 5, 23, 10, 17, 17, 11, 0.4, 1.0, 0.5, vfx.alpha(P.cream, 255))
    drawStar(img, 17, 11, 2, P.cream, vfx.alpha(P.holy_sparkle, 220))
    vfx.commitFrame(spr, lyr, 1, img)
  end

  -- Frame 2: tajo metalico completo en media luna brillante (acero + filo blanco + halo violeta)
  do
    local img = Image(spr.spec)
    vfx.strokeQuadBezier(img, 3, 25, 12, 7, 28, 7, 0.8, 3.2, 0.7, vfx.alpha(P.violet_dark, 195))
    vfx.strokeQuadBezier(img, 4, 24, 13, 8, 28, 7, 0.6, 2.3, 0.6, vfx.alpha(P.police_mid, 230))
    vfx.strokeQuadBezier(img, 5, 22, 14, 9, 28, 7, 0.4, 1.5, 0.5, vfx.alpha(P.holy_sparkle, 250))
    vfx.strokeQuadBezier(img, 7, 20, 15, 9, 27, 7, 0.3, 0.8, 0.3, vfx.alpha(P.cream, 255))
    drawStar(img, 27, 7, 3, P.cream, vfx.alpha(P.holy_sparkle, 230))
    -- Chispa sangrienta sutil en el borde del tajo
    vfx.blendPx(img, 22, 12, P.scarlet)
    vfx.blendPx(img, 16, 15, P.violet_mid)
    vfx.commitFrame(spr, lyr, 2, img)
  end

  -- Frame 3: estela de acero disipandose hacia la punta derecha + chispas metalicas
  do
    local img = Image(spr.spec)
    vfx.strokeQuadBezier(img, 10, 16, 18, 8, 29, 8, 0.5, 1.8, 0.4, vfx.alpha(P.violet_mid, 185))
    vfx.strokeQuadBezier(img, 12, 14, 19, 9, 28, 8, 0.3, 1.0, 0.3, vfx.alpha(P.holy_sparkle, 220))
    drawStar(img, 26, 9, 2, P.cream, vfx.alpha(P.gold, 190))
    vfx.blendPx(img, 8, 22, vfx.alpha(P.sidewalk, 180))
    vfx.blendPx(img, 14, 17, vfx.alpha(P.violet_mid, 190))
    vfx.blendPx(img, 23, 14, vfx.alpha(P.scarlet, 200))
    vfx.commitFrame(spr, lyr, 3, img)
  end

  -- Frame 4: brillo final desvaneciendose
  do
    local img = Image(spr.spec)
    vfx.strokeLine(img, 18, 10, 27, 8, 0.5, vfx.alpha(P.sidewalk, 145))
    vfx.blendPx(img, 27, 8, vfx.alpha(P.cream, 185))
    vfx.blendPx(img, 23, 13, vfx.alpha(P.violet_mid, 150))
    vfx.blendPx(img, 15, 14, vfx.alpha(P.holy_sparkle, 140))
    vfx.commitFrame(spr, lyr, 4, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_punalada_primo.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 5. vfx_rezo_cura (32x32, pray 4f @ 150ms, sin loop)
-- Destello dorado/celeste de plegaria al desconvertir a un jugador
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "pray", frames = 4, duration = 0.15 },
  })
  local cx, cy = 15.5, 15.5

  -- Frame 1: columna suave de luz dorada + chispa sagrada emergiendo
  do
    local img = Image(spr.spec)
    vfx.strokeLine(img, cx, 7, cx, 25, 2.2, vfx.alpha(P.gold, 110))
    vfx.strokeLine(img, cx, 9, cx, 23, 1.0, vfx.alpha(P.cream, 220))
    vfx.disc(img, cx, cy, 3.8, vfx.alpha(P.holy_cyan, 175))
    drawStar(img, cx, cy - 1, 3, P.cream, P.gold)
    vfx.commitFrame(spr, lyr, 1, img)
  end

  -- Frame 2: cruz luminosa dorada/blanca + aureola celeste radiante
  do
    local img = Image(spr.spec)
    vfx.ring(img, cx, cy, 7.5, 10.5, vfx.alpha(P.holy_cyan, 195))
    vfx.ring(img, cx, cy, 8.4, 9.6, vfx.alpha(P.holy_sparkle, 235))
    -- Cruz luminosa central
    vfx.strokeLine(img, cx, 5, cx, 25, 1.6, vfx.alpha(P.gold, 220))
    vfx.strokeLine(img, 8, 12, 23, 12, 1.5, vfx.alpha(P.gold, 220))
    vfx.strokeLine(img, cx, 6, cx, 24, 0.7, P.cream)
    vfx.strokeLine(img, 9, 12, 22, 12, 0.7, P.cream)
    vfx.commitFrame(spr, lyr, 2, img)
  end

  -- Frame 3: anillo bendito expandiendose con particulas ascendentes
  do
    local img = Image(spr.spec)
    vfx.ring(img, cx, cy, 10.5, 13.4, vfx.alpha(P.gold, 185))
    vfx.ring(img, cx, cy, 11.4, 12.6, vfx.alpha(P.holy_sparkle, 210))
    -- Cruz sutil elevandose
    vfx.strokeLine(img, cx, 6, cx, 20, 0.8, vfx.alpha(P.cream, 180))
    vfx.strokeLine(img, 11, 11, 20, 11, 0.8, vfx.alpha(P.cream, 180))
    drawStar(img, 8, 9, 1, P.cream, P.gold)
    drawStar(img, 23, 8, 1, P.cream, P.holy_cyan)
    drawStar(img, 10, 22, 1, P.holy_sparkle, P.holy_cyan)
    drawStar(img, 22, 21, 1, P.gold, P.amber)
    vfx.commitFrame(spr, lyr, 3, img)
  end

  -- Frame 4: destellos celestes y dorados ascendiendo y disipandose
  do
    local img = Image(spr.spec)
    local motes = {
      {15, 4, P.cream}, {11, 7, P.gold}, {20, 6, P.holy_sparkle},
      {7, 13, P.holy_cyan}, {24, 12, P.gold}, {13, 16, P.cream},
      {19, 18, P.holy_sparkle}, {9, 21, P.gold},
    }
    for _, m in ipairs(motes) do
      vfx.disc(img, m[1], m[2], 0.8, vfx.alpha(m[3], 175))
    end
    vfx.commitFrame(spr, lyr, 4, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_rezo_cura.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 6. vfx_cadena_umbanda (32x32, break 5f @ 100ms, sin loop)
-- Humo verde/carmesi y eslabones rotos al morir convertidos en cadena
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "break", frames = 5, duration = 0.10 },
  })
  local cx, cy = 15.5, 15.5

  local linkC = {
    ['O'] = P.out_pine,
    ['G'] = P.mystic_green,
    ['M'] = P.aura_mint,
    ['R'] = P.scarlet,
  }

  -- Frame 1: cadena espectral verde tensa con grieta carmesi al centro
  do
    local img = Image(spr.spec)
    vfx.disc(img, cx, cy, 7.5, vfx.alpha(P.out_plum, 135))
    -- 3 eslabones en diagonal
    vfx.blitAscii(img, 5, 12, {
      ".OOOO...OOOO...OOOO.",
      "OGMMGO.OGMMGO.OGMMGO",
      "OG..GO.OG..GO.OG..GO",
      "OGMMGO.OGMMGO.OGMMGO",
      ".OOOO...OOOO...OOOO.",
    }, linkC)
    drawStar(img, cx, cy, 3, P.cream, P.scarlet)
    vfx.commitFrame(spr, lyr, 1, img)
  end

  -- Frame 2: ruptura explosiva — eslabones partidos + humo verde y carmesi
  do
    local img = Image(spr.spec)
    local puffs = {
      {12, 13, 5.2, P.mystic_green}, {19, 18, 5.2, P.crimson_dark},
      {18, 12, 4.5, P.crimson},      {12, 19, 4.5, P.out_pine},
    }
    for _, pf in ipairs(puffs) do
      vfx.disc(img, pf[1], pf[2], pf[3], vfx.alpha(pf[4], 205))
    end
    -- Eslabones laterales saltando
    vfx.blitAscii(img, 3, 11, {
      ".OOOO.",
      "OGMMGO",
      "OG..GO",
      ".OOOO.",
    }, linkC)
    vfx.blitAscii(img, 23, 14, {
      ".OOOO.",
      "OGMMGO",
      "OG..GO",
      ".OOOO.",
    }, linkC)
    -- Grieta carmesi central
    vfx.strokeLine(img, 12, 9, 19, 22, 1.1, vfx.alpha(P.scarlet, 245))
    vfx.strokeLine(img, 19, 10, 12, 21, 0.9, vfx.alpha(P.aura_mint, 245))
    vfx.commitFrame(spr, lyr, 2, img)
  end

  -- Frame 3: humo verde/carmesi expandiendose + fragmentos
  do
    local img = Image(spr.spec)
    local puffs = {
      {8,  9,  4.8, P.mystic_green}, {23, 10, 4.6, P.crimson},
      {7,  21, 4.5, P.crimson_dark}, {23, 22, 4.8, P.mystic_green},
      {15, 7,  4.2, P.out_pine},     {16, 24, 4.2, P.crimson_dark},
    }
    for _, pf in ipairs(puffs) do
      vfx.disc(img, pf[1], pf[2], pf[3], vfx.alpha(pf[4], 185))
    end
    -- Fragmentos verdes y rojos volando
    local frags = {
      {4, 14, P.aura_mint}, {27, 15, P.aura_mint}, {11, 5, P.scarlet},
      {21, 26, P.scarlet}, {15, 15, P.aura_mint}, {17, 13, P.scarlet},
    }
    for _, fr in ipairs(frags) do
      vfx.disc(img, fr[1], fr[2], 1.1, vfx.alpha(fr[3], 225))
    end
    vfx.commitFrame(spr, lyr, 3, img)
  end

  -- Frame 4: volutas de humo verde y rojo disipandose
  do
    local img = Image(spr.spec)
    local puffs = {
      {6,  7,  3.4, P.mystic_green}, {25, 8,  3.2, P.crimson},
      {6,  23, 3.0, P.crimson_dark}, {25, 24, 3.4, P.mystic_green},
      {15, 5,  2.8, P.out_pine},     {16, 26, 2.8, P.crimson_dark},
    }
    for _, pf in ipairs(puffs) do
      vfx.disc(img, pf[1], pf[2], pf[3], vfx.alpha(pf[4], 135))
    end
    vfx.blendPx(img, 9, 12, vfx.alpha(P.aura_mint, 190))
    vfx.blendPx(img, 22, 19, vfx.alpha(P.scarlet, 190))
    vfx.commitFrame(spr, lyr, 4, img)
  end

  -- Frame 5: ultimas cenizas rojas y chispas verdes
  do
    local img = Image(spr.spec)
    local motes = {
      {5, 6, P.aura_mint}, {26, 7, P.scarlet}, {26, 25, P.aura_mint},
      {6, 25, P.crimson}, {16, 4, P.mystic_green}, {15, 27, P.scarlet},
    }
    for _, m in ipairs(motes) do
      vfx.blendPx(img, m[1], m[2], vfx.alpha(m[3], 165))
    end
    vfx.commitFrame(spr, lyr, 5, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_cadena_umbanda.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 7. vfx_sello_intendente (32x32, reveal 4f @ 120ms, sin loop)
-- Destello/emblema dorado municipal con cintas celestes al revelar voto x2
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "reveal", frames = 4, duration = 0.12 },
  })
  local cx, cy = 15.5, 14.5

  local sealC = {
    ['O'] = P.out_espresso,
    ['A'] = P.amber,
    ['G'] = P.gold,
    ['C'] = P.cream,
    ['B'] = P.holy_cyan,
    ['D'] = P.police_mid,
  }

  local sealArt = {
    "....OOOO....",
    "..OOGGGGOO..",
    ".OGGCCCCGGO.",
    "OGGCAACAGGO.",
    "OGCAGCCGACGO",
    "OGCAGCCGACGO",
    "OGGCAACAGGO.",
    ".OGGCCCCGGO.",
    "..OOGGGGOO..",
    "..OBB..BBO..",
    "..OBD..DBO..",
    ".OBB....BBO.",
    "..OO....OO..",
  }

  -- Frame 1: condensacion dorada + destello
  do
    local img = Image(spr.spec)
    vfx.disc(img, cx, cy, 7.5, vfx.alpha(P.amber, 165))
    vfx.disc(img, cx, cy, 5.0, vfx.alpha(P.gold, 235))
    drawStar(img, cx, cy, 5, P.cream, P.gold)
    vfx.commitFrame(spr, lyr, 1, img)
  end

  -- Frame 2: medalla/emblema dorado nitido con cintas celestes y rayos
  do
    local img = Image(spr.spec)
    vfx.ring(img, cx, cy, 8.5, 11.5, vfx.alpha(P.gold, 165))
    for k = 0, 7 do
      local ang = k * (math.pi / 4)
      vfx.strokeLine(img, cx + math.cos(ang) * 8, cy + math.sin(ang) * 8,
        cx + math.cos(ang) * 13.5, cy + math.sin(ang) * 13.5, 0.7, vfx.alpha(P.gold, 210))
    end
    vfx.blitAscii(img, 10, 9, sealArt, sealC)
    vfx.commitFrame(spr, lyr, 2, img)
  end

  -- Frame 3: emblema brillando al maximo + onda dorada expansiva + chispas
  do
    local img = Image(spr.spec)
    vfx.ring(img, cx, cy, 11.5, 14.2, vfx.alpha(P.gold, 155))
    vfx.ring(img, cx, cy, 12.2, 13.3, vfx.alpha(P.cream, 195))
    vfx.blitAscii(img, 10, 8, sealArt, sealC)
    drawStar(img, 7, 8, 2, P.cream, P.gold)
    drawStar(img, 24, 9, 2, P.cream, P.holy_cyan)
    drawStar(img, 23, 23, 1, P.gold, P.amber)
    vfx.commitFrame(spr, lyr, 3, img)
  end

  -- Frame 4: brillo dorado residual elevandose
  do
    local img = Image(spr.spec)
    vfx.ring(img, cx, cy, 12.5, 14.5, vfx.alpha(P.amber, 105))
    drawStar(img, 15, 7, 2, vfx.alpha(P.cream, 200), vfx.alpha(P.gold, 160))
    drawStar(img, 8, 12, 1, vfx.alpha(P.gold, 190), vfx.alpha(P.amber, 140))
    drawStar(img, 23, 14, 1, vfx.alpha(P.holy_sparkle, 190), vfx.alpha(P.holy_cyan, 140))
    vfx.blendPx(img, 12, 23, vfx.alpha(P.gold, 160))
    vfx.blendPx(img, 19, 22, vfx.alpha(P.gold, 160))
    vfx.commitFrame(spr, lyr, 4, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_sello_intendente.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 8. vfx_recado_punto (32x32, beacon 4f @ 220ms, loop)
-- Marcador calido/dorado pulsante sobre cada task_point activo del Pueblo
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "beacon", frames = 4, duration = 0.22 },
  })
  local cx, cy = 15.5, 18.0

  local diamondC = {
    ['O'] = P.out_espresso,
    ['A'] = P.amber,
    ['G'] = P.gold,
    ['C'] = P.cream,
  }

  local diamond = {
    "...O...",
    "..OGO..",
    ".OGCGO.",
    "OGCCCGO",
    ".OGAGO.",
    "..OAO..",
    "...O...",
  }

  local bobOffsets = { 0, -1, -2, -1 }
  local ringRadii  = { 8.5, 10.0, 11.2, 9.5 }
  local ringAlphas = { 175, 150, 115, 155 }

  for f = 1, 4 do
    local img = Image(spr.spec)
    local r = ringRadii[f]
    local a = ringAlphas[f]
    local bob = bobOffsets[f]

    -- Aro eliptico calido en el suelo
    vfx.disc(img, cx, cy + 2, 7.2, vfx.alpha(P.amber, 55))
    vfx.ring(img, cx, cy + 1, r - 1.5, r, vfx.alpha(P.amber, a))
    vfx.ring(img, cx, cy + 1, r - 1.0, r - 0.2, vfx.alpha(P.gold, math.min(255, a + 45)))

    -- Rombo/estrella guia flotando suavemente
    vfx.disc(img, cx, 13 + bob, 4.5, vfx.alpha(P.gold, 85))
    vfx.blitAscii(img, 12, 10 + bob, diamond, diamondC)

    -- 2 chispitas doradas ascendiendo en ciclo continuo
    local s1y = 20 - ((f - 1) * 3)
    local s2y = 20 - (((f + 1) % 4) * 3)
    vfx.blendPx(img, 9,  s1y, vfx.alpha(P.gold, 215))
    vfx.blendPx(img, 22, s2y, vfx.alpha(P.cream, 225))
    if f == 2 or f == 4 then
      drawStar(img, 15, 6 + bob, 1, P.cream, vfx.alpha(P.gold, 175))
    end

    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_recado_punto.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end
