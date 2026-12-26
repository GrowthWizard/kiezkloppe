# Stil des Berliner Prügelspiels

**Status: Der Look ist freigegeben (25.12.2026): Kleister in der realistischen Fassung.** Danach dazugekommen, Rückmeldung steht aus: Publikum, Block, Powerleiste, vier Controller, Griffsystem mit Hebeln und Würfen, Charakterwerte, 2 gegen 2. Am 26.12.2026 hat der Nutzer Besetzung, Orte und Waffen neu festgelegt: Raya und Späti-Moni sind raus, Nico, Jule, Generic, Yellow-Train und die Scooter-Boyz sind neu, dazu der Christopher Street Day.

| Entscheidung | Wert |
| --- | --- |
| Stil | Kleister: kräftige Farben, Siebdruckraster, Tintenkontur |
| Körper und Gesichter | Echte menschliche Proportionen, Gesichter, Hände und Kleidung mit Falten. Nur erwachsene, erfundene Personen |
| Kampfplatz | Rund, 5,3 m Radius, komplett von 106 Leuten umringt, bei jedem Laden neu gewürfelt |
| Bewegung | Frei in jede Richtung, Kamera folgt |
| Spielname | Arbeitstitel Kiezkloppe, steht im Hauptmenü. Noch nicht endgültig bestätigt |

## Ansehen

`start.command` doppelklicken oder im Ordner `style-lab` starten:

```bash
python3 serve.py 4173
```

Dann <http://localhost:4173> öffnen. Alles liegt lokal, Internet ist nicht nötig. Der erste Vergleich der drei Stile liegt unter `vergleich.html`.

Die Seite ist inzwischen zu viert spielbar: 1 gegen 1, 2 gegen 2 und jeder gegen jeden, mit Leben, K.o., Sieg, automatischer neuer Runde, Ton und Arenagefahren.

## Hauptmenü und Tutorial

- **Hauptmenü:** erscheint bei jedem Start. Die vier zuletzt gewählten Figuren stehen zur Aufstellung, es läuft kein Kampf. Punkte: Loskloppen, Tutorial, Figuren, Ort, Gefahren, Ton. Stick oder W und S wählen, ✕ oder Enter nimmt, links und rechts ändern Ort, Gefahren und Ton.
- **Zurück ins Hauptmenü:** Knopf oben links, L1 oder H auf der Seite „Wer haut mit?“, ○ oder Escape bei den Figuren.
- **Tutorial:** zwölf Übungen für eine Person, mit den Zeichen des benutzten Geräts: Laufen, Rennen, Schnell, Stark, Spezial, Sprung, Block, Wurf, Hebel, Konter, Waffe, Super. Jede geschaffte Übung reißt einen Zettel vom Aushang ab. Niemand geht k. o. Options oder P öffnet Pause mit Überspringen und Von vorn.
- **Dateien:** `js/ring/menue.js` (Bedienung), Menüpunkte unten in `js/ring/main.js`, Übungen und Texte in `UEBUNGEN` in `js/ring/schule.js`.

## Kampfstile

| Figur | Stil | J | K | L |
| --- | --- | --- | --- | --- |
| Hausmeister Hotte | Ringer | Ellbogen, Schulter | Schulterramme | Aushebeln mit Bodenkontrolle |
| Kalle Kettenblatt | Boxer | Gerade, Gerade, Haken | Aufwärtshaken | Seitwärtshaken |
| Sterni-Nico | Student | Schelle links, Schelle rechts | Knie | Flasche aus dem Kasten |
| Lastenrad-Jule | Kiezmutter | Gerade, Gerade, Haken | Schulterramme | Hoher Rundtritt |
| Generic | Mitte | Fronttritt, Rundtritt | Hoher Rundtritt | Drehtritt |
| Yellow-Train | Straßenbahner | Schelle links, Schelle rechts | Schulterramme | Aufwärtshaken |
| Scooter-Boyz | Rudel | Gerade, Gerade, Haken | Knie | Hoher Rundtritt |

Worauf der Witz zielt: bei Kalle auf den Lieferjob (eigene Marke, kein echtes Logo), bei den Scooter-Boyz auf das Machogehabe, das sich selbst widerlegt. Herkunft und Religion sind nie die Pointe. Bitte bei neuen Sprüchen so lassen.

