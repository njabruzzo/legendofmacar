'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Two committed swings in the entry hall. A brother between Macar and
// the goblin must not hide the first warning or the change of direction.
for(const hz of [30,72,120])for(const renew of [false,true]){
  const g=new Expedition(book,null,()=>.91),dt=1/hz;
  for(const brother of g.s.party)brother.up=true;
  g.s.scout=1;g.refresh();g.rally();g.mobs=[];
  g.spawn(0,['goblin','duergar'],false);g.alert(0);
  const [left,right]=g.mobs;
  function place(actor,yaw,d){
    actor.x=g.p.x+d*Math.sin(yaw);actor.y=g.p.y-d*Math.cos(yaw);
  }
  for(const m of g.mobs){
    place(m,m===left?-.6:.6,2.2);
    Object.assign(m,{sx:m.x,sy:m.y,yaw:bearing(m,g.p),aim:bearing(m,g.p)});
  }
  Object.assign(left,{attack:'Sweep',wind:.12,duration:.58});
  Object.assign(right,{attack:'Slam',wind:.56,duration:.91});
  place(g.company[0],-.6,2.02);
  assert.equal(g.incoming().sector,7);
  while(left.wind)g.tick(dt,{block:true});
  assert.equal(left.outcome,'parry');
  const threat=g.incoming();
  assert.equal(threat.sector,1);
  assert.equal(threat.attack,'Slam');
  assert.equal(g.defenseHint(threat),'Block or dodge','Holding guard cannot renew the parry window');
  if(renew){
    while(right.wind>.18)g.tick(dt);
    assert.equal(g.defenseHint(g.incoming()),'Parry or dodge');
    g.tick(dt,{block:true});
  }
  while(right.wind>dt)g.tick(dt,{block:true});
  assert.equal(g.defenseHint(g.incoming()),renew?'Parry':'Block or dodge');
  g.tick(dt,{block:true});
  assert.equal(right.outcome,renew?'parry':'block');
  assert.equal(g.p.stamina,renew?100:76);
  assert.equal(g.incoming(),null);
}
