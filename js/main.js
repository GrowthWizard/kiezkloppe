import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STYLES, STYLE_IDS, PLAYERS } from './styles.js';
import { FIGHTERS, FIGHTER_IDS, IDEAS, createFighter } from './fighters.js';
import { ARENAS, buildArena } from './arenas.js';
import { applyRenderer, addLights } from './stage.js';
import { shared } from './shading.js';
import { Fx } from './fx.js';
import { COPY } from './content.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const VIEWS = { figuren: 'Figuren', vergleich: 'Vergleich', arenen: 'Arenen', auswahl: 'Auswahl', kampf: 'Kampf', steckbrief: 'Steckbrief' };
const MODES = { duell: '1 gegen 1', team: '2 gegen 2', alle: 'Jeder gegen jeden' };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = { stil: 'kleister', ansicht: 'figuren', figur: 'hotte', arena: 'leo', modus: 'alle' };
const readHash = () => { const q = new URLSearchParams(location.hash.slice(1)); for (const k in S) if (q.has(k)) S[k] = q.get(k); if (!STYLES[S.stil]) S.stil = 'kleister'; if (!VIEWS[S.ansicht]) S.ansicht = 'figuren'; if (!FIGHTERS[S.figur]) S.figur = 'hotte'; if (!ARENAS[S.arena]) S.arena = 'leo'; if (!MODES[S.modus]) S.modus = 'alle'; };
const go = (o) => { Object.assign(S, o); history.replaceState(null, '', '#' + new URLSearchParams(S)); render(); };

// ---------- Renderer ----------
const canvas = $('#gl'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.autoClear = true;
const cam = new THREE.PerspectiveCamera(30, 1, .1, 120), orbit = new OrbitControls(cam, canvas); orbit.enableDamping = true; orbit.enablePan = false; orbit.minDistance = 7; orbit.maxDistance = 17; orbit.maxPolarAngle = 1.52; orbit.minPolarAngle = 1.0; orbit.minAzimuthAngle = -.55; orbit.maxAzimuthAngle = .55; orbit.enabled = false;
let W = 1, H = 1; function size() { W = innerWidth; H = innerHeight; const pr = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(pr); renderer.setSize(W, H, false); shared.uDot.value = 5.2 * pr; layoutCam(); }

// ---------- Szenen (werden erst bei Bedarf gebaut) ----------
const BG = { kleister: { hotte: '#ffbe3b', raya: '#7be0c4', kalle: '#8c7bff', moni: '#ff8f6b' }, sperrstunde: { hotte: '#223348', raya: '#2b2f45', kalle: '#24403c', moni: '#3a2a35' }, knete: { hotte: '#f0c9a4', raya: '#bfe0d2', kalle: '#f4d7a0', moni: '#b9d8ea' } };
const studios = {}, arenas = {};
function studio(sid) {
  if (studios[sid]) return studios[sid]; const st = STYLES[sid], scene = new THREE.Scene(); addLights(scene, st, 'studio', 5);
  const mat = new THREE.ShadowMaterial({ opacity: sid === 'sperrstunde' ? .55 : .26, color: sid === 'knete' ? '#5a3a2a' : '#1d1433' }), fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mat); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const fighters = {}; for (const id of FIGHTER_IDS) { const f = createFighter(st, id); f.group.visible = false; scene.add(f.group); fighters[id] = f; }
  return (studios[sid] = { scene, fighters, fx: new Fx(st, scene) });
}
function arena(sid, aid) {
  const key = sid + aid; if (arenas[key]) return arenas[key]; const st = STYLES[sid], A = buildArena(st, aid);
  const list = FIGHTER_IDS.map((id, i) => { const f = createFighter(st, id); A.scene.add(f.group); const r = new THREE.Mesh(new THREE.RingGeometry(.52, .66, 40), new THREE.MeshBasicMaterial({ color: PLAYERS[i].color, transparent: true, opacity: .95, toneMapped: false })); r.rotation.x = -Math.PI / 2; r.position.y = .025; f.group.add(r); f.ring = r; f.home = new THREE.Vector3(); return f; });
  return (arenas[key] = { A, list, fx: new Fx(st, A.scene) });
}