Alle: WASD laufen, Umschalt rennen, Leertaste springen, in der Luft oder im Rennen J, K oder L für den Sprungtritt. E greift den Gegner. Ist keiner nah, nimmt es eine Waffe vom Boden oder am Rand aus dem Publikum. Mit Waffe schlägt J damit zu.

## Vier Controller

Controller per USB oder Bluetooth verbinden und einen Knopf drücken, erst dann sieht ihn der Browser. Die Beitrittsseite „Wer haut mit?“ öffnet sich von selbst. Stick links oder rechts wählt die Figur, ✕ meldet bereit, ○ geht raus. Sind alle bereit, geht es los. Freie Plätze spielt der Computer. Wird ein Controller getrennt, hält das Spiel an.

| Aktion | PlayStation | Xbox | Tastatur |
| --- | --- | --- | --- |
| Laufen, rennen | Stick oder Steuerkreuz, R2 | Stick, RT | WASD, Umschalt |
| Schnell, stark, Spezial | □, △, R1 | X, Y, RB | J, K, L |
| Springen | ✕ | A | Leertaste |
| Greifen, Waffe | ○ | B | E |
| Blocken | L2 | LT | I |
| Super 1, 2, 3 | L1 mit □, △, ○ | LB mit X, Y, B | 1, 2, 3 |
| Stärkste Super | R3 | R3 | O |
| Pause | Options | Menü | P |

Die Zuordnung steht in `js/ring/eingabe.js`. Meldet der Browser einen PlayStation-Controller ohne Standardbelegung, greift eine eigene Zuordnung. Sie ist aus dem Gedächtnis gesetzt und nur simuliert geprüft. Ein echter PS5-Controller funktioniert, das hat der Nutzer am 26.12.2026 getestet. Mehrere gleichzeitig sind noch nicht ausprobiert. Vier Controller sind das Maximum, die Tastatur kann einen davon ersetzen.

## Waffen

Zuschauende halten sie hin oder werfen alle 9 bis 15 Sekunden eine in den Ring. Werte und Vorrat je Ort stehen in `js/ring/waffen.js`.

| Waffe | Hält | Wirkung |
| --- | --- | --- |
| Glasflasche | 1 Treffer | Zerbricht, tut ordentlich weh |
| Bio-Lauch | 4 | Schwach, aber zäh |
| Dönerspieß | 2 | Lange Reichweite, brennt nach |
| Pömpel | 1 | Bleibt im Gesicht kleben, man sieht nichts |
| Ampelmännchen | 2 | Schwer, beim ersten Treffer bleibt man stehen |
| Taubenfutter | 1 | Tauben fallen über den Getroffenen her |
| Regenbogenfahne | 3 | Wen sie trifft, der tanzt. Nur beim Christopher Street Day |

## Orte

Im Kampf sieht man nur einen schmalen Streifen über den Köpfen des Publikums. Wahrzeichen sind deshalb niedrig gebaut (höchstens etwa 10 m) und stehen mit ganzer Silhouette im Bild. Boden, Himmel und Licht stehen in `js/ring/places.js`, die Wahrzeichen in `js/ring/orte.js`.

- **Leopoldplatz:** Alte Nazarethkirche, dahinter der spitze Turm der neuen, Kaufhaus mit ewigem Räumungsverkauf, U-Bahn-Eingänge, gelbe Doppeldecker, Marktstände, Läden.
- **Warschauer Brücke:** Oberbaumbrücke mit fahrender U1, Fernsehturm, Graffiti, Currywurstbude, Fotoautomat, brennende Einkaufswagen, S- und U-Schilder.
- **Christopher Street Day:** Brandenburger Tor, Siegessäule, vier Wagen mit Boxentürmen, Regenbogenfahnen, Konfetti.

## Arenagefahren

Die ersten beiden Gefahren treffen alle gleich, auch Teampartner. Die erste kommt nach 16 bis 24 Sekunden, danach alle 28 bis 42. Allein durch eine Gefahr geht niemand k. o. Im Hauptmenü lassen sie sich ausschalten, im Tutorial kommen keine.

