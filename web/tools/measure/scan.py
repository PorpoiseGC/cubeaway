"""Turns Wesk's 3D scans of a GameCube shell into the outlines in src/traced.js.

The scans: https://bitbuilt.net/forums/threads/gamecube-console-scan.4136/ (13 meshes of about 2.5 million triangles, free to use under https://bitbuilt.net/forums/threads/wesks-3d-scans-license.5444/). Unpack them, then:

    pip install numpy trimesh shapely scipy rtree networkx
    python tools/measure/scan.py "GC Console" src/traced.js

Moulded parts are mostly flat steps with upright walls. So each part is cut between its steps, and the outline of every cut is kept to about 0.1 mm. The model then pushes those outlines back to the height of the step.

SEATS puts each scan where it sits in the console, in the model's millimetres. The top and base were levelled on their own flat faces and centred on their sides. The rest were levelled the same way and then moved until they met what they touch: the front and back panels by their hooks around the screw posts, the handle by its screw bosses, the lid by its gap in the deck, and the port covers by their bays.
"""
import sys, os, json, numpy as np, trimesh
from shapely.geometry import Polygon, Point, box
from shapely.ops import unary_union
from shapely.affinity import scale
from shapely.validation import make_valid
SEATS = {
    'top': [[-1, -0.000297681, -0.000151244, 2.02867], [0.000297714, -1, -0.000219929, 110.086], [-0.000151178, -0.000219974, 1, -10.443]],
    'Bottom': [[0.999999, -0.00141593, -0.000173279, -1.30186], [0.00141597, 0.999999, 0.000189762, -0.302574], [0.00017301, -0.000190007, 1, -0.564088]],
    'Lid': [[-0.999999, 0.000142193, -0.00147621, 0.0145333], [-0.000144567, -0.999999, 0.00160838, 111.298], [-0.00147598, 0.00160859, 0.999998, -10.5982]],
    'Jewel': [[-0.999932, -0.000187906, -0.0116947, -2.01395], [-0.000190012, 1, 0.000178957, 109.317], [0.0116946, 0.000181167, -0.999932, -1.52188]],
    'Handle': [[-1, -1.53651e-05, 0.000143849, -2.56867], [1.53946e-05, -1, 0.00020498, 92.812], [0.000143846, 0.000204982, 1, -82.6606]],
    'AVCover': [[-1, 0.00045221, -0.000272636, 0.832818], [-0.000279192, -0.0145618, 0.999894, 44.0738], [0.000448192, 0.999894, 0.0145619, -84.6603]],
    'ControllerPlate': [[1, 0.000285415, -0.000126859, -0.160798], [-0.000124643, -0.00774926, -0.99997, 52.9458], [-0.00028639, 0.99997, -0.00774922, 71.0592]],
    'BBport': [[-0.00332186, 0.000777991, -0.999994, 20.9899], [-0.00126602, 0.999999, 0.0007822, 3.53075], [0.999994, 0.00126861, -0.00332087, 38.3199]],
    'Serial': [[-0.999945, 1.3963e-05, -0.010459, -50.9361], [1.20053e-05, 1, 0.000187248, 2.59649], [0.010459, 0.000187112, -0.999945, 32.9922]],
    'Lightguide': [[0.999992, 0.000254749, -0.0039914, -0.1], [7.4337e-05, 0.996613, 0.0822326, 94.6866], [0.00399883, -0.0822322, 0.996605, 63]],
}
src, out = sys.argv[1:3]; cache = {}
def mesh(n):
    if n not in cache:
        p = os.path.join(src, n + '.obj'); m = trimesh.load(p if os.path.exists(p) else os.path.join(src, f'console-{n}.stl'), process=False); T = np.eye(4); T[:3] = SEATS[n]; m.apply_transform(T); cache[n] = m
    return cache[n]
