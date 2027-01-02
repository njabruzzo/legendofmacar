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

async function victory(ally){
  const run=await encounter(false,ally);
  const {g}=run;
  g.mobs[0].hp=1;
  g.mobs[1].hp=0;
  g.cleanup();
  g.roll=()=>20;
  for(let i=0;i<300&&g.s.combat;i++)g.tick(.01);
  assert(!g.s.combat);
  return run;
}

for(const ally of [1,2,3,4])for(const after of [0,.01]){
  test('Guide '+ally+' finishes the victory pose after reload at '+after+' seconds',async()=>{
    const {g,listeners,localStorage}=await victory(ally);
    if(after)g.tick(after);
    const actor=g.company.find(a=>a.ally===ally);
    assert(actor.recovery>0&&actor.contact);
    listeners.pagehide({});
    const {game:h}=await boot({localStorage});
    const guide=h.scout;
    for(const field of ['ally','art','x','y','yaw','aim','travelled','attack','recovery'])
      assert.equal(guide[field],actor[field],field);
    assert.deepEqual({...guide.contact},{...actor.contact});
    assert(!guide.wind&&!guide.enemy);
    assert.equal(h.s.xp,g.s.xp);
    assert(!h.s.combat);
    for(let i=0;i<60;i++)h.tick(.01);
    assert(!h.scout.recovery);
    assert.equal(h.s.xp,g.s.xp);
    assert(!h.saveSnapshot().kinRecovery);
  });
}

test('Invalid finishing poses leave the selected guide free to walk',async()=>{
  const {game:g}=await boot();
  g.s.party[1].up=true;
  g.s.scout=1;
  const Expedition=g.constructor;
  const book=require('../campaign/maps/campaign-levels.json');
  const state=JSON.parse(JSON.stringify(g.s));
  state.combat=null;
  const {x,y}=g.p;
  const pose={ally:1,x,y,yaw:0,aim:0,travelled:0,recovery:.3,contact:{x,y,z:1}};
  for(const bad of [{ally:3},{x:x+30},{recovery:9},{aim:'0'},{contact:{x,y,z:null}}]){
    const invalid={...pose,...bad};
    const h=new Expedition(book,{...JSON.parse(JSON.stringify(state)),guideRecovery:invalid,kinRecovery:[null,invalid]},()=>.5);
    assert.equal(h.s.scout,1);
    assert(!h.scout.recovery);
    assert(!h.saveSnapshot().guideRecovery);
  }
});

for(const ally of [1,2,3,4]){
  test('Switching guides preserves brother '+ally+' through victory reload',async()=>{
    const {g,listeners,localStorage}=await victory(ally);
    g.tick(.01);
    const next=ally===1?2:1;
    g.s.party[next].up=true;
    g.chooseScout(next);
    const actor=game=>game.company.find(a=>a.ally===ally);
    const before=actor(g);
    assert(before.recovery>0);
    listeners.pagehide({});
    const {game:h}=await boot({localStorage});
    assert.equal(h.s.scout,next);
    const after=actor(h);
    for(const field of ['x','y','yaw','aim','attack','travelled','recovery'])
      assert.equal(after[field],before[field],field);
    assert(!after.wind&&!after.enemy);
    for(let i=0;i<60;i++)h.tick(.01);
    assert(!h.saveSnapshot().kinRecovery);
    assert.equal(h.s.xp,g.s.xp);
    assert.equal(h.s.scout,next);
  });
}

test('A previous single-guide save keeps its pose without replaying the hit',async()=>{
  const {game:g}=await boot();
  g.s.party[1].up=true;
  g.s.scout=1;
  const {x,y}=g.p;
  const state=JSON.parse(JSON.stringify(g.s));
  state.guideRecovery={ally:1,x,y,yaw:0,aim:0,travelled:1,recovery:.24,contact:{x,y:y-1,z:1}};
  const h=new g.constructor(require('../campaign/maps/campaign-levels.json'),state,()=>.5);
  assert.equal(h.scout.recovery,.24);
  assert(!h.scout.wind&&!h.scout.enemy);
  assert.equal(h.saveSnapshot().kinRecovery.length,1);
  assert(!h.s.guideRecovery);
  h.scoutStep(.24);
  assert(!h.saveSnapshot().kinRecovery);
});

