#!/usr/bin/env python3
"""
build_map_san_jaime.py
Ensambla el atlas maestro de 208 tiles (public/assets/maps/tileset_san_jaime.png, 256x832)
combinando los 32 tiles base + los 4 sheets modulares de Prioridad 2.1, y genera el mapa
Tiled oficial de Town of San Jaime (public/assets/maps/san_jaime.json) cumpliendo 100%
SHARED_CONTRACT.md y SPEC_ARTE_PC2.md (7 capas, 10 zonas, 16 night_spawns, 15 plaza_gather,
1 ritual_altar, 10 task_points, colisiones explicitas collides:true y faroles is_lamp:true).
"""

import json
import math
import os
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MAPS_DIR = ROOT / "public" / "assets" / "maps"
SHEETS_DIR = MAPS_DIR / "sheets"
ART_MAPS_DIR = ROOT / "art-source" / "maps"

TILE_SIZE = 32
MAP_W = 56
MAP_H = 42

# ============================================================================
# 1. ENSAMBLAR ATLAS MAESTRO (256x832 = 8 cols x 26 filas = 208 tiles)
#    Row  0.. 3 (GID   1.. 32): base tileset_san_jaime (32 tiles, compatibilidad 100%)
#    Row  4.. 9 (GID  33.. 80): sheet_terrenos.png      (48 tiles)
#    Row 10..15 (GID  81..128): sheet_entorno_props.png (48 tiles)
#    Row 16..21 (GID 129..176): sheet_arquitectura.png  (48 tiles)
#    Row 22..25 (GID 177..208): sheet_interiores.png    (32 tiles)
# ============================================================================
BASE_32_PATH = ART_MAPS_DIR / "_base_32_tiles.png"
MASTER_ATLAS_PATH = MAPS_DIR / "tileset_san_jaime.png"


