"""Score for "Corporate training and intercultural communication": a light, steady working bed in F major at 100 bpm,
all VCSL (CC0). A plucked harp pulse like a clock in a busy lobby, vibraphone chords on the off-beats, a short marimba
call-and-answer when the trainer asks and the staff reply, glockenspiel on the turns; under the catch the pulse thins to
bowed vibraphone and one harp note a bar; it resolves on the end title.
"""
MUSIC_GAIN = 1.25
B = 60 / 100
CH = {'F': [41, 53, 57, 60], 'Dm': [38, 50, 53, 57], 'Bb': [46, 50, 53, 58], 'C': [36, 48, 52, 55], 'Gm': [43, 50, 55, 58], 'Am': [45, 52, 57, 60]}
PROG = ['F', 'Dm', 'Bb', 'C']
LOW = ['Gm', 'Bb', 'Gm', 'C']


def score(E, ev, dur):
    vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
    catch, last = vo['c7'] - .3, vo['c8'] - .3
    t, k = 0.1, 0
    while t < dur - 2.9:
        sec = 'catch' if catch <= t < last else 'main'
        ch = CH[(LOW if sec == 'catch' else PROG)[k % 4]]
        if sec == 'catch':
            for p in ch[1:]: E(t, 'vibraphone_bowed', p + 12, 4 * B + .3, .1, 0, 1.0, attack=.5)
            E(t, 'harp', ch[0] + 12, 2.0, .18, -.2)
        else:
            for j in range(8): E(t + j * .5 * B, 'harp', [ch[0] + 12, ch[2], ch[1] + 12, ch[2]][j % 4], .6, .13 if j % 4 == 0 else .08, -.3)
            for j in range(2):
                for q, p in enumerate(ch[1:]): E(t + (1 + j * 2) * B + q * .015, 'vibraphone', p + 12, .5, .05, .2)
            if k % 2 == 0:
                E(t + 2.5 * B, 'marimba', ch[3] + 12, .35, .09, -.1); E(t + 3 * B, 'marimba', ch[2] + 12, .35, .08, .1)
            else:
                E(t + 3.5 * B, 'glockenspiel', ch[3] + 24, .8, .055, .35)
        t += 4 * B; k += 1
    for e in ev:
        if e['type'] == 'pop': E(e['t'], 'hand_chimes', [77, 81, 84, 89][int(e['t'] * 3) % 4], 1.0, .09, e.get('pan', 0))
        if e['type'] == 'title': E(e['t'], 'glockenspiel', 89, 1.0, .08, 0)
    end = dur - 2.7
    for i, p in enumerate([53, 57, 60, 65, 69, 72, 77]): E(end - .7 + i * .1, 'harp', p, 1.2, .2, -.3 + .1 * i)
    for p in [53, 65, 69, 72, 77]: E(end + .1, 'vibraphone', p, 2.4, .2, 0)
    E(end + .1, 'marimba', 41, 2.0, .3, 0); E(end + .2, 'glockenspiel', 89, 1.4, .12, .2)
