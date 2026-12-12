# Tests

Every hand test of the mod, with its steps for running again, and what a script checks. Results go under each test.

## Checked by script

| What | How |
|---|---|
| No game file is tracked in git | `node tools/check-repo.mjs` (the build and the release run it first) |
| The build | `node tools/build.mjs`: 2026-12-10, a mod zip of eight files (13.3 MB) and a starter of 20 files (32 MB) |
| The scripts compile | EDGEmap's `tools\check-scripts.ps1` on the baked project's scripts: 2026-12-10, 0 errors with redscript-cli beside Codeware and with the game's own compiler |
| The walkable city's app, against a stand-in for REDnode | Run from the built zip on 2026-12-10, 13 checks: the ground is spawned first, then seven meshes at the map's origin (roads 2 m up, water 1 m, no footpaths); the weather is set clear when V is inside the map's bounds and given back once when V leaves; nothing changes in a menu; everything is placed again after a load; nothing is spawned with no save loaded. A stand-in cannot say what the game does |

## Hand tests

### The built mod in the game (0.0.1)

The first run of the mod as players get it. The walkable city is a preview and known to be incomplete: this test checks that the whole way works, not that the city is finished.

Before: the game closed. In EDGEdeck, the mod's zip installed and on, and the test mods `hongkong`, `hong-kong-map-17`, `hong-kong-roads-5` and `maps-test-2` off (done on the dev PC on 2026-12-10: the mod is `hong-kong-0-0-1-player-mod-test-1`). In REDnode's launcher, the **Map place spike** app must be off: it and the mod's own app would each place a city.

| # | Do | Expect |
|---|---|---|
| 1 | Start the game, load a save in Night City, press F10 and find **Hong Kong** in the launcher | It is switched on already (a new app starts on). The Mod log says `Hong Kong ready: 7 meshes` and, within a few seconds, `Hong Kong is in the world: the ground and 7 of 7 meshes` |
| 2 | Open the hub | The MAP cell reads MAPS, with **HONG KONG** beside **NIGHT CITY** |
| 3 | Open **HONG KONG** | The map opens on the Star Ferry Pier: buildings, roads, water, three pins, no V marker |
| 4 | Move over each district | Its outline lights and the bar names it, with its badge and its gangs |
| 5 | Click the fast travel pin at the pier | The menus close and V stands at the pier in Hong Kong, on the ground, not falling |
| 6 | Look: is the city round V at full size, with buildings, roads and water, in clear weather? | Yes |
| 7 | Walk 200 m along the shore and back | V stays on the ground; steps up and down between cells are expected |
| 8 | Open the hub, **HONG KONG** | The map opens on V, with V's marker |
| 9 | Open the hub, **NIGHT CITY**, and click one of its fast travel pins | A loading screen, and V is back in Night City; the Mod log says the weather was given back |
| 10 | Save, quit to the main menu, load the save | The Mod log says Hong Kong is in the world again |
| 11 | Switch **Hong Kong** off in the launcher, then look west from the coast | The city is gone |
| 12 | With it still off, open the hub, **HONG KONG**, and click the fast travel pin at the pier | A message, titled Hong Kong, says the place is not in the world yet; V is not sent and the map stays open |
| 13 | Close the message, switch **Hong Kong** on again, wait for the Mod log's `Hong Kong is in the world`, and click the pin again | V stands at the pier |
| 14 | Quit, and read `r6\logs\redscript_rCURRENT.log` | No error |

**On game 2.51 with REDnode 0.92.x** (the owner's framework builds, 2026-12-11): the game runs again, so the test can be run. REDnode's weather calls are off on 2.51 until REDnode finds them again (its log says `Weather: not available: the node's code is not as on game 2.5`), so two expectations change, and neither is the mod's fault:

- Step 6: the city may stand in whatever weather Night City has (fog or rain included). Judge the size, the buildings, the roads and the water only. The Mod log has a line starting `Weather:` with REDnode's refusal.
- Step 9: the Mod log has another `Weather:` line, not "the weather was given back".

The framework's script and the baked map's script compile against 2.51's script cache (0 errors with redscript-cli beside Codeware and with the game's scc.exe, 2026-12-11).

Not run yet. Unverified until it is: the ground check (Codeware's `IsPopulated` on the ground's tag, and the game's message box opened from the map screen), the baked map's own meshes placed in the world (the test builds placed the hand-built project's meshes, which are made the same way), and the baked map's fast travel pin together with this ground.

Known and not part of this test: the ground is stepped and follows roof heights, not streets; a cell edge 1 m west of the landing drops 8 m; there are no drivable roads, people or interiors.
