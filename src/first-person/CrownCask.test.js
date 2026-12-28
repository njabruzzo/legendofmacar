'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const pose of [
  {x:33.211,y:-1.282,yaw:.393,pitch:-.23},
  {x:33.6,y:-.7,yaw:.26,pitch:-.21}
]){
  test('Chapel · aiming at distant supplies leaves the crown behind Macar, x='+pose.x+', touch='+coarse,async()=>{
    const {game:g,frame,elements:{hint,prompt,modal},listeners:l}=await boot({coarse});
    function use(){
      if(coarse)l.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else{
        l.keydown({key:'e',preventDefault(){}});
        l.keyup({key:'e'});
      }
      frame(100);
    }
    const crown=g.items.find(o=>o.act==='crown');
    g.s.ix=crown.ix;
    g.alert(crown.ix);
    Object.assign(g.p,pose);
    assert(g.world.free(pose.x,pose.y,.33));
    g.command('use');
    assert.match(g.message,/guarded/);
    for(const foe of g.mobs)foe.hp=0;
    g.cleanup();
    frame(100);
    assert.equal(g.active(),'crown');
    assert.equal(g.nearby(),null);
    assert.equal(g.distantSupply(),'supplies');
    assert.match(hint.innerHTML,/Move closer to search supplies/);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
    use();
    assert(!modal.open&&!g.floor.searched.includes(crown.ix));
    g.floor.searched.push(crown.ix);
    frame(100);
    assert.match(hint.innerHTML,/Supplies already searched/);
    use();
    assert(!modal.open);
    assert.equal(g.s.flags.crownChoice,undefined);

    g.p.pitch=0;
    assert.equal(g.nearby()?.act,'crown');
    g.p.pitch=pose.pitch;
    g.p.yaw=Math.atan2(crown.x-g.p.x,g.p.y-crown.y);
    frame(100);
    assert.match(prompt.innerHTML,/Examine the crown/);
    use();
    assert(modal.open);
    assert.equal(g.fx.panel,'crown');
  });
}
