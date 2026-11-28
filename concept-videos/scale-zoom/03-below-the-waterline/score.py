"""Score for Below the Waterline: 84 bpm (a beat = 0.714 s), A major, all from VCSL (CC0). Above the water: glockenspiel
and vibraphone, bright and sparse. The dive: a falling harp run and a cymbal swell. Under the water: a bowed vibraphone
pad with a slow marimba pulse (the shared base), hand chimes for each named part. The stream at the end: harp arpeggios
rising, resolving on A major.
"""
MUSIC_GAIN = 1.8   # this score is sparser: lift it to about 10 dB under the voice
B = 60 / 84
DIVE = (10.9, 13.0)
WIDE = (20.4, 22.2)


def score(E, ev, dur):
    for p in [57, 64, 69]: E(0.2, 'vibraphone_bowed', p, 3.0, .22, 0, 1.0, attack=.5)
    t = 0.3; k = 0
    while t < DIVE[0] - 0.2:
        ch = [[57, 61, 64, 69], [54, 57, 61, 66], [50, 54, 57, 62], [52, 56, 59, 64]][k % 4]
        E(t, 'harp', ch[0] - 12, 1.4, .4, 0)
        for j, p in enumerate(ch): E(t + j * B, 'vibraphone', p + 12, 1.0, .22, -.2 + .12 * j)
        E(t + 2 * B, 'glockenspiel', ch[3] + 24, .8, .14, .3)
        t += 4 * B; k += 1
    for i, p in enumerate([93, 88, 85, 81, 76, 73, 69, 64, 61, 57, 52, 49]): E(DIVE[0] + 1.6 * i / 12, 'harp', p, .7, .3, .4 - .07 * i)
    E(DIVE[0], 'sus_cymbal', 'cresc', None, .3, 0, .6)
    # under the water: the shared base
    for p in [45, 52, 57, 61]: E(DIVE[1] - 0.2, 'vibraphone_bowed', p + 12, 8.0, .2, 0, 1.0, attack=1.0)
    t = DIVE[1]; k = 0
    while t < dur - 3.2:
        ch = [[45, 52, 57, 61], [42, 49, 54, 57], [38, 45, 50, 54], [40, 47, 52, 56]][k % 4]
        E(t, 'marimba', ch[0] + 12, 1.0, .4, 0); E(t + 2 * B, 'marimba', ch[1] + 12, .8, .3, 0)
        if t > WIDE[1]:
            for j in range(4): E(t + j * B + B / 2, 'harp', ch[(j + 1) % 4] + 24, .8, .2, .3)
        t += 4 * B; k += 1
    for tt in [20.4, 28.8, 38.8]:
        for p in ([57, 64, 69] if tt != 28.8 else [54, 61, 66]): E(tt, 'vibraphone_bowed', p, 7.0, .18, 0, 1.0, attack=.9)
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', 81 + 4 * (int(e['t'] * 3) % 3), 1.2, .24, e.get('pan', 0))
        if e['type'] == 'flag': E(e['t'], 'glockenspiel', 88, 1.0, .3, .3)
    # the stream at the end: rising harp, then A major
    for i in range(16): E(39.8 + i * 0.26, 'harp', [57, 61, 64, 69, 73, 76, 81, 85][i % 8], .7, .26 + .01 * i, -.4 + .05 * i)
    end = dur - 3.1
    for p in [45, 57, 64, 69, 73, 76]: E(end, 'vibraphone', p, 2.6, .34, 0)
    E(end, 'harp', 45, 2.2, .5, 0); E(end, 'triangle', 'open', None, .26, .3); E(end + .1, 'glockenspiel', 88, 1.5, .28, .2)
    E(end + 1.1, 'hand_chimes', 93, 1.4, .2, .2)


def ambience(N, SR, rng, lp, bp, brown):
    """A low water bed under the surface, from the dive on."""
    import numpy as np
    t = np.arange(N) / SR
    bed = lp(brown(N / SR + .1)[:N], 260) * np.clip((t - 11.0) / 0.8, 0, 1) * .03
    return np.stack([bed, np.roll(bed, 997)], 1)
