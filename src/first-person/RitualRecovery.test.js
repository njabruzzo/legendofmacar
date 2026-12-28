'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');
const saveId='legendofmacar.underworld.book1.v2';

async function preparedRite(){
  const {game:g}=await bootPlay();
  // Skip encounters, leave all teeth to return to the altar and collect both relics.
  for(let n=1;n<=10;n++){
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    if(n>=8){
      const item=g.items.find(o=>o.act===['hammer','anvil','ritual'][n-8]);
      g.s.ix=item.ix;
      Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
      g.command('use');
    }
    if(n<10){g.floor.lever=true;g.command('travel',n+1);}
  }
  assert.equal(g.nearby().act,'smash');
  return g.s;
}

test('A partial primary or checkpoint cannot strand the final rite past the seventh strike',async()=>{
  const state=await preparedRite();
  for(const slot of [saveId,saveId+'.checkpoint']){
    for(const [saved,expected] of [[7,6],[14,6],[3.4,3],[-1,0],[undefined,0],[null,0],['broken',0],
      ['06',6],[' 06\t',6],[' 1e2 ',0],[' 2 5 ',0],['7',6],['14',6],['2.5',0],['1e2',0],[true,0],[[3],0],
      ...Array.from({length:7},(_,n)=>[String(n),n]),
      ...Array.from({length:7},(_,n)=>[n,n])]){
      const bytes=JSON.stringify({...state,smashes:saved});
      const data=new Map([[slot,bytes]]);
      const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
      const {game:g,listeners}=await bootPlay({localStorage});
      const strike=()=>listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:0});
      assert.equal(g.s.n,10);
      assert.equal(g.nearby().act,'smash');
      for(let i=expected;i<7;i++){
        assert.equal(g.s.won,false);
        assert.equal(g.s.xp,state.xp);
        assert.equal(g.s.smashes,i,slot+' loaded '+saved);
        assert.equal(g.altarTeeth,7-i);
        strike();
      }
      strike();
      const result=JSON.parse(data.get(saveId));
      assert.equal(result.smashes,7);
      assert.equal(result.won,true);
      assert.equal(result.xp,state.xp+10000);
      if(slot!==saveId)assert.equal(data.get(slot),bytes);
      const {game:finished}=await bootPlay({localStorage});
      assert.equal(finished.s.smashes,7);
      assert.equal(finished.s.won,true);
      assert.equal(finished.s.xp,result.xp);
    }
  }
});

test('A stale strike count before altar preparation never skips teeth or reopens a victory',async()=>{
  const state=await preparedRite();
  for(const set of [false,undefined]){
    for(const smashes of [9,3,'6']){
      const flags={...state.flags,set};
      const data=new Map([[saveId,JSON.stringify({...state,flags,smashes})]]);
      const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
      const {game:g}=await bootPlay({localStorage});
      assert.equal(g.nearby().act,'ritual');
      g.command('use');
      assert.equal(g.altarTeeth,7);
      for(let i=0;i<7;i++){
        assert.equal(g.s.won,false);
        assert.equal(g.s.smashes,i);
        g.command('use');
      }
      assert.equal(g.s.won,true);
      data.set(saveId,JSON.stringify({...g.s,flags}));
      const {game:finished}=await bootPlay({localStorage});
      assert.equal(finished.s.won,true);
      assert.equal(finished.s.smashes,7);
      assert.equal(finished.s.xp,state.xp+10000);
    }
  }
});

test('A stale loot marker cannot hide the unprepared altar on primary or checkpoint reload',async()=>{
  const state=await preparedRite();
  delete state.flags.set;
  state.floors[10].looted.push(state.ix);
  for(const slot of [saveId,saveId+'.checkpoint']){
    const data=new Map([[slot,JSON.stringify(state)]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,listeners}=await bootPlay({localStorage});
    const use=()=>listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:0});
    assert.equal(g.guide.goal.act,'ritual');
    assert.equal(g.nearby()?.act,'ritual');
    use();
    assert.equal(g.nearby()?.act,'smash');
    for(let i=0;i<7;i++)use();
    const result=JSON.parse(data.get(saveId));
    assert.equal(result.won,true);
    assert.equal(result.xp,state.xp+10000);
  }
});

