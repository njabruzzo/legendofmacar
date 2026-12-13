/* Produce one local/offline edition, using the exact scripts and art on Pages. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file),'utf8');
const destination = process.argv[2] || 'Legend-of-Macar.html';
const campaign = JSON.parse(read('src/campaign/maps/campaign-levels.json'));
const script = code => '<script>\n'+code.replace(/<\/script/gi,'<\\/script')+'\n</script>';
const tracks=Object.fromEntries(['deep-oath','iron-host'].map(name=>[
  name,fs.readFileSync(path.join(root,'assets/first-person',name+'.mp3')).toString('base64')
]));
const html = read('first-person.html')
  .replace('<link rel="stylesheet" href="src/first-person/screen.css">',()=>'<style>'+read('src/first-person/screen.css')+'</style>')
  .replace(/src="(assets\/first-person\/[^"]+\.webp)"/g,(_,file)=>
    'src="data:image/webp;base64,'+fs.readFileSync(path.join(root,file)).toString('base64')+'"')
  .replace('</head>',()=>script('window.MACAR_TRACKS = '+JSON.stringify(tracks)+';\nwindow.MACAR_BOOK = '+JSON.stringify(campaign)+';')+'\n</head>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>script(read(file)));
if(/<(script|img) src="(?!data:)|<link rel="stylesheet"/.test(html))throw Error('Unbundled resource');
fs.writeFileSync(destination,html);
console.log('Wrote '+destination+' ('+Buffer.byteLength(html)+' bytes)');
