#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CHAR_SRC_DIR="$ROOT_DIR/art-source/chars"
VFX_SRC_DIR="$ROOT_DIR/art-source/vfx"
CHAR_OUT_DIR="$ROOT_DIR/public/assets/sprites/chars"
VFX_OUT_DIR="$ROOT_DIR/public/assets/sprites/vfx"

mkdir -p "$CHAR_OUT_DIR" "$VFX_OUT_DIR"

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

echo "Exportacion completa."
