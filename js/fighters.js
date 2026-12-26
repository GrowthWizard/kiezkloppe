// Vier Kämpfer. Jede Figur: Steckbrief, Körpermaße, Bauanleitung, Posen, Bewegungsabläufe.
import * as THREE from 'three';
import { Kit, PartBuilder } from './geo.js';
import { layout, Fighter } from './rig.js';

const T = Math.PI * 2;

function styled(d, P) {
  return { ...d, legU: d.legU * P.leg, legL: d.legL * P.leg, torso: d.torso * P.torso, shoulder: d.shoulder * (P.girth * .5 + .5), hip: d.hip * (P.girth * .4 + .6), armU: d.armU * P.arm, armL: d.armL * P.arm,
    armR: d.armR * P.girth, legR: d.legR * P.girth, headR: d.headR * P.head, hand: d.hand * P.hand, foot: d.foot * P.foot, footW: d.footW * P.foot, girth: P.girth };
}

// ---------- gemeinsame Bauteile ----------
function limbs(b, k, D, c, o) {
  const f = k.style.flat;
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1;
    b.add('chest', k.blob(D.armR * 3, D.armR * 2.7, D.armR * 2.7), o.cap || o.sleeve, { p: [x * D.shoulder * .88, D.torso * .335, 0] });
    b.add('arm' + s, k.limb(D.armR * 1.12, D.armR * .92, D.armU), o.sleeve);
    b.add('fore' + s, k.limb(D.armR * .92, D.armR * .74, D.armL), o.fore);
    if (o.cuff) b.add('fore' + s, k.cyl(D.armR * 1.05, D.armR * 1.12, D.armL * .22), o.cuff, { p: [0, -D.armL * .16, 0] });
    // Hand: Faust mit Daumen
    const h = D.hand; b.add('hand' + s, k.blob(h * .82, h * .95, h * .95, { n: f ? 3 : 3.2 }), o.glove, { p: [0, -h * .32, 0] });
    b.add('hand' + s, k.limb(h * .17, h * .15, h * .42), o.glove, { p: [-x * h * .3, -h * .1, h * .28], r: [-50, 0, x * 10] });
    for (let i = 0; i < 3; i++) b.add('hand' + s, k.blob(h * .8, h * .23, h * .3, { n: 3, su: 8, sv: 6 }), o.glove, { p: [0, -h * (.1 + i * .22), h * .42] });
    b.add('leg' + s, k.limb(D.legR * 1.15, D.legR * .92, D.legU), o.leg);
    b.add('shin' + s, k.limb(D.legR * .95, D.legR * .72, D.legL), o.shin);
  }
}
function shoes(b, k, D, col, sole, { high = 0, plat = 0 } = {}) {
  for (const s of ['L', 'R']) {
    const F = D.foot, W = D.footW, H = D.sole;
    b.add('foot' + s, k.blob(W, H * 1.25 + .05, F, { n: 3, top: .72 }), col, { p: [0, -H * .32 + .02, F * .2] });
    b.add('foot' + s, k.box(W * 1.06, H * .34 + plat, F * 1.05), sole, { p: [0, -H + (H * .34 + plat) / 2, F * .2] });
    if (high) b.add('shin' + s, k.cyl(D.legR * 1.02, D.legR * .92, high), col, { p: [0, -D.legL + high * .45, 0] });
  }
}
function face(b, k, D, c, o = {}) {
  const R = D.headR, id = k.style.id, y = R * .92, jw = o.jaw || 1, H = 'head';
  b.add('neck', k.limb(R * .42, R * .46, D.neck + R * .3), c.skin, { p: [0, D.neck + R * .1, 0] });
  b.add(H, k.blob(R * 1.82, R * 1.95 * (o.long || 1), R * 1.86, { n: 2.7, bot: .82 * jw, top: .98 }), c.skin, { p: [0, y, 0] });
  if (o.chin) b.add(H, k.blob(R * 1.05 * jw, R * .6, R * .8, { n: 2.8 }), c.skin, { p: [0, y - R * .66, R * .42] });
  for (const x of [-1, 1]) if (!o.noEars) b.add(H, k.blob(R * .26, R * .5, R * .38), c.skin, { p: [x * R * .93, y - R * .05, 0] });
  // Nase je Stil
  const nz = o.nose || 1;
  if (id === 'knete') b.add(H, k.blob(R * .46 * nz, R * .42 * nz, R * .46 * nz), mix(c.skin, '#e0604a', .28), { p: [0, y - R * .12, R * 1.0] });
  else if (id === 'sperrstunde') b.add(H, new THREE.ConeGeometry(R * .2 * nz, R * .62, 4), c.skin, { p: [0, y - R * .02, R * .96], r: [14, 45, 0] });
  else b.add(H, k.blob(R * .34 * nz, R * .5 * nz, R * .5 * nz, { n: 2.2, top: .55 }), mix(c.skin, '#e0405a', .16), { p: [0, y - R * .1, R * .98] });
  // Augen
  if (!o.noEyes) for (const x of [-1, 1]) {
    if (id === 'knete') { b.add(H, k.blob(R * .5, R * .56, R * .4), '#fffaf0', { p: [x * R * .34, y + R * .24, R * .8] }); b.add(H, k.blob(R * .2, R * .24, R * .14), '#2a2024', { p: [x * R * .3, y + R * .22, R * 1.0] }); b.add(H, k.blob(R * .56, R * .3, R * .46), c.skin, { p: [x * R * .34, y + R * .46, R * .78], r: [12, 0, -x * (o.angry ?? 12)] }); }
    else if (id === 'sperrstunde') { b.add(H, k.hardbox(R * .5, R * .17, R * .12), '#171418', { p: [x * R * .4, y + R * .14, R * .85] }); b.add(H, k.hardbox(R * .15, R * .1, R * .06), '#f6ecd0', { p: [x * R * .36, y + R * .13, R * .92], glow: .35 }); }
    else { b.add(H, k.blob(R * .52, R * .42, R * .2, { n: 2.4 }), '#fffdf4', { p: [x * R * .38, y + R * .17, R * .83], r: [0, x * 14, 0] }); b.add(H, k.blob(R * .19, R * .26, R * .12), '#1d1433', { p: [x * R * .32, y + R * .15, R * .94] }); }
  }
  // Brauen tragen die Laune
  if (!o.noBrows) for (const x of [-1, 1]) b.add(H, k.blob(R * .62, R * (o.brow || .17), R * .24, { n: 3 }), o.browCol || c.hair, { p: [x * R * .38, y + R * .47, R * .88], r: [0, x * 14, x * (o.angry ?? 14)] });
  // Mund
  const m = o.mouth || 'flat';
  if (m === 'grin') { b.add(H, k.blob(R * .82, R * .32, R * .2, { n: 2.6, top: 1.1, bot: .7 }), '#4a1530', { p: [R * .06, y - R * .52, R * .8 + (o.chin ? R * .06 : 0)], r: [10, 0, 5] }); b.add(H, k.blob(R * .7, R * .13, R * .2, { n: 4 }), '#fff8ea', { p: [R * .06, y - R * .44, R * .84 + (o.chin ? R * .06 : 0)], r: [10, 0, 5] }); }
  else if (m === 'pout') { b.add(H, k.blob(R * .42, R * .15, R * .2), o.lip || '#b8263f', { p: [0, y - R * .47, R * .88] }); b.add(H, k.blob(R * .34, R * .15, R * .2), o.lip || '#b8263f', { p: [0, y - R * .58, R * .87] }); }
  else if (m === 'flat') b.add(H, k.blob(R * .6, R * .09, R * .16, { n: 3 }), '#4a1530', { p: [0, y - R * .52, R * .84], r: [0, 0, -7] });
  return { R, y };
}
function mix(a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }
// Dinge in der Hand zeigen entlang der lokalen z-Achse (bei 90° Ellbogen senkrecht nach oben)
const Z = [90, 0, 0];

