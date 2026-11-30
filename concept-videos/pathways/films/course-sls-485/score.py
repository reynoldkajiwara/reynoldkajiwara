"""Score for "SLS 485, Professionalism in SLS": a reflective photo-studio song in B-flat major at 84 bpm, all VCSL (CC0). A harp
picks broken chords over a soft marimba bass, and a glockenspiel plays a slow music-box tune in the studio; the darkroom sinks to
bowed vibraphone and a low frame drum like a heartbeat under the red light; the album page brings back the tune on vibraphone with
a woodblock for each print laid down; the classroom cycle turns on a four-note mbira figure that goes round; and the lawn at dusk
opens out with recorder over strumstick before a harp run and hand chimes close the end title.
"""
B = 60 / 84
CH = {'Bb': [46, 58, 62, 65], 'Eb': [39, 58, 63, 67], 'F': [41, 57, 60, 65], 'Gm': [43, 58, 62, 67], 'Cm': [36, 55, 60, 63], 'Dm': [38, 57, 62, 65]}
PROG = ['Bb', 'Gm', 'Eb', 'F']
DARK = ['Gm', 'Eb', 'Cm', 'Dm']
TUNE = [74, 72, 70, 72, 74, 77, 75, 74]
MUSIC_GAIN = 1.6


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    d0, a0, c0, l0 = vo['s2'] - .6, vo['s3'] - .6, vo['s4'] - .6, vo['s5'] - .6
    t, k = 0.1, 0
    while t < dur - 2.4:
        dark = d0 <= t < a0; ch = CH[(DARK if dark else PROG)[k % 4]]
        studio, album, cyc, lawn = t < d0, a0 <= t < c0, c0 <= t < l0, t >= l0
        E(t, 'marimba', ch[0], 1.2, .12, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .08, -.2)
        if not dark:
            for j in range(4): E(t + j * B, 'harp', ch[1 + j % 3] + 12, .8, .045, .3)
        if studio:
            for j in range(2): E(t + j * 2 * B, 'glockenspiel', TUNE[(k * 2 + j) % 8] + 12, 1.0, .025, .1)
        if dark:
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B, .045, 0, 1.0, attack=.6)
            for j in (0, 2): E(t + j * B, 'frame_drum', 45, .4, .05, 0); E(t + j * B + .28, 'frame_drum', 45, .3, .03, 0)
        if album:
            for j in range(2): E(t + j * 2 * B, 'vibraphone', TUNE[(k * 2 + j) % 8], 1.2, .04, .1)
        if cyc:
            for j in range(8): E(t + j * B / 2, 'mbira', ch[1 + j % 4 if j % 4 < 3 else 1] + 12, .3, .045, .2)
        if lawn:
            E(t, 'recorder', TUNE[k % 8], 2 * B, .03, -.2); E(t + 2 * B, 'recorder', TUNE[(k + 3) % 8], 1.8 * B, .028, -.2)
            for j in (1, 3): E(t + j * B, 'strumstick', ch[2] + 12, .6, .04, .25)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'paper' and e['t'] > 1: E(e['t'], 'woodblock', 77, .1, .03, e.get('pan', 0))
        if e['type'] in ('wipe', 'zoom', 'flip', 'whip') and 1 < e['t'] < dur - 3: E(e['t'], 'hand_chimes', 70, 1.0, .035, 0)
        if e['type'] == 'dot': E(e['t'], 'glockenspiel', [82, 86, 89, 94][e.get('i', 0) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'pop' and e['t'] > 1: E(e['t'], 'glockenspiel', [82, 86, 89, 94][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 82, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 77, 1.0, .07, 0)
    end = dur - 2.6
    for i, p in enumerate([46, 50, 53, 58, 62, 65, 70]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [46, 58, 62, 65, 70]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'glockenspiel', 82, 1.2, .04, 0); E(end + .3, 'hand_chimes', 82, 1.3, .1, .2)
