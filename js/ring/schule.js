// Tutorial: zwölf Übungen gegen eine Übungspuppe. Der Aushang links sagt, was zu tun ist, jede geschaffte Übung reißt unten einen Zettel ab.
// Geprüft wird am echten Kampf (Treffer, Block, Griff, Super), nicht am Knopfdruck. In der Übung geht niemand k. o.
import { MOVES } from './motion.js';
import { REPERTOIRE } from './griffe.js';
import { CAST } from './fight.js';
import { SUPER } from './super.js';
const LOB = ['Jenau!', 'Sitzt!', 'Läuft bei dir!', 'Kann man lassen!', 'Dit war jut!', 'Na bitte!'], HALTEN = 2.4;
const k = (z) => `<kbd>${z}</kbd>`, wuerfe = (id) => { const g = REPERTOIRE[id]; return new Set([...Object.values(g.wurf), g.hinten.wurf]); };
// zettel: Wort auf dem Abreißzettel. ziel: wie oft oder wie viele Meter. puppe: was das Gegenüber dabei tut
export const UEBUNGEN = [
  { id: 'laufen', zettel: 'Laufen', titel: 'Lauf ’ne Runde', ziel: 5, meter: 1, puppe: 'steht', text: (z, t) => `${t ? k('W') + k('A') + k('S') + k('D') : k('L-Stick')} bewegt dich in jede Richtung.` },
  { id: 'rennen', zettel: 'Rennen', titel: 'Nimm die Beene in die Hand', ziel: 9, meter: 1, puppe: 'steht', text: (z) => `${k(z.run)} halten und laufen. Rennen kostet Puste, das ist der blaue Balken.` },
  { id: 'j', zettel: 'Schnell', titel: 'Schnell zuhauen', ziel: 3, puppe: 'steht', text: (z) => `Geh nah ran und drück ${k(z.j)}. Mehrmals hintereinander gibt eine Kombi.` },
  { id: 'k', zettel: 'Stark', titel: 'Jetzt mit Wumms', ziel: 2, puppe: 'steht', text: (z, t, c) => `${k(z.k)} ist langsamer, tut aber mehr weh: ${c.moves[1]}.` },
  { id: 'l', zettel: 'Spezial', titel: 'Dein eigenes Ding', ziel: 1, puppe: 'steht', text: (z, t, c) => (c.l === 'ziehen' ? `${k(z.l)} holt ein Sterni aus dem Kasten, nochmal ${k(z.l)} haut damit zu.` : `${k(z.l)} kann nur deine Figur: ${c.moves[2]}.`) },
  { id: 'sprung', zettel: 'Sprung', titel: 'Angriff aus der Luft', ziel: 1, puppe: 'steht', text: (z) => `${k(z[' '])} springt. Drück in der Luft sofort ${k(z.j)}. Aus dem Rennen klappt es auch.` },
  { id: 'block', zettel: 'Block', titel: 'Mach dicht', ziel: 3, puppe: 'haut', text: (z) => `${k(z.block)} halten blockt Schläge von vorn. Erst im letzten Moment gedrückt, taumelt der andere.` },
  { id: 'wurf', zettel: 'Wurf', titel: 'Pack zu und wirf', ziel: 1, puppe: 'steht', text: (z) => `Nah ran, ${k(z.e)} packt zu. Dann ${k(z.k)} für den Wurf.` },
  { id: 'hebel', zettel: 'Hebel', titel: 'Bis es knarzt', ziel: 1, puppe: 'steht', text: (z) => `Wieder ${k(z.e)} zupacken, dann ${k(z.j)} für den Hebel. Kurz halten lassen.` },
  { id: 'konter', zettel: 'Konter', titel: 'Nich mit dir', ziel: 1, puppe: 'packt', text: (z) => `Wirst du gepackt, drück sofort ${k(z.e)}. Zu spät? Dann alles drücken, das befreit auch.` },
  { id: 'flasche', zettel: 'Waffe', titel: 'Nimm, wat du kriegst', ziel: 1, puppe: 'steht', text: (z) => `Die Leute halten dir was hin oder werfen es in den Ring. ${k(z.e)} hebt es auf, ${k(z.j)} haut damit zu.` },
  { id: 'super', zettel: 'Super', titel: 'Schnauze voll', ziel: 1, puppe: 'steht', text: (z, t, c, id) => `Treffer füllen die Leiste mit drei Stufen. Gerade ist sie voll: ${k(z[1])} ${k(z[2])} oder ${k(z[3])}. Stufe drei ist ${SUPER[id][2].name}.` },
];
export function makeSchule({ eingabe, klang, fertig }) {
  const el = document.querySelector('#aushang'), zettel = el.querySelector('ol'), api = { laeuft: false, dev: 't', figur: 'kalle', gegner: 'hotte', nr: 0, stand: 0, geschafft: new Set() }; let P = null, G = null, taste = '', lob = 0, halt = 0, takt = 0, gesehen = null, letzterWurf = null;
  const U = () => UEBUNGEN[api.nr], fuer = (id) => (id === 'hotte' ? 'kalle' : 'hotte');
  zettel.innerHTML = UEBUNGEN.map((u) => `<li><span>${u.zettel}</span></li>`).join('');
  api.male = () => {
    const u = U(), z = eingabe.zeichen(api.dev); el.querySelector('.nr').textContent = `Übung ${api.nr + 1} von ${UEBUNGEN.length}`; el.querySelector('h2').textContent = u.titel; el.querySelector('.text').innerHTML = u.text(z, api.dev === 't', CAST[api.figur], api.figur); el.querySelector('.raus').innerHTML = `${k(z.start)}Pause, überspringen`;
    [...zettel.children].forEach((li, i) => { li.dataset.z = api.geschafft.has(i) ? 'ab' : i < api.nr ? 'offen' : i === api.nr ? 'dran' : ''; }); balken();
  };
  function balken() { const u = U(), b = el.querySelector('.stand'); b.style.setProperty('--q', Math.min(1, api.stand / u.ziel)); b.textContent = lob > 0 ? b.dataset.lob : u.meter ? `${Math.min(u.ziel, Math.floor(api.stand))} von ${u.ziel} Metern` : u.ziel > 1 ? `${api.stand} von ${u.ziel}` : 'Noch offen'; el.toggleAttribute('data-lob', lob > 0); }
  const plus = (n = 1) => { if (lob > 0) return; const u = U(); api.stand = Math.min(u.ziel, api.stand + n); if (api.stand >= u.ziel - 1e-6) { api.geschafft.add(api.nr); lob = 1.5; el.querySelector('.stand').dataset.lob = LOB[(Math.random() * LOB.length) | 0]; klang('bereit', .8); zettel.children[api.nr].dataset.z = 'ab'; } balken(); };
  function vor() { lob = 0; if (api.nr + 1 >= UEBUNGEN.length) return fertig(api.geschafft.size); api.nr++; beginn(); }
  function beginn() { api.stand = 0; halt = 0; takt = 1.4; taste = ''; gesehen = P?.clip || null; if (P?.has && U().id !== 'flasche') P.lose(false); if (P) P.power = U().id === 'super' ? 3 : 0; if (G) { G.in = { x: 0, z: 0 }; G.power = 0; } api.male(); }
  api.start = (dev, figur) => { Object.assign(api, { laeuft: true, dev, figur, gegner: fuer(figur), nr: 0, geschafft: new Set() }); lob = 0; P = G = null; el.hidden = false; document.body.dataset.schule = 'an'; beginn(); };
  api.ende = () => { api.laeuft = false; P = G = null; el.hidden = true; delete document.body.dataset.schule; };
  api.weiter = () => vor();
  api.uebernimm = (dev) => { api.dev = dev; api.male(); };
  // Hängt sich an die beiden Figuren dieses Kampfs. Die Klasse selbst bleibt unverändert
  api.binde = (fight) => {
    P = fight.list.find((f) => f.id === api.figur); G = fight.list.find((f) => f.id === api.gegner); const an = (f, n, danach) => { const alt = f[n].bind(f); f[n] = (...a) => { const r = alt(...a); danach(r, a); return r; }; }, act = P.act.bind(P);
    P.act = (q) => { taste = q; act(q); }; G.think = puppe;
    an(G, 'schaden', (_, [, o]) => { if (o?.von !== P) return; const id = U().id, n = P.clip?.n; if (id === 'sprung' ? n === 'flykick' || n === 'ramme' : id === 'flasche' ? n === 'flasche' : id === taste && 'jkl'.includes(id) && n !== 'flykick' && n !== 'ramme') plus(); });
    an(P, 'abwehr', (r) => { if (r && U().id === 'block') plus(); }); an(P, 'konter', () => { if (U().id === 'konter') plus(); }); beginn();
  };
  // Das Gegenüber: steht still, haut im Takt zu oder packt zu, je nach Übung
  function puppe(dt) {
    G.konterT = 9; G.in = { x: 0, z: 0 }; G.in.block = G.in.run = false; if (G.held || !P || G.weg) return; const art = lob > 0 ? 'steht' : U().puppe, dx = P.p.x - G.p.x, dz = P.p.z - G.p.z, d = Math.hypot(dx, dz) || 1; takt -= dt;
    if (art === 'steht') { const r = Math.hypot(G.p.x, G.p.z); if (r > 2.2 && !G.busy) { G.in.x = -G.p.x / r * .6; G.in.z = -G.p.z / r * .6; } return; }
    if (G.busy) return; const nah = art === 'packt' ? .95 : 1.0; if (d > nah) { G.in.x = dx / d; G.in.z = dz / d; } if (takt < 0 && d < nah + .15 && !P.floor && !P.busy) { takt = art === 'packt' ? 2.2 : 1.5; G.act(art === 'packt' ? 'e' : 'j'); }
  }
  api.tick = (dt) => {
    if (!P || !G) return; for (const f of [P, G]) { f.leben = f.maxL; f.wackel = false; for (const t in f.teile) f.teile[t] = Math.max(45, f.teile[t]); f.puste = Math.max(f.puste, f.maxP * .3); } G.ohn = Math.min(G.ohn, 1.2); G.schutz = 0; G.power = 0; const u = U(), c = P.clip, M = c && MOVES[c.n], gc = G.clip; P.w.regen = u.id === 'flasche';
    // Im Griff bleibt Zeit zum Lesen: die eigene Klammer hält, die der Puppe läuft kurz in Zeitlupe
    if (M?.klammer) { c.t = Math.min(c.t, .9); c.los = 0; } if (u.id === 'konter' && gc?.bound === P && MOVES[gc.n].klammer && !P.versuch && halt < HALTEN) { gc.t = Math.min(gc.t, .10); halt += dt; } else if (!gc) halt = 0;
    if (lob > 0) { if ((lob -= dt) <= 0) vor(); return; }
    const v = Math.hypot(P.v.x, P.v.z); if (u.id === 'laufen' && !c && Math.hypot(P.in.x, P.in.z) > .1) plus(v * dt); else if (u.id === 'rennen' && !c && P.in.run && v > 2.6) plus(v * dt);
    else if (u.id === 'wurf' && c?.slam && c !== letzterWurf && wuerfe(P.id).has(c.n)) { letzterWurf = c; plus(); } else if (u.id === 'hebel' && M?.hebel && c.z > .9) plus();
    else if (u.id === 'super') { if (M?.super && c !== gesehen) { gesehen = c; plus(); lob = 3.2; } else if (!M?.super) P.power = 3; }
  };
  return api;
}
