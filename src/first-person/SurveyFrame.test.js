'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Survey centres visible rooms and keeps pins and labels aligned as the floor opens',async()=>{
  const {game:g,listeners,elements}=await boot({coarse:true});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  function survey(){
    click('map');
    const html=elements.modal.innerHTML.split('class="atlas"')[1];
    click('close');
    const [x,y,w,h]=html.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    const labels=[...html.matchAll(/top:([\d.]+)%;left:([\d.]+)%;[^>]+data-cmd="pin" data-arg="(\d+)"/g)];
    assert.ok(labels.length);
    for(const [,top,left,id] of labels){
      const room=g.rooms[id];
      assert.ok(Math.abs((room.x+.5)*100-x-left*w/100)<1e-5);
      assert.ok(Math.abs((room.y+.5)*100-y-top*h/100)<1e-5);
      assert.ok(top>0&&top<100&&left>0&&left<100);
    }
    return {w,h,count:labels.length};
  }
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    const first=survey();
    const visited=g.floor.visited;
    g.floor.visited=[];
    assert.equal(survey().count,1);
    g.floor.visited=visited;
    assert.ok(first.w<=300&&first.h<=300);
    const unseen=g.world.areas.find(a=>a.ix&&!a.exits.includes(0));
    g.floor.pin=unseen.ix;
    assert.equal(survey().count,first.count+1);
    g.floor.visited=g.rooms.map(r=>r.ix);
    assert.equal(survey().count,g.rooms.length);
  }
});

test('Current room label stays on the opposite side from the player',async()=>{
  const {game:g,listeners,elements}=await boot();
  g.floor.visited=g.rooms.map(r=>r.ix);
  const press=key=>{listeners.keydown({key,preventDefault(){}});listeners.keyup({key});};
  for(const side of [-1,1]){
    g.p.y=g.area.y+side;
    press('m');
    const label=elements.modal.innerHTML.match(/<button style="([^"]+)"[^>]+class="maplabel current"/);
    assert.ok(label);
    assert.equal(label[1].includes('margin-top:-'),side>0);
    for(const [,style,id] of elements.modal.innerHTML.matchAll(/<button style="([^"]+)"[^>]+data-cmd="pin" data-arg="([0-9]+)"/g)){
      if(g.rooms[id].x===g.room.x)assert.equal(style.split('margin-top:')[1],label[1].split('margin-top:')[1]);
    }
    press('m');
  }
});

test('Both columns clear the arrow between North East Goblins and the Strongroom',async()=>{
  const {game:g,listeners,elements}=await boot({coarse:true});
  g.floor.lever=true;
  g.travel(2);
  g.floor.visited=g.rooms.map(r=>r.ix);
  const west=g.world.areas[17],east=g.world.areas[west.exits[1]];
  for(const side of [-1,1]){
    g.s.ix=side<0?west.ix:east.ix;
    Object.assign(g.p,{x:(west.x+east.x)/2+side*.12,y:west.y,yaw:-side*Math.PI/2});
    assert.equal(g.world.cell(g.p.x,g.p.y).ix,g.s.ix);
    const toggle=()=>{listeners.keydown({key:'m',preventDefault(){}});listeners.keyup({key:'m'});};
    toggle();
    const offsets=new Map();
    for(const [,offset,id] of elements.modal.innerHTML.matchAll(/<button style="[^"]*margin-top:([^"]+)"[^>]+data-cmd="pin" data-arg="(\d+)"/g))
      offsets.set(Number(id),offset);
    assert.ok(offsets.has(west.ix));
    assert.equal(offsets.get(east.ix),offsets.get(west.ix));
    toggle();
  }
});
