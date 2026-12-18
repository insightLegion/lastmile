#!/usr/bin/env python3
"""LastMile explainer film: score and effects.

    python score.py score.wav

Every sound is synthesized here with numpy. No recording or sample is used.
Each cue reads its time from the picture timeline in film.py, 120 beats a minute.
"""
import math, re, subprocess, sys, wave
import numpy as np
import film as F

SR = 48000
SECONDS = F.T_STOP / F.FPS
mix = np.zeros((int((SECONDS + 2) * SR), 2))
rng = np.random.default_rng(7)
sec = lambda frame: frame / F.FPS
hz = lambda semis: 293.66 * 2 ** (semis / 12)                 # semitones above D4
deg = lambda k: hz(12 * (k // 5) + (0, 2, 4, 7, 9)[k % 5])    # D major pentatonic
pan_of = lambda i: float(np.clip((F.P[i][0] - 960) / 960, -1, 1)) * 0.7
tt = lambda dur: np.arange(int(dur * SR)) / SR


def put(t, sig, amp=1.0, pan=0.0):
    i = int(round(t * SR))
    if i < 0:
        sig, i = sig[-i:], 0
    a = (pan + 1) * math.pi / 4                               # equal-power pan
    mix[i:i + len(sig), 0] += sig * amp * math.cos(a)
    mix[i:i + len(sig), 1] += sig * amp * math.sin(a)


def pluck(f, dur=0.6, decay=9.0):                             # a struck wooden bar
    t = tt(dur)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * decay)
            + 0.3 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * decay * 3.5)) * np.minimum(1, t / 0.003)


def thump(f0=120.0, f1=46.0, dur=0.3):                        # a soft low drum
    t = tt(dur)
    return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 32)) / SR) * np.exp(-t * 13)


def hiss(dur, lo, hi, env):                                   # band-limited noise, shaped
    n = int(dur * SR)
    spec = np.fft.rfft(rng.standard_normal(n))
    fr = np.fft.rfftfreq(n, 1 / SR)
    spec[(fr < lo) | (fr > hi)] = 0
    x = np.fft.irfft(spec, n)
    return x / np.abs(x).max() * env(np.linspace(0, 1, n))


def pad(notes, dur):                                          # slow, slightly detuned chord
    t = tt(dur + 0.9)
    x = sum(np.sin(2 * np.pi * hz(s) * d * t + p) + 0.25 * np.sin(4 * np.pi * hz(s) * d * t)
            for s in notes for d, p in ((0.997, 0.0), (1.004, 1.3)))
    return x / len(notes) * np.minimum(1, t / 0.45) * np.minimum(1, (dur + 0.9 - t) / 0.9)


swell = lambda u: u ** 2 * np.minimum(1, (1 - u) / 0.04)
whoosh = lambda u: np.sin(np.pi * u) ** 2

# ---- bed: chords, bass and a soft pulse on the beat -------------------------
BEAT = 30                                                     # frames
CHORDS = [(0, (-12, -5, 2)), (F.T_GREEDY, (-15, -8, 0)), (330, (-19, -12, -3)),
          (F.T_TREE, (-19, -12, -3)), (570, (-17, -10, -1)), (F.T_WALK, (-15, -8, 0)),
          (F.T_OPT, (-19, -12, -3)), (960, (-17, -10, -1)), (F.T_PROOF, (-12, -5, 4)),
          (F.T_END, (-12, -5, 2, 4)), (F.T_STOP, None)]
for (f0, notes), (f1, _) in zip(CHORDS, CHORDS[1:]):
    put(sec(f0), pad(notes, sec(f1 - f0)), 0.17 if f0 else 0.12)
    for fb in range(f0, f1, BEAT):
        if F.T_GREEDY <= fb < F.T_END and fb != F.T_PROOF - BEAT:   # one beat of rest before the proof
            put(sec(fb), pluck(hz(notes[0] - 12), 0.45, 7), 0.24)
            put(sec(fb), thump(), 0.26)
            if fb >= F.T_TREE:
                put(sec(fb + BEAT / 2), hiss(0.05, 5000, 11000, lambda u: (1 - u) ** 3), 0.035)

# ---- A. hubs, the van, the question, the count ------------------------------
for k, i in enumerate(sorted(F.POP, key=F.POP.get)):
    put(sec(F.POP[i] + 3), pluck(deg(k), 0.35, 14), 0.08, pan_of(i))
put(sec(F.T_VAN), thump(), 0.4, pan_of(F.START))
put(sec(F.T_VAN), pluck(hz(-12)), 0.22, pan_of(F.START))
put(sec(F.T_ASK), pluck(deg(2)), 0.18)
put(sec(F.T_ASK) + 0.13, pluck(deg(4)), 0.18)
for j in range(len(F.FACT)):
    put(sec(F.T_COUNT0 + j * (F.T_COUNT1 - F.T_COUNT0) / (len(F.FACT) - 1)), pluck(deg(4 + j), 0.2, 20), 0.07)