| Ort | Vorwarnung | Was passiert | Ausweg |
| --- | --- | --- | --- |
| Leopoldplatz: Schrippenregen | Ansage, Flattern, Schatten mit rotem Ring | Tauben lassen 14 Schrippen fallen, viele gezielt auf Figuren. Wer getroffen wird, taumelt | Aus dem Schatten laufen oder blocken |
| Warschauer Brücke: Zug | Ansage, Gong, Hupe, Signale und Licht werden rot | Der Fahrtwind wirft alle um rund vier Meter zur Seite, oft bis ins Publikum | Blocken, bis der Zug durch ist |
| Christopher Street Day: Polonäse | Ruf „POLONÄSE!“ | Alle 17 bis 27 Sekunden tanzen fünf Zuschauende durch den Ring. Wen sie berühren, der muss kurz mittanzen. Kostet nur 2 Leben | Aus dem Weg gehen. Steht in `js/ring/tanz.js` |

- **Blocken lohnt sich:** kein Schaden und etwas Schnauze dazu.
- **Computergegner** reagieren in rund 6 von 10 Fällen richtig.
- **Stellschrauben:** Abstände, Zahl der Schrippen, Windstärke und Können stehen oben in `js/ring/gefahr.js`.
- **Weniger Bewegung:** Ist das im System eingestellt, wackelt das Bild nicht, das Licht pulsiert nicht und es fliegt weniger Papier.

Gemessen mit den ersten vier Figuren, nur Computer, gut eine Stunde Spielzeit in allen drei Spielarten: Gefahren machen 3 bis 8 Prozent des Schadens aus. Wer nur dasteht, verliert pro Schrippenregen etwa 16 und pro Zug etwa 9 Leben von rund 90. Bildzeit bei 1431 × 908: am Leopoldplatz unverändert gut 3 ms, unter der Brücke 4,5 statt 3,3 ms, solange der Zug fährt.

## 2 gegen 2

- **Teams:** Wedding (Rot `#cf2a1e`, voller Ring am Boden) gegen Friedrichshain (Blau `#3345cf`, gestrichelter Ring). Namen und Farben stehen in `TEAM` in `js/ring/runde.js`. Es sind immer zwei gegen zwei, freie Plätze spielt der Computer.
- **Wählen:** auf der Beitrittsseite wechselt □ oder T das Team, △ oder M die Spielart. Wer dazukommt, landet im Team mit weniger Menschen. Mit der Maus geht es über „tauschen“ auf jedem Plakat.
- **Treffer:** Schläge, Griffe und Superfähigkeiten wirken nur auf das andere Team.
- **Befreien:** Wer einen Gegner trifft, der den Partner festhält, löst den Griff. Liegt der Gegner dabei, wird aus □ oder △ ein tiefer Tritt.
- **Doppelpack:** Hält der Partner jemanden im Stand, darf man mit zulangen. Leichte Treffer rütteln, ein harter reißt das Gegenüber aus dem Griff.
- **Sieg:** Ein Team gewinnt, sobald beide Gegner raus sind. Die Anzeige zählt die Siege, bis Menschen das Team wechseln.
- **Computer:** Er hilft einem festgehaltenen Partner und sucht sich möglichst ein eigenes Ziel. Zwei Computerfiguren stürzen sich nur dann zugleich auf dieselbe Person, wenn sie dem Partner helfen oder zu zweit zulangen.

## Charakterwerte

Jede Figur hat 40 Punkte. Werte und Formeln stehen in `js/ring/werte.js`.

| Figur | Stärke | Vitalität | Ausdauer | Tempo | Nehmerqualität | Griffkunst |
| --- | --- | --- | --- | --- | --- | --- |
| Hotte | 9 | 8 | 4 | 3 | 8 | 8 |
| Kalle | 6 | 7 | 8 | 9 | 6 | 4 |
| Nico | 8 | 8 | 5 | 5 | 9 | 5 |
| Jule | 7 | 7 | 8 | 7 | 5 | 6 |
| Generic | 4 | 5 | 8 | 10 | 4 | 9 |
| Yellow-Train | 7 | 9 | 5 | 2 | 10 | 7 |
| Boyz | 7 | 9 | 6 | 6 | 7 | 5 |

- **Stärke:** Schaden mit Schlägen, Tritten und Würfen. **Vitalität:** Länge des Lebensbalkens. **Ausdauer:** Puste für Angriffe, Rennen und Hebel. **Tempo:** Laufen und Schlagen. **Nehmerqualität:** weniger Schaden, stabilere Deckung. **Griffkunst:** stärkere Hebel, längeres Konterfenster, leichteres Befreien.
- Bei null Leben **wackelt** man. Erst der nächste harte Treffer, Wurf oder Hebel wirft einen raus. Wer sechs Sekunden nichts abbekommt, erholt sich etwas.
- Arm, Bein und Nacken leiden einzeln durch Hebel: schwächere Schläge, langsamere Beine, weniger Puste. Bei null klopft man ab und ist raus.

