'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const ix of [5,15])for(const coarse of [false,true])for(const rear of [false,true]){
  test('Distant pick leaves chest closed in room '+ix+', touch='+coarse+', rear='+rear,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.s.ix=ix;
    g.floor.visited.push(ix);
    g.refresh();
    if(ix===15)g.passUnseen(ix);
    g.behindMacar=rear;
    const p=g.p,y=g.area.y,pick=g.area.tools,chest=g.items.find(o=>o.ix===ix&&o.act==='chest');
    const aim=o=>{p.yaw=Math.atan2(o.x-p.x,p.y-o.y);};
    assert(!g.interactionGuarded('chest'));
    Object.assign(p,{x:1.8,y:y-.8,pitch:-.31574});
    aim(pick);
    frame(80);
    assert(g.world.free(p.x,p.y,.33));
    assert(g.aimedDistantProp(pick)&&g.sightsStone(pick,0,0,.96));
    assert.match(elements.hint.innerHTML,/Move closer to search tools/);
    assert.doesNotMatch(elements.prompt.innerHTML,/Open chest/);
    const gold=g.s.bag.gp;
    g.command('use');
    assert.equal(g.s.bag.gp,gold);
    assert(!g.floor.looted.includes(ix)&&!g.floor.searched.includes(ix));
    p.pitch=0;
    assert.equal(g.nearby()?.act,'chest');
    p.pitch=-.31574;
    aim(chest);
    assert.equal(g.nearby()?.act,'chest');

    // Tilt without turning from the distant pick to the chest lid.
    Object.assign(p,{x:.5,y:y-.45,pitch:-.24462});
    aim(pick);
    assert.equal(g.nearby(),null);
    p.pitch=-.74;
    assert.equal(g.nearby()?.act,'chest');

    Object.assign(p,{x:2.15,y:y-1,pitch:-.31574});
    aim(pick);
    assert.equal(g.nearby()?.act,'tools');
    g.command('use');
    assert(g.floor.searched.includes(ix)&&!g.floor.looted.includes(ix));
    Object.assign(p,{x:1.8,y:y-.8});
    aim(pick);
    assert.equal(g.nearby()?.act,'chest');
  });
}
