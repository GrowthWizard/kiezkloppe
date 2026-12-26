// Zwei Arenen als Miniaturszenen. Kampffläche: x -5..5, z -2..2, Blick von +z.
import * as THREE from 'three';
import { Kit, PartBuilder } from './geo.js';
import { bodyMaterial, outlineMaterial } from './shading.js';
import { addLights } from './stage.js';

export const ARENAS = {
  leo: { id: 'leo', name: 'Leopoldplatz', mood: 'Markttag im Wedding. Backsteinkirche, Obststand, Litfaßsäule und Leute, die nur mal kurz gucken wollten.',
    gimmick: 'Schrippenregen', gimmickText: 'Irgendwer wirft eine Schrippe. Zwei Sekunden später pflügt ein Taubenschwarm quer über den Platz und nimmt jeden mit, der nicht springt.', trigger: 'Tauben loslassen', warn: 'Wer hat hier jefüttert?', cam: [0, 2.9, 12.6], look: [0, 1.75, 0] },
  bruecke: { id: 'bruecke', name: 'Unter der Warschauer Brücke', mood: 'Genietete Träger, Schotter, Sprühfarbe. Oben laufen alle zum nächsten Club, unten wird geklärt, wer zuerst da war.',
    gimmick: 'Zug fährt durch', gimmickText: 'Die Ansage knarzt, die Lampe springt um, dann rauscht ein Zug über das hintere Gleis. Wer drauf steht, steigt ein.', trigger: 'Zug durchlassen', warn: 'Zurückbleiben, bitte!', cam: [0, 2.7, 12.6], look: [0, 1.75, 0] },
};
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const FONT = { kleister: '"Dela Gothic One"', sperrstunde: '"Grenze Gotisch"', knete: 'Chango' };

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function sign(style, lines, w, h, bg, fg, { glow = 0, border = fg, sizes } = {}) {
  const S = 512 / Math.max(w, h), t = canvasTex(Math.round(w * S), Math.round(h * S), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); if (border) { g.strokeStyle = border; g.lineWidth = Math.min(W, H) * .05; g.strokeRect(g.lineWidth, g.lineWidth, W - g.lineWidth * 2, H - g.lineWidth * 2); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length;
    lines.forEach((l, i) => { let f = (H / n) * (sizes?.[i] || .66); g.font = `${style.id === 'sperrstunde' ? 700 : 400} ${f}px ${FONT[style.id]}`; const m = g.measureText(l).width; if (m > W * .84) { f *= W * .84 / m; g.font = `${style.id === 'sperrstunde' ? 700 : 400} ${f}px ${FONT[style.id]}`; } g.fillText(l, W / 2, H * (i + .54) / n); });
  });
  const lit = style.id === 'kleister' || glow; const m = lit ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .8 });
  if (glow) m.color.setScalar(glow); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

// Boden je Stil: Tintenplatten, dunkles Pflaster, gerollte Teigplatten
function ground(style, P, id) {
  const r = rng(id === 'leo' ? 77 : 41), t = canvasTex(1024, 1024, (g, W) => {
    g.fillStyle = P.ground; g.fillRect(0, 0, W, W); const n = style.id === 'sperrstunde' ? 16 : 8, s = W / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const o = (i % 2) * s / 2, v = r(); g.globalAlpha = v < .3 ? .75 : v < .6 ? .35 : .08; g.fillStyle = P.slab; const pad = style.id === 'knete' ? 7 : 3; g.beginPath(); g.roundRect(j * s + o + pad, i * s + pad, s - pad * 2, s - pad * 2, style.id === 'knete' ? 22 : 3); g.fill(); if (j === n - 1) { g.beginPath(); g.roundRect(-s + o + pad, i * s + pad, s - pad * 2, s - pad * 2, style.id === 'knete' ? 22 : 3); g.fill(); } }
    g.globalAlpha = 1; g.strokeStyle = style.id === 'kleister' ? P.dark : P.slab; g.lineWidth = style.id === 'kleister' ? 5 : 4;
    if (style.id !== 'knete') for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke(); for (let j = 0; j < n; j++) { const x = j * s + (i % 2) * s / 2; g.beginPath(); g.moveTo(x, i * s); g.lineTo(x, (i + 1) * s); g.stroke(); } }
    for (let i = 0; i < 90; i++) { g.globalAlpha = .5; g.fillStyle = i % 3 ? P.slab : P.dark; const x = r() * W, y = r() * W, q = 2 + r() * 5; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } g.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9);
  const m = style.id === 'kleister' ? new THREE.MeshLambertMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .92, metalness: 0 });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), m); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; return g;
}

