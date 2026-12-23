'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [ix,patrol,x,y,yaw,pitch,stone,title] of [
  [0,3,13.498589751231455,61.646180822112143,4.852015320544236,-.34636013741902216,'pillar','Broken pillar'],
  [7,8,50.27325931570765,66.19737628870544,1.710422666954443,-.10836048658117,'stone','Crystal trail']
])for(const coarse of [false,true])
test(title+' beside a distant patrol, touch='+coarse,async()=>{
  const {game:g,frame,elements:{prompt,modal},listeners:l}=await boot({coarse});
  g.rng=()=>.5;
  g.floor.lever=true;g.travel(2);
  g.s.ix=ix;
  Object.assign(g.p,{x,y,yaw,pitch});
  assert(g.world.free(x,y,.29));
  if(ix===7){
    assert(g.hostile(g.room));
    assert.equal(g.approach()?.ix,patrol);
    assert.equal(g.nearby(),null);
    g.passUnseen(ix);
  }
  g.p.yaw=yaw-.28;
  assert.equal(g.approach()?.ix,patrol);
  assert.equal(g.nearby(),null);
  g.p.yaw=yaw;
  g.p.pitch=.15;
  assert.equal(g.approach()?.ix,patrol);
  assert.equal(g.nearby(),null);
  g.p.pitch=pitch;
  frame(16);
  assert.equal(g.approach()?.ix,patrol);
  assert.match(prompt.innerHTML,new RegExp('data-cmd="use"[^>]*aria-label="Sound the '+stone+'".*>Sound<'));
  assert.match(prompt.innerHTML,/data-cmd="approach".*>Approach</);
  const click=cmd=>l.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  function press(cmd,key){
    if(coarse)return click(cmd);
    l.keydown({key,preventDefault(){}});
    l.keyup({key});
  }
  const bag=JSON.stringify(g.s.bag);
  press('use','e');
  assert(modal.open&&!g.s.combat);
  assert.match(modal.innerHTML,new RegExp(title+' · Floor II'));
  assert.equal(g.fx.stone.kind,ix===0?'supplies':'dig');
  click('close');
  frame(16);
  press('approach','b');
  assert(modal.open&&!g.s.combat);
  assert.match(modal.innerHTML,new RegExp('data-cmd="check" data-arg="'+patrol+'"'));
  assert(!g.floor.searched.includes(ix));
  assert.equal(JSON.stringify(g.s.bag),bag);
});

test('Behind Macar can sound the raised fork independently of the shaft',async()=>{
  const {game:g,frame,listeners:l,elements:{modal}}=await boot();
  g.floor.lever=true;g.travel(2);
  g.s.ix=0;
  Object.assign(g.p,{x:13.498589751231455,y:61.646180822112143,yaw:4.552015320544236,pitch:0});
  frame(16);
  const press=key=>{l.keydown({key,preventDefault(){}});l.keyup({key});};
  press('o');
  assert(g.behindMacar&&g.rearViewClear(g.behindCamera()));
  assert.equal(g.approach()?.ix,3);
  assert.equal(g.nearby()?.label,'Sound the pillar');
  g.p.pitch=.06;
  assert(g.rearViewClear(g.behindCamera()));
  assert.equal(g.approach()?.ix,3);
  assert.equal(g.nearby(),null);
  g.p.pitch=0;
  press('e');
  assert(modal.open&&g.fx.stone.pillar);
});
