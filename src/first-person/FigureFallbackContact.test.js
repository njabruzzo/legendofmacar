'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {catalog,prototypeCatalog,draw,contact}=globalThis.MacarFigures;
for(const art of [...Object.keys(catalog),...Object.keys(prototypeCatalog)]){
  for(const low of [false,true]){
    const m={art,x:1,y:2,size:1.4,recovery:.46};
    const label=art+' low='+low;
    const initial=draw(m,0,1,false,.4,low);
    assert(contact(m)&&Object.values(contact(m)).every(Number.isFinite),label+' initial contact');
    const snapshot=initial.map(batch=>batch.data.slice());
    m.art='skeleton';
    assert.equal(draw(m,0,1,false,.4,low),null,label+' fallback');
    assert.equal(contact(m),undefined,label+' fallback invalidates contact');
    assert.equal(draw(m,0,2,true,.4,low),null,label+' repeated fallback');
    assert.equal(contact(m),undefined,label+' repeated fallback contact');
    m.art=art;
    const restored=draw(m,0,1,false,.4,low);
    assert(contact(m)&&Object.values(contact(m)).every(Number.isFinite),label+' restored contact');
    restored.forEach((batch,i)=>assert.deepEqual(batch.data,snapshot[i],label+' restored geometry'));
    m.recovery=0;
    draw(m,0,2,true,.4,low);
    assert.equal(contact(m),undefined,label+' idle');
  }
}
console.log('Articulated fallback contact and reentry passed');