function person(b, k, x, z, col, skin, h = 1.7, ry = 0) {
  const f = k.style.id === 'knete' ? 1.5 : 1, hd = .15 * (k.style.id === 'knete' ? 1.7 : k.style.id === 'kleister' ? 1.2 : 1), o = { su: 10, sv: 8 };
  b.add(null, k.blob(.46 * f, h * .5, .3 * f, { n: 2.6, bot: 1.05, top: .8, ...o }), col, { p: [x, h * .58, z], r: [0, ry, 0] });
  b.add(null, k.blob(.34 * f, h * .42, .24 * f, { n: 3, ...o }), k.style.arena.leo.dark, { p: [x, h * .2, z] });
  b.add(null, k.blob(hd * 2, hd * 2.2, hd * 2, o), skin, { p: [x, h * .84 + hd * .9, z] }); return h * .84 + hd * 1.6;
}
const SKINS = ['#f2b392', '#8a4b32', '#d99a6c', '#f0c49c', '#6d3d2b', '#c98560'];
function crowd(style, P, k, spots, seed) {
  const r = rng(seed), groups = [];
  for (let q = 0; q < 3; q++) { const b = new PartBuilder(style); spots.filter((_, i) => i % 3 === q).forEach(([x, z], i) => {
    const col = P.crowd[Math.floor(r() * P.crowd.length)], y = person(b, k, x, z, col, SKINS[Math.floor(r() * 6)], 1.5 + r() * .4, (r() - .5) * 40), t = r(), c2 = P.crowd[Math.floor(r() * P.crowd.length)];
    if (t < .35) b.add(null, k.blob(.34, .16, .36, { su: 10, sv: 6 }), c2, { p: [x, y + .06, z] }); else if (t < .6) b.add(null, k.blob(.38, .34, .34, { su: 10, sv: 6 }), P.dark, { p: [x, y, z - .05] }); else b.add(null, k.blob(.3, .3, .3, { su: 8, sv: 6 }), c2, { p: [x, y + .1, z] });
    if (r() < .55) for (const s of [-1, 1]) b.add(null, k.limb(.06, .05, .5, 6), col, { p: [x + s * .26, 1.18, z], r: [-10, 0, s * (130 + r() * 30)] }); // jubelt
  }); groups.push(b); }
  return groups;
}
function altbau(b, k, P, x, z, w, h, col, { ry = 0, lit = .25, seed = 5, floors = 4, cols = 4 } = {}) {
  const r = rng(seed), g = new THREE.Matrix4().makeRotationY(ry * Math.PI / 180), at = (lx, y, lz) => { const v = new THREE.Vector3(lx, y, lz).applyMatrix4(g); return { p: [x + v.x, v.y, z + v.z], r: [0, ry, 0] }; }, d = 2;
  b.add(null, k.box(w, h, d), col, at(0, h / 2, 0)); b.add(null, k.box(w * 1.04, .28, d * 1.1), P.stone, at(0, h - .1, .04)); b.add(null, k.box(w * 1.02, .12, d * 1.06), P.stone, at(0, h * .27, .04)); b.add(null, k.box(w * .98, .5, d * .8), P.roof, at(0, h + .25, 0));
  const fh = (h - .4) / floors; for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) { const lx = (c + .5) / cols * w - w / 2, y = fh * (f + .52), on = r() < lit; if (f === 0 && c === 1) continue;
    b.add(null, k.hardbox(w / cols * .52, fh * .62, .1), P.stone, at(lx, y, d / 2 + .02)); b.add(null, k.hardbox(w / cols * .38, fh * .5, .1), on ? P.winLit : P.win, { ...at(lx, y, d / 2 + .05), glow: on ? .9 : 0 });
    if (f > 0 && (c + f) % 3 === 0) { b.add(null, k.box(w / cols * .84, .06, .5), P.stone, at(lx, y - fh * .34, d / 2 + .28)); b.add(null, k.box(w / cols * .84, .28, .05), P.metal, at(lx, y - fh * .24, d / 2 + .52)); if (r() < .6) b.add(null, k.blob(.34, .26, .26, { su: 8, sv: 6 }), P.leaf, at(lx + .1, y - fh * .1, d / 2 + .5)); } }
}
function tree(b, k, P, x, z, h, s = 1) { b.add(null, k.limb(.1 * s, .17 * s, h * .62, 8), P.trunk, { p: [x, h * .62, z] }); for (const [i, [dx, dy, dz, q]] of [[0, .72, 0, 1.5], [-.55, .6, .1, 1.05], [.55, .64, -.1, 1.1], [.1, .92, .05, 1.0]].entries()) b.add(null, k.blob(q * s * 1.2, q * s, q * s * 1.1, { n: 2.2, su: 12, sv: 8 }), i % 2 ? P.leaf2 : P.leaf, { p: [x + dx * s, h * dy + .3, z + dz * s] }); }
function lamp(b, k, P, x, z, h = 4.2, side = 1) { b.add(null, k.limb(.05, .08, h, 8), P.metal, { p: [x, h, z] }); b.add(null, k.limb(.04, .04, .7, 6), P.metal, { p: [x, h, z], r: [0, 0, side * 90] }); b.add(null, k.blob(.44, .2, .3), P.winLit, { p: [x + side * .72, h - .06, z], glow: 1 }); }
function scooter(b, k, x, z, ry, col, P, lie = 0) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, lie ? .12 : 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, lie)), new THREE.Vector3(1, 1, 1)), put = (g, y, X, Z, c, r = [0, 0, 0]) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(X, y, Z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1))); g.applyMatrix4(m); b.add(null, g, c); };
  put(k.box(.95, .07, .17), .16, 0, 0, col); put(k.torus(.1, .04), .12, -.5, 0, P.dark); put(k.torus(.1, .04), .12, .54, 0, P.dark); put(k.cyl(.03, .03, 1.05, 8), .66, .5, 0, P.dark, [0, 0, .12]); put(k.box(.05, .05, .5), 1.17, .44, 0, col); }

