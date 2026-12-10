// Sets the physical material of every collider in a mesh's JSON (the built ground), without
// rebuilding it. The game picks footstep and bullet hit sounds by this name.
//   node tools/groundmaterial.mjs <mesh.json in> <mesh.json out> [material]
import fs from 'node:fs';
const [inFile, outFile, material = 'concrete.physmat'] = process.argv.slice(2);
const mesh = JSON.parse(fs.readFileSync(inFile, 'utf8'));
let n = 0;
const was = new Set();
JSON.stringify(mesh, (k, v) => {
  if (v && typeof v === 'object' && typeof v.$type === 'string' && v.$type.startsWith('physicsCollider') && v.material) {
    was.add(v.material.$value);
    v.material = { $type: 'CName', $storage: 'string', $value: material };
    n++;
  }
  return v;
});
fs.writeFileSync(outFile, JSON.stringify(mesh));
console.log(n, 'colliders set to', material, '| was', [...was].join(', '));
