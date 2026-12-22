'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Maul=require('./Maul');
const source=fs.readFileSync(require.resolve('./View'),'utf8');
const section=source.slice(source.indexOf('  let lastMaulPaint=null;'),source.indexOf('  function prepare(){'));
assert(section.includes('function paintMaul('),'Retained layer missing');
assert(source.includes('paintMaul($(\'maul\'),rig,aim'));
assert(source.includes('maul.height=960;lastMaulPaint=null;'));
assert(source.includes('maul.oncontextrestored=()=>{lastMaulPaint=null;};'));
let calls=0,last;
const root={MacarMaul:{draw(canvas,rig){calls++;last={canvas,rig};}}};
const paint=new Function('root',section+'return {paintMaul,invalidate(){lastMaulPaint=null;}};')(root);
const canvas={width:1280,height:960};
for(const opts of [{},{time:1},{blocking:true},{digging:Maul.timing.dig},{casting:true,remaining:.3}]){
  paint.paintMaul(canvas,Maul.pose(opts));
}
assert.equal(calls,1,'Repeated hidden poses must not repaint');
const strike=Maul.pose({remaining:.37});
for(const rig of [strike,{...strike,drop:10},{...strike,drop:10,opacity:.5},Maul.pose()]){
  const before=calls;
  paint.paintMaul(canvas,rig);
  assert.equal(calls,before+1,'Changed pose must repaint');
  assert.equal(last.rig,rig);
  paint.paintMaul(canvas,{...rig});
  assert.equal(calls,before+1,'Equivalent pose must not repaint');
}
const rig=Maul.pose();
canvas.width=640;
paint.paintMaul(canvas,rig);assert.equal(calls,6);
canvas.height=480;
paint.paintMaul(canvas,rig);assert.equal(calls,7);
const other={...canvas};
paint.paintMaul(other,rig);assert.equal(calls,8);assert.equal(last.canvas,other);
paint.invalidate();paint.paintMaul(other,rig);assert.equal(calls,9,'Context reset must repaint');
const mining=Maul.pose({digging:.25});
paint.paintMaul(other,mining);
assert.equal(calls,10,'A mining strike repaints the hidden layer');
assert.equal(last.rig,mining);
paint.paintMaul(other,{...mining});
assert.equal(calls,10,'An unchanged mining pose is retained');
paint.paintMaul(other,rig);
assert.equal(calls,11,'The end of a mining strike clears the layer');
console.log('Maul retained-layer idle, transitions, resize and reset passed');