def cut(n, ax, at):
    """The solid parts of a cut across axis ax, as polygons. Coordinates: ax y gives [x, z], z gives [x, y], x gives [z, y]."""
    o, d = [0, 0, 0], [0, 0, 0]; o[ax] = at; d[ax] = 1; u = {0: [2, 1], 1: [0, 2], 2: [0, 1]}[ax]; r = Polygon()
    loops = sorted((make_valid(Polygon(e[:, u])) for e in mesh(n).section(d, o).discrete if len(e) > 3), key=lambda p: -p.area)
    for p in loops: r = unary_union(parts(r.symmetric_difference(unary_union(parts(p)))))
    return r
def parts(g): return [q for p in g.geoms for q in parts(p)] if hasattr(g, 'geoms') else [g] if g.geom_type == 'Polygon' and not g.is_empty else []
def tidy(ring, tol):
    """Fewer points, and edges that are within a degree of straight become straight."""
    p = np.array(ring.simplify(tol).coords)[:-1]; n = len(p)
    for k in (0, 1):
        run = [abs(p[(i + 1) % n][k] - p[i][k]) < 0.02 * abs(p[(i + 1) % n][1 - k] - p[i][1 - k]) and abs(p[(i + 1) % n][1 - k] - p[i][1 - k]) > 3 for i in range(n)]
        for i in range(n):
            if run[i]: m = (p[i][k] + p[(i + 1) % n][k]) / 2; p[i][k] = p[(i + 1) % n][k] = m
    return [[round(float(a), 2), round(float(b), 2)] for a, b in p]
def smooth(g, r): return g.buffer(r).buffer(-2 * r).buffer(r) if r else g
def give(g, tol=0.07, least=1.5, hole=1.0):
    """Polygons as [outline, hole, hole ...], largest first. Specks are left out."""
    r = []
    for p in sorted(parts(g), key=lambda p: -p.area):
        if p.area > least: r.append([tidy(p.exterior, tol)] + [tidy(h, tol) for h in p.interiors if Polygon(h).area > hole])
    return r
def air(n, ax, at, x, y, frame):
    """The open space around a point, inside a frame."""
    return next(p for p in parts(frame.difference(cut(n, ax, at))) if p.contains(Point(x, y)))
def inside(g, *b): return g.intersection(box(b[0], b[2], b[1], b[3]))
def shadow(n, ax, *b):
    """What blocks a straight look along an axis, within a box."""
    m = mesh(n); u = {0: [2, 1], 1: [0, 2], 2: [0, 1]}[ax]; t = m.triangles[:, :, u]; k = (t[:, :, 0].max(1) > b[0]) & (t[:, :, 0].min(1) < b[1]) & (t[:, :, 1].max(1) > b[2]) & (t[:, :, 1].min(1) < b[3]); return inside(unary_union([q for q in (Polygon(a) for a in t[k]) if q.area > 1e-7]).buffer(0.02).buffer(-0.02), *b)
T = {}
def skin(g, hull, deep=1.2):
    """Give a cut the clean outer edge of the case, wherever it has a wall there, so that every level lines up."""
    line = hull.buffer(-deep).exterior.intersection(g); wall = unary_union([l.buffer(deep + 0.6, cap_style='flat') for l in getattr(line, 'geoms', [line]) if l.length > 0.5]); return g.union(wall).intersection(hull)
