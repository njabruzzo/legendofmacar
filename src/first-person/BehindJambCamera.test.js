'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition,offset,axes}=require('./Underworld');

function verify(assert,behindCamera,worldFor,offset,axes){
  const near=(a,b)=>assert(Math.abs(a-b)<1e-8,'Expected '+a+' near '+b);
  let centers=0,poses=0;
  for(let n=1;n<=10;n++){
    const world=worldFor(n);
    for(const area of world.areas){
      const game={world,area,items:[],s:{ix:area.ix},eyeZ:area.z+1.46};
      const without={...game,area:{...area,ports:[]}};
      for(const d of area.ports){
        const yaw=Math.atan2(-axes[d][0],axes[d][1]);
        const center={...offset(area,d,0,area.size-1.6),yaw,pitch:0};
        near(behindCamera.call(game,center).distance,behindCamera.call(without,center).distance);
        centers++;
        for(const side of [-1,1])for(const lateral of [1.45,1.7,1.96,2.2,2.5,2.75]){
          for(const retreat of [1.3,1.6,2,2.3,2.8])for(const turn of [-.4,-.2,0,.2,.4,Math.PI]){
            const eye=Object.freeze({...offset(area,d,side*lateral,area.size-retreat),yaw:yaw+turn,pitch:.12});
            if(!world.free(eye.x,eye.y,.29))continue;
            const before=behindCamera.call(without,eye),after=behindCamera.call(game,eye);
            // Changing the initial bound of the ten-step binary search can
            // move the last clear sample by at most reach / 1024.
            assert(after.distance<=before.distance+2.6/1024+1e-8,'Jamb limit must not extend the camera beyond search precision');
            assert(world.free(after.x,after.y,.24)&&world.clear(eye,after,.24),'Rear eye must remain clear of solid terrain');
            near(after.z+(3.5+after.distance)*Math.tan(after.pitch),game.eyeZ+3.5*Math.tan(eye.pitch));
            if(turn===Math.PI)near(after.distance,before.distance);
            poses++;
          }
        }
      }
    }
    if(n===9||n===10){
      const eye={x:n===9?29.8:13.8,y:4.19,yaw:0,pitch:0};
      const area=world.cell(eye.x,eye.y);
      const game={world,area,items:[],s:{ix:area.ix},eyeZ:area.z+1.46};
      const camera=behindCamera.call(game,eye);
      assert(world.free(eye.x,eye.y,.29),'Reported player pose is reachable');
      assert(camera.y<area.y+area.size-.41,'Rear eye penetrates the rendered jamb on floor '+n);
      assert(camera.distance>.8&&camera.distance<1.1,'Retain a limited boom');
    }
  }
  return {centers,poses};
}

const g=fresh();
function worldFor(n){
  if(g.s.n!==n){
    g.floor.boss=true;
    g.floor.lever=true;
    g.travel(n);
    assert.equal(g.s.n,n);
  }
  return g.world;
}
const result=verify(assert,Expedition.prototype.behindCamera,worldFor,offset,axes);
assert(result.centers>=350&&result.poses>100000,'Cover the campaign doorway matrix');
