"""Turns PicoLoader's own design files into data/picoloader-parts.json, so the mod parts have their true shape.

Run: python3 -I tools/import-picoloader.py <a clone of github.com/makeo/PicoLoader>
Flex cables and the solderless board come from the KiCad files (outline, holes, pads, copper, silkscreen). The printed parts come from the STL files. Millimetres throughout. KiCad's y points down.
"""
import csv, json, math, re, struct, subprocess, sys
from pathlib import Path

SRC = Path(sys.argv[1]).expanduser()
OUT = Path(__file__).resolve().parent.parent / 'data' / 'picoloader-parts.json'

def parse(text):
    stack, cur = [], []
    for m in re.finditer(r'"((?:\\.|[^"\\])*)"|([()])|([^\s()"]+)', text):
        if m[2] == '(': stack.append(cur); cur = []
        elif m[2] == ')': done = cur; cur = stack.pop(); cur.append(done)
        else: cur.append(m[1] if m[1] is not None else m[3])
    return cur[0]

def kids(n, k): return [c for c in n if isinstance(c, list) and c and c[0] == k]
def kid(n, k): r = kids(n, k); return r[0] if r else None
def xy(n, k): c = kid(n, k); return (float(c[1]), float(c[2])) if c else None
def rnd(v, d=3): return round(v, d)

def arc(a, m, b, n=8):
    ax, ay, bx, by, cx, cy = *a, *m, *b
    d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
    if abs(d) < 1e-9: return [a, b]
    ux = ((ax*ax+ay*ay)*(by-cy)+(bx*bx+by*by)*(cy-ay)+(cx*cx+cy*cy)*(ay-by))/d
    uy = ((ax*ax+ay*ay)*(cx-bx)+(bx*bx+by*by)*(ax-cx)+(cx*cx+cy*cy)*(bx-ax))/d
    r, t0, tm, t1 = math.hypot(ax-ux, ay-uy), math.atan2(ay-uy, ax-ux), math.atan2(by-uy, bx-ux), math.atan2(cy-uy, cx-ux)
    ccw = (tm - t0) % (2*math.pi) < (t1 - t0) % (2*math.pi)
    span = (t1 - t0) % (2*math.pi) if ccw else -((t0 - t1) % (2*math.pi))
    return [(ux + r*math.cos(t0+span*i/n), uy + r*math.sin(t0+span*i/n)) for i in range(n+1)]

def edges(board):
    paths = []
    for n in board:
        if not isinstance(n, list) or not n or not str(n[0]).startswith('gr_'): continue
        layer = kid(n, 'layer')
        if not layer or layer[1] != 'Edge.Cuts': continue
        if n[0] == 'gr_line': paths.append([xy(n, 'start'), xy(n, 'end')])
        elif n[0] == 'gr_arc': paths.append(arc(xy(n, 'start'), xy(n, 'mid'), xy(n, 'end')))
        elif n[0] == 'gr_rect': (a, b), (c, d) = xy(n, 'start'), xy(n, 'end'); paths.append([(a, b), (c, b), (c, d), (a, d), (a, b)])
        elif n[0] == 'gr_circle': c, e = xy(n, 'center'), xy(n, 'end'); r = math.dist(c, e); paths.append([(c[0]+r*math.cos(t*math.pi/12), c[1]+r*math.sin(t*math.pi/12)) for t in range(25)])
        elif n[0] == 'gr_poly': p = [(float(q[1]), float(q[2])) for q in kids(kid(n, 'pts'), 'xy')]; paths.append(p + p[:1])
        else: print('  skipped edge', n[0])
    # A connector's own outline can carry part of the board edge, such as the plug end of the solderless cable.
    for f in kids(board, 'footprint'):
        at = [float(v) for v in kid(f, 'at')[1:]]; rot = math.radians(at[2] if len(at) > 2 else 0); c, s = math.cos(rot), math.sin(rot)
        place = lambda p: (at[0]+p[0]*c+p[1]*s, at[1]-p[0]*s+p[1]*c)
        for n in f:
            if not isinstance(n, list) or not n or n[0] not in ('fp_line', 'fp_arc') or not kid(n, 'layer') or kid(n, 'layer')[1] != 'Edge.Cuts': continue
            paths.append([place(q) for q in ([xy(n, 'start'), xy(n, 'end')] if n[0] == 'fp_line' else arc(xy(n, 'start'), xy(n, 'mid'), xy(n, 'end')))])
    # Join pieces end to end, nearest first. Some outlines have repeated or missing lines, so very short pieces are dropped and a last gap is closed straight.
    paths = [q for q in paths if len(q) > 2 or math.dist(q[0], q[-1]) > 1e-4]; uniq = []
    for q in paths:
        if not any(math.dist(q[0], r[e]) < .01 and math.dist(q[-1], r[-1-e if e == 0 else 0]) < .01 for r in uniq for e in (0, -1)): uniq.append(q)
    loops, paths = [], uniq
    def join(limit):
        nonlocal paths
        while True:
            for q in [q for q in paths if math.dist(q[0], q[-1]) < 0.02]: loops.append(q[:-1]); paths.remove(q)
            best = min(((math.dist(p[e], q[f]), i, j, e, f) for i, p in enumerate(paths) for j, q in enumerate(paths) if i < j for e in (0, -1) for f in (0, -1)), default=None)
            if not best or best[0] > limit: return
            _, i, j, e, f = best; q, p = paths.pop(j), paths.pop(i); paths.append((p if e == -1 else p[::-1]) + (q if f == 0 else q[::-1])[1 if best[0] < .02 else 0:])
    for limit in (0.02, 0.6, 15): join(limit)
    for q in paths: print('  closed a gap of', round(math.dist(q[0], q[-1]), 2)); loops.append(q)
    area = lambda p: abs(sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1])))/2
    loops.sort(key=area, reverse=True)
    return loops