function leo(b, k, P, style, scene) {
  // Kirche: schlichter Backsteinbau mit Rundbögen und Rosette, frei interpretiert
  const cz = -13.5, W = 7.2, H = 6.2; b.add(null, k.box(W, H, 9), P.brick, { p: [0, H / 2, cz - 4.5] }); b.add(null, k.gable(W * 1.08, 2, 9.4), P.roof, { p: [0, H, cz - 4.6] }); b.add(null, k.gable(W, 1.86, .3), P.brick, { p: [0, H, cz + .02] });
  for (const y of [.35, 3.35, H - .12]) b.add(null, k.box(W * 1.03, y === .35 ? .7 : .22, .5), y === .35 ? P.stone : P.brick2, { p: [0, y, cz + .04] });
  for (const x of [-W / 2 + .2, W / 2 - .2]) { b.add(null, k.box(.62, H + .6, .62), P.brick2, { p: [x, H / 2 + .3, cz + .1] }); b.add(null, k.gable(.9, .6, .8), P.stone, { p: [x, H + .6, cz + .1] }); }
  for (const x of [-2.05, 0, 2.05]) { b.add(null, k.arch(1.55, 2.75, .2), P.stone, { p: [x, .1, cz + .12] }); b.add(null, k.arch(1.16, 2.45, .2), P.dark, { p: [x, .1, cz + .2] }); b.add(null, k.box(.05, 1.9, .06), P.wood, { p: [x, 1.05, cz + .42] }); }
  for (const x of [-2.05, 2.05]) { b.add(null, k.arch(1.0, 1.9, .2), P.stone, { p: [x, 3.7, cz + .1] }); b.add(null, k.arch(.72, 1.64, .2), P.winLit, { p: [x, 3.8, cz + .18], glow: .8 }); }
  b.add(null, k.torus(.86, .17), P.stone, { p: [0, 4.75, cz + .26] }); b.add(null, k.cyl(.8, .8, .1), P.winLit, { p: [0, 4.75, cz + .22], r: [90, 0, 0], glow: .9 }); for (let i = 0; i < 4; i++) b.add(null, k.hardbox(.08, 1.6, .08), P.brick2, { p: [0, 4.75, cz + .32], r: [0, 0, i * 45] });
  b.add(null, k.box(.1, 1.0, .1), P.metal, { p: [0, H + 2.4, cz + .1] }); b.add(null, k.box(.55, .1, .1), P.metal, { p: [0, H + 2.55, cz + .1] });
  // Häuserzeilen
  altbau(b, k, P, -9.6, -10, 5.4, 7.4, P.facA, { ry: 26, seed: 11 }); altbau(b, k, P, 9.8, -10, 5.4, 7, P.facB, { ry: -26, seed: 23 }); altbau(b, k, P, -13.6, -5.4, 5.4, 8, P.facC, { ry: 48, seed: 37 }); altbau(b, k, P, 13.8, -5.4, 5.4, 7.8, P.facA, { ry: -48, seed: 53 });
  for (const [x, z, h, s] of [[-5.2, -8.2, 4.6, 1.1], [5.3, -8.4, 4.8, 1.15], [-7.4, -4.8, 4.2, 1], [8.8, -4.4, 4.3, 1]]) tree(b, k, P, x, z, h, s);
  // Marktstände
  for (const [x, q] of [[-4.3, 0], [4.4, 1]]) { const z = -4.6; for (const dx of [-1.25, 1.25]) for (const dz of [-.55, .55]) b.add(null, k.cyl(.04, .04, 2.3, 6), P.metal, { p: [x + dx, 1.15, z + dz] }); for (let i = 0; i < 7; i++) b.add(null, k.box(.41, .07, 1.7), i % 2 ? P.awnB : P.awnA, { p: [x - 1.23 + i * .41, 2.42, z + .1], r: [16, 0, 0] }); for (let i = 0; i < 7; i++) b.add(null, k.blob(.41, .3, .07, { n: 3, su: 8, sv: 6 }), i % 2 ? P.awnB : P.awnA, { p: [x - 1.23 + i * .41, 2.1, z + .94] });
    b.add(null, k.box(2.6, .8, .9), P.wood, { p: [x, .42, z + .2] }); const F = q ? ['#ff8a2a', '#7fbf3f', '#e0364b'] : ['#ffd21f', '#e0364b', '#7fbf3f']; for (let c = 0; c < 3; c++) { b.add(null, k.box(.78, .16, .72), P.stone, { p: [x - .84 + c * .84, .92, z + .24], r: [18, 0, 0] }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.add(null, k.blob(.18, .17, .18, { su: 7, sv: 5 }), F[c], { p: [x - 1.1 + c * .84 + i * .175, 1.06 - j * .06, z + .02 + j * .19] }); } }
  const s1 = sign(style, ['OBST & GEMÜSE'], 2.3, .36, P.awnB, P.dark); s1.position.set(-4.3, 1.72, -3.62); const s2 = sign(style, ['DREI FÜR ZWEE'], 2.3, .36, P.awnB, P.dark); s2.position.set(4.4, 1.72, -3.62); scene.add(s1, s2);
  // Litfaßsäule
  const lx = -6.9, lz = -2.4; b.add(null, k.cyl(.7, .7, 2.5), P.stone, { p: [lx, 1.45, lz] }); b.add(null, k.cyl(.78, .82, .3), P.metal, { p: [lx, .15, lz] }); b.add(null, k.cyl(.9, .8, .22), P.metal, { p: [lx, 2.8, lz] }); b.add(null, k.blob(1.4, .8, 1.4), P.metal, { p: [lx, 2.92, lz] }); b.add(null, k.blob(.2, .3, .2), P.metal, { p: [lx, 3.4, lz] });
  [['HEUTE', 'KLOPPE'], ['SUCHE', 'WOHNUNG'], ['FLOHMARKT', 'SONNTAG']].forEach((l, i) => { const a = -.55 + i * .75, s = sign(style, l, .72, 1.0 + i * .08, [P.awnA, P.leaf, P.facC][i], i === 2 ? P.dark : P.awnB, { border: null }); s.position.set(lx + Math.sin(a) * .725, 1.55 + (i % 2) * .16, lz + Math.cos(a) * .725); s.rotation.set(0, a, (i - 1) * .06); scene.add(s); });
  // Späti
  const kx = 7.5, kz = -2.6; b.add(null, k.box(2.5, 2.4, 1.8), P.facB, { p: [kx, 1.2, kz], r: [0, -24, 0] }); b.add(null, k.box(2.8, .2, 2.1), P.roof, { p: [kx, 2.48, kz], r: [0, -24, 0] }); const kr = -24 * Math.PI / 180, K = (x, y, z) => [kx + x * Math.cos(kr) + z * Math.sin(kr), y, kz - x * Math.sin(kr) + z * Math.cos(kr)];
  b.add(null, k.hardbox(1.5, .95, .1), P.winLit, { p: K(-.3, 1.45, .9), r: [0, -24, 0], glow: 1 }); b.add(null, k.box(1.8, .08, .4), P.wood, { p: K(-.3, .92, 1.06), r: [0, -24, 0] }); for (let i = 0; i < 6; i++) b.add(null, k.cyl(.05, .05, .26, 8), P.crowd[i], { p: K(-.85 + i * .22, 1.1, 1.05) });
  const s3 = sign(style, ['SPÄTI'], 1.9, .52, P.awnA, P.awnB, { glow: style.id === 'sperrstunde' ? 1.6 : 0 }); s3.position.set(...K(0, 2.86, .72)); s3.rotation.y = kr; b.add(null, k.box(2.0, .62, .12), P.dark, { p: K(0, 2.86, .64), r: [0, -24, 0] }); scene.add(s3);
  // Bahnhofseingang ohne Verkehrslogo
  b.add(null, k.box(.12, 3, .12), P.metal, { p: [2.35, 1.5, -8] }); const s4 = sign(style, ['LEOPOLDPLATZ'], 2.4, .46, P.roof, P.stone, { glow: style.id === 'sperrstunde' ? 1.4 : 0 }); s4.position.set(2.35, 2.9, -7.9); scene.add(s4); for (const x of [1.3, 3.4]) b.add(null, k.box(.08, .95, 1.8), P.metal, { p: [x, .48, -8.6] }); b.add(null, k.box(2.2, .95, .08), P.metal, { p: [2.35, .48, -9.4] });
  lamp(b, k, P, -2.7, -6.4, 4.4, 1); lamp(b, k, P, 6.1, -5.4, 4.2, -1); scooter(b, k, 5.5, -2.5, .5, P.crowd[2], P, 1.35); scooter(b, k, -5.4, -2.7, 2.7, P.crowd[4], P);
  b.add(null, k.box(1.9, .08, .5), P.wood, { p: [0, .5, -5.6] }); b.add(null, k.box(1.9, .4, .07), P.wood, { p: [0, .84, -5.85], r: [-8, 0, 0] }); for (const x of [-.7, .7]) b.add(null, k.box(.1, .5, .44), P.metal, { p: [x, .25, -5.62] });
  return crowd(style, P, k, [[-2.6, -3.7], [-1.9, -4.1], [-1.1, -3.6], [-.3, -4.0], [.5, -3.6], [1.3, -4.1], [2.1, -3.7], [2.75, -4.2], [-6.0, -3.6], [6.2, -3.9], [-3.4, -6.3], [3.4, -6.2], [-.8, -4.7], [.9, -4.8]], 99);
}

function bruecke(b, k, P, style, scene) {
  // Tragwerk
  const top = 5.7, steel = P.metal, dk = P.metal2; b.add(null, k.box(30, .3, 13), dk, { p: [0, top + .95, -5.2] });
  for (const z of [.4, -4.2, -9]) { b.add(null, k.box(30, .16, .62), steel, { p: [0, top - .02, z] }); b.add(null, k.box(30, .9, .14), steel, { p: [0, top + .42, z] }); b.add(null, k.box(30, .16, .62), steel, { p: [0, top + .86, z] }); for (let x = -14; x <= 14; x += 1.0) { b.add(null, k.hardbox(.08, .78, .4), dk, { p: [x, top + .42, z + .05] }); if (z > -5) for (const y of [.1, .72]) b.add(null, k.blob(.09, .09, .06, { su: 6, sv: 5 }), steel, { p: [x + .5, top + y, z + .1] }); } }
  for (const x of [-6.6, 0, 6.6]) for (let z = -8.6; z < 1; z += 2.2) if (z > -8) b.add(null, k.box(.2, .5, 2.2), dk, { p: [x, top + .55, z] });
  for (const z of [-4.2, -9]) for (const x of [-7.4, -2.5, 2.5, 7.4]) { if (z === -4.2 && Math.abs(x) < 3) continue; b.add(null, k.box(.2, top, .5), steel, { p: [x, top / 2, z] }); for (const s of [-1, 1]) { b.add(null, k.box(.52, top, .08), steel, { p: [x, top / 2, z + s * .24] }); b.add(null, k.box(.14, 1.7, .14), steel, { p: [x + s * .58, top - .62, z], r: [0, 0, -s * 42] }); } b.add(null, k.box(.95, .5, .95), P.stone, { p: [x, .25, z] }); for (let y = .8; y < top; y += .55) for (const s of [-1, 1]) b.add(null, k.blob(.08, .08, .05, { su: 6, sv: 5 }), dk, { p: [x + s * .17, y, z + .29] }); }
  // Backsteinwiderlager mit Bögen
  for (const s of [-1, 1]) { b.add(null, k.box(4.6, top, 1.2), P.brick, { p: [s * 11, top / 2, -4.4], r: [0, -s * 32, 0] }); for (const q of [-1, 1]) { const a = -s * 32 * Math.PI / 180, px = s * 11 + Math.cos(a) * q * 1.1 + Math.sin(a) * .56, pz = -4.4 - Math.sin(a) * q * 1.1 + Math.cos(a) * .56; b.add(null, k.arch(1.7, 3.5, .1), P.stone, { p: [px, 0, pz], r: [0, -s * 32, 0] }); b.add(null, k.arch(1.36, 3.25, .16), P.brick2, { p: [px, 0, pz], r: [0, -s * 32, 0] }); } b.add(null, k.box(4.9, .4, 1.5), P.stone, { p: [s * 11, top - .3, -4.4], r: [0, -s * 32, 0] }); }
  // Zwei Gleise
  for (const z of [-3.2, -6.7]) { b.add(null, k.hardbox(44, .14, 2.3), P.slab, { p: [0, .05, z] }); for (let x = -15; x <= 15; x += .72) b.add(null, k.box(.26, .1, 1.9), P.wood, { p: [x, .16, z] }); for (const s of [-1, 1]) b.add(null, k.hardbox(44, .13, .08), P.stone, { p: [0, .27, z + s * .62] }); }
  // Wand mit Sprühbildern
  b.add(null, k.box(30, 2.5, .4), P.facB, { p: [0, 1.25, -10.4] }); b.add(null, k.box(30, .16, .6), P.stone, { p: [0, 2.55, -10.4] });
  const tex = canvasTex(2048, 256, (g, W, H) => { g.clearRect(0, 0, W, H); const L = [['DIT IS KUNST', P.awnA], ['NÜSCHT', P.leaf], ['KIEZ BLEIBT KIEZ', P.train], ['WAT KIEKSTE', P.crowd[0]]]; let x = 30; for (const [t, c] of L) { let f = 128; g.font = `900 ${f}px ${FONT[style.id]}`; let w = g.measureText(t).width; const lim = W * .225; if (w > lim) { f *= lim / w; g.font = `900 ${f}px ${FONT[style.id]}`; w = lim; } g.save(); g.translate(x + w / 2, H / 2); g.rotate((x % 7 - 3) * .012); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = P.dark; g.strokeText(t, 0, 0); g.lineWidth = 14; g.strokeStyle = P.awnB; g.strokeText(t, 0, 0); g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); x += W * .25; } });
  const graf = new THREE.Mesh(new THREE.PlaneGeometry(17, 2.1), style.id === 'kleister' ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: true }) : new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .9 })); graf.position.set(0, 1.3, -10.12); scene.add(graf);
  // Dahinter: Häuser, Kran, Turm-Silhouette
  altbau(b, k, P, -9, -17, 6, 7.4, P.facA, { seed: 61, lit: .4 }); altbau(b, k, P, 8.6, -17, 6.4, 6.8, P.facC, { seed: 71, lit: .4 }); altbau(b, k, P, 1.6, -19, 5, 6, P.facB, { seed: 83, lit: .4 });
  b.add(null, k.box(.22, 9, .22), P.train, { p: [-3.6, 4.5, -19] }); b.add(null, k.box(7, .2, .2), P.train, { p: [-2, 8.4, -19] });
  // Bauzaun, Kabeltrommel, Fässer, Roller
  for (const x of [-6.3, 6.4]) { for (let i = 0; i < 9; i++) b.add(null, k.hardbox(.025, 1.5, .025), P.stone, { p: [x - .9 + i * .225, .95, -1.9] }); for (const y of [.2, 1.7]) b.add(null, k.hardbox(1.9, .05, .05), P.stone, { p: [x, y, -1.9] }); b.add(null, k.box(.7, .16, .3), P.dark, { p: [x - .9, .08, -1.9] }); b.add(null, k.box(.7, .16, .3), P.dark, { p: [x + .9, .08, -1.9] }); for (let i = 0; i < 6; i++) b.add(null, k.box(.32, .28, .04), i % 2 ? P.awnA : P.awnB, { p: [x - .8 + i * .32, 1.25, -1.86] }); }
  b.add(null, k.cyl(.62, .62, .1), P.wood, { p: [-7.7, .62, -.8], r: [90, 0, 24] }); b.add(null, k.cyl(.62, .62, .1), P.wood, { p: [-7.95, .62, -1.35], r: [90, 0, 24] }); b.add(null, k.cyl(.34, .34, .6), P.crowd[4], { p: [-7.82, .62, -1.08], r: [90, 0, 24] });
  for (const [x, z, c] of [[7.9, -.9, 3], [8.5, -1.5, 1]]) { b.add(null, k.cyl(.32, .32, .95), P.crowd[c], { p: [x, .48, z] }); for (const y of [.3, .65]) b.add(null, k.torus(.32, .025), P.dark, { p: [x, y, z], r: [90, 0, 0] }); }
  scooter(b, k, 5.2, -1.6, .3, P.crowd[2], P, 1.4); scooter(b, k, 5.7, -1.35, 1.1, P.crowd[1], P, 1.3); scooter(b, k, -5.0, -1.6, 2.4, P.crowd[0], P);
  for (const x of [-4.6, 0, 4.6]) { b.add(null, k.hardbox(.03, .6, .03), P.dark, { p: [x, top - .3, -1.9] }); b.add(null, k.box(1.3, .12, .2), P.winLit, { p: [x, top - .62, -1.9], glow: 1 }); }
  // Signal
  b.add(null, k.box(.1, 2.8, .1), P.metal, { p: [-3.5, 1.4, -4.9] }); b.add(null, k.box(.34, .8, .2), P.dark, { p: [-3.5, 2.7, -4.86] });
  return crowd(style, P, k, [[-4.2, -8.5], [-3.5, -8.9], [-2.0, -8.5], [-1.2, -8.9], [-.4, -8.5], [.5, -8.9], [1.3, -8.5], [3.5, -8.8], [4.3, -8.5], [5.1, -8.9], [5.9, -8.5], [-5.2, -8.8]], 57);
}

