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
| 3 | Open **HONG KONG** | The map opens on the Star Ferry Pier: buildings, roads, water, its pins (three in the run of 2026-12-13, eleven since the build of that day), no V marker |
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

**The owner's run, 2026-12-13** (dev PC, game 2.51, the build of 2026-12-10): every step as written except step 12. **Partly passed: one fault.** The run verifies what was unverified before it: the ground check and its message, the baked map's own meshes placed in the world, and the baked map's fast travel pin together with this ground.

| Step | Seen | What it is |
|---|---|---|
| 12 | The message appeared and closed, and then the map had no cursor and would not move. Opening the inventory and coming back, and closing the map, cleared it | The message has a cursor of its own, and the press that closes it reaches the map too; the map was left without its cursor (and possibly in a drag that never ended). Which of the two it was is not known |

**The fix** (EDGEmap c581222, in the framework's script; the mod built again with it on 2026-12-13; compiles against 2.51 with redscript-cli beside Codeware and with the game's own compiler; passed its retest in the game the same day, below): when the message closes the map takes its cursor back and ends any drag, and while the message shows the map leaves presses alone.

**Retest**, with the rebuilt mod deployed (done on the dev PC on 2026-12-13: EDGEdeck mod `hong-kong-0-0-1-player-mod-test-2`). **Passed: the owner, 2026-12-13, all 4 steps.** Seen in that run, and what was done about it, under "Streets and more fast travel points" below: the weather was foggy or hazy, the streets of the road tests were gone, and V seemed a little below the ground.

| # | Do | Expect |
|---|---|---|
| 1 | Load a save in Night City, switch **Hong Kong** off in the launcher, open the hub, **HONG KONG**, and click the fast travel pin at the pier | The message, titled Hong Kong |
| 2 | Close the message | The map's cursor is there and the map moves, zooms and shows tooltips as before, with no other screen opened |
| 3 | Click the pin again, close the message again | The same |
| 4 | Switch **Hong Kong** on, wait for the Mod log's `Hong Kong is in the world`, and click the pin | V stands at the pier |

Known and not part of this test: the ground is stepped and follows roof heights, not streets; a cell edge 1 m west of the landing drops 8 m; there are no people or interiors.

**On the released frameworks, asked for 2026-12-26** (the owner: "Yes, I will run the Hong Kong mod on the released frameworks before publishing; put its steps on the Current Tests page"; dashboard MP13, which MP11, publishing the Nexus pages, waits on). The same 14 steps as above, on the released 0.0.1 zip and the frameworks' releases for 2.51 (RED4ext 1.32.0, Codeware 1.22.0, TweakXL 1.13.0, ArchiveXL 1.29.0, REDnode 0.97.0 or later), not the owner's earlier builds they ran on so far. On the Current Tests page under Hong Kong. Before it: the mod and the frameworks' official releases deployed through EDGEdeck; best after the owner has switched from their own framework builds to the official ones (EDGEdeck's test 58, ED13). The game folder, emptied on 2026-12-20, is whole again since 2026-12-25 (EDGEdeck d9c1f08). If REDnode's weather calls are still off on 2.51, steps 6 and 9 read as in the note above. Not run yet.

