"""Score for "Computational linguistics, NLP and AI language data": a starlit night bed in E minor at 92 bpm, all VCSL (CC0).
A harpsichord pattern that ticks like a machine, a hard vibraphone holding open fifths, frame drum and shaker on the off-beats,
nepal bells for the stars; under the catch the pattern thins to a bowed vibraphone and a gusting shaker; it resolves to
G major at dawn on the end title.
"""
MUSIC_GAIN = 1.15
B = 60 / 92
CH = {'Em': [40, 52, 55, 59], 'C': [36, 52, 55, 60], 'G': [43, 55, 59, 62], 'D': [38, 54, 57, 62], 'Am': [45, 57, 60, 64], 'B': [47, 54, 59, 63]}
PROG = ['Em', 'C', 'G', 'D']
LOW = ['Am', 'B', 'Am', 'B']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['m6'] - .3, vo['m7'] - .3
    t, k = 0.1, 0
    while t < dur - 2.6:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            for j in range(8): E(t + j * .5 * B, 'shaker', 70, .1, .03 + .03 * (j % 3 == 0), .3)
        else:
            E(t, 'vibraphone_hard', ch[0] + 12, 3.6 * B, .08, -.2); E(t, 'vibraphone_hard', ch[0] + 19, 3.6 * B, .06, .2)
            for j in range(8): E(t + j * .5 * B, 'harpsichord', ch[1 + (j * 2) % 3] + 12, .3, .06 if j % 2 else .08, .25)
            for j in (1, 3): E(t + j * B, 'frame_drum', 50, .3, .08, -.3)
            if k % 2: E(t + 2.5 * B, 'nepal_bells', ch[3] + 24, 1.2, .04, .4)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [88, 91, 95, 100][int(e['t'] * 3) % 4], 1.0, .06, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'nepal_bells', 88, 1.4, .07, 0)
    end = dur - 2.4
    for i, p in enumerate([43, 47, 50, 55, 59, 62, 67]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [43, 55, 59, 62, 67]: E(end + .1, 'vibraphone', p, 2.2, .2, 0)
    E(end + .1, 'marimba', 31, 2.0, .3, 0); E(end + .2, 'glockenspiel', 91, 1.4, .1, .2)
