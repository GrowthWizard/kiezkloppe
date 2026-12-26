// Beitritt und Charakterbögen: vier Plakate, jedes zeigt eine Figur mit ihren Werten und wer sie spielt.
import * as THREE from 'three';
import { CAST } from './fight.js';
import { WERTE, WERT } from './werte.js';
import { REPERTOIRE, GRIFF } from './griffe.js';
import { SUPER } from './super.js';
import { loadModel, buildBody } from './model.js';
import { Solver, STANCE, pose } from './motion.js';
import { uni } from './ink.js';
export const IDS = ['hotte', 'kalle', 'raya', 'moni'];
export const FARBE = { hotte: '#1f8fb0', kalle: '#ff7a1f', raya: '#e0357f', moni: '#0fa081' };
// 2 gegen 2: benannt nach den beiden Kiezen, in denen gekämpft wird
export const TEAM = [{ name: 'Wedding', farbe: '#cf2a1e' }, { name: 'Friedrichshain', farbe: '#3345cf' }];
export const balken = (id) => `<dl class="werte">${WERT.map(([k, n, t]) => `<div title="${t}"><dt>${n}</dt><dd><i style="--w:${WERTE[id][k]}"></i><b>${WERTE[id][k]}</b></dd></div>`).join('')}</dl>`;
const namen = (l) => [...new Set(l)].map((n) => GRIFF[n][0]).join(', ');
export const griffliste = (id) => { const g = REPERTOIRE[id]; return { wuerfe: namen([...Object.values(g.wurf), g.hinten.wurf]), hebel: namen([...Object.values(g.hebel), g.hinten.hebel]), boden: namen(Object.values(g.boden)) }; };
export async function portraets(r, scene2) { // Brustbilder einmalig mit derselben Tinte rendern
  const alt = { cut: uni.uCut.value }, cam = new THREE.PerspectiveCamera(24, 1, .1, 30), out = {}, v = new THREE.Vector2(); r.getSize(v); r.setSize(1000, 800, false); cam.aspect = 1.25; cam.updateProjectionMatrix(); uni.uCut.value = 1.2;
  for (const id of IDS) { const m = await loadModel(id), b = buildBody(m), so = new Solver(b, m.h.sole), g = new THREE.Group(); g.add(b.root); g.rotation.y = .32; scene2.add(g); scene2.background = new THREE.Color(FARBE[id]); so.solve(pose({}, STANCE[CAST[id].stance])); g.updateMatrixWorld(true); const h = b.bones.head.getWorldPosition(new THREE.Vector3()); cam.position.set(h.x, h.y - .06, h.z + 2.05); cam.lookAt(h.x, h.y - .10, h.z); r.render(scene2, cam); const c = document.createElement('canvas'), H = r.domElement.height, B = Math.min(r.domElement.width, H * 1.25); c.width = 500; c.height = 400; c.getContext('2d').drawImage(r.domElement, (r.domElement.width - B) / 2, (H - B * .8) / 2, B, B * .8, 0, 0, 500, 400); out[id] = c; scene2.remove(g); }
  uni.uCut.value = alt.cut; r.setSize(v.x, v.y, false); return out;
}
export function makeRunde({ eingabe, spieler, los, geaendert, dauer, modus, start = [] }) {
  const el = document.querySelector('#runde'), wand = el.querySelector('#plakate'), api = { offen: false, laeuft: false, hinweis: '' };
  const name = (d) => (d === 't' ? 'Tastatur' : 'Controller'), auf = (f) => spieler.find((s) => s.figur === f), von = (d) => spieler.find((s) => s.dev === d);
  // Wer auf welcher Seite steht, hängt an der Figur. Es sind immer zwei gegen zwei, deshalb wird nur getauscht
  const seite = api.seite = Object.fromEntries(IDS.map((i) => [i, 1])); const links = [...new Set(start)].filter((i) => IDS.includes(i)); for (const i of links.length === 2 ? links : ['kalle', 'raya']) seite[i] = 0;
  const tausch = (a, b) => { [seite[a], seite[b]] = [seite[b], seite[a]]; }, team = () => modus.ist() === '2';
  wand.innerHTML = IDS.map((id) => { const c = CAST[id], g = griffliste(id); return `<article data-id="${id}" style="--f:${FARBE[id]}"><button class="seite"></button><div class="bild"></div><div class="kopf"><h2>${c.name}</h2><p>${c.style}</p></div>${balken(id)}<p class="kann"><b>Würfe</b> ${g.wuerfe}</p><p class="kann"><b>Hebel</b> ${g.hebel}</p><p class="kann"><b>Boden</b> ${g.boden}</p><button class="wer"></button></article>`; }).join('');
  api.bilder = (p) => { for (const id in p) wand.querySelector(`[data-id="${id}"] .bild`).replaceChildren(p[id]); };
  api.male = () => { el.toggleAttribute('data-team', team()); for (const a of wand.children) { const T = seite[a.dataset.id], k = a.querySelector('.seite'); k.hidden = !team(); k.style.setProperty('--t', TEAM[T].farbe); k.innerHTML = `${TEAM[T].name}<span>tauschen</span>`; const s = auf(a.dataset.id), b = a.querySelector('.wer'); a.dataset.an = s ? (s.bereit ? 'bereit' : 'da') : ''; b.innerHTML = s ? `<b>P${spieler.indexOf(s) + 1}</b> ${name(s.dev)}<span>${s.bereit ? 'Bereit' : `${eingabe.zeichen(s.dev)[s.dev === 't' ? 'j' : ' ']} für bereit`}</span>` : 'Computer<span>frei</span>'; } const n = spieler.length; el.querySelector('#stand').textContent = api.hinweis || (n ? `${n} von 4 dabei. ${team() && n < 4 ? 'Der Computer füllt die Teams auf.' : 'Wenn alle bereit sind, geht es los.'}` : 'Drück einen Knopf auf deinem Controller, um mitzumachen.'); };
  api.rein = (d) => { let s = von(d); if (s) return s; if (d !== 't' && spieler.length && von('t') && (spieler.length >= 4 || !dauer())) api.raus('t'); if (spieler.length >= 4) return null; const frei = IDS.filter((i) => !auf(i)), wo = [0, 1].map((t) => spieler.filter((q) => seite[q.figur] === t).length), f = (team() && frei.find((i) => seite[i] === (wo[1] < wo[0] ? 1 : 0))) || frei[0]; s = { dev: d, figur: f, bereit: false }; spieler.push(s); api.hinweis = ''; geaendert(); return s; };
  api.raus = (d) => { const i = spieler.findIndex((s) => s.dev === d); if (i >= 0) { spieler.splice(i, 1); geaendert(); } };
  api.nimm = (d, f) => { const s = von(d) || api.rein(d); if (!s || s.figur === f) return; const o = auf(f); tausch(s.figur, f); if (o) o.figur = s.figur; s.figur = f; geaendert(); };
  api.weiter = (d, r) => { const s = von(d); if (!s || s.bereit) return; let i = IDS.indexOf(s.figur); for (let n = 0; n < 4; n++) { i = (i + r + 4) % 4; if (!auf(IDS[i])) { tausch(s.figur, IDS[i]); s.figur = IDS[i]; break; } } api.male(); };
  // Seite wechseln: möglichst mit einer Computerfigur tauschen, und so, dass nacheinander jeder mal Partner wird
  api.wechsle = (f) => {
    if (!team()) return; const s = auf(f); if (s?.bereit) return; const mein = IDS.find((q) => q !== f && seite[q] === seite[f]), m = IDS.indexOf(mein), dort = IDS.filter((q) => seite[q] !== seite[f]), rang = (c) => { const p = dort.find((q) => q !== c), o = auf(c); return (o ? (o.bereit ? 20 : 10) : 0) + (IDS.indexOf(p) - m + 4) % 4; }; const c = dort.sort((a, b) => rang(a) - rang(b))[0], o = auf(c); tausch(f, c); if (o) o.bereit = false; geaendert();
  };
  api.seitenwahl = (d) => { const s = von(d); if (s) { api.wechsle(s.figur); api.male(); } };
  api.spielart = () => { for (const s of spieler) s.bereit = false; modus.weiter(); };
  api.bereit = (d) => { const s = von(d); if (!s) { api.rein(d); return api.male(); } s.bereit = !s.bereit; api.male(); if (spieler.length && spieler.every((q) => q.bereit)) api.zu(); };
  api.zurueck = (d) => { const s = von(d); if (!s) return; if (s.bereit) s.bereit = false; else api.raus(d); api.male(); };
  api.auf = (hinweis = '') => { api.hinweis = hinweis; for (const s of spieler) s.bereit = false; api.offen = true; el.hidden = false; document.body.dataset.runde = 'an'; el.querySelector('#los').textContent = api.laeuft ? 'Weiter jeht’s' : 'Los jeht’s'; api.male(); };
  api.zu = () => { api.offen = false; api.laeuft = true; el.hidden = true; delete document.body.dataset.runde; los(); };
  wand.addEventListener('click', (e) => { const a = e.target.closest('article'); if (!a) return; if (e.target.closest('.seite')) { api.wechsle(a.dataset.id); return api.male(); } const s = auf(a.dataset.id); if (s?.dev === 't') return api.bereit('t'); if (!s) { api.nimm('t', a.dataset.id); api.male(); } });
  el.querySelector('#los').addEventListener('click', () => api.zu()); return api;
}
