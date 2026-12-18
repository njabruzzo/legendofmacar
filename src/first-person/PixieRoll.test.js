'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

for(const [first,second] of [[1,19],[1,2],[20,null]]){
  test('Pixie dust on a '+first+' with replacement '+second,async()=>{
    const {game:g,elements,frame}=await bootPlay();
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const m=g.mobs[0];
    Object.assign(m,{x:g.p.x,y:g.p.y-1.8,sx:g.p.x,sy:g.p.y-1.8,cd:100,hp:100,max:100,ac:18,stagger:1});
    g.s.flags.dust=true;
    g.alert(0);
    const rolls=[first,second];
    g.roll=n=>n===20?rolls.shift():1;
    g.strike();
    for(let i=0;i<6;i++)frame(50);
    const notice=elements.notice.innerHTML;
    assert.equal(g.s.combat.dust,second===null);
    if(second===null)assert.doesNotMatch(notice,/Pixie dust/);
    else{
      assert.ok(notice.includes('Pixie dust 1 → '+second),notice);
      assert.match(notice,second===19?/Riposte/:/Miss/);
      assert.equal(rolls.length,0);
    }
  });
}
