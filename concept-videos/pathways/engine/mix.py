"""Sound for the pathway films (adapted from the Below the Waterline Short and the Scale Zoom films in this repository): narration + score + foley on the film's own timeline, mixed to <film>/out/mix.wav.

Usage (from the Lemo-Opuscar library root, with its .venv):  LIB=<library> .venv/bin/python <scale-zoom>/engine/mix.py <film dir>
Reads <film>/out/events.json (exported from the page by core/render/events.mjs), the narration clips <film>/vo/<id>.wav,
and the film's score from <film>/score.py (a function score(E, ev, dur) that adds note events with E(...)).
Writes <film>/out/mix.wav (48 kHz stereo), <film>/out/cues.json (subtitles for srt.py) and <film>/out/instruments.txt.

Adapted from demo/mix.py of the "Scale Zoom Explainer" style in Lemo-Opuscar by Lemomo (LemoLab),
https://github.com/lemomo-ai/lemo-opuscar , MIT licence (see engine/LICENSE-MIT.txt). Uses the library's core/audio
sampler (sample libraries fetched by the library) and its procedural sound effects (core/audio/sfx.py).
"""
import json, os, sys, importlib.util
sys.dont_write_bytecode = True   # no __pycache__ next to the score files
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ['LIB']
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, clack, whoosh, thump, pop, ding, brown

FILM = os.path.abspath(sys.argv[1])
OUT = os.path.join(FILM, 'out')
EVJ = json.load(open(os.path.join(OUT, 'events.json')))
DUR = float(EVJ['dur']); N = int(round(DUR * SR))
EV = EVJ['ev']
rng = np.random.default_rng(23)

# =============== score ===============
notes = []
def E(t, inst, p, d, v, pan=0.0, gain=1.0, **kw):
    if t < DUR: notes.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, gain=gain, **kw))
spec = importlib.util.spec_from_file_location('score', os.path.join(FILM, 'score.py'))
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
mod.score(E, EV, DUR)
S.seed(5)
music = S.render(notes, dur=DUR + 3, master=False) if notes else np.zeros((N + 3 * SR, 2), np.float32)
music = S.room(music, size=.5, mix=.22)[:N]
music = np.stack([hp(music[:, 0], 45), hp(music[:, 1], 45)], 1)

