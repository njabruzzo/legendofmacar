'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const [floor,name,source,label,bearing] of [
  [1,'West Cut','pillar','Nearest barrel','6 m east · behind'],
  [2,'West Rats','pillar','Tools','6 m east · behind'],
  [2,'West Rats','west','Tools','7 m east · behind'],
  [5,'Patrol East','east','Nearest barrel','9 m north · ahead'],
  [8,'The Broken Watch','pillar','Barrel','5 m east · behind'],
  [8,'The Broken Watch','west','Barrel','8 m east · right'],
  [8,'The Broken Watch','east','Barrel','8 m north · ahead']
])test(name+' '+source+' points to the map supply and spends one search, touch='+coarse,async()=>{
  const {game:g,listeners,frame,elements:{modal}}=await boot({coarse});
  const click=(cmd,arg='',isConnected=true)=>listeners.click({
    detail:coarse?1:0,target:{closest:()=>({dataset:{cmd,arg},isConnected})}
  });
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  const {ix}=g.rooms.find(r=>r.name===name);
  for(const m of g.mobs)if(m.ix===ix)m.hp=0;
  g.cleanup();
  g.s.ix=ix;
  g.floor.visited.push(ix);
  g.refresh();
  if(floor===2||floor===8){
    const dig=g.items.find(o=>o.act==='dig'&&o.ix===ix);
    Object.assign(g.p,{x:dig.x,y:dig.y+1.4,yaw:0,pitch:-.62});
    for(let step=1;step<=3;step++){
      frame(100);
      assert.equal(g.nearby()?.act,'dig');
      click('use');
      assert.equal(g.floor.dig,step);
    }
    assert(!g.floor.searched.includes(ix));
  }
  const pillar=source==='pillar';
  const site=pillar?g.area.props.find(p=>p.name==='Column_Broken'):g.area.crystals[source==='west'?0:1];
  const pose=pillar?{x:site.x+1.6,y:site.y,yaw:-Math.PI/2,pitch:0}:
    floor===2?{x:site.x+1.45,y:site.y,yaw:-Math.PI/2,pitch:-.42}:
      {x:site.x,y:site.y+(floor===5?1.5:1.45),yaw:0,pitch:-.42};
  if(floor===5){
    // At the east crystal the second barrel is closer than the first.
    const metres=g.area.props.filter(p=>p.name==='Barrel').map(p=>Math.ceil(Math.hypot(p.x-pose.x,p.y-pose.y)));
    assert.deepEqual([...metres],[10,9]);
  }
  Object.assign(g.p,pose);
  frame(100);
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert.equal(g.nearby()?.label,pillar?'Sound the pillar':'Sound the stone');
  const mapSite=label==='Nearest barrel'?'Barrels':label;
  click('map');
  assert(modal.innerHTML.includes('Search here · '+mapSite+' · '+name+' · '+bearing));
  click('close');
  click('use');
  assert.match(modal.innerHTML,/Search this room/);
  assert(modal.innerHTML.includes(label+' · '+bearing));
  click('close');
  click('use');
  const before={...g.s.bag};
  const arg=String(ix);
  click('stoneSearch',arg,false);
  assert(modal.open);
  assert.deepEqual({...g.s.bag},before);
  assert(!g.floor.searched.includes(ix));
  click('stoneSearch',arg);
  assert(!modal.open);
  assert(g.floor.searched.includes(ix));
  const saved=JSON.stringify(g.s);
  click('stoneSearch',arg);
  assert.equal(JSON.stringify(g.s),saved);
  click('use');
  assert.match(modal.innerHTML,/Mark on compass|Replace compass marker|Already marked/);
  assert.doesNotMatch(modal.innerHTML,/Search this room|\d+ m (north|south|east|west)/);
});
