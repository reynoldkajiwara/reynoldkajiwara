#!/bin/sh
# Build one pathway film:  LIB=<Lemo-Opuscar library> sh concept-videos/pathways/build.sh <pathway-id>
#   voice (Kokoro, offline; only lines without a clip) -> speech check (word timings) -> events -> picture (1080x1920, 30 fps)
#   -> score + foley + mix -> master (-14 LUFS, CRF 19) -> delivery encode (two-pass H.264 under 8 MB, AAC 112k)
#   -> captions (.srt and .vtt) -> poster (JPEG) -> 12-frame contact sheet and three stills
# Needs: the library's .venv with the voice tier, its Kokoro model, the VCSL samples, ffmpeg 7+ first on PATH, and a headless Chromium.
set -e
ID="$1"; ROOT=$(cd "$(dirname "$0")" && pwd); FILM="$ROOT/films/$ID"
[ -n "$ID" ] && [ -f "$FILM/film.js" ] || { echo "usage: build.sh <pathway-id>  (a folder in films/)"; exit 1; }
[ -n "$LIB" ] && [ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
export LIB LEMO_FETCH=0
PY="$LIB/.venv/bin/python"; SZ=1080x1920; OUT="$ROOT/out"
mkdir -p "$OUT/srt" "$OUT/vtt" "$OUT/posters" "$OUT/sheets" "$OUT/stills" "$FILM/out"
[ -e "$FILM/kit" ] || ln -s ../../kit "$FILM/kit"
cd "$LIB"
need=$("$PY" -c "import json,os,sys;L=json.load(open(sys.argv[1]+'/vo/lines.json'));print(sum(not os.path.exists(sys.argv[1]+'/vo/'+l['id']+'.wav') for l in L))" "$FILM")
if [ "$need" != 0 ]; then "$PY" core/tts/tts.py "$FILM/vo/lines.json" "$FILM/vo"; WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$FILM/vo/lines.json" "$FILM/vo" --lang en || true; fi
node core/render/events.mjs "$FILM" --size $SZ --out "$FILM/out/events.json"
[ -n "$SKIP_VIDEO" ] || node core/render/video.mjs "$FILM" --size $SZ --fps 30 --workers "${WORKERS:-3}" --out "$FILM/out/video.mp4"
"$PY" "$ROOT/engine/mix.py" "$FILM"
sh core/render/mux.sh "$FILM/out/video.mp4" "$FILM/out/mix.wav" "$FILM/out/master.mp4" 30 0
# delivery encode: two-pass to a bitrate that keeps the file under 8 MB
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$FILM/out/master.mp4")
VB=$(awk -v d="$D" 'BEGIN{printf "%d", (7.4*8*1024*1024/d - 112000)/1000}')
cd "$FILM/out"
ffmpeg -v error -y -i master.mp4 -c:v libx264 -preset slow -tune animation -b:v ${VB}k -pass 1 -passlogfile x264 -an -f mp4 /dev/null
ffmpeg -v error -y -i master.mp4 -c:v libx264 -preset slow -tune animation -b:v ${VB}k -maxrate $((VB*2))k -bufsize $((VB*2))k -pass 2 -passlogfile x264 -pix_fmt yuv420p -c:a aac -b:a 112k -movflags +faststart "$OUT/$ID.mp4"
rm -f x264*.log x264*.mbtree
cd "$LIB"
"$PY" core/render/srt.py "$FILM/out/cues.json" "$OUT/srt/$ID.srt"
"$PY" -I "$ROOT/engine/vtt.py" "$FILM/out/cues.json" "$OUT/vtt/$ID.vtt"
# poster: the page draws its title over the chosen moment when opened with ?poster
PT=$("$PY" -c "import json;print(json.load(open('$FILM/poster.json'))['t'])")
node core/render/still.mjs "$FILM" "$PT" --q poster=1 --prefix poster_ --size $SZ --out "$FILM/out"
for Q in 6 8 10 12 14; do ffmpeg -v error -y -i "$FILM/out/poster_$PT.jpg" -q:v $Q "$OUT/posters/$ID.jpg"; [ "$(wc -c < "$OUT/posters/$ID.jpg")" -lt 200000 ] && break; done
# contact sheet (12 frames) and three full-size stills
mkdir -p "$FILM/out/sheet"; rm -f "$FILM/out/sheet/"*.png
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$ID.mp4")
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do T=$(awk -v d="$D" -v i="$i" 'BEGIN{printf "%05.2f", d*(i-0.5)/12}'); ffmpeg -v error -y -ss "$T" -i "$OUT/$ID.mp4" -frames:v 1 "$FILM/out/sheet/f$T.png"; done
"$PY" core/render/sheet.py "$OUT/sheets/$ID.png" "$FILM/out/sheet/"f*.png --cols 6 --w 300
for T in $("$PY" -c "import json;print(' '.join(map(str,json.load(open('$FILM/poster.json'))['stills'])))"); do ffmpeg -v error -y -ss "$T" -i "$OUT/$ID.mp4" -frames:v 1 -q:v 3 "$OUT/stills/$ID-$T.jpg"; done
ls -la "$OUT/$ID.mp4" "$OUT/posters/$ID.jpg"
