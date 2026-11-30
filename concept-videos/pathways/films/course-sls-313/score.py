"""Score for "SLS 313, Techniques in Second Language Teaching: Listening and Speaking": a warm canyon walk in D minor turning to
F major, at 88 bpm, all VCSL (CC0). A frame drum keeps an easy stride under a marimba bass and strumstick figures, a triangle
answers like a far echo; the ranger hut adds woodblock and xylophone, the canyon floor a recorder call that comes back slower, the
sunset bridge bowed vibraphone, and the end title closes on a harp run and hand chimes.
"""
B = 60 / 88
CH = {'Dm': [38, 57, 62, 65], 'Bb': [46, 58, 62, 65], 'C': [36, 55, 60, 64], 'Am': [45, 57, 60, 64], 'F': [41, 57, 60, 65], 'Gm': [43, 55, 58, 62]}
PROG = ['Dm', 'Bb', 'C', 'Am']
PROG2 = ['F', 'C', 'Bb', 'C']
MUSIC_GAIN = 2.2


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    h0, f0, b0 = vo['s2'] - .55, vo['s3'] - .55, vo['s4'] - .55
    t, k = 0.1, 0
    while t < dur - 2.7:
        late = t >= b0; ch = CH[(PROG2 if late else PROG)[k % 4]]
        hut, flo, bri = h0 <= t < f0, f0 <= t < b0, t >= b0
        E(t, 'marimba', ch[0], 1.1, .14, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .1, -.2)
        for j in range(4): E(t + j * B, 'frame_drum', 50 if j % 2 == 0 else 55, .3, .05 if j % 2 == 0 else .03, -.1)
        for j in (1, 3): E(t + j * B + B / 2, 'strumstick', ch[1 + j % 3], .5, .06, .3)
        E(t + 3 * B, 'triangle', 88, .6, .015, .4)
        if hut:
            for j in range(4): E(t + j * B + B / 2, 'woodblock', 74, .1, .02, .3); E(t + j * B, 'xylophone', ch[1 + j % 3] + 12, .3, .035, .1)
        if flo:
            for j, s in enumerate([3, 2, 1]): E(t + j * B, 'recorder', ch[s] + 12, .9 * B, .04, -.2)
            for j, s in enumerate([3, 2, 1]): E(t + 2 * B + j * B * .66, 'recorder', ch[s] + 12, .6 * B, .018, .3)
        if bri:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B, .05, 0, 1.0, attack=.5)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('whip', 'wipe', 'split') and 1 < e['t'] < dur - 3 and e.get('d', 1) >= .5: E(e['t'], 'tubular_bells', 74, 1.0, .03, 0)
        if e['type'] in ('pop',) and e['t'] > 1: E(e['t'], 'glockenspiel', [81, 86, 89, 93][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 86, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 81, 1.0, .07, 0)
    end = dur - 2.6
    for i, p in enumerate([53, 57, 60, 65, 69, 72, 77]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [41, 57, 60, 65, 69]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'hand_chimes', 89, 1.3, .1, .2)
