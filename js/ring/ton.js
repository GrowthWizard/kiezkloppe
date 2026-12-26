// Mischpult: spielt die berechneten Klänge aus klang.js im Takt des Kampfs. Musik, Publikum und Effekte haben eigene Regler.
import { FASSUNGEN } from './klang.js';
import { MOVES } from './motion.js';
import { SUPER } from './super.js';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a);
export const STELLUNG = { an: 'Ton an', effekte: 'Ohne Musik', aus: 'Ton aus' };
const PEGEL = { musik: .34, publikum: .50, effekte: .80 };
// Wörter, die im Kampf aufploppen, haben einen festen Klang: [Name, Lautstärke, Tonhöhe]
const WORT = { 'NÜSCHT DA!': ['konter', .8], 'DICHT!': ['block', .75], 'OFFEN!': ['bruch', .9], 'DING!': ['klingel', .6], 'NICH MIT MIR!': ['konter', .8, .84], 'BIN RAUS!': ['stoff', .8], 'AB DAMIT!': ['schub', .9], 'WACKELT!': ['wackel', .7], 'KLOPFT AB!': ['klopf', 1], 'FEIERABEND!': ['ko', 1], 'NOCH NICH!': ['nein', .45], 'RUTSCH!': ['rutsch', .6], 'KLIRR!': ['schluessel', .8], 'RUHE!': ['brett', 1], 'KLING!': ['klingel', .75], 'RADWEG!': ['klingel', .6], 'PIZZA!': ['karton', .8], 'SUPPE!': ['karton', .8, .8], 'LIMO!': ['karton', .8, 1.3], ZACK: ['schelle', .85], 'KLATSCH!': ['schelle', 1, .85], BUMM: ['kick', 1], 'BASS!': ['kick', 1, .84], 'SCHRIPPE!': ['schrippe', .9], 'GURRR!': ['guru', .8], 3: ['tick', .7], 2: ['tick', .8, 1.12], 1: ['tick', .9, 1.33], 'ZISCHHH!': ['zisch', 1], 'STEHT!': ['block', .8], 'HUIII!': ['wuschtief', .8] };
const LACHER = new Set(['HUIII!', 'RUTSCH!', 'GURRR!', 'SUPPE!', 'NOCH NICH!', 'RUHE!']), TRITTE = new Set(['frontkick', 'round', 'spinkick', 'flykick', 'knie', 'tieftritt', 'schulter']), SCHELLEN = new Set(['schelle', 'rueckhand']);
// Klänge, die an einer Stelle der Bewegung hängen: [Sekunde, Name, Lautstärke, Tonhöhe]
const ZEIT = { huepf: [[.08, 'sprung', .5]], flykick: [[.08, 'sprung', .5]], griff: [[.08, 'stoff', .5]], klammer: [[0, 'stoff', .8]], klammer_h: [[0, 'stoff', .8]], greifen: [[.16, 'stoff', .35, 1.3]], aufstehen: [[.1, 'stoff', .35, .8]], umfallen: [[.36, 'fall', .55]], blocktreffer: [], platt: [[.05, 'fall', .8]], stoss: [[.05, 'wuschtief', .5]],
  wischen: [[.26, 'wisch', .9]], schluessel: [[.05, 'schluessel', .5], [.28, 'wuschtief', .7], [.75, 'wuschtief', .5, 1.2]], anordnen: [[.12, 'pfiff', .35]], vorfahrt: [[.18, 'rollen', .9]], rufen: [[.25, 'klingel', .5, .9], [.62, 'rollen', .8], [.96, 'rollen', .8, 1.1], [1.30, 'rollen', .8, .95]], auspacken: [[.46, 'wusch', .6], [.58, 'wusch', .6], [.71, 'wusch', .6], [.83, 'wusch', .6], [.96, 'wusch', .6], [1.08, 'wusch', .6]], faecher: [[.10, 'wusch', .6, 1.3], [.30, 'wusch', .6, 1.4], [.60, 'wusch', .9, 1.1]], nebel: [[0, 'puff', .5, 1.3], [.34, 'puff', .9]], korken: [[.17, 'plopp', .9], [.35, 'plopp', .9, 1.08], [.55, 'plopp', 1, .9]], schrippen: [[.05, 'karton', .4, 1.4], [.29, 'wusch', .7], [.59, 'wusch', .7], [.89, 'wusch', .7]], kasten: [[.15, 'schuetteln', .8], [1.12, 'wuschtief', .7]] };
