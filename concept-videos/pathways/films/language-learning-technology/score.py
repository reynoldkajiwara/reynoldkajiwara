"""Score for "Language-learning technology": a bright, bouncing street-day bed in D major at 112 bpm, all VCSL (CC0).
An mbira ostinato that steps up like a staircase of skills, marimba bass, a shaker and woodblock pulse, glockenspiel on the
pops and turns; under the catch the pulse stops and a bowed vibraphone holds a chord with nowhere to land; it resolves on
the end title with a harp run.
"""
MUSIC_GAIN = 1.2
B = 60 / 112
CH = {'D': [50, 54, 57, 62], 'Bm': [47, 54, 59, 62], 'G': [43, 55, 59, 62], 'A': [45, 52, 57, 61], 'Em': [40, 52, 55, 59], 'F#m': [42, 54, 57, 61]}
PROG = ['D', 'Bm', 'G', 'A']
LOW = ['Em', 'G', 'Em', 'A']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['m7'] - .3, vo['m8'] - .3
    t, k = 0.1, 0
    while t < dur - 2.9:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'marimba', ch[0], 1.8, .14, -.2)
        else:
            E(t, 'marimba', ch[0], 1.2, .16, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .1, -.2)
            for j in range(8): E(t + j * .5 * B, 'mbira', ch[1 + j % 3] + 12 + (0 if j < 4 else 2 * (j % 2)), .5, .07 if j % 2 else .1, .25)
            for j in range(8): E(t + j * .5 * B, 'shaker', 70, .1, .04 if j % 2 else .06, .4)
            if k % 2: E(t + 3 * B, 'woodblock', 76, .1, .06, -.4)
            if k % 4 == 3: E(t + 3.5 * B, 'glockenspiel', ch[3] + 24, .8, .05, .35)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [86, 90, 93, 98][int(e['t'] * 3) % 4], 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 86, 1.0, .08, 0)
    end = dur - 2.7
    for i, p in enumerate([50, 54, 57, 62, 66, 69, 74]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [50, 62, 66, 69, 74]: E(end + .1, 'vibraphone', p, 2.4, .2, 0)
    E(end + .1, 'marimba', 38, 2.0, .3, 0); E(end + .2, 'glockenspiel', 98, 1.4, .1, .2)
