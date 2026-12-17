'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function approach(){
  const data=new Map(),localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const {game:g,elements,frame,listeners}=await boot({localStorage});
  for(let n=2;n<=4;n++){g.floor.lever=true;g.command('travel',n);}
  const shaman=g.mobs.find(m=>m.key==='orcShaman');
  g.s.ix=shaman.ix;
  Object.assign(g.p,{x:shaman.x+2.2,y:shaman.y,yaw:-Math.PI/2});
  assert.ok(g.world.free(g.p.x,g.p.y));
  assert.ok(g.world.free(g.p.x,g.p.y));
  assert.equal(g.aim(14),shaman);
  g.rng=()=>.45;
  const cast=()=>listeners.keydown({key:'q',preventDefault(){}});
  return {g,elements,frame,cast,localStorage};
}
const cry=/Keep him off the shaman/;
const response=/Where’s my blessing/;

test('The Chief gives away his shaman once and the reply preserves combat feedback',async()=>{
  const {g,elements,frame,cast,localStorage}=await approach();
  frame(100);frame(100);
  assert.match(elements.notice.innerHTML,cry);
  assert.match(elements.notice.innerHTML,/Initiative/);
  assert.ok(!elements.modal?.open);
  cast();
  assert.match(elements.notice.innerHTML,response);
  assert.match(elements.notice.innerHTML,/Rune strike/);
  const restored=await boot({localStorage});
  restored.frame(100);restored.frame(100);
  for(const line of [cry,response]){
    assert.equal(g.s.log.filter(t=>line.test(t)).length,1);
    assert.equal(restored.game.s.log.filter(t=>line.test(t)).length,1);
    assert.doesNotMatch(restored.elements.notice?.innerHTML||'',line);
  }
});

test('An opening interrupt skips the order to guard the shaman',async()=>{
  const {g,elements,cast}=await approach();
  cast();
  assert.match(elements.notice.innerHTML,response);
  assert.doesNotMatch(elements.notice.innerHTML,cry);
  assert.ok(!g.s.log.some(t=>cry.test(t)));
});

test('A Chief felled by the opening strike has no reply',async()=>{
  const {g,elements,cast}=await approach();
  const chief=g.chief;
  Object.assign(g.p,{x:chief.x,y:chief.y-2.2,yaw:Math.PI});
  assert.ok(g.world.free(g.p.x,g.p.y));
  assert.equal(g.aim(14),chief);
  chief.hp=1;
  cast();
  assert.ok(g.fx.blessBroken);
  assert.ok(g.floor.boss);
  for(const line of [cry,response])assert.doesNotMatch(elements.notice.innerHTML,line);
});
