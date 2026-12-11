# Erweiterte Fassung: Bedienung

**Deutsch** · [English](FEATURES.en.md)

Die Neuerungen gelten für Modern und Retro. Die Originalfassungen im Archiv bleiben unverändert.

## Pause, Einstellungen und Steuerung

**☰** oben rechts öffnet das senkrechte Menü. **Esc**, **Einstellungen** oder Controller **Start** öffnet die Einstellungen. Im Einzelspieler stehen Simulation und Bestzeit-Uhr still. Im Multiplayer läuft die Partie weiter. **Partie verlassen** beendet die eigene Teilnahme ausdrücklich.

Musik, Motor und Effekte lassen sich getrennt regeln. Dazu kommen HUD-Größe, Außenkamera-Abstand, Touch-Größe/-Deckkraft sowie Stick-Totzone und Empfindlichkeit. Die Einstellungen werden lokal gespeichert und lassen sich zurücksetzen.

Unter **Tastenbelegung & Controller** eine Aktion auswählen, dann die gewünschte Taste drücken. Doppelte Belegungen werden getauscht. Controller-Menüs: Steuerkreuz/linker Stick navigiert, A bestätigt, B geht zurück; links/rechts ändert Auswahllisten und Regler. Für Textfelder öffnet A eine Bildschirmtastatur. Menübedienung verwendet stets diese festen Tasten; die Belegungen darunter betreffen das Spiel. **Back/Select** öffnet standardmäßig die große Karte.

Im Spiel schalten **V** die Großansicht, **C** die Außenansicht und **F** das Vollbild um. Diese Tastaturaktionen lassen sich ebenfalls neu belegen. Vorhandene Belegungen werden übernommen; bei Konflikten erhalten die neuen Aktionen freie Tasten. Browser-Tastenkombinationen mit Strg/Alt/Cmd bleiben frei.

**B** oder die **linke Schultertaste (LB/L1)** blendet für fünf Sekunden den Rückspiegel ein. Im klassischen Retro-Cockpit erscheint er an der Stelle der HOVER-950-Platte. Der linke Stick dosiert Schub und Rückwärtsschub über die Auslenkung, das Steuerkreuz gibt vollen Schub.

Vor einer Splitscreen-Partie wählt jeder Pilot sein Eingabegerät. Ein Controller gehört jeweils einem Piloten. Bei einem Controller und einer Tastatur gilt das normale Tastaturprofil, unabhängig vom Sitzplatz. Teilen sich beide eine Tastatur, fährt Spieler 1 mit **WASD** und Spieler 2 mit den **Pfeiltasten**. Beide Belegungen lassen sich in den Einstellungen ändern.

