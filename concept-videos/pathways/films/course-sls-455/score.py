"""Score for "SLS 455, Learning and Teaching World Languages": a bright morning launch in C major at 112 bpm, all VCSL (CC0). A
harpsichord picks the chords over a marimba bass while a xylophone carries the tune and a triangle marks each bar; the launch adds
glockenspiel, the task field woodblock, the flight a frame drum pulse, and the evening glow turns to hard vibraphone and nepal bells
over bowed vibraphone. The end title closes on a harp run and hand chimes.
"""
B = 60 / 112
CH = {'C': [36, 55, 60, 64], 'Am': [45, 57, 60, 64], 'F': [41, 57, 60, 65], 'G': [43, 55, 59, 62], 'Dm': [38, 57, 62, 65], 'Em': [40, 55, 59, 64]}
PROG = ['C', 'Am', 'F', 'G']
EVE = ['F', 'C', 'Dm', 'G']
TUNE = [3, 2, 1, 2, 3, 3, 1, 0]
MUSIC_GAIN = 2.4


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    l0, k0, f0, g0 = vo['s2'] - .5, vo['s3'] - .5, vo['s4'] - .5, vo['s5'] - .5
    t, k = 0.1, 0
    while t < dur - 2.4:
        glow = t >= g0; ch = CH[(EVE if glow else PROG)[k % 4]]
        launch, task, flight = l0 <= t < k0, k0 <= t < f0, f0 <= t < g0
        E(t, 'marimba', ch[0], 1.1, .14, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .1, -.2)
        if not glow:
            for j in range(8): E(t + j * B / 2, 'harpsichord', ch[1 + j % 3] + (12 if j % 4 == 3 else 0), .3, .035, .3)
            for j in range(4): E(t + j * B, 'xylophone', ch[1 + TUNE[(k * 4 + j) % 8] % 3] + 12, .4, .04, -.25)
            E(t, 'triangle', 84, .6, .02, .4)
        if launch: E(t + B, 'glockenspiel', ch[3] + 24, .5, .02, .3); E(t + 3 * B, 'glockenspiel', ch[2] + 24, .5, .02, .3)
        if task:
            for j in range(4): E(t + j * B + B / 2, 'woodblock', 76, .1, .02, -.3)
        if flight:
            for j in range(4): E(t + j * B, 'frame_drum', 45, .3, .05, 0)
        if glow:
            E(t, 'vibraphone_bowed', ch[0] + 12, 4 * B, .05, 0, 1.0, attack=.5)
            for j in range(4): E(t + j * B, 'vibraphone_hard', ch[1 + j % 3] + 12, .8, .04, -.2 + .1 * j)
            E(t + 2 * B, 'nepal_bells', ch[3] + 24, 1.2, .02, .3)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('whip', 'zoom') and 1 < e['t'] < dur - 3: E(e['t'], 'tubular_bells', 72, 1.0, .03, 0)
        if e['type'] == 'wipe' and e.get('d', 0) >= .8 and 1 < e['t'] < dur - 3: E(e['t'], 'tubular_bells', 72, 1.0, .03, 0)
        if e['type'] == 'pop' and e['t'] > 1: E(e['t'], 'glockenspiel', [84, 88, 91, 96][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 84, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 79, 1.0, .07, 0)
    end = dur - 2.3
    for i, p in enumerate([48, 52, 55, 60, 64, 67, 72]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [36, 48, 55, 60, 64]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'hand_chimes', 84, 1.3, .1, .2)
