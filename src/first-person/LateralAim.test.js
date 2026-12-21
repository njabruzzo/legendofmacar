'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const d of [2.5,5]){
  test('A sidestep changes aim without a camera turn at '+d+' m, touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.combat={round:1};
    Object.assign(g.p,{x:32,y:58,yaw:-.4,pitch:0});
    const foe=g.mobs[0];
    foe.mode='chase';
    function step(offset){
      const a=g.p.yaw+(d<3?.36:.35)+Math.atan2(.36,d)+offset;
      Object.assign(foe,{x:32+d*Math.sin(a),y:58-d*Math.cos(a)});
    }
    step(-.002);
    assert.ok(g.world.clear(g.p,foe));
    frame(90);
    const expected=d<3?'inrange':'hostile';
    assert.equal(elements.reticle.className,expected);
    step(.002);
    frame(8);
    assert.equal(g.encounterTarget(),null);
    assert.equal(elements.reticle.className,'');
    assert.match(elements.hint.innerHTML,d<3?/Strike/:/Turn right/);
    step(-.002);
    frame(8);
    assert.equal(g.encounterTarget(),foe);
    assert.equal(elements.reticle.className,expected);
  });
}
