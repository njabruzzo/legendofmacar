'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
function exercise(source,compile,assert){
  // Isolate the retained-layer function without initializing the scene renderer.
  const match=source.match(/let lastMaulPaint=null;\s+function paintMaul\([\s\S]*?\n  }/);
  assert.ok(match,'Retained maul layer function not found');
  let draws=0,fail=false;
  const root={MacarMaul:{draw(){draws++;return !fail;}}};
  const paint=compile(match[0],root);
  const canvas={width:1280,height:960};
  const rig=(leadTuck=0,guard=0)=>({x:980,y:716,angle:-.32,grips:[{leadTuck},{guard}]});
  paint(canvas,rig());paint(canvas,rig());
  assert.equal(draws,1,'Identical pose retains layer');
  paint(canvas,rig(.5));
  assert.equal(draws,2,'Independent leading elbow must invalidate retained layer');
  paint(canvas,rig(.5));
  assert.equal(draws,2,'Unchanged tuck retains layer');
  paint(canvas,rig(.5,.4));
  assert.equal(draws,3,'Rear elbow guard still invalidates layer');
  paint(canvas,rig(0,.4));
  assert.equal(draws,4,'Returning to untucked pose repaints');
  canvas.width=640;
  paint(canvas,rig(0,.4));
  assert.equal(draws,5,'Resize repaints');
  fail=true;paint(canvas,rig(.2,.4));
  fail=false;paint(canvas,rig(.2,.4));
  assert.equal(draws,7,'Failed draw is not retained');
  paint(canvas,rig(.2,.4));
  assert.equal(draws,7,'Successful retry retains layer');
  // Full guard converges to the same shaft transform in both motion
  // modes, but the quiet leading elbow uses a different pole.
  const {pose,forearm}=require('./Maul');
  for(const options of [{blocking:1},{rite:1,blocking:1},{blocking:1,remaining:.37}]){
    const normal=pose(options),quiet=pose({...options,quiet:true});
    for(const key of ['x','y','angle'])assert.equal(normal[key],quiet[key]);
    const a=forearm(normal.grips[0],true).elbow,b=forearm(quiet.grips[0],true).elbow;
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>1,'Motion setting changes the visible elbow');
    paint(canvas,normal);
    const before=draws;
    paint(canvas,quiet);assert.equal(draws,before+1,'Quiet elbow must invalidate identical shaft pose');
    paint(canvas,quiet);assert.equal(draws,before+1,'Quiet pose still retains layer');
    paint(canvas,normal);assert.equal(draws,before+2,'Normal elbow must repaint when motion is restored');
    paint(canvas,normal);assert.equal(draws,before+2,'Normal pose still retains layer');
  }
}
exercise(fs.readFileSync(path.join(__dirname,'View.js'),'utf8'),(code,root)=>vm.runInNewContext(code+'\npaintMaul',{root}),assert);
console.log('Retained maul layer invalidates on independent elbow motion and failed draws');
