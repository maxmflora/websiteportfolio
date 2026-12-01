#!/usr/bin/env bash
# Turn one source video into everything the home page needs.
#
#   npm run encode -- <source-file> <slug> [preview-start-seconds] [preview-length-seconds|full]
#
# Examples:
#   npm run encode -- ~/Downloads/arizona_final.mov og-spice-arizona          # preview loops the whole clip
#   npm run encode -- ~/Downloads/long_episode.mov og-spice-arizona 42 10     # 10 s preview from 0:42
#
# Writes to public/media/<slug>/:
#   full.mp4 + full.webm        featured-stage playback (1080p max, bitrate-capped, with audio)
#   preview.mp4 + preview.webm  silent, small (480px) loop for the thumbnail rail
#   poster.jpg                  first frame shown before anything plays
set -euo pipefail

SRC="${1:?source file required}"
SLUG="${2:?slug required (e.g. og-spice-arizona)}"
START="${3:-0}"
LEN="${4:-full}"
OUT="public/media/${SLUG}"
mkdir -p "$OUT"

SCALE_FULL="scale='min(1920,iw)':-2"
SCALE_PREV="scale=480:-2"
TRIM=(-ss "$START")
[ "$LEN" != "full" ] && TRIM+=(-t "$LEN")
VP9_SPEED=(-deadline good -cpu-used 2)

echo "→ full.mp4"
ffmpeg -y -loglevel error -i "$SRC" -vf "$SCALE_FULL" -c:v libx264 -crf 23 -maxrate 3500k -bufsize 7000k -preset slow \
  -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$OUT/full.mp4"

echo "→ full.webm"
ffmpeg -y -loglevel error -i "$SRC" -vf "$SCALE_FULL" -c:v libvpx-vp9 -crf 34 -b:v 2500k "${VP9_SPEED[@]}" \
  -row-mt 1 -c:a libopus -b:a 96k "$OUT/full.webm"

echo "→ preview.mp4"
ffmpeg -y -loglevel error "${TRIM[@]}" -i "$SRC" -vf "$SCALE_PREV" -an \
  -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -movflags +faststart "$OUT/preview.mp4"

echo "→ preview.webm"
ffmpeg -y -loglevel error "${TRIM[@]}" -i "$SRC" -vf "$SCALE_PREV" -an \
  -c:v libvpx-vp9 -crf 40 -b:v 0 "${VP9_SPEED[@]}" -row-mt 1 "$OUT/preview.webm"

echo "→ poster.jpg"
POSTER_AT="${POSTER_AT:-$START}"   # override with POSTER_AT=3.5 npm run encode -- …
ffmpeg -y -loglevel error -ss "$POSTER_AT" -i "$SRC" -frames:v 1 -vf "scale='min(1280,iw)':-2" -q:v 5 "$OUT/poster.jpg"

du -h "$OUT"/*
echo "Done. Paths in src/data/home.json should point at /media/${SLUG}/…"
