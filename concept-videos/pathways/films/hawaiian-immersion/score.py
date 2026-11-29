"""Score for "Hawaiian immersion and Hawaiian-medium teaching": a calm, warm bed in A major at 92 bpm, all VCSL (CC0).
Harp arpeggios over a soft vibraphone pad, a sparse marimba line, glockenspiel on the turns, hand chimes on each pop,
bowed vibraphone alone under the catch, and the opening arpeggio resolved at the end. Original; no traditional melody is quoted.
"""
MUSIC_GAIN = 1.3
B = 60 / 92
CH = {'A': [45, 57, 61, 64], 'F#m': [42, 54, 57, 61], 'D': [38, 50, 54, 57], 'E': [40, 52, 56, 59], 'Bm': [47, 50, 54, 59], 'C#m': [49, 52, 56, 61]}
PROG = ['A', 'F#m', 'D', 'E']
LOW = ['F#m', 'D', 'Bm', 'E']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['h7'] - .3, vo['h8'] - .3
    t, k = 0.1, 0
    while t < dur - 3.2:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .11, 0, 1.0, attack=.6)
            E(t, 'harp', ch[0] + 12, 2.4, .2, -.2)
        else:
            E(t, 'harp', ch[0] + 12, 1.4, .26, -.2)
            for j, p in enumerate([ch[1], ch[2], ch[3], ch[2] + 12, ch[3], ch[2]]): E(t + (j + 1) * .5 * B, 'harp', p + 12, 1.0, .12, .1 * j - .2)
            for j, p in enumerate(ch[1:]): E(t + j * .04, 'vibraphone', p + 12, 2.2, .06, -.2 + .2 * j)
            if k % 2 == 0: E(t + 2 * B, 'marimba', ch[3] + 24, .5, .09, .25); E(t + 3 * B, 'marimba', ch[2] + 24, .5, .07, .25)
            else: E(t + 3.5 * B, 'glockenspiel', ch[3] + 24, .9, .07, .35)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [76, 81, 85, 88][int(e['t'] * 3) % 4], 1.0, .1, e.get('pan', 0))
        if e['type'] == 'tick': E(e['t'], 'xylophone', 88, .3, .1, e.get('pan', 0))
    end = dur - 3.0
    for i, p in enumerate([57, 61, 64, 69, 73, 76, 81]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [57, 69, 73, 76, 81]: E(end + .1, 'vibraphone', p, 2.6, .2, 0)
    E(end + .1, 'harp', 45, 2.4, .3, 0); E(end + .2, 'glockenspiel', 88, 1.4, .13, .2)