**Looked at by EDGEweb's session on 2026-12-28, read only, not run** (REDnode 0.105.3, game 2.51): steps 2 to 4 looked as written (MAPS with HONG KONG beside NIGHT CITY; the map on the Star Ferry Pier with its pins; Mong Kok's outline, name, badge and three gangs, not every district). But no step can pass yet: the build in the game is not the released one (its `HongKongEDGEmap.archive`, of 2026-12-13 11:45 and 14,135,296 bytes, and its README differ from `HongKong-0.0.1.zip`), and the frameworks found were ArchiveXL 1.29.4, Codeware 1.23.0, TweakXL 1.12.2 and RED4ext 1.32.3. TweakXL 1.12.2 is below the official 1.13.0 the test names, so the switch to the official frameworks (EDGEdeck's test 58, ED13) is still to come. The test needs that switch and the released zip deployed first, both the owner's. The versions it names are the lowest official ones for 2.51: newer releases (as RED4ext 1.32.3, Codeware 1.23.0, ArchiveXL 1.29.4) suit too.

**Deployed for it, 2026-12-30 03:42, at the owner's yes** (by EDGEweb's session, one deploy for the night): the released zip as EDGEdeck mod `hong-kong-0-0-1-released-mp13` (`out/HongKong-0.0.1.zip`, the same bytes as the GitHub release v0.0.1's asset, sha256 984e1e02...), on, with `hong-kong-0-0-1-player-mod-test-3` off; and the official frameworks: TweakXL 1.13.2 in place of the owner's fork build, ArchiveXL 1.29.6, Codeware 1.23.1, RED4ext 1.32.3, redscript 0.5.32. Ready to run; the game not started with it yet. Who runs which step (told to EDGEweb the same night): a script with real mouse and keyboard input can take steps 1 to 6 and 8 to 14 (5, 9, 12 and 13 only with real clicks, since the click path is what they test; 10 if it can drive the main menu); step 7, the walk, is the owner's.

**Run by EDGEweb's script, 2026-12-30, 17:57 to 18:03** (the released 0.0.1 and the official frameworks above; handoff MP13-MP13-r1). **Partly run: steps 1, 2, 6, 7, 10, 11 and 14 as expected; steps 3, 4, 5, 8, 9, 12 and 13 are left for the owner's own clicks.** The game's menu cursor follows the real Windows pointer, not `game_input`'s mouse moves, so a script cannot click the map screen (REDnode's docs/game-tests.md has it, with a `{ point }` step as the candidate mend).

| Step | Result |
|---|---|
| 1 | As expected: `ready: 7 meshes`, then `the ground and 7 of 7 meshes` |
| 2 | As expected: MAPS, with NIGHT CITY and HONG KONG |
| 6 | As expected: V at the pier's pin (-11147, -150) stood at z 38.47, reached by teleport, not by the map's click; city, water, roads and the island's skyline round V. The weather was set to sunny, so the app's weather hold works with REDnode's calls back on 2.51 |
| 7 | As expected: from the pier about 120 m to (-11047, -92) and back, z 38.35 to 38.47 all the way; a step up between ground cells stopped the walk there |
| 10 | As expected: two loads, the first from the main menu, each followed by `is in the world`. No save was made |
| 11 | As expected, seen from Salisbury Road with V on the street's own collision: switched off, all seven meshes gone within 3 s and the streets stay; on again, back within 7 s. Leaving by teleport: `weather given back` |
| 14 | As expected: no error |

**Passed: the owner, 2026-12-30, about 19:05** (the same build and frameworks, REDnode 0.106.3; passed on by EDGEweb): the seven steps left, 3, 4, 5, 8, 9, 12 and 13, by the owner's own clicks: "All the hong kong tests pass." The Mod log bears out two of them: 19:05:45 `V left Hong Kong: weather given back` (9), and 19:06:22 `Stopped`, then 19:06:46 `Hong Kong is in the world: the ground and 7 of 7 meshes, in 239 ms` (13). **With the script's seven above, all 14 steps have passed on the released 0.0.1 and the frameworks' official releases for 2.51** (MP13 done). Publishing the two Nexus pages (MP11) is the owner's next item.

### Streets and more fast travel points (0.0.1, built 2026-12-13)

What the owner saw in the retest's run, and what the build of 2026-12-13 does about each:

| Seen | What it is | Done |
|---|---|---|
| The streets of the road tests were gone | They were a test mod of their own (`hong-kong-roads-5`), switched off for the player mod's test | The mod's archive now holds them (`mod.json`'s `streets`): 54 runs of real streets within 600 m of the pier, 5.9 km, laid as the game's own bended roads in a world sector, with collision. ArchiveXL adds the sector to the world, so the mod needs ArchiveXL now |
| V seemed a little below the ground | V stands on the unseen stepped ground, while the map's flat road model is drawn 2 m over the map's origin heights and the terrain model is smooth | On the streets V stands on the street's own collision, at its surface. Off the streets it is as before |
| One fast travel point | | Eight more: Salisbury Road, Canton Road, Nathan Road and Mody Road (on the laid streets), and Central, Mong Kok, Sham Shui Po and Kowloon Walled City (on the stepped ground, at the middle of a ground cell, no street there) |
| Foggy or hazy weather | REDnode's weather calls are off on game 2.51 (its log: `Weather: not available: the node's code is not as on game 2.5`), so the app cannot set clear weather and the city stands in Night City's weather | Nothing in the mod: it clears by itself once REDnode finds the weather calls on 2.51 again |

Before: the game closed; in EDGEdeck the new build on and the earlier test builds off; ArchiveXL installed (done on the dev PC on 2026-12-13: EDGEdeck mod `hong-kong-0-0-1-player-mod-test-3`).

| # | Do | Expect |
|---|---|---|
| 1 | Load a save, open the hub, **HONG KONG** | The map has nine fast travel points: the pier, four more round Tsim Sha Tsui, and one in each of Central, Mong Kok, Sham Shui Po and Kowloon Walled City |
| 2 | Click **Salisbury Road** | V stands on a street: a road surface with lane markings under V's feet |
| 3 | Look: is V standing on the street's surface, not sunk into it? | Yes |
| 4 | Walk along the street to a junction and onto the next street | V stays on the road; junctions are gaps of bare ground between streets, a step down and up |
| 5 | Open the map and click **Nathan Road**, then **Canton Road**, then **Mody Road** | Each time V stands on a street |
| 6 | Click **Central**, **Mong Kok**, **Sham Shui Po** and **Kowloon Walled City** in turn | Each time V lands on the ground among buildings and does not fall. There is no street there: V stands on the unseen stepped ground |
| 7 | Look: from the pier, are the streets there as in the road tests? | Yes |

**Passed: the owner, 2026-12-13, dev PC, game 2.51, all 7 steps as written** (EDGEdeck mod `hong-kong-0-0-1-player-mod-test-3`). It verifies the streets' sector loading from the mod's own archive and each new point's height.
