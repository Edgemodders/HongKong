// The walkable Hong Kong. The city's map is the game's own kind of map screen (baked by EDGEmap);
// this mod is what makes the place real: after each load it puts the ground and the full-size
// city in the world at the map's origin, so the map's fast travel point has somewhere to land,
// and it keeps the weather clear while V is there.
//
// Through REDnode's `world` and `game` only. Everything it spawns goes when it stops (REDnode
// removes a package's spawns), and the weather it holds is given back. It has no window; what
// it does is written to the Mod log.
//
// city.json, beside this file, is written by the mod's build (tools/build.mjs) from the map file:
// the origin, the bounds, the ground's entity and the city's meshes.

import { readFileSync } from 'node:fs';
import { game, world } from 'rednode';

const city = JSON.parse(readFileSync(new URL('./city.json', import.meta.url), 'utf8'));
const ORIGIN = { x: city.origin[0], y: city.origin[1], z: city.origin[2] };
const [minX, minY] = city.bounds.min;
const [maxX, maxY] = city.bounds.max;
// Checked this often: how the mod knows V arrived (by the map's fast travel point) or left.
const WATCH_MS = 2000;
// After a save is in, the world needs a moment before spawns hold.
const SETTLE_MS = 3000;

let ground = null;
const meshes = [];
let placing = false;
let wasInCity = false;

const inCity = (p) => p.x - ORIGIN.x > minX && p.x - ORIGIN.x < maxX && p.y - ORIGIN.y > minY && p.y - ORIGIN.y < maxY;

// Spawns the ground, then the city's meshes, unless they are there already. The meshes are
// modelled in metres round their own origin, so at scale 1 they are a full-size city.
async function place() {
  if (placing) return;
  placing = true;
  try {
    if (!(await world.available())) return; // no save loaded, or no Codeware
    if (!ground && city.ground) {
      // The tag is what the map's fast travel looks for (EDGEmap's script): with nothing of this
      // tag in the world, a click on the travel point shows a message and V is not sent.
      const { id } = await world.spawn({
        template: city.ground,
        position: { ...ORIGIN },
        alwaysSpawned: true,
        wait: false,
        ...(city.groundTag ? { tags: [city.groundTag] } : {}),
      });
      ground = id;
    }
    if (!meshes.length) {
      const started = Date.now();
      for (const m of city.meshes) {
        try {
          const { id } = await world.spawn({
            mesh: m.mesh,
            meshAppearance: m.appearance ?? 'default',
            position: { x: ORIGIN.x, y: ORIGIN.y, z: ORIGIN.z + (m.lift ?? 0) },
            alwaysSpawned: true,
            wait: false,
          });
          meshes.push(id);
        } catch (err) {
          console.log(`${m.mesh} was not placed: ${err.message}`);
        }
      }
      console.log(`${city.name} is in the world: ${ground ? 'the ground and ' : ''}${meshes.length} of ${city.meshes.length} meshes, in ${Date.now() - started} ms`);
    }
  } catch (err) {
    console.log(`${city.name} could not be placed: ${err.message}`);
  } finally {
    placing = false;
  }
}

// The city's own weather: clear while V is there, given back to the game when V leaves. Night
// City's weather reaches out here, and in fog the city is a white-out.
async function watch() {
  let p;
  try {
    p = await game.player.position();
  } catch {
    return; // no player: a menu or a load
  }
  const here = inCity(p);
  if (here === wasInCity) return;
  wasInCity = here;
  if (!city.weather) return;
  try {
    if (here) {
      await world.setWeather(city.weather, { blend: 2 });
      console.log(`V is in ${city.name}: weather set to ${city.weather}`);
    } else {
      await world.resetWeather();
      console.log(`V left ${city.name}: weather given back`);
    }
  } catch (err) {
    console.log(`Weather: ${err.message}`);
  }
}
setInterval(watch, WATCH_MS);

// Spawns do not outlive a load, and a load ends REDnode's hold on the weather: start again.
function onLoaded() {
  ground = null;
  meshes.length = 0;
  wasInCity = false;
  place();
}
game.on('PlayerPuppet.OnGameAttached', () => setTimeout(onLoaded, SETTLE_MS));
onLoaded();
console.log(`${city.name} ready: ${city.meshes.length} meshes at ${ORIGIN.x}, ${ORIGIN.y}, ${ORIGIN.z}`);
