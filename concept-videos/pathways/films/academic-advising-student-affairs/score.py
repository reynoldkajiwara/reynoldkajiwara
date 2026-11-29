"""Score for "Academic advising and student affairs": a game-table bounce in G major at 112 bpm, all VCSL (CC0).
Xylophone and marimba take turns on a little stepping figure, like pieces moving square to square; woodblock and
claves-like clicks for the moves, frame drum softly on the downbeat, tubular bells on the scene changes. Under the catch
the bounce stops and a bowed vibraphone holds a hanging chord; it resolves on the end title with a harp run.
"""
B = 60 / 112
CH = {'G': [43, 55, 59, 62], 'Em': [40, 55, 59, 64], 'C': [36, 55, 60, 64], 'D': [38, 54, 57, 62], 'Am': [45, 57, 60, 64], 'Dsus': [38, 55, 57, 62]}
PROG = ['G', 'Em', 'C', 'D']
LOW = ['Am', 'Dsus', 'Am', 'Dsus']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['v6'] - .3, vo['v7'] - .3
    t, k = 0.1, 0
    while t < dur - 2.4:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'marimba', ch[0] + 12, 1.6, .12, 0)
        else:
            E(t, 'marimba', ch[0] + 12, 1.0, .14, -.1); E(t, 'frame_drum', 45, .4, .05, 0)
            steps = [0, 2, 4, 5, 7, 5, 4, 2] if k % 2 == 0 else [7, 9, 7, 4, 2, 4, 2, 0]
            for j in range(8): E(t + j * B / 2, 'xylophone' if j % 2 == 0 else 'marimba', ch[1] + 12 + steps[j], .3, .05, .3 if j % 2 == 0 else -.3)
            E(t + 1 * B, 'woodblock', 77, .1, .04, -.4); E(t + 3 * B, 'woodblock', 72, .1, .04, .4)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('flip', 'flap', 'paper', 'grow', 'whip') and e['t'] > 1: E(e['t'], 'tubular_bells', 74, 1.2, .04, 0)
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [86, 91, 95, 98][int(e['t'] * 3) % 4], 1.0, .06, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 86, 1.0, .08, 0)
    end = dur - 2.2
    for i, p in enumerate([43, 47, 50, 55, 59, 62, 67]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [43, 55, 59, 62, 67]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .1, 'marimba', 31, 1.9, .3, 0); E(end + .2, 'glockenspiel', 86, 1.3, .1, .2)
