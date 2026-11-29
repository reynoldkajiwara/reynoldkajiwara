"""Score for "Teaching multilingual learners in K-12 schools": a bright schoolyard bed in F major at 112 bpm, all VCSL (CC0).
Marimba ostinato in thirds, harp on the downbeats, a xylophone answer every other bar, glockenspiel and hand chimes on the
pops, bowed vibraphone and harp alone under the catch, and the ostinato resolved at the end.
"""
MUSIC_GAIN = 1.3
B = 60 / 112
CH = {'F': [41, 53, 57, 60], 'Dm': [38, 50, 53, 57], 'Bb': [46, 50, 53, 58], 'C': [36, 48, 52, 55], 'Gm': [43, 50, 55, 58], 'Am': [45, 48, 52, 57]}
PROG = ['F', 'Dm', 'Bb', 'C']
LOW = ['Dm', 'Bb', 'Gm', 'C']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['k7'] - .3, vo['k8'] - .3
    t, k = 0.1, 0
    while t < dur - 3.2:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .11, 0, 1.0, attack=.5)
            E(t, 'harp', ch[0] + 12, 2.0, .2, -.2); E(t + 2 * B, 'harp', ch[2] + 12, 1.4, .13, .2)
        else:
            E(t, 'harp', ch[0] + 12, 1.0, .27, -.2); E(t + 2 * B, 'harp', ch[0] + 12, .8, .18, -.2)
            for j in range(8): E(t + j * .5 * B, 'marimba', ch[1 + j % 3] + 24 - (12 if j % 4 == 3 else 0), .3, .12 if j % 2 == 0 else .08, .2)
            if k % 2: E(t + 3 * B, 'xylophone', ch[3] + 24, .4, .08, .35); E(t + 3.5 * B, 'xylophone', ch[2] + 24, .4, .07, .35)
            for j, p in enumerate(ch[1:]): E(t + j * .03, 'vibraphone', p + 12, 1.6, .07, -.2 + .2 * j)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [77, 81, 84, 89][int(e['t'] * 5) % 4], 1.0, .11, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'glockenspiel', 89, 1.2, .16, 0)
        if e['type'] == 'tick': E(e['t'], 'xylophone', 84, .3, .11, e.get('pan', 0))
    end = dur - 3.0
    for i, p in enumerate([53, 57, 60, 65, 69, 72, 77]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [53, 65, 69, 72, 77]: E(end + .1, 'vibraphone', p, 2.6, .2, 0)
    E(end + .1, 'harp', 41, 2.4, .3, 0); E(end + .2, 'glockenspiel', 89, 1.4, .14, .2)
