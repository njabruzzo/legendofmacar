'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

function use({game:g,listeners},action){
  const item=g.items.find(i=>i.act===action);
  assert.ok(item,action);
  g.s.ix=item.ix;
  Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
  assert.equal(g.nearby(),item);
  listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:0});
}

for(const worn of [true,false]){
  test('A '+(worn?'worn':'packed')+' Holy Hammer restores the missing quest entry on resume',async()=>{
    const run=await bootPlay(),g=run.game;
    for(let n=1;n<=10;n++){
      for(const m of g.mobs)m.hp=0;
      g.cleanup();
      if(n===8)use(run,'hammer');
      if(n===9)use(run,'anvil');
      if(n<10){g.floor.lever=true;g.command('travel',n+1);}
    }
    const hammer='holy_hammer',s=g.s;
    assert.ok(s.found.includes(hammer)&&s.gear.includes(hammer));
    if(worn)s.gear=s.gear.filter(id=>id!==hammer);
    else g.command('equip','iron');
    s.found=s.found.filter(id=>id!==hammer);
    if(worn)s.floors[8].looted=s.floors[8].looted.map(ix=>` 0${ix} \t`);
    const raw=JSON.stringify(s);
    const resumed=await bootPlay({localStorage:{
      getItem:key=>key==='legendofmacar.underworld.book1.v2'?raw:null,setItem(){}
    }});
    const loaded=resumed.game;
    assert.equal(loaded.s.n,10);
    assert.equal(loaded.s.weapon,worn?hammer:'iron');
    assert.equal(loaded.s.xp,s.xp);
    assert.equal(loaded.s.gear.filter(id=>id===hammer).length,1);
    assert.equal(loaded.riteLift,null);
    assert.equal(loaded.s.found.filter(id=>id===hammer).length,1);
    loaded.command('travel',8);
    assert.equal(loaded.s.n,8);
    assert.ok(!loaded.items.some(i=>i.act==='hammer'));
    loaded.command('travel',10);
    assert.equal(loaded.s.n,10);
    use(resumed,'ritual');
    assert.equal(loaded.s.flags.set,true);
    assert.equal(loaded.s.weapon,hammer);
  });
}

test('A pack entry without a floor VIII pickup cannot unlock the final rite',async()=>{
  const run=await bootPlay(),g=run.game;
  for(let n=1;n<=10;n++){
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    if(n===9)use(run,'anvil');
    if(n<10){g.floor.lever=true;g.command('travel',n+1);}
  }
  g.s.gear.push('holy_hammer');
  const raw=JSON.stringify(g.s);
  const resumed=await bootPlay({localStorage:{
    getItem:key=>key==='legendofmacar.underworld.book1.v2'?raw:null,setItem(){}
  }});
  const loaded=resumed.game;
  assert.equal(loaded.s.n,10);
  assert.ok(!loaded.s.found.includes('holy_hammer'));
  assert.match(loaded.riteLift[1],/floor 8 for the Holy Hammer/);
  use(resumed,'ritual');
  assert.ok(!loaded.s.flags.set);
  loaded.command('travel',8);
  assert.equal(loaded.s.n,8);
  assert.ok(loaded.items.some(i=>i.act==='hammer'));
});
