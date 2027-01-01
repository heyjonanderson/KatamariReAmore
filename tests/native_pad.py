# The native version with a gamepad: what the buttons do on each screen, and which way the sticks roll. xvfb-run -a python3 tests/native_pad.py <program>   (needs the converted game in data/)
import os, re, subprocess, sys, tempfile
BIN, T, bad = sys.argv[1], tempfile.mkdtemp(), 0
def run(steps, *args, sv='lang 0\nseen.1 1\n'):
    f, o = 3, ['1:sticks=0,0,0,0']
    for gap, w in steps: f += gap; o.append('%d:%s' % (f, w))
    p = os.path.join(T, 'a.sv'); open(p, 'w').write(sv)
    e = dict(os.environ, KSIZE='480x270', KSCRIPT=' '.join(o + ['%d:quit' % (f + 1)]), KSAVE=p, SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS='1')
    r = subprocess.run([BIN, '.', *args], env=e, capture_output=True, text=True, timeout=120); return [l.split(' ', 1)[1] for l in r.stdout.splitlines() if ' over ' in l]
def tap(b): return [(4, 'press=%d' % b), (2, 'release=%d' % b)]
def ok(name, c, x=''):
    global bad; print('ok  ' if c else 'FAIL', name, '' if c else x); bad += not c
A, B, START, W = 0, 1, 9, (20, 'where')
title = [(5, 'ok'), (5, 'ok'), (10, 'where')]; packs = title + [(5, 'ok')]; stages = packs + [(15, 'ok')]; modes = stages + [(15, 'ok')]; king = modes + [(15, 'ok'), (40, 'where')]; kin = king + [(5, 'pause'), (60, 'where')]
def after(steps, *more, **k): L = run(steps + [x for m in more for x in m] + [W], **k); return L[-1] if L else 'closed'
def is_(name, got, want): ok(name, got.startswith(want), got)
is_('Start on the title goes on', after(title, tap(START)), 'packs'); is_('B on the title stays', after(title, tap(B)), 'title'); ok('Esc on the title quits', len(run(title + [(4, 'key=41'), W])) == 1)
ok('Quit Game beside the stage packs', len(run(packs + [(15, 'sticks=0,0,0,0')] + tap(15) + tap(A) + [W])) == 1)
ask = [(20, 'pause'), (25, 'where')] + tap(13) * 7 + tap(A) + [(12, 'where')]; L = run(ask + tap(A) + [(20, 'where')], 'S001', '2'); ok('Quit Game in the pause menu asks, and No is chosen', len(L) == 3 and L[2].startswith('play paused'), L); ok('and Yes quits', len(run(ask + tap(14) + tap(A) + [W], 'S001', '2')) == 2)
is_('Start in the menus does nothing', after(stages, tap(START)), 'stages'); is_('B goes back', after(stages, tap(B)), 'packs')
is_('Start skips the King before a stage', after(king, tap(START)), 'play'); is_('B there goes back', after(king, tap(B)), 'modes')
is_('Start skips the story', after(modes, [(15, 'ok'), (60, 'where')], tap(START), sv='lang 0\n'), 'king')
g = after(kin, tap(START)); ok('Start skips him in the stage', g.startswith('play focus') and ' kin 0' in g, g); g = after(kin, [(4, 'hide')]); ok('another window in front pauses, he goes on afterwards', g.startswith('play paused') and ' kin 2' in g, g)
g = after(kin, tap(START), [(30, 'where')], tap(START)); is_('Start pauses a run', g, 'play paused'); is_('and goes on', after(kin, tap(START), [(30, 'where')], tap(START), tap(START)), 'play focus')
SKIP = [(4, 'touch=1,0.151,0.937'), (2, 'lift=1,0.151,0.937')]; ELSE = [(4, 'touch=1,0.5,0.6'), (2, 'lift=1,0.5,0.6')]
g = after(kin, SKIP); ok('a tap on Skip skips the King in the stage', ' kin 0' in g, g); g = after(kin, ELSE); ok('a tap elsewhere does not', ' kin 2' in g, g)
bye = [(20, 'late'), (130, 'where')]; L = run(bye + SKIP + [(6, 'where')], 'S001', '1'); ok('and in his goodbye', ' kin 2 out' in L[0] and ' kin 4' in L[1], L)
for n, d in (('stage 3', 2), ('stage 6', 5)):
    L = run(stages + [(10, 'where')] + [x for _ in range(2) for x in tap(15)] + (tap(13) if d == 5 else []) + [(3, 'where')] + tap(15) + [(3, 'where')] + tap(14) + [(3, 'where')]); f = [int(re.search(r'focus (-?\d+)', l).group(1)) for l in L[1:]]; ok('right from ' + n + ' is the extra stage, left is a stage', f[1] == d + 2 and f[2] == 8 and f[3] in (4, 7), f)   # 0 and 1 are the buttons above, 2 to 7 the stages, 8 the extra stage
def way(stage, mode, sticks, sv='lang 0\n'): L = run([(60, 'where'), (1, 'sticks=' + sticks), (30, 'where')], stage, mode, sv=sv); q = [[float(x) for x in re.search(r'at (\S+) (\S+) yaw (\S+)', l).groups()] for l in L]; return [q[1][i] - q[0][i] for i in range(3)]
# S007 starts with the yaw at 0: forward is +z, and +x is the right side of the screen
for n, s, i, d in (('both up', '0,-1,0,-1', 1, 1), ('both down', '0,1,0,1', 1, -1), ('both left', '-1,0,-1,0', 0, -1), ('both right', '1,0,1,0', 0, 1), ('left up, right down: turns right', '0,-1,0,1', 2, 1), ('left stick up: turns right', '0,-1,0,0', 2, 1)): v = way('S007', '4', s); ok(n, v[i] * d > 0.1, v)
ONE = 'lang 0\nopt.onestick 1\n'
for n, s, i, d in (('one stick: up rolls', '0,-1,0,0', 1, 1), ('the right one too', '0,0,0,-1', 1, 1), ('down rolls back', '0,1,0,0', 1, -1), ('right turns right', '1,0,0,0', 2, 1), ('up and left steers left', '-0.6,-0.8,0,0', 2, -1)): v = way('S007', '4', s, sv=ONE); ok(n, v[i] * d > 0.1 and (i == 2 or abs(v[2]) < 0.01), v)
v = way('S021', '4', '-1,0,0,0'); ok('Galaga: left', v[0] > 5, v)   # its camera looks the other way, so the left side of the screen is +x
sys.exit(bad > 0)
