'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const solo of [true,false]){
  test('Dragon damage retains its recipients through a split frame, solo='+solo,async()=>{
    const {game:g,elements,frame}=await boot();
    g.rng=()=>.5;
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=3;
    // Stand west of centre so Orbo advances through the breath lane.
    Object.assign(g.p,{x:30,y:4.5,yaw:0});
    g.guidance();
    const macar=g.s.party[0],orbo=g.s.party[3],hp=macar.hp;
    if(!solo)Object.assign(orbo,{up:true,hp:1});
    frame(100);
    // At 144 Hz impact falls inside a step. The remainder removes Orbo
    // from the formation before the HUD reads the combined loss.
    for(let i=0;i<288&&!g.dragonImpact;i++)frame(1000/144);
    assert(g.fx.breathImpact);
    assert.equal(hp-macar.hp,33);
    if(!solo)assert.equal(orbo.hp,0);
    assert.equal(g.company.length,0);
    assert.match(elements.notice.innerHTML,solo?/>−33 HP</:/>Party total −34 HP</);
  });
}
