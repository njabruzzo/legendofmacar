'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'screen.css'),'utf8');
const portrait=css.match(/@media\s*\(orientation:portrait\)\s*\{\s*#world #maul\.hand\{[^}]+\}([\s\S]*?)\n\}/);
assert(portrait,'Find the existing portrait maul layout');
const alpha=(source,selector)=>{
  const rule=source.split(selector+'{')[1]?.split('}')[0];
  const color=rule?.match(/background:#([a-f\d]{8})(?:;|$)/i);
  assert(color,'Expected eight-digit translucent background: '+selector);
  return parseInt(color[1].slice(6),16)/255;
};
const ring=alpha(portrait[1],'#stick:not(.sneak)');
const knob=alpha(portrait[1],'#stick:not(.sneak) span');
const resting=alpha(portrait[1],'#stick:not(.active):not(.sneak) span');
const baseRing=alpha(css,'#stick'),baseKnob=alpha(css,'#stick span');
const opacity=(a,b)=>1-(1-a)*(1-b);
assert(ring<=.25&&knob<=.45,'Ordinary portrait pad must let the weapon show through');
assert(opacity(ring,knob)<opacity(baseRing,baseKnob)-.2,'Reduce central fill opacity by at least 20 percentage points');
assert(opacity(ring,resting)<=.36&&knob>=.4,'Keep the resting fist visible and restore movement feedback on contact');
assert.match(css,/#stick\{[^}]*width:92px;height:92px;[^}]*border:2px solid #ecdba89c/);
assert.match(css,/#stick span\{[^}]*width:38px;height:38px;border:1px solid #f3e2bddd/);
assert.match(css,/#stick\.sneak span\{border-color:#c8fff3;background:#286b68df\}/);

// Reproduce the knob crossing the front finger pads during follow-through.
// Project the authored points onto the bottom-right 125% portrait canvas.
const {pose,point,timing,gripAnatomy}=require('./Maul');
const rig=pose({remaining:timing.duration-.28});
const pads=gripAnatomy(rig,0).fingers;
const style=(selector,property)=>{
  const rule=portrait[1].split(selector+'{')[1]?.split('}')[0];
  return rule?.split(';').find(d=>d.startsWith(property+':'))?.split(':')[1];
};
const world=Number(style('.touch #world :is(#scene,.glow,#flash)','z-index'));
const idle=Number(style('.touch #stick:not(.active):not(.sneak)','z-index'));
const behindHands=style('.touch #hud','isolation')==='auto'&&idle<0;
let crossings=0;
for(const [width,height] of [[320,480],[320,568],[360,640],[375,667]]){
  for(const pad of pads){
    const distances=pad.map(([x,y])=>{
      const p=point(rig,x,y-215);
      return Math.hypot((p.x-256)*width/1024-width*.16,(p.y-960)*width/1024+height*.28);
    });
    if(Math.min(...distances)<19&&Math.max(...distances)>18){
      assert(behindHands,width+'×'+height+' resting knob covers a finger');
      crossings++;
    }
  }
}
assert(world<idle,'The idle pad must remain above the scene');
const tip=Number(css.match(/#tip\{[^}]*z-index:(\d+)/)[1]);
assert(Number(style('.touch #loading','z-index'))>tip,'Startup recovery must still cover the HUD');
console.log('Portrait control fill '+opacity(ring,resting).toFixed(3)+' resting, '+opacity(ring,knob).toFixed(3)+' active, '+crossings+' finger crossings checked');
