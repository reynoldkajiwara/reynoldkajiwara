"""Score for "Language assessment and test development": a light, curious paper-craft bed in G major at 108 bpm, all VCSL (CC0).
Plucked harp and marimba patter like scissors and paper, glockenspiel answers, a xylophone tick for the items, a bowed vibraphone pad
for the catch, and the opening figure resolved at the end.
"""
MUSIC_GAIN = 1.4
B = 60 / 108
CH = {'G': [43, 55, 59, 62], 'Em': [40, 52, 55, 59], 'C': [36, 48, 52, 55], 'D': [38, 50, 54, 57], 'Am': [45, 48, 52, 57], 'Bm': [47, 50, 54, 59]}
PROG = ['G', 'Em', 'C', 'D']
SAD = ['Em', 'C', 'Am', 'D']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['a7'] - .3, vo['a8'] - .3
    t, k = 0.1, 0
    while t < dur - 3.2:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(SAD if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .12, 0, 1.0, attack=.6)
            E(t, 'harp', ch[0] + 12, 2.0, .2, -.2); E(t + 2 * B, 'harp', ch[2] + 12, 1.5, .14, .2)
        else:
            E(t, 'harp', ch[0] + 12, .9, .28, -.2); E(t + 2 * B, 'harp', ch[0] + 19, .9, .2, -.2)
            for j, f in enumerate([0, .5, 1, 1.5, 2, 2.5, 3, 3.5]):
                E(t + f * B, 'marimba', ch[1 + (j * 2) % 3] + 12 + (12 if j % 4 == 3 else 0), .3, .14 if j % 2 == 0 else .09, .2)
            if k % 2: E(t + 3 * B, 'glockenspiel', ch[3] + 24, .8, .09, .35)
            for j, p in enumerate(ch[1:]): E(t + j * .03, 'vibraphone', p + 12, 1.8, .08, -.2 + .2 * j)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [79, 83, 86][int(e['t'] * 3) % 3], 1.0, .12, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'glockenspiel', 91, 1.2, .18, 0)
        if e['type'] == 'tick': E(e['t'], 'xylophone', 84, .3, .12, e.get('pan', 0))
    end = dur - 3.0
    for i, p in enumerate([55, 59, 62, 67, 71, 74, 79]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [55, 67, 71, 74, 79]: E(end + .1, 'vibraphone', p, 2.6, .22, 0)
    E(end + .1, 'harp', 43, 2.4, .32, 0); E(end + .2, 'glockenspiel', 91, 1.4, .15, .2)
