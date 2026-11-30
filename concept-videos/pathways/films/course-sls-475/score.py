"""Score for "SLS 475, Practicum for Future Language Professionals": a building-site work song in D major at 104 bpm, all VCSL
(CC0). A marimba bass walks under strumstick chords, a woodblock taps like a mallet on the off-beats and a xylophone carries a
bright rising tune on the site; the classroom drops to a recorder line over soft glockenspiel; the arch adds a harp that climbs
stone by stone over bowed vibraphone, with a xylophone note for each stone laid; and the finished school at the end of the day
settles into vibraphone chords before a harp run and hand chimes close the end title.
"""
B = 60 / 104
CH = {'D': [38, 54, 57, 62], 'G': [43, 55, 59, 62], 'A': [45, 57, 61, 64], 'Bm': [47, 54, 59, 62], 'Em': [40, 55, 59, 64], 'F#m': [42, 54, 57, 61]}
PROG = ['D', 'G', 'Bm', 'A']
PROG2 = ['G', 'D', 'Em', 'A']
TUNE = [0, 2, 4, 7, 4, 2, 9, 7]   # scale steps of the site tune (D major)
SCALE = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78]
MUSIC_GAIN = 1.6


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    p0, c0, a0, y0 = vo['s2'] - .55, vo['s3'] - .6, vo['s4'] - .6, vo['s5'] - .6
    t, k = 0.1, 0
    while t < dur - 2.4:
        yard = t >= y0; ch = CH[(PROG2 if yard else PROG)[k % 4]]
        site, cls, arch = t < c0, c0 <= t < a0, a0 <= t < y0
        E(t, 'marimba', ch[0], 1.0, .13, -.2); E(t + B, 'marimba', ch[0] + 7, .5, .07, -.2); E(t + 2 * B, 'marimba', ch[0] + 12, .6, .08, -.2); E(t + 3 * B, 'marimba', ch[0] + 7, .5, .07, -.2)
        if not cls:
            for j in range(4): E(t + j * B + B / 2, 'woodblock', 77, .1, .02, .35)
        if site:
            for j in (0, 2): E(t + j * B, 'strumstick', ch[1] + 12, .8, .06, .2); E(t + j * B + .03, 'strumstick', ch[2] + 12, .8, .05, .2)
            for j in range(4): E(t + j * B + (B / 2 if j % 2 else 0), 'xylophone', SCALE[TUNE[(k * 4 + j) % 8]], .35, .045, .1)
        if cls:
            for j, s in enumerate([1, 3, 2, 3]): E(t + j * B, 'recorder', ch[s] + 12, .9 * B, .032, -.2)
            for j in range(4): E(t + j * B + B / 2, 'glockenspiel', ch[1 + j % 3] + 24, .3, .018, .3)
        if arch:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B, .04, 0, 1.0, attack=.5)
            for j in range(8): E(t + j * B / 2, 'harp', ch[1 + j % 3] + 12 + (12 if j >= 4 else 0), .6, .04, .3)
        if yard:
            for j in range(4): E(t + j * B, 'vibraphone', ch[1 + j % 3] + 12, .7, .05 if j == 0 else .03, .2)
            for j in (1, 3): E(t + j * B, 'strumstick', ch[2] + 12, .6, .04, -.2)
        t += 4 * B; k += 1
    stones = 0
    for e in ev:
        if e['type'] == 'tick': E(e['t'], 'xylophone', SCALE[min(9, 2 + stones)], .4, .05, e.get('pan', 0)); stones += 1
        if e['type'] in ('whip', 'split') and 1 < e['t'] < dur - 3: E(e['t'], 'hand_chimes', 74, 1.0, .04, 0)
        if e['type'] == 'land' and 1 < e['t'] < dur - 3: E(e['t'], 'tubular_bells', 62, 1.0, .03, 0)
        if e['type'] == 'pop' and e['t'] > 1: E(e['t'], 'glockenspiel', [81, 85, 88, 93][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 86, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 81, 1.0, .07, 0)
    end = dur - 2.6
    for i, p in enumerate([50, 54, 57, 62, 66, 69, 74]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [38, 54, 57, 62, 66]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'xylophone', 74, 1.0, .05, 0); E(end + .3, 'hand_chimes', 86, 1.3, .1, .2)
