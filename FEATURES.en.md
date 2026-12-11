# Extended edition controls

[Deutsch](FEATURES.md) · **English**

These features apply to Modern and Retro. Preserved original editions remain unchanged.

## Pause, settings and input

**☰** at the top right opens the vertical menu. **Esc**, **Settings** or controller **Start** opens settings. Single-player simulation and the record clock pause; multiplayer continues. **Leave match** explicitly ends your participation.

Separate music, engine and effects sliders accompany HUD size, chase distance, touch size/opacity, stick dead zone and sensitivity. Preferences persist locally and can be reset.

In **Bindings & controller**, select an action and press its new key/button. Duplicate assignments are swapped. Controller menus always use D-pad/left stick to navigate, A to confirm and B to return. Left/right changes selects and sliders. A opens an on-screen keyboard for text fields. Gameplay bindings are configurable separately. **Back/Select** opens the large map by default.

During play, **V** toggles wide view, **C** chase view and **F** fullscreen. These keyboard actions are also rebindable. Existing assignments are preserved; new actions receive unused keys on conflicts. Browser shortcuts with Ctrl/Alt/Cmd remain available.

**B** or the **left shoulder button (LB/L1)** shows the rear-view mirror for five seconds. In the classic Retro cockpit it occupies the HOVER 950 plate. The left stick provides proportional forward and reverse thrust. The D-pad gives full thrust.

Before split-screen play, select a device for each pilot. Each controller belongs to one pilot. With one controller and one keyboard, either seat can use the normal keyboard profile. When sharing a keyboard, pilot 1 drives with **WASD** and pilot 2 with the **arrow keys**. Both layouts can be edited in Settings.

