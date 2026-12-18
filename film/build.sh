#!/usr/bin/env bash
# Rebuild the LastMile film. Usage: film/build.sh   (needs ffmpeg and: pip install -r film/requirements.txt)
set -euo pipefail
cd "$(dirname "$0")"
PY=${PYTHON:-python3}
WORK=${WORK:-$(mktemp -d)}
OUT=../media
mkdir -p "$OUT"

$PY film.py "$WORK/picture.mp4"                      # 1920x1080, 60 fps, silent
$PY score.py "$WORK/score.wav"                       # synthesized score at -15 LUFS
ffmpeg -y -loglevel error -i "$WORK/picture.mp4" -i "$WORK/score.wav" -c:v copy \
       -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT/lastmile-film.mp4"
$PY film.py --still 1409 "$OUT/lastmile-film-poster.png"
ffmpeg -y -loglevel error -i "$WORK/picture.mp4" -filter_complex \
       "fps=12.5,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" \
       "$OUT/lastmile-film.gif"
ls -l "$OUT"
