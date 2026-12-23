'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const {fresh}=require('./Underworld.test');

const id='legendofmacar.underworld.book1.v2';
const archive=id+'.recovery',safe=id+'.safe',checkpoint=id+'.checkpoint';
const history=['The third tooth shattered.','The company entered the hall.'];
function slot(steps,log,brokenRoom=false){
  const {s}=fresh(482);
  s.steps=steps;
  s.bag.gp=314;
  s.log=log;
  if(brokenRoom)s.floors[1].traps='bad';
  return JSON.stringify(s,null,1);
}
function load(slots){
  return boot({localStorage:{getItem:key=>slots[key]??null,setItem:(key,value)=>{slots[key]=value;}}});
}

for(const [kind,log] of Object.entries({missing:undefined,null:null,text:'bad',number:2,object:{length:4}})){
  test('Journal recovery survives reload for '+kind+' log',async()=>{
    const raw=slot(91,log),slots={[id]:raw};
    const {game,listeners}=await load(slots);
    assert.equal(game.s.steps,91);
    assert.equal(game.s.bag.gp,314);
    assert.equal(slots[archive],raw);
    assert.deepEqual([...game.s.log],[]);
    game.note('The gate opened.');
    listeners.pagehide({persisted:false});
    assert.equal(slots[archive],raw);
    const resumed=await load(slots);
    assert.equal(resumed.game.s.steps,91);
    assert.deepEqual([...resumed.game.s.log],['The gate opened.']);
    assert.equal(slots[archive],raw);
  });
}

for(const backup of [safe,checkpoint]){
  test('A healthy '+backup+' wins before journal repair',async()=>{
    const raw=slot(91,null),slots={[id]:raw,[backup]:slot(42,history)};
    const {game}=await load(slots);
    assert.equal(game.s.steps,42);
    assert.deepEqual([...game.s.log],history);
    assert.equal(slots[archive],raw);
  });
}

test('Room repair preserves a healthy journal exactly',async()=>{
  const raw=slot(81,history,true),slots={[id]:raw};
  const {game,listeners}=await load(slots);
  assert.equal(game.s.steps,81);
  assert.deepEqual([...game.s.log],history);
  listeners.pagehide({persisted:false});
  assert.deepEqual(JSON.parse(slots[id]).log,history);
  assert.equal(slots[archive],raw);
});

test('A damaged safe slot can recover both journal and room data together',async()=>{
  const raw='{broken',second=slot(72,false,true),slots={[id]:raw,[safe]:second};
  const {game}=await load(slots);
  assert.equal(game.s.steps,72);
  assert.deepEqual([...game.s.log],[]);
  assert.deepEqual({...game.floor.traps},{});
  assert.equal(slots[archive],raw);
  assert.equal(slots[safe+'.recovery'],second);
});
