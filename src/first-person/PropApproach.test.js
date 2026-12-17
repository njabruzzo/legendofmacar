'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing}=require('./Underworld');
const actions={Barrel:'barrel',Candelabrum_tall:'candle',Bones:'remains'};

// Start at the room centre, then try walking straight or sidestepping
// around a chest, forge or other obstacle before turning toward the prop.
function reachable(g,room,prop,action){
  for(const side of [0,1,-1,2,-2]){
    g.s.ix=room.ix;
    Object.assign(g.p,{x:room.x,y:room.y,yaw:bearing(room,prop),pitch:0});
    for(let i=0;i<Math.abs(side)*16;i++)g.walk(.02,{side:Math.sign(side)});
    g.p.yaw=bearing(g.p,prop);
    for(let i=0;i<110;i++){
      g.walk(.02,{forward:1});
      const item=g.nearby();
      if(item?.act===action&&item.x===prop.x&&item.y===prop.y)return true;
    }
  }
  return false;
}

const g=fresh(),seen=new Set();
for(let n=1;n<=10;n++){
  if(n>1){g.floor.lever=true;g.travel(n);}
  assert.equal(g.s.n,n);
  const floorActions=new Set();
  g.s.focus=1;
  for(const room of g.world.areas){
    g.s.ix=room.ix;
    if(g.hostile(g.room))g.floor.cleared.push(room.ix);
    const props=room.tools?[...room.props,room.tools]:room.props;
    for(const prop of props){
      const action=prop.brazier?'brazier':prop===room.tools?'tools':actions[prop.name];
      if(!action)continue;
      assert.ok(g.world.free(room.x,room.y),'Blocked centre in '+room.ix);
      assert.ok(reachable(g,room,prop,action),'No approach to '+action+' on floor '+n+' room '+room.ix);
      seen.add(action);floorActions.add(action);
    }
  }
  assert.ok(floorActions.size>0,'No interactive scenery on floor '+n);
}
assert.deepEqual(seen,new Set([...Object.values(actions),'brazier','tools']));