test('A prepared altar keeps its relics and compass target after a partial save',async()=>{
  const state=await preparedRite();
  const relics=['holy_hammer','holy_anvil'];
  for(const slot of [saveId,saveId+'.checkpoint']){
    const bytes=JSON.stringify({...state,smashes:4,weapon:'iron',
      gear:state.gear.filter(id=>id!=='holy_hammer'),
      found:state.found.filter(id=>!relics.includes(id))});
    const data=new Map([[slot,bytes]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,listeners}=await bootPlay({localStorage});
    assert.equal(g.guide.goal.act,'smash');
    assert.equal(g.objective()[2],'4 / 7');
    assert.equal(g.s.weapon,'iron');
    assert.equal(g.s.xp,state.xp);
    for(const id of relics)assert.ok(g.s.found.includes(id));
    listeners.pagehide({});
    const {game:resumed}=await bootPlay({localStorage});
    for(const id of relics)assert.equal(resumed.s.found.filter(v=>v===id).length,1);
    assert.equal(resumed.s.gear.filter(v=>v==='holy_hammer').length,1);
    for(let i=4;i<7;i++)resumed.command('use');
    assert.equal(resumed.s.won,true);
    assert.equal(resumed.s.xp,state.xp+10000);
  }
});

test('An unprepared altar cannot replace missing relics after the King falls',async()=>{
  const state=await preparedRite();
  state.flags.set='false';
  state.found=[];
  state.weapon='iron';
  state.gear=state.gear.filter(id=>id!=='holy_hammer');
  const bytes=JSON.stringify(state);
  const {game:g}=await bootPlay({localStorage:{getItem:k=>k===saveId?bytes:null,setItem(){}}});
  assert.equal(g.guide.goal.act,'return');
  assert.equal(g.nearby().act,'ritual');
  g.command('use');
  assert.equal(g.s.flags.set,false);
  assert.equal(g.s.found.length,0);
  assert.ok(!g.s.gear.includes('holy_hammer'));
});

test('A prepared altar survives loss of both King and room-clear markers',async()=>{
  const state=await preparedRite(),ix=state.ix,floor=state.floors[10];
  delete floor.boss;
  floor.cleared=floor.cleared.filter(i=>i!==ix);
  state.smashes=4;
  for(const slot of [saveId,saveId+'.checkpoint'])for(const missing of [false,true]){
    if(missing)delete floor.foes[ix];
    else floor.foes[ix]=[];
    const bytes=JSON.stringify(state),data=new Map([[slot,bytes]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,listeners}=await bootPlay({localStorage});
    assert.equal(g.floor.boss,true);
    assert(!g.hostile(g.room)&&!g.mobs.some(m=>m.ix===ix));
    assert.equal(g.guide.goal.act,'smash');
    assert.equal(g.nearby()?.act,'smash');
    assert.equal(g.s.xp,state.xp);
    assert.equal(g.s.kills,state.kills);
    for(let i=4;i<7;i++){
      assert.equal(g.s.smashes,i);
      listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:0});
    }
    const {game:finished}=await bootPlay({localStorage});
    assert.equal(finished.s.won,true);
    assert.equal(finished.s.smashes,7);
    assert.equal(finished.s.xp,state.xp+10000);
    assert.equal(finished.s.kills,state.kills);
    if(slot!==saveId)assert.equal(data.get(slot),bytes);
  }
});

test('A stale count or a surviving throne patrol cannot bypass the final fight',async()=>{
  const state=await preparedRite(),ix=state.ix,floor=state.floors[10];
  delete floor.boss;
  floor.cleared=floor.cleared.filter(i=>i!==ix);
  state.smashes=4;
  const {game:seed}=await bootPlay();
  for(let n=2;n<=10;n++){seed.floor.lever=true;seed.travel(n);}
  for(const key of [null,'king','wight'])for(const pending of [false,true]){
    state.flags.set=key?true:'false';
    if(key){
      const foe=seed.floor.foes[ix].find(m=>m.key===key);
      floor.foes[ix]=[{...foe,hp:pending?0:foe.hp}];
    }else if(pending)delete floor.foes[ix];
    else floor.foes[ix]=[];
    const bytes=JSON.stringify(state);
    const {game:g}=await bootPlay({localStorage:{getItem:k=>k===saveId?bytes:null,setItem(){}}});
    assert.equal(g.floor.boss,key==='wight');
    assert(g.hostile(g.room));
    assert(g.mobs.some(m=>m.ix===ix&&m.key===(key||'king')));
    g.command('use');
    assert.equal(g.s.smashes,key?4:0);
    assert.equal(g.s.won,false);
    assert.equal(g.s.xp,state.xp);
    assert.equal(g.s.kills,state.kills);
  }
});

test('A prepared flag alone cannot clear the throne without both identified bodies',async()=>{
  const state=await preparedRite(),ix=state.ix,floor=state.floors[10];
  delete floor.boss;
  floor.cleared=floor.cleared.filter(i=>i!==ix);
  state.smashes=4;
  const bodies=floor.remains;
  for(const key of ['king','wight'])for(const missing of [true,false]){
    floor.remains=missing?bodies.filter(m=>m.key!==key):
      bodies.map(m=>m.key===key?{...m,art:'unknown'}:m);
    const bytes=JSON.stringify(state);
    const {game:g}=await bootPlay({localStorage:{getItem:k=>k===saveId?bytes:null,setItem(){}}});
    assert.equal(g.floor.boss,false);
    assert(g.hostile(g.room));
    assert(g.mobs.some(m=>m.ix===ix&&m.key==='king'&&m.hp>0));
    g.command('use');
    assert.equal(g.s.smashes,4);
    assert.equal(g.s.won,false);
    assert.equal(g.s.xp,state.xp);
    assert.equal(g.s.kills,state.kills);
  }
});
