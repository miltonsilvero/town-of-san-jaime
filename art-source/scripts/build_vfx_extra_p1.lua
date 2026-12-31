-- build_vfx_extra_p1.lua
-- Genera los 6 VFX [LISTO PARA PRODUCIR] restantes de Prioridad 1 (SPEC_ARTE_PC2.md):
--   1) vfx_silbido_pombero.aseprite  (32x32, tag 'wave' 4f @ 140ms, loop)
--   2) vfx_escaneo_baqueano.aseprite (32x32, tag 'track' 4f @ 180ms, loop)
--   3) vfx_herida_lobizon.aseprite   (32x32, tag 'wound' 2f @ 400ms, loop)
--   4) vfx_rango_objetivo.aseprite   (32x32, tags 'hostile' 2f @ 300ms, 'ally' 2f @ 300ms)
--   5) vfx_celda_candado.aseprite    (32x32, tag 'locked' 2f @ 500ms, loop)
--   6) vfx_polvo_pasos.aseprite      (16x16, tag 'puff' 3f @ 80ms, sin loop)

local scriptDir = app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
package.path = scriptDir .. "/?.lua;" .. package.path
local vfx = require("lib_vfx")
local P = vfx.PAL

local rootDir = app.fs.joinPath(scriptDir, "..", "..")
local palettePath = app.fs.joinPath(rootDir, "art-source", "palettes", "san_jaime.gpl")
local vfxDir = app.fs.joinPath(rootDir, "art-source", "vfx")

-- ============================================================================
-- 1. vfx_silbido_pombero (32x32, wave 4f @ 140ms, loop)
-- Ondas sonoras tenues y destello sombrio-ambar del silbido del Pombero
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "wave", frames = 4, duration = 0.14 },
  })
  local cx, cy = 15.5, 15.5

  for f = 1, 4 do
    local img = Image(spr.spec)
    -- 2 ondas concentricas expandiendose en bucle continuo
    local r1 = 3.0 + (f - 1) * 3.0
    local r2 = ((r1 + 6.0) % 12.0) + 3.0
    local a1 = math.max(85, 235 - (f - 1) * 40)
    local a2 = math.max(85, 235 - math.floor(((r2 - 3.0) / 3.0) * 40))

    -- Sombra eterea central
    vfx.disc(img, cx, cy, 4.5, vfx.alpha(P.out_plum, 95))
    -- Onda 1 (ambar sombrio)
    vfx.ring(img, cx, cy, r1 - 0.8, r1 + 0.8, vfx.alpha(P.violet_mid, math.floor(a1 * 0.75)))
    vfx.ring(img, cx, cy, r1 - 0.4, r1 + 0.4, vfx.alpha(P.amber, a1))
    -- Onda 2 (dorado tenue)
    vfx.ring(img, cx, cy, r2 - 0.7, r2 + 0.7, vfx.alpha(P.out_plum, math.floor(a2 * 0.7)))
    vfx.ring(img, cx, cy, r2 - 0.3, r2 + 0.3, vfx.alpha(P.gold, a2))

    -- Destello/nota de silbido flotante desplazandose suavemente
    local nx = 14 + (f - 1) * 2
    local ny = 15 - (f % 2) * 2
    vfx.blendPx(img, nx,     ny,     vfx.alpha(P.cream, 225))
    vfx.blendPx(img, nx + 1, ny - 1, vfx.alpha(P.gold, 210))
    vfx.blendPx(img, nx + 2, ny,     vfx.alpha(P.amber, 190))

    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_silbido_pombero.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 2. vfx_escaneo_baqueano (32x32, track 4f @ 180ms, loop)