// ---------- Porträts für Auswahl und HUD ----------
const portraits = {};
function portrait(sid, id) {
  const k = sid + id; if (portraits[k]) return portraits[k]; const u = studio(sid), st = STYLES[sid], f = u.fighters[id], n = 220, pr = renderer.getPixelRatio();
  FIGHTER_IDS.forEach((x) => (u.fighters[x].group.visible = x === id)); f.group.position.set(0, 0, 0); f.group.rotation.y = .45; f.freeze('idle', 0); f.group.updateMatrixWorld(true);
  const h = f.headTop(), R = f.D.headR * st.prop.scale, c = new THREE.PerspectiveCamera(20, 1, .1, 30); const up = { hotte: .9, raya: 1.35, kalle: 1.0, moni: 1.7 }[id]; c.position.set(h.x, h.y + R * up + .1, h.z + R * (sid === 'knete' ? 10 : 14)); c.lookAt(h.x, h.y + R * up, h.z);
  const bg = u.scene.background; u.scene.background = new THREE.Color(BG[sid][id]); applyRenderer(renderer, st); const dot = shared.uDot.value; shared.uDot.value = 4 * pr; renderer.setScissorTest(true); renderer.setViewport(0, 0, n, n); renderer.setScissor(0, 0, n, n); renderer.render(u.scene, c);
  const o = document.createElement('canvas'); o.width = o.height = n; o.getContext('2d').drawImage(canvas, 0, canvas.height - n * pr, n * pr, n * pr, 0, 0, n, n); u.scene.background = bg; shared.uDot.value = dot; renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); return (portraits[k] = o.toDataURL());
}

