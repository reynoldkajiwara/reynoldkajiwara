"""Score for "SLS 150, Learning Languages and Communicating Interculturally in a Global Multilingual World": a museum stroll in
D major at 96 bpm, all VCSL (CC0). Harp arpeggios and marimba bass carry the walk through the galleries, recorder adds a
phrase at the end of every second bar and vibraphone holds the chords; the stone hall brings in harpsichord, the portrait
gallery thins to bowed vibraphone, and the end title closes with a harp run and hand chimes.
"""
B = 60 / 96
CH = {'D': [38, 54, 57, 62], 'Bm': [35, 54, 59, 62], 'G': [43, 55, 59, 62], 'A': [45, 52, 57, 61], 'Em': [40, 55, 59, 64], 'F#m': [42, 54, 57, 61]}
PROG = ['D', 'G', 'Bm', 'A']
SOFT = ['Bm', 'G', 'Em', 'A']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    old0, old1, soft0, soft1 = vo['q2'] - .5, vo['q3'] - .5, vo['q3'] - .5, vo['q4'] - .5
    t, k = 0.1, 0
    while t < dur - 2.6:
        soft = soft0 <= t < soft1
        ch = CH[(SOFT if soft else PROG)[k % 4]]
        if soft:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .08, 0, 1.0, attack=.5)
            E(t, 'marimba', ch[0] + 12, 1.6, .1, -.2)
        else:
            E(t, 'marimba', ch[0] + 12, 1.2, .14, -.2); E(t + 2 * B, 'marimba', ch[0] + 19, .8, .09, -.2)
            for j in range(8): E(t + j * B / 2, 'harp', ch[1 + j % 3] + (12 if j >= 4 else 0), .8, .06, .2)
            for p in ch[1:]: E(t, 'vibraphone', p, 3.6 * B, .03, .1)
            if old0 <= t < old1:
                for j, d in enumerate([0, 2, 4, 2]): E(t + 3 * B + j * B / 4, 'harpsichord', ch[2] + 12 + d, .2, .03, -.3)
            elif k % 2: E(t + 3 * B, 'recorder', ch[3] + 12, B * .9, .05, -.3)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('zoom', 'wipe', 'whip', 'flip', 'paper') and e['t'] > 1: E(e['t'], 'tubular_bells', 74, 1.0, .03, 0)
        if e['type'] in ('pop', 'bubble', 'ding'): E(e['t'], 'glockenspiel', [86, 90, 93, 98][int(e['t'] * 3) % 4], 1.0, .05, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 86, 1.0, .08, 0)
    end = dur - 2.4
    for i, p in enumerate([38, 45, 50, 54, 57, 62, 66]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [38, 50, 54, 57, 62]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 86, 1.3, .1, .2)
