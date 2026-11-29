"""Score for "Teaching English to adults in the US": an easy walking bed in D major at 100 bpm, all VCSL (CC0).
Plucked harp bass and a vibraphone comp, a marimba line that climbs like a class finding its feet, glockenspiel on the
two-bar turns, hand chimes on each pop, a thinner bowed-vibraphone stretch under the catch, and a resolved cadence at the end.
"""
MUSIC_GAIN = 1.35
B = 60 / 100
CH = {'D': [38, 50, 54, 57], 'Bm': [35, 47, 50, 54], 'G': [43, 50, 55, 59], 'A': [45, 49, 52, 57], 'Em': [40, 52, 55, 59], 'F#m': [42, 49, 54, 57]}
PROG = ['D', 'Bm', 'G', 'A']
LOW = ['Bm', 'G', 'Em', 'A']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, back = vo['e6'] - .3, vo['e7'] - .3
    t, k = 0.1, 0
    while t < dur - 3.2:
        sec = 'catch' if catch <= t < back else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .11, 0, 1.0, attack=.5)
            E(t, 'harp', ch[0] + 12, 2.2, .2, -.2)
        else:
            E(t, 'harp', ch[0] + 12, 1.0, .27, -.25); E(t + 1.5 * B, 'harp', ch[0] + 19, .8, .16, -.25); E(t + 2 * B, 'harp', ch[0] + 12, .8, .18, -.25)
            for j in range(4): E(t + j * B, 'vibraphone', ch[1 + j % 3] + 12, .9, .07, .15)
            line = [ch[1] + 24, ch[2] + 24, ch[3] + 24, ch[2] + 24 + (2 if k % 2 else 0)]
            for j, p in enumerate(line): E(t + (j + .5) * B, 'marimba', p, .35, .12 if j % 2 == 0 else .08, .25)
            if k % 2: E(t + 3.5 * B, 'glockenspiel', ch[3] + 24, .8, .08, .35)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [74, 78, 81, 86][int(e['t'] * 7) % 4], 1.0, .11, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'glockenspiel', 86, 1.2, .16, 0)
        if e['type'] == 'tick': E(e['t'], 'xylophone', 86, .3, .12, e.get('pan', 0))
    end = dur - 3.0
    for i, p in enumerate([50, 54, 57, 62, 66, 69, 74]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [50, 62, 66, 69, 74]: E(end + .1, 'vibraphone', p, 2.6, .2, 0)
    E(end + .1, 'harp', 38, 2.4, .3, 0); E(end + .2, 'glockenspiel', 86, 1.4, .14, .2)
