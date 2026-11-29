"""Score for "Government and defense language work": a snowy railway in D at 104 bpm, all VCSL (CC0).
Marimba keeps a wheel-on-rail ostinato in eighths (accent on the off-beat like rail joints), vibraphone holds the chords,
glockenspiel catches the snow; tubular bells ring the scene changes. Under the catch the wheels drop out and bowed vibraphone
holds a cold suspended chord; the summit resolves with a harp run and hand chimes on the end title.
"""
B = 60 / 104
CH = {'D': [38, 54, 57, 62], 'Bm': [35, 54, 59, 62], 'G': [43, 55, 59, 62], 'A': [45, 57, 61, 64], 'Esus': [40, 57, 59, 64], 'Gm': [43, 55, 58, 62]}
PROG = ['D', 'Bm', 'G', 'A']
LOW = ['Gm', 'Esus', 'Gm', 'Esus']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['g6'] - .3, vo['g7'] - .3
    t, k = 0.1, 0
    while t < dur - 2.4:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.6)
            E(t + 2 * B, 'glockenspiel', ch[3] + 24, 1.2, .03, .3)
        else:
            E(t, 'vibraphone', ch[0] + 12, 2.0, .1, 0)
            for p in ch[1:]: E(t, 'vibraphone', p, 3.6 * B, .05, .1)
            for j in range(8):
                p = ch[1] + 12 if j % 2 == 0 else ch[2] + 12
                E(t + j * B / 2, 'marimba', p, .25, .07 if j % 2 else .045, -.25 if j % 2 else .25)
            if k % 2: E(t + 3.5 * B, 'glockenspiel', ch[3] + 24, .8, .035, .4)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('whip', 'flap', 'splash', 'paper', 'zoom', 'dive', 'wipe') and e['t'] > 1: E(e['t'], 'tubular_bells', 74, 1.2, .04, 0)
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [86, 90, 93, 98][int(e['t'] * 3) % 4], 1.0, .05, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 86, 1.0, .08, 0)
    end = dur - 2.2
    for i, p in enumerate([38, 45, 50, 54, 57, 62, 66]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [38, 50, 54, 57, 62]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .1, 'marimba', 26, 1.9, .3, 0); E(end + .2, 'hand_chimes', 86, 1.3, .1, .2)
