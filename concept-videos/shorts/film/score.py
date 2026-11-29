"""Score for the Below the Waterline Short: a light, warm bed in D major at 96 bpm, all from VCSL (CC0).
Above the water: a soft marimba pulse with vibraphone chords and a little glockenspiel. The dive: a falling harp run and a
cymbal swell. Under the water: a bowed vibraphone pad under the same pulse, chimes on the reveals. The payoff: rising harp,
resolving on D major as the camera returns to the surface.
"""
MUSIC_GAIN = 1.5
B = 60 / 96
CH = [[50, 54, 57, 62], [47, 50, 54, 59], [43, 47, 50, 55], [45, 49, 52, 57]]   # D, Bm, G, A


def score(E, ev, dur):
    dive = next(e['t'] for e in ev if e['type'] == 'dive')
    last_vo = max(e['t'] for e in ev if e['type'] == 'vo')
    t, k = 0.1, 0
    while t < dur - 2.6:
        ch = CH[k % 4]; under = t > dive + 1.6
        E(t, 'marimba', ch[0] + 12, 1.0, .32, -.1)
        E(t + 2 * B, 'marimba', ch[2] + 12, .8, .24, .1)
        for j in (1, 3): E(t + j * B, 'marimba', ch[3] + 12, .5, .16, .2)
        if not under:
            for j, p in enumerate(ch[1:]): E(t + j * .03, 'vibraphone', p + 12, 2.0, .16, -.2 + .2 * j)
            if k % 2 == 1: E(t + 3 * B, 'glockenspiel', ch[3] + 24, .8, .1, .3)
        else:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .14, 0, 1.0, attack=.6)
        t += 4 * B; k += 1
    for i, p in enumerate([86, 81, 78, 74, 69, 66, 62, 57, 54, 50]): E(dive + 1.4 * i / 10, 'harp', p, .7, .26, .3 - .06 * i)
    E(dive - .2, 'sus_cymbal', 'cresc', None, .22, 0, .6)
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [74, 78, 81][int(e['t'] * 3) % 3], 1.0, .14, e.get('pan', 0))
        if e['type'] == 'ring': E(e['t'], 'glockenspiel', 86, 1.4, .22, 0)
    for i in range(12): E(last_vo + .4 + i * .22, 'harp', [62, 66, 69, 74, 78, 81][i % 6], .7, .2 + .01 * i, -.3 + .05 * i)
    end = dur - 2.4
    for p in [50, 62, 66, 69, 74]: E(end, 'vibraphone', p, 2.2, .26, 0)
    E(end, 'harp', 38 + 12, 2.0, .36, 0); E(end + .1, 'glockenspiel', 86, 1.4, .2, .2)

