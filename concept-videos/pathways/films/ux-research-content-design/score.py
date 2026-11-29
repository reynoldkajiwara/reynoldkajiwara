"""Score for "UX research and content design": a light, attentive bed in F major at 104 bpm, all VCSL (CC0).
Marimba chords on a gentle swing, a kalimba-like mbira melody that asks and answers (a question rising, an answer falling),
woodblock and claves-like clicks for taps and buttons, triangle on the scene changes; under the catch the swing stops and a
bowed vibraphone waits on a suspended chord; it resolves on the end title with a harp run.
"""
MUSIC_GAIN = 1.2
B = 60 / 104
CH = {'F': [41, 53, 57, 60], 'Dm': [38, 50, 53, 57], 'Bb': [46, 53, 58, 62], 'C': [36, 52, 55, 60], 'Gm': [43, 55, 58, 62], 'Csus': [36, 53, 55, 60]}
PROG = ['F', 'Dm', 'Bb', 'C']
LOW = ['Gm', 'Csus', 'Gm', 'Csus']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['m6'] - .3, vo['m7'] - .3
    t, k = 0.1, 0
    while t < dur - 2.5:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'marimba', ch[0] + 12, 1.6, .14, -.2)
        else:
            E(t, 'marimba', ch[0] + 12, 1.0, .15, -.2)
            for j, d in enumerate([0, 1.5, 2, 3.5]): E(t + d * B, 'marimba', ch[1 + j % 3] + 12, .5, .08, .15)
            mel = [0, 2, 4, 7] if k % 2 == 0 else [7, 4, 2, 0]
            for j in range(4): E(t + j * B, 'mbira', ch[1] + 12 + mel[j], .5, .08, .3)
            E(t + 1 * B, 'woodblock', 77, .1, .05, -.4); E(t + 3 * B, 'woodblock', 72, .1, .05, -.4)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('whip', 'spin', 'tear', 'wipe', 'grow', 'split'): E(e['t'], 'triangle', 84, 1.2, .05, 0)
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [89, 93, 96, 101][int(e['t'] * 3) % 4], 1.0, .06, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 89, 1.0, .08, 0)
    end = dur - 2.3
    for i, p in enumerate([41, 45, 48, 53, 57, 60, 65]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [41, 53, 57, 60, 65]: E(end + .1, 'vibraphone', p, 2.1, .2, 0)
    E(end + .1, 'marimba', 29, 2.0, .3, 0); E(end + .2, 'glockenspiel', 89, 1.4, .1, .2)