function train(style, P, k, scene) {
  const b = new PartBuilder(style), g = new THREE.Group(), n = 3, L = 6.6; for (let w = 0; w < n; w++) { const x = w * (L + .22); b.add(null, k.box(L, 2.35, 1.75), P.train, { p: [x, 1.75, 0] }); b.add(null, k.box(L * 1.002, .6, 1.79), P.train2, { p: [x, .98, 0] }); b.add(null, k.box(L * .98, .24, 1.4), P.metal, { p: [x, 3.0, 0] }); b.add(null, k.hardbox(L * .9, .3, 1.4), P.dark, { p: [x, .5, 0] });
    for (let i = 0; i < 6; i++) { const door = i === 1 || i === 4; b.add(null, k.hardbox(door ? .92 : .8, door ? 1.75 : .82, .08), door ? P.stone : P.winLit, { p: [x - L / 2 + .6 + i * 1.08, door ? 1.65 : 2.05, .88], glow: door ? 0 : .8 }); if (door) for (const s of [-1, 1]) b.add(null, k.hardbox(.3, .8, .08), P.winLit, { p: [x - L / 2 + .6 + i * 1.08 + s * .2, 2.0, .92], glow: .8 }); } }
  b.add(null, k.hardbox(.08, .8, 1.4), P.win, { p: [-L / 2 - .02, 2.15, 0] }); for (const z of [-.6, .6]) b.add(null, k.blob(.12, .24, .24), '#fff6d0', { p: [-L / 2 - .04, 1.15, z], glow: 1.4 });
  addMesh(g, b, style); g.position.set(40, 0, -3.2); g.visible = false; scene.add(g); return g;
}
function addMesh(parent, b, style, { shadow = true, line = .028 } = {}) { const geo = b.build(), m = new THREE.Mesh(geo, bodyMaterial(style.id)); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); if (style.outline) parent.add(new THREE.Mesh(geo, outlineMaterial(style, line))); return m; }

