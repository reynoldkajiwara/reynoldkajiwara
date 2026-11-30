"""Score for "SLS 280, Bilingualism: Cognition and Culture": a harbour morning in E-flat major at 100 bpm, all VCSL (CC0).
Harp rolls like water over marimba bass, hand chimes ring a buoy figure every second bar and vibraphone holds the chords; under
the fog at the newsstand the pattern thins to bowed vibraphone and a low frame drum, the beam brings the water back, and the end
title closes with a harp run and hand chimes.
"""
B = 60 / 100
MUSIC_GAIN = 1.0   # the harp rolls are dense, so the music sits lower under the voice than the default
CH = {'Eb': [39, 55, 58, 63], 'Cm': [36, 55, 60, 63], 'Ab': [44, 56, 60, 63], 'Bb': [46, 58, 62, 65], 'Fm': [41, 56, 60, 65], 'Gm': [43, 55, 58, 62]}
PROG = ['Eb', 'Cm', 'Ab', 'Bb']
FOG = ['Cm', 'Fm', 'Ab', 'Gm']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    f0, f1 = vo['h2'] + 1.0, vo['h2'] + 4.4
    t, k = 0.1, 0
    while t < dur - 2.5:
        foggy = f0 <= t < f1
        ch = CH[(FOG if foggy else PROG)[k % 4]]
        if foggy:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p, 4 * B, .08, 0, 1.0, attack=.6)
            E(t, 'frame_drum', 40, 1.0, .05, 0); E(t + 2 * B, 'frame_drum', 40, 1.0, .035, 0)
        else:
            E(t, 'marimba', ch[0] + 12, 1.4, .14, -.2); E(t + 2 * B, 'marimba', ch[0] + 19, .9, .09, -.2)
            for j in range(8): E(t + j * B / 2, 'harp', ch[1 + j % 3] + (12 if j >= 4 else 0), 1.0, .06 if j % 2 else .08, -.1 + .05 * j)
            if k % 2 == 1: E(t + 3 * B, 'hand_chimes', ch[3] + 12, 1.2, .04, .3)
            for p in ch[1:]: E(t, 'vibraphone', p, 3.6 * B, .03, .05)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('wipe', 'splash', 'paper', 'zoom') and e['t'] > 1: E(e['t'], 'tubular_bells', 75, 1.0, .03, 0)
        if e['type'] in ('pop', 'bubble'): E(e['t'], 'glockenspiel', [87, 91, 94, 99][int(e['t'] * 3) % 4], 1.0, .04, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 87, 1.0, .08, 0)
    end = dur - 2.3
    for i, p in enumerate([51, 58, 63, 67, 70, 75, 79]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [39, 55, 58, 63, 67]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 87, 1.3, .1, .2)