CASE = box(-71.7, -75.3, 71.7, 72.8).buffer(3.2)
# the top. The well under the lid is a row of steps: the air at each level gives the floor below it and the wall around it
F = box(-70, -90, 70, 70); deck = smooth(air('top', 1, 110.8, 0, 0, F), 0.15); near = deck.buffer(0.3); A = {k: smooth(air('top', 1, y, 0, 0, F), 0.15).intersection(near) for k, y in (('shelf', 107.5), ('well', 104.2), ('ledge', 100.6), ('hole', 97.5))}
even = lambda g: g.difference(box(0, 30, 90, 90)).union(inside(g, 0, 90, 30, 90).intersection(scale(g, -1, 1, origin=(0, 0)))) # the front right corner is open to the works of the Open button, so take its wall from the left
A = {k: even(v) for k, v in A.items()}
trough = smooth(even(inside(air('top', 1, 97.5, 0, 55.5, F).intersection(air('top', 1, 100.6, 0, 0, F)), -58, 58, 0, 57.8)).intersection(near), 0.3); front = box(-70, -44, 70, 70)
lidAt = lambda *ys: unary_union([cut('Lid', 1, y) for y in ys]).buffer(0.5)
T['top.opening'] = give(deck); T['top.shelf'] = give(inside(near.buffer(1).difference(A['shelf']), -60, 60, -71, 40), 0.07, 20)
T['top.rear'] = give(smooth(inside(cut('top', 1, 104.2), -36.5, 33.4, -72.4, -41.5), 0.2), 0.07, 5)
T['top.step'] = give(smooth(A['well'].difference(A['ledge']).intersection(box(-60, -31, 60, 30)), 0.3), 0.07, 4)
T['top.ramps'] = give(smooth(A['shelf'].union(A['well']).difference(A['ledge']).difference(lidAt(104.6, 105.5)).intersection(box(-60, -47.4, 60, -31)), 0.3), 0.07, 4)
T['top.floor'] = give(smooth(inside(A['ledge'].difference(A['hole']).difference(trough), -60, 60, -70, 57.8), 0.3), 0.07, 4); T['top.trough'] = give(trough)
T['top.corner'] = give(smooth(inside(near.buffer(1).difference(A['well']), -60, 60, 38, 57.5).intersection(CASE.buffer(-3)), 0.2), 0.07, 10)
T['top.back'] = give(inside(A['ledge'].buffer(1.8).difference(A['ledge'].buffer(0.02)), -47, 47, -66, -44).difference(lidAt(97, 100, 102, 104.6)), 0.07, 2)
LOW, SKIRT = lidAt(104.6, 105.5, 107), lidAt(97, 100) # the lid hangs down between these walls, so keep clear of it
for k, a, r in (('wall1', deck, 1.9), ('wall2', A['well'].intersection(front), 1.9), ('wall3', A['ledge'].intersection(front), 1.7), ('wall4', trough, 1.7)): T['top.' + k] = give(a.buffer(r).difference(a.buffer(0.02)).intersection(box(-61, -44 if k != 'wall1' else -58, 61, 60)).intersection(CASE.buffer(-3)).difference(LOW if k == 'wall2' else SKIRT if k != 'wall1' else Polygon()), 0.07, 2)
RING = smooth(inside(cut('top', 1, 90), -56, 62, -66.8, 60), 0.35); T['top.ring'] = give(RING, 0.1, 4); T['top.ringTop'] = give(RING.difference(SKIRT).difference(trough.buffer(0.3)), 0.1, 4)
T['drive.room'] = give(smooth(max(parts(box(-60, -66, 62, 62).difference(cut('top', 1, 84).union(cut('top', 1, 90)).union(box(-36, -70, 28, -65.4)).buffer(1.5))), key=lambda p: p.intersection(Point(0, 0).buffer(20)).area).buffer(1.2).difference(unary_union([Point(p).buffer(5.6) for p in ((-39, 36.2), (41.4, 33.7), (42.3, -31.1), (-22.8, -59))])), 0.4), 0.08, 50) # the drive's tray fits inside that ring
T['top.ramp'] = give(inside(cut('top', 0, 36), -47.6, -31, 100.4, 108).difference(Polygon([(-47.6, 100), (-47.6, 102.6), (-42, 101.6), (-36, 99.6), (-31, 99), (-31, 90)])), 0.05)
T['top.knuckle'] = give(inside(cut('top', 0, 52), -90, -58.4, 95.1, 110), 0.05, 5)
T['top.lips'] = give(inside(smooth(cut('top', 1, 31.3).difference(box(-74.5, -90, 74.5, 90)), 0.1), -90, 90, -60, 60), 0.05, 5)
# the lid
for k, y in (('plate', 110.8), ('rim', 109), ('tub', 107.6), ('wall', 104.6)): T['lid.' + k] = give(smooth(cut('Lid', 1, y), 0.12))
T['lid.skirt'] = give(smooth(cut('Lid', 1, 97).union(cut('Lid', 1, 102.3)), 0.12))
T['lid.armRight'] = give(inside(cut('Lid', 0, 36), -90, -50, 60, 106.5), 0.05, 5)
T['lid.gear'] = give(inside(cut('Lid', 0, 39.2), -90, -50, 60, 101), 0.05, 5)
T['lid.armLeft'] = give(inside(cut('Lid', 0, -38), -90, -58, 60, 106.5), 0.05, 5)
# the base
for k, y in (('floor', 3), ('walls', 21.5), ('ceiling', 24.4)): T['base.' + k] = give(smooth(skin(cut('Bottom', 1, y), CASE), 0.15), 0.08, 3, 6)
for k, y in (('bosses', 30), ('tall', 40)): T['base.' + k] = [q for q in give(smooth(cut('Bottom', 1, y), 0.12), 0.07, 2.5, 3) if Polygon(q[0]).area < 60]
T['base.pads'] = give(smooth(cut('Bottom', 1, 0), 0.1), 0.07, 5)
# the front panel, the back panel and the handle
for k, z in (('pegs', 66), ('flange', 71), ('face', 74)): T['front.' + k] = give(smooth(cut('ControllerPlate', 2, z), 0.1), 0.06)
T['front.slots'] = [give(box(*b).difference(shadow('ControllerPlate', 2, b[0], b[2], b[1], b[3])), 0.06, 20)[0] for b in ((-48, 34, -8, 47), (8, 34, 48, 47))]
T['front.claws'] = give(smooth(cut('ControllerPlate', 1, 50.7).difference(box(-58.2, -90, 58.2, 90)), 0.08), 0.05, 2)
T['front.bow'] = give(inside(cut('ControllerPlate', 0, 0), 72.3, 90, 20, 90), 0.04)
for k, z in (('hooks', -77.4), ('recess', -75.9)): T['rear.' + k] = give(smooth(inside(cut('AVCover', 2, z), -80, 80, 13.2 if k != 'hooks' else 14.5, 71 if k == 'recess' else 90).intersection(box(-58, 0, 58, 90) if k == 'recess' else box(-90, 0, 90, 90)), 0.1), 0.07, 5, 2)
for k, y in (('mount', 88), ('tabs', 96)): T['handle.' + k] = give(smooth(cut('Handle', 1, y), 0.1), 0.07)
T['handle.room'] = give(unary_union([cut('Handle', 1, y) for y in (76, 88, 94, 96)]).intersection(box(-90, -83.5, 90, 0)).buffer(0.25), 0.05)
ring = Point(0, -50.1).buffer(69).difference(Point(0, -50.1).buffer(60)); T['handle.ribs'] = give(smooth(inside(cut('Handle', 1, 72), -70, 70, -125, -84.5).intersection(Point(0, -50.1).buffer(68.2, 64)).difference(Point(0, -50.1).buffer(60.6, 64)), 0.2), 0.07, 5)
T['rear.digital'] = give(Polygon(max((h for q in give(cut('AVCover', 2, -75.9), 0.07, 100) for h in q[1:] if max(p[0] for p in h) - min(p[0] for p in h) > 20 and max(p[0] for p in h) > 10), key=len)))
T['rear.claws'] = give(smooth(cut('AVCover', 1, 47.6).intersection(box(-80, -78.6, 80, 0)).difference(box(-57.5, -90, 57.5, 90)), 0.08), 0.05, 2)
# the port covers, the jewel's clips and the light guide
BAY, SIDE = (unary_union([Polygon(q[0], q[1:]).buffer(0) for q in T[k]]).difference(box(-90, 14.05, -59, 35.35)) for k in ('base.floor', 'base.walls')) # but not the round groove, which runs through both
for n, k in (('BBport', 'serial1'), ('Serial', 'serial2')):
    for j, y in (('plate', 2.6), ('low', 4.2), ('ribs', 6.5), ('high', 14 if n == 'BBport' else 10)): T[f'{k}.{j}'] = give(smooth(cut(n, 1, y), 0.08).difference((SIDE if y > 5 else BAY if y < 4 else BAY.union(SIDE).buffer(0.2)).buffer(0.3)).buffer(-0.2).buffer(0.2), 0.05, 1)
