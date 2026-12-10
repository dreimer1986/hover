# Eigene Karten

**Deutsch** · [English](MAPS.en.md)

Öffne **☰ → Eigene Karten**. Wähle eine Datei mit der Endung `.hovermap.json` oder lade **Depot Loop** als spielbare Vorlage. Wähle im Importer **CTF**, **Rennen** oder **Battle** und **Modern** oder **Retro**. **Karte starten** öffnet den Einzelspieler. **Für Multiplayer-Lobby wählen** öffnet die Lobby-Erstellung oder übernimmt die Karte als Gastgeber für die nächste Runde. Alle Teilnehmer laden die Karte einschließlich Texturen beim Rundenstart. Gäste brauchen keine eigene Kopie. Die Lobby bietet jeweils eine geteilte Karte an.

Bis zu acht Karten bleiben lokal gespeichert. **Exportieren** sichert ein komplettes Paket mit Bildern. Für ein Rennen braucht die Karte eine geschlossene Fahrstrecke. Hat eine ältere Karte keine Rennlinie, wähle **Rennen → Rennlinie zeichnen**. Klicke die Kurven in Fahrtrichtung an. Bei mehreren Stockwerken trage vor dem Klicken die Fahrbahnhöhe ein. **Als Kopie speichern** erhält das ursprüngliche Layout. Tore liegen zwischen aufeinanderfolgenden Punkten, Start/Ziel zwischen den ersten beiden. Plane hier Platz für bis zu acht Schiffe ein. Spiele die Strecke einmal mit Bots, um enge Kurven und Durchfahrten zu prüfen.

## Mit Tiled arbeiten

1. Lade **Tiled Add-on** im Importer herunter. Kopiere `hover.js` über **Bearbeiten → Einstellungen → Plugins → Erweiterungsordner öffnen** in den Erweiterungsordner von Tiled und starte Tiled bei Bedarf neu. Getestet mit Tiled 1.12.2.
2. Lade **Depot Loop** im Importer und exportiere die Karte. Öffne die `.hovermap.json` in Tiled. Speichere eine Arbeitskopie als `.tmj`. Die Objekte sind nach Funktion auf Ebenen verteilt. Ein Tiled-Pixel entspricht 16 Hover-Einheiten.
3. Zeichne auf `Floors` konvexe Polygone oder Rechtecke, auf `Walls` Linienzüge. `elevation` setzt die Boden- oder Wandunterkante, `top` die Wandoberkante. Auf `Spawns`, `Flags`, `Pods` und `Beacons` setzt du Punkte. Die Eigenschaft `team` ist bei Start- und Flaggenpunkten `RED` oder `BLUE`. Auf `Route` setzt du Punkte mit `order` für die Reihenfolge, `elevation` für die Fahrbahnhöhe und `halfWidth` für die halbe Torbreite.
4. Für eigene PNG-/JPEG-Bilder lege in den **Karteneigenschaften** Eigenschaften vom Typ **Datei** an. `modern.wall`, `modern.floor` und `modern.sky` sind die Grundausstattung. Mit `modern.mat_backstein` und der Objekteigenschaft `material = mat_backstein` bekommt eine einzelne Wand oder Bodenfläche ein eigenes Material. Für ein alternatives Pixelmotiv setze `retro.mat_backstein`. Das funktioniert ebenso mit `retro.wall`, `retro.floor` und `retro.sky`. Fehlende Retro-Varianten verwenden das entsprechende Modern-Bild. Bis zu 16 zusätzliche Materialien sind möglich.
5. Wähle **Datei → Exportieren als → Hover! Map**. Importierte Bilder bleiben beim Export eingebettet, ausgewählte Bilddateien werden mit eingepackt. Importiere die neue Datei im Spiel und teste beide Darstellungen.

### Texturierte Draufsicht

Beim Öffnen einer Hover-Karte zeigt Tiled die Modern-Bodentexturen. Orange Linien markieren Wände, die grüne Linie verbindet die Rennpunkte in Fahrtrichtung. Flaggen sind rosa, Startplätze hellblau, Items violett und KI-Wegpunkte gelb. Bei überlappenden Böden liegt die höhere Fläche oben. Blende einzelne Objektebenen über das Auge in der Ebenenliste aus, um darunterliegende Markierungen auszuwählen.

