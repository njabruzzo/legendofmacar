'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=roll=>new Expedition(book,null,()=>roll);
const supplies=g=>g.area.props.filter(p=>p.name==='Barrel');
function approach(g,barrel){
  Object.assign(g.p,{x:barrel.x-1.5,y:barrel.y,yaw:Math.PI/2});
  assert(g.world.free(g.p.x,g.p.y));
}

// Either entrance barrel spends the same room roll as Search, on both
// sides of the difficulty check. Preserve the wall clue and save state.
for(const roll of [.05,.9])for(const first of ['use','search']){
  const g=fresh(roll),barrels=supplies(g);
  assert.equal(barrels.length,2);
  for(const barrel of barrels){
    approach(g,barrel);
    assert.equal(g.nearby()?.act,'barrel');
    assert.equal(g.nearby().x,barrel.x);
  }
  const before={...g.s.bag};
  g.command(first);
  assert.equal(g.fx.die,roll===.05?2:19);
  assert.match(g.message,/draught comes from the west wall/);
  const reward=roll===.05?'timber':'potion';
  assert.equal(g.s.bag[reward],before[reward]+1);
  const bag={...g.s.bag};
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.9);
  for(const game of [g,restored]){
    approach(game,barrels[0]);
    assert.equal(game.nearby(),null);
    game.command(first==='use'?'search':'use');
    assert.deepEqual(game.floor.searched,[0]);
    assert.deepEqual(game.s.bag,bag);
    assert.equal(game.fx.die,undefined);
  }
}

{
  const g=fresh(.9),barrel=supplies(g)[0];
  approach(g,barrel);
  g.face(Math.PI);
  assert.equal(g.nearby(),null);
  approach(g,barrel);
  g.p.x-=1;
  assert.notEqual(g.nearby()?.act,'barrel');
  approach(g,barrel);
  const post={x:g.p.x+.6,y:g.p.y,r:.25};
  g.area.posts.push(post);
  assert.equal(g.nearby(),null);
  g.area.posts.pop();
  g.s.combat={round:1};
  for(const cmd of ['use','search']){
    assert.equal(g.nearby(),null);
    g.command(cmd);
    assert.deepEqual(g.floor.searched,[]);
  }
  g.s.combat=null;
  const trap={...barrel,x:g.p.x+.5,ix:0,act:'trap'};
  g.items.push(trap);
  assert.equal(g.nearby(),trap,'A pressure plate keeps priority over supplies');
}

// Find a legal angle of approach for each cluster across all ten floors.
const g=fresh(.5);
for(let n=1;n<=10;n++){
  assert.equal(g.s.n,n);
  for(const a of g.world.areas){
    g.s.ix=a.ix;
    const barrels=supplies(g);
    if(!barrels.length)continue;
    g.floor.cleared.push(a.ix);
    const reachable=barrels.some(barrel=>{
      for(let i=0;i<24;i++){
        const dir=i*Math.PI/12;
        g.p.x=barrel.x+1.5*Math.cos(dir);g.p.y=barrel.y+1.5*Math.sin(dir);
        if(!g.world.free(g.p.x,g.p.y))continue;
        g.p.yaw=bearing(g.p,barrel);
        if(g.nearby()?.act==='barrel')return true;
      }
      return false;
    });
    assert(reachable,'Unreachable supplies on floor '+n+' in '+g.room.name);
    g.command('use');
    assert(g.floor.searched.includes(a.ix));
  }
  g.floor.guard=g.floor.lever=true;
  if(n<10)g.command('travel',n+1);
}