-- Marcas de enfoque / rastreo visual dorado-ocre mientras acumula 5s
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "track", frames = 4, duration = 0.18 },
  })

  local insets = { 4, 5, 6, 5 }
  for f = 1, 4 do
    local img = Image(spr.spec)
    local d = insets[f]
    local hi = (f % 2 == 1) and P.gold or P.cream
    local mid = P.ochre
    local out = P.out_espresso

    -- 4 esquinas de mira de rastreo que pulsan hacia adentro y afuera
    local function corner(x, y, sx, sy)
      for k = 0, 4 do
        vfx.blendPx(img, x + sx * k, y, (k <= 1) and hi or mid)
        vfx.blendPx(img, x, y + sy * k, (k <= 1) and hi or mid)
      end
      vfx.blendPx(img, x - sx, y - sy, vfx.alpha(out, 190))
    end
    corner(d,      d,       1,  1)
    corner(31 - d, d,      -1,  1)
    corner(d,      31 - d,  1, -1)
    corner(31 - d, 31 - d, -1, -1)

    -- Linea de barrido sutil descendiendo sobre el objetivo
    local scanY = 8 + (f - 1) * 5
    for x = d + 3, 31 - d - 3 do
      vfx.blendPx(img, x, scanY, vfx.alpha(P.gold, 115))
    end

    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_escaneo_baqueano.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 3. vfx_herida_lobizon (32x32, wound 2f @ 400ms, loop)
-- Marca de 3 rasguños carmesi visible a los Lobizones sobre victimas heridas
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "wound", frames = 2, duration = 0.40 },
  })

  for f = 1, 2 do
    local img = Image(spr.spec)
    local bright = (f == 1) and 240 or 185
    local coreC = (f == 1) and P.scarlet or P.crimson
    local edgeC = P.crimson_dark

    for _, off in ipairs({ -4, 0, 4 }) do
      vfx.strokeLine(img, 20 + off, 8 + off * 0.4, 11 + off, 21 + off * 0.4, 1.1, vfx.alpha(edgeC, bright))
      vfx.strokeLine(img, 20 + off, 8 + off * 0.4, 11 + off, 21 + off * 0.4, 0.5, vfx.alpha(coreC, bright))
    end
    -- Gotita carmesi cayendo levemente en frame 2
    vfx.blendPx(img, 14, 22 + (f - 1) * 2, vfx.alpha(P.scarlet, bright))
    vfx.blendPx(img, 19, 20 + (f - 1),     vfx.alpha(P.crimson, bright))

    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_herida_lobizon.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 4. vfx_rango_objetivo (32x32, 'hostile' 2f @ 300ms, 'ally' 2f @ 300ms)
