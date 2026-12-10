# Schaefer Kalk Spiele

Zwei Browser-Spiele rund um die Ausbildung im Kalkwerk Hahnstätten.

| Spiel | Worum geht es |
|---|---|
| **Spiel 1: Steh auf Kalk** | Deine erste Schicht: acht Stationen vom Bohren und Sprengen bis zur Verladung. Mit Werksplan, Freier Fahrt im Laybruch und Berufsempfehlung am Ende. |
| **Spiel 2: Kalkstapel** | Stapel Kalksteine zu vollen Reihen, die zu Kalkstaub zerbröseln. Mit Kalkfieber, Aufträgen, Tag-und-Nacht-Schicht und Bestenliste. |
| **Spiel 3: Strom drauf! (VR)** | Elektroniker/-in in VR: Lampe verdrahten, Schaltschrank kennenlernen, Fehler an Band 2 finden. Quest-Browser mit Handtracking oder Controllern, am PC mit Maus. |

## Spielen

Über GitHub Pages: https://maximal-ctrl.github.io/kalk/

Lokal: einfach `index.html` im Browser öffnen, es braucht keinen Server.

## Aufbau

```
index.html            Startseite mit beiden Spielen
spiel1/index.html     Spiel 1 als eine Datei
spiel2/index.html     Spiel 2 als eine Datei
spiel3/               Spiel 3 (WebXR, three.js über CDN)
config.js             Zugangsdaten für die gemeinsame Bestenliste
supabase.sql          Tabelle für die gemeinsame Bestenliste
quellcode/spiel1/     Quelltext von Spiel 1 (python3 build.py baut spiel1/index.html)
quellcode/spiel2/     Quelltext von Spiel 2
```

## Hinweise

- Eigene Version des Ausbildungsspiels „Steh auf Kalk“, nachgebaut zum Testen und Weiterentwickeln. Grafik, Code und Texte sind eigenständig neu erstellt.
- Schriften: „Press Start 2P“ und „Jersey 15“ über Google Fonts (SIL Open Font License).
- Bestenlisten werden nur im eigenen Browser gespeichert, es werden keine Daten gesendet.
- Infos zur echten Ausbildung: https://www.schaeferkalk.de/de/karriere

## Gemeinsame Bestenliste einschalten (einmalig, ca. 5 Minuten)

1. Auf https://supabase.com kostenlos anmelden und ein neues Projekt anlegen.
2. Im Projekt links **SQL Editor** öffnen, den Inhalt von `supabase.sql` einfügen und **Run** drücken.
3. Unter **Project Settings → API** die **Project URL** und den **anon public**-Schlüssel kopieren.
4. Beides in `config.js` eintragen und hochladen.

Danach sehen alle Spieler*innen dieselbe Bestenliste, und jeder Eintrag bleibt dauerhaft gespeichert. Ohne Eintrag in `config.js` speichert jeder Browser nur seine eigene Liste.
