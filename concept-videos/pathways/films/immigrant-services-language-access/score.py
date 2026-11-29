"""Score for "Immigrant services and language access": a garden song in F at 96 bpm, all VCSL (CC0).
A strumstick plays a warm lilting pattern in 6/8 feel over harp bass notes, a recorder answers in short phrases between the
lines, and glockenspiel catches the cards. Under the catch the strumming stops and bowed vibraphone holds a minor colour with
a shaker like wind; the year of visits brings the lilt back, and the end title closes with a harp run and hand chimes.
"""
B = 60 / 96
CH = {'F': [41, 57, 60, 65], 'Dm': [38, 57, 62, 65], 'Bb': [46, 58, 62, 65], 'C': [36, 55, 60, 64], 'Gm': [43, 55, 58, 62], 'Am': [45, 57, 60, 64]}
PROG = ['F', 'Dm', 'Bb', 'C']
LOW = ['Dm', 'Gm', 'Am', 'Gm']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, after = vo['m5'] - .3, vo['m6'] - .3
    t, k = 0.1, 0
    while t < dur - 2.4:
        sec = 'catch' if catch <= t < after else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            for j in range(6): E(t + j * B * 2 / 3, 'shaker', 60, .2, .02, (-.4 if j % 2 else .4))
        else:
            E(t, 'harp', ch[0], 2.0, .14, -.1); E(t + 2 * B, 'harp', ch[0] + 7, 1.2, .08, -.1)
            pat = [1, 2, 3, 2, 3, 2]
            for j in range(6): E(t + j * B * 2 / 3, 'strumstick', ch[pat[j]], .5, .05 if j % 3 else .07, .2)
            for j in range(6): E(t + 2 * B + j * B * 2 / 3, 'strumstick', ch[pat[j]], .5, .045, .2)
            if k % 2 == 1:
                for j, d in enumerate([0, 2, 4, 2]): E(t + 1.5 * B + j * B / 2, 'recorder', ch[3] + 12 + d - 4, .35, .035, -.3)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('grow', 'flip', 'wipe', 'paper', 'flap', 'tear') and e['t'] > 1: E(e['t'], 'tubular_bells', 77, 1.2, .035, 0)
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [84, 89, 93, 96][int(e['t'] * 3) % 4], 1.0, .05, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 89, 1.0, .08, 0)
    end = dur - 2.2
    for i, p in enumerate([41, 48, 53, 57, 60, 65, 69]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [41, 53, 57, 60, 65]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 89, 1.3, .1, .2)
