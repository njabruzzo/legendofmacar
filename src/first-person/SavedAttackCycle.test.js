'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function attacks(hz,fields){
  const game=fresh();
  game.spawn(0,['orc'],false);
  Object.assign(game.floor.foes[0][0],{x:game.p.x,y:game.p.y-1.5,mode:'chase'},fields);
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  const [orc]=g.floor.foes[0],events=[];
  for(const field of Object.keys(fields)){
    if(fields[field]===Number.MAX_VALUE)assert.equal(orc[field],0,field);
  }
  g.mobs=[orc];
  for(let i=0;i<4*hz;i++){
    const winding=orc.wind;
    g.time=i/hz;
    g.enemyStep(orc,1/hz);
    if(!winding&&orc.wind)events.push([i,orc.attack]);
  }
  assert(Number.isFinite(orc.cd)&&Number.isInteger(orc.hits));
  return events;
}

for(const hz of [30,60,120]){
  test('Reload keeps orc cooldown and alternating attacks at '+hz+' Hz',()=>{
    const reference=attacks(hz,{cd:0,hits:0});
    assert.deepEqual(reference.map(e=>e[1]),['Slam','Sweep']);
    assert.deepEqual(attacks(hz,{cd:undefined,hits:undefined}),reference);
    assert.deepEqual(attacks(hz,{cd:{toString:null},hits:-1}),reference);
    for(const field of ['cd','recovery','stagger','resetStep','flash']){
      assert.deepEqual(attacks(hz,{cd:0,[field]:Number.MAX_VALUE}),reference,field);
    }
    const [first]=attacks(hz,{cd:.5,hits:1});
    assert(first[0]>=hz/2-1);
    assert.equal(first[1],'Sweep');
  });
}

for(const hz of [30,50,60,90,120,144,240])test('Restored orc starts its warning on the first eligible frame at '+hz+' Hz',()=>{
  for(const field of ['cd','stagger','recovery'])for(const extra of [0,.0001]){
    const [first]=attacks(hz,{cd:0,hits:1,yaw:Math.PI,[field]:.5+extra});
    assert.deepEqual(first,[hz/2-1+(extra?1:0),'Sweep'],field);
  }
});
