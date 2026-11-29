#!/bin/sh
# Build the Short:  LIB=<Lemo-Opuscar library> sh concept-videos/shorts/film/build.sh
#   voice (Kokoro, offline; only lines without a clip) -> speech check (word timings) -> events -> picture
#   (1080x1920, 30 fps) -> score + foley + mix -> master (-14 LUFS) -> subtitles (.srt) -> contact sheet and stills
# Needs: the library's .venv with the voice tier, its Kokoro model, the VCSL samples, ffmpeg 7+ first on PATH, and a
# headless Chromium (PLAYWRIGHT_CHROME=/path/to/chrome-headless-shell if playwright's own is not installed).
set -e
FILM=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$FILM/.." && pwd); NAME=below-the-waterline-short
[ -n "$LIB" ] && [ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
export LIB LEMO_FETCH=0
PY="$LIB/.venv/bin/python"; SZ=1080x1920
OUT="$ROOT/out"; mkdir -p "$OUT/srt" "$OUT/sheets" "$OUT/stills" "$FILM/out"
cd "$LIB"
need=$("$PY" -c "import json,os,sys;L=json.load(open(sys.argv[1]+'/vo/lines.json'));print(sum(not os.path.exists(sys.argv[1]+'/vo/'+l['id']+'.wav') for l in L))" "$FILM")
if [ "$need" != 0 ]; then "$PY" core/tts/tts.py "$FILM/vo/lines.json" "$FILM/vo"; WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$FILM/vo/lines.json" "$FILM/vo" --lang en; fi
node core/render/events.mjs "$FILM" --size $SZ --out "$FILM/out/events.json"
node core/render/video.mjs "$FILM" --size $SZ --fps 30 --workers "${WORKERS:-3}" --out "$FILM/out/video.mp4"
"$PY" "$FILM/engine/mix.py" "$FILM"
sh core/render/mux.sh "$FILM/out/video.mp4" "$FILM/out/mix.wav" "$OUT/$NAME.mp4" 30 1
"$PY" core/render/srt.py "$FILM/out/cues.json" "$OUT/srt/$NAME.srt"
# contact sheet (12 frames) and four full-size stills
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$NAME.mp4")
mkdir -p "$FILM/out/sheet"; rm -f "$FILM/out/sheet/"*.png
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  T=$(awk -v d="$D" -v i="$i" 'BEGIN{printf "%05.2f", d*(i-0.5)/12}')
  ffmpeg -v error -y -ss "$T" -i "$OUT/$NAME.mp4" -frames:v 1 "$FILM/out/sheet/f$T.png"
done
"$PY" core/render/sheet.py "$OUT/sheets/$NAME.png" "$FILM/out/sheet/"f*.png --cols 6 --w 300
for T in ${STILLS:-1.2 11.6 15.9 25.8}; do ffmpeg -v error -y -ss "$T" -i "$OUT/$NAME.mp4" -frames:v 1 -q:v 3 "$OUT/stills/$NAME-$T.jpg"; done
echo "done: $OUT/$NAME.mp4"
