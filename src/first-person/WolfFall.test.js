'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
require('./SkinWolf');
require('./Creatures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=state=>new Expedition(book,state,()=>.85);

function pounce(bash=false,hp=1){
  const g=fresh(null);
  if(bash){
    g.s.party[3].up=true;
    g.s.scout=3;
    g.rally();
  }else g.s.scout=0;
  g.mobs=[];
  g.spawn(0,['wolf'],false);
  g.alert(0);
  const [m]=g.mobs,x=g.p.x,y=g.p.y-1.6;
  Object.assign(m,{x,y,sx:x,sy:y,yaw:Math.PI,cd:bash?.15:0,hp});
  Object.assign(g.p,{yaw:0,pitch:0});
  if(bash){
    // Orbo starts his 650 ms bash before the wolf launches its 520 ms pounce.
    g.s.combat.kin=[0,0,0,0,0];
    for(let i=0;i<65;i++)g.tick(.01,{});
    const orbo=g.company.find(a=>a.ally===3);
    assert.equal(orbo.enemy,m);
    assert.ok(Math.abs(orbo.wind-.01)<1e-8);
  }else g.think(m,.01);
  assert.equal(m.attack,'Pounce');
  return {g,m};
}

function tie(){
  const {g,m}=pounce();
  for(let i=0;i<32;i++)g.tick(.01,{});
  g.strike();
  assert.ok(Math.abs(g.pendingStrike.remaining-m.wind)<1e-8);
  for(let i=0;i<19;i++)g.tick(.01,{});
  const live={...m},hp=g.s.party[0].hp;
  assert.ok(Math.abs(live.wind-.01)<1e-8);
  g.tick(.01,{});
  assert.equal(g.s.party[0].hp,hp,'Maul wins the tie');
  assert.equal(g.mobs.length,0);
  assert.equal(g.corpses.length,1);
  return {g,live,body:g.corpses[0]};
}

// Match View's separate floor offsets. Keep a copy of the mutable stream.
function frame(m,time,quiet=false){
  const z=m.fallenAt==null?.015:.045;
  return MacarCreatures.draw(m,z,time,quiet,m.yaw,1.6,Math.PI).data.slice();
}

test('Lethal maul starts the fall in the airborne pose without a prior draw',()=>{
  const {g,body,live}=tie();
  const first=frame(body,g.time),before=frame(live,g.time-.01);
  samePose(first,before);
  const early=frame(body,g.time+.08);
  assert.notDeepEqual(early,first);
  const skipped=tie();
  assert.deepEqual(frame(skipped.body,skipped.g.time+.08),early,'Skipped frames do not change the fall');
  const settled=frame(body,g.time+2);
  assert.deepEqual(frame(body,g.time,true),settled);
  assert.deepEqual(frame(body,g.time+.08),early,'Settled cache cannot replace an active fall');
});

function samePose(first,before){
  assert.equal(first.length,before.length);
  let delta=0;
  for(let i=0;i<first.length;i+=8)for(let j=i;j<i+3;j++)
    delta=Math.max(delta,Math.abs(first[j]-before[j]));
  assert.ok(delta<1e-5,'First fall vertex displacement: '+delta);
}

test('The airborne transition stays out of saved remains',()=>{
  const {g,body}=tie();
  const [saved]=g.floor.remains;
  assert.deepEqual(Object.keys(saved).sort(),['art','fallDir','flash','key','size','x','y','yaw']);
  const restored=fresh(JSON.parse(JSON.stringify(g.s)));
  assert.deepEqual(frame(restored.corpses[0],restored.time),frame(body,g.time+2));
});

test('A shield interruption cannot manufacture a full-height leap',()=>{
  const {g,m}=pounce();
  Object.assign(m,{hp:0,wind:0,recovery:.46,outcome:'interrupted'});
  g.cleanup();
  const plain={...g.floor.remains[0],fallenAt:g.time};
  assert.deepEqual(frame(g.corpses[0],g.time),frame(plain,g.time));
});

for(const bash of [false,true])for(const lethal of [false,true]){
  const name=bash?'Shield bash':'Deadeye';
  test(name+(lethal?' preserves the leap on defeat':' still interrupts a surviving wolf'),()=>{
    const {g,m}=pounce(bash,lethal?1:100);
    if(!bash){
      g.s.party[2].up=true;
      g.s.focus=3;
      for(let i=0;i<51;i++)g.tick(.01,{});
    }
    // Enemy timers advance before Orbo lands his bash. Deadeye is instant.
    const live={...m,wind:m.wind-(bash?.01:0)};
    assert.ok(Math.abs(live.wind-.01)<1e-8);
    if(bash)g.tick(.01,{});
    else g.strike(2);
    assert.equal(m.wind,0);
    if(lethal){
      assert.equal(g.corpses.length,1);
      samePose(frame(g.corpses[0],g.time),frame(live,g.time));
      assert.deepEqual(Object.keys(g.floor.remains[0]).sort(),['art','fallDir','flash','key','size','x','y','yaw']);
    }else{
      assert.equal(g.corpses.length,0);
      assert.deepEqual([m.hp,m.cd,m.recovery,m.stagger,m.outcome],
        bash?[93,1.65,.46,.75,'interrupted']:[88,2.8,0,0,null]);
    }
  });
}

for(const rune of [false,true])test((rune?'Rune':'Maul')+' preserves the flinch from an earlier Cleave',()=>{
  const g=fresh(null);
  g.s.party[1].up=true;
  g.s.scout=1;
  g.rally();
  g.mobs=[];
  g.spawn(0,['wolf'],false);
  g.alert(0);
  const [m]=g.mobs;
  Object.assign(m,{x:g.p.x,y:g.p.y-1.6,yaw:Math.PI,cd:.13,hp:8});
  Object.assign(g.p,{yaw:0,pitch:0});
  g.s.combat.kin=[0,0,0,0,0];
  // Pordum hits first at 540 ms. The wolf is still reeling at 630 ms.
  for(let i=0;i<63;i++){
    if(!rune&&i===44)g.strike();
    g.tick(.01,{});
  }
  assert.equal(m.hp,1);
  assert.ok(Math.abs(m.flash-.23)<1e-8&&Math.abs(m.wind-.02)<1e-8);
  const live={...m};
  if(rune){g.s.focus=3;g.strike(0);}
  else g.tick(.01,{});
  assert.equal(g.corpses.length,1);
  samePose(frame(g.corpses[0],g.time),frame(live,g.time));
});
