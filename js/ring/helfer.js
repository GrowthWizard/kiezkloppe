// Publikum zum Anfassen: Wer am Rand steht, bekommt ein eigenes Skelett und greift wirklich zu.
// wach   hebt die Hände, sobald jemand nahe kommt
// fang   fängt auf und stößt zurück in den Kreis
// halt   zwei Leute halten jemanden an den Armen fest
// reich  hält eine Flasche hin
// heim   geht zurück an den Platz und wird wieder Teil der Menge
import * as THREE from 'three';
import { buildBody } from './model.js';
import { guestMaterials, uni } from './ink.js';
import { Solver, pose, mix, gait, NP } from './motion.js';
import { POSES, mixK } from './crowd.js';
import { teil } from './super.js';
const V = THREE.Vector3, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (t) => t * t * (3 - 2 * t), MAX = 12;
const HALTUNG = {
  wach: pose({ hip: [0, -.05, -.02], ch: [0, 6, 0], hL: [.24, .02, .62], hR: [-.24, .02, .62], eL: [.7, -1, 0], eR: [-.7, -1, 0], fL: [.13, 0, .10, 10, 0], fR: [-.13, 0, -.12, -14, 0], roll: [70, 70] }),
  fang: pose({ hip: [0, -.10, -.03], ch: [0, 14, 0], hd: [0, -4, 0], hL: [.22, .05, .72], hR: [-.22, .05, .72], eL: [.8, -1, 0], eR: [-.8, -1, 0], fL: [.13, 0, .20, 8, 0], fR: [-.14, 0, -.20, -18, 10], roll: [70, 70] }),
  stoss: pose({ hip: [0, -.12, .18], ch: [0, 26, 0], hr: [0, 10, 0], hd: [0, -12, 0], hL: [.18, .10, .98], hR: [-.18, .10, .98], eL: [.8, -1, 0], eR: [-.8, -1, 0], fL: [.12, 0, .30, 6, 0], fR: [-.13, 0, -.26, -14, 34], roll: [70, 70] }),
  halt: pose({ hip: [0, -.09, 0], ch: [0, 6, 0], hd: [0, -4, 0], hL: [.24, -.18, .60], hR: [-.24, -.18, .60], eL: [.7, -1, -.2], eR: [-.7, -1, -.2], fL: [.17, 0, .12, 14, 0], fR: [-.17, 0, -.14, -20, 0], roll: [20, 20] }),
  reich: pose({ hip: [0, -.04, .05], ch: [22, 10, 0], hL: [.34, -.62, .25], hR: [-.10, .02, .92], eR: [-.8, -1, 0], fL: [.13, 0, .02, 10, 0], fR: [-.12, 0, .14, -10, 0], roll: [0, -60] }),
};
const TANZ = [pose({ hip: [.07, -.04, 0], hr: [12, 0, -6], ch: [-10, 4, 6], hd: [0, -4, 8], hL: [.30, .62, .22], hR: [-.30, .58, .34], eL: [1, -.4, 0], eR: [-1, -.4, 0], fL: [.13, 0, .05, 10, 0], fR: [-.13, 0, -.05, -10, 0] }), pose({ hip: [-.07, -.04, 0], hr: [-12, 0, 6], ch: [10, 4, -6], hd: [0, -4, -8], hL: [.42, .48, .30], hR: [-.20, .70, .28], eL: [1, -.4, 0], eR: [-1, -.4, 0], fL: [.13, 0, .05, 10, 0], fR: [-.13, 0, -.05, -10, 0] })];
// Höchstes Tempo in Metern pro Sekunde. Auffangen und Festhalten muss sofort gehen, alles andere wird gelaufen
const TEMPO = { fang: 99, halt: 99, tanz: 4.0, heim: 2.5 };
class Gast {
  constructor(model, near) { this.model = model; this.near = near; this.body = buildBody(model); this.so = new Solver(this.body, model.h.sole); this.root = new THREE.Group(); this.root.add(this.body.root); this.cur = new Float32Array(NP); this.tmp = new Float32Array(NP); this.a = new Float32Array(NP); this.p = new V(); this.v = new V(); this.g = {}; }
  nimm(s) {
    this.s = s; s.rig = this; const m = this.mats = guestMaterials(s.tint, this.near); this.body.mesh.material.dispose(); this.body.line.material.dispose(); this.body.mesh.material = m.body; this.body.line.material = m.line; this.root.scale.set(s.sx, s.sy, s.sx); this.p.set(s.x, s.y0, s.z); this.v.set(0, 0, 0); this.yaw = s.yaw; this.k = 0; this.t = 0; this.stoss = 0; this.frei = 0; this.keys = POSES[s.pose].map((o) => pose(o)); this.root.visible = true; this.so.lastHead = null; for (const d of 'LR') { this.so.aim[d] = null; this.so.bend[d] = 0; }
  }
}
export function makeHelfer(crowd) {
  const group = new THREE.Group(), pool = [], live = [], T = new V(), Tw = new V(), inv = new THREE.Matrix4();
  const hole = (s, mode) => { if (s.rig) { if (['wach', 'heim'].includes(s.rig.mode) || mode !== 'wach') { s.rig.mode = mode; s.rig.t = 0; } return s.rig; } if (live.length >= MAX && mode === 'wach') return null; let g = pool.find((q) => !q.s && q.model === s.model); if (!g) { g = new Gast(s.model, crowd.u.uNear); pool.push(g); group.add(g.root); } g.nimm(s); g.mode = mode; live.push(g); crowd.show(s, false); return g; };
  const weg = (g) => { live.splice(live.indexOf(g), 1); crowd.show(g.s, true); g.s.rig = null; g.s = null; g.f = null; g.root.visible = false; if (g.fahne) g.fahne.visible = false; };
  const vorn = crowd.spots.filter((s) => s.front), um = (p) => vorn.map((s) => [Math.hypot(s.x - p.x, s.z - p.z), s]).sort((a, b) => a[0] - b[0]), frei = (s) => !s.rig || (['wach', 'heim', 'reich'].includes(s.rig.mode) && Math.hypot(s.rig.p.x - s.x, s.rig.p.z - s.z) < .7);
  const api = {
    group, live,
    // Drei Leute legen die Hände an und stoßen gleich zurück
    fange(f, n) { const p = f.p.clone().addScaledVector(n, .6); let i = 0; for (const [d, s] of um(p)) { if (i >= 3 || d > 1.5) break; if (!frei(s)) continue; const g = hole(s, 'fang'); g.f = f; g.nx = n.x; g.nz = n.z; g.seite = i ? Math.sign(wrap(s.a - Math.atan2(n.x, n.z))) || 1 : 0; i++; } return i > 0; },
    // Links und rechts packt je jemand einen Arm
    halte(f, n) { const an = Math.atan2(n.x, n.z), p = f.p.clone().addScaledVector(n, .6), l = um(p).filter(([d, s]) => d < 1.9 && frei(s)).map(([d, s]) => [d, s, wrap(s.a - an)]), a = l.find((q) => q[2] < 0), b = l.find((q) => q[2] >= 0); if (!a || !b) return false; for (const [q, seite] of [[a, -1], [b, 1]]) { const g = hole(q[1], 'halt'); g.f = f; g.nx = n.x; g.nz = n.z; g.seite = seite; } return true; },
    reiche(s, f) { if (!frei(s)) return; const g = s.rig?.mode === 'reich' ? s.rig : hole(s, 'reich'); if (g) { g.f = f; g.frei = .5; } },
    // Nachbarn aus der ersten Reihe für die Polonäse, der Reihe nach
    tanze(n) { const a = Math.random() * 6.283, l = vorn.filter((s) => frei(s) && !s.prop).map((s) => [Math.abs(wrap(s.a - a)), s]).sort((x, y) => x[0] - y[0]).slice(0, n), out = []; for (const [, s] of l) { const g = hole(s, 'tanz'); if (g) { g.f = null; g.zx = s.x; g.zz = s.z; g.zy = s.yaw; g.takt = 0; g.reihe = out.length; g.nx = g.nz = undefined; g.fahne ??= group.add(teil('w_fahne')).children.at(-1); g.fahne.visible = true; out.push(g); } } return out; },
    leeren() { for (const g of [...live]) weg(g); },
    update(dt, list) {
      const R = crowd.R, e = crowd.u.uEx.value;
      for (const f of list) { const r = Math.hypot(f.p.x, f.p.z); if (r < R - 1.15 || f.weg) continue; let i = 0; for (const [d, s] of um(f.p)) { if (i++ >= 3 || d > 1.45) break; if (!s.rig || (s.rig.mode === 'heim' && frei(s))) { const g = hole(s, 'wach'); if (g) g.f = f; } } }
      for (const g of [...live]) {
        const s = g.s, f = g.f || list[0]; g.t += dt; let want = null, tx = s.x, tz = s.z, ty = s.yaw, k = 1, stark = .12;
        const r = Math.hypot(f.p.x, f.p.z), da = Math.hypot(f.p.x - s.x, f.p.z - s.z), clip = f.clip?.n;
        if (g.mode === 'wach') { ty = Math.atan2(f.p.x - s.x, f.p.z - s.z); want = HALTUNG.wach; if (da > 1.7 || r < R - 1.4) { g.mode = 'heim'; g.t = 0; } }
        else if (g.mode === 'reich') { ty = Math.atan2(f.p.x - s.x, f.p.z - s.z); want = HALTUNG.reich; stark = .1; g.frei -= dt; if (g.frei < 0 || !s.prop?.has) { g.mode = 'heim'; g.t = 0; } }
        else if (g.mode === 'fang') {
          if (clip === 'fang') { g.stoss = 0; want = HALTUNG.fang; const nx = g.nx, nz = g.nz, q = g.seite, tief = q ? .60 : .66, quer = q * .46; tx = f.p.x + nx * tief + nz * quer; tz = f.p.z + nz * tief - nx * quer; stark = .06; } else { g.stoss += dt; want = HALTUNG.stoss; tx = g.p.x; tz = g.p.z; stark = .05; if (g.stoss > .34) { g.mode = 'heim'; g.t = 0; } } ty = Math.atan2(-g.nx, -g.nz) - g.seite * .35;
        } else if (g.mode === 'halt') { want = HALTUNG.halt; const nx = g.nx, nz = g.nz; tx = f.p.x + nx * .30 + nz * g.seite * .56; tz = f.p.z + nz * .30 - nx * g.seite * .56; ty = Math.atan2(-nx, -nz) - g.seite * .85; stark = .09; if (clip !== 'gehalten') { g.mode = 'heim'; g.t = 0; } }
        else if (g.mode === 'tanz') { tx = g.zx; tz = g.zz; ty = g.zy; stark = .13; want = mix(new Float32Array(NP), TANZ[0], TANZ[1], .5 + .5 * Math.sin((g.takt + g.reihe * .5) * Math.PI)); }
        const fern = Math.hypot(tx - g.p.x, tz - g.p.z), geht = (g.mode === 'heim' || g.mode === 'tanz') && fern > .4; if (geht) ty = Math.atan2(tx - g.p.x, tz - g.p.z);
        if (g.mode === 'heim') { k = 0; want = null; if (g.fahne?.visible && fern > .5) { k = 1; want = mix(new Float32Array(NP), TANZ[0], TANZ[1], .5 + .5 * Math.sin(g.t * 5)); } if (g.t > .45 && g.k < .03 && fern < .04 && Math.abs(wrap(ty - g.yaw)) < .12) { weg(g); continue; } }
        // Platz wechseln, Füße laufen mit
        const ox = g.p.x, oz = g.p.z, q = 1 - Math.exp(-dt / (g.mode === 'heim' ? .16 : stark)); { const m = Math.min(q, (TEMPO[g.mode] || 2.6) * dt / Math.max(fern, .001)); g.p.x += (tx - g.p.x) * m; g.p.z += (tz - g.p.z) * m; } g.p.y += ((Math.hypot(g.p.x, g.p.z) < R + .5 ? s.y0 - s.y : s.y0) - g.p.y) * q; g.yaw += wrap(ty - g.yaw) * (1 - Math.exp(-dt * 11)); const vx = (g.p.x - ox) / Math.max(dt, .001), vz = (g.p.z - oz) / Math.max(dt, .001); g.v.x += (vx - g.v.x) * .35; g.v.z += (vz - g.v.z) * .35;
        // Grundhaltung aus der Menge, darüber die Aufgabe
        g.k += (k - g.k) * (1 - Math.exp(-dt / (g.mode === 'heim' ? .13 : .07))); if (want) mix(g.a, g.t <= dt * 1.5 && g.k < .2 ? want : g.a, want, 1 - Math.exp(-dt / .07)); mix(g.tmp, g.keys[0], g.keys[1], mixK(s.mv, e)); const p = mix(g.cur, g.tmp, g.a, ease(Math.min(1, g.k))); const [ph, sp] = s.mv; p[0] += Math.sin(uni.uTime.value * sp + ph) * .012;
        const c = Math.cos(g.yaw), sn = Math.sin(g.yaw); if (g.v.x * g.v.x + g.v.z * g.v.z > .03 || g.g.w > .02) gait(p, g.g, g.v.x * c - g.v.z * sn, g.v.x * sn + g.v.z * c, dt, g.so.S);
        g.root.position.copy(g.p); g.root.rotation.y = g.yaw; g.root.updateMatrixWorld(true); inv.copy(g.root.matrixWorld).invert(); g.mats.u.uDim.value += ((g.mode === 'heim' ? .55 : .22) - g.mats.u.uDim.value) * Math.min(1, dt * 7);
        // Hände wirklich an den Körper legen
        const fb = f.body.bones; for (const d of 'LR') {
          const sg = d === 'L' ? 1 : -1; let w = 0, bend = 0;
          if (g.mode === 'fang' || (g.mode === 'wach' && da < .98)) { fb.chest.getWorldPosition(T); const nx = g.nx ?? (f.p.x / (r || 1)), nz = g.nz ?? (f.p.z / (r || 1)), rx = Math.cos(g.yaw), rz = -Math.sin(g.yaw); T.y += .10 + (g.seite ? -.10 : 0); T.x += nx * .17 + rx * sg * .13; T.z += nz * .17 + rz * sg * .13; w = g.mode === 'wach' ? Math.min(1, (.98 - da) * 5) : g.stoss ? Math.max(0, 1 - g.stoss / .16) : 1; bend = 62; }
          else if (g.mode === 'halt') { const arm = fb.handL.getWorldPosition(Tw).distanceTo(g.p) < fb.handR.getWorldPosition(T).distanceTo(g.p) ? 'L' : 'R', oben = (d === 'L') === (g.seite > 0); fb[(oben ? 'arm' : 'fore') + arm].getWorldPosition(T); fb[(oben ? 'fore' : 'hand') + arm].getWorldPosition(Tw); T.lerp(Tw, oben ? .55 : .62); w = 1; }
          const A = g.so.aim[d]; if (w > 0) { T.applyMatrix4(inv); const back = T.clone().sub(g.body.J['arm' + d]).normalize().multiplyScalar(g.mode === 'halt' ? .085 : .03); T.sub(back); if (!A) g.so.aim[d] = { p: T.clone(), w: 0 }; else A.p.lerp(T, Math.min(1, dt * 30)); } if (g.so.aim[d]) g.so.aim[d].w += (w - g.so.aim[d].w) * (1 - Math.exp(-dt / .05)); g.so.bend[d] += (bend * (g.mode === 'fang' || g.mode === 'wach' ? g.k : 0) - g.so.bend[d]) * Math.min(1, dt * 14);
        }
        g.so.solve(p); g.root.updateMatrixWorld(true); g.so.swing(dt);
        // Regenbogenfahne: sitzt in der rechten Faust und schwenkt im Takt
        if (g.fahne?.visible) { const F = g.fahne, u = uni.uTime.value * 6.6 + (g.reihe || 0) * 1.6; g.body.bones.handR.getWorldPosition(F.position); F.rotation.set(.10 + Math.cos(u) * .08, g.yaw + Math.PI, Math.sin(u) * .34, 'YXZ'); F.scale.setScalar(1.05); }
      }
    },
  };
  return api;
}
