// Christopher Street Day: Alle 17 bis 27 Sekunden zieht eine Polonäse durch den Ring. Wer im Weg steht, tanzt mit.
import * as THREE from 'three';
const T2 = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), RUFE = ['POLONÄSE!', 'ALLE MITMACHEN!', 'HÄNDE HOCH!'], MIT = ['TANZ MIT!', 'KOMM SCHATZI!', 'GLITZER!'];
export function makeTanz(w) {
  let uhr = rnd(11, 16), L = null; const R = w.R;
  // Der Weg: rein, einmal rum und dort wieder raus, wo sie hergekommen sind. So ist es nicht weit bis zum eigenen Platz. u läuft in Metern
  const LANG = 20, weg = (u, a0, dreh) => { const k = Math.min(1, Math.max(0, u / LANG)), r = R - .1 - (R - 2.35) * Math.sin(Math.PI * k) ** .55, a = a0 + dreh * k * T2; return [Math.sin(a) * r, Math.cos(a) * r]; };
  return {
    get laeuft() { return !!L; },
    starte() { const l = w.helfer.tanze(5); if (!l.length) return; const dreh = Math.random() < .5 ? 1 : -1; L = { l, a0: l[0].s.a, dreh, t: 0, hit: new Map() }; w.fx('gross', { x: Math.sin(L.a0) * (R - .8), y: 0, z: Math.cos(L.a0) * (R - .8) }, 2.3, RUFE[Math.random() * 3 | 0]); w.cheer(.9); },
    update(dt) {
      if (!L) { if (w.platz?.()?.id !== 'csd' || w.ende || w.gefahren?.() === false || w.ruhig || w.gefahr?.laeuft) return; if ((uhr -= dt) < 0) { uhr = rnd(17, 27); this.starte(); } return; }
      L.t += dt; let da = 0;
      L.l.forEach((g, i) => { if (g.mode !== 'tanz') return; const u = L.t * 2.9 - i * .78, [x, z] = weg(u, L.a0, L.dreh), [x2, z2] = weg(u + .2, L.a0, L.dreh); if (u > LANG) { g.mode = 'heim'; g.t = 0; return; } da++; if (u < -Math.hypot(x - g.s.x, z - g.s.z)) return; g.zx = x; g.zz = z; g.takt = L.t * 2.1; g.reihe = i; if (Math.hypot(x2 - x, z2 - z) > .01) g.zy = Math.atan2(x2 - x, z2 - z);
        if (u > 1.2) for (const f of w.list) { if (f.raus || f.weg || f.held || f.floor || f.y > .5 || L.t - (L.hit.get(f) ?? -9) < 4.5) continue; const dx = f.p.x - g.p.x, dz = f.p.z - g.p.z, d = Math.hypot(dx, dz) || 1; if (d < .78) { L.hit.set(f, L.t); if (w.wucht(null, f, dx / d * .3, dz / d * .3, { pow: .4, clip: 'tanzen', still: true, extra: -7 })) w.fx('klein', f.p, 1.9, MIT[Math.random() * 3 | 0]); } } });
      if (!da) L = null;
    },
    leeren() { L = null; uhr = rnd(11, 16); },
  };
}
