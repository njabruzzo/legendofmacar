'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

function hall(){
  const g=fresh();
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  assert.equal(g.rooms[3].id,'matron-hall');
  return g;
}

for(const side of [-1,1])test('Matron Hall · rear camera clears the '+(side<0?'west':'east')+' crystal cluster',()=>{
  const g=hall(),c=g.area.crystals.find(o=>Math.sign(o.x-g.area.x)===side);
  // Approach from the south on the west side to avoid the broken column.
  const yaw=side<0?Math.PI:-Math.PI/2;
  function stand(d){
    Object.assign(g.p,{x:c.x+Math.sin(yaw)*d,y:c.y-Math.cos(yaw)*d,yaw,pitch:0});
    assert.ok(g.world.free(g.p.x,g.p.y));
  }
  stand(1.7);
  g.alert(3);
  const matron=g.mobs.find(m=>m.key==='drowMatron');
  matron.hp=1;
  g.callGallery(matron);
  assert.ok(g.galleryDanger);
  const saved=JSON.stringify(g.s);
  const camera=g.behindCamera();
  assert.ok(camera.distance<=1.25,'Expected first-person fallback at '+camera.distance+' m');
  assert.ok(Math.abs(camera.distance-1.05)<.001);
  assert.equal(JSON.stringify(g.s),saved);
  assert.ok(g.galleryDanger);
  g.p.yaw+=Math.PI;
  assert.equal(g.behindCamera().distance,2.6);
  assert.equal(g.nearby(),null);
  stand(3.5);
  assert.equal(g.behindCamera().distance,2.6);
  assert.ok(!g.galleryDanger);
});

test('Matron Hall · the east crystal remains walkable and usable after combat',()=>{
  const g=hall(),c=g.area.crystals.find(o=>o.x>g.area.x);
  g.floor.foes[3]=[];
  g.floor.cleared.push(3);
  g.mobs.splice(0);
  Object.assign(g.p,{x:c.x-1.7,y:c.y,yaw:Math.PI/2,pitch:0});
  assert.ok(g.world.free(c.x,c.y));
  assert.ok(g.world.clear(g.p,c,.29));
  assert.equal(g.behindCamera().distance,2.6);
  assert.equal(g.nearby()?.label,'Sound the stone');
});

test('Matron Hall · the off-axis east cluster clears the view until Macar escapes',()=>{
  const g=hall(),yaw=-.958894;
  Object.assign(g.p,{x:52.5,y:2,yaw,pitch:0});
  g.alert(3);
  const matron=g.mobs.find(m=>m.key==='drowMatron');
  matron.hp=1;
  g.callGallery(matron);
  assert.ok(g.galleryDanger);
  assert.ok(g.behindCamera().distance<=1.25);
  const escape={x:g.p.x+2.5*Math.sin(yaw),y:g.p.y-2.5*Math.cos(yaw)};
  assert.ok(g.world.clear(g.p,escape,.29));
  Object.assign(g.p,escape);
  assert.ok(!g.galleryDanger);
  assert.equal(g.behindCamera().distance,2.6);
});

test('Matron Hall · grazing the east crystal keeps rear camera travel continuous',()=>{
  const g=hall();
  Object.assign(g.p,{x:52,y:2,yaw:-.738,pitch:0});
  const before=g.behindCamera().distance;
  g.p.yaw=-.737;
  const after=g.behindCamera().distance;
  assert.ok(Math.abs(after-before)<.05,'Camera jumped from '+before+' to '+after+' m');
  const away={x:g.p.x+2.5*Math.sin(g.p.yaw),y:g.p.y-2.5*Math.cos(g.p.yaw)};
  assert.ok(g.world.clear(g.p,away,.29));
  Object.assign(g.p,away);
  assert.equal(g.behindCamera().distance,2.6);
});

test('Matron Hall · turning beside the east crystal keeps the rear camera steady',()=>{
  const g=hall();
  Object.assign(g.p,{x:52.64,y:2.53,yaw:Math.PI-.0005,pitch:0});
  assert.ok(g.world.free(g.p.x,g.p.y));
  const before=g.behindCamera().distance;
  assert.equal(before,2.6);
  g.p.yaw=Math.PI+.0005;
  const after=g.behindCamera().distance;
  assert.ok(Math.abs(after-before)<.05,'Side crossing jumped from '+before+' to '+after+' m');
});
