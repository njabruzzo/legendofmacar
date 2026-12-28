'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function rubyRoom(n,coarse){
  const {game:g,frame,listeners:l,elements}=await boot({coarse});
  for(let floor=2;floor<=n;floor++){g.floor.lever=true;g.travel(floor);}
  const ix=g.s.ix=g.rooms.findIndex(r=>r.action==='door');
  g.floor.visited.push(ix);
  const door=g.items.find(o=>o.ix===ix&&o.act==='door');
  const barrel=g.area.props.find(o=>o.name==='Barrel');
  // Stand between the ruby and the barrel, inside the rear Use shortcut.
  const yaw=Math.atan2(barrel.x-door.x,door.y-barrel.y);
  const x=door.x+.63*Math.sin(yaw),y=door.y-.63*Math.cos(yaw);
  function aim(pose){
    Object.assign(g.p,{x,y,yaw,pitch:-.24},pose);
    frame(100);
    assert(g.world.free(g.p.x,g.p.y,.33)&&g.world.clear(g.area,g.p,.33));
  }
  function use(){
    if(coarse)l.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else{
      l.keydown({key:'e',preventDefault(){}});
      l.keyup({key:'e'});
    }
    frame(100);
  }
  aim();
  assert(!g.aimedDistantProp(barrel)&&g.aimedDistantProp(barrel,6)&&g.aimedAtCask(barrel,0));
  return {g,ix,barrel,yaw,aim,use,...elements};
}

for(const coarse of [false,true]){
  for(let n=1;n<=10;n++)test('Floor '+n+' · distant barrel leaves the rear ruby alone, touch='+coarse,async()=>{
    const {g,ix,barrel,yaw,aim,use,prompt,hint}=await rubyRoom(n,coarse);
    use();
    assert(!g.s.combat,'Facing the barrel must not summon the ruby guard');
    assert(!g.floor.foes[ix]?.length&&!g.floor.searched.includes(ix));
    assert.equal(g.nearby(),null);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
    assert.match(hint.innerHTML,/Move closer to search supplies/);
    assert.match(hint.innerHTML,coarse?/Menu → Search room/:/press F/);

    aim({x:barrel.x-2.3*Math.sin(yaw),y:barrel.y+2.3*Math.cos(yaw),pitch:-.39});
    assert.match(prompt.innerHTML,/Search supplies/);
    use();
    assert(g.floor.searched.includes(ix)&&!g.s.combat);
    aim();
    assert.match(hint.innerHTML,/Supplies already searched/);
    use();
    assert(!g.s.combat&&!g.floor.foes[ix]?.length);
  });

  for(const level of [false,true])test('Ruby Court · '+(level?'level shortcut':'direct aim')+' starts combat, touch='+coarse,async()=>{
    const {g,ix,yaw,aim,use,prompt}=await rubyRoom(4,coarse);
    aim(level?{pitch:0}:{yaw:yaw-Math.PI});
    assert.match(prompt.innerHTML,/Touch the ruby/);
    use();
    assert(g.s.combat&&!g.floor.searched.includes(ix));
    assert.equal(g.floor.foes[ix].filter(m=>m.guard).length,g.data.rubyGuardian.count);
  });
}
