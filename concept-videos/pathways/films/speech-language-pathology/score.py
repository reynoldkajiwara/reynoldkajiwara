"""Score for "Speech-language pathology": a pop-up book in A at 92 bpm, all VCSL (CC0).
A music-box figure on glockenspiel and celesta-like vibraphone turns over a soft marimba bass, the harp brushes each page as it
stands up, and xylophone answers like a child's turn in a conversation. Under the catch the music box slows to bowed
vibraphone on a held minor chord; first steps bring the figure back, and the end title closes with a harp run and hand chimes.
"""
B = 60 / 92
CH = {'A': [45, 57, 61, 64], 'F#m': [42, 57, 61, 66], 'D': [38, 57, 62, 66], 'E': [40, 56, 59, 64], 'Bm': [47, 59, 62, 66], 'Esus': [40, 57, 59, 64]}
PROG = ['A', 'F#m', 'D', 'E']
LOW = ['F#m', 'Bm', 'F#m', 'Esus']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['s6'] - .3, vo['s7'] - .3
    t, k = 0.1, 0
    while t < dur - 2.4:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'marimba', ch[0] + 12, 2.0, .1, 0)
        else:
            E(t, 'marimba', ch[0] + 12, 1.4, .13, -.1); E(t + 2 * B, 'marimba', ch[0] + 19, .9, .08, -.1)
            fig = [ch[1] + 24, ch[2] + 24, ch[3] + 24, ch[2] + 24] if k % 2 == 0 else [ch[3] + 24, ch[2] + 24, ch[1] + 24, ch[2] + 12 + 12]
            for j, p in enumerate(fig): E(t + j * B, 'glockenspiel', p, .8, .035, .25)
            for j, p in enumerate(ch[1:]): E(t + .5 * B + j * B, 'vibraphone', p + 12, 1.2, .04, -.2)
            if k % 2: E(t + 3.5 * B, 'xylophone', ch[3] + 12, .3, .05, .35)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'grow' and e['t'] > 1:
            for i in range(4): E(e['t'] + i * .05, 'harp', 69 + 3 * i, .6, .05, e.get('pan', 0))
        if e['type'] in ('paper', 'wipe', 'flip', 'tear', 'zoom') and e['t'] > 1: E(e['t'], 'tubular_bells', 76, 1.2, .035, 0)
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [88, 92, 95, 100][int(e['t'] * 3) % 4], 1.0, .05, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 88, 1.0, .08, 0)
    end = dur - 2.2
    for i, p in enumerate([45, 52, 57, 61, 64, 69, 73]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [45, 57, 61, 64, 69]: E(end + .1, 'vibraphone', p, 2.0, .2, 0)
    E(end + .2, 'hand_chimes', 88, 1.3, .1, .2)