// ---------- Hotte ----------
function hotte(b, k, D, c) {
  const G = D.girth, S = D.shoulder, t = D.torso;
  limbs(b, k, D, c, { sleeve: c.main, fore: c.main, cuff: c.second, glove: c.second, leg: c.dark, shin: c.dark });
  shoes(b, k, D, '#5b3a2a', c.dark);
  // Bauch zuerst, dann der Rest
  b.add('hips', k.blob(S * 2.02, t * .62, .62 * G, { n: 2.8 }), c.main, { p: [0, .02, .02] });
  b.add('hips', k.cyl(S * .98, S * 1.16, D.legU * .95 + .06, undefined, false), c.main, { p: [0, -D.legU * .42, .0], s: [1, 1, .74] });
  b.add('spine', k.blob(S * 2.12, t * .86, .84 * G, { n: 2.5 }), c.main, { p: [0, t * .12, .07] });
  b.add('chest', k.blob(S * 2.3, t * .74, .68 * G, { n: 2.9, top: .8 }), c.main, { p: [0, t * .16, 0] });
  // Hemd, Knöpfe, Kragen
  b.add('chest', k.blob(S * .62, t * .5, .1, { n: 3, top: 1.4, bot: .4 }), c.second, { p: [0, t * .24, .31 * G], r: [-14, 0, 0] });
  for (let i = 0; i < 3; i++) b.add('spine', k.blob(.05, .05, .04), c.dark, { p: [.02, t * (.34 - i * .2), .47 * G + .012 * i] });
  // Werkzeuggürtel, Zollstock, Taschen
  b.add('hips', k.cyl(S * 1.12, S * 1.13, .1), '#7a4a2a', { p: [0, .1, .04], s: [1, 1, .9] });
  b.add('hips', k.box(.16, .12, .06), c.metal, { p: [0, .1, .45 * G] });
  b.add('hips', k.box(.2, .22, .09), '#7a4a2a', { p: [-S * .62, -.02, .38 * G], r: [0, -28, 0] });
  b.add('hips', k.box(.05, .3, .04), c.second, { p: [-S * .62, .12, .4 * G], r: [0, -28, 8] });
  b.add('chest', k.box(.17, .16, .04), mix(c.main, '#ffffff', .22), { p: [S * .5, t * .12, .345 * G], r: [-6, 10, 0] });
  for (const [i, q] of [c.accent, c.metal, c.second].entries()) b.add('chest', k.box(.025, .14, .025), q, { p: [S * .5 - .05 + i * .05, t * .24, .345 * G], r: [-6, 0, (i - 1) * 6] });
  // Schlüsselbund, sein Markenzeichen
  const K = .23; b.add('swing', k.torus(K, .028), c.metal, { p: [.2, -K, .16], r: [0, 40, 0] });
  for (let i = 0; i < 9; i++) { const a = -2.8 + i * .31, col = [c.metal, '#ffc94a', c.accent][i % 3], px = .2 + Math.cos(a) * K * .766, pz = .16 - Math.cos(a) * K * .643, py = -K + Math.sin(a) * K; b.add('swing', k.box(.04, .24, .026), col, { p: [px, py - .13, pz], r: [0, 40, Math.cos(a) * 30] }); b.add('swing', k.torus(.05, .02), col, { p: [px, py - .02, pz], r: [0, 40, 0] }); }
  // Kopf: Schiebermütze, Schnauzer
  const { R, y } = face(b, k, D, c, { jaw: 1.18, chin: true, nose: 1.35, mouth: 'none', brow: .24, angry: 16 });
  for (const x of [-1, 1]) { b.add('head', k.blob(R * .8, R * .42, R * .4, { n: 2.3 }), c.hair, { p: [x * R * .32, y - R * .42, R * .92], r: [0, x * 16, x * -20] }); b.add('head', k.blob(R * .3, R * .62, R * .5, { n: 3 }), c.hair, { p: [x * R * .9, y + R * .05, -R * .06] }); }
  b.add('head', k.blob(R * 2.12, R * .66, R * 2.2, { n: 2.6, top: .86 }), c.dark, { p: [0, y + R * .82, R * .02], r: [6, 0, 0] });
  b.add('head', k.blob(R * 1.5, R * .15, R * .9, { n: 2.6 }), c.dark, { p: [0, y + R * .66, R * 1.08], r: [12, 0, 0] });
  b.add('head', k.blob(R * .5, R * .22, R * .1, { n: 3 }), c.second, { p: [0, y + R * .85, R * 1.08], r: [-8, 0, 0] });
  // Wischmopp
  const L = 1.7; b.add('handR', k.cyl(.026, .026, L), '#d79a55', { p: [0, -D.hand * .34, .16], r: Z });
  b.add('handR', k.cyl(.07, .1, .16), c.accent, { p: [0, -D.hand * .34, .16 + L / 2], r: Z });
  for (let i = 0; i < 11; i++) { const a = i / 11 * T, rr = i % 2 ? .13 : .09; b.add('handR', k.limb(.05, .062, .34), i % 2 ? '#f3ead8' : '#ddd0bd', { p: [Math.cos(a) * .06, -D.hand * .34 + Math.sin(a) * .06, .2 + L / 2], r: [-90 + 0, 0, 0] }); b.add('handR', k.limb(.05, .055, .3), '#f3ead8', { p: [Math.cos(a) * rr, -D.hand * .34 + Math.sin(a) * rr, .28 + L / 2], r: [Math.sin(a) * -26, 0, Math.cos(a) * 26] }); }
}

