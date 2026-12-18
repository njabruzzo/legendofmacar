'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
require('./Adventure.test');
const {roomRoute}=require('./Underworld');

test('Clues and pins follow shortest paths on all ten floors',async()=>{
  const {game:g}=await boot();
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    assert.equal(g.s.n,n);
    const rooms=g.rooms;
    // Independent all-pairs distances keep this check separate from compass BFS.
    const distances=rooms.map(a=>rooms.map(b=>a===b?0:a.exits.includes(b.ix)?1:Infinity));
    for(let k=0;k<rooms.length;k++)for(let i=0;i<rooms.length;i++)for(let j=0;j<rooms.length;j++)
      distances[i][j]=Math.min(distances[i][j],distances[i][k]+distances[k][j]);
    for(const from of rooms){
      g.s.ix=from.ix;
      for(const to of rooms){
        const path=roomRoute(rooms,from.ix,to.ix);
        assert.equal(path.length-1,distances[from.ix][to.ix]);
        assert.equal(path[0],from.ix);
        assert.equal(path.at(-1),to.ix);
        for(let i=1;i<path.length;i++)assert(rooms[path[i-1]].exits.includes(path[i]));
      }
      for(const {ix} of [g.candleClue(),g.remainsClue()]){
        if(ix===null||ix===from.ix)continue;
        const path=roomRoute(rooms,from.ix,ix);
        const next=g.world.areas[path[1]];
        const dx=next.x-g.area.x,dy=next.y-g.area.y;
        const side=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
        assert.equal(g.area.exits[side],path[1]);
        g.floor.pin=ix;
        g.guidance();
        assert.equal((g.guide.afterTurn||g.guide).towards.ix,path[1]);
      }
    }
  }
});

for(const coarse of [true,false])test('Bones show the exit without changing a pin, touch='+coarse,async()=>{
  const {game:g,listeners,elements}=await boot({coarse});
  g.s.ix=1;
  const pile=g.area.props.find(p=>p.name==='Bones');
  Object.assign(g.p,{x:pile.x+1.5,y:pile.y,yaw:-Math.PI/2});
  g.floor.searched.push(1);
  g.command('pin',3);
  listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
  assert.match(elements.modal.innerHTML,/1 passage away · Take the south exit/);
  assert.equal(g.floor.pin,3);
});

for(const coarse of [false,true])test('The map keeps a pinned route visible across turns, touch='+coarse,async()=>{
  const {game:g,listeners,elements}=await boot({coarse});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  g.command('pin',6);
  click('map');
  assert.match(elements.modal.innerHTML,/2 passages away · Take the north exit/);
  click('close');
  g.s.ix=1;
  g.guidance();
  click('map');
  const exit=g.rooms[1].exits.indexOf(6);
  assert(exit>=0);
  assert(elements.modal.innerHTML.includes('1 passage away · Take the '+['north','east','south','west'][exit]+' exit'));
  click('close');
  g.command('pin',6);
  click('map');
  assert.doesNotMatch(elements.modal.innerHTML,/passages? away/);
});
