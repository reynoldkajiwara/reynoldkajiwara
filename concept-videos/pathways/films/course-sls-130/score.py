"""Score for "SLS 130, Introduction to Pidgin in Hawaiʻi": an easy afternoon walk in F major at 92 bpm, all VCSL (CC0).
Strumstick picks a gentle pattern over marimba bass, a shaker keeps the walk and vibraphone holds the chords; the cane-field
lines thin to harp and bowed vibraphone, the town brings the walk back, and the end title closes with a harp run and hand
chimes.
"""
B = 60 / 92
CH = {'F': [41, 57, 60, 65], 'Dm': [38, 57, 62, 65], 'Bb': [46, 58, 62, 65], 'C': [48, 55, 60, 64], 'Gm': [43, 55, 58, 62], 'Am': [45, 57, 60, 64]}
PROG = ['F', 'Dm', 'Bb', 'C']
OLD = ['Dm', 'Am', 'Bb', 'C']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    old0, old1 = vo['p2'] - .5, vo['p3'] - .5
    t, k = 0.1, 0
    while t < dur - 2.5:
        sec = 'old' if old0 <= t < old1 else 'main'
        ch = CH[(OLD if sec == 'old' else PROG)[k % 4]]
        if sec == 'old':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .08, 0, 1.0, attack=.5)
            for j in range(4): E(t + j * B, 'harp', ch[1 + j % 3], 1.2, .1, -.2 + .1 * j)
        else:
            E(t, 'marimba', ch[0], 1.2, .15, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .1, -.2)
            for j in range(8): E(t + j * B / 2, 'strumstick', ch[1 + (j * 2) % 3] + (12 if j % 4 == 2 else 0), .5, .06 if j % 2 else .09, .25)
            for j in range(4): E(t + j * B + B / 2, 'shaker', 66, .12, .03, .35)
            for p in ch[1:]: E(t, 'vibraphone', p, 3.6 * B, .035, .1)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('wipe', 'whip', 'tear', 'split', 'paper') and e['t'] > 1: E(e['t'], 'tubular_bells', 77, 1.0, .03, 0)
        if e['type'] in ('pop', 'bubble'): E(e['t'], 'glockenspiel', [89, 93, 96, 101][int(e['t'] * 3) % 4], 1.0, .05, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 89, 1.0, .08, 0)
    end = dur - 2.3
    for i, p in enumerate([41, 48, 53, 57, 60, 65, 69]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [41, 53, 57, 60, 65]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 89, 1.3, .1, .2)