// ---------- Raya ----------
function raya(b, k, D, c) {
  const S = D.shoulder, t = D.torso, G = D.girth;
  limbs(b, k, D, c, { sleeve: c.skin, cap: c.dark, fore: c.main, glove: c.skin, leg: c.main, shin: c.main });
  for (const s of ['L', 'R']) { // Plateaustiefel
    const F = D.foot, W = D.footW, H = D.sole; b.add('foot' + s, k.box(W * 1.12, H * .82, F * 1.12), c.dark, { p: [0, -H * .59, F * .16] });
    b.add('foot' + s, k.box(W * 1.16, H * .16, F * 1.16), c.accent, { p: [0, -H * .62, F * .16], glow: .6 }); b.add('foot' + s, k.blob(W, .15, F, { n: 3, top: .7 }), c.main, { p: [0, -H * .08, F * .16] });
    b.add('shin' + s, k.cyl(D.legR * 1.36, D.legR * 1.1, D.legL * .7), c.dark, { p: [0, -D.legL * .62, 0] }); for (let i = 0; i < 4; i++) b.add('shin' + s, k.box(D.legR * 1.9, .028, .03), c.metal, { p: [0, -D.legL * (.36 + i * .17), D.legR * 1.16] });
  }
  b.add('hips', k.blob(S * 1.62, t * .42, .25 * G, { n: 2.6 }), c.main); b.add('spine', k.blob(S * 1.22, t * .62, .2 * G, { n: 2.6 }), c.skin, { p: [0, t * .16, 0] });
  b.add('chest', k.blob(S * 1.9, t * .6, .26 * G, { n: 2.7, bot: .74 }), c.main, { p: [0, t * .14, 0] });
  // Gurte und Ring
  for (const x of [-1, 1]) { b.add('chest', k.box(.035, t * .62, .02), c.second, { p: [x * S * .4, t * .16, .135 * G], r: [-4, 0, x * 16], glow: .35 }); b.add('hips', k.box(.03, D.legU * .62, .02), c.second, { p: [x * S * .55, -D.legU * .26, .125 * G], glow: .3 }); }
  b.add('chest', k.torus(.06, .014), c.metal, { p: [0, t * .06, .15 * G] }); b.add('hips', k.cyl(S * .84, S * .86, .05), c.second, { p: [0, .06, 0], s: [1, 1, .66], glow: .35 });
  // Bauchtasche quer
  b.add('chest', k.box(.24, .14, .1), c.accent, { p: [S * .1, -t * .1, .16 * G], r: [0, 0, 24] }); b.add('chest', k.box(.2, .018, .012), c.dark, { p: [S * .1, -t * .09, .16 * G + .058], r: [0, 0, 24] });
  // offene lange Weste, macht die Silhouette zum Ausrufezeichen
  for (const x of [-1, 1]) { b.add('chest', k.blob(S * .62, t * .72, .3 * G, { n: 3.4 }), c.dark, { p: [x * S * .78, t * .1, -.03] }); b.add('hips', k.box(S * .74, D.legU * 1.35, .035), c.dark, { p: [x * S * .62, -D.legU * .5, -.12 * G], r: [7, 0, x * 7] }); }
  const { R, y } = face(b, k, D, c, { long: 1.12, jaw: .86, noEyes: true, noBrows: true, mouth: 'pout', lip: c.second, nose: .85 });
  // Runde Sonnenbrille, montags wie sonntags
  for (const x of [-1, 1]) { b.add('head', k.cyl(R * .46, R * .46, R * .14, k.style.flat ? 8 : 24), '#120d1e', { p: [x * R * .46, y + R * .14, R * .93], r: [90, 0, 0] }); b.add('head', k.torus(R * .47, R * .07), c.accent, { p: [x * R * .46, y + R * .14, R * .98], glow: .7 }); b.add('head', k.blob(R * .12, R * .2, R * .12), c.accent, { p: [x * R * 1.02, y - R * .05, R * .02], glow: .8 }); }
  b.add('head', k.box(R * .3, R * .07, R * .07), c.accent, { p: [0, y + R * .2, R * 1.0], glow: .6 });
  // Kurz geschorene Seiten, zwei Haartürme
  b.add('head', k.blob(R * 1.9, R * 1.2, R * 1.95, { n: 2.6, bot: .98 }), mix(c.hair, c.dark, .62), { p: [0, y + R * .48, -R * .14] });
  for (const x of [-1, 1]) { const n = 5; for (let i = 0; i < n; i++) b.add('head', k.blob(R * (.74 - i * .1), R * .52, R * (.74 - i * .1), { n: 2.3 }), i % 2 ? mix(c.hair, '#ffffff', .22) : c.hair, { p: [x * R * (.5 + i * .13), y + R * (1.02 + i * .38), -R * .1] }); b.add('head', k.torus(R * .36, R * .09), c.accent, { p: [x * R * .52, y + R * .98, -R * .1], r: [90, x * 12, 0], glow: .6 }); }
  // Riesenfächer
  const N = 11, a0 = .06, a1 = Math.PI - .06, r = .62; for (let i = 0; i < N; i++) { const p0 = a0 + (a1 - a0) * i / N, p1 = a0 + (a1 - a0) * (i + 1) / N; b.add('handR', k.fan(.07, r, p0, p1 - .012), i % 2 ? c.second : c.accent, { p: [0, -D.hand * .34, .06], r: [90, 0, 90], glow: .18 }); b.add('handR', k.fan(.05, r * 1.03, p0 - .014, p0 + .014, .03), c.dark, { p: [.009, -D.hand * .34, .06], r: [90, 0, 90] }); }
}