# the lip around each bay that its cover rests on, the ledges that the serial covers catch behind, and the slope of those catches
PORTS = unary_union([p for p in parts(CASE.buffer(-2).difference(BAY)) if p.area > 200]); CATCHES = unary_union([box(-6.5, 13.5, 8.2, 16.3), box(-55.5, 13.5, -40.8, 16.3), box(-6.5, 57.5, 8.2, 61), box(-55.5, 57.5, -40.8, 61)]); covers = lambda y: unary_union([cut('BBport', 1, y), cut('Serial', 1, y)]).buffer(0.12)
T['base.lip'] = give(smooth(cut('Bottom', 1, 5.9).intersection(PORTS.buffer(2.5)).difference(covers(5.9)), 0.1), 0.07, 1.5); T['base.catch'] = give(smooth(cut('Bottom', 1, 7.7).intersection(CATCHES).difference(covers(7.7)), 0.1), 0.07, 1)
for k, y in (('catchLow', 10.3), ('catchHigh', 13)): T['serial1.' + k] = give(inside(cut('BBport', 1, y), -6.5, 8.2, 14, 19).union(inside(cut('BBport', 1, y), -6.5, 8.2, 56, 60.5)).difference(cut('Bottom', 1, y).buffer(0.2)), 0.05, 1)
# small floors that would otherwise be holes: where the deep scoop meets its bay, behind and beside the lid, under the Open button, at the foot of the handle and at the sides of the back panel
some = lambda n, ax, at, *b: give(smooth(cut(n, ax, at).intersection(unary_union([box(*q) for q in b])), 0.1), 0.07, 1)
T['base.scoop'] = some('Bottom', 1, 11.9, (10, -59, 14.2, -25.5)); T['top.hinge'] = some('top', 1, 104.2, (-43, -59.6, -38, -47), (28, -66.8, 32.8, -65.2)); T['top.sill'] = give(smooth(inside(cut('top', 1, 94), -43, 43, -81, -71.5).difference(box(28, -73.8, 41, -71)), 0.1), 0.07, 1)
T['top.slope'] = some('top', 1, 101.3, (35.5, -40, 43, -34)); T['top.open'] = give(smooth(cut('top', 1, 103.3).intersection(Point(58, 52.7).buffer(7.5)).difference(box(56.5, 48.6, 59.5, 56.8)), 0.1), 0.07, 1); T['handle.foot'] = some('Handle', 1, 93.6, (51, -84, 58.5, -79.8), (-58.5, -84, -51, -79.8)); T['rear.sides'] = some('AVCover', 2, -79.4, (60, 54, 64.5, 71), (-63.2, 54, -60, 71))
for k, y in (('tabs', 109.4), ('clips', 107)): T['jewel.' + k] = give(cut('Jewel', 1, y), 0.05)
for k, y in (('top', 108), ('body', 97), ('feet', 99.6), ('cup', 90.7)): T['guide.' + k] = give(smooth(cut('Lightguide', 1, y), 0.08).difference(lidAt(110.8) if k == 'top' else Point(0, 66).buffer(1.9) if k == 'cup' else Polygon()), 0.05)
T = {k: v for k, v in T.items() if v}
with open(out, 'w') as f: f.write("// Outlines traced from Wesk's 3D scans of a GameCube shell, by tools/measure/scan.py. Do not edit by hand. The scans, with far more detail: https://bitbuilt.net/forums/threads/gamecube-console-scan.4136/\n// Each name holds a list of shapes, and each shape is an outline followed by its holes. Millimetres.\nexport const TRACED = {\n" + ''.join(f"  '{k}': {json.dumps(v, separators=(',', ':'))},\n" for k, v in T.items()) + '};\n')
for k, v in T.items(): print(f'{k:16s} {len(v):3d} shapes {sum(len(r) for s in v for r in s):5d} points')
