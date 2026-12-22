'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const {fresh}=require('./Underworld.test');

// Capture the shared geometry before rasterization, as in DigView.
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},
  drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
let batches;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:require('./Underworld'),
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){batches=Object.fromEntries(groups.map(g=>[g.key,g.data]));}})
};
const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
load('Models');load('Stonework');
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
load('View');env.MacarView.prepare();

function approach(g,site){
  g.s.ix=site.ix;
  for(const m of g.mobs)m.hp=0;
  g.cleanup();
  Object.assign(g.p,{x:site.x,y:site.y+2,yaw:0,pitch:-.3});
  return function sample(onlyAltar=false){
    const items=g.items.filter(a=>a.ix===site.ix&&(!onlyAltar||a.act==='emptyAltar'));
    env.MacarView.render({s:g.s,p:g.p,world:g.world,area:g.area,room:g.room,eyeZ:g.eyeZ,
      time:1,bob:0,pace:0,timers:g.timers,company:[],items,mobs:[],shots:[]},true);
    return batches;
  };
}

function checkSpent(g,site,sample,before){
  const rewards=()=>({xp:g.s.xp,bag:g.s.bag,found:g.s.found,altar:g.s.altar,
    bronze:g.s.flags.bronze,looted:g.floor.looted});
  const taken=structuredClone(rewards());
  for(const reload of [false,true]){
    if(reload){
      g.s=JSON.parse(JSON.stringify(g.s));
      g.reload();
    }
    const spent=g.items.filter(o=>o.ix===site.ix&&o.act==='emptyAltar');
    assert.equal(spent.length,1);
    assert(spent[0].spent&&!spent[0].art);
    assert(!g.items.some(o=>o.ix===site.ix&&['crown','tooth','bronze'].includes(o.act)));
    assert.notEqual(g.nearby()?.act,'emptyAltar');
    // Isolate the altar so unrelated room glints cannot mask a relic pulse.
    const empty=sample(true);
    assert(empty.altar&&!empty.glare&&!empty.crown&&!empty.tooth);
    assert.equal(empty.altar.length,before.altar.length);
    for(let i=0;i<empty.altar.length;i+=8){
      assert.deepEqual(empty.altar.slice(i,i+5),before.altar.slice(i,i+5),'Retain position and UVs');
      for(let j=i+5;j<i+8;j++)assert(empty.altar[j]>0&&empty.altar[j]<before.altar[j],'Dim every colour channel');
    }
    g.command('use');
    assert.deepEqual(rewards(),taken,'Use cannot repeat the reward or charge another coin');
  }
}

for(const choice of ['wear','break']){
  test('The chapel swaps the crown for a tooth on the same altar after '+choice,()=>{
    const g=fresh(),site=g.items.find(a=>a.act==='crown');
    const sample=approach(g,site);
    const locked=sample();
    assert.ok(locked.altar&&locked.crown&&!locked.tooth,'Only the crown sits on the altar');
    g.command('use');
    assert.equal(g.fx.panel,'crown');
    g.command('crown',choice);
    const open=sample();
    assert.deepEqual(open.altar,locked.altar,'The altar stays in place');
    assert.ok(open.tooth&&!open.crown,'The tooth replaces the crown');
    assert.equal(g.nearby().act,'tooth');
    const gold=choice==='wear'?0:1;
    g.s.bag.gp=gold;
    const xp=g.s.xp;
    g.command('use');
    assert.ok(g.s.found.includes(g.data.quest.id));
    assert.equal(g.s.bag.gp,0);
    assert.equal(g.s.xp,xp+500);
    const message=g.s.log.find(line=>line.includes('stone jaw snaps, then hangs open'));
    assert(message&&g.message.includes(message));
    if(gold)assert.match(message,/coin in your purse turns to dust/);
    else assert.match(message,/purse is empty/);
    checkSpent(g,site,sample,open);
    const empty=sample();
    assert.ok(!empty.tooth&&!empty.crown,'No relic remains after pickup');
  });
}

test('The bronze tooth on floor II is a trade good and gives no ritual credit',()=>{
  const g=fresh();
  g.floor.lever=true;
  g.command('travel',2);
  const site=g.items.find(a=>a.act==='bronze');
  const sample=approach(g,site);
  assert.equal(g.nearby()?.act,'bronze');
  const before=sample();
  assert.ok(before.altar&&before.tooth&&!before.crown,'The bronze tooth sits on the altar without a crown');
  // Stonework stores RGB after the position and UV of each vertex.
  const [red,green,blue]=before.tooth.slice(5,8);
  assert.ok(red>green&&green>blue,'The tooth has a warm bronze tint');
  const carried=g.carriedTeeth,altar=g.altarTeeth;
  g.command('use');
  assert.equal(g.s.flags.bronze,true);
  assert.equal(g.carriedTeeth,carried);
  assert.equal(g.altarTeeth,altar);
  assert.ok(g.unclaimedTooth,'The real tooth remains unclaimed');
  assert.ok(!g.items.some(a=>a.act==='bronze'));
  checkSpent(g,site,sample,before);
  const empty=sample();
  assert.ok(!empty.tooth&&!empty.crown,'No relic remains after pickup');
});

test('The ordinary electrum tooth leaves a spent altar after reload',()=>{
  const g=fresh();
  g.floor.lever=true;
  g.command('travel',2);
  const site=g.items.find(a=>a.act==='tooth');
  const sample=approach(g,site);
  const before=sample();
  assert(before.altar&&before.tooth&&before.glare);
  assert.equal(g.nearby()?.act,'tooth');
  g.s.bag.gp=3;
  const xp=g.s.xp;
  g.command('use');
  assert(g.s.found.includes(g.data.quest.id));
  assert.equal(g.s.bag.gp,2);
  assert.equal(g.s.xp,xp+500);
  checkSpent(g,site,sample,before);
});
