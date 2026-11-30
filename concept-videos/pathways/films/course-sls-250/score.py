"""Score for "SLS 250, Topics in Learning and Using Second Languages": a bakery morning in A major at 84 bpm in a lilting
six-eight, all VCSL (CC0). Mbira picks a rocking pattern over marimba bass, a woodblock taps the dough on each half bar and
vibraphone holds the chords; inside the oven the pattern thins to bowed vibraphone and harp, the bench brings the rocking back,
and the end title closes with a harp run and hand chimes.
"""
B = 60 / 84
CH = {'A': [45, 57, 61, 64], 'F#m': [42, 54, 57, 61], 'D': [50, 57, 62, 66], 'E': [52, 56, 59, 64], 'Bm': [47, 54, 59, 62], 'C#m': [49, 56, 61, 64]}
PROG = ['A', 'F#m', 'D', 'E']
WARM = ['D', 'Bm', 'F#m', 'E']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    o0, o1 = vo['b3'] + 5.0, vo['b4'] - .5
    t, k = 0.1, 0
    while t < dur - 2.5:
        oven = o0 <= t < o1
        ch = CH[(WARM if oven else PROG)[k % 4]]
        if oven:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B, .07, 0, 1.0, attack=.5)
            for j in range(6): E(t + j * B * 2 / 3, 'harp', ch[1 + j % 3] + (12 if j > 2 else 0), 1.0, .08, -.2 + .08 * j)
        else:
            E(t, 'marimba', ch[0], 1.4, .15, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .9, .1, -.2)
            for j in range(12): E(t + j * B / 3, 'mbira', ch[1 + (j * 2) % 3] + (12 if j % 6 == 3 else 0), .5, .07 if j % 3 else .1, .25)
            for j in (0, 6): E(t + j * B / 3, 'woodblock', 76, .2, .03, .35)
            for p in ch[1:]: E(t, 'vibraphone', p, 3.6 * B, .03, .05)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('wipe', 'whip', 'tear', 'zoom', 'snip') and e['t'] > 1: E(e['t'], 'tubular_bells', 76, 1.0, .03, 0)
        if e['type'] in ('pop', 'bubble'): E(e['t'], 'glockenspiel', [88, 92, 95, 100][int(e['t'] * 3) % 4], 1.0, .04, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 88, 1.0, .08, 0)
    end = dur - 2.3
    for i, p in enumerate([45, 52, 57, 61, 64, 69, 73]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [45, 57, 61, 64, 69]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 88, 1.3, .1, .2)
