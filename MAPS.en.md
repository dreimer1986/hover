# Custom maps

[Deutsch](MAPS.md) · **English**

Open **☰ → Custom maps**. Import a `.hovermap.json` file or load **Depot Loop** as a playable template. Choose **CTF**, **Race** or **Battle** and **Modern** or **Retro** in the importer. **Play map** starts single player. **Select for multiplayer lobby** opens lobby creation or lets the waiting host select the next round. Players receive the map and its textures at round start. Guests need no local copy. Each lobby offers one shared map at a time.

The library stores up to eight maps locally. **Export** backs up the complete package including images. Racing needs a closed driving line. For an older arena choose **Race → Draw racing line**, click the corners in driving order and set the road elevation before clicking points on another level. **Save as a copy** preserves the original. Gates are halfway between consecutive points. Start/finish is on the first segment. Leave space there for eight craft. Test the route with bots to check clearances and turns.

## Working in Tiled

1. Download **Tiled Add-on** from the importer. Copy `hover.js` into the folder opened by **Edit → Preferences → Plugins → Open Extensions Folder**. Restart Tiled if needed. Tested with Tiled 1.12.2.
2. Load **Depot Loop** in the importer and export it. Open the `.hovermap.json` in Tiled and save a working copy as `.tmj`. Objects are grouped on layers by purpose. One Tiled pixel equals 16 Hover units.
3. Draw convex polygons or rectangles on `Floors` and polylines on `Walls`. Set `elevation` for the floor or wall base and `top` for the wall top. Place points on `Spawns`, `Flags`, `Pods` and `Beacons`. Use `team` of `RED` or `BLUE` for spawns and flags. On `Route`, set point properties `order`, `elevation` and `halfWidth` for driving order, road height and gate half-width.
4. To use your own PNG/JPEG artwork, add **File** properties under **Map Properties**. Use `modern.wall`, `modern.floor` and `modern.sky` for defaults. Define `modern.mat_brick` and give individual wall or floor objects the property `material = mat_brick`. Supply `retro.mat_brick` for separate pixel artwork. The same applies to `retro.wall`, `retro.floor` and `retro.sky`. Omitted Retro variants use the matching Modern image. Up to 16 additional materials are supported.
5. Choose **File → Export As → Hover! Map**. Existing embedded images survive export and new image files are packed into the map. Import the file in Hover and test both styles.

### Textured top-down view

Opening a Hover map shows the Modern floor textures. Orange lines mark walls and the green line connects the race points in driving order. Flags are pink, spawns light blue, pickups purple and AI beacons yellow. Where floors overlap, the higher surface appears on top. Toggle object layers with the eye in the Layers panel to select markers underneath.

Choose **Edit → Hover · Modern preview** or **Hover · Retro preview** to redraw after changing surfaces, materials or race points. This also works with an older TMJ working copy. The locked image layer uses a generated PNG beside the map. When moving a working copy, take the PNG along or regenerate the preview in its new location. Open the exported map in the game for the driving view with wall textures, sky and lighting.

![Depot Loop in Tiled showing floor material, walls, racing line and gameplay markers](docs/tiled-depot-loop.png)

## Neon Causeway

**Neon Causeway is integrated as map 4.** Single player advances to it automatically after completing map 3, in both Modern and Retro. Unlocking level selection allows direct access. Multiplayer includes it in map selection, voting and rotation without importing (server 0.5.1 or later). Map 4 ends the single-player campaign.

33,792 × 33,792 units: **50% longer sides** than a 22,528-unit stock arena, corresponding to 125% more area. Four broad stair flights with 24 steps each climb 1,536 units. A continuous ring and cross-bridges connect the upper floor. The ground floor remains accessible beneath the bridges. Each team has six potential flag locations, on both levels.

