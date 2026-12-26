// Licht und Renderer-Einstellungen pro Stil
import * as THREE from 'three';
export function applyRenderer(r, style) {
  r.toneMapping = style.id === 'sperrstunde' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  r.toneMappingExposure = 1.15;
}
export function addLights(scene, style, kind = 'studio', size = 7) {
  const sun = (c, i, p, r) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); const s = l.shadow.camera; s.left = -size; s.right = size; s.top = size; s.bottom = -size * .6; s.near = 1; s.far = 40; l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = r; scene.add(l, l.target); return l; };
  if (style.id === 'kleister') { scene.add(new THREE.HemisphereLight('#ffffff', '#8f86c9', .8)); sun('#ffffff', 2.9, [-5, 9, 8], 1); }
  else if (style.id === 'sperrstunde') {
    scene.add(new THREE.HemisphereLight('#7f9fd0', '#4a3d38', kind === 'studio' ? 2.4 : 1.25));
    sun('#ffc27a', kind === 'studio' ? 5.2 : 3.4, [-5, 7, 9], 2); const rim = new THREE.DirectionalLight('#6fd0e0', kind === 'studio' ? 4 : 2.2); rim.position.set(6, 5, -7); scene.add(rim);
  } else { scene.add(new THREE.HemisphereLight('#fff6e6', '#d9b79a', 1.75)); sun('#fff0d6', 2.0, [-5, 9, 6], 5); const f = new THREE.DirectionalLight('#cfe4ff', .5); f.position.set(6, 3, 4); scene.add(f); }
}
