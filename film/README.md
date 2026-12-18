# LastMile explainer film

A 23.5 second film that asks one question: 16 hubs, one van, which order?

## Rebuild

```sh
pip install -r film/requirements.txt    # numpy, skia-python
film/build.sh                           # needs ffmpeg on the PATH
```

The script writes three files into `media/`:

- `lastmile-film.mp4`: 1920x1080, 60 fps, H.264, stereo AAC.
- `lastmile-film.gif`: silent preview, 720 px wide, 12.5 fps.
- `lastmile-film-poster.png`: the last frame.

On a Linux server without a desktop, `skia-python` also needs `libEGL` (`sudo apt install libegl1`).

## Files

- `film.py`: the picture. It holds the data, the timeline (in frames) and the drawing code.
- `score.py`: the score and the effects. It reads the cue times from `film.py`.
- `build.sh`: render, mix, poster and GIF.
- `fonts/`: the typeface and its licence.

## Where the numbers come from

- Hub positions come from `data/india_hubs.txt`. The map uses x = longitude x cos(21 degrees), y = -latitude.
- Distances use the same haversine formula as `src/graph.c`.
- The tour orders are the output of `./lastmile data/india_hubs.txt --start Nagpur`.
- `film.py` contains the same Kruskal and 2-opt loops as the C code. Thus each tree edge and each 2-opt step on screen is a real step.
- `film.py` stops with an assert error if a length does not agree with these values: 5,815.8, 9,760.3, 9,208.6 and 7,429.8 km.
- The 2-opt steps are 9,209, 8,847, 8,608, 8,232, 8,055 and 7,430 km. Between two steps, the counter shows interpolated values.
- 653,837,184,000 is 15! / 2. The counter before it shows (n - 1)! / 2 for n = 3 to 16.

## Credits

- Typeface: Overpass, copyright 2021 The Overpass Project Authors. Licence: SIL Open Font License 1.1 (`fonts/OFL.txt`). Source: the `ofl/overpass` folder of github.com/google/fonts.
- Sound: `score.py` synthesizes all the audio with numpy. The film uses no recording and no sample.
- Picture: `film.py` draws each frame with skia-python. The film uses no map outline and no third-party artwork.
- Method: the edit follows the Cinetic Studio skill (github.com/Leonxlnx/cinetic, MIT). This folder contains no code from that skill.
