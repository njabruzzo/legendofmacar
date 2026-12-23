'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {dist}=require('./Underworld');
const g=fresh(),a=g.area;
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' vs '+y);
const saved=JSON.stringify(g.s);
for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,.7]){
  for(const pitch of [-1.08,-.3,0,.25,1.05]){
    const eye=Object.freeze({x:a.x,y:a.y,z:g.eyeZ+.03,yaw,pitch});
    const c=g.behindCamera(eye);
    near(c.distance,2.6);
    near(c.x,eye.x-Math.sin(yaw)*c.distance);
    near(c.y,eye.y+Math.cos(yaw)*c.distance);
    near(c.yaw,yaw);
    assert.ok(c.z>eye.z&&c.z<a.z+2.7);
    near(c.z+(c.distance+3.5)*Math.tan(c.pitch),eye.z+3.5*Math.tan(pitch));
  }
}
assert.equal(JSON.stringify(g.s),saved);
assert.equal(g.behindCamera().distance,2.6);

// The west wall shortens the boom until its sliding panel opens.
const west={x:a.x-a.size+1,y:a.y,yaw:Math.PI/2,pitch:0};
const closed=g.behindCamera(west);
assert.ok(closed.distance>.75&&closed.distance<.77);
assert.ok(g.world.free(closed.x,closed.y,.24));
g.floor.open[a.ix]=true;
const opened=g.behindCamera(west);
assert.ok(opened.distance>2.42&&opened.distance<2.44); // The vault back wall still blocks.

// Clear endpoints alone would let the camera pass through these obstacles.
for(const obstacle of [a.posts[0],a.props.find(o=>o.name==='Candelabrum_tall')]){
  const eye={x:obstacle.x,y:obstacle.y+1.3,yaw:Math.PI,pitch:0};
  const c=g.behindCamera(eye);
  assert.ok(c.distance>0&&c.distance<1.3);
  assert.ok(dist(c,obstacle)>=obstacle.r+.24);
  assert.ok(g.world.clear(eye,c,.24));
}
const door={ix:a.ix,art:'door',x:a.x,y:a.y+1.3};
g.items.push(door);
const eye={x:a.x,y:a.y,yaw:0,pitch:0};
near(g.behindCamera(eye).distance,1.3-.51);
door.spirit=true;
near(g.behindCamera(eye).distance,2.6);

// Measure the rendered crown relative to the reticle, including a wall
// retreat just before the close-up cutoff and the full desktop framing.
require('./Figures');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('function rearView(');
const rearView=new Function(source.slice(start,source.indexOf('function sight(',start))+';return rearView')();
function checkAim(game){
  const walk=Math.cos(game.pace*Math.PI*2/1.33)*game.bob;
  const {p}=game,eye={...p,z:game.eyeZ+.04*walk,pitch:0};
  const c=rearView(game,eye);
  assert.ok(c,'Level aim keeps Macar visible');
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
  let crown=-Infinity;
  for(const {data} of globalThis.MacarFigures.hero(game,game.z,!game.bob)){
    for(let i=0;i<data.length;i+=8){
      const dx=data[i]-c.x,dy=data[i+1]-c.y;
      if(Math.abs(dx*cs+dy*sn)>.10)continue;
      crown=Math.max(crown,Math.atan2(data[i+2]-c.z,dx*sn-dy*cs));
    }
  }
  assert.ok(Number.isFinite(crown));
  // The crouched head leans forward. Check the last visible frame before
  // returning to first-person aim, even when the wall limits pullback.
  let hidden=false;
  for(let step=1;step<=100;step++){
    const next=rearView(game,{...eye,pitch:-step*.005});
    if(!next)hidden=true;
    else{
      assert.ok(!hidden);
      assert.ok(next.pitch+.004*walk-crown>.025,'Helmet overlaps the aim point at '+next.distance+' m');
    }
  }
  assert.ok(hidden);
  assert.deepEqual(rearView(game,eye),c);
  return c.pitch+.004*walk-crown;
}
const pose=fresh();
for(const sneak of [false,true])for(const distance of [1.26,1.8,2.6]){
  pose.sneak=sneak;
  const {p,area}=pose;
  Object.assign(p,{x:area.x-area.size+.24+distance,y:area.y,yaw:Math.PI/2,pitch:0});
  const c=pose.behindCamera();
  assert.ok(Math.abs(c.distance-distance)<.003);
  near(c.z+(c.distance+3.5)*Math.tan(c.pitch),pose.eyeZ);
  const clearance=checkAim(pose);
  assert.ok(clearance>.08);
  if(distance===2.6)assert.ok(clearance<.10);
  else assert.ok(clearance>.11);
}

// Sample the full stride at unrestricted pullback with eye bob enabled.
const walker=fresh();
walker.sneak=true;
walker.bob=1;
for(let i=0;i<32;i++){
  walker.pace=i*2.66/32;
  walker.time=walker.pace/1.68;
  near(walker.behindCamera().distance,2.6);
  assert.ok(checkAim(walker)>.045);
}
Object.assign(pose.p,west);
assert.equal(rearView(pose,{...pose.p,z:pose.eyeZ}),null);

// Pull downhill from the upper threshold of a passage with a 1.92 m drop.
const slope=fresh(),upper=slope.world.areas[6];
Object.assign(slope.p,{x:upper.x,y:upper.y-upper.size,yaw:Math.PI,pitch:-.1});
for(const sneak of [false,true]){
  slope.sneak=sneak;
  assert.ok(checkAim(slope)>.07);
  const c=slope.behindCamera(),floor=slope.world.floorAt(c.x,c.y);
  near(c.distance,2.6);
  assert.ok(floor<slope.z-.5);
  assert.ok(c.z<=floor+2.65);
  near(c.z,sneak ? floor+2.65:slope.eyeZ+.36);
  near(c.z+(c.distance+3.5)*Math.tan(c.pitch),slope.eyeZ+3.5*Math.tan(slope.p.pitch));
}

// Hold aim just above the downward camera cutoff. Eye bob alone used to
// alternate the active view on every step despite an unobstructed boom.
for(const sneak of [false,true])for(const hz of [30,60,144]){
  const game=fresh();
  game.sneak=sneak;
  game.p.pitch=sneak?-.09:-.045;
  for(let i=0;i<hz*4/3;i++){
    game.tick(1/hz,{forward:1,sneak});
    const walk=Math.cos(game.pace*Math.PI*2/1.33)*game.bob;
    const eye={...game.p,z:game.eyeZ+.04*walk};
    const camera=rearView(game,eye);
    assert.ok(camera,'Lost the rear view mid-stride at '+hz+' Hz, sneak='+sneak);
    near(camera.distance,2.6);
    assert.equal(rearView(game,{...eye,pitch:-.2}),null);
  }
}

// Sample the helmet through the final visible downward pitch at a wall.
for(const sneak of [false,true]){
  pose.sneak=sneak;
  pose.bob=1;
  Object.assign(pose.p,{...west,x:pose.area.x-pose.area.size+.24+1.26});
  for(let i=0;i<16;i++){
    pose.pace=i*2.66/16;
    pose.time=pose.pace/1.68;
    checkAim(pose);
  }
}

// A newly loaded View may still receive an older Expedition from the cache.
const cached=fresh();
cached.rearViewClear=undefined;
for(const sneak of [false,true]){
  cached.sneak=sneak;
  assert.ok(checkAim(cached)>.045);
  assert.equal(rearView(cached,{...cached.p,z:cached.eyeZ,pitch:-.2}),null);
}
