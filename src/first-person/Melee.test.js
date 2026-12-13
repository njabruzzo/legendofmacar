'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function encounter(count=1){
  const g=new Expedition(book,null,()=>.73);
  g.mobs=[];
  g.spawn(0,Array.from({length:count},(_,i)=>i%2?'orc':'goblin'),false);
  g.s.combat={round:0};
  g.mobs.forEach((m,i)=>{
    const x=g.p.x+.02*i,y=g.p.y-2-1.3*i;
    Object.assign(m,{x,y,sx:x,sy:y,mode:'chase',cd:0});
  });
  return g;
}

// Start in a line. The last combatant must be able to turn a corner around
// the front rank without interpenetration or moving the front attacker.
for(const hz of [30,50,90]){
  const g=encounter(5);
  g.receive=()=>{};
  for(let i=0;i<10*hz;i++){
    const prev=g.mobs.map(m=>[m.x,m.y,m.wind,m.recovery]);
    g.tick(1/hz);
    for(const [j,m] of g.mobs.entries()){
      const [x,y,wind,recovery]=prev[j];
      if(wind||recovery>1/hz){
        assert.equal(m.x,x);assert.equal(m.y,y);
      }
      assert(g.world.free(m.x,m.y,.35));
      for(const other of g.mobs.slice(0,j))
        assert(dist(m,other)+1e-8>=g.bodyRadius(m)+g.bodyRadius(other),hz+'Hz overlap');
    }
  }
  assert(g.mobs.every(m=>m.hits>0),hz+'Hz blocked attacker');
}

for(const outcome of ['stand','sidestep','retreat','cover']){
  const g=encounter(),m=g.mobs[0];
  m.y=g.p.y-1.4;
  let hits=0;g.receive=()=>hits++;
  g.think(m,.01);
  assert.equal(m.wind,.58);
  assert.equal(g.incoming().sector,0);
  const aim=m.aim;
  for(let i=0;i<57;i++)g.think(m,.01);
  assert.equal(hits,0);
  if(outcome==='sidestep'){g.p.x=m.x+1.4;g.p.y=m.y;}
  if(outcome==='retreat')g.p.y+=1.4;
  if(outcome==='cover')g.world.clear=()=>false;
  g.think(m,.011);
  assert.equal(hits,outcome==='stand'?1:0);
  assert.equal(m.aim,aim);
  assert.equal(m.recovery,.46);
  m.cd=0;
  g.think(m,.4);
  assert.equal(m.wind,0);
  assert.equal(m.hits,1);
}
{
  const g=encounter(2),p=g.p,[a,b]=g.mobs;
  a.wind=.42;b.wind=.21;b.x=p.x-1.5;b.y=p.y;
  assert.equal(g.incoming().sector,6);
  p.yaw=Math.PI/2;
  assert.equal(g.incoming().sector,4);
  p.yaw=0;
  const bolt={x:p.x+1.1,y:p.y,vx:-5.5,vy:0,life:1,owner:a};
  g.shots=[bolt];
  assert.equal(g.incoming().sector,2);
  assert(g.incoming().spell);
  bolt.y+=1;
  assert.equal(g.incoming().sector,6);
  b.wind=0;
  assert.equal(g.incoming().sector,0);
  a.wind=0;
  assert.equal(g.incoming(),null);
  bolt.y=p.y;bolt.vx=5.5;
  assert.equal(g.incoming(),null);
  a.casting=true;a.wind=.5;a.aim=bearing(a,p);
  assert(g.incoming().spell);
}
console.log('Melee spacing, flank access, committed swings, dodges, recovery and earliest incoming threat passed');
