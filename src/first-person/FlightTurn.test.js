'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle,dist}=require('./Underworld');

for(const hz of [30,60,144])for(const side of [-1,1]){
  test('King turns toward the exit before rounding a post at '+hz+' Hz, side '+side,()=>{
    const dt=1/hz,pause=dt-.001;
    function run(steps){
      const g=fresh();
      g.floor.lever=true;g.travel(2);
      const m=g.goblinKing;
      g.s.ix=m.ix;
      Object.assign(g.p,{x:48,y:21});
      Object.assign(m,{x:48+4*side,y:19,yaw:0});
      g.mobs=[m];
      g.startFlight(m,pause,6);
      for(const step of steps)g.enemyStep(m,step);
      return m;
    }
    const whole=run([dt]),split=run([pause,dt-pause]);
    assert.ok(dist(whole,split)<1e-9);
    assert.ok(Math.abs(angle(whole.yaw-split.yaw))<1e-9);
    assert.ok(Math.abs(whole.moveForward-split.moveForward)<1e-9);
    assert.ok(Math.abs(whole.moveSide-split.moveSide)<1e-9);
  });
}
