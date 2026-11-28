"""Score for The Long Way Down a Sentence: 96 bpm (a beat = 0.625 s), D major, one lead colour per level, all from VCSL (CC0).
Text: walking marimba. Between sentences: soft vibraphone. One sentence: xylophone. One word: harp. One sound: hand chimes
over a bowed vibraphone pad. Each dive: a harp run falling and a cymbal swell. A near-silence before the smallest level.
The finale brings everything back and resolves on D major.
"""
B = 0.625
DV = [(11.6, 12.9), (24.4, 25.6), (32.3, 33.5), (41.4, 42.9)]
BACK = (50.0, 51.8)
SCALE = [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86]


def score(E, ev, dur):
    # --- opening and the whole text (0-11.6): marimba walking 8ths, vibraphone chords on the bar
    for i, p in enumerate(SCALE[:10]): E(0.25 + 0.06 * i, 'harp', p + 12, .6, .25 + .02 * i, -.3 + .06 * i)
    prog = [[50, 54, 57, 62], [55, 59, 62, 66], [52, 57, 61, 64], [50, 54, 57, 62]]
    t = 1.25; k = 0
    while t < 11.3:
        ch = prog[k % 4]
        E(t, 'harp', ch[0] - 12, 1.2, .5, 0)
        for p in ch: E(t, 'vibraphone', p, 2.2, .26, .1)
        for j in range(8):
            tt = t + j * B / 2
            if tt >= 11.4: break
            E(tt, 'marimba', ch[[0, 2, 1, 3, 2, 1, 3, 2][j]] + 12, .3, .22 + .05 * (j % 2 == 0), .2)
        t += 4 * B * 1.0; k += 1
    E(5.3, 'glockenspiel', 86, .8, .25, -.3); E(7.7, 'glockenspiel', 88, .8, .25, -.3)
    # --- dives: a falling harp run and a cymbal swell, a thump on arrival (from the foley)
    for (a, b) in DV:
        n = 12
        for i, p in enumerate(reversed(SCALE[2:14])): E(a + (b - a) * .85 * (i / n) ** 1.1, 'harp', p, .6, .26 + .015 * i, .4 - .07 * i)
        E(a + .1, 'sus_cymbal', 'cresc', None, .35, 0, .7)
    # --- between sentences (12.9-24.4): soft vibraphone arpeggios, glockenspiel on each link
    t = 12.9; k = 0
    while t < 24.2:
        ch = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [55, 59, 62, 67, 71], [57, 61, 64, 69, 73]][k % 4]
        E(t, 'harp', ch[0] - 12, 1.4, .45, 0)
        for j in range(8):
            tt = t + j * B / 2
            if tt >= 24.3: break
            E(tt, 'vibraphone', ch[[0, 2, 3, 4, 1, 3, 2, 4][j]], .9, .24 + .04 * (j % 4 == 0), -.15)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'arc': E(e['t'] + .3, 'glockenspiel', 81 + 3 * (int(e['t'] * 10) % 3), .8, .22, .3)
    # --- one sentence (25.6-32.3): a light xylophone figure over marimba roots
    t = 25.6; k = 0
    while t < 32.1:
        ch = [[50, 54, 57, 62], [55, 59, 62, 67], [57, 61, 64, 69]][k % 3]
        E(t, 'marimba', ch[0], 1.0, .45, 0)
        for j in range(4):
            tt = t + j * B
            if tt >= 32.2: break
            E(tt, 'xylophone', ch[[3, 1, 2, 1][j]] + 12, .3, .2 + .04 * (j == 0), .25)
        t += 4 * B; k += 1
    # --- one word (33.5-41.4): harp arpeggios, a bell on each morpheme tag
    t = 33.5; k = 0
    while t < 41.2:
        ch = [[50, 57, 62, 66, 69, 74], [55, 62, 67, 71, 74, 79], [52, 57, 61, 64, 69, 73]][k % 3]
        for j in range(6): E(t + j * B / 3, 'harp', ch[j], 1.0, .3 + .02 * j, -.3 + .1 * j)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop' and 38 < e['t'] < 41: E(e['t'], 'glockenspiel', 86, .8, .26, e.get('pan', 0))
    # --- into the smallest level (41.4-42.9): near-silence, one chime; one sound (42.9-49.6): chimes over a bowed pad
    E(42.95, 'hand_chimes', 86, 1.6, .35, .1)
    for p in [62, 69, 74]: E(43.2, 'vibraphone_bowed', p, 6.0, .22, 0, 1.0, attack=.8)
    for tt, p in [(44.6, 81), (46.1, 78), (47.6, 74), (47.4, 76)]: E(tt, 'hand_chimes', p, 1.4, .26, .2)
    E(48.6, 'glockenspiel', 86, 1.0, .3, -.2)
    # --- back out (49.6-51.4): the harp climbs, a cymbal swell
    for i, p in enumerate(SCALE): E(BACK[0] + 1.6 * (i / 16) ** .9, 'harp', p, .6, .26 + .015 * i, -.4 + .05 * i)
    E(BACK[0], 'sus_cymbal', 'cresc', None, .35, 0, .7)
    # --- finale (51.4-end): everything back, resolving on D major
    t = 51.8; k = 0
    while t < dur - 2.6:
        ch = [[50, 54, 57, 62], [55, 59, 62, 66], [57, 61, 64, 69], [50, 54, 57, 62]][k % 4]
        E(t, 'harp', ch[0] - 12, 1.2, .5, 0)
        for p in ch: E(t, 'vibraphone', p, 2.2, .26, .1)
        for j in range(8):
            tt = t + j * B / 2
            if tt >= dur - 2.6: break
            E(tt, 'marimba', ch[[0, 2, 1, 3, 2, 1, 3, 2][j]] + 12, .3, .22 + .05 * (j % 2 == 0), .2)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'flag': E(e['t'], 'glockenspiel', [81, 85, 88][e.get('i', 0) % 3], .9, .3, .2)
    end = dur - 2.5
    for p in [50, 57, 62, 66, 69, 74]: E(end, 'vibraphone', p, 2.4, .36, 0)
    E(end, 'harp', 38, 2.0, .5, 0); E(end, 'triangle', 'open', None, .3, .3); E(end + .1, 'glockenspiel', 86, 1.5, .3, .2)
    E(end + 1.0, 'hand_chimes', 90, 1.4, .22, .2)
