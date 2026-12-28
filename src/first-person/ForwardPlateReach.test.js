'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const far of [false,true])for(const coarse of [false,true])for(const rear of [false,true])for(const searched of [false,true]){
  test('Xorn West · distant barrel beside a forward plate, far='+far+', touch='+coarse+', rear='+rear+', searched='+searched,async()=>{
    const {game:g,frame,listeners,elements:{prompt,hint}}=await boot({coarse});
    for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
    const ix=g.s.ix=4;
    g.passUnseen(ix);
    if(searched)g.floor.searched.push(ix);
    g.refresh();
    g.behindMacar=rear;
    const p=g.p,plate=g.area.trap,cask=g.area.props.find(o=>o.name==='Barrel');
    const pitch=-.24;
    Object.assign(p,far?{x:-2.25,y:26.96}:{x:-1,y:28.3});
    p.pitch=pitch;
    p.yaw=Math.atan2(cask.x-p.x,p.y-cask.y);
    const plateYaw=Math.atan2(plate.x-p.x,p.y-plate.y);
    function use(){
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else{
        listeners.keydown({key:'e',preventDefault(){}});
        listeners.keyup({key:'e'});
      }
      frame(100);
    }
    frame(100);frame(100);
    assert(g.world.free(p.x,p.y,.33));
    assert(Math.abs(plateYaw-p.yaw)>.15&&Math.abs(plateYaw-p.yaw)<.67);
    assert.equal(g.aimedDistantProp(cask),!far);
    assert(g.aimedDistantProp(cask,6)&&g.aimedAtCask(cask,0));
    const hp=g.s.party[0].hp;
    g.roll=()=>1;
    use();
    assert.equal(g.s.party[0].hp,hp);
    assert(!g.floor.traps[ix]);
    assert.equal(g.floor.searched.includes(ix),searched);
    assert.doesNotMatch(prompt.innerHTML,/Disarm/);
    assert.match(hint.innerHTML,searched?/Supplies already searched/:/Move closer to search supplies/);

    p.pitch=0;
    frame(100);
    assert.equal(g.nearby()?.act,'trap');
    assert.match(prompt.innerHTML,/Disarm/);
    Object.assign(p,{pitch,yaw:plateYaw});
    frame(100);
    assert.equal(g.nearby()?.act,'trap');
    assert.match(prompt.innerHTML,/Disarm/);
    g.roll=()=>20;
    use();
    assert(g.floor.traps[ix]);
    assert.equal(g.s.party[0].hp,hp);
  });
}