// ---------- Oberfläche ----------
const esc = (t) => t.replace(/&/g, '&amp;'), btn = (attr, label, on, extra = '') => `<button type="button" ${attr} ${on == null ? '' : `aria-pressed="${on}"`} ${extra}>${esc(label)}</button>`;
const stat = (n) => { if (S.stil === 'sperrstunde') { let g = ''; for (let i = 0; i < n; i += 5) { const c = Math.min(5, n - i); g += `<svg viewBox="0 0 44 30" aria-hidden="true">${Array.from({ length: Math.min(4, c) }, (_, j) => `<path d="M${7 + j * 9} ${4 + j % 2}l${j % 2 ? 1 : -1} 22"/>`).join('')}${c === 5 ? '<path d="M1 23L42 6"/>' : ''}</svg>`; } return `<span class="tally">${g}</span>`; } return `<span class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; };
const shape = (i) => `<svg class="shape" viewBox="0 0 20 20" aria-hidden="true">${['<circle cx="10" cy="10" r="8"/>', '<path d="M10 1l9 9-9 9-9-9z"/>', '<path d="M10 2l9 16H1z"/>', '<path d="M2.500 2.500h15v15h-15z"/>'][i]}</svg>`;
const picker = () => `<div class="picker" role="group" aria-label="Figur">${FIGHTER_IDS.map((id) => `<button type="button" data-figur="${id}" aria-pressed="${id === S.figur}"><img src="${portrait(S.stil, id)}" alt=""><span>${FIGHTERS[id].short}</span></button>`).join('')}</div>`;
const moves = () => `<div class="moves">${btn('data-play="attack"', 'Angriff')}${btn('data-play="special"', 'Spezial')}</div>`;

const HUD = {
  kleister: (i, f) => `<div class="flyer"><div class="who">${shape(i)}<b>${f.short}</b><small>${PLAYERS[i].n}</small></div><div class="tabs">${Array.from({ length: 10 }, () => '<i><span>AUA!</span></i>').join('')}</div><div class="sp"><i></i></div></div>`,
  sperrstunde: (i, f) => `<div class="glass"><div class="beer"><i class="foam"></i></div></div><div class="mat"><div class="who">${shape(i)}<b>${f.short}</b></div><small>${PLAYERS[i].n}</small></div>`,
  knete: (i, f) => `<div class="plate">${Array.from({ length: 8 }, (_, j) => `<i style="--a:${j * 45}deg"></i>`).join('')}<em></em></div><div class="who">${shape(i)}<b>${f.short}</b><small>${PLAYERS[i].n}</small></div>`,
};
const T = {
  figuren() { const f = FIGHTERS[S.figur]; return `<article class="dossier"><h1>${f.name}</h1><p class="role">${f.role}. ${f.kiez}</p><blockquote>${f.quote}</blockquote><p>${f.bio}</p><dl class="stats">${Object.entries(f.stats).map(([k, v]) => `<div><dt>${k}</dt><dd aria-label="${v} von 10">${stat(v)}</dd></div>`).join('')}</dl><div class="skills"><section><h2>${f.skill[0]}</h2><p>${f.skill[1]}</p></section><section class="big"><h2>${esc(f.special[0])}</h2><p>${f.special[1]}</p></section></div></article><div class="dock">${picker()}${moves()}</div>`; },
  vergleich() { return `<div class="cols">${STYLE_IDS.map((s) => `<button type="button" class="col" data-skin="${s}" data-stil="${s}" data-goto="figuren"><strong>${STYLES[s].name}</strong><span>${STYLES[s].claim}</span></button>`).join('')}</div><div class="dock">${picker()}${moves()}</div>`; },
  arenen() { const a = ARENAS[S.arena]; return `<article class="place"><h1>${a.name}</h1><p>${a.mood}</p><section class="big"><h2>${a.gimmick}</h2><p>${a.gimmickText}</p>${btn('data-hazard', a.trigger)}</section></article><div class="dock">${arenaPick()}</div><p class="shout" hidden>${a.warn}</p>`; },
  auswahl() { return `<h1 class="vh">Figurenauswahl</h1><div class="pickbar"><div class="slots">${FIGHTER_IDS.map((id, i) => `<section style="--pc:${PLAYERS[i].color}"><div class="who">${shape(i)}<small>${PLAYERS[i].n}</small></div><b>${FIGHTERS[id].short}</b><span>${FIGHTERS[id].role}</span></section>`).join('')}</div><div class="roster"><div class="tiles">${FIGHTER_IDS.map((id, i) => `<button type="button" class="tile" data-info="${id}" style="--pc:${PLAYERS[i].color}"><img src="${portrait(S.stil, id)}" alt=""><span>${FIGHTERS[id].short}</span><small>${PLAYERS[i].n}</small></button>`).join('')}${IDEAS.map((x, i) => `<button type="button" class="tile soon" data-idea="${i}"><u>${x[0][0]}</u><span>${x[0]}</span></button>`).join('')}</div><p class="info" aria-live="polite"></p></div></div>`; },
  kampf() { const used = MODE_SLOTS[S.modus]; return `<div class="hud" data-n="${used.length}">${used.map((i) => `<section class="pl" data-p="${i}" data-side="${sideOf(i)}" style="--pc:${PLAYERS[i].color};--hp:1;--sp:0">${HUD[S.stil](i, FIGHTERS[FIGHTER_IDS[i]])}</section>`).join('')}<div class="clock"><small>${S.stil === 'sperrstunde' ? 'Letzte Runde' : S.stil === 'knete' ? 'Noch' : 'Runde 2'}</small><b>0:42</b></div></div><div class="dock"><div class="seg" role="group" aria-label="Modus">${Object.entries(MODES).map(([k, v]) => btn(`data-modus="${k}"`, v, k === S.modus)).join('')}</div>${arenaPick()}<div class="moves">${btn('data-blow', 'Treffer')}${btn('data-hazard', ARENAS[S.arena].trigger)}</div></div><p class="shout" hidden>${ARENAS[S.arena].warn}</p>`; },
  steckbrief() { const c = COPY[S.stil], s = STYLES[S.stil]; return `<article class="sheet"><header><h1>${s.name}</h1><p class="lead">${c.pitch}</p></header>
    <section class="names"><h2>Vorschläge für den Spielnamen</h2>${c.names.map((n) => `<b>${esc(n)}</b>`).join('')}</section>
    <section class="pal"><h2>Farben</h2><ul>${c.colors.map(([n, h]) => `<li><i style="background:${h}"></i><span>${n}</span><code>${h}</code></li>`).join('')}</ul></section>
    <section class="facts"><h2>Bildsprache</h2><dl><dt>Vorbild</dt><dd>${c.roots}</dd><dt>Oberfläche</dt><dd>${c.shading}</dd><dt>Körperbau</dt><dd>${c.body}</dd><dt>Bewegung</dt><dd>${c.motion}</dd><dt>Schriften</dt><dd>${c.type.join(' und ')}</dd></dl></section>
    <section class="risk"><h2>Bis morgen machbar?</h2><dl><dt>Aufwand: ${c.effort}</dt><dd>${c.effortText}</dd><dt>Risiko: ${c.risk}</dt><dd>${c.riskText}</dd><dt>Haken</dt><dd>${c.catch}</dd></dl></section></article>`; },
};
const arenaPick = () => `<div class="seg" role="group" aria-label="Arena">${Object.values(ARENAS).map((a) => btn(`data-arena="${a.id}"`, a.id === 'leo' ? 'Leopoldplatz' : 'Warschauer Brücke', a.id === S.arena)).join('')}</div>`;
const MODE_SLOTS = { duell: [0, 1], team: [0, 1, 2, 3], alle: [0, 1, 2, 3] };
const sideOf = (i) => (S.modus === 'duell' ? i : i < 2 ? 0 : 1);

let lastView = '';
function render() {
  if (lastView !== S.ansicht) { lastView = S.ansicht; turn = .5; }
  for (const u of [...Object.values(studios), ...Object.values(arenas)]) u.fx.clear();
  document.body.dataset.style = S.stil; document.body.dataset.view = S.ansicht;
  $('.styles').innerHTML = STYLE_IDS.map((s) => `<button type="button" data-skin="${s}" data-stil="${s}" aria-pressed="${s === S.stil}">${STYLES[s].name}</button>`).join('');
  $('nav').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button type="button" data-ansicht="${k}" ${k === S.ansicht ? 'aria-current="page"' : ''}>${v}</button>`).join('');
  $('#ui').innerHTML = T[S.ansicht](); $('#tags').innerHTML = ''; if (S.ansicht === 'auswahl') info(FIGHTERS.hotte.name, FIGHTERS.hotte.quote);
  prepare();
}
const info = (a, b) => { const p = $('.info'); if (p) p.innerHTML = `<b>${esc(a)}</b> ${esc(b)}`; };

