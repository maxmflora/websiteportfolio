#!/usr/bin/env bash
# Turn one source video into everything the home page needs.
#
#   npm run encode -- <source-file> <slug> [preview-start-seconds] [preview-length-seconds]
#
# Example:
#   npm run encode -- ~/Downloads/arizona_final.mov og-spice-arizona 42 10
#
# Writes to public/media/<slug>/:
#   full.mp4 + full.webm        featured-stage playback (1080p max, with audio)
#   preview.mp4 + preview.webm  short, silent, small loop for the thumbnail rail
#   poster.jpg                  first frame shown before anything plays
set -euo pipefail

SRC="${1:?source file required}"
SLUG="${2:?slug required (e.g. og-spice-arizona)}"
START="${3:-0}"
LEN="${4:-10}"
OUT="public/media/${SLUG}"
mkdir -p "$OUT"

SCALE_FULL="scale='min(1920,iw)':-2"
SCALE_PREV="scale=480:-2"

echo "→ full.mp4"
ffmpeg -y -loglevel error -i "$SRC" -vf "$SCALE_FULL" -c:v libx264 -crf 23 -preset slow \
  -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$OUT/full.mp4"

echo "→ full.webm"
ffmpeg -y -loglevel error -i "$SRC" -vf "$SCALE_FULL" -c:v libvpx-vp9 -crf 34 -b:v 0 \
  -row-mt 1 -c:a libopus -b:a 96k "$OUT/full.webm"

echo "→ preview.mp4"
ffmpeg -y -loglevel error -ss "$START" -t "$LEN" -i "$SRC" -vf "$SCALE_PREV" -an \
  -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -movflags +faststart "$OUT/preview.mp4"

echo "→ preview.webm"
ffmpeg -y -loglevel error -ss "$START" -t "$LEN" -i "$SRC" -vf "$SCALE_PREV" -an \
  -c:v libvpx-vp9 -crf 40 -b:v 0 -row-mt 1 "$OUT/preview.webm"

echo "→ poster.jpg"
ffmpeg -y -loglevel error -ss "$START" -i "$SRC" -frames:v 1 -vf "scale='min(1920,iw)':-2" -q:v 3 "$OUT/poster.jpg"

du -h "$OUT"/*
echo "Done. Paths in src/data/home.json should point at /media/${SLUG}/…"