## Griffe, Würfe, Hebel

Greifen führt in die Klammer, von hinten in den Rückengriff. Dort: □ Hebel, △ Wurf, ○ schubst ins Publikum. Stick zum Gegner, neutral oder weg wechselt die Technik. Wer gepackt wird, kontert mit ○ im ersten Moment, danach befreit schnelles Drücken. Liegt ein Gegner in der Nähe, setzt ○ einen Bodenhebel an, △ schlägt nach. Wer an den Beinen steht, hebelt das Bein, sonst Arm oder Schulter.

| Figur | Würfe | Hebel und Würger | Am Boden |
| --- | --- | --- | --- |
| Hotte | Überwurf, Aushebeln, Hüftwurf | Guillotine, Abführgriff | Schulterhebel, Kniehebel, Ellbogensturz |
| Kalle | Beinsichel, Einbeiner, Schulterwurf | Abführgriff, Guillotine, Fliegender Armhebel | Armhebel, Fußhebel, Reitsitz mit Fäusten |
| Nico | Schulterwurf, Einbeiner, Überkopfwurf | Guillotine, Abführgriff, Dreieckswürger | Schulterhebel, Fußhebel, Reitsitz mit Fäusten |
| Jule | Beinsichel, Aushebeln, Überkopfwurf | Abführgriff, Guillotine, Dreieckswürger | Armhebel, Fußhebel, Ellbogensturz |
| Generic | Überkopfwurf, Beinsichel, Schulterwurf | Fliegender Armhebel, Dreieckswürger, Guillotine | Armhebel, Kniehebel, Ellbogensturz |
| Yellow-Train | Überwurf, Einbeiner, Schulterwurf | Abführgriff, Guillotine | Schulterhebel, Kniehebel, Ellbogensturz |
| Boyz | Aushebeln, Beinsichel, Hüftwurf | Guillotine, Fliegender Armhebel, Abführgriff | Armhebel, Kniehebel, Reitsitz mit Fäusten |

Alle können von hinten Rückenbrücke und Rückenwürger. Bewegungen und Zuteilung (`REPERTOIRE`) stehen in `js/ring/griffe.js`. Die Techniken sind allgemeine Kampfsporttechniken, keine Moves aus einem anderen Spiel.

## Block und Schnauze

**I halten** blockt Schläge und Tritte von vorn, Griffe nicht. Wer erst im letzten Moment blockt (0,2 Sekunden vor dem Treffer), bringt den Gegner ins Taumeln. Zu viele geblockte Treffer brechen die Deckung.

Die Powerleiste heißt **Schnauze** und hat drei Stufen: Große Klappe, Dicke Lippe, Schnauze voll.

| Aktion | Füllung (1,0 = eine Stufe) |
| --- | --- |
| Treffer, je nach Wucht | etwa 0,1 bis 0,3 |
| Wurf oder Bodengriff | 0,36 |
| Block | 0,13 |
| Block im letzten Moment | 0,40 |
| Selbst getroffen werden | 0,03 |

Derselbe Schlag mehrmals hintereinander bringt immer weniger. **O** löst die stärkste verfügbare Superfähigkeit aus, **1, 2, 3** eine bestimmte. Sie kostet so viele Stufen, wie sie hoch ist. Bei voller Leiste glüht die Kontur der Figur.

## Superfähigkeiten

