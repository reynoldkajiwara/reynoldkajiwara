"""Score for "SLS 318, Digital Literacies, Media and Language Learning": a floating undersea theme in E minor turning to G major,
at 92 bpm, all VCSL (CC0). Vibraphone chords swell and fade like light through water over a harp bass, glockenspiel bubbles rise in
the commons, the design lab adds marimba and woodblock, the observation dome a bowed vibraphone pad with hand chimes, the dock a
xylophone figure, and the end title closes on a harp run and hand chimes.
"""
B = 60 / 92
CH = {'Em': [40, 55, 59, 64], 'C': [36, 55, 60, 64], 'G': [43, 55, 59, 62], 'D': [38, 54, 57, 62], 'Am': [45, 57, 60, 64], 'Bm': [47, 54, 59, 62]}
PROG = ['Em', 'C', 'G', 'D']
PROG2 = ['G', 'Em', 'C', 'D']
MUSIC_GAIN = 2.0


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    l0, d0, k0 = vo['s2'] - .5, vo['s3'] - .5, vo['s4'] - .5
    t, k = 0.1, 0
    while t < dur - 2.4:
        late = t >= k0; ch = CH[(PROG2 if late else PROG)[k % 4]]
        com, lab, dome, dock = t < l0, l0 <= t < d0, d0 <= t < k0, t >= k0
        E(t, 'harp', ch[0], 1.4, .14, -.2); E(t + 2 * B, 'harp', ch[0] + 7, 1.0, .1, -.2)
        for p in ch[1:]: E(t + .02, 'vibraphone', p + 12, 1.6, .03, .1)
        for j in (1, 2, 3): E(t + j * B + B / 2, 'glockenspiel', ch[1 + (j + k) % 3] + 24, .4, .012, .3)
        if lab:
            for j in range(4): E(t + j * B, 'marimba', ch[1 + j % 3] + 12, .4, .05, .2); E(t + j * B + B / 2, 'woodblock', 77, .1, .018, -.3)
        if dome:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B, .05, 0, 1.0, attack=.5)
            E(t + 2 * B, 'hand_chimes', ch[3] + 12, 1.2, .025, .2)
        if dock:
            for j in range(8): E(t + j * B / 2, 'xylophone', ch[1 + [0, 1, 2, 1][j % 4]] + 12, .25, .03, .2)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('flip', 'zoom', 'splash') and 1 < e['t'] < dur - 3: E(e['t'], 'tubular_bells', 76, 1.0, .03, 0)
        if e['type'] in ('pop',) and e['t'] > 1: E(e['t'], 'glockenspiel', [83, 86, 88, 91][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 83, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 79, 1.0, .07, 0)
    end = dur - 2.3
    for i, p in enumerate([55, 59, 62, 67, 71, 74, 79]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [43, 55, 59, 62, 67]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'hand_chimes', 86, 1.3, .1, .2)
