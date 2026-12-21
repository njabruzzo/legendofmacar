'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const [innerWidth,innerHeight] of [[640,320],[844,390],[390,844],[1280,720]]){
  test('Opening swing keeps Use available at '+innerWidth+'x'+innerHeight+', touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse,audio:{innerWidth,innerHeight}});
    frame(90);
    const controls=elements.hint.innerHTML;
    assert.match(controls,/Left thumb|WASD/);
    g.command('attack');
    for(let i=0;i<4;i++)frame(70);
    assert.ok(g.timers.swing>0);
    assert.equal(elements.hint.innerHTML,innerHeight<innerWidth&&innerHeight<=580?'':controls);
    assert.match(elements.prompt.innerHTML,/Awaken Pordum/);
    for(let i=0;i<6;i++)frame(70);
    assert.equal(elements.hint.innerHTML,controls);
  });
}