def board(path, copper=True):
    b = parse(path.read_text()); loops = edges(b)
    x0, y0 = min(p[0] for p in loops[0]), min(p[1] for p in loops[0])
    o = lambda p: [rnd(p[0]-x0), rnd(p[1]-y0)]
    out = {'size': [rnd(max(p[0] for p in loops[0])-x0), rnd(max(p[1] for p in loops[0])-y0)], 'origin': [x0, y0], 'outline': [o(p) for p in loops[0]], 'cutouts': [[o(p) for p in l] for l in loops[1:]], 'holes': [], 'pads': [], 'tracks': [], 'text': [], 'parts': []}
    for f in kids(b, 'footprint'):
        at = [float(v) for v in kid(f, 'at')[1:]]; rot = math.radians(at[2] if len(at) > 2 else 0); c, s = math.cos(rot), math.sin(rot)
        place = lambda x, y: (at[0]+x*c+y*s, at[1]-x*s+y*c)
        ref = next((p[2] for p in kids(f, 'property') if p[1] == 'Reference'), '')
        out['parts'].append({'ref': ref, 'name': f[1].split(':')[-1], 'at': o(at), 'rot': at[2] if len(at) > 2 else 0, 'layer': kid(f, 'layer')[1]})
        for p in kids(f, 'pad'):
            pa = [float(v) for v in kid(p, 'at')[1:]]; q = place(pa[0], pa[1]); size = [float(v) for v in kid(p, 'size')[1:]]; layers = ' '.join(kid(p, 'layers')[1:]) if kid(p, 'layers') else ''
            drill = kid(p, 'drill')
            if p[2] == 'np_thru_hole': out['holes'].append({'at': o(q), 'd': float(drill[1])}); continue
            net = kid(p, 'net'); out['pads'].append({'n': p[1], 'at': o(q), 'size': size, 'rot': pa[2] if len(pa) > 2 else 0, 'side': 'both' if '*' in layers else 'back' if 'B.' in layers and 'F.' not in layers else 'front', 'net': (net[-1] if net else '').split('/')[-1], **({'drill': float(drill[1])} if drill and isinstance(drill[1], str) and re.match(r'[\d.]+$', drill[1]) else {})})
    if copper:
        for t in kids(b, 'segment'): out['tracks'].append([*o(xy(t, 'start')), *o(xy(t, 'end')), float(kid(t, 'width')[1]), 0 if kid(t, 'layer')[1] == 'F.Cu' else 1])
        for t in kids(b, 'arc'):
            pts = arc(xy(t, 'start'), xy(t, 'mid'), xy(t, 'end'), 6)
            out['tracks'] += [[*o(p), *o(q), float(kid(t, 'width')[1]), 0 if kid(t, 'layer')[1] == 'F.Cu' else 1] for p, q in zip(pts, pts[1:])]
    for t in kids(b, 'gr_text'):
        if 'SilkS' not in kid(t, 'layer')[1]: continue
        at = [float(v) for v in kid(t, 'at')[1:]]; just = kid(kid(t, 'effects'), 'justify') or []
        out['text'].append({'s': t[1].replace('\\n', '\n'), 'at': o(at), 'rot': at[2] if len(at) > 2 else 0, 'size': float(kid(kid(kid(t, 'effects'), 'font'), 'size')[1]), 'just': [j for j in just[1:] if isinstance(j, str)], 'side': 1 if kid(t, 'layer')[1].startswith('B') else 0})
    print(path.parent.parent.name, out['size'], {k: len(v) for k, v in out.items() if isinstance(v, list)})
    return out

def stl(path):
    d = path.read_bytes(); n = struct.unpack('<I', d[80:84])[0]; verts, idx, seen = [], [], {}
    for i in range(n):
        v = struct.unpack('<9f', d[96+50*i:132+50*i])
        for c in range(3):
            k = tuple(rnd(q, 2) for q in v[c*3:c*3+3])
            if k not in seen: seen[k] = len(seen); verts += k
            idx.append(seen[k])
    print(path.name, n, 'triangles'); return {'v': verts, 'i': idx}

commit = subprocess.run(['git', '-C', str(SRC), 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
data = {
    'source': 'https://github.com/makeo/PicoLoader', 'commit': commit, 'licence': 'GPL-2.0',
    'flexSolder': board(SRC/'flex/InterposerFlex/Kicad/Flex.kicad_pcb'),
    'flexSolderless': board(SRC/'flex/NSBFlex/Kicad/NSBFlex.kicad_pcb'),
    'module': board(SRC/'pcb/NSB/Kicad/PicoLoaderNSB.kicad_pcb'),
    'printed': {k: stl(SRC/'mount'/f) for k, f in {'mount': 'Interposer_Mountv1.7.stl', 'mountSolderless': 'NSB_MountV1.7.stl', 'spacer': 'NSB_SpacerV1.2.stl', 'drivePlug': 'Drive_PlugV1.1.stl', 'foldKey': 'Fold_KeyV1.2.stl'}.items()},
}
OUT.write_text(json.dumps(data, separators=(',', ':'))); print(OUT, OUT.stat().st_size // 1024, 'KB')
