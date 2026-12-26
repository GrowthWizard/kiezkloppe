# Kiezkloppe

**Starten auf dem Mac** (holt das Spiel, startet es und öffnet den Browser):

```bash
git clone https://github.com/GrowthWizard/kiezkloppe.git && cd kiezkloppe && ./start.command
```

Schon geladen? Im Ordner `kiezkloppe` reicht:

```bash
git pull && ./start.command
```

Das Spiel läuft dann unter <http://localhost:4173>. Das Terminalfenster offen lassen, Ctrl+C beendet es. Beim Spielen ist kein Internet nötig. Das Repository ist privat, der Mac muss also bei GitHub angemeldet sein. Gebraucht werden nur `git` und `python3`, beide kommen mit Apples Kommandozeilenwerkzeugen. Getestet ist es in Chromium, am besten also Chrome nehmen.

## Zu mehreren spielen

Bis zu vier Leute spielen an einem Bildschirm. Es gibt eine Tastatur und bis zu vier Controller.

1. Controller per Bluetooth oder Kabel mit dem Mac verbinden. PS5: Create und PS-Taste halten, bis das Licht schnell blinkt.
2. Im Hauptmenü „Loskloppen“ wählen.
3. Wer mitspielen will, drückt einen Knopf auf dem eigenen Controller.
4. Figur aussuchen und bereit melden. Freie Plätze spielt der Computer.

Es gibt „Alle gegen alle“, „2 gegen 2“ und „Nur wir“. Bei 2 gegen 2 trifft man das eigene Team nicht, nur Arenagefahren treffen jeden.

## English

In the main menu, hold **E** on the keyboard or **△** on the controller until the bar is full. Hold again to go back to German.

## Steuerung

| Aktion | Tastatur | PS5 |
| --- | --- | --- |
| Laufen, rennen | WASD, Umschalt | L-Stick, R2 |
| Schnell, stark, spezial | J, K, L | □, △, R1 |
| Springen | Leertaste | ✕ |
| Greifen, Waffe aufheben | E | ○ |
| Blocken | I | L2 |
| Super 1, 2, 3 | 1, 2, 3 | L1 mit □, △, ○ |
| Stärkste Super | O | R3 |
| Pause | P | Options |
| Ton | N | Create |

Das Tutorial im Hauptmenü zeigt alles in zwölf kurzen Übungen.

## Ruckelt es?

Der Browser sollte Hardwarebeschleunigung nutzen und der Mac am Strom hängen. Hilft das nicht, in `js/ring/crowd.js` bei `buildCrowd` die Zahl `106` auf `50` senken, dann stehen weniger Leute am Ring.

Figuren, Orte, Technik und alle Entscheidungen stehen in [STYLE.md](STYLE.md).
