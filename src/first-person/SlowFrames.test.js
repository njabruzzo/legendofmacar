'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./View'),'utf8');
function harness(soft=false){
  const renderer={soft},scene={},game={clientWidth:1000,clientHeight:600};
  const ctx={document:{getElementById:id=>id==='scene'?scene:game},devicePixelRatio:1,
    MacarWorld:{},MacarStone:{},testRenderer:renderer};
  // Mount the real adaptive controller without allocating GPU textures.
  require('node:vm').runInNewContext(source.replace('root.MacarView={','renderer=testRenderer;root.MacarView={'),ctx);
  const {resize,adapt}=ctx.MacarView;
  resize();
  return {scene,frames:(n,ms)=>{for(let i=0;i<n;i++)adapt(ms);}};
}
test('Sustained severe stalls reduce world resolution within six frames and allow recovery',()=>{
  const {scene,frames}=harness();
  frames(2,150);frames(1,16);frames(2,150);
  assert.equal(scene.width,1000);
  frames(1,150);
  assert.equal(scene.width,780);
  frames(3,150);
  assert.equal(scene.width,570);
  frames(105,150);
  assert.equal(scene.width,570);
  frames(1050,12);
  assert.equal(scene.width,1000);
});
test('Software resolution stays fixed',()=>{
  const {scene,frames}=harness(true);
  frames(200,150);
  assert.equal(scene.width,560);
});
