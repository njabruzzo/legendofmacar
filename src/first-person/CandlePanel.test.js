'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function rubyWatch(x,y,oldClear=false){
  const {game:g,elements,frame,listeners}=await boot();
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const ix=g.s.ix=5;
  if(oldClear)g.floor.cleared.push(ix);
  else{
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
  }
  const candle=g.area.props.find(o=>o.name==='Candelabrum_tall');
  const seal=g.items.find(o=>o.ix===ix&&o.act==='panel');
  function aim(o,pitch){
    Object.assign(g.p,{x,y,yaw:Math.atan2(o.x-x,y-o.y),pitch});
    frame(100);
  }
  function use(){
    listeners.keydown({key:'e',preventDefault(){}});
    listeners.keyup({key:'e'});
    frame(100);
  }
  aim(candle,-.18);
  assert(g.world.free(x,y,.33));
  assert(g.distantCandle()&&g.sightsStone(candle,0,0,candle.h));
  assert(!g.canReachProp(candle));
  return {g,ix,aim,use,candle,seal,...elements};
}

for(const [side,x,y] of [['rear',-.56292,10.595],['forward',.91763,10.51588]]){
  test('Ruby Watch · distant candle aim leaves the '+side+' seal shut until a turn',async()=>{
    const {g,ix,aim,use,seal,hint,prompt}=await rubyWatch(x,y);
    assert.match(hint.innerHTML,/Move closer to read the flames/);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
    use();
    assert(!g.floor.open[ix]);
    aim(seal,-.18);
    assert.equal(g.nearby()?.act,'panel');
    assert.match(prompt.innerHTML,/Press the glowing seal/);
    use();
    assert(g.floor.open[ix]);
  });

  test('Ruby Watch · level aim preserves the '+side+' seal shortcut',async()=>{
    const {g,ix,aim,use,candle}=await rubyWatch(x,y);
    aim(candle,0);
    assert.equal(g.nearby()?.act,'panel');
    use();
    assert(g.floor.open[ix]);
  });
}

test('Ruby Watch · a stale clear marker cannot hide the guarded seal warning',async()=>{
  const {g,ix,hint,prompt}=await rubyWatch(-.56292,10.595,true);
  assert(g.floor.foes[ix].some(m=>m.hp>0));
  assert(g.interactionGuarded('panel'));
  assert.match(hint.innerHTML,/Guarded · Clear the hall first/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
});
