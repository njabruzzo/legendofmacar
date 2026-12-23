'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const crouch of [false,true]){
  test('Warren Shaman · look down at ribs before Disarm, touch='+coarse+', crouch='+crouch,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=21;
    const pile=g.area.props.find(o=>o.name==='Bones'),plate=g.area.trap;
    const face=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
    Object.assign(g.p,{x:45.31,y:35.10,pitch:-1.08});
    g.p.yaw=face(pile);
    assert(g.world.free(g.p.x,g.p.y,.32));
    assert(g.hostile(g.room));
    assert.equal(g.nearby()?.act,'trap');
    g.alert(21);
    assert.equal(g.nearby()?.act,'trap');
    for(const foe of g.floor.foes[21])foe.hp=0;
    g.cleanup();
    g.p.pitch=0;
    assert.equal(g.nearby()?.act,'trap');
    g.p.pitch=-.45;
    assert.equal(g.nearby()?.act,'trap');
    g.p.pitch=-1.08;
    frame(100);
    if(crouch)listeners.keydown({key:'c',preventDefault(){}});
    frame(100);
    assert.equal(g.sneak,crouch);
    const hp=g.s.party[0].hp;
    g.roll=()=>1;
    function use(cmd='use'){
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
      else listeners.keydown({key:'e',preventDefault(){}});
      frame(100);
    }
    assert.match(elements.prompt.innerHTML,/Examine bones/);
    use();
    assert(elements.modal.open);
    assert.equal(elements.modal.className,'remains');
    use('close');
    assert(!g.floor.traps[21]);
    assert.equal(g.s.party[0].hp,hp);
    g.p.yaw=face(plate);
    frame(100);
    assert.match(elements.prompt.innerHTML,/Disarm/);
    use();
    assert(g.floor.traps[21]);
    assert.equal(g.s.party[0].hp,hp-3);
  });
}