// ---------- Kalle ----------
function wheel(b, k, bone, r, c, o) {
  const f = (p) => p.map((v, i) => v + o[i]); b.add(bone, k.torus(r, .036), '#241f2b', { p: o, r: [0, 90, 0] }); b.add(bone, k.torus(r * .9, .016), c.accent, { p: o, r: [0, 90, 0] });
  b.add(bone, k.cyl(.05, .05, .13), c.metal, { p: o, r: [0, 0, 90] }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; b.add(bone, k.hardbox(.011, r * 1.78, .011), c.metal, { p: o, r: [a * 180 / Math.PI, 0, 0] }); }
  b.add(bone, k.box(.02, .12, .07), c.second, { p: f([.02, r * .55, 0]), glow: .4 });
}
function kalle(b, k, D, c) {
  const S = D.shoulder, t = D.torso, G = D.girth;
  limbs(b, k, D, c, { sleeve: c.main, fore: c.skin, glove: c.dark, leg: c.dark, shin: c.skin });
  shoes(b, k, D, c.accent, '#fffaf0');
  for (const s of ['L', 'R']) { b.add('shin' + s, k.cyl(D.legR * .92, D.legR * .84, D.legL * .3), '#fffaf0', { p: [0, -D.legL * .84, 0] }); b.add('shin' + s, k.cyl(D.legR * .95, D.legR * .92, .03), c.second, { p: [0, -D.legL * .74, 0] }); }
  // das eine hochgekrempelte Hosenbein
  b.add('shinR', k.limb(D.legR * 1.1, D.legR * .95, D.legL * .55), c.dark); b.add('legL', k.cyl(D.legR * 1.16, D.legR * 1.2, .09), mix(c.dark, '#ffffff', .25), { p: [0, -D.legU * .9, 0] });
  b.add('hips', k.blob(S * 1.5, t * .46, .28 * G, { n: 2.7 }), c.dark); b.add('spine', k.blob(S * 1.5, t * .66, .27 * G, { n: 2.6 }), c.main, { p: [0, t * .16, 0] }); b.add('chest', k.blob(S * 2.02, t * .66, .33 * G, { n: 2.7, bot: .8 }), c.main, { p: [0, t * .14, 0] });
  b.add('chest', k.box(S * 1.7, .06, .345 * G), c.accent, { p: [0, t * .06, 0] });
  for (const x of [-1, 1]) b.add('chest', k.box(.055, t * .62, .03), c.dark, { p: [x * S * .56, t * .16, .165 * G], r: [-6, 0, x * -4] });
  b.add('chest', k.box(S * 1.1, .035, .03), c.dark, { p: [0, t * .16, .178 * G] });
  // Würfelrucksack
  const Q = .66, bz = -.17 * G - Q / 2 - Math.max(0, D.headR - .2) * .9; b.add('chest', k.box(Q, Q, Q), c.second, { p: [0, t * .3, bz] }); b.add('chest', k.box(Q * 1.03, .07, Q * 1.03), mix(c.second, c.dark, .35), { p: [0, t * .3 + Q * .4, bz] });
  b.add('chest', k.box(Q * 1.02, .06, Q * 1.02), '#fff6d8', { p: [0, t * .3 - Q * .22, bz], glow: .35 }); b.add('chest', k.box(Q * .5, Q * .34, .02), '#fff6d8', { p: [0, t * .3 + .04, bz - Q / 2 - .008] });
  for (const x of [-1, 1]) b.add('chest', k.blob(.14, .14, .03), '#fff6d8', { p: [x * (Q / 2 + .008), t * .3 + .06, bz], r: [0, 90, 0] });
  const { R, y } = face(b, k, D, c, { jaw: .92, mouth: 'grin', noEyes: true, noBrows: true, nose: 1.05 });
  // Kurierbart
  b.add('head', k.blob(R * 1.6, R * .8, R * 1.3, { n: 2.6, bot: .5 }), c.hair, { p: [0, y - R * .84, R * .26] });
  // Sportbrille quer übers Gesicht
  b.add('head', k.blob(R * 1.75, R * .5, R * .7, { n: 3.2 }), c.dark, { p: [0, y + R * .18, R * .62] }); b.add('head', k.blob(R * 1.5, R * .32, R * .6, { n: 3.2 }), c.accent, { p: [0, y + R * .18, R * .72], glow: .45 });
  // Tropfenhelm mit Rippen
  b.add('head', k.blob(R * 2.06, R * 1.2, R * 2.3, { n: 2.4, bot: 1 }), c.second, { p: [0, y + R * .74, -R * .1] }); b.add('head', new THREE.ConeGeometry(R * .84, R * 1.7, k.style.flat ? 6 : 18), c.second, { p: [0, y + R * .72, -R * 1.62], r: [-96, 0, 0], s: [1, 1, .62] });
  for (const x of [-1, 0, 1]) b.add('head', k.blob(R * .16, R * .3, R * 2.1, { n: 2.8 }), c.dark, { p: [x * R * .5, y + R * (1.24 - Math.abs(x) * .12), -R * .14] });
  b.add('head', k.box(R * .1, R * .9, R * .1), c.dark, { p: [R * .88, y - R * .3, R * .1] });
  wheel(b, k, 'handL', .46, c, [.1, -D.hand * .34, 0]);
  // Bügelschloss
  const o = -D.hand * .34; for (const x of [-1, 1]) b.add('handR', k.cyl(.024, .024, .34), c.metal, { p: [x * .08, o, .25], r: Z }); b.add('handR', k.torus(.08, .024, Math.PI), c.metal, { p: [0, o, .42], r: [90, 0, 0] }); b.add('handR', k.cyl(.04, .04, .26), c.dark, { p: [0, o, .08], r: [0, 0, 90] });
}

