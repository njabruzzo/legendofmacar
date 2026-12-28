'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

function map(run){
  run.listeners.keydown({key:'m',code:'KeyM',preventDefault(){}});
  assert(run.elements.modal.open);
  return run.elements.modal.innerHTML;
}

for(const coarse of [false,true])test('Vein Cut guides mining after arrival until spent, touch='+coarse,async()=>{
  const db=new Map();
  const localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
  const run=await boot({coarse,localStorage}),g=run.game;
  const click=(cmd,arg)=>run.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd,arg}})}});
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  const ore=g.items.find(o=>o.act==='ore');
  const {ix,x,y}=ore;
  g.floor.visited.push(ix);
  const remote=map(run);
  assert.match(remote,/aria-label="Mark Vein Cut"/);
  assert.doesNotMatch(remote,/Mine the seam/);
  click('pin',String(ix));
  assert.equal(g.floor.pin,ix);
  Object.assign(g.p,{x,y:y-2.1,yaw:Math.PI});
  g.walk(.05,{forward:1});
  assert.equal(g.s.ix,ix);
  assert.equal(g.floor.pin,undefined);
  g.floor.searched.push(ix);
  Object.assign(g.p,{x:g.area.x,y:g.area.y,yaw:0});
  assert.match(map(run),/Mine the seam · 6 m southeast · behind right/);
  click('close');
  Object.assign(g.p,{x,y:y-2,yaw:Math.PI/2});
  assert.match(map(run),/Mine the seam · 2 m south · right/);
  click('close');
  g.s.combat={round:1};
  const guarded=map(run);
  assert.match(guarded,/Seam guarded · Clear the hall/);
  assert.doesNotMatch(guarded,/Mine the seam/);
  click('close');
  g.s.combat=null;
  g.p.yaw=Math.PI;
  assert.equal(g.nearby(),ore);
  const {starmetal,ironstone}=g.s.bag;
  g.command('use');
  function spent(view){
    const game=view.game;
    assert.equal(game.s.ix,ix);
    assert(game.items.some(o=>o.ix===ix&&o.act==='mined'));
    game.command('use');
    assert.equal(game.s.bag.starmetal,starmetal+3);
    assert.equal(game.s.bag.ironstone,ironstone+3);
    assert.doesNotMatch(map(view),/Mine the seam|Seam guarded/);
  }
  spent(run);
  click('close');
  run.listeners.pagehide({persisted:false});
  spent(await boot({coarse,localStorage}));
});
