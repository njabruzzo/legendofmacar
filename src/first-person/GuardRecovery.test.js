'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function encounter(bolt,wind){
  const g=new Expedition(book,null,()=>.99);
  const {x,y}=g.p;
  g.s.scout=0;g.mobs=[];
  g.spawn(0,['goblin'],false);g.alert(0);
  Object.assign(g.mobs[0],{x,y:y-1.4,attack:'Sweep',wind,aim:Math.PI});
  g.shots=[{x,y:y-.52-5.5*bolt,z:1,vx:0,vy:5.5,life:1,
    owner:{key:'shaman',name:'Shaman',damage:'1d8'}}];
  return g;
}
test('Protected impacts cannot mask the next exposed threat',()=>{
  for(const defense of ['shield','evade'])for(const spell of [true,false]){
    const g=spell?encounter(.012,.003):encounter(.003,.012);
    g.timers[defense]=.012;
    const cue=g.incoming();
    assert.equal(cue.spell,spell,'At exact expiry the later attack is dangerous');
    assert.ok(Math.abs(cue.seconds-.012)<1e-9);
    g.timers[defense]=.013;
    assert.equal(g.incoming(),null);
  }
});
test('Guard cannot intercept an impact while recovering from a swing or stun',()=>{
  for(const lock of ['swing','stun'])for(const earlyBolt of [true,false]){
    for(const frames of [[.02],[.004,.016]]){
      const g=earlyBolt?encounter(.003,.012):encounter(.012,.003);
      g.timers[lock]=.012;
      const hits=[],receive=g.receive.bind(g);
      g.receive=(...args)=>{
        const result=receive(...args);hits.push(result);return result;
      };
      for(const dt of frames)g.tick(dt,{block:true});
      assert.deepEqual(hits,['hit','parry'],lock+' over '+frames);
    }
  }
});
test('A committed swing leaves no time to block an early hit',()=>{
  const g=encounter(.012,.003);
  g.timers.swing=.01;
  assert.equal(g.defenseHint(g.incoming()),'Dodge');
  g.p.stamina=15;
  assert.equal(g.defenseHint(g.incoming()),'Step clear');
  g.timers.swing=.003;
  assert.equal(g.defenseHint(g.incoming()),'Block');
});
test('A queued guard receives its full parry window after dodge recovery',()=>{
  for(const frames of [[.02],[.004,.016]]){
    const g=encounter(.003,.012);
    g.timers.evade=.012;
    for(const dt of frames)g.tick(dt,{block:true});
    assert.equal(g.mobs[0].outcome,'parry');
    assert.ok(Math.abs(g.timers.parry-.262)<1e-9,'Only 8 ms of guard elapsed');
  }
});
