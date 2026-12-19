'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

function fight(offset){
  const g=fresh();
  g.rng=()=>.79;
  g.s.party[3].up=true;g.s.scout=3;g.rally();
  g.mobs=[];g.spawn(0,['goblin'],false);
  const [foe]=g.mobs;
  Object.assign(foe,{x:g.p.x,y:g.p.y-1.6,mode:'chase',hp:100,max:100,cd:.08,yaw:Math.PI});
  g.s.combat={round:0,kin:[0,0,0,0,0]};
  g.tick(.02);
  const orbo=g.company.find(a=>a.ally===3);
  assert.equal(orbo.enemy,foe);
  // Start the 580 ms sweep about 70 ms into Orbo's 650 ms bash.
  g.tick(.035);
  g.tick(.035+offset);
  assert.equal(foe.attack,'Sweep');
  return {g,foe,orbo};
}

for(const hz of [30,50,60,90,120,144,240]){
  for(const offset of [-.0001,0,.0001])test('Shield bash vs sweep at '+hz+' Hz, lead '+offset+' s',()=>{
    const {g,foe,orbo}=fight(offset);
    const hp=g.s.party[0].hp;
    for(let i=0;i<Math.ceil(.581*hz);i++)g.tick(1/hz);
    assert(foe.hp<100&&orbo.recovery>0);
    assert.equal(foe.outcome,offset>0?'interrupted':'hit');
    assert.equal(foe.hits,offset>0?0:1);
    assert.equal(g.s.party[0].hp===hp,offset>0);
  });
}

test('An earlier missed bash leaves the sweep intact',()=>{
  const {g,foe}=fight(.0001);
  foe.ac=99;
  for(let i=0;i<29;i++)g.tick(.02);
  assert.equal(foe.hp,100);
  assert.equal(foe.outcome,'hit');
  assert.equal(foe.hits,1);
});

test('A defeated bash target cannot start another hunter’s sweep early',()=>{
  const {g,foe,orbo}=fight(0);
  const survivor={...foe,x:g.p.x,y:g.p.y-1.4,wind:0,cd:.005,attack:null};
  g.mobs.push(survivor);
  g.floor.foes[foe.ix].push(survivor);
  orbo.wind=.01;
  foe.wind=.018;
  foe.hp=0;
  g.cleanup();
  assert(!g.mobs.includes(foe));
  assert.equal(orbo.enemy,foe);
  // The dead hunter still carries its old deadline. Resolving an invalid
  // bash mid-frame would start the survivor's warning 10 ms too soon.
  g.tick(.02);
  assert.equal(survivor.attack,'Sweep');
  assert.equal(survivor.wind,survivor.duration);
  assert.equal(survivor.hp,100);
  assert.equal(orbo.enemy,null);
});
