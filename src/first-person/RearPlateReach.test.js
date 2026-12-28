'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const rear of [false,true])for(const searched of [false,true]){
  test('Widow’s Walk · far barrel leaves steam plate armed, touch='+coarse+', rear='+rear+', searched='+searched,async()=>{
    const {game:g,frame,listeners,elements:{prompt,hint}}=await boot({coarse});
    const ix=g.s.ix=10;
    g.floor.visited.push(ix);
    if(searched)g.floor.searched.push(ix);
    g.passUnseen(ix);
    g.refresh();
    g.behindMacar=rear;
    const p=g.p,plate=g.area.trap,cask=g.area.props.filter(o=>o.name==='Barrel')[1];
    const aim=o=>{p.yaw=Math.atan2(o.x-p.x,p.y-o.y);frame(100);};
    function use(){
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else{
        listeners.keydown({key:'e',preventDefault(){}});
        listeners.keyup({key:'e'});
      }
      frame(100);
    }
    Object.assign(p,{x:16.4,y:2.7,pitch:-.15});
    aim(cask);
    assert(g.world.free(p.x,p.y,.33));
    assert(!g.aimedDistantProp(cask)&&g.aimedDistantProp(cask,6)&&g.aimedAtCask(cask,0));
    const hp=g.s.party[0].hp;
    g.roll=()=>1;
    use();
    assert.equal(g.s.party[0].hp,hp);
    assert(!g.floor.traps[ix]);
    assert.equal(g.floor.searched.includes(ix),searched);
    assert.doesNotMatch(prompt.innerHTML,/Disarm/);
    assert.match(hint.innerHTML,searched?/Supplies already searched/:/Move closer to search supplies/);

    p.pitch=0;
    aim(cask);
    assert.equal(g.nearby()?.act,'trap');
    p.pitch=-.15;
    aim(plate);
    assert.match(prompt.innerHTML,/Disarm/);
    g.roll=()=>20;
    use();
    assert(g.floor.traps[ix]);
    assert.equal(g.s.party[0].hp,hp);
  });
}
