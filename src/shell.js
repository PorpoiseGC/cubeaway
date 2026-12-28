// The case: top, lid, buttons, handle, base, the three port covers, the back panel and the four case screws.
import * as THREE from 'three'; import { LID as HINGE } from './lid.js';
import { Part, box, span, cyl, lathe, tube, ball, ext, cut, join, common, merge, at, rect, rounded, circle, arcPts, text, raised, loft, lines, fill, DEG, clean } from './kit.js';

/** A Phillips or gamebit screw whose head sits at the origin and whose thread points down. */
export function screwGeometry({ head = 3, headHeight = 1.7, thread = 1.5, length = 8, kind = 'phillips' }) {
  const dome = lathe([[0, 0], [head, 0], [head, headHeight * 0.45], [head * 0.72, headHeight * 0.9], [0, headHeight]], 'y', 24);
  const drive = kind === 'triwing' ? merge([0, 1, 2].map(i => at(box(head * 0.6, 1.6, head * 0.24), [Math.cos(i * 2.0944) * head * 0.36, 0, -Math.sin(i * 2.0944) * head * 0.36], [0, i * 2.0944, 0]))) : kind === 'gamebit' ? tube(head * 0.72, head * 0.38, 2, 'y', 20) : merge([box(head * 1.15, 1.6, head * 0.26), box(head * 0.26, 1.6, head * 1.15)]);
  const h = kind === 'phillips' ? cut(dome, at(box(head * 1.15, 1.6, head * 0.26), [0, headHeight + 0.1, 0]), at(box(head * 0.26, 1.6, head * 1.15), [0, headHeight + 0.1, 0])) : cut(lathe([[0, 0], [head, 0], [head, headHeight], [0, headHeight]], 'y', 24), at(drive, [0, headHeight, 0]));
  const turns = []; for (let y = -0.5; y > -length + 0.8; y -= 0.75) turns.push(at(lathe([[thread * 0.78, -0.3], [thread, 0], [thread * 0.78, 0.3]], 'y', 14), [0, y, 0]));
  return merge([h, at(cyl(thread * 0.8, length, 'y', 14), [0, -length / 2, 0]), at(cyl(thread * 0.3, 0.8, 'y', 14, thread * 0.8), [0, -length - 0.4, 0]), ...turns]);
}

/** Cuts a springy clip tab into a cover plate at each of tabs, [x, 1 for the front edge or -1 for the back]. Returns the plate and then the clips. */
export function tabbed(plate, tabs = [], floor = 1.6) {
  const more = [];
  for (const [x, s] of tabs) { // a springy tab in a notch: press it inward and the hook lets go
    const e = s > 0 ? 60.2 : 15.3, z = (d) => e - s * d, bar = (a, b2, y0, y1, d0, d1, r) => span(x + a, x + b2, y0, y1, Math.min(z(d0), z(d1)), Math.max(z(d0), z(d1)), r);
    plate = cut(plate, bar(-5.4, 5.4, -4, 9, 6.6, -3)); const tip = [[-4.4, 4.4], [4.4, 4.4], [4.4, -0.6], [2.8, -1.7], [-2.8, -1.7], [-4.4, -0.6]].map(([a, d]) => [x + a, z(d)]);
    more.push(ext('y', tip, floor + 0.1, floor + 1.7, { bevel: 0.3 }), bar(-4.2, 4.2, floor + 1, floor + 9.4, 3.4, 4.5, 0.3), bar(-4.2, 4.2, floor + 8.4, floor + 9.6, 3.4, 7.9, 0.3), bar(-4.2, 4.2, floor + 1.2, floor + 9.4, 6.9, 8.1, 0.3));
  }
  return [plate, ...more];
}

// The lid outline, measured from a photo: it curves around the three buttons, bows out at the front and runs to the back edge. g moves it inward.
const LID = (g = 0) => { const x = 57.7 - g, r = 10.6 + g, side = (p) => [Math.max(-x, Math.min(x, p[0])), p[1]], o = [[-x, -75.4 + g], [x, -75.4 + g], ...arcPts(58, 53, r, -90, -180, 14)]; for (let i = 0; i <= 24; i++) { const u = 1 - i / 12; o.push([u * (58 - r), 53 + (6.6 - g) * (1 - u * u)]); } o.push(...arcPts(-58, 53, r, 0, -90, 14), ...arcPts(-58.4, -41, r, 90, -90, 24)); return o.map(side).filter((p, i, a) => { const q = a.at(i - 1); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05; }); };

/** Outline of a small gear: n teeth, r to the middle of a tooth, t how tall they are. */
const cog = (n, r, t) => Array.from({ length: n }, (_, i) => [[-0.32, -t / 2], [-0.14, t / 2], [0.14, t / 2], [0.32, -t / 2]].map(([a, q]) => { const g = (i + a) / n * 2 * Math.PI; return [(r + q) * Math.cos(g), (r + q) * Math.sin(g)]; })).flat();

