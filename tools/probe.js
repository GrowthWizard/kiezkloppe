// Entwicklerwerkzeug: Kontaktbogen einer Fähigkeit. Im Spiel in der Konsole:
//   const p = await import('/tools/probe.js'); await p.bogen([['kalle', 1], ['tram', 2]], [.3, .8, 1.4, 2])
const lab = () => window.lab, warte = (n) => new Promise((ok) => setTimeout(ok, n));
export async function kampf(ids, ort = 'leo', gegner = '3') { const l = lab(); l.hold = true; l.spieler.length = 0; l.runde.platz.splice(0, 4, ...ids); l.menue.zu(); l.runde.zu_(); await l.go({ ansicht: 'ring', ort, gegner, gefahr: 'aus' }); for (let i = 0; i < 80 && l.fight.list.map((f) => f.id).sort().join() !== [...ids].slice(0, l.fight.list.length).sort().join(); i++) await warte(50); return l.fight; }
const RUHE = ['hotte', 'jule', 'kalle', 'nico'];
export async function bogen(liste, zeiten, { d = 1.6, ort = 'leo', nah = 5.2, breite = 300, auf = null, tu = null } = {}) {
  const l = lab(), B = document.createElement('canvas'), h = breite * .72 | 0; B.width = zeiten.length * breite; B.height = liste.length * h; const x = B.getContext('2d'), log = [];
  for (const [z, [id, n]] of liste.entries()) {
    const F = await kampf([id, ...RUHE.filter((q) => q !== id).slice(0, 3)], ort); F.neu(); F.leeren(); const a = F.list.find((f) => f.id === id), o = F.list.filter((f) => f !== a); F.regen = false;
    for (const f of F.list) { f.think = () => {}; f.in = { x: 0, z: 0 }; f.clip = null; } a.p.set(-d / 2, 0, 0); a.yaw = Math.PI / 2; o.forEach((f, i) => { f.p.set(d / 2 + (i ? .5 : 0), 0, [0, 1.1, -1.1][i]); f.yaw = -Math.PI / 2; }); a.target = () => o[0];
    lab().view.az = .35; lab().view.el = .22; auf?.(F, a, o); l.step(20); const vor = o.map((f) => f.leben), eig = a.leben; a.power = 3; if (n) a.act('' + n); tu?.(F, a, o); let t = 0;
    zeiten.forEach((q, i) => { l.view.user = 9; l.step(Math.max(1, Math.round((q - t) * 60))); t = q; const c = l.r.domElement, W = Math.min(c.width, c.height / .72) * .82, H = W * .72; x.drawImage(c, (c.width - W) / 2, (c.height - H) / 2, W, H, i * breite, z * h, breite, h); });
    x.fillStyle = '#fff'; x.fillRect(z ? 0 : 0, z * h, 150, 18); x.fillStyle = '#000'; x.font = '14px sans-serif'; x.fillText(`${id} ${n}`, 4, z * h + 14); log.push(`${id} ${n}: Schaden ${o.map((f, i) => (vor[i] - f.leben).toFixed(0)).join('/')} selbst ${(eig - a.leben).toFixed(0)} clips ${o.map((f) => f.clip?.n || '-').join('/')}`);
  }
  document.getElementById('_bogen')?.remove(); B.id = '_bogen'; B.style.cssText = `position:fixed;inset:0;z-index:99;width:100vw;height:auto;background:#000`; document.body.append(B); return log.join('\n');
}
