'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Game}=require('./Adventure');
const book=require('../campaign/maps/campaign-levels.json');

// Direct Game callers do not go through Play's stricter save validation.
function restore(patch){
  const state=new Game(book).s;
  return new Game(book,Object.assign(state,patch));
}
function equipped(g,weapon,armor,bonus,ac){
  assert.equal(g.s.weapon,weapon);
  assert.equal(g.s.armor,armor);
  assert.equal(g.bonus,bonus);
  assert.equal(g.ac(0),ac);
  assert(g.s.gear.includes(weapon)&&g.s.gear.includes(armor));
}

for(const [label,patch] of [
  ['missing equipment',{gear:null,weapon:null,armor:null}],
  ['swapped slots',{weapon:'plate',armor:'star_hammer',gear:['plate','star_hammer']}],
  ['prototype names',{weapon:'constructor',armor:'__proto__'}],
  ['array keys',{weapon:['rune'],armor:['plate']}]
])test('Restore starter gear for '+label,()=>{
  equipped(restore(patch),'iron','mail',0,16);
});

test('An unknown slot leaves the other equipped item intact',()=>{
  equipped(restore({weapon:'future_gear',armor:'plate'}),'iron','plate',0,18);
  equipped(restore({weapon:'star_hammer',armor:'future_gear'}),'star_hammer','mail',1,16);
});

test('Restore worn gear once without discarding stored items or duplicates',()=>{
  const gear=['iron','future_gear','iron','plate'];
  const g=restore({gear:gear.slice(),weapon:'star_hammer',armor:'plate'});
  equipped(g,'star_hammer','plate',1,18);
  const again=new Game(book,JSON.parse(JSON.stringify(g.s)));
  assert.deepEqual(again.s.gear,[...gear,'star_hammer']);
  again.act('equip','iron');
  equipped(again,'iron','plate',0,18);
  again.act('equip','star_hammer');
  equipped(again,'star_hammer','plate',1,18);
});

for(const id of ['future_gear','constructor','__proto__',['rune']]){
  test('Ignore unsupported equip request '+JSON.stringify(id),()=>{
    const g=restore({gear:['iron','mail',id]});
    g.act('equip',id);
    equipped(g,'iron','mail',0,16);
    assert.deepEqual(g.s.gear,['iron','mail',id]);
    assert.equal(g.message,'');
  });
}

test('Known gear in reversed slots stays available even without a pack',()=>{
  const g=restore({gear:null,weapon:'plate',armor:'star_hammer'});
  equipped(g,'iron','mail',0,16);
  g.addGear('unknown');
  assert.equal(g.s.gear.length,4);
  g.act('equip','star_hammer');
  g.act('equip','plate');
  equipped(g,'star_hammer','plate',1,18);
});
