'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';
const warning=g=>g.dragonBreath||g.galleryStrike||g.emberFlare;

async function restorePlay(g,slot){
  const raw=JSON.stringify(g.s);
  const play=await boot({localStorage:{getItem:key=>key===slot?raw:null,setItem(){}}});
  play.game.rng=()=>.5;
  return play;
}

async function restore(g,slot=id){
  return (await restorePlay(g,slot)).game;
}

async function encounter(floor){
  const {game:g}=await boot();
  g.rng=()=>.5;
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  for(const h of g.s.party)h.up=true;
  g.s.scout=1;
  g.s.ix=3;
  if(floor===9){
    Object.assign(g.p,{x:32,y:5,yaw:0});
    g.guidance();
    g.alert(3);
  }else if(floor===6){
    const lord=g.emberLord;
    g.s.ix=lord.ix;
    Object.assign(g.p,{x:lord.x,y:lord.y+1.1,yaw:0});
    g.alert(lord.ix);
    lord.hp=17;
    g.kindle(lord);
  }else{
    g.xp(g.data.pacing.cumulativeXp-g.s.xp);
    for(let i=0;i<3;i++)g.command('train','lore');
    const m=g.mobs.find(foe=>foe.key==='drowMatron');
    Object.assign(g.p,{x:g.area.x,y:g.area.y+7.8,yaw:Math.atan2(m.x-g.area.x,7.8)});
    g.command('power',0);
    for(let i=0;i<40;i++)g.tick(.02);
  }
  assert(warning(g));
  g.command('power',3);
  assert.equal(g.timers.shield,4.5);
  return g;
}

test('A late breath checkpoint protects exposed kin when Macar already stepped clear',async()=>{
  const g=await encounter(9);
  for(let i=0;i<69;i++)g.tick(.02,{side:i>=29?1:0});
  assert(!g.breathDanger);
  const hp=g.s.party.map(h=>h.hp);
  for(const slot of [id,id+'.checkpoint']){
    const loaded=await restore(g,slot);
    assert(loaded.company.some(a=>loaded.inBreath(a,loaded.dragonBreath)));
    assert.equal(loaded.timers.shield,g.timers.shield);
    loaded.tick(.02);
    assert(loaded.fx.breathImpact);
    assert.deepEqual(Array.from(loaded.s.party,h=>h.hp),Array.from(hp));
    const resumed=await restore(loaded);
    assert.equal(resumed.dragonBreath,null,'Never replay a resolved attack');
    assert.equal(resumed.timers.shield,loaded.timers.shield,'Keep only the paid time left after impact');
    // A legacy save without explicit combat protection has no warning to restore.
    delete loaded.s.combat.orboSeconds;
    assert.equal((await restore(loaded)).timers.shield,0,'No pending attack to restore');
  }
});

for(const [scenario,label] of [
  ['covered','Lightning · Shield holds'],
  ['expiry','Lightning · Step out of the circle'],
  ['outside','Lightning · Stay clear']
])test('Gallery HUD and journal match the restored strike at '+scenario,async()=>{
  const g=await encounter(5);
  if(scenario==='expiry'){
    // Exactly simultaneous expiry does not protect against the impact.
    g.timers.shield=g.galleryStrike.remaining;
    g.recordShield();
  }
  if(scenario==='outside')g.p.y-=g.galleryStrike.radius;
  for(const slot of [id,id+'.checkpoint']){
    const {game:h,elements,listeners,frame}=await restorePlay(g,slot);
    function journal(){
      const toggle=()=>listeners.keydown({key:'j',preventDefault(){}});
      toggle();
      const html=elements.modal.innerHTML;
      toggle();
      return html;
    }
    frame(70);
    assert.equal(h.galleryDanger,scenario!=='outside');
    assert.ok(elements.hint.innerHTML.includes(label),slot+' HUD');
    const advice=journal().split('</p>').find(p=>p.includes(label));
    assert.ok(advice?.includes('Matron'),slot+' journal');
    const hp=h.s.party[0].hp;
    for(let i=0;i<45&&h.galleryStrike;i++)h.tick(.02);
    assert.ok(h.galleryImpact);
    assert.equal(h.s.party[0].hp<hp,scenario==='expiry');
    frame(70);
    assert.doesNotMatch(elements.hint.innerHTML,/Lightning ·/);
    assert.doesNotMatch(journal(),/Lightning ·/);
  }
});

