"""Score for "SLS 312, Techniques in Second Language Teaching: Reading and Writing": an easy village-post-office walk in F major
at 96 bpm, all VCSL (CC0). A strumstick bass and an mbira pattern carry the counter, a woodblock ticks like a franking clock, the
sorting room adds xylophone, the reading room a soft recorder tune over bowed vibraphone, the writing room glockenspiel answers,
and the end title closes on a harp run and hand chimes.
"""
B = 60 / 96
CH = {'F': [41, 57, 60, 65], 'Bb': [46, 58, 62, 65], 'C': [36, 55, 60, 64], 'Dm': [38, 57, 62, 65], 'Gm': [43, 55, 58, 62], 'Am': [45, 57, 60, 64]}
PROG = ['F', 'Dm', 'Bb', 'C']
PROG2 = ['F', 'Am', 'Bb', 'C']
MUSIC_GAIN = 1.6


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    s0, r0, w0 = vo['s2'] - .5, vo['s3'] - .5, vo['s4'] - .5
    t, k = 0.1, 0
    while t < dur - 2.4:
        late = t >= w0; ch = CH[(PROG2 if late else PROG)[k % 4]]
        sort, read, write = s0 <= t < r0, r0 <= t < w0, t >= w0
        E(t, 'strumstick', ch[0] + 12, 1.0, .12, -.2); E(t + 2 * B, 'strumstick', ch[0] + 19, .8, .09, -.2)
        for j in range(8): E(t + j * B / 2, 'mbira', ch[1 + [0, 2, 1, 2][j % 4]] + 12, .3, .05, .2)
        for j in range(4): E(t + j * B, 'woodblock', 76, .1, .022, .35)
        if sort:
            for j in (0, 1, 2, 3): E(t + j * B + B / 2, 'xylophone', ch[[1, 2, 3, 2][j]] + 12, .3, .04, .1)
        if read:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B, .045, 0, 1.0, attack=.5)
            for j, s in enumerate([3, 2, 3, 1]): E(t + j * B, 'recorder', ch[s] + 12, .9 * B, .035, -.2)
        if write:
            for j, s in enumerate([1, 2, 3, 2]): E(t + j * B + B / 2, 'glockenspiel', ch[s] + 24, .4, .025, .2)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('flip', 'tear', 'toss') and e['t'] > 1 and e['t'] < dur - 3: E(e['t'], 'tubular_bells', 72, 1.0, .03, 0)
        if e['type'] in ('pop',) and e['t'] > 1: E(e['t'], 'glockenspiel', [84, 88, 91, 96][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 84, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 81, 1.0, .07, 0)
    end = dur - 2.3
    for i, p in enumerate([53, 57, 60, 65, 69, 72, 77]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [41, 57, 60, 65, 69]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'hand_chimes', 89, 1.3, .1, .2)
