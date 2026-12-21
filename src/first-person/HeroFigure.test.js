'use strict';
const assert=require('node:assert/strict');
const {timing}=require('./Maul');
require('./Figures');
const {hero}=globalThis.MacarFigures;
for(const low of [false,true]){
  const g={p:Object.freeze({x:0,y:0,yaw:0}),time:0,bob:0,pace:0,timers:{swing:0}};
  const floor=-.5;
  function frame(quiet=false){
    const parts=hero(g,floor,quiet,low);
    assert.deepEqual(parts.map(p=>p.key),['macar','mantles']);
    const data=parts.flatMap(p=>Array.from(p.data));
    assert(data.every(Number.isFinite));
    const heights=data.filter((_,i)=>i%8===2);
    return {data,min:Math.min(...heights),max:Math.max(...heights)};
  }
  const idle=frame();
  assert.equal(idle.min,floor);
  g.p={...g.p,yaw:Math.PI/2};
  const turn=frame();
  for(let i=0;i<idle.data.length;i+=8){
    assert(Math.abs(turn.data[i]+idle.data[i+1])<1e-6);
    assert(Math.abs(turn.data[i+1]-idle.data[i])<1e-6);
  }
  g.bob=1;g.pace=1.33/2;
  const walk=frame();
  assert.equal(walk.min,floor);
  assert.notDeepEqual(walk.data,turn.data);
  const still=frame(true);
  g.pace+=1.33;
  assert.notDeepEqual(frame().data,walk.data);
  assert.deepEqual(frame(true),still);
  g.sneak=true;
  assert(frame(true).max<still.max-.15);
  g.sneak=false;g.bob=0;
  g.timers.swing=timing.duration-.1;
  g.swingKind='rune';
  assert.deepEqual(frame(),turn);
  g.swingKind='maul';
  const raised=frame();
  assert(raised.data.length>idle.data.length);
  g.timers.swing=timing.duration-timing.contact;
  const impact=frame();
  assert.equal(impact.min,floor);
  // At this quarter turn, positive world Y is screen right.
  const right=pose=>Math.max(...pose.data.filter((_,i)=>i%8===1));
  assert(right(impact)>right(turn)+.25,'hammer clears the shoulder at contact');
  assert(right(raised)>right(turn)+.2,'hammer clears the shoulder on windup');
  assert(raised.max>impact.max+.15);
  g.timers.rite=g.timers.swing;
  g.timers.swing=0;
  g.swingKind=null;
  assert.deepEqual(frame(),impact,'altar smash starts at contact');
  const quietHit=frame(true);
  assert.equal(quietHit.data.length,impact.data.length);
  g.timers.rite/=2;
  assert.deepEqual(frame(true),quietHit);
  assert.notDeepEqual(frame(),impact);
  g.timers.rite=0;
  assert.deepEqual(frame(),turn);
  g.guardPose=1;
  const guard=frame();
  assert.equal(guard.data.length,idle.data.length);
  assert.notDeepEqual(guard,turn);
  g.guardPose=0;
  assert.deepEqual(frame(),turn,'arms return to rest');
}
console.log('Macar turns, walks, crouches and draws the maul only for a strike.');
