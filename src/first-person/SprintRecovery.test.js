'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

function brokenGuard(){
  const g=fresh();
  g.rng=()=>0;
  g.p.stamina=8;
  g.guarding=true;
  g.receive({x:g.p.x,y:g.p.y-1,attack:'Slam',damage:'1d4'});
  assert(g.timers.stun>0);
  return g;
}

for(const hz of [30,60,120]){
  test('Holding sprint through a guard break costs no extra stamina at '+hz+' Hz',()=>{
    const held=brokenGuard(),walk=brokenGuard();
    for(let i=0;i<hz*.4;i++){
      held.tick(1/hz,{forward:1,run:true});
      walk.tick(1/hz,{forward:1});
      assert.equal(held.p.y,walk.p.y);
      assert.equal(held.p.stamina,walk.p.stamina);
      assert.equal(held.running,false);
    }
    for(let i=0;i<hz*.25;i++)held.tick(1/hz,{forward:1,run:true});
    assert(held.running);
  });
  test('Sprint costs only the time after dodge expiry at '+hz+' Hz',()=>{
    const g=fresh();
    g.dodge(0,1);
    const paid=g.p.stamina;
    while(g.timers.evade>1/hz)g.tick(1/hz,{forward:1,run:true});
    assert.equal(g.p.stamina,paid);
    assert.equal(g.running,false);
    const stride=1/hz-g.timers.evade;
    g.tick(1/hz,{forward:1,run:true});
    assert.ok(Math.abs(g.p.stamina-(paid-17*stride))<1e-7);
    assert.equal(g.running,stride>1e-9);
    g.tick(1/hz,{forward:1,run:true});
    assert(g.running&&g.p.stamina<paid);
  });
}

for(const hz of [30,50,60,120,144]){
  test('Sprint resumes only for the unstunned part of a stride at '+hz+' Hz',()=>{
    const g=brokenGuard();
    const dt=1/hz,slow=dt*.75,free=dt-slow;
    g.timers.stun=slow;
    const {y,stamina}=g.p;
    g.tick(dt,{forward:1,run:true});
    assert.ok(Math.abs(stamina-g.p.stamina-17*free)<1e-8);
    assert.ok(Math.abs(y-g.p.y-(.6*slow+6.55*free))<1e-8);
  });
}

test('Overlapping dodge and stun charge only the final sprint segment',()=>{
  const g=brokenGuard();
  g.p.stamina=50;
  g.dodge(1,0);
  g.timers.evade=.01;
  g.timers.stun=.025;
  const {x,y,stamina}=g.p;
  g.tick(.04,{forward:1,run:true});
  assert.ok(Math.abs(g.p.x-x-.1)<1e-8);
  assert.ok(Math.abs(y-g.p.y-(.6+6.55)*.015)<1e-8);
  assert.ok(Math.abs(stamina-g.p.stamina-17*.015)<1e-8);
});
