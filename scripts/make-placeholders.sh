#!/usr/bin/env bash
# Generates clearly-labelled PLACEHOLDER media so the site runs before real files arrive.
# Safe to delete once real clips/images are in public/media/.
set -euo pipefail
FONT_SERIF="${FONT_SERIF:-/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf}"
FONT_SANS="${FONT_SANS:-/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf}"

clip () {
  local slug="$1" title="$2" c0="$3" c1="$4"
  local out="public/media/$slug" tmp
  mkdir -p "$out"; tmp="$(mktemp -d)"
  ffmpeg -y -loglevel error -f lavfi -i "gradients=s=1280x720:c0=${c0}:c1=${c1}:x0=0:y0=0:x1=1280:y1=720:speed=0.015:d=12,format=yuv420p" \
    -vf "noise=alls=8:allf=t,drawtext=fontfile=${FONT_SANS}:text='PLACEHOLDER':fontcolor=white@0.55:fontsize=22:x=60:y=60,\
drawtext=fontfile=${FONT_SERIF}:text='${title}':fontcolor=white@0.92:fontsize=54:x=60:y=h-150,\
drawtext=fontfile=${FONT_SANS}:text='${slug}':fontcolor=white@0.6:fontsize=24:x=60:y=h-80" \
    -c:v libx264 -crf 26 -pix_fmt yuv420p -movflags +faststart "$tmp/src.mp4"
  cp "$tmp/src.mp4" "$out/full.mp4"
  ffmpeg -y -loglevel error -i "$tmp/src.mp4" -c:v libvpx-vp9 -crf 40 -b:v 0 -row-mt 1 "$out/full.webm"
  ffmpeg -y -loglevel error -t 8 -i "$tmp/src.mp4" -vf scale=480:-2 -an -c:v libx264 -crf 30 -pix_fmt yuv420p -movflags +faststart "$out/preview.mp4"
  ffmpeg -y -loglevel error -t 8 -i "$tmp/src.mp4" -vf scale=480:-2 -an -c:v libvpx-vp9 -crf 42 -b:v 0 "$out/preview.webm"
  ffmpeg -y -loglevel error -ss 1 -i "$tmp/src.mp4" -frames:v 1 -q:v 4 "$out/poster.jpg"
  rm -rf "$tmp"; echo "✓ $slug"
}

still () {
  local file="$1" size="$2" title="$3" c0="$4" c1="$5"
  ffmpeg -y -loglevel error -f lavfi -i "gradients=s=${size}:c0=${c0}:c1=${c1}:x0=0:y0=0:x1=0:y1=1600:d=1" -frames:v 1 \
    -vf "noise=alls=10,drawtext=fontfile=${FONT_SANS}:text='PLACEHOLDER':fontcolor=white@0.55:fontsize=26:x=50:y=50,\
drawtext=fontfile=${FONT_SERIF}:text='${title}':fontcolor=white@0.92:fontsize=64:x=50:y=120" -q:v 4 "public/media/$file"
  echo "✓ $file"
}

clip og-spice-arizona         "OG Spice Guy - Arizona"   0x7a2a12 0x1a0d08
clip talk-with-turek-comedian "Talk with Turek"          0x2b3550 0x0e0f16
clip einsteins-suite-trailer  "Einstein\\'s Suite"       0x3d2f52 0x110d18
clip og-spice-emmy            "OG Spice Guy - Emmy"      0x8a6420 0x1a140a
still mojo-man-poster.jpg 1000x1500 "Mojo Man"   0x5a1d1d 0x120808
still banjo.jpg           1000x1250 "Max + Banjo" 0x3b3a2a 0x0f0e0a

# Open Graph card
ffmpeg -y -loglevel error -f lavfi -i "color=c=0x0f0e0d:s=1200x630:d=1" -frames:v 1 \
  -vf "drawtext=fontfile=${FONT_SERIF}:text='Max Flora':fontcolor=0xf1ece4:fontsize=96:x=90:y=230,\
drawtext=fontfile=${FONT_SANS}:text='CREATIVE PRODUCER':fontcolor=0xd9733b:fontsize=34:x=96:y=360" -q:v 3 public/og-image.jpg
echo "✓ og-image.jpg"
