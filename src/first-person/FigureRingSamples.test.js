'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./Figures'),'utf8');
const math=Object.create(Math);
let calls=0;
math.sin=x=>{calls++;return Math.sin(x)};
math.cos=x=>{calls++;return Math.cos(x)};
const root={};
new Function('globalThis','Math',source)(root,math);
const {catalog,prototypeCatalog,sculpt}=root.MacarFigures;
const arts=[...Object.keys(catalog),...Object.keys(prototypeCatalog)];
const models=arts.flatMap(art=>[false,true].map(low=>({art,low,mesh:sculpt(art,low)})));
assert(calls>0,'Cold sculpt must initialize ring samples');
const warm=calls;
for(const {art,low,mesh} of models){
  assert.deepEqual(sculpt(art,low),mesh,art+' shared ring samples preserve exact geometry');
}
assert.equal(calls,warm,'Warm sculpt must not recompute ring trigonometry');
console.log(models.length+' exact warm sculpt comparisons passed');