All arenas in the extended edition receive height-aware opponent navigation. It checks drivable links, stairs and passage beneath upper platforms. Opponents use normal craft physics to climb stairs and capture upstairs flags. The two archived original editions retain their original AI. In imported maps, beacons must cover stair entrances/exits and platform connections; the example provides them. Bounded search handles disconnected beacon networks without infinite loops. Import checks geometry, resources and placement support; it cannot guarantee playability or reachability in arbitrary maps.

In the extended edition, flag locations are shared between red and blue. Elevated positions are no longer exclusively blue. A lone elevated position receives a random team; multiple positions are distributed as evenly as possible. Multiplayer uses the same rule. The map preview shows possible locations, not the final round layout.

For the isolated platform in Arena 3, AI opponents first collect an existing jump pickup and spend one charge when jumping. They receive no free charges. Without a reachable jump pickup, they cannot collect a flag that requires jumping. Jump planning supports one jump per route, not arbitrary chains of jump platforms.

## Data format, version 1

The [example package](modifications/maps/Neon-Causeway.hovermap.json) also serves as a template. No JavaScript files or external resources:

- `format: "hover-map"`, `version: 1`, `name`, `author`, `description`.
- `assets.wall`, `assets.floor`, `assets.sky`: embedded PNG/JPEG data URLs, each limited to 8 MiB of characters and 4096 × 4096 pixels. Runtime textures are reduced to 512² or 1024 × 512 for the old renderer.
- `maze.Walls`: `A` and `B`, each with `X,Y,Z`; `A.Y` is the bottom and `B.Y` the top. Combine walls sharing the same footprint. `Step: true` marks stair risers up to 64 units high: they are drawn without acting as vertical obstacles; floor polygons support the craft.
- `maze.Floors`: closed, flat, convex `Points` polygons, repeating the first point at the end. Multiple elevations are supported. Build stairs from individual flat polygons; sloping polygons are rejected.
- `Spawns` and `Flags`: points with `Team: "RED"` or `"BLUE"`; at least one red and six blue spawns, and six flag locations per team.
- `Pods` and `Beacons`: `X,Y,Z` points; at least eight beacons. Spawns normally sit 96 units above the floor, flags 1 unit above it.

Limits: 16 MiB package, 2,048 walls, 1,024 floor polygons, 50,000-unit side span; absolute coordinates at most 50,000. These are chosen import limits, not proven engine maxima. Imported maps receive a collision index covering their full extent. Records include the complete map hash to distinguish revisions.

Build the example with `python3 scripts/build_cyber_map.py`. [Texture provenance](NEW-ASSETS.en.md).

Since 0.5.2, Neon Causeway uses brighter per-material lighting: more readable dark surfaces, a separate emissive mask for cyan/magenta strips and reduced distance darkening in Modern mode. Retro and the simplified mobile renderer are also brighter. Source textures, the city sky and lighting in other arenas are retained. These are material effects, not additional spatial lamps or dynamic shadows.

## Winding layout from 0.6.0

Neon Causeway now contains nine lower districts, offset doorways and additional upper-floor partitions. Three courtyards are recessed by 192 units and accessible over three 64-unit steps. Four main stairs still connect both levels. Pickups have separate locations at least 1,024 units from every flag location. Long sightlines are interrupted on both floors.

The previous open layout remains [available as an importable file](models/maps/Neon-Causeway-open-battle-layout.hovermap.json), as a template for Battle arenas. Bundled map 4 and the import-menu example use the new capture-the-flag layout. Existing user-stored copies are not overwritten; load the current example again if desired.

## Solid city architecture from 0.6.1

256-unit-thick partitions, 18 solid buildings with chamfered corners and additional upper partitions subdivide the open areas. All four stairs have closed sides and undersides; their higher sections retain 512 units of underpass clearance. All 16 existing pickups remain, with four more in side streets. The map format now accepts up to 512 AI beacons. The open battle template is preserved unchanged.

Upper decks, stair treads and building facades use separate materials from the Modern and Retro City artwork.
