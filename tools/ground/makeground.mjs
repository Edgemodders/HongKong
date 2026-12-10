// Makes the Hong Kong spike's ground: a mesh whose collision is a grid of box colliders, one per
// cell of the terrain's heights (heights.json, from heights.py), and an entity that carries it as a
// solid, unseen physical mesh. Boxes need no cooked collision data. The collision setup is copied
// from a solid prop made by EDGEfab, which holds V in the game.
// The ground is stepped: each cell is flat at its middle height, so slopes are stairs of boxes.
// Usage: node makeground.mjs <hk_water.mesh.json> <solid prop .mesh.json> <solid prop .ent.json> <heights.json> <out dir>
import fs from 'node:fs';
import path from 'node:path';

const [waterFile, propMeshFile, propEntFile, heightsFile, outDir] = process.argv.slice(2);
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const MESH = 'mod\\hongkong\\map\\hk_ground.mesh';
const LIFT = 0.3; // the walking surface, over the cell's middle height
const FLOOR = -30; // every box reaches down to here, so the steps between cells are walls
// The ground's physical material (a name from base\physics\physicsmaterials.physmatlib): the game
// picks footstep and bullet hit sounds by it. The prop's own is metal_hollow.physmat.
// groundmaterial.mjs sets the same on an already built ground.
const MATERIAL = 'concrete.physmat';

// Handle ids of the copied part are moved clear of the mesh's own.
function shift(v, by) {
  if (!v || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map((x) => shift(x, by));
  const out = {};
  for (const [k, x] of Object.entries(v)) {
    out[k] = k === 'HandleId' || k === 'HandleRefId' ? String(Number(x) + by) : shift(x, by);
  }
  return out;
}

const grid = read(heightsFile);
const mesh = read(waterFile);
const params = shift(read(propMeshFile).Data.RootChunk.parameters, 1000);

// The one box of the prop is the pattern for every cell's box.
let holder = null;
JSON.stringify(params, (k, v) => {
  if (k === 'collisionShapes' && Array.isArray(v) && v.some((s) => s.Data && s.Data.$type === 'physicsColliderBox')) holder = v;
  return v;
});
if (!holder || holder.length !== 1) throw new Error('expected one collision shape in the prop mesh');
const pattern = JSON.stringify(holder[0]);
let nextId = 5000;
const w = (grid.x1 - grid.x0) / grid.nx;
const d = (grid.y1 - grid.y0) / grid.ny;
const shapes = [];
for (let j = 0; j < grid.ny; j++) {
  for (let i = 0; i < grid.nx; i++) {
    const cell = grid.cells[j][i];
    if (!cell) continue;
    const top = cell[0] + LIFT;
    const halfZ = (top - FLOOR) / 2;
    // A copy of the pattern with handle ids of its own (the shape, and the filter data inside it).
    const shape = JSON.parse(pattern, (k, v) => (k === 'HandleId' ? String(nextId++) : v));
    shape.Data.material = { $type: 'CName', $storage: 'string', $value: MATERIAL };
    shape.Data.halfExtents = { $type: 'Vector3', X: w / 2, Y: d / 2, Z: halfZ };
    shape.Data.localToBody.position = { $type: 'Vector4', W: 0, X: grid.x0 + (i + 0.5) * w, Y: grid.y0 + (j + 0.5) * d, Z: top - halfZ };
    shapes.push(shape);
  }
}
holder.length = 0;
holder.push(...shapes);
mesh.Data.RootChunk.parameters = params;
fs.writeFileSync(path.join(outDir, 'hk_ground.mesh.json'), JSON.stringify(mesh));

const ent = read(propEntFile);
let comps = 0;
JSON.stringify(ent, (k, v) => {
  if (v && v.$type === 'entPhysicalMeshComponent') {
    v.mesh.DepotPath = { $type: 'ResourcePath', $storage: 'string', $value: MESH };
    v.name = { $type: 'CName', $storage: 'string', $value: 'hk_ground' };
    v.chunkMask = '0'; // unseen: the map's own meshes are what shows
    v.castShadows = 'Never';
    v.castLocalShadows = 'Never';
    v.castRayTracedGlobalShadows = 'Never';
    comps++;
  }
  return v;
});
const r = ent.Data.RootChunk;
for (const key of ['resolvedDependencies', 'inplaceResources']) {
  for (const dep of r[key] || []) if (dep.DepotPath && String(dep.DepotPath.$value).endsWith('.mesh')) dep.DepotPath = { $type: 'ResourcePath', $storage: 'string', $value: MESH };
}
fs.writeFileSync(path.join(outDir, 'hk_ground.ent.json'), JSON.stringify(ent));

const at = (x, y) => {
  const cell = grid.cells[Math.floor((y - grid.y0) / d)][Math.floor((x - grid.x0) / w)];
  return cell ? cell[0] + LIFT : null;
};
console.log(shapes.length, 'boxes of', Math.round(w), 'by', Math.round(d), 'm | ground at the landing (853, -150):', at(853, -150), '| at Mong Kok (1000, 2500):', at(1000, 2500), '| components', comps);
