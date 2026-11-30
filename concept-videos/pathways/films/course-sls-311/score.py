"""Score for "SLS 311, Second Language Testing": a breezy weather-station theme in A minor turning to C major, at 104 bpm, all
VCSL (CC0). Harpsichord arpeggios tick like instruments over a marimba bass, a shaker is the wind and nepal bells mark each
bar; the instrument hut adds hard vibraphone for the readings, the noon meadow opens into bowed vibraphone, the showery
shelter brings a recorder line, and the end title closes on a harp run and hand chimes.
"""
B = 60 / 104
CH = {'Am': [45, 57, 60, 64], 'F': [41, 57, 60, 65], 'C': [36, 55, 60, 64], 'G': [43, 55, 59, 62], 'Dm': [38, 57, 62, 65], 'Em': [40, 55, 59, 64]}
PROG = ['Am', 'F', 'C', 'G']
PROG2 = ['C', 'Am', 'F', 'G']
MUSIC_GAIN = 2.4


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    g0, p0, s0 = vo['s2'] - .45, vo['s3'] - .45, vo['s4'] - .45
    t, k = 0.1, 0
    while t < dur - 2.4:
        late = t >= p0; ch = CH[(PROG2 if late else PROG)[k % 4]]
        gauge, pill, shel = g0 <= t < p0, p0 <= t < s0, t >= s0
        E(t, 'marimba', ch[0], 1.1, .14, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .1, -.2)
        for j in range(8): E(t + j * B / 2, 'harpsichord', ch[1 + [0, 1, 2, 1][j % 4]] + 12, .3, .035, .25)
        for j in range(4): E(t + j * B + B / 2, 'shaker', 66, .12, .025, .35)
        E(t, 'nepal_bells', 84, .8, .02, -.3)
        if gauge:
            for j in (1, 3): E(t + j * B, 'vibraphone_hard', ch[3] + 12, .5, .035, .1)
        if pill:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B, .05, 0, 1.0, attack=.5)
        if shel:
            for j, s in enumerate([3, 2, 1, 2]): E(t + j * B, 'recorder', ch[s] + 12, .9 * B, .04, -.2)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('whip', 'splash', 'flip') and e['t'] > 1: E(e['t'], 'tubular_bells', 69, 1.0, .03, 0)
        if e['type'] in ('pop',) and e['t'] > 1: E(e['t'], 'glockenspiel', [81, 84, 88, 93][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 84, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 81, 1.0, .07, 0)
    end = dur - 2.3
    for i, p in enumerate([48, 55, 60, 64, 67, 72, 76]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [36, 55, 60, 64, 67]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'hand_chimes', 84, 1.3, .1, .2)
