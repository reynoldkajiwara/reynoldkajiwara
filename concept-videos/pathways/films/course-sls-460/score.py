"""Score for "SLS 460, English Phonology": a town-square bell song in G major at 96 bpm, all VCSL (CC0). Tubular bells ring the
tower's three bells on their events, a harp and a marimba carry a gentle walking tune over a low bass, a recorder joins in the
ringing room, glockenspiel picks out the hand bells, the rope room thins to bowed vibraphone, and the dusk square swings in a strong
and weak triple pattern before the end title closes on a harp run and hand chimes.
"""
B = 60 / 96
CH = {'G': [43, 55, 59, 62], 'Em': [40, 55, 59, 64], 'C': [36, 55, 60, 64], 'D': [38, 54, 57, 62], 'Am': [45, 57, 60, 64]}
PROG = ['G', 'C', 'Em', 'D']
DUSK = ['C', 'G', 'Am', 'D']
BELLS = [67, 71, 74, 79]
MUSIC_GAIN = 1.1


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    r0, p0, q0, d0 = vo['s2'] - .6, vo['s3'] - .6, vo['s4'] - .6, vo['s5'] - .6
    t, k = 0.1, 0
    while t < dur - 2.6:
        dusk = t >= d0; ch = CH[(DUSK if dusk else PROG)[k % 4]]
        room, pair, ropes = r0 <= t < p0, p0 <= t < q0, q0 <= t < d0
        E(t, 'marimba', ch[0], 1.1, .13, -.2); E(t + 2 * B, 'marimba', ch[0] + 7, .8, .09, -.2)
        if not ropes:
            for j in range(4): E(t + j * B, 'harp', ch[1 + j % 3] + 12, .7, .05, .3)
            for j in range(4): E(t + j * B + B / 2, 'marimba', ch[1 + (j + 2) % 3] + 12, .4, .035, -.3)
        if room:
            for j, s in enumerate([3, 2, 1, 2]): E(t + j * B, 'recorder', ch[s] + 12, .9 * B, .03, -.2)
        if pair: E(t + B, 'glockenspiel', ch[3] + 24, .5, .02, .3)
        if ropes:
            E(t, 'vibraphone_bowed', ch[0] + 12, 4 * B, .06, 0, 1.0, attack=.5)
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B, .035, 0, 1.0, attack=.5)
        if dusk:
            for j in range(4): E(t + j * B, 'vibraphone', ch[1 + j % 3] + 12, .6, .06 if j % 3 == 0 else .03, .2)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'bell': E(e['t'], 'tubular_bells', BELLS[e.get('i', 0) % 4], 1.6, .05, e.get('pan', 0))
        if e['type'] in ('whip', 'split') and 1 < e['t'] < dur - 3: E(e['t'], 'hand_chimes', 74, 1.0, .04, 0)
        if e['type'] == 'wipe' and 1 < e['t'] < dur - 3: E(e['t'], 'hand_chimes', 74, 1.0, .04, 0)
        if e['type'] == 'pop' and e['t'] > 1: E(e['t'], 'glockenspiel', [83, 86, 91, 95][int(e['t'] * 3) % 4], .8, .03, e.get('pan', 0))
        if e['type'] == 'ding': E(e['t'], 'hand_chimes', 86, 1.0, .07, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 79, 1.0, .07, 0)
    end = dur - 2.8
    for i, p in enumerate([55, 59, 62, 67, 71, 74, 79]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [43, 55, 59, 62, 67]: E(end + .1, 'vibraphone', p, 2.0, .18, 0)
    E(end + .2, 'tubular_bells', 67, 2.0, .06, 0); E(end + .3, 'hand_chimes', 86, 1.3, .1, .2)