put(sec(F.T_COUNT0), hiss(sec(F.T_COUNT1 - F.T_COUNT0), 700, 7000, swell), 0.10)
put(sec(F.T_COUNT1), thump(), 0.45)
put(sec(F.T_COUNT1), pluck(hz(-12), 1.2, 4) + pluck(hz(-5), 1.2, 4), 0.2)

# ---- B. nearest neighbour: a tune that ends on a sour note -------------------
TUNE = [0, 2, 4, 2, 5, 4, 7, 5, 4, 2, 5, 7, 4, 2]
for k in range(1, F.N + 1):
    f = TUNE[k - 1] and deg(TUNE[k - 1] + 5) if k <= 14 else hz(13 if k == 15 else 10)
    put(sec(F.NN_T[k]), pluck(f or deg(5)), 0.17 if k <= 14 else 0.24, pan_of(F.NN[k % F.N]))
for k in (14, 15):                                            # the two long legs
    put(sec(F.NN_T[k]), hiss(sec(F.NN_T[k + 1] - F.NN_T[k]), 250, 2600, whoosh), 0.09)

# ---- C. Kruskal: one step up the scale for each link; a knock for each refusal
put(sec(F.T_TREE - 6), hiss(0.35, 1500, 9000, whoosh), 0.05)
step = 0
for (a, b, w, add, tot), (f0, d) in zip(F.KR, F.KR_T):
    p = (pan_of(a) + pan_of(b)) / 2
    if add:
        last = tot == F.KR[-1][4]
        put(sec(f0 + 4), pluck(deg(15 if last else step) / 2, 0.9 if last else 0.5), 0.26 if last else 0.19, p)
        step += 1
    else:
        put(sec(f0 + 2), thump(320, 150, 0.07), 0.2, p)
put(sec(F.T_FLOOR), pluck(hz(-24), 1.6, 2.5), 0.38)           # the floor

# ---- D. tree walk; E. 2-opt steps come down the scale to the home note -------
for k in range(1, F.N + 1):
    put(sec(F.PRE_T[k]), pluck(deg(5 + (k * 3) % 7), 0.3, 14), 0.11, pan_of(F.PRE[k % F.N]))
for k, f0 in enumerate(F.OPT_T):
    a, b, c, e = F.OPT[k + 1][2]
    p = (pan_of(a) + pan_of(c)) / 2
    for dt in (0, 0.07):
        put(sec(f0) + dt, pluck(deg(12), 0.08, 40), 0.07, p)
    put(sec(f0 + 8), hiss(0.27, 400, 3500, whoosh), 0.07, p)
    put(sec(f0 + 22), pluck(deg(4 - k), 0.8, 6), 0.26, p)
put(sec(F.OPT_T[-1] + 22), pluck(hz(-12), 1.0, 5), 0.2)

# ---- F. the proof: a chord, then the same note twice for two equal lengths ---
put(sec(F.T_PROOF), thump(), 0.45)
for s in (-12, -5, 0, 4):
    put(sec(F.T_PROOF), pluck(hz(s), 1.2, 4), 0.16)
put(sec(F.HK_T[0]), hiss(sec(F.HK_T[1] - F.HK_T[0]), 900, 6000, swell), 0.045)
for dt, p in ((0, -0.3), (0.17, 0.3)):
    put(sec(F.HK_T[1]) + dt, pluck(hz(12), 1.4, 3.5), 0.22, p)

# ---- G. the mark, one lap, home ---------------------------------------------
put(sec(F.T_END), thump(), 0.4)
put(sec(F.T_END), pluck(hz(-12), 1.5, 3) + 0.6 * pluck(hz(7), 1.5, 3), 0.2)
put(sec(F.LAP_T[1] - 2), pluck(hz(0), 2.0, 2.2) + 0.7 * pluck(hz(12), 2.0, 2.2) + 0.5 * pluck(hz(16), 2.0, 2.2), 0.2,
    pan_of(F.START))

# ---- master: trim, fade the tail, soft limit, set the loudness ---------------
mix = mix[:int(SECONDS * SR)]
mix[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))[:, None] ** 2
CEIL = 0.8                                                    # -1.9 dBFS, room for the AAC encoder


def save(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    gain = 1.0
    for _ in range(4):                                        # settle on -15 LUFS (web)
        save(sys.argv[1], CEIL * np.tanh(mix * gain / CEIL))
        log = subprocess.run(["ffmpeg", "-hide_banner", "-i", sys.argv[1], "-af", "ebur128", "-f", "null", "-"],
                             capture_output=True, text=True).stderr
        lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
        gain *= 10 ** ((-15.0 - lufs) / 20)
    print(f"score: {SECONDS:.2f} s, {lufs:.1f} LUFS, drive {gain:.2f}")
