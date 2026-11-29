"""Score for "Teaching English abroad": a warm travel bed in F major at 100 bpm, all from VCSL samples (CC0).
Night at the desk: soft vibraphone chords and glockenspiel. The globe: a marimba pulse joins and a harp run lifts us around the world.
The classroom: brighter, with glockenspiel answers. The requirements: the same pulse, a plucked harp bass. The catch: the pulse drops out,
a bowed vibraphone pad on the minor chords. Dawn: harp rising and the opening chord resolved.
"""
MUSIC_GAIN = 1.45
B = 60 / 100
CH = {'F': [41, 53, 57, 60], 'Dm': [38, 50, 53, 57], 'Bb': [46, 50, 53, 58], 'C': [36, 48, 52, 55], 'Gm': [43, 50, 55, 58], 'Am': [45, 48, 52, 57]}
PROG = ['F', 'Dm', 'Bb', 'C']
SAD = ['Dm', 'Bb', 'Gm', 'C']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    globe, cls, entry, catch, dawn = vo['t2'] + 1.0, vo['t3'], vo['t5'], vo['t7'] - .3, vo['t8'] - .4
    t, k = 0.1, 0
    while t < dur - 3.2:
        sec = 'desk' if t < globe else 'globe' if t < cls else 'class' if t < entry else 'entry' if t < catch else 'catch' if t < dawn else 'dawn'
        name = (SAD if sec == 'catch' else PROG)[k % 4]; ch = CH[name]
        if sec in ('desk', 'dawn'):
            for j, p in enumerate(ch[1:]): E(t + j * .04, 'vibraphone', p + 12, 2.2, .15, -.2 + .2 * j)
            for j in range(4): E(t + j * B, 'glockenspiel', ch[1 + (j % 3)] + 24, .6, .07 + .03 * (j == 0), .25)
        elif sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .13, 0, 1.0, attack=.7)
            E(t, 'harp', ch[0] + 12, 2.0, .18, -.2)
        else:
            E(t, 'marimba', ch[0] + 12, 1.0, .3, -.15)
            for j in (1, 2, 3): E(t + j * B, 'marimba', ch[j] + 12, .5, .17, .15)
            for j in (.5, 1.5, 2.5, 3.5): E(t + j * B, 'marimba', ch[3] + 24, .3, .08, .3)
            for j, p in enumerate(ch[1:]): E(t + j * .03, 'vibraphone', p + 12, 2.0, .11, -.2 + .2 * j)
            if sec == 'class' and k % 2: E(t + 3 * B, 'glockenspiel', ch[3] + 24, .8, .1, .35)
            if sec == 'entry': E(t, 'harp', ch[0] + 12, .8, .26, -.1); E(t + 2 * B, 'harp', ch[0] + 19, .8, .2, -.1)
        t += 4 * B; k += 1
    for i, p in enumerate([60, 65, 69, 72, 77, 81, 84, 89]): E(globe - .6 + i * .09, 'harp', p, .9, .2, -.3 + .08 * i)
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [77, 81, 84][int(e['t'] * 3) % 3], 1.0, .12, e.get('pan', 0))
        if e['type'] == 'ring': E(e['t'], 'glockenspiel', 89, 1.4, .2, 0)
        if e['type'] == 'ding': E(e['t'], 'glockenspiel', 84, 1.0, .14, 0)
    end = dur - 3.0
    for i, p in enumerate([53, 57, 60, 65, 69, 72, 77]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [53, 65, 69, 72, 77]: E(end + .1, 'vibraphone', p, 2.6, .24, 0)
    E(end + .1, 'harp', 41, 2.4, .32, 0); E(end + .2, 'glockenspiel', 89, 1.4, .16, .2)
