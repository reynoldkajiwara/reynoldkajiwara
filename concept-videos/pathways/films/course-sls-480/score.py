"""Score for "SLS 480, (Alpha) Topics in Second Language Studies": a breezy beach waltz in E-flat major at 132 bpm (three beats
to the bar), all VCSL (CC0). A marimba bass on the downbeat, hard vibraphone on the two upbeats and a shaker like surf carry the
beach; each kite that rises for an area rings its own nepal bell and a triangle answers; on the sand a recorder sings over a harp
that climbs with the coached kite; under the awning a harpsichord picks out the parts as the kite is built; and at sunset bowed
vibraphone holds the chords while a glockenspiel marks the three researchers, before a harp run and hand chimes close the end title.
"""
B = 60 / 132
CH = {'Eb': [39, 55, 58, 63], 'Ab': [44, 56, 60, 63], 'Bb': [46, 58, 62, 65], 'Cm': [36, 55, 60, 63], 'Fm': [41, 56, 60, 65], 'Gm': [43, 55, 58, 62]}
PROG = ['Eb', 'Ab', 'Eb', 'Bb', 'Cm', 'Ab', 'Fm', 'Bb']
SUNSET = ['Ab', 'Eb', 'Cm', 'Bb']
TUNE = [70, 72, 75, 74, 72, 70, 67, 70]
KITES = [79, 82, 84, 87, 91]
MUSIC_GAIN = 1.6


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    f0, b0, s0 = vo['s3'] - .6, vo['s4'] - .6, vo['s5'] - .6
    t, k = 0.1, 0
    while t < dur - 2.4:
        sun = t >= s0; ch = CH[(SUNSET if sun else PROG)[(k // 2) % (4 if sun else 8)]]
        beach, fly, build = t < f0, f0 <= t < b0, b0 <= t < s0
        E(t, 'marimba', ch[0], 1.0, .13, -.2)
        if not sun:
            for j in (1, 2): E(t + j * B, 'vibraphone_hard', ch[j] + 12, .4, .035, .25)
            for j in range(6): E(t + j * B / 2, 'shaker', 60, .1, .018 if j % 2 else .026, .4)
        if beach and k % 2 == 0: E(t, 'harp', ch[3] + 12, 1.2, .05, .2)
        if fly:
            E(t, 'recorder', TUNE[k % 8], 2 * B, .032, -.2); E(t + 2 * B, 'recorder', TUNE[(k + 1) % 8], .9 * B, .028, -.2)
            for j in range(3): E(t + j * B, 'harp', ch[1 + j] + 12 + (12 if k % 2 else 0), .6, .04, .3)
        if build:
            for j in range(3): E(t + j * B, 'harpsichord', ch[1 + (j + k) % 3] + 12, .35, .03, .3)
        if sun:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 3 * B, .04, 0, 1.0, attack=.4)
            E(t + B, 'vibraphone', ch[2] + 12, .6, .03, .2)
        t += 3 * B; k += 1
    for e in ev:
        if e['type'] == 'kite': E(e['t'], 'nepal_bells', KITES[e.get('i', 0) % 5], 1.4, .05, e.get('pan', 0)); E(e['t'] + .15, 'triangle', 88, .8, .02, e.get('pan', 0))
        if e['type'] == 'lift': E(e['t'], 'nepal_bells', 75, 1.4, .05, e.get('pan', 0))
        if e['type'] in ('tear', 'splash') and 1 < e['t'] < dur - 3: E(e['t'], 'hand_chimes', 75, 1.0, .04, 0)
        if e['type'] == 'land' and 1 < e['t'] < dur - 3: E(e['t'], 'glockenspiel', 87, .8, .03, e.get('pan', 0))
        if e['type'] == 'pop' and e['t'] > 1: E(e['t'], 'glockenspiel', [82, 87, 91, 94][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 87, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 82, 1.0, .07, 0)
    end = dur - 2.6
    for i, p in enumerate([51, 55, 58, 63, 67, 70, 75]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [39, 55, 58, 63, 67]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'nepal_bells', 75, 1.6, .05, 0); E(end + .3, 'hand_chimes', 87, 1.3, .1, .2)