for(const [floor,name,escape] of [
  [6,'Flare','Back away or reach water'],
  [9,'Dragon fire','Sidestep']
])for(const scenario of ['covered','expiry','dodge']){
  test(name+' HUD and damage match restored protection at '+scenario,async()=>{
    const g=await encounter(floor);
    if(scenario==='expiry')g.timers.shield=warning(g).remaining;
    if(scenario==='dodge'){
      g.timers.shield=0;
      warning(g).remaining=.12;
      g.dodge(1,0);
    }
    g.recordShield();
    const label=scenario==='expiry'?escape:scenario==='dodge'?'Dodging':'Shield holds';
    for(const slot of [id,id+'.checkpoint']){
      const {game:h,elements,frame}=await restorePlay(g,slot);
      frame(70);
      assert.ok(floor===6?h.flareDanger:h.breathDanger);
      assert.ok(elements.hint.innerHTML.includes(name+' · '+label),elements.hint.innerHTML);
      const hp=h.s.party[0].hp;
      for(let i=0;i<75&&warning(h);i++)h.tick(.02);
      assert.ok(floor===6?h.flareImpact:h.dragonImpact);
      assert.equal(h.s.party[0].hp<hp,scenario==='expiry');
      frame(70);
      assert(!elements.hint.innerHTML.includes(name+' ·'));
    }
  });
}

for(const floor of [5,6,9]){
  test('Shield time and the covered deadline survive repeated reloads on floor '+floor,async()=>{
    const g=await encounter(floor);
    while(warning(g).remaining>.025)g.tick(.02);
    assert(g.breathDanger||g.galleryDanger||g.flareDanger);
    const h=await restore(await restore(g));
    assert.equal(warning(h).remaining,warning(g).remaining);
    assert.equal(h.timers.shield,g.timers.shield);
    h.tick(.02);
    assert(warning(h)===null);
    assert(!h.fx.hurt);
    assert(Math.abs(h.timers.shield-(g.timers.shield-.02))<1e-8);
  });

  test('Malformed or invalid shield times cannot grant protection on floor '+floor,async()=>{
    const g=await encounter(floor);
    for(const bad of [undefined,null,0,-1,true,'3',{},[2],4.5001,1e100]){
      warning(g).shield=bad;
      assert.equal((await restore(g)).timers.shield,0);
    }
    warning(g).shield=1;
    const duration=warning(g).duration;
    warning(g).duration=90;
    assert.equal((await restore(g)).timers.shield,0);
    warning(g).duration=duration;
    g.s.party[3].up=false;
    assert.equal((await restore(g)).timers.shield,0);
    g.s.party[3].up=true;
    g.s.combat=null;
    assert.equal((await restore(g)).timers.shield,0);
  });
}

for(const floor of [6,9])for(const coarse of [false,true]){
  test('Fire warning follows exposed kin on floor '+floor+', touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    for(const hero of g.s.party)hero.up=true;
    g.s.scout=1;
    if(floor===6){
      const lord=g.emberLord;
      g.s.ix=lord.ix;
      Object.assign(lord,{x:g.pool.x+1.7,y:g.pool.y,hp:17});
      Object.assign(g.p,{x:lord.x,y:lord.y+1.5,yaw:Math.PI});
      g.alert(lord.ix);
      g.kindle(lord);
    }else{
      g.s.ix=3;
      Object.assign(g.p,{x:32,y:5,yaw:0});
      g.guidance();
      g.alert(3);
    }
    const hint=()=>elements.hint.innerHTML;
    frame(70);
    if(floor===6){
      assert.match(hint(),/↑ Leave ring or reach water/);
      g.p.yaw=0;
    }
    frame(70);
    if(floor===6)Object.assign(g.p,{x:g.pool.x,y:g.pool.y});
    else g.p.x+=3;
    frame(70);
    assert(!g.breathDanger&&!g.flareDanger);
    assert(g.company.some(a=>a.ally&&(floor===6?g.flareContains(a,g.emberFlare):g.inBreath(a,g.dragonBreath))));
    assert.match(hint(),/exposed/);
    g.timers.shield=warning(g).remaining;
    frame(10);
    assert.match(hint(),/exposed/,'A shield expiring at impact is too short');
    g.timers.shield=0;
    g.command('power',3);
    frame(10);
    assert.match(hint(),/Shield holds/);
    assert.doesNotMatch(hint(),/exposed/);
  });
}

for(const [floor,name] of [[5,'Lightning'],[6,'Flare'],[9,'Dragon fire']]){
  test(name+' dodge prompt saves Macar even inside the impact area',async()=>{
    const g=await encounter(floor);
    g.timers.shield=0;
    g.recordShield();
    for(const dodge of [false,true]){
      const {game:h,elements,frame}=await restorePlay(g,id+'.checkpoint');
      warning(h).remaining=.13;
      h.p.stamina=22;
      frame(70);
      assert.ok(elements.hint.innerHTML.includes(name+' · Dodge now'),elements.hint.innerHTML);
      const hp=h.s.party[0].hp;
      if(dodge)h.dodge(1,0);
      for(let i=0;i<7&&warning(h)?.remaining>.02;i++)h.tick(.02);
      assert(h.galleryDanger||h.flareDanger||h.breathDanger);
      h.tick(.02);
      assert.equal(warning(h),null);
      assert.equal(h.s.party[0].hp<hp,!dodge);
    }
  });
}
