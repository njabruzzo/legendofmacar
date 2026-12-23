'use strict';
const assert=require('node:assert/strict');
require('./SkinRat');
require('./SkinSpider');
require('./SkinWolf');
require('./Creatures');
const {draw,clips}=globalThis.MacarCreatures;
const keys=Object.keys(clips);
let cases=0;
for(const from of keys)for(const to of keys){
  if(from===to)continue;
  for(const state of ['quiet','animated','settled']){
    const m={key:from,size:1.1,x:1,y:2};
    const quiet=state==='quiet';
    if(state==='settled')m.fallenAt=0;
    const first=draw(m,0,5,quiet,.38,2,.4);
    m.key=to;
    const actual=draw(m,0,5,quiet,.38,2,.4);
    const expected=draw({...m},0,5,quiet,.38,2,.4);
    assert.notStrictEqual(actual,first,from+' -> '+to+' '+state);
    assert.deepEqual(actual.data,expected.data,from+' -> '+to+' '+state);
    assert(actual.data.every(Number.isFinite));
    assert.deepEqual(actual.fangs,expected.fangs);
    assert.deepEqual(actual.stance,expected.stance);
    assert.strictEqual(draw(m,0,5,quiet,.38,2,.4),actual);
    cases++;
  }
}
console.log('Creature variant cache: '+cases+' model transitions passed');
