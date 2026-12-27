'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

function storage(store){
  return {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
}

function map(view){
  view.listeners.keydown({key:'m',code:'KeyM',preventDefault(){}});
  assert(view.elements.modal.open);
  return view.elements.modal.innerHTML;
}

for(const coarse of [false,true])test('West Rats map remembers unfinished digs, touch='+coarse,async()=>{
  const db=new Map();
  const run=await boot({coarse,localStorage:storage(db)}),g=run.game;
  const reload=()=>boot({coarse,localStorage:storage(new Map(db))});
  g.floor.lever=true;
  g.travel(2);
  g.s.ix=3;
  g.floor.visited.push(3);
  g.alert(3);
  for(const foe of g.floor.foes[3])foe.hp=0;
  g.cleanup();
  const pick=g.area.tools;
  Object.assign(g.p,{x:pick.x,y:pick.y+2,yaw:0,pitch:-.51});
  assert.equal(g.nearby().act,'tools');
  g.interact();
  const mound=g.items.find(o=>o.act==='dig');
  assert.equal(mound.ix,3);
  const {gp,ironstone}=g.s.bag;
  for(let stage=0;stage<=3;stage++){
    if(stage){
      g.s.ix=3;
      Object.assign(g.p,{x:mound.x,y:mound.y+1.6,yaw:0,pitch:-.64});
      assert.equal(g.nearby().act,'dig');
      g.interact();
    }
    g.s.ix=0;
    Object.assign(g.p,{x:g.area.x,y:g.area.y});
    run.frame(80);
    run.listeners.pagehide({persisted:false});
    const restored=await reload();
    const {floor,s}=restored.game;
    assert.equal(floor.dig??0,stage);
    assert(floor.searched.includes(3));
    assert.equal(s.bag.gp,gp+(stage===3?7:0));
    assert.equal(s.bag.ironstone,ironstone+(stage===3?1:0));
    const html=map(restored);
    const status=stage===1?'Clear rubble':stage===2?'Unearth cache':'';
    if(status){
      const note='West Rats · '+status+' · '+stage+'/3';
      assert(html.includes(note+'</p>'));
      const local=await reload();
      local.game.s.ix=3;
      Object.assign(local.game.p,{x:mound.x,y:mound.y+2,yaw:Math.PI/2});
      assert(map(local).includes(note+' · 2 m north · left</p>'));
      const here=await reload();
      here.game.s.ix=3;
      Object.assign(here.game.p,{x:mound.x,y:mound.y});
      assert(map(here).includes(note+' · Here</p>'));
      const hidden=await reload();
      hidden.game.floor.visited=hidden.game.floor.visited.filter(ix=>ix!==3);
      assert.doesNotMatch(map(hidden),/West Rats|Clear rubble|Unearth cache/);
    }else assert.doesNotMatch(html,/Clear rubble|Unearth cache|Dig loose earth/);
    assert.match(html,/data-cmd="pin" data-arg="3" aria-label="Mark West Rats/);
    restored.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd:'pin',arg:'3'}})}});
    assert.equal(floor.pin,3);
    assert.match(map(restored),/1 passage away · Take the west exit/);
  }
});
