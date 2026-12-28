'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const searched of [false,true])for(const level of [false,true]){
  test('Goblin Warrens · far barrel leaves the seal shut until '+(level?'level aim':'turning back')+', touch='+coarse+', searched='+searched,async()=>{
    const {game:g,frame,listeners,elements:{hint,prompt}}=await boot({coarse});
    g.floor.lever=true;
    g.travel(2);
    const ix=g.s.ix=0;
    if(searched)g.search();
    const p=g.p,cask=g.area.props.filter(o=>o.name==='Barrel')[1];
    const seal=g.items.find(o=>o.ix===ix&&o.act==='panel');
    Object.assign(p,{x:21.35977,y:63.49026,yaw:-.62817,pitch:-.24});
    const bearing=o=>Math.atan2(o.x-p.x,p.y-o.y);
    function use(){
      if(coarse){
        if(!prompt.innerHTML.includes('data-cmd="use"'))return;
        listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      }else{
        listeners.keydown({key:'e',preventDefault(){}});
        listeners.keyup({key:'e'});
      }
      frame(100);
    }
    frame(100);frame(100);
    assert(g.world.free(p.x,p.y,.33));
    assert(Math.cos(bearing(seal)-p.yaw)<-.99);
    assert(!g.aimedDistantProp(cask)&&g.aimedDistantProp(cask,6));
    assert(g.aimedAtCask(cask,Math.abs(bearing(cask)-p.yaw)));
    const xp=g.s.xp;
    use();
    assert.equal(g.s.xp,xp);
    assert(!g.floor.open[ix]);
    assert.equal(g.floor.searched.includes(ix),searched);
    assert.equal(g.nearby(),null);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
    assert.match(hint.innerHTML,searched?/Supplies already searched/:/Move closer to search supplies/);

    if(level)p.pitch=0;
    else p.yaw=bearing(seal);
    frame(100);
    assert.equal(g.nearby()?.act,'panel');
    assert.match(prompt.innerHTML,/Press the glowing seal/);
    use();
    assert(g.floor.open[ix]);
    assert.equal(g.s.xp,xp+120);
    assert.equal(g.floor.searched.includes(ix),searched);
  });
}
