'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const clearAtCurrent of [false,true]){
  test('Compass marker removal via '+(clearAtCurrent?'current room':'destination')+', touch='+coarse,async()=>{
    const {game:g,elements,listeners:l}=await boot({coarse});
    const ix=g.world.areas.find(a=>a.ix&&!a.exits.includes(0)).ix;
    const click=(cmd,arg='')=>l.click({target:{closest:()=>({dataset:{cmd,arg:String(arg)}})},detail:1});
    g.command('pin',ix);
    if(coarse)click('map');else l.keydown({key:'m',preventDefault(){}});
    const html=elements.modal.innerHTML;
    const label=i=>html.split('data-cmd="pin" data-arg="'+i+'" aria-label="')[1].split('"')[0];
    assert.match(label(ix),/Remove compass marker/);
    assert.match(label(0),/Track quest/);
    assert.match(html,/Select the marked room/);
    click('pin',clearAtCurrent?0:ix);
    assert.equal(g.floor.pin,undefined);
    assert(!elements.modal.open);
  });
}

test('Unexplored exits have distinct compass labels without revealing room names',async()=>{
  const {game:g,elements,listeners:l}=await boot();
  g.floor.visited=[0,1];
  g.s.ix=1;
  const room=g.world.areas[1];
  Object.assign(g.p,{x:room.x,y:room.y});
  g.guidance();
  l.keydown({key:'m',preventDefault(){}});
  const html=elements.modal.innerHTML;
  for(const [ix,direction] of [[4,'North'],[6,'East'],[16,'West']]){
    const label=html.split('data-cmd="pin" data-arg="'+ix+'" aria-label="')[1].split('"')[0];
    assert.equal(label,'Mark unexplored room · '+direction+' of The Cave-In');
    assert(!label.includes(g.rooms[ix].name));
  }
  l.click({target:{closest:()=>({dataset:{cmd:'pin',arg:'6'}})},detail:1});
  assert.equal(g.guide.ix,6);
  assert.equal(g.guide.towards.x,g.world.areas[6].x);
});

for(const visited of [[0,-1],[-1,1000]]){
  test('Entrance survey ignores blocked exits in '+JSON.stringify(visited),async()=>{
    const {game}=await boot();
    game.floor.visited=visited;
    const id='legendofmacar.underworld.book1.v2';
    const data=new Map([[id,JSON.stringify(game.s)]]);
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    h.listeners.keydown({key:'m',preventDefault(){}});
    const html=h.elements.modal.innerHTML;
    const rooms=Array.from(html.matchAll(/data-cmd="pin" data-arg="(\d+)"/g),m=>Number(m[1]));
    assert.deepEqual(rooms,visited.includes(0)?[0,1]:[0]);
    assert(html.includes((visited.includes(0)?1:0)+' / 18 explored'));
    h.listeners.pagehide({});
    assert.deepEqual(JSON.parse(data.get(id)).floors[1].visited,visited);
  });
}
