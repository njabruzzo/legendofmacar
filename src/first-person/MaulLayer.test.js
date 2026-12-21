'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Maul=require('./Maul');
const source=fs.readFileSync(require.resolve('./View'),'utf8');
const section=source.slice(source.indexOf('  let lastMaulPaint=null;'),source.indexOf('  function prepare(){'));
assert(section.includes('function paintMaul('),'Retained layer missing');
assert(source.includes('paintMaul($(\'maul\'),root.MacarMaul.pose('));
assert(source.includes('maul.height=960;lastMaulPaint=null;'));
assert(source.includes('maul.oncontextlost=maul.oncontextrestored=()=>{lastMaulPaint=null;};'));
let calls=0,last,failed=false;
const root={MacarMaul:{draw(canvas,rig){calls++;last={canvas,rig};return !failed;}}};
const paint=new Function('root',section+'return {paintMaul,invalidate(){lastMaulPaint=null;}};')(root);
const canvas={width:1280,height:960};
for(let i=0;i<120;i++)paint.paintMaul(canvas,Maul.pose({quiet:true,time:i/60}));
assert.equal(calls,1,'Identical reduced-motion poses must not repaint');
const poses=[{blocking:true,quiet:true},{remaining:.38,quiet:true},{digging:.24,quiet:true},{quiet:true},{time:1},{time:2}];
for(const opts of poses){
  const rig=Maul.pose(opts),before=calls;
  paint.paintMaul(canvas,rig);
  assert.equal(calls,before+1,'Changed pose must repaint');
  assert.equal(last.rig,rig);
  paint.paintMaul(canvas,Maul.pose(opts));
  assert.equal(calls,before+1,'Equivalent pose must not repaint');
}
let rig=Maul.pose(poses.at(-1));
canvas.width=640;
paint.paintMaul(canvas,rig);assert.equal(calls,8);
canvas.height=480;
paint.paintMaul(canvas,rig);assert.equal(calls,9);
const other={...canvas};
paint.paintMaul(other,rig);assert.equal(calls,10);assert.equal(last.canvas,other);
paint.invalidate();paint.paintMaul(other,rig);assert.equal(calls,11,'Context reset must repaint');
// A queued guard can rise as the altar approach and dodge offset each
// other. Hold the shaft fixed to isolate the independent rear elbow input.
const tucked=Maul.pose(poses.at(-1));
tucked.grips[1].guard=Maul.pose({blocking:.047525}).grips[1].guard;
paint.paintMaul(other,tucked);
assert.equal(calls,12,'Tucking the elbow must repaint even with the same shaft');
paint.paintMaul(other,tucked);
assert.equal(calls,12,'An unchanged elbow must reuse the layer');
paint.paintMaul(other,rig);
assert.equal(calls,13,'Releasing the guard must restore the arm');
console.log('Maul retained-layer idle, transitions, resize and reset passed');

// If painting fails before the browser delivers a context event, the
// next identical pose must retry rather than preserve a blank layer.
failed=true;
const next=Maul.pose({blocking:1});
paint.paintMaul(other,next);assert.equal(calls,14);
failed=false;
paint.paintMaul(other,next);assert.equal(calls,15);
paint.paintMaul(other,next);assert.equal(calls,15);