| Figur | Stufe 1 | Stufe 2 | Stufe 3 |
| --- | --- | --- | --- |
| Hotte | **Nass gewischt:** Halbkreis mit dem Mopp, auf den Pfützen rutscht aus, wer rennt | **214 Schlüssel:** Schlüsselbund fliegt hin und zurück | **Hausordnung, Paragraf 1:** Das Aushangbrett fällt vom Himmel, ein Schatten warnt |
| Kalle | **Bei Rot gefahren:** Fünf Sekunden Vollgas. Wer im Weg steht, wird angefahren. | **Radweg:** Drei Lieferräder kommen durch. Runter von der roten Spur! | **Lieferung in drei Minuten:** Zwölf Bestellungen in alle Richtungen. Blocken hilft. |
| Nico | **Kronkorken:** Drei Kronkorken mit dem Feuerzeug, einer nach dem anderen. | **Wegbier:** Heilt und macht sechs Sekunden lang schmerzfrei. | **Kasten Sterni:** Schütteln, hinstellen, drei, zwei, eins, Fontäne. Abstand halten! |
| Jule | **Sturmklingel:** Klingelt alle vor ihr aus dem Weg. Blocken hilft. | **Zwei Kinder vorne drin:** 80 Kilo Lastenrad. Mit dem Stick lenken. | **Wir müssen reden:** Eine Ich-Botschaft, bis alle einschlafen. Wer blockt, hält sich die Ohren zu. |
| Generic | **Iced Matcha:** Hafermilch macht rutschig. Nicht durch die Pfütze rennen. | **Nicht auf der Liste:** Ein Blick, eine Hand, und du fliegst zurück in die Schlange. | **KLONEN:** Fünf Sekunden zu viert. Welche ist die echte? Klone platzen beim ersten Treffer. |
| Yellow-Train | **Tür schließen:** Zweieinhalb Sekunden kommt von vorn keiner rein. Wer es versucht, prallt ab. | **HAAAAAALT!:** Zwei Sekunden Stillstand für alle. Wer gerade springt, hört nichts. | **In den Tunnel einfahren:** Die Bahn kommt. Ausnahmsweise pünktlich. Runter von den Gleisen! |
| Boyz | **Flüsterpost:** Sieben Sekunden lang schlagen alle drei mit. | **Zu dritt auf dem Roller:** Einmal quer durch den Ring. Mit dem Stick lenken. | **Is nur Bruderliebe:** Gruppenumarmung, bis die Luft weg ist. Auf Abstand bleiben! |

## Ton

- **Herkunft:** Alles wird beim Laden im Browser berechnet, in `js/ring/klang.js`. Es gibt keine Aufnahmen, keine Downloads und keine fremde Musik.
- **Musik:** Leopoldplatz hat einen gemütlichen Kopfnicker mit 92 Schlägen pro Minute, die Warschauer Brücke einen treibenden Bass mit 130, der Christopher Street Day Disco-House mit 126. Jedes Stück hat zwei Spuren. Die zweite kommt dazu, wenn jemand wackelt, die Schnauze voll ist oder das Publikum tobt.
- **Publikum:** Gemurmel und Toben folgen der Stimmung der Zuschauer. Dazu kommen einzelne Rufe, Gelächter und Raunen. Die Stimmen sind Kauderwelsch ohne Wörter.
- **Kampf:** Faust, Tritt, Schelle, Block, Konter, Griffe, Hebel und jede Superfähigkeit klingen anders. Häufige Klänge haben mehrere Fassungen.
- **Bedienen:** Der Knopf „Ton an“, die Taste N oder Create am Controller wechseln zwischen Ton an, ohne Musik und Ton aus.
- **Browser:** Ton startet erst nach einem Klick oder Tastendruck. Ob ein Controllerknopf dafür reicht, ist nicht geprüft. Bis der Ton läuft, steht „Einmal klicken für Ton“ auf der Seite.
- **Ändern:** Lautstärken stehen in `PEGEL` in `js/ring/ton.js`, die Zuordnung zu Wörtern und Bewegungen in `WORT` und `ZEIT`.

## Publikum

- Menschen, Haltungen, Kleidung, Hautfarben, Größen und Abstände werden bei jedem Laden neu gewürfelt, ebenso mit „Neues Publikum“. `#saat=7` in der Adresse stellt ein bestimmtes Publikum wieder her.
- Wer am Rand steht oder leicht hineingerät, wird aufgefangen und mit den Händen zurückgeschoben.
- Wer hart hineingeschlagen wird, wird in etwa der Hälfte der Fälle an den Armen festgehalten. Tasten drücken befreit schneller, ein harter Treffer reißt einen los.
- Flaschen werden von Hand zu Hand übergeben. Ist eine weg, kommt nach einigen Sekunden eine neue.
- Es jubelt stärker bei harten Treffern. Wer zwischen Kamera und Kampf steht, löst sich im Druckraster auf.

## Was wir von den alten Straßenprüglern gelernt haben

