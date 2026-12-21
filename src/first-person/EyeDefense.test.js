'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const open of [false,true]){
  test('Defend before attacking the Eye, open='+open+', touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    for(let n=2;n<=8;n++){g.floor.lever=true;g.command('travel',n);}
    const eye=g.tyrant;
    g.s.ix=eye.ix;
    g.mobs=[eye];
    Object.assign(g.p,{x:eye.x,y:eye.y+2,yaw:0});
    g.alert(eye.ix);
    g.tick=()=>{};
    g.setGaze(eye,open);
    const hint=()=>{frame(8);return elements.hint.innerHTML;};
    frame(80);
    assert.equal(g.suppressed,open);
    Object.assign(eye,{attack:'Bite',wind:.15,duration:.58,aim:Math.PI});
    assert.match(hint(),open?/Magic blocked · Block/:/Eye shut · Block/);
    g.timers.stun=.2;
    assert.match(hint(),/Guard broken · Dodge/);
    g.timers.stun=0;
    eye.wind=0;
    assert.match(hint(),open?/Strike or flank/:/Cast now/);
  });
}
