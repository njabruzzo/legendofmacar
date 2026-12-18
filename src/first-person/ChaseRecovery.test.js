'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

test('A resumed pursuit cannot overwrite the last safe slot or allow camp',async()=>{
  const {game}=await boot();
  const safe=JSON.stringify(game.s);
  game.spawn(0,['orc'],false);
  const [orc]=game.floor.foes[0];
  Object.assign(orc,{mode:'chase',x:game.p.x,y:game.p.y-1.6,aim:Math.PI,
    attack:'Slam',wind:.25,duration:.91});
  delete game.s.combat;
  const data=new Map([[id,safe],[id+'.safe',safe]]);
  data.set(id,JSON.stringify(game.s));
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const {game:g,listeners,frame}=await boot({localStorage});
  frame(2600);
  assert.equal(data.get(id+'.safe')===safe,true,'autosave replaced the safe slot during a chase');
  const day=g.s.days;
  g.command('camp');
  assert.equal(g.s.days,day);
  assert(g.s.combat);
  assert.equal(g.floor.foes[0][0].wind,.25);
  listeners.pagehide({});
  assert.equal(data.get(id+'.safe'),safe);
  const saved=JSON.parse(data.get(id));
  assert.equal(saved._retry.kind,'beforeFight');
  assert.equal(saved._retry.state.floors[1].foes[0]?.length??0,0);
  assert.equal(saved.combat.round,0);
  const reloaded=await boot({localStorage});
  assert.equal(reloaded.game.floor.foes[0][0].wind,.25);
});

test('A returning patrol does not start a fight on load',async()=>{
  const {game}=await boot();
  game.mobs[0].mode='return';
  const raw=JSON.stringify(game.s);
  const h=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
  assert(!h.game.s.combat);
});
for(const mode of ['idle','return']){
  test('A committed attack takes precedence over stale '+mode+' on resume',async()=>{
    const {game}=await boot();
    const safe=JSON.stringify(game.s);
    game.spawn(0,['orc'],false);
    Object.assign(game.floor.foes[0][0],{mode,x:game.p.x,y:game.p.y-1.6,
      attack:'Slam',wind:.25,duration:.91,aim:Math.PI});
    delete game.s.combat;
    const data=new Map([[id,JSON.stringify(game.s)],[id+'.safe',safe]]);
    const localStorage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
    const h=await boot({localStorage});
    h.frame(2600);
    assert.equal(data.get(id+'.safe')===safe,true,'pending attack overwrote pre-fight save');
    const foe=h.game.floor.foes[0][0];
    assert.equal(foe.mode,'chase');
    assert(h.game.s.combat);
    assert.equal(JSON.parse(data.get(id))._retry.kind,'beforeFight');
    h.frame(100);
    assert.ok(foe.wind>0&&foe.wind<.25);
  });
}
