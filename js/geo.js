// Geometrie-Baukasten: Teile mit Vertexfarben, die zu einem einzigen Mesh verschmolzen werden.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D2R = Math.PI / 180;
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Kit {
  constructor(style) { this.style = style; [this.su, this.sv] = style.seg; this.ls = style.limbSeg; }
  // Superellipsoid: n=2 Kugel, hohe n fast ein Quader. top/bot verjüngen.
  blob(w, h, d, { n = 2.4, top = 1, bot = 1, lean = 0, su = this.su, sv = this.sv } = {}) {
    const g = new THREE.SphereGeometry(1, su, sv), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, -1 / n);
      x *= k; y *= k; z *= k;
      const t = (y + 1) / 2, s = bot + (top - bot) * t;
      p.setXYZ(i, x * s * w / 2, y * h / 2, z * s * d / 2 + lean * t);
    }
    return g;
  }
  // Verjüngte Kapsel, hängt vom Ursprung nach -y
  limb(r1, r2, len, seg = this.ls) {
    const pts = [], c = this.style.flat ? 2 : 5;
    for (let i = 0; i <= c; i++) { const a = -Math.PI / 2 + (i / c) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r2), -len + Math.sin(a) * r2)); }
    for (let i = 0; i <= c; i++) { const a = (i / c) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r1), Math.sin(a) * r1)); }
    return new THREE.LatheGeometry(pts, seg);
  }
  box(w, h, d) {
    if (this.style.noise) return this.blob(w * 1.04, h * 1.04, d * 1.04, { n: 9, su: 20, sv: 12 });
    const g = new THREE.BoxGeometry(w, h, d); g.userData.hard = true; return g;
  }
  hardbox(w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.userData.hard = true; return g; }
  cyl(rt, rb, h, seg = this.style.flat ? 8 : 20, open = false) { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open); g.userData.hard = true; return g; }
  torus(r, t, a = Math.PI * 2) { return new THREE.TorusGeometry(r, t, this.style.flat ? 5 : 8, this.style.flat ? 12 : 28, a); }
  // Dach mit Giebel, First entlang z
  gable(w, h, d) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.userData.hard = true; return g;
  }
  // Rundbogenfläche mit Tiefe
  arch(w, h, d) {
    const r = w / 2, s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: this.style.flat ? 5 : 12 }); g.userData.hard = true; return g;
  }
  fan(r0, r1, a0, a1, t = .012) {
    const s = new THREE.Shape(), k = 4, P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
    s.moveTo(...P(r0, a0)); for (let i = 0; i <= k; i++) s.lineTo(...P(r1, a0 + (a1 - a0) * i / k)); s.lineTo(...P(r0, a1));
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.userData.hard = true; return g;
  }
}

function smoothByPosition(g) {
  const p = g.attributes.position, idx = g.index.array, acc = new Map(), key = (i) => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
  const keys = Array.from({ length: p.count }, (_, i) => key(i));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(p, idx[i]); b.fromBufferAttribute(p, idx[i + 1]); c.fromBufferAttribute(p, idx[i + 2]);
    b.sub(a); c.sub(a); b.cross(c);
    for (let k = 0; k < 3; k++) { const q = keys[idx[i + k]]; const v = acc.get(q) || new THREE.Vector3(); v.add(b); acc.set(q, v); }
  }
  acc.forEach((v) => v.normalize());
  const out = new Float32Array(p.count * 3);
  keys.forEach((q, i) => { const v = acc.get(q); if (v) v.toArray(out, i * 3); });
  return out;
}

export class PartBuilder {
  constructor(style, bones = null) { this.style = style; this.bones = bones; this.list = []; this.seed = 1; }
  // bone: Name im Skelett (bei Arenen null). o: { p, r (Grad), s, glow }
  add(bone, g, color, o = {}) {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const { p = [0, 0, 0], r = [0, 0, 0], s = 1, glow = 0 } = o, sc = Array.isArray(s) ? s : [s, s, s];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D2R, r[1] * D2R, r[2] * D2R)), new THREE.Vector3(...sc)));
    if (sc[0] * sc[1] * sc[2] < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; }
    const P = g.attributes.position, n = P.count, hard = g.userData.hard;
    if (this.style.noise && !o.still) { // Knete: leicht verbeult
      g.computeBoundingSphere(); const amp = Math.min(.05, g.boundingSphere.radius * .045) * (o.lump ?? 1), f = 2.2 / Math.max(.12, g.boundingSphere.radius), q = this.seed * 1.7;
      for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, x + amp * Math.sin(y * f + q) * Math.cos(z * f * .8), y + amp * Math.sin(z * f + q * 2) * Math.cos(x * f * .9), z + amp * Math.sin(x * f + q * 3) * Math.cos(y * f * .7)); }
    }
    const sm = smoothByPosition(g);
    if (hard) g.computeVertexNormals(); else g.setAttribute('normal', new THREE.BufferAttribute(sm.slice(), 3));
    g.setAttribute('aOut', new THREE.BufferAttribute(sm, 3));
    const col = new THREE.Color(color);
    // kleine Farbschwankung pro Teil nimmt den Plastik-Look
    const j = 1 + (hash(this.seed++) - .5) * (this.style.flat ? .1 : .04);
    const C = new Float32Array(n * 3), G = new Float32Array(n).fill(glow);
    for (let i = 0; i < n; i++) { C[i * 3] = col.r * j; C[i * 3 + 1] = col.g * j; C[i * 3 + 2] = col.b * j; }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(G, 1));
    g.deleteAttribute('uv');
    if (this.bones) {
      const b = this.bones[bone]; if (!b) throw new Error('Unbekannter Knochen: ' + bone);
      g.translate(...b.world);
      const I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { I[i * 4] = b.index; W[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    }
    this.list.push(g); return this;
  }
  build() { const g = mergeGeometries(this.list); this.list.forEach((x) => x.dispose()); this.list = []; g.computeBoundingSphere(); return g; }
}
