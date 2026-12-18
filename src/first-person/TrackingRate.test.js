'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle,bearing}=require('./Underworld');

function follow(side,hz){
  const g=fresh();
  g.mobs=[];
  g.spawn(0,['rat'],false);
  const m=g.locked=g.mobs[0];
  Object.assign(m,{x:g.p.x+side*1.4,y:g.p.y+.25});
  g.p.yaw=-side*3.1;
  g.p.pitch=0;
  const initial=angle(bearing(g.p,m)-g.p.yaw);
  for(let i=0;i<hz/5;i++){
    const {yaw,pitch}=g.p;
    g.track(1/hz);
    assert.equal(g.locked,m);
    const turn=angle(g.p.yaw-yaw);
    assert.ok(turn*initial>=0&&Math.abs(turn)<=6/hz+1e-10);
    assert.ok(Math.abs(g.p.pitch-pitch)<=3/hz+1e-10);
  }
  return g.p;
}

for(const side of [-1,1])test('Tracking across the yaw seam settles consistently, side='+side,()=>{
  const reference=follow(side,600);
  for(const hz of [30,50,60,120]){
    const p=follow(side,hz);
    assert.ok(Math.abs(angle(p.yaw-reference.yaw))<1e-8,'yaw at '+hz+' Hz differs by '+angle(p.yaw-reference.yaw));
    assert.ok(Math.abs(p.pitch-reference.pitch)<1e-8,'pitch at '+hz+' Hz');
  }
});