Retro settings offer the classic drawn view and separate browser windows. The same dialog includes the Windows and Linux desktop downloads. Both open the NAS edition and support online lobbies. [Setup](README.en.md#play-online-in-native-desktop-windows)

**Original craft handling** applies to the next solo game. **Windows 1995** uses 50 ms steps for thrust, coasting, steering, drift correction and wall impacts using the Windows parameters of the three original craft. The camera interpolates between steps at the display frame rate. **Web 2013** is the default. Both Modern and Retro use the selection, and races derive their tuned values from the chosen base profile. Custom craft keep their workshop values. In multiplayer the host selects the profile. Records and race ghosts are kept separately. [Measurements and comparison](docs/CTF-1995.en.md)

## Training and workshop

**☰ → Training → Start training** opens a separate small arena; select Retro first if desired. Drive, jump, cloak, place a wall, collect a pickup and finally collect the blue flags. Prompts explain inventory, duration gauges and radar. There are no opponents.

Under **☰ → Custom crafts**, **Test drive preview** applies the current workshop model and handling points. The orange preview arrow marks forward (−Z). **Settings → Return to workshop** brings you back to the editor, retaining your draft. Saving the craft permanently is not required. Practice runs do not count as records.

## Records

Personal records measure active simulation time, excluding pauses. Keys distinguish map, stock model or complete custom-craft hash, Modern/Retro, flag count, game level and rules version. Random flag and pickup positions still affect runs; these are not identical-condition competitive rankings.

The storage schema reserves separate race-total and race-lap categories. Racing itself belongs to TODO 9. A ghost is feasible by recording timestamped positions/angles and interpolating a collision-free model. Matching map/rules versions and craft hashes would be necessary. Input-only replays are unreliable with random world state and variable time steps. Recording, storage limits and rendering remain a separate future extension.

## Multiplayer

Everyone selects **Ready**, then the host starts a three-second countdown. Changing round settings clears readiness. Votes determine the next starting map; a tied current map wins the tie. Without votes, the selected map or rotation applies. Rotation advances after a victory; the host still starts each round explicitly.

Ping measures WebSocket round-trip time. Quick messages use predefined text with a two-second rate limit. Hosts can remove players, aborting an active round. Host ownership transfers to the next player when the host leaves.

The same open tab retries brief network interruptions for up to 28 seconds; the server retains the slot for 30 seconds. Other players continue. On expiry, the interrupted round ends and host ownership transfers if necessary. Browser restarts are not session resumes. Lobby state is in memory; restarting the container ends all lobbies.

## Backup and offline play

**☰ → Backup & restore** exports all persistent crafts, settings sliders and bindings. Restore validates every model and point budget before storage and merges with existing crafts, up to 24 persistent crafts total. Explicitly keep session crafts first.

The offline ZIP includes both restored web editions, the extended edition and both original Store downloads. Extract everything, install Python 3 and run **start.cmd** (Windows) or **sh start.sh** (Linux/macOS). The launcher binds only to `127.0.0.1:8088`; this fixed address preserves browser storage. Single player needs no internet; multiplayer still requires a reachable server. Python is required, but no extra packages. Store packages are not installed automatically.

Build with `python3 scripts/build_offline.py --output /path/to/package`. A checksum accompanies the ZIP. Provenance, dates and known gaps are shown in the archive and [restoration report](RESTORATION.en.md).

Workshop, records, backups, training and multiplayer have separate views. The original home retains game start, selection and a centered craft preview. The five handling attributes are all individual stock parameters; the physics has no mass parameter. Shared rules such as jump impulse or hover height are not hidden craft statistics.

## New crafts and maps

[ReactOS Silver](NEW-ASSETS.en.md) is a balanced fourth craft. **☰ → Custom maps** supports importing, previewing, storing, exporting and playing maps in Modern/Retro. [Guide and cyberpunk example](MAPS.en.md).

The new height-aware AI applies to every arena in the extended edition. It uses stairs and collects jump pickups when needed for elevated targets. Elevated flag locations are shared between red and blue, including multiplayer. Archived original editions remain unchanged.

Neon Causeway is map 4 in the normal single-player sequence and starts automatically after map 3. Multiplayer offers it directly in selection, voting and rotation. Update the NAS server to 0.5.1 for this arena.

Neon Causeway has brighter lighting from 0.5.2, with clearer roads and stairs, targeted emissive neon strips and reduced distance darkening. Retro and the simplified mobile renderer are covered too.

## AI difficulty and multiplayer bots

The home screen offers **Easy, Normal or Hard AI difficulty**, independently of the selected craft. This setting persists and also applies to imported maps and Retro. Difficulty changes opponent driving speed and turning pace; normal collision physics, flag rules and collecting jump pickups still apply. Narrow approaches and jumps constrain speed further. Personal records distinguish difficulty.

In a multiplayer lobby, the host selects red/blue bot counts and difficulty, then chooses **Apply bots / AI**. Bots occupy normal slots: at most eight participants overall and four per team. Recreate a small lobby with a larger player limit if necessary. Bots are ready automatically. This permits solo play against bots or several humans cooperating against a bot team. Hosts can remove bots or reduce their count to free slots.

Bots collect flags and pickups, use stairs and perform required jumps. Their flag points and round wins appear in the shared score table. The host browser runs their normal craft physics and must remain open and active. The server checks bot-control permissions, pickup distances, flags and scores. As with human movement, this is not fully server-authoritative anti-cheat. When the host leaves, the current round aborts, a remaining human becomes host and can start another round with bots. No bot-only lobby is left behind.

Guests see dimmed, disabled host settings with an explanatory note. Map voting remains available.

**Race and time trial.** In single player, Skyline Viaduct starts four seconds after the field finishes Switchback Circuit. Tidal Power Station closes the series. Descend from the dam crest to the turbine hall, then choose a lane on the divided climb. Both lanes count toward the same checkpoint. Each circuit awards N points to the first of N entrants, down to one point for last place. Choose 3–6 laps in the race setup screen. Records are separate for each distance. The host sets the lap count in multiplayer (server 0.7.6 or later). Skyline combines a broad passing straight, a tighter chicane and a raised bend. Solo timing starts at the line. Once a personal best with splits is saved, each gate compares against that run for the same circuit, craft and graphics. With opponents, everyone starts on green. Position follows course progress and the gap to the adjacent racer is measured at their last shared gate. An arrow points to the next gate. Press **R**, click the left stick or tap the race HUD button to return to the last valid checkpoint facing forward. Time keeps running. Keyboard and controller bindings can be changed. Multiplayer requires server 0.7.3.

Race profile: All race craft, including imports, have base top speeds from 1,850 to 1,998 course units/s (8% spread), scaled from the normal speed stat. Acceleration increases by 65%. Even with pack pacing, the speed cap stays between 1,832 and 2,015 units/s. The workshop previews the derived values. Steering and coasting follow the base profile. Red gates turn green when passed and reset each lap. A chequered banner marks the finish. The faster ruleset has separate personal records.

Race pacing applies to humans and bots. The reference is the median distance along the course among started, unfinished racers. Within 1.25% of a lap of the median, power stays neutral. Beyond this band the factor ramps up to −4% in front or +8% behind at 8.75% from the median. Speed and acceleration ease together with a 1.5-second time constant. This tuning starts separate new records for solo runs and runs with AI. [Mario Kart 64 · CPU speed control](https://github.com/n64decomp/mk64/blob/master/src/cpu_vehicles_camera_path/cpu_speed_control.inc.c#L194-L207)

Shaded risers close the steps on both Skyline Viaduct ramps. Bots draw their own craft and use its handling. The draw includes local models in single player and shared models in a lobby. AI difficulty changes throttle and cornering speed. Racing lines follow the starting lanes to leave space for passing.

Wide view starts enabled on desktop and mobile. Touch controls start enabled on mobile. Change either default for this device under **☰ → Settings → On startup**. The in-game switches apply to the current session.

**Battle.** Battle opens an arena picker with in-game previews of all seven maps in the selected graphics style. Freight Yard has staggered railcars for cover and two loading bridges with crossings underneath. The backs of all four staircases close off the steps from the crossing. Skyline Gardens offers cover between towers and courtyards, with nine fenced gardens in Retro. Each has an open gate, trees, a flower bed, a hedge and boulders that can stop incoming fire. Two to eight pilots can play free-for-all in the lobby. Other choices include Neon Battle Arena with enclosed stairs, City, Sewer, Castle or Neon Causeway. The last craft flying wins. Each pilot starts with 100 health. Damage is permanent. A blue pulse deals 25 damage and red plasma deals 40. Taking damage grants one second of protection.

**Items in battle and racing.** Pickup positions roll a new item at the start and ten seconds after collection. Blue pulse and red plasma globes have bright cores and lightning filaments. Battle weapon pickups replace the magazine (14 pulse or 8 plasma shots). Boost, a slowing pulse against the nearest unshielded rival, and shield activate on pickup. Carry up to nine springs and nine walls at once. Jump and Wall each consume one charge from their own supply. Walls last five seconds and shields last up to six. In Battle a shield breaks when it blocks one weapon hit. In races the host or solo player can enable “Items and weapons”. Each racer has one slot. **Fire** activates its contents. A full slot keeps its item. Weapon hits slow the target and everyone keeps racing. Item races have separate best times.

The item slot in the top-centre race HUD shows what you are carrying. Boost, slow pulse, shield, spring and wall use the CTF graphics and sounds for the selected edition. The pilot hit by a slow pulse hears the slowdown cue. Pulse and plasma have distinct pickup and firing sounds and use pixel-art globes in Retro.

Touch controls show “Use item” in item races. Item-free races only need the directional pad. Battle provides Fire, Jump and Wall. CTF provides Jump, Wall and Cloak.

Flag hunt, Race and Battle launch directly from the home screen. “With items and weapons” is directly below Race. The tab remembers the flag arena, circuit and battle arena independently. Game options control graphics and AI. Crossing the finish line retires your craft. The results list fills as each pilot finishes and you can follow any remaining pilot. Eliminated multiplayer battle pilots can also switch spectator cameras. Battle results show damage dealt, hits, knockouts and who eliminated each pilot. Multiplayer results stay in the same lobby. Choose the two-circuit rotation or race all three circuits in one lobby. With N starters, first place earns N points, second N−1 and last one. A slow pulse lasts three seconds. Chained pulses are capped at five seconds followed by two seconds of pulse immunity. The HUD names the target and shows the remaining slowdown time. A shield flashes when it blocks a shot.

Choose CTF, Race or Battle in the map importer for single player or lobby play. Depot Loop includes separate Modern and Retro artwork. The Tiled extension reads and writes maps with their materials and racing line. [Create maps](MAPS.en.md)

Switchback and Skyline alternate covered sections with open trackside fences. Retro looks out over meadows, hills and trees. Modern passes illuminated buildings against the city panorama. The track boundary also holds during jumps.

The podium shows the ships and points for each map played. Retro uses pixelated craft portraits and a 1995-style window. Multiplayer shows the round results after each map and the overall standings when the lobby closes.

**Race cups.** Horizon Cup runs through Switchback, Skyline and Tidal Power Station. Original Cup uses marked and barricaded circuits on the four flag maps, in order: City Run, Sewer Sprint, Castle Circuit and Neon District. Solo advances automatically. In a lobby the host chooses a cup under map rotation.

**Ghost runs.** Finish a time trial without AI. Open Ghost runs in the menu to export or import the run and replay its track overview. A translucent comparison craft appears in a matching time trial. Circuit, craft, laps, items and graphics must match.

**Split screen.** Open two local pilots from the multiplayer menu and choose names and separate inputs. The first seat creates a room or joins by code. The second follows. Both mark ready. A private room can contain just those two pilots and bots. Set a higher player limit when inviting other devices. Each device displays one podium. The offline package runs its own local lobby with Python 3.11 or newer.

**Last pulse.** In a battle with three or more entrants, an eliminated pilot can ram one opponent while at least two regular ships remain. The drone arms after 1.5 seconds, deals 34 HP once and switches to spectating. A shield absorbs the pulse. The pilot retains their elimination rank. The lobby host chooses whether to enable the rule.

## Race music and boost lanes

On the final lap, each course switches to its faster arrangement. City keeps its original theme across all three modes. Follow the arrows on the outside lane before a bend to charge a 1.8-second boost. It raises top speed and acceleration by 18% and also works with race items disabled. [Music credits](NEW-ASSETS.en.md)

## Racing with weapon damage

Select **Race**, enable items and select **Weapon damage and repair lane**. Each weapon pickup supplies one shot. Pulse deals 25 damage, plasma 40. Walls and boost cost no energy. Each ten lost energy points reduce top speed by one percent. At zero energy the ship explodes, leaves wreckage and scores zero for that circuit. In single player, elimination ends the run immediately and shows the results. In multiplayer, the eliminated pilot sees their wreck for three seconds before spectating a racer still on the course. Eliminated Battle ships also leave wreckage.

In this variant the marked lane continuously restores energy during a pass. Flying its full length at 1,920 course units per second restores about 75 of 100 points. A slower pass restores more, up to 100. In the Original Cup the courses omit the steering pads.

The host selects weapon damage in the lobby. When creating a lobby the host can enable a vote on the next mode. After a single game or the final race of a cup, a majority of connected human pilots can switch between CTF, Race and Battle. A tie keeps the current choice. The host starts the next game.

## Retro menus and Original Cup

**Retro menu** on the home screen switches to a Windows 95 desktop theme. The same menus and controls remain available, including multiplayer and the workshop. The menu style sets the default graphics for new games. The shared Game options setting applies to flag hunt, racing and Battle. In Retro, pulse and plasma pickups and projectiles appear as coloured orbs with bright arcs. The Retro menu plays “Grid Select”. **Main menu** in the in-game toolbar returns to game selection. Flag hunt uses the original cockpit. In Battle, the item slot shows the equipped weapon and its remaining shots. In the framed Retro cockpit it sits beside the original HOVER 950 lettering. In the framed Modern cockpit, health sits low on the dashboard beside Momentum and Speed. In the framed Retro cockpit the gauges span nearly the full width of the black side panels. In wide Retro view, race and Battle health bars are grouped in the centre. With several opponents the right panel tracks the nearest active rival. Races group checkpoints, reset and the single item slot together. The central display uses the same translucent background in every gameplay view.

German course names in the Original Cup start with the corresponding flag arena name. Each Original Cup circuit takes a longer route through the outer corridors. Narrower gates lead up a staircase, across an elevated checkpoint and off the far edge. Earlier course records are kept separate from times on the revised layout.

Collected items in the extended edition return to the same spot after three seconds. Under **Retro menu → Settings → Game window**, choose **Classic view**, **Movable window on the Retro desktop** or **Separate browser window**. Drag the title bar to move the drawn window or its lower right corner to resize it. The separate window uses the browser’s own window controls. Choose the track or arena in the main browser, which displays a silent desktop during play. The game window has Game, View and Options menus. Opening its settings window keeps the game and audio running. Close the game window to return to the main menu.

**My Computer** returns to the main menu. **HOVER (D:)** opens Explorer. Run **hover.exe** in the root directory to restart a solo round. **Music**, **Ships** and **Tracks** contain songs, crafts and maps. **TilED_Addon** holds the Tiled add-on. Ghost runs, library backups and music credits are under **Misc**. Open **Misc → Releases** for desktop apps and current GitHub releases. **tweet.exe** and **share_fb.exe** open the original sharing wizards.

Split-screen pilots have separate keyboard and controller bindings. Choose the pilot under **Settings → Bindings & controller**. For a shared keyboard, select Keyboard for both pilots in the lobby. Player 2 defaults to the numeric keypad. Player 1 can select the WASD preset. Press a button on a controller to see its name.