test('Saving a new alert before its first tick keeps the previous recovery deadline',async()=>{
  const {g,listeners,localStorage}=await victory(1);
  g.tick(.01);
  const remaining=g.scout.recovery;
  assert(remaining>.36);
  g.spawn(0,['goblin'],false);
  Object.assign(g.floor.foes[0][0],{x:g.p.x,y:g.p.y-1.8,cd:5,hp:100});
  g.alert(0);
  assert.equal(g.s.combat.kin,undefined);
  listeners.pagehide({});
  const {game:h}=await boot({localStorage});
  assert.equal(g.s.combat.kin,undefined);
  const actor=game=>game.company.find(a=>a.ally===1);
  for(let frame=1;frame<=45;frame++){
    g.tick(.01);
    h.tick(.01);
    assert.equal(h.s.combat.kin[2],g.s.combat.kin[2]);
    assert.equal(actor(h).wind||0,actor(g).wind||0,'frame '+frame);
  }
  assert(actor(h).wind>0);
});

for(const ally of [1,2,3,4])for(const hz of [30,60,144]){
  test('Second alert keeps brother '+ally+' at the previous impact at '+hz+' Hz',async()=>{
    const {g,listeners,localStorage}=await victory(ally);
    g.tick(.01);
    g.spawn(0,['goblin'],false);
    Object.assign(g.floor.foes[0][0],{x:g.p.x+3,y:g.p.y-2,cd:5,hp:100});
    g.alert(0);
    const actor=game=>game.company.find(a=>a.ally===ally);
    listeners.pagehide({});
    const first=await boot({localStorage});
    first.listeners.pagehide({});
    const {game:h}=await boot({localStorage});
    const a=actor(g),b=actor(h);
    for(const key of ['x','y','yaw','aim','recovery','travelled'])
      assert.equal(b[key],a[key],key);
    assert(!b.wind&&!b.enemy);
    for(let frame=1;frame<=2*hz;frame++){
      g.tick(1/hz);
      h.tick(1/hz);
      assert.equal(actor(h).wind||0,actor(g).wind||0,'frame '+frame);
      if(actor(g).wind)break;
    }
    assert(actor(h).wind>0);
    assert.equal(h.s.xp,g.s.xp);
    assert.equal(h.floor.foes[0][0].hp,100);
  });
}

test('A stale recovery cannot delay an attack already winding up',async()=>{
  const {g}=await encounter(false,1);
  g.tick(.01);
  const actor=run=>run.company.find(a=>a.ally===1);
  const a=actor(g);
  assert(a.wind>0);
  const state=JSON.parse(JSON.stringify(g.saveSnapshot()));
  state.kinRecovery=[{ally:1,x:a.x,y:a.y,yaw:0,aim:0,travelled:0,recovery:.4,
    contact:{x:a.x,y:a.y,z:1}}];
  const h=new g.constructor(require('../campaign/maps/campaign-levels.json'),state,()=>.5);
  assert.equal(actor(h).wind,a.wind);
  assert(!actor(h).recovery);
  assert(!h.saveSnapshot().kinRecovery);
});

for(const ally of [1,3])for(const hz of [30,60,144]){
  test('Missed melee keeps brother '+ally+' planted without an impact at '+hz+' Hz',async()=>{
    const {g,listeners,localStorage}=await encounter(false,ally);
    const actor=run=>run.company.find(a=>a.ally===ally);
    g.tick(1/hz);
    actor(g).enemy.hp=0;
    g.cleanup();
    for(let i=0;i<hz&&actor(g).wind;i++)g.tick(1/hz);
    assert(actor(g).recovery>0&&!actor(g).contact);
    const target=g.mobs.find(m=>m.hp>0);
    Object.assign(target,{x:g.p.x+(ally===1?3:-3),y:g.p.y-2,cd:5,hp:100});
    listeners.pagehide({});
    const {game:h}=await boot({localStorage});
    assert(!actor(h).contact&&!actor(h).wind);
    for(let i=0;i<2*hz&&!actor(g).wind;i++){
      g.tick(1/hz);
      h.tick(1/hz);
      assert.equal(actor(h).wind||0,actor(g).wind||0,'frame '+i);
    }
    assert(actor(h).wind>0);
    assert.equal(actor(h).enemy.hp,100);
  });
}

