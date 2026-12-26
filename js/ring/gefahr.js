// Arenagefahren: Schrippenregen am Leopoldplatz, Zug unter der Warschauer Brücke.
// Beide treffen alle gleich, kündigen sich an und haben einen Ausweg. Allein durch eine Gefahr geht niemand k. o.
import * as THREE from 'three';
import { teil } from './super.js';
const V = THREE.Vector3, T2 = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a), weich = (k) => k * k * (3 - 2 * k);
// Alle Stellschrauben: Sekunden bis zur ersten und zwischen zwei Gefahren, Zahl der Schrippen, Windstärke, Können der Computergegner
export const TAKT = { erste: [16, 24], pause: [28, 42] }, REGEN = { zahl: 14, abstand: .24, vorlauf: 2.4, schatten: 1.1, fall: .72, hoehe: 3.2, pow: 2.2 }, WIND = { warnung: 2.4, dauer: 2.1, tempo: 5.2, pow: 2.6 }, KI = .62;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function makeGefahr(w) {
  const group = new THREE.Group(), api = { group, get laeuft() { return G?.art || ''; }, get warte() { return warte; } }; let G = null, warte = rnd(...TAKT.erste);
  const stehen = () => w.list.filter((f) => !f.raus && !f.weg), klang = (n, v, o) => w.klang?.(n, v, o);
  const START = {
    // Tauben fliegen über den Platz und lassen Schrippen fallen. Der Schatten zeigt, wohin
    leo() {
      const a = rnd(0, T2), s = new V(Math.sin(a), 0, Math.cos(a)), q = new V(s.z, 0, -s.x), scheibe = new THREE.CircleGeometry(.44, 28).rotateX(-Math.PI / 2), rand = new THREE.RingGeometry(.44, .52, 28).rotateX(-Math.PI / 2), VOR = 8.5; let t = 0, gurr = 0;
      const fleck = (g, farbe, y) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.y = y; m.renderOrder = 2; m.visible = false; group.add(m); return m; };
      const l = Array.from({ length: REGEN.zahl }, (_, i) => {
        const G_ = teil('taube', false), fl = [1, -1].map((d) => { const h = new THREE.Group(); h.add(teil('fluegel', false)); h.position.set(.05 * d, .03, 0); if (d < 0) h.rotation.y = Math.PI; G_.add(h); return h; }), br = teil('schrippe'); G_.visible = br.visible = false; br.scale.setScalar(1.7); group.add(G_, br);
        return { i, G_, fl, br, sch: fleck(scheibe, '#1d1433', .015), ri: fleck(rand, '#e8452f', .017), quer: rnd(-4, 4), h: REGEN.hoehe + rnd(0, .5), T: REGEN.vorlauf + i * REGEN.abstand, ph: rnd(0, 6), ziel: null, liegt: 0, v: null, hit: new Set(), ki: new Map() };
      });
      w.durchsage?.('Leopoldplatz', 'Schrippenregen!', 'Weg von den Schatten oder blocken.', '#e8452f'); klang('flattern', .9); w.cheer(.3);
      const plane = (b) => { const da = stehen(), f = b.i % 5 < 3 && da.length ? da[b.i % da.length] : null, p = b.ziel = new V(); if (f) p.set(f.p.x + f.v.x * .35 + rnd(-.4, .4), 0, f.p.z + f.v.z * .35 + rnd(-.4, .4)); else { const c = rnd(0, T2), r = Math.sqrt(Math.random()) * (w.R - .5); p.set(Math.sin(c) * r, 0, Math.cos(c) * r); } const r = Math.hypot(p.x, p.z), m = w.R - .4; if (r > m) p.multiplyScalar(m / r); for (const o of [b.sch, b.ri]) { o.position.x = p.x; o.position.z = p.z; } };
      return {
        u(dt) {
          t += dt; if (t > 1.4 && !gurr) { gurr = 1; klang('guru', .7); } if (t > 3.6 && gurr === 1) { gurr = 2; klang('flattern', .7); }
          for (const b of l) {
            const ab = b.T - REGEN.fall, u = t - ab; if (!b.ziel && t > b.T - 1.5) plane(b);
            // Taube: kommt von außen, schwenkt auf ihr Ziel ein, steigt danach weg
            b.G_.visible = Math.abs(u) < 1.75; if (b.G_.visible) { const k = b.ziel ? weich(cl((t - b.T + 1.5) / (1.5 - REGEN.fall))) : 0, zq = b.ziel ? b.ziel.dot(q) : 0, zs = b.ziel ? b.ziel.dot(s) : 0, x = b.quer + (zq - b.quer) * k, y = zs * k + VOR * u; b.G_.position.set(q.x * x + s.x * y, b.h + Math.max(0, u) ** 2 * 1.3 + Math.max(0, -u) * .35 + Math.sin(t * 8 + b.ph) * .05, q.z * x + s.z * y); b.G_.rotation.y = a; const f = Math.sin(t * 32 + b.ph) * .85; b.fl[0].rotation.z = f; b.fl[1].rotation.z = f; b.G_.scale.setScalar(1.6 * cl((1.75 - Math.abs(u)) * 5, .001)); }
            const k = cl((t - b.T + REGEN.schatten) / REGEN.schatten), da = !!b.ziel && t > b.T - REGEN.schatten && !b.liegt && !b.v; b.sch.visible = b.ri.visible = da; if (da) { b.sch.material.opacity = .18 + .42 * k; b.ri.material.opacity = .95; b.sch.scale.setScalar(.35 + .65 * k); b.ri.scale.setScalar(1.7 - .7 * k); }
            if (b.weg || !b.G_.visible && u < 0) continue; b.br.visible = true; const p = b.br.position;
            if (u < 0) { p.copy(b.G_.position); p.y -= .19; b.br.rotation.set(0, a + Math.PI / 2, 0); continue; }
            if (b.liegt) { b.liegt += dt; const e = cl((b.liegt - 1.7) / .3); b.br.scale.setScalar(1.7 * (1 - e) + .001); if (e >= 1) { b.weg = true; b.br.visible = false; } continue; }
            b.br.rotation.x += dt * 9; b.br.rotation.z += dt * 6;
            if (b.v) { b.v.y -= 11 * dt; p.addScaledVector(b.v, dt); if (p.y < .11) { p.y = .11; b.liegt = .001; b.br.rotation.set(0, b.br.rotation.y, 0); } continue; }
            p.set(b.ziel.x, .11 + (b.h - .3) * (1 - (u / REGEN.fall) ** 2), b.ziel.z);
            if (!w.ende) for (const o of stehen()) { const h = p.y - o.y; if (b.v || o.floor || h < .7 || h > 1.75 || Math.hypot(o.p.x - p.x, o.p.z - p.z) > .44) continue; const c = rnd(0, T2); b.v = new V(Math.sin(c) * 1.6, 2.2, Math.cos(c) * 1.6); if (o.blocking) { o.gain(.10); w.fx('klein', o.p, 1.8, 'DICHT!'); } else w.wucht(null, o, s.x, s.z, { pow: REGEN.pow, clip: 'taumeln', wort: 'SCHRIPPE!', hoch: 1.6, blocken: false }); }
            if (!b.v && u >= REGEN.fall) { p.y = .11; b.v = new V(s.x * .9, 1.7, s.z * .9); klang('schrippe', .45, { p }); w.fx('krume', p, .1); }
          }
          return t < l.at(-1).T + 2.6;
        },
        ki(f) { for (const b of l) { const n = b.T - t; if (!b.ziel || b.v || b.liegt || n < 0 || n > .85) continue; const dx = f.p.x - b.ziel.x, dz = f.p.z - b.ziel.z, d = Math.hypot(dx, dz); if (d > .8) continue; if (!b.ki.has(f)) b.ki.set(f, Math.random() < KI); if (!b.ki.get(f)) continue; const r = Math.hypot(f.p.x, f.p.z) || 1, aus = r > w.R - 1.2 ? .8 : 0; f.in.x = (d > .05 ? dx / d : s.x) - f.p.x / r * aus; f.in.z = (d > .05 ? dz / d : s.z) - f.p.z / r * aus; f.in.run = true; f.in.block = false; return; } },
        end() { for (const b of l) { group.remove(b.G_, b.br, b.sch, b.ri); b.sch.material.dispose(); b.ri.material.dispose(); } scheibe.dispose(); rand.dispose(); },
      };
    },
    // Signal rot, Zug kommt, der Fahrtwind reißt alle mit, die nicht blocken
    bruecke() {
      const P = w.platz(), Z = P.zug, seite = Math.random() < .5 ? 1 : -1, lauf = Math.random() < .5 ? 1 : -1, d = new V(-seite * .42, 0, lauf).normalize(), q = new V(d.z, 0, -d.x), ab = WIND.warnung; let t = 0, welle = false, stufe = 0; const gut = new Map();
      const M = new THREE.Matrix4(), rot = new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), d), dreh = new THREE.Quaternion(), eul = new THREE.Euler(), pos = new V(), gr = new V();
      const striche = new THREE.InstancedMesh(new THREE.BoxGeometry(.022, .022, 1), new THREE.MeshBasicMaterial({ color: '#fff1d2', transparent: true, opacity: 0, depthWrite: false }), calm ? 18 : 48), blatt = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .23), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), calm ? 8 : 22), S = Array.from({ length: 48 }, () => [Math.random(), rnd(-6, 6), rnd(.15, 2.9), rnd(.8, 2.2), rnd(.8, 1.25)]);
      for (let i = 0; i < blatt.count; i++) blatt.setColorAt(i, new THREE.Color(['#fff1d2', '#ffd23f', '#e0568a', '#7fe3ff'][i % 4])); for (const o of [striche, blatt]) { o.frustumCulled = false; o.visible = false; group.add(o); }
      Z.visible = false; P.signal(true); w.durchsage?.('Warschauer Brücke', 'Zug fährt durch!', 'Blocken heißt festhalten.', '#5a2f86'); klang('gleisgong', .8); w.cheer(.25);
      return {
        u(dt) {
          t += dt; const u = t - ab, k = weich(cl(u / .22)) * (1 - weich(cl((u - WIND.dauer + .6) / .6))); if (t > .75 && stufe < 1) { stufe = 1; klang('horn', .75); } if (t > ab - 1.3 && stufe < 2) { stufe = 2; klang('zug', 1); }
          w.licht?.(u < 0 ? (calm ? .5 : .5 - .5 * Math.cos(t * T2 * 1.1)) : Math.max(0, .5 - u * 2)); if (u > -1.3) w.shake((calm ? 0 : 1) * (u < 0 ? (1.3 + u) * .18 : k * .55));
          // Der Zug rast am Kreis vorbei, die Spitze ist mit dem Wind auf Höhe des Rings
          Z.visible = u > -1.2 && u < 2.4; Z.position.set(seite * 14, 0, lauf * (-16 + u * 40)); Z.rotation.y = lauf > 0 ? 0 : Math.PI;
          for (const o of [striche, blatt]) o.visible = k > .01; if (k > .01) { striche.material.opacity = .62 * k; for (let i = 0; i < striche.count; i++) { const [a, b, h, l, v] = S[i], x = ((a + u * v * 1.5) % 1) * 20 - 10; pos.copy(d).multiplyScalar(x).addScaledVector(q, b).setY(h); M.compose(pos, rot, gr.set(1, 1, l)); striche.setMatrixAt(i, M); } striche.instanceMatrix.needsUpdate = true; for (let i = 0; i < blatt.count; i++) { const [a, b, h, , v] = S[47 - i], x = ((a + u * v * .8) % 1) * 18 - 9; pos.copy(d).multiplyScalar(x).addScaledVector(q, b).setY(h * .8 + Math.sin(u * 9 + i) * .2); dreh.setFromEuler(eul.set(u * 11 * v + i, u * 8 + i * 2, i)); M.compose(pos, dreh, gr.setScalar(Math.min(1, k * 2))); blatt.setMatrixAt(i, M); } blatt.instanceMatrix.needsUpdate = true; }
          if (w.ende) return u < 2.6;
          if (u > 0 && !welle) { welle = true; w.cheer(.5); for (const f of stehen()) { if (f.floor || f.held) continue; w.ruettel?.(f, .8); if (f.blocking) { f.gain(.15); w.fx('klein', f.p, 1.7, 'STEHT!'); } else if (w.wucht(null, f, d.x, d.z, { pow: WIND.pow, clip: 'taumeln', blocken: false, still: true })) w.fx('wort', f.p, 1.8, 'HUIII!'); } }
          if (k > 0) for (const f of stehen()) { if (f.held || f.clip?.bound || ['fang', 'gehalten', 'schubs'].includes(f.clip?.n)) continue; const fest = f.blocking ? .08 : f.unhaltbar ? .3 : f.floor ? .35 : 1, luft = f.y > .02, kraft = (luft ? 11 : 4.6 * WIND.tempo) * k * fest * dt; f.kv.x += d.x * kraft; f.kv.z += d.z * kraft; }
          return u < 2.6;
        },
        ki(f) { if (!gut.has(f)) gut.set(f, Math.random() < KI ? rnd(ab - .9, ab - .15) : 99); if (t < gut.get(f) || t > ab + WIND.dauer) return; f.ai.go = false; f.ai.t = Math.max(f.ai.t, .3); f.in.x = f.in.z = 0; f.in.run = false; f.in.block = true; },
        end() { Z.visible = false; P.signal(false); w.licht?.(0); for (const o of [striche, blatt]) { group.remove(o); o.geometry.dispose(); o.material.dispose(); o.dispose(); } },
      };
    },
  };
  api.starte = () => { if (G) return; const P = w.platz?.(); if (!P || !START[P.id]) return; G = START[P.id](); G.art = P.id; G.platz = P; };
  api.leeren = () => { G?.end(); G = null; warte = rnd(...TAKT.erste); };
  // Computergegner weichen aus oder halten sich fest, aber nicht immer
  api.ki = (f) => { if (G && !f.held && !f.raus) G.ki(f); };
  api.update = (dt) => {
    if (G && G.platz !== w.platz()) api.leeren(); if (G) { if (G.u(dt) === false) { G.end(); G = null; warte = rnd(...TAKT.pause); } return; }
    if (w.ende || !w.gefahren?.()) return; warte -= dt; if (warte < 0 && !w.spot && !w.sup.run.length) api.starte();
  };
  return api;
}
