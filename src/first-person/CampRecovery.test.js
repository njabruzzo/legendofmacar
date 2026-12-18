'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const rations of [0,1])test('Dawn ends an active dodge and cast, rations='+rations,async()=>{
  const {game:g}=await boot();
  g.s.party[3].up=true;
  g.s.bag.rations=rations;
  g.strike(3);
  g.dodge(1,0);
  assert(g.timers.evade&&g.timers.swing&&g.timers.shield);
  const {x,y}=g.p;
  const day=g.s.days;
  g.command('camp');
  assert.equal(g.s.days,day+1);
  g.tick(.02);
  assert.equal(g.p.x,x);
  assert.equal(g.p.y,y);
  assert.equal(g.p.stamina,100);
  assert.equal(g.p.dodgeState,undefined);
  for(const key of ['regenSeconds','castSeconds','stunSeconds','brewSeconds'])
    assert.equal(g.s[key],undefined,key);
  for(const key of ['regen','evade','swing','shield','stun'])
    assert.equal(g.timers[key],0,key);
  g.strike();
  assert(g.pendingStrike);
});

test('Camp clears a pending swing only when rest succeeds',async()=>{
  const {game:g}=await boot();
  g.strike();
  assert(g.pendingStrike);
  g.s.combat={round:1};
  g.command('camp');
  assert(g.pendingStrike);
  g.s.combat=null;
  g.command('camp');
  assert.equal(g.pendingStrike,null);
  assert.equal(g.timers.swing,0);
});
