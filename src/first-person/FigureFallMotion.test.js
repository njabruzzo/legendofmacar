'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {catalog,prototypeCatalog,draw}=globalThis.MacarFigures;

for(const art of [...Object.keys(catalog),...Object.keys(prototypeCatalog)]){
  for(const low of [false,true]){
    const actor={art,x:1,y:2,size:1.8,fallenAt:1};
    const fresh={...actor};
    const render=(m,time,quiet)=>draw(m,0,time,quiet,0,low)[0];
    const reduced=render(actor,1.2,true).data.slice();
    const resumed=render(actor,1.2,false).data.slice();
    const expected=render(fresh,1.2,false).data.slice();
    assert.notDeepEqual(resumed,reduced,art+' resumes mid-fall');
    assert.deepEqual(resumed,expected,art+' matches uncached pose');
    assert.equal(render(actor,1.2,false).settled,false);
    const final=render(actor,2,false);
    assert.equal(final.settled,true);
    const revision=final.revision;
    assert.equal(render(actor,3,false).revision,revision,art+' reuses settled pose');
    assert.equal(render(actor,1.1,false).settled,false,art+' rewound pose');
  }
}
console.log('Reduced motion transitions and settled corpse reuse passed');
