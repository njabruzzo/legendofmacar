'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

function approach(sneak){
  const g=fresh(),m=g.mobs[0];
  g.s.ix=m.ix;
  Object.assign(g.p,{x:m.x,y:m.y+3.4,yaw:0});
  for(let i=0;i<60;i++){
    g.tick(.02,{forward:1,sneak});
    if(g.aim(2.78,.63)===m)return {g,m};
  }
  assert.fail('Could not walk into melee range');
}

test('A quiet approach leaves time for one ambush, walking alerts the room',()=>{
  for(const sneak of [true,false]){
    const {g,m}=approach(sneak);
    assert.equal(m.mode,sneak?'idle':'chase');
    g.command('attack');
    assert.equal(g.pendingStrike.surprise,sneak);
    assert.equal(m.mode,'chase');
  }
});

test('Sneaking past the ambush window still alerts the sentry',()=>{
  const {g,m}=approach(true);
  for(let i=0;i<30;i++)g.tick(.02,{forward:1,sneak:true});
  assert.equal(m.mode,'chase');
});
