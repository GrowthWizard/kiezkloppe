// Gemeinsames Skelett für alle Figuren. Posen sind reine Winkeltabellen (Grad),
// deshalb laufen dieselben Animationen in jedem Stil und mit jedem Körperbau.
import * as THREE from 'three';
import { bodyMaterial, outlineMaterial } from './shading.js';

const D2R = Math.PI / 180;
export const BONES = [
  ['hips', null], ['spine', 'hips'], ['chest', 'spine'], ['neck', 'chest'], ['head', 'neck'],
  ['armL', 'chest'], ['foreL', 'armL'], ['handL', 'foreL'], ['armR', 'chest'], ['foreR', 'armR'], ['handR', 'foreR'],
  ['legL', 'hips'], ['shinL', 'legL'], ['footL', 'shinL'], ['legR', 'hips'], ['shinR', 'legR'], ['footR', 'shinR'], ['swing', 'hips'],
];

export function layout(D) {
  const pos = {
    hips: [0, D.legU + D.legL + D.sole, 0], spine: [0, D.torso * .12, 0], chest: [0, D.torso * .42, 0], neck: [0, D.torso * .46, D.neckZ || 0], head: [0, D.neck, 0],
    armL: [D.shoulder, D.torso * .34, 0], foreL: [0, -D.armU, 0], handL: [0, -D.armL, 0], armR: [-D.shoulder, D.torso * .34, 0], foreR: [0, -D.armU, 0], handR: [0, -D.armL, 0],
    legL: [D.hip, 0, 0], shinL: [0, -D.legU, 0], footL: [0, -D.legL, 0], legR: [-D.hip, 0, 0], shinR: [0, -D.legU, 0], footR: [0, -D.legL, 0], swing: [D.hip * 1.5, 0, 0],
  };
  const out = {};
  BONES.forEach(([n, par], index) => { const w = par ? out[par].world.map((v, i) => v + pos[n][i]) : pos[n].slice(); out[n] = { index, parent: par, local: pos[n], world: w }; });
  return out;
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();
const ease = (t) => t * t * (3 - 2 * t);

export class Fighter {
  constructor(style, def, geometry, bones, D, { shadow = true } = {}) {
    this.style = style; this.def = def; this.D = D; this.group = new THREE.Group(); this.inner = new THREE.Group(); this.group.add(this.inner);
    this.bones = {}; const arr = [];
    for (const [n, par] of BONES) { const b = new THREE.Bone(); b.name = n; b.position.set(...bones[n].local); arr.push(b); this.bones[n] = b; if (par) this.bones[par].add(b); }
    this.inner.add(this.bones.hips); this.inner.scale.setScalar(style.prop.scale);
    this.group.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(arr);
    this.mesh = new THREE.SkinnedMesh(geometry, bodyMaterial(style.id)); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = shadow;
    this.inner.add(this.mesh); this.mesh.bind(sk, new THREE.Matrix4());
    if (style.outline) { this.line = new THREE.SkinnedMesh(geometry, outlineMaterial(style)); this.line.frustumCulled = false; this.inner.add(this.line); this.line.bind(sk, new THREE.Matrix4()); }
    this.hipY = bones.hips.local[1]; this.state = 'idle'; this.t0 = 0; this.phase = Math.random() * 6; this.last = -1; this.lastTick = -1; this.fired = false; this.lift = 0;
    this.apply(this.sample('idle', 0), 1); this.ground();
  }
  play(state, now) { this.state = state; this.t0 = now; this.fired = false; }
  length(state) { const c = this.def.clips[state]; return c ? c[c.length - 1].t : 0; }
  // Liefert die Zielpose als {bone:[x,y,z]} plus _y (Hüfthöhe), _z (Vorstoß), _r (Drehung)
  sample(state, t) {
    const base = this.def.poses.idle;
    if (state === 'idle') {
      const p = {}; for (const k in base) p[k] = Array.isArray(base[k]) ? base[k].slice() : base[k];
      const sp = this.def.tempo || 1, s = Math.sin(t * 2.4 * sp + this.phase), c = Math.cos(t * 2.4 * sp + this.phase);
      const bump = (k, x, y = 0, z = 0) => { const a = (p[k] = p[k] || [0, 0, 0]); a[0] += x; a[1] += y; a[2] += z; };
      const A = this.def.groove || 1;
      bump('spine', 2 * s * A, 2.5 * c * A); bump('chest', 1.5 * s * A, 0, 1.2 * c * A); bump('head', -2.5 * s * A, 3 * c); bump('armL', 3 * c * A, 0, 1.5 * s); bump('armR', -2.5 * c * A, 0, -1.5 * s);
      bump('legL', -2.5 * s * A); bump('shinL', 5 * s * A); bump('legR', -2.5 * s * A); bump('shinR', 5 * s * A); bump('swing', 7 * c, 0, 7 * s);
      return p;
    }
    const clip = this.def.clips[state], len = this.length(state); t = Math.min(t, len);
    let i = 0; while (i < clip.length - 2 && t > clip[i + 1].t) i++;
    const a = clip[i], b = clip[i + 1], k = ease(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
    const A = { ...base, ...(this.def.poses[a.pose] || {}) }, B = { ...base, ...(this.def.poses[b.pose] || {}) }, out = {};
    for (const n of new Set([...Object.keys(A), ...Object.keys(B)])) {
      const x = A[n] ?? (n[0] === '_' ? 0 : [0, 0, 0]), y = B[n] ?? (n[0] === '_' ? 0 : [0, 0, 0]);
      out[n] = Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * k) : x + (y - x) * k;
    }
    return out;
  }
  apply(p, k) {
    for (const n in this.bones) { const r = p[n] || [0, 0, 0]; _e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R, 'YXZ'); _q.setFromEuler(_e); this.bones[n].quaternion.slerp(_q, k); }
    const L = (a, b) => a + (b - a) * k; this.inner.position.z = L(this.inner.position.z, p._z || 0); this.inner.rotation.y = L(this.inner.rotation.y, (p._r || 0) * D2R); this.lift = L(this.lift, p._y || 0);
  }
  // Tiefster Fuß steht immer auf dem Boden, egal welcher Körperbau
  ground() {
    const h = this.bones.hips; h.position.y = 0; h.updateMatrixWorld(true); this.inner.updateWorldMatrix(true, true); _m.copy(this.inner.matrixWorld).invert();
    let low = 1e9; for (const n of ['footL', 'footR']) for (const z of [-.3, 1]) { _v.set(0, -this.D.sole, this.D.foot * .7 * z).applyMatrix4(this.bones[n].matrixWorld).applyMatrix4(_m); low = Math.min(low, _v.y); }
    h.position.y = -low + this.lift; h.updateMatrixWorld(true);
  }
  update(now, onHit) {
    const fps = this.style.fps; const tick = fps ? Math.floor(now * fps) : now;
    if (fps && tick === this.lastTick) return; const dt = Math.min(.1, this.last < 0 ? 1 : now - this.last); this.lastTick = tick; this.last = now;
    let t = now - this.t0;
    if (this.state !== 'idle') {
      const hitAt = this.def.hit[this.state]; if (hitAt != null && !this.fired && t >= hitAt) { this.fired = true; onHit && onHit(this, this.state); }
      if (t > this.length(this.state)) { this.state = 'idle'; }
    }
    this.apply(this.sample(this.state, this.state === 'idle' ? now : t), this.state === 'idle' ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 26)); this.ground();
  }
  // Feste Pose für Vergleichsbilder
  freeze(state, t) { this.apply(this.sample(state, t), 1); this.ground(); }
  headTop() { return _v.setFromMatrixPosition(this.bones.head.matrixWorld).clone(); }
}
