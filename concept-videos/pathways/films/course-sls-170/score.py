"""Score for "SLS 170, Language by the Numbers": a counting-house tick in G major at 104 bpm, all VCSL (CC0).
Xylophone counts steady eighths over marimba bass, woodblock and shaker keep time like a market scale, and vibraphone holds
the chords; under the chance drum the pattern thins to glockenspiel and bowed vibraphone, the questionnaire brings the count
back, and the end title closes with a harp run and hand chimes.
"""
B = 60 / 104
CH = {'G': [43, 55, 59, 62], 'Em': [40, 55, 59, 64], 'C': [48, 55, 60, 64], 'D': [50, 54, 57, 62], 'Am': [45, 57, 60, 64], 'Bm': [47, 54, 59, 62]}
PROG = ['G', 'Em', 'C', 'D']
THIN = ['Am', 'Em', 'C', 'D']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    thin0, thin1 = vo['n4'] - .5, vo['n5'] - .5
    t, k = 0.1, 0
    while t < dur - 2.5:
        thin = thin0 <= t < thin1
        ch = CH[(THIN if thin else PROG)[k % 4]]
        if thin:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .08, 0, 1.0, attack=.5)
            for j in range(4): E(t + j * B, 'glockenspiel', ch[1 + j % 3] + 24, .6, .03, -.2 + .15 * j)
        else:
            E(t, 'marimba', ch[0], 1.2, .15, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .1, -.2)
            for j in range(8): E(t + j * B / 2, 'xylophone', ch[1 + j % 3] + 12, .3, .05 if j % 2 else .07, .25)
            for j in range(4): E(t + j * B + B / 2, 'shaker', 68, .1, .03, .35)
            if k % 2: E(t + 3 * B, 'woodblock', 76, .1, .06, -.4)
            for p in ch[1:]: E(t, 'vibraphone', p, 3.6 * B, .03, .1)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('flip', 'whip', 'paper', 'zoom', 'wipe') and e['t'] > 1: E(e['t'], 'tubular_bells', 79, 1.0, .03, 0)
        if e['type'] in ('pop', 'ding'): E(e['t'], 'glockenspiel', [91, 95, 98, 103][int(e['t'] * 3) % 4], 1.0, .05, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 91, 1.0, .08, 0)
    end = dur - 2.3
    for i, p in enumerate([43, 50, 55, 59, 62, 67, 71]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [43, 55, 59, 62, 67]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 91, 1.3, .1, .2)
