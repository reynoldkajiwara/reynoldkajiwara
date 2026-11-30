"""Score for "SLS 304, Sociolinguistics of Multilingualism": a late-evening radio theme in F major at 92 bpm, all VCSL (CC0). A
marimba walks the bass, vibraphone plays the chords on the off-beats, glockenspiel blips like a station signal and a shaker
keeps time; the hallway drops to bowed vibraphone and harp, the dial at the end of the night brings back the walk with
xylophone answering each turn, and the end title closes on a harp run and hand chimes.
"""
B = 60 / 92
CH = {'F': [41, 57, 60, 65], 'Dm': [38, 57, 62, 65], 'Bb': [46, 58, 62, 65], 'C': [36, 55, 60, 64], 'Gm': [43, 55, 58, 62], 'Am': [45, 57, 60, 64]}
PROG = ['F', 'Dm', 'Gm', 'C', 'F', 'Am', 'Bb', 'C']
MUSIC_GAIN = 1.2


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    h0, h1 = vo['s3'] - .4, vo['s4'] - .4
    t, k = 0.1, 0
    while t < dur - 2.4:
        ch = CH[PROG[k % 8]]; hall = h0 <= t < h1; dial = t >= h1
        if hall:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p, 4 * B, .07, 0, 1.0, attack=.5)
            for j in range(4): E(t + j * B, 'harp', ch[1 + j % 3] + 12, B, .05, .25)
        else:
            for j, d in enumerate([0, 7, 12, 7]): E(t + j * B, 'marimba', ch[0] + d, .6, .12, -.2)
            for j in (1, 3):
                for p in ch[1:]: E(t + j * B + .05, 'vibraphone', p, .7 * B, .035, .1)
            for j in range(8): E(t + j * B / 2, 'shaker', 66, .1, .022, .35)
            E(t + 3.5 * B, 'glockenspiel', ch[3] + 24, .3, .03, -.3)
            if dial:
                for j in range(4): E(t + j * B + B / 2, 'xylophone', ch[1 + (j + k) % 3] + 12, .3, .045, .3)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('zoom', 'split', 'wipe', 'whip') and e['t'] > 1: E(e['t'], 'tubular_bells', 72, 1.0, .03, 0)
        if e['type'] in ('pop', 'tick') and e['t'] > 1: E(e['t'], 'glockenspiel', [84, 88, 91, 96][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', [77, 81, 84, 89][int(e['t'] * 2) % 4], 1.0, .06, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 84, 1.0, .07, 0)
    end = dur - 2.3
    for i, p in enumerate([41, 48, 53, 57, 60, 65, 69]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [41, 57, 60, 65, 69]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'hand_chimes', 77, 1.3, .1, .2)
