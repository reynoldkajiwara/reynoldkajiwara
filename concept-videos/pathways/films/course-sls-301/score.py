"""Score for "SLS 301, Basic Language Concepts for Second Language Learning, Teaching, and Use": a weaver's afternoon in C major
at 96 bpm, all VCSL (CC0). Xylophone and strumstick interlock like a shuttle crossing the warp over marimba bass, a shaker keeps
the treadle and vibraphone holds the chords; the loom thins to recorder and bowed vibraphone, the pinboard brings the shuttle
back, and the end title closes with a harp run and hand chimes.
"""
B = 60 / 96
CH = {'C': [36, 55, 60, 64], 'Am': [45, 57, 60, 64], 'F': [41, 57, 60, 65], 'G': [43, 55, 59, 62], 'Dm': [38, 57, 62, 65], 'Em': [40, 55, 59, 64]}
PROG = ['C', 'Am', 'F', 'G']
LOOM = ['F', 'Dm', 'Am', 'G']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    l0, l1 = vo['s4'] - .5, vo['s5'] - .5
    t, k = 0.1, 0
    while t < dur - 2.5:
        loom = l0 <= t < l1
        ch = CH[(LOOM if loom else PROG)[k % 4]]
        if loom:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p, 4 * B, .07, 0, 1.0, attack=.5)
            for j, s in enumerate([1, 2, 3, 2]): E(t + j * B, 'recorder', ch[s] + 12, .9 * B, .05, .2)
        else:
            E(t, 'marimba', ch[0], 1.2, .15, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .1, -.2)
            for j in range(8):
                if j % 2 == 0: E(t + j * B / 2, 'xylophone', ch[1 + (j // 2) % 3] + 12, .3, .05, -.3)
                else: E(t + j * B / 2, 'strumstick', ch[1 + (j // 2 + 1) % 3], .5, .07, .3)
            for j in range(4): E(t + j * B + B / 2, 'shaker', 66, .12, .03, .35)
            for p in ch[1:]: E(t, 'vibraphone', p, 3.6 * B, .03, .05)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('wipe', 'flip', 'zoom') and e['t'] > 1: E(e['t'], 'tubular_bells', 72, 1.0, .03, 0)
        if e['type'] in ('pop', 'lock'): E(e['t'], 'glockenspiel', [84, 88, 91, 96][int(e['t'] * 3) % 4], 1.0, .04, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 84, 1.0, .08, 0)
    end = dur - 2.3
    for i, p in enumerate([48, 55, 60, 64, 67, 72, 76]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [36, 55, 60, 64, 67]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 84, 1.3, .1, .2)
