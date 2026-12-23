'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('The knock follows the exposed oak face, touch='+coarse,async()=>{
  const {game:g,frame,elements:{hint,prompt},listeners}=await boot({coarse});
  const cue=/Move closer to knock on the beam/;
  g.pace=3;
  // Stonework's diagonal runs from (-1.29,2.75) to (.66,.37) on the south wall.
  function aim(x,y,offset=0){
    const height=2.75-(x-g.area.x+1.29)*2.38/1.95+offset;
    const pitch=Math.atan2(g.area.z+height-g.eyeZ,g.area.y+g.area.size-.14-y);
    assert(g.world.free(x,y,.33));
    Object.assign(g.p,{x,y,yaw:Math.PI,pitch});
    frame(100);
  }
  for(const y of [66.71,68.35]){
    aim(30.90,y,-.5);
    assert.doesNotMatch(hint.innerHTML,cue);
    assert.equal(g.nearby(),null);
  }
  aim(30.90,66.71);
  assert.match(hint.innerHTML,cue);
  assert.equal(g.nearby(),null);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);

  for(const [x,y] of [[30.90,68.35],[32.50,69.06]]){
    aim(x,y);
    assert.match(prompt.innerHTML,/Knock on the beam/);
    assert.doesNotMatch(hint.innerHTML,cue);
    g.message='';
    const saved=JSON.stringify(g.s);
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else listeners.keydown({key:'e',preventDefault(){}});
    assert.match(g.message,/Two quick knocks.*awaken Pordum/);
    assert.equal(JSON.stringify(g.s),saved);
  }
});

for(const sneak of [false,true])test('The knock follows the rear reticle and its downward fallback, crouched='+sneak,async()=>{
  const {game:g}=await boot();
  g.sneak=sneak;
  // Ten percent along the beam, outside the assisted cone.
  const high=g.area.z+2.512;
  Object.assign(g.p,{x:30.905,y:68.35,yaw:Math.PI,pitch:Math.atan2(high-g.eyeZ,1.36)});
  assert.equal(g.nearby()?.act,'beam');
  g.behindMacar=true;
  assert.equal(g.nearby(),null,'The same first-person pitch looks above the timber');
  // The two sightlines meet 3.5 metres ahead of Macar.
  const rear=g.behindCamera();
  const aim=rear.z+(high-rear.z)*(rear.distance+3.5)/(rear.distance+1.36);
  g.p.pitch=Math.atan2(aim-g.eyeZ,3.5);
  assert(g.rearViewClear(g.behindCamera()));
  assert.equal(g.nearby()?.act,'beam');

  // At the low end the helmet would obscure the beam, so aim from eye level.
  Object.assign(g.p,{x:32.465,y:69.06,pitch:Math.atan2(g.area.z+.608-g.eyeZ,.65)});
  assert(!g.rearViewClear(g.behindCamera()));
  assert.equal(g.nearby()?.act,'beam');
});