def build_master_atlas() -> tuple[int, int, int]:
    # Leer los 32 tiles base desde el export original de tileset_san_jaime.aseprite
    # Si tileset_san_jaime.png ya fue extendido (>128px alto), tomamos sus primeros 128px
    # o _base_32_tiles.png si existe.
    src_base = Image.open(MASTER_ATLAS_PATH).convert("RGBA")
    if src_base.height > 128:
        base_img = src_base.crop((0, 0, 256, 128))
    else:
        base_img = src_base
    base_img.save(BASE_32_PATH)

    s_terrenos = Image.open(SHEETS_DIR / "sheet_terrenos.png").convert("RGBA")
    s_props = Image.open(SHEETS_DIR / "sheet_entorno_props.png").convert("RGBA")
    s_arq = Image.open(SHEETS_DIR / "sheet_arquitectura.png").convert("RGBA")
    s_int = Image.open(SHEETS_DIR / "sheet_interiores.png").convert("RGBA")

    assert base_img.size == (256, 128)
    assert s_terrenos.size == (256, 192)
    assert s_props.size == (256, 192)
    assert s_arq.size == (256, 192)
    assert s_int.size == (256, 128)

    total_h = 128 + 192 + 192 + 192 + 128  # 832 px = 26 rows * 32
    atlas = Image.new("RGBA", (256, total_h), (0, 0, 0, 0))
    atlas.paste(base_img, (0, 0))
    atlas.paste(s_terrenos, (0, 128))
    atlas.paste(s_props, (0, 320))
    atlas.paste(s_arq, (0, 512))
    atlas.paste(s_int, (0, 704))

    # Verificar 0 pixeles negro puro #000000 opacos
    pure_black = sum(1 for r, g, b, a in atlas.get_flattened_data() if a > 0 and r == 0 and g == 0 and b == 0)
    assert pure_black == 0, f"Master atlas has {pure_black} pure #000000 pixels!"

    atlas.save(MASTER_ATLAS_PATH)
    tile_count = (256 // 32) * (total_h // 32)  # 208
    print(f"OK master atlas: {MASTER_ATLAS_PATH} ({atlas.size}, {tile_count} tiles, #000000=0)")
    return 256, total_h, tile_count


# Helpers de GIDs (1-indexed para Tiled)
def g_base(col: int, row: int) -> int:
    return 1 + row * 8 + col


def g_ter(col: int, row: int) -> int:
    return 33 + row * 8 + col


def g_prop(col: int, row: int) -> int:
    return 81 + row * 8 + col


def g_arq(col: int, row: int) -> int:
    return 129 + row * 8 + col


def g_int(col: int, row: int) -> int:
    return 177 + row * 8 + col


# Alias semanticos limpios para legibilidad
# --- Terrenos (sheet_terrenos) ---
T_GRASS_0 = g_ter(0, 0)
T_GRASS_TUFT = g_ter(1, 0)
T_GRASS_CLOVER = g_ter(2, 0)
T_GRASS_FLOWER = g_ter(3, 0)
T_GRASS_DRY = g_ter(4, 0)
T_GRAVEL = g_ter(5, 0)
T_COBBLE = g_ter(6, 0)
T_SIDEWALK = g_ter(7, 0)

T_DIRT = g_ter(0, 1)
T_DIRT_N = g_ter(1, 1)
T_DIRT_S = g_ter(2, 1)
T_DIRT_W = g_ter(3, 1)
T_DIRT_E = g_ter(4, 1)
T_DIRT_NW = g_ter(5, 1)
T_DIRT_NE = g_ter(6, 1)
T_DIRT_SW = g_ter(7, 1)
T_DIRT_SE = g_ter(0, 2)
T_DIRT_INW = g_ter(1, 2)
T_DIRT_INE = g_ter(2, 2)
T_DIRT_ISW = g_ter(3, 2)
T_DIRT_ISE = g_ter(4, 2)
T_DIRT_CROSS = g_ter(7, 2)

T_PLAZA = g_ter(0, 3)
T_PLAZA_TRIM = g_ter(1, 3)
T_RUGBY = g_ter(2, 3)
T_RUGBY_H = g_ter(3, 3)
T_RUGBY_V = g_ter(4, 3)
T_RUGBY_CORNER = g_ter(5, 3)
T_RUGBY_CENTER = g_ter(6, 3)
T_RUGBY_INGOAL = g_ter(7, 3)

T_FLR_WOOD = g_ter(0, 4)
T_FLR_WOOD_DARK = g_ter(1, 4)
T_FLR_CHURCH = g_ter(2, 4)
T_FLR_CARPET = g_ter(3, 4)
T_FLR_POLICE = g_ter(4, 4)
T_FLR_CEMENT = g_ter(5, 4)
T_FLR_ALMACEN = g_ter(6, 4)
T_FLR_CLUB = g_ter(7, 4)

T_CURB_N = g_ter(0, 5)
T_CURB_S = g_ter(1, 5)
T_CURB_W = g_ter(2, 5)
T_CURB_E = g_ter(3, 5)
T_CURB_NW = g_ter(4, 5)
T_CURB_NE = g_ter(5, 5)
T_CURB_SW = g_ter(6, 5)
T_CURB_SE = g_ter(7, 5)

# --- Props y Vegetacion (sheet_entorno_props) ---
P_TREE_GREEN_TL, P_TREE_GREEN_TR = g_prop(0, 0), g_prop(1, 0)
P_TREE_GREEN_BL, P_TREE_GREEN_BR = g_prop(0, 1), g_prop(1, 1)
P_LAPACHO_PINK_TL, P_LAPACHO_PINK_TR = g_prop(2, 0), g_prop(3, 0)
P_LAPACHO_PINK_BL, P_LAPACHO_PINK_BR = g_prop(2, 1), g_prop(3, 1)
P_LAPACHO_GOLD_TL, P_LAPACHO_GOLD_TR = g_prop(4, 0), g_prop(5, 0)
P_LAPACHO_GOLD_BL, P_LAPACHO_GOLD_BR = g_prop(4, 1), g_prop(5, 1)
P_CYPRESS_TOP, P_CYPRESS_BOT = g_prop(6, 0), g_prop(6, 1)
P_BUSH = g_prop(7, 0)
P_HEDGE = g_prop(7, 1)

P_FOUNT_TL, P_FOUNT_TR = g_prop(0, 2), g_prop(1, 2)
P_FOUNT_BL, P_FOUNT_BR = g_prop(0, 3), g_prop(1, 3)
P_LAMP_DAY = g_prop(2, 2)
P_LAMP_NIGHT = g_prop(3, 2)
P_LAMP_WALL = g_prop(4, 2)
P_BENCH = g_prop(5, 2)
P_TRASH = g_prop(6, 2)
P_STREET_SIGN = g_prop(7, 2)
P_FLAG_BASE = g_prop(2, 3)
P_FLAG_TOP = g_prop(3, 3)
P_FLOWERBED = g_prop(4, 3)
P_FIREWOOD = g_prop(5, 3)
P_CRATES = g_prop(6, 3)
P_RUGBY_BENCH = g_prop(7, 3)

P_FENCE_H = g_prop(0, 4)
P_FENCE_V = g_prop(1, 4)
P_FENCE_PILLAR = g_prop(2, 4)
P_GATE_OPEN = g_prop(3, 4)
P_GRAVE_CROSS = g_prop(4, 4)
P_GRAVE_STONE = g_prop(5, 4)
P_GRAVE_CRYPT = g_prop(6, 4)
P_ALTAR_PEDESTAL = g_prop(7, 4)

P_DOORMAT_S = g_prop(0, 5)  # entrada sur (flecha arriba)
P_DOORMAT_N = g_prop(1, 5)  # entrada norte (flecha abajo)
P_DOORMAT_W = g_prop(2, 5)  # entrada oeste (flecha der)
P_DOORMAT_E = g_prop(3, 5)  # entrada este (flecha izq)
P_DOOR_FRAME = g_prop(4, 5)
P_POLICE_PLAQUE = g_prop(5, 5)
P_RUGBY_POST_TOP = g_prop(6, 5)
P_RUGBY_POST_BOT = g_prop(7, 5)

# Base perimeter tree trunk/canopy from GID 15 / 24
B_TREE_TRUNK = 15
B_TREE_CANOPY = 24
B_LAMP_TOP = 25

# --- Arquitectura (sheet_arquitectura) ---
A_BRICK = g_arq(0, 0)
A_BRICK_WIN_D = g_arq(1, 0)
A_BRICK_WIN_N = g_arq(2, 0)
A_BRICK_DOOR = g_arq(3, 0)
A_BRICK_L = g_arq(4, 0)
A_BRICK_R = g_arq(5, 0)
A_BRICK_BAR = g_arq(6, 0)
A_BRICK_ALM = g_arq(7, 0)

A_WHITE = g_arq(0, 1)
A_WHITE_WIN_D = g_arq(1, 1)
A_WHITE_WIN_N = g_arq(2, 1)
A_WHITE_DOOR = g_arq(3, 1)
A_WHITE_L = g_arq(4, 1)
A_WHITE_R = g_arq(5, 1)
A_WHITE_CROSS = g_arq(6, 1)
A_CHURCH_ARCH = g_arq(7, 1)

A_POLICE = g_arq(0, 2)
A_POLICE_WIN_D = g_arq(1, 2)
A_POLICE_WIN_N = g_arq(2, 2)
A_POLICE_DOOR = g_arq(3, 2)
A_WOOD = g_arq(4, 2)
A_WOOD_WIN = g_arq(5, 2)
A_GALPON_GATE = g_arq(6, 2)
A_STONE_WALL = g_arq(7, 2)

A_RF_TERRA = g_arq(0, 3)
A_RF_TERRA_TOP = g_arq(1, 3)
A_RF_TERRA_BOT = g_arq(2, 3)
A_RF_TERRA_EDGE = g_arq(3, 3)
A_RF_ZINC = g_arq(4, 3)
A_RF_ZINC_TOP = g_arq(5, 3)
A_RF_ZINC_BOT = g_arq(6, 3)
A_RF_ZINC_EDGE = g_arq(7, 3)

A_RF_CHURCH_L = g_arq(0, 4)
A_RF_CHURCH = g_arq(1, 4)
A_RF_CHURCH_R = g_arq(2, 4)
A_RF_CHURCH_BELL = g_arq(3, 4)
A_RF_SLATE = g_arq(4, 4)
A_RF_SLATE_TOP = g_arq(5, 4)
A_RF_SLATE_BOT = g_arq(6, 4)
A_RF_POLICE = g_arq(7, 4)

A_AWN_RED_L = g_arq(0, 5)
A_AWN_RED_C = g_arq(1, 5)
A_AWN_RED_R = g_arq(2, 5)
A_AWN_GREEN = g_arq(3, 5)
A_CLOCK = g_arq(4, 5)
A_SIGN_MUNI = g_arq(5, 5)
A_SIGN_ESC = g_arq(6, 5)
A_FLOWERBOX = g_arq(7, 5)

# --- Interiores (sheet_interiores) ---
I_TABLE = g_int(0, 0)
I_TABLE_ROUND = g_int(1, 0)
I_CHAIR = g_int(2, 0)
I_BAR_COUNTER = g_int(3, 0)
I_BAR_BOTTLES = g_int(4, 0)
I_BARREL = g_int(5, 0)
I_SHELF_JARS = g_int(6, 0)
I_FIREPLACE = g_int(7, 0)

I_PEW = g_int(0, 1)
I_ALTAR_CHURCH = g_int(1, 1)
I_LECTERN = g_int(2, 1)
I_DESK = g_int(3, 1)
I_FILING = g_int(4, 1)
I_MAYOR_TABLE = g_int(5, 1)
I_ARMCHAIR = g_int(6, 1)
I_BOOKCASE = g_int(7, 1)

I_CELL_BARS = g_int(0, 2)
I_CELL_DOOR = g_int(1, 2)
I_CELL_COT = g_int(2, 2)
I_GUARD_DESK = g_int(3, 2)
I_STRETCHER = g_int(4, 2)
I_MED_CABINET = g_int(5, 2)
I_NURSE_DESK = g_int(6, 2)
I_WAIT_BENCH = g_int(7, 2)

I_CHALKBOARD = g_int(0, 3)
I_SCHOOL_DESK = g_int(1, 3)
I_BED = g_int(2, 3)
I_NIGHTSTAND = g_int(3, 3)
I_SCALE = g_int(4, 3)
I_SACKS = g_int(5, 3)
I_HAY = g_int(6, 3)
I_WORKBENCH = g_int(7, 3)


def idx(x: int, y: int) -> int:
    return y * MAP_W + x


def fill_rect(layer: list[int], x: int, y: int, w: int, h: int, gid: int) -> None:
    for ty in range(y, y + h):
        for tx in range(x, x + w):
            if 0 <= tx < MAP_W and 0 <= ty < MAP_H:
                layer[idx(tx, ty)] = gid


def build_san_jaime_map(atlas_w: int, atlas_h: int, tile_count: int) -> dict:
    size = MAP_W * MAP_H
    suelo = [T_GRASS_0] * size
    objetos_bajos = [0] * size
    colisiones = [0] * size
    objetos_altos = [0] * size
    techos = [0] * size

    # 1. Variacion organica natural de cesped litoraleño
    for y in range(MAP_H):
        for x in range(MAP_W):
            h = (x * 37 + y * 91 + x * y * 7) % 29
            if h in (0, 5, 11):
                suelo[idx(x, y)] = T_GRASS_TUFT
            elif h in (2, 17):
                suelo[idx(x, y)] = T_GRASS_CLOVER
            elif h == 9:
                suelo[idx(x, y)] = T_GRASS_FLOWER
            elif h == 23:
                suelo[idx(x, y)] = T_GRASS_DRY

    # 2. Perimetro boscoso solido del pueblo
    for x in range(MAP_W):
        colisiones[idx(x, 0)] = B_TREE_TRUNK
        objetos_altos[idx(x, 0)] = B_TREE_CANOPY
        colisiones[idx(x, MAP_H - 1)] = B_TREE_TRUNK
        objetos_altos[idx(x, MAP_H - 1)] = B_TREE_CANOPY
    for y in range(1, MAP_H - 1):
        colisiones[idx(0, y)] = B_TREE_TRUNK
        objetos_altos[idx(0, y)] = B_TREE_CANOPY
        colisiones[idx(MAP_W - 1, y)] = B_TREE_TRUNK
        objetos_altos[idx(MAP_W - 1, y)] = B_TREE_CANOPY

    # 3. Calles principales de tierra colorada con bordes organicos de pasto
    # Avenidas horizontales (y=13..15 y y=26..28)
    for ay in (13, 26):
        fill_rect(suelo, 2, ay, MAP_W - 4, 3, T_DIRT)
        for x in range(2, MAP_W - 2):
            suelo[idx(x, ay)] = T_DIRT_N
            suelo[idx(x, ay + 2)] = T_DIRT_S
    # Avenidas verticales (x=16..18 y x=35..37)
    for ax in (16, 35):
        fill_rect(suelo, ax, 2, 3, MAP_H - 4, T_DIRT)
        for y in range(2, MAP_H - 2):
            suelo[idx(ax, y)] = T_DIRT_W
            suelo[idx(ax + 2, y)] = T_DIRT_E
    # Intersecciones de avenidas limpias con huellas de carro
    for ax in (16, 35):
        for ay in (13, 26):
            fill_rect(suelo, ax, ay, 3, 3, T_DIRT)
            suelo[idx(ax + 1, ay + 1)] = T_DIRT_CROSS
            suelo[idx(ax, ay)] = T_DIRT_INW
            suelo[idx(ax + 2, ay)] = T_DIRT_INE
            suelo[idx(ax, ay + 2)] = T_DIRT_ISW
            suelo[idx(ax + 2, ay + 2)] = T_DIRT_ISE

    # Helper para rodear un rectangulo con vereda con cordones
    def draw_sidewalk_apron(bx: int, by: int, bw: int, bh: int):
        fill_rect(suelo, bx - 1, by - 1, bw + 2, bh + 2, T_SIDEWALK)
        for tx in range(bx, bx + bw):
            suelo[idx(tx, by - 1)] = T_CURB_N
            suelo[idx(tx, by + bh)] = T_CURB_S
        for ty in range(by, by + bh):
            suelo[idx(bx - 1, ty)] = T_CURB_W
            suelo[idx(bx + bw, ty)] = T_CURB_E
        suelo[idx(bx - 1, by - 1)] = T_CURB_NW
        suelo[idx(bx + bw, by - 1)] = T_CURB_NE
        suelo[idx(bx - 1, by + bh)] = T_CURB_SW
        suelo[idx(bx + bw, by + bh)] = T_CURB_SE

    # 4. PLAZA CENTRAL (x: 19..34, y: 16..25 => 16x10)
    fill_rect(suelo, 19, 16, 16, 10, T_SIDEWALK)
    for tx in range(20, 34):
        suelo[idx(tx, 16)] = T_CURB_N
        suelo[idx(tx, 25)] = T_CURB_S
    for ty in range(17, 25):
        suelo[idx(19, ty)] = T_CURB_W
        suelo[idx(34, ty)] = T_CURB_E
    suelo[idx(19, 16)] = T_CURB_NW
    suelo[idx(34, 16)] = T_CURB_NE
    suelo[idx(19, 25)] = T_CURB_SW
    suelo[idx(34, 25)] = T_CURB_SE

    fill_rect(suelo, 20, 17, 14, 8, T_PLAZA)
    # Guarda decorativa terracota alrededor del corazon de la plaza
    for tx in range(25, 29):
        suelo[idx(tx, 19)] = T_PLAZA_TRIM
        suelo[idx(tx, 22)] = T_PLAZA_TRIM
    suelo[idx(25, 20)] = T_PLAZA_TRIM
    suelo[idx(25, 21)] = T_PLAZA_TRIM
    suelo[idx(28, 20)] = T_PLAZA_TRIM
    suelo[idx(28, 21)] = T_PLAZA_TRIM

    # 4 canteros verdes en las esquinas interiores de la plaza
    for gx, gy in [(21, 18), (29, 18), (21, 22), (29, 22)]:
        fill_rect(suelo, gx, gy, 4, 2, T_GRASS_CLOVER)
    objetos_bajos[idx(21, 18)] = P_FLOWERBED
    objetos_bajos[idx(32, 18)] = P_FLOWERBED
    objetos_bajos[idx(21, 23)] = P_FLOWERBED
    objetos_bajos[idx(32, 23)] = P_FLOWERBED

    # Fuente colonial 64x64 (2x2 en x=26..27, y=20..21 — coincide con vfx_fuente_agua!)
    colisiones[idx(26, 20)] = P_FOUNT_TL
    colisiones[idx(27, 20)] = P_FOUNT_TR
    colisiones[idx(26, 21)] = P_FOUNT_BL
    colisiones[idx(27, 21)] = P_FOUNT_BR

    # Mastil con bandera argentina en el borde norte de la plaza (sin tapar plaza_gather)
    colisiones[idx(26, 16)] = P_FLAG_BASE
    objetos_altos[idx(26, 15)] = P_FLAG_TOP

    # Bancos, tachos, cartel de calle y 4 faroles de plaza
    for bx, by in [(22, 17), (31, 17), (22, 24), (31, 24)]:
        objetos_bajos[idx(bx, by)] = P_BENCH
    objetos_bajos[idx(23, 17)] = P_TRASH
    objetos_bajos[idx(30, 24)] = P_TRASH
    objetos_bajos[idx(19, 16)] = P_STREET_SIGN
    for lx, ly in [(20, 17), (33, 17), (20, 24), (33, 24)]:
        objetos_altos[idx(lx, ly)] = P_LAMP_NIGHT

    # Helper para edificios con fachada detallada, techo recortado en puerta, ventanas iluminadas y faroles
    def place_building(
        bx: int, by: int, bw: int, bh: int,
        floor_gid: int,
        wall_base: int, wall_l: int, wall_r: int, wall_win: int,
        roof_mid: int, roof_top: int, roof_bot: int,
        door_side: str,
        sign_gid: int | None = None,
        awning_gids: tuple[int, int, int] | None = None,
    ):
        draw_sidewalk_apron(bx, by, bw, bh)
        fill_rect(suelo, bx, by, bw, bh, floor_gid)

        # Techos con cumbrera y alero (deja visible la fachada frontal sur en vista top-down 3/4!)
        roof_h = bh - 1 if bh >= 5 else bh
        fill_rect(techos, bx, by, bw, roof_h, roof_mid)
        for tx in range(bx, bx + bw):
            techos[idx(tx, by)] = roof_top
            techos[idx(tx, by + roof_h - 1)] = roof_bot

        # Paredes perimetrales + ventanas iluminadas en fachada sur y norte
        for tx in range(bx, bx + bw):
            colisiones[idx(tx, by)] = wall_base
            colisiones[idx(tx, by + bh - 1)] = wall_base
        for ty in range(by, by + bh):
            colisiones[idx(bx, ty)] = wall_l
            colisiones[idx(bx + bw - 1, ty)] = wall_r

        # Ventanas calidas de noche en fachada frontal
        if bw >= 8:
            colisiones[idx(bx + 2, by + bh - 1)] = wall_win
            colisiones[idx(bx + bw - 3, by + bh - 1)] = wall_win
            colisiones[idx(bx + 2, by)] = wall_win
            colisiones[idx(bx + bw - 3, by)] = wall_win

        mid_x = bx + (bw // 2) - 1
        mid_y = by + (bh // 2) - 1

        if door_side == "south":
            for dx in (mid_x, mid_x + 1):
                colisiones[idx(dx, by + bh - 1)] = 0
                techos[idx(dx, by + bh - 1)] = 0
                objetos_bajos[idx(dx, by + bh - 1)] = P_DOORMAT_S
                suelo[idx(dx, by + bh)] = T_PLAZA
            objetos_altos[idx(mid_x - 1, by + bh)] = P_LAMP_NIGHT
            objetos_altos[idx(mid_x + 2, by + bh)] = P_LAMP_NIGHT
            if sign_gid:
                objetos_altos[idx(mid_x - 1, by + bh - 1)] = sign_gid
        elif door_side == "north":
            for dx in (mid_x, mid_x + 1):
                colisiones[idx(dx, by)] = 0
                techos[idx(dx, by)] = 0
                objetos_bajos[idx(dx, by)] = P_DOORMAT_N
                suelo[idx(dx, by - 1)] = T_PLAZA
            objetos_altos[idx(mid_x - 1, by - 1)] = P_LAMP_NIGHT
            objetos_altos[idx(mid_x + 2, by - 1)] = P_LAMP_NIGHT
        elif door_side == "east":
            for dy in (mid_y, mid_y + 1):
                colisiones[idx(bx + bw - 1, dy)] = 0
                techos[idx(bx + bw - 1, dy)] = 0
                objetos_bajos[idx(bx + bw - 1, dy)] = P_DOORMAT_E
                suelo[idx(bx + bw, dy)] = T_PLAZA
            objetos_altos[idx(bx + bw, mid_y - 1)] = P_LAMP_NIGHT
            objetos_altos[idx(bx + bw, mid_y + 2)] = P_LAMP_NIGHT
            if sign_gid:
                colisiones[idx(bx + bw - 1, mid_y - 2)] = sign_gid
            if awning_gids:
                objetos_altos[idx(bx + 2, by + bh - 1)] = awning_gids[0]
                objetos_altos[idx(bx + 3, by + bh - 1)] = awning_gids[1]
                objetos_altos[idx(bx + 4, by + bh - 1)] = awning_gids[2]

    # 5. LOS 7 EDIFICIOS CON INTERIOR JUGABLE (exactos de Beta 1)
    # 5.1 MUNICIPIO (x:4..13, y:3..10)
    place_building(
        4, 3, 10, 8,
        T_FLR_WOOD, A_WHITE, A_WHITE_L, A_WHITE_R, A_WHITE_WIN_N,
        A_RF_SLATE, A_RF_SLATE_TOP, A_RF_SLATE_BOT,
        "south", sign_gid=A_SIGN_MUNI,
    )
    objetos_bajos[idx(8, 5)] = I_MAYOR_TABLE
    objetos_bajos[idx(9, 5)] = I_DESK
    objetos_bajos[idx(8, 4)] = I_ARMCHAIR
    objetos_bajos[idx(5, 4)] = I_FILING
    objetos_bajos[idx(6, 4)] = I_BOOKCASE
    objetos_bajos[idx(12, 4)] = I_BOOKCASE
    objetos_bajos[idx(5, 8)] = I_WAIT_BENCH

    # 5.2 IGLESIA (x:21..32, y:2..10)
    place_building(
        21, 2, 12, 9,
        T_FLR_CHURCH, A_WHITE, A_WHITE_L, A_WHITE_R, A_WHITE_WIN_N,
        A_RF_CHURCH, A_RF_CHURCH, A_RF_CHURCH,
        "south",
    )
    # Bordes del techo de iglesia + campanario con cruz dorada arriba del frente
    for ty in range(2, 10):
        techos[idx(21, ty)] = A_RF_CHURCH_L
        techos[idx(32, ty)] = A_RF_CHURCH_R
    techos[idx(26, 3)] = A_RF_CHURCH_BELL
    techos[idx(27, 3)] = A_RF_CHURCH_BELL
    # Alfombra roja ceremonial en el pasillo central de la Iglesia
    for ty in range(5, 10):
        suelo[idx(26, ty)] = T_FLR_CARPET
        suelo[idx(27, ty)] = T_FLR_CARPET
    objetos_bajos[idx(26, 4)] = I_ALTAR_CHURCH
    objetos_bajos[idx(27, 4)] = I_LECTERN
    for row in (6, 8):
        objetos_bajos[idx(23, row)] = I_PEW
        objetos_bajos[idx(24, row)] = I_PEW
        objetos_bajos[idx(29, row)] = I_PEW
        objetos_bajos[idx(30, row)] = I_PEW

    # 5.3 COMISARIA (x:40..50, y:3..10)
    place_building(
        40, 3, 11, 8,
        T_FLR_POLICE, A_POLICE, A_POLICE, A_POLICE, A_POLICE_WIN_N,
        A_RF_POLICE, A_RF_POLICE, A_RF_POLICE,
        "south", sign_gid=P_POLICE_PLAQUE,
    )
    # Celda policial en esquina trasera derecha + camastro + mostrador de guardia
    colisiones[idx(47, 4)] = I_CELL_BARS
    colisiones[idx(47, 5)] = I_CELL_DOOR
    colisiones[idx(48, 6)] = I_CELL_BARS
    colisiones[idx(49, 6)] = I_CELL_BARS
    objetos_bajos[idx(49, 4)] = I_CELL_COT
    objetos_bajos[idx(42, 5)] = I_GUARD_DESK
    objetos_bajos[idx(43, 5)] = I_DESK
    objetos_bajos[idx(41, 4)] = I_FILING

    # 5.4 BAR DEL PUEBLO (x:4..13, y:17..24)
    place_building(
        4, 17, 10, 8,
        T_FLR_WOOD_DARK, A_BRICK, A_BRICK_L, A_BRICK_R, A_BRICK_WIN_N,
        A_RF_TERRA, A_RF_TERRA_TOP, A_RF_TERRA_BOT,
        "east", sign_gid=A_BRICK_BAR, awning_gids=(A_AWN_RED_L, A_AWN_RED_C, A_AWN_RED_R),
    )
    objetos_bajos[idx(5, 18)] = I_SHELF_JARS
    objetos_bajos[idx(6, 18)] = I_BAR_BOTTLES
    objetos_bajos[idx(7, 18)] = I_BAR_COUNTER
    objetos_bajos[idx(8, 18)] = I_BAR_BOTTLES
    objetos_bajos[idx(11, 18)] = I_FIREPLACE
    objetos_bajos[idx(5, 22)] = I_BARREL
    objetos_bajos[idx(6, 22)] = I_TABLE_ROUND
    objetos_bajos[idx(7, 22)] = I_CHAIR
    objetos_bajos[idx(10, 22)] = I_TABLE
    objetos_bajos[idx(10, 23)] = I_CHAIR

    # 5.5 CASA 1 - Oeste (x:4..12, y:31..37)
    place_building(
        4, 31, 9, 7,
        T_FLR_WOOD, A_BRICK, A_BRICK_L, A_BRICK_R, A_BRICK_WIN_N,
        A_RF_TERRA, A_RF_TERRA_TOP, A_RF_TERRA_BOT,
        "north",
    )
    objetos_bajos[idx(5, 32)] = I_BED
    objetos_bajos[idx(6, 32)] = I_NIGHTSTAND
    objetos_bajos[idx(11, 32)] = I_BOOKCASE
    objetos_bajos[idx(8, 34)] = I_TABLE
    objetos_bajos[idx(7, 34)] = I_CHAIR
    objetos_bajos[idx(5, 36)] = I_FIREPLACE
    objetos_bajos[idx(13, 33)] = P_CRATES

    # 5.6 CASA 2 - Sur (x:20..28, y:31..37)
    place_building(
        20, 31, 9, 7,
        T_FLR_CLUB, A_WHITE, A_WHITE_L, A_WHITE_R, A_WHITE_WIN_N,
        A_RF_TERRA, A_RF_TERRA_TOP, A_RF_TERRA_BOT,
        "north",
    )
    objetos_bajos[idx(21, 32)] = I_BED
    objetos_bajos[idx(22, 32)] = I_NIGHTSTAND
    objetos_bajos[idx(27, 32)] = I_SHELF_JARS
    objetos_bajos[idx(24, 34)] = I_TABLE_ROUND
    objetos_bajos[idx(25, 34)] = I_CHAIR
    objetos_bajos[idx(21, 36)] = I_SACKS
    objetos_bajos[idx(20, 30)] = P_FLOWERBED
    objetos_bajos[idx(28, 30)] = P_FLOWERBED

    # 5.7 CASA 3 - Este (x:31..38, y:31..37)
    place_building(
        31, 31, 8, 7,
        T_FLR_ALMACEN, A_BRICK, A_BRICK_L, A_BRICK_R, A_BRICK_WIN_N,
        A_RF_ZINC, A_RF_ZINC_TOP, A_RF_ZINC_BOT,
        "north",
    )
    objetos_bajos[idx(32, 32)] = I_BED
    objetos_bajos[idx(33, 32)] = I_NIGHTSTAND
    objetos_bajos[idx(37, 32)] = I_WORKBENCH
    objetos_bajos[idx(34, 34)] = I_TABLE
    objetos_bajos[idx(32, 36)] = I_FIREPLACE
    objetos_bajos[idx(30, 33)] = P_FIREWOOD
    objetos_bajos[idx(30, 34)] = P_HAY if "P_HAY" in globals() else I_HAY

    # 6. CEMENTERIO (x:40..53, y:16..25)
    fill_rect(suelo, 40, 16, 14, 10, T_GRAVEL)
    for tx in range(40, 54):
        colisiones[idx(tx, 16)] = P_FENCE_H
        colisiones[idx(tx, 25)] = P_FENCE_H
    for ty in range(16, 26):
        colisiones[idx(40, ty)] = P_FENCE_V
        colisiones[idx(53, ty)] = P_FENCE_V
    for cx, cy in [(40, 16), (53, 16), (40, 25), (53, 25)]:
        colisiones[idx(cx, cy)] = P_FENCE_PILLAR

    # Porton abierto oeste con faroles y umbral claro
    colisiones[idx(40, 20)] = 0
    colisiones[idx(40, 21)] = 0
    objetos_bajos[idx(40, 20)] = P_DOORMAT_W
    objetos_bajos[idx(40, 21)] = P_DOORMAT_W
    suelo[idx(39, 20)] = T_PLAZA
    suelo[idx(39, 21)] = T_PLAZA
    objetos_altos[idx(39, 19)] = P_LAMP_NIGHT
    objetos_altos[idx(39, 22)] = P_LAMP_NIGHT

    # Tumbas variadas (cruces, monolitos y panteones chicos)
    graves = [
        (43, 18, P_GRAVE_CROSS), (45, 18, P_GRAVE_STONE), (49, 18, P_GRAVE_CRYPT), (51, 18, P_GRAVE_CROSS),
        (43, 23, P_GRAVE_STONE), (45, 23, P_GRAVE_CRYPT), (49, 23, P_GRAVE_CROSS), (51, 23, P_GRAVE_STONE),
    ]
    for gx, gy, ggid in graves:
        objetos_bajos[idx(gx, gy)] = ggid

    # Pedestal del altar ritual Umbanda (coincide con ritual_altar en 47,20)
    objetos_bajos[idx(47, 20)] = P_ALTAR_PEDESTAL

    # Cipreses altos en las 4 esquinas del cementerio
    for cx, cy in [(41, 18), (52, 18), (41, 24), (52, 24)]:
        objetos_bajos[idx(cx, cy)] = P_CYPRESS_BOT
        objetos_altos[idx(cx, cy - 1)] = P_CYPRESS_TOP

    # 7. CANCHA DE RUGBY (x:41..53, y:30..39)
    fill_rect(suelo, 41, 30, 13, 10, T_RUGBY)
    for tx in range(42, 53):
        suelo[idx(tx, 31)] = T_RUGBY_H
        suelo[idx(tx, 38)] = T_RUGBY_H
    for ty in range(31, 39):
        suelo[idx(42, ty)] = T_RUGBY_V
        suelo[idx(47, ty)] = T_RUGBY_V
        suelo[idx(52, ty)] = T_RUGBY_V
    suelo[idx(47, 34)] = T_RUGBY_CENTER
    suelo[idx(43, 34)] = T_RUGBY_INGOAL
    suelo[idx(51, 34)] = T_RUGBY_INGOAL
    # Arcos en H de rugby (base + poste superior)
    for px in (42, 52):
        objetos_bajos[idx(px, 35)] = P_RUGBY_POST_BOT
        objetos_altos[idx(px, 34)] = P_RUGBY_POST_TOP
    # Bancos de suplentes en lateral norte de la cancha
    objetos_bajos[idx(44, 30)] = P_RUGBY_BENCH
    objetos_bajos[idx(49, 30)] = P_RUGBY_BENCH

    # 8. ARBOLADO LITORALEÑO 64x64 (Lapachos rosados, dorados y arboles de plaza)
    def place_big_tree(tx: int, ty: int, kind: str):
        # tx, ty es la esquina inferior izquierda del arbol 2x2 (base solida en tx..tx+1, ty; copa en ty-1)
        if kind == "pink":
            tl, tr, bl, br = P_LAPACHO_PINK_TL, P_LAPACHO_PINK_TR, P_LAPACHO_PINK_BL, P_LAPACHO_PINK_BR
        elif kind == "gold":
            tl, tr, bl, br = P_LAPACHO_GOLD_TL, P_LAPACHO_GOLD_TR, P_LAPACHO_GOLD_BL, P_LAPACHO_GOLD_BR
        else:
            tl, tr, bl, br = P_TREE_GREEN_TL, P_TREE_GREEN_TR, P_TREE_GREEN_BL, P_TREE_GREEN_BR
        # Solo bloqueamos la base del tronco (tx, ty) para no obstaculizar veredas ni spawns
        colisiones[idx(tx, ty)] = bl
        objetos_bajos[idx(tx + 1, ty)] = br
        objetos_altos[idx(tx, ty - 1)] = tl
        objetos_altos[idx(tx + 1, ty - 1)] = tr

    big_trees = [
        (14, 6, "pink"),
        (19, 6, "gold"),
        (33, 6, "pink"),
        (38, 6, "green"),
        (14, 17, "gold"),
        (38, 17, "pink"),
        (14, 34, "green"),
        (39, 34, "gold"),
        (2,  8, "pink"),
        (52, 8, "gold"),
        (2,  37, "green"),
        (52, 27, "pink"),
    ]
    for tx, ty, kind in big_trees:
        place_big_tree(tx, ty, kind)

    # Arbustos y canteros decorativos en esquinas tranquilas
    for bx, by in [(2, 19), (2, 22), (14, 11), (19, 11), (34, 11), (39, 11), (14, 30), (19, 38), (39, 38)]:
        if colisiones[idx(bx, by)] == 0:
            objetos_bajos[idx(bx, by)] = P_BUSH

    # 9. CAPAS DE OBJETOS: ZONAS (10 oficiales) y SPAWNS (16 night + 15 plaza + 1 altar + 10 tasks)
    next_obj_id = 1

    def make_zone(zone_id: str, tx: int, ty: int, tw: int, th: int) -> dict:
        nonlocal next_obj_id
        obj = {
            "id": next_obj_id,
            "name": zone_id,
            "type": "zone",
            "x": tx * TILE_SIZE,
            "y": ty * TILE_SIZE,
            "width": tw * TILE_SIZE,
            "height": th * TILE_SIZE,
            "properties": [{"name": "zone_id", "type": "string", "value": zone_id}],
        }
        next_obj_id += 1
        return obj

    zone_objects = [
        make_zone("plaza", 19, 16, 16, 10),
        make_zone("municipio", 4, 3, 10, 8),
        make_zone("iglesia", 21, 2, 12, 9),
        make_zone("comisaria", 40, 3, 11, 8),
        make_zone("bar", 4, 17, 10, 8),
        make_zone("cementerio", 40, 16, 14, 10),
        make_zone("cancha_rugby", 41, 30, 13, 10),
        make_zone("casa_1", 4, 31, 9, 7),
        make_zone("casa_2", 20, 31, 9, 7),
        make_zone("casa_3", 31, 31, 8, 7),
    ]

    def make_spawn(s_type: str, tx: int, ty: int, name: str, extra_props=None) -> dict:
        nonlocal next_obj_id
        props = [{"name": "type", "type": "string", "value": s_type}]
        if extra_props:
            props.extend(extra_props)
        obj = {
            "id": next_obj_id,
            "name": name,
            "type": s_type,
            "point": True,
            "x": tx * TILE_SIZE + TILE_SIZE // 2,
            "y": ty * TILE_SIZE + TILE_SIZE // 2,
            "width": 0,
            "height": 0,
            "properties": props,
        }
        next_obj_id += 1
        return obj

    night_spawn_coords = [
        (2, 14), (10, 14), (26, 14), (36, 14), (50, 14),
        (17, 4), (36, 4), (17, 21), (36, 21), (2, 27),
        (12, 27), (26, 27), (37, 27), (50, 27), (17, 36), (47, 35),
    ]
    spawn_objects = [
        make_spawn("night_spawn", tx, ty, f"night_spawn_{i + 1}")
        for i, (tx, ty) in enumerate(night_spawn_coords)
    ]

    # 15 puntos plaza_gather en circulo alrededor de la fuente (27, 21)
    cx_px = 27 * TILE_SIZE
    cy_px = 21 * TILE_SIZE
    rad_px = 3.1 * TILE_SIZE
    for i in range(15):
        ang = (i / 15.0) * math.pi * 2.0 - math.pi / 2.0
        spawn_objects.append({
            "id": next_obj_id,
            "name": f"plaza_gather_{i + 1}",
            "type": "plaza_gather",
            "point": True,
            "x": round(cx_px + math.cos(ang) * rad_px),
            "y": round(cy_px + math.sin(ang) * rad_px),
            "width": 0,
            "height": 0,
            "properties": [{"name": "type", "type": "string", "value": "plaza_gather"}],
        })
        next_obj_id += 1

    # Altar Umbanda dentro del cementerio
    spawn_objects.append(make_spawn("ritual_altar", 47, 20, "ritual_altar"))

    # 10 task_points en edificios y zonas
    task_specs = [
        (8, 7, "revisar_actas_municipio", "Revisar actas en el Municipio"),
        (26, 7, "encender_cirios_iglesia", "Encender cirios en la Iglesia"),
        (9, 20, "cerrar_barriles_bar", "Asegurar barriles en el Bar"),
        (8, 35, "trabar_postigos_casa1", "Trabar postigos en Casa Oeste"),
        (24, 35, "revisar_farol_casa2", "Revisar farol en Casa Sur"),
        (35, 35, "juntar_lena_casa3", "Juntar leña en Casa del Este"),
        (47, 33, "ordenar_pelotas_rugby", "Guardar pelotas en Cancha de Rugby"),
        (24, 17, "limpiar_farol_plaza", "Revisar faroles en la Plaza"),
        (43, 21, "dejar_flores_cementerio", "Dejar flores en el Cementerio"),
        (17, 14, "revisar_bomba_agua", "Revisar bomba de agua en la esquina"),
    ]
    for tx, ty, tid, label in task_specs:
        spawn_objects.append(
            make_spawn("task_point", tx, ty, label, [{"name": "task_id", "type": "string", "value": tid}])
        )

    # 10. Propiedades explicitas de tiles: collides:true para TODOS los GIDs usados en colisiones + is_lamp:true
    colliding_gids = sorted({g for g in colisiones if g > 0})
    lamp_gids = {B_LAMP_TOP, P_LAMP_NIGHT, P_LAMP_WALL}

    tile_props_map: dict[int, list[dict]] = {}
    for g in colliding_gids:
        tile_props_map.setdefault(g - 1, []).append({"name": "collides", "type": "bool", "value": True})
    for g in sorted(lamp_gids):
        tile_props_map.setdefault(g - 1, []).append({"name": "is_lamp", "type": "bool", "value": True})

    tile_properties = [
        {"id": tid, "properties": props}
        for tid, props in sorted(tile_props_map.items())
    ]

    # Sanity check: ningun spawn ni task_point puede caer sobre un tile solido!
    for sp in spawn_objects:
        stx = int(sp["x"] // TILE_SIZE)
        sty = int(sp["y"] // TILE_SIZE)
        assert colisiones[idx(stx, sty)] == 0, f"Spawn {sp['name']} at ({stx},{sty}) collides with GID {colisiones[idx(stx, sty)]}!"

    return {
        "compressionlevel": -1,
        "height": MAP_H,
        "width": MAP_W,
        "infinite": False,
        "orientation": "orthogonal",
        "renderorder": "right-down",
        "tiledversion": "1.11.0",
        "tileheight": TILE_SIZE,
        "tilewidth": TILE_SIZE,
        "type": "map",
        "version": "1.10",
        "nextlayerid": 8,
        "nextobjectid": next_obj_id,
        "tilesets": [
            {
                "columns": 8,
                "firstgid": 1,
                "image": "tileset_san_jaime.png",
                "imageheight": atlas_h,
                "imagewidth": atlas_w,
                "margin": 0,
                "name": "tileset_san_jaime",
                "spacing": 0,
                "tilecount": tile_count,
                "tileheight": TILE_SIZE,
                "tilewidth": TILE_SIZE,
                "tiles": tile_properties,
            }
        ],
        "layers": [
            {
                "id": 1, "name": "suelo", "type": "tilelayer",
                "width": MAP_W, "height": MAP_H, "x": 0, "y": 0,
                "opacity": 1, "visible": True, "data": suelo,
            },
            {
                "id": 2, "name": "objetos_bajos", "type": "tilelayer",
                "width": MAP_W, "height": MAP_H, "x": 0, "y": 0,
                "opacity": 1, "visible": True, "data": objetos_bajos,
            },
            {
                "id": 3, "name": "colisiones", "type": "tilelayer",
                "width": MAP_W, "height": MAP_H, "x": 0, "y": 0,
                "opacity": 1, "visible": True, "data": colisiones,
            },
            {
                "id": 4, "name": "objetos_altos", "type": "tilelayer",
                "width": MAP_W, "height": MAP_H, "x": 0, "y": 0,
                "opacity": 1, "visible": True, "data": objetos_altos,
            },
            {
                "id": 5, "name": "techos", "type": "tilelayer",
                "width": MAP_W, "height": MAP_H, "x": 0, "y": 0,
                "opacity": 1, "visible": True, "data": techos,
            },
            {
                "id": 6, "name": "zonas", "type": "objectgroup",
                "x": 0, "y": 0, "opacity": 1, "visible": True,
                "draworder": "topdown", "objects": zone_objects,
            },
            {
                "id": 7, "name": "spawns", "type": "objectgroup",
                "x": 0, "y": 0, "opacity": 1, "visible": True,
                "draworder": "topdown", "objects": spawn_objects,
            },
        ],
    }


def main():
    w, h, count = build_master_atlas()
    map_json = build_san_jaime_map(w, h, count)
    out_json = MAPS_DIR / "san_jaime.json"
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(map_json, f, ensure_ascii=False, separators=(",", ":"))
    # Guardar tambien copia legible en art-source/maps/san_jaime.json para editar en Tiled
    with open(ART_MAPS_DIR / "san_jaime.json", "w", encoding="utf-8") as f:
        json.dump(map_json, f, ensure_ascii=False, indent=2)
    print(f"OK map: {out_json} ({MAP_W}x{MAP_H} tiles, {len(map_json['layers'])} layers, "
          f"{len(map_json['layers'][5]['objects'])} zones, {len(map_json['layers'][6]['objects'])} spawns)")


if __name__ == "__main__":
    main()