// ---------- Ansicht vorbereiten ----------
let turn = .5, now = 0, fight = null;
const place = { duell: [[-1.55, .7], [1.55, .7]], team: [[-1.35, 1.2], [-3.1, -.2], [1.45, 1.2], [3.1, -.2]], alle: [[-3.3, .1], [-1.15, 1.3], [1.15, .1], [3.3, .5]] };
function prepare() {
  const v = S.ansicht; orbit.enabled = v === 'arenen' || v === 'kampf'; fight = null;
  if (v === 'figuren' || v === 'vergleich' || v === 'auswahl' || v === 'steckbrief') for (const s of v === 'vergleich' ? STYLE_IDS : [S.stil]) {
    const u = studio(s); FIGHTER_IDS.forEach((id) => { const f = u.fighters[id]; f.group.visible = v === 'auswahl' || (v !== 'steckbrief' && id === S.figur); f.group.position.set(0, 0, 0); f.play('idle', now); f.last = -1; });
    u.scene.background = new THREE.Color(v === 'auswahl' || v === 'steckbrief' ? { kleister: '#3d2a7a', sperrstunde: '#1b2636', knete: '#a9cfc4' }[s] : BG[s][S.figur]);
  } else {
    const a = arena(S.stil, S.arena), slots = v === 'kampf' ? MODE_SLOTS[S.modus] : []; a.list.forEach((f, i) => { const on = slots.includes(i); f.group.visible = on; if (!on) return; const p = place[S.modus][slots.indexOf(i)]; f.home.set(p[0], 0, p[1]); f.group.position.copy(f.home); f.play('idle', now); f.last = -1; });
    if (v === 'kampf') { const foes = { duell: { 0: [1], 1: [0] }, team: { 0: [2], 1: [3], 2: [0], 3: [1] }, alle: { 0: [1], 1: [0, 2], 2: [3], 3: [2, 1] } }[S.modus]; fight = { a, slots, foes, hp: [1, .8, .9, .7], sp: [.6, 1, .3, .8], next: now + 1.0, n: 0, act: null }; slots.forEach((i) => { a.list[i].target = foes[i][0]; }); paintHud(); $('#tags').innerHTML = slots.map((i) => `<div class="tag" data-t="${i}" style="--pc:${PLAYERS[i].color}">${shape(i)}<b>${PLAYERS[i].n}</b></div>`).join(''); }
  }
  layoutCam();
}
function layoutCam() {
  cam.clearViewOffset(); cam.aspect = W / H; const v = S.ansicht;
  if (v === 'arenen' || v === 'kampf') { const A = ARENAS[S.arena], k = Math.max(1, 1.62 / cam.aspect) * (v === 'kampf' ? .86 : 1); cam.fov = 30; cam.position.set(A.cam[0], A.cam[1], A.cam[2] * k); orbit.maxDistance = 17 * Math.max(1, k); const fog = arena(S.stil, S.arena).A.scene.fog; if (fog?.isFog) { fog.near = 12 * Math.max(1, k); fog.far = 46 * Math.max(1, k); } orbit.target.set(A.look[0], A.look[1] - (v === 'kampf' ? .15 : .1), 0); orbit.update(); if (v === 'kampf' && S.stil === 'sperrstunde') cam.setViewOffset(W, H, 0, H * .11, W, H); }
  else if (v === 'figuren') { cam.fov = 24; cam.position.set(0, 1.5, W > 900 ? 9.1 : 17); cam.lookAt(0, .98, 0); if (W > 900) cam.setViewOffset(W, H, W * .21, 0, W, H); else cam.setViewOffset(W, H, 0, H * .19, W, H); }
  else if (v === 'auswahl') { cam.fov = 22; cam.position.set(0, 1.5, 14.2 * Math.max(1, 1.5 / cam.aspect)); cam.lookAt(0, .62, 0); }
  cam.updateProjectionMatrix();
}

