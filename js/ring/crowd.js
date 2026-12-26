// Publikum: zwölf Menschen in wechselnden Haltungen, als Instanzen im Kreis. Jeder Aufbau wird neu gewürfelt.
// Wer dem Kampf zu nahe kommt, wird von helfer.js durch einen Menschen mit eigenem Skelett ersetzt und packt an.
import * as THREE from 'three';
import { loadModel, buildBody } from './model.js';
import { crowdMaterials, inkMaterial, lineMaterial, uni } from './ink.js';
import { Solver, pose } from './motion.js';
import { solid } from './places.js';
const V = THREE.Vector3, L = (o) => ({ fL: [.12, 0, .02, 12, 0], fR: [-.12, 0, -.02, -12, 0], ...o });
export const POSES = {
  klatschen: [L({ hL: [.16, -.05, .55], hR: [-.16, -.05, .55], ch: [0, 4, 0], roll: [40, 40] }), L({ hL: [.02, .05, .62], hR: [-.02, .05, .62], ch: [0, 4, 0], roll: [40, 40] })],
  jubeln: [L({ hL: [.40, -.62, .22], hR: [-.38, -.70, .16], ch: [0, 3, 0] }), L({ hL: [.40, 1.0, .1], hR: [-.40, .98, .15], ch: [0, -8, 0], hd: [0, -10, 0] })],
  faust: [L({ hL: [.38, -.75, .2], hR: [-.36, .2, .3], ch: [6, 6, 0] }), L({ hL: [.40, -.65, .3], hR: [-.28, 1.0, .35], ch: [18, -4, 5], hd: [6, -4, 0] })],
  filmen: [L({ hL: [.10, .16, .72], hR: [-.10, .16, .72], ch: [0, 2, 0], hd: [0, 2, 0], roll: [30, 30] }), L({ hL: [.10, .26, .74], hR: [-.10, .26, .74], ch: [3, -2, 0], hd: [3, -2, 0], roll: [30, 30] })],
  flasche: [L({ hL: [.36, -.7, .25], hR: [-.26, -.02, .55], ch: [4, 4, 0], roll: [0, -45] }), L({ hL: [.42, -.4, .4], hR: [-.34, .92, .35], ch: [14, -6, 4], hd: [4, -8, 0], roll: [0, -115] })],
  verschraenkt: [L({ hL: [-.10, -.30, .44], hR: [.12, -.36, .40], eL: [1, -.7, .1], eR: [-1, -.7, .1], ch: [-8, -3, 0], hr: [-6, 0, 3], hd: [6, 2, 0], roll: [10, 10] }), L({ hL: [.42, -.55, .35], hR: [-.30, .95, .30], ch: [10, -6, 4], hd: [4, -8, 0] })],
  rufen: [L({ hL: [.36, -.7, .22], hR: [-.34, -.66, .28], ch: [5, 5, 0] }), L({ hL: [.15, .30, .30], hR: [-.15, .30, .30], eL: [1, -.5, .2], eR: [-1, -.5, .2], ch: [0, 10, 0], hd: [0, -6, 0], hip: [0, -.03, .04], roll: [60, 60] })],
  zeigen: [L({ hL: [.30, -.5, .35], hR: [-.36, -.6, .3], ch: [4, 6, 0] }), L({ hL: [.20, -.42, .42], hR: [-.12, .16, .98], ch: [16, 14, -4], hd: [-4, -4, 0], hip: [0, -.04, 0] })],
  entsetzt: [L({ hL: [.34, -.6, .3], hR: [-.34, -.6, .3], ch: [0, 2, 0] }), L({ hL: [.20, .46, .10], hR: [-.20, .46, .10], eL: [1, .2, -.1], eR: [-1, .2, -.1], ch: [0, -8, 0], hd: [0, -4, 0], hip: [0, 0, -.04], roll: [50, 50] })],
  winken: [L({ hL: [.40, -.72, .15], hR: [-.40, .55, .30], ch: [0, 0, -4] }), L({ hL: [.42, -.70, .2], hR: [-.10, 1.02, .22], ch: [8, -5, 6], hd: [0, -8, 0] })],
  tanzen: [L({ hip: [.05, -.05, 0], hL: [.55, .15, .35], hR: [-.40, -.30, .45], ch: [-14, 4, 6], hr: [10, 0, -5] }), L({ hip: [-.05, -.05, 0], hL: [.40, -.30, .45], hR: [-.55, .15, .35], ch: [14, 4, -6], hr: [-10, 0, 5] })],
};
const TOP = ['#e8452f', '#2f56c8', '#0fa081', '#ffc02e', '#6a35b0', '#ff7ab0', '#f3ece0', '#3b3550', '#1f8fb0', '#c98a2b', '#8a3324', '#7ac06a', '#b8b4c8', '#26304a', '#ff8a3a', '#1d6b52'], BOT = ['#2d3350', '#3a4a86', '#4a3b34', '#6e6a7c', '#241f38', '#8c7a5b', '#9a4a3a', '#5a6a4a', '#c8bfa8'], HAIR = ['#2a1a14', '#5a3522', '#a8672c', '#17100e', '#c9c1b8', '#7a2a2a', '#d9a441', '#3a2a5a', '#ff7ab0', '#1f8fb0'], HAT = ['#e8452f', '#2f56c8', '#241f38', '#ffc02e', '#f3ece0', '#0fa081', '#6a35b0', '#8a5a3a', '#ff8a3a', '#5a6a4a'];
const WHO = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'z9', 'z10', 'z11', 'z12'], GREY = new Set(['z3', 'z6']), CLAP = new Set(['klatschen', 'tanzen']);
function bake(model, keys) {
  const b = buildBody(model), so = new Solver(b), g = model.g, n = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, out = [];
  for (const k of keys) {
    so.solve(pose(k)); b.root.updateMatrixWorld(true); const bones = b.mesh.skeleton.bones, inv = b.mesh.skeleton.boneInverses, M = bones.map((x, i) => new THREE.Matrix4().multiplyMatrices(x.matrixWorld, inv[i]).elements), p = new Float32Array(n * 3), no = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const w = SW[i * 4 + j] / 255; if (!w) continue; const e = M[SI[i * 4 + j]], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], c = N[i * 3 + 1], d = N[i * 3 + 2]; for (let r = 0; r < 3; r++) { p[i * 3 + r] += w * (e[r] * x + e[4 + r] * y + e[8 + r] * z + e[12 + r]); no[i * 3 + r] += w * (e[r] * a + e[4 + r] * c + e[8 + r] * d); } }
    const q = new THREE.Quaternion(), grip = gripMatrix(b, 'R'); out.push({ p, no, grip });
  } return out;
}
// Griffachse: quer durch die Faust, Daumenseite oben
export function gripMatrix(b, S) {
  const up = b.J['kI' + S].clone().sub(b.J['kP' + S]).normalize(), palm = b.J['fist' + S].clone().add(b.J['tip' + S]).multiplyScalar(.5), h = b.J['hand' + S], q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), up), m = new THREE.Matrix4().compose(palm.sub(h), q, new V(1, 1, 1)); b.bones['hand' + S].updateWorldMatrix(true, false); return b.bones['hand' + S].matrixWorld.clone().multiply(m);
}
export const gripLocal = (b, S) => { const up = b.J['kI' + S].clone().sub(b.J['kP' + S]).normalize(), palm = b.J['fist' + S].clone().add(b.J['tip' + S]).multiplyScalar(.5).sub(b.J['hand' + S]); return new THREE.Matrix4().compose(palm, new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), up), new V(1, 1, 1)); };
export function bottleGeo(col = '#4a7a2c') {
  const s = solid(), lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 14); s.add(lathe([[0, -.10], [.034, -.10], [.036, -.09], [.036, .055], [.032, .085], [.015, .125], [.0135, .175], [.016, .178], [.016, .19], [0, .19]]), col); s.add(lathe([[.0368, -.06], [.0368, .03]]), '#fff1d2'); s.add(lathe([[.0374, -.035], [.0374, .005]]), '#e8452f'); return s.build();
}
const phoneGeo = () => { const s = solid(); s.add(new THREE.BoxGeometry(.075, .15, .010), '#17131f', { p: [.10, .03, 0] }); s.add(new THREE.BoxGeometry(.062, .13, .003), '#7fe3ff', { p: [.10, .03, -.007] }); return s.build(); };
// Wie weit jemand gerade zwischen seinen beiden Haltungen steht (gleich gerechnet wie im Shader)
export const mixK = (mv, e) => { const [ph, sp, am, cl] = mv, t = uni.uTime.value; if (cl > .5) return .5 + .5 * Math.sin(t * sp * (.55 + e * .7) + ph); const g = Math.min(1, Math.max(0, (e + .20 * Math.sin(t * .45 + ph * 3) - am + .09) / .18)); return g * g * (3 - 2 * g) * (.88 + .12 * Math.sin(t * sp * 2 + ph)); };
export async function buildCrowd(R, saat = (Math.random() * 2147483000) | 0, count = 106) {
  let seed = (saat % 2147483646) + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (l) => l[(rnd() * l.length) | 0], shuffle = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }; for (let i = 0; i < 5; i++) rnd();
  const group = new THREE.Group(), mats = crowdMaterials(), spots = [];
  // Drei lockere Reihen mit ungleichen Abständen: mal ein Grüppchen, mal eine Lücke
  for (const [reihe, r, f, y] of [[0, R + .64, .44, 0], [1, R + 1.36, .38, .16], [2, R + 2.12, .18, .34]]) {
    const n = Math.round(count * f), gaps = Array.from({ length: n }, () => .72 + rnd() * .62 + (reihe && rnd() < .12 ? .9 : 0)), sum = gaps.reduce((a, b) => a + b, 0); let a = rnd() * 6.28; for (const g of gaps) { a += g / sum * Math.PI * 2; spots.push({ a, r: r + (rnd() - .5) * (reihe ? .34 : .20), y, front: !reihe, reihe }); }
  }
  // Wer steht wo: jede Figur bringt zwei oder drei zufällige Haltungen mit, gleiche Gesichter stehen nie nah beieinander
  const names = Object.keys(POSES).filter((n) => n !== 'flasche' && n !== 'filmen'), holdersOf = shuffle(WHO).slice(0, 3), filmers = shuffle(WHO).slice(0, 2), plan = []; for (const z of WHO) { for (const h of shuffle(names).slice(0, 2)) plan.push([z, h]); if (holdersOf.includes(z)) plan.push([z, 'flasche']); if (filmers.includes(z)) plan.push([z, 'filmen']); }
  const buckets = plan.map(() => []), done = []; let durst = 0;
  for (const s of shuffle(spots)) {
    const near = done.filter((o) => Math.hypot(Math.sin(o.a) * o.r - Math.sin(s.a) * s.r, Math.cos(o.a) * o.r - Math.cos(s.a) * s.r) < 1.75), want = s.front && durst < 9 && !near.some((o) => o.pose === 'flasche') && rnd() < .34; let k = 0, best = -1; for (let i = 0; i < 26; i++) { const q = (rnd() * plan.length) | 0, [z, h] = plan[q]; if ((h === 'flasche') !== want && !(i > 20)) continue; if (h === 'flasche' && !s.front) continue; const v = 4 * !near.some((o) => o.who === z) + !near.some((o) => o.pose === h) + rnd() * .8 - buckets[q].length * .25; if (v > best) { best = v; k = q; } }
    [s.who, s.pose] = plan[k]; if (s.pose === 'flasche') durst++; buckets[k].push(s); done.push(s);
  }
  const holders = [], phones = [], zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const packed = (c) => { const q = c.map((v) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255)); return q[0] * 65536 + q[1] * 256 + q[2]; }, near = []; const farbe = (l, soft) => { let c, i = 0; do { c = pick(l); } while (soft.includes(c) && ++i < 6); return c; };
  for (let k = 0; k < plan.length; k++) {
    const list = buckets[k]; if (!list.length) continue; const [who, hal] = plan[k], model = await loadModel(who), [A, B] = bake(model, POSES[hal]), g = new THREE.InstancedBufferGeometry(), n = list.length; g.index = model.g.index; g.setAttribute('aCol', model.g.attributes.aCol); g.setAttribute('aPat', model.g.attributes.aPat);
    g.setAttribute('position', new THREE.BufferAttribute(A.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(A.no, 3)); g.setAttribute('pB', new THREE.BufferAttribute(B.p, 3)); g.setAttribute('nB', new THREE.BufferAttribute(B.no, 3)); g.instanceCount = n;
    const C = [], K = [], M = [], body = new THREE.InstancedMesh(g, mats.body, n), line = new THREE.InstancedMesh(g, mats.line, n);
    list.forEach((s, i) => {
      const o = new THREE.Object3D(), h = .93 + rnd() * .13, w = h * (.95 + rnd() * .13); s.yaw = s.a + Math.PI + (rnd() - .5) * .62; o.position.set(Math.sin(s.a) * s.r, s.y + (model.h.sole || 0), Math.cos(s.a) * s.r); o.rotation.y = s.yaw; o.scale.set(w, h, w); o.updateMatrix(); body.setMatrixAt(i, o.matrix); line.setMatrixAt(i, o.matrix);
      const last = near.slice(-3), t = farbe(TOP, last); near.push(t); const lin = (c) => new THREE.Color(c).toArray(), hell = .86 + rnd() * .24, warm = (rnd() - .5) * .07; s.tint = [lin(t), lin(pick(BOT)), GREY.has(who) ? [.72, .68, .66] : lin(pick(rnd() < .75 ? HAIR.slice(0, 7) : HAIR)), lin(pick(HAT)), [hell * (1 + warm), hell, hell * (1 - warm)]];
      C.push(...s.tint.slice(0, 4).map(packed)); K.push(packed(s.tint[4].map((v) => v / 2))); const cl = CLAP.has(hal); s.mv = [rnd() * 6.28, hal === 'klatschen' ? 8 + rnd() * 5 : hal === 'tanzen' ? 3.6 + rnd() * 1.4 : 2.0 + rnd() * 3.2, .12 + rnd() * .70, cl ? 1 : 0]; M.push(...s.mv);
      Object.assign(s, { m: o.matrix.clone(), x: o.position.x, z: o.position.z, y0: o.position.y, sx: w, sy: h, model, i, meshes: [body, line], rig: null }); if (hal === 'flasche') holders.push(s.prop = { s, A: A.grip, B: B.grip, has: true, t: 0 }); if (hal === 'filmen') phones.push(s.prop = { s, A: A.grip, B: B.grip });
    });
    for (const [nm, a, c] of [['iC', C, 4], ['iSk', K, 1], ['iMove', M, 4]]) g.setAttribute(nm, new THREE.InstancedBufferAttribute(new Float32Array(a), c)); for (const m of [body, line]) { m.frustumCulled = false; group.add(m); }
  }
  const bg = bottleGeo(), prop = (geo, n) => { const a = new THREE.InstancedMesh(geo, inkMaterial(), Math.max(1, n)), b = new THREE.InstancedMesh(geo, lineMaterial(.004, true), Math.max(1, n)); a.count = b.count = n; a.frustumCulled = b.frustumCulled = false; group.add(a, b); return [a, b]; }, bm = prop(bg, holders.length), pm = prop(phoneGeo(), phones.length);
  const pa = new V(), pb = new V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), sc = new V(), m = new THREE.Matrix4();
  const place = (h, e, close, cam) => {
    if (h.s.rig) m.copy(gripMatrix(h.s.rig.body, 'R')); else { const [ph, sp] = h.s.mv, t = uni.uTime.value, k = mixK(h.s.mv, e); h.A.decompose(pa, qa, sc); h.B.decompose(pb, qb, sc); pa.lerp(pb, k); qa.slerp(qb, k); const s = Math.sin(t * sp * .5 + ph * 1.7), hh = Math.min(1.9, pa.y), pu = mats.u.uPush.value, d = Math.hypot(h.s.x - pu.x, h.s.z - pu.y), f = Math.min(1, Math.max(0, (d - .5) / 1.4)); pa.x += s * .022 * hh; pa.y += Math.abs(Math.sin(t * sp * .5 + ph)) * .10 * e; pa.z += pu.w * (1 - f * f * (3 - 2 * f)) * .3 * hh; m.compose(pa, qa, sc.set(1, 1, 1)).premultiply(h.s.m); }
    h.p = new V().setFromMatrixPosition(m); return h.p.distanceTo(cam) < close ? zero : m;
  };
  return {
    group, u: mats.u, holders, R, spots, saat, plan,
    show(s, on) { for (const x of s.meshes) { x.setMatrixAt(s.i, on ? s.m : zero); x.instanceMatrix.needsUpdate = true; } },
    update(dt, cam) { const e = mats.u.uEx.value; holders.forEach((h, i) => { if (!h.has && (h.t -= dt) < 0) h.has = true; const q = place(h, e, mats.u.uNear.value - .4, cam); (h.q ??= new THREE.Matrix4()).copy(q); for (const x of bm) x.setMatrixAt(i, h.has && (h.art ?? 'flasche') === 'flasche' ? q : zero); }); phones.forEach((h, i) => { const q = place(h, e, mats.u.uNear.value - .4, cam); for (const x of pm) x.setMatrixAt(i, q); }); for (const x of [...bm, ...pm]) x.instanceMatrix.needsUpdate = true; },
    nearest(x, z, r = 1.7) { let best = null, bd = r; for (const h of holders) { if (!h.has || (h.s.rig && !['wach', 'reich'].includes(h.s.rig.mode))) continue; const d = Math.hypot(h.s.x - x, h.s.z - z); if (d < bd) { bd = d; best = h; } } return best; },
    dispose() { for (const o of group.children) { o.geometry.dispose(); o.dispose?.(); } },
  };
}