function pigeonGeo(style, k) { const b = new PartBuilder(style), c = style.id === 'kleister' ? '#8a8fd6' : style.id === 'knete' ? '#a7b4c6' : '#7e8794', s = { su: 8, sv: 6 }; b.add(null, k.blob(.2, .2, .4, s), c, { p: [0, .16, 0], r: [-12, 0, 0] }); b.add(null, k.blob(.14, .15, .15, s), '#4c6f78', { p: [0, .31, .15] }); b.add(null, new THREE.ConeGeometry(.03, .1, 5), '#ffb02e', { p: [0, .3, .26], r: [90, 0, 0] }); b.add(null, k.box(.12, .03, .2), '#4b5064', { p: [0, .16, -.26] }); for (const x of [-1, 1]) { b.add(null, k.blob(.05, .05, .03, s), '#fff', { p: [x * .06, .34, .2] }); b.add(null, k.blob(.34, .04, .2, s), '#c9d0e4', { p: [x * .22, .22, -.02], r: [0, x * -14, x * 24] }); } return b.build(); }
function pigeons(style, k, scene) {
  const N = 70, geo = pigeonGeo(style, k), m = new THREE.InstancedMesh(geo, bodyMaterial(style.id), N); m.castShadow = true; m.frustumCulled = false; const r = rng(7), D = Array.from({ length: N }, (_, i) => ({ home: [(r() - .5) * 13, -2.3 - r() * 1.4], o: r() * 6, sp: .8 + r() * .5, lane: (r() - .5) * 5, h: .4 + r() * 2.2, ry: r() * 6, show: i < 18, s: .85 + r() * .4 })), q = new THREE.Object3D(); scene.add(m);
  return (t, ev) => { D.forEach((d, i) => { q.rotation.set(0, d.ry, 0); q.scale.setScalar(d.show || ev >= 0 ? d.s : .0001); if (ev >= 0) { const u = ev * 9 * d.sp - 11 - d.o * .7, fl = Math.sin(t * 34 + d.o * 9); q.position.set(u, d.h + Math.sin(t * 5 + d.o) * .25 + fl * .05, d.lane * .55); q.rotation.set(.1, Math.PI / 2, fl * .5); } else { const pk = Math.max(0, Math.sin(t * 5 * d.sp + d.o * 8)) * (Math.sin(t * .7 + d.o) > 0 ? 1 : 0); q.position.set(d.home[0] + Math.sin(t * .3 + d.o) * .3, 0, d.home[1]); q.rotation.x = pk * .55; } q.updateMatrix(); m.setMatrixAt(i, q.matrix); }); m.instanceMatrix.needsUpdate = true; };
}

