"""Score for "SLS 430, Pidgin and Creole English in Hawaiʻi": an unhurried bus ride through one day, in A-flat major at 76 bpm
(4/4), all VCSL (CC0). Its own tune and instruments: a soft-mallet vibraphone sings a slow eight-bar tune over a harp that rolls
broken chords on a low bass note; the ride adds a muted frame drum like wheels over road joints and an mbira figure for the
passing windows; the library stop drops the drum and holds the chords on bowed vibraphone while the tune rests between phrases;
the school stop brings the whole tune back with the mbira doubling it; and the end title closes on a rising harp arpeggio, a
vibraphone chord and hand chimes. Scene changes ring a two-note harp figure, pops a glockenspiel note from the chord. Original;
no existing song or traditional melody is quoted.
"""
B = 60 / 76          # one beat; a bar is 4 beats (about 3.2 s)
# chords: low harp bass, then three middle tones
CH = [(44, [56, 60, 63]),   # A-flat
      (44, [56, 61, 65]),   # D-flat over A-flat
      (41, [56, 60, 65]),   # F minor 7
      (39, [55, 58, 63]),   # E-flat
      (37, [56, 61, 65]),   # D-flat
      (36, [55, 60, 63]),   # C minor
      (34, [56, 61, 65]),   # B-flat minor 7
      (39, [55, 61, 63])]   # E-flat 7
# the tune, bar by bar: (beat, pitch, beats)
TUNE = [[(0, 72, 1.5), (1.5, 70, .5), (2, 68, 1), (3, 63, 1)],
        [(0, 65, 1), (1, 68, 1), (2, 73, 2)],
        [(0, 72, 1.5), (1.5, 73, .5), (2, 72, 1), (3, 68, 1)],
        [(0, 70, 3), (3, 67, 1)],
        [(0, 65, 1), (1, 68, .5), (1.5, 70, .5), (2, 72, 2)],
        [(0, 75, 1.5), (1.5, 72, .5), (2, 67, 2)],
        [(0, 73, 1), (1, 72, 1), (2, 70, 1), (3, 65, 1)],
        [(0, 67, 2), (2, 70, 2)]]
ROLL = [0, 1, 2, 1, 2, 1, 0, 1]     # harp broken-chord order, in eighths after the bass
MUSIC_GAIN = 0.8   # the vibraphone tune and harp rolls sit in the voice's range, so the music sits lower than in most films


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    ride, lib, school = vo['s2'] - .5, vo['s3'] - .5, vo['s5'] - .5
    t, k = 0.1, 0
    while t < dur - 2.4:
        bass, tones = CH[k % 8]
        on_ride, at_lib, at_school = ride <= t < lib, lib <= t < school, t >= school
        E(t, 'harp', bass, 2.0, .12, -.15)
        for j, i in enumerate(ROLL[1:] if not at_lib else [0, 2, 1]):
            step = .5 if not at_lib else 1.0
            E(t + (j + 1) * step * B, 'harp', tones[i], 1.0, .045, -.25 + .07 * i)
        rest = at_lib and k % 2 == 1          # at the library the tune rests every other bar
        if not rest:
            for b0, p, n in TUNE[k % 8]:
                E(t + b0 * B, 'vibraphone', p, n * B + .4, .085 if not at_lib else .06, .15)
                if at_school: E(t + b0 * B, 'mbira', p + 12, .6, .03, .35)
        if on_ride:
            E(t, 'frame_drum', 'large_muted', .5, .05, 0); E(t + 2 * B, 'frame_drum', 'large_muted', .5, .04, 0)
            E(t + 3.5 * B, 'frame_drum', 'small_muted', .3, .02, .1)
            for j in range(8):
                if j % 2: E(t + j * .5 * B, 'mbira', tones[(j // 2) % 3] + 12, .4, .025, .35)
        if at_lib:
            for p in tones: E(t, 'vibraphone_bowed', p + 12, 4 * B, .035, 0, 1.0, attack=.6)
        if at_school:
            E(t, 'frame_drum', 'large_muted', .5, .035, 0)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('whip', 'tear', 'flip') and 1 < e['t'] < dur - 3:
            E(e['t'], 'harp', 75, 1.0, .07, -.1); E(e['t'] + .12, 'harp', 80, 1.2, .07, .1)
        if e['type'] == 'pop' and e['t'] > 1: E(e['t'], 'glockenspiel', [80, 84, 87, 92][int(e['t'] * 3) % 4], .8, .025, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 87, 1.0, .06, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 80, 1.0, .06, 0)
    end = dur - 2.3
    for i, p in enumerate([44, 56, 60, 63, 68, 72, 75, 80]): E(end - .8 + i * .1, 'harp', p, 1.4, .16, -.3 + .08 * i)
    for p in [56, 60, 63, 68, 72]: E(end + .1, 'vibraphone', p, 2.0, .14, 0)
    E(end + .2, 'hand_chimes', 80, 1.3, .08, .2)
