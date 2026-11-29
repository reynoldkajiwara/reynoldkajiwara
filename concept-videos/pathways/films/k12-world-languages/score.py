"""Score for "Teaching world languages in K-12 schools": a bright school-day bed in G major at 112 bpm, all VCSL (CC0).
Two voices answer each other like a dialogue (marimba asks, xylophone answers) over plucked harp chords; glockenspiel
sparkles for the courtyard event; under the catch the answers stop and a bowed vibraphone holds a level chord;
it resolves on the end title.
"""
MUSIC_GAIN = 1.25
B = 60 / 112
CH = {'G': [43, 55, 59, 62], 'Em': [40, 52, 55, 59], 'C': [36, 48, 52, 55], 'D': [38, 50, 54, 57], 'Am': [45, 52, 57, 60]}
PROG = ['G', 'Em', 'C', 'D']
LOW = ['Am', 'C', 'Am', 'D']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['w7'] - .3, vo['w8'] - .3
    ev0, ev1 = vo['w3'] - .3, vo['w4'] - .3
    t, k = 0.1, 0
    while t < dur - 2.9:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'harp', ch[0] + 12, 2.0, .18, -.2)
        else:
            for j in range(4): E(t + j * B, 'harp', ch[0] + 12 if j % 2 == 0 else ch[2], .8, .14 if j == 0 else .09, -.3)
            for j, p in enumerate([ch[3] + 12, ch[2] + 12, ch[3] + 14]): E(t + (.5 + j * .5) * B, 'marimba', p, .4, .09, -.15)
            for j, p in enumerate([ch[2] + 24, ch[3] + 24]): E(t + (2.5 + j * .5) * B, 'xylophone', p, .3, .06, .3)
            if ev0 <= t < ev1:
                for j in range(4): E(t + (j + .25) * B, 'glockenspiel', ch[1 + j % 3] + 24, .6, .05, .35)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [79, 83, 86, 91][int(e['t'] * 3) % 4], 1.0, .09, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'glockenspiel', 91, 1.0, .08, 0)
    end = dur - 2.7
    for i, p in enumerate([55, 59, 62, 67, 71, 74, 79]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [55, 67, 71, 74, 79]: E(end + .1, 'vibraphone', p, 2.4, .2, 0)
    E(end + .1, 'marimba', 43, 2.0, .3, 0); E(end + .2, 'glockenspiel', 91, 1.4, .12, .2)
