#!/bin/sh
# Build one Scale Zoom film:  LIB=<Lemo-Opuscar library> sh engine/build.sh <film folder> <output name>
#   voice (Kokoro, offline; only lines without a clip) -> speech check -> events -> picture (1080x1350, 30 fps)
#   -> score + foley + mix -> master (-14 LUFS) -> subtitles (.srt) -> reading-time check -> contact sheet
# Needs: the library's .venv with the voice tier (setup.sh deps voice), its Kokoro model, the VCSL samples
# (sh tools/fetch.sh instruments vcsl), and ffmpeg 7+ first on PATH.
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
FILM=$(cd "$1" && pwd); NAME=$2
[ -n "$LIB" ] && [ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
export LIB LEMO_FETCH=0
PY="$LIB/.venv/bin/python"
OUT="$ROOT/out"; mkdir -p "$OUT/srt" "$OUT/sheets" "$FILM/out"
cd "$LIB"

# voice: one clip per line of vo/lines.json (delete a clip to make it again), then the speech-to-text check
need=$("$PY" -c "import json,os,sys;L=json.load(open(sys.argv[1]+'/vo/lines.json'));print(sum(not os.path.exists(sys.argv[1]+'/vo/'+l['id']+'.wav') for l in L))" "$FILM")
[ "$need" = 0 ] || "$PY" core/tts/tts.py "$FILM/vo/lines.json" "$FILM/vo"
WHISPER_MODEL=${WHISPER_MODEL:-small.en} "$PY" core/tts/asr_check.py "$FILM/vo/lines.json" "$FILM/vo" --lang en

# picture, sound, master
node core/render/events.mjs "$FILM" --size 1080x1350 --out "$FILM/out/events.json"
node core/render/video.mjs "$FILM" --size 1080x1350 --fps 30 --workers "${WORKERS:-3}" --out "$FILM/out/video.mp4"
"$PY" "$ROOT/engine/mix.py" "$FILM"
sh core/render/mux.sh "$FILM/out/video.mp4" "$FILM/out/mix.wav" "$OUT/$NAME.mp4" 30 0
"$PY" core/render/srt.py "$FILM/out/cues.json" "$OUT/srt/$NAME.srt"

# checks: reading time of the on-screen labels (subtitles are timed by the .srt), and a contact sheet of 9 frames
node core/render/readcheck.mjs "$FILM" --size 1080x1350 > "$FILM/out/readcheck.txt" && echo "readcheck ok" || echo "readcheck: see $FILM/out/readcheck.txt"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$NAME.mp4")
mkdir -p "$FILM/out/sheet"; rm -f "$FILM/out/sheet/"*.png
for i in 1 2 3 4 5 6 7 8 9; do
  T=$(awk -v d="$D" -v i="$i" 'BEGIN{printf "%.2f", d*(i-0.5)/9}')
  ffmpeg -v error -y -ss "$T" -i "$OUT/$NAME.mp4" -frames:v 1 "$FILM/out/sheet/f$i-t$T.png"
done
"$PY" core/render/sheet.py "$OUT/sheets/$NAME.png" "$FILM/out/sheet/"f*.png --cols 3 --w 480
echo "done: $OUT/$NAME.mp4"
