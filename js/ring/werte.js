// Charakterwerte von 1 bis 10. Alle Figuren haben zusammen 40 Punkte. Hier stehen auch alle Formeln, damit man die Balance an einer Stelle dreht.
export const WERTE = {
  hotte: { staerke: 9, vitalitaet: 8, ausdauer: 4, tempo: 3, nehmer: 8, griff: 8 },
  kalle: { staerke: 7, vitalitaet: 6, ausdauer: 9, tempo: 8, nehmer: 6, griff: 4 },
  raya: { staerke: 4, vitalitaet: 5, ausdauer: 8, tempo: 10, nehmer: 4, griff: 9 },
  moni: { staerke: 8, vitalitaet: 9, ausdauer: 6, tempo: 5, nehmer: 9, griff: 3 },
};
export const WERT = [
  ['staerke', 'Stärke', 'Schaden mit Schlägen, Tritten und Würfen'],
  ['vitalitaet', 'Vitalität', 'Länge des Lebensbalkens'],
  ['ausdauer', 'Ausdauer', 'Puste für Angriffe und wie schnell sie zurückkommt'],
  ['tempo', 'Tempo', 'Laufen, Rennen und Schlagen'],
  ['nehmer', 'Nehmerqualität', 'Steckt mehr weg, die Deckung hält länger'],
  ['griff', 'Griffkunst', 'Hebel wirken stärker, Kontern und Befreien geht leichter'],
];
export const F = {
  leben: (w) => 60 + w.vitalitaet * 6,            // 84 bis 120
  puste: (w) => 55 + w.ausdauer * 7,              // 62 bis 125
  erholung: (w) => 7 + w.ausdauer * 1.5,          // Puste pro Sekunde
  gehen: (w) => 1.55 + w.tempo * .07, rennen: (w) => 3.35 + w.tempo * .16,
  takt: (w) => .87 + w.tempo * .022,              // Geschwindigkeit der Angriffe
  wumms: (w) => .70 + w.staerke * .05,            // Faktor auf Schaden
  haerte: (w) => 1.24 - w.nehmer * .04,           // Faktor auf erlittenen Schaden
  hebel: (w) => 13 + w.griff * 1.5,               // Gelenkschaden pro Sekunde im Hebel
  konter: (w) => .20 + w.griff * .022,            // Zeitfenster in Sekunden
  winden: (w) => .042 + w.griff * .0025 + w.staerke * .002, // Befreiung pro Tastendruck
};
export const PREIS = { j: 6, k: 12, l: 13, ' ': 5, e: 9, wurf: 14, hebel: 10, super: 0, rennen: 9 };
// Ausgleich im Schlagabtausch: lange Tritte treffen öfter und kosten weniger Leben, kurze Fäuste etwas mehr
export const REICHWEITE = { raya: .74, kalle: 1.1, moni: 1.25 };
