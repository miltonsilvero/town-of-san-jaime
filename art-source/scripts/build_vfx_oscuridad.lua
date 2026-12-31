-- build_vfx_oscuridad.lua
-- Genera los 4 VFX activos de la faccion Oscuridad (Lobizones):
--   1) vfx_huellas.aseprite              (32x32, tag 'step' 1f @ 1000ms)
--   2) vfx_zarpazo.aseprite              (32x32, tag 'slash' 4f @ 70ms)
--   3) vfx_furia_luna_llena.aseprite     (48x48, tag 'burst' 5f @ 90ms)
--   4) vfx_transformacion_lobizon.aseprite (32x32, tag 'morph' 4f @ 80ms)

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local vfx = require("lib_vfx")
local P = vfx.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local vfxDir = app.fs.joinPath(rootDir, "art-source", "vfx")

-- ============================================================================
-- 1. vfx_huellas (32x32, step 1f @ 1000ms)
-- Par de huellas de garra de lobizon con contraste sutil para verse de noche
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "step", frames = 1, duration = 1.00 },
  })
  local img = Image(spr.spec)

  local C = {
    ['O'] = vfx.alpha(P.out_plum, 225),
    ['D'] = vfx.alpha(P.crimson_dark, 235),
    ['R'] = vfx.alpha(P.crimson, 215),
    ['H'] = vfx.alpha(P.plaza, 145),     -- borde calido sutil para contraste nocturno
    ['C'] = vfx.alpha(P.bone, 190),      -- punta de garra clavada en la tierra
  }

  local paw = {
    "..C..C..C..",
    "..O..O..O..",
    ".ODOODOODO.",
    ".OHROHROHRO",
    "..OO.OO.OO.",
    "..OODDDDOO.",
    ".OODDRRRDO.",
    ".OODRRRRDH.",
    "..OODDDDH..",
    "...OOOOO...",
  }

  -- Huella izquierda arriba + huella derecha abajo (paso escalonado)
  vfx.blitAscii(img, 3, 5, paw, C)
  vfx.blitAscii(img, 17, 15, paw, C)

  vfx.commitFrame(spr, lyr, 1, img)
  local out = app.fs.joinPath(vfxDir, "vfx_huellas.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 2. vfx_zarpazo (32x32, slash 4f @ 70ms)
-- Corte dinamico de 3 garras rojo/blanco al golpear un Lobizon
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "slash", frames = 4, duration = 0.07 },
  })

  -- Helper para dibujar 3 arcos paralelos de garras (de arriba-der a abajo-izq)
  local function drawClawArcs(img, progress, coreAlpha, redAlpha, outerAlpha, thickness)
    local offsets = {
      { dx = -5, dy = -4, scale = 0.88 },
      { dx =  0, dy =  0, scale = 1.00 },
      { dx =  5, dy =  4, scale = 0.90 },
    }
    for _, o in ipairs(offsets) do
      local x0 = 26 + o.dx
      local y0 = 4 + o.dy
      local cx = 14 + o.dx * 0.7
      local cy = 12 + o.dy * 0.7
      local x1 = 4 + o.dx
      local y1 = 26 + o.dy

      -- Recorte parcial segun progreso de la animacion
      local px1 = x0 + (x1 - x0) * progress
      local py1 = y0 + (y1 - y0) * progress
      local pcx = x0 + (cx - x0) * progress
      local pcy = y0 + (cy - y0) * progress

      if outerAlpha > 0 then
        vfx.strokeQuadBezier(img, x0, y0, pcx, pcy, px1, py1,
          0.6, thickness + 1.4, 0.5, vfx.alpha(P.crimson_dark, outerAlpha))
      end
      if redAlpha > 0 then
        vfx.strokeQuadBezier(img, x0, y0, pcx, pcy, px1, py1,
          0.5, thickness + 0.6, 0.4, vfx.alpha(P.scarlet, redAlpha))
      end
      if coreAlpha > 0 then
        vfx.strokeQuadBezier(img, x0, y0, pcx, pcy, px1, py1,
          0.3, thickness * 0.55, 0.3, vfx.alpha(P.cream, coreAlpha))
      end
    end
  end

  -- Frame 1: irrupcion veloz de las 3 puntas desde arriba-derecha
  do
    local img = Image(spr.spec)
    drawClawArcs(img, 0.45, 255, 230, 170, 1.3)
    vfx.disc(img, 24, 6, 2.0, vfx.alpha(P.cream, 220))
    vfx.commitFrame(spr, lyr, 1, img)
  end

  -- Frame 2: impacto maximo — corte completo de 3 garras rojo/blanco brillante
  do
    local img = Image(spr.spec)
    drawClawArcs(img, 1.00, 255, 255, 210, 1.6)
    -- Destellos de impacto en el centro del corte
    vfx.blendPx(img, 16, 15, P.gold)
    vfx.blendPx(img, 10, 12, P.cream)
    vfx.blendPx(img, 22, 19, P.cream)
    vfx.blendPx(img, 8, 22, P.scarlet)
    vfx.commitFrame(spr, lyr, 2, img)
  end

  -- Frame 3: estela roja viva + chispas saliendo de los 3 cortes
  do
    local img = Image(spr.spec)
    drawClawArcs(img, 1.00, 160, 235, 190, 1.1)
    -- Salpicaduras/chispas
    local sparks = {
      {6, 26, P.scarlet}, {4, 24, P.crimson}, {12, 27, P.gold},
      {25, 12, P.scarlet}, {7, 17, P.cream}, {19, 25, P.crimson},
      {27, 8, P.gold}, {14, 7, P.scarlet},
    }
    for _, sp in ipairs(sparks) do
      vfx.blendPx(img, sp[1], sp[2], vfx.alpha(sp[3], 220))
    end
    vfx.commitFrame(spr, lyr, 3, img)
  end

  -- Frame 4: disipacion en trazos carmesi finos y brasitas
  do
    local img = Image(spr.spec)
    local wisps = {
      {21, 5, 15, 10}, {24, 9, 17, 15}, {14, 17, 7, 24},
      {19, 20, 11, 27}, {10, 13, 5, 19},
    }
    for _, w in ipairs(wisps) do
      vfx.strokeLine(img, w[1], w[2], w[3], w[4], 0.5, vfx.alpha(P.crimson, 145))
    end
    vfx.blendPx(img, 6, 26, vfx.alpha(P.scarlet, 170))
    vfx.blendPx(img, 12, 27, vfx.alpha(P.crimson_dark, 160))
    vfx.blendPx(img, 24, 8, vfx.alpha(P.scarlet, 150))
    vfx.commitFrame(spr, lyr, 4, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_zarpazo.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 3. vfx_furia_luna_llena (48x48, burst 5f @ 90ms)
-- Estallido plateado/carmesi para el golpe mortal de Luna Llena del Lobizon Alfa
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(48, 48, palettePath, {
    { name = "burst", frames = 5, duration = 0.09 },
  })
  local cx, cy = 23.5, 23.5

  -- Frame 1: condensacion lunar plateada + anillo carmesi tenso
  do
    local img = Image(spr.spec)
    vfx.disc(img, cx, cy, 10, vfx.alpha(P.crimson_dark, 140))
    vfx.ring(img, cx, cy, 7.5, 10.5, vfx.alpha(P.scarlet, 220))
    vfx.disc(img, cx, cy, 6.5, vfx.alpha(P.holy_cyan, 210))
    vfx.disc(img, cx, cy, 4.0, vfx.alpha(P.cream, 255))
    -- 4 rayos iniciales
    vfx.strokeLine(img, cx - 13, cy, cx + 13, cy, 0.7, vfx.alpha(P.holy_sparkle, 220))
    vfx.strokeLine(img, cx, cy - 13, cx, cy + 13, 0.7, vfx.alpha(P.holy_sparkle, 220))
    vfx.commitFrame(spr, lyr, 1, img)
  end

  -- Frame 2: estallido plateado + enorme corte en X de garras carmesi
  do
    local img = Image(spr.spec)
    vfx.ring(img, cx, cy, 11, 17, vfx.alpha(P.crimson_dark, 185))
    vfx.ring(img, cx, cy, 12.5, 16, vfx.alpha(P.scarlet, 240))
    vfx.ring(img, cx, cy, 13.5, 15.2, vfx.alpha(P.holy_sparkle, 245))
    vfx.disc(img, cx, cy, 9.5, vfx.alpha(P.holy_cyan, 165))
    vfx.disc(img, cx, cy, 5.5, vfx.alpha(P.cream, 250))

    -- Corte cruzado mortal (3 garras diagonal 1 + diagonal 2)
    for _, off in ipairs({ -5, 0, 5 }) do
      vfx.strokeLine(img, 8 + off, 8 - off * 0.5, 39 + off * 0.5, 39 - off, 1.4, vfx.alpha(P.scarlet, 235))
      vfx.strokeLine(img, 8 + off, 8 - off * 0.5, 39 + off * 0.5, 39 - off, 0.6, vfx.alpha(P.cream, 255))
    end
    vfx.strokeLine(img, 39, 9, 9, 39, 1.6, vfx.alpha(P.crimson, 225))
    vfx.strokeLine(img, 39, 9, 9, 39, 0.7, vfx.alpha(P.holy_sparkle, 255))
    vfx.commitFrame(spr, lyr, 2, img)
  end

  -- Frame 3: onda expansiva organica plateada-carmesi con picos irregulares y arcos de garra
  do
    local img = Image(spr.spec)
    vfx.ring(img, cx, cy, 15.5, 21.5, vfx.alpha(P.crimson_dark, 175))
    vfx.ring(img, cx, cy, 17.0, 20.6, vfx.alpha(P.scarlet, 230))
    vfx.ring(img, cx, cy, 18.2, 19.8, vfx.alpha(P.holy_sparkle, 235))
    -- Arco lunar plateado superior-izquierdo (asimetrico, no mira telescopica)
    vfx.strokeQuadBezier(img, 8, 22, 10, 8, 26, 7, 0.8, 2.2, 0.7, vfx.alpha(P.holy_cyan, 215))
    vfx.strokeQuadBezier(img, 9, 21, 11, 9, 25, 8, 0.5, 1.2, 0.4, vfx.alpha(P.cream, 245))
    -- Arco carmesi inferior-derecho
    vfx.strokeQuadBezier(img, 40, 26, 38, 39, 22, 40, 0.8, 2.2, 0.7, vfx.alpha(P.scarlet, 225))
    -- Cortes diagonales feroces desvaneciendose
    vfx.strokeQuadBezier(img, 9, 10, 22, 20, 38, 37, 0.6, 1.6, 0.5, vfx.alpha(P.scarlet, 215))
    vfx.strokeQuadBezier(img, 38, 11, 25, 22, 10, 38, 0.5, 1.3, 0.5, vfx.alpha(P.cream, 225))
    -- Picos radiales irregulares (angulos organicos)
    local spikes = { 0.35, 1.15, 2.05, 2.85, 3.65, 4.45, 5.25, 5.95 }
    for idx, ang in ipairs(spikes) do
      local r0 = 15.0
      local r1 = (idx % 2 == 0) and 23.0 or 21.5
      local col = (idx % 2 == 0) and P.holy_sparkle or P.scarlet
      vfx.strokeLine(img, cx + math.cos(ang) * r0, cy + math.sin(ang) * r0,
        cx + math.cos(ang) * r1, cy + math.sin(ang) * r1, 0.9, vfx.alpha(col, 225))
    end
    vfx.commitFrame(spr, lyr, 3, img)
  end

  -- Frame 4: fragmentacion en esquirlas plateadas y lunas crecientes rojas
  do
    local img = Image(spr.spec)
    for k = 0, 11 do
      local ang = k * (math.pi / 6) + 0.15
      local r = (k % 2 == 0) and 20.5 or 17.0
      local px = cx + math.cos(ang) * r
      local py = cy + math.sin(ang) * r
      local col = (k % 3 == 0) and P.holy_sparkle or ((k % 3 == 1) and P.scarlet or P.holy_cyan)
      vfx.disc(img, px, py, (k % 2 == 0) and 1.6 or 1.1, vfx.alpha(col, 210))
    end
    vfx.ring(img, cx, cy, 18.5, 20.5, vfx.alpha(P.crimson, 110))
    vfx.commitFrame(spr, lyr, 4, img)
  end

  -- Frame 5: polvo lunar brillante y ultimas chispas carmesi
  do
    local img = Image(spr.spec)
    local motes = {
      {10, 8, P.holy_sparkle}, {37, 9, P.scarlet}, {41, 24, P.holy_cyan},
      {36, 39, P.holy_sparkle}, {12, 38, P.scarlet}, {6, 23, P.holy_cyan},
      {24, 5, P.cream}, {23, 42, P.crimson}, {17, 15, P.holy_sparkle},
      {31, 31, P.crimson}, {30, 16, P.scarlet}, {15, 30, P.holy_cyan},
    }
    for _, m in ipairs(motes) do
      vfx.disc(img, m[1], m[2], 0.9, vfx.alpha(m[3], 175))
    end
    vfx.commitFrame(spr, lyr, 5, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_furia_luna_llena.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 4. vfx_transformacion_lobizon (32x32, morph 4f @ 80ms)
-- Nube de sombra y destello rojizo al transformarse 8 segundos
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "morph", frames = 4, duration = 0.08 },
  })
  local cx, cy = 15.5, 16.5

  -- Frame 1: remolino oscuro que converge + nucleo rojo-dorado brillante
  do
    local img = Image(spr.spec)
    vfx.disc(img, cx, cy, 8.5, vfx.alpha(P.out_plum, 200))
    vfx.disc(img, cx - 4, cy - 3, 4.5, vfx.alpha(P.fur_dark, 210))
    vfx.disc(img, cx + 4, cy + 3, 4.5, vfx.alpha(P.fur_dark, 210))
    vfx.ring(img, cx, cy, 4.5, 6.8, vfx.alpha(P.crimson, 230))
    vfx.disc(img, cx, cy, 3.8, vfx.alpha(P.scarlet, 245))
    vfx.disc(img, cx, cy, 1.8, vfx.alpha(P.gold, 255))
    vfx.commitFrame(spr, lyr, 1, img)
  end

  -- Frame 2: explosion de nube de sombra + destellos rojizos radiales
  do
    local img = Image(spr.spec)
    local puffs = {
      {cx - 7, cy - 5, 5.2, P.out_plum}, {cx + 7, cy - 5, 5.2, P.out_plum},
      {cx - 8, cy + 4, 5.0, P.fur_dark}, {cx + 8, cy + 4, 5.0, P.fur_dark},
      {cx,     cy - 8, 4.8, P.fur_mid},  {cx,     cy + 7, 4.8, P.fur_dark},
    }
    for _, pf in ipairs(puffs) do
      vfx.disc(img, pf[1], pf[2], pf[3], vfx.alpha(pf[4], 215))
    end
    vfx.ring(img, cx, cy, 6.5, 9.5, vfx.alpha(P.scarlet, 235))
    vfx.ring(img, cx, cy, 7.5, 8.8, vfx.alpha(P.gold, 220))
    -- 4 destellos diagonales
    vfx.strokeLine(img, 5, 6, 11, 12, 0.8, vfx.alpha(P.scarlet, 240))
    vfx.strokeLine(img, 26, 6, 20, 12, 0.8, vfx.alpha(P.scarlet, 240))
    vfx.strokeLine(img, 5, 27, 11, 21, 0.8, vfx.alpha(P.crimson, 230))
    vfx.strokeLine(img, 26, 27, 20, 21, 0.8, vfx.alpha(P.crimson, 230))
    vfx.commitFrame(spr, lyr, 2, img)
  end

  -- Frame 3: nube de humo organica abriendose desde el centro (revela al Lobizon)
  do
    local img = Image(spr.spec)
    local puffs = {
      {cx - 8, cy - 6, 4.8, P.out_plum}, {cx - 5, cy - 9, 3.4, P.fur_dark},
      {cx + 7, cy - 7, 4.5, P.fur_dark}, {cx + 10, cy - 2, 3.8, P.out_plum},
      {cx - 10, cy + 2, 4.6, P.fur_dark}, {cx - 7, cy + 7, 4.0, P.fur_mid},
      {cx + 8, cy + 6, 4.6, P.out_plum}, {cx + 3, cy + 9, 3.5, P.fur_mid},
      {cx + 1, cy - 10, 3.8, P.fur_mid},
    }
    for _, pf in ipairs(puffs) do
      vfx.disc(img, pf[1], pf[2], pf[3], vfx.alpha(pf[4], 195))
    end
    -- Chispas y volutas rojas irregulares en el borde
    local sparks = {
      {6, 7, P.scarlet}, {25, 6, P.amber}, {27, 15, P.scarlet}, {24, 25, P.crimson},
      {9, 26, P.scarlet}, {4, 17, P.crimson}, {16, 4, P.gold},
    }
    for _, sp in ipairs(sparks) do
      vfx.disc(img, sp[1], sp[2], 1.1, vfx.alpha(sp[3], 225))
    end
    vfx.commitFrame(spr, lyr, 3, img)
  end

  -- Frame 4: volutas asimetricas disipandose + brasas rojas finas
  do
    local img = Image(spr.spec)
    local wisps = {
      {6, 6, 3.0, P.fur_dark}, {9, 4, 2.0, P.fur_mid},
      {25, 7, 2.8, P.out_plum}, {27, 18, 2.6, P.fur_dark},
      {5, 20, 2.8, P.out_plum}, {11, 27, 2.4, P.fur_mid},
      {22, 26, 2.6, P.fur_dark},
    }
    for _, w in ipairs(wisps) do
      vfx.disc(img, w[1], w[2], w[3], vfx.alpha(w[4], 135))
    end
    vfx.blendPx(img, 7, 10, vfx.alpha(P.scarlet, 195))
    vfx.blendPx(img, 25, 11, vfx.alpha(P.scarlet, 195))
    vfx.blendPx(img, 8, 24, vfx.alpha(P.crimson, 175))
    vfx.blendPx(img, 23, 23, vfx.alpha(P.amber, 185))
    vfx.commitFrame(spr, lyr, 4, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_transformacion_lobizon.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end
