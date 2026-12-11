# Hover! — Erweiterte Fassung und Archiv

**Deutsch** · [English](README.en.md)

Das Browser-Remake von Hover! mit einer erweiterten Fassung und erhaltenen Originalversionen.

**Spielen mit Multiplayer: [hover.dreimer.de](https://hover.dreimer.de/)**

[GitHub-Pages-Alternative](https://dreimer1986.github.io/hover/) · [Originalfassungen und Store-Downloads](https://dreimer1986.github.io/hover/?view=archive)

Die erweiterte Fassung startet standardmäßig auf PC und Mobilgeräten. Sie bietet:

- Zwei lokale Piloten im Splitscreen mit Tastatur, Touch oder getrennten Controllern. Weitere Geräte können derselben Lobby beitreten. Das Offline-Paket enthält einen lokalen Lobbyserver für Python 3.11+.
- Den ursprünglichen Startbildschirm mit Einzelspieler, Multiplayer und Retro-Modus.
- Battle und Rennen im Einzelspieler und als Jeder-gegen-jeden in der Lobby. Sieben Battle-Arenen, sieben Rennstrecken in zwei Cups und optionale Renn-Items.
- Großansicht auf PC und Mobilgeräten, mobil zusätzlich Touch-Steuerkreuz und Aktionstasten. Beide Startvorgaben sind in den Einstellungen anpassbar. Vollbild ist optional.
- Vier Arenen in Modern und Retro, einschließlich Neon Causeway als Karte 4, drei bis sechs Flaggen pro Team und automatischen Kartenfortschritt im Einzelspieler.
- Multiplayer-Lobbys für bis zu acht Spieler mit Teamwahl, wechselnden Arenen, Modern/Retro und abschließenden Punkten über mehrere Runden.
- KI-Stärke unabhängig vom Schiff; Multiplayer-Bots zum Auffüllen oder für gemeinsame Partien gegen KI.
- Deutsche oder englische Bedienoberfläche entsprechend der Browsersprache und gemeinsame Audioausgabe für Musik, Motor und Effekte.

Am PC: Pfeiltasten, Leertaste und A/S/D. Vollbild erfordert einen Tastendruck und Browser-Unterstützung; Großansicht funktioniert auch ohne Vollbild-API. Querformat wird auf Handys empfohlen.


Pause, Training, Bestzeiten, Controller-Menüs, Werkstatt-Testfahrt, Sicherung und Offline-Paket: [Bedienungsanleitung](FEATURES.md). Multiplayer unterstützt Bereitschaft, Countdown, Ping, Kartenabstimmung/Rotation, Schnellnachrichten und Wiederverbinden.

## Multiplayer und NAS

Auf [hover.dreimer.de](https://hover.dreimer.de/) **Multiplayer** wählen, Namen eingeben, Lobby erstellen oder per Raumcode beitreten. Teams selbst wählen; der Gastgeber legt Arena, Grafik und Flaggenzahl fest. Nach jeder Runde bleibt die Lobby geöffnet. **Lobby beenden · Punkte** zeigt die Endabrechnung.

Der Python-/WebSocket-Server läuft ohne Microsoft-Dienste im Docker-Container auf **8080/TCP**, öffentlich hinter einem HTTPS-Reverse-Proxy. [Installation und Aktualisierung auf Synology](SERVER.md) · [Container v0.18.4 herunterladen](https://github.com/dreimer1986/hover/releases/tag/multiplayer-v0.18.4).


## Online mit eigenen Desktopfenstern

Unter **Retro → Einstellungen → Spielfenster** kannst du die klassische gezeichnete Ansicht oder ein separates Browserfenster wählen. Direkt darunter stehen die Downloads für echte Desktopfenster ohne Browserleiste.

- [Windows x64](https://github.com/dreimer1986/hover/releases/download/multiplayer-v0.18.4/HoverDesktop-Windows-x64.zip) — ZIP vollständig entpacken und **HoverDesktop.exe** öffnen. Für eine Desktopverknüpfung im Explorer die EXE rechts anklicken und **Senden an → Desktop (Verknüpfung erstellen)** wählen.
- [Linux](https://github.com/dreimer1986/hover/releases/download/multiplayer-v0.18.4/HoverDesktop-Linux.zip) — ZIP entpacken und im entpackten Ordner `sh install-linux.sh` ausführen. Anschließend **Hover Desktop** im Anwendungsmenü starten. Der Installer verwendet Python 3 mit PySide6 und Qt WebEngine. Fehlt PySide6, benötigt er Python 3.10+ mit `venv` und einen Internetzugang.

Beide Starter öffnen **https://hover.dreimer.de/play/modified/**. Unter **Multiplayer** eine Online-Lobby erstellen oder mit dem Raumcode beitreten. Die Desktop-App speichert Einstellungen und eigene Schiffe in ihrem eigenen Profil.

## Lokal starten

Python 3.10 oder neuer; für die statische Website keine zusätzlichen Build-Abhängigkeiten:

```sh
python3 scripts/build_site.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory _site
```

Anschließend http://127.0.0.1:8000/ öffnen. Für lokalen Multiplayer siehe [SERVER.md](SERVER.md).

## Erhaltene Fassungen

| Sicherung | Inhalt |
| --- | --- |
| Frühe Webfassung | Snapshot vom 02.10.2013 |
| Späte Webfassung | Snapshot vom 11.03.2019, Spielcode vom 28.07.2017 |
| Windows AppxBundle | Vollständiges Originalpaket aus HoverWinRT, Version 1.1.0.3 |
| Windows Appx-Paket | Vollständiges Originalpaket aus hover_202508, Version 1.1.0.3 |

Die Store-Pakete sind unterschiedliche Verpackungen derselben Spielversion. Originalarchive und Store-Pakete bleiben unverändert; Erweiterungen liegen getrennt in `modifications/`. Vollständige ZIPs stehen im [Archiv-Release](https://github.com/dreimer1986/hover/releases/tag/archive-2013); `python3 scripts/restore_windows.py` setzt sie lokal mit Prüfsummenprüfung zusammen.

[Restaurierung und dokumentierte Änderungen](RESTORATION.md) · [Server und Betrieb](SERVER.md) · [Ursprünglicher Multiplayer](MULTIPLAYER.md) · [Originalquellen und Rechte](THIRD_PARTY.md)

GitHub Actions baut und veröffentlicht die Website bei Pushes auf `master`. `python3 scripts/verify_archive.py` prüft die erhaltenen Originaldateien. Browser- und Servertests liegen unter `scripts/` und `server/`.

Die Schiffsauswahl zeigt Originalmodelle und Werte. **M** oder der Kartenknopf öffnet die große Radarübersicht; **M/Esc** schließt sie. Währenddessen sind Fahr- und Aktionseingaben gesperrt, die Partie läuft weiter.

Standard-Controller: linken Stick/Steuerkreuz zum Fahren, A/Cross für Sprung, X/Square für Wand, B/Circle für Tarnung, rechter Trigger zum Feuern, Start/Back für die Karte. Nach der Erkennung ersetzt **Aus / Touch / Controller** den Touch-Schalter. Zum Start eine Taste drücken oder die Startfläche antippen. Das Menü kann mit Maus/Touch bedient werden. iPhone-Audio und NAS-Betrieb wurden vom Nutzer erfolgreich getestet.

Eigene Schiffe aus OBJ/FBX/GLTF/GLB importieren, Texturen und Größe in der Vorschau prüfen, Fahrpunkte verteilen und im Browser speichern. Exportpakete sichern die Bibliothek; Gastgeber können Schiffe mit der Lobby teilen. Benannte öffentliche Lobbys sind über die Serverliste auffindbar. [Schiffswerkstatt, Grenzen und öffentliche Lobbys](CRAFTS.md).

[Neue Schiffe und Asset-Herkunft](NEW-ASSETS.md) · [Eigene Karten und Neon Causeway](MAPS.md)