function backdrop(style, id, P, scene) {
  const S = style.id; scene.background = new THREE.Color(P.sky);
  if (S === 'kleister') { scene.fog = new THREE.Fog(id === 'leo' ? '#ffd9a0' : '#b9a4f7', 12, 46); // Himmel als Plakat mit Sonnenscheibe und Rasterwolken
    const t = canvasTex(2048, 1024, (g, W, H) => { g.fillStyle = P.sky; g.fillRect(0, 0, W, H); const cx = id === 'leo' ? W * .7 : W * .3; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; g.fillStyle = P.far; g.globalAlpha = .55; g.beginPath(); g.moveTo(cx, H * .42); g.lineTo(cx + Math.cos(a) * 2600, H * .42 + Math.sin(a) * 2600); g.lineTo(cx + Math.cos(a + .14) * 2600, H * .42 + Math.sin(a + .14) * 2600); g.fill(); } g.globalAlpha = 1; g.fillStyle = P.sun; g.beginPath(); g.arc(cx, H * .42, 190, 0, 7); g.fill(); g.fillStyle = P.stone; for (let x = 0; x < W; x += 15) for (let y = 0; y < H; y += 15) { const n = Math.sin(x * .006 + 2) * Math.cos(y * .013 + x * .003) + Math.sin(x * .013 + y * .01) * .5; const q = Math.max(0, n - .45) * 13; if (q > .5) { g.beginPath(); g.arc(x + (y / 15 % 2) * 7.5, y, Math.min(8, q), 0, 7); g.fill(); } } g.fillStyle = P.roof; g.globalAlpha = .85; const tx = id === 'leo' ? W * .29 : W * .62; g.fillRect(tx - 6, H * .3, 12, H * .5); g.beginPath(); g.arc(tx, H * .43, 30, 0, 7); g.fill(); g.fillRect(tx - 2, H * .16, 4, H * .2); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 32), new THREE.MeshBasicMaterial({ map: t, fog: false })); m.position.set(0, 9, -27); scene.add(m);
  } else if (S === 'sperrstunde') { scene.fog = new THREE.Fog(P.far, 15, 42); const t = canvasTex(64, 512, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0a1220'); q.addColorStop(.55, P.sky); q.addColorStop(.8, '#4a4a58'); q.addColorStop(1, '#8a6040'); g.fillStyle = q; g.fillRect(0, 0, W, H); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(160, 34), new THREE.MeshBasicMaterial({ map: t, fog: false })); m.position.set(0, 11, -30); scene.add(m);
    const b = new PartBuilder(style), k = new Kit(style), x = id === 'leo' ? -6.5 : 4.5; b.add(null, k.limb(.12, .42, 13, 8), '#24344c', { p: [x, 13, -24] }); b.add(null, k.blob(1.5, 1.5, 1.5), '#33455f', { p: [x, 11, -24] }); b.add(null, k.limb(.03, .08, 4, 5), '#24344c', { p: [x, 17, -24] }); b.add(null, k.blob(.18, .18, .18), '#ff5038', { p: [x, 17, -24], glow: 2 }); if (id === 'leo') b.add(null, k.blob(2.2, 2.2, .3), P.sun, { p: [7, 12.5, -26], glow: .7 }); const w = addMesh(scene, b, style, { shadow: false }); w.receiveShadow = false;
  } else { // Bühnenbild aus bemalter Pappe, Wattewolken am Faden
    const t = canvasTex(1024, 512, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, P.sky); q.addColorStop(1, P.far); g.fillStyle = q; g.fillRect(0, 0, W, H); const r = rng(9); for (let i = 0; i < 260; i++) { g.globalAlpha = .1; g.fillStyle = i % 2 ? '#fff' : P.far; g.save(); g.translate(r() * W, r() * H); g.rotate((r() - .5) * .3); g.fillRect(0, 0, 90 + r() * 180, 6 + r() * 10); g.restore(); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 32), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, 9, -26); scene.add(m);
    const b = new PartBuilder(style), k = new Kit(style); for (const [x, y, s] of [[-8, 11, 1.2], [6.5, 12, 1], [-1.5, 12.8, .8]]) { for (const [dx, dy, q] of [[0, 0, 2.2], [-1.2, -.2, 1.5], [1.2, -.15, 1.6], [.3, .5, 1.5]]) b.add(null, k.blob(q * s, q * s * .72, q * s * .7), '#fffaf0', { p: [x + dx * s, y + dy * s, -22] }); b.add(null, k.hardbox(.03, 8, .03), '#b9a58c', { p: [x, y + 4, -22], still: true }); } b.add(null, k.blob(2.6, 2.6, .5), P.sun, { p: [id === 'leo' ? 9.5 : -9, 10, -24] }); const x = id === 'leo' ? -4.6 : 4.6; b.add(null, k.limb(.14, .5, 11, 12), '#d5d0c6', { p: [x, 11, -23] }); b.add(null, k.blob(1.8, 1.8, 1.8), '#c2cdd2', { p: [x, 9.2, -23] }); b.add(null, k.limb(.06, .12, 3.4, 8), P.sun, { p: [x, 14.2, -23] }); addMesh(scene, b, style, { shadow: false });
  }
}

