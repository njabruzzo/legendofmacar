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

// Three simultaneous threats should still produce three readable cues.
// Keep attack identities and solo timings independent of simulation rate.
for(const hz of [30,50,90]){
  const g=encounter(3),seen=new Set();
  g.mobs.forEach((m,i)=>{
    const a=(i-1)*.98;
    m.x=m.sx=g.p.x+1.44*Math.sin(a);
    m.y=m.sy=g.p.y-1.44*Math.cos(a);
  });
  g.receive=()=> 'hit';
  let last=-1;
  for(let frame=0;frame<2.4*hz;frame++){
    const hits=g.mobs.map(m=>m.hits);
    g.tick(1/hz);
    for(const [i,m] of g.mobs.entries()){
      if(m.hits===hits[i])continue;
      assert(g.time-last>=.32-2/hz,'Stacked melee impacts at '+hz+' Hz');
      assert.equal(g.fx.impact,m);
      last=g.time;seen.add(m);
    }
  }
  assert.equal(seen.size,3,'A waiting enemy never got a turn');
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
  assert.equal(!!g.incoming(),outcome==='stand',outcome+' warning before impact');
  g.think(m,.011);
  assert.equal(hits,outcome==='stand'?1:0);
  assert.equal(m.aim,aim);
  assert(Math.abs(m.recovery-.459)<1e-9,'One millisecond elapsed after impact');
  m.cd=0;
  g.think(m,.4);
  assert.equal(m.wind,0);
  assert.equal(m.hits,1);
}
{
  const g=encounter(2),p=g.p,[a,b]=g.mobs;
  a.wind=.42;b.wind=.21;b.x=p.x-1.5;b.y=p.y;
  a.aim=bearing(a,p);b.aim=bearing(b,p);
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
  p.x+=.7;
  // The earlier outbound bolt now overlaps Macar after the sidestep.
  assert.equal(g.incoming().seconds,0,'An overlapping live bolt is an immediate threat');
  g.shots=[]; // Isolate the committed cast from the earlier bolt fixture.
  assert.equal(g.incoming(),null,'Sidestepped cast should clear before launch');
  p.x-=.4;
  const cue=g.incoming();
  assert(cue.spell,'Re-entering the bolt path restores the cue');
  g.launch(a);
  a.wind=0;
  assert(Math.abs(cue.seconds-.5-g.incoming().seconds)<1e-8,'No timer jump at launch');
}
{
  const g=encounter(2),p=g.p,[slam,sweep]=g.mobs;
  for(const m of [slam,sweep]){
    Object.assign(m,{x:p.x,y:p.y-1.4,wind:.3,aim:Math.PI});
  }
  slam.attack='Slam';slam.wind=.1;sweep.attack='Sweep';
  assert.equal(g.incoming().attack,'Slam');
  p.x+=1;
  assert.equal(g.incoming().attack,'Sweep','A missed slam must not mask a wider sweep');
  p.x-=1;
  assert.equal(g.incoming().attack,'Slam');
}
// Play the same windup through impact with and without evasive movement.
for(const hz of [30,60,90])for(const key of ['orc','goblin','wolf','shaman'])for(const move of [false,true]){
  const g=new Expedition(book,null,()=>.65);
  g.mobs=[];
  g.spawn(0,[key],false);
  const [m]=g.mobs,p=g.p;
  Object.assign(m,{x:p.x,y:p.y-(key==='shaman'?5:1.4),mode:'chase',cd:0,yaw:Math.PI});
  g.s.combat={round:0};
  let hits=0;
  g.receive=()=>{hits++;return 'hit';};
  g.tick(1/hz);
  assert(g.incoming(),key);
  const evade=key==='goblin'?{forward:-1}:{side:1};
  for(let i=0;i<Math.ceil(hz*.39);i++)g.tick(1/hz,move?evade:{});
  const warned=!!g.incoming();
  assert.equal(warned,!move,key+' warning at '+hz+' Hz');
  for(let i=0;i<hz*1.7;i++)g.tick(1/hz);
  assert.equal(hits,Number(warned),key+' impact at '+hz+' Hz');
}
console.log('Melee spacing, flank access, committed swings, dodges, recovery and earliest incoming threat passed');
