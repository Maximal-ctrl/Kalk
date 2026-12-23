# Schaefer Kalk Spiele

Fünf Browser-Spiele rund um die Ausbildung im Kalkwerk Hahnstätten.

| Spiel | Worum geht es |
|---|---|
| **Kalkwerk Welt** (`spiel4/`) | Idle-Tycoon nach dem Prinzip der ersten Version: Anlagen kaufen (x1/x10/x100/Nächste/Max), je Anlage 3 Geräte zum Upgraden, Azubis für Automatik, Meister-Karten, Forschung. Weltkarte mit 12 Ländern und je 3 Werksgrößen (6/8/10 Anlagen), unterschiedliche Kalkqualität, eigene Kasse je Werk, Modernisieren für Meisterbriefe. Kalkbörse mit 6 Produkten und wechselnden Kursen, Kundenaufträge, 18 Großprojekte mit Echtzeit-Bauzeit (ca. 48 h Inhalt). Störungen und Events mit Puzzles (Kabel, Schalter-Reihenfolge, Druck). Realistisch gezeichnete Szenen mit SKW-Serpentine, Tag/Nacht, Wetter. Quellcode in `spiel4/werk/` → `werk.js`. Ältere Versionen: `spiel4/klassisch.html` (erste Version), `spiel4/mine.html` (Kalk-Mine). |
| **Schicht-Survivor** (`spiel5/`) | Action im Stil von Vampire Survivors: 5 Minuten gegen Störungen überleben, alle paar Sekunden ein Level-up mit 3 Karten, Werkzeuge entwickeln sich, Berufe freischalten, Werkstatt-Upgrades, tägliche Tagesschicht, Bestenliste. |
| **Kalkstapel** (`spiel2/`) | Stapel Kalksteine zu vollen Reihen, die zu Kalkstaub zerbröseln. Mit Kalkfieber, Aufträgen, Tag-und-Nacht-Schicht und Bestenliste. |
| **SKW-Schicht** (`spiel6/`) | VR-Muldenkipper in der Ich-Perspektive. Karte nach dem Luftbild des Steinbruchs Hahnstätten (vereinfacht): Grube mit 6 Sohlen, Rampe mit 10 % Gefälle an Nord- und Westwand, Brecher-Plateau und Kalkwerk im Osten, Felder, Wald, Absetzteich, Solarpark. Lenkrad und Fahrhebel per Handtracking, Taster GURT/V/N/R/KIPP/HUPE/SITZ zum Draufhauen, Menüs per Klick-Strahl. Rückspiegel, Navi und Rückfahrkamera, Gegenverkehr (SKW 7, Rechtsverkehr), Federung und Schütteln, Komfort-Tunnel und drei Grafikstufen. Neu: Kalkwerk und Straßen befahrbar (Werkstraße, Verladebrücke, Waage, Reifenwäsche, Aarstraße mit Autos), freie Fahrt mit Erkundungstour, Abendschicht mit Scheinwerfern, Kameraansichten am PC (C), wählbare Sitzhöhe. Koop für 2 Spieler (Raumcode, über Supabase Realtime): eigener SKW je Spieler oder zusammen in einem SKW mit Fahrerwechsel. |
| **Kalk-Hof** (`spiel7/`) | VR-Landwirtschafts-Simulator. Hof mit Gerätehalle, Getreide-Annahme und Kalksilo, 4 Felder aus 2-m-Zellen (Stoppel → gegrubbert → gekalkt → gesät → wächst → reif). Traktor mit Grubber, Kalkstreuer (Düngekalk erhöht den Ertrag) und Sämaschine, Mähdrescher mit Hinterradlenkung und 9-t-Korntank. Lenkrad, Fahrhebel mit Tempomat und Taster per Handtracking, Terminal mit Karte, Aufträge als Anleitung, Helfer, Zeit vorspulen, Spielstand im Browser. Quellcode in `spiel7/teile/`, zusammengefügt zu `hof.js`. |
| **VR-Praktikum** (`spiel3/`) | Praktikumstag in VR: Elektroniker/-in (Brett, 5 Sicherheitsregeln, SPS) oder Industriemechaniker/-in (Körnen, Feilen, Schweißen), danach Einsatz im Werk. Quest-Browser mit Handtracking, am PC mit Maus. |

## Spielen

Über GitHub Pages: https://maximal-ctrl.github.io/Kalk/

## Aufbau

```
index.html            Startseite
spiel2/index.html     Kalkstapel als eine Datei
spiel3/               VR-Praktikum (WebXR, three.js lokal in spiel3/lib)
spiel4/index.html     Kalkwerk Welt (Quellcode in spiel4/werk/)
spiel5/index.html     Schicht-Survivor als eine Datei
spiel6/               SKW-Schicht (nutzt three.js aus spiel3/lib)
spiel7/               Kalk-Hof (nutzt three.js aus spiel3/lib; teile/*.js -> hof.js)
config.js             Zugangsdaten für die gemeinsame Bestenliste
supabase.sql          Tabelle für die gemeinsame Bestenliste
quellcode/spiel2/     Quelltext von Kalkstapel
```

## Hinweise

- Schriften: „Press Start 2P“ und „Jersey 15“ über Google Fonts (SIL Open Font License).
- Infos zur echten Ausbildung: https://www.schaeferkalk.de/de/karriere

## Gemeinsame Bestenliste einschalten (einmalig, ca. 5 Minuten)

1. Auf https://supabase.com kostenlos anmelden und ein neues Projekt anlegen.
2. Im Projekt links **SQL Editor** öffnen, den Inhalt von `supabase.sql` einfügen und **Run** drücken.
3. Unter **Project Settings → API** die **Project URL** und den **anon public**-Schlüssel kopieren.
4. Beides in `config.js` eintragen und hochladen.

Danach sehen alle Spieler*innen dieselbe Bestenliste, und jeder Eintrag bleibt dauerhaft gespeichert. Ohne Eintrag in `config.js` speichert jeder Browser nur seine eigene Liste.
