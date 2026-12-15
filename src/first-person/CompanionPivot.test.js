'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
const {Expedition,angle}=require('./Underworld');

// A reversal must rotate the body before the feet resume their forward stride.
for(const hz of [30,60,120]){
  const a={x:0,y:0,art:global.Chambers.kin[1].key,yaw:0,travelled:0,slot:{x:0,y:3}};
  const g={s:{scout:1},p:{x:0,y:2,yaw:0},world:{clear:()=>true},allies:1,company:[a],
    time:1,livingKin:()=>[1],leadStep(){this.scout=null;},station:()=>a.slot,
    slide(actor,dx,dy){actor.x+=dx;actor.y+=dy;}};
  for(let i=0;i<hz;i++){
    const before=a.yaw;
    Expedition.prototype.scoutStep.call(g,1/hz);
    assert(Math.abs(angle(a.yaw-before))<=6/hz+1e-8);
    if(i===0)assert.equal(a.travelled,0,'Pivot starts with planted feet');
    if(a.walking)assert(a.moveForward>.7,'No backwards skating');
  }
  assert(a.y>2.8,'Resume following after pivot');
}
