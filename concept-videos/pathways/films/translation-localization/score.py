"""Score for "Translation and localization": a rocking river bed in A minor and C major, 6/8 at 84 bpm, all VCSL (CC0).
A harp ostinato that rocks like water, strumstick on the off-beats, a marimba bass, recorder phrases that cross from one
register to another like a page crossing the desk, tubular bells on the scene changes; under the catch the rocking slows and a
bowed vibraphone holds an unsettled chord; it resolves in C on the end title.
"""
MUSIC_GAIN = 1.2
B = 60 / 84 / 2          # one eighth note; a bar of 6/8 is 6 * B
CH = {'Am': [45, 57, 60, 64], 'F': [41, 57, 60, 65], 'C': [48, 55, 60, 64], 'G': [43, 55, 59, 62], 'Dm': [38, 57, 62, 65], 'E': [40, 56, 59, 64]}
PROG = ['Am', 'F', 'C', 'G']
LOW = ['Dm', 'E', 'Dm', 'E']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['m7'] - .3, vo['m8'] - .3
    t, k = 0.1, 0
    while t < dur - 2.7:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 6 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'marimba', ch[0] + 12, 1.6, .14, -.2)
        else:
            E(t, 'marimba', ch[0] + 12, 1.0, .15, -.2)
            for j in range(6): E(t + j * B, 'harp', ch[1 + [0, 1, 2, 1, 2, 1][j]] + 12, .7, .09 if j else .12, .2)
            for j in (2, 5): E(t + j * B, 'strumstick', ch[1] + 12, .3, .05, -.35)
            if k % 2 == 1: E(t + 3 * B, 'recorder', ch[3] + 12, 3 * B, .05, .3, attack=.08)
        t += 6 * B; k += 1
    for e in ev:
        if e['type'] in ('splash', 'spin', 'split', 'flap', 'pull'): E(e['t'], 'tubular_bells', 76, 1.6, .05, 0)
        if e['type'] == 'title': E(e['t'], 'glockenspiel', 88, 1.0, .07, 0)
        if e['type'] == 'ring': E(e['t'], 'hand_chimes', 81 if e.get('pan', 0) < 0 else 84, 1.2, .08, e.get('pan', 0))
    end = dur - 2.5
    for i, p in enumerate([48, 52, 55, 60, 64, 67, 72]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [48, 60, 64, 67, 72]: E(end + .1, 'vibraphone', p, 2.2, .2, 0)
    E(end + .1, 'marimba', 36, 2.0, .3, 0); E(end + .2, 'tubular_bells', 72, 1.8, .06, .2)
