// Charakterwerte von 1 bis 10. Alle Figuren haben zusammen 40 Punkte. Hier stehen auch alle Formeln, damit man die Balance an einer Stelle dreht.
export const WERTE = {
  hotte: { staerke: 9, vitalitaet: 8, ausdauer: 4, tempo: 3, nehmer: 8, griff: 8 },
  kalle: { staerke: 6, vitalitaet: 7, ausdauer: 8, tempo: 9, nehmer: 6, griff: 4 },
  nico: { staerke: 8, vitalitaet: 8, ausdauer: 5, tempo: 5, nehmer: 9, griff: 5 },
  jule: { staerke: 7, vitalitaet: 7, ausdauer: 8, tempo: 7, nehmer: 5, griff: 6 },
  generic: { staerke: 4, vitalitaet: 5, ausdauer: 8, tempo: 10, nehmer: 4, griff: 9 },
  tram: { staerke: 7, vitalitaet: 9, ausdauer: 5, tempo: 2, nehmer: 10, griff: 7 },
  boyz: { staerke: 7, vitalitaet: 9, ausdauer: 6, tempo: 6, nehmer: 7, griff: 5 },
  trash: { staerke: 7, vitalitaet: 7, ausdauer: 6, tempo: 6, nehmer: 8, griff: 6 },
  uschi: { staerke: 5, vitalitaet: 6, ausdauer: 9, tempo: 6, nehmer: 5, griff: 9 },
  kaan: { staerke: 7, vitalitaet: 7, ausdauer: 7, tempo: 7, nehmer: 6, griff: 6 },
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
export const REICHWEITE = { hotte: .88, generic: .69, kalle: 1.40, nico: 1.2, jule: 1.12, tram: 1.24, boyz: .87, trash: 1.05, uschi: 1, kaan: 1.04 };
// Laufende Zustände aus den Superfähigkeiten: Faktor auf Tempo, Angriffstakt, erlittenen und ausgeteilten Schaden
export const RAUSCH = { turbo: { gehen: 1.45, rennen: 1.5, takt: 1.25 }, bier: { steckt: .5 }, trio: { teilt: 1.45 } };
