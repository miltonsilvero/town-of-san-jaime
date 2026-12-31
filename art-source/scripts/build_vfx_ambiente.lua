-- build_vfx_ambiente.lua
-- Genera todos los assets de Prioridad 2.2 (SPEC_ARTE_PC2.md):
--   Animados (.aseprite -> .png + .json):
--     1) vfx_luz_farol.aseprite         (64x64, glow 3f @ 220ms, loop)
--     2) vfx_bichos_luz.aseprite        (32x32, swarm 4f @ 160ms, loop)
--     3) vfx_luciernagas.aseprite       (32x32, float 4f @ 260ms, loop)
--     4) vfx_niebla_cementerio.aseprite (64x32, drift 4f @ 340ms, loop)
--     5) vfx_fuente_agua.aseprite       (64x64, flow 4f @ 180ms, loop)
--     6) vfx_hojas_dia.aseprite         (32x32, drift 4f @ 240ms, loop)
--     7) vfx_luna_llena_polvo.aseprite  (32x32, shimmer 4f @ 260ms, loop)
--     8) vfx_ventanas_luz.aseprite      (32x32, warm 2f @ 600ms, loop)
--   Estaticos (art-source/vfx/static/*.aseprite -> /public/assets/sprites/vfx/*.png):
--     9) vfx_mascara_luz.aseprite       (256x256, mascara radial pixelada con Bayer dithering)
--    10) vfx_nubes_sombra_dia.aseprite  (128x64, sombra suave de nubes de dia)

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local vfx = require("lib_vfx")
local P = vfx.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local vfxDir = app.fs.joinPath(rootDir, "art-source", "vfx")
local staticDir = app.fs.joinPath(vfxDir, "static")

-- Matriz de dithering Bayer 4x4 (0..15) para degradados pixel-art autenticos
local BAYER4 = {
  {  0,  8,  2, 10 },
  { 12,  4, 14,  6 },
  {  3, 11,  1,  9 },
  { 15,  7, 13,  5 },
}

local function bayerThreshold(x, y)
  return (BAYER4[(y % 4) + 1][(x % 4) + 1] + 0.5) / 16.0
end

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
-- 1. vfx_luz_farol (64x64, glow 3f @ 220ms, loop)
-- Halo calido amarillento con leve titileo pixel-art alrededor de cada farol
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(64, 64, palettePath, {
    { name = "glow", frames = 3, duration = 0.22 },
  })
  local cx, cy = 31.5, 31.5
  local radii = { 27.0, 29.0, 28.0 }
  local peaks = { 155,  180,  165 }

  for f = 1, 3 do
    local img = Image(spr.spec)
    local maxR = radii[f]
    local peakA = peaks[f]

    for y = 0, 63 do
      for x = 0, 63 do
        local dx = x - cx
        local dy = y - cy
        local d = math.sqrt(dx * dx + dy * dy)
        if d <= maxR then
          local t = 1.0 - (d / maxR)
          local falloff = t ^ 1.55
          if falloff > 0.16 or (falloff * 4.8 > bayerThreshold(x, y)) then
            local a = math.floor(falloff * peakA)
            if a > 8 then
              local col
              if t > 0.68 then
                col = P.cream
              elseif t > 0.36 then
                col = P.gold
              else
                col = P.amber
              end
              vfx.blendPx(img, x, y, vfx.alpha(col, a))
            end
          end
        end
      end
    end
    -- Nucleo leve titilante
    drawStar(img, cx, cy, (f == 2) and 4 or 3, vfx.alpha(P.cream, 215), vfx.alpha(P.gold, 145))
    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_luz_farol.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 2. vfx_bichos_luz (32x32, swarm 4f @ 160ms, loop)
-- Polillas y bichitos diminutos orbitando los faroles encendidos de noche
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "swarm", frames = 4, duration = 0.16 },
  })
  local cx, cy = 15.5, 14.5

  -- 4 orbitas independientes de polillas/bichitos
  local bugs = {
    { rx = 9.5, ry = 5.5, phase = 0.0, dir =  1, big = true  },
    { rx = 7.0, ry = 8.0, phase = 1.6, dir = -1, big = false },
    { rx = 11.0, ry = 7.5, phase = 3.2, dir = 1, big = true  },
    { rx = 5.5, ry = 4.5, phase = 4.7, dir = -1, big = false },
  }

  for f = 1, 4 do
    local img = Image(spr.spec)
    local stepAng = (f - 1) * (math.pi / 2)
    for bi, b in ipairs(bugs) do
      local ang = b.phase + b.dir * stepAng
      local bx = math.floor(cx + math.cos(ang) * b.rx + 0.5)
      local by = math.floor(cy + math.sin(ang) * b.ry + 0.5)
      local flap = ((f + bi) % 2 == 0)

      if b.big then
        -- Polilla diminuta con aleteo (cuerpo + 2 alitas calidas)
        vfx.blendPx(img, bx, by, vfx.alpha(P.cream, 240))
        local wy = flap and (by - 1) or (by + 1)
        vfx.blendPx(img, bx - 1, wy, vfx.alpha(P.gold, 210))
        vfx.blendPx(img, bx + 1, wy, vfx.alpha(P.gold, 210))
      else
        -- Bichito diminuto brillante
        vfx.blendPx(img, bx, by, vfx.alpha(P.gold, 225))
        vfx.blendPx(img, bx + (flap and 1 or -1), by, vfx.alpha(P.plaza, 155))
      end
    end
    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_bichos_luz.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 3. vfx_luciernagas (32x32, float 4f @ 260ms, loop)
-- Luciernagas calidas parpadeando suavemente en pasto, plaza y cancha de rugby
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "float", frames = 4, duration = 0.26 },
  })

  local flies = {
    { x = 8,  y = 10, phase = 0 },
    { x = 22, y = 13, phase = 2 },
    { x = 14, y = 23, phase = 1 },
    { x = 25, y = 25, phase = 3 },
  }

  local bobX = { 0, 1, 0, -1 }
  local bobY = { 0, -1, -2, -1 }

  for f = 1, 4 do
    local img = Image(spr.spec)
    for _, fl in ipairs(flies) do
      local state = (f - 1 + fl.phase) % 4 -- 0=tenue, 1=creciendo, 2=brillante, 3=bajando
      local fx = fl.x + bobX[state + 1]
      local fy = fl.y + bobY[state + 1]

      if state == 2 then
        vfx.disc(img, fx, fy, 2.5, vfx.alpha(P.amber, 75))
        drawStar(img, fx, fy, 1, P.cream, vfx.alpha(P.gold, 215))
      elseif state == 1 or state == 3 then
        vfx.disc(img, fx, fy, 1.5, vfx.alpha(P.gold, 85))
        vfx.blendPx(img, fx, fy, vfx.alpha(P.gold, 230))
      else
        vfx.blendPx(img, fx, fy, vfx.alpha(P.aura_mint, 125))
      end
    end
    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_luciernagas.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 4. vfx_niebla_cementerio (64x32, drift 4f @ 340ms, loop)
-- Bruma rasante semitransparente flotando en el Cementerio de noche
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(64, 32, palettePath, {
    { name = "drift", frames = 4, duration = 0.34 },
  })

  local wisps = {
    { x = 15, y = 16, rx = 14, ry = 5.5, a = 115, c = P.cal },
    { x = 34, y = 19, rx = 18, ry = 6.5, a = 130, c = P.holy_sparkle },
    { x = 48, y = 14, rx = 13, ry = 5.0, a = 110, c = P.holy_sparkle },
    { x = 25, y = 12, rx = 12, ry = 4.2, a = 95,  c = P.plaza },
    { x = 42, y = 23, rx = 14, ry = 4.2, a = 105, c = P.cal },
  }

  local shiftX = { -3, 0, 3, 0 }
  local shiftY = {  0, -1, 0, 1 }

  for f = 1, 4 do
    local img = Image(spr.spec)
    local dxOff = shiftX[f]
    local dyOff = shiftY[f]

    for y = 2, 29 do
      for x = 2, 61 do
        local bestA = 0
        local bestC = P.sidewalk
        for _, w in ipairs(wisps) do
          local dx = (x - (w.x + dxOff)) / w.rx
          local dy = (y - (w.y + dyOff)) / w.ry
          local d2 = dx * dx + dy * dy
          if d2 < 1.0 then
            local fall = (1.0 - d2)
            local a = math.floor(fall * w.a)
            -- Dithering suave en los bordes de la niebla
            if fall > 0.35 or (fall * 2.8 > bayerThreshold(x, y)) then
              if a > bestA then
                bestA = a
                bestC = w.c
              end
            end
          end
        end
        if bestA > 10 then
          vfx.blendPx(img, x, y, vfx.alpha(bestC, bestA))
        end
      end
    end

    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_niebla_cementerio.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 5. vfx_fuente_agua (64x64, flow 4f @ 180ms, loop)
-- Agua animada con chorros y reflejos cayendo en la fuente central de la Plaza
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(64, 64, palettePath, {
    { name = "flow", frames = 4, duration = 0.18 },
  })
  local cx, cy = 31.5, 31.5

  for f = 1, 4 do
    local img = Image(spr.spec)
    -- Ondas concentricas suaves en la pileta (radio 10..25)
    local r1 = 10.0 + (f - 1) * 3.5
    local r2 = ((r1 + 7.0 - 10.0) % 14.0) + 10.0
    vfx.ring(img, cx, cy, r1 - 0.8, r1 + 0.8, vfx.alpha(P.holy_sparkle, 155))
    vfx.ring(img, cx, cy, r2 - 0.7, r2 + 0.7, vfx.alpha(P.holy_cyan, 145))

    -- 4 chorros de agua cayendo en arco desde el surtidor central
    for k = 0, 3 do
      local ang = k * (math.pi / 2) + 0.35
      local x1 = cx + math.cos(ang) * 16.5
      local y1 = cy + math.sin(ang) * 16.5
      local mx = cx + math.cos(ang) * 8.5
      local my = cy + math.sin(ang) * 8.5 - 4.5
      vfx.strokeQuadBezier(img, cx, cy - 2, mx, my, x1, y1, 1.1, 1.3, 0.9, vfx.alpha(P.holy_cyan, 210))
      vfx.strokeQuadBezier(img, cx, cy - 2, mx, my, x1, y1, 0.6, 0.7, 0.4, vfx.alpha(P.cream, 225))
      -- Espuma donde cae el chorro (alterna tamano por frame)
      local spR = ((f + k) % 2 == 0) and 2.6 or 1.8
      vfx.ring(img, x1, y1, spR - 0.8, spR + 0.6, vfx.alpha(P.cream, 210))
    end

    -- Corona central de espuma en el surtidor
    local topR = (f % 2 == 0) and 3.6 or 2.8
    vfx.disc(img, cx, cy - 2, topR, vfx.alpha(P.holy_sparkle, 220))
    drawStar(img, cx, cy - 2, (f % 2 == 0) and 3 or 2, P.cream, vfx.alpha(P.holy_cyan, 185))

    -- Destellos de sol/luna sobre el agua de la pileta
    local glints = {
      {18, 22}, {45, 20}, {20, 44}, {44, 43},
    }
    local gi = ((f - 1) % 4) + 1
    drawStar(img, glints[gi][1], glints[gi][2], 1, P.cream, vfx.alpha(P.holy_sparkle, 190))

    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_fuente_agua.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 6. vfx_hojas_dia (32x32, drift 4f @ 240ms, loop)
-- Petalos de lapacho y hojitas cayendo con la brisa durante el Dia
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "drift", frames = 4, duration = 0.24 },
  })

  local petals = {
    { x = 5,  y = 4,  c1 = P.terracotta, c2 = P.scarlet }, -- petalo lapacho
    { x = 20, y = 7,  c1 = P.gold,       c2 = P.cream   }, -- flor dorada
    { x = 11, y = 17, c1 = P.grass_hi,   c2 = P.grass_mid }, -- hojita verde
    { x = 24, y = 21, c1 = P.terracotta, c2 = P.ochre   }, -- petalo lapacho
  }

  for f = 1, 4 do
    local img = Image(spr.spec)
    for pi, pt in ipairs(petals) do
      local t = (f - 1 + pi) % 4
      local px = (pt.x + t * 2 + (t % 2)) % 28 + 2
      local py = (pt.y + t * 2) % 27 + 2
      local flip = (t % 2 == 0)
      vfx.blendPx(img, px, py, vfx.alpha(pt.c1, 225))
      vfx.blendPx(img, px + (flip and 1 or -1), py, vfx.alpha(pt.c2, 215))
      vfx.blendPx(img, px, py + 1, vfx.alpha(pt.c2, 180))
    end
    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_hojas_dia.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 7. vfx_luna_llena_polvo (32x32, shimmer 4f @ 260ms, loop)
-- Motas plateadas/azuladas tenues flotando en noches de Luna Llena
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "shimmer", frames = 4, duration = 0.26 },
  })

  local motes = {
    { x = 7,  y = 10, phase = 0 },
    { x = 23, y = 8,  phase = 2 },
    { x = 15, y = 17, phase = 1 },
    { x = 9,  y = 25, phase = 3 },
    { x = 24, y = 23, phase = 1 },
  }

  for f = 1, 4 do
    local img = Image(spr.spec)
    for _, m in ipairs(motes) do
      local st = (f - 1 + m.phase) % 4
      local mx = m.x + ((st == 1) and 1 or 0)
      local my = m.y - st
      if st == 2 then
        drawStar(img, mx, my, 1, vfx.alpha(P.cream, 220), vfx.alpha(P.holy_sparkle, 165))
      elseif st == 1 or st == 3 then
        vfx.blendPx(img, mx, my, vfx.alpha(P.holy_sparkle, 195))
        vfx.blendPx(img, mx, my + 1, vfx.alpha(P.holy_cyan, 115))
      else
        vfx.blendPx(img, mx, my, vfx.alpha(P.holy_cyan, 115))
      end
    end
    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_luna_llena_polvo.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 8. vfx_ventanas_luz (32x32, warm 2f @ 600ms, loop)
-- Reflejo calido proyectado al suelo desde ventanas de casas/bar de noche
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "warm", frames = 2, duration = 0.60 },
  })

  for f = 1, 2 do
    local img = Image(spr.spec)
    local boost = (f == 1) and 1.0 or 0.88
    -- Trapecio de luz de ventana cayendo hacia abajo
    for y = 4, 27 do
      local t = (y - 4) / 23.0
      local halfW = 6.0 + t * 7.5
      local baseA = (1.0 - t * 0.65) * 165 * boost
      for x = math.floor(15.5 - halfW), math.ceil(15.5 + halfW) do
        if x >= 0 and x < 32 then
          local edgeDist = math.abs(x - 15.5) / halfW
          if edgeDist < 0.85 or ((1.0 - edgeDist) * 6.0 > bayerThreshold(x, y)) then
            -- Sombra sutil del marco central de la ventana
            local isMullion = (math.abs(x - 15.5) < 0.7) or (y == 14)
            local a = math.floor(baseA * (isMullion and 0.45 or 1.0))
            local col = (t < 0.35) and P.cream or ((t < 0.7) and P.gold or P.amber)
            vfx.blendPx(img, x, y, vfx.alpha(col, a))
          end
        end
      end
    end
    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_ventanas_luz.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 9. vfx_mascara_luz (256x256 PNG estatico — RenderTexture.erase() en Phaser!)
-- Mascara radial pixelada con Bayer dithering (reemplaza el gradiente suave)
-- ============================================================================
do
  local spr = Sprite(256, 256, ColorMode.RGB)
  local lyr = spr.layers[1]
  lyr.name = "mask"
  local img = Image(spr.spec)
  local cx, cy = 127.5, 127.5
  local maxR = 125.0

  -- Usamos pasos de bloque 2x2 para que el dithering pixel-art sea claramente visible al zoom 2x del juego!
  for by = 0, 127 do
    for bx = 0, 127 do
      local px = bx * 2 + 0.5
      local py = by * 2 + 0.5
      local dx = px - cx
      local dy = py - cy
      local rNorm = math.sqrt(dx * dx + dy * dy) / maxR

      local alpha = 0
      if rNorm <= 0.52 then
        alpha = 255
      elseif rNorm < 1.0 then
        -- 4 bandas escalonadas con transicion dithered (Bayer 4x4)
        local t = (1.0 - rNorm) / (1.0 - 0.52) -- 1.0 en centro -> 0.0 en borde
        local bands = 5.0
        local scaled = t * bands
        local bandLow = math.floor(scaled)
        local frac = scaled - bandLow
        local chosen = (frac > bayerThreshold(bx, by)) and (bandLow + 1) or bandLow
        alpha = math.min(255, math.floor((chosen / bands) * 255 + 0.5))
      end

      if alpha > 0 then
        local col = app.pixelColor.rgba(255, 255, 255, alpha)
        img:drawPixel(bx * 2,     by * 2,     col)
        img:drawPixel(bx * 2 + 1, by * 2,     col)
        img:drawPixel(bx * 2,     by * 2 + 1, col)
        img:drawPixel(bx * 2 + 1, by * 2 + 1, col)
      end
    end
  end

  spr:newCel(lyr, 1, img, Point(0, 0))
  local out = app.fs.joinPath(staticDir, "vfx_mascara_luz.aseprite")
  spr:saveAs(out)
  print("OK static vfx: " .. out)
end

-- ============================================================================
-- 10. vfx_nubes_sombra_dia (128x64 PNG estatico)
-- Sombra suave de nubes pixel-dithered cruzando la Plaza de Dia
-- ============================================================================
do
  local spr = Sprite(128, 64, ColorMode.RGB)
  spr:loadPalette(palettePath)
  local lyr = spr.layers[1]
  lyr.name = "cloud_shadow"
  local img = Image(spr.spec)

  local lobes = {
    { x = 36, y = 34, rx = 28, ry = 16 },
    { x = 62, y = 28, rx = 34, ry = 20 },
    { x = 90, y = 36, rx = 26, ry = 15 },
    { x = 56, y = 40, rx = 38, ry = 14 },
  }

  for y = 0, 63 do
    for x = 0, 127 do
      local best = 0.0
      for _, lb in ipairs(lobes) do
        local dx = (x - lb.x) / lb.rx
        local dy = (y - lb.y) / lb.ry
        local d2 = dx * dx + dy * dy
        if d2 < 1.0 then
          local v = 1.0 - d2
          if v > best then best = v end
        end
      end
      if best > 0.05 then
        local a = 0
        if best > 0.45 then
          a = 68
        elseif best * 2.2 > bayerThreshold(math.floor(x / 2), math.floor(y / 2)) then
          a = 42
        end
        if a > 0 then
          img:drawPixel(x, y, app.pixelColor.rgba(P.shadow.red, P.shadow.green, P.shadow.blue, a))
        end
      end
    end
  end

  spr:newCel(lyr, 1, img, Point(0, 0))
  local out = app.fs.joinPath(staticDir, "vfx_nubes_sombra_dia.aseprite")
  spr:saveAs(out)
  print("OK static vfx: " .. out)
end