// ---------- Moni ----------
function bottle(b, k, bone, p, r, glass, label, s = 1) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180); g.updateMatrix();
  const put = (geo, y, col, o = {}) => { geo.translate(0, y * s, 0); geo.applyMatrix4(g.matrix); b.add(bone, geo, col, o); };
  put(k.cyl(.052 * s, .052 * s, .2 * s, 10), .1, glass); put(k.cyl(.02 * s, .05 * s, .08 * s, 10), .24, glass); put(k.cyl(.02 * s, .02 * s, .07 * s, 8), .31, glass); put(k.cyl(.025 * s, .025 * s, .022 * s, 8), .355, '#ffd84a'); put(k.cyl(.054 * s, .054 * s, .09 * s, 10), .1, label);
}
function moni(b, k, D, c) {
  const S = D.shoulder, t = D.torso, G = D.girth;
  limbs(b, k, D, c, { sleeve: c.main, fore: c.skin, cuff: c.second, glove: c.skin, leg: c.main, shin: c.skin });
  // Badelatschen mit Socken
  for (const s of ['L', 'R']) { const F = D.foot, W = D.footW, H = D.sole; b.add('shin' + s, k.cyl(D.legR * .86, D.legR * .84, D.legL * .5), '#fffaf0', { p: [0, -D.legL * .74, 0] }); b.add('foot' + s, k.blob(W * .9, H + .06, F * .92, { n: 2.8, top: .8 }), '#fffaf0', { p: [0, -H * .3, F * .18] }); b.add('foot' + s, k.box(W * 1.1, H * .42, F * 1.08), c.accent, { p: [0, -H * .8, F * .2] }); b.add('foot' + s, k.blob(W * 1.14, H * 1.1, F * .4, { n: 3 }), c.accent, { p: [0, -H * .12, F * .32] }); }
  // Kittelkleid als Glocke
  const sk = D.legU * 1.12; b.add('hips', k.cyl(S * .86, S * 1.72, sk + .1, k.style.flat ? 9 : 26), c.main, { p: [0, -sk * .42, 0], s: [1, 1, .84] }); b.add('hips', k.torus(S * 1.66, .035), c.second, { p: [0, -sk * .92 - .03, 0], r: [90, 0, 0], s: [1, .84, 1] });
  for (let i = 0; i < 15; i++) { const a = i / 15 * T + (i % 2) * .1, q = .28 + (i % 3) * .24, rr = S * (.9 + q * .78); b.add('hips', k.blob(.1, .1, .03), i % 2 ? c.second : c.accent, { p: [Math.sin(a) * rr, -sk * q, Math.cos(a) * rr * .84], r: [-24, a * 57.3, 0] }); }
  b.add('spine', k.blob(S * 1.72, t * .72, .4 * G, { n: 2.5 }), c.main, { p: [0, t * .14, .01] }); b.add('chest', k.blob(S * 2.05, t * .72, .46 * G, { n: 2.5 }), c.main, { p: [0, t * .12, .03] });
  // Schürze mit Kassentasche
  b.add('hips', k.box(S * 1.36, sk * .72, .035), c.second, { p: [0, -sk * .36, S * 1.12], r: [-24, 0, 0] }); b.add('hips', k.box(S * .74, sk * .28, .05), c.accent, { p: [0, -sk * .36, S * 1.18], r: [-24, 0, 0] }); b.add('chest', k.blob(S * 1.1, t * .56, .06, { n: 4 }), c.second, { p: [0, t * .04, .245 * G], r: [-3, 0, 0] });
  b.add('hips', k.cyl(S * .9, S * .92, .06), c.second, { p: [0, .05, 0], s: [1, 1, .86] });
  const { R, y } = face(b, k, D, c, { jaw: 1.06, mouth: 'pout', lip: c.accent, nose: .95, brow: .12, angry: -14, browCol: mix(c.hair, c.dark, .5) });
  for (const x of [-1, 1]) { b.add('head', k.torus(R * .3, R * .055), c.metal, { p: [x * R * 1.04, y - R * .52, R * .05], r: [0, 25, 0] }); // Kreolen und Schmetterlingsbrille
    b.add('head', k.torus(R * .32, R * .06), c.accent, { p: [x * R * .42, y + R * .16, R * 1.05], s: [1.12, .86, 1], r: [0, x * 8, x * 12] }); b.add('head', new THREE.ConeGeometry(R * .11, R * .4, 6), c.accent, { p: [x * R * .84, y + R * .4, R * .96], r: [0, 0, x * -58] }); }
  // Hochfrisur, schichtweise
  const tiers = [[1.16, .3], [1.14, .78], [1.02, 1.24], [.86, 1.68], [.62, 2.06], [.34, 2.34]]; b.add('head', k.blob(R * 2.06, R * 1.3, R * 1.8, { n: 2.5 }), c.hair, { p: [0, y + R * .5, -R * .3] });
  tiers.forEach(([w, h], i) => b.add('head', k.blob(R * 2 * w, R * .72, R * 1.9 * w, { n: 2.3 }), i % 2 ? mix(c.hair, '#ffffff', .16) : c.hair, { p: [Math.sin(i * 1.4) * R * .06, y + R * (.55 + h * .92), -R * .2], r: [0, 0, i % 2 ? 5 : -5] }));
  b.add('head', k.torus(R * 1.02, R * .13), c.accent, { p: [0, y + R * .9, -R * .16], r: [82, 0, 0] }); b.add('head', k.box(R * .1, R * 1.1, R * .1), '#2f63f0', { p: [R * .7, y + R * 1.75, R * .3], r: [20, 0, -48] });
  // Getränkekasten auf der Schulter
  const kx = Math.max(S + .06, D.headR + .27), ky = t * .34 + D.armR + .16; b.add('chest', k.box(.5, .24, .36), c.accent, { p: [kx, ky, 0], r: [0, 0, -5] }); b.add('chest', k.box(.4, .1, .375), c.second, { p: [kx, ky, 0], r: [0, 0, -5] });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) bottle(b, k, 'chest', [kx - .17 + i * .115, ky - .04 - (i - 1.5) * .01, -.11 + j * .11], [0, 0, -5], '#8a5a2c', '#ffd84a', .92);
  bottle(b, k, 'handR', [0, -D.hand * .34, -.08], [90, 0, 0], '#8a5a2c', '#ffd84a', 1.25);
}