const ABSTAND = { fall: .28, stoff: .12, schritt: .07, rums: .12, oh: 1.6, hurra: 2.2, lachen: 2.5, ruf: .9, klingel: .16, klick: .05 };
export function makeTon({ stellung = 'an', ort = 'leo', wo = () => 0, gemerkt = () => {} } = {}) {
  let ctx = null, B = null, sets = {}, uhr = {}, musik = null, menge = null, zuletzt = {}, stimmen = 0, rufT = 3, szene = 'pause'; const spur = new WeakMap(), api = { bereit: false, get stellung() { return stellung; }, get laeuft() { return ctx?.state === 'running'; }, get ctx() { return ctx; }, get stimmen() { return stimmen; } };
  // Klänge im Hintergrund berechnen. Das geht schon, bevor der Browser Ton erlaubt
  const nimm = ({ n, i, q, fertig }) => { if (fertig) { api.bereit = true; start(); return; } const puffer = (l) => { const b = new AudioBuffer({ length: l[0].length, numberOfChannels: l.length, sampleRate: q.sr }); l.forEach((c, k) => b.copyToChannel(c, k)); return b; }; (sets[n] ??= [])[i] = puffer(q.k); if (q.druck) sets[n].druck = puffer(q.druck); };
  api.laden = () => new Promise((ok) => { const w = new Worker(new URL('./klang.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => { nimm(e.data); if (e.data.fertig) { w.terminate(); ok(); } }; w.onerror = () => { w.terminate(); ok(); }; });
  const gain = (v, ...z) => { const g = ctx.createGain(); g.gain.value = v; for (const q of z) g.connect(q); return g; }, sanft = (p, v, t = .1) => { if (Math.abs((p.ziel ?? -9) - v) < .01 * Math.max(1, v)) return; p.ziel = v; p.setTargetAtTime(v, ctx.currentTime, t); };
  const hall = (s, k) => { const n = (s * ctx.sampleRate) | 0, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += (Math.random() * 2 - 1 - y) * k; d[i] = y * (1 - i / n) ** 3; } } return b; };
  // Verkabelung: Effekte, Publikum, Musik → Summe → Bremse, damit es nie übersteuert
  api.verkabeln = (c, ziel = c.destination) => {
    ctx = c; stimmen = 0; musik = menge = null; zuletzt = {}; uhr = {}; const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -5; limit.ratio.value = 20; limit.knee.value = 0; limit.attack.value = .002; limit.release.value = .12; limit.connect(gain(.86, ziel)); const komp = ctx.createDynamicsCompressor(); komp.threshold.value = -17; komp.ratio.value = 3; komp.knee.value = 12; komp.attack.value = .008; komp.release.value = .22; komp.connect(limit);
    B = { summe: gain(stellung === 'aus' ? 0 : 1, komp) }; B.raum = ctx.createConvolver(); B.raum.connect(B.summe); B.halle = gain(0, B.raum); B.effekte = gain(PEGEL.effekte, B.summe, B.halle); B.publikum = gain(PEGEL.publikum, B.summe, B.halle); B.dumpf = ctx.createBiquadFilter(); B.dumpf.type = 'lowpass'; B.dumpf.frequency.value = 15000; const bass = ctx.createBiquadFilter(); bass.type = 'lowshelf'; bass.frequency.value = 110; bass.gain.value = -4; B.dumpf.connect(bass); B.duck = gain(1, B.dumpf); bass.connect(B.musik = gain(stellung === 'an' ? PEGEL.musik : 0, B.summe)); for (const n of ['effekte', 'publikum', 'musik']) if (api.nur && api.nur !== n) B[n].disconnect(); api.ort(ort); start();
  };
  const schleife = (buf, ziel, wann) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(ziel); s.start(wann); return s; };
  function start() { if (!ctx || !api.bereit) return; if (!menge) { const leise = gain(0, B.publikum), laut = gain(0, B.publikum); schleife(sets.murmeln[0], leise, 0); schleife(sets.toben[0], laut, 0); menge = { leise, laut }; } stueck(); }
  function stueck() { // beide Spuren starten auf den Schlag gemeinsam, die zweite wird nur auf- und zugeblendet
    if (!sets[ort]?.[0] || musik?.ort === ort) return; const alt = musik, t = ctx.currentTime + .06; if (alt) { alt.aus.gain.setTargetAtTime(0, ctx.currentTime, .25); for (const s of alt.s) s.stop(ctx.currentTime + 1.6); } const aus = gain(1, B.duck), druck = gain(0, aus); musik = { ort, aus, druck, s: [schleife(sets[ort][0], aus, t), schleife(sets[ort].druck, druck, t)] };
  }
  // Erst nach einem Klick oder Tastendruck erlaubt der Browser Ton
  api.wecken = () => { if (stellung === 'aus') return; if (!ctx) { const A = globalThis.AudioContext; if (!A) return; api.verkabeln(new A({ latencyHint: 'interactive' })); } if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); };
  api.ruhe = (an) => { if (!ctx?.suspend) return; if (an) ctx.suspend().catch(() => {}); else if (stellung !== 'aus') ctx.resume().catch(() => {}); };
  api.stelle = (s) => { stellung = STELLUNG[s] ? s : 'an'; gemerkt(stellung); if (stellung !== 'aus') api.wecken(); if (B) { sanft(B.summe.gain, stellung === 'aus' ? 0 : 1, .04); sanft(B.musik.gain, stellung === 'an' ? PEGEL.musik : 0, .08); } };
  api.weiter = () => { const l = Object.keys(STELLUNG); api.stelle(l[(l.indexOf(stellung) + 1) % l.length]); };
  api.ort = (o) => { ort = o; if (!ctx) return; const bruecke = o === 'bruecke'; B.raum.buffer = hall(bruecke ? 1.7 : .45, bruecke ? .32 : .5); B.halle.gain.value = bruecke ? .34 : .10; if (api.bereit) stueck(); };
  api.spiel = (n, v = 1, { p = null, r = 1, warte = 0, kanal = 'effekte' } = {}) => {
    if (!B || !api.bereit || stellung === 'aus' || !sets[n]) return; const t = ctx.currentTime; if (t - (zuletzt[n] ?? -9) < (ABSTAND[n] ?? .035) || stimmen > 30) return; zuletzt[n] = t; const F = FASSUNGEN[n] || 1; let i = (Math.random() * F) | 0; if (F > 1 && i === uhr[n]) i = (i + 1) % F; uhr[n] = i;
    const s = ctx.createBufferSource(), g = ctx.createGain(), x = ctx.createStereoPanner(); s.buffer = sets[n][i]; s.playbackRate.value = r * rnd(.96, 1.04); g.gain.value = v * rnd(.92, 1.05); x.pan.value = p ? cl(wo(p) * .6, -.7, .7) : 0; s.connect(g).connect(x).connect(B[kanal]); stimmen++; s.onended = () => { stimmen--; x.disconnect(); }; s.start(t + warte);
  };
  const leute = (n, v = 1, o = {}) => api.spiel(n, v, { kanal: 'publikum', ...o });
  // ---------- Ereignisse aus dem Kampf ----------
  api.treffer = (o, n, pow) => { const p = o.p, v = cl(.5 + pow * .09, .5, 1); api.spiel(SCHELLEN.has(n) ? 'schelle' : TRITTE.has(n) ? 'tritt' : 'faust', v, { p, r: 1.08 - pow * .025 }); if (pow > 3.5) { api.spiel('gross', cl(.45 + pow * .07), { p }); if (Math.random() < .55) leute('oh', .8, { warte: .10 }); } };
  api.fx = (kind, p, wort) => { if (wort) { const w = WORT[wort]; if (w) api.spiel(w[0], w[1], { p, r: w[2] || 1 }); if (wort === 'FEIERABEND!' || wort === 'KLOPFT AB!') leute('hurra', 1.1, { warte: .18 }); else if (LACHER.has(wort)) leute('lachen', .9, { warte: .25 }); else if (wort === 'WACKELT!') leute('ruf', .8, { warte: .2 }); } if (kind === 'klirr') { api.spiel('klirr', 1, { p }); leute('oh', .9, { warte: .08 }); } else if (kind === 'rums' && wort !== 'RUHE!') { api.spiel('rums', 1, { p }); leute(Math.random() < .5 ? 'oh' : 'hurra', .9, { warte: .1 }); } else if (kind === 'staub') api.spiel('fall', .7, { p }); };
  api.stufe = (f, n) => api.spiel('stufe' + n, f.mensch ? .55 : .22, { p: f.p });
  api.ansage = (f, n) => { if (n > 1) api.spiel('super', n === 3 ? .85 : .6, { p: f.p, r: n === 3 ? .9 : 1.05 }); };
  api.schubs = (f, k) => { api.spiel('schub', cl(.4 + k * .5), { p: f.p }); if (k > .9) leute('ruf', .7, { p: f.p, warte: .05 }); };
  api.sieg = () => { api.spiel('sieg', .85, { warte: .75 }); leute('hurra', 1.2, { warte: .6 }); if (B) { sanft(B.duck.gain, .15, .12); } szene = 'sieg'; };
  api.anfang = () => { api.spiel('gong', .7); szene = 'kampf'; };
  // Pro Bild: Bewegungen belauschen, Schritte zählen, Publikum und Musik mitgehen lassen
  api.tick = (dt, { fight, ex, pause, ring }) => {
    if (!B || !api.bereit) return; let druck = 0;
    if (ring && !pause) for (const f of fight.list) {
      const s = spur.get(f) || { c: null, t: 0, ph: 0, z: 0 }; spur.set(f, s); const c = f.clip, M = c && MOVES[c.n]; if (c !== s.c) { s.c = c; s.t = -1; s.z = 0; }
      if (c) { for (const [t, n, v, r] of ZEIT[c.n] || []) if (s.t < t && c.t >= t) api.spiel(n, v, { p: f.p, r }); if (M.hit) { const t = Math.max(.01, M.hit.t - .10); if (s.t < t && c.t >= t) api.spiel(TRITTE.has(c.n) || M.hit.down ? 'wuschtief' : 'wusch', TRITTE.has(c.n) ? .55 : .42, { p: f.p }); } if (M.slam && M.slam < 9 && c.bound && s.t < M.slam - .24 && c.t >= M.slam - .24) api.spiel('wuschtief', .7, { p: f.p, r: .8 }); s.t = c.t; if (M.hebel && c.z > 0 && !c.fertig && c.z >= s.z) { s.z = c.z + rnd(.42, .62); api.spiel('knarz', .8, { p: f.p, r: 1.25 - (c.bound?.teile[M.hebel.teil] ?? 100) / 250 }); } }
      const v = Math.hypot(f.v.x, f.v.z), ph = Math.floor((f.g.ph || 0) * 2); if (ph !== s.ph && v > .7 && f.y <= .02 && !f.held && !f.weg && (!c || c.n === 'blocktreffer')) api.spiel('schritt', cl(.10 + v * .055, .1, .36), { p: f.p }); s.ph = ph; if (!f.raus) druck = Math.max(druck, f.wackel ? 1 : f.stufe === 3 ? .7 : f.stufe === 2 ? .35 : 0);
    }
    if (ring && !pause && (rufT -= dt) < 0) { rufT = rnd(2.5, 7) * (1.3 - ex * .6); leute(Math.random() < .8 ? 'ruf' : 'lachen', rnd(.35, .7), { r: rnd(.92, 1.1) }); }
    if (menge) { const e = cl(ex); sanft(menge.leise.gain, !ring ? .10 : pause ? .16 : .42 - e * .14, .25); sanft(menge.laut.gain, !ring || pause ? 0 : cl(e * 1.15 - .16) ** 1.3, .18); }
    if (musik) { if (szene === 'sieg' && !fight.ende) szene = 'kampf'; sanft(musik.druck.gain, !ring || pause ? 0 : cl(Math.max(druck, (ex - .42) * 1.5)) * .95, .5); const lupe = ring && !pause && fight.spot; sanft(B.dumpf.frequency, !ring || pause ? 900 : lupe ? 420 : 15000, lupe ? .03 : .16); if (szene !== 'sieg') sanft(B.duck.gain, !ring || pause ? .6 : lupe ? .7 : 1, .15); }
  };
  api.superliste = Object.values(SUPER).flat().map((s) => s.clip).filter((n) => !ZEIT[n]); return api;
}
