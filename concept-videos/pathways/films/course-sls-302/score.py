"""Score for "SLS 302, Second Language Learning": a skating waltz in D major at 84 bpm (3/4), all VCSL (CC0). Harp plays the
waltz bass and chords, glockenspiel carries a turning tune like a skater's figure, a triangle marks each bar and bowed
vibraphone holds the cold air; the rink thins to vibraphone and marimba, the cocoa stand adds hand chimes, the evening track
doubles the tune on xylophone as the skating speeds up, and the end title closes on a harp run and tubular bells.
"""
B = 60 / 84
CH = {'D': [38, 57, 62, 66], 'Bm': [35, 54, 59, 62], 'G': [43, 55, 59, 62], 'A': [45, 57, 61, 64], 'Em': [40, 55, 59, 64], 'F#m': [42, 57, 61, 66]}
PROG = ['D', 'Bm', 'G', 'A', 'D', 'F#m', 'G', 'A']
TUNE = [[0, 2, 1], [2, 1, 0], [1, 2, 3], [2, 1, 2]]


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    r0 = [e['t'] for e in ev if e['type'] == 'flip'][0] if any(e['type'] == 'flip' for e in ev) else 99
    r1, l0 = vo['s3'] - .5, vo['s4'] - .5
    t, k = 0.1, 0
    while t < dur - 2.4:
        ch = CH[PROG[k % 8]]; rink = r0 <= t < r1; laps = t >= l0
        if rink:
            E(t, 'marimba', ch[0] + 12, 1.0, .12, -.2)
            for p in ch[1:]: E(t + B, 'vibraphone', p, 1.6 * B, .05, .1); E(t + 2 * B, 'vibraphone', ch[2] + 12, .9 * B, .04, .2)
        else:
            E(t, 'harp', ch[0], 2.6 * B, .2, -.25)
            for j in (1, 2): E(t + j * B, 'harp', ch[1 + j % 2] , B, .09, .2); E(t + j * B, 'harp', ch[3], B, .07, .25)
            for j, s in enumerate(TUNE[k % 4]): E(t + j * B, 'glockenspiel', ch[1 + s % 3] + 24, .9 * B, .05, -.1)
            if laps:
                for j, s in enumerate(TUNE[k % 4]): E(t + j * B + B / 2, 'xylophone', ch[1 + (s + 1) % 3] + 12, .4 * B, .05, .3)
            for p in ch[1:3]: E(t, 'vibraphone_bowed', p + 12, 3 * B, .05, 0, 1.0, attack=.4)
            E(t, 'triangle', 84, .8, .035, .4)
        t += 3 * B; k += 1
    for e in ev:
        if e['type'] in ('wipe', 'flip', 'zoom') and e['t'] > 1: E(e['t'], 'tubular_bells', 74, 1.0, .03, 0)
        if e['type'] == 'pop' and e['t'] > 1: E(e['t'], 'glockenspiel', [86, 90, 93, 98][int(e['t'] * 3) % 4], .8, .035, e.get('pan', 0))
        if e['type'] in ('ding',): E(e['t'], 'hand_chimes', 86, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 81, 1.0, .07, 0)
    end = dur - 2.3
    for i, p in enumerate([50, 57, 62, 66, 69, 74, 78]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [38, 57, 62, 66, 69]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'tubular_bells', 74, 1.4, .06, .1)
