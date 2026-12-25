const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), sandbox={};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root,'mesh-data.js'),'utf8'),sandbox);
const meshes=sandbox.SLAP_MESHES;
assert.equal(meshes.length,7);
for(const mesh of meshes){
 assert(mesh.faces.length>500);
 for(const f of mesh.faces){assert.equal(f.p.length,3);assert(/^#[0-9a-f]{6}$/i.test(f.col));assert(f.p.flat().every(Number.isFinite));}
}
console.log('Seven valid polygon meshes:',meshes.map(m=>m.name).join(', '));
