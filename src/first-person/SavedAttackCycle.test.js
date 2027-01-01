'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function attacks(hz,fields,seconds=4){
  const game=fresh();
  game.spawn(0,['orc'],false);
  Object.assign(game.floor.foes[0][0],{x:game.p.x,y:game.p.y-1.5,mode:'chase'},fields);
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  const [orc]=g.floor.foes[0],events=[];
  for(const field of Object.keys(fields)){
    if(fields[field]===Number.MAX_VALUE)assert.equal(orc[field],0,field);
  }
  g.mobs=[orc];
  for(let i=0;i<seconds*hz;i++){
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

for(const hz of [30,60,120]){
  test('Text counters preserve the next attack and its timing at '+hz+' Hz',()=>{
    const expected=attacks(hz,{cd:.5,hits:1});
    for(const hits of ['1',' 001 '])assert.deepEqual(attacks(hz,{cd:.5,hits}),expected);
    for(const cd of ['0.5',' .5 '])assert.deepEqual(attacks(hz,{cd,hits:1}),expected);
    for(const key of ['stagger','recovery','resetStep']){
      const base={cd:0,hits:1,yaw:Math.PI};
      assert.deepEqual(attacks(hz,{...base,[key]:' 0.5001 '}),attacks(hz,{...base,[key]:.5001}),key);
    }
  });
  test('Malformed text cannot delay an attack at '+hz+' Hz',()=>{
    const expected=attacks(hz,{cd:0,hits:0});
    for(const value of ['-1','61.1','1e1','1s','0x1',' ','Infinity','1.2.3']){
      assert.deepEqual(attacks(hz,{cd:value,hits:value}),expected,value);
    }
  });
}

test('The largest saved attack count still alternates after two impacts',()=>{
  const expected=attacks(60,{cd:0,hits:1},8);
  assert.ok(expected.length>=3);
  for(const hits of [Number.MAX_SAFE_INTEGER,String(Number.MAX_SAFE_INTEGER)])
    assert.deepEqual(attacks(60,{cd:0,hits},8),expected);
});