export function buildShell(D) {
  const { w, d, h, seam } = D.body, X = w / 2, Z = d / 2, P = D.posts, out = {};
  const plan = (g = 0, r = 5) => rounded([[-X + g, -Z + 4 + g], [-X + 3 + g, -Z + 4 + g], [-X + 3 + g, -Z + g], [X - 3 - g, -Z + g], [X - 3 - g, -Z + 4 + g], [X - g, -Z + 4 + g], [X - g, Z - g], [-X + g, Z - g]], [1, 1, 2, 2, 1, 1, r, r]);

  // the back: the panel, the sloping frame around it, and how wide each is at a height y
  const REAR = -Z - D.body.rear, SIDE = -Z - 3, FACE_ = (y) => y > seam ? 63.2 - (y - seam) * 0.0795 : 63.2 - (seam - y) * 0.08, EDGE = (y) => y > seam ? 71.3 - (y - seam) * 0.064 : 71.3 - (seam - y) * 0.09;
  const PANEL = (g = 0) => shrink([[-FACE_(11.2), 11.2], [FACE_(11.2), 11.2], [FACE_(seam), seam], [FACE_(69), 69], [-FACE_(69), 69], [-FACE_(seam), seam]], g);
  const rim = (y, x, face, side, i = Math.min(FACE_(y), x - 2)) => rounded([[-x, -Z + 0.3], [x, -Z + 0.3], [x, side], [i, face], [-i, face], [-x, side]], [0, 0, 1.5, 1, 1, 1.5], 5).map(([a, b]) => [a, y, b]);

  // ---- top ----
  const top = out['shell-top'] = new Part('shell-top');
  let s = ext('y', plan(), seam + 0.15, h, { bevel: 1.1 });
  s = cut(s, ext('y', plan(2.4, 3), seam - 5, h - 2.6));
  const G = D.grille, grille = []; for (const side of [-1, 1]) for (let i = 0; i < G.z[2]; i++) for (let j = 0; j < G.y[2]; j++) grille.push(at(box(8, G.hole, G.hole), [side * X, G.y[0] + j * G.y[1], G.z[0] + i * G.z[1]]));
  s = cut(s, merge(grille));
  s = cut(s, merge([ext('z', rect(-58, 58, seam - 6, 86.8, [0, 0, 1, 1]), Z - 6, Z + 6), ext('z', rect(-66, 66, seam - 6, 69.6, [0, 0, 2, 2]), -Z - 6, -Z + 8), span(-59.4, 59.4, 100, h + 5, -Z - 3, -Z + 7.4)]));
  s = cut(s, ext('y', LID(), h - 2.1, h + 4)); s = cut(s, ext('y', LID(2.4), h - 6, h));
  s = cut(s, merge(D.buttons.map(b => at(cyl(b.r + 0.4, 20), [b.at[0], h, b.at[1]]))));
  { const y = s.attributes.position; for (let i = 0; i < y.count; i++) if (y.getY(i) > h) y.setY(i, h); } // the cuts leave one stray corner above the deck
  const [outer, inner] = split(s, ([x, y, z]) => (z > Z - 5 && Math.abs(x) > X - 5 && Math.hypot(z - Z + 5, Math.abs(x) - X + 5) > 4.4) || Math.abs(x) > X - 0.4 || Math.abs(z) > Z - 0.4 || y > h - 0.4 || y < seam + 0.4 || (z < -Z + 4.4 && Math.abs(x) > X - 3.4) || y > h - 2.2); top.add('shell', outer); top.add('shellInner', inner);
  // the well you see with the lid open. Its floor is lower at the front, where the lid is deepest, and the hole follows the drive's dust cover. Heights are measured from a photo of an open console (tools/measure/lid.mjs)
  { const [sx, sz] = D.spindle, r = 44, hole = (g) => { const q = r + g; return [...arcPts(sx, sz, q, Math.atan2(-Math.sqrt(q * q - (33.6 + g) ** 2), 33.6 + g) / DEG, Math.atan2(-Math.sqrt(q * q - (31 + g) ** 2), -31 - g) / DEG + 360, 72), [-31 - g, -44 - g], [-24, -46.6 - g], [26, -46.6 - g], [33.6 + g, -44 - g]]; }, [SR, SL] = [6, 27], HI = 98.8, LO = 93.2, outer = LID(1.2).map(([x, z]) => [x, Math.max(z, -67)]), front = merge([span(0, 80, 60, 120, SR, 90), span(-80, 0, 60, 120, SL, 90)]), back = merge([span(0, 80, 60, 120, -90, SR + 1.2), span(-80, 0, 60, 120, -90, SL + 1.2)]);
    const slots = [rect(29.6, 46.2, -64.4, -47.7, 0.6), rect(-44, -38.6, -64.4, -48.8, 0.8)];
    top.add('shell', common(ext('y', outer, HI - 1.4, HI, { holes: [hole(0), ...slots] }), back), common(ext('y', outer, LO - 1.4, LO, { holes: [hole(0)] }), front));
    for (const [y0, k] of [[HI - 1.4, back], [LO - 1.4, front]]) top.add('shell', common(ext('y', outer, y0, h - 2.3, { holes: [LID(2.4).map(([x, z]) => [x, Math.max(z, -66)])] }), k, span(-80, 80, 60, 120, -65.95, 90))); // the wall around the well
    top.add('shell', ext('y', hole(1.2), 90.8, HI, { holes: [hole(0)] })); // the wall around the hole
    top.add('shell', span(44.4, 56.4, LO - 1.4, HI, SR, SR + 1.2), span(-56.4, -40.6, LO - 1.4, HI, SL, SL + 1.2)); // the step between the two floors
    top.add('shell', span(-43.6, 43.6, 97.4, 98.6, -Z + 0.1, -66.4), span(-56, 56, 97.4, h - 6.4, -67.2, -66.2)); for (const [x, z] of [[-33, 45.4], [47, -14], [-47, -22]]) top.add('shell', at(tube(2.6, 1.7, 0.7, 'y', 24), [x, (z > 27 ? LO : HI) + 0.3, z])), top.add('screw', at(cyl(1.7, 0.3, 'y', 20), [x, (z > 27 ? LO : HI) + 0.2, z]));
    // the bracket for the damper wheel, under the floor
    const [py, pz] = HINGE.pivot, m = HINGE.mesh * DEG, R = HINGE.arc + 1.6 + HINGE.wheel, wy = py + R * Math.sin(m), wz = pz + R * Math.cos(m); top.add('shell', span(45.4, 46.6, wy - 2.6, HI - 1.2, wz - 2.6, wz + 2.6, 0.3));
    const w = top.child(new Part('lid-damper', [42.6, wy, wz])); w.add('white', ext('x', cog(12, HINGE.wheel, 1).map(([a, b]) => [wz + a, wy + b]), 41, 44)); w.add('steel', at(cyl(0.9, 1.9, 'x', 16), [44.3, wy, wz]));
  }
  // lip under each side grille
  for (const m of [-1, 1]) { const lip = ext('y', arcPts(m * (X - 66), -3.2, 70, m > 0 ? -22.5 : 157.5, m > 0 ? 22.5 : 202.5, 26), 28.6, 30.2, { bevel: 0.5 }); top.add('shell', lip); }
  for (const [x, z] of P) { top.add('shell', at(tube(5.4, 3.5, 50, 'y', 28), [x, 73.8, z])); top.add('shell', at(tube(3.4, 2.1, 14, 'y', 20), [x, 64.6, z])); }
  for (const s of [-1, 1]) for (const z of [-4, 36]) top.add('shell', span(s > 0 ? 62 : -72.4, s > 0 ? 72.4 : -62, 97, 103, z, z + 1.4));
  // the back stands out from the body: this block carries the handle and sits above the back panel
  // it slopes away at the sides, and frames the panel together with a matching piece on the base. Widest at the seam. Solved from two photos (tools/measure/rear.mjs)
  top.add('shell', cut(loft([[seam + 0.15, 0], [94.6, 0], [96.4, 0.6], [97.8, 1.9], [98.3, 2.8, 0.25], [98.6, 3.6, 0.8]].map(([y, g, k = 0]) => rim(y, EDGE(y) - g, REAR + k, SIDE + k))), ext('z', PANEL(-0.12), REAR - 1, -Z + 1), ...[-1, 1].map(s => at(box(10.6, 4, 4), [s * 32.5, 69.1, REAR - 0.35], [-45 * DEG, 0, 0])))); // with a sloped edge above each of the panel's two notches
  // the lid hangs between two knuckles that grow out of the case: round on top, straight down at the back. Behind them a wall closes the corner. Places are from the rear photo, to about 0.5 mm
  for (const s of [-1, 1]) top.add('shell', ext('x', [[-Z + 7.3, 98], [-Z + 7.3, 106.3], ...arcPts(-Z + 3.7, 103.8, 3.6, 42, 180, 24), [-Z + 0.1, 98]], s * 51.4 - 7.7, s * 51.4 + 7.7, { bevel: 0.7, crease: 40 }), span(s > 0 ? 43.7 : -59.6, s > 0 ? 59.6 : -43.7, 97.4, h - 2.12, -Z + 7.2, -Z + 10.4));
  top.print('shellInk', text('OPEN', 2.6, { weight: 0.18 }), [58, h + 0.03, 66.4]).print('shellInk', text('RESET', 2.6, { weight: 0.18 }), [-58, h + 0.03, 66.4]).print('shellInk', text('POWER', 2.6, { weight: 0.18 }), [-64.4, h + 0.03, -29], 'up', 0);
  // frosted window for the power light, where a finger lifts the lid
  { const edge = (x) => 53 + 6.6 * (1 - (x / 47.4) ** 2), arc = Array.from({ length: 25 }, (_, i) => { const x = -16.5 + i * 33 / 24; return [x, edge(x) + 0.35 + 5.6 * (1 - (x / 16.5) ** 2)]; }), near = arc.map(([x]) => [x, edge(x) + 0.3]).reverse(); top.add('lamp', ext('y', [...arc, ...near.slice(1, -1)], h - 0.9, h + 0.12)); }

  // ---- lid ----
  const lid = top.child(new Part('disc-lid', [0, 103.8, -Z + 3.7])), [jx, jz, jr] = D.jewel;
  let l = ext('y', LID(0.35), h - 1.9, h, { bevel: 0.4 }); l = cut(l, at(cyl(jr + 0.3, 3, 'y', 72), [jx, h + 0.5, jz])); lid.add('shell', l);
  // underneath it is a deep tub: a wall all round, deepest at the front, a round hollow over the disc and a boss that sits over the spindle
  { const sk = (y) => ext('y', LID(3.5), y, h - 1.8, { holes: [LID(4.9)] }), [sx, sz] = D.spindle, line = (pts, w, y0, y1) => ext('y', shrink(pts, -w), y0, y1, { holes: [pts] }); let wall = join(common(sk(95), merge([span(0, 80, 90, 120, 11, 90), span(-80, 0, 90, 120, 32, 90)])), common(sk(100.6), merge([span(0, 80, 90, 120, -51.4, 11.4), span(-80, 0, 90, 120, -51.4, 32.4)]))); wall = cut(wall, span(14.6, 30.4, 97.4, 105.4, 55.6, 62), span(-50, -39.6, 90, 105.2, 51, 60), span(39.6, 50, 90, 105.2, 51, 60)); lid.add('shell', wall);
    lid.add('shell', common(ext('y', LID(4.6), h - 3.2, h - 1.8, { holes: [circle(sx, sz, 41.6, 72)] }), span(-80, 80, 90, 120, -51.4, 90)), at(tube(43, 41.6, 1.7, 'y', 72), [sx, h - 4, sz]), line([...arcPts(sx, sz, 14, 0, 180, 24), [-14, -40], [14, -40]], 0.9, h - 2.6, h - 1.8), at(tube(8.4, 7.4, 1.2, 'y', 40), [sx, h - 2.4, sz]), span(14.4, 30.6, 97.2, 105.6, 52.6, 53.5), line(rect(-37, -28, -12, -7, 0.6), 0.6, h - 2.5, h - 1.8), line(rect(33, 36, -13, -9.6, 0.4), 0.5, h - 2.5, h - 1.8)); }
  // two warning labels on the front of that wall, bent to its curve
  { const zf = (x) => 53 + 3.1 * (1 - (x / 43.9) ** 2) + 0.05, bend = (g, x0, y0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + x0; p.setXYZ(i, x, p.getY(i) + y0, zf(x) + p.getZ(i)); } g.computeVertexNormals(); return g; }, plate = (w, q) => merge(Array.from({ length: 12 }, (_, i) => fill(rect(-w / 2 + i * w / 12, -w / 2 + (i + 1) * w / 12, -q / 2, q / 2))));
    for (const [x, w, s, a] of [[-32.2, 21, 'WARNING: READ THE INSTRUCTION\nBOOKLET BEFORE SETUP OR USE\nOF THIS SYSTEM.', 0.82], [-3, 31, 'DO NOT TOUCH THE LENS.\nINSERT DISC / MEMORY CARD SECURELY.\nNE PAS TOUCHER A LA LENTILLE.', 1]]) { lid.add('label', bend(plate(w, 8.6), x, 101.4)); lid.add('ink', bend(at(text(s, a, { weight: 0.13, gap: 0.2, line: 1.9 }), [0, 0, 0.06]), x, 101.4)); } }
  // hinge: a strip along the middle of the back edge, with an arm near each end that turns on a pin in the knuckle. A tight coil spring on the right pin pushes the lid up
  lid.add('shell', span(-41, 41, 102.4, h - 0.02, -Z - 0.1, -Z + 1, 0.25)); for (const [a, b] of [[-40, -37], [34.9, 37.7]]) lid.add('shell', ext('x', [[-Z + 0.9, h - 1.8], [-Z + 0.9, 102.6], ...arcPts(-Z + 3.7, 103.8, 3.8, 218, 335, 14), [-Z + 9, h - 3], [-Z + 26, h - 3], [-Z + 26, h - 1.8]], a, b, { bevel: 0.25 }), at(cyl(1.7, 43.6 - Math.min(Math.abs(a), Math.abs(b)), 'x', 24), [Math.sign(a) * (43.6 + Math.min(Math.abs(a), Math.abs(b))) / 2, 103.8, -Z + 3.7]));
  { const N = 9, pts = Array.from({ length: N * 20 + 1 }, (_, i) => new THREE.Vector3(38.1 + i / 20 * 0.58, 103.8 + 2.2 * Math.cos(i / 10 * Math.PI), -Z + 3.7 + 2.2 * Math.sin(i / 10 * Math.PI))); lid.add('steelDull', clean(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 20, 0.25, 7))); }
  // the latch hook, and the arcs that reach down through the floor. They are centred on the hinge, so they slide through their slot as the lid swings. The right one is a single thick piece with teeth, which turns the damper wheel. A small foot low on its side, which stays under the floor, presses both lid switches when the lid is shut
  { const [py, pz] = HINGE.pivot, arc = (r0, r1, a, b) => [...arcPts(pz, py, r1, a, b, 30), ...arcPts(pz, py, r0, b, a, 30)], R = HINGE.arc, step = 360 / Math.round((R + 1.2) / HINGE.wheel * 12), teeth = []; for (let a = 0; a > -92; a -= step) teeth.push(...[[0.18, 0.3], [0.32, 1.6], [0.68, 1.6], [0.82, 0.3]].map(([k, q]) => { const g = (a - k * step) * DEG; return [pz + (R + q) * Math.cos(g), py + (R + q) * Math.sin(g)]; }));
    lid.add('shell', ext('x', [...teeth, ...arcPts(pz, py, R - 1.8, -92, 9, 40), [pz + R + 0.3, py + 3.6]], 40.2, 45, { bevel: 0.2 }), ext('x', arc(R - 1.4, R + 0.4, -66, -68.5), 31, 40.4), ext('x', arc(R - 1.4, R + 0.6, 9, -40), -42.4, -40.4));
    lid.add('plastic', span(42.4, 44.4, h - 13, h - 1.8, 46.4, 48, 0.4), span(44, 45.4, h - 13, h - 11.4, 46.4, 48, 0.4)); }
  const jewel = lid.child(new Part('jewel'));
  jewel.add('jewel', at(lathe([[0, 0], [jr, 0], [jr, 0.9], [jr - 0.8, 1.2], [30, 1.6], [0, 1.9]], 'y', 96), [jx, h - 0.95, jz]));
  jewel.print('ink', text('NINTENDO', 4.1, { weight: 0.13, gap: 0.62 }), [jx, h + 0.99, jz - 4.2]).print('ink', text('GAMECUBE', 5.6, { weight: 0.2, gap: 0.24 }), [jx, h + 0.99, jz + 3.2]);
  lid.print('shellInk', lines(rect(-14, 14, -3.2, 3.2, 3.1, 8).map((p, i, a) => [...p, ...a[(i + 1) % a.length], 0.5])), [40, h + 0.03, -62]).print('shellInk', text('Nintendo', 3.2, { weight: 0.17, gap: 0.2 }), [40, h + 0.03, -62]);

  // ---- buttons ----
  for (const b of D.buttons) { const k = top.child(new Part(b.id)), mat = b.id === 'button-power' ? 'button' : 'button2'; k.add(mat, at(lathe(b.id === 'button-open' ? [[0, -9], [b.r - 1, -9], [b.r - 1, -3], [b.r, -3], [b.r, 0.7], [b.r - 0.6, 1.2], [4.6, 1.2], [3, 0.5], [0, 0.3]] : [[0, -9], [b.r - 1, -9], [b.r - 1, -3], [b.r, -3], [b.r, 0.7], [b.r - 0.7, 1.3], [0, 1.7]], 'y', 48), [b.at[0], h - 0.2, b.at[1]])); k.add(mat, at(cyl(2, 8), [b.at[0], h - 13, b.at[1]])); }

  // ---- handle ----
  // two arcs around one centre, hollow underneath with five ribs, and a little lower in the middle. Solved from the same photos
  { const handle = top.child(new Part('handle')), R1 = 69.2, R0 = 59.2, zc = REAR + 32.7, y0 = 68, y1 = 92, end = REAR - 0.1, reach = zc - end, arc = (r, e = reach, n = 48) => { const a = Math.acos(e / r); return Array.from({ length: n + 1 }, (_, i) => { const t = -a + 2 * a * i / n; return [r * Math.sin(t), zc - r * Math.cos(t)]; }); }, ring = (r1, r0, e) => [...arc(r1, e), ...arc(r0, e).reverse()];
    let g = join(ext('y', ring(R1 - 0.3, R0, reach), y0, y0 + 6, { bevel: 0.5, crease: 40 }), ext('y', ring(R1, R0, reach), y0 + 3.1, y1, { bevel: 1, crease: 40 })); g = cut(g, ext('y', ring(R1 - 2.1, R0 + 1.8, reach + 1.8), y0 - 1, y1 - 2.4));
    const dip = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.max(0, (end - p.getZ(i)) / (R1 - reach)), k = (p.getY(i) - y0) / (y1 - y0); p.setY(i, p.getY(i) - t * (2.8 + 1.2 * k)); } return g; };
    handle.add('handle', dip(g), ...[-41.2, -20.6, 0, 20.6, 41.2].map(a => dip(at(box(1.1, y1 - y0 - 3.6, R1 - R0 - 3.7), [(R1 + R0 - 0.3) / 2 * Math.sin(a * DEG), (y0 + y1) / 2 - 0.6, zc - (R1 + R0 - 0.3) / 2 * Math.cos(a * DEG)], [0, -a * DEG, 0])))); }

  // ---- base ----
  const base = out['shell-base'] = new Part('shell-base'), floor = 1.6; let b = ext('y', plan(), floor, seam, { bevel: 0.7 });
  b = cut(b, ext('y', plan(2.4, 3), floor + 2.2, seam + 5));
  // the port bays: one deep bay shared by both serial ports and one for the hi-speed port, open to the right side, with finger scoops and a half-round groove out to the left
  const U = D.covers, CEIL = 20.2, bays = Object.values(U.bays).map(c => { if (!c.recess) return c.outline; const [x, z, r] = c.recess, o = c.outline, h = Math.sqrt(r * r - (o[5][0] - x) ** 2), a = Math.atan2(h, o[5][0] - x) / DEG; return [...o.slice(0, 5), o[5], ...arcPts(x, z, r, a, -a, 24), ...o.slice(6)]; });
  const windows = [rect(-30, -8, 33.6, 43.4, 0.8), rect(-52, -42, 28.6, 44.4, 0.8), rect(21, 51, -57, -46.6, 0.8)], bowl = ([x, z, r, d], g = 0) => { const s = ball(1, 52); s.rotateY(0.07 + r * 0.013); s.scale(r + g, d + g, r + g); return at(s, [x, floor, z]); }, GV = U.groove, within = plan(0.02);
  { const solid = [...bays.map(o => common(ext('y', shrink(o, -1.6), floor + 0.7, CEIL), ext('y', within, floor, CEIL + 1))), ...U.scoops.map(s => cut(bowl(s, 1.5), span(-90, 90, -20, floor + 0.7, -90, 90))), common(at(cyl(GV.r + 1.5, GV.x[1] - GV.x[0], 'x', 48), [(GV.x[0] + GV.x[1]) / 2, floor, GV.z]), ext('y', within, floor + 0.7, CEIL)), ...U.vents.map(([x, z]) => at(cyl(3.6, 9, 'y', 28), [x, floor + 5.2, z]))]; for (const s of solid) b = join(b, s); }
  // cut the bays out again: full size for the first 2.2 mm, where the covers lie, then 3 mm smaller, which leaves the ledge they rest on
  for (const o of bays) { b = cut(b, ext('y', o, floor - 3, floor + 2.2)); b = cut(b, ext('y', shrink(o, 3), floor - 3, CEIL - 1.5)); }
  for (const { recess: c } of Object.values(U.bays)) if (c) b = cut(b, common(at(cyl(c[2], CEIL, 'y', 72), [c[0], CEIL / 2 - 1.5, c[1]]), span(51, 90, -9, 40, -90, 90)));
  for (const s of U.scoops) b = cut(b, bowl(s)); b = cut(b, at(cyl(GV.r, GV.x[1] - GV.x[0] + 3, 'x', 48), [(GV.x[0] + GV.x[1]) / 2 + 1.5, floor, GV.z])); b = cut(b, merge(windows.map(w => ext('y', w, CEIL - 4, CEIL + 3)))); b = cut(b, merge(U.vents.map(([x, z]) => at(cyl(2.5, 9, 'y', 28), [x, floor + 3, z]))));
  b = cut(b, merge([[-10.5, 3], [-64.3, 3]].map(([z, w]) => span(7.6, 13.6, floor + 2.4, floor + 5.4, z - w, z + w)))); // where the hi-speed cover's hooks go in
  b = cut(b, span(-46.8, -39.2, floor + 1.6, floor + 5, 55, 60.4)); // and the hook on the serial port 2 cover
  b = cut(b, span(-66.4, 66.4, 7.4, seam + 8, -Z - 2, -Z + 7), span(-59, 59, 24.4, seam + 8, Z - 6, Z + 2)); // the back wall is a low lip, and the front panel drops into the front edge
  base.add('shell', cut(loft([[3.5, 6.6, 3.4, 1], [4.1, 4.6, 2.9, 0.3], [5.2, 2.8, 2.6], [6.6, 1.3, 2], [8.4, 0.3, 1.2], [11.2, 0, 0], [seam - 0.1, 0, 0]].map(([y, g, k, q = 0]) => rim(y, EDGE(y) - g, REAR + k + q * 0.6, SIDE + 0.6 * (k > 2) + q))), ext('z', PANEL(-0.12), REAR - 1, -Z + 1)));
  const bores = merge(P.map(([x, z]) => at(cyl(4.7, 40, 'y', 32), [x, 15.8, z])));
  let posts = merge(P.map(([x, z]) => at(lathe([[0, 0], [7.2, 0], [7.2, 3.4], [6.6, 5], [6.4, 38], [5.9, 46], [3.2, 46.4], [3.2, 54.4], [0, 54.4]], 'y', 36), [x, floor + 0.6, z])));
  posts = cut(cut(cut(posts, merge(P.map(([x, z]) => at(cyl(5.9, 9, 'y', 40), [x, floor - 1.3, z])))), bores), merge(P.map(([x, z]) => at(cyl(2.3, 80, 'y', 20), [x, 42, z]))));
  const mouths = () => merge(P.map(([x, z]) => at(cyl(5.9, 6, 'y', 40), [x, floor + 0.2, z]))); base.add('shell', cut(cut(b, bores), mouths())); base.add('shell', posts);
  const over = (x, z) => bays.some(o => inside(shrink(o, -1.4), x, z));
  // the metal springs that ground whatever is plugged in
  for (const [x, z, a] of [[23, 56, 0], [33, 56, 0], [14.4, -31, 1], [14.4, -51, 1]]) { const w = (g) => a ? at(g, [0, 0, 0], [0, 90 * DEG, 0]) : g; base.add('shell', at(w(merge([at(box(0.9, 8.4, 2.6, 0.3), [-2.4, 0, 0]), at(box(0.9, 8.4, 2.6, 0.3), [2.4, 0, 0])])), [x, CEIL - 5.4, z])); base.add('steel', at(w(box(3.4, 7.8, 1, 0.4)), [x, CEIL - 5.3, z])); }
  // slim posts under every shield screw, and the ribs between them
  const S = D.screws, F = D.levels.flange - 1.35, foot = (x, z) => over(x, z) ? CEIL - 0.1 : x < -60 && Math.abs(z - GV.z) < GV.r ? floor + Math.sqrt((GV.r + 1.4) ** 2 - (z - GV.z) ** 2) : 3.7, rc = U.bays['hi-speed'].recess, post = (x, z) => { const g = at(tube(2.9, 1.6, F - foot(x, z), 'y', 20), [x, (F + foot(x, z)) / 2, z]); base.add('shell', !over(x, z) && Math.hypot(x - rc[0], z - rc[1]) < rc[2] + 4 ? cut(g, at(cyl(rc[2] + 0.4, CEIL, 'y', 72), [rc[0], CEIL / 2 - 1.5, rc[1]])) : g); };
  for (const s of [-1, 1]) for (const z of s > 0 ? [-56, -39, -17, 0.2, 27, 47] : [-57, -28.6, 6, 30, 47]) base.add('shell', span(s > 0 ? 67 : -72.5, s > 0 ? 72.5 : -67, foot(s * 69, z), s > 0 ? F - 1 : 27, z - 0.7, z + 0.7));
  for (const z of S.right) post(S.x, z); for (const z of [...S.left, ...S.leftHidden]) post(-S.x, z); for (const x of [...S.back, S.backHidden]) post(x, S.backZ);
  // cross-shaped post the drive's front leg stands on, with the flex cable tucked behind it, and its twin that carries the lid switches
  for (const [x, z, y] of [[69.5, 49, 48], [35, -72.2, 54]]) { const y0 = foot(x, z); base.add('shell', at(box(1.3, y - y0, 5), [x, (y + y0) / 2, z])); base.add('shell', at(box(4.4, y - y0, 1.3), [x, (y + y0) / 2, z])); base.add('shell', at(cyl(1, 3), [x, y + 1, z])); }
  // clip feet and back pads
  for (const x of [-50, 50]) { base.add('rubber', span(x - 3.6, x + 3.6, 0.2, 6.5, Z - 1.5, Z + 0.7, 0.5)); base.add('rubber', span(x - 3.6, x + 3.6, 0, 1.9, Z - 11, Z + 0.4, 0.6)); } for (const x of [-42, 37.5]) base.add('shell', span(x - 10, x + 10, 0.2, 1.9, -71.4, -69.2, 0.6));
  // rating label on the underside, the way it reads with the console upside down and its front toward you
  const lx = -31.6, lz = -20.8, hex = (r, a = 90) => Array.from({ length: 6 }, (_, i) => [r * Math.cos((a + i * 60) * DEG), r * Math.sin((a + i * 60) * DEG)]), ink = (g, x, y, k = base) => k.add('ink', at(at(g, [x, y, 0.03]), [lx, floor - 0.03, lz], [90 * DEG, 0, Math.PI])), left = (s, size, x, y, o) => ink(text(s, size, { align: 'left', ...o }), x, y);
  base.print('label', fill(rect(-29.2, 29.2, -23.6, 23.6, 1.5)), [lx, floor - 0.02, lz], 'down', Math.PI);
  ink(lines([...hex(3.8).map((p, i, q) => [...p, ...q[(i + 1) % 6], 0.9]), ...[0, 2, 4].map(i => [...hex(3.8)[(i + 1) % 6], 0, 0, 0.9])]), -22.4, 18.4); left('NINTENDO', 1.6, -16.6, 20.4, { gap: 0.75 }); left('GAMECUBE', 2.5, -16.6, 16.8, { weight: 0.24, gap: 0.2 }); ink(lines([[12.6, 20.6, 23.6, 20.6, 0.35], [12.6, 16.8, 23.6, 16.8, 0.35], ...[[23.6, 1], [12.6, -1]].flatMap(([x, s]) => { const p = arcPts(x, 18.7, 1.9, s > 0 ? -90 : 90, s > 0 ? 90 : 270, 10); return p.slice(1).map((q, i) => [...p[i], ...q, 0.35]); })]), 0, 0); ink(text('Nintendo', 1.6), 18.1, 18.7);
  for (const [name, revs] of [['DOL-001(USA)', ['DOL-001', 'DOL-001-late']], ['DOL-101(USA)', ['DOL-101']], ['DOL-002(BRA)', ['DOL-002']]]) { const k = base.child(new Part('')); k.rev = revs; ink(text(`${name}    RATING : DC12V 39W`, 1.5, { align: 'left', weight: 0.16 }), -26, 12.4, k); }
  ['PATENTS ISSUED AND PENDING. SEE BOOKLET. 2001 Nintendo', 'THIS DEVICE COMPLIES WITH PART 15 OF THE FCC RULES.', 'THIS CLASS B DIGITAL APPARATUS COMPLIES WITH ICES-003.', 'CET APPAREIL NUMERIQUE EST CONFORME A LA NORME NMB-003.', 'THIS PRODUCT COMPLIES WITH 21 CFR 1040.10.', '', 'Nintendo Co.,Ltd.', '11-1 KAMITOBA HOKOTATE-CHO, MINAMI-KU, KYOTO, JAPAN'].forEach((s, i) => s && left(s, 1.05, -26, 8.6 - i * 2.9, { weight: 0.12, gap: 0.24 })); left('MADE IN JAPAN', 1.2, -26, -20.6); ink(text('L-DOL-USA', 1.2, { align: 'right' }), 26, -20.6);
  // the serial number sticker. Its bars are made up
  base.print('sticker', fill(rect(-24.4, 24.4, -7, 7, 0.8)), [-26.6, floor - 0.02, -56.6], 'down', Math.PI); { let x = -21.6, i = 0; const bars = []; while (x < 21) { const w = 0.22 + ((i * 7 + 3) % 5) * 0.13; bars.push([x + w / 2, -5.2, x + w / 2, 3, w]); x += w + 0.24 + ((i * 11 + 5) % 4) * 0.15; i++; } base.add('inkDark', at(at(lines(bars), [0, 0, 0.03]), [-26.6, floor - 0.03, -56.6], [90 * DEG, 0, Math.PI])); }
  // the graphics maker's badge at the front corner
  base.print('inkGrey', fill(rect(-5, 5, -3.6, 3.6, 0.5)), [66, 13, Z + 0.03], 'front').print('emboss', text('ATi', 3, { weight: 0.2, gap: 0.2 }), [66, 12.4, Z + 0.06], 'front').print('emboss', text('GRAPHICS BY', 0.9, { weight: 0.15 }), [66, 15.3, Z + 0.06], 'front');

  // ---- port covers: flat plates that lie flush with the underside, with walls behind them, clip tabs to squeeze in the finger scoops and a tongue that closes the side of the case ----
  const f1 = floor + 2, wall = (k, x0, x1, z0, z1, y = 17) => k.add('shell', span(x0, x1, floor + 1.4, y, z0, z1, 0.3));
  for (const [id, c] of Object.entries(U.parts)) {
    const k = out[id] = new Part(id); let o = c.outline; if (c.lobe) { const [x, z, r] = c.lobe, a = Math.acos((o[0][0] - x) / r) / DEG; o = [...o, ...arcPts(x, z, r, 360 - a, a, 32)]; } let plate = ext('y', o, floor, f1, { bevel: 0.3 });
    let clips; [plate, ...clips] = tabbed(plate, c.tabs, floor); k.add('shell', ...clips);
    k.add('shell', plate); const lab = new Part(''); if (id === 'cover-serial-2') lab.rev = ['DOL-001', 'DOL-002']; k.child(lab).print('shellInk', text(c.label, 1.9, { weight: 0.17, gap: 0.3 }), [c.at[0], floor - 0.03, c.at[1]], 'down', Math.PI);
  }
  { const k = out['cover-serial-1']; wall(k, -30.2, -28.6, 18.8, 56.8); for (const z of [18.8, 55.6]) wall(k, -28.8, -20, z, z + 1.2, 12); wall(k, 73, 74.6, 27.8, 48.7, 18.4); wall(k, 66, 73.2, 27.8, 29, 14); wall(k, 62, 73.2, 47.5, 48.7, 14); }
  { const k = out['cover-serial-2'], r = GV.r - 0.35, half = (q, y) => [...arcPts(GV.z, floor, q, 0, 180, 32), ...(y ? arcPts(GV.z, floor, y, 180, 0, 32) : [])]; k.add('shell', ext('x', half(r), -74.6, -73.2), ext('x', half(r, r - 1.3), -73.4, -61)); wall(k, -33, -31.6, 18.8, 56.8); k.add('shell', span(-46, -40, floor + 2, floor + 4, 55, 58.4, 0.3)); }
  { const k = out['cover-hi-speed'], [x, z, r] = U.parts['cover-hi-speed'].lobe; wall(k, 73, 74.6, -18.3, -6.3, 18.4); wall(k, 52.4, 53.9, -58, -22, 17); k.add('shell', cut(at(tube(r - 1.2, r - 2.4, 2.4, 'y', 72), [x, floor + 2.6, z]), span(13.4, 90, -9, 20, -90, 90))); for (const q of [-10.5, -64.3]) k.add('shell', span(9, 16, floor + 2.6, floor + 4.2, q - 2.4, q + 2.4, 0.3), span(14.4, 16, floor + 1.4, floor + 4, q - 2.4, q + 2.4, 0.3)); k.add('shell', span(53, 56.4, floor + 1.4, floor + 3.4, -45, -35, 0.4)); }

  // ---- back panel. It stands out from the body, with the sockets at the bottom of a shallow recess ----
  const rear = out['rear-panel'] = new Part('rear-panel', [0, 8, -Z]), o = -Z - D.body.rear, floorZ = -Z + 0.7, av = D.av, dc = D.dc;
  const vents = Array.from({ length: 10 }, (_, i) => rect(-42.1 + i * 6.12, -38.5 + i * 6.12, 15.3, 26.4, 0.2, 2)), recess = [-51, 51, 12.6, 50];
  const D_ = (g) => { const r = (dc.y[1] - dc.y[0]) / 2 + g, cy = (dc.y[0] + dc.y[1]) / 2, cx = dc.x[1] - r + g; return [...arcPts(cx, cy, r, -90, 90, 20), ...rounded([[dc.x[0] - g, cy + r], [dc.x[0] - g, cy - r]], 0)]; };
  const oct = (x, w, y0, y1, c, g = 0) => [[x - w / 2 - g, y0 - g], [x + w / 2 + g, y0 - g], [x + w / 2 + g, y1 - c + g * 0.4], [x + w / 2 - c + g * 0.4, y1 + g], [x - w / 2 + c - g * 0.4, y1 + g], [x - w / 2 - g, y1 - c + g * 0.4]];
  const plain = PANEL(), notch = [32.5, -32.5].flatMap(x => [[x + 5.3, 69], [x + 5.3, 65.2], [x - 5.3, 65.2], [x - 5.3, 69]]), face = [...plain.slice(0, 4), ...notch, ...plain.slice(4)], digital = oct(av.digital, 24.4, 32.6, 42.9, 2.7), analog = rect(av.analog - 12.1, av.analog + 12.1, 31.8, 44);
  rear.add('rearPlastic', ext('z', face, o, o + 1.8, { bevel: 0.6, holes: [rect(...recess, 3), D_(0.9)] }), ext('z', plain, o + 1.7, -Z + 0.3, { holes: [shrink(plain, 1.6)] }));
  rear.add('rearPlastic', ext('z', rect(recess[0] - 1.4, recess[1] + 1.4, recess[2] - 1.4, recess[3] + 1.4, 4), o + 1.2, floorZ, { holes: [rect(...recess, 3)] }), ext('z', rect(recess[0] - 1, recess[1] + 1, recess[2] - 1, recess[3] + 1, 3.6), floorZ - 1.4, floorZ, { holes: [digital, analog, ...vents] }));
  rear.add('rearPlastic', ext('z', oct(av.digital, 24.4, 32.6, 42.9, 2.7, 1.3), floorZ - 1.9, floorZ - 1.3, { bevel: 0.2, holes: [digital] }), ext('z', D_(1.7), o - 0.35, o + 0.2, { bevel: 0.15, holes: [D_(0.9)] }));
  for (const x of [-32.5, 32.5]) rear.add('rearPlastic', span(x - 6, x + 6, 64.6, 68.6, o + 2.2, o + 3.4)); // behind the two notches
  rear.print('shade', fill(rect(-18, 43, 14.6, 27)), [0, 0, floorZ + 0.1], 'back'); // it is dark behind the vents
  const digitalLabel = rear.child(new Part('')); digitalLabel.rev = ['DOL-001', 'DOL-001-late', 'DOL-002']; digitalLabel.print('shellInk', raised('DIGITAL AV OUT', 2.5, 23.6), [4.8, 54.4, o + 0.02], 'back');
  rear.print('shellInk', raised('ANALOG AV OUT', 2.5, 23.8), [-25.9, 54.4, o + 0.02], 'back').print('shellInk', raised('DC 12V IN', 2.5, 15), [-30.3, 62.2, o + 0.02], 'back');
  const plug = rear.child(new Part('')); plug.rev = ['DOL-101']; plug.add('rearPlastic', ext('z', oct(av.digital, 24.4, 32.6, 42.9, 2.7, 1.4), floorZ - 1.95, floorZ - 0.1)); // the DOL-101 has no digital opening
  const noPort = base.child(new Part('')); noPort.rev = ['DOL-101', 'DOL-001-late']; noPort.add('shell', span(-52.6, -41.4, CEIL - 1.5, CEIL - 0.1, 28, 45, 0.2)); // plastic where Serial Port 2 would be

  // ---- case screws, driven up from underneath ----
  P.forEach(([x, z], i) => { const k = out[`screw-case-${i + 1}`] = new Part(`screw-case-${i + 1}`, [x, 32, z]); k.add('screwDark', at(screwGeometry({ head: 3.6, headHeight: 2.6, thread: 1.9, length: 26, kind: 'gamebit' }), [x, 35.7, z], [Math.PI, 0, 0])); });
  return out;
}
/** Move an outline inward by g. Good enough for simple rounded shapes. */
export function shrink(pts, g) { const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), k = area > 0 ? 1 : -1; return pts.map((p, i) => { const a = pts.at(i - 1), b = pts[(i + 1) % pts.length], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t) || 1; return [p[0] - k * t[1] / l * g, p[1] + k * t[0] / l * g]; }); }
const inside = (pts, x, z) => pts.reduce((r, p, i) => { const q = pts.at(i - 1); return (p[1] > z) !== (q[1] > z) && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0] ? !r : r; }, false);
/** Sort a geometry's triangles in two by where their middles are. */
function split(g, test) { const a = g.index ? g.toNonIndexed() : g, P = a.attributes.position.array, N = a.attributes.normal.array, sets = [[[], []], [[], []]]; for (let i = 0; i < P.length; i += 9) { const m = [0, 1, 2].map(k => (P[i + k] + P[i + 3 + k] + P[i + 6 + k]) / 3), [p, n] = sets[test(m) ? 0 : 1]; for (let k = 0; k < 9; k++) { p.push(P[i + k]); n.push(N[i + k]); } } return sets.map(([p, n]) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); o.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); return o; }); }
