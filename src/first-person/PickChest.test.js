'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const [ix,x,y,yaw,pitch] of [
  [25,63.9,79.1,1.3052558786483806,-.21338186399193423],
  [9,63.6,47.2,1.3274922315601982,-.18165676352672694]
])for(const coarse of [false,true]){
  test('Floor II · sighting the pick shaft leaves the rear chest closed, room '+ix+', touch='+coarse,async()=>{
    const {game:g,frame,listeners:l,elements:{hint,prompt}}=await boot({coarse});
    function use(){
      if(coarse)l.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else{
        l.keydown({key:'e',preventDefault(){}});
        l.keyup({key:'e'});
      }
      frame(100);
    }
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=ix;
    g.floor.visited.push(ix);
    // Neither room starts with a guard.
    g.spawn(ix,['orc'],false);
    g.alert(ix);
    Object.assign(g.p,{x,y,yaw,pitch});
    g.command('use');
    assert.match(g.message,/guarded/);
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
    frame(100);

    const tools=g.area.tools,chest=g.items.find(o=>o.ix===ix&&o.act==='chest');
    assert(g.world.free(x,y,.33)&&g.aimedAtPickEdge(tools));
    assert(!g.aimedDistantProp(tools)&&g.aimedDistantProp(tools,6));
    assert.equal(g.nearby(),null);
    assert.match(hint.innerHTML,/Move closer to search tools/);
    assert.match(hint.innerHTML,coarse?/Menu → Search room/:/press F/);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
    const bag=JSON.stringify(g.s.bag);
    use();
    assert.equal(JSON.stringify(g.s.bag),bag);
    assert(!g.floor.looted.includes(ix)&&!g.floor.searched.includes(ix));

    // Miss the shaft while staying inside the wider directional assist.
    for(const delta of [-.006,.006]){
      g.p.yaw=yaw+delta;
      assert(g.aimedDistantProp(tools,6)&&!g.aimedAtPickEdge(tools));
      assert.equal(g.nearby()?.act,'chest');
    }
    g.p.yaw=yaw;
    g.p.pitch=0;
    assert.equal(g.nearby()?.act,'chest');
    g.p.pitch=pitch;
    g.p.yaw=Math.atan2(chest.x-x,y-chest.y);
    assert.equal(g.nearby()?.act,'chest');
    g.p.yaw=yaw;
    g.command('search');
    frame(100);
    assert(g.floor.searched.includes(ix)&&!g.floor.looted.includes(ix));
    assert.doesNotMatch(hint.innerHTML,/Move closer to search tools/);
    assert.match(prompt.innerHTML,/Open chest/);
    use();
    assert(g.floor.looted.includes(ix));
  });
}
