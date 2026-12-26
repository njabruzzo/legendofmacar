'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function throne(guarded){
  const h=await boot();
  const g=h.game;
  g.s.found.push('holy_hammer','holy_anvil');
  g.addGear('holy_hammer');
  for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=2;
  if(!guarded){
    g.alert(2);
    for(const foe of g.floor.foes[2])foe.hp=0;
    g.cleanup();
  }
  // The altar is just inside the assisted cone while the barrel is centred.
  Object.assign(g.p,{x:17.723,y:-1.176,yaw:.261,pitch:-.21});
  const barrel=g.area.props.find(o=>o.name==='Barrel');
  const altar=g.items.find(o=>o.act==='ritual');
  const bearing=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
  assert(g.world.free(g.p.x,g.p.y,.33));
  assert(g.aimedDistantProp(barrel)&&!g.canReachProp(barrel));
  assert(g.aimedAtCask(barrel,Math.abs(bearing(barrel)-g.p.yaw)));
  const use=()=>{
    h.listeners.keydown({key:'e',preventDefault(){}});
    h.listeners.keyup({key:'e'});
  };
  return {...h,use,altarYaw:bearing(altar)};
}

test('Throne Room · aiming at the barrel preserves the guarded altar warning',async()=>{
  const {game:g,frame,elements:{hint,prompt},use}=await throne(true);
  frame(100);
  assert(g.interactionGuarded('ritual'));
  assert.match(hint.innerHTML,/Altar guarded/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  use();
  assert(!g.s.flags.set&&!g.floor.searched.includes(2));
  assert.equal(g.s.smashes,0);
});

test('Throne Room · turn from the distant barrel to prepare the altar or strike a tooth',async()=>{
  const {game:g,frame,elements:{hint,prompt},use,altarYaw}=await throne(false);
  for(const act of ['ritual','smash']){
    g.p.yaw=.261;
    frame(100);
    assert.equal(g.distantSupply(),'supplies');
    assert.match(hint.innerHTML,/Move closer to search supplies/);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
    const {xp,flags:{set}}=g.s;
    const teeth=g.altarTeeth;
    use();
    assert.equal(g.s.flags.set,set);
    assert.equal(g.s.smashes,0);
    assert.equal(g.altarTeeth,teeth);
    assert.equal(g.s.xp,xp);
    assert(!g.floor.searched.includes(2));

    g.p.yaw=altarYaw;
    frame(100);
    assert.equal(g.nearby()?.act,act);
    assert.match(prompt.innerHTML,/data-cmd="use"/);
    use();
    assert(g.s.flags.set);
    assert.equal(g.s.smashes,act==='smash'?1:0);
  }
});
