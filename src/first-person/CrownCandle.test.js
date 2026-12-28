'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Chapel · face the distant flames without examining the crown, touch='+coarse,async()=>{
  const {game:g,frame,elements:{hint,prompt,modal},listeners:l}=await boot({coarse});
  function use(){
    if(coarse)l.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else{
      l.keydown({key:'e',preventDefault(){}});
      l.keyup({key:'e'});
    }
    frame(100);
  }
  const crown=g.items.find(o=>o.act==='crown');
  g.s.ix=crown.ix;
  g.alert(crown.ix);
  const stand=g.area.props.find(o=>o.name==='Candelabrum_tall');
  const x=32.4,y=-1.2,yaw=Math.atan2(stand.x-x,y-stand.y);
  Object.assign(g.p,{x,y,yaw,pitch:-.2});
  assert(g.world.free(x,y,.33)&&g.aimedDistantProp(stand,6));
  g.command('use');
  assert.match(g.message,/guarded/);
  for(const foe of g.mobs)foe.hp=0;
  g.cleanup();
  frame(100);
  assert.equal(g.nearby(),null);
  assert.match(hint.innerHTML,/Move closer to read the flames/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  use();
  assert(!modal.open&&!g.fx.candle);
  assert.equal(g.active(),'crown');

  g.p.pitch=0;
  assert.equal(g.nearby()?.act,'crown');
  g.p.pitch=-.2;
  g.p.yaw=Math.atan2(crown.x-x,y-crown.y);
  frame(100);
  assert.match(prompt.innerHTML,/Examine the crown/);

  Object.assign(g.p,{x:stand.x-2.3*Math.sin(yaw),y:stand.y+2.3*Math.cos(yaw),yaw});
  assert(g.world.free(g.p.x,g.p.y,.33));
  frame(100);
  assert.match(prompt.innerHTML,/Read the flames/);
  use();
  assert(modal.open&&g.fx.candle);
  assert.equal(g.s.flags.crownChoice,undefined);
});
