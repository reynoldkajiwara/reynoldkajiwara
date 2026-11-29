"""Score for "Career English teaching abroad": an evening-city groove in D major at 104 bpm, all VCSL (CC0).
Marimba walking bass and offbeat vibraphone chords for the working week, a xylophone figure that climbs a step each
bar during the staircase, glockenspiel on the turns, hand chimes on each pop; under the catch the beat drops out and
bowed vibraphone holds two chords; it resolves on the end title.
"""
MUSIC_GAIN = 1.3
B = 60 / 104
CH = {'D': [38, 50, 54, 57], 'Bm': [35, 47, 50, 54], 'G': [43, 50, 55, 59], 'A': [45, 49, 52, 57], 'Em': [40, 52, 55, 59], 'F#m': [42, 49, 54, 57]}
PROG = ['D', 'Bm', 'G', 'A']
LOW = ['Em', 'F#m', 'G', 'A']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['e7'] - .3, vo['e8'] - .3
    stairs0, stairs1 = vo['e3'] - .3, vo['e4'] - .3
    t, k = 0.1, 0
    while t < dur - 2.8:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'marimba', ch[0] + 12, 1.6, .16, -.2)
        else:
            for j, p in enumerate([ch[0], ch[0] + 12, ch[2] - 12 + 12, ch[0] + 7]): E(t + j * B, 'marimba', p + 12, .5, .17 if j == 0 else .11, -.25)
            for j in range(4):
                for q, p in enumerate(ch[1:]): E(t + (j + .5) * B + q * .015, 'vibraphone', p + 12, .35, .045, .2)
            if stairs0 <= t < stairs1:
                for j in range(4): E(t + j * B, 'xylophone', ch[1] + 24 + [0, 2, 4, 5][j] + (k % 3) * 2, .3, .07, .35)
            if k % 2: E(t + 3.5 * B, 'glockenspiel', ch[3] + 24, .8, .06, .35)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [74, 78, 81, 86][int(e['t'] * 3) % 4], 1.0, .09, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'glockenspiel', 86, 1.0, .08, 0)
    end = dur - 2.6
    for i, p in enumerate([50, 54, 57, 62, 66, 69, 74]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [50, 62, 66, 69, 74]: E(end + .1, 'vibraphone', p, 2.4, .2, 0)
    E(end + .1, 'marimba', 38, 2.0, .3, 0); E(end + .2, 'glockenspiel', 86, 1.4, .12, .2)