Grundlage: zwei Aufnahmen von Kämpfen zu viert aus Def Jam: Fight for NY (etwa 76 Standbilder) und ein Fan-Leitfaden. Übernommen sind nur Prinzipien, keine Figuren, Moves, Bilder oder Texte.

- Der Rand ist ein Mitspieler: leicht hinein heißt zurück, hart hinein heißt festgehalten werden. Umgesetzt.
- Schwung entsteht durch Abwechslung und Konter und entlädt sich in einem großen Moment. Umgesetzt, die drei Stufen sind unsere eigene Form.
- Waffen kommen aus dem Publikum. Umgesetzt.
- Kurze Nahaufnahme beim großen Moment, sonst Übersicht über alle vier. Umgesetzt.

## Messwerte der realistischen Fassung

Vier Figuren, 106 Zuschauende, Schatten und Bewegung. Median über 120 Bilder, Apple M4 Pro, eingebauter Browser der Claude-App. Für 60 Bilder pro Sekunde sind 16,7 ms Zeit.

Neue Besetzung und neue Orte (26.12.2026), 1920 × 1080, mit Nico, Jule, Generic und den Scooter-Boyz:

| Ort | Median | Langsamste 5 % ab | Dreiecke |
| --- | --- | --- | --- |
| Leopoldplatz | 5,2 ms | 6,7 ms | etwa 3,6 Mio. |
| Warschauer Brücke | 3,7 ms | 4,6 ms | etwa 3,6 Mio. |
| Christopher Street Day mit Polonäse | 4,2 ms | 5,0 ms | etwa 3,7 Mio. |

Balance der neuen Besetzung, nur Computer gegen Computer, jede Figur 72 Duelle: Hotte 42 Siege, Jule 40, Generic 37, Yellow-Train 35, Boyz 35, Nico 32, Kalle 31. Jeder gegen jeden streut stärker: In 70 Runden gewann Nico 38 Prozent seiner Kämpfe, Hotte 13. Gegen Menschen ist die Balance nicht gemessen. Ein Kampf zu viert dauert meist 70 bis 100 Sekunden. Dazu 32.000 Bilder mit Zufallseingaben für vier Menschen ohne Fehler. Prüfwerkzeug: `tools/probe.js` (`dauer`, `liga`, `rundum`).

**Ältere Werte mit den ersten vier Figuren:**

| Auflösung | Leopoldplatz | Warschauer Brücke | Dreiecke |
| --- | --- | --- | --- |
| 1920 × 1080 | 4,2 ms | 4,5 ms | etwa 3,0 Mio. |
| 3840 × 2160 | 7,0 ms | 6,7 ms | etwa 3,0 Mio. |

Die langsamsten fünf Prozent der Bilder lagen bei höchstens 8,9 ms. Simuliert: vier Minuten Vierkampf und viermal 90 Sekunden mit zufälligen Eingaben, ohne Fehler oder hängende Zustände. Niemand war länger als etwa fünf Sekunden am Stück handlungsunfähig, danach schützt eine helle Kontur kurz vor neuen Treffern. Nach Einbau von Griffen, Werten und Controllern erneut gemessen: 3,7 ms bei 1920 × 1080 am Leopoldplatz, langsamste fünf Prozent ab 6,4 ms.

Balance, nur Computer gegen Computer, 78 Runden mit den aktuellen Werten: Raya 30 Siege, Kalle 18, Moni 15, Hotte 15, im Schnitt 79 Sekunden pro Runde, höchstens 6 Sekunden am Stück wehrlos. Dazu 34.000 Zufallseingaben für vier Menschen ohne Fehler. Menschen haben die Balance noch nicht getestet.

2 gegen 2, nur Computer, 40 Runden pro Paarung: Hotte und Raya gewinnen 24, Kalle und Raya 19, Moni und Raya 23. Eine Runde dauert im Mittel gut eine Minute. Kein Treffer ging auf den eigenen Partner. Bildzeit unter der Brücke 3,6 ms bei 1920 × 1080.

Ton, je 45 Sekunden Kampf in eine Datei gerechnet: Die Spitzen liegen bei höchstens 0,78 von 1, nichts übersteuert. Laute Stellen liegen 3 bis 4 Dezibel über dem mittleren Pegel. Beurteilt wurde der Klang nur über Messwerte, nicht mit den Ohren.

