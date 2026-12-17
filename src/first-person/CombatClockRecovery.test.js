'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';
function resume(state,safe){
  const data=new Map([[id,JSON.stringify(state)],[id+'.safe',safe]]);
  return boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}})
    .then(({game})=>({game,data}));
}

test('Invalid combat records use backup progress and preserve rejected bytes',async()=>{
  const {game:g}=await boot();
  g.s.xp=123;
  const safe=JSON.stringify(g.s);
  for(const combat of [true,1,'broken',[]]){
    const state={...g.s,xp:456,combat};
    const {game,data}=await resume(state,safe);
    assert.equal(game.s.xp,123);
    assert.equal(data.get(id+'.recovery'),JSON.stringify(state));
  }
});

test('Companion clocks retain valid entries and keep ticking after a damaged save',async()=>{
  const {game:g}=await boot();
  const safe=JSON.stringify(g.s);
  g.s.party[1].up=true;
  g.s.party[1].hp=g.s.party[1].max;
  g.s.scout=1;
  g.alert(g.mobs.find(m=>!m.guard).ix);
  for(const kin of [false,'broken',1,[0,.25,null,-4,'bad']]){
    g.s.combat.kin=kin;
    const {game:h,data}=await resume(g.s,safe);
    assert.equal(data.has(id+'.recovery'),false);
    const first=Array.isArray(kin) ? .25 : .36;
    assert.deepEqual(Array.from(h.s.combat.kin),[0,first,.72,1.14,1.5]);
    h.company=[{ally:1,recovery:1}];
    h.kinStep(.02);
    assert.equal(h.s.combat.kin[1],first-.02);
  }
});