for(const ally of [1,2,3,4])for(const reload of [false,true]){
  test('Solo travel keeps brother '+ally+' recovery after a miss, reload='+reload,async()=>{
    const {g,listeners,localStorage}=await encounter(false,ally);
    g.tick(.01);
    const actor=run=>run.company.find(a=>a.ally===ally);
    actor(g).enemy.hp=0;
    g.cleanup();
    for(let i=0;i<100&&actor(g).wind;i++)g.tick(.01);
    const wait=actor(g).recovery;
    assert(wait>g.s.combat.kin[ally]);
    g.chooseScout(0);
    assert.equal(g.company.length,0);
    let h=g;
    if(reload){
      listeners.pagehide({});
      h=(await boot({localStorage})).game;
    }
    assert.equal(h.s.scout,0);
    h.chooseScout(ally);
    assert.equal(h.s.combat.kin[ally],wait);
    for(let i=0;i<45;i++)h.kinStep(.01);
    assert(!actor(h).wind);
    h.kinStep(.01);
    assert(actor(h).wind>0);
  });
}

for(const prayer of [false,true]){
  test('Going solo cancels an unfinished '+(prayer?'prayer':'spell')+' across reload',async()=>{
    const {g,listeners,localStorage}=await encounter(prayer);
    g.tick(.01);
    const caster=g.company.find(a=>a.ally===4);
    assert(caster.wind>0);
    assert.equal(caster.restore,prayer);
    const hp=g.s.party[0].hp;
    g.chooseScout(0);
    listeners.pagehide({});
    const {game:h}=await boot({localStorage});
    for(const run of [g,h]){
      for(let i=0;i<90;i++)run.tick(.01);
      assert.equal(run.company.length,0);
      assert.equal(run.s.party[0].hp,hp);
      assert(run.floor.foes[0].every(m=>m.hp===100));
      assert(!run.s.combat.prayer);
      assert(!run.saveSnapshot().combat.kinWind);
    }
  });
}

const primary='legendofmacar.underworld.book1.v2';
for(const ally of [1,2,3,4])for(const legacy of [false,true]){
  test('Retry preserves the finishing pose of brother '+ally+', legacy='+legacy,async()=>{
    const {g,localStorage}=await victory(ally);
    const before=g.company.find(a=>a.ally===ally);
    const saved=g.saveSnapshot();
    const dead=JSON.parse(JSON.stringify(g.s));
    dead.dead=true;
    dead.party[0].hp=0;
    if(legacy)localStorage.setItem(primary+'.safe',JSON.stringify(saved));
    else dead._retry={kind:'beforeFight',state:saved};
    localStorage.setItem(primary,JSON.stringify(dead));
    const h=await boot({localStorage});
    h.listeners.click({target:{closest:()=>({dataset:{cmd:'retry'}})},detail:0});
    h.frame(16);
    assert(!h.game.s.dead);
    assert.equal(h.game.s.xp,g.s.xp);
    for(const key of ['x','y','yaw','aim','recovery'])
      assert.equal(h.game.scout[key],before[key],key);
    h.listeners.pagehide({});
    const {game:again}=await boot({localStorage});
    assert.equal(again.scout.recovery,before.recovery);
    for(let i=0;i<60;i++)again.tick(.01);
    assert(!again.scout.recovery);
    assert.equal(again.s.xp,g.s.xp);
  });
}

test('A fallen combat checkpoint keeps the remaining entrance awakening delay',async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const {game:g}=await boot({localStorage});
  g.command('use');
  g.mobs=[];
  g.spawn(0,['goblin'],false);
  g.alert(0);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.6,sx:g.p.x,sy:g.p.y-1.6,hp:100,max:100,cd:10});
  for(let i=0;i<12;i++)g.tick(1/60);
  const dead=JSON.parse(JSON.stringify(g.s));
  dead.dead=true;
  dead.party[0].hp=0;
  dead._retry={kind:'checkpoint',state:g.saveSnapshot()};
  localStorage.setItem(primary,JSON.stringify(dead));
  const h=await boot({localStorage});
  h.listeners.click({target:{closest:()=>({dataset:{cmd:'retry'}})},detail:0});
  h.frame(16);
  assert(!h.game.s.dead);
  assert.equal(h.game.s.xp,g.s.xp);
  assert(Math.abs(h.game.s.combat.kinArrival[1]-1.2)<1e-8);
  for(let i=0;i<72;i++){
    h.game.tick(1/60);
    assert(!h.game.company[0]?.wind);
  }
  h.game.tick(1/60);
  assert(h.game.company[0].wind>0);
});