-- Anillo rojo bajo pies de objetivo hostil / verde para Curandera
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "hostile", frames = 2, duration = 0.30 },
    { name = "ally",    frames = 2, duration = 0.30 },
  })

  local function drawFloorRing(img, colOuter, colInner, expand)
    local cx, cy = 15.5, 22.0
    local rx = 11.5 + expand
    local ry = 5.2 + expand * 0.45
    for y = 12, 31 do
      for x = 1, 30 do
        local dx = (x - cx) / rx
        local dy = (y - cy) / ry
        local d = math.sqrt(dx * dx + dy * dy)
        if d >= 0.78 and d <= 1.06 then
          local c = (d >= 0.87 and d <= 0.98) and colInner or colOuter
          vfx.blendPx(img, x, y, c)
        end
      end
    end
  end

  -- Frames 1-2: hostile (rojo)
  for f = 1, 2 do
    local img = Image(spr.spec)
    drawFloorRing(img, vfx.alpha(P.crimson_dark, 200), vfx.alpha(P.scarlet, 245), (f == 2) and 0.9 or 0.0)
    vfx.commitFrame(spr, lyr, f, img)
  end

  -- Frames 3-4: ally (verde curandera)
  for f = 1, 2 do
    local img = Image(spr.spec)
    drawFloorRing(img, vfx.alpha(P.mystic_green, 200), vfx.alpha(P.aura_mint, 245), (f == 2) and 0.9 or 0.0)
    vfx.commitFrame(spr, lyr, 2 + f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_rango_objetivo.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 5. vfx_celda_candado (32x32, locked 2f @ 500ms, loop)
-- Candado de hierro/bronce con destello en la celda de la Comisaria
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(32, 32, palettePath, {
    { name = "locked", frames = 2, duration = 0.50 },
  })

  local C = {
    ['O'] = P.out_slate,
    ['S'] = P.stone_dark,
    ['M'] = P.sidewalk,
    ['H'] = P.cream,
    ['A'] = P.amber,
    ['G'] = P.gold,
    ['K'] = P.out_plum,
  }

  local lockArt = {
    "....OOOOOO....",
    "...OMMHHMMO...",
    "..OMMO..OMMO..",
    "..OMO....OMO..",
    "..OMO....OMO..",
    ".OOOOOOOOOOOO.",
    "OGGHHGGGGGGAAO",
    "OGHGGGGGGGGAAO",
    "OGGGGOKKOGGAAO",
    "OGGGGOKKOGGAAO",
    "OGGGGGOKGGGAAO",
    "OGGGGGOKGGGAAO",
    "OAAAGGGGGGAAAO",
    ".OOOOOOOOOOOO.",
  }

  for f = 1, 2 do
    local img = Image(spr.spec)
    vfx.disc(img, 15.5, 16.5, 9.5, vfx.alpha(P.police_dark, 95))
    vfx.blitAscii(img, 9, 9, lockArt, C)
    if f == 2 then
      -- Destello metalico sutil en el arco/esquina del candado
      vfx.blendPx(img, 11, 15, P.cream)
      vfx.blendPx(img, 10, 15, vfx.alpha(P.gold, 210))
      vfx.blendPx(img, 12, 15, vfx.alpha(P.gold, 210))
      vfx.blendPx(img, 11, 14, vfx.alpha(P.gold, 210))
      vfx.blendPx(img, 11, 16, vfx.alpha(P.gold, 210))
    end
    vfx.commitFrame(spr, lyr, f, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_celda_candado.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end

-- ============================================================================
-- 6. vfx_polvo_pasos (16x16, puff 3f @ 80ms, sin loop)
-- Nubecita sutil de tierra colorada al correr por calles de tierra
-- ============================================================================
do
  local spr, lyr = vfx.createVfxSprite(16, 16, palettePath, {
    { name = "puff", frames = 3, duration = 0.08 },
  })

  -- Frame 1: nubecita compacta de tierra colorada/ocre
  do
    local img = Image(spr.spec)
    vfx.disc(img, 7.5, 9.5, 3.2, vfx.alpha(P.tierra, 200))
    vfx.disc(img, 6.5, 8.5, 2.2, vfx.alpha(P.ochre, 210))
    vfx.disc(img, 9.5, 10.0, 2.0, vfx.alpha(P.plaza, 180))
    vfx.commitFrame(spr, lyr, 1, img)
  end

  -- Frame 2: polvo expandiendose en 3 volutas livianas
  do
    local img = Image(spr.spec)
    vfx.disc(img, 5.0, 8.5, 2.6, vfx.alpha(P.ochre, 165))
    vfx.disc(img, 10.5, 9.0, 2.4, vfx.alpha(P.tierra, 160))
    vfx.disc(img, 8.0, 6.0, 2.2, vfx.alpha(P.plaza, 175))
    vfx.blendPx(img, 12, 6, vfx.alpha(P.ochre, 150))
    vfx.commitFrame(spr, lyr, 2, img)
  end

  -- Frame 3: granitos disipandose
  do
    local img = Image(spr.spec)
    vfx.disc(img, 4.0, 7.0, 1.5, vfx.alpha(P.ochre, 110))
    vfx.disc(img, 11.5, 7.5, 1.4, vfx.alpha(P.plaza, 110))
    vfx.disc(img, 8.0, 4.5, 1.2, vfx.alpha(P.tierra, 105))
    vfx.blendPx(img, 6, 11, vfx.alpha(P.ochre, 100))
    vfx.commitFrame(spr, lyr, 3, img)
  end

  local out = app.fs.joinPath(vfxDir, "vfx_polvo_pasos.aseprite")
  spr:saveAs(out)
  print("OK vfx: " .. out)
end