# =============== narration ===============
vo = np.zeros(N); vo_env = np.zeros(N)
for e in EV:
    if e['type'] != 'vo': continue
    x, sr = sf.read(os.path.join(FILM, 'vo', e['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = resample_poly(x, SR, sr)
    x = hp(x, 90); x = compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.18, ratio=3.0)
    i0 = int(e['t'] * SR); i1 = min(N, i0 + len(x))
    if i1 > i0: vo[i0:i1] += x[:i1 - i0]
    a0, a1 = max(0, i0 - int(.25 * SR)), min(N, i1 + int(.35 * SR)); vo_env[a0:a1] = 1
k = int(.2 * SR); vo_env = np.convolve(vo_env, np.ones(k) / k, 'same')
cues = [{'t0': e['t'], 't1': e['t1'], 'text': e['text']} for e in EV if e['type'] == 'cue']
json.dump(cues, open(os.path.join(OUT, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# =============== foley, from the page's events ===============
fx = np.zeros((N, 2))
def tt_(d): return np.arange(int(d * SR)) / SR
def servo(d, pitch):
    t = tt_(d); f = 140 * pitch * (1 + 0.35 * t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 14)); e = np.minimum(1, t / .015) * np.minimum(1, (d - t) / .03)
    return bp(x, 500, 3500) * e
def blip(f, d=.05):
    t = tt_(d); return np.sin(2 * np.pi * f * t) * np.exp(-t / .012) * np.minimum(1, t / .002)
def swish(d):
    t = tt_(d); return bp(rng.standard_normal(len(t)), 2500, 8000) * np.sin(np.pi * t / d) ** 2
def puff(d=.3):
    t = tt_(d); return lp(rng.standard_normal(len(t)), 900) * np.exp(-t / .08) * np.minimum(1, t / .01)
def wind(d, lo=200, hi=1800):
    t = tt_(d); x = bp(rng.standard_normal(len(t)), lo, hi); return x * np.sin(np.pi * t / d) ** 1.5
def paper(d=.35):
    t = tt_(d); return bp(rng.standard_normal(len(t)), 1200, 6000) * np.exp(-t / .09) * np.minimum(1, t / .01)
def bubble(f0=500, d=.12):
    t = tt_(d); f = f0 * (1 + 1.6 * t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2
def splash(d=.9):
    t = tt_(d); return bp(rng.standard_normal(len(t)), 300, 5000) * np.exp(-t / .18) * np.minimum(1, t / .01)
for e in EV:
    t, kd, pn = e['t'], e['type'], e.get('pan', 0)
    if kd == 'servo': add(fx, servo(e['d'], e['pitch']), t, .05, pn)
    elif kd == 'blink': add(fx, lp(click(.5), 3500), t, .08, pn)
    elif kd == 'pull': add(fx, lp(whoosh(e['d']), 3500), t, .2, 0)
    elif kd == 'word': add(fx, thump(1, 88), t, .14, pn)
    elif kd == 'wipe': add(fx, swish(e['d']), t, .025, pn)
    elif kd == 'flap': add(fx, lp(whoosh(.22), 2200), t, .08, pn)
    elif kd == 'zoom': add(fx, servo(.16, 1.5), t, .06, pn); add(fx, click(.9), t + .15, .1, pn)
    elif kd == 'fire':
        tt = tt_(.14); f = 1500 - 800 * tt / .14; add(fx, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .05), t, .08, pn); add(fx, puff(.2), t, .05, pn)
    elif kd == 'dot': add(fx, blip(900 * 2 ** (e['i'] / max(1, e['n'] - 1))), t, .028, pn)
    elif kd == 'lock': add(fx, clack(.9), t + .2, .12, pn); add(fx, lp(ding(), 6000)[:int(.8 * SR)] * np.exp(-tt_(.8) / .25), t + .2, .05, pn)
    elif kd == 'land': add(fx, thump(1, 120), t, .08, pn)
    elif kd == 'dive': add(fx, lp(whoosh(e['d']), 2600), t, .2, 0); add(fx, wind(e['d'], 120, 900), t, .05, 0)
    elif kd == 'arrive': add(fx, lp(thump(1, 60), 800), t, .1, pn)
    elif kd == 'pop': add(fx, pop(), t, .07, pn)
    elif kd == 'toss': add(fx, lp(whoosh(.3), 3000), t, .07, pn)
    elif kd == 'paper': add(fx, paper(.4), t, .08, pn)
    elif kd == 'arc':
        for i in range(8): add(fx, blip(1200 + 120 * i, .03), t + i * e['d'] / 8, .014, pn)
    elif kd == 'lift': add(fx, swish(.3), t, .04, pn); add(fx, blip(1600, .06), t + .1, .03, pn)
    elif kd == 'split': add(fx, clack(1.1), t, .09, pn); add(fx, swish(.35), t, .03, pn)
    elif kd == 'flip': add(fx, swish(.25), t, .05, pn); add(fx, click(1.2), t + .18, .09, pn)
    elif kd == 'flag': add(fx, pop(), t, .08, pn); add(fx, blip(700 + 200 * e.get('i', 0), .08), t + .05, .03, pn)
    elif kd == 'ring': add(fx, lp(ding(), 5000)[:int(1.2 * SR)] * np.exp(-tt_(1.2) / .4), t, .04, pn)
    elif kd == 'grow': add(fx, lp(whoosh(e.get('d', .6)), 2000), t, .1, pn)
    elif kd == 'bubble':
        for i in range(e.get('n', 3)): add(fx, bubble(400 + 160 * ((i * 7) % 5)), t + i * .09, .05, pn)
    elif kd == 'splash': add(fx, splash(), t, .16, pn); add(fx, lp(thump(1, 70), 900), t, .08, pn)
    elif kd == 'stream':
        for i in range(int(e['d'] / .12)): add(fx, bubble(600 + 80 * (i % 6), .08), t + i * .12, .03, pn)
    elif kd == 'step': add(fx, lp(thump(1, 150), 1200), t, .05, pn); add(fx, lp(click(.6), 2500), t, .02, pn)
    elif kd == 'spin':
        for i in range(int(e['d'] / .09)): add(fx, lp(click(.4 + .02 * i), 3000), t + i * .09 * (1 + i * .04), .03, pn)
    elif kd == 'drop': add(fx, lp(whoosh(.35), 2500), t, .06, pn); add(fx, lp(thump(1, 90), 900), t + .33, .14, pn); add(fx, pop(), t + .36, .05, pn)
    elif kd == 'chalk':
        for i in range(int(e['d'] / .07)): add(fx, bp(rng.standard_normal(int(.05 * SR)), 2000, 7000) * np.exp(-tt_(.05) / .02), t + i * .07, .012, pn)
    elif kd == 'whip': add(fx, swish(e['d']), t, .06, pn); add(fx, lp(whoosh(e['d'] + .1), 4000), t, .14, 0)
    elif kd == 'ding': add(fx, lp(ding(), 6000)[:int(.9 * SR)] * np.exp(-tt_(.9) / .3), t, .045, pn)
    elif kd == 'stamp': add(fx, lp(thump(1, 70), 1200), t, .2, pn); add(fx, clack(.8), t, .07, pn)
    elif kd == 'wobble':
        for i in range(int(e['d'] / .18)): add(fx, blip(500 + 180 * np.sin(i * 1.7), .07), t + i * .18, .012, pn)
    elif kd == 'tick': add(fx, blip(1400, .04), t, .02, pn)
    elif kd == 'title': add(fx, lp(whoosh(.6), 3000), t, .06, 0)
    elif kd == 'snip': add(fx, clack(1.4), t, .05, pn); add(fx, clack(1.2), t + .07, .04, pn)
    elif kd == 'tear': add(fx, bp(rng.standard_normal(int(e.get('d', .5) * SR)), 900, 6000) * (0.6 + 0.4 * np.abs(np.sin(tt_(e.get('d', .5)) * 90))) * np.sin(np.pi * tt_(e.get('d', .5)) / e.get('d', .5)), t, .05, pn)
    elif kd == 'pencil':
        for i in range(int(e['d'] / .11)): add(fx, bp(rng.standard_normal(int(.08 * SR)), 1500, 5000) * np.sin(np.pi * tt_(.08) / .08), t + i * .11, .02, pn)
    elif kd == 'hum': add(fx, lp(brown(e['d'])[:int(e['d'] * SR)], 300) * np.sin(np.pi * tt_(e['d']) / e['d']), t, .05, 0)
room = lp(rng.standard_normal(N), 180) * .006
fx += np.stack([room, np.roll(room, 1499)], 1)
amb = getattr(mod, 'ambience', None)
if amb: fx += amb(N, SR, rng, lp, bp, brown)

# =============== mix: voice ~10 dB over the music, music ducked and dipped 300 Hz-4 kHz under it ===============
duck = 1 - 0.68 * vo_env
mid = np.stack([bp(music[:, 0], 300, 4000), bp(music[:, 1], 300, 4000)], 1)
music_d = (music - 0.45 * mid * vo_env[:, None]) * duck[:, None]
fxd = fx * (1 - 0.3 * vo_env)[:, None]
voice = np.stack([vo, vo], 1) * .55
MG = getattr(mod, 'MUSIC_GAIN', 1.4)
mix = music_d * MG + fxd + voice
mix = np.stack([compress(mix[:, 0], thr=.3, ratio=2.5), compress(mix[:, 1], thr=.3, ratio=2.5)], 1)
f = np.clip((DUR - np.arange(N) / SR) / 0.4, 0, 1); mix *= f[:, None]
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)
sf.write(os.path.join(OUT, 'mix.wav'), mix.astype(np.float32), SR)
m = vo_env > .9
if m.any():
    rv = 20 * np.log10(np.sqrt((voice[m] ** 2).mean()) + 1e-9); rm = 20 * np.log10(np.sqrt(((music_d * MG)[m] ** 2).mean()) + 1e-9)
    print(f'voice RMS {rv:.1f} dB, music under voice {rm:.1f} dB, difference {rv - rm:.1f} dB')
used = sorted({e['inst'] for e in notes})
cr = S.credits(used)
open(os.path.join(OUT, 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3), 'instruments', ', '.join(used))
