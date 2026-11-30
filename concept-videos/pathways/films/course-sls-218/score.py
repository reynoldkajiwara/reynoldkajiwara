"""Score for "SLS 218, Introduction to Second Language Learning and Technology": an evening fairground waltz in B-flat major
at 144 bpm (three beats to the bar), all VCSL (CC0). Glockenspiel plays a carousel tune over a marimba oom-pah-pah and a
triangle on each downbeat, with vibraphone holding the chords; the fortune-machine booth thins to harpsichord and bowed
vibraphone, the fairground brings the waltz back, and the end title closes with a harp run and hand chimes.
"""
B = 60 / 144
CH = {'Bb': [46, 58, 62, 65], 'Gm': [43, 55, 58, 62], 'Eb': [51, 55, 58, 63], 'F': [41, 57, 60, 65], 'Cm': [48, 55, 60, 63], 'Dm': [50, 57, 62, 65]}
PROG = ['Bb', 'Gm', 'Eb', 'F', 'Bb', 'Dm', 'Eb', 'F']
BOOTH = ['Cm', 'Gm', 'Eb', 'F']
TUNE = [[0, 2, 4], [4, 2, 0], [1, 2, 3], [2, 1, 0]]   # chord-tone steps for the glockenspiel, per bar pattern


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    b0, b1 = vo['t4'] - .5, vo['t4'] + 4.6
    t, k = 0.1, 0
    while t < dur - 2.5:
        booth = b0 <= t < b1
        ch = CH[(BOOTH[k % 4] if booth else PROG[k % 8])]
        if booth:
            for j in range(3): E(t + j * B, 'harpsichord', ch[1 + j % 3] + 12, .5, .07, .2)
            if k % 2 == 0:
                for p in ch[1:]: E(t, 'vibraphone_bowed', p, 6 * B, .06, 0, 1.0, attack=.4)
        else:
            E(t, 'marimba', ch[0], .9, .16, -.2)
            for j in (1, 2): E(t + j * B, 'marimba', ch[1 + j], .4, .07, -.1)
            E(t, 'triangle', 93, .6, .02, .4)
            tones = ch[1:] + [ch[1] + 12, ch[2] + 12]
            for j, s in enumerate(TUNE[k % 4]): E(t + j * B, 'glockenspiel', tones[s] + 12, .6, .05 if j else .07, .25)
            for p in ch[1:]: E(t, 'vibraphone', p, 2.8 * B, .03, .05)
        t += 3 * B; k += 1
    for e in ev:
        if e['type'] in ('wipe', 'whip', 'flip', 'paper') and e['t'] > 1: E(e['t'], 'tubular_bells', 77, 1.0, .03, 0)
        if e['type'] in ('pop', 'bubble'): E(e['t'], 'glockenspiel', [94, 98, 101, 106][int(e['t'] * 3) % 4], 1.0, .04, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 94, 1.0, .08, 0)
    end = dur - 2.3
    for i, p in enumerate([46, 53, 58, 62, 65, 70, 74]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [46, 58, 62, 65, 70]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 94, 1.3, .1, .2)
