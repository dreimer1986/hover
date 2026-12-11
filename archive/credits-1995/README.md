# Hover! 1995 · SMALL.MAZ / SMALL.TEX

## Deutsch

`SMALL.MAZ` enthält den Originalraum. `SMALL.TEX` enthält die Palette und 21 Texturen einschließlich der 18 Porträts. Beide Dateien stammen aus dem bereitgestellten Windows-Spiel. `daniel.png` ist die verkleinerte, aufrecht ausgerichtete Bildvorlage für die persönliche Webfassung. Sie enthält keine Kamerametadaten.

Im Stammverzeichnis des Repositorys mit Python 3 und Pillow ab 10.1 ausführen:

```sh
python3 scripts/build_credits.py
```

Der Befehl erzeugt die Webgrafiken und die Raumdaten unter `modifications/gallery/`. Mit `--extract-originals ORDNER` zusätzlich alle 21 Originaltexturen als PNG und die 28 Flächen samt Startpunkt als JSON exportieren. Alle 18 Originalbilder hängen an ihren ursprünglichen Positionen. Daniels Foto hängt als 19. Bild an der Westwand. `--photo DATEI` verwendet eine andere Bildvorlage, `--data ORDNER` ein anderes Verzeichnis mit den beiden Originaldateien. `--output ORDNER` schreibt die generierten Daten an einen anderen Ort. Danach baut `python3 scripts/build_site.py` die Website.

## English

The two Windows files contain the original room, palette and textures. The supplied personal portrait source is resized, oriented and stripped of camera metadata. From the repository root, run `python3 scripts/build_credits.py` with Python 3 and Pillow 10.1 or later to regenerate the web assets. Use `--extract-originals DIRECTORY` to export the 21 original PNGs, the 28 surfaces and the spawn. The room includes all 18 original pictures in their original positions and Daniel as the 19th on the west wall. Override the photo, source directory or output directory with `--photo`, `--data` or `--output`. Run `python3 scripts/build_site.py` to build the website.

The MFC record layout was checked against FlyingDodgem's texmaze.c. Both decoders produced identical full-resolution pixels and surface data for these files.

## Fahrprofile / Driving profiles

`python3 scripts/read_1995_profiles.py /path/to/HOVER.EXE` gibt die elf Festkommafelder jedes menschlichen Spielerprofils aus. Die Referenzausgabe liegt in `player-profiles.json`. Das Skript prüft vor dem Auslesen die SHA-256 der EXE. / The command reads the eleven fixed-point fields for each human difficulty profile, after verifying the retail executable's SHA-256. The reference output is included.