Nicht gemessen: andere Rechner. 3 Millionen Dreiecke sind für einen älteren Laptop viel. Schneller Hebel: die Vorgabe `count` in `buildCrowd` von 106 auf 50 senken.

## Wiederverwendung im Spiel

- `models/*.bin`: neun Körper (sieben Figuren, die Scooter-Boyz sind drei) mit je 80.000 bis 90.000 Dreiecken, zwölf Zuschauende mit 8.000 bis 10.000. Gemeinsames Skelett mit 22 Knochen.
- `js/ring/model.js`: lädt ein Modell. `js/ring/ink.js`: Kleister-Material, Kontur und Publikumsmaterial.
- `js/ring/motion.js`: Posen, Clips, Griffpaare, Laufen und Trefferzeiten als Daten.
- `js/ring/crowd.js`, `js/ring/places.js`: gewürfeltes Publikum mit Waffen, die drei Orte. `js/ring/waffen.js`, `js/ring/tanz.js`: Waffen und Polonäse.
- `js/ring/helfer.js`: Zuschauende, die fangen, festhalten, schieben und Flaschen reichen.
- `js/ring/super.js`, `js/ring/kiez.js`: die 21 Superfähigkeiten samt Requisiten. Namen, Sprüche und Reichweiten stehen oben in `SUPER` und `SUPER_NEU`.
- `js/ring/fight.js`: Bewegung, Treffer, Griffe, Block, Schnauze, Rand und Sparring. `in` und `act()` sind die Eingabe jeder Figur.
- `js/ring/griffe.js`, `js/ring/werte.js`: Griffe und Charakterwerte. `js/ring/eingabe.js`, `js/ring/runde.js`: Controller und Beitrittsseite.
- `tools/bake.py`: baut die Modelle neu. Braucht den Datenordner von MakeHuman (`makehuman/data`), der nicht beiliegt. Zum Spielen ist er nicht nötig.
- `js/ring/gefahr.js`: Arenagefahren. Der Schlüssel in `START` ist die `id` des Orts, so kommt eine neue dazu.

## Grenzen des Looks

- Gesichter haben eine feste Mimik. Finger sind je Figur in einer festen Haltung.
- Bewegungen sind von Hand gesetzt, kein Motion Capture. Kleidung schwingt nur an einzelnen Teilen.

## Leitplanken

Eigene Figuren, Texte und Orte, keine echten Personen, Marken oder Logos von Verkehrsbetrieben. Der Humor kommt aus Beruf, Kiez und Berliner Schnauze. Three.js 0.188 (MIT) liegt in `vendor/`, die Schriften mit ihren Lizenzen in `fonts/`. Körper, Gesichter und Skelett der realistischen Figuren beruhen auf den CC0-Daten von MakeHuman (`models/LICENSE.MakeHuman-Assets.md`), der Programmcode von MakeHuman ist nicht enthalten.

---

# Archiv: erste Stilrunde

Dieser Teil beschreibt die stilisierten Figuren aus `vergleich.html`.

## Die drei Stile

| | Kleister | Sperrstunde | Knete |
| --- | --- | --- | --- |
| Idee | Berlin als wild plakatierte Wand | Vier Uhr nachts, Laternenlicht | Trickfilm vom Küchentisch |
| Oberfläche | Zwei Farbtöne, Siebdruckraster, Tintenkontur | Harte Facetten, echtes warmes und kaltes Licht | Geknetet, mit Fingerabdrücken |
| Körperbau | Kompakt, etwa fünf Köpfe | Gestreckt, etwa sieben Köpfe | Etwa zweieinhalb Köpfe, dicke Hände |
| Bewegung | Zackig, gehaltene Trefferbilder | Schwer, mit Funken | Zwölf Bilder pro Sekunde |
| Lebensanzeige | Abreißzettel | Glas Fassbrause | Wurstscheiben auf Pappteller |
| Schriften | Dela Gothic One, Familjen Grotesk | Grenze Gotisch, Barlow Condensed | Chango, Gluten |
| Namensideen | Kiezkloppe, Dicke Luft, Dit jibt Kloppe | Letzte Runde Berlin, Kopfsteinpflaster, Feierabend | Knete & Kloppe, Schellenbude, Haue mit Soße |
| Aufwand bis morgen | Gering | Mittel | Mittel |
| Risiko | Niedrig | Mittel bis hoch | Mittel |
| Haken | Arenen brauchen Ruhe hinter der Kampfzone | Dunkle Figuren auf dunklem Grund, vier Personen schwer zu unterscheiden | Kurze Arme, wenig Reichweite, Figuren verschmelzen leichter |

