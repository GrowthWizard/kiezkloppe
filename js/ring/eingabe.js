// Bis zu vier Controller plus Tastatur. Controller werden bei jedem Bild abgefragt, der Browser zeigt sie erst nach dem ersten Tastendruck.
// Belegung nach dem Standard-Layout: 0 ✕, 1 ○, 2 □, 3 △, 4 L1, 5 R1, 6 L2, 7 R2, 8 Create, 9 Options, 10 L3, 11 R3, 12 bis 15 Steuerkreuz
export const ZEICHEN = {
  ps: { j: '□', k: '△', l: 'R1', e: '○', ' ': '✕', block: 'L2', run: 'R2', o: 'R3', 1: 'L1 □', 2: 'L1 △', 3: 'L1 ○', start: 'Options' },
  xbox: { j: 'X', k: 'Y', l: 'RB', e: 'B', ' ': 'A', block: 'LT', run: 'RT', o: 'R3', 1: 'LB X', 2: 'LB Y', 3: 'LB B', start: 'Menü' },
  t: { j: 'J', k: 'K', l: 'L', e: 'E', ' ': 'Leertaste', block: 'I', run: 'Umschalt', o: 'O', 1: '1', 2: '2', 3: '3', start: 'P' },
};
const TASTE = { 0: ' ', 1: 'e', 2: 'j', 3: 'k', 5: 'l', 11: 'o', 17: 'o' }, SUPERTASTE = { 2: '1', 3: '2', 1: '3' };
const sony = (id) => /054c|dualsense|dualshock|playstation|^wireless controller/i.test(id);
export const art = (gp) => (sony(gp?.id || '') ? 'ps' : 'xbox');
// Liefert Knöpfe und Stick immer im Standard-Layout, auch wenn der Browser den PlayStation-Controller roh durchreicht
export function lesen(gp) {
  const roh = gp.mapping !== 'standard' && sony(gp.id), b = (i) => { const q = gp.buttons[i]; return q ? (typeof q === 'number' ? q : Math.max(q.value, q.pressed ? 1 : 0)) : 0; }, kn = new Array(18).fill(0);
  if (roh) { [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11].forEach((q, i) => { kn[i] = b(q); }); kn[17] = b(13); const h = gp.axes[9]; if (h !== undefined && h >= -1.01 && h <= 1.01 && gp.axes.length > 9) { const n = Math.round((h + 1) * 3.5); if ([7, 0, 1].includes(n)) kn[12] = 1; if ([1, 2, 3].includes(n)) kn[15] = 1; if ([3, 4, 5].includes(n)) kn[13] = 1; if ([5, 6, 7].includes(n)) kn[14] = 1; } } else for (let i = 0; i < 18; i++) kn[i] = b(i);
  let x = gp.axes[0] || 0, y = gp.axes[1] || 0; const l = Math.hypot(x, y); if (l < .22) x = y = 0; else { const k = Math.min(1, (l - .22) / .7) / l; x *= k; y *= k; } x += (kn[15] > .5) - (kn[14] > .5); y += (kn[13] > .5) - (kn[12] > .5); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } return { kn, x, y };
}
export function makeEingabe({ knopf, weg }) {
  const vor = new Map(), stand = new Map();
  const pads = () => { let l = []; try { l = [...(navigator.getGamepads?.() || [])]; } catch { /* in diesem Browser gesperrt */ } return l.filter((g) => g && g.connected && g.buttons.length >= 4); };
  addEventListener('gamepaddisconnected', (e) => { vor.delete(e.gamepad.index); stand.delete(e.gamepad.index); weg(e.gamepad.index); });
  return {
    pads, stand, TASTE,
    // Fragt alle Controller ab und meldet nur frisch gedrückte Knöpfe
    lies() {
      const da = new Set(); for (const gp of pads()) { const s = lesen(gp), alt = vor.get(gp.index) || { an: [], r: 0, h: 0 }; da.add(gp.index); stand.set(gp.index, s); const an = s.kn.map((q) => q > .5), r = s.x > .6 ? 1 : s.x < -.6 ? -1 : 0, h = s.y > .6 ? 1 : s.y < -.6 ? -1 : 0; an.forEach((q, i) => { if (q && !alt.an[i]) { const f = an[4] && SUPERTASTE[i] ? SUPERTASTE[i] : TASTE[i]; knopf(gp.index, i, f, gp); } }); if (r && r !== alt.r) knopf(gp.index, r > 0 ? 'rechts' : 'links', null, gp); if (h && h !== alt.h) knopf(gp.index, h > 0 ? 'runter' : 'hoch', null, gp); vor.set(gp.index, { an, r, h }); }
      for (const i of [...stand.keys()]) if (!da.has(i)) { stand.delete(i); vor.delete(i); weg(i); }
    },
    zeichen(dev) { return dev === 't' ? ZEICHEN.t : ZEICHEN[art(pads().find((g) => g.index === dev))]; },
    ruettel(dev, k) { if (dev === 't') return; const a = pads().find((g) => g.index === dev)?.vibrationActuator; a?.playEffect?.('dual-rumble', { duration: 70 + k * 190, strongMagnitude: Math.min(1, k), weakMagnitude: Math.min(1, k * .8) })?.catch?.(() => {}); },
  };
}
