// Menü: Hauptmenü, Pause und Abschluss des Tutorials. Eine Seite ist eine Liste von Punkten, bedienbar mit Controller, Tastatur und Maus.
// Punkt: { n: Name, sub: Unterzeile, wert(): aktueller Wert, dreh(richtung): Wert ändern, tu(dev): auslösen }
export function makeMenue({ eingabe, seiten, klang }) {
  const el = document.querySelector('#menue'), liste = el.querySelector('ul'), fuss = el.querySelector('.fuss'), api = { offen: false, seite: '', i: 0, dev: 't', hinweis: '' };
  const S = () => seiten[api.seite], punkt = () => S().punkte[api.i];
  const wahl = () => [...liste.children].forEach((li, i) => { const b = li.firstElementChild; if (i === api.i) { b.setAttribute('aria-current', 'true'); if (document.activeElement !== b) b.focus({ preventScroll: true }); } else b.removeAttribute('aria-current'); });
  const werte = () => S().punkte.forEach((p, i) => { if (p.wert) liste.children[i].querySelector('em').textContent = p.wert(); });
  const hilfe = () => { const z = eingabe.zeichen(api.dev), t = api.dev === 't', dreh = !!punkt().dreh; fuss.innerHTML = (t ? '<kbd>W</kbd><kbd>S</kbd>' : '<kbd>Stick</kbd>') + 'wählen ' + (dreh ? (t ? '<kbd>A</kbd><kbd>D</kbd>' : '<kbd>Stick</kbd>') + 'ändern' : `<kbd>${t ? 'Enter' : z[' ']}</kbd>nehmen`) + (S().zurueck ? ` <kbd>${t ? 'Esc' : z.e}</kbd>zurück` : ''); };
  const setze = (i) => { const n = S().punkte.length; api.i = (i + n) % n; wahl(); hilfe(); };
  api.male = () => {
    const s = S(); el.dataset.seite = api.seite; el.querySelector('h1').innerHTML = s.titel; const p = el.querySelector('.satz'); p.textContent = api.hinweis || (typeof s.text === 'function' ? s.text() : s.text || ''); p.hidden = !p.textContent;
    liste.replaceChildren(...s.punkte.map((q, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.innerHTML = `<strong>${q.n}</strong>${q.wert ? '<span><i aria-hidden="true">◀</i><em></em><i aria-hidden="true">▶</i></span>' : q.sub ? `<span>${q.sub}</span>` : ''}`; li.append(b); return li; })); werte(); wahl(); hilfe();
  };
  api.auf = (seite, { hinweis = '', i = 0, dev } = {}) => { api.seite = seite; api.i = i; api.hinweis = hinweis; if (dev !== undefined) api.dev = dev; api.offen = true; el.hidden = false; document.body.dataset.menue = seite; api.male(); };
  api.zu = () => { if (!api.offen) return; api.offen = false; el.hidden = true; delete document.body.dataset.menue; if (el.contains(document.activeElement)) document.activeElement.blur(); };
  api.werte = () => { if (api.offen) werte(); };
  const hoch = (r) => { klang('klick', .3); setze(api.i + r); }, quer = (r) => { const p = punkt(); if (!p.dreh) return; klang('klick', .4); p.dreh(r); werte(); };
  const nimm = (dev) => { const p = punkt(); if (!p.tu) return quer(1); klang('bereit', .5); p.tu(dev); }, zurueck = (dev) => { const s = S(); if (s.zurueck) { klang('klick', .4); s.zurueck(dev); } };
  const wer = (dev) => { if (api.dev !== dev) { api.dev = dev; hilfe(); } };
  api.wer = wer;
  // Controller: Stick oder Steuerkreuz wählt, ✕ oder Options nimmt, ○ geht zurück
  api.knopf = (dev, i) => { wer(dev); if (i === 'hoch') hoch(-1); else if (i === 'runter') hoch(1); else if (i === 'links') quer(-1); else if (i === 'rechts') quer(1); else if (i === 0 || i === 9) nimm(dev); else if (i === 1) zurueck(dev); };
  api.taste = (e, k) => {
    if (k === 'tab') return; if ('wsadj '.includes(k) || k.startsWith('arrow') || k === 'enter' || k === 'escape') e.preventDefault(); else return; wer('t');
    if (k === 'w' || k === 'arrowup') hoch(-1); else if (k === 's' || k === 'arrowdown') hoch(1); else if (k === 'a' || k === 'arrowleft') quer(-1); else if (k === 'd' || k === 'arrowright') quer(1); else if (e.repeat) return; else if (k === 'escape') zurueck('t'); else nimm('t');
  };
  liste.addEventListener('focusin', (e) => { const i = +e.target.closest('button')?.dataset.i; if (i !== api.i && i >= 0) setze(i); });
  liste.addEventListener('pointermove', (e) => { const i = +e.target.closest('button')?.dataset.i; if (i !== api.i && i >= 0) { wer('t'); setze(i); } });
  liste.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); wer('t'); setze(+b.dataset.i); if (punkt().dreh) { const r = b.getBoundingClientRect(), em = b.querySelector('em').getBoundingClientRect(); quer(e.clientX && e.clientX < em.left && e.clientX > r.left + r.width * .4 ? -1 : 1); } else nimm('t'); });
  return api;
}
