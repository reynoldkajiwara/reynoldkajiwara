"""Score for "Graduate school, research and academia": a dig-site walk in E flat at 100 bpm, all VCSL (CC0).
Mbira plays an interlocking pattern like steady digging, frame drum and shaker keep the walk, vibraphone holds the chords and
harpsichord adds a scholarly turn at the end of each phrase. Under the catch the pattern thins to bowed vibraphone and a lone
mbira; the morning brings the walk back, and the end title closes with a harp run and hand chimes.
"""
B = 60 / 100
CH = {'Eb': [39, 55, 58, 63], 'Cm': [36, 55, 60, 63], 'Ab': [44, 56, 60, 63], 'Bb': [46, 58, 62, 65], 'Fm': [41, 56, 60, 65], 'Gm': [43, 55, 58, 62]}
PROG = ['Eb', 'Cm', 'Ab', 'Bb']
LOW = ['Cm', 'Fm', 'Gm', 'Fm']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['r5'] - .3, vo['r6'] - .3
    t, k = 0.1, 0
    while t < dur - 2.4:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            for j in range(4): E(t + j * B, 'mbira', ch[1 + j % 3] + 12, .5, .035, .2)
        else:
            E(t, 'frame_drum', 45, .4, .06, 0); E(t + 2 * B, 'frame_drum', 45, .4, .04, 0)
            for j in range(8): E(t + j * B / 2, 'mbira', ch[1 + (j * 2) % 3] + 12 + (12 if j % 4 == 3 else 0), .4, .04, -.25 if j % 2 else .25)
            for j in range(4): E(t + j * B + B / 2, 'shaker', 60, .15, .015, .3)
            for p in ch[1:]: E(t, 'vibraphone', p, 3.6 * B, .04, .1)
            E(t, 'marimba', ch[0] + 12, 1.2, .1, -.1)
            if k % 2:
                for j, d in enumerate([0, 2, 3, 2]): E(t + 3 * B + j * B / 4, 'harpsichord', ch[3] + 12 + d, .2, .03, -.3)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('wipe', 'whip', 'snip', 'tear') and e['t'] > 1: E(e['t'], 'tubular_bells', 75, 1.2, .035, 0)
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [87, 91, 94, 99][int(e['t'] * 3) % 4], 1.0, .05, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 87, 1.0, .08, 0)
    end = dur - 2.2
    for i, p in enumerate([39, 46, 51, 55, 58, 63, 67]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [39, 51, 55, 58, 63]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 87, 1.3, .1, .2)
