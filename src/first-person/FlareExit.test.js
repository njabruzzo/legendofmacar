'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Flare traces an exit only when the player needs a route',async()=>{
  const {game:g,elements,frame}=await boot({coarse:true});
  g.tick=()=>{};
  const mark={x:g.p.x-.5,y:g.p.y,radius:2.5,remaining:.2,duration:1.6};
  Object.defineProperties(g,{emberFlare:{get:()=>mark},flareDanger:{get:()=>true}});
  g.p.yaw=0;
  g.p.stamina=22;
  let probes=0;
  const free=g.world.free;
  g.world.free=(x,y,r)=>{
    if(r===.29&&x>g.p.x&&y===g.p.y)probes++;
    return free(x,y,r);
  };
  const hint=()=>{probes=0;frame(80);return elements.hint.innerHTML;};
  g.timers.shield=1;
  assert.match(hint(),/Shield holds/);
  assert.equal(probes,0);
  g.timers.shield=0;
  assert.match(hint(),/Dodge now/);
  assert.equal(probes,0);
  g.p.stamina=21;
  assert.match(hint(),/→ Leave ring/);
  assert.ok(probes>0);
  g.timers.evade=.25;
  assert.match(hint(),/Dodging/);
  assert.equal(probes,0);
});
