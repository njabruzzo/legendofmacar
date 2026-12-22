'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
// Expose only closure state in an isolated test context, without starting WebGL.
const source=fs.readFileSync(path.join(__dirname,'View.js'),'utf8');
const anchor='root.MacarView={prepare,picture,resize,render,adapt,gallery};';
assert.equal(source.split(anchor).length,2);
const instrumented=source.replace(anchor,anchor+
  'root.inspectResize=soft=>{renderer={soft};resize();return [w,h,scene.width,scene.height];};');
const game={clientWidth:0,clientHeight:0},scene={};
const context={document:{getElementById:id=>id==='game'?game:scene},
  MacarWorld:{},MacarStone:{},devicePixelRatio:2};
vm.runInNewContext(instrumented,context);
for(const soft of [false,true]){
  for(const [width,height] of [[0,0],[0,480],[320,0],[1,1],[320,480],[1920,1080],[3840,2160]]){
    game.clientWidth=width;game.clientHeight=height;
    const [w,h,pw,ph]=context.inspectResize(soft);
    assert.equal(w,Math.max(1,width));
    assert.equal(h,Math.max(1,height));
    const aspect=w/h,fy=Math.min(1.74,Math.max(.88,aspect*.93)),fx=fy/aspect;
    assert(Number.isFinite(fx)&&fx>0&&Number.isFinite(fy)&&fy>0);
    const scale=soft?Math.min(1,560/w,430/h):Math.min(2,1.65,1940/w,1260/h);
    assert.equal(pw,Math.max(1,Math.round(w*scale)));
    assert.equal(ph,Math.max(1,Math.round(h*scale)));
  }
}
console.log('Viewport resize: collapsed axes stay finite and normal resolution is preserved');
