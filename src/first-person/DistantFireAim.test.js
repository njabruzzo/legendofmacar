'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,ix,x,y,act,forward=false,side=1] of [
  [2,2,32.82,52.78,'panel'],
  [2,2,32.8,52.6,'panel',true,-1],
  [6,5,31.8,38,'trap',true,-1],
  [6,9,48.5,21.03,'trap',true,-1],
  [9,6,.6,20.87,'trap',true,-1],
  [10,5,0,21.75,'trap',true,-1],
  [6,9,47.80,19.35,'trap',true],
  [6,9,48.21,20.17,'trap'],
  [10,5,-.12,19.93,'trap']
])for(const coarse of [false,true])test('Floor '+floor+' room '+ix+' · distant fire leaves '+(forward?'forward ':'rear ')+act+' alone, touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements:{hint,prompt}}=await boot({coarse});
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=ix;
  for(const foe of g.floor.foes[ix]||[])foe.hp=0;
  g.cleanup();
  const rear=g.items.find(o=>o.ix===ix&&o.act===act);
  const bowl=g.area.props.find(o=>o.brazier&&(o.x-g.area.x)*side>0);
  const bearing=o=>Math.atan2(o.x-x,y-o.y);
  const use=()=>{
    listeners.keydown({key:'e',preventDefault(){}});
    listeners.keyup({key:'e'});
    frame(100);
  };
  g.s.focus=1;
  Object.assign(g.p,{x,y,yaw:bearing(bowl),pitch:-.12});
  frame(100);
  assert(g.world.free(x,y,.33));
  assert.equal(Math.cos(bearing(rear)-g.p.yaw)>0,forward);
  assert(g.aimedDistantProp(bowl));
  assert.equal(g.approach(),null);
  const hp=g.s.party[0].hp;
  const used=()=>!!(act==='trap'?g.floor.traps[ix]:g.floor.open[ix]);
  g.roll=()=>1;
  use();
  assert.equal(g.s.party[0].hp,hp);
  assert(!used());
  assert.equal(g.s.focus,1);
  assert.match(hint.innerHTML,/Move closer to restore a rune/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  g.s.focus=3;
  assert.equal(g.nearby()?.act,act);
  g.s.focus=1;
  g.p.pitch=0;
  assert.equal(g.nearby()?.act,act);
  g.p.pitch=-.12;
  g.p.yaw=bearing(rear);
  frame(100);
  assert.equal(g.nearby()?.act,act);
  g.roll=()=>20;
  use();
  assert(used());
  assert.equal(g.s.party[0].hp,hp);
});