export function buildArena(style, id) {
  const P = style.arena[id], k = new Kit(style), scene = new THREE.Scene(); addLights(scene, style, 'arena', 11); backdrop(style, id, P, scene); scene.add(ground(style, P, id));
  const b = new PartBuilder(style), groups = (id === 'leo' ? leo : bruecke)(b, k, P, style, scene); addMesh(scene, b, style);
  const people = groups.map((g) => { const q = new THREE.Group(); addMesh(q, g, style); scene.add(q); return q; });
  if (style.id === 'sperrstunde') { const L = id === 'leo' ? [[-2, 4.1, -6.2, '#ffb45a', 90], [7.2, 1.9, -.8, '#ffc56b', 40], [5.2, 3.9, -5, '#ffb45a', 70]] : [[-4.6, 4.6, -1.2, '#ffc27a', 80], [4.6, 4.6, -1.2, '#ffc27a', 80], [0, 3, -8.4, '#7fd8d0', 60]]; for (const [x, y, z, c, i] of L) { const p = new THREE.PointLight(c, i, 14, 1.8); p.position.set(x, y, z); scene.add(p); }
    const wet = new THREE.MeshStandardMaterial({ color: '#58789a', roughness: .12, metalness: .2, transparent: true, opacity: .38 }); for (const [x, z, s] of [[-3.4, 1.9, 1.2], [3.8, -.8, 1], [.6, 2.6, .8], [-1.2, -1.5, .7]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(s, 9), wet); m.scale.set(1.5, .7, 1); m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); m.receiveShadow = true; scene.add(m); } }
  let ev = -1; const flock = id === 'leo' ? pigeons(style, k, scene) : null, tr = id === 'bruecke' ? train(style, P, k, scene) : null; let sig = null;
  if (tr) { sig = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), new THREE.MeshBasicMaterial({ color: '#46e07a' })); sig.position.set(-3.5, 2.85, -4.74); scene.add(sig); }
  let last = 0; const A = { ...ARENAS[id], scene, active: () => ev >= 0, trigger() { ev = 0; }, update(t) {
    const st = style.fps ? Math.floor(t * style.fps) / style.fps : t, dt = Math.min(.1, Math.max(0, t - last)); last = t; if (ev >= 0) { ev += dt; if (ev > (tr ? 4.6 : 4.2)) ev = -1; } const e2 = ev < 0 ? -1 : style.fps ? Math.floor(ev * style.fps) / style.fps : ev;
    people.forEach((g, i) => { g.position.y = Math.abs(Math.sin(st * (3 + i * .5) + i)) * (ev >= 0 ? .16 : .05); });
    flock && flock(st, e2); if (tr) { tr.visible = e2 > .9; tr.position.x = 22 - (e2 - .9) * 16; sig.material.color.set(ev >= 0 ? '#ff3b30' : '#46e07a'); }
  }, seek(e) { ev = e; } };
  return A;
}
