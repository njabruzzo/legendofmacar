'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

const g=new Expedition(book);
const here=g.s.ix;
const [first,second]=g.world.areas.filter(a=>a&&a.ix!==here).map(a=>a.ix);
g.command('pin',first);
assert.equal(g.floor.pin,first);
assert.equal(g.guide.ix,first);
for(const arg of [-1,Number.MAX_SAFE_INTEGER,NaN,Infinity,1.5,null,undefined,{},[],true,'bad','1.5',' 1 ']){
  const previous=g.guide;
  g.command('pin',arg);
  assert.equal(g.floor.pin,first,'Invalid room must not discard the active compass marker');
  assert.equal(g.guide,previous,'Invalid room must not disturb the active route');
}
g.command('pin',String(first));
assert.equal(g.floor.pin,undefined,'A numeric string toggles the same marker');
g.command('pin',String(second));
assert.equal(g.floor.pin,second);
assert.equal(g.guide.ix,second);
g.command('pin',first);
assert.equal(g.floor.pin,first,'A valid different room replaces the marker');
g.command('pin',String(here));
assert.equal(g.floor.pin,undefined,'Marking the current room returns to quest guidance');
console.log('Compass marker validation, numeric identity, replacement and toggle passed');
