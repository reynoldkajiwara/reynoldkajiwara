"""Score for "Language program administration": a small pit band in D major at 96 bpm, all VCSL (CC0).
Harpsichord chords on an overture-like walk, a xylophone tune that climbs, woodblock ticks like a stage manager's clock,
tubular bells on the scene changes; under the catch the walk stops and a bowed vibraphone holds a hanging chord while the
xylophone rises and falls; it resolves on the end title with a harp run and a full chord.
"""
B = 60 / 96
CH = {'D': [38, 50, 54, 57], 'Bm': [35, 50, 54, 59], 'G': [43, 50, 55, 59], 'A': [45, 52, 57, 61], 'Em': [40, 52, 55, 59], 'Asus': [45, 52, 57, 62]}
PROG = ['D', 'Bm', 'G', 'A']
LOW = ['Em', 'Asus', 'Em', 'Asus']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['a6'] - .3, vo['a7'] - .3
    t, k = 0.1, 0
    while t < dur - 2.5:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            for j, d in enumerate([0, 1, 2, 3]): E(t + d * B, 'xylophone', ch[1] + 24 + [0, 4, 7, 4][j], .4, .06, .3)
        else:
            E(t, 'harpsichord', ch[0] + 12, 1.2, .13, -.2)
            for j, d in enumerate([0, 1, 2, 3]): E(t + d * B, 'harpsichord', ch[1 + j % 3] + 12, .45, .07, .1)
            mel = [0, 2, 4, 7] if k % 2 == 0 else [4, 7, 9, 12]
            for j in range(4): E(t + j * B + B / 2, 'xylophone', ch[1] + 12 + mel[j], .4, .06, .3)
            E(t + 2 * B, 'woodblock', 76, .1, .05, -.4)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('wipe', 'flap', 'zoom', 'whip', 'grow', 'split'): E(e['t'], 'tubular_bells', 74, 1.4, .05, 0)
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [86, 90, 93, 98][int(e['t'] * 3) % 4], 1.0, .06, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 86, 1.0, .08, 0)
    end = dur - 2.3
    for i, p in enumerate([38, 42, 45, 50, 54, 57, 62]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [38, 50, 54, 57, 62]: E(end + .1, 'vibraphone', p, 2.1, .2, 0)
    E(end + .1, 'marimba', 26, 2.0, .3, 0); E(end + .2, 'glockenspiel', 86, 1.4, .1, .2)
