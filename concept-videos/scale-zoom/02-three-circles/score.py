"""Score for Three Circles: 90 bpm (a beat = 0.667 s), G major, all from VCSL (CC0). The music widens with the map:
the Inner Circle on a soft vibraphone alone, the Outer Circle adds a walking marimba, the Expanding Circle adds harp and
glockenspiel; the argument is the full band; the limits thin out to a bowed pad and single bells; the end resolves on G.
"""
MUSIC_GAIN = 1.8   # this score is sparser: lift it to about 10 dB under the voice
B = 60 / 90
PULL = [(15.2, 16.9), (24.2, 25.9)]
PROG = [[55, 59, 62, 67], [52, 55, 59, 64], [48, 52, 55, 60], [50, 54, 57, 62]]


def bar_loop(E, t0, t1, fn):
    t, k = t0, 0
    while t < t1 - 0.2:
        fn(t, PROG[k % 4], k); t += 4 * B; k += 1


def score(E, ev, dur):
    E(0.0, 'hand_chimes', 79, 1.4, .3, 0)
    for p in [55, 62, 67]: E(0.25, 'vibraphone_bowed', p, 3.0, .22, 0, 1.0, attack=.6)
    def inner(t, ch, k):
        E(t, 'harp', ch[0] - 12, 1.4, .42, 0)
        for j, p in enumerate(ch + [ch[1] + 12]): E(t + j * B / 2, 'vibraphone', p, 1.0, .24, -.1 + .05 * j)
    bar_loop(E, 2.6, 15.2, inner)
    def outer(t, ch, k):
        inner(t, ch, k)
        for j in range(8): E(t + j * B / 2, 'marimba', ch[[0, 2, 1, 3, 2, 1, 3, 2][j]] + 12, .3, .2 + .05 * (j % 2 == 0), .25)
    bar_loop(E, 16.9, 24.2, outer)
    def expand(t, ch, k):
        outer(t, ch, k)
        for j in range(4): E(t + j * B + B / 2, 'harp', ch[(j + 1) % 4] + 24, .8, .22, .35)
        E(t + 2 * B, 'glockenspiel', ch[3] + 24, .8, .16, -.3)
    bar_loop(E, 25.9, 31.6, expand)
    for (a, b) in PULL:
        for i, p in enumerate([55, 59, 62, 67, 71, 74, 79, 83]): E(a + (b - a) * .8 * i / 8, 'harp', p, .7, .25 + .02 * i, -.3 + .08 * i)
        E(a, 'sus_cymbal', 'cresc', None, .3, 0, .6)
    # the argument (31.6-42): full band; a bell for each of Kachru's labels; the plural lands on a chord
    bar_loop(E, 31.6, 41.6, expand)
    for e in ev:
        if e['type'] == 'pop' and 32 < e['t'] < 36: E(e['t'], 'glockenspiel', 86, .9, .26, -.3)
    for p in [55, 62, 67, 71, 74]: E(40.6, 'vibraphone', p, 2.0, .34, 0)
    E(40.6, 'triangle', 'open', None, .3, .3)
    # the limits (42-54.9): thin, a bowed pad and single bells; a wobble when the engineer hops
    for p in [52, 59, 64]: E(42.0, 'vibraphone_bowed', p, 6.4, .2, 0, 1.0, attack=.8)
    for p in [50, 57, 62]: E(48.6, 'vibraphone_bowed', p, 6.2, .2, 0, 1.0, attack=.8)
    for tt, p in [(44.2, 76), (46.4, 79), (50.5, 74), (51.3, 76), (52.1, 74)]: E(tt, 'hand_chimes', p, 1.2, .24, .3)
    for e in ev:
        if e['type'] == 'land' and e['t'] > 49: E(e['t'], 'marimba', 67, .3, .3, .5)
    E(53.3, 'glockenspiel', 79, 1.0, .3, 0)
    # the end: back out, G major
    end = 55.1
    for i, p in enumerate([55, 59, 62, 67, 71, 74, 79, 83, 86]): E(end + 0.12 * i, 'harp', p, .9, .3 + .02 * i, -.4 + .1 * i)
    for p in [43, 55, 62, 67, 71]: E(end + 1.2, 'vibraphone', p, 2.4, .36, 0)
    E(end + 1.2, 'harp', 43, 2.0, .5, 0); E(end + 1.25, 'glockenspiel', 86, 1.4, .28, .2); E(end + 1.2, 'triangle', 'open', None, .28, .3)