Aufwand und Risiko sind Einschätzungen für den Weg zum spielbaren Spiel, keine Messwerte.

## Empfehlung der ersten Runde

Kleister als Basis. Die Tintenkontur trennt vier Figuren auch auf einem schlechten Fernseher vom Hintergrund, und Treffer, Effekte und Anzeige sprechen schon dieselbe Sprache. Sinnvolle Beimischung: die größeren Köpfe und Hände aus Knete. Das sind Zahlen unter `prop` in `js/styles.js`, kein neues Modell.

## Figuren der ersten Runde

Überholt, die aktuelle Besetzung steht oben unter „Kampfstile“.

| Figur | Wumms | Tempo | Nehmerqualität | Schnauze | Angriff | Spezial |
| --- | --- | --- | --- | --- | --- | --- |
| Hausmeister Hotte | 9 | 3 | 9 | 7 | Nass gewischt | Hausordnung, Paragraf 1 |
| Raya Nachspiel | 5 | 9 | 5 | 8 | Fächerschelle | 130 BPM |
| Kalle Kettenblatt | 6 | 8 | 6 | 6 | Vorfahrt | Lieferung in drei Minuten |
| Späti-Moni | 7 | 5 | 7 | 10 | Kronkorken | Kasten Brause |

Weitere Ideen, nur als Text (`IDEAS` in `js/fighters.js`): Herr Zivil, Founder Finn, Umzugs-Uli, Heute-nicht-Heike, Lauben-Lutz, Baustellen-Bernd.

## Arenen der ersten Runde

- **Leopoldplatz:** Markttag vor der Backsteinkirche. Gefahr „Schrippenregen“: Ein Taubenschwarm pflügt über den Platz, wer nicht springt, fliegt mit.
- **Unter der Warschauer Brücke:** Genietete Träger, Gleise, Sprühfarbe. Gefahr „Zug fährt durch“: Die Lampe springt um, dann rauscht ein Zug über das hintere Gleis.

## Messwerte der ersten Runde

Vier Figuren, Arena und Schatten in 1920 × 1080, Mittel über 90 Bilder, Apple M4 Pro, eingebauter Browser der Claude-App. Bei 60 Bildern pro Sekunde sind 16,7 ms Zeit pro Bild.

| Stil | Arena | ms pro Bild | Zeichenaufrufe | Dreiecke |
| --- | --- | --- | --- | --- |
| Kleister | Leopoldplatz | 2,1 | 42 | 484.140 |
| Kleister | Warschauer Brücke | 1,7 | 38 | 417.630 |
| Sperrstunde | Leopoldplatz | 1,8 | 39 | 168.754 |
| Sperrstunde | Warschauer Brücke | 1,8 | 35 | 103.912 |
| Knete | Leopoldplatz | 2,3 | 35 | 700.840 |
| Knete | Warschauer Brücke | 2,4 | 31 | 669.582 |

Nicht gemessen: andere Rechner, 4K-Fernseher und Spiellogik mit Eingaben und Trefferprüfung. Auf einem älteren Laptop vorher testen.

## Bausteine der ersten Runde

- `js/rig.js`: gemeinsames Skelett mit 18 Gelenken. `Fighter` spielt Clips ab (`idle`, `attack`, `special`, `hurt`) und meldet den Trefferzeitpunkt.
- `js/fighters.js`: Figuren als Daten: Maße, Bauteile, Posen, Clips, Werte und Texte. `createFighter(stil, id)` liefert ein fertiges Modell mit einem Mesh, im Stil Kleister plus Kontur.
- `js/styles.js` und `js/shading.js`: Farben, Proportionen und Materialien, pro Stil austauschbar.
- `js/arenas.js`: `buildArena(stil, id)` mit `trigger()` für die Gefahr.
- `js/fx.js`: Treffer- und Spezialeffekte.
- Es fehlen: Steuerung, Trefferzonen, Lauf-, Sprung- und Blockanimationen, Ton, Spielablauf. Die Kampfansicht ist eine Vorschau mit festem Ablauf.
