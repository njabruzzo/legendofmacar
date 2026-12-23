'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const body=source.slice(source.indexOf('  function texture(key)'),source.indexOf('  const vertex='));

function render(){
  const digest=createHash('sha256');
  let strokes=0,visible=0,start,curve;
  const ctx={
    fillRect(...args){digest.update(JSON.stringify([this.fillStyle,...args]));},
    beginPath(){start=curve=null;},
    moveTo(...args){start=args;},
    quadraticCurveTo(...args){curve=args;},
    stroke(){
      strokes++;
      // Reject only curves whose entire control hull misses the left or top
      // edge, including round caps and an extra pixel of antialiasing.
      const pad=this.lineWidth/2+1;
      if(Math.max(start[0],curve[0],curve[2]) < -pad ||
         Math.max(start[1],curve[1],curve[3]) < -pad)return;
      visible++;
      const points=[...start,...curve].map(n=>n.toFixed(6));
      digest.update(JSON.stringify([this.lineCap,this.lineWidth,this.strokeStyle,...points]));
    }
  };
  const document={createElement(tag){
    assert.equal(tag,'canvas');
    return {getContext(type){assert.equal(type,'2d');return ctx;}};
  }};
  const texture=new Function('document','textures','atlas','materials',body+';return texture;')(
    document,new Map(),new Map(),[]);
  const coat=texture('pelt');
  assert.deepEqual([coat.c.width,coat.c.height,coat.tile,coat.kind],[512,512,true,0]);
  const before=strokes;
  assert.strictEqual(texture('pelt'),coat);
  assert.equal(strokes,before,'Cache hit must not repaint');
  return {strokes,visible,hash:digest.digest('hex')};
}

const first=render();
assert.deepEqual(render(),first,'A fresh renderer must reproduce the coat');
// Reference from the unclipped drawing commands on 9c24ca80.
assert.equal(first.visible,13310);
assert.equal(first.hash,'096708faee347e26383c9434a5031e5d2ff0e9d6c978703974af6c6d0e0c4200');
assert(first.strokes<=14000,'Skip at least 2,035 of the original 16,035 strokes');
console.log('Pelt drawing order, colors, tile, cache and stroke budget passed.');
