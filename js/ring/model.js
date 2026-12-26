// Lädt die gebackenen Figuren (tools/bake.py) als ein Mesh mit 22 Knochen.
import * as THREE from 'three';
import { inkMaterial, lineMaterial } from './ink.js';
const cache = new Map();
export function loadModel(name) {
  if (!cache.has(name)) cache.set(name, fetch(`models/${name}.bin`).then((r) => { if (!r.ok) throw new Error(`models/${name}.bin fehlt`); return r.arrayBuffer(); }).then((b) => {
    const hl = new DataView(b).getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, hl))); let o = 8 + hl; const n = h.n;
    const take = (T, c) => { const a = new T(b, o, c); o += a.byteLength; return a; }, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, n * 3), 3));
    const nn = take(Int8Array, n * 4); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => nn[(i / 3 | 0) * 4 + i % 3] / 127), 3));
    g.setAttribute('aPat', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => nn[i * 4 + 3]), 1)); g.setAttribute('aCol', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4, true));
    g.setAttribute('aLine', new THREE.BufferAttribute(take(Uint8Array, n), 1, true)); o += (4 - n % 4) % 4; g.setIndex(new THREE.BufferAttribute(take(Uint32Array, h.t * 3), 1)); return { h, g };
  }));
  return cache.get(name);
}
export function buildBody({ h, g }) {
  const J = {}; for (const k in h.joints) J[k] = new THREE.Vector3(...h.joints[k]);
  const list = h.bones.map((n) => { const b = new THREE.Bone(); b.name = n; return b; }), root = new THREE.Group();
  h.bones.forEach((n, i) => { const p = h.parent[i]; list[i].position.copy(J[n]); if (p >= 0) { list[i].position.sub(J[h.bones[p]]); list[p].add(list[i]); } else root.add(list[i]); });
  root.updateMatrixWorld(true); const sk = new THREE.Skeleton(list), mesh = new THREE.SkinnedMesh(g, inkMaterial()), line = new THREE.SkinnedMesh(g, lineMaterial());
  for (const m of [mesh, line]) { m.frustumCulled = false; root.add(m); m.bind(sk, new THREE.Matrix4()); } mesh.castShadow = mesh.receiveShadow = true;
  return { root, mesh, line, bones: Object.fromEntries(h.bones.map((n, i) => [n, list[i]])), J };
}