// ---------- Daten ----------
export const FIGHTERS = {
  hotte: {
    id: 'hotte', name: 'Hausmeister Hotte', role: 'Hausmeister', short: 'Hotte', kiez: 'Vorderhaus, Hinterhaus, Seitenflügel',
    bio: 'Hat 214 Schlüssel und weiß von keinem mehr, wozu er gehört. Wer im Treppenhaus rennt, lernt ihn kennen.', quote: '„Hier wird nich jekloppt! Außer von mir.“',
    stats: { Wumms: 9, Tempo: 3, Nehmerqualität: 9, Schnauze: 7 },
    skill: ['Nass gewischt', 'Fegt mit dem Mopp im Halbkreis. Wer getroffen wird, rutscht zwei Meter weit und kann nicht bremsen.'],
    special: ['Hausordnung, Paragraf 1', 'Eine Hausordnung im Format eines Garagentors fällt vom Himmel. Darunter ist Ruhezeit.'],
    silhouette: 'Breiter Block mit Mütze und Mopp',
    dims: { legU: .36, legL: .33, sole: .1, torso: .78, shoulder: .41, hip: .2, armU: .36, armL: .32, armR: .125, legR: .145, headR: .215, neck: .03, hand: .2, foot: .34, footW: .19, neckZ: .05 }, build: hotte, tempo: .8, groove: 1,
    poses: {
      idle: { hips: [0, 14, 0], legL: [-8, 14, 10], shinL: [10, 0, 0], legR: [4, -14, -10], shinR: [8, 0, 0], armR: [-28, 0, -26], foreR: [-66, 0, 0], armL: [16, 0, 46], foreL: [-60, 0, -66], chest: [-3, 0, 0], head: [4, -12, 0], footL: [-2, 0, -8], footR: [-10, 0, 8] },
      wind: { hips: [6, -46, 0], chest: [4, -34, 0], armR: [-60, -30, -60], foreR: [-40, 0, 0], armL: [-70, 0, -8], foreL: [-60, 0, 0], legL: [-24, 10, 8], shinL: [26, 0, 0], legR: [16, -14, -10], shinR: [20, 0, 0], head: [0, 50, 0], _z: -.1 },
      strike: { hips: [10, 44, 0], chest: [10, 42, 0], armR: [-78, 10, -10], foreR: [-8, 0, 0], handR: [62, 0, 0], armL: [20, 0, 40], foreL: [-60, 0, 0], legL: [-42, 8, 8], shinL: [38, 0, 0], legR: [30, -10, -8], shinR: [12, 0, 0], head: [-8, -50, 0], _z: .35 },
      raise: { hips: [-8, 0, 0], chest: [-14, 0, 0], armR: [-168, 0, -14], foreR: [-12, 0, 0], armL: [-165, 0, 16], foreL: [-14, 0, 0], legL: [-4, 14, 12], legR: [-4, -14, -12], head: [-22, 0, 0], _y: .06 },
      slam: { hips: [26, 0, 0], chest: [22, 0, 0], armR: [-52, 0, -12], foreR: [-10, 0, 0], handR: [20, 0, 0], armL: [-60, 0, 14], foreL: [-10, 0, 0], legL: [-58, 14, 14], shinL: [66, 0, 0], legR: [-40, -14, -14], shinR: [64, 0, 0], head: [-26, 0, 0], _z: .15 },
    },
  },
  raya: {
    id: 'raya', name: 'Raya Nachspiel', role: 'Technogängerin', short: 'Raya', kiez: 'Garderobe, Marke 0815',
    bio: 'Ist Freitag kurz tanzen gegangen. Heute ist Donnerstag. Der Fächer ist eigentlich gegen die Hitze.', quote: '„Ick geh gleich. Nur noch der eine Track.“',
    stats: { Wumms: 5, Tempo: 9, Nehmerqualität: 5, Schnauze: 8 },
    skill: ['Fächerschelle', 'Drei schnelle Schellen im Takt. Triffst du genau auf die Kick, zählt die dritte doppelt.'],
    special: ['130 BPM', 'Stampft auf. Ringe aus Bass laufen über den Platz, und alle Gegner müssen kurz mittanzen.'],
    silhouette: 'Langer Strich mit zwei Haartürmen und Fächer',
    dims: { legU: .54, legL: .55, sole: .2, torso: .56, shoulder: .21, hip: .1, armU: .36, armL: .34, armR: .055, legR: .08, headR: .165, neck: .09, hand: .125, foot: .27, footW: .13 }, build: raya, tempo: 1.7, groove: 2.4,
    poses: {
      idle: { hips: [0, -16, 5], spine: [0, 0, -5], chest: [-4, 8, -5], legL: [-10, 14, 10], shinL: [16, 0, 0], legR: [6, -10, -8], shinR: [6, 0, 0], armR: [-58, 0, -34], foreR: [-78, 0, 0], armL: [14, 0, 40], foreL: [-52, 0, -70], head: [-6, 14, 5], footL: [-6, 0, -8], footR: [-10, 0, 8] },
      wind: { hips: [0, 40, 0], chest: [-6, 40, 0], armR: [-86, 56, 0], foreR: [-96, 0, 0], armL: [10, 0, 60], foreL: [-40, 0, 0], legL: [16, 0, 8], shinL: [24, 0, 0], legR: [-22, 0, -8], shinR: [30, 0, 0], head: [0, -60, 0], _z: -.12 },
      strike: { hips: [4, -52, 0], chest: [4, -40, 0], armR: [-88, -26, -20], foreR: [-6, 0, 0], armL: [50, 0, 30], foreL: [-40, 0, 0], legL: [34, 0, 8], shinL: [16, 0, 0], legR: [-50, 0, -6], shinR: [36, 0, 0], head: [0, 70, 0], _z: .5 },
      raise: { hips: [0, 0, 0], chest: [-14, 0, 0], armR: [-150, 0, -36], foreR: [-20, 0, 0], armL: [-150, 0, 36], foreL: [-20, 0, 0], legR: [-96, 0, -4], shinR: [84, 0, 0], legL: [0, 0, 4], head: [-18, 0, 0], _y: .02 },
      slam: { hips: [10, 0, 0], chest: [14, 0, 0], armR: [20, 0, -76], foreR: [-20, 0, 0], armL: [20, 0, 76], foreL: [-20, 0, 0], legR: [-52, -10, -14], shinR: [50, 0, 0], legL: [10, 10, 14], shinL: [40, 0, 0], head: [-10, 0, 0] },
    },
  },
  kalle: {
    id: 'kalle', name: 'Kalle Kettenblatt', role: 'Fahrradkurier', short: 'Kalle', kiez: 'Radweg, Gehweg, Gegenfahrbahn',
    bio: 'Hat noch nie eine rote Ampel gesehen, nur rote Vorschläge. Die Suppe im Rucksack ist seit Steglitz ausgelaufen.', quote: '„Radweg! RAAADWEG!“',
    stats: { Wumms: 6, Tempo: 8, Nehmerqualität: 6, Schnauze: 6 },
    skill: ['Vorfahrt', 'Rammt mit dem Vorderrad voran nach vorn. Blockt dabei alles, was von vorne kommt.'],
    special: ['Lieferung in drei Minuten', 'Der Rucksack platzt auf und feuert zwölf Bestellungen in alle Richtungen. Trinkgeld heilt.'],
    silhouette: 'Geduckt, Würfel auf dem Rücken, Rad als Schild',
    dims: { legU: .45, legL: .45, sole: .08, torso: .6, shoulder: .25, hip: .12, armU: .33, armL: .31, armR: .072, legR: .1, headR: .18, neck: .07, hand: .155, foot: .3, footW: .14 }, build: kalle, tempo: 1.3, groove: 1.3,
    poses: {
      idle: { hips: [22, -24, 0], spine: [6, 0, 0], chest: [8, 0, 0], legL: [-58, 6, 8], shinL: [54, 0, 0], legR: [-14, -10, -10], shinR: [44, 0, 0], armL: [-62, 0, 14], foreL: [-46, 0, 0], armR: [10, 0, -26], foreR: [-86, 0, 0], head: [-32, 22, 0], footL: [-16, 0, 0], footR: [-28, 0, 0] },
      wind: { hips: [30, -40, 0], spine: [10, 0, 0], legL: [-84, 0, 8], shinL: [84, 0, 0], legR: [-10, 0, -8], shinR: [70, 0, 0], armL: [-30, 0, 20], foreL: [-100, 0, 0], armR: [40, 0, -30], foreR: [-70, 0, 0], head: [-36, 36, 0], _z: -.25 },
      strike: { hips: [40, 16, 0], spine: [6, 0, 0], legL: [-84, 0, 6], shinL: [44, 0, 0], legR: [28, 0, -6], shinR: [8, 0, 0], armL: [-124, 0, 4], foreL: [-6, 0, 0], armR: [60, 0, -20], foreR: [-40, 0, 0], head: [-46, -14, 0], footR: [30, 0, 0], _z: .75 },
      raise: { hips: [44, 180, 0], spine: [14, 0, 0], legL: [-70, 8, 12], shinL: [64, 0, 0], legR: [-70, -8, -12], shinR: [64, 0, 0], armL: [-20, 0, 50], foreL: [-60, 0, 0], armR: [-20, 0, -50], foreR: [-60, 0, 0], head: [-10, 0, 0] },
      slam: { hips: [64, 180, 0], spine: [16, 0, 0], legL: [-88, 8, 16], shinL: [70, 0, 0], legR: [-88, -8, -16], shinR: [70, 0, 0], armL: [20, 0, 70], foreL: [-20, 0, 0], armR: [20, 0, -70], foreR: [-20, 0, 0], head: [-20, 0, 0], _y: .1 },
    },
  },
  moni: {
    id: 'moni', name: 'Späti-Moni', role: 'Späti-Betreiberin', short: 'Moni', kiez: 'Tresen, 24 Stunden, sieben Tage',
    bio: 'Verkauft alles außer Ruhe. Kennt jeden Ausweis im Kiez und lässt trotzdem anschreiben, einmal.', quote: '„Kartenzahlung ab zehn Schellen, Schätzchen.“',
    stats: { Wumms: 7, Tempo: 5, Nehmerqualität: 7, Schnauze: 10 },
    skill: ['Kronkorken', 'Schnippt aus der Hüfte. Auf Abstand die Beste, solange der Kasten voll ist.'],
    special: ['Kasten Brause', 'Schüttelt den ganzen Kasten und stellt ihn ab. Drei, zwei, eins, Fontäne.'],
    silhouette: 'Glocke mit Turmfrisur und Kasten auf der Schulter',
    dims: { legU: .33, legL: .32, sole: .07, torso: .56, shoulder: .25, hip: .13, armU: .29, armL: .27, armR: .085, legR: .1, headR: .195, neck: .03, hand: .15, foot: .27, footW: .14 }, build: moni, tempo: 1, groove: 1.2,
    poses: {
      idle: { hips: [0, 10, -4], spine: [0, 0, 3], chest: [-3, 0, 3], legL: [-4, 12, 8], shinL: [6, 0, 0], legR: [-4, -12, -6], shinR: [8, 0, 0], armL: [-24, 0, 152], foreL: [0, 0, 56], armR: [-34, 0, -24], foreR: [-84, 0, 0], head: [2, -8, -4] },
      wind: { hips: [0, -40, 0], chest: [-6, -30, 0], legL: [-20, 0, 8], shinL: [20, 0, 0], legR: [16, 0, -8], shinR: [16, 0, 0], armR: [-140, 0, -50], foreR: [-96, 0, 0], head: [0, 40, 0], _z: -.08 },
      strike: { hips: [12, 34, 0], chest: [12, 30, 0], legL: [-36, 0, 8], shinL: [30, 0, 0], legR: [28, 0, -8], shinR: [10, 0, 0], armR: [-72, 0, 0], foreR: [-4, 0, 0], handR: [40, 0, 0], head: [-6, -40, 0], _z: .3 },
      raise: { hips: [0, 0, 8], chest: [-8, 0, 10], legL: [-6, 0, 10], legR: [-6, 0, -10], armL: [-24, 0, 170], foreL: [0, 0, 20], armR: [-24, 0, -160], foreR: [0, 0, -20], head: [-10, 0, -10], _y: .08 },
      slam: { hips: [20, 0, -6], chest: [20, 0, -8], legL: [-54, 10, 14], shinL: [60, 0, 0], legR: [-54, -10, -14], shinR: [60, 0, 0], armR: [-90, 0, -40], foreR: [-20, 0, 0], head: [-22, 0, 0] },
    },
  },
};
const HURT = { hips: [-14, 20, 0], spine: [-12, 0, 0], chest: [-16, 0, 6], armL: [-50, 0, 60], foreL: [-30, 0, 0], armR: [-50, 0, -60], foreR: [-30, 0, 0], legL: [-20, 0, 10], shinL: [30, 0, 0], legR: [14, 0, -10], shinR: [20, 0, 0], head: [-24, 0, 14], _z: -.35 };
for (const f of Object.values(FIGHTERS)) {
  f.poses.hurt = HURT;
  f.clips = {
    attack: [{ t: 0, pose: 'idle' }, { t: .28, pose: 'wind' }, { t: .4, pose: 'wind' }, { t: .52, pose: 'strike' }, { t: .85, pose: 'strike' }, { t: 1.2, pose: 'idle' }],
    special: [{ t: 0, pose: 'idle' }, { t: .4, pose: 'raise' }, { t: .85, pose: 'raise' }, { t: 1.0, pose: 'slam' }, { t: 1.9, pose: 'slam' }, { t: 2.4, pose: 'idle' }],
    hurt: [{ t: 0, pose: 'idle' }, { t: .1, pose: 'hurt' }, { t: .3, pose: 'hurt' }, { t: .7, pose: 'idle' }],
  };
  f.hit = { attack: .5, special: 1.0 };
}
export const FIGHTER_IDS = Object.keys(FIGHTERS);