// ---------- Kampfvorschau ----------
const WORDS = ['KLATSCH', 'RUMMS', 'AUA', 'ZACK', 'BATZ', 'SCHELLE'], v3 = new THREE.Vector3();
function paintHud() { for (const i of fight.slots) { const e = $(`.pl[data-p="${i}"]`); if (!e) continue; e.style.setProperty('--hp', fight.hp[i]); e.style.setProperty('--sp', fight.sp[i]); e.classList.toggle('ready', fight.sp[i] >= 1); $$('.tabs i', e).forEach((x, j) => x.classList.toggle('off', j >= Math.ceil(fight.hp[i] * 10))); $$('.plate i', e).forEach((x, j) => x.classList.toggle('off', j >= Math.ceil(fight.hp[i] * 8))); } }
function blow() {
  const F = fight; if (!F || F.act) return; const i = F.slots[F.n % F.slots.length], foe = F.foes[i][F.n % F.foes[i].length], sp = F.sp[i] >= 1; F.n++; const f = F.a.list[i]; f.target = foe; F.act = { i, foe, sp, t: now }; f.play(sp ? 'special' : 'attack', now); if (sp) F.sp[i] = 0;
}
function pop(word, p) { const e = document.createElement('div'); e.className = 'pop'; e.textContent = word; v3.copy(p).project(cam); e.style.left = (v3.x * .5 + .5) * W + 'px'; e.style.top = (-v3.y * .5 + .5) * H + 'px'; e.style.setProperty('--r', (Math.random() * 16 - 8).toFixed(1) + 'deg'); $('#tags').append(e); setTimeout(() => e.remove(), 850); }
function stepFight(dt) {
  const F = fight, L = F.a.list; if (!calm && now > F.next && !F.act) { blow(); F.next = now + 2.1; }
  for (const i of F.slots) { const f = L[i], t = L[f.target], act = F.act && F.act.i === i; v3.copy(t.group.position).sub(f.group.position); const ry = Math.atan2(v3.x, v3.z); let d = ry - f.group.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.group.rotation.y += d * Math.min(1, dt * 9);
    const goal = f.home.clone(); if (act && now - F.act.t < (F.act.sp ? 1.3 : .8)) { const dir = t.home.clone().sub(f.home), len = dir.length(); goal.addScaledVector(dir.normalize(), Math.max(0, len - (F.act.sp ? 1.9 : 1.35))); } f.group.position.lerp(goal, 1 - Math.exp(-dt * 7));
    f.update(now, (_, kind) => { const foe = L[F.act?.foe ?? f.target], fi = F.act?.foe ?? f.target, dir = foe.group.position.clone().sub(f.group.position).setY(0).normalize(), p = foe.group.position.clone().setY(1.25); if (kind === 'special') F.a.fx.special(f.def.id, f.group.position, dir); F.a.fx.hit(p, dir, f.def.id); foe.play('hurt', now + (kind === 'special' ? .15 : 0)); F.hp[fi] = F.hp[fi] <= .12 ? 1 : Math.max(.05, F.hp[fi] - (kind === 'special' ? .32 : .13)); F.sp[i] = Math.min(1, F.sp[i] + .34); F.sp[fi] = Math.min(1, F.sp[fi] + .15); paintHud(); pop(kind === 'special' ? f.def.special[0].split(',')[0] : WORDS[F.n % WORDS.length], p.setY(1.9)); });
  }
  if (F.act && now - F.act.t > (F.act.sp ? 2.4 : 1.3)) F.act = null;
  for (const i of F.slots) { const e = $(`.tag[data-t="${i}"]`); if (!e) continue; const f = L[i], h = f.headTop(), R = f.D.headR * STYLES[S.stil].prop.scale; v3.set(h.x, h.y + R * ({ hotte: 2.25, raya: 3.3, kalle: 2.3, moni: 3.5 }[f.def.id]) + .1, h.z).project(cam); e.style.transform = `translate(-50%,-100%) translate(${(v3.x * .5 + .5) * W}px,${(-v3.y * .5 + .5) * H}px)`; }
}

