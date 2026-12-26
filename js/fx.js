// Treffer- und Spezialeffekte. Alles instanziert, damit vier Spieler gleichzeitig günstig bleiben.
import * as THREE from 'three';
import { Kit, PartBuilder } from './geo.js';
import { bodyMaterial, outlineMaterial } from './shading.js';

const O = new THREE.Object3D(), C = new THREE.Color();
export class Fx {
  constructor(style, scene) {
    this.style = style; this.scene = scene; const k = new Kit(style), pal = style.fighters, one = (fn) => { const b = new PartBuilder(style); fn(b); return b.build(); };
    const bits = one((b) => b.add(null, style.id === 'kleister' ? k.hardbox(.17, .22, .015) : style.id === 'knete' ? k.blob(.15, .15, .15, { su: 8, sv: 6 }) : k.hardbox(.03, .03, .22), '#ffffff', { glow: style.id === 'sperrstunde' ? 1.5 : 0 }));
    const parcel = one((b) => { b.add(null, k.box(.34, .28, .34), pal.kalle.second); b.add(null, k.box(.35, .07, .35), '#fff6d8'); });
    const bottle = one((b) => { b.add(null, k.cyl(.07, .07, .26, 10), '#8a5a2c'); b.add(null, k.cyl(.03, .07, .12, 10), '#8a5a2c', { p: [0, .19, 0] }); b.add(null, k.cyl(.035, .035, .03, 8), '#ffd84a', { p: [0, .27, 0] }); b.add(null, k.cyl(.073, .073, .1, 10), '#ffd84a'); });
    this.pools = { bits: this.pool(bits, 90, true), parcel: this.pool(parcel, 14), bottle: this.pool(bottle, 14) };
    this.rings = [0, 1, 2].map(() => { const g = one((b) => b.add(null, new THREE.TorusGeometry(1, .05, 6, 40), pal.raya.second, { r: [90, 0, 0], glow: 1, still: true })); const m = new THREE.Mesh(g, bodyMaterial(style.id)); m.visible = false; m.age = 9; scene.add(m); return m; });
    this.board = new THREE.Group(); const bg = one((b) => { b.add(null, k.box(2.1, 2.7, .16), '#fff6e2'); b.add(null, k.box(2.25, .16, .24), pal.hotte.main, { p: [0, 1.35, 0] }); b.add(null, k.box(2.25, .16, .24), pal.hotte.main, { p: [0, -1.35, 0] }); for (const x of [-1, 1]) b.add(null, k.box(.14, 2.8, .24), pal.hotte.main, { p: [x * 1.08, 0, 0] }); });
    const bm = new THREE.Mesh(bg, bodyMaterial(style.id)); bm.castShadow = true; this.board.add(bm); if (style.outline) this.board.add(new THREE.Mesh(bg, outlineMaterial(style, .028)));
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 660; const g = cv.getContext('2d'), f = { kleister: '"Dela Gothic One"', sperrstunde: '"Grenze Gotisch"', knete: 'Chango' }[style.id];
    g.fillStyle = '#fff6e2'; g.fillRect(0, 0, 512, 660); g.fillStyle = '#2a1f45'; g.textAlign = 'center'; const T = (t, y, s) => { g.font = `${style.id === 'sperrstunde' ? 700 : 400} ${s}px ${f}`; const w = g.measureText(t).width; if (w > 460) g.font = `${style.id === 'sperrstunde' ? 700 : 400} ${s * 460 / w}px ${f}`; g.fillText(t, 256, y); }; T('HAUSORDNUNG', 100, 70); T('§1', 290, 170); T('RUHE!', 470, 150); g.fillRect(60, 530, 392, 10); g.fillRect(60, 565, 300, 10); g.fillRect(60, 600, 350, 10);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; for (const s of [1, -1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 2.5), style.id === 'kleister' ? new THREE.MeshBasicMaterial({ map: tx }) : new THREE.MeshStandardMaterial({ map: tx, roughness: .8 })); pl.position.z = s * .11; if (s < 0) pl.rotation.y = Math.PI; this.board.add(pl); } this.board.visible = false; this.board.age = 9; scene.add(this.board);
  }
  pool(geo, n, tint) { const m = new THREE.InstancedMesh(geo, bodyMaterial(this.style.id), n); m.frustumCulled = false; m.castShadow = true; const a = Array.from({ length: n }, () => ({ life: 0 })); O.scale.setScalar(.0001); O.position.set(0, -9, 0); O.updateMatrix(); for (let i = 0; i < n; i++) { m.setMatrixAt(i, O.matrix); if (tint) m.setColorAt(i, C.set('#fff')); } this.scene.add(m); return { m, a, i: 0 }; }
  emit(name, n, p, v, spread, { life = 1.1, colors, g = 9, s = 1 } = {}) { const P = this.pools[name]; for (let q = 0; q < n; q++) { const i = P.i++ % P.a.length, r = () => Math.random() - .5; P.a[i] = { life, max: life, g, s: s * (.7 + Math.random() * .6), p: new THREE.Vector3(p.x + r() * .2, p.y + r() * .3, p.z + r() * .2), v: new THREE.Vector3(v.x + r() * spread, v.y + r() * spread * .8 + spread * .25, v.z + r() * spread), r: [r() * 6, r() * 6, r() * 6], w: [r() * 14, r() * 14, r() * 14] }; if (colors) { P.m.setColorAt(i, C.set(colors[q % colors.length])); P.m.instanceColor.needsUpdate = true; } } }
  hit(p, dir, id) { const c = this.style.fighters[id]; this.emit('bits', this.style.id === 'sperrstunde' ? 26 : 18, p, { x: dir.x * 2.5, y: 1.6, z: dir.z * 2.5 }, this.style.id === 'sperrstunde' ? 9 : 5, { colors: this.style.id === 'sperrstunde' ? ['#ffd48a', '#ff9a3c'] : [c.main, c.second, c.accent, '#fff6e2'], life: this.style.id === 'sperrstunde' ? .5 : 1.1 }); }
  special(id, p, dir) {
    if (id === 'hotte') { this.board.age = 0; this.board.visible = true; this.board.position.set(p.x + dir.x * 1.7, 6, p.z + dir.z * 1.7); this.board.ry = Math.sin(dir.x) * .35; }
    if (id === 'raya') this.rings.forEach((r, i) => { r.age = -i * .22; r.position.set(p.x, .25 + i * .25, p.z); });
    if (id === 'kalle') this.emit('parcel', 12, { x: p.x, y: 1.6, z: p.z }, { x: dir.x * 3.4, y: 3.6, z: dir.z * 3 }, 6.5, { life: 1.9, s: 1.05 });
    if (id === 'moni') { this.emit('bottle', 12, { x: p.x + dir.x * .6, y: 1.4, z: p.z }, { x: dir.x * 2.6, y: 5.6, z: 0 }, 3.6, { life: 1.9, s: 1.15 }); this.emit('bits', 40, { x: p.x + dir.x * .7, y: 1.2, z: p.z }, { x: dir.x * 1.6, y: 6.5, z: 0 }, 3, { colors: ['#fff6e2', '#ffe9a8'], life: 1.4 }); }
  }
  clear() { for (const k in this.pools) this.pools[k].a.forEach((q) => { if (q.life > 0) q.life = 1e-6; }); this.rings.forEach((r) => { r.age = 9; r.visible = false; }); this.board.age = 9; this.board.visible = false; this.update(0.001); }
  update(dt) {
    for (const k in this.pools) { const { m, a } = this.pools[k]; let ch = false; a.forEach((q, i) => { if (q.life <= 0) return; ch = true; q.life -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .08) { q.p.y = .08; q.v.multiplyScalar(.45); q.v.y = Math.abs(q.v.y); } q.r = q.r.map((x, j) => x + q.w[j] * dt); O.position.copy(q.p); O.rotation.set(...q.r); O.scale.setScalar(q.life <= 0 ? .0001 : q.s * Math.min(1, q.life / (q.max * .3))); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); if (ch) m.instanceMatrix.needsUpdate = true; }
    for (const r of this.rings) if (r.age < 1.2) { r.age += dt; r.visible = r.age > 0 && r.age < 1.2; const s = .3 + Math.max(0, r.age) * 3.4; r.scale.set(s, 1.6, s); }
    const b = this.board; if (b.age < 2.2) { b.age += dt; const t = b.age; b.position.y = t < .22 ? 6 - (t / .22) ** 2 * 4.5 : 1.42 + Math.abs(Math.sin((t - .22) * 13)) * .3 * Math.exp(-(t - .22) * 5); b.rotation.set(0, b.ry || 0, t > .22 ? Math.sin(t * 20) * .05 * Math.exp(-(t - .22) * 5) : 0); b.scale.setScalar(t > 1.9 ? Math.max(.001, (2.2 - t) / .3) : 1); b.visible = t < 2.2; }
  }
}
