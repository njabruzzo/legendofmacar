'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Remember searched walls on all ten maps, touch='+coarse,async()=>{
  const {game:g,elements,listeners}=await boot({coarse});
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const view=cmd=>{
    click(cmd);
    const html=elements.modal.innerHTML;
    click('close');
    return html;
  };
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    assert.equal(g.s.n,n);
    const a=g.world.areas.find(a=>a.secret);
    assert.ok(a);
    g.s.ix=a.ix;
    if(!g.floor.visited.includes(a.ix))g.floor.visited.push(a.ix);
    const wall=['North','East','South','West'][a.secret.d];
    assert.doesNotMatch(view('map'),/Draught/);
    assert.match(view('menu'),/Search room/);
    g.command('search');
    assert.match(view('menu'),/data-cmd="search"[^>]*disabled[^>]*>Room searched/);
    const map=view('map');
    assert.ok(map.includes('Draught · '+wall+' wall'));
    assert.ok(map.includes(' · '+wall+' wall"'));
    g.floor.open[a.ix]=true;
    assert.doesNotMatch(view('map'),/Draught/);
  }
});