// ---------- Bildschleife ----------
let prev = performance.now(), hazardOn = false;
const dirOf = (y) => new THREE.Vector3(Math.sin(y), 0, Math.cos(y));
function hero(u, st, dt) { const f = u.fighters[S.figur]; f.group.rotation.y = turn; f.update(now, (_, k) => { const d = dirOf(turn), p = d.clone().multiplyScalar(1.1).setY(1.2); if (k === 'special') u.fx.special(f.def.id, f.group.position, d); u.fx.hit(p, d, f.def.id); }); u.fx.update(dt); applyRenderer(renderer, st); }
function frame(dt) {
  now += dt; const v = S.ansicht, st = STYLES[S.stil]; renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  if (v === 'figuren') { const u = studio(S.stil); hero(u, st, dt); renderer.render(u.scene, cam); }
  else if (v === 'vergleich') { renderer.setScissorTest(true); const wide = W > 760, cw = wide ? W / 3 : W, ch = wide ? H : (H - 200) / 3, c = cmpCam; STYLE_IDS.forEach((s, i) => { const u = studio(s); hero(u, STYLES[s], dt); const x = wide ? i * cw : 0, y = wide ? 0 : H - 100 - (i + 1) * ch; c.aspect = cw / ch; c.fov = 24; const k = wide ? Math.max(1, .82 / c.aspect) : .86; c.position.set(0, 1.5, (wide ? 9.2 : 8.2) * k); c.lookAt(0, wide ? 1.3 : 1.1, 0); c.updateProjectionMatrix(); renderer.setViewport(x, y, cw, ch); renderer.setScissor(x, y, cw, ch); renderer.render(u.scene, c); }); }
  else if (v === 'auswahl') { const u = studio(S.stil), half = Math.tan(cam.fov * Math.PI / 360) * cam.position.z * cam.aspect; FIGHTER_IDS.forEach((id, i) => { const f = u.fighters[id]; f.group.position.x = (i - 1.5) * half * .46; f.group.rotation.y = turn * .7 - f.group.position.x * .09; f.update(now, (_, k) => { const p = f.group.position.clone().setY(1.2); if (k === 'special') u.fx.special(id, f.group.position, dirOf(f.group.rotation.y)); }); }); u.fx.update(dt); applyRenderer(renderer, st); renderer.render(u.scene, cam); }
  else if (v === 'steckbrief') { const u = studio(S.stil); applyRenderer(renderer, st); renderer.render(u.scene, cam); }
  else { const a = arena(S.stil, S.arena); a.A.update(calm && !a.A.active() ? 0 : now); if (fight) stepFight(dt); a.fx.update(dt); orbit.update(); applyRenderer(renderer, st); renderer.render(a.A.scene, cam); const on = a.A.active(); if (on !== hazardOn) { hazardOn = on; const e = $('.shout'); if (e) e.hidden = !on; } }
}
const cmpCam = new THREE.PerspectiveCamera(24, 1, .1, 60);
renderer.setAnimationLoop((t) => { const dt = Math.min(.05, Math.max(0, (t - prev) / 1000)); prev = t; if (ready) frame(dt); });

