'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const act of ['tooth','ritual','smash']){
  test('At 2.55 m a visible barrel does not trigger '+act+' behind Macar',async()=>{
    const {game:g,frame,listeners,elements}=await boot();
    const n=act==='tooth'?2:10,ix=n===2?23:2;
    for(let i=2;i<=n;i++){g.floor.lever=true;g.travel(i);}
    if(n===10){
      g.s.found.push('holy_hammer','holy_anvil');
      g.addGear('holy_hammer');
    }
    g.s.ix=ix;
    g.alert(ix);
    for(const m of g.floor.foes[ix])m.hp=0;
    g.cleanup();
    const rear=g.items.find(o=>o.ix===ix&&o.act===(n===2?'tooth':'ritual'));
    const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.h>1);
    const yaw=Math.asin(.4);
    const pose=d=>Object.assign(g.p,{x:barrel.x-d*Math.sin(yaw),y:barrel.y+d*Math.cos(yaw),yaw,pitch:-.35});
    const faceRear=()=>{g.p.yaw=Math.atan2(rear.x-g.p.x,g.p.y-rear.y);};
    const use=()=>{frame(100);listeners.keydown({key:'e',preventDefault(){}});listeners.keyup({key:'e'});};
    pose(2.55);
    assert(g.world.free(g.p.x,g.p.y,.29));
    assert(Math.hypot(g.p.x-rear.x,g.p.y-rear.y)<.96);
    faceRear();
    assert(Math.cos(g.p.yaw-yaw)<0);
    if(act==='smash')use();
    assert.equal(g.nearby()?.act,act);
    g.p.yaw=yaw+.2;
    assert.equal(g.nearby()?.act,act);
    g.p.yaw=yaw;
    assert(!g.canReachProp(barrel));
    const set=g.s.flags.set,gold=g.s.bag.gp,teeth=g.altarTeeth,xp=g.s.xp;
    use();
    assert.equal(g.s.bag.gp,gold);
    assert.equal(g.s.flags.set,set);
    assert.equal(g.altarTeeth,teeth);
    assert.equal(g.s.smashes,0);
    assert.equal(g.s.xp,xp);
    assert(!g.floor.searched.includes(ix));
    assert.match(elements.hint.innerHTML+' '+elements.prompt.innerHTML,/closer|approach/i);
    pose(2.35);
    assert(g.world.free(g.p.x,g.p.y,.29));
    assert.equal(g.nearby()?.act,'barrel');
    use();
    assert(g.floor.searched.includes(ix));
    faceRear();
    assert.equal(g.nearby()?.act,act);
    use();
    if(n===2)assert(g.s.found.includes(g.data.quest.id));
    else assert.equal(g.altarTeeth,act==='smash'?6:7);
  });
}
