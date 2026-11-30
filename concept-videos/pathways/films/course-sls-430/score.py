"""Score for "SLS 430, Pidgin and Creole English in Hawaiʻi": an easy bus-route song in G major at 100 bpm, all VCSL (CC0). A
strumstick and a harp share the tune over a marimba bass while a shaker keeps the ride going; the ride adds woodblock, the library
stop recorder and glockenspiel, the school stop a low bowed vibraphone under hand chimes, and the end title closes on a harp run and
hand chimes. (Built on the score of SLS 408, with the same instruments and sections keyed to this film's lines.)
"""
B = 60 / 100
CH = {'G': [43, 55, 59, 62], 'Em': [40, 55, 59, 64], 'C': [36, 55, 60, 64], 'D': [38, 54, 57, 62], 'Am': [45, 57, 60, 64]}
PROG = ['G', 'Em', 'C', 'D']
PROG2 = ['C', 'G', 'Am', 'D']
MUSIC_GAIN = 1.2


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    s0, n0, r0 = vo['s2'] - .5, vo['s3'] - .5, vo['s4'] - .5
    t, k = 0.1, 0
    while t < dur - 2.4:
        late = t >= r0; ch = CH[(PROG2 if late else PROG)[k % 4]]
        shed, nur, roots = s0 <= t < n0, n0 <= t < r0, t >= r0
        E(t, 'marimba', ch[0], 1.1, .14, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .1, -.2)
        for j in range(4): E(t + j * B, 'strumstick', ch[1 + j % 3], .5, .06, -.3); E(t + j * B + B / 2, 'harp', ch[1 + (j + 1) % 3] + 12, .6, .05, .3)
        for j in range(4): E(t + j * B + B / 2, 'shaker', 66, .12, .02, .35)
        if shed:
            for j in range(4): E(t + j * B, 'woodblock', 75, .1, .02, -.3)
        if nur:
            for j, s in enumerate([3, 2, 1, 2]): E(t + j * B, 'recorder', ch[s] + 12, .9 * B, .035, -.2)
            E(t + 2 * B, 'glockenspiel', ch[3] + 24, .5, .02, .3)
        if roots:
            E(t, 'vibraphone_bowed', ch[0] + 12, 4 * B, .06, 0, 1.0, attack=.5)
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B, .035, 0, 1.0, attack=.5)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('flip', 'tear') and 1 < e['t'] < dur - 3: E(e['t'], 'tubular_bells', 74, 1.0, .03, 0)
        if e['type'] == 'wipe' and e.get('d', 0) >= .9 and 1 < e['t'] < dur - 3: E(e['t'], 'tubular_bells', 74, 1.0, .03, 0)
        if e['type'] in ('pop',) and e['t'] > 1: E(e['t'], 'glockenspiel', [83, 86, 91, 95][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 86, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 79, 1.0, .07, 0)
    end = dur - 2.3
    for i, p in enumerate([55, 59, 62, 67, 71, 74, 79]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [43, 55, 59, 62, 67]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'hand_chimes', 86, 1.3, .1, .2)
