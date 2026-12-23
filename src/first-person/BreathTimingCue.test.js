'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const late of [false,true]){
  test('Stationary dragon dodge, touch='+coarse+', wait for cue='+late,async()=>{
    const {game:g,elements,frame,listeners,document}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
    g.rng=()=>.5;
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=3;
    Object.assign(g.p,{x:32,y:5,yaw:0});
    g.guidance();
    g.tick(.02);
    frame(16);
    const hp=g.s.party[0].hp;
    const hint=()=>elements.hint.innerHTML;
    assert.match(hint(),/Dragon fire · Sidestep or dodge late/);
    if(late){
      for(let i=0;i<100&&!/Dodge now/.test(hint());i++)frame(16);
      assert.match(hint(),/Dragon fire · Dodge now/);
    }
    assert.ok(g.breathDanger);
    g.p.stamina=22;
    if(coarse){
      const button={dataset:{cmd:'dodge'}},target={closest:()=>button};
      document.elementFromPoint=()=>target;
      for(const type of ['pointerdown','pointerup'])listeners[type]({type,pointerId:2,pointerType:'touch',
        isPrimary:false,button:0,clientX:700,clientY:250,target});
    }else listeners.keydown({key:' ',preventDefault(){}});
    assert.equal(g.p.stamina,0);
    for(let i=0;i<100&&g.dragonBreath;i++)frame(16);
    assert.ok(g.dragonImpact);
    if(late)assert.equal(g.s.party[0].hp,hp);
    else assert.ok(g.s.party[0].hp<hp);
  });
}
