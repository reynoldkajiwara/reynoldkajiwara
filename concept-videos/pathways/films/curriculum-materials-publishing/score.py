"""Score for "Curriculum, materials and educational publishing": an orderly, page-turning bed in B-flat major at 96 bpm,
all VCSL (CC0). A marimba figure that steps up the scale in order (sequence), vibraphone chords held like pages, a
xylophone tick like a typewriter on the editor's desk, glockenspiel on the turns; under the catch the figure stops and a
bowed vibraphone holds a slightly falling pair of chords; it resolves on the end title.
"""
MUSIC_GAIN = 1.25
B = 60 / 96
CH = {'Bb': [46, 50, 53, 58], 'Gm': [43, 50, 55, 58], 'Eb': [39, 51, 55, 58], 'F': [41, 53, 57, 60], 'Cm': [36, 48, 51, 55], 'Dm': [38, 50, 53, 57]}
PROG = ['Bb', 'Gm', 'Eb', 'F']
LOW = ['Cm', 'Gm', 'Eb', 'F']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['m7'] - .3, vo['m8'] - .3
    ed0, ed1 = vo['m2'] - .3, vo['m3'] - .3
    t, k = 0.1, 0
    while t < dur - 2.9:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12 - (k % 2), 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'marimba', ch[0] + 12, 1.6, .15, -.2)
        else:
            for p in ch[1:]: E(t, 'vibraphone', p + 12, 3.6 * B, .05, .2)
            for j in range(4): E(t + j * B, 'marimba', ch[0] + 12 + [0, 2, 4, 5][j] + (0 if k % 2 == 0 else 7), .45, .12 if j == 0 else .08, -.25)
            if ed0 <= t < ed1:
                for j in range(8): E(t + j * .5 * B, 'xylophone', 82 + (j % 2) * 2, .12, .035, .4)
            if k % 2: E(t + 3.5 * B, 'glockenspiel', ch[3] + 24, .8, .055, .35)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [82, 86, 89, 94][int(e['t'] * 3) % 4], 1.0, .09, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'glockenspiel', 94, 1.0, .08, 0)
    end = dur - 2.7
    for i, p in enumerate([46, 50, 53, 58, 62, 65, 70]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [46, 58, 62, 65, 70]: E(end + .1, 'vibraphone', p, 2.4, .2, 0)
    E(end + .1, 'marimba', 34, 2.0, .3, 0); E(end + .2, 'glockenspiel', 94, 1.4, .12, .2)
