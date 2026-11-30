"""Score for "SLS 303, Second Language Teaching": a camp song in G major at 100 bpm, all VCSL (CC0). A strumstick strums the
chords like a camp guitar over a frame-drum heartbeat and marimba bass, and a recorder sings a short tune; round the fire it
drops to the strumstick alone with bowed vibraphone, the creek ripples on marimba, the dock at sunset adds harp, and the cabin
at night brings in woodblock and hard vibraphone; the end title closes on a harp run and hand chimes.
"""
B = 60 / 100
CH = {'G': [43, 55, 59, 62], 'Em': [40, 55, 59, 64], 'C': [36, 55, 60, 64], 'D': [38, 54, 57, 62], 'Am': [45, 57, 60, 64]}
PROG = ['G', 'Em', 'C', 'D']
TUNE = [3, 2, 1, 2, 3, 3, 2, 1]
MUSIC_GAIN = 1.2


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    f0, f1, c1, d1 = vo['s2'] - .45, vo['s3'] - .4, vo['s4'] - .4, vo['s5'] - .4
    t, k = 0.1, 0
    while t < dur - 2.4:
        ch = CH[PROG[k % 4]]
        fire, creek, dock, cabin = f0 <= t < f1, f1 <= t < c1, c1 <= t < d1, t >= d1
        for j in range(4):
            if j != 1: E(t + j * B, 'strumstick', ch[1 + j % 3], .7, .05 if fire else .07, .25)
        if fire:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p, 4 * B, .06, 0, 1.0, attack=.5)
        else:
            E(t, 'marimba', ch[0], 1.1, .14, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .1, -.2)
            for j in (0, 2): E(t + j * B, 'frame_drum', 45, .4, .06, 0)
            if not cabin:
                for j, s in enumerate(TUNE): E(t + j * B / 2, 'recorder', ch[1 + s % 3] + 12, .45 * B, .035, -.25) if j % 2 == 0 else None
        if creek:
            for j in range(8): E(t + j * B / 2, 'marimba', ch[1 + (j * 2) % 3] + 12, .3, .04, .35)
        if dock:
            for j in range(4): E(t + j * B, 'harp', ch[1 + j % 3] + 12, B, .06, .3)
        if cabin:
            for j in range(4): E(t + j * B + B / 2, 'woodblock', 72, .2, .04, .35)
            for p in ch[1:]: E(t, 'vibraphone_hard', p, 3 * B, .03, .05)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('wipe', 'splash', 'tear', 'flip') and e['t'] > 1: E(e['t'], 'tubular_bells', 67, 1.0, .03, 0)
        if e['type'] in ('pop', 'flag') and e['t'] > 1: E(e['t'], 'glockenspiel', [79, 83, 86, 91][int(e['t'] * 3) % 4], .8, .035, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 79, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 86, 1.0, .07, 0)
    end = dur - 2.3
    for i, p in enumerate([43, 50, 55, 59, 62, 67, 71]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [43, 55, 59, 62, 67]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'hand_chimes', 79, 1.3, .1, .2)