Wähle **Bearbeiten → Hover · Modern preview** oder **Hover · Retro preview**, um die Ansicht nach Änderungen an Flächen, Materialien oder Rennpunkten neu zu zeichnen. Das funktioniert auch mit einer älteren Arbeitskopie im TMJ-Format. Die gesperrte Bildebene verwendet eine automatisch erzeugte PNG neben der Karte. Verschiebst du die Arbeitskopie, nimm die PNG mit oder erzeuge die Vorschau am neuen Ort erneut. Für die Fahrtansicht mit Wandtexturen, Himmel und Beleuchtung öffne die exportierte Karte im Spiel.

![Depot Loop in Tiled mit Bodenmaterial, Wänden, Rennlinie und Spielobjekten](docs/tiled-depot-loop.png)

## Neon Causeway

**Neon Causeway ist fest als Karte 4 integriert.** Im Einzelspieler startet sie nach Abschluss von Karte 3 automatisch; Modern und Retro verhalten sich gleich. Mit freigeschalteter Levelauswahl ist sie direkt wählbar. Im Multiplayer steht sie ohne Import in Kartenauswahl, Abstimmung und Rotation bereit (Server ab 0.5.1). Nach Karte 4 endet der Einzelspieler-Durchlauf.

33.792 × 33.792 Einheiten: **50 % längere Seiten** als eine 22.528-Einheiten-Originalarena, entsprechend 125 % mehr Fläche. Vier breite Treppen mit jeweils 24 Stufen führen 1.536 Einheiten nach oben. Ein umlaufender Ring und Querbrücken verbinden die obere Ebene. Unter den Brücken bleibt die untere Ebene befahrbar. Beide Teams haben sechs mögliche Flaggenplätze, darunter obere und untere Plätze.

Alle Arenen der erweiterten Fassung erhalten eine höhenabhängige Gegner-Wegfindung. Sie prüft befahrbare Verbindungen, Treppen und die Durchfahrt unter oberen Flächen. Gegner fahren mit normaler Physik über die Treppen und können obere Flaggen sammeln. Die beiden archivierten Originalfassungen behalten ihre ursprüngliche KI. In importierten Karten müssen Wegpunkte passende Treppenein-/ausgänge und Plattformverbindungen enthalten; die Beispielkarte bringt diese mit. Die Suche ist begrenzt und behandelt getrennte Wegnetze ohne Endlosschleifen. Der Kartenimport prüft Geometrie, Ressourcen und Aufstellorte, garantiert aber keine spielerische Erreichbarkeit beliebiger Karten.

In der erweiterten Fassung werden Flaggenplätze zwischen Rot und Blau verteilt. Erhöhte Plätze sind nicht mehr ausschließlich blau. Wenn nur ein erhöhter Platz vorhanden ist, wird seine Teamfarbe zufällig bestimmt; mehrere werden möglichst gleichmäßig verteilt. Die Regel gilt auch im Multiplayer. Die Kartenvorschau zeigt mögliche Plätze, keine festgelegte Rundenaufstellung.

## Datenformat, Version 1

Das [Beispielpaket](modifications/maps/Neon-Causeway.hovermap.json) ist zugleich Vorlage. Keine JavaScript-Dateien oder externen Ressourcen:

- `format: "hover-map"`, `version: 1`, `name`, `author`, `description`.
- `assets.wall`, `assets.floor`, `assets.sky`: eingebettete PNG/JPEG-Daten-URLs, je maximal 8 MiB Zeichen, maximal 4096 × 4096 Pixel. Laufzeittexturen werden für den alten Renderer auf 512² bzw. 1024 × 512 begrenzt.
- `maze.Walls`: `A` und `B` mit `X,Y,Z`; `A.Y` ist Unterkante, `B.Y` Oberkante. Gleiche Wandgrundrisse zusammenführen. `Step: true` kennzeichnet bis zu 64 Einheiten hohe Treppenstirnseiten: Diese werden gezeichnet, aber nicht als senkrechte Hindernisse behandelt; die Bodenflächen tragen das Schiff.
- `maze.Floors`: geschlossene, ebene, konvexe `Points`-Polygone (erster Punkt am Ende wiederholen). Mehrere Höhen sind möglich. Treppen werden aus einzelnen ebenen Flächen gebaut; geneigte Polygone sind nicht erlaubt.
- `Spawns` und `Flags`: Punkte mit `Team: "RED"` oder `"BLUE"`; mindestens ein roter und sechs blaue Startpunkte sowie sechs Flaggenplätze je Team.
- `Pods` und `Beacons`: Punkte mit `X,Y,Z`; mindestens acht Wegpunkte. Startpunkte liegen normalerweise 96 Einheiten über dem Boden, Flaggen 1 Einheit darüber.

Grenzen: 16 MiB Paket, 2.048 Wände, 1.024 Bodenpolygone, 50.000 Einheiten Seitenlänge; Koordinatenbetrag maximal 50.000. Das sind bewusst gesetzte Importgrenzen, keine nachgewiesenen Maximalwerte der Engine. Die Kollisionssuche wird für importierte Karten über die gesamte Kartenausdehnung aufgebaut. Bestzeiten verwenden den vollständigen Kartenhash, damit verschiedene Kartenstände nicht vermischt werden.

Erzeugen des Beispiels: `python3 scripts/build_cyber_map.py`. [Herkunft der Texturen](NEW-ASSETS.md).

Neon Causeway verwendet ab 0.5.2 eine eigene, hellere Materialbeleuchtung: besser sichtbare dunkle Flächen, eine getrennte Leuchtmaske für cyanfarbene/magentafarbene Streifen und eine reduzierte Entfernungsabdunklung im Modern-Modus. Retro und der vereinfachte mobile Renderer werden ebenfalls aufgehellt. Die Originaltexturen, der Stadthimmel und die Beleuchtung anderer Arenen bleiben erhalten. Das sind Materialeffekte, keine zusätzlichen räumlichen Lampen oder dynamischen Schatten.

## Verwinkelte Fassung ab 0.6.0

Neon Causeway enthält nun neun untere Bezirke, versetzte Durchgänge und zusätzliche Trennwände auf der oberen Ebene. Drei Höfe sind um 192 Einheiten abgesenkt und über drei 64er-Stufen erreichbar. Vier Haupttreppen verbinden weiterhin beide Ebenen. Extras stehen auf eigenen Positionen mindestens 1.024 Einheiten von jedem Flaggenplatz entfernt. Die längsten Sichtachsen werden auf beiden Ebenen unterbrochen.

Die bisherige offene Fassung bleibt [hier als importierbare Datei erhalten](models/maps/Neon-Causeway-open-battle-layout.hovermap.json), als Vorlage für Battle-Arenen. Die feste Karte 4 und das Beispiel im Importmenü verwenden die neue Flaggenkarte. Bereits gespeicherte eigene Kopien werden nicht überschrieben; bei Bedarf das aktuelle Beispiel erneut laden.

## Massive Stadtarchitektur ab 0.6.1

256 Einheiten dicke Trennwände, 18 massive Gebäudeblöcke mit abgeschrägten Ecken und zusätzliche obere Raumteiler verkleinern die freien Abschnitte. Die vier Treppen besitzen geschlossene Seiten und eine Unterseite; unter dem höheren Teil bleiben 512 Einheiten Durchfahrtshöhe. Die 16 bisherigen Itemplätze bleiben bestehen, vier weitere ergänzen die Nebenstraßen. Das Kartenformat erlaubt jetzt bis zu 512 KI-Wegpunkte. Die offene Battle-Vorlage bleibt unverändert erhalten.

Die Oberdecks, Treppenstufen und Gebäudefassaden nutzen getrennte Materialien aus den Modern- und Retro-Grafiksätzen der Stadtarena.