// ---------- Eingaben ----------
const play = (k) => { for (const s of S.ansicht === 'vergleich' ? STYLE_IDS : [S.stil]) studio(s).fighters[S.figur].play(k, now); };
const hazard = () => arena(S.stil, S.arena).A.trigger();
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, keep = document.activeElement === b;
  if (d.goto) go({ stil: d.stil, ansicht: d.goto }); else if (d.stil) go({ stil: d.stil }); else if (d.ansicht) go({ ansicht: d.ansicht }); else if (d.figur) go({ figur: d.figur }); else if (d.arena) go({ arena: d.arena }); else if (d.modus) go({ modus: d.modus });
  else if (d.play) return play(d.play); else if ('hazard' in d) return hazard(); else if ('blow' in d) return blow(); else if (d.info) { studio(S.stil).fighters[d.info].play('special', now); return info(FIGHTERS[d.info].name, FIGHTERS[d.info].quote); } else if (d.idea) { const x = IDEAS[d.idea]; return info(`${x[0]}, ${x[1]}.`, x[2]); }
  if (keep) { const k = ['stil', 'ansicht', 'figur', 'arena', 'modus'].find((q) => d[q]); k && $(`button[data-${k}="${d[k]}"]`)?.focus(); } });
let drag = null; canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (drag == null || orbit.enabled) return; turn += (e.clientX - drag) * .009; drag = e.clientX; }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => (drag = null));
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const i = FIGHTER_IDS.indexOf(S.figur); if ('123'.includes(e.key)) go({ stil: STYLE_IDS[e.key - 1] }); else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && (S.ansicht === 'figuren' || S.ansicht === 'vergleich')) go({ figur: FIGHTER_IDS[(i + (e.key === 'ArrowRight' ? 1 : 3)) % 4] }); });
addEventListener('resize', size); addEventListener('hashchange', () => { readHash(); render(); });

// ---------- Start ----------
let ready = false; readHash();
await Promise.all(['"Dela Gothic One"', '"Grenze Gotisch"', 'Chango'].map((f) => document.fonts.load(`700 40px ${f}`, 'Ää§')));
size(); render(); ready = true; $('#load').remove();
// Für Prüfungen: feste Zeitschritte und Messung der reinen Renderzeit
window.lab = { S, go, frame, step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) frame(dt); }, hazard, blow, play, turn: (x) => (turn = x), hud: (hp) => { fight.hp = hp; paintHud(); },
  bench(n = 120) { const gl = renderer.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { frame(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { ms: +((performance.now() - t) / n).toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, px: [canvas.width, canvas.height] }; } };
