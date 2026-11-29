"""Score for "Language revitalization and documentation": a patient, hopeful bed in E-flat major at 96 bpm, all VCSL (CC0).
A harp ostinato like a recorder's steady tick, vibraphone pads, a marimba answer that grows a note each phrase (new
speakers), glockenspiel on the turns, hand chimes on each pop, bowed vibraphone alone under the catch, resolved at the end.
"""
MUSIC_GAIN = 1.3
B = 60 / 96
CH = {'Eb': [39, 51, 55, 58], 'Cm': [36, 48, 51, 55], 'Ab': [44, 48, 51, 56], 'Bb': [46, 50, 53, 58], 'Fm': [41, 53, 56, 60], 'Gm': [43, 50, 55, 58]}
PROG = ['Eb', 'Cm', 'Ab', 'Bb']
LOW = ['Cm', 'Ab', 'Fm', 'Bb']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['r7'] - .3, vo['r8'] - .3
    t, k = 0.1, 0
    while t < dur - 3.2:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .11, 0, 1.0, attack=.6)
            E(t, 'harp', ch[0] + 12, 2.4, .2, -.2)
        else:
            for j in range(8): E(t + j * .5 * B, 'harp', [ch[0] + 12, ch[2] + 12, ch[1] + 12, ch[2] + 12][j % 4], .7, .16 if j % 4 == 0 else .1, -.25)
            for j, p in enumerate(ch[1:]): E(t + j * .04, 'vibraphone', p + 12, 2.0, .06, -.2 + .2 * j)
            n = 1 + k % 4
            for j in range(n): E(t + (2 + j * .5) * B, 'marimba', [ch[3], ch[2], ch[1], ch[3] + 2][j] + 24, .4, .1, .25)
            if k % 2: E(t + 3.5 * B, 'glockenspiel', ch[3] + 24, .8, .07, .35)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [75, 79, 82, 87][int(e['t'] * 3) % 4], 1.0, .1, e.get('pan', 0))
        if e['type'] == 'tick': E(e['t'], 'xylophone', 87, .25, .08, e.get('pan', 0))
    end = dur - 3.0
    for i, p in enumerate([51, 55, 58, 63, 67, 70, 75]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [51, 63, 67, 70, 75]: E(end + .1, 'vibraphone', p, 2.6, .2, 0)
    E(end + .1, 'harp', 39, 2.4, .3, 0); E(end + .2, 'glockenspiel', 87, 1.4, .13, .2)
