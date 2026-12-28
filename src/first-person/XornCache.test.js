'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Floor VII crystal follows mining, Xorn West survives reload and pays once, touch='+coarse,async()=>{
  const db=new Map();
  const localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
  let run=await boot({coarse,localStorage}),g=run.game;
  const click=cmd=>run.listeners.click({detail:coarse?1:0,target:{closest:()=>({dataset:{cmd}})}});
  function map(){
    click('map');
    assert(run.elements.modal.open);
    const html=run.elements.modal.innerHTML;
    click('close');
    return html;
  }
  async function reload(){
    run.listeners.pagehide({persisted:false});
    run=await boot({coarse,localStorage});
    g=run.game;
    assert.equal(g.s.n,7);
    assert.equal(g.s.ix,dig.ix);
  }
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  const dig=g.items.find(o=>o.act==='dig'),ore=g.items.find(o=>o.act==='ore');

  for(const m of g.mobs)if(m.ix===dig.ix)m.hp=0;
  g.cleanup();
  g.floor.visited.push(dig.ix,ore.ix);
  const c=g.world.areas[dig.ix].crystals[0];
  function sound(){
    g.s.ix=dig.ix;
    Object.assign(g.p,{x:c.x+1.45,y:c.y,yaw:-Math.PI/2,pitch:-.42});
    run.frame(100);
    assert.equal(g.nearby()?.act,'stone');
    click('use');
    const html=run.elements.modal.innerHTML;
    click('close');
    return html;
  }
  const clue=/Xorn West · (?:Dig|Clear rubble|Unearth cache)/;
  assert.match(sound(),/Vein Cut/);
  assert.doesNotMatch(map(),clue);
  g.s.ix=ore.ix;
  Object.assign(g.p,{x:ore.x,y:ore.y-2,yaw:Math.PI,pitch:0});
  run.frame(100);
  assert.equal(g.nearby()?.act,'ore');
  const metal=g.s.bag.starmetal;
  click('use');
  assert.equal(g.s.bag.starmetal,metal+3);
  const cache=sound();
  function checkHint(html,step,label){
    assert.match(html,/mound of loose earth · 7 m southeast · behind left/);
    assert(html.includes('Step '+step+'/3 · '+label));
  }
  checkHint(cache,1,'Dig loose earth');
  assert.match(cache,/hollow knock/);
  assert.match(cache,/Xorn West/);
  assert.match(map(),/Xorn West · Dig loose earth · 0\/3 · 7 m southeast · behind left/);
  const faceMound=()=>Object.assign(g.p,{x:dig.x,y:dig.y+1.4,yaw:0,pitch:-.62});
  faceMound();
  run.frame(100);
  assert.equal(g.nearby()?.act,'dig');
  const {gp,ironstone}=g.s.bag;
  click('use');
  const first=/Xorn West · Clear rubble · 1\/3 · 2 m north · ahead/;
  assert.match(map(),first);
  checkHint(sound(),2,'Clear rubble');
  faceMound();
  run.frame(100);
  await reload();
  assert.equal(g.floor.dig,1);
  assert.match(map(),first);
  assert.equal(g.nearby()?.act,'dig');

  checkHint(sound(),2,'Clear rubble');
  faceMound();
  run.frame(100);

  // A pursuing foe from another hall can still interrupt excavation.
  const foe=g.mobs.find(m=>m.hp>0&&m.ix!==dig.ix);
  const mode=foe.mode;
  foe.mode='chase';
  g.s.combat={round:1};
  assert.match(map(),/Xorn West · Dig 1\/3 · Lose your pursuers first/);
  click('use');
  assert.match(run.elements.notice.innerHTML,/Lose your pursuers first/);
  assert.equal(g.floor.dig,1);
  foe.mode=mode;
  g.s.combat=null;
  run.frame(100);
  click('use');
  assert.match(map(),/Xorn West · Unearth cache · 2\/3/);
  checkHint(sound(),3,'Unearth cache');
  faceMound();
  run.frame(100);
  assert.equal(g.s.bag.gp,gp);
  assert.equal(g.s.bag.ironstone,ironstone);
  click('use');
  function paid(){
    assert.equal(g.floor.dig,3);
    assert.equal(g.s.bag.gp,gp+12);
    assert.equal(g.s.bag.ironstone,ironstone+1);
    assert(!g.floor.searched.includes(dig.ix));
    assert.doesNotMatch(map(),clue);
  }
  paid();
  run.frame(100);
  click('use');
  paid();
  await reload();
  click('use');
  paid();
  assert.doesNotMatch(sound(),/hollow knock|Mine the seam|Step [123]\/3/);
  paid();
});
