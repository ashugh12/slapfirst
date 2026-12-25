// Bake the exact procedural meshes used by the arena into a portable asset.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'scene.js'), 'utf8');
const castSource = source.slice(source.indexOf('const cast ='), source.indexOf('const canvas='));
const meshSource = source.slice(source.indexOf('// Flat-shaded polygon meshes'), source.indexOf('function rotate('));
const meshes = vm.runInNewContext(castSource + meshSource + `
cast.map(c => { faces = []; head(c); return {name:c.name, faces}; });`);
fs.writeFileSync(path.join(root, 'mesh-data.js'), 'globalThis.SLAP_MESHES=' + JSON.stringify(meshes) + ';\n');
console.log('Baked', meshes.length, 'characters.');