In den Retro-Einstellungen wählst du die klassische Ansicht oder das separate Browserfenster. Im selben Dialog sind die Desktop-Apps für Windows und Linux verfügbar. Beide öffnen Hover auf der NAS und unterstützen Online-Lobbys. [Einrichtung](README.md#online-mit-eigenen-desktopfenstern)

**Fahrwerte der Originalschiffe** gilt für die nächste Einzelspielerpartie. **Windows 1995** lädt die originalen Fahrwerte der drei Schiffe und berechnet Schub, Ausrollen, Lenkung, seitliches Gleiten und Wandtreffer in 50-ms-Schritten. Zwischen diesen Schritten bewegt sich die Kamera fließend mit der Bildrate. Der Standard ist **Web 2013**. Die Auswahl gilt in Modern und Retro. Rennen verwenden das jeweilige Basisprofil für ihre Rennabstimmung. Eigene Schiffe behalten ihre Werkstattwerte. In der Lobby entscheidet der Gastgeber. Bestzeiten und Renngeister werden nach Profil getrennt. [Messungen und Vergleich](docs/CTF-1995.md)

## Training und Werkstatt

**☰ → Training → Training starten** öffnet eine eigene kleine Arena. Optional vorher Retro aktivieren. Fahre los, springe, tarne dich, platziere eine Wand, sammle ein Extra und schließlich die blauen Flaggen. Anzeigen erklären Vorrat, Dauer und Radar. Es gibt keine Gegner in der Übung.

Unter **☰ → Eigene Schiffe** übernimmt **Testfahrt mit Vorschau** die aktuell bearbeiteten Werte und das Modell aus der Werkstatt. Der orange Pfeil in der Vorschau zeigt die Vorwärtsrichtung (−Z). Nach der Fahrt führt **Einstellungen → Zurück zur Werkstatt** direkt zum Editor. Die Vorschau muss dafür nicht dauerhaft gespeichert werden. Training und Testfahrt zählen nicht als Bestzeiten.

## Bestzeiten

Persönliche Zeiten verwenden aktive Simulationszeit ohne Pausen. Kategorien unterscheiden Karte, Originalmodell bzw. vollständigen Modell-Hash, Modern/Retro, Flaggenzahl, Spiellevel und Regelversion. Zufällige Flaggen-/Itemplätze bleiben ein Einflussfaktor; das ist keine Rangliste mit identischen Bedingungen.

Das Speicherschema reserviert getrennte Kategorien für Renn-Gesamtzeiten und Rundenrekorde. Rennen werden erst mit TODO 9 implementiert. Ein Geisterschiff ist technisch machbar: Position, Winkel und Zeit in festen Abständen aufzeichnen, dann interpoliert ohne Kollision abspielen. Gleiche Karten-/Regelversion und Schiff-Hash wären erforderlich. Reine Eingabeaufzeichnungen reichen wegen zufälliger Weltzustände und variabler Zeitschritte nicht zuverlässig. Aufnahme, Speicherbudget und Darstellung werden als eigene spätere Erweiterung behandelt.

## Multiplayer

Alle wählen **Bereit**, dann startet der Gastgeber den dreisekündigen Countdown. Änderungen an den Rundeneinstellungen setzen die Bereitschaft zurück. Kartenstimmen bestimmen die nächste Startkarte; bei Gleichstand bleibt die eingestellte Karte, wenn sie zu den Gewinnern zählt. Ohne Stimmen gilt die gewählte Karte bzw. Rotation. Die Rotation schaltet nach einem Sieg auf die nächste Arena; der nächste Start bleibt ausdrücklich beim Gastgeber.

Ping misst WebSocket-Rundlaufzeit. Schnellnachrichten sind auf vorgegebene Texte und eine Nachricht je zwei Sekunden begrenzt. Gastgeber können Spieler entfernen; eine dadurch unterbrochene Runde wird abgebrochen. Beim Verlassen geht die Gastgeberrolle auf den nächsten Spieler über.

Nach kurzem Netzabbruch versucht derselbe offene Tab bis zu 28 Sekunden lang, die Sitzung wieder aufzunehmen. Der Server hält den Platz 30 Sekunden. Andere Spieler spielen weiter. Nach Ablauf wird die unterbrochene Runde beendet und gegebenenfalls der Gastgeber gewechselt. Ein Browserneustart ist keine Wiederaufnahme. Der Server hält Lobbys nur im Arbeitsspeicher; ein Containerneustart beendet sie.

## Sicherung und Offline-Nutzung

**☰ → Sicherung & Wiederherstellung** exportiert alle dauerhaft gespeicherten Schiffe, Regler und Tastenbelegungen. Wiederherstellen prüft sämtliche Modelle und Budgets vor dem Speichern; vorhandene Schiffe bleiben erhalten. Zusammen dürfen höchstens 24 dauerhaft gespeicherte Schiffe entstehen. Sitzungsschiffe vorher ausdrücklich behalten.

Das Offline-ZIP enthält beide restaurierten Webfassungen, die erweiterte Fassung und beide originalen Store-Downloads. Vollständig entpacken, Python 3 installieren und **start.cmd** (Windows) bzw. **sh start.sh** (Linux/macOS) starten. Der lokale Server bindet ausschließlich an `127.0.0.1:8088`. Browserdaten bleiben unter dieser festen Adresse erhalten. Kein Internet für Einzelspieler nötig; Multiplayer braucht weiterhin einen erreichbaren Server. Der Starter benötigt Python, keine zusätzlichen Pakete. Die Store-Pakete werden nicht automatisch installiert.

Erstellen: `python3 scripts/build_offline.py --output /pfad/zum/paket`. Prüfsumme steht neben dem ZIP. Herkunft, Datierungen und bekannte Lücken stehen im Archiv und im [Restaurierungsbericht](RESTORATION.md).

Werkstatt, Bestzeiten, Sicherung, Training und Multiplayer besitzen getrennte Ansichten. Auf der ursprünglichen Startseite bleiben Spielstart, Auswahl und zentrierte Schiffsvorschau. Die fünf Fahrwerte sind alle individuellen Originalparameter; Masse existiert in der Physik nicht. Weitere gemeinsame Regeln wie Sprungimpuls oder Schwebehöhe sind keine versteckten Schiffswerte.

## Neue Schiffe und Karten

[ReactOS Silver](NEW-ASSETS.md) ergänzt die Auswahl als ausgewogenes viertes Schiff. Unter **☰ → Eigene Karten** lassen sich Karten importieren, ansehen, speichern, exportieren und in Modern/Retro spielen. [Anleitung und Cyberpunk-Beispiel](MAPS.md).

Die neue höhenabhängige KI gilt für alle Arenen der erweiterten Fassung. Sie nutzt Treppen und sammelt bei Bedarf Sprung-Extras für erhöhte Ziele. Erhöhte Flaggenplätze werden zwischen Rot und Blau verteilt, auch im Multiplayer. Die archivierten Originalfassungen bleiben unverändert.

Neon Causeway ist Karte 4 der normalen Einzelspieler-Reihenfolge und startet automatisch nach Karte 3. Im Multiplayer ist sie direkt auswählbar und Teil der Kartenabstimmung und Rotation. Dafür den NAS-Server auf 0.5.1 aktualisieren.

Neon Causeway ist ab 0.5.2 heller abgestimmt, mit deutlicheren Fahrwegen und Treppen, gezielt leuchtenden Neonstreifen und weniger Entfernungsabdunklung. Gilt auch für Retro und den vereinfachten mobilen Renderer.

## KI-Stärke und Multiplayer-Bots

Im Hauptmenü lässt sich die **KI-Stärke** unabhängig vom Schiff auf **Leicht, Normal oder Schwer** stellen. Die Auswahl bleibt gespeichert und gilt auch für importierte Karten und Retro. Die Stufen ändern das Fahrtempo der Gegner und ihr Tempo beim Einlenken; normale Kollisionsphysik, Flaggenregeln und das Einsammeln von Sprung-Extras gelten weiterhin. Engstellen und Sprünge begrenzen das Tempo zusätzlich. Bestzeiten unterscheiden die KI-Stufe.

In der Multiplayer-Lobby wählt der Gastgeber die Zahl der Bots für Rot und Blau sowie die KI-Stärke und bestätigt mit **Bots / KI übernehmen**. Bots belegen reguläre Plätze; insgesamt höchstens acht Teilnehmer und vier je Team. Bei einer kleinen Lobby gegebenenfalls mit höherem Spielerlimit neu erstellen. Bots sind automatisch bereit. So sind auch eine Partie allein gegen Bots oder mehrere menschliche Spieler gemeinsam gegen das andere Bot-Team möglich. Zum Freimachen von Plätzen kann der Gastgeber Bots entfernen oder ihre Anzahl reduzieren.

Bots sammeln Flaggen und Extras, nutzen Treppen und erforderliche Sprünge. Sie erhalten Flaggenpunkte und Rundensiege in der gemeinsamen Abrechnung. Ihre Fahrphysik läuft im Browser des Gastgebers; dieser muss die Partie geöffnet und aktiv halten. Der Server prüft die Bot-Berechtigung, Sammelabstände, Flaggen und Punkte. Wie bei menschlicher Bewegung ist dies kein vollständig serverseitiger Anti-Cheat-Modus. Bei einem Gastgeber-Austritt endet die aktuelle Runde, ein verbleibender Mensch übernimmt die Lobby und kann die nächste Runde mit Bots starten. Ohne Menschen bleibt keine Bot-Lobby bestehen.

Gäste sehen die Vorgaben des Gastgebers mit abgedunkelten, gesperrten Steuerelementen und einem erklärenden Hinweis. Die Kartenabstimmung bleibt verfügbar.

**Rennen und Zeitfahren.** Im Einzelspieler folgt Skyline Viaduct automatisch vier Sekunden nach dem Ende von Switchback Circuit. Den Abschluss bildet das Gezeitenkraftwerk (Tidal Power Station). Vom Damm geht es hinunter zur Turbinenhalle. Beim Anstieg teilen sich zwei Fahrspuren ein Kontrolltor. Die Gesamtwertung zählt für jeden Kurs bei N Startern N Punkte für den ersten bis einen für den letzten Platz. Die Rennlänge von 3–6 Runden steht im eigenen Rennmenü. Bestzeiten werden je Rennlänge getrennt. In der Lobby legt der Gastgeber die Runden fest (ab Server 0.7.6). Skyline kombiniert eine breite Überholgerade mit einer schmaleren Schikane und einer erhöhten Kurve. Solo beginnt die Uhr beim Überqueren der Startlinie. Ab der ersten gespeicherten Bestfahrt mit Zwischenzeiten zeigt jedes Tor den Vergleich zur eigenen Bestfahrt für Strecke, Schiff und Grafikmodus. Mit Gegnern starten alle auf Grün. Die Platzierung folgt dem Streckenfortschritt, der Zeitabstand zum benachbarten Fahrer dem letzten gemeinsam durchfahrenen Tor. Ein Pfeil weist zum nächsten Tor. **R**, der linke Stick-Klick oder die Schaltfläche im Renn-HUD setzen das Schiff in Fahrtrichtung zum letzten gültigen Tor zurück. Die Uhr läuft weiter. Tastatur und Controller lassen sich neu belegen. Für den Multiplayer wird Server 0.7.3 benötigt.

Rennprofil: Das Grundtempo aller Rennschiffe einschließlich Importen liegt bei 1.850–1.998 Streckeneinheiten/s (8 % Spanne). Die Position innerhalb dieser Spanne folgt dem normalen Tempowert; die Beschleunigung steigt um 65 %. Selbst mit Feldausgleich liegt das Tempolimit immer zwischen 1.832 und 2.015 Einheiten/s. Die Werkstatt zeigt die berechneten Rennwerte. Lenkung und Gleitverhalten folgen dem Grundprofil. Rote Tore werden beim Passieren grün und zu Rundenbeginn zurückgesetzt. Start/Ziel ist kariert. Schnellere Rennzeiten haben eine eigene Bestzeitenkategorie.

Der Feldausgleich im Rennen gilt für Menschen und Bots. Bezugsgröße ist die mittlere Position (Median) der gestarteten, noch fahrenden Teilnehmer entlang der Strecke. Innerhalb von 1,25 % einer Runde um die Mitte bleibt die Leistung normal. Danach geht der Faktor gleitend bis auf −4 % vorn bzw. +8 % hinten bei 8,75 % Abstand zur Mitte. Tempo und Beschleunigung ändern sich gemeinsam über etwa 1,5 Sekunden (Zeitkonstante). Für diese Abstimmung beginnen neue, getrennte Bestenlisten für Sololäufe und Läufe mit KI. [Mario Kart 64 · CPU speed control](https://github.com/n64decomp/mk64/blob/master/src/cpu_vehicles_camera_path/cpu_speed_control.inc.c#L194-L207)

Auf Skyline Viaduct schließen schattierte Stirnflächen die Stufen auf beiden Rampen. Bots ziehen ihr eigenes Schiff mit den zugehörigen Fahrwerten. Im Einzelspieler umfasst die Auslosung auch lokale Modelle, in der Lobby die geteilten Modelle. Die KI-Stärke beeinflusst Gas und Kurventempo. In der Startspur versetzte Fahrlinien lassen Platz zum Überholen.

Im Touch-Modus zeigt ein Rennen mit Items rechts „Item nutzen“. Ohne Items genügt das Steuerkreuz. Im Battle stehen Feuern, Sprung und Wand zur Verfügung. In CTF sind es Sprung, Wand und Tarnung.

Großansicht ist auf PC und Mobilgeräten beim Start aktiv, die Touch-Steuerung nur auf Mobilgeräten. Unter **☰ → Einstellungen → Beim Start** lassen sich beide Vorgaben für das aktuelle Gerät ändern. Die Schalter im Spiel gelten für die laufende Sitzung.

**Battle.** Der Battle-Knopf öffnet eine Arenaübersicht mit Spielansichten aller sieben Karten in der gewählten Grafik. Der Rangierbahnhof bietet Deckung zwischen versetzten Güterwagen und zwei befahrbare Verladebrücken mit Unterführungen. Die vier Treppen sind zur Unterführung hin geschlossen. Skyline Gardens bietet zwischen Türmen und Innenhöfen Deckung. In Retro gibt es neun eingezäunte Gärten mit offenen Eingängen, Bäumen und Blumenbeeten. Hecken und Findlinge fangen Schüsse ab. In der Lobby kämpfen zwei bis acht Piloten jeder gegen jeden. Weitere Arenen sind Neon Battle Arena mit geschlossenen Treppen sowie Stadt, Kanalisation, Burg und Neon Causeway. Das letzte flugfähige Schiff gewinnt. Jeder Pilot startet mit 100 Lebenspunkten. Schaden bleibt bestehen. Ein blauer Impuls kostet 25 Punkte, rotes Plasma 40. Nach einem Schadenstreffer ist das Schiff eine Sekunde geschützt.

**Items in Battle und Rennen.** Die Fundstellen ziehen beim Start und zehn Sekunden nach dem Einsammeln einen neuen Inhalt. Blaue Impulskugeln und rote Plasmakugeln sind an Kern und Blitzfäden erkennbar. Im Battle ersetzt ein Waffenfund das Magazin (14 Impuls- oder 8 Plasmaschüsse). Schub, Bremspuls gegen den nächsten ungeschützten Gegner und Schild wirken beim Aufnehmen. Du kannst bis zu neun Federn und neun Wände gleichzeitig sammeln. Sprung und Wand verbrauchen jeweils eine Ladung ihres eigenen Vorrats. Die Wand steht fünf Sekunden, der Schild hält bis zu sechs Sekunden. Im Battle fängt er einen Waffentreffer ab und erlischt. Im Rennen aktiviert der Gastgeber oder Solospieler „Items und Waffen“. Jeder hat einen Platz und löst den Fund mit **Feuern** aus. Ein volles Fach behält seinen Inhalt. Waffentreffer bremsen, alle fahren weiter. Rennen mit Items haben eigene Bestzeiten.

Das Item-Fach oben mittig in der Rennanzeige zeigt den mitgeführten Gegenstand. Schub, Bremspuls, Schild, Feder und Wand verwenden die CTF-Modelle und -Töne der gewählten Grafikfassung. Den Bremston hört der getroffene Pilot. Impuls und Plasma haben eigene Aufnahme- und Schussgeräusche und im Retro-Modus pixelige Energiekugeln.

Flaggenjagd, Rennen und Battle starten direkt im Hauptmenü. „Mit Items und Waffen“ steht direkt unter Rennen. Der Tab merkt sich Flaggenarena, Rennstrecke und Battle-Arena getrennt. Die Spieloptionen regeln Grafik und KI. Im Ziel endet die Steuerung des eigenen Schiffs. Die Ergebnisliste ergänzt jede Zielzeit, während du den verbliebenen Piloten zuschauen kannst. Nach einem Abschuss im Multiplayer-Battle lässt sich die Kamera ebenfalls wechseln. Die Battle-Auswertung zeigt Schaden, Treffer, Abschüsse und den Namen des jeweiligen Angreifers. Im Multiplayer bleibt die Auswertung in derselben Lobby. Für eine Rennserie wählt der Gastgeber die Zweierserie oder die Rotation aller drei Strecken. Bei N gestarteten Piloten erhält der Erste N Punkte, der Zweite N−1, der Letzte einen. Ein Bremspuls dauert drei Sekunden, verkettete Pulse höchstens fünf Sekunden mit anschließend zwei Sekunden Pulsschutz. Zielname, Restdauer und ein aufblitzender Schild zeigen die Wirkung an.

Im Kartenimporter CTF, Rennen oder Battle für Einzelspieler oder Lobby wählen. Depot Loop enthält getrennte Modern- und Retro-Texturen. Das Tiled-Add-on öffnet und exportiert die Karten samt Materialien und Rennlinie. [Karten erstellen](MAPS.md)

Auf Switchback und Skyline wechseln überdachte Streckenabschnitte mit offenen Zaunfeldern. In Retro führen sie an Wiesen, Hügeln und Bäumen vorbei, in Modern an beleuchteten Gebäuden vor dem Stadtpanorama. Die Streckenbegrenzung gilt auch beim Sprung.

Die Siegerehrung zeigt die Schiffe und die Punkte jeder gespielten Karte. Retro verwendet pixelige Schiffsansichten und einen Fensterrahmen im Stil von 1995. Nach jeder Multiplayer-Karte erscheint die Rundenauswertung, beim Schließen der Lobby die Gesamtwertung.

**Renn-Cups.** Der Horizon Cup führt über Switchback, Skyline und das Gezeitenkraftwerk. Im Original Cup fährst du City Run, Sewer Sprint, Castle Circuit und Neon District auf abgesperrten Rundkursen der vier Flaggenkarten. Im Einzelspieler folgt das nächste Rennen automatisch. In der Lobby stellt der Gastgeber den Cup unter Kartenrotation ein.

**Geisterfahrten.** Fahre ein Zeitfahren ohne KI zu Ende. Im Menü unter Geisterfahrten kannst du die Fahrt exportieren, wieder importieren und den Verlauf in der Streckenübersicht abspielen. Beim nächsten passenden Zeitfahren erscheint ein durchsichtiges Vergleichsschiff. Strecke, Schiff, Rundenzahl, Items und Grafik müssen zusammenpassen.

**Splitscreen.** Im Multiplayer-Menü zwei lokale Piloten öffnen, Namen und Eingabegeräte wählen. Der erste Platz erstellt die Lobby oder tritt per Code bei, der zweite folgt. Beide bestätigen ihre Bereitschaft. Eine private Lobby kann nur diese beiden Plätze und Bots enthalten. Für weitere Geräte die Spielergrenze entsprechend setzen. Beide Piloten teilen sich ein Siegertreppchen. Das Offline-Paket startet mit Python 3.11 oder neuer auch den lokalen Lobbyserver auf demselben Gerät.

**Letzter Puls.** In einem Battle ab drei Teilnehmern kannst du nach dem Ausscheiden noch einmal einen Gegner rammen, solange mindestens zwei reguläre Schiffe übrig sind. Die Drohne lädt 1,5 Sekunden, trifft einmal für 34 Lebenspunkte und geht in die Zuschaueransicht. Ein Schild fängt den Treffer ab. Die Platzierung des ausgeschiedenen Piloten steht bereits fest. In der Lobby entscheidet der Gastgeber über die Regel.

## Rennmusik und Ladespuren

Zum Beginn der letzten Runde wechselt jede Strecke zur schnelleren Musikfassung. City behält in allen drei Modi sein Originalthema. Folge vor einer Kurve den Pfeilen auf der äußeren Ladespur. Eine Durchfahrt erhöht Höchstgeschwindigkeit und Beschleunigung für 1,8 Sekunden um 18 %. Das funktioniert auch bei ausgeschalteten Rennitems. [Musiknachweis](NEW-ASSETS.md)

## Rennen mit Waffenschaden

Unter **Rennen** die Items aktivieren und **Waffenschaden und Reparaturspur** auswählen. Jede eingesammelte Waffe hat einen Schuss. Der Impuls verursacht 25, Plasma 40 Schaden. Wandtreffer und Schub kosten keine Energie. Je zehn verlorene Energiepunkte sinkt das Höchsttempo um ein Prozent. Bei null Energie explodiert das Schiff, hinterlässt Schrott und erhält für diese Strecke null Punkte. Im Einzelspieler endet der Lauf sofort mit der Auswertung. Im Multiplayer sieht der ausgeschiedene Pilot drei Sekunden lang sein Wrack und schaut danach einem noch fahrenden Piloten zu. Auch im Battle hinterlassen ausgeschaltete Schiffe ein Wrack.

In dieser Variante repariert die markierte Spur das Schiff während der Durchfahrt. Bei 1.920 Streckeneinheiten pro Sekunde bringt die volle Spurlänge etwa 75 von 100 Punkten. Wer langsamer fährt, erhält mehr, höchstens bis zur vollen Energie. Im Original Cup entfallen die Kacheln, die das Schiff drehen.

Im Multiplayer wählt der Gastgeber den Waffenschaden. Beim Erstellen der Lobby kann er die Moduswahl freigeben. Nach einem Einzelspiel oder dem letzten Cup-Rennen kann eine Mehrheit der verbundenen menschlichen Piloten zwischen CTF, Rennen und Battle wechseln. Bei Gleichstand bleibt die aktuelle Wahl bestehen. Der Gastgeber startet das nächste Spiel.

## Retro-Menüs und Original Cup

**Retro-Menü** auf dem Startbildschirm schaltet auf die Windows-95-Oberfläche um. Dort stehen dieselben Menüs und Einstellungen zur Verfügung, einschließlich Multiplayer und Werkstatt. Der Menüstil gibt die Grafik für neue Spiele vor. Die gemeinsamen Spieloptionen gelten für Flaggenjagd, Rennen und Battle. In Retro sind Impuls und Plasma als farbige Kugeln mit hellen Blitzen auf der Karte und beim Feuern sichtbar. Das Retro-Menü spielt „Grid Select“. **Hauptmenü** im Spielmenü führt zur Modusauswahl zurück. Die Flaggenjagd nutzt das ursprüngliche Cockpit. Im Battle zeigt das Itemfach ein Bild der ausgerüsteten Waffe und die verbleibenden Schüsse. Im Retro-Fenster sitzt es neben dem originalen Schriftzug HOVER 950. Im Modern-Fenster sitzen die Lebensleisten unten auf dem Cockpitrand neben Momentum und Speed. Im Retro-Fenster nutzen sie fast die ganze Breite der schwarzen Seitenfelder. In Retro-Großansicht stehen die Lebensleisten für Rennen und Battle zusammen in der Mitte. Bei mehreren Gegnern zeigt das rechte Feld den nächsten aktiven Gegner. Im Rennen bleiben Checkpoints, Rücksetzen und Itemplatz zusammen. Die mittlere Anzeige nutzt in allen Spielansichten denselben durchscheinenden Hintergrund.

Die deutsche Streckenauswahl im Original Cup nennt zuerst die zugehörige CTF-Karte. Jede Strecke des Original Cups führt weiter durch die äußeren Gänge. Schmalere Tore weisen den Weg über eine Treppe, durch einen erhöhten Checkpoint und über die Kante zurück auf die Fahrbahn. Bestzeiten der alten Strecken bleiben getrennt von den Zeiten auf dem neuen Kurs.

In der erweiterten Fassung erscheinen eingesammelte Items nach drei Sekunden am selben Ort erneut. Unter **Retro-Menü → Einstellungen → Spielfenster** stehen **Klassische Ansicht**, **Verschiebbares Fenster im Retro-Desktop** und **Separates Browserfenster** zur Wahl. Beim verschiebbaren Fenster zieht man an der Titelleiste oder skaliert das Spiel an der unteren rechten Ecke. Beim separaten Fenster zeichnet der Browser seine eigene Fensterleiste. Die Strecken- und Arena-Auswahl bleibt im Hauptbrowser. Während der Partie zeigt er den stummen Desktop. Im Spielfenster gibt es die Menüs Spiel, Ansicht und Optionen. Das Einstellungsfenster lässt Spiel und Ton weiterlaufen. Schließen des Spielfensters bringt das Hauptmenü zurück.

**Arbeitsplatz** führt zurück ins Hauptmenü. **HOVER (D:)** öffnet den Explorer. **hover.exe** im Stammverzeichnis startet die Einzelspielerrunde neu. Unter **Music**, **Ships** und **Tracks** findest du Musik, Schiffe und Karten. **TilED_Addon** enthält das Tiled-Add-on. Geisterfahrten, Bibliothekssicherung und Musiknachweise liegen unter **Misc**, die Desktop-Apps und aktuellen GitHub-Veröffentlichungen unter **Misc → Releases**. **tweet.exe** und **share_fb.exe** öffnen die ursprünglichen Assistenten.

Im Splitscreen haben Spieler 1 und 2 eigene Tastatur- und Controllerbelegungen. Unter **Einstellungen → Tastenbelegung & Controller** den Spieler wählen. Für eine gemeinsame Tastatur in der Lobby zweimal Tastatur auswählen. Spieler 2 verwendet ab Werk den Ziffernblock. Die WASD-Vorlage ist für Spieler 1 verfügbar. Für einen Controller eine Taste darauf drücken, dann erscheint sein Name.
