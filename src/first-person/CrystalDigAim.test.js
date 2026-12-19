'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const floor of [2,4,8])for(const coarse of [false,true]){
  test('Face a crystal, then turn back to dig on floor '+floor+', touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const mound=g.items.find(item=>item.act==='dig');
    g.s.ix=mound.ix;
    const crystal=g.area.crystals[1],x=mound.x+.85,y=mound.y+.32;
    const bearing=target=>Math.atan2(target.x-x,y-target.y);
    const look=yaw=>{g.p.yaw=yaw;frame(100);};
    const tap=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const use=()=>coarse?tap('use'):listeners.keydown({key:'e',preventDefault(){}});
    Object.assign(g.p,{x,y,pitch:-.35});
    assert(g.world.free(x,y,.29));
    assert(Math.cos(bearing(mound)-bearing(crystal))<0);
    look(bearing(crystal));
    assert(g.canReachProp(crystal));
    assert(g.hostile(g.room));
    assert.match(elements.hint.innerHTML,/Guarded/);
    const before=g.floor.dig;
    g.command('use');
    assert.match(g.message,/guarded/);
    assert(!g.fx.stone);
    assert.equal(g.floor.dig,before);

    g.alert(mound.ix);
    for(const foe of g.floor.foes[mound.ix])foe.hp=0;
    g.cleanup();
    assert(!g.s.combat&&!g.hostile(g.room));
    look(bearing(crystal)+.2);
    assert.equal(g.nearby()?.act,'dig','Keep the nearby mound when looking off target');
    look(bearing(crystal));
    assert.equal(g.nearby()?.act,'stone');
    assert.match(elements.prompt.innerHTML,/Sound the stone/);
    use();
    assert(elements.modal.open);
    assert.match(elements.modal.innerHTML,/mound of loose earth/);
    assert.equal(g.floor.dig,before);

    if(coarse)tap('close');else use();
    assert(!elements.modal.open);
    look(bearing(mound));
    assert.match(elements.prompt.innerHTML,/Dig loose earth/);
    use();
    assert.equal(g.floor.dig,1);
  });
}
