// Bühne der Charakterauswahl: hinter den Figuren hängen gerissene Plakatstreifen, für jede mitspielende Person einer.
// Eigene Szene mit eigener Kamera. Solange die Auswahl offen ist, wird nur sie gezeichnet, der Kampfplatz ruht.
import * as THREE from 'three';
import { CAST, ensemble } from './fight.js';
import { STANCE, MOVES, NP, HIEB, sample, schlag, mix } from './motion.js';
import { uni } from './ink.js';
const V = THREE.Vector3, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, zu = (a, b, k, dt) => a + (b - a) * (calm ? 1 : 1 - Math.exp(-dt * k));
const lager = new Map(); export const hole = (id) => { if (!lager.has(id)) lager.set(id, ensemble(id)); return lager.get(id); };
const FARBWERT = (hex) => { const c = new THREE.Color(hex).convertLinearToSRGB(); return new V(c.r, c.g, c.b); };
const WAND = { vertexShader: 'void main() { gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `
uniform vec4 uS[4]; uniform vec3 uC[4]; uniform vec2 uR; uniform float uP; uniform float uB;
float h(float n) { return fract(sin(n) * 43758.5453); } float ns(float x) { float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)) * 2. - 1.; }
float punkt(vec2 p, float s, float k) { vec2 q = mat2(.866, -.5, .5, .866) * p / s; return smoothstep(k + .05, k - .05, length(fract(q) - .5)); }
void main() {
  vec2 p = vec2(gl_FragCoord.x / uP, uR.y - gl_FragCoord.y / uP); float t = p.y / uR.y; vec3 c = mix(vec3(.114, .078, .20), vec3(.17, .115, .30), t); c = mix(c, vec3(.235, .16, .40), punkt(p, 11., .46 * smoothstep(.35, 1.1, t)));
  for (int i = 0; i < 4; i++) { vec4 s = uS[i]; if (s.w < .01) continue; float n = float(i) * 37., x = p.x - s.x - (uB - p.y) * .13, l = x < 0. ? 1. : 0., r = s.y + ns(p.y * .045 + n + l * 9.) * 6. + ns(p.y * .21 + n + l * 5.) * 2.5, d = r - abs(x);
    if (d < 0.) { c *= 1. - .45 * smoothstep(-16., 0., d - 3.) * step(0., x); continue; }
    vec3 f = uC[i]; float glanz = 1. - smoothstep(0., uR.y * .62, length((p - vec2(s.x + (uB - p.y) * .13, uB - uR.y * .38)) * vec2(1.25, 1.))); vec3 q = mix(f * .60, min(f * 1.12 + .05, 1.), glanz * (.55 + .45 * s.z)); q = mix(q, f * .40, punkt(p, 13., .54 * smoothstep(uB - uR.y * .30, uR.y * 1.02, p.y)) * .85); q = mix(q, min(f * 1.3 + .16, 1.), punkt(p, 13., .34 * smoothstep(uR.y * .42, 0., p.y)) * .6);
    float rand = 5. + ns(p.y * .13 + n * 2. + l * 3.) * 3.; if (d < rand) q = vec3(1., .945, .824); c = q; }
  gl_FragColor = vec4(c, 1.); }` };
export function makeBuehne(r, licht) {
  const scene = new THREE.Scene(), kam = new THREE.PerspectiveCamera(22, 1, .1, 60), el = document.querySelector('#buehne'), U = { uS: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uC: { value: Array.from({ length: 4 }, () => new V()) }, uR: { value: new THREE.Vector2() }, uP: { value: 1 }, uB: { value: 0 } };
  for (const l of licht) { const o = l.clone(); if (o.isDirectionalLight) { o.castShadow = false; o.intensity = 2.7; o.position.set(-2.5, 5, 5); } else o.intensity = 1.1; scene.add(o); }
  const wand = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...WAND, uniforms: U, depthTest: false, depthWrite: false })); wand.frustumCulled = false; wand.renderOrder = -10; scene.add(wand);
  // Vier Standplätze: Ring auf dem Boden, Schattenfleck, Figur
  const flach = (a, b, farbe, o = 1) => { const m = new THREE.Mesh(a ? new THREE.RingGeometry(a, b, 56).rotateX(-Math.PI / 2) : new THREE.CircleGeometry(b, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: o, depthWrite: false })); return m; };
  const P = Array.from({ length: 4 }, (_, i) => { const g = new THREE.Group(), rand = flach(.60, .69, '#1d1433'), ring = flach(.61, .675, '#fff1d2'), fleck = flach(0, .50, '#1d1433', .38); rand.scale.setScalar(1.03); rand.position.y = .004; ring.position.y = .008; fleck.position.y = .012; const wer = new THREE.Group(); g.add(rand, ring, fleck, wer); g.visible = false; scene.add(g); return { i, g, rand, ring, fleck, wer, e: null, id: '', x: 0, b: 0, k: 0, an: 0, auf: 0, clip: null, t: 0, br: i, p: new Float32Array(NP), von: new Float32Array(NP), neu: false, farbe: new V() }; });
  const api = { scene, kam, offen: 0, tags: [] }; let zeit = 0, soll = [];
  const spiele = (q, n) => { if (!MOVES[n] || !q.e) return; q.von.set(q.p); q.clip = n; q.t = 0; };
  // liste: [{ id, farbe, aktiv, bereit }] in Platzreihenfolge
  api.setze = (liste) => {
    soll = liste; liste.forEach((l, i) => { const q = P[i]; if (q.id !== l.id) { q.id = l.id; q.farbeZiel = FARBWERT(l.farbe); q.ringfarbe = l.farbe; hole(l.id).then((e) => { if (q.id !== l.id) return; for (const o of P) if (o !== q && o.e === e) { o.e = null; o.wer.clear(); } q.wer.clear(); q.e = e; q.clip = null; q.p.set(STANCE[CAST[l.id].stance]); e.g.position.set(0, e.sole + .012, 0); e.g.rotation.y = l.id === 'boyz' ? .62 : .30; e.g.visible = true; q.wer.add(e.g); q.auf = 0; q.wartet = .22; }); } else if (l.bereit && !q.bereit) spiele(q, 'jubel'); q.bereit = l.bereit; });
    for (let i = liste.length; i < 4; i++) if (P[i].id) { P[i].id = ''; P[i].e = null; P[i].wer.clear(); }
  };
  api.schritt = (dt) => {
    zeit += dt; const w = innerWidth, h = innerHeight, b = el.getBoundingClientRect(), n = Math.max(1, soll.length), eng = b.width < 560, d2 = Math.tan(kam.fov * Math.PI / 360) * 2, welt = 2.02 / .86 * h / Math.max(200, b.height), dist = welt / d2, cy = b.top + b.height * .475, mpp = welt / h;
    kam.aspect = w / h; kam.position.set(0, 1.42, dist); kam.lookAt(0, .92, 0); kam.setViewOffset(w, h, w / 2 - (b.left + b.width / 2), h / 2 - cy, w, h); U.uR.value.set(w, h); U.uP.value = r.getPixelRatio(); U.uB.value = b.bottom - b.height * .08;
    // Breite der Streifen: wer gerade wählt, bekommt am meisten Platz
    const teile = soll.map((l) => (l.aktiv ? 1.55 : 1)), sum = teile.reduce((a, q) => a + q, 0) || 1, breit = Math.min(b.width * (n === 1 ? .74 : 1.02), n === 1 ? b.height * .82 : 1e9); let x = -breit / 2; api.tags.length = 0;
    P.forEach((q, i) => {
      const l = soll[i], da = l ? 1 : 0, bw = l ? breit * teile[i] / sum : 0, zx = l ? x + bw / 2 : breit / 2 + 40; x += bw; if (l && q.k < .02) { q.x = zx; q.farbe.copy(q.farbeZiel); } q.x = zu(q.x, zx, 11, dt); q.b = zu(q.b, bw / 2 - (n > 1 ? 7 : 0), 11, dt); q.k = zu(q.k, da, 12, dt); q.an = zu(q.an, l?.aktiv ? 1 : 0, 10, dt); if (q.farbeZiel) q.farbe.lerp(q.farbeZiel, calm ? 1 : 1 - Math.exp(-dt * 13));
      U.uS.value[i].set(b.left + b.width / 2 + q.x, Math.max(0, q.b * q.k), q.an, q.k); U.uC.value[i].copy(q.farbe); q.g.visible = !!l && !!q.e; if (!q.g.visible) return;
      // Figur: poppt beim Wechsel von unten hoch, zeigt dann kurz ihren Schlag
      const klein = n === 1 ? 1 : n === 2 ? .80 + .16 * q.an : n === 3 ? .66 + .22 * q.an : .56 + .24 * q.an, f = klein * (eng && n > 2 ? .8 : 1); q.g.position.set(q.x * mpp, 0, -.6 * (1 - q.an) * (n > 1 ? 1 : 0)); q.auf = zu(q.auf, 1, 13, dt); q.wer.position.y = -.16 * (1 - q.auf); q.g.scale.setScalar(f * (.93 + .07 * q.auf)); q.ring.material.color.set(l.bereit ? '#ffc02e' : '#fff1d2'); const rs = n > 2 ? .78 : 1; q.ring.scale.setScalar(rs * (1 + (l.aktiv && !calm ? .02 * Math.sin(zeit * 4) : 0))); q.rand.scale.setScalar(rs * 1.03); q.fleck.scale.setScalar(rs);
      if (q.wartet > 0 && (q.wartet -= dt) <= 0 && !calm) spiele(q, CAST[l.id].j);
      const st = STANCE[CAST[l.id].stance], p = q.p; q.br += dt * 2.2; if (q.clip) { const M = MOVES[q.clip]; q.t += dt * .85; if (M.hit) schlag(q.clip, st, q.t, p, HIEB[l.id]); else sample(M.keys, st, q.t, p); if (q.t < .09) mix(p, q.von, p, q.t / .09); if (q.t >= M.dur) q.clip = null; } else { p.set(st); const a = Math.sin(q.br); p[1] += a * .006; p[7] += a * 1.4; p[13] += a * .018; p[16] += a * .022; p[0] += Math.sin(q.br * .45) * .014; p[9] += Math.sin(q.br * .3) * 5; }
      q.e.g.rotation.y = (l.id === 'boyz' ? .62 : .30) + (calm ? 0 : Math.sin(zeit * .5 + i) * .10) + p[42] * Math.PI / 180; q.e.stell(q.e.mit.length && !q.clip ? null : p, zeit); q.e.so.swing(dt); for (const o of q.e.mit) o.so.swing(dt);
      api.tags.push({ i, x: b.left + b.width / 2 + q.x, y: cy });
    });
    kam.updateProjectionMatrix();
  };
  api.zeichne = () => { const a = uni.uHazeK.value, c = uni.uCut.value; uni.uHazeK.value = 0; uni.uCut.value = .4; r.render(scene, kam); uni.uHazeK.value = a; uni.uCut.value = c; };
  api.lage = () => P.filter((q, i) => soll[i]).map((q) => ({ x: q.x, b: q.b }));
  return api;
}
