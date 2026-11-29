"""Score for "Interpreting": a call and answer in A minor at 100 bpm, all VCSL (CC0).
Two voices answer each other across the stereo field like two languages: a marimba phrase on the left, the same shape
answered on the vibraphone on the right; a soft shaker keeps real time; tubular bells on the scene changes. Under the catch
the answers stop and a bowed vibraphone waits on a hanging chord; it resolves to C major on the end title with a harp run.
"""
B = 60 / 100
CH = {'Am': [45, 57, 60, 64], 'F': [41, 57, 60, 65], 'C': [36, 55, 60, 64], 'G': [43, 55, 59, 62], 'Dm': [38, 57, 62, 65], 'Esus': [40, 57, 59, 64]}
PROG = ['Am', 'F', 'C', 'G']
LOW = ['Dm', 'Esus', 'Dm', 'Esus']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['i6'] - .3, vo['i7'] - .3
    t, k = 0.1, 0
    while t < dur - 2.5:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'marimba', ch[0] + 12, 1.6, .12, 0)
        else:
            E(t, 'marimba', ch[0] + 12, 1.0, .14, 0)
            mel = [0, 3, 7, 5] if k % 2 == 0 else [7, 5, 3, 0]
            for j in range(4): E(t + j * B / 2, 'marimba', ch[1] + 12 + mel[j], .4, .08, -.55)
            for j in range(4): E(t + 2 * B + j * B / 2, 'vibraphone', ch[1] + 12 + mel[j], .6, .07, .55)
            for j in range(8): E(t + j * B / 2, 'shaker', 70, .1, .025 + .01 * (j % 2), 0)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] in ('split', 'wipe', 'snip', 'paper', 'tear', 'whip') and e['t'] > 1: E(e['t'], 'tubular_bells', 69, 1.4, .05, 0)
        if e['type'] == 'pop': E(e['t'], 'glockenspiel', [81, 84, 88, 93][int(e['t'] * 3) % 4], 1.0, .06, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'hand_chimes', 81, 1.0, .08, 0)
    end = dur - 2.3
    for i, p in enumerate([36, 40, 43, 48, 52, 55, 60]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [36, 48, 52, 55, 60]: E(end + .1, 'vibraphone', p, 2.1, .2, 0)
    E(end + .1, 'marimba', 24, 2.0, .3, 0); E(end + .2, 'glockenspiel', 84, 1.4, .1, .2)
