'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])for(const pinned of [true,false]){
  test('Pordum’s directions follow the active compass, touch='+coarse+', pinned='+pinned,async()=>{
    const {game:g,frame,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    if(pinned)g.command('pin',1);
    frame();
    click('use');
    for(let i=0;i<34&&!elements.modal.open;i++)frame();
    assert(elements.modal.open);
    click('ring','kin');
    assert.equal(g.s.flags.ring,'kin');
    assert.match(elements.hint.innerHTML,/Split stone unlocked/);
    const description=()=>elements.hint.innerHTML.match(/aria-description="([^"]+)"/)?.[1];
    const controls=coarse?'Menu → Gather company':'X · Gather kin';
    assert.match(elements.hint.innerHTML,/aria-label="Dismiss Pordum’s directions"/);
    if(pinned){
      assert.ok(description()?.includes('Compass follows your map pin.'));
      assert.match(elements.hint.innerHTML,/map pin/);
      assert.doesNotMatch(elements.hint.innerHTML,/Fendur/);
      assert.equal(g.floor.pin,1);
      g.command('pin',1);
      frame(80);
    }
    assert.equal(description(),'Split stone unlocked. '+(coarse?'Spells':'R · Spells')+
      '. Follow the compass diamond to Fendur. '+controls);
    assert.equal(g.guide.name,'Fendur');
    assert.match(elements.hint.innerHTML,/compass diamond to Fendur/);
    assert.doesNotMatch(elements.hint.innerHTML,/map pin/);
  });
}

for(const coarse of [true,false])test('Awakening directions respect a different aimed brother, touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements}=await boot({coarse});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  frame();click('use');
  for(let i=0;i<34&&!elements.modal.open;i++)frame();
  click('close');
  const body=g.items.find(a=>a.act==='talpor');
  const initial=g.p.yaw;
  g.p.yaw=Math.atan2(body.x-g.p.x,g.p.y-body.y);
  frame(80);
  assert.equal(g.guide.name,'Fendur');
  assert.equal(g.nearby(),null);
  assert.match(elements.hint.innerHTML,/Split stone unlocked/);
  assert.match(elements.hint.innerHTML,/aria-description="[^"]*Move closer to Talpor/);
  assert.doesNotMatch(elements.hint.innerHTML,/Fendur|kin-approach/);
  const start={x:g.p.x,y:g.p.y};
  g.p.x=body.x-2*Math.sin(g.p.yaw);
  g.p.y=body.y+2*Math.cos(g.p.yaw);
  frame(80);
  assert.match(elements.prompt.innerHTML,/Awaken Talpor/);
  assert.match(elements.hint.innerHTML,/Talpor is within reach/);
  assert.doesNotMatch(elements.hint.innerHTML,/Fendur|Move closer/);
  // A small turn leaves Talpor usable outside the narrow aiming cone.
  g.face(.16);
  frame(80);
  assert.equal(g.nearby()?.act,'talpor');
  assert.match(elements.prompt.innerHTML,/Awaken Talpor/);
  assert.match(elements.hint.innerHTML,/aria-description="[^"]*Talpor is within reach/);
  assert.match(elements.hint.innerHTML,/<br>Talpor is within reach/);
  assert.doesNotMatch(elements.hint.innerHTML,/Fendur/);
  g.command('pin',1);
  frame(80);
  assert.match(elements.prompt.innerHTML,/Awaken Talpor/);
  assert.match(elements.hint.innerHTML,/<br>Talpor is within reach\. Compass follows your map pin\./);
  assert.match(elements.hint.innerHTML,/aria-description="[^"]*Talpor is within reach\. Compass follows your map pin\./);
  assert.doesNotMatch(elements.hint.innerHTML,/Follow the compass diamond next/);
  g.command('pin',1);
  Object.assign(g.p,start);
  g.p.yaw=initial;
  frame(80);
  assert.match(elements.hint.innerHTML,/compass diamond to Fendur/);
});
