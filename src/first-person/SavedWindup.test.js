'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
require('./Figures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function resume(fields){
  const game=fresh();
  game.spawn(0,['orc'],false);
  Object.assign(game.floor.foes[0][0],{x:game.p.x,y:game.p.y-1.5,mode:'chase',
    cd:0,wind:.25,duration:.91,attack:'Slam',aim:Math.PI,yaw:Math.PI},fields);
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  g.mobs=g.floor.foes[0];
  return g;
}
test('Corrupt windups restart with a full warning before impact',()=>{
  for(const fields of [{wind:{toString:null}},{wind:1000},{aim:null},{aim:{toString:null}},{duration:-1}]){
    const g=resume(fields),[m]=g.mobs;
    assert(m.aim==null||Number.isFinite(m.aim));
    g.enemyStep(m,1/60);
    assert.equal(m.wind,.91);
    assert.equal(m.hits,0);
    assert.equal(m.attack,'Slam');
  }
});
test('Intact and legacy windups retain their committed aim and remaining time',()=>{
  for(const duration of [.91,undefined]){
    const g=resume({duration,aim:1}),[m]=g.mobs;
    assert.equal(m.duration,.91);
    assert.equal(m.aim,1);
    g.enemyStep(m,.125);
    assert.equal(m.wind,.125);
    g.enemyStep(m,.125);
    assert.equal(m.hits,1);
    assert.equal(m.outcome,'miss');
  }
});

test('Reload retains legacy casts and discards stale casting flags on melee attacks',()=>{
  const [cast]=resume({attack:undefined,casting:true,duration:undefined}).mobs;
  assert.equal(cast.duration,.84);
  assert.equal(cast.casting,true);
  assert.equal(cast.wind,.25);
  const [melee]=resume({casting:'false'}).mobs;
  assert.equal(melee.casting,false);
});

test('Malformed attack labels cannot break the first combat warning or land an unseen hit',async()=>{
  const boot=require('./PlayHarness');
  for(const attack of [{toString:null},'Unknown',[]]){
    const {game}=await boot();
    game.spawn(0,['orc'],false);
    Object.assign(game.floor.foes[0][0],{x:game.p.x,y:game.p.y-1.5,mode:'chase',
      cd:0,wind:.01,duration:.58,attack,aim:Math.PI,yaw:Math.PI});
    game.s.combat={round:1};
    const raw=JSON.stringify(game.s);
    const h=await boot({localStorage:{getItem:key=>key.endsWith('book1.v2')?raw:null,setItem(){}}});
    const [orc]=h.game.floor.foes[0];
    assert.equal(orc.wind,0);
    h.frame();h.frame(75);
    assert.equal(orc.hits,0);
    assert.equal(orc.attack,'Slam');
    assert.ok(orc.wind>.8);
  }
});

for(const [attack,duration] of [['Slam',.91],['Sweep',.58],['Cast',.84],['Pounce',.52]]){
  test('Restored '+attack+' faces its committed direction before rendering',()=>{
    for(const yaw of [undefined,Math.PI]){
      const aim=-.73;
      const g=resume({attack,duration,aim,yaw,walking:true,moveForward:1,moveSide:0,travelled:2});
      const [m]=g.mobs;
      assert.equal(m.yaw,aim);
      assert.equal(m.walking,false);
      assert.equal(m.travelled,2);
      g.p.x+=.4;
      g.enemyStep(m,.05);
      assert.equal(m.yaw,aim);
      assert.equal(m.aim,aim);
      assert.equal(m.wind,.2);
    }
  });
}

test('Restored orc windups match the first visible mesh at both detail levels',()=>{
  const aim=-.73;
  for(const [attack,duration] of [['Slam',.91],['Sweep',.58],['Cast',.84],['Pounce',.52]]){
    const fields={attack,duration,aim,walking:false,yaw:aim};
    const [reference]=resume(fields).mobs;
    for(const low of [false,true])for(const quiet of [false,true]){
      // Copy the buffers before the renderer can reuse them for another pose.
      const mesh=m=>globalThis.MacarFigures.draw(m,0,0,quiet,m.yaw,low).map(part=>part.data.slice());
      const expected=mesh(reference);
      assert(expected[0].length>0);
      assert.notDeepEqual(mesh({...reference,yaw:aim+Math.PI}),expected);
      for(const yaw of [undefined,Math.PI]){
        const [actor]=resume({...fields,yaw,walking:true,moveForward:1,travelled:2}).mobs;
        assert.deepEqual(mesh(actor),expected,attack+' low='+low+' quiet='+quiet);
      }
    }
  }
});

for(const attack of ['Slam','Cast'])for(const hp of [0,-1]){
  test('A defeated foe cannot finish '+attack+' after reload at '+hp+' HP',()=>{
    const g=resume({hp,wind:.01,attack,duration:undefined});
    g.s.combat={round:1,initiative:10};
    g.roll=sides=>sides;
    const health=g.s.party[0].hp,kills=g.s.kills;
    g.tick(.02);
    assert.equal(g.s.party[0].hp,health);
    assert.equal(g.shots.length,0);
    assert.equal(g.s.kills,kills+1);
    assert.equal(g.floor.remains.length,1);
  });
}

test('A pending defeat leaves the first forward step clear',()=>{
  for(const hp of [0,12]){
    const g=resume({hp,wind:0});
    const [m]=g.mobs;
    m.x=g.p.x;m.y=g.p.y-.62;
    const y=g.p.y;
    g.slide(g.p,0,-.05,.29);
    assert.equal(g.p.y,hp?y:y-.05);
  }
});

for(const [aim,facesPlayer] of [[13e18,false],[2e18,true]]){
  test('Restored slam follows its visible heading at '+aim+' radians',()=>{
    const g=resume({aim}),[m]=g.mobs;
    const hp=g.s.party[0].hp;
    assert.equal(!!g.incoming(),facesPlayer);
    assert.equal(m.yaw,Math.atan2(Math.sin(aim),Math.cos(aim)));
    assert.equal(m.aim,m.yaw);
    g.roll=()=>20;
    g.enemyStep(m,.25);
    assert.equal(m.hits,1);
    assert.equal(g.s.party[0].hp<hp,facesPlayer);
  });
}

test('A restored enemy can turn on the first step after an oversized saved heading',()=>{
  const yaw=13e18;
  const g=resume({yaw,wind:0,aim:null}),[m]=g.mobs;
  const start=Math.atan2(Math.sin(yaw),Math.cos(yaw));
  g.enemyStep(m,.02);
  assert.ok(Math.abs(Math.abs(m.yaw-start)-.14)<1e-8);
  assert.equal(m.wind,0);
});
