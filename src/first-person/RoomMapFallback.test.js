'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const {fresh}=require('./Underworld.test');
const id='legendofmacar.underworld.book1.v2';
const safe=id+'.safe',checkpoint=id+'.checkpoint',archive=id+'.recovery';

function slot(steps,damage={}){
  const {s}=fresh(482);
  s.steps=steps;
  s.bag.gp=314;
  s.floors[1].open={3:true};
  Object.assign(s.floors[1],damage);
  return JSON.stringify(s,null,1);
}
async function load(slots){
  const localStorage={getItem:key=>slots[key]??null,setItem:(key,value)=>{slots[key]=value;}};
  return boot({localStorage});
}

for(const [key,value] of Object.entries({open:false,vaults:1,traps:'bad',awake:0,spentBraziers:'broken'})){
  test('Recover a damaged '+key+' map only when no intact save exists',async()=>{
    const raw=slot(91,{[key]:value}),slots={[id]:raw};
    const {game:g,listeners}=await load(slots);
    assert.equal(g.s.steps,91);
    assert.equal(g.s.bag.gp,314);
    assert.equal(slots[archive],raw);
    if(key!=='open')assert.equal(g.floor.open[3],true);
    assert.equal(typeof g.floor[key],'object');
    g.floor[key][0]=true;
    listeners.pagehide({persisted:false});
    assert.equal(slots[archive],raw);
    const resumed=await load(slots);
    assert.equal(resumed.game.s.steps,91);
    assert.equal(resumed.game.floor[key][0],true);
  });
}

for(const backup of [safe,checkpoint]){
  test('An intact '+backup+' takes priority over room map repair',async()=>{
    const raw=slot(91,{awake:17}),slots={[id]:raw,[backup]:slot(42)};
    const {game}=await load(slots);
    assert.equal(game.s.steps,42);
    assert.equal(slots[archive],raw);
  });
}

test('Recover the safe slot when the primary is unreadable, retaining both originals',async()=>{
  const raw='{broken',second=slot(46,{traps:'bad'}),slots={[id]:raw,[safe]:second};
  const {game}=await load(slots);
  assert.equal(game.s.steps,46);
  assert.equal(slots[archive],raw);
  assert.equal(slots[safe+'.recovery'],second);
});

test('An existing archive protects damaged primary bytes from autosave',async()=>{
  const raw=slot(85,{vaults:'bad'}),slots={[id]:raw,[archive]:'older'};
  const {game,listeners}=await load(slots);
  assert.equal(game.s.steps,85);
  listeners.pagehide({persisted:false});
  assert.equal(slots[id],raw);
  assert.equal(slots[archive],'older');
});

test('A claimed vault stays empty after safe-slot recovery and reload',async()=>{
  const seed=fresh(482);
  const room=seed.world.areas[0];
  function use(act,reach){
    const item=seed.items.find(o=>o.ix===room.ix&&o.act===act);
    const yaw=Math.atan2(item.x-room.x,room.y-item.y);
    Object.assign(seed.p,{x:item.x-Math.sin(yaw)*reach,y:item.y+Math.cos(yaw)*reach,yaw});
    assert.equal(seed.nearby()?.act,act);
    seed.command('use');
  }
  use('panel',1.3);
  for(let i=0;i<22;i++)seed.tick(.05);
  const metal=seed.s.bag.starmetal;
  use('vault',1.2);
  assert.equal(seed.s.bag.starmetal,metal+1);
  const intact=JSON.stringify(seed.s),damaged=JSON.parse(intact);
  damaged.floors[1].vaults='broken';
  const raw=JSON.stringify(damaged),slots={[id]:raw,[safe]:intact};
  for(let pass=0;pass<2;pass++){
    const {game,listeners}=await load(slots);
    assert.equal(game.floor.open[room.ix],true);
    assert.equal(game.floor.vaults[room.ix],true);
    assert(!game.items.some(o=>o.ix===room.ix&&o.act==='vault'));
    game.command('use');
    assert.deepEqual({...game.s.bag},seed.s.bag);
    assert.equal(game.s.xp,seed.s.xp);
    listeners.pagehide({persisted:false});
    assert.equal(slots[archive],raw);
    assert.equal(JSON.parse(slots[id]).floors[1].vaults[room.ix],true);
  }
});

test('An intact safe slot preserves used forge flames when the main map is corrupt',async()=>{
  const raw=slot(91,{spentBraziers:1});
  const slots={[id]:raw,[safe]:slot(42,{spentBraziers:{3:true}})};
  const {game}=await load(slots);
  assert.equal(game.s.steps,42);
  assert.equal(game.floor.spentBraziers[3],true);
  assert.equal(slots[archive],raw);
});
