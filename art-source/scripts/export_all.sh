#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CHAR_SRC_DIR="$ROOT_DIR/art-source/chars"
VFX_SRC_DIR="$ROOT_DIR/art-source/vfx"
MAP_SRC_DIR="$ROOT_DIR/art-source/maps"
CHAR_OUT_DIR="$ROOT_DIR/public/assets/sprites/chars"
VFX_OUT_DIR="$ROOT_DIR/public/assets/sprites/vfx"
MAP_OUT_DIR="$ROOT_DIR/public/assets/maps"

mkdir -p "$CHAR_OUT_DIR" "$VFX_OUT_DIR" "$MAP_OUT_DIR"

export_one() {
  local src="$1"
  local out_dir="$2"
  local base
  base="$(basename "$src" .aseprite)"

  echo "Exportando $base..."
  aseprite -b "$src" \
    --sheet "$out_dir/$base.png" \
    --data "$out_dir/$base.json" \
    --format json-array \
    --list-tags \
    --sheet-type packed \
    --trim
}

shopt -s nullglob

for f in "$CHAR_SRC_DIR"/*.aseprite; do
  base="$(basename "$f")"
  if [[ "$base" == _* ]]; then
    continue
  fi
  export_one "$f" "$CHAR_OUT_DIR"
done

for f in "$VFX_SRC_DIR"/*.aseprite; do
  base="$(basename "$f")"
  if [[ "$base" == _* ]]; then
    continue
  fi
  export_one "$f" "$VFX_OUT_DIR"
done

for f in "$VFX_SRC_DIR/static"/*.aseprite; do
  base="$(basename "$f" .aseprite)"
  if [[ "$base" == _* ]]; then
    continue
  fi
  echo "Exportando static vfx $base..."
  aseprite -b "$f" --save-as "$VFX_OUT_DIR/$base.png"
done

for f in "$MAP_SRC_DIR"/*.aseprite; do
  base="$(basename "$f" .aseprite)"
  if [[ "$base" == _* ]]; then
    continue
  fi
  echo "Exportando tileset $base..."
  aseprite -b "$f" --save-as "$MAP_OUT_DIR/$base.png"
done

mkdir -p "$MAP_OUT_DIR/sheets"
for f in "$MAP_SRC_DIR/sheets"/*.aseprite; do
  base="$(basename "$f" .aseprite)"
  if [[ "$base" == _* ]]; then
    continue
  fi
  echo "Exportando modular sheet $base..."
  aseprite -b "$f" --save-as "$MAP_OUT_DIR/sheets/$base.png"
done

if [[ -f "$ROOT_DIR/art-source/scripts/build_map_san_jaime.py" ]]; then
  echo "Ensamblando atlas maestro y mapa san_jaime.json..."
  python3 "$ROOT_DIR/art-source/scripts/build_map_san_jaime.py"
fi

UI_SRC_DIR="$ROOT_DIR/art-source/ui"
UI_OUT_DIR="$ROOT_DIR/public/assets/ui"
mkdir -p "$UI_OUT_DIR"

for f in "$UI_SRC_DIR/static"/*.aseprite; do
  base="$(basename "$f" .aseprite)"
  if [[ "$base" == _* ]]; then
    continue
  fi
  echo "Exportando UI static $base..."
  aseprite -b "$f" --save-as "$UI_OUT_DIR/$base.png"
done

for f in "$UI_SRC_DIR/sheets"/*.aseprite; do
  base="$(basename "$f")"
  if [[ "$base" == _* ]]; then
    continue
  fi
  export_one "$f" "$UI_OUT_DIR"
done

echo "Exportacion completa."
