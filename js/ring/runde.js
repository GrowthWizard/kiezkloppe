// Charakterauswahl: links die Plakatwand mit allen Figuren, in der Mitte die Bühne (buehne.js), rechts der Steckbrief, oben wer mitmacht.
import * as THREE from 'three';
import { CAST } from './fight.js';
import { hole } from './buehne.js';
import { WERTE, WERT } from './werte.js';
import { REPERTOIRE, GRIFF } from './griffe.js';
import { SUPER } from './super.js';
import { uni } from './ink.js';
export const IDS = ['hotte', 'kalle', 'nico', 'jule', 'generic', 'tram', 'boyz', 'trash', 'uschi', 'kaan'];
export const FARBE = { hotte: '#1f8fb0', kalle: '#ff7a1f', nico: '#cf2a1e', jule: '#0fa081', generic: '#e0357f', tram: '#ffc21a', boyz: '#6d43c8', trash: '#6f8f3c', uschi: '#2f62c9', kaan: '#8a5a3c' };
// 2 gegen 2: benannt nach den beiden Kiezen, in denen gekämpft wird
export const TEAM = [{ name: 'Wedding', farbe: '#cf2a1e' }, { name: 'Friedrichshain', farbe: '#3345cf' }];
export const balken = (id) => `<dl class="werte">${WERT.map(([k, n, t]) => `<div title="${t}"><dt>${n}</dt><dd><i style="--w:${WERTE[id][k]}"></i><b>${WERTE[id][k]}</b></dd></div>`).join('')}</dl>`;
const namen = (l) => [...new Set(l)].map((n) => GRIFF[n][0]).join(', ');
export const griffliste = (id) => { const g = REPERTOIRE[id]; return { wuerfe: namen([...Object.values(g.wurf), g.hinten.wurf]), hebel: namen([...Object.values(g.hebel), g.hinten.hebel]), boden: namen(Object.values(g.boden)) }; };
export async function portraets(r, scene2) { // Brustbilder einmalig mit derselben Tinte rendern
  const alt = { cut: uni.uCut.value }, cam = new THREE.PerspectiveCamera(24, 1, .1, 30), out = {}, v = new THREE.Vector2(); r.getSize(v); r.setSize(1000, 800, false); cam.aspect = 1.25; cam.updateProjectionMatrix(); uni.uCut.value = 1.2;
  for (const id of IDS) { const e = await hole(id), b = e.b, g = e.g; g.position.set(0, 0, 0); g.rotation.y = id === 'boyz' ? .75 : .32; scene2.add(g); scene2.background = new THREE.Color(FARBE[id]); e.stell(); const h = b.bones.head.getWorldPosition(new THREE.Vector3()); { const [x, z] = { boyz: [-.22, 2.5], nico: [.10, 2.35] }[id] || [0, 2.05]; cam.position.set(h.x + x, h.y - .06, h.z + z); cam.lookAt(h.x + x, h.y - .10, h.z); } r.render(scene2, cam); const c = document.createElement('canvas'), H = r.domElement.height, B = Math.min(r.domElement.width, H * 1.25); c.width = 500; c.height = 400; c.getContext('2d').drawImage(r.domElement, (r.domElement.width - B) / 2, (H - B * .8) / 2, B, B * .8, 0, 0, 500, 400); out[id] = c; scene2.remove(g); }
  uni.uCut.value = alt.cut; r.setSize(v.x, v.y, false); return out;
}
// Steckbrief: wo jemand wohnt, was diese Figur ausmacht (muss zu CAST und WERTE passen) und was man sich im Kiez erzählt
export const STECK = {
  hotte: { kiez: 'Wedding, Seitenflügel', kann: ['Aushebeln', 'Hebt dich mit dem Spezialgriff aus und legt dich flach.'], bio: 'Kennt jede Klingel im Haus und hat zu jeder eine Meinung. Der Fahrstuhl ist seit März kaputt, die Laune auch.' },
  kalle: { kiez: 'Neukölln, meist aufm Radweg', kann: ['Haken dran', 'Der einzige Boxer hier. Haken und Aufwärtshaken liegen auf eigenen Tasten.'], bio: 'Klingelt nie, schreibt aber „Kunde nicht angetroffen“. Trinkgeld gern, Ratschläge bitte an die Zentrale.' },
  nico: { kiez: 'Friedrichshain, Fünfer-WG', kann: ['Nachschub', 'Zieht jederzeit eine Flasche aus dem Kasten.'], bio: 'Die Hausarbeit ist fast fertig, also angefangen. Der Kasten ist fast leer, also gleich.' },
  jule: { kiez: 'Prenzlauer Berg, Altbau', kann: ['Alles dabei', 'Gerade, Schulter, Rundtritt. Vorn das Gemüse, hinten der Wumms.'], bio: 'Ein Lastenrad, zwei Elternabende, null Bremsbereitschaft. Der Lauch ist bio und verdammt hart.' },
  generic: { kiez: 'Mitte, ungefähr', kann: ['Schnellste Sohle', 'Keiner ist flinker auf den Beinen. Auch nicht in Plateaus.'], bio: 'Trägt Schwarz, weil es nichts Dunkleres gibt. Steht auf der Liste. Auf welcher, sagt keiner.' },
  tram: { kiez: 'Zwischen zwei Haltestellen', kann: ['Prellbock', 'Steckt mehr weg als alle anderen.'], bio: 'Türen zu heißt Türen zu. Wartet auf niemanden und kommt trotzdem fünf Minuten später.' },
  boyz: { kiez: 'Überall, wo ein Roller liegt', kann: ['Zu dritt', 'Drei Mann, die als einer zählen und alles gemeinsam machen.'], bio: 'Ein Roller, drei Meinungen. Der Akku reicht bis zur nächsten Ecke, das Ego deutlich weiter.' },
  trash: { kiez: 'Moabit, immer nach Mitternacht', kann: ['Heimlich abgestellt', 'Lässt unbeobachtet Müllsäcke stehen. Gegner stolpern drüber.'], bio: 'Die Matratze stand da schon. Der Kühlschrank auch. Er wollte nur mal gucken, ob alles in Ordnung ist.' },
  uschi: { kiez: 'Wedding, Späti an der Ecke', kann: ['Fernkampf', 'Wirft Münzen, Kaffee und Müllsäcke. Kommt ihr zu nah, dann rammt sie.'], bio: 'Ihr Späti hat seit dreißig Jahren offen, und so sieht sie auch aus. Der vierte Kaffee is der erste gute. Anschreiben is nich.' },
  kaan: { kiez: 'Kreuzberg, direkt am Kotti', kann: ['Doppelpass', 'Kann alles ordentlich. Keine Schwäche, also auch keine Ausrede.'], bio: 'Dritte Generation Kotti. Kennt jeden im Haus und jede Zeile der Hausordnung. Im August ist er weg: dreitausend Kilometer, eine Pause.' },
};
export const KURZ = { hotte: 'Hotte', kalle: 'Liefernix', nico: 'Nico', jule: 'Jule', generic: 'Generic', tram: 'T-Tram', boyz: 'Boyz', trash: 'Trash', uschi: 'Uschi', kaan: 'Kaan' }, ZUFALL = IDS.length, SPALTEN = 2;
export function makeRunde({ eingabe, spieler, los, geaendert, dauer, modus, buehne, klang = () => {}, start = [] }) {
  const el = document.querySelector('#runde'), q$ = (q) => el.querySelector(q), wand = q$('#wand'), reihe = q$('#dabei'), namen_ = q$('#namen'), bogen = q$('#steck'), api = { offen: false, laeuft: false, hinweis: '' };
  const name = (d) => (d === 't' ? 'Tastatur' : 'Controller'), auf = (f) => spieler.find((s) => s.figur === f), von = (d) => spieler.find((s) => s.dev === d), nr = (s) => spieler.indexOf(s) + 1;
  // Vier Plätze: welche Figur steht dort, auf welcher Seite kämpft sie bei 2 gegen 2
  const platz = api.platz = ['kalle', 'tram', 'generic', 'boyz'], teil = [0, 1, 0, 1]; let aktiv = null, frei_ = -1, zuletzt = '';
  start.map((q) => q.split('.')).filter(([i], n, l) => IDS.includes(i) && l.findIndex((q) => q[0] === i) === n).slice(0, 4).forEach(([i, t], n, l) => { if (l.length === 4) { platz[n] = i; teil[n] = +t ? 1 : 0; } }); if (teil.reduce((a, b) => a + b) !== 2) teil.splice(0, 4, 0, 1, 0, 1);
  Object.defineProperty(api, 'seite', { get: () => Object.fromEntries(platz.map((i, n) => [i, teil[n]])) }); api.merke = () => platz.map((i, n) => `${i}.${teil[n]}`).join('-');
  // Wer kämpft gleich: erst alle Leute, dann füllt der Computer auf
  api.dabei = () => { const da = spieler.map((q) => q.figur); return [...da, ...platz.filter((q) => !da.includes(q))].slice(0, modus.ist() === '1' ? Math.max(2, da.length) : 4); };
  // Figur f kommt auf Platz n. Steht sie schon woanders, tauschen die beiden Plätze
  const setz = (n, f) => { const alt = platz[n], m = platz.indexOf(f), s = auf(alt), o = auf(f); if (alt === f || n < 0) return; platz[n] = f; if (m >= 0) platz[m] = alt; if (s) s.figur = f; if (o) o.figur = alt; };
  const team = () => modus.ist() === '2', wuerfel = (l) => l[Math.random() * l.length | 0];
  // Zeiger auf der Wand. Er steht auf der eigenen Figur oder auf dem Zufallsplakat
  const kachel = (s) => (s.zufall ? ZUFALL : IDS.indexOf(s.figur));
  wand.innerHTML = [...IDS.map((id) => `<button type="button" role="option" data-id="${id}" style="--f:${FARBE[id]}"><span class="bild"></span><strong>${KURZ[id]}</strong><span class="wer"></span></button>`), '<button type="button" role="option" data-id="zufall"><span class="bild" aria-hidden="true">?</span><strong>Überrasch mich</strong><span class="wer"></span></button>'].join('');
  const karten = [...wand.children]; let bilder = {}; const bild = (id) => { const c = document.createElement('canvas'); c.width = 500; c.height = 400; if (bilder[id]) c.getContext('2d').drawImage(bilder[id], 0, 0); return c; };
  api.bilder = (p) => { bilder = p; karten.forEach((b) => { if (p[b.dataset.id]) b.firstElementChild.replaceChildren(bild(b.dataset.id)); }); zuletzt = ''; if (api.offen) api.male(); };
  const zeig = () => von(aktiv) || spieler[0] || null;
  const steckbrief = (id, s) => {
    const k = id + (s?.zufall ? '?' : '') + modus.ist(); if (bogen.dataset.k !== k) { bogen.dataset.k = k; bogen.style.setProperty('--f', FARBE[id]);
      if (s?.zufall) bogen.innerHTML = '<h2>Überrasch mich</h2><p class="bio">Der Kiez würfelt für dich. Einmal nehmen, dann steht jemand da. Gefällt nicht? Einfach nochmal.</p>';
      else { const c = CAST[id], t = STECK[id], g = griffliste(id); bogen.innerHTML = `<h2>${c.name}</h2><p class="her"><b>${c.style}</b> ${t.kiez}</p>${balken(id)}<p class="kann"><b>${t.kann[0]}</b> ${t.kann[1]}</p><ol class="kniffe" aria-label="Superfähigkeiten">${SUPER[id].map((q) => `<li title="${q.tipp}">${q.name}</li>`).join('')}</ol><p class="griffe"><b>Würfe</b> ${g.wuerfe}<br><b>Hebel</b> ${g.hebel}</p><p class="bio">${t.bio}</p>`; } }
  };
  const chip = (s) => `<b class="p" style="--f:${FARBE[s.figur]}">P${nr(s)}</b>`;
  api.male = () => {
    const an = zeig(), id = an?.figur || platz[0], dabei = api.dabei(), T = api.seite, z = eingabe.zeichen(an?.dev ?? 't'), t = (an?.dev ?? 't') === 't'; el.toggleAttribute('data-team', team());
    const folge = team() ? [...dabei].sort((a, b) => T[a] - T[b]) : dabei;
    // Oben: wer mitmacht
    const kopf = folge.map((f, i) => { const s = auf(f), n = platz.indexOf(f), neu = team() && i % 2 === 0 ? `<em style="--t:${TEAM[T[f]].farbe}">${TEAM[T[f]].name}</em>` : ''; return `<li${neu ? ' class="kopf"' : ''}>${neu}<button type="button" data-n="${n}" data-an="${s ? (s.bereit ? 'bereit' : 'da') : frei_ === n ? 'sucht' : ''}" style="--f:${FARBE[f]}"${s && s.dev !== 't' ? ' tabindex="-1"' : ''} aria-label="${CAST[f].name}, ${s ? `Spieler ${nr(s)}, ${name(s.dev)}${s.bereit ? ', bereit' : ''}` : 'Computer, Figur ändern'}"><span class="bild" data-id="${f}"></span><span class="wer">${s ? chip(s) + (s.bereit ? 'Bereit' : `<span class="geraet">${name(s.dev)}</span>`) : frei_ === n ? 'Wer soll’s sein?' : 'Computer'}</span></button></li>`; }).join('');
    if (kopf !== zuletzt) { const f = reihe.contains(document.activeElement) ? document.activeElement.dataset.n : null; zuletzt = kopf; reihe.innerHTML = kopf; for (const b of reihe.querySelectorAll('.bild')) b.append(bild(b.dataset.id)); if (f != null) reihe.querySelector(`[data-n="${f}"]`)?.focus({ preventScroll: true }); }
    // Links: die Wand
    const ich = von('t'), fokus = ich ? kachel(ich) : 0; karten.forEach((b, i) => { const l = spieler.filter((s) => kachel(s) === i), f = b.dataset.id, ki = !l.length && dabei.includes(f); b.dataset.an = l.length ? (l.every((s) => s.bereit) ? 'bereit' : 'da') : ki ? 'ki' : ''; b.toggleAttribute('data-aktiv', !!an && kachel(an) === i); b.lastElementChild.innerHTML = l.map(chip).join('') + (ki ? '<b class="ki">KI</b>' : ''); b.tabIndex = i === fokus ? 0 : -1; b.setAttribute('aria-selected', !!ich && kachel(ich) === i); });
    // Mitte und rechts
    const buehnenliste = spieler.length ? folge.filter(auf).map((f) => ({ id: f, farbe: FARBE[f], aktiv: auf(f) === an, bereit: auf(f).bereit })) : [{ id, farbe: FARBE[id], aktiv: true, bereit: false }]; buehne.setze(buehnenliste);
    namen_.innerHTML = buehnenliste.map((l) => { const s = auf(l.id); return `<div${l.aktiv ? ' data-aktiv' : ''}>${l.bereit ? '<i>Bereit!</i>' : ''}<strong>${KURZ[l.id]}</strong>${s && spieler.length > 1 ? chip(s) : ''}</div>`; }).join(''); steckbrief(id, an);
    // Unten: Knöpfe und Tasten für das Gerät, das zuletzt benutzt wurde
    q$('#tausch').hidden = !team() || !ich; const L = z === eingabe.zeichen('t') ? null : z.l === 'R1' ? ['L1', 'R1'] : ['LB', 'RB'], kb = (k, w) => `<span><kbd>${k}</kbd>${w}</span>`;
    q$('#hilfe_wahl').innerHTML = !spieler.length ? kb('J', 'Tastatur') + kb('✕', 'Controller') : (t ? kb('WASD', 'wählen') + kb('J', an.zufall ? 'würfeln' : an.bereit ? 'doch nicht' : 'bereit') + (team() ? kb('T', 'Team') : '') + kb('M', 'Spielart') + kb('G', 'Gegner mischen') + kb('Esc', 'raus') : kb('Stick', 'wählen') + kb(z[' '], an.zufall ? 'würfeln' : an.bereit ? 'doch nicht' : 'bereit') + (team() ? kb(z.j, 'Team') : '') + kb(z.k, 'Spielart') + kb(L[1], 'Gegner mischen') + kb(z.e, 'raus') + kb(L[0], 'Hauptmenü'));
    const n = spieler.length, b = spieler.filter((s) => s.bereit).length; q$('#stand').textContent = api.hinweis || (frei_ >= 0 ? 'Such links aus, gegen wen es geht.' : !n ? 'Drück einen Knopf auf deinem Controller, um mitzumachen.' : n > 1 && b ? `${b} von ${n} sind bereit.` : n < 4 ? `${n === 1 ? 'Eine Person' : n + ' Leute'} dabei. Mitmachen? Knopf auf dem Controller drücken.` : 'Volle Hütte. Wenn alle bereit sind, geht es los.');
  };
  api.rein = (d) => { let s = von(d); aktiv = d; if (s) return s; if (d !== 't' && spieler.length && von('t') && (spieler.length >= 4 || !dauer())) api.raus('t'); if (spieler.length >= 4) return null; const frei = platz.filter((i) => !auf(i)), se = api.seite, wo = [0, 1].map((t) => spieler.filter((q) => se[q.figur] === t).length), f = (team() && frei.find((i) => se[i] === (wo[1] < wo[0] ? 1 : 0))) || frei[0]; s = { dev: d, figur: f, bereit: false }; spieler.push(s); aktiv = d; api.hinweis = ''; geaendert(); return s; };
  api.raus = (d) => { const i = spieler.findIndex((s) => s.dev === d); if (i >= 0) { spieler.splice(i, 1); if (aktiv === d) aktiv = null; geaendert(); } };
  api.nimm = (d, f) => { const s = von(d) || api.rein(d); if (!s) return; aktiv = d; s.zufall = false; if (s.figur !== f) { s.bereit = false; setz(platz.indexOf(s.figur), f); } geaendert(); };
  // Einen Schritt über die Wand. Plakate, die schon jemand hat, werden übersprungen
  api.steuer = (d, r) => {
    const s = von(d); if (!s) return; aktiv = d; frei_ = -1; if (s.bereit) return api.male(); const n = karten.length; let i = kachel(s), x = i % SPALTEN, y = i / SPALTEN | 0; const H = Math.ceil(n / SPALTEN), belegt = (k) => k !== ZUFALL && auf(IDS[k]) && auf(IDS[k]) !== s;
    for (let k = 0; k < n; k++) { if (r === 'links' || r === 'rechts') { i = (i + (r === 'rechts' ? 1 : -1) + n) % n; } else { y = (y + (r === 'runter' ? 1 : -1) + H) % H; i = y * SPALTEN + x; if (belegt(i)) { const o = y * SPALTEN + (1 - x); if (!belegt(o)) i = o; } } if (!belegt(i)) break; }
    if (i === ZUFALL) { s.zufall = true; geaendert(); } else api.nimm(d, IDS[i]); if (d === 't' && wand.contains(document.activeElement)) karten[i].focus({ preventScroll: true }); karten[i].scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  };
  api.weiter = (d, r) => api.steuer(d, r > 0 ? 'rechts' : 'links');
  api.wuerfle = (d) => { const s = von(d) || api.rein(d); if (!s || s.bereit) return; klang('wusch', .6); api.nimm(d, wuerfel(IDS.filter((i) => i !== s.figur && !auf(i)))); };
  // Alle Computerfiguren neu auslosen
  api.mischen = () => { const rest = IDS.filter((i) => !auf(i)).sort(() => Math.random() - .5); platz.forEach((f, n) => { if (!auf(f)) platz[n] = rest.pop(); }); frei_ = -1; klang('wusch', .5); geaendert(); };
  // Seite wechseln: möglichst mit einer Computerfigur tauschen, und so, dass nacheinander jeder mal Partner wird
  api.wechsle = (f) => {
    if (!team()) return; const s = auf(f); if (s?.bereit) return; const ich = platz.indexOf(f), mein = platz.findIndex((q, n) => n !== ich && teil[n] === teil[ich]), dort = [0, 1, 2, 3].filter((n) => teil[n] !== teil[ich]), rang = (c) => { const p = dort.find((q) => q !== c), o = auf(platz[c]); return (o ? (o.bereit ? 20 : 10) : 0) + (p - mein + 4) % 4; }; const c = dort.sort((a, b) => rang(a) - rang(b))[0], o = auf(platz[c]); [teil[ich], teil[c]] = [teil[c], teil[ich]]; if (o) o.bereit = false; geaendert();
  };
  api.seitenwahl = (d) => { const s = von(d); if (s) { aktiv = d; api.wechsle(s.figur); api.male(); } };
  api.spielart = (d) => { if (d !== undefined) aktiv = d; for (const s of spieler) s.bereit = false; modus.weiter(); };
  api.bereit = (d) => { let s = von(d); aktiv = d; if (!s) { api.rein(d); return api.male(); } if (s.zufall) return api.wuerfle(d); s.bereit = !s.bereit; api.male(); if (spieler.length && spieler.every((q) => q.bereit)) api.zu(); };
  api.zurueck = (d) => { if (frei_ >= 0) { frei_ = -1; return api.male(); } const s = von(d); if (!s) return; aktiv = d; if (s.bereit) s.bereit = false; else api.raus(d); api.male(); };
  api.auf = (hinweis = '') => { api.hinweis = hinweis; frei_ = -1; for (const s of spieler) s.bereit = s.zufall = false; api.offen = true; el.hidden = false; document.body.dataset.runde = 'an'; q$('#los').textContent = api.laeuft ? 'Weiter jeht’s' : 'Los jeht’s'; api.male(); };
  api.zu = () => { for (const s of spieler) s.zufall = false; api.offen = false; api.laeuft = true; el.hidden = true; delete document.body.dataset.runde; if (el.contains(document.activeElement)) document.activeElement.blur(); los(); };
  // Maus und Finger: Plakat antippen nimmt die Figur, nochmal antippen heißt bereit. Computerplatz oben antippen, dann links die Figur dafür
  wand.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id, s = von('t'), n = frei_; if (n >= 0) { const f = id === 'zufall' ? wuerfel(IDS.filter((i) => !auf(i) && !platz.includes(i))) : id; frei_ = -1; if (!auf(f)) setz(n, f); return geaendert(); } if (id === 'zufall') return api.wuerfle('t'); if (auf(id) && auf(id) !== s) return; if (s?.figur === id && !s.zufall) return api.bereit('t'); if (s?.bereit) s.bereit = false; api.nimm('t', id); });
  reihe.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.n, s = auf(platz[n]); if (s) { if (s.dev === 't') api.bereit('t'); return; } frei_ = frei_ === n ? -1 : n; api.male(); });
  q$('#los').addEventListener('click', () => { if (spieler.length) api.zu(); else api.bereit('t'); }); q$('#tausch').addEventListener('click', () => api.seitenwahl('t')); q$('#misch').addEventListener('click', () => api.mischen());
  // Die Namen hängen an den Figuren auf der Bühne
  api.lage = () => { const l = buehne.lage(); [...namen_.children].forEach((n, i) => { if (l[i]) { n.style.transform = `translateX(calc(${l[i].x.toFixed(1)}px - 50%))`; n.style.setProperty('--b', `${(l[i].b * 2).toFixed(0)}px`); } }); };
  return api;
}
