"""Score for "International education and study abroad": a travelling bed in E-flat major at 108 bpm, all VCSL (CC0).
A strumstick keeps a light walking strum, a recorder tune sets off and comes home, harp arpeggios lift like take-off and
nepal bells ring at the gates; tubular bells on the scene changes. Under the catch the walk stops and a bowed vibraphone
holds a hanging chord at dusk; it resolves on the end title with a harp run.
"""
B = 60 / 108
CH = {'Eb': [39, 51, 55, 58], 'Cm': [36, 51, 55, 60], 'Ab': [44, 51, 56, 60], 'Bb': [46, 53, 58, 62], 'Fm': [41, 53, 56, 60], 'Bbsus': [46, 53, 58, 63]}
PROG = ['Eb', 'Cm', 'Ab', 'Bb']
LOW = ['Fm', 'Bbsus', 'Fm', 'Bbsus']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['e6'] - .3, vo['e7'] - .3
    t, k = 0.1, 0
    while t < dur - 2.4:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'harp', ch[0] + 12, 1.6, .12, -.2)
        else:
            for j in range(4): E(t + j * B, 'strumstick', ch[1 + j % 3], .6, .07, -.3)
            E(t, 'marimba', ch[0] + 12, 1.0, .12, 0)
            mel = [0, 2, 4, 7] if k % 2 == 0 else [7, 4, 2, 0]
            for j in range(4): E(t + j * B + B / 2, 'recorder', ch[1] + 12 + mel[j], .45, .05, .3)
            for j in range(3): E(t + 2 * B + j * B / 3, 'harp', ch[1 + j] + 12, .6, .05, .2)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('whip', 'grow', 'flip', 'wipe', 'split') and e['t'] > 1: E(e['t'], 'tubular_bells', 75, 1.4, .05, 0)
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [87, 91, 94, 99][int(e['t'] * 3) % 4], 1.0, .06, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'nepal_bells', 82, 1.4, .05, 0)
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 87, 1.0, .08, 0)
    end = dur - 2.2
    for i, p in enumerate([39, 43, 46, 51, 55, 58, 63]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [39, 51, 55, 58, 63]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .1, 'marimba', 27, 1.9, .3, 0); E(end + .2, 'glockenspiel', 87, 1.3, .1, .2)
