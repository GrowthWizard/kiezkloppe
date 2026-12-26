// Waffen: Zuschauer halten sie hin oder werfen sie in den Ring. Jede hat eigene Wucht, Reichweite, Haltbarkeit und eine eigene Gemeinheit.
import * as THREE from 'three';
const V = THREE.Vector3, T2 = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
// wucht = Faktor auf den Flaschenschlag, weit = Zusatzreichweite, haelt = Treffer bis sie hin ist, art = was danach passiert
export const WAFFEN = {
  flasche: { name: 'Glasflasche', wucht: 1, weit: 0, haelt: 1, wort: 'KLIRR!', tipp: 'Einmal, aber richtig.' },
  lauch: { teil: 'w_lauch', name: 'Bio-Lauch', wucht: .72, weit: .15, haelt: 4, wort: 'LAUCH!', tipp: 'Hält vier Schellen aus. Regional.' },
  spiess: { teil: 'w_spiess', name: 'Dönerspieß', wucht: 1.05, weit: .32, haelt: 2, wort: 'MIT SCHARF!', tipp: 'Lang, heiß, zwei Treffer. Brennt nach.', art: 'scharf' },
  poempel: { teil: 'w_poempel', name: 'Pömpel', wucht: .62, weit: .05, haelt: 1, wort: 'PLOPP!', tipp: 'Bleibt im Gesicht kleben. Dann sieht man nichts.', art: 'klebt' },
  ampel: { teil: 'w_ampel', name: 'Ampelmännchen', wucht: 1.2, weit: .26, haelt: 2, wort: 'ROT!', tipp: 'Schwer. Beim ersten Treffer ist Rot, da bleibt man stehen.', art: 'rot' },
  futter: { teil: 'w_futter', name: 'Taubenfutter', wucht: .55, weit: 0, haelt: 1, wort: 'GURRR!', tipp: 'Klingt harmlos. Ist es nicht.', art: 'tauben' },
  fahne: { teil: 'w_fahne', name: 'Regenbogenfahne', wucht: .6, weit: .30, haelt: 3, wort: 'HAPPY PRIDE!', tipp: 'Wen sie trifft, der tanzt.', art: 'tanzen' },
};
// Was es wo gibt: der Ort bestimmt, was die Leute dabeihaben
export const VORRAT = { leo: ['flasche', 'lauch', 'spiess', 'futter', 'poempel'], bruecke: ['flasche', 'ampel', 'spiess', 'futter', 'poempel'], csd: ['fahne', 'fahne', 'flasche', 'poempel', 'lauch', 'ampel'] };
export function makeWaffen(w, teil, mats) {
  const group = new THREE.Group(), liegt = [], hal = new Map(), zieh = () => { const l = VORRAT[w.platz?.()?.id] || VORRAT.leo; return l[Math.random() * l.length | 0]; }; let uhr = rnd(5, 8);
  const bau = (n) => { if (n !== 'flasche') return teil(WAFFEN[n].teil); const G = new THREE.Group(); G.add(new THREE.Mesh(w.bottle, mats[0]), new THREE.Mesh(w.bottle, mats[1])); G.children[0].castShadow = true; return G; };
  // hinlegen: v fehlt = einfach fallen lassen
  const leg = (n, p, v = new V(rnd(-1, 1), 1.6, rnd(-1, 1)), rest = WAFFEN[n].haelt) => { const o = bau(n), m = new THREE.Mesh(new THREE.RingGeometry(.34, .42, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, depthWrite: false })); o.position.copy(p); group.add(o, m); m.visible = false; const q = { n, o, m, v, t: 0, ruht: false, rest }; liegt.push(q); return q; };
  const fort = (q) => { group.remove(q.o, q.m); q.m.geometry.dispose(); q.m.material.dispose(); liegt.splice(liegt.indexOf(q), 1); };
  return {
    group, liegt, bau, leg,
    nah: (x, z, r = 1.15) => { let b = null, d = r; for (const q of liegt) { if (!q.ruht && q.o.position.y > .9) continue; const e = Math.hypot(q.o.position.x - x, q.o.position.z - z); if (e < d) { d = e; b = q; } } return b; },
    nimm(q) { fort(q); return q; },
    // Jemand aus dem Publikum wirft etwas rein
    regen(n = zieh()) { const a = rnd(0, T2), p = new V(Math.sin(a) * (w.R + .7), 2.1, Math.cos(a) * (w.R + .7)), z = rnd(0, w.R * .55), b = rnd(0, T2), T = 1.0, v = new V((Math.sin(b) * z - p.x) / T, 3.6, (Math.cos(b) * z - p.z) / T); return leg(n, p, v); },
    zieh,
    update(dt, mitWurf = true) {
      if (mitWurf && !w.ende && (uhr -= dt) < 0) { uhr = rnd(9, 15); if (liegt.length < 3) { const q = this.regen(); w.fx('wort', q.o.position.clone().setY(0), 2.6, 'FANG!'); } }
      for (const q of [...liegt]) { q.t += dt; if (!q.ruht) { q.v.y -= 9 * dt; q.o.position.addScaledVector(q.v, dt); q.o.rotation.x += dt * 9; q.o.rotation.z += dt * 4; const r = Math.hypot(q.o.position.x, q.o.position.z); if (q.v.y < 0 && r > w.R - .3) { q.o.position.x *= (w.R - .3) / r; q.o.position.z *= (w.R - .3) / r; } if (q.o.position.y < .10) { q.o.position.y = .10; if (q.v.y < -2.2) { q.v.y *= -.35; q.v.x *= .5; q.v.z *= .5; } else { q.ruht = true; q.t = 0; q.o.rotation.set(0, rnd(0, T2), Math.PI / 2 - .05, 'YXZ'); q.m.visible = true; } } } else { q.m.position.set(q.o.position.x, .02, q.o.position.z); const k = 1 + Math.sin(q.t * 6) * .12; q.m.scale.set(k, 1, k); q.m.material.opacity = .55 + .4 * Math.sin(q.t * 6); if (q.t > 16) { const e = 1 - (q.t - 16) / .4; q.o.scale.setScalar(Math.max(.001, e)); if (e <= 0) fort(q); } } }
      // Zuschauer mit Waffe in der Hand: Flaschen zeichnet das Publikum selbst, alles andere hängt hier
      for (const h of w.crowd.holders) { let q = hal.get(h); if (!h.art || (h.has && q && !q.war)) { h.art = zieh(); if (q) { group.remove(q.o); q = null; } } if (!q) { q = { o: h.art === 'flasche' ? null : bau(h.art), war: h.has, art: h.art }; if (q.o) { q.o.matrixAutoUpdate = false; group.add(q.o); } hal.set(h, q); } q.war = h.has; if (q.o) { q.o.visible = h.has && !!h.q; if (h.q) { q.o.matrix.copy(h.q); q.o.matrixWorldNeedsUpdate = true; } } }
    },
    leeren() { for (const q of [...liegt]) fort(q); uhr = rnd(5, 8); },
  };
}