// Nur als Text, noch ohne Modell
export const IDEAS = [
  ['Herr Zivil', 'Kontrolleur in Räuberzivil', 'Sieht aus wie jeder andere, bis er den Ausweis zieht. Special: „Die Fahrscheine, bitte“, alle ohne Combo-Punkte zahlen 60 Lebenspunkte.'],
  ['Founder Finn', 'Start-up-Mensch auf dem E-Roller', 'Verliert ständig Geld, nennt es Wachstum. Special: „Pivot“, tauscht mitten im Kampf die Seite oder das Moveset.'],
  ['Umzugs-Uli', 'Umzugshilfe im Altbau', 'Trägt alles, aber nur einmal. Special: „Fünfter Stock ohne Aufzug“, eine Waschmaschine kommt schneller runter als geplant.'],
  ['Heute-nicht-Heike', 'Türsteherin', 'Verzieht keine Miene, auch nicht im Schlaf. Special: „Heute nicht“, eine unsichtbare Tür, an der jeder Angriff abprallt.'],
  ['Lauben-Lutz', 'Kleingärtner mit Vereinsvorsitz', 'Misst Hecken und Gegner auf den Zentimeter. Special: „Heckenhöhe“, kürzt alles, was über 1,25 Meter ragt.'],
  ['Baustellen-Bernd', 'Bauleiter, seit 2006', 'Wird fertig. Nur eben nicht heute. Special: „Vollsperrung“, Absperrbaken teilen die Arena, Dauer unbekannt.'],
];

const geoCache = new Map();
export function createFighter(style, id, opts) {
  const def = FIGHTERS[id], key = style.id + id;
  if (!geoCache.has(key)) {
    const D = styled(def.dims, style.prop), bones = layout(D), b = new PartBuilder(style, bones);
    def.build(b, new Kit(style), D, style.fighters[id]); geoCache.set(key, { geo: b.build(), bones, D });
  }
  const { geo, bones, D } = geoCache.get(key);
  return new Fighter(style, def, geo, bones, D, opts);
}
