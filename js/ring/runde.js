// Beitritt und Charakterbögen: vier Plakate für vier Plätze. Auf jedem hängt eine der sieben Figuren mit ihren Werten und wer sie spielt.
import * as THREE from 'three';
import { CAST, ensemble } from './fight.js';
import { WERTE, WERT } from './werte.js';
import { REPERTOIRE, GRIFF } from './griffe.js';
import { SUPER } from './super.js';
import { uni } from './ink.js';
export const IDS = ['hotte', 'kalle', 'nico', 'jule', 'generic', 'tram', 'boyz'];
export const FARBE = { hotte: '#1f8fb0', kalle: '#ff7a1f', nico: '#cf2a1e', jule: '#0fa081', generic: '#e0357f', tram: '#ffc21a', boyz: '#6d43c8' };
// 2 gegen 2: benannt nach den beiden Kiezen, in denen gekämpft wird
export const TEAM = [{ name: 'Wedding', farbe: '#cf2a1e' }, { name: 'Friedrichshain', farbe: '#3345cf' }];
export const balken = (id) => `<dl class="werte">${WERT.map(([k, n, t]) => `<div title="${t}"><dt>${n}</dt><dd><i style="--w:${WERTE[id][k]}"></i><b>${WERTE[id][k]}</b></dd></div>`).join('')}</dl>`;
const namen = (l) => [...new Set(l)].map((n) => GRIFF[n][0]).join(', ');
export const griffliste = (id) => { const g = REPERTOIRE[id]; return { wuerfe: namen([...Object.values(g.wurf), g.hinten.wurf]), hebel: namen([...Object.values(g.hebel), g.hinten.hebel]), boden: namen(Object.values(g.boden)) }; };
export async function portraets(r, scene2) { // Brustbilder einmalig mit derselben Tinte rendern
  const alt = { cut: uni.uCut.value }, cam = new THREE.PerspectiveCamera(24, 1, .1, 30), out = {}, v = new THREE.Vector2(); r.getSize(v); r.setSize(1000, 800, false); cam.aspect = 1.25; cam.updateProjectionMatrix(); uni.uCut.value = 1.2;
  for (const id of IDS) { const e = await ensemble(id), b = e.b, g = e.g; g.rotation.y = id === 'boyz' ? .75 : .32; scene2.add(g); scene2.background = new THREE.Color(FARBE[id]); e.stell(); const h = b.bones.head.getWorldPosition(new THREE.Vector3()); { const [x, z] = { boyz: [-.22, 2.5], nico: [.10, 2.35] }[id] || [0, 2.05]; cam.position.set(h.x + x, h.y - .06, h.z + z); cam.lookAt(h.x + x, h.y - .10, h.z); } r.render(scene2, cam); const c = document.createElement('canvas'), H = r.domElement.height, B = Math.min(r.domElement.width, H * 1.25); c.width = 500; c.height = 400; c.getContext('2d').drawImage(r.domElement, (r.domElement.width - B) / 2, (H - B * .8) / 2, B, B * .8, 0, 0, 500, 400); out[id] = c; scene2.remove(g); }
  uni.uCut.value = alt.cut; r.setSize(v.x, v.y, false); return out;
}
export function makeRunde({ eingabe, spieler, los, geaendert, dauer, modus, start = [] }) {
  const el = document.querySelector('#runde'), wand = el.querySelector('#plakate'), api = { offen: false, laeuft: false, hinweis: '' };
  const name = (d) => (d === 't' ? 'Tastatur' : 'Controller'), auf = (f) => spieler.find((s) => s.figur === f), von = (d) => spieler.find((s) => s.dev === d);
  // Vier Plätze: welche Figur hängt dort, auf welcher Seite steht sie bei 2 gegen 2
  const platz = api.platz = ['kalle', 'tram', 'generic', 'boyz'], teil = [0, 1, 0, 1]; let bilder = {};
  start.map((q) => q.split('.')).filter(([i], n, l) => IDS.includes(i) && l.findIndex((q) => q[0] === i) === n).slice(0, 4).forEach(([i, t], n, l) => { if (l.length === 4) { platz[n] = i; teil[n] = +t ? 1 : 0; } }); if (teil.reduce((a, b) => a + b) !== 2) teil.splice(0, 4, 0, 1, 0, 1);
  Object.defineProperty(api, 'seite', { get: () => Object.fromEntries(platz.map((i, n) => [i, teil[n]])) }); api.merke = () => platz.map((i, n) => `${i}.${teil[n]}`).join('-');
  // Figur f kommt auf Platz n. Hängt sie schon woanders, tauschen die beiden Plätze
  const setz = (n, f) => { const alt = platz[n], m = platz.indexOf(f), s = auf(alt), o = auf(f); if (alt === f) return; platz[n] = f; if (m >= 0) platz[m] = alt; if (s) s.figur = f; if (o) o.figur = alt; };
  const team = () => modus.ist() === '2', weiter = (n, r) => { let i = IDS.indexOf(platz[n]); for (let k = 0; k < IDS.length; k++) { i = (i + r + IDS.length) % IDS.length; if (!auf(IDS[i]) && !(platz.includes(IDS[i]) && !auf(platz[n]))) { setz(n, IDS[i]); break; } } };
  wand.innerHTML = platz.map(() => '<article><button class="seite"></button><div class="bild"></div><button class="blatt" data-r="-1" aria-label="Vorige Figur"></button><button class="blatt" data-r="1" aria-label="Nächste Figur"></button><div class="kopf"><h2></h2><p></p></div><div class="bogen"></div><ol class="kniffe"></ol><button class="wer"></button></article>').join('');
  const haenge = (a, id) => { if (a.dataset.id === id) return; const c = CAST[id], q = (e) => a.querySelector(e); a.dataset.id = id; a.style.setProperty('--f', FARBE[id]); q('h2').textContent = c.name; q('.kopf p').textContent = c.style; q('.bogen').innerHTML = balken(id); q('.kniffe').innerHTML = SUPER[id].map((s) => `<li title="${s.tipp}">${s.name}</li>`).join(''); if (bilder[id]) q('.bild').replaceChildren(bilder[id]); };
  api.bilder = (p) => { bilder = p; for (const a of wand.children) if (p[a.dataset.id]) a.querySelector('.bild').replaceChildren(p[a.dataset.id]); };
  api.male = () => { el.toggleAttribute('data-team', team()); for (const [n, a] of [...wand.children].entries()) { haenge(a, platz[n]); } for (const [n, a] of [...wand.children].entries()) { const T = teil[n], k = a.querySelector('.seite'); k.hidden = !team(); k.style.setProperty('--t', TEAM[T].farbe); k.innerHTML = `${TEAM[T].name}<span>tauschen</span>`; const s = auf(a.dataset.id), b = a.querySelector('.wer'); a.dataset.an = s ? (s.bereit ? 'bereit' : 'da') : ''; b.innerHTML = s ? `<b>P${spieler.indexOf(s) + 1}</b> ${name(s.dev)}<span>${s.bereit ? 'Bereit' : `${eingabe.zeichen(s.dev)[s.dev === 't' ? 'j' : ' ']} für bereit`}</span>` : 'Computer<span>frei</span>'; } const n = spieler.length; el.querySelector('#stand').textContent = api.hinweis || (n ? `${n} von 4 dabei. ${team() && n < 4 ? 'Der Computer füllt die Teams auf.' : 'Wenn alle bereit sind, geht es los.'}` : 'Drück einen Knopf auf deinem Controller, um mitzumachen.'); };
  api.rein = (d) => { let s = von(d); if (s) return s; if (d !== 't' && spieler.length && von('t') && (spieler.length >= 4 || !dauer())) api.raus('t'); if (spieler.length >= 4) return null; const frei = platz.filter((i) => !auf(i)), se = api.seite, wo = [0, 1].map((t) => spieler.filter((q) => se[q.figur] === t).length), f = (team() && frei.find((i) => se[i] === (wo[1] < wo[0] ? 1 : 0))) || frei[0]; s = { dev: d, figur: f, bereit: false }; spieler.push(s); api.hinweis = ''; geaendert(); return s; };
  api.raus = (d) => { const i = spieler.findIndex((s) => s.dev === d); if (i >= 0) { spieler.splice(i, 1); geaendert(); } };
  api.nimm = (d, f) => { const s = von(d) || api.rein(d); if (!s || s.figur === f) return; setz(platz.indexOf(s.figur), f); geaendert(); };
  api.weiter = (d, r) => { const s = von(d); if (!s || s.bereit) return; weiter(platz.indexOf(s.figur), r); api.male(); };
  // Seite wechseln: möglichst mit einer Computerfigur tauschen, und so, dass nacheinander jeder mal Partner wird
  api.wechsle = (f) => {
if (!team()) return; const s = auf(f); if (s?.bereit) return; const ich = platz.indexOf(f), mein = platz.findIndex((q, n) => n !== ich && teil[n] === teil[ich]), dort = [0, 1, 2, 3].filter((n) => teil[n] !== teil[ich]), rang = (c) => { const p = dort.find((q) => q !== c), o = auf(platz[c]); return (o ? (o.bereit ? 20 : 10) : 0) + (p - mein + 4) % 4; }; const c = dort.sort((a, b) => rang(a) - rang(b))[0], o = auf(platz[c]); [teil[ich], teil[c]] = [teil[c], teil[ich]]; if (o) o.bereit = false; geaendert();
  };
  api.seitenwahl = (d) => { const s = von(d); if (s) { api.wechsle(s.figur); api.male(); } };
  api.spielart = () => { for (const s of spieler) s.bereit = false; modus.weiter(); };
  api.bereit = (d) => { const s = von(d); if (!s) { api.rein(d); return api.male(); } s.bereit = !s.bereit; api.male(); if (spieler.length && spieler.every((q) => q.bereit)) api.zu(); };
  api.zurueck = (d) => { const s = von(d); if (!s) return; if (s.bereit) s.bereit = false; else api.raus(d); api.male(); };
  api.auf = (hinweis = '') => { api.hinweis = hinweis; for (const s of spieler) s.bereit = false; api.offen = true; el.hidden = false; document.body.dataset.runde = 'an'; el.querySelector('#los').textContent = api.laeuft ? 'Weiter jeht’s' : 'Los jeht’s'; api.male(); };
  api.zu = () => { api.offen = false; api.laeuft = true; el.hidden = true; delete document.body.dataset.runde; los(); };
  wand.addEventListener('click', (e) => { const a = e.target.closest('article'); if (!a) return; if (e.target.closest('.seite')) { api.wechsle(a.dataset.id); return api.male(); } const s = auf(a.dataset.id), bl = e.target.closest('.blatt'); if (bl) { if (!s?.bereit && (!s || s.dev === 't')) weiter([...wand.children].indexOf(a), +bl.dataset.r); return api.male(); } if (s?.dev === 't') return api.bereit('t'); if (!s) { api.nimm('t', a.dataset.id); api.male(); } });
  el.querySelector('#los').addEventListener('click', () => api.zu()); return api;
}
