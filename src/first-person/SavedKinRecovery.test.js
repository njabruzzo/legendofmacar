'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function encounter(prayer,ally=4){
  const data=new Map();
  const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const {game:g,listeners}=await boot({localStorage});
  g.mobs=[];
  g.spawn(0,['goblin','goblin'],false);
  g.s.scout=ally;
  g.s.party[ally].up=true;
  if(prayer)g.s.party[0].hp=10;
  for(const [i,m] of g.mobs.entries()){
    const x=g.p.x+i*1.7,y=g.p.y-1.8;
    Object.assign(m,{x,y,sx:x,sy:y,cd:5,hp:100,max:100});
  }
  g.alert(0);
  g.s.combat.kin=[0,0,0,0,0];
  return {g,listeners,localStorage};
}

for(const prayer of [false,true])test('Reload keeps the remaining recovery after '+(prayer?'a redundant prayer':'a lost target'),async()=>{
  const {g,listeners,localStorage}=await encounter(prayer);
  g.tick(.01);
  const talpor=g.company.find(a=>a.ally===4);
  assert(talpor.wind>0);
  assert.equal(talpor.restore,prayer);
  if(prayer)g.s.party[0].hp=g.s.party[0].max;
  else{talpor.enemy.hp=0;g.cleanup();}
  // The original target can disappear before the cast reaches contact.
  listeners.pagehide({});
  const resumed=await boot({localStorage});
  const first=resumed.game.company.find(a=>a.ally===4);
  assert.equal(first.wind,talpor.wind);
  assert(!first.enemy||prayer);
  for(let i=0;i<40;i++)resumed.game.tick(.01);
  resumed.listeners.pagehide({});
  const {game:second,listeners:secondListeners}=await boot({localStorage});
  const again=second.company.find(a=>a.ally===4);
  assert(Math.abs(again.wind-.32)<1e-8);
  for(let i=0;i<42;i++)second.tick(.01);
  assert(Math.abs(again.recovery-.36)<1e-8);
  assert.equal(second.floor.foes[0][0].hp,g.floor.foes[0][0].hp);
  for(let i=0;i<82;i++)g.tick(.01);
  assert(Math.abs(talpor.recovery-.36)<1e-8);
  secondListeners.pagehide({});
  const {game:h}=await boot({localStorage});
  for(const game of [g,h]){
    const actor=game.company.find(a=>a.ally===4);
    for(let i=0;i<35;i++)game.tick(.01);
    assert(!actor.wind,'Restarted before the end of recovery');
    game.tick(.01);
    assert.equal(actor.wind,.72);
  }
});

for(const mode of ['return','idle'])test('A committed cast stays on the same foe during '+mode,async()=>{
  const {g,listeners,localStorage}=await encounter(false);
  for(let i=0;i<60;i++)g.tick(.01);
  const caster=g.company.find(a=>a.ally===4);
  const slot=g.floor.foes[0].indexOf(caster.enemy);
  caster.enemy.mode=mode;
  listeners.pagehide({});
  const {game:h}=await boot({localStorage});
  const restored=h.company.find(a=>a.ally===4);
  assert.equal(restored.wind,caster.wind);
  assert.equal(restored.enemy,h.floor.foes[0][slot]);
  for(const game of [g,h]){
    game.rng=()=>.95;
    for(let i=0;i<20;i++)game.tick(.01);
    assert(game.floor.foes[0][slot].hp<100);
    assert.equal(game.floor.foes[0][1-slot].hp,100);
  }
});

test('A returning foe that never resumes pursuit takes no damage at contact',async()=>{
  const {g,listeners,localStorage}=await encounter(false);
  for(let i=0;i<60;i++)g.tick(.01);
  const caster=g.company.find(a=>a.ally===4);
  caster.enemy.mode='return';
  listeners.pagehide({});
  const {game:h}=await boot({localStorage});
  for(const game of [g,h]){
    const actor=game.company.find(a=>a.ally===4);
    assert.equal(actor.enemy.mode,'return');
    // Advance the cast alone so the foe cannot reacquire Macar.
    game.kinStep(.14);
    assert.equal(actor.wind,0);
    assert(actor.recovery>0);
    assert(game.floor.foes[0].every(m=>m.hp===100));
  }
});

for(const ally of [2,4])test('A lost cast fades on companion '+ally+' across reload',async()=>{
  const {g,listeners,localStorage}=await encounter(false,ally);
  g.tick(.01);
  const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
  const start=view.indexOf('function soul(');
  const body=view.slice(start,view.indexOf('const figures=[]',start));
  const render=new Function('quiet','source','clamp','t',body+';return soul');
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  function orbs(game,actor,quiet){
    const draws=[];
    render(quiet,game.world,clamp,game.time)(actor,0,(...args)=>draws.push(args));
    return draws.filter(([art,,,height])=>art==='aura'&&height===.68);
  }
  const caster=g.company.find(a=>a.ally===ally);
  const initial=orbs(g,caster,false)[0][5];
  caster.enemy.hp=0;
  g.cleanup();
  listeners.pagehide({});
  const {game:h}=await boot({localStorage});
  assert.equal(caster.enemy.hp,0);
  assert.equal(h.company.find(a=>a.ally===ally).enemy,null);

  for(const game of [h,g]){
    const actor=game.company.find(a=>a.ally===ally);
    for(let frame=0;frame<=72;frame++){
      if(frame)game.tick(.01);
      for(const quiet of [false,true]){
        const glow=orbs(game,actor,quiet);
        assert.equal(glow.length,frame<72?1:0);
        if(!glow.length)continue;
        const [,at,,,,light]=glow[0];
        assert.equal(at.x,actor.x);
        assert.equal(at.y,actor.y);
        assert(light<=initial,'Losing the target must not brighten the cast');
        assert(light>0&&Math.abs(light-.5*actor.wind/actor.duration)<1e-9);
      }
    }
    assert.equal(game.floor.foes[0][0].hp,100);
  }
});
