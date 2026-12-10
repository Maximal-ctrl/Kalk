# Schaefer Kalk Spiele

Zwei Browser-Spiele rund um die Ausbildung im Kalkwerk Hahnstätten.

| Spiel | Worum geht es |
|---|---|
| **Spiel 1: Steh auf Kalk** | Deine erste Schicht: acht Stationen vom Bohren und Sprengen bis zur Verladung. Mit Werksplan, Freier Fahrt im Laybruch und Berufsempfehlung am Ende. |
| **Spiel 2: Kalkstapel** | Stapel Kalksteine zu vollen Reihen, die zu Kalkstaub zerbröseln. Mit Kalkfieber, Aufträgen, Tag-und-Nacht-Schicht und Bestenliste. |

## Spielen

Über GitHub Pages: https://maximal-ctrl.github.io/kalk/

Lokal: einfach `index.html` im Browser öffnen, es braucht keinen Server.

## Aufbau

```
index.html            Startseite mit beiden Spielen
spiel1/index.html     Spiel 1 als eine Datei
spiel2/index.html     Spiel 2 als eine Datei
quellcode/spiel1/     Quelltext von Spiel 1 (python3 build.py baut spiel1/index.html)
quellcode/spiel2/     Quelltext von Spiel 2
```

## Hinweise

- Eigene Version des Ausbildungsspiels „Steh auf Kalk“, nachgebaut zum Testen und Weiterentwickeln. Grafik, Code und Texte sind eigenständig neu erstellt.
- Schriften: „Press Start 2P“ und „Jersey 15“ über Google Fonts (SIL Open Font License).
- Bestenlisten werden nur im eigenen Browser gespeichert, es werden keine Daten gesendet.
- Infos zur echten Ausbildung: https://www.schaeferkalk.de/de/karriere
