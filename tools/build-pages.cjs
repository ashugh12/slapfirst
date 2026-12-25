const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const repo = process.env.GITHUB_REPOSITORY || 'ashugh12/slapfirst';
if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Invalid repository');
const [owner, name] = repo.split('/');
const counterPath = owner.toLowerCase() + '.github.io/' + name.toLowerCase();
fs.rmSync(dist, {recursive:true, force:true});
fs.mkdirSync(dist, {recursive:true});
const files = ['index.html','style.css','scene.js','mesh-data.js','three-arena.js',
  'head-assets.js','milestones.js','data-store.js','vendor','heads','audio'];
for (const file of files) fs.cpSync(path.join(root,file),path.join(dist,file),{recursive:true});
fs.writeFileSync(path.join(dist,'site-config.js'),
  'window.SLAPFIRST_CONFIG = '+JSON.stringify({staticSite:true,visitCounterPath:counterPath})+';\n');
fs.writeFileSync(path.join(dist,'.nojekyll'),'');
console.log('Built GitHub Pages site in dist for '+repo);
