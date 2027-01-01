'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const book=require('../campaign/maps/campaign-levels.json');
const {angle,dist,Expedition}=require('./Underworld');

for(const [floor,key,home,from,dx,dy] of [
  [2,'goblinShaman',21,14,4,-3.6],
  [2,'goblinShaman',21,14,4,4],
  [2,'goblinShaman',21,14,4,3.6],
  [2,'rat',10,5,3,3],
  [2,'rat',10,5,3.6,3.6],
  [1,'koboldChief',15,10,4,-4],
  [1,'koboldChief',15,10,3.6,-4],
  [1,'koboldChief',15,10,4,-3],
  [5,'drow',7,2,4,-3],
  [4,'orcShaman',1,12,3.35,-3.95],
  [4,'orcShaman',1,12,3.85,-3.95],
  [4,'warg',12,1,-3,-3.6],
  [4,'orcLeader',5,1,2,4],
  [4,'orcLeader',5,1,3,4],
  [3,'spider',9,10,4,-4],
  [5,'drow',7,2,4,-4],
  [2,'goblinBoss',11,6,-3.6,-3.6],
  [3,'spiderHuge',8,12,4,-4],
  [3,'spider',8,12,4,-4],
  [5,'drow',5,2,4,-4],
  [7,'stoneLord',3,8,4,-4],
  [2,'goblin',13,9,-3,-3],
  [2,'goblin',13,9,-3.1,-3.1],
  [2,'goblin',13,9,-4,-4],
  [2,'goblin',15,12,-4,-4],
  [2,'rat',16,15,-4,-4],
  [2,'goblin',13,9,3,3],
  [3,'spider',6,7,-3,-3],
  [4,'orcChief',1,16,3,-3]
])for(const hz of [30,60,144]){
  test(key+' returns around supplies from '+from+' at '+dx+','+dy+' at '+hz+' Hz',()=>{
    const g=fresh();
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const m=g.mobs.find(a=>a.key===key&&a.ix===home);
    const room=g.world.areas[from],slot={x:m.sx,y:m.sy};
    Object.assign(m,{x:room.x+dx,y:room.y+dy,mode:'return',crossedHall:false});
    assert(g.world.free(m.x,m.y,.35));
    assert(dist(m,slot)<19);
    for(let i=0;i<22*hz&&m.mode==='return';i++){
      const {x,y,yaw}=m;
      g.time=i/hz;
      g.enemyStep(m,1/hz);
      assert(dist(m,{x,y})<=1.55/hz+1e-8);
      if(Number.isFinite(yaw))assert(Math.abs(angle(m.yaw-yaw))<=4/hz+1e-8);
    }
    assert.equal(m.mode,'idle');
    assert(dist(m,slot)<.1);
  });
}

for(const [floor,key,home,from] of [[5,'drow',5,2],[7,'stoneLord',3,8]]){
  for(const hz of [30,60,144])for(const extra of [0,1]){
    test(key+' resumes a corner detour after reload at '+hz+' Hz, frame '+(hz/2+extra),()=>{
      const g=fresh();
      for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
      const find=game=>game.mobs.find(a=>a.key===key&&a.ix===home);
      const m=find(g),room=g.world.areas[from];
      Object.assign(m,{x:room.x+4,y:room.y-4,mode:'return',crossedHall:false});
      for(let i=0;i<hz/2+extra;i++)g.enemyStep(m,1/hz);
      const loaded=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
      const actor=find(loaded);
      assert.equal(actor.mode,'return');
      assert.equal(dist(m,actor),0);
      for(let i=0;i<22*hz&&actor.mode==='return';i++){
        const {x,y,yaw}=actor;
        loaded.time=i/hz;
        loaded.enemyStep(actor,1/hz);
        assert(dist(actor,{x,y})<=1.55/hz+1e-8);
        assert(Math.abs(angle(actor.yaw-yaw))<=4/hz+1e-8);
      }
      assert.equal(actor.mode,'idle');
      assert(dist(actor,{x:m.sx,y:m.sy})<.1);
    });
  }
}
